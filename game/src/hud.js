// hud.js — minimap with golden route, compass, quest card, title, controls.
import { SIZE, WATER, height, LANDMARKS, SHARDS } from './world.js';
import { nextShard, bearingTo, quest } from './quests.js';

let mapCanvas = null;
function buildMinimap() {
  mapCanvas = document.createElement('canvas'); mapCanvas.width = mapCanvas.height = 256;
  const c = mapCanvas.getContext('2d'), img = c.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const h = height[(y * 4) * SIZE + x * 4], o = (y * 256 + x) * 4;
    const [r, g, b] = h < WATER ? [38, 104, 158] : h < WATER + 4 ? [232, 205, 150]
      : h > 185 ? [242, 245, 250] : h > 120 ? [150, 140, 122] : h > 80 ? [82, 138, 80] : [104, 176, 90];
    img.data[o] = r; img.data[o + 1] = g; img.data[o + 2] = b; img.data[o + 3] = 255;
  }
  c.putImageData(img, 0, 0);
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,26,40,.62)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1; ctx.stroke();
}
export function drawHud(ctx, W, H, player, t) {
  if (!mapCanvas) buildMinimap();
  const ms = Math.min(216, W * .24), mx = W - ms - 18, my = 18, k = ms / SIZE;
  // One panel for minimap + title: the title used to be bare white text
  // under the map, so a projected landmark label (Stonebridge) landed on
  // top of it. On the panel it stays readable over sky, terrain or labels.
  panel(ctx, mx - 8, my - 8, ms + 16, ms + 50);
  ctx.save(); ctx.beginPath(); ctx.roundRect(mx, my, ms, ms, 10); ctx.clip();
  ctx.drawImage(mapCanvas, mx, my, ms, ms);
  const target = nextShard();
  if (target) {                                   // golden route: player -> shard
    ctx.strokeStyle = '#ffc23e'; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -t * .03;
    ctx.beginPath(); ctx.moveTo(mx + player.x * k, my + player.y * k);
    const midx = mx + (player.x + target.x) / 2 * k, midy = my + (player.y + target.y) / 2 * k - 14;
    ctx.quadraticCurveTo(midx, midy, mx + target.x * k, my + target.y * k); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const L of LANDMARKS) {
    ctx.fillStyle = '#fff'; ctx.beginPath();
    ctx.arc(mx + L.x * k, my + L.y * k, 3.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#33506e'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  for (const s of SHARDS) if (!s.taken) {
    ctx.fillStyle = '#ffb84d'; ctx.save();
    ctx.translate(mx + s.x * k, my + s.y * k); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3.4, -3.4, 6.8, 6.8); ctx.restore();
  }
  ctx.save(); ctx.translate(mx + player.x * k, my + player.y * k);
  ctx.rotate(-player.angle + Math.PI);
  ctx.fillStyle = '#e8402e'; ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#ffd76a'; ctx.font = '800 15px system-ui'; ctx.textAlign = 'center';
  try { ctx.letterSpacing = '2px'; } catch (e) { /* older canvas */ }
  ctx.fillText('◆ EMBERFALL VALE ◆', mx + ms / 2, my + ms + 30);
  try { ctx.letterSpacing = '0px'; } catch (e) { /* older canvas */ }

  panel(ctx, 18, 18, 300, 96);                    // quest card
  ctx.textAlign = 'left';                         // title above set center
  ctx.fillStyle = '#ffc23e'; ctx.font = '800 15px system-ui';
  ctx.fillText('◆ THE EMBER SHARD TRAIL', 34, 44);
  ctx.fillStyle = '#fff'; ctx.font = '600 14px system-ui';
  ctx.fillText(`Shards lit: ${quest.found} / 12    Landmarks: ${quest.discovered.size} / 8`, 34, 68);
  ctx.font = '500 13px system-ui'; ctx.fillStyle = '#cfe2f2';
  if (target) {
    const b = bearingTo(player, target);
    const arrow = Math.abs(b.rel) < .4 ? '▲ ahead' : b.rel > 0 ? '◀ turn left' : 'turn right ▶';
    ctx.fillText(`Next shard ${Math.round(b.dist)}m — ${arrow}`, 34, 90);
  } else ctx.fillText('The vale glows again. Free roam!', 34, 90);
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(34, 98, 268, 5);
  ctx.fillStyle = '#7dd87d'; ctx.fillRect(34, 98, 268 * player.stamina, 5);

  const cw = 340, cx = W / 2 - cw / 2;            // compass
  panel(ctx, cx, 16, cw, 34);
  ctx.font = '700 14px system-ui'; ctx.textAlign = 'center';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = 0; i < 8; i++) {
    let rel = i * Math.PI / 4 - player.angle;
    while (rel > Math.PI) rel -= Math.PI * 2;
    while (rel < -Math.PI) rel += Math.PI * 2;
    if (Math.abs(rel) > 1.15) continue;
    ctx.fillStyle = dirs[i] === 'N' ? '#ff7a5c' : '#fff';
    ctx.fillText(dirs[i], W / 2 + rel * 150, 39);
  }
  if (target) {
    const b = bearingTo(player, target);
    if (Math.abs(b.rel) < 1.15) {
      ctx.fillStyle = '#ffc23e'; ctx.font = '15px system-ui';
      ctx.fillText('◆', W / 2 + b.rel * 150, 39);
    }
  }
  panel(ctx, 18, H - 58, 560, 42);                // controls
  ctx.fillStyle = '#eaf3fb'; ctx.font = '600 13.5px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('WASD move · Mouse look · Shift sprint · Space jump / glide · F sailboat · Q/E turn', 34, H - 32);
  panel(ctx, W - 170, H - 58, 152, 42);          // mode badge
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.font = '800 15px system-ui';
  ctx.fillText(player.mode === 'boat' ? '⛵ SAILING' : player.mode === 'glider' ? '🪂 GLIDING' : '🥾 ON FOOT', W - 34, H - 32);
  if (t < quest.toastUntil) {
    ctx.font = '800 24px system-ui'; ctx.textAlign = 'center';
    const w = ctx.measureText(quest.toast).width + 44;
    panel(ctx, W / 2 - w / 2, H * .16, w, 46);
    ctx.fillStyle = '#ffd76a'; ctx.fillText(quest.toast, W / 2, H * .16 + 31);
  }
}
