/* 奶蛙酷跑 · 小游戏版（由 tools/build.py 从 src/ 拼接生成，勿直接改本文件） */

/* ===== src/adapter.js ===== */
/* 小游戏适配层：把网页版用到的 BOM/DOM 能力映射到 tt.* API。
   小游戏没有 window/document/localStorage，只有 tt 系列 API 和 Canvas。
   本文件必须在所有游戏源码之前执行（tools/build.py 负责拼接顺序）。
   在普通浏览器里打开时会自动用 DOM 模拟 tt，方便本地预览调试。 */
(function () {
  var G = typeof GameGlobal !== 'undefined' ? GameGlobal : globalThis;
  var inDouyin = typeof tt !== 'undefined' && tt && typeof tt.createCanvas === 'function';

  /* ---------- 浏览器预览用的 tt 模拟（真机上不会走这里） ---------- */
  if (!inDouyin) {
    var realDoc = document;
    G.tt = {
      createCanvas: function () {
        var c = realDoc.createElement('canvas');
        if (!G.__mainCanvas) {
          G.__mainCanvas = c;
          c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%';
          realDoc.body.appendChild(c);
        }
        return c;
      },
      createImage: function () { return new Image(); },
      getSystemInfoSync: function () {
        return { windowWidth: innerWidth, windowHeight: innerHeight, pixelRatio: devicePixelRatio || 1, safeArea: { top: 0 } };
      },
      getStorageSync: function (k) { try { return localStorage.getItem(k); } catch (e) { return ''; } },
      setStorageSync: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
      getFileSystemManager: function () { return { readFileSync: function () { throw new Error('browser preview'); } }; },
      onTouchStart: function (fn) { addEventListener('pointerdown', function (e) { fn({ touches: [{ clientX: e.clientX, clientY: e.clientY, identifier: e.pointerId }] }); }); },
      onTouchMove: function (fn) { addEventListener('pointermove', function (e) { fn({ touches: [{ clientX: e.clientX, clientY: e.clientY, identifier: e.pointerId }] }); }); },
      onTouchEnd: function (fn) { addEventListener('pointerup', function (e) { fn({ changedTouches: [{ clientX: e.clientX, clientY: e.clientY, identifier: e.pointerId }] }); }); },
      onTouchCancel: function (fn) { addEventListener('pointercancel', function (e) { fn({ changedTouches: [{ clientX: e.clientX, clientY: e.clientY, identifier: e.pointerId }] }); }); },
      onHide: function () {}, onShow: function () {}, onWindowResize: function () {}
    };
    G.__browserPreview = true;
  }

  var sys = {};
  try { sys = tt.getSystemInfoSync() || {}; } catch (e) {}
  G.__safeTop = (sys.safeArea && sys.safeArea.top) || sys.statusBarHeight || 0;
  try {
    var menu = tt.getMenuButtonBoundingClientRect && tt.getMenuButtonBoundingClientRect();
    if (menu && menu.bottom) G.__safeTop = Math.max(G.__safeTop, menu.bottom + 6);
  } catch (e) {}

  G.window = G;
  G.innerWidth = sys.windowWidth || sys.screenWidth || 390;
  G.innerHeight = sys.windowHeight || sys.screenHeight || 844;
  G.devicePixelRatio = sys.pixelRatio || 1;
  if (typeof G.performance === 'undefined' || !G.performance.now) G.performance = { now: function () { return Date.now(); } };
  G.matchMedia = G.matchMedia || function () { return { matches: false, addEventListener: function () {} }; };
  G.NodeFilter = G.NodeFilter || { SHOW_TEXT: 4 };

  /* ---------- 存档：localStorage -> tt storage ---------- */
  G.localStorage = {
    getItem: function (k) {
      try { var v = tt.getStorageSync(k); return v === '' || v === undefined ? null : v; } catch (e) { return null; }
    },
    setItem: function (k, v) { try { tt.setStorageSync(k, String(v)); } catch (e) {} },
    removeItem: function (k) { try { tt.removeStorageSync && tt.removeStorageSync(k); } catch (e) {} }
  };

  /* ---------- 音频文件：fetch -> 包内文件读取 ---------- */
  var nativeFetch = typeof fetch === 'function' ? fetch : null;
  G.fetch = function (url) {
    var file = String(url).split('?')[0];
    if (G.__browserPreview && nativeFetch) return nativeFetch((G.__ASSET_BASE__ || 'assets/') + file);
    return Promise.resolve({
      arrayBuffer: function () {
        var fs = tt.getFileSystemManager();
        var data = fs.readFileSync('assets/' + file);
        return Promise.resolve(data);
      }
    });
  };

  /* ---------- WebAudio：tt.createWebAudioContext / tt.getAudioContext ---------- */
  var NativeAudioContext = G.__browserPreview ? (G.AudioContext || G.webkitAudioContext) : null;
  function AudioContextShim() {
    if (G.__browserPreview) {
      return NativeAudioContext ? new NativeAudioContext() : null;
    }
    try { if (tt.createWebAudioContext) return tt.createWebAudioContext(); } catch (e) {}
    try { if (tt.getAudioContext) return tt.getAudioContext(); } catch (e) {}
    return null; // 个别客户端没有 WebAudio 时静音运行，不崩溃
  }
  G.AudioContext = AudioContextShim;
  G.webkitAudioContext = AudioContextShim;

  /* ---------- Path2D 兜底（只实现本游戏用到的 M/L/Q/C/H/V/Z） ---------- */
  if (typeof G.Path2D === 'undefined') {
    G.Path2D = function (d) {
      this.__ops = [];
      if (!d) return;
      var tokens = String(d).match(/[MLQCZHV]|-?\d*\.?\d+(?:e-?\d+)?/gi) || [];
      var i = 0, cmd = null, x = 0, y = 0, sx = 0, sy = 0;
      var num = function () { return parseFloat(tokens[i++]); };
      while (i < tokens.length) {
        if (/[MLQCZHV]/i.test(tokens[i])) cmd = tokens[i++].toUpperCase();
        if (cmd === 'M') { x = num(); y = num(); sx = x; sy = y; this.__ops.push(['M', x, y]); cmd = 'L'; }
        else if (cmd === 'L') { x = num(); y = num(); this.__ops.push(['L', x, y]); }
        else if (cmd === 'H') { x = num(); this.__ops.push(['L', x, y]); }
        else if (cmd === 'V') { y = num(); this.__ops.push(['L', x, y]); }
        else if (cmd === 'Q') { var qx = num(), qy = num(); x = num(); y = num(); this.__ops.push(['Q', qx, qy, x, y]); }
        else if (cmd === 'C') { var a = num(), b = num(), c = num(), e2 = num(); x = num(); y = num(); this.__ops.push(['C', a, b, c, e2, x, y]); }
        else if (cmd === 'Z') { this.__ops.push(['Z']); x = sx; y = sy; cmd = null; }
        else break;
      }
    };
  }
  function replayPath(ctx, p) {
    ctx.beginPath();
    for (var i = 0; i < p.__ops.length; i++) {
      var op = p.__ops[i];
      if (op[0] === 'M') ctx.moveTo(op[1], op[2]);
      else if (op[0] === 'L') ctx.lineTo(op[1], op[2]);
      else if (op[0] === 'Q') ctx.quadraticCurveTo(op[1], op[2], op[3], op[4]);
      else if (op[0] === 'C') ctx.bezierCurveTo(op[1], op[2], op[3], op[4], op[5], op[6]);
      else if (op[0] === 'Z') ctx.closePath();
    }
  }

  /* ---------- Canvas / Image 包装：drawImage 时自动解包 ---------- */
  function unwrap(img) { return img && img.__real ? img.__real : img; }
  function patchContext(ctx) {
    if (!ctx || ctx.__patched) return ctx;
    try { ctx.__patched = true; } catch (e) { return ctx; }
    var drawImage = ctx.drawImage.bind(ctx);
    ctx.drawImage = function (img) {
      var args = [unwrap(img)];
      for (var i = 1; i < arguments.length; i++) args.push(arguments[i]);
      return drawImage.apply(null, args);
    };
    ['fill', 'stroke', 'clip'].forEach(function (name) {
      var orig = ctx[name] && ctx[name].bind(ctx);
      if (!orig) return;
      ctx[name] = function (p) {
        if (p && p.__ops) { replayPath(ctx, p); return orig(); }
        return orig(p);
      };
    });
    if (!ctx.roundRect) {
      ctx.roundRect = function (x, y, w, h, r) {
        r = Math.min(typeof r === 'number' ? r : 0, w / 2, h / 2);
        this.moveTo(x + r, y);
        this.arcTo(x + w, y, x + w, y + h, r);
        this.arcTo(x + w, y + h, x, y + h, r);
        this.arcTo(x, y + h, x, y, r);
        this.arcTo(x, y, x + w, y, r);
        this.closePath();
      };
    }
    return ctx;
  }

  function FakeCanvas(real) { this.__real = real; this.__ctx = null; }
  Object.defineProperties(FakeCanvas.prototype, {
    width: { get: function () { return this.__real.width; }, set: function (v) { this.__real.width = v; } },
    height: { get: function () { return this.__real.height; }, set: function (v) { this.__real.height = v; } }
  });
  FakeCanvas.prototype.getContext = function (type) {
    if (!this.__ctx) this.__ctx = patchContext(this.__real.getContext(type));
    return this.__ctx;
  };
  FakeCanvas.prototype.toDataURL = function () { return ''; };

  /* 素材在包内统一放 assets/，webp 已在构建时转成 jpg/png（平台不收 webp） */
  var ASSET_MAP = {
    'alps.webp': 'alps.jpg', 'home.webp': 'home.jpg', 'laugh.webp': 'laugh.jpg',
    'officer.webp': 'officer.jpg', 'strong.webp': 'strong.jpg', 'mini.webp': 'mini.jpg',
    'IMG_0670.webp': 'IMG_0670.jpg', 'IMG_0671.webp': 'IMG_0671.jpg',
    'IMG_0672.png': 'IMG_0672.jpg', 'IMG_0673.png': 'IMG_0673.jpg',
    'IMG_0674.webp': 'IMG_0674.jpg', 'IMG_0675.webp': 'IMG_0675.jpg'
  };
  function assetPath(src) {
    var file = String(src).split('?')[0].split('/').pop();
    // 网页版（GitHub Pages）素材不在本仓库，由 index.html 设置 __ASSET_BASE__ 指向原 2D 仓库，用原始文件名
    if (G.__ASSET_BASE__) return G.__ASSET_BASE__ + file;
    return 'assets/' + (ASSET_MAP[file] || file);
  }

  function FakeImage() {
    this.__real = tt.createImage();
    this.naturalWidth = 0; this.naturalHeight = 0;
    this._decode = null;
  }
  Object.defineProperties(FakeImage.prototype, {
    src: {
      get: function () { return this.__real.src; },
      set: function (v) {
        var self = this;
        this._decode = new Promise(function (resolve, reject) {
          self.__real.onload = function () {
            self.naturalWidth = self.__real.width || 0;
            self.naturalHeight = self.__real.height || 0;
            resolve();
          };
          self.__real.onerror = function (e) { reject(e || new Error('image load failed: ' + v)); };
        });
        this.__real.src = assetPath(v);
      }
    },
    width: { get: function () { return this.__real.width; } },
    height: { get: function () { return this.__real.height; } }
  });
  FakeImage.prototype.decode = function () { return this._decode || Promise.resolve(); };
  G.Image = FakeImage;

  /* ---------- 假 DOM：只保留游戏逻辑真正读写的字段 ---------- */
  function FakeElement(tag) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.children = [];
    this.firstElementChild = null;
    this.hidden = false;
    this.disabled = false;
    this.textContent = '';
    this.value = '';
    this.title = '';
    this.onclick = null;
    this.oninput = null;
    this.onchange = null;
    this._attrs = {};
    this._classes = {};
    this._html = '';
    this._canvas = null;
    var self = this;
    this.style = { setProperty: function () {} };
    this.classList = {
      add: function (c) { self._classes[c] = true; },
      remove: function (c) { delete self._classes[c]; },
      toggle: function (c, on) { if (on === undefined) on = !self._classes[c]; if (on) self._classes[c] = true; else delete self._classes[c]; },
      contains: function (c) { return !!self._classes[c]; }
    };
  }
  Object.defineProperty(FakeElement.prototype, 'innerHTML', {
    get: function () { return this._html; },
    set: function (v) { this._html = String(v); if (!v) { this.children = []; this.firstElementChild = null; } }
  });
  FakeElement.prototype.setAttribute = function (k, v) { this._attrs[k] = String(v); };
  FakeElement.prototype.getAttribute = function (k) { return k in this._attrs ? this._attrs[k] : null; };
  FakeElement.prototype.hasAttribute = function (k) { return k in this._attrs; };
  FakeElement.prototype.append = function (child) { this.children.push(child); if (!this.firstElementChild) this.firstElementChild = child; };
  FakeElement.prototype.appendChild = FakeElement.prototype.append;
  FakeElement.prototype.remove = function () {};
  FakeElement.prototype.blur = function () {};
  FakeElement.prototype.focus = function () {};
  FakeElement.prototype.closest = function () { return null; };
  FakeElement.prototype.matches = function () { return false; };
  FakeElement.prototype.querySelector = function (sel) {
    if (sel === 'canvas') {
      if (!this._canvas) { this._canvas = new FakeCanvas(tt.createCanvas()); this._canvas.width = 160; this._canvas.height = 130; }
      return this._canvas;
    }
    if (!this._child) this._child = new FakeElement(sel);
    return this._child;
  };
  FakeElement.prototype.querySelectorAll = function () { return []; };
  FakeElement.prototype.addEventListener = function () {};

  var registry = {};
  var mainCanvas = new FakeCanvas(tt.createCanvas());
  registry.world = mainCanvas;
  registry.avatar = new FakeCanvas(tt.createCanvas());
  registry.avatar.width = 260; registry.avatar.height = 260;
  registry.hearts = new FakeElement('div');
  for (var i = 0; i < 3; i++) registry.hearts.append(new FakeElement('svg'));
  registry.safety = new FakeElement('div');
  registry.safety.append(new FakeElement('div'));
  registry.start = new FakeElement('button');
  registry.start.disabled = true; // 素材就绪后由 festival.js 打开

  var docListeners = {};
  G.document = {
    hidden: false,
    documentElement: new FakeElement('html'),
    getElementById: function (id) {
      if (!registry[id]) registry[id] = new FakeElement('div');
      return registry[id];
    },
    createElement: function (tag) {
      if (String(tag).toLowerCase() === 'canvas') return new FakeCanvas(tt.createCanvas());
      return new FakeElement(tag);
    },
    createTreeWalker: function () { return { nextNode: function () { return false; }, currentNode: null }; },
    querySelectorAll: function () { return []; },
    addEventListener: function (type, fn) { (docListeners[type] = docListeners[type] || []).push(fn); }
  };
  G.__dispatchDocument = function (type, event) {
    (docListeners[type] || []).forEach(function (fn) { fn(event || {}); });
  };

  /* ---------- 全局事件：游戏注册的 pointer/key/resize 由这里转发 ---------- */
  var listeners = {};
  G.addEventListener = function (type, fn) { (listeners[type] = listeners[type] || []).push(fn); };
  G.removeEventListener = function () {};
  G.__dispatch = function (type, event) {
    (listeners[type] || []).forEach(function (fn) { fn(event); });
  };

  /* ---------- 主循环：每帧游戏画完后叠加 Canvas UI（src/ui.js） ---------- */
  var nativeRaf = (typeof requestAnimationFrame === 'function' && requestAnimationFrame) ||
    (tt.requestAnimationFrame && tt.requestAnimationFrame.bind(tt)) ||
    function (fn) { return setTimeout(function () { fn(Date.now()); }, 16); };
  G.requestAnimationFrame = function (fn) {
    return nativeRaf(function (now) {
      fn(now);
      if (typeof G.__drawUI === 'function') {
        try { G.__drawUI(); } catch (e) { if (G.console) console.error(e); }
      }
    });
  };
  G.cancelAnimationFrame = typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame : clearTimeout;

  /* ---------- 触摸：先给 UI 按钮，没命中再转发给游戏滑动逻辑 ---------- */
  function touchEvent(t) {
    return {
      clientX: t.clientX, clientY: t.clientY, pointerId: t.identifier,
      isPrimary: true, isTrusted: true,
      target: { tagName: 'CANVAS', closest: function () { return null; }, matches: function () { return false; } },
      preventDefault: function () {}
    };
  }
  function onTouch(type) {
    return function (e) {
      var list = (type === 'pointerup' || type === 'pointercancel') ? (e.changedTouches || e.touches) : e.touches;
      if (!list || !list.length) return;
      var t = list[0];
      if (typeof G.__uiTouch === 'function' && G.__uiTouch(type, t.clientX, t.clientY)) return;
      G.__dispatch(type, touchEvent(t));
      if (type === 'pointerdown') G.__dispatchDocument('click', { isTrusted: true });
    };
  }
  tt.onTouchStart(onTouch('pointerdown'));
  tt.onTouchMove(onTouch('pointermove'));
  tt.onTouchEnd(onTouch('pointerup'));
  tt.onTouchCancel(onTouch('pointercancel'));

  /* ---------- 生命周期 / 尺寸变化 ---------- */
  if (tt.onHide) tt.onHide(function () { G.document.hidden = true; G.__dispatchDocument('visibilitychange'); });
  if (tt.onShow) tt.onShow(function () { G.document.hidden = false; G.__dispatchDocument('visibilitychange'); });
  if (tt.onWindowResize) tt.onWindowResize(function (res) {
    if (res && res.windowWidth) { G.innerWidth = res.windowWidth; G.innerHeight = res.windowHeight; }
    G.__dispatch('resize', {});
  });
})();

/* ===== src/language.js ===== */
'use strict';
/* 精简版只保留中文：translate 保留为直通函数，游戏逻辑里的调用不用改。 */
const english = false;
function translate(value) { return value; }
function indexLanguage() {}
function applyLanguage() {}

