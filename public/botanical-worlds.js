'use strict';

// Point models sampled from CC0 meshes (see model-points.js) plus procedural ground.
const PointModels = (() => {
  const cache = new Map();
  function get(name) {
    if (cache.has(name)) return cache.get(name);
    const source = ModelPoints[name];
    const bytes = Uint8Array.from(atob(source.data), ch => ch.charCodeAt(0));
    const view = new DataView(bytes.buffer);
    const count = bytes.length / 8;
    const position = new Float32Array(count * 3);
    const shade = new Float32Array(count);
    const crease = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      for (let c = 0; c < 3; c++) position[i * 3 + c] = view.getInt16(i * 8 + c * 2, true) / 32767;
      shade[i] = bytes[i * 8 + 6] / 255;
      crease[i] = bytes[i * 8 + 7];
    }
    const model = {count, position, shade, crease, extent: source.extent};
    cache.set(name, model);
    return model;
  }
  return {get};
})();

const PointCloudWorlds = (() => {
  const tau = Math.PI * 2;
  const ground = -1.55;

  function make(count = 42000) {
    let seed = 611;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    function builder() {
      const xyz = [], tone = [];
      const push = (x, y, z, t) => { xyz.push(x, y, z); tone.push(t); };
      // Places a sampled model: its base sits at y, sized to the requested height.
      function model(name, n, {x, y = ground, z, height, rotate = 0, squash = 1, stretch = 1}) {
        const m = PointModels.get(name);
        const scale = height / (m.extent[1] * 2);
        const c = Math.cos(rotate), s = Math.sin(rotate);
        const start = Math.floor(random() * m.count);
        for (let k = 0; k < n; k++) {
          const i = (start + k * 7919) % m.count;
          const px = m.position[i * 3] * stretch, py = m.position[i * 3 + 1] * squash, pz = m.position[i * 3 + 2] * stretch;
          push(x + (px * c + pz * s) * scale, y + (py + m.extent[1] * squash) * scale, z + (-px * s + pz * c) * scale,
            .42 + .38 * m.shade[i] + (m.crease[i] ? .30 : 0));
        }
      }
      return {xyz, tone, push, model};
    }

    // Scan-line terrain: regular rows read as a measured surface instead of noise.
    function scanTerrain(b, n, height, {rows = 64, near = 1.2, far = -11.5, width = 9.2, skip} = {}) {
      for (let k = 0; k < n; k++) {
        const row = Math.floor(random() * rows);
        const z = near + (far - near) * row / (rows - 1) + (random() - .5) * .012;
        const x = (random() * 2 - 1) * width;
        if (skip && skip(x, z)) { k--; continue; }
        b.push(x, height(x, z), z, .22 + .22 * (row % 4 === 0));
      }
    }

    const hills = (x, z) => ground + .16 * Math.sin(x * .52 + z * .37) + .11 * Math.cos(z * .9 - x * .2) +
      .045 * Math.max(0, -z - 3.5) ** 1.35 + .05 * Math.abs(x) ** .9 * (z < -2 ? 1 : .3);

    function woodland() {
      const b = builder();
      scanTerrain(b, 12500, hills);
      b.model('mountains', 6500, {x: .4, y: -1.2, z: -12.2, height: 3.6, stretch: 1, squash: .9});
      const trees = [
        ['spruce', -3.4, -3.2, 2.0], ['ash', -5.6, -4.8, 2.2], ['larch', -2.5, -7.0, 2.4], ['spruce', -7.0, -7.6, 2.5],
        ['ash', 3.5, -3.6, 2.0], ['spruce', 5.5, -5.2, 2.4], ['larch', 2.7, -7.6, 2.3], ['ash', 7.0, -8.2, 2.3],
        ['spruce', -4.6, -10.0, 1.9], ['larch', 4.8, -10.4, 2.0]
      ];
      trees.forEach(([name, x, z, height], i) => b.model(name, i < 8 ? 2500 : 1500,
        {x, z, y: hills(x, z) - .03, height, rotate: i * 1.7}));
      return b;
    }

    function classical() {
      const b = builder();
      scanTerrain(b, 7500, (x, z) => ground + .02 * Math.sin(x * 3) * (Math.abs(x) > 6 ? 1 : 0), {rows: 52});
      b.model('parthenon', 13000, {x: -4.4, z: -7.6, height: 2.3, rotate: .42});
      b.model('aqueduct', 8000, {x: 4.9, z: -7.0, height: 2.5, rotate: -.42});
      b.model('ruins', 7000, {x: 5.6, z: -2.8, height: 1.3, rotate: -.5});
      b.model('colosseum', 6500, {x: -.4, z: -12.2, height: 1.7, rotate: .3});
      return b;
    }

    function city() {
      const b = builder();
      // Street grid: avenues and cross streets as scan lines.
      for (let k = 0; k < 6000; k++) {
        const along = random() < .55;
        const line = Math.floor(random() * 9);
        if (along) b.push((line - 4) * 2.1 + (random() - .5) * .02, ground, 1.2 - random() * 12.6, .32);
        else b.push((random() * 2 - 1) * 9.2, ground, 1 - line * 1.45 + (random() - .5) * .02, .32);
      }
      const towers = [
        ['apartment', -3.9, -4.4, 2.1, .28], ['apartment', 4.2, -4.8, 2.3, -.22], ['artdeco', -2.4, -8.6, 3.4, .1],
        ['artdeco', 2.9, -9.6, 3.7, -.4], ['tower', -6.6, -6.8, 2.7, .5], ['apartment', 6.8, -7.6, 2.6, .1],
        ['tower', .5, -11.6, 3.2, .2], ['artdeco', -5.6, -11.0, 3.1, .7], ['apartment', -7.8, -3.6, 1.8, .9],
        ['tower', 7.8, -3.4, 2.0, -.6], ['artdeco', 6.2, -11.4, 3.0, .3]
      ];
      towers.forEach(([name, x, z, height, rotate]) => b.model(name, 3270, {x, z, height, rotate}));
      return b;
    }

    // Open pit: benches drawn as crest and toe lines, hatched faces and a haul road.
    const pit = {x: 0, z: -5.2, rx: 7.6, rz: 4.3, benches: 11, depth: 3.0};
    const rim = a => 1 + .055 * Math.sin(3 * a + 1) + .035 * Math.sin(5 * a - .4);
    function pitPoint(b, k, mode, regrowth) {
      const a = random() * tau;
      const bench = Math.floor(random() * pit.benches);
      const step = 1 / (pit.benches + 1.4);
      const crest = (1 - bench * step) * rim(a);
      const toe = crest - step * .42;
      const top = ground - bench * pit.depth / pit.benches;
      const bottom = top - pit.depth / pit.benches;
      const at = (r, y, t) => b.push(pit.x + Math.cos(a) * r * pit.rx, y, pit.z + Math.sin(a) * r * pit.rz, t);
      if (mode < .30) at(crest, top, .62);
      else if (mode < .46) at(toe, bottom, .46);
      else if (mode < .70) {
        const hatch = Math.round(a / tau * 260) / 260 * tau;
        const t = random();
        const r = mix(crest, toe, t) * rim(hatch) / rim(a);
        b.push(pit.x + Math.cos(hatch) * r * pit.rx, mix(top, bottom, t), pit.z + Math.sin(hatch) * r * pit.rz, .36);
      } else if (mode < .80) {
        const r = mix(toe, toe - step * .58, random());
        at(r, bottom + (random() - .5) * .01, regrowth ? .34 : .22);
      } else if (mode < .92) {
        // Haul road: a ramp spiralling down the wall with two edge lines.
        const t = random();
        const angle = 3.9 - t * tau * 1.25;
        const r = (1 - t * pit.benches * step * .98) * rim(angle) - step * .2;
        const edge = random() < .5 ? 0 : step * .32;
        b.push(pit.x + Math.cos(angle) * (r - edge) * pit.rx, ground - t * pit.depth + .012,
          pit.z + Math.sin(angle) * (r - edge) * pit.rz, .66);
      } else {
        const r = rim(a) * (1.03 + random() * .55);
        const x = pit.x + Math.cos(a) * r * pit.rx, z = pit.z + Math.sin(a) * r * pit.rz;
        if (z > 1.3 || Math.abs(x) > 9.4) return pitPoint(b, k, mode, regrowth);
        b.push(x, ground + .03 * Math.sin(x * 2.1 + z), z, .28);
      }
    }
    function roadAt(t) {
      const step = 1 / (pit.benches + 1.4);
      const angle = 3.9 - t * tau * 1.25;
      const r = (1 - t * pit.benches * step * .98) * rim(angle) - step * .36;
      return {x: pit.x + Math.cos(angle) * r * pit.rx, y: ground - t * pit.depth, z: pit.z + Math.sin(angle) * r * pit.rz, angle};
    }

    function mine() {
      const b = builder();
      for (let k = 0; k < 28500; k++) pitPoint(b, k, random(), false);
      [.12, .38, .63].forEach((t, i) => {
        const p = roadAt(t);
        b.model('truck', 1500, {x: p.x, y: p.y, z: p.z, height: .62, rotate: -p.angle + (i % 2 ? Math.PI : 0)});
      });
      b.model('excavator', 4000, {x: -2.2, y: ground - pit.depth * .55, z: pit.z + pit.rz * .42, height: .95, rotate: .9});
      b.model('headframe', 5000, {x: 6.3, y: ground, z: -9.6, height: 2.5, rotate: -.5});
      return b;
    }

    // Galaxy: a tilted spiral disk over the curve of a planet. Its rings and arms echo the pit's benches
    // and haul road, so the open pit unwinds into it.
    function galaxy() {
      const b = builder();
      const centre = {x: .2, y: .75, z: -8.2};
      const radius = 5.3, tilt = .95, spin = -.32;
      const ct = Math.cos(tilt), st = Math.sin(tilt), cs = Math.cos(spin), ss = Math.sin(spin);
      const gauss = () => (random() + random() + random() - 1.5) * .82;
      // Disk coordinates (a, c) lie in the galactic plane, h along its normal.
      const place = (a, c, hgt, t) => {
        const x1 = a * cs - c * ss, z1 = a * ss + c * cs;
        b.push(centre.x + x1, centre.y + z1 * st * -1 + hgt * ct, centre.z + z1 * ct + hgt * st, t);
      };
      const pitch = .44;
      for (let k = 0; k < 17500; k++) {
        const arm = k % 4, major = arm < 2;
        const r = radius * (.08 + .92 * random() ** (major ? .72 : .9));
        const theta = arm * Math.PI / 2 + (major ? 0 : .35) + Math.log(r / .35) / Math.tan(pitch);
        const spread = (.16 + .24 * r / radius) * (major ? 1 : 1.5);
        const a = Math.cos(theta) * r + gauss() * spread, c = Math.sin(theta) * r + gauss() * spread;
        place(a, c, gauss() * .05, (major ? .62 : .44) + .3 * (1 - r / radius));
      }
      for (let k = 0; k < 6000; k++) {
        const r = 1.4 * random() ** 1.35, a = random() * tau, e = gauss();
        place(Math.cos(a) * r, Math.sin(a) * r, e * .10 * (1 - r / 1.4), 1);
      }
      for (let k = 0; k < 3000; k++) {
        const r = radius * Math.sqrt(random()) * 1.05, a = random() * tau;
        place(Math.cos(a) * r, Math.sin(a) * r, gauss() * .12, .26);
      }
      // Measured orbit rings, like the crest lines of the pit benches.
      for (let k = 0; k < 3500; k++) {
        const ring = 1 + Math.floor(random() * 5), a = random() * tau;
        if (Math.floor(a / tau * 180) % 3 === 0) { k--; continue; }
        const r = radius * ring / 5 * 1.08;
        place(Math.cos(a) * r, Math.sin(a) * r, 0, .30);
      }
      // Star field behind.
      for (let k = 0; k < 3000; k++)
        b.push((random() * 2 - 1) * 10, -.6 + random() * 5.6, -9 - random() * 4, .18 + .5 * random() ** 6);
      // Planet limb: latitude scan lines curving away under the flower.
      const planet = 34;
      for (let k = 0; k < 8500; k++) {
        const row = Math.floor(random() * 46);
        const z = 1.2 - row * .27 - (random() - .5) * .01;
        const x = (random() * 2 - 1) * 9.4;
        const y = ground - (x * x + (z + 2) * (z + 2)) / (2 * planet);
        b.push(x, y, z, .2 + .24 * (row % 5 === 0));
      }
      return b;
    }

    const worlds = [woodland(), classical(), city(), mine(), galaxy()];
    return worlds.map(b => {
      const n = b.tone.length;
      const order = [];
      for (let i = 0; i < count; i++) order.push(i < n ? i : Math.floor(random() * n));
      // Space-filling order keeps neighbouring regions paired between scenes.
      const keyed = order.map(i => [regionalKey(b.xyz[i * 3], b.xyz[i * 3 + 1], b.xyz[i * 3 + 2]), i]);
      keyed.sort((a, c) => a[0] - c[0]);
      const position = new Float32Array(count * 3);
      const tone = new Float32Array(count);
      keyed.forEach(([, i], k) => {
        position[k * 3] = b.xyz[i * 3];
        position[k * 3 + 1] = b.xyz[i * 3 + 1];
        position[k * 3 + 2] = b.xyz[i * 3 + 2];
        tone[k] = b.tone[i];
      });
      return {position, tone};
    });
  }

  const mix = (a, b, t) => a + (b - a) * t;

  function regionalKey(x, y, z) {
    const axis = (value, min, max) => Math.max(0, Math.min(63, Math.floor((value - min) / (max - min) * 64)));
    const quantized = [axis(x, -9.5, 9.5), axis(y, -3.9, 4.6), axis(z, -13, 1.5)];
    let key = 0;
    for (let bit = 0; bit < 6; bit++) {
      key |= ((quantized[0] >> bit) & 1) << (bit * 3 + 2);
      key |= ((quantized[1] >> bit) & 1) << (bit * 3 + 1);
      key |= ((quantized[2] >> bit) & 1) << (bit * 3);
    }
    return key;
  }

  return {make};
})();
