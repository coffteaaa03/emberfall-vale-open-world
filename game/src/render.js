// render.js — voxel-space terrain renderer, sky, landmark billboards, sprites.
import { SIZE, WATER, height, color, heightAt, LANDMARKS, SHARDS, TREES, DETAILS } from './world.js';

export function drawSky(ctx, W, H, cam, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H * .62);
  g.addColorStop(0, '#2a6db4'); g.addColorStop(.55, '#7db8e8'); g.addColorStop(1, '#dceefb');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sunA = ((0.7 - cam.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  if (sunA < 1.2 || sunA > Math.PI * 2 - 1.2) {
    const sx = W / 2 + Math.tan(sunA > Math.PI ? sunA - Math.PI * 2 : sunA) * W * .8, sy = H * .16;
    const rg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    rg.addColorStop(0, 'rgba(255,250,210,1)'); rg.addColorStop(.25, 'rgba(255,230,150,.85)');
    rg.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = rg; ctx.fillRect(sx - 140, sy - 140, 280, 280);
  }
  ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399, rel = ((a - cam.angle) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    if (rel > 1.3 && rel < Math.PI * 2 - 1.3) continue;
    const cx = W / 2 + Math.tan(rel > Math.PI ? rel - Math.PI * 2 : rel) * W * .8 + Math.sin(t * .01 + i) * 6;
    const cy = 30 + (i * 53) % (H * .26), s = 26 + (i * 37) % 60;
    ctx.beginPath(); ctx.ellipse(cx, cy, s, s * .32, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + s * .5, cy + 4, s * .7, s * .26, 0, 0, 7); ctx.fill();
  }
}

export function drawTerrain(ctx, W, H, cam) {
  const horizon = H * .52 - cam.pitch * H;
  const ybuf = new Float32Array(W).fill(H);
  const sin = Math.sin(cam.angle), cos = Math.cos(cam.angle);
  let dz = 1, z = 1;
  const img = ctx.createImageData(W, H), px = img.data;
  // sky already painted on ctx; we composite terrain via putImageData on offscreen
  for (let i = 3; i < px.length; i += 4) px[i] = 0;
  while (z < 620) {
    const plx = cam.x - cos * z - sin * z, ply = cam.y + sin * z - cos * z;
    const prx = cam.x + cos * z - sin * z, pry = cam.y - sin * z - cos * z;
    const dx = (prx - plx) / W, dy = (pry - ply) / W;
    const fog = Math.min(1, z / 620), inv = 1 / z;
    for (let sx = 0; sx < W; sx++) {
      let wx = plx + dx * sx, wy = ply + dy * sx;
      wx = ((wx % SIZE) + SIZE) % SIZE; wy = ((wy % SIZE) + SIZE) % SIZE;
      const i = (wy | 0) * SIZE + (wx | 0);
      let h = height[i]; if (h < WATER) h = WATER;
      const sy = horizon + (cam.z - h) * 340 * inv;
      if (sy < ybuf[sx]) {
        const top = Math.max(0, sy | 0), bot = Math.min(H, ybuf[sx] | 0);
        let r = color[i * 3], g = color[i * 3 + 1], b = color[i * 3 + 2];
        if (height[i] < WATER) { const w = Math.sin(wx * .5 + wy * .3 + performance.now() * .002) * 12; b += w; g += w * .6; }
        r += (196 - r) * fog * .75; g += (222 - g) * fog * .75; b += (240 - b) * fog * .75;
        for (let yy = top; yy < bot; yy++) {
          const o = (yy * W + sx) * 4;
          px[o] = r; px[o + 1] = g; px[o + 2] = b; px[o + 3] = 255;
        }
        ybuf[sx] = sy;
      }
    }
    z += dz; dz += .012;
  }
  const off = drawTerrain.off || (drawTerrain.off = document.createElement('canvas'));
  off.width = W; off.height = H;
  off.getContext('2d').putImageData(img, 0, 0);
  ctx.drawImage(off, 0, 0);
  return { horizon, ybuf };
}

function project(cam, W, H, horizon, x, y, z) {
  const dx = x - cam.x, dy = y - cam.y;
  const sin = Math.sin(cam.angle), cos = Math.cos(cam.angle);
  const fwd = -dx * sin - dy * cos, side = dx * cos - dy * sin;
  if (fwd < 2) return null;
  return { sx: W / 2 + side / fwd * W * .8, sy: horizon + (cam.z - z) * 340 / fwd, fwd, scale: 340 / fwd };
}

export function drawSprites(ctx, W, H, cam, horizon, t, player) {
  const items = [];
  for (const tr of TREES) { const d = Math.hypot(tr.x - cam.x, tr.y - cam.y); if (d < 300) items.push({ d, tr }); }
  items.sort((a, b) => b.d - a.d);
  for (const { tr } of items) {
    const p = project(cam, W, H, horizon, tr.x, tr.y, tr.h); if (!p) continue;
    const s = p.scale * tr.s * 1.9;
    ctx.fillStyle = '#5a4030'; ctx.fillRect(p.sx - s * .06, p.sy - s * .5, s * .12, s * .5);
    ctx.fillStyle = tr.pine ? '#2d5a3a' : '#3e7d3a';
    ctx.beginPath(); ctx.moveTo(p.sx, p.sy - s * 2.1);
    ctx.lineTo(p.sx - s * .55, p.sy - s * .4); ctx.lineTo(p.sx + s * .55, p.sy - s * .4); ctx.fill();
    ctx.fillStyle = tr.pine ? '#386b46' : '#4c9448';
    ctx.beginPath(); ctx.moveTo(p.sx, p.sy - s * 1.7);
    ctx.lineTo(p.sx - s * .42, p.sy - s * .55); ctx.lineTo(p.sx + s * .42, p.sy - s * .55); ctx.fill();
  }
  for (const dt of DETAILS) {          // ground texture so the near field
    const d = Math.hypot(dt.x - cam.x, dt.y - cam.y);   // is not empty lawn
    if (d > 170 || d < 6) continue;
    const p = project(cam, W, H, horizon, dt.x, dt.y, dt.h); if (!p) continue;
    const s = Math.min(24, p.scale * dt.s * 2.3);
    if (dt.kind < .62) {               // grass tuft
      ctx.strokeStyle = dt.kind < .3 ? '#3d7a38' : '#7fbf5f'; ctx.lineWidth = Math.max(1, s * .16);
      ctx.beginPath();
      for (const o of [-.5, 0, .5]) { ctx.moveTo(p.sx + o * s, p.sy); ctx.lineTo(p.sx + o * s * 1.7, p.sy - s * 1.25); }
      ctx.stroke();
    } else if (dt.kind < .85) {        // ember flower
      ctx.strokeStyle = '#4c8a44'; ctx.lineWidth = Math.max(1, s * .14);
      ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(p.sx, p.sy - s * 1.1); ctx.stroke();
      ctx.fillStyle = dt.kind < .74 ? '#ffb84d' : '#f2e6f5';
      ctx.beginPath(); ctx.arc(p.sx, p.sy - s * 1.25, Math.max(1.2, s * .34), 0, 7); ctx.fill();
    } else {                           // stone
      ctx.fillStyle = '#8d929c';
      ctx.beginPath(); ctx.ellipse(p.sx, p.sy - s * .3, s * .8, s * .42, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.beginPath(); ctx.ellipse(p.sx - s * .25, p.sy - s * .48, s * .4, s * .18, 0, 0, 7); ctx.fill();
    }
  }
  const marks = [...LANDMARKS].map(L => ({ L, d: Math.hypot(L.x - cam.x, L.y - cam.y) })).sort((a, b) => b.d - a.d);
  for (const { L } of marks) drawLandmark(ctx, W, H, cam, horizon, L, t);
  for (const s of SHARDS) {
    if (s.taken) continue;
    const bob = Math.sin(t * .004 + s.id) * 1.2;
    const p = project(cam, W, H, horizon, s.x, s.y, s.h + 4 + bob); if (!p) continue;
    const r = Math.max(3, p.scale * 1.1);
    const g = ctx.createRadialGradient(p.sx, p.sy, 1, p.sx, p.sy, r * 3);
    g.addColorStop(0, 'rgba(255,190,80,.95)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g; ctx.fillRect(p.sx - r * 3, p.sy - r * 3, r * 6, r * 6);
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath(); ctx.moveTo(p.sx, p.sy - r * 1.6); ctx.lineTo(p.sx + r * .8, p.sy);
    ctx.lineTo(p.sx, p.sy + r * 1.6); ctx.lineTo(p.sx - r * .8, p.sy); ctx.fill();
  }
  drawLabels(ctx, W, H, cam, horizon, marks);  // after shards: pills stay readable
  drawCharacter(ctx, W, H, player, t);
}

function box(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x - w / 2, y - h, w, h); }
function roof(ctx, x, y, w, h, c) { ctx.fillStyle = c; ctx.beginPath();
  ctx.moveTo(x - w / 2, y); ctx.lineTo(x, y - h); ctx.lineTo(x + w / 2, y); ctx.fill(); }

function drawLandmark(ctx, W, H, cam, horizon, L, t) {
  const base = L.h ?? heightAt(L.x, L.y);
  const p = project(cam, W, H, horizon, L.x, L.y, base); if (!p) return;
  const s = p.scale, x = p.sx, y = p.sy;
  if (L.kind === 'village') {
    const houses = [[-26,4],[0,0],[26,6],[-14,-12],[16,-14],[2,16],[-34,14],[36,-6]];
    for (const [ox, oy] of houses) {
      const hp = project(cam, W, H, horizon, L.x + ox, L.y + oy, heightAt(L.x + ox, L.y + oy)); if (!hp) continue;
      box(ctx, hp.sx, hp.sy, hp.scale * 9, hp.scale * 7, '#e8dcc4');
      roof(ctx, hp.sx, hp.sy - hp.scale * 7, hp.scale * 11, hp.scale * 5, '#b8543e');
      box(ctx, hp.sx, hp.sy, hp.scale * 2, hp.scale * 3.6, '#6a4a30');
    }
    box(ctx, x, y, s * 5, s * 22, '#c9b896');   // village bell tower
    roof(ctx, x, y - s * 22, s * 7, s * 8, '#8a4a5a');
  } else if (L.kind === 'lighthouse') {
    for (let i = 0; i < 5; i++) box(ctx, x, y - s * i * 6, s * (7 - i * .7), s * 6.2, i % 2 ? '#e8e4da' : '#c8402e');
    box(ctx, x, y - s * 30, s * 4.4, s * 4, '#ffd76a');
    roof(ctx, x, y - s * 34, s * 6, s * 4, '#40485a');
    const beam = Math.sin(t * .0006) * .9;
    ctx.fillStyle = 'rgba(255,240,170,.20)';
    ctx.beginPath(); ctx.moveTo(x, y - s * 32);
    ctx.lineTo(x + Math.cos(beam) * s * 90, y - s * 32 + Math.sin(beam) * s * 26 - s * 8);
    ctx.lineTo(x + Math.cos(beam) * s * 90, y - s * 32 + Math.sin(beam) * s * 26 + s * 8); ctx.fill();
  } else if (L.kind === 'castle') {
    box(ctx, x, y, s * 30, s * 17, '#9aa0ac');
    for (const ox of [-15, 15]) { box(ctx, x + s * ox, y, s * 8, s * 27, '#aab0bc');
      roof(ctx, x + s * ox, y - s * 27, s * 10, s * 9, '#5a4a8a'); }
    box(ctx, x, y, s * 11, s * 30, '#b4bac6'); roof(ctx, x, y - s * 30, s * 13, s * 11, '#6a559e');
    box(ctx, x, y, s * 5, s * 9, '#3a3448');
    ctx.fillStyle = '#e8b13e'; ctx.beginPath();
    ctx.moveTo(x, y - s * 41); ctx.lineTo(x + s * 6, y - s * 39.4); ctx.lineTo(x, y - s * 37.8); ctx.fill();
  } else if (L.kind === 'windmill') {
    box(ctx, x, y, s * 9, s * 24, '#e3d3ae'); roof(ctx, x, y - s * 24, s * 11, s * 6, '#a85a38');
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = Math.max(1, s * .8);
    for (let i = 0; i < 4; i++) { const a = t * .0009 + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(x, y - s * 25);
      ctx.lineTo(x + Math.cos(a) * s * 13, y - s * 25 + Math.sin(a) * s * 13); ctx.stroke(); }
  } else if (L.kind === 'camp') {
    for (const ox of [-9, 0, 9]) { roof(ctx, x + s * ox, y, s * 11, s * 8, '#c96a3a');
      box(ctx, x + s * ox, y, s * 2.4, s * 4, '#4a3226'); }
    const fl = 1 + Math.sin(t * .02) * .25;
    ctx.fillStyle = '#ff9a3e'; ctx.beginPath();
    ctx.ellipse(x, y - s * 1.6 * fl, s * 1.5, s * 2.4 * fl, 0, 0, 7); ctx.fill();
  } else if (L.kind === 'dock') {
    box(ctx, x, y, s * 22, s * 1.6, '#8a6a48');
    for (const ox of [-9, -3, 3, 9]) box(ctx, x + s * ox, y + s * 2, s * 1.4, s * 4, '#6a4e34');
    box(ctx, x + s * 12, y - s * 2, s * 3, s * 9, '#7a5a3a');
    ctx.fillStyle = '#ffd76a'; ctx.beginPath(); ctx.arc(x + s * 12, y - s * 11.5, Math.max(2, s * 1.3), 0, 7); ctx.fill();
  } else if (L.kind === 'bridge') {
    ctx.strokeStyle = '#8d8578'; ctx.lineWidth = Math.max(2, s * 2.2);
    ctx.beginPath(); ctx.moveTo(x - s * 30, y); ctx.quadraticCurveTo(x, y - s * 13, x + s * 30, y); ctx.stroke();
    for (const ox of [-20, 0, 20]) box(ctx, x + s * ox, y + s * 6, s * 3, s * 12, '#7d7568');
  }
}

// Landmark labels: one layout pass, nearest first. A label is skipped if it
// would sit under a HUD panel (quest card / compass / minimap+title /
// controls), overlap a nearer label, or fall off-screen — so world labels
// can never collide with the HUD title or each other.
const LABEL_LIFT = { castle: 44, lighthouse: 40, village: 33, windmill: 40,
                     camp: 11, bridge: 16, dock: 16, peak: 20 };
function drawLabels(ctx, W, H, cam, horizon, marks) {
  const ms = Math.min(216, W * .24);               // mirrors hud.js minimap
  const reserved = [
    [10, 10, 316, 112],                            // quest card
    [W / 2 - 178, 8, 356, 52],                     // compass
    [W - ms - 26, 10, ms + 34, ms + 58],           // minimap + title panel
    [10, H - 66, 576, 58],                         // controls
    [W - 178, H - 66, 168, 58],                    // mode badge
  ];
  const placed = [];
  const hits = (r, list) => list.some(o =>
    r[0] < o[0] + o[2] && r[0] + r[2] > o[0] && r[1] < o[1] + o[3] && r[1] + r[3] > o[1]);
  for (const { L } of [...marks].reverse()) {       // nearest landmark first
    const p = project(cam, W, H, horizon, L.x, L.y, L.h ?? heightAt(L.x, L.y));
    if (!p || p.fwd >= 280 || p.sx < -8 || p.sx > W + 8) continue;  // off-frame: no edge-clamped label
    const fs = Math.max(12, Math.min(17, p.scale * 2.4));
    ctx.font = `600 ${fs}px system-ui`;
    const w = ctx.measureText(L.name).width + 16, h = 22;
    const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, p.sx));
    const y = p.sy - p.scale * (LABEL_LIFT[L.kind] ?? 30);
    const rect = [x - w / 2, y - h / 2, w, h];
    if (rect[1] < 6 || rect[1] + h > H - 6) continue;
    if (hits(rect, reserved) || hits(rect, placed)) continue;
    placed.push(rect);
    ctx.fillStyle = 'rgba(20,30,45,.62)';
    ctx.beginPath(); ctx.roundRect(rect[0], rect[1], w, h, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(L.name, x, y + fs * .36);
  }
}

// The traveller, drawn back-to-camera. (cx, feetY) is where the feet plant;
// boat/glider pass their own stance so the figure sits IN the vehicle
// instead of being pasted over it.
function drawFigure(ctx, cx, feetY, s, pose, run) {
  const hipY = feetY - 42 * s;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#3a4a6a'; ctx.lineWidth = 11 * s;
  if (pose === 'glider') {                    // legs trail bent behind
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx, hipY);
      ctx.lineTo(cx + dir * 15 * s, feetY - 20 * s);
      ctx.lineTo(cx + dir * 19 * s, feetY - 4 * s); ctx.stroke();
    }
  } else {
    const spread = pose === 'boat' ? 15 : 13; // boat: braced stance on deck
    const swing = pose === 'foot' ? run * 13 : 0;
    ctx.beginPath(); ctx.moveTo(cx, hipY); ctx.lineTo(cx - spread * s + swing, feetY - 2 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, hipY); ctx.lineTo(cx + spread * s - swing, feetY - 2 * s); ctx.stroke();
  }
  ctx.fillStyle = '#2e7d6b';                  // tunic
  ctx.beginPath(); ctx.roundRect(cx - 17 * s, feetY - 86 * s, 34 * s, 48 * s, 12 * s); ctx.fill();
  ctx.fillStyle = '#c98a4b';                  // satchel
  ctx.fillRect(cx - 21 * s, feetY - 80 * s, 9 * s, 30 * s);
  ctx.strokeStyle = '#e8b88a'; ctx.lineWidth = 9 * s;
  if (pose === 'glider') {                    // arms up, gripping the lines
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx + dir * 15 * s, feetY - 78 * s);
      ctx.lineTo(cx + dir * 37 * s, feetY - 108 * s); ctx.stroke();
    }
  } else if (pose === 'boat') {               // aft arm back to the tiller
    ctx.beginPath(); ctx.moveTo(cx - 15 * s, feetY - 78 * s);
    ctx.lineTo(cx - 34 * s, feetY - 52 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 15 * s, feetY - 78 * s);
    ctx.lineTo(cx + 26 * s, feetY - 48 * s); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(cx - 15 * s, feetY - 78 * s);
    ctx.lineTo(cx - 27 * s - run * 8, feetY - 46 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 15 * s, feetY - 78 * s);
    ctx.lineTo(cx + 27 * s + run * 8, feetY - 46 * s); ctx.stroke();
  }
  ctx.fillStyle = '#e8b88a';                  // head + hair + headband
  ctx.beginPath(); ctx.arc(cx, feetY - 99 * s, 14 * s, 0, 7); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.arc(cx, feetY - 104 * s, 14.5 * s, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#e86a3e'; ctx.fillRect(cx - 15 * s, feetY - 108 * s, 30 * s, 6 * s);
}

