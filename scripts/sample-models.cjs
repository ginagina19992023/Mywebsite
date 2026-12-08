'use strict';
// Samples CC0 GLB models from Mint (https://mint.gg/free-3d-models) into compact point clouds.
// Usage: node scripts/sample-models.cjs <folder-with-glb-files>
// Output: public/model-points.js (window.ModelPoints: name -> base64 records).
// Record: int16 x,y,z (normalised to the model's largest half-extent), uint8 shade, uint8 flags (1 = crease edge).
const fs = require('fs');
const path = require('path');
const {tris} = require('./glb-reader.cjs');

const models = {
  // name: [mint slug, points, crease share]
  robot: ['female-humanoid-robot', 32000, .26],
  spruce: ['blue-spruce-tree', 7000, .05],
  ash: ['ash-tree', 7000, .08],
  larch: ['larch-tree', 6000, .05],
  mountains: ['mountain-valley-landscape', 9000, .12],
  parthenon: ['parthenon-temple', 14000, .42],
  aqueduct: ['roman-aqueduct', 9000, .40],
  ruins: ['ancient-ruins', 8000, .38],
  colosseum: ['roman-colosseum', 8000, .40],
  apartment: ['apartment-tower-block', 9000, .45],
  artdeco: ['art-deco-skyscraper', 8000, .45],
  tower: ['futuristic-building', 7000, .35],
  truck: ['mining-haul-truck', 4000, .38],
  excavator: ['bucket-wheel-excavator', 6000, .45],
  headframe: ['coal-mine-headframe', 6000, .50]
};

function random(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

function sample(T, count, creaseShare, seed) {
  const r = random(seed);
  const n = T.length / 9;
  const normals = new Float64Array(n * 3);
  const areas = new Float64Array(n);
  let total = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    const ux = T[o+3]-T[o], uy = T[o+4]-T[o+1], uz = T[o+5]-T[o+2];
    const vx = T[o+6]-T[o], vy = T[o+7]-T[o+1], vz = T[o+8]-T[o+2];
    const cx = uy*vz-uz*vy, cy = uz*vx-ux*vz, cz = ux*vy-uy*vx;
    const l = Math.hypot(cx, cy, cz) || 1;
    normals.set([cx/l, cy/l, cz/l], i*3);
    total += l / 2;
    areas[i] = total;
  }
  // Crease edges: shared edges whose faces meet at > 32 degrees, plus open boundaries.
  const key = (a, b) => {
    const q = k => [0,1,2].map(c => Math.round(T[k+c]*2e4)).join(',');
    const A = q(a), B = q(b);
    return A < B ? A + '|' + B : B + '|' + A;
  };
  const edges = new Map();
  for (let i = 0; i < n; i++) for (const [a, b] of [[0,3],[3,6],[6,0]]) {
    const k = key(i*9+a, i*9+b);
    const e = edges.get(k);
    if (e) e.faces.push(i); else edges.set(k, {a: i*9+a, b: i*9+b, faces: [i]});
  }
  const creases = [];
  let creaseLength = 0;
  for (const e of edges.values()) {
    let sharp = e.faces.length === 1;
    if (e.faces.length === 2) {
      const [f, g] = e.faces;
      sharp = normals[f*3]*normals[g*3] + normals[f*3+1]*normals[g*3+1] + normals[f*3+2]*normals[g*3+2] < .85;
    }
    if (!sharp) continue;
    creaseLength += Math.hypot(T[e.b]-T[e.a], T[e.b+1]-T[e.a+1], T[e.b+2]-T[e.a+2]);
    creases.push([e, creaseLength, e.faces[0]]);
  }
  const out = [];
  const light = [-.42, .78, .46];
  for (let k = 0; k < count; k++) {
    let p, normal, flag = 0;
    if (creases.length && r() < creaseShare) {
      const t = r() * creaseLength;
      let lo = 0, hi = creases.length - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (creases[m][1] < t) lo = m + 1; else hi = m; }
      const [e, , face] = creases[lo];
      const s = r();
      p = [0,1,2].map(c => T[e.a+c] + (T[e.b+c]-T[e.a+c]) * s);
      normal = [normals[face*3], normals[face*3+1], normals[face*3+2]];
      flag = 1;
    } else {
      const t = r() * total;
      let lo = 0, hi = n - 1;
      while (lo < hi) { const m = (lo + hi) >> 1; if (areas[m] < t) lo = m + 1; else hi = m; }
      const o = lo * 9;
      let a = r(), b = r();
      if (a + b > 1) { a = 1 - a; b = 1 - b; }
      p = [0,1,2].map(c => T[o+c] + (T[o+3+c]-T[o+c]) * a + (T[o+6+c]-T[o+c]) * b);
      normal = [normals[lo*3], normals[lo*3+1], normals[lo*3+2]];
    }
    const lit = Math.abs(normal[0]*light[0] + normal[1]*light[1] + normal[2]*light[2]);
    out.push([p, Math.round(lit * 255), flag]);
  }
  return out;
}

const folder = process.argv[2];
if (!folder) throw Error('Pass the folder that contains the downloaded GLB files.');
let js = "'use strict';\n// Point samples of CC0 1.0 models from Mint (https://mint.gg/free-3d-models).\n" +
  '// Sources: ' + Object.values(models).map(m => m[0]).join(', ') + '.\n' +
  '// Record: int16 x,y,z (unit = largest half-extent / 32767), uint8 shade, uint8 flags (1 = crease).\n' +
  'const ModelPoints = {\n';
Object.entries(models).forEach(([name, [slug, count, crease]], index) => {
  const T = tris(path.join(folder, slug + '.glb')).tris;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < T.length; i += 3) for (let c = 0; c < 3; c++) {
    min[c] = Math.min(min[c], T[i+c]); max[c] = Math.max(max[c], T[i+c]);
  }
  const center = [0,1,2].map(c => (min[c] + max[c]) / 2);
  const half = Math.max(...[0,1,2].map(c => (max[c] - min[c]) / 2));
  const points = sample(T, count, crease, 97 + index * 131);
  const buffer = Buffer.alloc(points.length * 8);
  points.forEach(([p, shade, flag], i) => {
    for (let c = 0; c < 3; c++) buffer.writeInt16LE(Math.round((p[c]-center[c]) / half * 32767), i*8 + c*2);
    buffer[i*8+6] = shade;
    buffer[i*8+7] = flag;
  });
  const extent = [0,1,2].map(c => +((max[c]-min[c]) / 2 / half).toFixed(4));
  js += `  ${name}: {extent: [${extent}], data: '${buffer.toString('base64')}'},\n`;
  console.log(name, slug, count, 'extent', extent);
});
js += '};\n';
fs.writeFileSync(path.join(__dirname, '..', 'public', 'model-points.js'), js);