/* ===== src/scene.js ===== */
'use strict';
const $=s=>document.getElementById(s),view=$('world'),ctx=view.getContext('2d'),TAU=2*Math.PI;
let W,H,L,horizon,feet,D,P,brush=ctx;
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mod=(a,b)=>((a%b)+b)%b;
function resize(){
 W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,2,2300/Math.max(W,H));view.width=W*D;view.height=H*D;ctx.setTransform(D,0,0,D,0,0);
 L=Math.min(W*.292,H*.342);P=Math.min(H*.224,L*.79);feet=.807*H;horizon=H*(W<H?.327:.288);
}
resize();addEventListener('resize',resize);
function loadImg(src){let im=new Image;im.src=src;return im}
const bullImage=loadImg('niulai.jpeg');
let bull;
const niuReady=bullImage.decode().then(()=>{
 bull=surface(464,754,c=>{
   c.drawImage(bullImage,94,401,464,754,0,0,464,754);
   const im=c.getImageData(0,0,464,754),a=im.data;
   for(let i=0;i<a.length;i+=4){
     const x=i/4%464,y=Math.floor(i/1856);
     const color=Math.max(a[i],a[i+1],a[i+2])-Math.min(a[i],a[i+1],a[i+2]);
     if((x-233)**2/7000+(y-229)**2/3500<1)continue;
     a[i+3]=255*clamp(Math.max((color-13)/18,(205-a[i])/38))
   }
   c.putImageData(im,0,0)
 })
});
// Trace the supplied laughing pose in screenshot coordinates, omitting gallery controls.
// The screenshot ends above the feet, so draw the boots behind the torso.
const laughSource=loadImg('laugh.webp');
let laughPose;
const laughReady=laughSource.decode().then(()=>{
 laughPose=surface(510,620,c=>{
   c.scale(.37,.37);c.translate(-80,30);
   for(const x of [550,1110]){
     const foot=c.createLinearGradient(0,1320,0,1610);
     foot.addColorStop(0,'#e8ad55');foot.addColorStop(.72,'#bb813c');foot.addColorStop(1,'#554123');
     c.fillStyle=foot;c.beginPath();c.ellipse(x,1450,168,165,0,0,TAU);c.fill();
     const boot=c.createRadialGradient(x-85,1548,8,x-60,1610,126);boot.addColorStop(0,'#98774c');boot.addColorStop(1,'#513821');c.fillStyle=boot;c.beginPath();c.ellipse(x-52,1580,176,55,-.07,0,TAU);c.fill()
   }
   c.save();
   const outline=new Path2D('M387 7 Q558 -12 735 130 C934 194 1020 241 1101 354 C1188 476 1262 600 1325 727 C1414 897 1465 1068 1391 1221 C1310 1392 1103 1463 868 1435 Q561 1439 422 1315 L308 1161 C150 1046 85 921 148 697 Q201 505 293 424 Q151 306 195 167 Q225 62 387 7 Z');
   c.clip(outline);c.drawImage(laughSource,0,0);c.restore()
 });
 $('art').style.setProperty('--laugh-pose','url('+laughPose.toDataURL()+')')
});
const alps=loadImg('alps.webp'),frames=[];
function surface(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;brush=a.getContext('2d');draw(brush);brush=ctx;return a}
// Select the pose inside each supplied screenshot and key out the neutral backdrop when loading.
const crops=[[133,380,421,830],[110,493,534,599],[10,815,1229,1147],[184,767,1076,1230],[18,491,689,619],[0,395,680,791]];
const animals={},family=loadImg('family.png');
const familyReady=family.decode().then(()=>{
 const rects={dog:[787,1231,120,133],egg:[233,1066,107,121],cat:[745,1388,131,144],bunny:[704,1544,91,162],hen:[477,1383,133,149],mouse:[234,1216,123,143],bean:[498,1233,118,121],fish:[943,1534,112,145],puff:[232,1547,121,137],sigma:[919,1724,112,110]};
 for(const [key,[x,y,w,h]] of Object.entries(rects)){
   animals[key]=surface(w,h,c=>{
     c.drawImage(family,x,y,w,h,0,0,w,h);
     let image=c.getImageData(0,0,w,h),pixels=image.data;
     for(let i=0;i<pixels.length;i+=4){
       let r=pixels[i],g=pixels[i+1],b=pixels[i+2];
       pixels[i+3]=255*clamp(Math.max((Math.max(r,g)-b-6)/23,(185-Math.max(r,g,b))/45));
     }
     c.putImageData(image,0,0)
   })
 }
});
const ready=Promise.all(crops.map(async([x,y,w,h],i)=>{
 const img=loadImg('IMG_067'+i+([2,3].includes(i)?'.png':'.webp'));await img.decode();
 let ht=Math.min(620,h),wd=Math.round(ht*w/h);
 frames[i]=surface(wd,ht,c=>{
 c.drawImage(img,x,y,w,h,0,0,wd,ht);
 let data=c.getImageData(0,0,wd,ht),a=data.data;
 for(let j=0;j<a.length;j+=4){
 let r=a[j],g=a[j+1],b=a[j+2],chroma=Math.max(r,g)-b,brightness=Math.max(r,g,b);
 let fg=clamp((chroma-12)/26),dark=clamp((143-brightness)/37);
 a[j+3]=255*Math.max(fg,dark);
 }c.putImageData(data,0,0);
 });
}));
function path(d,col,stroke,width=1){let c=brush,p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.lineJoin='round';c.lineCap='round';c.stroke(p)}}
function box(x,y,w,h,col,r=0){let c=brush;c.fillStyle=col;if(!r)c.fillRect(x,y,w,h);else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}}
function dot(x,y,r,col,ry=r){let c=brush;c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.fill()}
function grad(x,y,X,Y,...colors){let g=brush.createLinearGradient(x,y,X,Y);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function star(x,y,r,col){let points=[];for(let i=0;i<10;i++){let a=i*Math.PI/5,rad=i%2?r*.5:r;points.push((x+Math.sin(a)*rad)+','+(y-Math.cos(a)*rad))}path('M'+points.join('L')+'Z',col)}
const tree=surface(280,465,c=>{
 c.translate(140,455);box(-15,-116,30,116,'#884841',7);
 for(let i=0;i<4;i++){
 c.save();c.translate(0,-36-i*83);c.scale(1-i*.145,1-i*.093);
 path('M0-222 Q-35-113-124-35 Q-148 2-70-14 Q-40 20-4 0 Q35 32 72-6 Q154 6 120-46 Q44-139 0-222',grad(-100,-120,120,-30,'#17938e','#0d727b','#143b68'));
 path('M0-223 Q-41-135-117-65 Q-143-29-100-26 Q-79-23-54-41 Q-32-4 2-25 Q31 8 58-37 Q130-13 123-51 Q120-65 85-99 Q32-161 0-223',grad(-10,-160,25,-11,'white','#eafaff','#9ecbff','#5389d0'));
 path('M-2-224Q-42-125-118-65Q-125-55-120-51Q-108-49-65-80Q-63-58-44-70Q-8-95 4-153Z','#fff');
 c.restore();
 }
});
const coin=surface(140,140,c=>{
 dot(70,74,63,'#e17905');dot(70,67,62,grad(26,9,96,129,'#fffacc','#ffe466','#ffa900'));dot(70,67,49,'#d98103');dot(71,70,47,grad(63,18,68,115,'#ffb100','#ffdc33'));star(70,72,41,'#e68c08');star(70,67,41,'#fffaa0');dot(29,31,6,'white',5)
});
const man=surface(270,355,c=>{
 c.translate(135,348);
 const ball=(y,r)=>{let g=c.createRadialGradient(-32,y-34,4,0,y,r);g.addColorStop(0,'white');g.addColorStop(.62,'#e5f6ff');g.addColorStop(1,'#86afeb');dot(0,y,r,g)};
 path('M-60-115L-116-173M-96-152L-122-149M58-114L117-179M95-151L98-180',null,'#733728',12);
 ball(-84,90);ball(-198,69);dot(-24,-211,8,'#132948');dot(22,-211,8,'#132948');
 path('M6-196L-57-179L3-176Q21-182 6-196','#ff7317');
 box(-72,-153,144,28,'#bd2335',14);box(-72,-158,144,26,'#ff4243',13);box(23,-140,26,69,'#e52a36',6);box(23,-94,26,10,'#fff6cf');
 for(let y of [-102,-64])dot(-4,y,8,'#26416b');
 c.translate(0,-244);c.rotate(.1);box(-59,-66,118,70,'#114068',10);box(-59,-32,118,18,'#ec403b');box(-82,-13,164,21,'#0f2e58',9);
});
const barrier=surface(340,154,c=>{
 for(let x of [36,273]){box(x,38,29,115,'#762f26',6);box(x,38,21,115,'#bd5931',6)}
 box(7,33,326,76,'#762f26',9);box(7,22,326,73,'#eb3938',8);
 for(let x=55;x<320;x+=77)path('M'+x+' 23 l32 0 -38 70 -32 0Z','#fff6df');
 box(3,13,334,20,'#b3ddff',10);box(3,8,334,19,'white',10);
 for(let x of [47,287])dot(x,61,6,'#5f3f3d');
 dot(170,54,51,'#bf2c2c');dot(170,49,49,'#ff7830');dot(170,49,43,'#fff');dot(170,49,38,'#ff7421');path('M150 52L170 30 190 52M170 34V70',null,'white',11)
});
const gate=surface(380,315,c=>{
 for(let x of [10,346]){box(x,15,24,300,'#134889',10);box(x,15,14,300,'#36aff8',8);box(x-8,274,39,41,'#133a75',8);box(x,150,24,32,'#fff');box(x,218,24,32,'#fff')}
 box(0,27,380,115,'#163274',15);box(0,18,380,111,grad(0,20,0,130,'#1bbffe','#1758cc'),14);
 box(1,11,378,21,'#bfe8ff',11);box(0,6,377,18,'white',12);
 for(let x of [85,190,295])path('M'+(x-30)+' 62l30 31 30-31',null,'white',16)
});
const flag=surface(126,230,c=>{
 box(8,8,8,221,'#345878');box(7,5,10,100,'#ff3932');dot(12,9,8,'#ffb114');path('M14 13Q60 2 121 41L14 81Z','#ff3b38');star(48,40,20,'#fff8d9')
});
const gondola=surface(156,188,c=>{
 path('M78 3V48M60 5H95',null,'#173f67',8);
 box(6,47,144,128,'#a12930',40);box(5,41,144,123,'#ff3d35',39);box(0,117,154,10,'#ffdfbe',5);box(11,57,132,54,'#192e54',19);
 for(let i=0;i<3;i++)box(16+42*i,61,38,44,grad(12,62,17,108,'#85e4ff','#236ab1'),9)
 box(22,36,112,12,'white',8);star(78,145,14,'#fff')
});
const flakes=Array.from({length:94},()=>[Math.random(),Math.random(),Math.random()]);
function snow(t,fast=false){
 for(let [a,b,r] of flakes){let x=mod(a+.017*Math.sin(b*35+t)+t*.007,1)*W,y=mod(b+t*(.02+.075*r)*(fast?2:1),1)*H;dot(x,y,.75+2*r*r,'rgba(255,255,255,'+(.28+r*.6)+')')}
}
function drawTex(img,x,y,w,h=w*img.height/img.width){if(img&&x+w*.5>0&&x-w*.5<W)ctx.drawImage(img,x-w*.5,y-h,w,h)}
function sky(t,d){
 let h=horizon+H*.145,w=Math.max(W*1.12,h*2.6);
 box(0,0,W,H,'#aae6ff');
 if(alps.naturalWidth)ctx.drawImage(alps,(W-w)/2+Math.sin(d*.009)*W*.05,0,w,h);
 let k=Math.min(W,H);
 path('M0 '+(.09*H)+' Q'+W*.45+' '+H*.28+' '+W+' '+H*.122,null,'#1c5276',1.7);
 for(let j=0;j<4;j++){
 let u=mod(t*.026+j/4,1),y=(.09*(1-u)**2+.56*(1-u)*u+.122*u*u)*H;
 ctx.save();ctx.translate(W*(.9*u+.1*u*u),y);ctx.rotate(.055*Math.sin(t*2+j));drawTex(gondola,0,k*.087,k*.072);ctx.restore()
 }
}
function project(z,x=0){
 let q=14/(14+z),a=(1-q);
 return [W*.5+L*(q*x+bend*a*a),horizon+(feet-horizon)*q+H*.036*Math.sin(z*.085+phase)*q*a*3,q*L]
}
let bend=0,phase=0;
function road(d){
 phase=d*.061;bend=Math.sin(d*.016)*.58;
 let start=project(98)[1];
 box(0,start-7,W,H,grad(0,start,0,H,'#bedffe','#fff','#dbefff'));
 for(let j=0;j<3;j++){
 let a=j-1.5,b=a+1;cStrip(98,-5,a,b,grad(0,start,0,H,j===1?'#a9d6fc':'#a3d2fa',j===1?'#f3fcff':'#e5f5ff',j===1?'#d4edff':'#c9e5ff'))
 }
 for(let x of [-1.5,-.5,.5,1.5]){
 let edge=Math.abs(x)>1;
 cStrip(98,-5,x-.016,x+.016,edge?'#62abed':'#acd7f5');
 cStrip(98,-5,x+.013,x+.031,'#fff');
 }
 for(let i=0;i<20;i++){
 let z=94-i*5-mod(d,5);
 if(z< -5)continue;
 for(let x of [-1.5,-.5,.5,1.5]){
 let edge=Math.abs(x)>1;
 cStrip(z+2.45,z,x-.022,x+.022,edge?'#348de0':'#fff')
 }
 let idx=Math.floor((z+d+.01)/5),x=Math.sin(idx*614.3)*1.43;
 cStrip(z+3,z,x,x+.017,'#ffffffbf');
 }
 box(0,start-9,W,H*.089,grad(0,start-10,0,start+H*.085,'#b4ddff','#c1e6ff00'));
}
function cStrip(z1,z2,x1,x2,col){
 let n=z1-z2>10?28:1;ctx.fillStyle=col;ctx.beginPath();
 for(let j=0;j<=n;j++){let a=project(14/((1-j/n)*14/(14+z1)+(j/n)*14/(14+z2))-14,x1);ctx.lineTo(a[0],a[1])}
 for(let j=n;j>=0;j--){let a=project(14/((1-j/n)*14/(14+z1)+(j/n)*14/(14+z2))-14,x2);ctx.lineTo(a[0],a[1])}
 ctx.fill()
}
function scenery(z,d){
 let n=Math.round((z+d)/5);
 for(let s of [-1,1]){
 let t=Math.sin(n*19.874+s*4);
 for(let i=0;i<2;i++){
 if((n+(s+1)+i)%3===1)continue;
 let [x,y,l]=project(z,s*(2.28+t*.29+i*1.25)),w=l*(.78+.29*t+i*.39);
 if(x+w/2<0||x-w/2>W)continue;
 ctx.globalAlpha=clamp(1-z*.009,.16,1);dot(x+w*.14,y,w*.51,'#6496d447',w*.079);if(g.stage===3&&i===0)drawTex(chalet,x,y,w*1.43);else drawTex(tree,x,y,w*(g.stage===2?1.38:1));ctx.globalAlpha=1
 }
 if(g.stage===4&&n%2===0){let [x,y,l]=project(z,s*1.73);drawTex(lantern,x,y,l*.52)}
 else if(n%3===0){let [x,y,l]=project(z,s*1.59);ctx.save();ctx.translate(x,y);ctx.scale(s,1);ctx.drawImage(flag,-l*.04,-l*.91,l*.5,l*.91);ctx.restore()}
 }
}
// Glowing pickup medallions and their matching airborne effects.
const prizes={};
for(const kind of ['fly','magnet'])prizes[kind]=surface(180,180,c=>{
 const fly=kind==='fly';
 dot(90,96,80,fly?'#0659ac':'#582490');
 dot(90,88,80,'#fff');dot(90,88,73,grad(38,18,122,165,...(fly?['#6bffff','#00acef','#254bdb']:['#efacff','#ab42ed','#5b28be'])));
 if(fly){
   for(let side of [-1,1]){
     c.save();c.translate(90,90);c.scale(side,1);
     path('M4 2 Q12-28 64-39 Q63-20 49-12 L58-14 Q53 2 39 7 L47 6 Q38 25 14 25Z','#fff','#247acc',3);
     c.restore()
   }
   star(90,94,36,'#e37f11');star(90,88,34,'#ffe543');star(90,86,20,'#fff59b')
 }else{
   c.translate(90,90);c.rotate(.32);c.lineCap='butt';
   for(const [color,w] of [['#553784',37],['#fff',32],['#ff2839',24]]){
     c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(-34,-43);c.lineTo(-34,7);c.arc(0,7,34,Math.PI,0,true);c.lineTo(34,-43);c.stroke()
   }
   for(let x of [-34,34])box(x-14,-44,28,24,'#d6f7ff',2)
   path('M-5 -39 L-16 -7 H-3 L-9 18 L17 -17 H4 L14 -39Z','#fff273')
 }
});
function medal(kind,x,y,l,t){
 const r=l*(.264+.014*Math.sin(5*t));
 let glow=ctx.createRadialGradient(x,y,0,x,y,r*1.75);
 glow.addColorStop(0,'#fff');glow.addColorStop(.57,kind==='fly'?'#28dcff87':'#c947ff80');glow.addColorStop(1,'#ffffff00');
 dot(x,y,r*1.75,glow);
 drawTex(prizes[kind],x,y+r,r*2);
 star(x+r*.72,y-r*.62,r*(.19+.09*Math.cos(6*t)),'white')
}
function coinAt(x,y,l,t,phase){
 let size=l*.21;
 dot(x,y,size*.67,'#ffef7e42');drawTex(coin,x,y+size*.5,size*(.32+.68*Math.abs(Math.cos(t*3.1+phase*.13))),size)
}
function drawPulls(g){
 for(const p of g.pulls){
   let f=p.age/p.duration,u=f*f*(3-2*f);
   let [x,y,l]=project(p.dist*(1-f),p.lane);
   let targetX=W/2+g.pos*L,targetY=feet-P*(g.alt+.48);
   let X=x+(targetX-x)*u,Y=(y-l*p.h)*(1-u)+targetY*u-Math.sin(f*Math.PI)*P*.54;
   ctx.save();ctx.globalAlpha=.65;dot(X+(x-X)*.16,Y-P*.04,l*.08,'#ffef81');ctx.restore();
   coinAt(X,Y,l,g.t,0)
 }
}
function wingPack(t){
 for(let side of [-1,1]){
   ctx.save();ctx.scale(side,1);ctx.translate(50,-88);
   ctx.rotate(-.14+.22*Math.sin(8*t));
   path('M-14 -20 Q15-48 100-72 Q92-45 70-36 L91-42 Q84-14 52-9 L72-11 Q57 15 8 18 L-10 13Z',grad(35,-50,63,18,'white','#d3fbff','#57c7ff'),'#177fc3',4);
   path('M6-8Q27-23 63-29 M9 3Q20-5 43-4',null,'#8dd8fe',4);
   ctx.restore()
 }
}
function airTrail(g,x,y){
 const strength=clamp(g.alt/1.1),tail=P*1.42*strength;
 if(tail<=1)return;
 ctx.save();
 for(let j=-2;j<=2;j++){
   let X=x+j*.122*P;
   let c=['#ff6172','#ffbe2f','#fff575','#49fbd3','#44bcff'][j+2];
   ctx.beginPath();ctx.moveTo(X,y-6);
   ctx.quadraticCurveTo(X+P*.13*Math.sin(g.t*5),y+tail*.55,X+j*.08*P+(g.pos-g.dir)*P*.5,y+tail);
   ctx.lineWidth=P*.123;ctx.strokeStyle=grad(0,y,0,y+tail,c,c+'00');ctx.stroke()
 }
 for(let i=0;i<12;i++){
   let progress=mod(i*.37+g.t*1.4,1);
   star(x+Math.sin(i*16)*P*.44,y+progress*tail,P*.061*(1-progress),'#fff')
 }
 ctx.restore()
}
const ballRunout=24;
function obstacle(o,z,t,visibility=1){
 if(o.k==='mini'){if(z> -1.5)missile(o,z,t);return}

 let k=o.k,[x,y,l]=project(k==="ball"?Math.max(z,0):z,o.x);ctx.save();ctx.globalAlpha=clamp((94-z)/22);
 // Behind the board, project toward the bottom of the view, not a fixed cutoff.
 if(k==='ball'&&z<0){
   // Continue below the board without crossing the perspective singularity.
   const u=clamp(-z/ballRunout);
   x+=o.x*L*.12*u;
   y+=u*(H-feet+L*1.42+24);
   l*=1+.42*u
 }else y+=H*.016*Math.min(0,z)**2;
 if(k!=='ramp'&&y-l*1.2>H+20){ctx.restore();return}
 if(o.struck!==undefined)ctx.globalAlpha*=.76+.24*Math.cos((t-o.struck)*32);
 if(!hazards[k]||['jump','duck','man'].includes(k))ctx.globalAlpha*=visibility;
 if(hazards[k]&&!['jump','duck','man'].includes(k)){drawHazard(o,z,t,x,y,l,visibility)}else if(animals[k]){
   const h=l*.55,cy=y-h*(.08+.05*Math.sin(t*5+o.z));
   dot(x,y,l*.29,'#3970be55',l*.06);
   drawTex(coin,x,y+l*.01,l*.58,l*.105);
   ctx.shadowColor='#fff';ctx.shadowBlur=5;
   drawTex(animals[k],x,cy,h*.96,h);
   star(x-h*.47,cy-h*.71,h*(.09+.04*Math.cos(7*t)),'#ffd027');
   star(x+h*.52,cy-h*.53,h*.11,'white')
 }else if(pets[k]){star(x,y-l*.34,l*.2,'#ffad26')
 }else if(isPower(k)){
   dot(x,y,l*.19,'#37629b50',l*.047);
   if(k==='fly'&&bull){
     ctx.translate(x,y-l*(.09+.047*Math.sin(5*t)));ctx.scale(l/200,l/200);
     dot(0,-71,86,'#51eaff55');wingPack(t);
     ctx.shadowColor='#eeffff';ctx.shadowBlur=7;
     ctx.drawImage(bull,-48,-156,96,156);star(56,-132,13,'#fff')
   }else medal(k,x,y-l*(.48+.053*Math.sin(4*t)),l,t)
 }else if(k==='coin'){
   const height=g.fly?Math.max(o.h,g.alt*P/L+.32):o.h;
   dot(x,y,l*.11,'#4175af44',l*.023);
   coinAt(x,y-l*(height+.037*Math.sin(t*4+o.z)),l,t,o.z)
 }else{
 dot(x,y,l*.48,'#3a78b544',l*.058);
 if(k==='ramp'){
 let [u,v,b]=project(z+4,o.x);v+=H*.016*Math.min(0,z+4)**2-b*.36;
 path('M'+(x-l*.48)+' '+y+'L'+(x+l*.48)+' '+y+'L'+(u+b*.48)+' '+v+'L'+(u-b*.48)+' '+v+'Z',grad(0,v,0,y,'#0087d8','#40e6ff'),'#0871cc',l*.02);
 for(let j=1;j<4;j++){let f=j/4,X=x+(u-x)*f,Y=y+(v-y)*f,w=(b*f+l*(1-f))*.19;path('M'+(X-w)+' '+Y+'l'+w+' '+(-(y-v)*.115)+' '+w+' '+((y-v)*.115),null,'white',l*.046)}
 }else if(k==='man')drawTex(man,x,y,l*.845);
 else if(k==='jump')drawTex(barrier,x,y,l*.96);
 else drawTex(gate,x,y,l*.995);
 }
 ctx.restore()
}
function player(g,t){
 let x=W/2+g.pos*L,dy=g.alt*P,y=feet-dy;
 let pct=g.air/g.duration,spin=g.flip?TAU*(.5+.5*Math.cos(Math.PI*pct)):0;
 if(g.flip&&g.turnAt!==null)spin+=TAU*(.5+.5*Math.cos(Math.PI*g.air/g.turnAt));
 let side=g.face,
 crouch=g.duck>0,hit=g.immune>.42;
 if(g.immune>0&&!hit&&Math.sin(t*33)<-.25)ctx.globalAlpha=.5;
 let h=P*(hit?.93:crouch?.535:g.air?.93:1),w=hit?h*.507:crouch?h*1.09:g.air?h*.95:h*.9;
 if(hit&&(g.lastHit==="失控车"||g.lastHit==="雪地车"))w=h*.87;
 let squash=.16*Math.sin(Math.PI*g.land/.3)*(g.land/.3);
 h*=1-squash;w*=1+squash*.42;
 dot(x,feet+4,L*.41,'#30599640',P*.11);
 if(g.fly)airTrail(g,x,y);
 if(g.fuseTime)formation(x,y,t);
 if(g.shield||g.magnet){
   ctx.save();ctx.lineWidth=P*.023;ctx.strokeStyle=g.shield?'#2ab4ff':'#b24ff2';
   ctx.globalAlpha=g.shield?.76:.48;
   ctx.beginPath();ctx.ellipse(x,y-.43*P,P*.60,P*(g.shield?.66:.20),0,0,TAU);ctx.stroke();ctx.restore()
 }
 if(g.joy>=g.charge){
 let halo=ctx.createRadialGradient(x,y-P*.5,P*.13,x,y-P*.5,P*.96);halo.addColorStop(0,'#fff484e6');halo.addColorStop(1,'#ffb40000');dot(x,y-P*.5,P*.96,halo)
 }
 ctx.save();ctx.translate(x,y-P*.41);ctx.rotate(spin+(g.dir-g.pos)*.26+(g.air?-.17*side:Math.sin(t*4)*.036));ctx.translate(0,P*.41);
 if(riding('bean'))ctx.scale(.77,.77);let s=P/200;ctx.scale(s,s);
 if(g.fly&&bull){
   const fit=Math.min(1,H*.326/(P*(g.rides.length?1.92:1.6)));ctx.scale(fit,fit);
   const bob=4*Math.sin(t*8);
   ctx.translate(0,12+bob);wingPack(t);
   ctx.drawImage(bull,-60,-183,120,195);
   ctx.translate(0,-151);ctx.scale(.78,.78)
 }else{
 if(g.fly)wingPack(t);
 path('M-116-17Q-113 7-76 9H81Q115 9 120-19Q109-29 89-22L-94-23Q-112-26-116-17','#93213e');
 path('M-116-20Q-101 0-78 0H77Q110 1 120-23Q100-28 88-23Q0-12-93-23Q-113-29-116-20',grad(0,-24,0,2,'#ffe290',wardrobe[outfit][2]),'#981640',2);
 path('M-94-20L-80-3M-80-20L-66-3',null,'#fffdce',6);star(94,-14,8,'#fff');
 }
 ctx.scale(1/s,1/s);
 // Each new companion slides under the rest of the stack.
 const count=g.rides.length;
 if(count){
   const jumpSquish=.12*Math.sin(Math.PI*g.rebound/.32);
   const step=P*(count===1?.52:count===2?.37:.29)*(1-jumpSquish);
   let base=-P*.045;
   for(let i=0;i<count;i++){
     const kind=g.rides[i],pet=animals[kind];
     let sway=Math.sin(t*7+i*.84),size=step*(1+sway*.03);
     let dx=P*.018*sway+(kind==='dog'?-size*.24:0);
     if(crouch){
       dx=P*(i-(count-1)*.5)*.32;
       size=P*.30
     }
     if(pet)drawTex(pet,dx,base,size*(kind==='dog'?1.47:1.11),size);
     if(!crouch)base-=size*(kind==='dog'?.50:.81)
   }
   if(crouch){base-=P*.225;w*=.81;h*=.57}
   else{let scale=1-.10*count;h*=scale;w*=scale*.87}
   ctx.translate(g.rides[count-1]==='dog'&&!crouch?P*.045:0,base+P*.067)
 }
 if(laughPose&&(t<g.laughUntil||t<g.recordUntil)&&!hit){
   const beat=Math.sin(31*(g.laughUntil-t));
   ctx.save();if(side>0)ctx.scale(-1,1);
   ctx.rotate(-.045*beat);
   dress(ctx,outfit,laughPose,0,-P*.05,h*(crouch?1.13:.86),h*(.94+.045*beat),crouch,true);
   ctx.restore();ctx.restore();ctx.globalAlpha=1;return
 }
 const stunt=g.flip&&g.turnAt!==null;
 if(stunt)w=h*1.08;
 const pose=frames[hit&&(g.lastHit==='失控车'||g.lastHit==='雪地车')?3:hit?0:(crouch||stunt)?2:side<0?5:1];
 let offset=Math.sin(t*9)*P*.015;
 if(pose)dress(ctx,outfit,pose,hit?0:side*P*.026,-P*.05,w,h+offset,crouch||stunt,side<0);
 ctx.restore();ctx.globalAlpha=1
}
// Distance drives the banks so replay and revival keep the same visibility.
function fogDensity(d){
 if(d<=1500)return 0;
 const strength=.52+.48*clamp((d-1500)/2000);
 const wave=.5-.5*Math.cos(TAU*(d-1500)/640);
 return strength*wave*wave*(3-2*wave)
}
function fogVisibility(z,speed,density){
 // At least the last second of travel stays clear, even during flight.
 const near=Math.max(24,speed);
 const x=clamp((z-near)/Math.min(38,91-near));
 return 1-.97*density*x*x*(3-2*x)
}
function valleyFog(g,density){
 const span=feet-horizon;
 const skyFog=ctx.createLinearGradient(0,horizon-H*.27,0,horizon+span*.48);
 skyFog.addColorStop(0,'#e4f3ff00');skyFog.addColorStop(.34,'#e4f3ffa6');
 skyFog.addColorStop(.55,'#f0faff');skyFog.addColorStop(.76,'#e4f3ffdc');
 skyFog.addColorStop(1,'#e4f3ff00');
 ctx.save();ctx.globalAlpha=density;box(0,0,W,H,skyFog);
 for(let i=0;i<5;i++){
   const x=W*(mod(g.t*.045+i*.39,1.8)-.4);
   const y=horizon+span*(.1+.11*Math.sin(i*4+g.t*.58));
   ctx.save();ctx.translate(x,y);ctx.scale(W*.5,span*(.17+.04*(i%3)));
   const wisp=ctx.createRadialGradient(0,0,0,0,0,1);
   wisp.addColorStop(0,'#ffffffa0');wisp.addColorStop(1,'#ffffff00');
   box(-1,-1,2,2,wisp);ctx.restore()
 }
 ctx.restore()
}
function render(g){
 let d=g.d,t=g.t;ctx.save();
 if(mode==='replay'&&replayZoom){
   const x=W/2+g.pos*L,y=feet-P*.5;
   ctx.translate(x,y);ctx.scale(1+replayZoom,1+replayZoom);ctx.translate(-x,-y)
 }
 if(g.shake>0)ctx.translate(Math.sin(t*125)*g.shake*18,Math.cos(t*106)*g.shake*12);
 const danger=g.chasing?clamp((15-g.gap)/15):0;
 if(danger>.01){ctx.translate(Math.sin(t*89)*danger*3,Math.sin(t*71)*danger*2)}
 if(g.zoom){
  const zoom=.087*Math.sin(g.zoom/.75*Math.PI);
  sky(t,d);box(0,feet,W,H-feet,'#def3ff');
  ctx.translate(W*.5*zoom,H*.48*zoom);ctx.scale(1-zoom,1-zoom)
 }
 sky(t,d);road(d);if(g.stage===1)ice(d);carve(g);
 for(let i=19;i>=0;i--)scenery(i*5-mod(d,5),d);
 weather(g);const conditions=climate(g);alpineSky(g,conditions);
 const fog=fogDensity(d)*(1-conditions.cave);if(fog>.001)valleyFog(g,fog);arena(g);
 for(let i=g.items.length-1;i>=0;i--){let o=g.items[i],z=o.z-d;
  if(o.k==="rear")continue;
  if(o.gone||z>94||z< -10)continue;
  if(z<0&&OBSTACLES.has(o.k))continue;
  const fade=conditions.cave*clamp((z-Math.max(20,g.speed*.95))/15);
  obstacle(o,z,t,(1-fade)*(fog?fogVisibility(z,g.speed,fog):1))
 }
 for(let p of g.fx){let a=p.life/p.max;ctx.globalAlpha=clamp(a*2);if(p.col==='gold')star(p.x,p.y,p.r*a,'#ffbf00');else dot(p.x,p.y,p.r*a,p.col)}
 ctx.globalAlpha=1;
 for(const lost of g.dropped){
   const u=lost.age/.62,h=P*.45*(1-u*.36);
   ctx.save();ctx.globalAlpha=1-u*u;
   ctx.translate(W/2+lost.x*L+lost.side*P*u*1.42,feet-P*lost.alt+P*(3.5*u*u-2.25*u-.16));
   ctx.rotate(lost.side*TAU*u*.7);
   const pet=animals[lost.k];if(pet)ctx.drawImage(pet,-h/2,-h/2,h,h);ctx.restore()
 }
 for(const o of g.items)if(o.k==='rear'&&o.locked&&o.z<d)rearCar(o);
 outgoingBalls(g);windScreen(g,danger);player(g,t);
 // Draw passed rails in front of the board so the rider passes underneath gates.
 for(let i=g.items.length-1;i>=0;i--){
   let o=g.items[i],z=o.z-d;
   if(o.k!=="rear"&&!o.gone&&z<0&&OBSTACLES.has(o.k))obstacle(o,z,t)
 }
 for(const o of g.items)if(o.k==='rear'&&o.locked&&o.z>=d)rearCar(o);
 drawPulls(g);snow(t,true);
 if(g.flip){
 for(let [u,v,r] of flakes.slice(0,38)){
 let k=mod(t*1.5+u,1),xx=Math.cos(v*TAU)*W*.76,yy=Math.sin(v*TAU)*H*.71;
 ctx.strokeStyle='#ffffffa8';ctx.lineWidth=r*4;ctx.beginPath();ctx.moveTo(W/2+xx*(.38+k),H/2+yy*(.38+k));ctx.lineTo(W/2+xx*(.48+k),H/2+yy*(.48+k));ctx.stroke()
 }}
 if(g.chasing)avalanche(g);
 for(const o of g.items)if(o.k==='rear'&&o.locked)rearBubble(o);
 extras(g);emotion(g);
 if(g.shake>0)box(0,0,W,H,'rgba(255,65,45,'+g.shake*.45+')');
 ctx.restore()
}

// The snow front follows the actual chase distance. Keep the centre unobstructed until impact.
const plume=surface(280,218,c=>{
 const lobes=[[127,116,81],[79,131,56],[184,124,68],[39,151,36],[227,157,49],[100,157,56],[168,161,52]];
 for(let [x,y,r] of lobes){
   let b=c.createRadialGradient(x-r*.27,y-r*.52,r*.21,x,y,r);
   b.addColorStop(0,'#fff');b.addColorStop(.58,'#deefff');b.addColorStop(1,'#90bdec');
   dot(x,y,r,b)
 }
 box(0,128,280,90,grad(0,128,0,216,'#9fcbff00','#c3e3ff'))
});
function avalanche(g){
 const near=1-g.shownGap/50,t=g.t,wall=H*(1.032-.217*near-.054*Math.pow(near,7));
 ctx.save();
 for(let row=0;row<2;row++){
   let w=Math.min(H*.36,W*.46)*(1+row*.28),h=w*.78;
   let count=Math.ceil(W/w*1.7)+4;
   let offset=(.33*Math.sin(t*.94+row*2)+.5)*w;
   let y=wall+row*H*.06;
   for(let i=-3;i<count;i++){
     let x=w*.59*i+offset;
     let sides=Math.pow(Math.abs((x+w*.5-W*.5)/W*2),2);
     let top=y-H*(.015*Math.sin(t*4+i*1.29)+.075*near*sides);
     ctx.drawImage(plume,x,top-h*.17,w,h)
   }
 }
 for(let [a,b,r] of flakes){
   let f=mod(t*(.6+r)+a*11,1),y=wall-H*(.04+near*.105)*f;
   dot((b+.02*Math.sin(13*a+t))*W,y,(.9+3*r)*(1-f),'#ffffffce')
 }
 ctx.restore()
}
function drawBurial(progress,reduced){
 const p=clamp(progress);
 const lift=s=>clamp(s)*clamp(s)*(3-2*clamp(s));
 const fade=1-lift((p-.70)/.30);
 ctx.save();
 if(reduced){
   ctx.globalAlpha=.52*lift(p/.48)*fade;
   box(0,0,W,H,'#d9edff');ctx.restore();return
 }
 const rise=lift(p/.63);
 const wall=H*(.89-1.16*rise);
 const size=Math.max(Math.min(W,H)*.37, W/11), stride=size*.57;
 ctx.globalAlpha=fade;
 box(0,Math.max(0,wall+size*.39),W,H,grad(0,wall,0,wall+H*.77,'#eaf8ff','#c3ddf7','#98bfe6'));
 for(let row=0;row<2;row++){
   let offset=(row*.42+Math.sin(p*6+row)*.19)*stride;
   for(let x=-size;x<W+size;x+=stride){
     let y=wall+row*size*.23+size*.12*Math.sin(x/size*3+p*12);
     ctx.drawImage(plume,x+offset,y-size*.24,size*(1+row*.16),size*.78)
   }
 }
 ctx.globalAlpha=fade*.85*lift(p/.13);
 for(let i=0;i<Math.min(36,flakes.length);i++){
   const [a,b,r]=flakes[i];
   const drift=p*(.06+a*.10);
   const x=(a+drift*(b<.5?-1:1))*W;
   const y=wall+H*(.26*b-(.04+.35*b)*rise);
   dot(x,y,1+r*(2+rise*3),'#fff')
 }
 ctx.restore()
}
function carve(g){
 let tracks=g.tracks;
 for(let i=1;i<tracks.length;i++){
  const from=tracks[i-1],to=tracks[i];
  if(!from.ground||!to.ground)continue;
  const z=from.d-g.d;if(z< -5)continue;
  let [x1,y1,l]=project(z,from.x),[x2,y2,b]=project(to.d-g.d,to.x);
  for(let j of [-1,1]){
   ctx.beginPath();ctx.moveTo(x1+j*l*.235,y1);ctx.lineTo(x2+j*b*.235,y2);
   ctx.lineCap='round';ctx.strokeStyle='#95c2e3';ctx.lineWidth=Math.max(2,l*.027);ctx.stroke();
   ctx.strokeStyle=wardrobe[outfit][3];ctx.lineWidth=Math.max(1,l*(outfit==='plain'?.016:.032));ctx.stroke()
  }
 }
}
function sunset(d){
 // Keep the sky bloom in sync with the cross-fade into the village.
 let k=ctx.globalAlpha;
 if(k<.01)return;
 ctx.save();ctx.globalAlpha=k;
 box(0,0,W,H,grad(0,0,0,H*.61,'#231677bb','#ed738966','#ffb760a6','#ffe4dc55'));
 let bloom=ctx.createRadialGradient(W*.66,H*.24,0,W*.66,H*.24,H*.32);
 bloom.addColorStop(0,'#fffbeab8');bloom.addColorStop(1,'#ffc04100');
 box(0,0,W,H*.6,bloom);ctx.restore()
}

/* ===== src/expedition.js ===== */
'use strict';
const zones=['晴雪山麓','蓝冰湖','雪松峡谷','晚霞小镇','极光山口','白风暴'];
const pets={dog:'奶狗',egg:'奶蛋',cat:'奶猫',bunny:'奶兔',hen:'奶鸡',mouse:'奶鼠',bean:'奶豆',fish:'奶鱼',puff:'奶屁'};
const DOG_INTERVAL=60;
const skills=['每 60 秒增加 20% 笑气','能挡两次撞击','吸附邻道奶币','空中再跳一次','按住上滑或跳跃键滑翔','奶币翻倍','缩小身体和碰撞范围','冰面提速，换道更稳','上场时笑气 +20%'];
const hazards={mini:'小 GG Bond',giant:'巨型雪球',rear:'失控车',jump:'木栏',duck:'横杆',man:'雪人',dudu:'肥嘟嘟',deer:'驯鹿',car:'雪地车',ball:'滚雪球',cable:'低空缆车',pine:'倒松',hole:'碎冰',pit:'断崖'};
const vault=new Set(['jump','pine','hole','pit']),moving=new Set(['deer','car','cable','dudu']);
const riding=k=>g.rides.includes(k);
const pick=a=>a[Math.floor(randomTrack()*a.length)];
function shuffle(list){let out=[];while(list.length)out.push(...list.splice(Math.floor(randomTrack()*list.length),1));return out}
function expedition(){
 return {seed:0,stage:0,petBag:[],dogAt:0,eggHp:0,usedHop:false,hopBase:0,iceVel:0,
  fusion:'',fuseTime:0,zoom:0,combo:0,maxCombo:0,perfects:0,points:0,mult:1,
  peril:false,scream:0,beat:0,closeCalls:0,lost:[],lastHit:'',lastHitT:-10,reason:'',rearAt:1100,duduVoice:-30,dodges:0,
  medals:[],banked:0,lastFrame:-1,duckAt:-2,jumpAt:-2,moveAt:-2,fromLane:0}
}
function zoneAt(d){
 if(courseIndex>=0)return courseIndex;
 const n=Math.floor(d/500);
 return n<6?n:Math.floor(Math.abs(Math.sin(n*43.771+g.seed)*4731)%6)
}
function newPet(){
 if(!g.petBag.length)g.petBag=shuffle([shuffle(['dog','hen','egg']),shuffle(['cat','mouse','bean']),shuffle(['puff','bunny','fish'])]).flat();
 let j=g.petBag.findIndex(k=>!riding(k));return g.petBag.splice(Math.max(0,j),1)[0]
}
function hazardType(z,i,type,weave){
 if(z<340||type==='ramp')return type;
 if(!weave&&z>=g.rearAt){
   g.rearAt=z+(g.tuning.slalom?230:320)+randomTrack()*100;
   return 'rear'
 }
 if(z>=g.duduAt){
   const spacing=g.tuning.slalom?(z>1600?110:175):(z>2000?145:235);
   g.duduAt=z+spacing+randomTrack()*95;return 'dudu'
 }
 if(weave)return pick(['deer','car','ball']);
 const pool=[['deer','ball'],['hole','hole','pit','deer'],['pine','pine','ball','deer'],['car','car','cable','pit'],['cable','pit','deer','ball'],['ball','pit','hole','pine']][zoneAt(z)];
 return i%3===1||randomTrack()<Math.min(.54,z/4400)?pick(z>1700?[...pool,'cable','ball','pine','car','deer','pit','hole']:pool):type
}
function specialRow(k,z,v,route){
 let safe=route??pick([-1,0,1]),blocked=[-1,0,1].filter(n=>n!==safe);
 const put=(type,lane,extra={})=>g.items.push({k:type,z,x:lane,...extra});
 if(moving.has(k)){
   let to=pick(blocked),from=to===0?pick([-1,1]):0;
   const other=blocked.find(n=>n!==to);
   if(from===other||g.tuning.slalom&&safe!==0)from=safe;
   // Start outside the lanes so a lock on the original lane still travels.
   if(k==='dudu')from=g.dir===0?(from<0?-1.94:1.94):-1.94*g.dir;
   put(k,to,{from,to,x:from});
   if(route!==undefined)put(pick(['man','ball']),other);
   else if(z>(g.tuning.slalom?500:1000))put(pick(['man','jump','duck','ball']),other);
 }else{
   if(k==='pit')safe=pick([-1,1]);
   for(let l of [-1,0,1])if(l!==safe)put(k,l);
   if(k==='pit'&&z>1200){
     const next=-safe;
     for(let l of [-1,0,1])if(l!==next)put('pit',l,{z:z+v*.84});
     trail(z-9,safe,3);trail(z+v*.63,next,3);return next
   }
 }
 const first=g.items.length;trail(z-9,safe,4);
 if(moving.has(k))for(let j=first;j<g.items.length;j++)g.items[j].guide=z;
 return safe
}
// Mark the destination first. The crossing is finished before the board enters the collision slab.
function moveObjects(){
 for(const o of g.items){
   if(o.gone)continue;
   if(o.k==='rear'){
     const eta=(o.z-g.d)/courseSpeed(o.z);
     if(!o.locked&&eta<=1.28){
       o.quote=Math.floor(Math.random()*carLines.length);
       o.x=g.dir;o.locked=true;
       for(const delay of [0,.23])for(const hz of [335,422])tone(hz,hz*.96,.20,.062,'square',delay)
     }
     continue
   }
   if(o.to===undefined)continue;
   const left=(o.z-g.d)/courseSpeed(o.z);
   if(!o.locked&&left<=1.48){
     o.locked=true;
     const target=g.dir;
     const blocked=g.items.some(b=>b!==o&&!b.follow&&b.z===o.z&&OBSTACLES.has(b.k)&&b.x===target);
     // Keep the second blocker fixed. Redirect only into an available lane.
     if(o.k==='dudu'&&target!==o.to){
       const exit=o.to;
       for(const b of g.items){
         if(b!==o&&b.z===o.z&&b.x===target&&OBSTACLES.has(b.k))b.x=exit;
         if(b.guide===o.z&&b.x===target)b.x=exit
       }
       o.to=target
     }else if(!blocked&&target!==o.to){
       const exit=o.to;o.to=target;
       for(const coin of g.items)if(coin.guide===o.z||coin.follow&&coin.z===o.z&&coin.x===target)coin.x=exit
     }
   }
   const f=clamp((1.48-left)/1.12);
   o.x=o.from+(o.to-o.from)*f*f*(3-2*f);
   if(o.k==='dudu'&&!o.called&&left<2.25){
     o.called=true;
     if(g.t-g.duduVoice>13){say('dudu');g.duduVoice=g.t}
   }
 }
}
function pressure(){
 if(g.gap<5)g.peril=true;
 if(g.peril&&g.gap>=10){
   g.peril=false;g.closeCalls++;const bonus=score(500);earn('escape');announce('绝境反击  +'+bonus,1.1);chime()
 }
 if(g.gap<1&&g.t>=g.scream){g.scream=g.t+6;laugh('air',true);tone(530,1600,.38,.13,'triangle')}
 if(g.gap>=30||g.t<g.beat)return;
 const critical=g.gap<5;
 g.beat=g.t+(critical?.30:g.gap<15?.58:.9);
 tone(critical?110:78,36,.28,critical?.22:.14,'sine');
 if(g.gap<15)tone(96,43,.16,.10,'sine',.14);
 if(critical)tone([220,330,440,330][Math.floor(g.t*3)%4],132,.23,.055,'triangle')
}
function fuse(){
 if(g.fuseTime)return;
 const trio=(...keys)=>keys.every(riding);
 let name=trio('puff','bunny')?'洲际弹道奶蛙':trio('dog','hen','egg')?'奶家战机':trio('cat','mouse','bean')?'超级吸金':g.rides.length===3?'奶家集结 · 笑气 +20%':'';
 if(!name)return;
 g.fusion=name;g.fuseTime=5;g.zoom=.75;score(600);
 if(name==='超级吸金')g.magnet=8;
 else if(name==='奶家战机'||name==='洲际弹道奶蛙')activate('fly');
 else addJoy(g.charge/5);
 earn('form');chime();burst(35,'gold',.6);announce(name+'！',1.5)
}
let holding=false;
function tickExtras(dt){
 let stage=zoneAt(g.d);
 if(g.stage!==stage){g.stage=stage;announce(zones[stage],1.15)}
 if(g.d>=3000)earn('tour');
 for(const k of ['fuseTime','zoom'])g[k]=Math.max(0,g[k]-dt);
 if(riding('dog')&&g.t>=g.dogAt&&!g.fly){
   g.dogAt=g.t+DOG_INTERVAL;announce('奶狗助笑 +20%',.75);addJoy(g.charge/5);burst(16,'gold')
 }
 if(stage===1&&!riding('fish')&&!g.fly&&!g.air){
   g.iceVel+=((g.dir-g.pos)*235-24*g.iceVel)*dt;
   g.pos=clamp(g.pos+clamp(g.iceVel,-6.3,6.3)*dt,-1,1)
 }else{
   g.iceVel=0;g.pos+=clamp(g.dir-g.pos,-dt*6.65,dt*6.65)
 }
 const wind=climate(g);
 if(wind.gain&&wind.type===3&&!g.fly)g.pos=clamp(g.pos+(g.seed%2?1:-1)*dt*wind.gain*2.5,-1,1);
 moveObjects()
}
function passed(o){
 if(o.struck!==undefined||g.fly||g.shield||g.immune||g.flip)return;
 const x=o.to??o.x,dist=Math.abs(x-g.pos);
 if(o.k==='dudu'&&dist>.55){g.dodges++;earn('dodge')}
 const late=dist<.51&&(vault.has(o.k)?g.t-g.jumpAt<.34:(o.k==='duck'||o.k==='cable')&&g.t-g.duckAt<.30);
 const skim=Math.abs(x-g.fromLane)<.5&&g.t-g.moveAt<.28&&dist>.5;
 if((!late&&!skim)||o.z===g.scoredRow)return;
 g.scoredRow=o.z;g.combo++;g.maxCombo=Math.max(g.maxCombo,g.combo);g.perfects++;
 score(100*g.mult);escapeBy(2.5);burst(10,'gold',.48);tone(780,1520,.24);
 if(g.combo===10)earn('perfect');
 addJoy(5);
 if(g.combo%50===0){
   addJoy(g.charge);announce(g.combo+' 次连续完美闪避 · 笑气已满',1.15)
 }else announce('完美 ×'+g.combo,.55)
}

/* ===== src/summit.js ===== */
'use strict';
const villain=loadImg('dudu.jpeg');
let rival;
const rivalReady=villain.decode().then(()=>{
 rival=surface(620,758,c=>{
   c.drawImage(villain,54,398,620,758,0,0,620,758);
   let im=c.getImageData(0,0,620,758),a=im.data;
   for(let i=0;i<a.length;i+=4){
     const x=i/4%620,y=Math.floor(i/2480);
     if(y>140&&y<230&&x>206&&x<353)continue;
     a[i+3]=255*clamp((a[i]-a[i+2]-17)/31)
   }
   c.putImageData(im,0,0)
 })
}).catch(()=>{});
const chalet=surface(340,320,c=>{
 c.translate(170,312);box(-126,-190,252,190,'#793b43',12);
 for(let j=0;j<7;j++)box(-125,-174+25*j,250,20,'#ad5341',3);
 box(58,-255,40,100,'#923d34');box(53,-264,50,14,'white',7);
 path('M-154-150L0-300 154-150Z','#8a392e','#612c40',15);
 path('M-148-159L0-286 148-159',null,'#a1d4ff',42);path('M-148-172L0-299 148-172',null,'white',32);
 for(let x of [-80,0,80]){
   box(x-30,-112,60,85,'#522238',6);box(x-24,-105,48,70,grad(0,-100,0,-35,'#fffac2','#ff9325'),4);
   box(x-3,-105,6,70,'#954a33');box(x-25,-79,50,6,'#954a33');box(x-34,-36,68,12,'#ecfbff',6)
 }
 dot(0,-197,29,'#673039');dot(0,-197,22,'#ffe785');star(0,-197,22,'white')
});
const lantern=surface(140,380,c=>{
 box(64,95,12,280,'#182c57');box(54,328,32,52,'#17315e',5);
 box(41,44,58,81,'#172d52',8);box(49,49,42,65,'#fff6a4',9);
 path('M25 50L70 8 115 50Z','#16355b');dot(70,32,37,'white',9);
 let glow=c.createRadialGradient(70,80,0,70,80,70);glow.addColorStop(0,'#fffba8');glow.addColorStop(1,'#ffc84100');dot(70,80,70,glow)
});
const deerPic=surface(240,300,c=>{
 c.translate(120,293);
 for(const s of [-1,1]){
   c.save();c.scale(s,1);
   path('M32-198 Q86-223 68-276M63-228Q107-232 105-265M47-215L36-251',null,'#633127',14);
   dot(66,-188,37,'#984622',18);box(24,-84,24,84,'#592b2f',10);c.restore()
 }
 dot(0,-81,62,'#994825',66);dot(0,-64,40,'#f3b67c');box(-62,-126,124,27,'#f43534',12);dot(0,-108,12,'#ffdd26');
 dot(0,-171,77,grad(0,-220,0,-127,'#e6994d','#ad5226'),62);
 for(let x of [-31,31]){dot(x,-181,12,'#381a23',16);dot(x-3,-186,4,'white')}
 dot(0,-144,45,'#ffdaaf',28);dot(0,-153,22,'#d9002b',18);dot(-7,-160,6,'white')
});
const truck=surface(300,265,c=>{
 for(let x of [32,212])box(x,162,56,100,'#18334a',18);
 box(31,38,238,149,'#bc372e',42);box(42,48,216,115,'#ff8541',32);box(59,64,182,79,grad(0,61,0,135,'#81d6fc','#173361'),22);
 box(98,23,104,17,'#202e58',6);box(129,6,42,25,'#ff381d',12);
 box(9,139,282,83,'#ee4225',25);box(87,161,126,46,'#163658',10);
 for(let x of [49,251]){dot(x,176,24,'#ffc02e');dot(x,176,18,'#fffbd3')}
 box(4,210,292,30,'#234976',10);
 for(let j=0;j<8;j++)path('M'+(20+j*35)+' 211h16l-9 27h-16Z','#ffca34')
});
const boulder=surface(240,240,c=>{
 const f=c.createRadialGradient(78,59,6,120,120,115);f.addColorStop(0,'#ffffff');f.addColorStop(.65,'#e1faff');f.addColorStop(1,'#5084cb');
 dot(120,120,113,f);path('M50 155Q57 202 146 182M155 69Q173 65 174 100',null,'#97c6e7',14);
 dot(86,78,27,'#fff',17);dot(47,126,10,'#b7d7f5')
});
function alertMark(l,dir){
 const r=l*.112;dot(0,0,r*1.18,'white');dot(0,0,r,'#ea3146');
 if(dir){ctx.save();ctx.scale(dir,1);path('M'+(-r*.53)+' 0H'+(r*.52)+'M0 '+(-r*.48)+'L'+(r*.54)+' 0L0 '+(r*.48),null,'white',r*.27);ctx.restore()}
 else{box(-r*.13,-r*.64,r*.26,r*.87,'white',2);dot(0,r*.53,r*.14,'white')}
}
function drawHazard(o,z,t,x,y,l,visibility=1){
 const k=o.k,left=z/courseSpeed(o.z);
 if(k!=='dudu'&&z>0&&left<2.4&&(o.to===undefined||o.locked)){
   const dest=o.to??o.x;
   cStrip(z+1.35,Math.max(-.2,z-Math.min(z,5)),dest-.44,dest+.44,'rgba(255,35,67,'+(.28+.09*Math.sin(t*10))+')');
   if(o.to!==undefined&&o.x!==o.to){
     const [u,v]=project(z,dest);
     ctx.save();ctx.translate(u,v-l*.25);alertMark(l,Math.sign(o.to-o.from));ctx.restore()
   }
 }
 // Keep lane warnings above the mist.
 ctx.globalAlpha*=visibility;
 ctx.translate(x,y);ctx.scale(l/200,l/200);
 if(k==='hole'||k==='pit'){
   const a=clamp((1.65-left)*1.35,.2,1);
   ctx.scale(1,a);
   path('M-97 -26l35 4 24 -9 42 7 35 -6 57 5 5 43 -24 7 -22 -5 -59 13 -46 -10 -33 6 -17 -8Z',grad(0,-24,0,22,'#081435','#145893','#45e1ff'),'#6898c6',5);
   path('M-96 -24L-63 -19 -37 -28 5 -21 44 -27 95 -23M-93 22L-82 28 -47 20 -8 31 55 19 78 24 98 16',null,'white',7);
   for(let j=-74;j<=79;j+=46)path('M'+j+' -21l8 24 11 -24Z','#b2f6ff');
   ctx.translate(0,-51);alertMark(150);return
 }
 dot(0,-2,85,'#29579757',13);
 if(k==='dudu'){
   const jump=38*Math.sin(Math.PI*clamp((1.48-left)/1.12));
   ctx.translate(0,-jump);ctx.rotate(Math.sin(t*7)*.095);
   ctx.scale(o.to>o.from?-1:1,1);
   if(rival)ctx.drawImage(rival,-80,-193,160,196);else ctx.drawImage(man,-82,-199,164,199);
   path('M-36-152l13 5M-2-148l-11 5',null,'#842e1b',4);
   ctx.translate(0,-216);alertMark(182)
 }else if(k==='deer'){ctx.drawImage(deerPic,-81,-202-8*Math.sin(t*12),162,202)}
 else if(k==='car'){ctx.drawImage(truck,-95,-166,190,168);dot(0,-153,17+6*Math.sin(t*18),'#ffe13a99')}
 else if(k==='cable'){
   box(-3,-810,6,613,'#143257');ctx.drawImage(gondola,-92,-309,184,224);
   path('M-22-145L0-124 22-145',null,'white',10)
 }else if(k==='pine'){
   const fall=clamp((1.6-left)*1.18);
   ctx.translate(-89,-30);ctx.rotate(fall*Math.PI*.5);ctx.drawImage(tree,-51,-187,102,195);
   ctx.rotate(-fall*Math.PI*.5);ctx.translate(90,-67);alertMark(155)
 }else if(k==='ball'){
   const angle=t*4+o.z-.24*Math.min(0,z);
   ctx.translate(0,-86);ctx.rotate(angle);ctx.drawImage(boulder,-92,-92,184,184);ctx.rotate(-angle);if(z>=0)alertMark(213)
 }
}
function ice(d){
 cStrip(95,-5,-1.49,1.49,grad(0,horizon,0,H,'#51b7e550','#00c1f680','#209cdaaa'));
 for(let i=0;i<16;i++){
   let z=i*4-mod(d,4),n=Math.floor((z+d)/4),x=Math.sin(n*27)*1.24;
   let [u,v,l]=project(z,x);ctx.save();ctx.translate(u,v);ctx.scale(l/150,l/150);
   path('M-32-4L6 2 36 -12M6 2L-9 18',null,'#e3ffffa8',2);ctx.restore()
 }
}
function weather(game){
 let f=mod(game.d,500);
 for(const [s,a] of [[zoneAt(Math.max(0,game.d-65)),1-clamp(f/65)],[game.stage,clamp(f/65)]]){
 if(s===0||!a)continue;
 ctx.save();ctx.globalAlpha=a;
 if(s===2)box(0,0,W,H,grad(0,0,0,H,'#11665066','#08606031','#11447721'));
 if(s===3){ctx.save();ctx.globalAlpha=a;sunset(game.d);ctx.restore()}
 if(s===4){
   box(0,0,W,H,grad(0,0,0,H,'#081244fc','#14235dc4','#364c97a1','#1560a162'));
   for(let i=0;i<3;i++){
     ctx.beginPath();
     for(let x=0;x<=W+12;x+=12){
       const y=H*(.14+i*.048+.045*Math.sin(x/W*6+game.t*.39+i*.87)+.022*Math.sin(x/W*11));
       ctx.lineTo(x,y)
     }
     ctx.lineTo(W,0);ctx.lineTo(0,0);ctx.closePath();ctx.fillStyle=grad(0,0,0,H*(.2+i*.05),'#78ffff00',['#63ffbebd','#00ecff8f','#d899ff96'][i]);ctx.fill()
   }
   for(let [u,v,r] of flakes)dot(W*u,H*v*.28,1+r,'#fff9');
 }
 if(s===5)box(0,0,W,H,grad(0,0,0,H,'#516992d9','#b4cceec2','#becde44d'));
 ctx.restore()
 }
}
function windScreen(game,risk){
 if(game.stage===5){
   box(0,0,W,H*.60,grad(0,0,0,H*.60,'#c5dcf966','#d7e9ffa0','#e9f4ff00'));
   ctx.beginPath();
   for(const [u,v,r] of flakes){let x=W*mod(u-game.t*(.5+r),1),y=H*mod(v+game.t*.44,1);ctx.moveTo(x,y);ctx.lineTo(x+r*28,y-7)}
   ctx.strokeStyle='#fff9';ctx.lineWidth=2;ctx.stroke()
 }
 if(risk){
   const f=ctx.createRadialGradient(W*.5,H*.5,H*.16,W*.5,H*.5,Math.hypot(W,H)*.53);
   f.addColorStop(0,'#ffffff00');f.addColorStop(1,game.gap<5?'#ff5161c9':'#ffffffff');
   ctx.save();ctx.globalAlpha=.32+.5*risk;box(0,0,W,H,f);ctx.restore()
 }
}
// Reuse the original wardrobe key so existing purchases carry over.
const officerImage=loadImg('officer.webp');
let officer;
const officerReady=officerImage.decode().then(()=>{
 officer=surface(448,600,c=>{
   c.scale(.34,.34);
   for(const x of [383,920]){
     c.fillStyle='#1d2945';c.fillRect(x-153,1420,306,274);
     c.fillStyle='#10182b';c.beginPath();c.ellipse(x-24,1690,195,66,0,0,TAU);c.fill()
   }
   c.save();c.clip(new Path2D('M454 0H855Q1194 177 940 264L932 330L1017 609L1058 692Q1212 737 1217 787Q1353 900 1279 1153L1242 1275L1234 1439Q1127 1525 667 1522Q166 1526 116 1412L0 1374V982Q34 891 148 796L183 748Q181 664 272 680L322 709L353 608L394 329L346 324L389 302L384 229Q171 139 454 0Z'));
   c.drawImage(officerImage,0,0);c.restore()
 })
});
function dress(c,key,pose,x,y,w,h,low,left){
 if(!pose)return;
 const laughing=pose===laughPose;
 const leftProfile=left&&pose===frames[5];
 let old=brush;brush=c;c.save();c.translate(x,y);
 if(key==='race'&&officer&&!laughing){
   if(!left)c.scale(-1,1);
   const span=low?h*.99:h*.75;
   c.drawImage(officer,-span/2,-h,span,h);c.restore();brush=old;return
 }
 if(key==='pink'&&frames[1]){
   if(!peach.has(pose)){
     const im=surface(pose.width,pose.height,b=>{
       b.drawImage(pose,0,0);let pixels=b.getImageData(0,0,pose.width,pose.height),q=pixels.data;
       for(let i=0;i<q.length;i+=4)if(q[i]>q[i+2]+14&&q[i]>q[i+1]&&q[i]>120){
         const green=q[i+1];q[i+1]=green*.58+q[i+2]*.32;q[i+2]=green*.8+q[i+2]*.21
       }
       b.putImageData(pixels,0,0)
     });
     peach.set(pose,im);brush=c
   }
   pose=peach.get(pose)
 }
 if(key==='sigma'&&animals.sigma&&!low&&!laughing)c.drawImage(animals.sigma,-w*.57,-h,w*1.14,h);
 else c.drawImage(pose,-w/2,-h,w,h);
 c.filter='none';
 if(laughing){c.translate(-.302*w,-.845*h);c.rotate(-.21);c.scale(w/198,h/218)}
 else{
   // The left-facing sprite is a separate crop: its crown and eyes sit right of center.
   let headX=low?0:left?-.093:-.076,headY=low?.83:.89;
   if(leftProfile&&(key==='noel'||key==='space'))headX=.11;
   if(leftProfile&&(key==='cool'||key==='pink')){
     headX=.057;
     if(key==='cool')headY=.91;
   }
   c.translate(headX*w,-headY*h);c.scale(h/200,h/200)
 }
 if(key==='noel'){
   path('M-27 -17Q-5 -69 46 -12Q15 -26 26 -13Z','#e52637','#a41b2f',2);
   box(-30,-21,59,12,'white',6);dot(46,-12,9,'#fff')
 }
 if(key==='space'){dot(0,0,43,'#6ee0ff38');c.beginPath();c.arc(0,0,41,0,TAU);c.lineWidth=6;c.strokeStyle='#fbffff';c.stroke();dot(-22,-18,5,'white',10);box(-24,29,48,10,'#136eb4',5)}
 if(key==='race'&&officer&&laughing)c.drawImage(officer,88,0,286,116,-36,-47,72,29);
 if(key==='cool'){
   c.rotate(left?-.075:.075);
   box(-31,-9,65,5,'#11192c',2);
   for(let i of [-29,5]){box(i,-8,24,17,'#11192c',6);box(i+5,-5,12,2,'#66d4ff',2)}
 }
 if(key==='pink'){dot(-22,10,6,'#ff69a5',3);dot(22,10,6,'#ff69a5',3)}
 c.restore();brush=old
}

const peach=new WeakMap();
function formation(x,y,t){
 ctx.save();ctx.translate(x,y);ctx.scale(P/200,P/200);
 if(g.fusion==='奶家战机'){
   for(let j of [-1,1]){
     ctx.save();ctx.scale(j,1);
     path('M40 -54L162 4 175 35 28 4Z',grad(0,-44,0,26,'#ffffff','#5ecaff','#2863cb'),'#134685',4);
     box(92,-25,35,56,'#19477b',14);box(98,-22,24,49,'#83dcff',10);
     dot(110,40,10,'#ffc433',17+6*Math.sin(t*29));star(148,12,13,'#fff');ctx.restore()
   }
 }else if(g.fusion==='洲际弹道奶蛙'){
   for(let j of [-1,1]){
     ctx.save();ctx.scale(j,1);box(74,-93,43,104,'#e93739',20);
     box(78,-65,35,55,'white',4);star(95,-37,15,'#ffae1f');
     path('M78 9L95 90 111 9Z',grad(0,9,0,90,'#fff67b','#ff4a09'));ctx.restore()
   }
 }else{
   for(let j=0;j<10;j++){
     const a=j*TAU/10+t*4;
     star(141*Math.cos(a),-110+124*Math.sin(a),11+4*Math.sin(t*9+j),'#ffdb32')
   }
 }
 ctx.restore()
}

// The row stores the overtaking point. Negative depth starts below the board.
const paintRunaway=()=>surface(300,240,c=>{
 for(const x of [19,217])box(x,148,64,90,'#122343',16);
 box(20,5,260,201,'#862138',40);
 box(25,3,250,188,grad(0,0,0,192,'#ffcc4c','#ff4621','#c11f28'),36);
 box(42,27,216,90,'#182544',20);
 box(50,34,200,73,grad(0,30,0,110,'#77e0ff','#173b66'),15);
 path('M74 39H119L77 100H56Z M135 39H153L111 100H93Z','#fff4');
 box(8,135,284,71,'#be2325',16);
 for(const x of [17,204]){
   box(x,145,79,37,'#691633',9);box(x+5,149,69,26,'#ff3042',6);
   box(x+9,153,61,9,'#ffecae',4)
 }
 box(100,146,100,43,'#ffda55',6);c.fillStyle='#402241';c.font='900 29px sans-serif';c.textAlign='center';c.fillText('失控',150,178);
 box(6,195,288,22,'#233957',10);
 for(let i=0;i<9;i++)path('M'+(23+i*31)+' 197h13l-10 17h-13Z','#ffcb3c')
});
let runaway=paintRunaway();
function rearProjection(delta,eta,lane){
 const depth=delta<0?-Math.min(6,eta*8):delta*.83;
 const [x,y,l]=project(depth,lane);
 return [x,y+(eta>0?H*.02*depth*depth:0),l]
}
function rearCar(o){
 const delta=g.d-o.z,eta=-delta/courseSpeed(o.z);
 ctx.save();
 if(delta<0){
   const X=W/2+L*o.x,Y=feet+H*.07;
   cStrip(7,-4,o.x-.43,o.x+.43,'rgba(253,44,25,'+(.27+.11*Math.cos(g.t*18))+')');
   const size=Math.min(L*.85,130);
   const y=feet-P*1.24;
   box(X-size*.5,y-size*.2,size,size*.36,'#af1727',10);
   ctx.fillStyle='white';ctx.textAlign='center';ctx.font='900 '+size*.158+'px sans-serif';ctx.fillText('后车来袭',X,y+size*.035,size*1.13);
   for(let j=0;j<3;j++){
     let b=Y-(j+mod(g.t*4,1))*L*.135;
     path('M'+(X-L*.16)+' '+b+'l'+L*.16+' '+(-L*.09)+' '+L*.16+' '+L*.09,null,'#fff',L*.042)
   }
 }
 if(eta<.62){
   const [x,base,l]=rearProjection(delta,eta,o.x);
   ctx.globalAlpha=clamp((70-delta)/34);
   dot(x,base,l*.45,'#102c5360',l*.086);
   drawTex(runaway,x,base,l*.86);
   for(const side of [-1,1]){
     dot(x+side*l*.27,base-l*.226,l*.113,'rgba(255,33,12,'+(.4+.32*Math.sin(g.t*23))+')',l*.065);
     if(delta>0)dot(x+side*l*.27,base+l*.04,l*.12,'#fff9',l*.063)
   }
 }
 ctx.restore()
}

// Draw after snow and rider so the one-line caption stays legible during a pass.
const carLines=[
 ['你有这么好的车为什么不早点告诉我','Why didn’t you tell me you had a car this nice?'],
 ['啊啊啊这个这个','Ahhh… this, this…'],
 ['1000万以内最好的车！','The best car under 10 million yuan!']
];
function rearBubble(o){
 const delta=g.d-o.z,eta=-delta/courseSpeed(o.z);
 if(eta>.57||delta>=64)return;
 const [x,y,l]=rearProjection(delta,eta,o.x);
 const line=carLines[o.quote??0][0];
 ctx.save();
 ctx.globalAlpha=clamp((.57-eta)/.12)*clamp((64-delta)/18);
 const font=clamp(Math.min(W*.042,H*.039),12,21);
 ctx.font='900 '+font+'px "PingFang SC","Microsoft YaHei",sans-serif';
 const w=Math.min(W-28,ctx.measureText(line).width+font*1.65),h=font*1.95;
 const space=l*.45+w/2+14;
 const side=x+space+w/2<W-14?1:x-space-w/2>14?-1:0;
 const X=clamp(x+side*space,w/2+14,W-w/2-14);
 const Y=clamp(y-(side?l*.43:l*.71+h*.5+12),H*.29,feet-P*(side?.52:1.49)-h/2);
 const navy='#122d52',cream='#fff7d1';
 box(X-w/2-2,Y-h/2-2,w+4,h+7,navy,h*.43);
 box(X-w/2,Y-h/2,w,h,cream,h*.4);
 const tx=side?X-side*w/2:clamp(x,X-w/2+h*.55,X+w/2-h*.55);
 ctx.save();ctx.translate(tx,side?Y:Y+h/2);ctx.rotate(side*Math.PI/2);
 path('M-10 -1L0 14 10 -1',navy);
 path('M-9 -3L0 9 9 -3',cream);ctx.restore();
 ctx.fillStyle=navy;ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(line,X,Y+1,w-font*1.15);
 ctx.restore()
}

/* ===== src/main.js ===== */
'use strict';
const get=(k,d)=>{try{return localStorage.getItem('nw.'+k)??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem('nw.'+k,v)}catch{}};
let mode='home',g,best=Number(get('best',0)),muted=get('muted','0')==='1',ac,output,voice,lastVoice=-5;
let chaseMode=get("mode","avalanche")==="avalanche";
const levels={
 easy:{title:'轻松',speed:.90,interval:1.37,first:100,spacing:175,lateGain:.14,desc:'起步稍慢，留出换道时间。坐骑和道具至少间隔 175 米。'},
 normal:{title:'标准',speed:1.10,interval:1.14,first:135,spacing:235,lateGain:.22,desc:'后半程连续换道、跳跃和下蹲。坐骑和道具至少间隔 235 米。'},
 hard:{title:'极限',startKmh:170,speed:1.46,interval:.82,first:200,spacing:360,lateGain:.30,
   lead:32,charge:180,firstRival:450,rampEvery:10,buildUp:400,slalom:true,
   desc:'170 km/h 起步，全程加速。180 点笑气可释放冲击波，坐骑和道具至少间隔 360 米。'}
};
const tracks=['free','slope','lake','forest','town','aurora','storm'];
let courseIndex=-1; // 精简版固定混合赛道
const courseId=()=>tracks[courseIndex+1];
let difficulty=get('level','normal');
if(!Object.hasOwn(levels,difficulty))difficulty='normal';
const recordKey=()=> 'ranked.'+(courseIndex>=0?courseId()+'.':'')+(chaseMode?'chaseBest':'best')+(difficulty==='normal'?'':'.'+difficulty);
function selectLevel(level){
 difficulty=level;save('level',level);
 for(let key of Object.keys(levels))$(key).setAttribute('aria-pressed',String(key===level));
 selectMode(chaseMode)
}
function selectMode(chase){
 chaseMode=chase;
 save('mode',chase?'avalanche':'classic');
 best=Number(get(recordKey(),0));label('badge',levels[difficulty].title);
 $('best').textContent=best;
 $('classic').setAttribute('aria-pressed',String(!chase));
 $('avalanche').setAttribute('aria-pressed',String(chase))
}
$('classic').onclick=()=>selectMode(false);
$('avalanche').onclick=()=>selectMode(true);
selectLevel(difficulty);
const clips={},audioData={},decoded={};
let wind,filter;
function initWind(){
 let b=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),data=b.getChannelData(0);
 for(let j=0;j<data.length;j++)data[j]=Math.random()*2-1;
 let src=ac.createBufferSource();src.buffer=b;src.loop=true;
 filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=400;
 wind=ac.createGain();wind.gain.value=0;
 src.connect(filter).connect(wind).connect(output);src.start()
}
function breeze(){
 if(!wind)return;
 const active=mode==='play',near=active&&g.chasing?1-g.gap/50:0;
 let rate=active?g.speed/25:0;
 wind.gain.setTargetAtTime(active?.14*rate+.35*near:0,ac.currentTime,.07);
 filter.frequency.setTargetAtTime(active?170+rate*440+(g.air||g.fly?490:0):120,ac.currentTime,.11);
}
for(let name of ['jump','duck','air','gaga','gajiao','dudu','niulai']){
 audioData[name]=fetch(name+'.wav').then(x=>x.arrayBuffer());
}
audioData.theme=fetch('strong.mp3').then(x=>x.arrayBuffer());
audioData.background=fetch('bgm.mp3?v=1222k').then(x=>x.arrayBuffer()).catch(()=>null);
let backgroundSource,backgroundGain,backgroundLevel=-1;
function syncBackground(){
 if(!ac||!clips.background)return;
 const audible=!muted&&!document.hidden&&(mode==='home'||mode==='play');
 if(!backgroundSource){
   if(!audible)return;
   backgroundSource=ac.createBufferSource();backgroundSource.buffer=clips.background;backgroundSource.loop=true;
   backgroundGain=ac.createGain();backgroundGain.gain.value=0;
   backgroundSource.connect(backgroundGain).connect(output);backgroundSource.start()
 }
 const level=audible?(typeof themeSource!=='undefined'&&themeSource ? 0.04 : 0.25):0;
 if(level!==backgroundLevel){
   backgroundLevel=level;backgroundGain.gain.setTargetAtTime(level,ac.currentTime,.085)
 }
}
document.addEventListener('click',e=>{if(e.isTrusted&&mode==='home'&&!muted)unlock()},true);
function unlock(){
 if(!ac){
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 ac=new AC;if(!ac||!ac.createGain){ac=null;return;}output=ac.createGain();output.connect(ac.destination);output.gain.value=muted?0:.8;
 initWind();
 for(let name in audioData)decoded[name]=audioData[name].then(b=>new Promise((resolve,reject)=>{let r;try{r=ac.decodeAudioData(b,resolve,reject)}catch(e){reject(e);return}if(r&&r.then)r.then(resolve,reject)})).then(b=>{
   // The entrance recording peaks at -19 dBFS. Apply +14 dB to both preview and gameplay.
   if(name==='theme')for(let c=0;c<b.numberOfChannels;c++){
     const samples=b.getChannelData(c);
     for(let i=0;i<samples.length;i++)samples[i]*=5
   }
   // Raise the spoken phrase while gently limiting its loudest peaks.
   if(name==='niulai')for(let c=0;c<b.numberOfChannels;c++){
     const samples=b.getChannelData(c);
     for(let i=0;i<samples.length;i++)samples[i]=.97*Math.tanh(2.6*samples[i])
   }
   return clips[name]=b
 }).catch(()=>{});
 }
 if(ac.state!=='running')ac.resume().catch(()=>{})
}
let reservedUntil=0,queued=null,previewId=0;
function say(name){
 if(!ac||muted||!clips[name])return;
 let wait=reservedUntil-ac.currentTime;
 if(wait>0){
   clearTimeout(queued);
   queued=setTimeout(()=>{if(mode==='play')say(name)},wait*1000+20);
   return
 }
 laugh(name,true);reservedUntil=ac.currentTime+clips[name].duration
}
function laugh(name,force=false){
 if(ac&&ac.currentTime<reservedUntil)return;
 if(!ac||muted||(!force&&ac.currentTime-lastVoice<1.12))return;
 if(!clips[name])return;
 clearLaugh();if(voice){voice.onended=null;voice.stop()}lastVoice=ac.currentTime;voice=ac.createBufferSource();voice.buffer=clips[name];
 let amp=ac.createGain();amp.gain.value=name==='niulai'?.72:themeSource?.14:.58;voice.connect(amp).connect(output);voice.start();
 if(['air','jump','duck'].includes(name)){
   if(mode==='play')g.laughUntil=g.t+clips[name].duration;
   if(mode==='home'&&laughPose){
     $('art').classList.add('laughing')
   }
   if(mode==='end'&&laughPose)resultFace(laughPose);
   voice.onended=clearLaugh
 }
}
function tone(f,to,len,vol=.09,type='sine',delay=0){
 if(!ac||muted)return;
 const a=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime+delay;a.type=type;a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(to,t+len);v.gain.setValueAtTime(.0001,t);v.gain.exponentialRampToValueAtTime(vol,t+.012);v.gain.exponentialRampToValueAtTime(.0001,t+len);a.connect(v).connect(output);a.start(t);a.stop(t+len+.015)
}
function chime(){[523,659,784,1047].forEach((f,i)=>tone(f,f,.26,.12,'sine',i*.076))}
function muteUI(){
 $('volume').querySelector('use').setAttribute('href',muted?'#mute':'#sound');
 $('volume').setAttribute('aria-label',translate(muted?'开启声音':'关闭声音'));if(output)output.gain.value=muted?0:.8;
}
muteUI();
$('volume').onclick=()=>{unlock();muted=!muted;if(muted)stopVoice();syncTheme();save('muted',+muted);muteUI();if(!muted)tone(590,890,.2)};
const TUTORIAL_END=10, FLIGHT_TIME=5, MAGNET_TIME=6, CHARGE=140, WAVE_RANGE=60, RAMP_TIME=.84;
const OBSTACLES=new Set(Object.keys(hazards));
const isPower=k=>k==='fly'||k==='magnet';
function init(){
 const tuning=levels[difficulty], lead=tuning.lead??40;
 return {...expedition(),tuning,duduAt:tuning.firstRival??690,charge:tuning.charge??CHARGE,rewardAt:tuning.first,rewardIndex:0,previous:null,rides:[],peak:0,rebound:0,dropped:[],fly:0,magnet:0,launchAlt:0,shield:0,pulls:[],chasing:chaseMode,gap:lead,shownGap:lead,turnAt:null,turns:0,doubles:0,land:0,tracks:[],warn:0,t:0,d:0,speed:tuning.startKmh?tuning.startKmh/3.6:12,pos:0,dir:0,face:1,duck:0,air:0,duration:1,flip:false,alt:0,
 coins:0,lives:3,immune:0,laughUntil:0,joy:0,shake:0,items:[],next:43,row:0,last:0,fx:[],message:'',until:0,buffer:0}
}
function add(k,z,x,h=.295){g.items.push({k,z,x,h})}
function trail(z,lane,count,spacing=3.3){for(let j=0;j<count;j++)add('coin',z+j*spacing,lane)}
// Keep the existing pace through 4 km, then keep gaining speed at the same rate.
function lateProgress(d){return clamp((d-1000)/3000)}
function courseSpeed(d){
 // Extreme starts fast and gains speed three times as fast as Standard's late-game curve.
 if(g.tuning.startKmh){
   const standard=levels.normal;
   return g.tuning.startKmh/3.6+3*standard.speed*26*standard.lateGain*Math.max(0,d)/3000;
 }
 const speedProgress=Math.max(0,(d-1000)/3000);
 return g.tuning.speed*Math.min(26,12+d*.017)*(1+g.tuning.lateGain*speedProgress)
}
function runSpeed(){
 return courseSpeed(g.d)*(g.stage===1&&riding('fish')?1.14:g.fuseTime&&g.fly?1.29:1)
}
// All pickups share one distance budget. Reserve jumps and landings for tricks.
function placeReward(z,gap,type,lane){
 const at=z+gap*.5;
 if(type==='ramp'||at<g.rewardAt)return;
 const n=g.rewardIndex++;
 const kind=n%2?(n%4===1?'magnet':'fly'):newPet();
 const side=lane===0?(randomTrack()<.5?-1:1):0;
 add(kind,at,side);
 g.rewardAt=at+g.tuning.spacing*(1+randomTrack()*.22)
}
function populate(){
 const first=g.items.length;
 while(g.next<g.d+112){
 if(eventRow(g.next))continue;
 let z=g.next,i=g.row++,v=courseSpeed(z),lane=g.last;
 const progress=clamp((z-80)/(g.tuning.buildUp??620));
 const initial=2.25-(g.tuning.speed-.9)*1.25;
 const seconds=initial+(g.tuning.interval-initial)*progress;
 // Normal rows approach sooner, but preserve the timed gaps for special sequences below.
 let gap=Math.max(22,v*seconds*(1-(g.tuning.slalom?.06:.10)*lateProgress(z)));
 let type=i<4?['jump','duck','man','ramp'][i]:i%(g.tuning.rampEvery??8)===3?'ramp':
   ['jump','duck','man','mix','man','mix','duck','jump'][Math.floor(randomTrack()*8)];
 // In extreme mode, link three rows with a marked route from one edge to the other.
 const weave=g.tuning.slalom&&i>=26&&i%10>=6&&i%10<=8;
 type=hazardType(z,i,type,weave);
 if(type===g.previous&&['jump','duck','man','mix'].includes(type))type=type==='mix'?'man':'mix';
 g.previous=type;
 const lanes=[-1,0,1];
 if(type==='rear'){
   add('rear',z,lane);
   gap=Math.max(gap,v*1.45)
 }else if(hazards[type]&&!['jump','duck','man'].includes(type)){
   if(weave&&i%10===6)g.entrySide=lane===0?pick([-1,1]):-lane;
   lane=specialRow(type,z,v,weave?g.entrySide*(7-i%10):undefined);
   if(type==='pit'&&z>1200)gap=Math.max(gap,v*1.96);
 }else if(type==='ramp'){
 add('ramp',z,lane);
 for(let j=0;j<7;j++){let p=(j+1)/8;add('coin',z-2.35+Math.min(v*RAMP_TIME,26)*p,lane,.3+4*p*(1-p)*1.35)}
 gap=Math.max(gap,Math.min(v*RAMP_TIME,26)+v*.68)
 }else if(type==='man'){
 let old=lane;lane=i===2?-1:lanes.filter(a=>a!==old)[Math.floor(randomTrack()*2)];add('man',z,old);
 if(i>=2)add('man',z,lanes.find(a=>a!==lane&&a!==old));
 trail(z-Math.min(gap*.47,12),lane,5)
 }else if(type==='mix'){
 let p=Math.floor(randomTrack()*3);lanes.forEach((l,n)=>add(['man','jump','duck'][(p+n)%3],z,l));
 lane=lanes[(4-p)%3];trail(z-11,lane,3)
 }else{
 // Deliberately open the first two gates, independent of the random seed.
 if(i===0)add('jump',z,0);
 else if(i===1){add('duck',z,0);add('duck',z+12,1)}
 else for(let l of lanes)add(type,z,l);
 if(type==='jump'){for(let j=-2;j<3;j++)add('coin',z+j*.18*v,lane,.29+.79*(1-(j*.36)**2))}
 else trail(z-8,lane,5,4)
 }
 if(type!=='rear'&&(type!=='pit'||z<=1200))placeReward(z,gap,type,lane);
 g.last=lane;g.next+=gap;
 }
 coverCourse(first);g.items=g.items.filter(o=>!o.skip);g.items.sort((a,b)=>a.z-b.z)
}
function show(id,yes){$(id).hidden=!yes}
function scene(home){
 for(let id of ['lobby','sky','record','info','settings'])show(id,home);
 for(let id of ['hud','stop'])show(id,!home);
 show('modal',false);show('store',false);show('cinema',false);show('boutique',home)
}
function start(){
 if($('start').disabled)return;
 if(mode==='end')recordScore();
 unlock();stopVoice();historyFrames=[];holding=false;g=init();beginTrack();mode='play';scene(false);show('hearts',!g.chasing);show('chase',g.chasing);
 if(g.chasing)announce('别让雪崩追上你！',1.85);chime();trail(7,0,5);populate();hud();render(g);last=performance.now()
}
function resultFace(pose){
 const c=$('avatar').getContext('2d');c.clearRect(0,0,260,260);
 if(pose)c.drawImage(pose,-2,5,274,290)
}
function clearLaugh(){
 if(g)g.laughUntil=0;
 $('art').classList.remove('laughing');
 if(mode==='end')resultFace(frames[4])
}
function stopVoice(){
 clearLaugh();
 previewId++;clearTimeout(queued);reservedUntil=0;
 if(voice){voice.onended=null;voice.stop();voice=null}
 lastVoice=-5;
 for(const btn of ['hearBoss','hearFlight','hearCrash','hearDudu','hearNiu'])$(btn).classList?.remove?.('playing')
}
function panel(ended){stopTheme();touch=null;holding=false;
 stopVoice();mode=ended?'end':'pause';let m=Math.floor(g.d),pb=!g.revived&&m>best;

 breeze();
 label('outcome',ended?(pb?'新纪录！':g.chasing?'被雪崩追上了':'奶蛙摔倒了'):'休息一下');
 label('summary',(g.revived?'已复活 · 不计纪录　':'')+g.tuning.title+'难度 · 最多叠乘 '+g.peak+' 层');
 label('tricks',(g.chasing?'雪崩追逐':'经典模式')+'  ·  翻转 '+g.turns+' 圈  ·  双翻 '+g.doubles+' 次');
 $('stat').textContent=m+' m';$('sum').textContent=g.coins;$('top').textContent=best;
 label('again',ended?'再来一局':'继续游戏');
 report(ended);
 let c=$('avatar').getContext('2d');c.clearRect(0,0,260,260);
 let f=frames[ended?4:3];if(f)c.drawImage(f,ended?-2:0,ended?5:11,274,290);
 show('prefs',false);show('modal',true);show('result',true);show('how',false);
 if(ended&&pb){chime();queued=setTimeout(()=>{if(mode==='end')laugh('air',true)},1900)}
}
function resume(){unlock();mode='play';syncTheme();hud();show('modal',false);last=performance.now()}
function home(){if(mode==='end')recordScore();if(mode==='pause')settle();mode='home';selectMode(chaseMode);breeze();stopVoice();scene(true);ctx.clearRect(0,0,W,H)}
$('back').onclick=home;$('again').onclick=()=>mode==='pause'?resume():start();
$('stop').onclick=()=>{if(mode==='play')panel(false)};
$('info').onclick=()=>{mode='how';show('prefs',false);show('modal',true);show('result',false);show('how',true)};
$('close').onclick=$('learn').onclick=home;
$('start').onclick=start;
/* 精简版砍掉音效试听设置页，只保留静音开关。 */
for(const name in levels){$(name).title=levels[name].desc;$(name).onclick=()=>selectLevel(name)}

