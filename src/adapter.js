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
