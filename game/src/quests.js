// quests.js — the Ember Shard trail: 12 shards, route guidance, discovery log.
import { SHARDS, LANDMARKS } from './world.js';

export const quest = { found: 0, discovered: new Set(), toast: '', toastUntil: 0, won: false };
export function nextShard() { return SHARDS.find(s => !s.taken) || null; }
export function updateQuests(player, t) {
  for (const s of SHARDS) {
    if (!s.taken && Math.hypot(s.x - player.x, s.y - player.y) < 13 && Math.abs(player.z - s.h) < 26) {
      s.taken = true; quest.found++;
      quest.toast = quest.found >= 12 ? 'All 12 Ember Shards lit — Emberfall Vale is yours!'
        : `Ember Shard ${quest.found}/12 — follow the golden route`;
      quest.toastUntil = t + 4200;
      if (quest.found >= 12) quest.won = true;
    }
  }
  for (const L of LANDMARKS) {
    if (!quest.discovered.has(L.name) && Math.hypot(L.x - player.x, L.y - player.y) < 70) {
      quest.discovered.add(L.name);
      quest.toast = `Discovered: ${L.name}`; quest.toastUntil = t + 3600;
    }
  }
}
export function bearingTo(player, target) {
  const dx = target.x - player.x, dy = target.y - player.y;
  let rel = Math.atan2(-dx, -dy) - player.angle;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  return { rel, dist: Math.hypot(dx, dy) };
}