function announce(msg,n){g.message=msg;g.until=g.t+n}
function burst(num,col='white',up=0){
 for(let j=0;j<num;j++){
 let life=.22+Math.random()*.35;
 g.fx.push({x:W*.5+g.pos*L+(Math.random()-.5)*P*.68,y:feet-g.alt*P-up*P,
 vx:(Math.random()-.5)*P*(up?3.3:2.3),vy:P*(Math.random()*(up?2:.8)-(up?2:.52)),life,max:life,r:P*(.016+Math.random()*.085),col})
 }}
function jump(big=false){
 g.hopBase=0;g.jumpAt=g.t;
 g.turnAt=null;g.duck=0;g.buffer=0;g.flip=big;g.duration=big?Math.min(RAMP_TIME,26/g.speed):1.04;g.air=g.duration;burst(18);
 tone(big?290:240,big?1380:660,.24,.08);if(big&&g.t>=(g.nextRampVoice??0)&&!muted&&ac){
   if(clips.gaga)say('gaga');
   else{
     const run=g,id=previewId;
     decoded.gaga?.then(()=>{if(g===run&&mode==='play'&&id===previewId&&g.flip)say('gaga')})
   }
   g.nextRampVoice=g.t+20
 }else laugh(big?'air':'jump',big);
 if(big&&g.t<TUTORIAL_END)announce('再上滑一次 · 双翻！',Math.min(.92,TUTORIAL_END-g.t))
}
function action(a){
 if(mode!=='play')return;unlock();
 if(a==='left'||a==='right'){
 if(g.dir!==(a==='left'?-1:1)){g.moveAt=g.t;g.fromLane=g.pos}
 g.face=a==='left'?-1:1;g.dir=clamp(g.dir+g.face,-1,1);tone(260,90,.15,.05,'triangle');burst(7)
 }else if(g.fly&&a!=='down')return;
 else if(a==='up'){
 if(!g.air)jump();
 else if(g.flip&&g.turnAt===null&&g.air>.32){
   g.turnAt=g.air;announce('双翻！',g.air);burst(12,'gold',.28);
   tone(420,1440,.32,.10)
 }else if(!g.flip&&riding('bunny')&&!g.usedHop){
   let base=g.alt;jump();g.usedHop=true;g.hopBase=base;announce('二段跳',.45)
 }else if(!g.flip&&g.air<.18)g.buffer=.2
 }else{
 g.dropUntil=g.t+.18;
 if(g.air||g.fly){
   if(g.flip)g.until=g.t;
   g.fly=0;g.turnAt=null;g.hopBase=0;g.land=.30;holding=false;
   burst(18,'white',.06)
 }
 g.air=0;g.alt=0;g.flip=false;g.buffer=0;g.duckAt=g.t;g.usedHop=false;g.duck=.92;burst(12);tone(310,75,.18,.11);laugh('duck')
 }
}

