'use strict';
/* 奶蛙进化论 网页版：游戏逻辑与抖音兴趣卡版同源（src/pages/index/index.tsx 转译），
   仅替换平台层：触摸/鼠标/键盘、HTMLAudio、localStorage、navigator.vibrate。 */
const assets = {
  "hero": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/4e7e7f9df9de.png",
  "heroPortrait": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/4e7e7f9df9de.png",
  "naiwaRun1": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/e9bf3c2bd74b.png",
  "naiwaRun2": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/ba356f58b0d5.png",
  "naiwaJump": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/cf5f6e23bd40.png",
  "egg": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/824355475a37.png",
  "mouse": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/66a37116b5ce.png",
  "bean": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/9d8d3dc7a90c.png",
  "fish": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/758cf2dc19df.png",
  "puff": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/844905a5bb5c.png",
  "hen": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/d2f4d790d732.png",
  "bunny": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/aa6c018b7cf9.png",
  "cat": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/3e54872a4956.png",
  "dog": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/cd1defeb58c6.png",
  "dudu": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/2b7c9383486c.png",
  "strong": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/ba0f097bfdea.png",
  "sfxDudu": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/b6fcd17e6b22.mp3",
  "sfxJump": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/2df1b0f2673c.mp3",
  "sfxDuck": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/c26ac31c943a.mp3",
  "sfxGaga": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/04d202aac2db.mp3",
  "sfxGajiao": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/c45439d8c89b.wav",
  "sfxCoin": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/043c1fd5d44c.mp3",
  "sfxStrong": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/a9f27cb16ef2.mp3",
  "niulai": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/898874d9202f.png",
  "sfxNiulai": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/ee68831c11b3.mp3",
  "sfxHorn": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/ef2c9861d576.mp3",
  "bgm": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/9df3b1e1ee11.mp3",
  "mini": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/d752b07dcfb9.png",
  "sfxAir": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/351b56e0424f.mp3",
  "sfxAndi": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/9f31a9b9c668.wav",
  "angel": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/3e576be5c338.png",
  "runawayCar": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/d42056ef2853.png",
  "naiwaJumpSide": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/8c24cb7f7163.png",
  "naiwaIdle": "https://lf-aihub.douyinpic.com/obj/developer/card_7723939038314515234_ext/imagex-q75/6e338d88ec1b.png",
  "laughLong": "https://lf-aihub.douyinvod.com/obj/developer/card_7723939038314515234_ext/0d834ef00dcd.mp3"
};
const GAME_CANVAS_FILL_CLASS = '', GAME_ONE_SCREEN_CLASS = '', GAME_STAGE_CLASS = '';
function CustomNavSpace() { return null }
function getPointerPoint(e) {
  const touch = (e && e.touches && e.touches[0]) || (e && e.changedTouches && e.changedTouches[0]);
  const x = touch ? (typeof touch.x === 'number' ? touch.x : touch.clientX)
    : (typeof (e && e.clientX) === 'number' ? e.clientX : null);
  const y = touch ? (typeof touch.y === 'number' ? touch.y : touch.clientY)
    : (typeof (e && e.clientY) === 'number' ? e.clientY : null);
  return (typeof x === 'number' && typeof y === 'number') ? { clientX: x, clientY: y } : null;
}
// ---- React hooks shim（单次挂载，state 变更通知 DOM 覆盖层）----
const __states = [];
let __stateIdx = 0;
function useState(init) {
  const i = __stateIdx++;
  if (!__states[i]) {
    __states[i] = { v: typeof init === 'function' ? init() : init };
    __states[i].set = (next) => {
      __states[i].v = typeof next === 'function' ? next(__states[i].v) : next;
      if (window.__onGameState) window.__onGameState(__states.map(s => s && s.v));
    };
  }
  return [__states[i].v, __states[i].set];
}
function useRef(init) { return { current: init }; }
function useCallback(fn) { return fn; }
const __effects = [];
function useEffect(fn) { __effects.push(fn); }
function useDidHide(fn) { document.addEventListener('visibilitychange', () => { if (document.hidden) fn(); }); }
function useDidShow(fn) { document.addEventListener('visibilitychange', () => { if (!document.hidden) fn(); }); }
// ---- Taro shim ----
function __audioCtx() {
  const a = new Audio();
  a.preload = 'auto';
  return {
    set src(u) { a.src = u; }, get src() { return a.src; },
    set volume(v) { a.volume = v; }, get volume() { return a.volume; },
    set loop(v) { a.loop = v; }, get loop() { return a.loop; },
    play() { const p = a.play(); if (p && p.catch) p.catch(() => {}); },
    pause() { a.pause(); },
    stop() { a.pause(); try { a.currentTime = 0; } catch (e) {} },
    seek(t) { try { a.currentTime = t; } catch (e) {} },
    onCanplay(cb) { a.addEventListener('canplay', cb, { once: true }); },
    destroy() { a.pause(); a.removeAttribute('src'); },
  };
}
const Taro = {
  getStorageSync(k) { try { const v = localStorage.getItem(k); return v === null ? '' : JSON.parse(v); } catch (e) { return ''; } },
  setStorageSync(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  getSystemInfoSync() { return { windowWidth: 375, windowHeight: 812, pixelRatio: window.devicePixelRatio || 2 }; },
  createInnerAudioContext: __audioCtx,
  vibrateShort(o) {
    try {
      if (navigator.vibrate) navigator.vibrate(o && o.type === 'heavy' ? 60 : o && o.type === 'light' ? 15 : 30);
    } catch (e) {}
  },
};
// ---- Canvas shim：逻辑 375x812，DPR 后备缓冲 ----
function useCanvas2D(opts) {
  const canvas = document.getElementById(opts.canvasId);
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 2));
  canvas.width = Math.round(opts.logicalWidth * dpr);
  canvas.height = Math.round(opts.logicalHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { canvasRef: { current: canvas }, ctxRef: { current: ctx }, canvasReady: true };
}
function useFrameScheduler() {
  let id = 0;
  return {
    scheduleNextFrame(cb) { id = requestAnimationFrame(cb); },
    cancelScheduledFrame() { cancelAnimationFrame(id); },
  };
}

