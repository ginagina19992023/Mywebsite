'use strict';

const BotanicalCyborg = (() => {
  const mix = (a,b,t) => a + (b-a)*t;
  let body, palm;
  const shade = [[],[],[],[],[],[],[],[],[],[],[],[]];
  const transformed = new Float32Array(3);
  const handJoint = new Float32Array(3);
  function decode(base64) {
    const bytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
    const input = new DataView(bytes.buffer);
    const points = new Float32Array(bytes.length / 10 * 7);
    for (let i=0, p=0; i<bytes.length; i+=10,p+=7) {
      points[p] = input.getInt16(i,true)/10000;
      points[p+1] = input.getInt16(i+2,true)/10000;
      points[p+2] = input.getInt16(i+4,true)/10000;
      points[p+3] = input.getInt8(i+6)/127;
      points[p+4] = input.getInt8(i+7)/127;
      points[p+5] = input.getInt8(i+8)/127;
      points[p+6] = input.getUint8(i+9)/255;
    }
    return points;
  }

  function poseArm(x,y,z, rig, output) {
    const forearm = BotanicalFlower.smooth(.255,.09,y);
    let a = y - .266;
    let b = z + .013;
    const bentY = a*rig.elbowCos-b*rig.elbowSin+.266;
    const bentZ = a*rig.elbowSin+b*rig.elbowCos-.013;
    a = mix(y,bentY,forearm)-.475;
    b = mix(z,bentZ,forearm)+.025;
    const bendY = a*rig.cos-b*rig.sin;
    const bendZ = a*rig.sin+b*rig.cos;
    const side = x+.216;
    output[0] = side*rig.liftCos-bendY*rig.liftSin-.216;
    output[1] = side*rig.liftSin+bendY*rig.liftCos+.475;
    output[2] = bendZ-.025;
  }

  function paint(ctx, width, height, phase, alpha, dark) {
    if (alpha < .008) return;
    body ||= decode(cyborgSurface);
    palm ||= decode(cyborgPalm);
    for (const batch of shade) batch.length = 0;
    const reach = BotanicalFlower.smooth(.08,.81,phase);
    const posePitch = -.42 - 1.14*reach;
    const wristPitch = -.44 + .32*reach;
    const tilt = -.41 + .25*reach;
    const rig = {
      cos:Math.cos(posePitch), sin:Math.sin(posePitch),
      elbowCos:Math.cos(wristPitch), elbowSin:Math.sin(wristPitch),
      liftCos:Math.cos(tilt), liftSin:Math.sin(tilt)
    };
    poseArm(-.443,.039,.005,rig,handJoint);
    const camera = -.13 + reach*.21;
    const cos = Math.cos(camera), sin = Math.sin(camera);
    const center = width * (width < 650 ? .81 : .762);
    const middle = height*.50;
    const scale = Math.min(width*.365,height*.396);
    const step = width < 650 ? 14 : 7;
    const opening = mix(-2.2,-.33,reach);
    const hc = Math.cos(opening), hs = Math.sin(opening);

    function dot(x, y, z, normal, pigment, grain, closer = false) {
      const left = x*cos-z*sin;
      const toward = z*cos+x*sin + (closer ? reach*.23 : 0);
      const depth = 1.97 / (1.97 - toward*1.11);
      const px = center + left*scale*depth;
      const py = middle - ((y+.16)*.954 - toward*.298)*scale*depth;
      if (px<0 || px>=width || py<0 || py>=height) return;
      const facing = Math.abs(normal);
      const light = dark ? .38 + .38*pigment + .20*facing : .27 + .49*(1-pigment) + .21*facing;
      const density = BotanicalFlower.smooth(.51,.61,px/width)*.60 + .40;
      const value = Math.round(Math.min(11,light*density*11));
      const size = (.54 + grain*.66)*Math.min(depth,1.75);
      shade[value].push(px,py,size);
    }

    for (let i=0; i<body.length; i+=step) {
      let x=body[i],y=body[i+1],z=body[i+2];
      const arm = (1-BotanicalFlower.smooth(-.265,-.18,x)) *
        BotanicalFlower.smooth(-.23,-.13,y) * (1-BotanicalFlower.smooth(.54,.65,y));
      if (arm > 0) {
        poseArm(x,y,z,rig,transformed);
        x=mix(x,transformed[0],arm);
        y=mix(y,transformed[1],arm);
        z=mix(z,transformed[2],arm);
      }
      dot(x,y,z,body[i+5],body[i+6],(i%151)/151);
    }
    for (let i=0; i<palm.length; i+=step) {
      const lift = (palm[i+1]+.64)*(.109 + reach*.061);
      const width = (palm[i]+.02)*(.17 + reach*.095);
      const x = width*hc-lift*hs;
      const y = width*hs+lift*hc;
      const z = .155*palm[i+2] + reach*(.09+lift*.18);
      dot(handJoint[0]+x,handJoint[1]+y,handJoint[2]+z,palm[i+5],palm[i+6],(i%149)/149,true);
    }

    for (let i=0; i<shade.length; i++) {
      const points = shade[i];
      ctx.fillStyle = dark ? '#c7d2dd' : '#455463';
      ctx.globalAlpha = alpha * (.056 + i*.048);
      for (let j=0;j<points.length;j+=3) ctx.fillRect(points[j],points[j+1],points[j+2],points[j+2]);
    }
    ctx.globalAlpha = 1;
  }

  return {paint};
})();