function escapeBy(m){
 if(g.chasing)g.gap=Math.min(50,g.gap+m)
}
function land(){
 g.land=.30;g.usedHop=false;burst(g.flip?36:15);
 if(g.flip){
 const double=g.turnAt!==null,bonus=double?12:6;
 g.turns+=double?2:1;g.mult=Math.min(5,g.mult+(double?2:1));score((double?150:60)*g.mult);
 if(double){earn('flip');g.doubles++;credit(3);burst(18,'gold',.4);chime()}
 let gain=Math.min(50-g.gap,bonus);escapeBy(bonus);
 announce((double?'双翻落地  +3 奶币':'稳稳落地')+(g.chasing&&gain>=1?'  +'+Math.floor(gain)+' m':''),.93);
 g.flip=false;g.turnAt=null;
 }
 tone(136,55,.20,.12,'triangle');if(g.buffer>0)jump()
}
function collect(){
 escapeBy(.48);
 burst(5,'gold',.5);
 let f=790*Math.pow(2,[0,2,4,7,9,12][g.coins%6]/12);tone(f,f,.15,.105);tone(f*1.5,f*1.5,.14,.052,'sine',.045);
 credit(riding('mouse')?2:1)
}
function credit(n){
 g.coins+=n;score(n*10*g.mult);
 addJoy(n)
}
function score(base){g.points+=base;return base}
function addJoy(n){
 if(g.joy>=g.charge)return;
 g.joy=Math.min(g.charge,g.joy+n);
 if(g.joy===g.charge){chime();announce('笑气已满 · 点击释放',1.2)}
}
function mount(k){
 if(g.rides.length===3||riding(k)){
   credit(3);burst(12,'gold',.52);tone(870,1560,.27);
   if(!g.flip)announce('伙伴奖励  +3 奶币',.65);return
 }
 g.rides.unshift(k);g.peak=Math.max(g.peak,g.rides.length);g.rebound=.32;
 if(k==='egg')g.eggHp=2;
 if(k==='dog')g.dogAt=g.t+DOG_INTERVAL;
 if(k==='puff'){addJoy(g.charge/5);tone(120,32,.4,.15,'triangle')}
 burst(14,'gold',.32);tone(460,640,.21);tone(650,970,.19,.08,'sine',.1);
 if(!g.flip)announce(pets[k]+' · '+(k==='hen'?'长按滑翔':skills[Object.keys(pets).indexOf(k)]),1.1);
 fuse()
}
function hit(k='man'){
 if(g.immune||g.flip||g.fly||g.shield)return;
 g.lastHit=hazards[k];g.lastHitT=g.t;g.combo=0;g.mult=1;
 if(g.rides.length){
   if(g.rides[0]==='egg'&&--g.eggHp>0){
     g.shield=.72;g.shake=.16;burst(16);tone(350,120,.28);announce('奶蛋裂开了 · 还能挡一次',.88);return
   }
   let k=g.rides.shift();g.lost.push(pets[k]);g.shield=.72;g.shake=.19;g.rebound=.32;
   g.dropped.push({k,x:g.pos,age:0,alt:g.alt,side:g.pos>0?-1:1});
   burst(24);tone(310,90,.28,.13,'triangle');say('gajiao');announce(pets[k]+'挡了一下！',.85);return
 }
 g.immune=.86;g.shake=.38;if(g.chasing)g.gap=Math.max(0,g.gap-13);else g.lives--;burst(25);tone(175,47,.36,.23,'triangle');
 if(g.lives===0||g.gap<=0){g.reason=g.lastHit+(g.chasing?' · 雪崩追上':'');finish();return}
 else announce(g.chasing?'雪崩逼近  −13 m':'撞到了！  −1 ♥',.78);
 say('gajiao')
}
let burialTime=0;
const reducedBurialMotion=matchMedia('(prefers-reduced-motion: reduce)');
function finish(){
 g.shownGap=g.gap;capture(true);hud();
 if(g.chasing&&g.gap<=0){
   touch=null;holding=false;burialTime=0;mode='buried';breeze();return
 }
 render(g);panel(true)
}
function advanceBurial(dt){
 const reduced=reducedBurialMotion.matches;
 burialTime+=dt;
 const progress=clamp(burialTime/(reduced ? .28 : .92));
 render(g);
 if(progress>=1){panel(true);return}
 drawBurial(progress,reduced)
}
// The avalanche matches normal skiing. Only a collision can shrink the lead.
function escapeSpeed(){
 return (g.fly?2:0)+(g.stage===1&&riding('fish')?1.4:0)
}
function pursuit(dt){
 if(g.t<g.reviveUntil)return;
 escapeBy(escapeSpeed()*dt);
 pressure();
 g.shownGap+=(g.gap-g.shownGap)*Math.min(1,dt*6);
 if(g.gap<=0){g.reason='雪崩吞没'+(g.t-g.lastHitT<2?' · 刚撞上'+g.lastHit:'');finish();return}
 if(g.gap<10&&g.t>=g.warn){g.warn=g.t+1.4;tone(185,135,.28,.1,'triangle')}
}
function activate(k,pickup=false){
 if(k==='magnet'){
   g.magnet=MAGNET_TIME;
   tone(380,900,.2);tone(650,1250,.24,.11,'sine',.12);
   burst(14,'#dd4fff',.35);
 }else{
   g.launchAlt=g.alt;g.fly=FLIGHT_TIME;g.air=0;g.turnAt=null;
   g.flip=false;g.buffer=0;g.duck=0;
   tone(225,1440,.53,.13,'triangle');if(pickup){stopVoice();say('niulai');announce('牛来！',.85)}else say('gaga');burst(20,'#8fefff',.24)
 }
}
function soar(dt){
 g.fly=Math.max(0,g.fly-dt);
 let u=clamp((FLIGHT_TIME-g.fly)/.47),v=clamp(g.fly/.66);
 u=u*u*(3-2*u);v=v*v*(3-2*v);
 const cruise=Math.min(1.85,H*.317/P);
 g.alt=(g.launchAlt*(1-u)+u*(cruise+.05*Math.sin(g.t*5)))*v;
 if(!g.fly){g.shield=.92;land()}
}
function pull(o,z){
 const range=Math.max(8,g.speed*.42);
 if(z>range||z<-.6)return;
 const flight=Math.max(.10,z/g.speed);
 g.pulls.push({lane:o.x,dist:z,h:o.h,age:0,duration:flight});
 o.gone=true
}
function updatePulls(dt){
 for(const item of g.pulls){
   item.age+=dt;
   if(item.age>=item.duration)collect()
 }
 g.pulls=g.pulls.filter(item=>item.age<item.duration)
}
// Clip the movement segment against each object's depth, lane span and clearance.
// A safe first sample must never retire a rail while the board still overlaps it.
function contact(o,prev){
 const front=o.k==='rear'?1.45:.62,back=o.k==='rear'?1.75:.93;
 let a=0,b=1;
 function slab(from,to,lo,hi){
   const delta=to-from;
   if(Math.abs(delta)<1e-10)return from>=lo&&from<=hi;
   let u=(lo-from)/delta,v=(hi-from)/delta;
   a=Math.max(a,Math.min(u,v));b=Math.min(b,Math.max(u,v));
   return a<=b
 }
 if(!slab(prev.d,g.d,o.z-front,o.z+back))return false;
 const half=(o.k==='man'||o.to!==undefined?.56:.68)-(riding('bean')?.105:0);
 if(!slab(prev.pos,g.pos,o.x-half,o.x+half))return false;
 if(vault.has(o.k))return slab(prev.alt,g.alt,-1,.417*L/P);
 if(o.k==='duck'||o.k==='cable')return !g.duck;
 return true
}
function resolveItems(prev){
 for(const o of g.items){
   let z=o.z-g.d;
   if(z>Math.max(8,g.speed*.42))break;
   if(o.done||o.gone)continue;
   if(OBSTACLES.has(o.k)){
     if(o.k==='rear'){
       if(!o.locked||z>1.45)continue;
       if(prev.d>o.z+1.75){o.done=true;continue}
       if(contact(o,prev)){o.done=true;hit(o.k);if(mode!=='play')return}
       continue
     }
     if(z>.62)continue;
     if(prev.d>o.z+.93){o.done=true;passed(o);continue}
     if(g.fly||g.shield||g.flip||g.immune){
       if(Math.abs(g.pos-o.x)<.68){
         o.done=true
       }
       continue
     }
     if(contact(o,prev)){
       o.done=true;o.struck=g.t;hit(o.k);if(mode!=='play')return
     }
     continue
   }
   if(o.z-prev.d<-.6)continue;
   if(o.k==='coin'&&(g.magnet||(riding('cat')&&Math.abs(o.x-g.pos)<1.14&&z<5))){pull(o,z);continue}
   if(Math.round(g.pos)!==o.x)continue;
   if(pets[o.k]){
     if(z<.85){o.gone=true;mount(o.k)}
   }else if(isPower(o.k)){
     if(z<.95){o.gone=true;activate(o.k,true)}
   }else if(o.k==='coin'){
     if(z<1.35&&(g.fly||g.flip||Math.abs(o.h-g.alt*P/L-.285)<.6)){o.gone=true;collect()}
   }else if(o.k==='ramp'&&z<2.35){
     o.done=true;if(!g.fly&&!g.shield&&!(g.dropUntil>g.t))jump(true)
   }
 }
}
function update(dt){
 const prev={pos:g.pos,d:g.d,alt:g.alt};
 g.t+=dt;g.speed=runSpeed();g.d+=g.speed*dt;
 if(g.chasing){pursuit(dt);if(mode!=='play')return}
 for(let p of g.dropped)p.age+=dt;
 g.dropped=g.dropped.filter(p=>p.age<.62);
 for(let k of ['rebound','shield','magnet','land','immune','shake','buffer','duck'])g[k]=Math.max(0,g[k]-dt);
 tickExtras(dt);events(prev);if(mode!=='play')return;
 if(g.fly)soar(dt);
 else if(g.air>0){
 g.air=Math.max(0,g.air-dt*(holding&&riding('hen')&&!g.flip&&g.air<.52?.43:1));let a=g.air/g.duration;g.alt=g.hopBase*a+4*a*(1-a)*(g.flip?1.55:1.17);
 if(!g.air)land()
 }else if(Math.random()<dt*55)burst(1);
 if(!g.tracks.length||g.d-g.tracks[g.tracks.length-1].d>.32){
   g.tracks.push({d:g.d,x:g.pos,ground:!g.air&&!g.fly});
   if(g.tracks.length>25)g.tracks.shift()
 }
 for(let p of g.fx){p.life-=dt;p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*P*3}
 g.fx=g.fx.filter(p=>p.life>0);
 g.items=g.items.filter(o=>o.z>g.d-(o.k==='rear'?70:o.k==='ball'?ballRunout:10)&&!o.gone);if(g.next<g.d+112)populate();
 updatePulls(dt);resolveItems(prev);if(mode==='play')capture(false)
}
function label(id,v){v=translate(v);if($(id).textContent!==String(v))$(id).textContent=v}
function hud(){
 show('pack',g.rides.length>0);
 show('fusion',g.fuseTime>0);
 if(g.fuseTime)label('fusion',g.fusion+'  '+Math.ceil(g.fuseTime)+' s');
 label('pack',g.rides.map(k=>pets[k]+(k==='egg'?'·'+g.eggHp:'')).join(' '));
 label('region',zones[g.stage]+' · '+g.points+' 分 ×'+g.mult);
 if(g.chasing){
   label('gap','领先 '+Math.ceil(g.gap)+' m · 时速 '+Math.round(g.speed*3.6)+' km/h');
   $('chase').classList.toggle('danger',g.gap<15);
   $('safety').firstElementChild.style.width=g.gap*2+'%'
 }
 for(let k of ['magnet','fly']){
   show(k+'Status',g[k]>0);
   if(g[k])label(k+'Time',Math.ceil(g[k])+' s')
 }
 label('dist',Math.floor(g.d));label('coins',g.coins);
 [...$('hearts').children].forEach((el,i)=>el.style.opacity=i<g.lives?1:.24);
 $('fill').style.width=100*g.joy/g.charge+'%';
 const charged=g.joy>=g.charge;
 show('blast',charged&&mode==='play');
 label('power',charged?'点击释放 · F':'笑气 '+g.joy+' / '+g.charge);
 const section=g.d%3000,fighting=!!g.bossActive;
 const left=fighting?bossLeft(g):0;
 const remaining=Math.ceil(3000-section);
 label('bossText',fighting?'超人强 · 剩 '+Math.ceil(left)+' 秒':'超人强 · '+remaining+' m');
 $('bossFill').style.width=(100*(fighting?bossFraction(g):section/3000)).toFixed(2)+'%';
 $('bossMeter').classList.toggle('close',fighting||remaining<=100);
 label('eventName',statusText());
 let tip=g.t<g.until?(g.message??''):'';
 if(g.t<TUTORIAL_END&&!tip&&!g.flip&&!g.fly){
  const tutorialTips={jump:'↑  跳过木栏',duck:'↓  下蹲钻过',man:'左右换道',ramp:'跳台 · 自动起飞'};
  let o=g.items.find(a=>Object.hasOwn(tutorialTips,a.k)&&a.z>g.d+.3&&a.z-g.d<g.speed*(a.k==="man"?1.34:a.k==="ramp"?1.1:.88)&&Math.abs(a.x-g.dir)<.5);
  if(o)tip=tutorialTips[o.k]
 }
 $('tip').classList.toggle('perfect',tip.includes('落地')||tip==='双翻！'||tip.includes('完美'));
 label('tip',tip)
}
let touch=null;
addEventListener("resize",()=>{if(g&&(mode==="pause"||mode==="end"))render(g)});
addEventListener('pointerdown',e=>{
 if(e.target.closest('button,a,select,#modal,#meter,#power'))return;
 if(mode==='play'&&e.isPrimary!==false){unlock();touch={x:e.clientX,y:e.clientY,id:e.pointerId}}
 else if(mode==='home'&&(W>H?e.clientX>W*.49:e.clientY>H*.32&&e.clientY<H*.77)){
 unlock();if(decoded.air)decoded.air.then(()=>{if(mode==='home')laugh('air',true)})
 }
});
function swipe(e){
 if(!touch||e.pointerId!==touch.id)return;
 let dx=e.clientX-touch.x,dy=e.clientY-touch.y;
 const airborne=g.air>0||g.fly>0;
 if(touch.swiped){
   // A reversal after an upward swipe can land without lifting the finger.
   if(airborne&&dy>15){action('down');touch=null;holding=false}
   else touch.y=Math.min(touch.y,e.clientY);
   return
 }
 if(airborne&&dy>=12&&dy>=Math.abs(dx)*.72){
   action('down');touch=null;holding=false;return
 }
 if(Math.max(Math.abs(dx),Math.abs(dy))>Math.min(28,W*.05)){
   holding=dy<0&&Math.abs(dx)<=Math.abs(dy);
   action(Math.abs(dx)>Math.abs(dy)?dx<0?'left':'right':dy<0?'up':'down');
   if(holding){touch.swiped=true;touch.y=e.clientY}
   else touch=null
 }
}
addEventListener('pointermove',swipe);
addEventListener('pointerup',e=>{
 swipe(e);holding=false;
 if(touch&&e.pointerId===touch.id){
   if(!touch.swiped)action((g.air||g.fly)&&e.clientY-touch.y>=8?'down':'up');
   touch=null
 }
});
addEventListener('pointercancel',()=>{holding=false;touch=null});
addEventListener('keyup',e=>{if(['KeyW','Space','ArrowUp'].includes(e.code))holding=false});
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='SELECT'||e.target.closest('#portal-removed'))return;
 let k=e.code,act={ArrowUp:'up',KeyW:'up',Space:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'}[k];
 if(k==='Tab')return;
 if(mode==='buried'){
   if(act||['Escape','KeyP','Enter','KeyF'].includes(k))e.preventDefault();
   return
 }
 if(k==='KeyF'&&mode==='play'){if(!e.repeat)blast();return}
 if(e.target.closest('button')&&(k==='Enter'||k==='Space'&&mode!=='play')&&e.target.matches(':focus-visible'))return;
 if(!act&&!['Escape','KeyP','Enter'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 if(mode==='replay'){if(k==='Escape'||k==='Enter')stopReplay();return}
 if(mode==='how'||mode==='prefs'||mode==='store'){if(k==='Escape'||k==='Enter')home();return}
 if(k==='Escape'||k==='KeyP'){if(mode==='play')panel(false);else if(mode==='pause')resume();return}
 if(mode==='play'&&act){if(act==='up')holding=true;action(act)}
 else if(k==='Enter'||k==='Space'){if(mode==='pause')resume();else if(mode!=='play')start()}
});
function autoPause(){touch=null;if(mode==='play')panel(false)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoPause();syncBackground()});addEventListener('blur',autoPause);
let last=performance.now(),lastHome=0;
function loop(now){
 syncBackground();
 let dt=clamp((now-last)/1000,0,.085);last=now;
 if(mode==='play'){
 // Keep each physics step at most one metre even when the run gets very fast.
 while(dt>0&&mode==='play'){let inc=Math.min(1/90,1/runSpeed(),dt);update(inc);dt-=inc}
 if(mode!=='buried'){render(g);hud();breeze()}
 }else if(mode==='buried')advanceBurial(dt);
 else if(mode==='replay')playFrame(dt);
 else if(mode==='home'&&now-lastHome>32){ctx.clearRect(0,0,W,H);snow(now/1000);lastHome=now}
 requestAnimationFrame(loop)
}

