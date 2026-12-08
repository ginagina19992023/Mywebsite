'use strict';

const BotanicalFlower = (() => {
  const cycle = 8;
  const bloomPhase = 3.72;
  const tau = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, value) {
    const t = Math.max(0, Math.min(1, (value - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  const bytes = atob(lilySurface);
  const buffer = Uint8Array.from(bytes, character => character.charCodeAt(0));
  const mesh = new DataView(buffer.buffer);
  const surfaceCount = buffer.length / 10;
  const seeds = 740;
  const total = surfaceCount + seeds;
  const baseY = -1.35;
  const throatY = .34;
  const throatZ = .11;
  const axes = new Float32Array(total * 3);
  const normals = new Float32Array(total * 3);
  const seedShape = new Float32Array(total * 3);
  const parts = new Uint8Array(total);
  const petals = new Uint8Array(total);
  const grains = new Float32Array(total);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < total; i++) {
    const angle = i * goldenAngle;
    const y = (i % seeds) / (seeds - 1) * 2 - 1;
    const radius = Math.sqrt(1 - y * y);
    const point = i * 3;
    seedShape[point] = Math.cos(angle) * radius * .095;
    seedShape[point + 1] = y * .070 + seedShape[point] * .43;
    seedShape[point + 2] = Math.sin(angle) * radius * .028;
    grains[i] = Math.sin(angle) * .5 + .5;
    if (i < surfaceCount) {
      const record = i * 10;
      for (let axis = 0; axis < 3; axis++) {
        axes[point + axis] = mesh.getInt16(record + axis * 2, true) / 12000;
        normals[point + axis] = mesh.getInt8(record + 6 + axis) / 127;
      }
      parts[i] = mesh.getUint8(record + 9);
      if (parts[i] === 2) {
        const ray = Math.atan2((axes[point+1]-throatY)*.76-(axes[point+2]-throatZ)*.62,axes[point]);
        petals[i] = Math.floor(((ray+.40+Math.PI*2)%(Math.PI*2))/(Math.PI/3));
      }
    } else {
      for (let axis = 0; axis < 3; axis++) axes[point + axis] = seedShape[point + axis];
      axes[point + 1] += baseY;
      parts[i] = 4;
    }
  }

  const daylight = [
    [44, 67, 71], [53, 78, 74], [66, 66, 89],
    [93, 72, 62], [74, 64, 61], [110, 87, 112], [134, 104, 87]
  ];
  const night = [
    [153, 207, 204], [155, 193, 179], [194, 211, 235],
    [231, 205, 173], [219, 190, 164], [208, 184, 218], [220, 166, 128]
  ];
  const opacity = [.085, .14, .22, .31, .43, .59, .76, .88];
  const inkStyles = palette => palette.flatMap(([r, g, b]) => opacity.map(a => `rgba(${r},${g},${b},${a})`));
  const lightInks = inkStyles(daylight);
  const darkInks = inkStyles(night);
  const batches = lightInks.map(() => []);
  const pose = new Float32Array(3);
  let fade = 1;
  const projected = new Float32Array(3);
  const landmarks = [
    [0, -.98, .02], [-.34, -.36, .19], [.75, .70, .05],
    [0, .82, .55], [0, baseY, 0]
  ].map(([x, y, z], part) => {
    let nearest = part === 4 ? surfaceCount : 0;
    let best = Infinity;
    for (let i = 0; i < total; i++) {
      if (parts[i] !== part) continue;
      const point = i * 3;
      const distance = (axes[point] - x) ** 2 + (axes[point + 1] - y) ** 2 + (axes[point + 2] - z) ** 2;
      if (distance < best) { best = distance; nearest = i; }
    }
    return nearest;
  });

  function stages(phase) {
    return {
      phase,
      grow: smooth(.86, 2.51, phase),
      bud: smooth(1.97, 2.29, phase),
      open: smooth(2.28, 3.68, phase),
      wilt: smooth(4.43, 5.68, phase),
      gather: smooth(5.93, 6.64, phase),
      stemGather: smooth(6.09, 6.55, phase),
      fall: smooth(6.66, 7.62, phase),
      bow: smooth(4.55, 6.05, phase),
      decay: smooth(6.02, 6.95, phase),
      radicle: smooth(.10, .77, phase),
      shoot: smooth(.42, 1.43, phase),
      shell: 1 - smooth(.45, 1.26, phase),
      petals: [0,.32,.16,.48,.23,.39].map((delay,part) => {
        const direction=part*Math.PI/3-.14;
        const wilt=smooth(4.40+delay*.66,5.34+delay*.56,phase);
        const release=smooth(5.16+delay,6.05+delay*.39,phase);
        const land=smooth(5.30+delay*.9,6.25+delay*.5,phase);
        const angle = release * (part%2 ? -.82 : .63);
        return {wilt,release,land, x:Math.cos(direction),z:Math.sin(direction),rollX:Math.cos(angle),rollY:Math.sin(angle)};
      })
    };
  }

  function seedFocus(phase) {
    return 1 - smooth(.84, 2.26, phase) + smooth(7.03, 7.83, phase);
  }

  function position(i, stage) {
    const point = i * 3;
    const part = parts[i];
    let x = axes[point];
    let y = axes[point + 1];
    let z = axes[point + 2];
    if (part === 2 && stage.open < 1) {
      const radius = Math.hypot(x, z - throatZ);
      const angle = Math.atan2(z - throatZ, x);
      const tip = Math.min(1, Math.max(0, (radius + .17 * (y - throatY)) / 1.05));
      const budRadius = .026 + .153 * Math.sin(Math.PI * (.12 + tip * .87));
      const budAngle = angle - .26 * tip;
      x = mix(Math.cos(budAngle) * budRadius, x, stage.open);
      y = mix(throatY - .07 + tip * .56, y, stage.open);
      z = mix(throatZ + Math.sin(budAngle) * budRadius, z, stage.open);
    }
    if (part === 2 && stage.wilt > 0) {
      const petal = stage.petals[petals[i]];
      const length = Math.min(1.25, Math.hypot(x,(y-throatY)*.68,z-throatZ));
      const curl = petal.wilt*length*length;
      y -= .35*curl;
      x *= 1-.11*curl;
      z += .085*curl;
      const drop=petal.release;
      const foldX = petal.x*.26, foldY=throatY+.20;
      const px=x-foldX, py=y-foldY;
      x=foldX+px*petal.rollX-py*petal.rollY + drop*(petal.x*.30+.05);
      y=foldY+px*petal.rollY+py*petal.rollX - drop*.18;
      z+=drop*(petal.z*.28);
      if (petal.land > 0) {
        // The released petal drifts down in a flutter and settles flat on the soil.
        const t = petal.land, flutter = Math.sin(t * Math.PI);
        const rest = baseY + .012 + (grains[i] - .5) * .018;
        const cx = petal.x * (.55 + .25 * grains[i]), cz = petal.z * (.42 + .2 * grains[i]) + .12;
        x = mix(x, cx + (x - foldX) * .55, t) + Math.sin(t * 7 + petals[i]) * flutter * .09;
        z = mix(z, cz + (z - throatZ) * .45, t) + Math.cos(t * 6 + petals[i] * 2) * flutter * .06;
        y = mix(y, rest + (y - foldY) * .04, t * t * (3 - 2 * t));
      }
    } else if (part === 3) {
      y -= stage.wilt*.10;
      x *= 1-.20*stage.wilt;
    } else if (part === 1) {
      y -= stage.wilt * Math.hypot(x, z) * .42;
      x *= 1 - .18 * stage.wilt;
      const unfolding = .25 + .75 * smooth(.91, 2.14, stage.phase - (y - baseY) * .37);
      x *= unfolding;
      z *= unfolding;
    }
    if (part !== 4) {
      y = baseY + (y - baseY) * (.71 + .29 * stage.grow);
      x += .10 * (1 - stage.grow) * Math.sin((y - baseY) * 2.5);
      if (stage.breeze > .001) {
        const height = Math.max(0, (y - baseY) / 2.72);
        const leafLift = part === 1 ? Math.min(1, Math.hypot(x, z) / .56) : 0;
        const tip = part === 2 ? Math.min(1, Math.hypot(x, z - throatZ)) : 0;
        const bend = height * height * stage.breeze;
        x += bend * (stage.sway * .060 + stage.gust * .024);
        z += bend * (stage.crosswind * .048);
        if (leafLift || tip) {
          const flutter = Math.sin(stage.breezeTime * 2.5 + y * 5.4 + x * 2.8 + z * 4) * stage.breeze;
          y += flutter * (leafLift * .029 + tip * .011);
          z += flutter * (leafLift * .022 + tip * .009);
        }
      }
    }
    fade = 1;
    if (part === 2 && stage.breathe) {
      const tip = Math.min(1, Math.hypot(x, z - throatZ));
      const swell = 1 + stage.breathe * tip;
      x *= swell;
      z = throatZ + (z - throatZ) * swell;
      y += stage.breathe * tip * .25;
    }
    // The flower head bows from the upper stem as it ages.
    if (part !== 4 && stage.bow > 0 && !(part === 2 && stage.petals[petals[i]].land > .02)) {
      const bend = stage.bow * .62 * smooth(-.55, .45, y);
      const py = y + .45, c = Math.cos(bend), s = Math.sin(bend);
      const ny = py * c - z * s, nz = py * s + z * c;
      y = ny - .45;
      z = nz;
      x += stage.bow * .05 * smooth(-.2, .6, y);
    }
    // Stem and leaves dry out and crumble into the soil, top first.
    if (part < 2 && stage.decay > 0) {
      const height = Math.max(0, Math.min(1, (y - baseY) / 2.2));
      const local = smooth(.05 + (1 - height) * .45 + grains[i] * .2, .45 + (1 - height) * .45 + grains[i] * .2, stage.decay);
      if (local > 0) {
        const drift = sampleGrain(i, 31) - .5, side = sampleGrain(i, 77) - .5;
        x += drift * .55 * local + Math.sin(local * 5 + i) * .03 * local;
        z += side * .45 * local;
        y = mix(y, baseY - .015 - sampleGrain(i, 5) * .03, local ** 1.6);
        fade = 1 - smooth(.55, 1, local);
      }
    }
    const seedY = mix(.18,baseY,stage.fall);
    const seedTargetY = stage.phase > 5.6 ? seedY : baseY;
    const split = part === 4 ? stage.radicle * stage.shell * .035 * Math.sign(seedShape[point]) : 0;
    // Only the heart contracts into the new seed; petals and stem return to the soil.
    const gather = part === 3 || part === 4 ? stage.gather : 0;
    const swirl = part === 3 ? Math.sin(gather * Math.PI) * (.035 + grains[i] * .05) : 0;
    const seedZ = part === 3 || (part === 4 && stage.phase > 5.6) ? stage.bow * .16 * (1 - stage.fall) : 0;
    pose[0] = mix(x, seedShape[point], gather) + split + swirl * Math.sin(i * goldenAngle + gather * 4);
    pose[1] = mix(y, seedTargetY + seedShape[point + 1], gather);
    pose[2] = mix(z, seedShape[point + 2] + seedZ, gather) + swirl * Math.cos(i * goldenAngle + gather * 4);
  }

  function sampleGrain(i, salt) {
    const bits = Math.imul(i ^ salt, 1597334677);
    return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
  }

  function juvenile(ctx, stage, view, dark) {
    const soil = (.38 + .62 * seedFocus(stage.phase)) * (1 - view.flat);
    if (soil < .005) return;
    ctx.fillStyle = dark ? '#b49c88' : '#857361';
    ctx.globalAlpha = soil * .30;
    for (let i = 0; i < 3800; i++) {
      const angle = i * goldenAngle;
      const radius = Math.sqrt(sampleGrain(i, 756));
      const x = Math.cos(angle) * radius * .77;
      const z = Math.sin(angle) * radius * .49;
      const y = baseY - .065 - sampleGrain(i, 67) ** 3 * .21 + .032 * Math.sin(x * 14 + z * 10);
      project(x, y, z, view);
      ctx.fillRect(projected[0], projected[1], .8, .8);
    }
    const rootOpacity = smooth(.10, .42, stage.phase) * (1 - smooth(5.64, 6.38, stage.phase)) * (1 - view.flat);
    ctx.fillStyle = dark ? '#dfcbb4' : '#826b54';
    for (let i = 0; i < 4400 && rootOpacity > .006; i++) {
      const branch = i % 10;
      const t = sampleGrain(i, 141);
      const reach = branch < 2 ? stage.radicle : smooth(.28 + branch * .055, .66 + branch * .122, stage.phase);
      if (t >= reach) continue;
      const lateral = branch >= 2;
      const hair = branch >= 7;
      const joint = hair ? .28 + (branch - 7) * .14 : .13 + (branch - 2) * .12;
      const taper = (1 - t) ** 1.35 * (hair ? .004 : lateral ? .009 : .020);
      const offset = i * goldenAngle;
      const down = lateral ? joint + t * (hair ? .24 : .24 + branch * .023) : t;
      const lean = lateral ? Math.sin(branch * 2.7) * t ** .74 * (hair ? .17 : .22 + .15 * stage.grow) : 0;
      const curl = Math.sin(t * (5 + branch * .43)) * (hair ? .019 : .039) * t;
      const x = .014 + Math.sin(down * 4.5) * down * .095 + lean + curl + Math.cos(offset) * taper;
      const y = baseY + .013 - down * (.41 + .18 * stage.grow);
      const z = Math.sin(offset) * taper + .085 * down * down + (lateral ? (branch % 5 - 2) * t * .07 : 0);
      project(x, y, z, view);
      const diameter = (hair ? .63 : .87) - t * .26;
      ctx.globalAlpha = rootOpacity * (hair ? .43 : .72) * (1 - .53 * t);
      ctx.fillRect(projected[0], projected[1], diameter, diameter);
    }
    ctx.fillStyle = dark ? '#a9cfad' : '#53775b';
    ctx.globalAlpha = (1 - smooth(1.45, 1.98, stage.phase)) * .70;
    for (let i = 0; i < 2900 && ctx.globalAlpha > .006; i++) {
      const t = sampleGrain(i, 515);
      if (t >= stage.shoot) continue;
      const transverse = sampleGrain(i, 222) * 2 - 1;
      const open = smooth(.28, .95, stage.shoot);
      const bend = Math.sin(t * Math.PI * .83) * (.25 - .08 * open);
      const blade = Math.sin(t * Math.PI) * (.012 + .052 * open);
      const x = -bend + transverse * blade;
      const y = baseY - .005 + t * (.51 + .36 * open) - t ** 4 * (.17 - .12 * open);
      const z = .16 * t * t + Math.abs(transverse) * .026 * Math.sin(t * Math.PI);
      project(x, y, z, view);
      ctx.fillRect(projected[0], projected[1], .83, .83);
    }
    ctx.globalAlpha = 1;
  }

  function project(x, y, z, view) {
    const right = x * view.cos + z * view.sin;
    const back = z * view.cos - x * view.sin;
    const height = y * view.pitchCos + back * view.pitchSin + back * view.flat * .30;
    const depth = (back * view.pitchCos - y * view.pitchSin) * (1 - view.flat);
    const perspective = 5.7 / (5.7 + depth);
    projected[0] = view.x + right * view.scale * perspective;
    projected[1] = view.y - height * view.scale * perspective;
    projected[2] = depth;
    return perspective;
  }

  function viewFor(frame) {
    const flat = frame.flat ?? 0;
    const yaw = mix(frame.yaw, Math.PI + .19, flat);
    const tilt = .36 * (1 - flat);
    return {
      flat, x: frame.x, y: frame.y, scale: frame.scale,
      cos: Math.cos(yaw), sin: Math.sin(yaw), pitchCos: Math.cos(tilt), pitchSin: Math.sin(tilt)
    };
  }

  function paint(ctx, frame) {
    const view = viewFor(frame);
    const phase = mix(frame.phase, bloomPhase, view.flat);
    const stage = stages(phase);
    stage.breeze = (frame.breeze || 0) * (1 - view.flat);
    stage.breezeTime = frame.breezeTime || 0;
    stage.sway = Math.sin(stage.breezeTime * 1.02);
    stage.crosswind = Math.sin(stage.breezeTime * .71 + .88);
    stage.gust = Math.sin(stage.breezeTime * 1.83 + .44);
    stage.breathe = stage.breeze * .022 * Math.sin(stage.breezeTime * 1.25);
    const petalFade = 1 - smooth(6.45, 7.05, phase);
    const heartFade = 1 - smooth(6.32, 6.62, phase);
    const heartEmergence = smooth(.34, .86, stage.open);
    const shellEmergence = Math.max(stage.shell, smooth(6.20, 6.59, phase));
    const step = frame.step ?? 1;
    const inks = frame.dark ? darkInks : lightInks;
    const particleScale = Math.min(1.12, Math.max(.56, frame.scale / 205 + .15));
    juvenile(ctx, stage, view, frame.dark);
    for (const batch of batches) batch.length = 0;
    for (let i = 0; i < total; i += step) {
      const part = parts[i];
      const point = i * 3;
      const growthHeight = (axes[point + 1] - baseY) / 1.96;
      let emergence = shellEmergence;
      if (part === 0) emergence = smooth(.04 + growthHeight * .83, .20 + growthHeight * .83, stage.grow);
      if (part === 1) emergence = smooth(.94 + growthHeight * 1.04, 1.27 + growthHeight * 1.04, phase);
      if (part === 2) emergence = stage.bud;
      if (part === 3) emergence = heartEmergence;
      const visibility = part === 4 ? emergence : emergence * (part < 2 ? 1 : part === 2 ? petalFade : heartFade);
      if (visibility < .012 || (visibility < .9 && grains[i] > visibility + .075)) continue;
      if (part === 2 && stage.open < .8 && grains[i] > .33 + stage.open) continue;
      position(i, stage);
      if (fade < .99 && grains[i] > fade) continue;
      const drift = part === 2 && i % 23 === 0 ? smooth(.65, 1, stage.open) * (1 - stage.gather) * (1 - view.flat) : 0;
      const x = pose[0] + drift * pose[0] * (.06 + .18 * grains[i]);
      const y = pose[1] + drift * (grains[i] - .43) * .44;
      const z = pose[2] + drift * (grains[i] - .51) * .55;
      const perspective = project(x, y, z, view);
      const facing = -(normals[point + 2] * view.cos - normals[point] * view.sin);
      const light = Math.max(0, normals[point] * -.42 + normals[point + 1] * .78 + normals[point + 2] * .30);
      const front = smooth(-.7, .75, -projected[2]);
      let strength = .25 + .41 * front + .18 * Math.abs(facing) - .17 * light + .16 * grains[i];
      if (part === 4) strength = .43 + .28 * grains[i];
      if (drift > .1) strength *= .29;
      const color = part === 2 && grains[i] < stage.wilt*.88 ? 6 :
        part < 2 && grains[i] < stage.wilt * .55 + stage.decay * .5 ? 6 :
        part === 2 && (drift > .1 || light > .49) ? 5 : part;
      const shade = Math.min(7, Math.max(0, Math.floor(strength * visibility * 8)));
      const size = particleScale * perspective * (drift > .1 ? .62 : .64 + grains[i] * .61);
      batches[color * opacity.length + shade].push(projected[0], projected[1], size);
    }
    for (let index = 0; index < batches.length; index++) {
      const batch = batches[index];
      if (!batch.length) continue;
      ctx.fillStyle = inks[index];
      for (let i = 0; i < batch.length; i += 3) {
        ctx.fillRect(batch[i], batch[i + 1], batch[i + 2], batch[i + 2]);
      }
    }
    return landmarks.map((i, part) => {
      position(i, stage);
      project(...pose, view);
      return {
        x: projected[0], y: projected[1],
        visible: part === 4 ? stage.shell > .45 || phase > 6.4 : stage.grow > .38 && phase < 6.1 && (part < 2 || stage.open > .31) && (part !== 2 || phase < 5.3)
      };
    });
  }

  return {paint, cycle, bloomPhase, mix, smooth, seedFocus};
})();
