// player.js — foot / sailboat / glider movement with weight and stamina.
import { WATER, heightAt } from './world.js';

export const player = {
  x: 512, y: 690, z: 60, angle: Math.PI, pitch: 0, vy: 0,
  mode: 'foot', moving: false, stamina: 1, speed: 0,
};
const keys = {};
export function bindInput(canvas) {
  addEventListener('keydown', e => keys[e.code] = true);
  addEventListener('keyup', e => keys[e.code] = false);
  canvas.addEventListener('click', () => canvas.requestPointerLock?.());
  addEventListener('mousemove', e => {
    if (document.pointerLockElement === canvas) {
      player.angle -= e.movementX * .0026;
      player.pitch = Math.max(-.32, Math.min(.32, player.pitch + e.movementY * .0016));
    }
  });
  let drag = null;
  canvas.addEventListener('pointerdown', e => drag = [e.clientX, e.clientY]);
  addEventListener('pointerup', () => drag = null);
  addEventListener('pointermove', e => {
    if (!drag || document.pointerLockElement) return;
    player.angle -= (e.clientX - drag[0]) * .005;
    player.pitch = Math.max(-.32, Math.min(.32, player.pitch + (e.clientY - drag[1]) * .003));
    drag = [e.clientX, e.clientY];
  });
}
export const pressed = code => !!keys[code];

export function updatePlayer(dt) {
  const ground = Math.max(WATER, heightAt(player.x, player.y));
  const inWater = heightAt(player.x, player.y) < WATER;
  if (pressed('KeyF')) {
    if (player.mode === 'foot' && inWater) player.mode = 'boat';
    else if (player.mode === 'boat' && !inWater) player.mode = 'foot';
    keys.KeyF = false;
  }
  if (pressed('Space') && player.mode === 'foot' && player.z > ground + 26) player.mode = 'glider';
  const fwdIn = (pressed('KeyW') || pressed('ArrowUp') ? 1 : 0) - (pressed('KeyS') || pressed('ArrowDown') ? 1 : 0);
  const sideIn = (pressed('KeyD') ? 1 : 0) - (pressed('KeyA') ? 1 : 0);
  if (pressed('KeyQ')) player.angle += dt * 1.7;
  if (pressed('KeyE')) player.angle -= dt * 1.7;
  const sprint = pressed('ShiftLeft') && player.stamina > .02 && fwdIn > 0;
  player.stamina = Math.max(0, Math.min(1, player.stamina + (sprint ? -dt * .28 : dt * .16)));
  const top = player.mode === 'boat' ? 34 : player.mode === 'glider' ? 46 : sprint ? 30 : 17;
  const target = fwdIn * top;
  player.speed += (target - player.speed) * Math.min(1, dt * (player.mode === 'boat' ? 1.1 : 5));
  const sin = Math.sin(player.angle), cos = Math.cos(player.angle);
  player.x += (-sin * player.speed + cos * sideIn * 11) * dt;
  player.y += (-cos * player.speed - sin * sideIn * 11) * dt;
  player.x = Math.max(8, Math.min(1016, player.x));
  player.y = Math.max(8, Math.min(1016, player.y));
  player.moving = Math.abs(player.speed) > 2 || sideIn !== 0;
  const g2 = Math.max(WATER, heightAt(player.x, player.y));
  if (player.mode === 'glider') {
    player.vy = Math.max(-7, player.vy - dt * 3);
    player.z += player.vy * dt;
    if (player.z <= g2 + 7) { player.mode = heightAt(player.x, player.y) < WATER ? 'boat' : 'foot'; player.vy = 0; }
  } else if (player.mode === 'boat') {
    player.z = WATER + 7 + Math.sin(performance.now() * .0016) * .7;
    if (!inWater && heightAt(player.x, player.y) > WATER + 3) player.mode = 'foot';
  } else {
    if (pressed('Space') && player.z <= g2 + 7.5) player.vy = 26;
    player.vy -= dt * 62;
    player.z += player.vy * dt;
    if (player.z < g2 + 7) { player.z = g2 + 7; player.vy = 0; }
  }
}
