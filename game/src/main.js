// main.js — Emberfall Vale entry: world build, camera, game loop, shot scenes.
import { buildWorld, heightAt, WATER } from './world.js';
import { drawSky, drawTerrain, drawSprites } from './render.js';
import { player, bindInput, updatePlayer } from './player.js';
import { updateQuests } from './quests.js';
import { drawHud } from './hud.js';

buildWorld();
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
bindInput(canvas);
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

// Deterministic screenshot scenes (?shot=1..4): real renders of this code.
const shot = new URLSearchParams(location.search).get('shot');
const SHOTS = {
  // Pitch frames each vista: cover/camp tilt up so the village/camp sit
  // lower and the empty foreground strip shrinks; the glide tilts down
  // onto the vale so the ground (and height) reads under the wing.
  1: { x: 512, y: 716, angle: 0.06, mode: 'foot', pitch: -0.07 }, // village + route + map
  2: { x: 238, y: 838, angle: -0.42, mode: 'boat', pitch: -0.04 }, // sailing toward lighthouse coast
  3: { x: 648, y: 478, angle: 0.42, mode: 'glider', lift: 80, pitch: 0.18 }, // Mount Cinder glide over vale
  4: { x: 384, y: 374, angle: -0.15, mode: 'foot', pitch: 0.03 }, // pinewatch forest shard
};
if (SHOTS[shot]) {
  Object.assign(player, SHOTS[shot]);
  player.z = Math.max(WATER, heightAt(player.x, player.y)) + 7 + (SHOTS[shot].lift || 0);
  player.moving = shot !== '1';
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (!shot) updatePlayer(dt);
  updateQuests(player, now);
  const W = canvas.width, H = canvas.height;
  const cam = { x: player.x, y: player.y, z: player.z + 9, angle: player.angle, pitch: player.pitch };
  drawSky(ctx, W, H, cam, now);
  const { horizon } = drawTerrain(ctx, W, H, cam);
  drawSprites(ctx, W, H, cam, horizon, now, player);
  drawHud(ctx, W, H, player, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
