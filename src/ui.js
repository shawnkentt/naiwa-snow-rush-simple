/* Canvas UI：抖音小游戏没有 DOM，原网页版的按钮/弹窗全部在这里用 Canvas 重画。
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
