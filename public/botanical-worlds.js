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
      const xyz = [], tone = [], spark = [];
      // spark marks stars that twinkle (galaxy only).
      const push = (x, y, z, t, s = 0) => { xyz.push(x, y, z); tone.push(t); spark.push(s); };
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
      return {xyz, tone, spark, push, model};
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

    // Iceland before the trees: treeless tundra with hummocks, turf houses (torfbæir) whose white
    // timber gables face out, and turf walls. The Seiglu point-cloud scheme, kept small in the distance.
    const tundra = (x, z) => ground + .1 * Math.sin(x * .4 + z * .3) + .06 * Math.cos(z * .7 - x * .25) +
      .04 * Math.max(0, -z - 4) ** 1.3 + .018 * Math.sin(x * 9.1) * Math.sin(z * 8.3);

    function turfHouse(b, n, {x, z, w, d, h, rotate = 0}) {
      const c = Math.cos(rotate), s = Math.sin(rotate), y0 = tundra(x, z) - .02;
      const half = w / 2 * 1.15, eave = h * .38;
      // u across, v up, q along the ridge (front gable at q = +d/2, facing the viewer when rotate = 0).
      const put = (u, v, q, t) => b.push(x + u * c + q * s, y0 + v, z - u * s + q * c, t);
      const roofAt = u => h - (h - eave) * Math.min(1, Math.abs(u) / half);
      for (let k = 0; k < n; k++) {
        const r = random();
        if (r < .42) {
          // Turf roof in scan rows along the ridge, grass tufts lifting a few points.
          const side = random() < .5 ? -1 : 1, t = random();
          const q = (Math.round((random() - .5) * 16) / 16) * d + (random() - .5) * .01;
          put(side * t * half, h - (h - eave) * t + random() ** 6 * .05, q, .36 + .28 * random() ** 3);
        } else if (r < .62) {
          // Thick turf side walls slumping outward to the ground.
          const side = random() < .5 ? -1 : 1, t = random();
          put(side * (half + t * w * .28), eave * (1 - t) ** 1.2, (random() - .5) * d, .3 + .12 * random());
        } else if (r < .68) {
          // Back mound.
          const t = random(), u = (random() * 2 - 1) * half;
          put(u, roofAt(u) * (1 - t), -d / 2 - t * .3, .3);
        } else {
          // Front gable: white vertical planks, a dark door with a lit frame, one small window.
          const plank = random() < .55;
          let u = (random() * 2 - 1) * half * .86;
          if (plank) u = Math.round(u / (w / 14)) * (w / 14);
          const v = random() * roofAt(u);
          const door = Math.abs(u) < w * .12 && v < h * .46;
          const frame = door && (Math.abs(u) > w * .1 || v > h * .43);
          if (door && !frame) { k--; continue; }
          const win = Math.abs(u - w * .27) < w * .07 && Math.abs(v - h * .5) < h * .07;
          put(u, v, d / 2, frame ? 1 : win ? .9 : plank ? .72 : .6);
        }
      }
    }

    function turfstead() {
      const b = builder();
      scanTerrain(b, 13000, tundra, {rows: 60});
      b.model('mountains', 7000, {x: -.6, y: -1.25, z: -12.4, height: 3.2, stretch: 1.15, squash: .85});
      // The farm row: gables side by side, as at Glaumbær.
      [[-2.6, 1.05, 1.25], [-1.42, .95, 1.1], [-.34, 1.05, 1.3], [.78, .9, 1.05]].forEach(([x, w, h]) =>
        turfHouse(b, 2600, {x, z: -5.6, w, d: 1.9, h, rotate: .12}));
      // Scattered single houses further out, and a small one near.
      turfHouse(b, 1900, {x: 4.6, z: -8.2, w: 1, d: 1.6, h: 1.05, rotate: -.5});
      turfHouse(b, 1700, {x: -6.2, z: -9.4, w: .9, d: 1.5, h: .95, rotate: .6});
      turfHouse(b, 1600, {x: 5.8, z: -3.4, w: .8, d: 1.2, h: .8, rotate: -.9});
      // A low turf wall curving round the home field.
      for (let k = 0; k < 2200; k++) {
        const t = random(), x = -7.5 + t * 13.5, z = -3.1 - 1.4 * Math.sin(t * Math.PI) - .6 * t;
        b.push(x, tundra(x, z) + random() * .16, z + (random() - .5) * .08, .4);
      }
      return b;
    }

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

    // Galaxy laid flat in the pit's exact footprint: the same rim, the same benched depth (read as a
    // gravity well), the haul road's spiral becoming the arms and the bench crests becoming orbit rings.
    function galaxy() {
      const b = builder();
      const step = 1 / (pit.benches + 1.4), reach = pit.benches * step;
      const well = r => ground - pit.depth * cloudSmooth(Math.max(0, Math.min(1, (1 - r) / reach)));
      const place = (r, a, lift, t, s = 0) => {
        const R = r * rim(a);
        b.push(pit.x + Math.cos(a) * R * pit.rx, well(r) + lift, pit.z + Math.sin(a) * R * pit.rz, t, s);
      };
      const gauss = () => (random() + random() + random() - 1.5) * .82;
      const pitch = .42;
      for (let k = 0; k < 24500; k++) {
        const arm = k % 4, major = arm < 2;
        const r = .06 + .94 * random() ** (major ? .8 : .95);
        const theta = 3.9 + arm * Math.PI / 2 + (major ? 0 : .4) - Math.log(r / .05) / Math.tan(pitch);
        const spread = (.018 + .05 * r) * (major ? 1 : 1.5);
        const a = theta + gauss() * spread / r, rr = Math.max(.02, r + gauss() * spread);
        const spark = random() < .03 ? 1 : 0;
        place(rr, a, gauss() * .03, (major ? .78 : .58) + .3 * (1 - r) + spark * .3, spark);
      }
      // Core at the floor of the well.
      for (let k = 0; k < 6000; k++) {
        const r = .16 * random() ** 1.4, a = random() * tau;
        place(r, a, Math.abs(gauss()) * .32 * (1 - r / .16), 1);
      }
      // Diffuse disk stars.
      for (let k = 0; k < 2500; k++) place(Math.sqrt(random()), random() * tau, gauss() * .04, .32);
      // Orbit rings on the old bench crests, dashed like survey lines.
      for (let k = 0; k < 3800; k++) {
        const bench = Math.floor(random() * pit.benches), a = random() * tau;
        if (Math.floor(a / tau * 160) % 3 === 0) { k--; continue; }
        if (bench % 2) { k--; continue; }
        place(1 - bench * step, a, 0, .34);
      }
      // Outer halo where the pit rim met the ground.
      for (let k = 0; k < 2200; k++) {
        const a = random() * tau, r = rim(a) * (1.03 + random() * .55);
        const x = pit.x + Math.cos(a) * r * pit.rx, z = pit.z + Math.sin(a) * r * pit.rz;
        if (z > 1.3 || Math.abs(x) > 9.4) { k--; continue; }
        b.push(x, ground + gauss() * .05, z, .14 + .3 * random() ** 4);
      }
      // Star field above.
      for (let k = 0; k < 2800; k++) {
        const spark = random() < .12 ? 1 : 0;
        b.push((random() * 2 - 1) * 10, -.6 + random() * 5.6, -9 - random() * 4, .2 + .5 * random() ** 6 + spark * .35, spark);
      }
      return b;
    }

    const worlds = [turfstead(), woodland(), classical(), city(), galaxy(), mine()];
    return worlds.map(b => {
      const n = b.tone.length;
      const order = [];
      for (let i = 0; i < count; i++) order.push(i < n ? i : Math.floor(random() * n));
      // Space-filling order keeps neighbouring regions paired between scenes.
      const keyed = order.map(i => [regionalKey(b.xyz[i * 3], b.xyz[i * 3 + 1], b.xyz[i * 3 + 2]), i]);
      keyed.sort((a, c) => a[0] - c[0]);
      const position = new Float32Array(count * 3);
      const tone = new Float32Array(count);
      const spark = new Float32Array(count);
      keyed.forEach(([, i], k) => {
        position[k * 3] = b.xyz[i * 3];
        position[k * 3 + 1] = b.xyz[i * 3 + 1];
        position[k * 3 + 2] = b.xyz[i * 3 + 2];
        tone[k] = b.tone[i];
        spark[k] = b.spark[i];
      });
      return {position, tone, spark};
    });
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const cloudSmooth = t => t * t * (3 - 2 * t);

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