/* ===== src/club.js ===== */
'use strict';
const wardrobe={
 plain:['原味奶蛙',0,'#ed122e','#fff'],cool:['墨镜奶蛙',45,'#182c59','#32e6ff'],noel:['圣诞奶蛙',95,'#108655','#ff5353'],
 pink:['蜜桃奶蛙',135,'#f5629a','#ffbadd'],space:['太空奶蛙',190,'#2668ce','#89ffff'],race:['奶察',240,'#234273','#9bc7ff'],sigma:['西格玛奶蛙',300,'#8c4015','#ffd537']
};
const trophies={flip:'完成双翻',dodge:'躲过肥嘟嘟',escape:'领先不足 5 米后重新拉开到 10 米',form:'完成合体',perfect:'连续 10 次完美闪避',tour:'滑过 3000 米'};
let wallet=Number(get('wallet',0)),owned=new Set(get('owned','plain').split(',')),outfit=get('wear','plain'),badges=new Set(get('badges','').split(',').filter(Boolean));
if(!Object.hasOwn(wardrobe,outfit)||!owned.has(outfit))outfit='plain';
function refreshAccount(){
 const balance=Number(get('wallet',wallet));
 if(Number.isSafeInteger(balance)&&balance>=0)wallet=balance;
 for(const id of get('owned','').split(','))if(Object.hasOwn(wardrobe,id))owned.add(id);
 for(const id of get('badges','').split(','))if(Object.hasOwn(trophies,id))badges.add(id)
}
function earn(k){
 refreshAccount();
 if(badges.has(k))return;
 badges.add(k);g.medals.push(trophies[k]);save('badges',[...badges].join(','))
}
const REVIVE_COST=300;
function settle(){
 refreshAccount();
 // Only bank the coins earned since the previous finish of this run.
 wallet+=g.coins-g.banked;g.banked=g.coins;save('wallet',wallet)
}
$('revive').onclick=()=>{
 if(mode!=='end'||g.finalized)return;
 refreshAccount();
 if(wallet<REVIVE_COST){refreshFunds();return}
 g.revived=true;g.recordUntil=0;g.recorded=true;
 mode='play';wallet-=REVIVE_COST;save('wallet',wallet);
 stopVoice();holding=false;touch=null;
 if(g.chasing){g.gap=g.shownGap=30;g.peril=false}
 else g.lives=1;
 Object.assign(g,{shield:2,reviveUntil:g.t+2,immune:0,shake:0,air:0,fly:0,alt:0,duck:0,flip:false,turnAt:null,
   fuseTime:0,zoom:0,buffer:0,usedHop:false,iceVel:0,pos:g.dir,
   lastHit:'',lastHitT:-10,reason:'',combo:0,mult:1,fx:[],tracks:[],lastFrame:-1});
 historyFrames=[];resume();chime();announce('复活成功 · 保护 2 秒',1.3);
 capture(true);hud();render(g)
};
function wardrobeUI(){
 refreshAccount();
 label('balance',wallet);
 const list=$('closet');list.innerHTML='';
 for(const [key,[name,price,color]] of Object.entries(wardrobe)){
   const b=document.createElement('button'),have=owned.has(key);
   b.innerHTML='<canvas width="160" height="130"></canvas><strong>'+translate(name)+'</strong><small>'+translate(key===outfit?'已穿戴':have?'穿戴':price+' 奶币')+'</small>';
   const c=b.querySelector('canvas').getContext('2d');
   c.translate(80,118);c.scale(.53,.53);
   c.fillStyle=color;c.beginPath();c.roundRect(-116,-16,232,20,10);c.fill();
   dress(c,key,frames[1],0,-12,173,177,false,false);
   b.setAttribute('aria-pressed',String(outfit===key));b.disabled=!have&&wallet<price;
   b.onclick=()=>{
     refreshAccount();
     if(!owned.has(key)){
       if(wallet<price){wardrobeUI();return}
       wallet-=price;owned.add(key);save('owned',[...owned].join(','));save('wallet',wallet)
     }
     outfit=key;save('wear',key);unlock();tone(610,1120,.28);wardrobeUI()
   };
   list.append(b)
 }
 $('badges').innerHTML=Object.entries(trophies).map(([key,name])=>'<span class="'+(badges.has(key)?'got':'')+'">'+(badges.has(key)?'★ ':'☆ ')+translate(name)+'</span>').join('');
}
$('boutique').onclick=()=>{
 mode='store';show('modal',true);for(const id of ['result','how','prefs'])show(id,false);show('store',true);wardrobeUI();
 Promise.allSettled([familyReady,ready,officerReady]).then(()=>{if(mode==='store')wardrobeUI()})
};
$('shopClose').onclick=home;
function renderRoster(){ $('roster').innerHTML=Object.values(pets).map((s,i)=>'<div><b>'+translate(s)+'</b>'+translate(skills[i])+'</div>').join('') }
let historyFrames=[],elapsed=0,slow=false;
function capture(force){
 if(!force&&g.t-g.lastFrame<1/25)return;
 g.lastFrame=g.t;
 const frame={...g,rides:g.rides.slice(),tracks:g.tracks.slice()};
 for(let field of ['items','dropped','fx','pulls'])frame[field]=g[field].map(item=>({...item}));
 historyFrames.push(frame);
 while(historyFrames.length>1&&g.t-historyFrames[0].t>5)historyFrames.shift()
}
function report(ended){
 show('recap',ended);show('watch',ended);show('secondLife',ended);
 if(!ended)return;
 settle();
 if(!g.revived&&wallet<REVIVE_COST)recordScore();
 refreshFunds();
 const joke=g.reason.includes('肥嘟嘟')?'“我的胆子还是太大了。”':g.reason.includes('雪崩')?'“说好的粉雪，怎么是整座山？”':g.reason.includes('木栏')?'“腿短也算事故原因吗？”':'“刚才那段，能剪掉吗？”';
 label('recap',(g.reason||'失去平衡')+'  ·  '+Math.round(g.speed*3.6)+' km/h\n'+g.points+' 分  ·  最长完美连击 '+g.maxCombo+'  ·  甩掉肥嘟嘟 '+g.dodges+' 次\n离队伙伴  '+(g.lost.join('、')||'无')+(g.medals.length?'\n新成就  '+g.medals.join('、'):'')+'\n'+joke);
 label('watch','▶  慢镜重播 · 最后 '+Math.round(historyFrames.at(-1).t-historyFrames[0].t)+' 秒')
}
let replayZoom=0,punchline=false;
function stopReplay(){
 replayZoom=0;
 mode='end';show('cinema',false);show('modal',true);show('stop',true);render(g);hud()
}
function playFrame(dt){
 const start=historyFrames[0].t,duration=historyFrames.at(-1).t-start;
 elapsed+=dt*(slow||duration-elapsed<.54?.25:1);
 replayZoom=.52*clamp(1-(duration-elapsed)/.67);
 if(duration-elapsed<=.05&&!punchline){
   punchline=true;tone(440,68,.32,.23,'sawtooth');tone(128,670,.27,.22,'triangle',.27);tone(610,135,.36,.16,'square',.5)
 }
 if(elapsed>duration+.36){stopReplay();return}
 let live=g;
 try{
   g=historyFrames.find(f=>f.t>=start+elapsed)||historyFrames.at(-1);
   render(g);hud();$('timeline').value=Math.min(1,elapsed/Math.max(.001,duration))
 }finally{g=live}
}
$('watch').onclick=()=>{
 stopVoice();mode='replay';elapsed=0;punchline=false;show('modal',false);show('stop',false);show('cinema',true);playFrame(0)
};
$('quarter').onclick=()=>{slow=!slow;label('quarter',slow?'0.25×':'1×');$('quarter').setAttribute('aria-pressed',String(slow))};
$('done').onclick=stopReplay;
$('timeline').oninput=()=>{elapsed=Number($('timeline').value)*(historyFrames.at(-1).t-historyFrames[0].t);playFrame(0)};