function drawBoat(ctx, W, H, t) {
  // One rigid group: hull, deck, sail and traveller bob/roll together on
  // the water. Layer order is the fix for the "floating sticker" look:
  // wake -> sail/mast -> hull -> deck -> contact shadow -> figure ->
  // near gunwale (over the shoe bottoms, so the feet read as inside).
  const cx = W / 2 + 24, deckY = H * .905 + Math.sin(t * .0016) * 3;
  ctx.save();
  ctx.translate(cx, deckY + 34); ctx.rotate(Math.sin(t * .0016 + 1) * .012);
  ctx.translate(-cx, -(deckY + 34));
  // wake + hull shadow on the water
  ctx.fillStyle = 'rgba(10,40,70,.28)';
  ctx.beginPath(); ctx.ellipse(cx, deckY + 44, 178, 15, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 3;
  for (const [rx, ry, a] of [[196, 18, .35], [158, 13, .5]]) {
    ctx.strokeStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath(); ctx.ellipse(cx, deckY + 42, rx, ry, 0, .15, Math.PI - .15); ctx.stroke();
  }
  // mast + sail, behind the traveller
  const mastX = cx + 16;
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.moveTo(mastX + 4, deckY - 166);
  ctx.quadraticCurveTo(mastX + 66, deckY - 104, mastX + 118, deckY - 44);
  ctx.lineTo(mastX + 4, deckY - 40); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,.45)'; ctx.lineWidth = 2;
  for (const f of [.33, .66]) {
    ctx.beginPath(); ctx.moveTo(mastX + 4, deckY - 166 + 126 * f);
    ctx.quadraticCurveTo(mastX + 66 * (1 - f * .4), deckY - 104 + 62 * f,
                         mastX + 4 + 114 * (1 - f), deckY - 40 - 4 * (1 - f));
    ctx.stroke();
  }
  ctx.fillStyle = '#5a3a22'; ctx.fillRect(mastX - 3, deckY - 172, 6, 140);
  ctx.fillStyle = '#c8402e';                  // pennant
  ctx.beginPath(); ctx.moveTo(mastX - 3, deckY - 172);
  ctx.lineTo(mastX - 36, deckY - 164); ctx.lineTo(mastX - 3, deckY - 156); ctx.fill();
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 4;   // boom
  ctx.beginPath(); ctx.moveTo(mastX, deckY - 40); ctx.lineTo(mastX + 122, deckY - 46); ctx.stroke();
  // hull body, bow up to the right, stern flat to the left
  ctx.fillStyle = '#7a4e2e';
  ctx.beginPath();
  ctx.moveTo(cx - 154, deckY - 18);
  ctx.lineTo(cx + 146, deckY - 24);
  ctx.lineTo(cx + 174, deckY - 38);           // bow tip
  ctx.quadraticCurveTo(cx + 150, deckY + 22, cx + 92, deckY + 40);
  ctx.lineTo(cx - 102, deckY + 40);
  ctx.quadraticCurveTo(cx - 140, deckY + 22, cx - 154, deckY - 18);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(40,24,12,.35)';       // below-waterline band
  ctx.beginPath();
  ctx.moveTo(cx - 146, deckY + 24); ctx.lineTo(cx + 132, deckY + 20);
  ctx.quadraticCurveTo(cx + 118, deckY + 36, cx + 92, deckY + 40);
  ctx.lineTo(cx - 102, deckY + 40);
  ctx.quadraticCurveTo(cx - 132, deckY + 34, cx - 146, deckY + 24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,38,20,.5)'; ctx.lineWidth = 2;
  for (const dy of [2, 14]) {
    ctx.beginPath(); ctx.moveTo(cx - 148, deckY + dy);
    ctx.quadraticCurveTo(cx, deckY + dy + 8, cx + 152, deckY + dy - 8); ctx.stroke();
  }
  // deck surface the feet actually stand on
  ctx.fillStyle = '#b0824f';
  ctx.beginPath();
  ctx.moveTo(cx - 154, deckY - 18); ctx.lineTo(cx + 146, deckY - 24);
  ctx.lineTo(cx + 126, deckY - 4); ctx.lineTo(cx - 130, deckY - 1);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,32,.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 7; i++) {
    const x = cx - 130 + i * 38;
    ctx.beginPath(); ctx.moveTo(x - 8, deckY - 20); ctx.lineTo(x, deckY - 3); ctx.stroke();
  }
  // cargo for scale: barrel + rope coil on the foredeck
  ctx.fillStyle = '#8a5f36';
  ctx.beginPath(); ctx.roundRect(cx + 74, deckY - 34, 30, 30, 7); ctx.fill();
  ctx.strokeStyle = '#5f3d22'; ctx.lineWidth = 3;
  for (const dy of [-26, -14]) {
    ctx.beginPath(); ctx.moveTo(cx + 74, deckY + dy); ctx.lineTo(cx + 104, deckY + dy); ctx.stroke();
  }
  ctx.strokeStyle = '#d8c49a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(cx + 44, deckY - 8, 17, 6, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx + 44, deckY - 10, 11, 4, 0, 0, 7); ctx.stroke();
  // tiller from the stern to the traveller's aft hand
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - 150, deckY - 22); ctx.lineTo(cx - 88, deckY - 50); ctx.stroke();
  // contact shadow on the deck, then the figure planted on it
  const fx = cx - 54, feetY = deckY - 3;
  ctx.fillStyle = 'rgba(50,30,14,.4)';
  ctx.beginPath(); ctx.ellipse(fx, feetY + 3, 30, 7, 0, 0, 7); ctx.fill();
  drawFigure(ctx, fx, feetY, .94, 'boat', 0);
  // near gunwale last: overlaps the shoe bottoms, feet inside the hull
  ctx.strokeStyle = '#5f3d22'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(cx - 138, deckY - 2);
  ctx.quadraticCurveTo(cx, deckY + 6, cx + 140, deckY - 8); ctx.stroke();
  ctx.strokeStyle = '#8a5f36'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - 138, deckY - 6);
  ctx.quadraticCurveTo(cx, deckY + 2, cx + 140, deckY - 12); ctx.stroke();
  ctx.restore();
}