const BEST_KEY = 'naiwa-ku-pao-best';
// 进化链：从奶蛋一路变变变，最后变成奶蛙
const EVOLUTION = [
    { at: 0, name: '奶蛋', key: 'egg' },
    { at: 250, name: '奶鼠', key: 'mouse' },
    { at: 700, name: '奶鱼', key: 'fish' },
    { at: 1300, name: '奶鸡', key: 'hen' },
    { at: 2100, name: '奶兔', key: 'bunny' },
    { at: 3200, name: '奶猫', key: 'cat' },
    { at: 4600, name: '奶狗', key: 'dog' },
    { at: 6500, name: '奶蛙', key: 'naiwa' },
];
const CAR_LINES = [
    '你有这么好的车为什么不早点告诉我',
    '啊啊啊这个这个',
    '1000万以内最好的车！',
];
// 难度递增：下一次触发间隔按当前距离所在阶段取随机值，奶狗(4600m)/奶蛙(6500m)后逐渐加密
function duduGap(distance) {
    if (distance >= 6500) return 150 + Math.random() * 100; // 奶蛙阶段 150-250m
    if (distance >= 4600) return 180 + Math.random() * 120; // 奶狗阶段 180-300m
    return 250 + Math.random() * 150; // 奶狗之前 250-400m（不变）
}
function carGap(distance) {
    if (distance >= 6500) return 320 + Math.random() * 180; // 奶蛙阶段 320-500m
    if (distance >= 4600) return 380 + Math.random() * 200; // 奶狗阶段 380-580m
    return 500 + Math.random() * 250; // 奶狗之前 500-750m（不变）
}
function freshGame() {
    return {
        lane: 0, pos: 0, naiwaPose: 1, naiwaMoveT: 0, jumpY: 0, jumpV: 0, duck: 0,
        hearts: 3, healFx: 0, reviveUsed: false, bonus: 0, duduAt: 300, distance: 0, speed: 0.22,
        entities: [], particles: [], spawnIn: 0.7, nextRowAt: 16, lastPrimary: '', primaryStreak: 0, segKind: '', segLeft: 0, segStep: 0, segMirror: 1, segEmpty: 0, lastSegKind: '', niuAt: 800, niuTime: 0, carAt: 350 + Math.random() * 100, /* 首发失控车 350-450m，之后每 500-750m */ carPhase: 0, carT: 0, carLane: 0, carLine: '', carHit: false,
        invincible: 0, shake: 0, time: 0, stage: 0, evolveBanner: 0, bannerText: '', bossAt: 800, bossFrom: 0, bossTime: 0, lastEmpty: 0, strikeIn: 0, strikes: [],
    };
}
function loadBest() {
    try {
        const v = Taro.getStorageSync(BEST_KEY);
        return typeof v === 'number' && v > 0 ? Math.floor(v) : 0;
    }
    catch {
        return 0;
    }
}
function Index() {
    const [size] = useState(() => {
        try {
            const info = Taro.getSystemInfoSync();
            return {
                w: Math.max(320, Math.min(480, info.windowWidth || 375)),
                h: Math.max(560, Math.min(920, info.windowHeight || 700)),
            };
        }
        catch {
            return { w: 375, h: 700 };
        }
    });
    const W = size.w;
    const H = size.h;
    const [phase, setPhase] = useState('ready');
    const [best, setBest] = useState(() => loadBest());
    const bestRef = useRef(best);
    const [result, setResult] = useState({ distance: 0, score: 0, form: '奶蛋' });
    const gameRef = useRef(freshGame());
    const phaseRef = useRef('ready');
    const visibleRef = useRef(true);
    const touchRef = useRef(null);
    const [hintOn, setHintOn] = useState(true);
    const [paused, setPaused] = useState(false);
    const pausedRef = useRef(false);
    const mutedRef = useRef(false);
    const bgmRef = useRef(null);
    const laughRef = useRef(null); // 奶蛙形态 18 秒大笑循环
    const laughOnRef = useRef(false);
    const sfxPoolRef = useRef({});
    const createAudio = () => {
        const create = Taro.createInnerAudioContext || globalThis.tt?.createInnerAudioContext;
        return create ? create() : null;
    };
    const ensureAudio = useCallback(() => {
        if (Object.keys(sfxPoolRef.current).length > 0)
            return;
        const urls = {
            // 跳跃用嘎嘎 gaga，下蹲用安迪 wav 版（弱起音已抬升、无 mp3 priming，各自独立实例），进化/击退 Boss 用哈哈大笑 air
            dudu: assets.sfxDudu, jump: assets.sfxGaga, duck: assets.sfxAndi,
            laugh: assets.sfxAir, gajiao: assets.sfxGajiao,
            strong: assets.sfxStrong, niulai: assets.sfxNiulai, horn: assets.sfxHorn,
        };
        for (const [key, url] of Object.entries(urls)) {
            // 每类音效独立实例池（strong 单实例可停），互不 stop/复用截断
            // 嘎叫给2个轮换：牛来连撞/受击重触发时不用对正在播的实例 stop+play（同帧竞态会吞声）
            const n = key === 'gajiao' ? 2 : 1;
            const ctxs = [];
            for (let i = 0; i < n; i++) {
                try {
                    const ctx = createAudio();
                    if (!ctx)
                        continue;
                    ctx.src = url; // 设置 src 即预加载，canplay 后首次 play 不吞声
                    try {
                        ctx.onCanplay?.(() => { });
                    }
                    catch { /* ignore */ }
                    ctx.volume = key === 'strong' || key === 'dudu' || key === 'niulai' ? 1.0 : key === 'duck' ? 0.5 : key === 'jump' ? 0.6 : 0.9;
                    ctxs.push(ctx);
                }
                catch { /* 音频不可用时静默 */ }
            }
            sfxPoolRef.current[key] = { ctxs, idx: 0 };
        }
        // 落地页 BGM：原 bgm.mp3 循环播放（宿主 BgmConfig 为 pause，进落地页由这里接续）
        try {
            const bgm = createAudio();
            if (bgm) {
                bgm.src = assets.bgm;
                bgm.loop = true;
                bgm.volume = 0.28;
                bgmRef.current = bgm;
            }
        }
        catch { /* ignore */ }
        // 奶蛙形态长大笑：独立循环实例预加载，进化成奶蛙才开始放
        try {
            const laugh = createAudio();
            if (laugh) {
                laugh.src = assets.laughLong;
                laugh.loop = true;
                laugh.volume = 0.7;
                laughRef.current = laugh;
            }
        }
        catch { /* ignore */ }
    }, []);
    useEffect(() => () => {
        try {
            bgmRef.current?.destroy?.();
        }
        catch { /* ignore */ }
        try {
            laughRef.current?.destroy?.();
        }
        catch { /* ignore */ }
        for (const pool of Object.values(sfxPoolRef.current)) {
            for (const c of pool.ctxs) {
                try {
                    c?.destroy?.();
                }
                catch { /* ignore */ }
            }
        }
    }, []);
    const playBgm = useCallback(() => {
        if (mutedRef.current)
            return;
        try {
            bgmRef.current?.play();
        }
        catch { /* ignore */ }
    }, []);
    const playSfx = useCallback((key) => {
        if (mutedRef.current)
            return;
        const pool = sfxPoolRef.current[key];
        if (!pool || pool.ctxs.length === 0)
            return;
        // 同类重触发（连续跳/蹲）stop 后重播；不同类独立实例互不打断；
        // 落地/蹲起/状态结束不 stop，音效完整播完
        const ctx = pool.ctxs[pool.idx % pool.ctxs.length];
        pool.idx += 1;
        // 首次播放不 stop：未就绪实例 stop+play 竞态会吞声；之后同类重触发 stop 后重播
        if (ctx.__played) {
            try {
                ctx.stop();
            }
            catch { /* ignore */ }
        }
        ctx.__played = true;
        try {
            ctx.play();
        }
        catch { /* ignore */ }
    }, []);
    const stopSfx = useCallback((key) => {
        const pool = sfxPoolRef.current[key];
        if (!pool)
            return;
        for (const ctx of pool.ctxs) {
            try {
                ctx.stop();
            }
            catch { /* ignore */ }
        }
    }, []);
    // 奶蛙长大笑控制：Boss 主题曲期间压到 0.35，其余 0.7
    const setLaughVolume = useCallback((boss) => {
        try {
            if (laughRef.current)
                laughRef.current.volume = boss ? 0.35 : 0.7;
        }
        catch { /* ignore */ }
    }, []);
    const startLaughLong = useCallback((boss = false) => {
        if (mutedRef.current || !laughRef.current)
            return;
        setLaughVolume(boss);
        if (laughOnRef.current)
            return;
        laughOnRef.current = true;
        try {
            laughRef.current.play();
        }
        catch { /* ignore */ }
    }, [setLaughVolume]);
    const pauseLaughLong = useCallback(() => {
        if (!laughOnRef.current)
            return;
        laughOnRef.current = false;
        try {
            laughRef.current?.pause();
        }
        catch { /* ignore */ }
    }, []);
    const stopLaughLong = useCallback(() => {
        laughOnRef.current = false;
        try {
            laughRef.current?.pause();
        }
        catch { /* ignore */ }
        try {
            laughRef.current?.seek?.(0);
        }
        catch { /* ignore */ }
    }, []);
    const togglePause = useCallback(() => {
        setPaused((prev) => {
            pausedRef.current = !prev;
            if (!prev) {
                try {
                    bgmRef.current?.pause();
                }
                catch { /* ignore */ }
                stopSfx('strong');
                pauseLaughLong();
            }
            else {
                ensureAudio();
                playBgm();
                if (gameRef.current.bossTime > 0)
                    playSfx('strong');
                if (EVOLUTION[gameRef.current.stage].key === 'naiwa')
                    startLaughLong(gameRef.current.bossTime > 0);
            }
            return !prev;
        });
    }, [stopSfx, ensureAudio, playBgm, playSfx, pauseLaughLong, startLaughLong]);
    const { canvasRef, ctxRef, canvasReady } = useCanvas2D({
        canvasId: 'game-canvas',
        logicalWidth: W,
        logicalHeight: H,
    });
    const { scheduleNextFrame, cancelScheduledFrame } = useFrameScheduler();
    const spritesRef = useRef({});
    useEffect(() => {
        if (!canvasReady)
            return;
        const urls = {
            naiwaRun1: assets.naiwaRun1, naiwaRun2: assets.naiwaRun2, naiwaJump: assets.naiwaJump, naiwaJumpSide: assets.naiwaJumpSide, naiwaIdle: assets.naiwaIdle,
            egg: assets.egg, mouse: assets.mouse, bean: assets.bean, fish: assets.fish,
            puff: assets.puff, hen: assets.hen, bunny: assets.bunny, cat: assets.cat,
            dog: assets.dog, dudu: assets.dudu, strong: assets.strong, niulai: assets.niulai, mini: assets.mini, angel: assets.angel, runawayCar: assets.runawayCar,
        };
        const loaded = {};
        for (const [key, url] of Object.entries(urls)) {
            try {
                const canvas = canvasRef.current;
                const img = canvas && canvas.createImage ? canvas.createImage() : new globalThis.Image();
                img.src = url;
                loaded[key] = img;
            }
            catch {
                loaded[key] = null;
            }
        }
        spritesRef.current = loaded;
    }, [canvasReady, canvasRef]);
    useDidHide(() => { visibleRef.current = false; });
    useDidShow(() => { visibleRef.current = true; });
    const setPhaseBoth = useCallback((p) => {
        phaseRef.current = p;
        setPhase(p);
    }, []);
    const startGame = useCallback(() => {
        ensureAudio(); // 用户点击开始后解锁音频
        playBgm(); // BGM 循环持续播放，不随开局停止
        stopSfx('strong');
        stopLaughLong(); // 新局从奶蛋开始，长大笑停掉重置
        gameRef.current = freshGame();
        pausedRef.current = false;
        setPaused(false);
        setHintOn(true);
        setTimeout(() => setHintOn(false), 4000);
        setPhaseBoth('playing');
    }, [setPhaseBoth, ensureAudio, stopSfx, playBgm, stopLaughLong]);
    useEffect(() => {
        if (!hintOn)
            return;
        const t = setTimeout(() => setHintOn(false), 4000);
        return () => clearTimeout(t);
    }, [hintOn]);
    const endGame = useCallback(() => {
        const g = gameRef.current;
        const dist = Math.floor(g.distance);
        setResult({ distance: dist, score: dist + g.bonus, form: EVOLUTION[g.stage].name });
        setBest((prev) => {
            const next = Math.max(prev, dist + g.bonus);
            bestRef.current = next;
            try {
                Taro.setStorageSync(BEST_KEY, next);
            }
            catch { /* ignore */ }
            return next;
        });
        stopSfx('strong');
        stopLaughLong(); // 结算停长大笑
        setPhaseBoth('over');
    }, [setPhaseBoth, stopSfx, stopLaughLong]);
    // 每局一次免费复活：血量归零先弹小窗，放弃才结算
    const onDeath = useCallback(() => {
        const g = gameRef.current;
        if (!g.reviveUsed) {
            g.reviveUsed = true;
            pauseLaughLong(); // 复活弹窗期间先停，复活后恢复
            setPhaseBoth('revive');
        }
        else {
            endGame();
        }
    }, [endGame, setPhaseBoth, pauseLaughLong]);
    const doRevive = useCallback(() => {
        const g = gameRef.current;
        g.hearts = 3;
        g.invincible = 2;
        g.shake = 0;
        g.jumpY = 0;
        g.jumpV = 0;
        g.duck = 0;
        // 清掉玩家前方近距离障碍与导弹、失控车，给反应空间
        g.entities = g.entities.filter((e) => e.z < 0.45);
        g.strikes = [];
        g.carPhase = 0;
        g.carT = 0;
        ensureAudio();
        playBgm();
        if (EVOLUTION[g.stage].key === 'naiwa')
            startLaughLong(g.bossTime > 0); // 复活仍是奶蛙则恢复长大笑
        setPhaseBoth('playing');
    }, [ensureAudio, playBgm, setPhaseBoth, startLaughLong]);
    const moveLane = useCallback((dir) => {
        const g = gameRef.current;
        const next = Math.max(-1, Math.min(1, g.lane + dir));
        if (next !== g.lane) {
            g.naiwaPose = dir;
            g.naiwaMoveT = 0.4;
        } // 换道短暂显示对应手帧，结束后回大笑默认图
        g.lane = next;
    }, []);
    const jump = useCallback(() => {
        const g = gameRef.current;
        if (g.jumpY <= 0.01) {
            g.jumpV = 2.78;
            g.duck = 0;
            if (EVOLUTION[g.stage].key !== 'naiwa')
                playSfx('jump');
        } // 奶蛙形态长大笑覆盖嘎嘎
    }, [playSfx]);
    const duck = useCallback(() => {
        const g = gameRef.current;
        if (g.jumpY > 0.05)
            g.jumpV = -4;
        g.duck = 0.7;
        if (EVOLUTION[g.stage].key !== 'naiwa')
            playSfx('duck'); // 奶蛙形态长大笑覆盖安迪
    }, [playSfx]);
    const update = useCallback((dt) => {
        const g = gameRef.current;
        if (pausedRef.current)
            return;
        g.time += dt;
        if (phaseRef.current !== 'playing')
            return;
        g.distance += dt * g.speed * 55;
        g.evolveBanner = Math.max(0, g.evolveBanner - dt);
        g.healFx = Math.max(0, g.healFx - dt);
        g.naiwaMoveT = Math.max(0, g.naiwaMoveT - dt);
        while (g.stage < EVOLUTION.length - 1 && g.distance >= EVOLUTION[g.stage + 1].at) {
            // 进化只靠 HUD 进度条+倒数提示，不弹大横幅、不震动，仅一小撮粒子
            g.stage += 1;
            if (g.hearts < 3) {
                g.hearts += 1;
                g.healFx = 1.2;
            } // 进化回一滴血，上限3
            if (EVOLUTION[g.stage].key === 'naiwa')
                startLaughLong(g.bossTime > 0); // 进化成奶蛙开始循环长大笑，不叠短大笑
            else
                playSfx('laugh');
            for (let i = 0; i < 10; i++) {
                g.particles.push({
                    x: W / 2 + g.pos * W * 0.3, y: H * 0.74,
                    vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 160 - 40,
                    life: 0.6, color: ['#FFCF1E', '#9BE15D', '#FFFFFF'][i % 3],
                });
            }
        }
        // 超人强 Boss：800m 首次，之后每 1200m，坚持约 20 秒
        if (g.bossTime <= 0 && g.distance >= g.bossAt) {
            g.bossTime = 20;
            if (g.carPhase !== 0) {
                g.carPhase = 0;
                g.carT = 0;
                g.carAt = g.distance + 700;
            } // 超人强在场不许有失控车：取消预警/车身，顺延到 Boss 之后
            g.strikeIn = 1.2;
            g.evolveBanner = 1.2;
            g.bannerText = '超人强来了！坚持住！';
            playSfx('strong');
            setLaughVolume(true); // Boss 主题曲期间长大笑压低不打架
            try {
                if (bgmRef.current)
                    bgmRef.current.volume = 0.08;
            }
            catch { /* ignore */ }
            try {
                Taro.vibrateShort({ type: 'heavy' });
            }
            catch { /* ignore */ }
        }
        if (g.bossTime > 0) {
            g.bossTime -= dt;
            g.strikeIn -= dt;
            if (g.strikeIn <= 0) {
                g.strikeIn = Math.max(0.75, 1.25 - (20 - g.bossTime) / 60);
                // 发射小 GG Bond：起点为超人强当前身位（与绘制公式一致），飞向随机赛道
                const sx = 0.5 + Math.sin(g.time * 1.6) * 0.14;
                const sy = 0.3 + 0.165 - 0.1;
                const lane1 = Math.floor(Math.random() * 3) - 1;
                g.strikes.push({ lane: lane1, t: 0.95, dur: 0.95, sx, sy });
                if (g.bossTime < 10 && Math.random() < 0.45) {
                    // 后半程双发：第二发打另一条道
                    const others = [-1, 0, 1].filter((l) => l !== lane1);
                    g.strikes.push({ lane: others[Math.floor(Math.random() * 2)], t: 1.15, dur: 1.15, sx, sy });
                }
                // 每次扔技能出手瞬间震一下（双发也只震一次）；不支持的设备静默降级
                try {
                    Taro.vibrateShort({ type: 'medium' });
                }
                catch { /* ignore */ }
            }
            for (const st of g.strikes) {
                st.t -= dt;
                if (st.t <= 0 && st.t > -dt) {
                    if (st.lane === Math.round(g.pos) && g.jumpY < 0.3 && g.invincible <= 0 && g.niuTime <= 0) { // 牛来冲锋期间导弹也不扣血
                        g.hearts -= 1;
                        g.invincible = 1.1;
                        g.shake = 1;
                        playSfx('gajiao');
                        try {
                            Taro.vibrateShort({ type: 'heavy' });
                        }
                        catch { /* ignore */ }
                        if (g.hearts <= 0) {
                            onDeath();
                            return;
                        }
                    }
                    for (let i = 0; i < 14; i++) {
                        g.particles.push({
                            x: W / 2 + st.lane * W * 0.3, y: H * 0.86,
                            vx: (Math.random() - 0.5) * 320, vy: -Math.random() * 300 - 40,
                            life: 0.6, color: i % 2 ? '#E63950' : '#FFD93D',
                        });
                    }
                }
            }
            g.strikes = g.strikes.filter((st) => st.t > -0.18);
            if (g.bossTime <= 0) {
                g.bossFrom = g.distance;
                g.bossAt = g.distance + 1200;
                if (g.carPhase === 0 && g.carAt < g.distance + 150)
                    g.carAt = g.distance + 150 + Math.random() * 100; // Boss 刚结束不贴脸刷失控车
                g.strikes = [];
                g.bonus += 300;
                g.evolveBanner = 1.2;
                g.bannerText = '击退超人强！+300 分';
                stopSfx('strong');
                setLaughVolume(false); // Boss 结束长大笑恢复音量
                try {
                    if (bgmRef.current)
                        bgmRef.current.volume = 0.28;
                }
                catch { /* ignore */ }
                if (EVOLUTION[g.stage].key !== 'naiwa')
                    playSfx('laugh'); // 奶蛙形态长大笑在放，不叠短大笑
            }
        }
        // 牛来道具：每约 800m 在跑道上出现一个
        if (g.distance >= g.niuAt) {
            g.niuAt = g.distance + 800;
            g.entities.push({ lane: Math.floor(Math.random() * 3) - 1, z: 0, type: 'niulai', hit: false });
        }
        if (g.niuTime > 0 && g.niuTime - dt <= 0)
            g.invincible = Math.max(g.invincible, 1.5); // 牛来结束给1.5秒无敌反应时间（闪烁提示）
        g.niuTime = Math.max(0, g.niuTime - dt);
        // 失控车：每约 500-750m 从后方追来（Boss/牛来期间不触发，Boss 将至也不触发、预警/车身不与 Boss 重叠）
        if (g.carPhase === 0 && g.distance >= g.carAt && g.bossTime <= 0 && g.niuTime <= 0 && g.bossAt - g.distance > 160) {
            g.carPhase = 1;
            g.carT = 3;
            g.carLane = Math.floor(Math.random() * 3) - 1;
            g.carHit = false;
            g.carLine = CAR_LINES[Math.floor(Math.random() * CAR_LINES.length)];
            playSfx('horn');
        }
        else if (g.carPhase === 1) {
            g.carT -= dt;
            if (g.carT <= 0) {
                g.carPhase = 2;
                g.carT = 0;
            }
        }
        else if (g.carPhase === 2) {
            g.carT += dt * 1.15;
            if (!g.carHit && g.carT >= 0.28 && g.carT <= 0.48 && g.carLane === Math.round(g.pos) && g.jumpY < 0.3 && g.invincible <= 0 && g.niuTime <= 0) {
                g.carHit = true;
                g.hearts -= 1;
                g.invincible = 1.1;
                g.shake = 1;
                playSfx('gajiao');
                try {
                    Taro.vibrateShort({ type: 'heavy' });
                }
                catch { /* ignore */ }
                if (g.hearts <= 0) {
                    onDeath();
                    return;
                }
            }
            if (g.carT >= 1.95) {
                g.carPhase = 0;
                g.carAt = g.distance + carGap(g.distance);
            }
        }
        // 速度：630m 前原曲线（0.24→0.53），之后缓坡持续加速、无上限（奶狗4600m≈0.66、奶蛙6500m≈0.73）
        g.speed = (g.distance <= 630 ? Math.min(0.53, 0.24 + g.distance / 2170) : 0.53 + (g.distance - 630) / 30000) * (g.niuTime > 0 ? 1.45 : 1);
        g.pos += (g.lane - g.pos) * Math.min(1, dt * 11);
        if (g.jumpV !== 0 || g.jumpY > 0) {
            g.jumpY += g.jumpV * dt;
            g.jumpV -= 7.2 * dt;
            if (g.jumpY <= 0) {
                g.jumpY = 0;
                g.jumpV = 0;
            }
        }
        g.duck = Math.max(0, g.duck - dt);
        g.invincible = Math.max(0, g.invincible - dt);
        g.shake = Math.max(0, g.shake - dt * 3);
        // 段落式生成（参照原版 festival.js forkRows/pursuitRows/bossRows + expedition 随机 spacing）：
        // 每段 4-7 排随机切换模式，排间距区间随机（有下限防过近），同排两障碍 z 错位，
        // 空道按走位逻辑摆动而非纯随机；保证不空排、同类型不连刷>2排、始终有可过路线
        const baseGap = g.distance < 200 ? 20 : Math.max(13.5, 18.5 - g.distance / 900);
        const SEG_GAP = {
            weave: [0.92, 1.1], jumpduck: [0.95, 1.18], gates: [1.0, 1.2], breathe: [1.28, 1.58], pursuit: [1.05, 1.28],
        };
        while (g.distance >= g.nextRowAt) {
            const overshoot = g.distance - g.nextRowAt;
            // 段落切换：随机选新段（不与上一段重复），开局只出舒缓段
            if (g.segLeft <= 0) {
                const pool = g.distance < 200
                    ? ['breathe', 'jumpduck']
                    : ['weave', 'jumpduck', 'gates', 'breathe', 'pursuit', 'weave', 'gates'];
                let kind = pool[Math.floor(Math.random() * pool.length)];
                if (kind === g.lastSegKind)
                    kind = pool[(pool.indexOf(kind) + 1) % pool.length];
                g.segKind = kind;
                g.lastSegKind = kind;
                g.segLeft = 4 + Math.floor(Math.random() * 4); // 4-7 排
                g.segStep = 0;
                g.segMirror = Math.random() < 0.5 ? -1 : 1;
                g.segEmpty = Math.floor(Math.random() * 3) - 1;
            }
            const [gapLo, gapHi] = SEG_GAP[g.segKind] || [1, 1.15];
            const rowGap = Math.max(13.5, baseGap * (gapLo + Math.random() * (gapHi - gapLo)));
            g.nextRowAt += rowGap;
            const rowZ = Math.max(-0.1, 0.02 - overshoot * 0.01);
            const step = g.segStep;
            g.segStep += 1;
            g.segLeft -= 1;
            // 主类型：段落内交替优先，全局同类型最多连 2 排
            let primary = step % 2 === 0
                ? (g.lastPrimary === 'bar' ? 'branch' : 'bar')
                : (g.lastPrimary === 'bar' ? 'bar' : 'branch');
            if (g.segKind === 'jumpduck' || g.segKind === 'weave') {
                primary = step % 2 === 0 ? 'bar' : 'branch';
                if (g.segMirror < 0)
                    primary = primary === 'bar' ? 'branch' : 'bar';
            }
            else if (Math.random() < 0.4) {
                primary = Math.random() < 0.5 ? 'bar' : 'branch';
            }
            if (primary === g.lastPrimary) {
                g.primaryStreak += 1;
                if (g.primaryStreak >= 2) {
                    primary = primary === 'bar' ? 'branch' : 'bar';
                    g.primaryStreak = 0;
                }
            }
            else
                g.primaryStreak = 0;
            g.lastPrimary = primary;
            const secondary = primary === 'bar' ? 'branch' : 'bar';
            // 空道走位：按段落模式摆动（forkRows 的 0,-1,0,1 摆动等）
            let empty = g.segEmpty;
            if (g.segKind === 'weave') {
                empty = g.segMirror * [0, -1, 0, 1, 0, -1, 0][step % 7];
            }
            else if (g.segKind === 'gates') {
                empty = g.segMirror * [-1, 0, 1, 0, -1, 0, 1][step % 7];
            }
            else if (g.segKind === 'pursuit') {
                empty = 0; // 中道留空换道，边道障碍左右交替（pursuitRows）
            }
            else if (g.segKind === 'jumpduck') {
                if (step > 0 && Math.random() < 0.45)
                    empty = Math.max(-1, Math.min(1, empty + (Math.random() < 0.5 ? -1 : 1)));
            }
            else {
                // breathe：空道随机游走，每步至多挪一道
                empty = Math.max(-1, Math.min(1, empty + Math.floor(Math.random() * 3) - 1));
            }
            g.segEmpty = empty;
            g.lastEmpty = empty;
            const lanes = [-1, 0, 1].filter((l) => l !== empty);
            // 同排第二障碍 z 错位（原版 +6/+7m），不再整排对齐
            const zOff = 0.04 + Math.random() * 0.06;
            if (g.distance >= g.duduAt && g.bossTime <= 0) {
                // 肥嘟嘟突袭排：突袭 + 一道静态障碍，出现必播配音；下次间隔 250-400m
                g.duduAt = g.distance + duduGap(g.distance);
                const side = Math.random() < 0.5 ? -1 : 1;
                g.entities.push({
                    lane: side * 2.3, z: rowZ + 0.08, type: 'dudu', hit: false,
                    rush: true, fromLane: side * 2.3, targetLane: Math.round(g.pos),
                });
                playSfx('dudu');
                g.entities.push({ lane: lanes[step % 2], z: rowZ, type: primary, hit: false });
            }
            else if (g.distance <= 120 || g.segKind === 'breathe') {
                // 热身/呼吸段：单障碍，但每排必有
                g.entities.push({ lane: lanes[Math.floor(Math.random() * 2)], z: rowZ, type: primary, hit: false });
            }
            else if (g.segKind === 'pursuit' && step % 2 === 0) {
                // 追击段：边道单障碍左右交替，偶尔补第二道错位
                const sideLane = g.segMirror * (step % 4 === 0 ? -1 : 1);
                g.entities.push({ lane: sideLane, z: rowZ, type: primary, hit: false });
                if (Math.random() < 0.5)
                    g.entities.push({ lane: -sideLane, z: rowZ + zOff + 0.03, type: secondary, hit: false });
            }
            else if (g.bossTime > 0 && Math.random() < 0.3) {
                // Boss 战略减：偶尔单障碍，绝不空排
                g.entities.push({ lane: lanes[0], z: rowZ, type: primary, hit: false });
            }
            else if (g.segKind === 'jumpduck' && step % 2 === 1) {
                // 跳蹲交替段：单双交替，单排障碍压在走位道上逼跳/蹲（原版 forkRows action 压 route 道）
                g.entities.push({ lane: empty, z: rowZ, type: primary, hit: false });
            }
            else {
                // 双障碍排：木栏+横杆占两道、z 错位偏移，留一条空道
                g.entities.push({ lane: lanes[0], z: rowZ, type: primary, hit: false });
                g.entities.push({ lane: lanes[1], z: rowZ + zOff, type: secondary, hit: false });
            }
        }
        const playerLane = Math.round(g.pos);
        // 第一遍只推进位置，记下跨线前的 z
        for (const e of g.entities) {
            ;
            e.prevZ = e.z;
            e.z += dt * g.speed * (0.55 + e.z);
            if (e.rush && e.fromLane !== undefined && e.targetLane !== undefined) {
                const k = Math.min(1, Math.max(0, (e.z - 0.12) / 0.73));
                e.lane = e.fromLane + (e.targetLane - e.fromLane) * k;
            }
        }
        // 第二遍先拾取牛来、第三遍再判碰撞：同帧刚骑上牛来时障碍只会被撞飞，不会先扣血
        for (const pass of [0, 1]) {
            for (const e of g.entities) {
                const prevZ = e.prevZ;
                const niuPickup = e.type === 'niulai' && e.z >= 0.84 && e.z <= 1.1 && Math.abs(e.lane - g.pos) <= 0.65;
                if (pass === 0 && !niuPickup)
                    continue;
                if (pass === 1 && e.type === 'niulai')
                    continue;
                if (!e.hit && (niuPickup || (e.type !== 'niulai' && prevZ < 0.93 && e.z >= 0.93 && Math.round(e.lane) === playerLane))) {
                    e.hit = true;
                    if (e.type === 'niulai') {
                        g.niuTime = 6;
                        playSfx('niulai');
                        g.evolveBanner = 1.2;
                        g.bannerText = '牛来！冲冲冲！';
                        for (let i = 0; i < 24; i++) {
                            g.particles.push({
                                x: W / 2 + g.pos * W * 0.3, y: H * 0.8,
                                vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 300 - 60,
                                life: 0.7, color: ['#FFCF1E', '#FF9EC6', '#FFFFFF'][i % 3],
                            });
                        }
                    }
                    else {
                        const cleared = g.niuTime > 0 || // 牛来冲锋撞飞一切
                            (e.type === 'bar' && g.jumpY > 0.32) ||
                            (e.type === 'branch' && g.duck > 0);
                        if (g.niuTime > 0) {
                            g.bonus += 30;
                            playSfx('gajiao');
                            for (let i = 0; i < 16; i++) {
                                g.particles.push({
                                    x: W / 2 + g.pos * W * 0.3, y: H * 0.76,
                                    vx: (Math.random() - 0.5) * 420, vy: -Math.random() * 360 - 80,
                                    life: 0.7, color: ['#FFCF1E', '#E63950', '#FFFFFF'][i % 3],
                                });
                            }
                        }
                        if (!cleared && g.invincible <= 0 && g.niuTime <= 0) {
                            g.hearts -= 1;
                            g.invincible = 1.1;
                            g.shake = 1;
                            playSfx('gajiao'); // 撞障碍/肥嘟嘟受击必响嘎叫（此前漏了这一处，只有震动）
                            try {
                                Taro.vibrateShort({ type: 'heavy' });
                            }
                            catch { /* ignore */ }
                            if (g.hearts <= 0) {
                                onDeath();
                                return;
                            }
                        }
                    }
                }
            }
        }
        g.entities = g.entities.filter((e) => e.z < 1.42);
        for (const p of g.particles) {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 520 * dt;
            p.life -= dt;
        }
        g.particles = g.particles.filter((p) => p.life > 0);
    }, [W, H, onDeath, playSfx, stopSfx, startLaughLong, setLaughVolume]);
    const draw = useCallback((ctx) => {
        const g = gameRef.current;
        // 手写圆角矩形路径：真机 Canvas 不支持 ctx.roundRect 时回退 rect 会变直角，统一用此函数保证胶囊圆角
        const pill = (x, y, w, h, r) => {
            const rad = Math.max(0, Math.min(r, w / 2, h / 2));
            ctx.moveTo(x + rad, y);
            ctx.lineTo(x + w - rad, y);
            ctx.arcTo(x + w, y, x + w, y + rad, rad);
            ctx.lineTo(x + w, y + h - rad);
            ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
            ctx.lineTo(x + rad, y + h);
            ctx.arcTo(x, y + h, x, y + h - rad, rad);
            ctx.lineTo(x, y + rad);
            ctx.arcTo(x, y, x + rad, y, rad);
            ctx.closePath();
        };
        const horizon = H * 0.3;
        const groundY = H * 0.94;
        ctx.save();
        if (g.shake > 0) {
            ctx.translate((Math.random() - 0.5) * 10 * g.shake, (Math.random() - 0.5) * 8 * g.shake);
        }
        // sky
        const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.4);
        sky.addColorStop(0, '#FFF3A6');
        sky.addColorStop(1, '#DFF5A8');
        ctx.fillStyle = sky;
        ctx.fillRect(-12, -12, W + 24, horizon + 14);
        // sun
        ctx.fillStyle = '#FFF3B0';
        ctx.beginPath();
        ctx.arc(W * 0.84, H * 0.09, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (const [cx, cy, cr] of [[0.16, 0.07, 20], [0.42, 0.12, 15], [0.66, 0.05, 17]]) {
            ctx.beginPath();
            ctx.ellipse(W * cx, H * cy, cr * 1.9, cr * 0.62, 0, 0, Math.PI * 2);
            ctx.ellipse(W * cx + cr, H * cy + 4, cr * 1.3, cr * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // green hills
        const hillColors = ['#9BD45E', '#7FBF45', '#A8DC6B', '#6FAE3B', '#93CC55'];
        const peaks = [0.02, 0.24, 0.46, 0.7, 0.92];
        for (let i = 0; i < peaks.length; i++) {
            const px = peaks[i] * W;
            const ph = horizon * (0.3 + (i % 3) * 0.09);
            ctx.fillStyle = hillColors[i];
            ctx.beginPath();
            ctx.ellipse(px, horizon + 6, W * 0.3, ph, 0, Math.PI, Math.PI * 2);
            ctx.fill();
        }
        ctx.fillStyle = '#8FCB4F';
        ctx.fillRect(-12, horizon - 4, W + 24, 8);
        // grass ground
        const ground = ctx.createLinearGradient(0, horizon, 0, H);
        ground.addColorStop(0, '#B5E07A');
        ground.addColorStop(1, '#5FA83C');
        ctx.fillStyle = ground;
        ctx.fillRect(-12, horizon, W + 24, H - horizon + 12);
        // 天使奶蛙远景（原路边树位置）：两侧半透明柔和融入，不挡赛道
        const angelImg = spritesRef.current.angel;
        if (angelImg && angelImg.width) {
            const ah = H * 0.42;
            const aw = ah * (angelImg.width / angelImg.height);
            const ay = horizon - ah + 56;
            // 天使图本身底部逐条淡出融进草地，不再叠全宽绿色渐变矩形（会形成生硬色带）
            const feather = H * 0.14;
            const drawAngel = (ax) => {
                ctx.save();
                ctx.globalAlpha = 0.6;
                ctx.drawImage(angelImg, 0, 0, angelImg.width, angelImg.height * (1 - feather / ah), ax, ay, aw, ah - feather);
                const strips = 20;
                for (let i = 0; i < strips; i++) {
                    const t = i / strips;
                    ctx.globalAlpha = 0.6 * (1 - t) * (1 - t);
                    const sy = angelImg.height * (1 - feather / ah) + (angelImg.height * feather / ah) * t;
                    const sh = (angelImg.height * feather / ah) / strips + 1;
                    ctx.drawImage(angelImg, 0, sy, angelImg.width, sh, ax, ay + ah - feather + feather * t, aw, feather / strips + 1);
                }
                ctx.restore();
            };
            drawAngel(-aw * 0.18);
            drawAngel(W - aw * 0.82);
            // 顶部轻压暗提 HUD 对比度：拉长渐变、降低浓度，避免横带感
            const topFade = ctx.createLinearGradient(0, 0, 0, H * 0.46);
            topFade.addColorStop(0, 'rgba(38,77,18,0.26)');
            topFade.addColorStop(1, 'rgba(38,77,18,0)');
            ctx.fillStyle = topFade;
            ctx.fillRect(-12, -12, W + 24, H * 0.46 + 12);
        }
        // 草坪速度线：两侧短线随距离推进，与玩家速度同步
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineCap = 'round';
        for (let i = 0; i < 10; i++) {
            const phase = ((g.distance * 0.9 + i * 37) % 100) / 100;
            const ly = horizon + 30 + phase * (H - horizon - 60);
            const spread = 0.62 + phase * 0.5;
            const len = 8 + phase * 26;
            ctx.lineWidth = 2 + phase * 2;
            for (const side of [-1, 1]) {
                const lx = W / 2 + side * W * spread * 0.5;
                ctx.beginPath();
                ctx.moveTo(lx, ly);
                ctx.lineTo(lx + side * len * 0.35, ly + len);
                ctx.stroke();
            }
        }
        const proj = (lane, z) => {
            const zz = Math.max(-0.12, Math.min(1.45, z));
            const scale = 0.22 + 0.95 * Math.pow(Math.max(0, zz), 1.35);
            return {
                x: W / 2 + lane * W * 0.3 * scale,
                y: horizon + (groundY - horizon) * Math.sign(zz) * Math.pow(Math.abs(zz), 1.7),
                scale,
            };
        };
        // track
        ctx.fillStyle = 'rgba(255,243,190,0.88)';
        ctx.beginPath();
        const tl = proj(-1.55, 0);
        const tr = proj(1.55, 0);
        const bl = proj(-1.55, 1.12);
        const br = proj(1.55, 1.12);
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.fill();
        // 路面虚线：与障碍同一透视/推进规律。障碍 dz/ddistance=(0.55+z)/55，
        // 虚线按固定米数（每6m一道、长3m）锚定世界距离，由 g.distance 驱动，
        // 加速/牛来冲锋时与障碍同步变速。
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        const zOfMetersAhead = (m) => 1.48 * Math.exp(-m / 55) - 0.55;
        for (const laneEdge of [-0.5, 0.5]) {
            const firstDash = Math.ceil(g.distance / 6) * 6;
            for (let k = -1; k < 14; k++) {
                const ahead = firstDash + k * 6 - g.distance;
                const zFar = zOfMetersAhead(ahead);
                const zNear = zOfMetersAhead(ahead - 3);
                if (zNear < 0 || zFar > 1.12)
                    continue;
                const a = proj(laneEdge, Math.max(0, zFar));
                const b = proj(laneEdge, Math.min(1.12, zNear));
                ctx.lineWidth = Math.max(1, 4 * a.scale);
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
        }
        const drawDudu = (x, y, sc, rush = false) => {
            const img = spritesRef.current.dudu;
            const bounce = Math.abs(Math.sin(g.time * 7 + x * 0.05)) * 12 * sc;
            ctx.fillStyle = 'rgba(46,94,20,0.28)';
            ctx.beginPath();
            ctx.ellipse(x, y + 3, 34 * sc, 8 * sc, 0, 0, Math.PI * 2);
            ctx.fill();
            if (img && (img.naturalWidth || img.width) > 0) {
                const dh = 118 * sc;
                const dw = dh * ((img.naturalWidth || img.width) / (img.naturalHeight || img.height));
                ctx.save();
                ctx.translate(x, y - bounce);
                ctx.rotate(Math.sin(g.time * 7 + x * 0.05) * 0.09);
                ctx.drawImage(img, -dw / 2, -dh, dw, dh);
                ctx.restore();
            }
            else {
                ctx.fillStyle = '#FFB703';
                ctx.beginPath();
                ctx.ellipse(x, y - 44 * sc - bounce, 36 * sc, 44 * sc, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            if (rush && sc > 0.45) {
                ctx.font = `800 ${Math.max(10, 12 * sc)}px sans-serif`;
                const line = '你的胆子真是肥嘟嘟的';
                const bw4 = ctx.measureText(line).width + 24;
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                ctx.beginPath();
                pill(x - bw4 / 2, y - 176 * sc - bounce, bw4, 30 * sc, 15 * sc);
                ctx.fill();
                ctx.strokeStyle = '#B57900';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#402241';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(line, x, y - 160 * sc - bounce);
            }
        };
        // 跨栏（跳跃障碍）：栏脚落在地面投影点 y，带地面阴影，不浮空
        const drawBar = (x, y, s) => {
            const w = 86 * s;
            const h = 40 * s;
            // 地面阴影贴在栏脚下
            ctx.fillStyle = 'rgba(46,94,20,0.3)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2 * s, w * 0.54, 7 * s, 0, 0, Math.PI * 2);
            ctx.fill();
            // 两根栏脚：从栏板下沿直达地面 y
            ctx.fillStyle = '#6B4423';
            ctx.fillRect(x - w / 2 + 4 * s, y - h, 8 * s, h);
            ctx.fillRect(x + w / 2 - 12 * s, y - h, 8 * s, h);
            // 栏脚底座
            ctx.fillStyle = '#54341A';
            ctx.fillRect(x - w / 2, y - 5 * s, 16 * s, 5 * s);
            ctx.fillRect(x + w / 2 - 16 * s, y - 5 * s, 16 * s, 5 * s);
            // 栏板（上半部）
            const bh = 24 * s;
            ctx.fillStyle = '#8A5A33';
            ctx.fillRect(x - w / 2, y - h, w, bh);
            ctx.fillStyle = '#FFFFFF';
            for (let i = 0; i < 4; i++)
                ctx.fillRect(x - w / 2 + i * (w / 4), y - h, w / 8, bh);
            ctx.fillStyle = '#6B4423';
            ctx.fillRect(x - w / 2, y - h, w, 5 * s);
            ctx.fillRect(x - w / 2, y - h + bh - 4 * s, w, 4 * s);
        };
        // 横杆（下蹲障碍）：两根立柱 + 头部高度红白横杆，造型本身表意
        const drawBranch = (x, y, s) => {
            const w = 104 * s;
            const barY = y - 96 * s;
            // 地面阴影贴在柱脚下
            ctx.fillStyle = 'rgba(46,94,20,0.3)';
            ctx.beginPath();
            ctx.ellipse(x, y + 2 * s, w * 0.54, 7 * s, 0, 0, Math.PI * 2);
            ctx.fill();
            // 立柱（柱脚直达地面投影点 y）
            ctx.fillStyle = '#5D4037';
            ctx.fillRect(x - w / 2, barY, 9 * s, 96 * s);
            ctx.fillRect(x + w / 2 - 9 * s, barY, 9 * s, 96 * s);
            ctx.fillStyle = '#3E2723';
            ctx.fillRect(x - w / 2 - 4 * s, y - 6 * s, 17 * s, 6 * s);
            ctx.fillRect(x + w / 2 - 13 * s, y - 6 * s, 17 * s, 6 * s);
            // 横杆红白相间
            const bh = 17 * s;
            for (let i = 0; i < 6; i++) {
                ctx.fillStyle = i % 2 ? '#FFFFFF' : '#E63950';
                ctx.fillRect(x - w / 2 + i * (w / 6), barY - bh / 2, w / 6, bh);
            }
            ctx.strokeStyle = '#7A1025';
            ctx.lineWidth = Math.max(1, 2 * s);
            ctx.strokeRect(x - w / 2, barY - bh / 2, w, bh);
        };
        const drawNiulaiPickup = (x, y, sc) => {
            const pulse = 0.8 + Math.sin(g.time * 8) * 0.2;
            ctx.save();
            ctx.globalAlpha = 0.55 * pulse;
            ctx.fillStyle = '#FFD93D';
            ctx.beginPath();
            ctx.ellipse(x, y - 40 * sc, 46 * sc * pulse, 46 * sc * pulse, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            const img = spritesRef.current.niulai;
            if (img && (img.naturalWidth || img.width) > 0) {
                const dh = 96 * sc;
                const dw = dh * ((img.naturalWidth || img.width) / (img.naturalHeight || img.height));
                ctx.drawImage(img, x - dw / 2, y - dh - Math.abs(Math.sin(g.time * 6)) * 8 * sc, dw, dh);
            }
            ctx.fillStyle = '#B57900';
            ctx.beginPath();
            pill(x - 34 * sc, y - 128 * sc, 68 * sc, 26 * sc, 13 * sc);
            ctx.fill();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `900 ${Math.max(10, 13 * sc)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('牛来！', x, y - 114 * sc);
        };
        // 失控车：平面卡通车贴图（正前方，从后方追来正脸朝向玩家；无品牌文字）
        const drawCar = (x, y, w) => {
            const img = spritesRef.current.runawayCar;
            const iw = img ? (img.naturalWidth || img.width || 0) : 0;
            const ih = img ? (img.naturalHeight || img.height || 0) : 0;
            const h = w * (iw > 0 && ih > 0 ? ih / iw : 0.863);
            const wig = Math.sin(g.time * 30) * w * 0.012;
            ctx.save();
            ctx.translate(x + wig, y);
            ctx.rotate(Math.sin(g.time * 24) * 0.02);
            ctx.fillStyle = 'rgba(46,94,20,0.35)';
            ctx.beginPath();
            ctx.ellipse(0, 4, w * 0.52, h * 0.09, 0, 0, Math.PI * 2);
            ctx.fill();
            if (iw > 0) {
                ctx.drawImage(img, -w / 2, -h, w, h);
            }
            else {
                // 贴图未加载完时的深色剪影兜底
                ctx.fillStyle = '#1B1E24';
                ctx.beginPath();
                pill(-w / 2, -h, w, h * 0.96, w * 0.12);
                ctx.fill();
            }
            ctx.restore();
        };
        // 超人强 Boss 本体（最远景层：先画，障碍/玩家都在他前面）
        if (g.bossTime > 0) {
            const img = spritesRef.current.strong;
            const bh = H * 0.16;
            const bx = W / 2 + Math.sin(g.time * 1.6) * W * 0.14;
            const by = horizon + H * 0.1 + Math.sin(g.time * 5) * 6;
            if (img && (img.naturalWidth || img.width) > 0) {
                const bw = bh * ((img.naturalWidth || img.width) / (img.naturalHeight || img.height));
                ctx.save();
                ctx.globalAlpha = Math.min(1, Math.max(0, (20 - g.bossTime) / 0.6));
                ctx.rotate(Math.sin(g.time * 3.2) * 0.05);
                ctx.drawImage(img, bx - bw / 2, by - bh, bw, bh);
                ctx.restore();
            }
            ctx.fillStyle = 'rgba(120,20,40,0.88)';
            ctx.beginPath();
            pill(bx - 38, by + 4, 76, 22, 11);
            ctx.fill();
            ctx.fillStyle = '#FFE9A8';
            ctx.font = '900 13px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('超人强', bx, by + 16);
        }
        if (g.bossTime > 0) {
            // 小 GG Bond 导弹（原版 missile）：红色危险带+落点椭圆预警，猪表情沿抛物线飞来带火焰尾
            for (const st of g.strikes) {
                const sp = proj(st.lane, 0.93);
                const pulse = 0.75 + Math.sin(g.time * 16) * 0.25;
                // 目标赛道红色危险带
                const dTopL = proj(st.lane - 0.42, 0.45);
                const dTopR = proj(st.lane + 0.42, 0.45);
                const dBotL = proj(st.lane - 0.42, 1.08);
                const dBotR = proj(st.lane + 0.42, 1.08);
                ctx.save();
                ctx.fillStyle = 'rgba(250,34,71,0.22)';
                ctx.beginPath();
                ctx.moveTo(dTopL.x, dTopL.y);
                ctx.lineTo(dTopR.x, dTopR.y);
                ctx.lineTo(dBotR.x, dBotR.y);
                ctx.lineTo(dBotL.x, dBotL.y);
                ctx.closePath();
                ctx.fill();
                // 落点椭圆预警
                ctx.globalAlpha = st.t > 0 ? 0.55 + pulse * 0.35 : 0.95;
                ctx.strokeStyle = '#FF552F';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.ellipse(sp.x, sp.y + 2, 52 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = 'rgba(230,57,80,0.35)';
                ctx.beginPath();
                ctx.ellipse(sp.x, sp.y + 2, 52 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                if (st.t > -0.05) {
                    // 抛物线飞行：起点超人强身位，终点落点上方，弧高 sin
                    const f = Math.max(0, Math.min(1, 1 - st.t / st.dur));
                    const ease = f * f * (2 - f);
                    const sx = st.sx * W;
                    const sy = st.sy * H;
                    const tx = sp.x;
                    const ty = sp.y - 46;
                    const mx = sx + (tx - sx) * ease;
                    const my = sy + (ty - sy) * ease - H * 0.07 * Math.sin(f * Math.PI);
                    const size = 34 + 58 * ease;
                    ctx.save();
                    // 火焰尾
                    ctx.fillStyle = 'rgba(255,152,41,0.66)';
                    ctx.beginPath();
                    ctx.moveTo(mx, my - size * 0.1);
                    ctx.lineTo(mx - size * 0.3, my - size * 1.35);
                    ctx.lineTo(mx + size * 0.28, my - size * 0.42);
                    ctx.closePath();
                    ctx.fill();
                    ctx.fillStyle = 'rgba(255,210,63,0.8)';
                    ctx.beginPath();
                    ctx.moveTo(mx, my - size * 0.12);
                    ctx.lineTo(mx - size * 0.16, my - size * 0.9);
                    ctx.lineTo(mx + size * 0.16, my - size * 0.34);
                    ctx.closePath();
                    ctx.fill();
                    // 光晕 + 猪表情精灵
                    ctx.translate(mx, my);
                    ctx.rotate(0.3 * Math.sin(g.time * 12 + st.lane));
                    ctx.fillStyle = 'rgba(255,150,35,0.6)';
                    ctx.beginPath();
                    ctx.arc(0, 0, size * 0.58, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#FFF6DF';
                    ctx.beginPath();
                    ctx.arc(0, 0, size * 0.52, 0, Math.PI * 2);
                    ctx.fill();
                    const mini = spritesRef.current.mini;
                    if (mini && (mini.naturalWidth || mini.width) > 0) {
                        ctx.drawImage(mini, -size * 0.48, -size * 0.52, size * 0.96, size * 1.04);
                    }
                    else {
                        ctx.font = `${size * 0.8}px sans-serif`;
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText('🐷', 0, 0);
                    }
                    ctx.restore();
                }
            }
        }
        // 画家算法：障碍/肥嘟嘟按深度 z 排序，玩家插入其深度位置（z=0.93）——
        // 远处障碍在玩家之前画，已通过玩家、位于下方的近处障碍在玩家之后画（杆子盖住角色）
        const drawEntity = (e) => {
            if (e.z < -0.12 || (e.hit && e.type === 'niulai'))
                return;
            const p = proj(e.lane, e.z);
            if (e.type === 'dudu')
                drawDudu(p.x, p.y, p.scale, !!e.rush && e.z > 0.35);
            else if (e.type === 'bar')
                drawBar(p.x, p.y, p.scale);
            else if (e.type === 'niulai')
                drawNiulaiPickup(p.x, p.y, p.scale);
            else
                drawBranch(p.x, p.y, p.scale);
        };
        const sorted = [...g.entities].sort((a, b) => a.z - b.z);
        const drawPlayer = () => {
            // player frog
            const pp = proj(g.pos, 0.93);
            const jumpPx = g.jumpY * H * 0.16;
            const duckScale = g.duck > 0 ? 0.56 : 1;
            const blink = g.invincible > 0 && Math.floor(g.time * 12) % 2 === 0;
            ctx.save();
            ctx.translate(pp.x, pp.y - jumpPx);
            ctx.globalAlpha = blink ? 0.45 : 1;
            // shadow
            ctx.fillStyle = 'rgba(46,94,20,0.3)';
            ctx.beginPath();
            ctx.ellipse(0, jumpPx + 4, 40 - jumpPx * 0.12, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            const naiwaDuck = EVOLUTION[g.stage].key === 'naiwa' && g.duck > 0; // 奶蛙下蹲是蹲姿比耶帧本身，不压扁
            ctx.scale(naiwaDuck ? 1 : g.duck > 0 ? 1.14 : 1, naiwaDuck ? 1 : duckScale);
            // 进化形态精灵（原仓库素材抠图）：中间形态单图弹跳，奶蛙按换道方向定格左右手帧+跳跃比耶帧
            const bob = phaseRef.current === 'playing' && g.jumpY <= 0 && !naiwaDuck ? Math.abs(Math.sin(g.time * 9)) * -7 : 0; // 奶蛙蹲姿贴地不弹跳
            const stageInfo = EVOLUTION[g.stage];
            const spriteKey = stageInfo.key === 'naiwa'
                ? (g.duck > 0 ? 'naiwaJump' : g.jumpY > 0 ? 'naiwaJumpSide' : g.naiwaMoveT > 0 ? (g.naiwaPose < 0 ? 'naiwaRun2' : 'naiwaRun1') : 'naiwaIdle') // 下蹲蹲姿比耶、跳跃侧身抱肚、换道短暂手帧、什么都不做仰头大笑默认图
                : stageInfo.key;
            // 牛来冲锋：骑牛 + 速度线
            if (g.niuTime > 0) {
                const bull = spritesRef.current.niulai;
                const gallop = Math.abs(Math.sin(g.time * 13)) * -10;
                if (bull && (bull.naturalWidth || bull.width) > 0) {
                    const bh2 = 188;
                    const bw2 = bh2 * ((bull.naturalWidth || bull.width) / (bull.naturalHeight || bull.height));
                    ctx.save();
                    ctx.rotate(Math.sin(g.time * 13) * 0.045);
                    ctx.drawImage(bull, -bw2 / 2, -bh2 + gallop, bw2, bh2);
                    ctx.restore();
                }
                ctx.strokeStyle = 'rgba(255,255,255,0.75)';
                ctx.lineCap = 'round';
                for (let i = 0; i < 7; i++) {
                    const ly = -30 - i * 22;
                    const lx = (i % 2 ? 1 : -1) * (64 + ((g.time * 420 + i * 47) % 50));
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(lx, ly);
                    ctx.lineTo(lx + (i % 2 ? 1 : -1) * 34, ly);
                    ctx.stroke();
                }
            }
            const sprite = spritesRef.current[spriteKey];
            const spriteReady = sprite && (sprite.naturalWidth || sprite.width) > 0;
            if (spriteReady) {
                let sh = stageInfo.key === 'naiwa' ? 152 : 92 + g.stage * 6.5;
                let sw = sh * ((sprite.naturalWidth || sprite.width) / (sprite.naturalHeight || sprite.height));
                if (sw > 176) {
                    sh *= 176 / sw;
                    sw = 176;
                }
                ctx.save();
                ctx.rotate((g.lane - g.pos) * -0.16 + (stageInfo.key !== 'naiwa' && phaseRef.current === 'playing' && g.jumpY <= 0 ? Math.sin(g.time * 9) * 0.045 : 0));
                if (spriteKey === 'naiwaJumpSide' && g.naiwaPose > 0)
                    ctx.scale(-1, 1); // 跳跃侧身图原图朝左，向右移动后跳时水平镜像朝右
                ctx.drawImage(sprite, -sw / 2, -sh - 6 + bob - (g.niuTime > 0 ? 152 : 0), sw, sh);
                ctx.restore();
            }
            else {
                // body
                ctx.fillStyle = '#FFD21E';
                ctx.beginPath();
                ctx.ellipse(0, -52 + bob, 40, 46, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#FFE9A8';
                ctx.beginPath();
                ctx.ellipse(0, -38 + bob, 24, 28, 0, 0, Math.PI * 2);
                ctx.fill();
                // scarf
                ctx.fillStyle = '#E63950';
                ctx.fillRect(-34, -88 + bob, 68, 15);
                ctx.beginPath();
                ctx.moveTo(30, -82 + bob);
                ctx.quadraticCurveTo(66, -96 + bob + Math.sin(g.time * 9) * 6, 78, -70 + bob);
                ctx.lineTo(34, -68 + bob);
                ctx.closePath();
                ctx.fill();
                // head
                ctx.fillStyle = '#FFD21E';
                ctx.beginPath();
                ctx.arc(0, -104 + bob, 32, 0, Math.PI * 2);
                ctx.fill();
                // eyes
                for (const ex of [-13, 13]) {
                    ctx.fillStyle = '#FFFFFF';
                    ctx.beginPath();
                    ctx.arc(ex, -112 + bob, 10, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#7BC950';
                    ctx.beginPath();
                    ctx.arc(ex, -112 + bob, 6.5, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#123C72';
                    ctx.beginPath();
                    ctx.arc(ex, -112 + bob, 3, 0, Math.PI * 2);
                    ctx.fill();
                }
                // mouth + tongue
                ctx.strokeStyle = '#8A5A00';
                ctx.lineWidth = 3;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(0, -96 + bob, 14, 0.15 * Math.PI, 0.85 * Math.PI);
                ctx.stroke();
                ctx.fillStyle = '#FF8FA3';
                ctx.beginPath();
                ctx.ellipse(4, -84 + bob, 6, 9, 0.2, 0, Math.PI * 2);
                ctx.fill();
                // arms
                ctx.strokeStyle = '#F2B705';
                ctx.lineWidth = 13;
                const armSwing = Math.sin(g.time * 10) * 8;
                ctx.beginPath();
                ctx.moveTo(-34, -66 + bob);
                ctx.lineTo(-56, -44 + bob + armSwing);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(34, -66 + bob);
                ctx.lineTo(56, -44 + bob - armSwing);
                ctx.stroke();
            }
            ctx.restore();
        };
        const drawCarEvent = () => {
            // 失控车预警 / 冲刺
            if (phaseRef.current === 'playing' && g.carPhase === 1) {
                const cp = proj(g.carLane, 0.93);
                const pulse = 0.7 + Math.sin(g.time * 14) * 0.3;
                ctx.save();
                // 该赛道红光带（只占一赛道宽）
                const laneTop = proj(g.carLane, 0.55);
                ctx.globalAlpha = 0.16 + pulse * 0.14;
                ctx.fillStyle = '#E63950';
                ctx.beginPath();
                ctx.moveTo(laneTop.x - 26, laneTop.y);
                ctx.lineTo(laneTop.x + 26, laneTop.y);
                ctx.lineTo(cp.x + 54, H * 0.99);
                ctx.lineTo(cp.x - 54, H * 0.99);
                ctx.closePath();
                ctx.fill();
                ctx.globalAlpha = 0.5 + pulse * 0.3;
                ctx.beginPath();
                ctx.ellipse(cp.x, H * 0.965, 50, 12, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
                // 小预警牌 + 3 秒倒计时
                ctx.fillStyle = '#AF1727';
                ctx.beginPath();
                pill(cp.x - 42, H * 0.885, 84, 26, 8);
                ctx.fill();
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.font = '900 15px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('后车来袭', cp.x, H * 0.885 + 14);
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.beginPath();
                pill(cp.x - 42, H * 0.885 + 30, 84, 5, 3);
                ctx.fill();
                ctx.fillStyle = '#E63950';
                ctx.beginPath();
                const cwFill = Math.max(5, 84 * (1 - g.carT / 3));
                pill(cp.x - 42, H * 0.885 + 30, cwFill, 5, 3);
                ctx.fill();
                ctx.font = '800 12px sans-serif';
                ctx.fillStyle = '#AF1727';
                ctx.fillText(`${Math.ceil(g.carT)}`, cp.x, H * 0.885 + 46);
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 4;
                ctx.lineCap = 'round';
                for (let j = 0; j < 2; j++) {
                    const ay = H * 0.995 - ((j / 2 + (g.time * 1.6) % 0.5) % 1) * H * 0.045;
                    ctx.beginPath();
                    ctx.moveTo(cp.x - 16, ay);
                    ctx.lineTo(cp.x, ay - 10);
                    ctx.lineTo(cp.x + 16, ay);
                    ctx.stroke();
                }
                ctx.restore();
            }
            else if (phaseRef.current === 'playing' && g.carPhase === 2) {
                const t = g.carT;
                const cp = proj(g.carLane, 1.12 - t * 0.85);
                const cw = 96 + t * 54;
                const cy = H * 1.04 - t * H * 0.62;
                drawCar(cp.x, cy, cw);
                // 台词气泡（车跑出画面上沿后不再显示）
                if (cy > 30) {
                    ctx.save();
                    ctx.font = '800 12px sans-serif';
                    const tw3 = Math.min(W - 32, ctx.measureText(g.carLine).width + 30);
                    const bx3 = Math.max(16, Math.min(W - tw3 - 16, cp.x - tw3 / 2));
                    const by3 = Math.max(216, cy - cw * 0.863 - 52);
                    ctx.fillStyle = 'rgba(255,255,255,0.95)';
                    ctx.beginPath();
                    pill(bx3, by3, tw3, 28, 14);
                    ctx.fill();
                    ctx.strokeStyle = '#AF1727';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.fillStyle = '#402241';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillText(g.carLine, bx3 + tw3 / 2, by3 + 15, tw3 - 16);
                    ctx.restore();
                }
            }
        };
        const carZ = 1.12 - g.carT * 0.85;
        for (const e of sorted)
            if (e.z < 0.93)
                drawEntity(e);
        if (g.carPhase === 2 && carZ < 0.93)
            drawCarEvent(); // 车已冲到玩家前方：画在玩家之后（被玩家挡）
        drawPlayer();
        for (const e of sorted)
            if (e.z >= 0.93)
                drawEntity(e);
        if (g.carPhase === 1 || (g.carPhase === 2 && carZ >= 0.93))
            drawCarEvent();
        for (const p of g.particles) {
            ctx.globalAlpha = Math.max(0, p.life * 1.8);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.restore();
        // HUD
        if (phaseRef.current === 'playing' || phaseRef.current === 'over' || phaseRef.current === 'revive') {
            ctx.save();
            // 最高分小牌：与右侧暂停键同一行对齐（top 240 / 高 32 / 圆角 16 / 同底色描边）
            const bestNow = Math.max(bestRef.current, Math.floor(g.distance) + g.bonus);
            ctx.font = '800 13px sans-serif';
            const bestText = `最高 ${bestNow}`;
            const bestW = ctx.measureText(bestText).width + 28;
            ctx.fillStyle = 'rgba(46,94,20,0.55)';
            ctx.beginPath();
            pill(12, 240, bestW, 32, 16);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = '#FFCF1E';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(bestText, 26, 257);
            ctx.fillStyle = 'rgba(46,94,20,0.6)';
            ctx.beginPath();
            const hw = W - 24;
            pill(12, 108, hw, 46, 23);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.35)';
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.fillStyle = '#FFFFFF';
            ctx.font = '900 20px sans-serif';
            ctx.textBaseline = 'middle';
            ctx.textAlign = 'left';
            ctx.fillText(`${Math.floor(g.distance)} m`, 28, 132);
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFCF1E';
            ctx.fillText(`★ ${Math.floor(g.distance) + g.bonus} 分`, W / 2, 132);
            ctx.textAlign = 'right';
            ctx.fillStyle = '#FF5B74';
            let hearts = '';
            for (let i = 0; i < 3; i++)
                hearts += i < g.hearts ? '♥' : '♡';
            ctx.fillText(hearts, W - 28, 132);
            if (g.healFx > 0) {
                // 进化回血小飘字：爱心旁 +1 上飘淡出
                const t = 1.2 - g.healFx;
                ctx.globalAlpha = Math.min(1, g.healFx / 0.4);
                ctx.font = '900 15px sans-serif';
                ctx.fillStyle = '#FF5B74';
                ctx.fillText('♥+1', W - 28, 132 - 24 - t * 22);
                ctx.globalAlpha = 1;
            }
            ctx.restore();
            // 进化倒数提示
            const cur = EVOLUTION[g.stage];
            const next = EVOLUTION[g.stage + 1];
            const hint = next
                ? `${cur.name}进化中 · 还有 ${Math.max(0, Math.ceil(next.at - g.distance))}m 变成${next.name}`
                : '已进化成奶蛙！冲冲冲';
            ctx.save();
            ctx.font = '800 13px sans-serif';
            const tw = ctx.measureText(hint).width + 36;
            ctx.fillStyle = 'rgba(255,248,200,0.92)';
            ctx.beginPath();
            pill((W - tw) / 2, 160, tw, 46, 18);
            ctx.fill();
            ctx.strokeStyle = '#7CB342';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.fillStyle = '#33691E';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(hint, W / 2, 175);
            // 进化进度条
            const barW = tw - 36;
            const frac = next ? Math.max(0, Math.min(1, (g.distance - cur.at) / (next.at - cur.at))) : 1;
            ctx.fillStyle = 'rgba(124,179,66,0.3)';
            ctx.beginPath();
            pill((W - barW) / 2, 190, barW, 7, 4);
            ctx.fill();
            ctx.fillStyle = '#7CB342';
            ctx.beginPath();
            const fillW2 = Math.max(7, barW * frac);
            pill((W - barW) / 2, 190, fillW2, 7, 4);
            ctx.fill();
            ctx.restore();
            // Boss 倒计时条（非 Boss 战）：还有多少米超人强出现
            if (g.bossTime <= 0 && phaseRef.current === 'playing') {
                const bw0 = W - 80;
                const remain = Math.max(0, Math.ceil(g.bossAt - g.distance));
                const frac0 = Math.max(0, Math.min(1, (g.distance - g.bossFrom) / Math.max(1, g.bossAt - g.bossFrom)));
                ctx.save();
                ctx.fillStyle = 'rgba(255,255,255,0.8)';
                ctx.beginPath();
                pill(40, 214, bw0, 16, 8);
                ctx.fill();
                ctx.fillStyle = 'rgba(230,57,80,0.75)';
                ctx.beginPath();
                const fill0 = Math.max(16, bw0 * frac0);
                pill(40, 214, fill0, 16, 8);
                ctx.fill();
                ctx.fillStyle = '#7A1025';
                ctx.font = '800 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`还有 ${remain}m 超人强出现`, W / 2, 222);
                ctx.restore();
            }
            // Boss 坚持进度条
            if (g.bossTime > 0) {
                const bw2 = W - 80;
                ctx.save();
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.beginPath();
                pill(40, 214, bw2, 16, 8);
                ctx.fill();
                ctx.fillStyle = '#E63950';
                ctx.beginPath();
                const fillW = Math.max(16, bw2 * (1 - g.bossTime / 20));
                pill(40, 214, fillW, 16, 8);
                ctx.fill();
                ctx.fillStyle = '#7A1025';
                ctx.font = '800 12px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`坚持住！还剩 ${Math.ceil(g.bossTime)} 秒`, W / 2, 222);
                ctx.restore();
            }
            // 牛来剩余时间小条：与最高分牌/暂停键同行居中，不重叠
            if (g.niuTime > 0) {
                const nx = 12 + bestW + 8;
                const bw3 = Math.max(60, W - 12 - 44 - 8 - nx);
                const ny = 248;
                ctx.save();
                ctx.fillStyle = 'rgba(255,255,255,0.85)';
                ctx.beginPath();
                pill(nx, ny, bw3, 16, 8);
                ctx.fill();
                ctx.fillStyle = '#F2B705';
                ctx.beginPath();
                const nFill = Math.max(16, bw3 * (g.niuTime / 6));
                pill(nx, ny, nFill, 16, 8);
                ctx.fill();
                ctx.fillStyle = '#7A4A00';
                ctx.font = '800 11px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`牛来冲锋 ${Math.ceil(g.niuTime)}s`, nx + bw3 / 2, ny + 8);
                ctx.restore();
            }
            // 小横幅（仅 Boss / 牛来）：HUD 下方小条，半透明，不挡赛道
            if (g.evolveBanner > 0 && phaseRef.current === 'playing') {
                ctx.save();
                ctx.globalAlpha = Math.min(1, g.evolveBanner / 0.3) * 0.92;
                ctx.font = '800 14px sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                const bw = ctx.measureText(g.bannerText).width + 36;
                ctx.translate(W / 2, 292);
                ctx.fillStyle = 'rgba(85,139,47,0.82)';
                ctx.beginPath();
                pill(-bw / 2, -17, bw, 34, 17);
                ctx.fill();
                ctx.strokeStyle = 'rgba(255,217,61,0.9)';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = '#FFFFFF';
                ctx.fillText(g.bannerText, 0, 1);
                ctx.restore();
            }
        }
    }, [W, H]);
    useEffect(() => {
        if (!canvasReady || !ctxRef.current)
            return;
        let active = true;
        let prev = null;
        const frame = (time) => {
            if (!active)
                return;
            const dt = prev === null ? 0 : Math.min((time - prev) / 1000, 0.05);
            prev = time;
            if (visibleRef.current) {
                update(dt);
                const ctx = ctxRef.current;
                if (ctx)
                    draw(ctx);
            }
            scheduleNextFrame(frame);
        };
        const ctx = ctxRef.current;
        if (ctx)
            draw(ctx);
        scheduleNextFrame(frame);
        return () => {
            active = false;
            cancelScheduledFrame();
        };
    }, [canvasReady, ctxRef, draw, update, scheduleNextFrame, cancelScheduledFrame]);
    // 手势：touchmove 过阈值立即触发（不等松手），坐标兼容 x/clientX/pageX，
    // 透明触摸层 + Canvas 双保险，fired 保证一次触摸只触发一个动作。
    const fireGesture = (dx, dy) => {
        if (Math.abs(dy) > Math.abs(dx)) {
            if (dy < 0)
                jump();
            else
                duck();
        }
        else {
            moveLane(dx > 0 ? 1 : -1);
        }
    };
    const onTouchStart = (e) => {
        if (!pausedRef.current) {
            ensureAudio();
            playBgm();
        } // 自动开局时音频被拦截的话，首次触摸补启动 BGM
        const pt = getPointerPoint(e);
        if (!pt)
            return;
        const now = Date.now();
        // Canvas 与触摸层可能同时收到同一次按下，50ms 内的重复 start 忽略
        if (touchRef.current && now - touchRef.current.at < 50)
            return;
        touchRef.current = { x: pt.clientX, y: pt.clientY, fired: false, at: now };
    };
    const onTouchMove = (e) => {
        e?.stopPropagation?.();
        e?.preventDefault?.();
        const start = touchRef.current;
        if (!start || start.fired || phaseRef.current !== 'playing' || pausedRef.current)
            return;
        const pt = getPointerPoint(e);
        if (!pt)
            return;
        const dx = pt.clientX - start.x;
        const dy = pt.clientY - start.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= 18) {
            start.fired = true;
            fireGesture(dx, dy);
        }
    };
    const onTouchEnd = (e) => {
        const start = touchRef.current;
        touchRef.current = null;
        if (!start || start.fired || phaseRef.current !== 'playing' || pausedRef.current)
            return;
        const pt = getPointerPoint(e);
        if (!pt)
            return;
        const dx = pt.clientX - start.x;
        const dy = pt.clientY - start.y;
        // touchmove 被吞时的兜底：松手位移够大也触发；否则轻点左右半屏换道
        if (Math.max(Math.abs(dx), Math.abs(dy)) >= 18)
            fireGesture(dx, dy);
        else
            moveLane(pt.clientX < W / 2 ? -1 : 1);
    };
    const onTouchCancel = () => { touchRef.current = null; };
    return { startGame, togglePause, doRevive, endGame, moveLane, jump, duck,
        onTouchStart, onTouchMove, onTouchEnd, onTouchCancel,
        getGame: () => gameRef.current, getPhase: () => phaseRef.current };
}

// ---- DOM 引导：覆盖层同步、指针/键盘输入、舞台缩放 ----
(function () {
  const game = Index();
  for (const fn of __effects) { try { fn(); } catch (e) { console.error(e); } }
  window.__game = game;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  function fit() {
    const s = Math.min(window.innerWidth / 375, window.innerHeight / 812);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
    window.__scale = s;
  }
  window.addEventListener('resize', fit); fit();
  // state 顺序：size, phase, best, result, hintOn, paused
  window.__onGameState = (vals) => {
    const phase = vals[1], best = vals[2], result = vals[3], hintOn = vals[4], paused = vals[5];
    $('startOverlay').style.display = phase === 'ready' ? 'flex' : 'none';
    $('reviveOverlay').style.display = phase === 'revive' ? 'flex' : 'none';
    $('overOverlay').style.display = phase === 'over' ? 'flex' : 'none';
    $('pauseOverlay').style.display = (paused && phase === 'playing') ? 'flex' : 'none';
    $('pauseBtn').style.display = phase === 'playing' ? 'flex' : 'none';
    $('pauseIcon').innerHTML = paused
      ? '<span class="tri"></span>'
      : '<span class="bar"></span><span class="bar"></span>';
    $('hint').style.opacity = (phase === 'playing' && hintOn) ? '1' : '0';
    if (phase === 'revive') $('reviveText').textContent =
      '恢复 3 颗心，继续从 ' + Math.floor(game.getGame().distance) + ' m 往前跑';
    if (phase === 'over' && result) {
      $('resultText').textContent = '跑了 ' + result.distance + ' m · 得分 ' + result.score;
      $('formText').textContent = '本局进化到：' + result.form;
      $('bestText').textContent = '最高分 ' + Math.max(best || 0, result.score) + ' 分';
    }
  };
  window.__onGameState(__states.map(s => s && s.v));
  function toLogical(e) {
    const r = stage.getBoundingClientRect();
    const s = window.__scale || 1;
    return { clientX: (e.clientX - r.left) / s, clientY: (e.clientY - r.top) / s,
             preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation() };
  }
  let pointerDown = false;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || e.target.closest('.overlay')) return;
    pointerDown = true;
    try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    game.onTouchStart(toLogical(e));
  });
  stage.addEventListener('pointermove', (e) => { if (pointerDown) game.onTouchMove(toLogical(e)); });
  stage.addEventListener('pointerup', (e) => { if (pointerDown) { pointerDown = false; game.onTouchEnd(toLogical(e)); } });
  stage.addEventListener('pointercancel', () => { pointerDown = false; game.onTouchCancel(); });
  stage.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  $('startBtn').addEventListener('click', () => game.startGame());
  $('againBtn').addEventListener('click', () => game.startGame());
  $('reviveBtn').addEventListener('click', () => game.doRevive());
  $('giveUpBtn').addEventListener('click', () => game.endGame());
  $('pauseBtn').addEventListener('click', () => game.togglePause());
  $('pauseOverlay').addEventListener('click', () => game.togglePause());
  window.addEventListener('keydown', (e) => {
    if (game.getPhase() !== 'playing') {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault();
        if (game.getPhase() === 'ready' || game.getPhase() === 'over') game.startGame(); }
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'arrowleft' || k === 'a') { e.preventDefault(); game.moveLane(-1); }
    else if (k === 'arrowright' || k === 'd') { e.preventDefault(); game.moveLane(1); }
    else if (k === 'arrowup' || k === 'w' || k === ' ') { e.preventDefault(); game.jump(); }
    else if (k === 'arrowdown' || k === 's') { e.preventDefault(); game.duck(); }
    else if (k === 'p' || k === 'escape') game.togglePause();
  });
})();
