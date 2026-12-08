'use strict';

const PointCloudWorlds = (() => {
  const tau = Math.PI * 2;

  function make(count = 48000) {
    let seed = 611;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const pick = items => items[Math.floor(random() * items.length)];
    const terrain = (x, z) => -1.55 + .19 * Math.sin(x * .69 + z * .33) + .12 * Math.cos(z * .82);
    const trees = [
      [-3.55, -1.8, 2.44, 1.18], [-5.45, -3.45, 2.65, 1.25],
      [-2.35, -5.25, 2.19, .78], [-6.25, -6.1, 1.92, 1.05],
      [3.24, -2.1, 2.28, 1.04], [4.95, -3.45, 2.98, 1.20],
      [2.55, -5.85, 1.74, .82], [6.55, -5.3, 2.25, 1.19]
    ].map(([x,z,height,width], index) => ({
      x, z, height, width, base: terrain(x,z), lean: (index % 2 ? -.12 : .20),
      branches: Array.from({length:7}, (_, branch) => ({
        angle: branch * 2.399963 + index * .71,
        base: .40 + branch * .055, length: width * (.55 + random() * .56),
        rise: height * (.19 + random() * .18), width: width * (.31 + random() * .22)
      }))
    }));

    function stoneBlock(x, y, z, width, height, depth) {
      const face = Math.floor(random()*5), u = random()-.5, v = random()-.5;
      if (face < 2) return [x+u*width, y+v*height, z+(face ? -1 : 1)*depth*.5];
      if (face < 4) return [x+(face === 2 ? 1 : -1)*width*.5, y+u*height, z+v*depth];
      return [x+u*width, y+height*.5, z+v*depth];
    }

    function woodedPoint(regrowth = false) {
      const mode = random();
      if (mode < (regrowth ? .55 : .26)) {
        const z = -1 - Math.floor(random()*40)*.21 + (random()-.5)*.075;
        const x = (random()-.5)*17.8;
        const edge = Math.abs(x + .52*Math.sin(z*.63));
        const y = terrain(x,z) + (edge > 1.16 ? .16*Math.sin(x*.48)*Math.cos(z*.45) : -.16);
        return [x,y,z];
      }
      const tree = pick(trees);
      const growth = regrowth ? .27 + .38 * (tree.width-.75) : 1;
      const angle = random()*tau, t = random(), height = tree.height*growth;
      const trunkBase = tree.base;
      if (mode < (regrowth ? .65 : .37)) {
        const radius = (.11*(1-t)**.83+.015)*growth;
        return [
          tree.x + tree.lean*t*t + radius*Math.cos(angle),
          trunkBase+t*height,
          tree.z + .13*Math.sin(t*3.2)*t + radius*Math.sin(angle)
        ];
      }
      const b = pick(tree.branches);
      const ax = Math.cos(b.angle), az = Math.sin(b.angle);
      const reach = b.length*growth;
      const forkY = trunkBase + b.base*height;
      const rise = b.rise*growth;
      if (mode < (regrowth ? .72 : .50)) {
        const bark = growth*(.063*(1-t)**.77+.013);
        const offset = t**.92 * reach;
        return [
          tree.x + ax*offset + az*Math.cos(angle)*bark + tree.lean*b.base,
          forkY + rise*t**.72 + Math.sin(angle)*bark,
          tree.z + az*offset - ax*Math.cos(angle)*bark
        ];
      }
      const lobe = Math.floor(random()*5);
      const lon = random()*tau, u = random()*2-1;
      const shell = (.57 + .43 * random()**.3) * (.91 + .14*Math.sin(lon*5 + u*7 + lobe));
      const span = b.width*growth*(.61 + .17*(lobe%3));
      const radius = Math.sqrt(1-u*u) * shell * span;
      const branchOffset = reach*(.66 + lobe*.10);
      return [
        tree.x+ax*branchOffset+az*(lobe-2)*span*.22+Math.cos(lon)*radius,
        forkY+rise*(.82+lobe*.14)+u*span*.94,
        tree.z+az*branchOffset-ax*(lobe-2)*span*.22+Math.sin(lon)*radius
      ];
    }

    function templePoint() {
      const mode = random();
      if (mode < .47) {
        const column = Math.floor(random()*14);
        const side = column % 2 ? 1 : -1;
        const x = side * (1.72 + Math.floor(column/2)%4*.81);
        const z = -2.25 - Math.floor(column/8)*1.52;
        const t = random(), theta = random()*tau;
        if (t > .91 || t < .095) return stoneBlock(x,t>.5 ? 1.16 : -1.27,z,.48,.15,.49);
        const radius = (.156+.022*Math.cos(theta*16))*(1-.13*t);
        return [x+Math.cos(theta)*radius,-1.36+t*2.61,z+Math.sin(theta)*radius];
      }
      if (mode<.63) {
        const step=Math.floor(random()*5);
        return stoneBlock(0,-1.72+step*.087,-2.85,10.52-step*.32,.078,3.4-step*.22);
      }
      if (mode<.77) return stoneBlock(0,1.30,-2.85,9.79,.22,1.04);
      if (mode<.88) {
        const x=(random()-.5)*9.76;
        const edge=1.57+(1-Math.abs(x)/4.88)*1.15;
        return [x,edge-random()*.13,-2.41+(random()-.5)*.16];
      }
      const side = random()<.5?-1:1, angle = random()*Math.PI, r = 1+random()*.13;
      return [side*5.14+Math.cos(angle)*r,-.38+Math.sin(angle)*r,-3.2+random()*.4];
    }

    const towers = Array.from({length:31}, (_, i) => {
      const side = i%2 ? 1 : -1, row = Math.floor(i/10);
      const x = side*(1.86+Math.floor(i/2)%5*.92+row*.26);
      return {x,z:-2.3-row*2.03-(i%4)*.18, width:.59+random()*.36,
        height:1.58+random()*2.48, depth:.56+random()*.52};
    });
    function cityPoint() {
      const building = pick(towers), mode = random();
      const {x,z,width,height,depth} = building;
      if (mode < .63) {
        const column = Math.floor(random()*8);
        const floor = Math.floor(random()*Math.ceil(height/.155));
        const w = (column+.5)/8-.5 +(random()-.5)*.065;
        const y = -1.55+Math.min(height,(floor+.45)*.155 + (random()-.5)*.079);
        if (random()<.73) return [x+w*width,y,z+depth*.5];
        return [x+width*.5,y,z+w*depth];
      }
      if (mode < .83) return stoneBlock(x,-1.55+height*.5,z,width,height,depth);
      if (mode < .93) {
        const t = random();
        return [x+(random()-.5)*.046,-1.55+height+t*.41,z+(random()-.5)*.05];
      }
      const rz = -1.7-random()*9, rx=(random()-.5)*14.5;
      return [rx,-1.54,rz];
    }

    function minePoint() {
      const mode = random(), angle = random()*tau;
      if (mode < .14) {
        const t = random(), a = .64+t*tau*2.4, r = .72+t*3.97;
        const verge = (mode < .1 ? .10 : -.10) + (random()-.5)*.026;
        return [Math.cos(a)*(r+verge)*1.53,-2.94+t*1.59,Math.sin(a)*(r+verge)*.87-3.48];
      }
      const bench = Math.floor(random()*13);
      const lip = .62+bench*.30;
      const strata = Math.sin(angle*5+bench*.41)*.043+Math.cos(angle*9)*.028;
      let radius = lip+strata;
      let y = -3.02+bench*.132 + .022*Math.sin(angle*4+bench);
      if (mode < .45) {
        y += random()*.128;
        radius += .023*Math.sin(y*38 + angle*7);
      } else {
        radius += random()*.275;
        y += (random()-.5)*.025;
      }
      const z = Math.sin(angle)*radius*.89 - 3.5;
      return [Math.cos(angle)*radius*(1.56+.065*Math.cos(angle*3))+.30*Math.sin(angle),y,z];
    }

    const sample = [
      () => woodedPoint(false),
      templePoint,
      cityPoint,
      minePoint,
      () => random()<.29 ? minePoint() : woodedPoint(true)
    ];
    return sample.map(read => {
      const points = Array.from({length:count}, read);
      // Space-filling order keeps points in approximately corresponding local regions between scenes.
      const ordered = points.map(point => [regionalKey(point), point]);
      ordered.sort((a,b) => a[0]-b[0]);
      const output = new Float32Array(count*3);
      for (let i=0; i<count; i++) output.set(ordered[i][1], i*3);
      return output;
    });
  }

  function regionalKey([x, y, z]) {
    const axis = (value,min,max) => Math.max(0,Math.min(63,Math.floor((value-min)/(max-min)*64)));
    const quantized = [axis(x,-8.8,8.8),axis(y,-3.3,3.9),axis(z,-12,1.5)];
    let key = 0;
    for (let bit=0; bit<6; bit++) {
      key |= ((quantized[0]>>bit)&1)<<(bit*3+2);
      key |= ((quantized[1]>>bit)&1)<<(bit*3+1);
      key |= ((quantized[2]>>bit)&1)<<(bit*3);
    }
    return key;
  }

  return {make};
})();