function drawCharacter(ctx, W, H, player, t) {
  const cx = W / 2, run = player.moving ? Math.sin(t * .02) : 0;
  if (player.mode === 'boat') { drawBoat(ctx, W, H, t); return; }
  if (player.mode === 'glider') {
    const feetY = H * .895 + Math.sin(t * .002) * 4;   // airborne, no ground shadow
    ctx.fillStyle = '#e86a3e';                          // wing
    ctx.beginPath(); ctx.moveTo(cx - 152, feetY - 122);
    ctx.quadraticCurveTo(cx, feetY - 156, cx + 152, feetY - 122);
    ctx.quadraticCurveTo(cx, feetY - 132, cx - 152, feetY - 122); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.moveTo(cx - 152, feetY - 122);
    ctx.quadraticCurveTo(cx, feetY - 156, cx + 152, feetY - 122);
    ctx.quadraticCurveTo(cx, feetY - 140, cx - 152, feetY - 122); ctx.fill();
    ctx.strokeStyle = '#444'; ctx.lineWidth = 2;        // lines to the hands
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(cx + dir * 132, feetY - 122);
      ctx.lineTo(cx + dir * 37, feetY - 108); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + dir * 70, feetY - 134);
      ctx.lineTo(cx + dir * 37, feetY - 108); ctx.stroke();
    }
    drawFigure(ctx, cx, feetY, 1, 'glider', 0);
    return;
  }
  const gy = H * .93, bob = player.moving ? Math.abs(run) * 5 : 0;
  ctx.fillStyle = 'rgba(0,0,0,.25)';
  ctx.beginPath(); ctx.ellipse(cx, gy + 6, 30, 8, 0, 0, 7); ctx.fill();
  drawFigure(ctx, cx, gy - bob, 1, 'foot', run);
}