function refreshFunds(){
 $('revive').disabled=wallet<REVIVE_COST;
 label('funds','余额 '+wallet+' 奶币 · '+(wallet<REVIVE_COST?'还差 '+(REVIVE_COST-wallet)+' 枚':g.chasing?'恢复 30 米领先':'恢复 1 颗心')+(g.revived?' · 已复活，本局不计纪录':' · 复活后整局不计纪录'));
}
addEventListener('storage',e=>{
 if(e.key==='nw.'+recordKey()){
   best=Number(get(recordKey(),0));label('best',best);label('top',best)
 }
 if(!['nw.wallet','nw.owned','nw.badges'].includes(e.key))return;
 refreshAccount();
 if(mode==='store')wardrobeUI();
 if((mode==='end'||mode==='replay')&&!g.finalized)refreshFunds()
});

/* ===== src/festival.js ===== */
'use strict';
// Course randomness stays independent of particle counts, frame rate and player input.
function randomTrack(){
 g.rng=(Math.imul(g.rng,1664525)+1013904223)>>>0;
 return g.rng/4294967296
}
function beginTrack(){
 g.revived=false;g.finalized=false;
 g.day=courseId();g.stage=zoneAt(0);
 g.rng=Math.floor(Math.random()*4294967296);
 g.seed=Math.floor(randomTrack()*100000);
 g.rolling=[];g.shots=[];g.wave=-10;g.recorded=false;g.route='';g.volley=-1;g.ballLane=null;
 g.raceKey=[g.day,difficulty,g.chasing?'snow':'classic'].join('.');
 g.bestAtStart=best
}
function blast(){
 if(mode!=='play'||g.joy<g.charge)return;
 g.joy=0;g.wave=g.t;g.shots=[];
 for(const o of g.items){
   if(!OBSTACLES.has(o.k)||o.k==='rear'||o.done||o.gone||o.z<g.d||o.z>g.d+WAVE_RANGE)continue;
   o.gone=o.done=true;g.shots.push({...o,z:o.z-g.d})
 }
 stopVoice();g.laughUntil=g.t+2.4;
 if(!muted&&ac)say('air');
 tone(130,38,.54,.23,'triangle');tone(290,1230,.33,.12);
 burst(24,'gold',.5);announce('笑声冲击波 · 清除 '+g.shots.length+' 个',1);
 hud()
}
$('blast').onclick=blast;
$('meter').onclick=$('power').onclick=blast;
// Use a separate layout hash so choosing a fork never changes later rows.
function layout(base){
 return (Math.imul(g.seed+Math.floor(base/3000),2654435761)>>>16)
}
function eventRow(z){
 const n=Math.floor(z/3000),base=n*3000,r=z-base;
 if(r>=445&&r<830){
   // Build the shared approach and exit before the player reaches the fork.
   const sign=layout(base)%2?1:-1;
   for(const [i,at] of [462,505,551,594].entries()){
     if(base+at<z&&at<551)continue;
     const low=i%2?'pine':'jump',high=i%2?'duck':'cable';
     add(low,base+at,sign);add(high,base+at,-sign);
     add(i%2?'jump':'duck',base+at,0);
     trail(base+at-15,i%2?-sign:0,4,4)
   }
   g.pendingSection=[base+594,base+830];g.next=base+830;return true
 }
 if(r>=1170&&r<1540){
   pursuitRows(base,z);
   g.next=base+1540;return true
 }
 if(r>=2900||n&&r<386){
   const gate=(n+(r>=2900?1:0))*3000;
   for(const offset of [-76,-33,13])if(offset===13||gate+offset>=z){
     add('jump',gate+offset,-1);add('duck',gate+offset,0);add('ball',gate+offset,1)
   }
   g.pendingSection=[gate+13,gate+386];g.next=gate+386;return true
 }
 return false
}
function chaseSide(base,i){return (layout(base)%2?1:-1)*(i%2?1:-1)}
function pursuitRows(base,earliest){
 const seed=layout(base),mirror=seed%2?1:-1;
 if(earliest<=base+1210){
   add('duck',base+1210,0);add('pine',base+1210,mirror);
   trail(base+1198,-mirror,5)
 }
 for(let i=0;i<4;i++){
   const start=base+1260+i*60,side=chaseSide(base,i);
   // Centre stays clear for lane changes. If the ball targets it, the
   // opposite edge is either open or traversable with a single jump/duck.
   const edge=['man','ball','pine','hole'][(i+seed)%4];
   const gate=['jump','duck','pine','cable'][(i+(seed>>2))%4];
   if(start+16>=earliest)add(i%2?'jump':'duck',start+16,side);
   add(edge,start+49,side);
   if(g.tuning.slalom||difficulty==='normal'&&i%2)add(gate,start+49,-side);
 }
}
function pursuitGuide(base,i){
 const z=base+1260+i*60+49,side=chaseSide(base,i);
 const lane=g.ballLane===0?-side:0;
 const obstacle=g.items.find(o=>o.z===z&&o.x===lane&&!o.gone&&OBSTACLES.has(o.k));
 for(let j=-3;j<=1;j++){
   const height=obstacle&&vault.has(obstacle.k)?.29+Math.max(0,1-(j*.4)**2):.29;
   add('coin',z+j*4,lane,height)
 }
 g.items.sort((a,b)=>a.z-b.z)
}
function forkRows(base,risk){
 const seed=layout(base),mirror=seed%2?-1:1;
 const types=['jump','duck','pine','hole','cable'];
 const count=risk?6:5;
 for(let i=0;i<count;i++){
   const z=base+93+i*(risk?32:40);
   const lane=mirror*[0,-1,0,1,0,-1][i];
   const others=[-1,0,1].filter(x=>x!==lane);
   const action=i%2?'duck':'jump';
   add(action,z,lane);
   add(['ball','man'][(i+seed)%2],z+(i%2?7:0),others[(i+seed)%2]);
   if(risk||i%2===0)add(risk?(i%2?'ball':'man'):types[(i+seed)%types.length],z+(i%3===0?6:0),others[1-(i+seed)%2]);
   for(let j=-3;j<=1;j++)add('coin',z+4*j,lane,.29+(action==='jump'?Math.max(0,1-j*j*.14):0))
 }
 g.items.sort((a,b)=>a.z-b.z)
}
function bossRows(base){
 for(let i=0;i<7;i++){
   const z=base+60+47*i,lane=(i+Math.floor(base/3000))%3-1;
   for(let x=-1;x<=1;x++)if(x!==lane)add('mini',z,x);
   add(i%2?'duck':'jump',z,lane);
   trail(z-15,lane,3,5)
 }
 g.items.sort((a,b)=>a.z-b.z)
}
function bossLeft(run){
 return Math.max(0,(clips.theme?.duration||18.82)-(run.t-run.themeStart))
}
function bossFraction(run){
 return clamp(bossLeft(run)/(bossLeft(run)+run.t-run.bossStart))
}
// Reuse existing blockers after the opening volleys, preserving the fork and its escape lanes.
function extendVolley(){
 if(g.d+60<g.nextShot||bossLeft(g)*g.speed<60)return;
 const target=g.items.find(o=>{
   if(o.z<g.nextShot||o.z-g.d>60||o.z-g.d<30||o.gone||o.done||o.to!==undefined)return false;
   if(['man','ball'].includes(o.k))return true;
   if(!['jump','duck','pine','cable'].includes(o.k))return false;
   return !g.items.some(b=>b!==o&&Math.abs(b.z-o.z)<10&&OBSTACLES.has(b.k)&&!['jump','duck','pine','cable'].includes(b.k))
 });
 if(!target)return;
 target.k='mini';g.nextShot=target.z+34;
 tone(690,105,.32,.13,'triangle');tone(970,360,.21,.07,'sine',.06)
}
function events(prev){
 const n=Math.floor(g.d/3000),r=g.d%3000,base=n*3000;
 const cross=m=>prev.d<base+m&&g.d>=base+m;
 if(cross(2900)){stopVoice();g.themeDone=false;g.themeStart=g.t;syncTheme()}
 if(cross(0)&&n){
   g.bossActive=true;g.bossStart=g.t;g.nextShot=base+380;
   bossRows(base);g.pendingSection=null;g.lastGate=base+342;announce('超人强 · 坚持到音乐结束！',1.15)
 }
 if(n)for(let i=0;i<7;i++)if(cross(47*i)){
   tone(690,105,.32,.13,'triangle');tone(970,360,.21,.07,'sine',.06)
 }
 if(g.bossActive&&(g.themeDone||(!themeSource&&bossLeft(g)<=0))){
   g.bossActive=false;score(1500);chime();announce('击退超人强 +1500 分',1.45)}
 if(cross(540)){
   const risk=g.pos>.5;
   g.route=risk?'险峰':'缓坡';forkRows(base+540,risk);g.pendingSection=null;g.lastGate=base+793;
   announce(risk?'险峰 · 连续换道':'缓坡 · 跳蹲交替',1)
 }
 if(g.bossActive)extendVolley();
 if(cross(799)&&g.route==='险峰'){credit(12);announce('险峰通关 +12 奶币',1);chime()}
 if(cross(810))g.route='';
 if(r>=1260&&r<1500){
   const i=Math.floor((r-1260)/60);
   if(i!==g.volley){
     g.volley=i;g.ballLane=g.dir;pursuitGuide(base,i);
     tone(100,44,.52,.22,'triangle');tone(320,180,.23,.1)
   }
   if(g.ballLane!==null&&(r-1260)%60>=50){
     const x=g.ballLane;g.ballLane=null;
     // Keep the outgoing balls independent of the next lock and replay frames.
     g.rolling=[...g.rolling.filter(b=>g.d-b.at<110),{lane:x,at:base+1310+i*60}];
     if(Math.abs(g.pos-x)<.67){
       hit('giant');
       if(mode!=='play')return
     }
     else{score(120);addJoy(5);tone(510,980,.18)}
   }
 }else{g.volley=-1;g.ballLane=null}
 if(!g.recorded&&g.bestAtStart>0&&Math.floor(g.d)>g.bestAtStart){
   g.recorded=true;g.recordUntil=g.t+2.4;announce('打破纪录！',1.25);
   if(ac&&!muted&&ac.currentTime>=reservedUntil)laugh('air',true)
 }
 if(cross(2000)&&n===1){g.party=g.t+5;announce('奶家全员到齐！',2);chime()}
 if(g.t-g.wave>.62)g.shots=[]
}
function climate(run){
 const d=run.d,r=d%3000;
 const cave=clamp(Math.min(r-1770,2050-r)/38);
 const sector=Math.floor(d/600),u=d%600;
 const type=((Math.imul(run.seed+Math.floor((sector-1)/4),1103515245)>>>16)+sector)%4;
 const gain=d<600?0:clamp(Math.min(u-60,435-u)/65)*(1-cave);
 return {type,gain,cave}
}
function statusText(){
 const r=g.d%3000;
 if(g.d>=2900&&r>=2900)return '前方 · 超人强';
 if(g.bossActive&&r<450)return '超人强 · 躲开红色落点';
 if(r>=450&&r<540)return '左 / 中  缓坡     右  险峰 +12';
 if(r>=540&&r<777)return g.route;
 if(r>=1200&&r<1500)return '雪球追击 · 看前方，避红道';
 const {type,gain,cave}=climate(g);
 if(cave)return '山洞 · 注意近处';
 return gain>.15?['暴风雪','雷暴','极夜',g.seed%2?'横风 →':'← 横风'][type]:''
}
function alpineSky(run,sky){
 const {gain:a,type,cave}=sky,t=run.t;
 ctx.save();ctx.globalAlpha=a;
 if(a&&type===2){
   box(0,0,W,H,grad(0,0,0,H,'#050535','#101861ce','#15275846'));
   for(const [u,v,s] of flakes)dot(u*W,v*horizon,s+1,'white');
   dot(.78*W,.18*H,P*.24,'#fffad3');dot(.78*W+.07*P,.18*H-.05*P,P*.21,'#0c1047')
 }
 if(a&&type===1){
   box(0,0,W,H,grad(0,0,0,H,'#13183beb','#4b609d80','#46667c18'));
   const p=t%3.1;
   if(p<.52){
     ctx.globalAlpha=a*(1-p/.52);
     ctx.save();ctx.translate(W*(.26+.48*(Math.floor(t/3.1)%2)),0);ctx.scale(P/100,horizon/100);
     path('M0 0L-26 53 -4 49 -30 98 19 39 -3 42 20 0','#ecfbff');ctx.restore()
   }
 }
 if(a&&type===0)box(0,0,W,H,'#e7f7ff78');
 if(a&&type!==2){
   const horizontal=type===3,dir=run.seed%2?1:-1;
   ctx.globalAlpha=a*.73;ctx.strokeStyle='white';ctx.lineWidth=type===0?2.8:1.4;ctx.beginPath();
   for(const [u,v,s] of flakes){
     const x=mod(u+dir*t*(horizontal?1.15:.23)*(s+.5),1)*W,y=mod(v+t*(horizontal?.05:.8)*(s+.6),1)*H;
     ctx.moveTo(x,y);ctx.lineTo(x+(horizontal?P*.52:6)*dir,y+(type===1?29:5))
   }ctx.stroke()
 }
 if(cave){
   ctx.globalAlpha=cave;
   box(0,0,W,H,grad(0,horizon,0,feet,'#04071a','#0b1830ed','#08163188'));
   for(let i=8;i>=0;i--){
     let z=i*9-mod(run.d,9),[x,y,l]=project(z);
     ctx.beginPath();ctx.ellipse(x,y,l*1.68,l*1.97,0,Math.PI,TAU);
     ctx.lineWidth=l*.18;ctx.strokeStyle='#30415c';ctx.stroke();
     for(const sign of [-1,1]){
       dot(x+sign*l*1.52,y-l*.85,l*.15,'#ffaf415a');dot(x+sign*l*1.52,y-l*.85,l*.066,'#fff3a7')
     }
   }
   const beam=ctx.createRadialGradient(W/2+run.pos*L*.55,feet,0,W/2+run.pos*L*.55,feet,H*.42);
   beam.addColorStop(0,'#bdeaffad');beam.addColorStop(1,'#c9faff00');box(0,0,W,H,beam)
 }
 ctx.restore()
}
function arena(run){
 const d=run.d,t=run.t,r=d%3000;
 if(r>=450&&r<540){
   const z=540-r;
   for(const lane of [-1,0,1]){
     const danger=lane===1;
     cStrip(z,Math.max(-3,z-45),lane-.47,lane+.47,danger?'#ff7825a8':'#00bead96');
     const [x,y,l]=project(z,lane);
     if(lane===0)continue;
     const s=Math.max(12,Math.min(23,l*.38));
     ctx.save();ctx.translate(x+lane*Math.max(0,s*1.75-l),y);ctx.fillStyle='white';ctx.textAlign='center';ctx.font='900 '+s+'px sans-serif';
     box(-s*1.5,-s*1.65,s*3,s*1.5,danger?'#bd3d16':'#046467',s*.33);ctx.fillStyle='white';
     ctx.fillText(danger?'+12':'缓坡',0,-s*.55);ctx.restore()
   }
 }
 if(run.bossActive){
   const [x,y,h]=bossOrigin(t,r);
   ctx.save();ctx.translate(x,y);ctx.rotate(.09*Math.sin(t*5));
   drawTex(strongSprite,0,0,h*.70,h);
   ctx.restore();
   box(W*.5-h*.54,horizon-H*.158,h*1.08,h*.04,'#58263f',3);
   const width=h*1.08*bossFraction(run);
   if(width>1)box(W*.5-h*.54,horizon-H*.158,width,h*.04,'#ff3754',3)
 }
 if(run.ballLane!==null)cStrip(7,-4,run.ballLane-.46,run.ballLane+.46,'rgba(247,30,57,'+(.4+.16*Math.sin(t*16))+')')
}
function rollingBall(run,lane,distance){
 const p=clamp(1+distance/50);
 const [x,y,l]=distance<0?
   [W/2+lane*L*(1.18-.18*p),H+L*1.24-(H+L*1.24-feet)*p,L*(1.34-.22*p)]:
   project(distance*(.39+.014*distance),lane);
 const size=distance<0?l:l*1.12;
 ctx.save();
 ctx.globalAlpha=clamp((110-distance)/22);
 dot(x,y,size*.44,'#24457e55',size*.10);
 ctx.translate(x,y-size*.45);ctx.rotate(-distance*.21);
 ctx.drawImage(boulder,-size/2,-size/2,size,size);ctx.restore()
}
function outgoingBalls(run){
 for(const ball of run.rolling){
   const d=run.d-ball.at;
   if(d>=0&&d<110)rollingBall(run,ball.lane,d)
 }
}
function extras(run){
 const t=run.t,r=run.d%3000;
 if(run.ballLane!==null)rollingBall(run,run.ballLane,((r-1260)%60)-50);
 const u=(t-run.wave)/.62;
 if(u>=0&&u<1){
   ctx.save();ctx.globalAlpha=1-u;
   for(const k of [0,.12,.24]){
     const [x,y,l]=project(WAVE_RANGE*Math.pow(Math.max(0,u-k),1.6));
     ctx.beginPath();ctx.ellipse(x,y,l*1.62,l*.37,0,0,TAU);ctx.lineWidth=3+6*(1-u);ctx.strokeStyle=k?'#ffae1c':'#fff981';ctx.stroke()
   }
   for(const o of run.shots){
     const [x,y,l]=project(o.z,o.x);
     ctx.save();ctx.translate(x+(o.x<0?-1:1)*W*u*.38,y-H*.51*Math.sin(2.4*u));ctx.rotate(u*8);
     ctx.scale(1-u*.6,1-u*.6);ctx.translate(-x,-y);
     obstacle(o,o.z,t);ctx.restore()
   }ctx.restore()
 }
 if(run.party>t){
   const h=Math.min(W/8.6,L*.46,H*.095),k=clamp(Math.min(run.party-t,t-run.party+5)*2);
   ctx.save();ctx.globalAlpha=k;
   Object.keys(pets).forEach((id,i)=>{
     const x=W/2+(i-4)*h*.87,y=H*.37+Math.sin(7*t+i)*h*.14;
     drawTex(animals[id],x,y,h*.85,h)
   });ctx.restore()
 }
}
function emotion(run){
 const shocked=run.t-run.lastHitT<.65&&run.lastHit;
 const scared=run.chasing?run.gap<10:run.lives===1;
 if(!shocked&&(!scared||run.recordUntil>run.t||run.laughUntil>run.t))return;
 const x=clamp(W*.5+run.pos*L+P*.45,P*.26,W-P*.26),y=feet-P*(run.alt+(run.duck?.86:1.23));
 ctx.save();ctx.translate(x,y);ctx.scale(P/145,P/145);ctx.rotate(Math.sin(run.t*24)*.11);
 dot(0,0,33,'#12336a');dot(0,0,30,shocked?'#ffcf39':'#ffe67f');
 for(let sign of [-1,1]){dot(sign*13,-7,10,'white');dot(sign*13,-7,shocked?3:6,'#152d53')}
 if(shocked){dot(0,14,7,'#472138',10);path('M-29-24l-8-10M-20-32l-1-10',null,'white',4)}
 else{path('M-12 16l6-6 6 5 6-5 6 6',null,'#472138',4);path('M26-14q17 20 4 21Q18 7 26-14','#39caff','white',2)}
 ctx.restore()
}
function recordScore(){
 if(mode!=='end'||g.revived||g.finalized)return;
 g.finalized=true;
 best=Math.max(best,Number(get(recordKey(),0)),Math.floor(g.d));save(recordKey(),best);
 label('best',best);label('top',best);
 $('revive').disabled=true;
 if(wallet>=REVIVE_COST)show('secondLife',false);
 const distance=Math.floor(g.d),key='scores.'+g.raceKey;
 const [m,p]=get(key,'0,0').split(',').map(Number);
 save(key,[Math.max(m,distance),Math.max(p,g.points)].join(','));
 }
