// world.js — Emberfall Vale: seeded island heightmap, biomes, landmarks, shards.
export const SIZE = 1024, WATER = 26;
export const height = new Float32Array(SIZE * SIZE);
export const color = new Uint8ClampedArray(SIZE * SIZE * 3);

function hash(x, y) { let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return hash(xi, yi) * (1 - u) * (1 - v) + hash(xi + 1, yi) * u * (1 - v) +
         hash(xi, yi + 1) * (1 - u) * v + hash(xi + 1, yi + 1) * u * v;
}
function fbm(x, y, oct) { let a = 0, amp = 1, f = 1, tot = 0;
  for (let i = 0; i < oct; i++) { a += noise(x * f, y * f) * amp; tot += amp; amp *= .5; f *= 2.1; }
  return a / tot; }

export const LANDMARKS = [
  { name: 'Emberfall Village', x: 512, y: 640, kind: 'village' },
  { name: 'Lantern Lighthouse', x: 300, y: 760, kind: 'lighthouse' },
  { name: 'Castle Veyra', x: 720, y: 300, kind: 'castle' },
  { name: 'Windmill of Hours', x: 430, y: 470, kind: 'windmill' },
  { name: 'Stonebridge', x: 585, y: 545, kind: 'bridge' },
  { name: 'Mount Cinder', x: 660, y: 430, kind: 'peak' },
  { name: 'Pinewatch Camp', x: 380, y: 330, kind: 'camp' },
  { name: 'Sunken Bell Dock', x: 470, y: 800, kind: 'dock' },
];
export const SHARDS = [[512,600],[318,735],[705,322],[438,452],[592,528],[655,415],
  [392,345],[478,782],[560,690],[640,560],[350,560],[760,470]]
  .map(([x, y], i) => ({ x, y, id: i, taken: false }));
export const TREES = [];
export const DETAILS = [];   // grass tufts / flowers / stones: near-field texture

export function heightAt(x, y) {
  const xi = Math.max(0, Math.min(SIZE - 1, Math.round(x))), yi = Math.max(0, Math.min(SIZE - 1, Math.round(y)));
  return height[yi * SIZE + xi];
}

export function buildWorld() {
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const dx = (x - 512) / 512, dy = (y - 512) / 512, d = Math.sqrt(dx * dx + dy * dy);
    let h = fbm(x / 180, y / 180, 5) * 150 + fbm(x / 45, y / 45, 3) * 22;
    const ridge = Math.max(0, 1 - Math.abs(x - 660) / 150) * Math.max(0, 1 - Math.abs(y - 430) / 260);
    h += ridge * ridge * 190;                       // Mount Cinder massif
    h *= Math.max(0, 1.15 - d * 1.25);              // island falloff
    h += 8;
    height[y * SIZE + x] = h;
  }
  for (const L of LANDMARKS) {                      // flatten landmark pads
    if (L.kind === 'peak' || L.kind === 'bridge') continue;
    const r = L.kind === 'village' ? 46 : 26, base = Math.max(WATER + 4, heightAt(L.x, L.y));
    for (let y = L.y - r; y < L.y + r; y++) for (let x = L.x - r; x < L.x + r; x++) {
      if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) continue;
      const t = Math.min(1, Math.hypot(x - L.x, y - L.y) / r);
      height[y * SIZE + x] = base * (1 - t * t) + height[y * SIZE + x] * t * t;
    }
    L.h = heightAt(L.x, L.y);
  }
  for (const s of SHARDS) s.h = Math.max(WATER + 3, heightAt(s.x, s.y));
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * SIZE, y = rnd() * SIZE, h = heightAt(x, y);
    if (h > WATER + 6 && h < 150 && fbm(x / 90 + 9, y / 90, 2) > .48)
      TREES.push({ x, y, h, s: .7 + rnd() * .9, pine: h > 80 });
  }
  for (let i = 0; i < 9500; i++) {
    const x = rnd() * SIZE, y = rnd() * SIZE, h = heightAt(x, y);
    if (h > WATER + 2 && h < 170)
      DETAILS.push({ x, y, h, kind: rnd(), s: .7 + rnd() * .8 });
  }
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, h = height[i], slope = Math.abs(heightAt(x + 2, y) - h) + Math.abs(heightAt(x, y + 2) - h);
    const n = hash(x >> 2, y >> 2) * 14 - 7;
    let r, g, b;
    if (h < WATER - 6)      [r, g, b] = [18, 74, 120];
    else if (h < WATER)     [r, g, b] = [32, 116, 160];
    else if (h < WATER + 4) [r, g, b] = [232, 205, 150];
    else if (slope > 9)     [r, g, b] = [128, 116, 108];
    else if (h > 185)       [r, g, b] = [240, 244, 250];
    else if (h > 130)       [r, g, b] = [150, 138, 120];
    else if (h > 82)        [r, g, b] = [74, 128, 74];
    else                    [r, g, b] = [96, 168, 82];
    color[i * 3] = r + n; color[i * 3 + 1] = g + n; color[i * 3 + 2] = b + n;
  }
}
