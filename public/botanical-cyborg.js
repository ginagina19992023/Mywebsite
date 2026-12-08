'use strict';

// A female android (Mint "Female Humanoid Robot", CC0) seen from below. Her right arm is skinned to
// shoulder, elbow and wrist joints of the same mesh, so arm and hand stay one surface.
const BotanicalCyborg = (() => {
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const HALF = .955;                     // model units -> raw mesh units (largest half extent)
  const S = [-.212, .552, -.062];        // right shoulder, elbow, wrist and fingertip in raw units
  const E = [-.284, .268, -.072];
  const W = [-.352, .035, -.006];
  const T = [-.360, -.135, .010];
  let rig;

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => scale(a, 1 / (Math.hypot(...a) || 1));
  function segment(p, a, b) {
    const ab = sub(b, a);
    const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / dot(ab, ab)));
    return [Math.hypot(...sub(p, add(a, scale(ab, t)))), t];
  }
  // Rodrigues rotation as a 3x3 matrix.
  function rotation(axis, angle) {
    const [x, y, z] = norm(axis), c = Math.cos(angle), s = Math.sin(angle), k = 1 - c;
    return [c + x * x * k, x * y * k - z * s, x * z * k + y * s,
      y * x * k + z * s, c + y * y * k, y * z * k - x * s,
      z * x * k - y * s, z * y * k + x * s, c + z * z * k];
  }
  const apply = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];

  const edgeTable = [[-.1, .205], [.08, .205], [.12, .196], [.16, .185], [.20, .158], [.24, .155], [.28, .133], [.32, .109], [.36, .119], [.40, .134], [.44, .15]];
  function torsoEdge(y) {
    for (let i = 1; i < edgeTable.length; i++) if (y <= edgeTable[i][0]) {
      const [y0, e0] = edgeTable[i - 1], [y1, e1] = edgeTable[i];
      return mix(e0, e1, Math.max(0, (y - y0) / (y1 - y0)));
    }
    return .15;
  }
  function build() {
    const body = PointModels.get('robot');
    const keep = [];
    for (let i = 0; i < body.count; i++) {
      const p = [body.position[i * 3] * HALF, body.position[i * 3 + 1] * HALF, body.position[i * 3 + 2] * HALF];
      let upper = 0, fore = 0, palm = 0;
      if (p[0] < -.16) {
        const [du] = segment(p, S, E), [df] = segment(p, E, W), [dh, th] = segment(p, W, T);
        // Below the armpit the arm and torso are separated by a measured gap; above it weights blend.
        const sharp = d => Math.exp(-((d / .03) ** 2)) ** 3;
        let wt, wu = sharp(du), wf = sharp(df), wh = sharp(dh);
        if (p[1] < .42) {
          if (-p[0] < torsoEdge(p[1]) + .016) { wt = 1; wu = wf = wh = 0; }
          else { wt = 0; if (wu + wf + wh < 1e-6) { const m = Math.min(du, df, dh); wu = +(du === m); wf = +(df === m); wh = +(dh === m); } }
        } else {
          wt = Math.exp(-((Math.max(0, -p[0] - .172) / .022) ** 2)) ** 3;
        }
        const sum = wt + wu + wf + wh || 1;
        upper = wu / sum;
        fore = wf / sum;
        palm = wh / sum;
      }
      keep.push([p, body.shade[i], body.crease[i], upper, fore, palm]);
    }
    const n = keep.length;
    const base = new Float32Array(n * 3), shade = new Float32Array(n), weights = new Float32Array(n * 3);
    keep.forEach(([p, s, c, u, f, h], i) => {
      base.set(p, i * 3);
      shade[i] = .36 + .48 * s + (c ? .12 : 0);
      weights[i * 3] = u;
      weights[i * 3 + 1] = f;
      weights[i * 3 + 2] = h;
    });
    const scatter = new Float32Array(n * 4);
    let seed = 91;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < n; i++) {
      const a = random() * Math.PI * 2, u = random() * 2 - 1, r = .35 + random() * .9;
      scatter[i * 4] = Math.cos(a) * Math.sqrt(1 - u * u) * r;
      scatter[i * 4 + 1] = u * r * .7 + .2;
      scatter[i * 4 + 2] = Math.sin(a) * Math.sqrt(1 - u * u) * r;
      scatter[i * 4 + 3] = random();
    }
    rig = {n, base, shade, weights, scatter,
      buckets: Array.from({length: 14}, () => [])};
    return rig;
  }

  // Timeline inside the city era of the shared drag cycle.
  function timing(phase) {
    const presence = smooth(3.70, 4.22, phase) * (1 - smooth(5.30, 5.78, phase));
    const reach = smooth(4.02, 5.20, phase);
    return {presence, reach, assemble: smooth(3.70, 4.22, phase), dissolve: smooth(5.30, 5.78, phase)};
  }

  function paint(ctx, width, height, {phase, alpha = 1, dark = false, yaw = 0}) {
    const time = timing(phase);
    if (time.presence * alpha < .01) return null;
    rig ||= build();
    const reach = time.reach;
    const ease = reach * reach * (3 - 2 * reach);

    // Two-bone IK: the wrist follows a curve from the hip to in front of the shoulder, elbow solved against a pole.
    const L1 = Math.hypot(...sub(E, S)), L2 = Math.hypot(...sub(W, E));
    const P1 = [-.56, .26, .22], P2 = [-.36, .56, .46];
    const k0 = (1 - ease) ** 2, k1 = 2 * ease * (1 - ease), k2 = ease * ease;
    let goal = [W[0] * k0 + P1[0] * k1 + P2[0] * k2, W[1] * k0 + P1[1] * k1 + P2[1] * k2, W[2] * k0 + P1[2] * k1 + P2[2] * k2];
    let toGoal = sub(goal, S);
    const reachable = Math.min(Math.hypot(...toGoal), L1 + L2 - .004);
    const dir = norm(toGoal);
    goal = add(S, scale(dir, reachable));
    const along = (L1 * L1 - L2 * L2 + reachable * reachable) / (2 * reachable);
    const rise = Math.sqrt(Math.max(0, L1 * L1 - along * along));
    let pole = [-.55, -1, -.25];
    pole = norm(sub(pole, scale(dir, dot(pole, dir))));
    const elbow = add(S, add(scale(dir, along), scale(pole, rise)));
    const wrist = goal;
    const between = (from, to) => {
      const c = cross(from, to), d = Math.max(-1, Math.min(1, dot(from, to)));
      return Math.hypot(...c) < 1e-6 ? rotation([1, 0, 0], 0) : rotation(c, Math.acos(d));
    };
    const swing = between(norm(sub(E, S)), norm(sub(elbow, S)));
    const restFore = norm(sub(W, E));
    const foreDir = norm(sub(wrist, elbow));
    const fore = between(restFore, foreDir);
    const u = norm(add(scale(foreDir, 1 - ease), scale(norm([.12, .80, .58]), ease)));
    let normal = norm([mix(1, .38, ease), mix(0, -.34, ease), mix(0, 1, ease)]);
    normal = norm(sub(normal, scale(u, dot(normal, u))));
    const thumb = cross(u, normal);
    // Her own hand turns rigidly about the wrist: rest frame (fingers down, palm inward) to the reaching frame.
    const u0 = norm(sub(T, W)), n0 = norm(sub([1, 0, 0], scale(u0, u0[0]))), t0 = cross(u0, n0);
    const palmTurn = [0, 1, 2].flatMap(r => [0, 1, 2].map(c => u[r] * u0[c] + normal[r] * n0[c] + thumb[r] * t0[c]));

    // Body sway with the drag, plus a lean into the reach.
    const turn = .04 + Math.sin(yaw) * .07;
    const tc = Math.cos(turn), ts = Math.sin(turn);
    const lean = .05 + .16 * ease, lc = Math.cos(lean), ls = Math.sin(lean);
    // The head lowers and turns towards the flower as the hand comes forward.
    const nod = .14 + .30 * ease, nc = Math.cos(nod), ns = Math.sin(nod);
    const look = .22 * ease, kc = Math.cos(look), ks = Math.sin(look);

    // Low camera looking up at the figure.
    const camera = [.0, -.10, 1.62];
    const pitch = .20, pc = Math.cos(pitch), ps = Math.sin(pitch);
    const focal = Math.min(height * .82, width * .72);
    const cx = width * .5, cy = height * .53;

    const buckets = rig.buckets;
    for (const b of buckets) b.length = 0;
    const assemble = time.assemble, dissolve = time.dissolve;
    let handScreen = null, headScreen = null;

    const emit = (x, y, z, shade, index) => {
      if (y > .70) {
        const k = smooth(.70, .79, y), py = y - .76, pz = z + .02;
        const ny = py * nc - pz * ns + .76, nz = py * ns + pz * nc - .02;
        const hx = x * kc + nz * ks, hz = -x * ks + nz * kc;
        x = mix(x, hx, k); y = mix(y, ny, k); z = mix(z, hz, k);
      }
      // Lean around the hips, turn around the vertical axis.
      const yl = y * lc - z * ls, zl = y * ls + z * lc;
      let wx = x * tc + zl * ts, wy = yl, wz = -x * ts + zl * tc;
      const s = rig.scatter, o = index * 4;
      const local = Math.max(smooth(s[o + 3] * .45, s[o + 3] * .45 + .55, 1 - assemble), smooth(s[o + 3] * .4, s[o + 3] * .4 + .6, dissolve));
      if (local > .002) {
        const k = local * local;
        wx += s[o] * k * 1.4; wy += s[o + 1] * k * 1.1 + k * .25; wz += s[o + 2] * k * 1.2;
      }
      const rx = wx - camera[0], ry = wy - camera[1], d0 = camera[2] - wz;
      const yc = ry * pc - d0 * ps, depth = d0 * pc + ry * ps;
      if (depth < .25) return null;
      const px = cx + focal * rx / depth, py = cy - focal * yc / depth;
      if (px < -2 || px > width + 2 || py < -2 || py > height + 2) return [px, py];
      // Fine scan lines across the figure.
      const scan = (Math.floor(py) % 3 === 0) ? .55 : 1;
      const v = Math.min(13, Math.floor(shade * (1 - local * .8) * scan * 13));
      buckets[v].push(px, py, Math.min(2.6, .55 + .75 / depth));
      return [px, py];
    };

    const b = rig.base, wgt = rig.weights;
    for (let i = 0; i < rig.n; i += width < 650 ? 2 : 1) {
      const p = [b[i * 3], b[i * 3 + 1], b[i * 3 + 2]];
      const wu = wgt[i * 3], wf = wgt[i * 3 + 1], wh = wgt[i * 3 + 2];
      let q = p;
      if (wu + wf + wh > .001) {
        const up = add(S, apply(swing, sub(p, S)));
        const fo = add(elbow, apply(fore, sub(p, E)));
        const ha = add(wrist, apply(palmTurn, sub(p, W)));
        const rest = 1 - wu - wf - wh;
        q = [p[0] * rest + up[0] * wu + fo[0] * wf + ha[0] * wh, p[1] * rest + up[1] * wu + fo[1] * wf + ha[1] * wh,
          p[2] * rest + up[2] * wu + fo[2] * wf + ha[2] * wh];
      }
      emit(q[0], q[1], q[2], rig.shade[i], i);
    }
    const handScale = .14;
    const tip = add(wrist, scale(u, 1.2 * handScale));
    handScreen = emit(tip[0], tip[1], tip[2], 0, 0);
    headScreen = emit(0, .93, .02, 0, 0);

    const ink = dark ? '#d4dde6' : '#39434d';
    ctx.fillStyle = ink;
    const strength = time.presence * alpha;
    for (let v = 0; v < buckets.length; v++) {
      const list = buckets[v];
      if (!list.length) continue;
      ctx.globalAlpha = strength * (.035 + v * .036);
      for (let j = 0; j < list.length; j += 3) ctx.fillRect(list[j], list[j + 1], list[j + 2], list[j + 2]);
    }
    ctx.globalAlpha = 1;
    return {hand: handScreen, head: headScreen, reach, presence: time.presence * alpha, elbow};
  }

  return {paint, timing};
})();