/* 精简版固定混合赛道，不再手动选赛道。 */

// Clip the two supplied screenshots in source coordinates. Rebuild the crest
// above the mask where the screenshot caption covers the hair.
let strongSprite,miniSprite;
const strongImage=loadImg('strong.webp'),miniImage=loadImg('mini.webp');
const strongReady=strongImage.decode().then(()=>{
 strongSprite=surface(480,690,c=>{
   c.scale(.5,.5);c.translate(-216,-144);c.save();
   c.clip(new Path2D('M443 245L410 207L470 211L438 173H781L755 256Q839 260 825 346L841 366Q951 324 1001 532C1021 564 1080 563 1084 603Q1182 690 1138 758Q1040 897 897 832Q805 918 690 962L683 1013Q752 1051 786 1141Q847 1149 845 1254Q861 1303 864 1321L852 1467Q830 1540 762 1520Q716 1504 793 1315Q797 1285 752 1246L575 1182L528 1115L508 1124Q503 1148 469 1174L406 1267Q342 1318 332 1249Q329 1218 362 1193L417 1133Q372 1089 377 1023L355 980L370 897L339 852Q215 767 246 724L288 631Q313 594 384 560Q317 505 362 416L362 365L341 370L362 290Q393 240 443 245Z M730 599L782 630L894 608L774 566Z'));
   c.drawImage(strongImage,0,0);c.restore();
   const crest=c.createLinearGradient(550,150,580,277);
   crest.addColorStop(0,'#eb7741');crest.addColorStop(1,'#a9361f');
   c.fillStyle=crest;c.fill(new Path2D('M495 234L371 150L555 207L596 145L639 214L757 151L733 237Q604 255 495 234Z'))
 })
});
const miniReady=miniImage.decode().then(()=>{
 miniSprite=surface(455,494,c=>{
   c.scale(.33,.33);c.translate(-145,-40);
   c.clip(new Path2D('M293 334Q347 204 421 178Q539 36 740 68Q844 47 940 66Q1134 32 1242 175Q1357 244 1375 346Q1483 450 1422 534L1440 644Q1527 783 1484 916Q1440 1047 1236 1186L1246 1249Q1321 1350 1196 1369L1156 1330Q1110 1459 888 1462L590 1448L506 1330Q416 1409 381 1309L428 1183Q161 1048 159 850Q151 742 215 648L234 526Q158 457 293 334Z'));
   c.drawImage(miniImage,0,0)
 })
});
function bossOrigin(t,r){
 const h=Math.min(H*.216,L*1.6);
 return [W*.5+Math.sin(r/47*Math.PI)*L*.66,horizon+H*.084+Math.sin(t*6)*7,h]
}
function missile(o,z,t){
 if(z>60)return;
 const f=clamp(1-z/60),p=f*f*(2-f);
 const [sx,sy,h]=bossOrigin(t,g.d%3000);
 const [tx,ty]=project(0,o.x);
 const x=sx+(tx-sx)*p,y=sy-h*.49+(ty-L*.42-sy+h*.49)*p-H*.063*Math.sin(f*Math.PI);
 const size=L*(.19+.64*p);
 ctx.save();
 if(z>0&&z<=47&&!o.gone){
   cStrip(Math.max(.5,z*.65),-1,o.x-.4,o.x+.4,'#fa224740');
   ctx.strokeStyle='#ff552f';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(tx,ty,L*.37,L*.095,0,0,TAU);ctx.stroke();
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-size*.26,y-size*1.27);ctx.lineTo(x+size*.24,y-size*.32);ctx.fillStyle='#ff9829a8';ctx.fill()
 }
 ctx.translate(x,y);ctx.rotate(.3*Math.sin(t*12+o.x));
 dot(0,0,size*.55,'#ff962399');dot(0,0,size*.49,'#fff6df');
 if(miniSprite)ctx.drawImage(miniSprite,-size*.46,-size*.49,size*.92,size);
 ctx.restore()
}
if(typeof familyReady!=='undefined'){
 $('start').disabled=true;
 Promise.allSettled([familyReady,ready,rivalReady,niuReady,laughReady,strongReady,miniReady,officerReady]).then(()=>{$('start').disabled=false})
}
// Fill transitions once, during generation. Cleared obstacles must never respawn.
function coverCourse(first){
 const groups=new Map();
 for(const o of g.items.slice(first)){
   if((!OBSTACLES.has(o.k)||o.k==='rear')&&o.k!=='ramp')continue;
   if(!groups.has(o.z))groups.set(o.z,[]);
   groups.get(o.z).push(o)
 }
 for(const z of [...groups.keys()].sort((a,b)=>a-b)){
   const row=groups.get(z),prev=g.lastGate||0;
   const pending=g.pendingSection;
   if(pending&&z>pending[0]&&z<pending[1])continue;
   const gap=z-prev;
   const steps=Math.ceil(gap/48);
   for(let i=1;i<steps;i++){
     const at=prev+i*gap/steps;
     if(pending&&at>pending[0]&&at<pending[1])continue;
     const side=randomTrack()<.5?-1:1;
     add(i%2?'pine':'duck',at,side);
     if(randomTrack()<.74)add('jump',at+7,-side)
   }
   if(z>prev)g.lastGate=z;
   // Preserve the lane chosen by the coin trail and moving opponents' timing.
   if(row.length<2||row.some(o=>o.to!==undefined||o.k==='ramp'||o.k==='pit'))continue;
   const style=randomTrack();
   if(style<.18&&row.length===2)continue;
   const guided=g.items.find(o=>o.k==='coin'&&Math.abs(o.z-z)<2)?.x;
   const sides=row.filter(o=>o.x!==guided);
   if(!sides.length)continue;
   const edge=sides[Math.floor(randomTrack()*sides.length)];
   if(row.length===3&&style<.22){
     for(const o of sides.slice(0,2))o.skip=true
   }else{
     edge.z+=10+randomTrack()*4;
     if(row.length===3&&style<.74)sides.find(o=>o!==edge).skip=true
   }

 }
}
let themeSource;
function stopTheme(){
 if(themeSource){themeSource.stop();themeSource=null}
}
function syncTheme(){
 stopTheme();
 if(!ac||mode!=='play'||g.themeStart===undefined||muted)return;
 const offset=g.t-g.themeStart;
 if(!clips.theme){
   const run=g;
   decoded.theme?.then(()=>{if(g===run&&clips.theme)syncTheme()});
   return
 }
 if(offset>=clips.theme.duration)return;
 const src=themeSource=ac.createBufferSource(),amp=ac.createGain();
 src.buffer=clips.theme;amp.gain.value=.78;src.connect(amp).connect(output);
 const owner=g;
 src.onended=()=>{if(themeSource===src){themeSource=null;owner.themeDone=true}};src.start(0,offset)
}

indexLanguage();
applyLanguage();
requestAnimationFrame(loop);

/* ===== src/ui.js ===== */
/* Canvas UI：小游戏没有 DOM，原网页版的按钮/弹窗全部在这里用 Canvas 重画。
   游戏状态和逻辑仍在原源码里（mode/g/best 等），这里只负责显示和触摸命中。 */
'use strict';
const homeImage = loadImg('home.webp');
let uiButtons = [], uiPressed = null, howScroll = 0, howDrag = null;

const NAVY = '#103d73', INK = '#123c72';
function uiFont(size, weight) { return (weight || 800) + ' ' + size + 'px "PingFang SC","Microsoft YaHei",system-ui,sans-serif'; }
function rr(x, y, w, h, r, fill, stroke, lineWidth) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  else ctx.rect(x, y, w, h);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 2; ctx.stroke(); }
}
function uiText(str, x, y, size, color, align, weight) {
  ctx.font = uiFont(size, weight);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || NAVY;
  ctx.fillText(String(str), x, y);
}
function wrapLines(str, maxWidth, size) {
  ctx.font = uiFont(size, 700);
  const lines = [];
  for (const part of String(str).split('\n')) {
    let line = '';
    for (const ch of part) {
      if (ctx.measureText(line + ch).width > maxWidth && line) { lines.push(line); line = ch; }
      else line += ch;
    }
    lines.push(line);
  }
  return lines;
}
function btn(x, y, w, h, label, opts, onTap) {
  opts = opts || {};
  const b = { x, y, w, h, onTap, disabled: !!opts.disabled };
  uiButtons.push(b);
  const pressed = uiPressed && uiPressed.x === x && uiPressed.y === y;
  const dy = pressed ? 2 : 0;
  rr(x, y + dy, w, h, opts.radius || h / 2,
    opts.disabled ? 'rgba(190,205,220,.85)' : (opts.fill || 'rgba(255,255,255,.94)'),
    opts.stroke || 'rgba(16,61,115,.25)', 2);
  if (label) uiText(label, x + w / 2, y + h / 2 + dy + 1, opts.size || Math.min(19, h * .42),
    opts.disabled ? '#7d8fa3' : (opts.color || NAVY), 'center', 900);
  return b;
}
function pill(x, y, label, opts) {
  opts = opts || {};
  ctx.font = uiFont(opts.size || 15, 900);
  const w = ctx.measureText(label).width + 26, h = opts.h || 34;
  rr(x, y, w, h, h / 2, opts.fill || 'rgba(255,255,255,.9)', 'rgba(16,61,115,.2)');
  uiText(label, x + w / 2, y + h / 2 + 1, opts.size || 15, opts.color || NAVY, 'center', 900);
  return w;
}
function dim(alpha) { ctx.fillStyle = 'rgba(8,32,64,' + (alpha || .45) + ')'; ctx.fillRect(0, 0, W, H); }
function panelBox(w, h) {
  const x = (W - w) / 2, y = Math.max(__safeTop + 8, (H - h) / 2);
  rr(x, y + 5, w, h, 26, 'rgba(10,45,90,.28)');
  rr(x, y, w, h, 26, 'rgba(248,252,255,.97)', 'rgba(255,255,255,.9)', 2);
  return [x, y];
}
function closeBtn(x, y, onTap) { btn(x, y, 40, 40, '✕', { size: 17, fill: 'rgba(255,255,255,.95)' }, onTap); }
function clickEl(id) { const el = $(id); if (el && el.onclick) el.onclick(); }

globalThis.__uiTouch = function (type, x, y) {
  if (type === 'pointerdown') {
    for (let i = uiButtons.length - 1; i >= 0; i--) {
      const b = uiButtons[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        uiPressed = b.disabled ? null : b;
        return true;
      }
    }
    if (mode === 'how') { howDrag = { y, scroll: howScroll }; return true; }
    return false;
  }
  if (type === 'pointermove') {
    if (howDrag) { howScroll = Math.max(0, howDrag.scroll + (howDrag.y - y)); return true; }
    return !!uiPressed;
  }
  if (type === 'pointerup' || type === 'pointercancel') {
    if (howDrag) { howDrag = null; return true; }
    if (uiPressed) {
      const b = uiPressed; uiPressed = null;
      if (type === 'pointerup' && x >= b.x - 8 && x <= b.x + b.w + 8 && y >= b.y - 8 && y <= b.y + b.h + 8) b.onTap(x, y);
      return true;
    }
  }
  return false;
};

/* ---------------- 首页（精简版：一键开始） ---------------- */
function drawHome() {
  if (homeImage.naturalWidth) {
    const scale = Math.max(W / homeImage.naturalWidth, H / homeImage.naturalHeight);
    const w = homeImage.naturalWidth * scale, h = homeImage.naturalHeight * scale;
    ctx.drawImage(homeImage, (W - w) / 2, (H - h) / 2, w, h);
  } else {
    const gradSky = ctx.createLinearGradient(0, 0, 0, H);
    gradSky.addColorStop(0, '#0b8fe0'); gradSky.addColorStop(1, '#dff4ff');
    ctx.fillStyle = gradSky; ctx.fillRect(0, 0, W, H);
  }
  snow(performance.now() / 1000);
  const pad = clamp(W * .045, 14, 28), top = __safeTop + 10;

  ctx.save();
  ctx.font = uiFont(clamp(W * .115, 38, 58), 900);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(10,70,140,.85)'; ctx.lineJoin = 'round';
  ctx.strokeText('奶蛙酷跑', W / 2, top + 34);
  ctx.fillStyle = '#fff'; ctx.fillText('奶蛙酷跑', W / 2, top + 34);
  uiText('雪 山 大 冒 险', W / 2, top + 74, 17, '#eaf7ff', 'center', 900);
  ctx.restore();

  pill(pad, top + 96, '🏆 最佳 ' + best + ' m');
  btn(pad, top + 138, 118, 38, '衣橱 · 成就', { size: 15 }, () => clickEl('boutique'));
  btn(W - pad - 40, top + 96, 40, 40, muted ? '✕' : '♪', { size: 18 }, () => clickEl('volume'));
  btn(W - pad - 88, top + 96, 40, 40, '?', { size: 19 }, () => clickEl('info'));

  // 一键开始：默认雪崩追逐 + 标准难度 + 混合赛道；玩法和难度只留两个小切换
  const panelH = 176, panelW = Math.min(W - pad * 2, 460);
  const px = (W - panelW) / 2, py = H - panelH - pad;
  rr(px, py, panelW, panelH, 26, 'rgba(248,252,255,.92)', 'rgba(255,255,255,.95)', 2);
  const inner = panelW - 32, ix = px + 16;
  const loading = $('start').disabled;
  btn(ix, py + 16, inner, 64, loading ? '加载中…' : '▶  开始游戏',
    { fill: loading ? undefined : '#ffcf1e', stroke: '#e08a00', size: 24, disabled: loading },
    () => start());
  const half = (inner - 10) / 2;
  btn(ix, py + 92, half, 44, chaseMode ? '▲ 雪崩追逐 ⇄' : '♥ 经典模式 ⇄', { size: 16 },
    () => selectMode(!chaseMode));
  const levelOrder = ['easy', 'normal', 'hard'];
  btn(ix + half + 10, py + 92, half, 44, '难度 · ' + levels[difficulty].title + ' ⇄', { size: 16 },
    () => selectLevel(levelOrder[(levelOrder.indexOf(difficulty) + 1) % 3]));
  uiText('左右滑动换道 · 上滑跳跃 · 下滑下蹲', W / 2, py + 156, 13, '#7d8fa3', 'center', 700);
  uiText('Designed by Shawnkent', W / 2, py - 14, 12, 'rgba(255,255,255,.9)', 'center', 700);
}

/* ---------------- 游戏 HUD ---------------- */
function drawHUD() {
  if (!g) return;
  const pad = clamp(W * .04, 12, 24), top = __safeTop + 10;
  pill(pad, top, '● ' + g.coins, { fill: 'rgba(255,244,200,.94)', color: '#9a5b00' });
  if (g.chasing) {
    pill(pad, top + 42, $('gap').textContent || '', {
      fill: g.gap < 15 ? 'rgba(255,80,80,.92)' : 'rgba(255,255,255,.9)',
      color: g.gap < 15 ? '#fff' : NAVY, size: 13
    });
  } else {
    let hearts = '';
    for (let i = 0; i < 3; i++) hearts += i < g.lives ? '♥' : '♡';
    uiText(hearts, pad + 34, top + 58, 24, '#ff4559', 'center', 900);
  }
  uiText(Math.floor(g.d) + ' m', W / 2, top + 18, 30, '#fff', 'center', 900);
  ctx.save(); ctx.font = uiFont(30, 900); ctx.restore();
  pill(W / 2 - 90, top + 40, $('region').textContent || '', { size: 13, h: 28 });

  btn(W - pad - 44, top, 44, 44, '❚❚', { size: 15 }, () => clickEl('stop'));
  btn(W - pad - 44, top + 52, 44, 40, muted ? '✕' : '♪', { size: 16 }, () => clickEl('volume'));

  // 笑气条（点按释放冲击波）
  const meterW = Math.min(W * .56, 300), mx = (W - meterW) / 2, my = top + 78;
  rr(mx, my, meterW, 16, 8, 'rgba(10,45,90,.35)');
  const frac = clamp(g.joy / g.charge);
  if (frac > 0) rr(mx, my, Math.max(16, meterW * frac), 16, 8, frac >= 1 ? '#ffd21e' : '#37c8ff');
  uiText($('power').textContent || '', W / 2, my + 28, 13, '#fff', 'center', 900);
  uiButtons.push({ x: mx, y: my - 8, w: meterW, h: 44, onTap: () => blast() });

  // Boss 进度
  const bossY = my + 44;
  uiText($('bossText').textContent || '', W / 2, bossY, 12, 'rgba(255,255,255,.95)', 'center', 800);
  const bossFrac = clamp(parseFloat($('bossFill').style.width) / 100 || 0);
  rr(mx, bossY + 10, meterW, 7, 4, 'rgba(10,45,90,.3)');
  if (bossFrac > 0) rr(mx, bossY + 10, Math.max(7, meterW * bossFrac), 7, 4, '#ff7a45');

  const eventName = $('eventName').textContent;
  if (eventName) pill(W / 2 - 80, bossY + 26, eventName, { size: 13, h: 28, fill: 'rgba(18,60,114,.75)', color: '#fff' });

  const tip = $('tip').textContent;
  if (tip) {
    ctx.font = uiFont(19, 900);
    const tw = ctx.measureText(tip).width + 36;
    rr((W - tw) / 2, H * .3, tw, 42, 21, 'rgba(18,60,114,.72)');
    uiText(tip, W / 2, H * .3 + 22, 19, '#fff', 'center', 900);
  }

  let sy = top + 92;
  if (g.rides.length) { pill(pad, sy, $('pack').textContent || '', { size: 13, h: 30 }); sy += 38; }
  if (g.fuseTime > 0) { pill(pad, sy, $('fusion').textContent || '', { size: 13, h: 30, fill: 'rgba(255,226,255,.94)' }); sy += 38; }
  if (g.magnet > 0) { pill(pad, sy, '磁铁' + ' ' + Math.ceil(g.magnet) + ' s', { size: 13, h: 30 }); sy += 38; }
  if (g.fly > 0) { pill(pad, sy, '牛来' + ' ' + Math.ceil(g.fly) + ' s', { size: 13, h: 30 }); sy += 38; }

  if (g.joy >= g.charge && mode === 'play') {
    btn(W - pad - 116, H - pad - 64, 116, 56, '💥 ' + '冲击波',
      { fill: '#ffd21e', stroke: '#e08a00', size: 18 }, () => blast());
  }
}

/* ---------------- 暂停 / 结算 ---------------- */
function drawResult() {
  dim(.42);
  const ended = mode === 'end';
  const recap = ended && !$('recap').hidden ? wrapLines($('recap').textContent || '', Math.min(W - 90, 350), 14) : [];
  const w = Math.min(W - 32, 430);
  const h = 330 + recap.length * 21 + (ended ? 118 : 0);
  const [x, y] = panelBox(w, Math.min(h, H - __safeTop - 24));
  let cy = y + 18;
  try { ctx.drawImage($('avatar'), x + w / 2 - 52, cy, 104, 104); } catch (e) {}
  cy += 112;
  uiText($('outcome').textContent || '', W / 2, cy, 27, INK, 'center', 900); cy += 34;
  uiText(($('stat').textContent || '') + '   ● ' + ($('sum').textContent || 0) + '   🏆 ' + ($('top').textContent || 0) + ' m',
    W / 2, cy, 18, '#9a5b00', 'center', 900); cy += 28;
  uiText($('tricks').textContent || '', W / 2, cy, 14, '#4a6b94', 'center', 700); cy += 22;
  uiText($('summary').textContent || '', W / 2, cy, 14, '#4a6b94', 'center', 700); cy += 26;
  for (const line of recap) { uiText(line, W / 2, cy, 14, '#33587f', 'center', 700); cy += 21; }
  if (recap.length) cy += 6;
  const bw = w - 48, bx = x + 24;
  if (ended && !$('secondLife').hidden) {
    btn(bx, cy, bw, 50, '● ' + REVIVE_COST + ' 奶币复活',
      { fill: '#1ec99d', color: '#fff', stroke: '#0a7a5f', size: 18, disabled: $('revive').disabled },
      () => clickEl('revive'));
    cy += 56;
    uiText($('funds').textContent || '', W / 2, cy, 12, '#7d8fa3', 'center', 700); cy += 20;
    btn(bx, cy, bw, 44, $('watch').textContent || '回放', { size: 16 }, () => clickEl('watch'));
    cy += 52;
  }
  btn(bx, cy, bw, 54, $('again').textContent || '开始游戏',
    { fill: '#ffcf1e', stroke: '#e08a00', size: 20 }, () => clickEl('again'));
  cy += 62;
  btn(bx, cy, bw, 44, '返回首页', { size: 16 }, () => clickEl('back'));
}

/* ---------------- 衣橱 / 成就 ---------------- */
function drawStore() {
  dim(.45);
  if (!$('closet').children.length) wardrobeUI();
  const w = Math.min(W - 24, 460), h = Math.min(H - __safeTop - 24, 640);
  const [x, y] = panelBox(w, h);
  uiText('奶蛙衣橱', W / 2, y + 34, 25, INK, 'center', 900);
  uiText('● ' + wallet + ' 奶币', W / 2, y + 64, 16, '#9a5b00', 'center', 900);
  closeBtn(x + w - 52, y + 12, () => clickEl('shopClose'));
  const entries = Object.entries(wardrobe);
  const cols = 3, gap = 10, cellW = (w - 32 - gap * (cols - 1)) / cols, cellH = cellW * 1.18;
  entries.forEach(([key, info], i) => {
    const cx = x + 16 + (i % cols) * (cellW + gap);
    const cy = y + 88 + Math.floor(i / cols) * (cellH + gap);
    const child = $('closet').children[i];
    const have = owned.has(key), wearing = outfit === key;
    rr(cx, cy, cellW, cellH, 18, wearing ? '#fff3c4' : 'rgba(230,242,255,.9)',
      wearing ? '#e08a00' : 'rgba(16,61,115,.18)', wearing ? 3 : 2);
    if (child) { try { ctx.drawImage(child.querySelector('canvas'), cx + 8, cy + 4, cellW - 16, (cellW - 16) * 130 / 160); } catch (e) {} }
    uiText(info[0], cx + cellW / 2, cy + cellH - 34, 14, INK, 'center', 900);
    uiText(wearing ? '已穿戴' : have ? '穿戴' : info[1] + ' 奶币',
      cx + cellW / 2, cy + cellH - 14, 13, have || wearing ? '#0a7a5f' : '#9a5b00', 'center', 800);
    uiButtons.push({
      x: cx, y: cy, w: cellW, h: cellH,
      disabled: !have && wallet < info[1],
      onTap: () => { if (child && child.onclick) child.onclick(); }
    });
  });
  const by = y + 88 + 3 * (cellH + gap) + 8;
  uiText('雪山成就', x + 20, by, 17, INK, 'left', 900);
  Object.entries(trophies).forEach(([key, name], i) => {
    const got = badges.has(key);
    uiText((got ? '★ ' : '☆ ') + name, x + 20 + (i % 2) * (w / 2 - 12),
      by + 28 + Math.floor(i / 2) * 24, 13, got ? '#b57900' : '#93a7bd', 'left', 800);
  });
}

/* ---------------- 玩法说明 ---------------- */
const HOW_ZH = [
  '左右滑动：换道，避开雪人和障碍，收集奶币。',
  '上滑或轻点：跳跃，跳过木栏；蓝色跳台自动翻一圈，腾空时再上滑一次可双翻。',
  '下滑：下蹲钻过横杆；空中下滑立即落地。',
  '',
  '经典模式：撞击损失一颗心，三颗心耗尽结束。',
  '雪崩追逐：撞击会让领先距离缩短，被追上结束；收集奶币、翻转落地、飞行都能拉开距离。',
  '',
  '碰到伙伴自动叠坐骑（最多三层），最下层先挡撞击；集齐特定三位可合体。',
  '奶币和完美闪避积攒笑气，攒满后点冲击波按钮（或笑气条）震飞前方障碍。',
  '紫色磁铁吸奶币 6 秒；捡到牛来可飞行 5 秒。',
  '',
  '每 3000 米迎战超人强，躲开红色落点坚持到音乐结束。',
  '结算可用 300 奶币复活（复活局不计纪录），也能看最后 5 秒慢镜回放。',
  '衣橱里用奶币解锁装扮，装扮不影响能力。'
];
function drawHow() {
  dim(.45);
  const w = Math.min(W - 24, 460), h = Math.min(H - __safeTop - 24, 620);
  const [x, y] = panelBox(w, h);
  uiText('怎么玩', W / 2, y + 34, 25, INK, 'center', 900);
  closeBtn(x + w - 52, y + 12, () => clickEl('close'));
  const lines = [];
  for (const p of HOW_ZH) lines.push(...(p ? wrapLines(p, w - 44, 15) : ['']));
  const viewH = h - 130, lineH = 24;
  howScroll = clamp(howScroll, 0, Math.max(0, lines.length * lineH - viewH));
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 8, y + 62, w - 16, viewH); ctx.clip();
  lines.forEach((line, i) => {
    uiText(line, x + 22, y + 76 + i * lineH - howScroll, 15, '#33587f', 'left', 700);
  });
  ctx.restore();
  btn(x + 24, y + h - 62, w - 48, 48, '知道了',
    { fill: '#ffcf1e', stroke: '#e08a00', size: 18 }, () => clickEl('learn'));
}
/* ---------------- 回放 ---------------- */
function drawReplay() {
  const pad = clamp(W * .04, 12, 24), top = __safeTop + 10;
  pill(pad, top, '回放', { fill: 'rgba(18,60,114,.8)', color: '#fff' });
  const sliderW = W - pad * 2 - 170, sx = pad + 76, sy = top + 8;
  rr(sx, sy, sliderW, 14, 7, 'rgba(10,45,90,.4)');
  const frac = clamp(Number($('timeline').value) || 0);
  if (frac > 0) rr(sx, sy, Math.max(14, sliderW * frac), 14, 7, '#ffd21e');
  uiButtons.push({
    x: sx, y: sy - 12, w: sliderW, h: 40,
    onTap: (x) => { $('timeline').value = clamp((x - sx) / sliderW); if ($('timeline').oninput) $('timeline').oninput(); }
  });
  btn(W - pad - 84, top, 40, 36, $('quarter').textContent || '1×', { size: 14 }, () => clickEl('quarter'));
  btn(W - pad - 40, top, 40, 36, '退出', { size: 13 }, () => clickEl('done'));
}

globalThis.__drawUI = function () {
  uiButtons = [];
  ctx.save();
  ctx.setTransform(view.width / W, 0, 0, view.height / H, 0, 0);
  if (mode === 'home') drawHome();
  else if (mode === 'play') drawHUD();
  else if (mode === 'pause' || mode === 'end') { drawHUD(); drawResult(); }
  else if (mode === 'store') drawStore();
  else if (mode === 'how') drawHow();
  else if (mode === 'replay') drawReplay();
  ctx.restore();
};
