'use strict';
// Four independently modelled 3D environments. Every sample has real XYZ coordinates.
const PointCloudWorlds=(()=>{
function make(count=52000){let seed=611;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},tau=Math.PI*2,worlds=[[],[],[],[]];
function box(cx,cy,cz,w,h,d){const f=Math.floor(r()*6),u=r(),v=r();if(f<2)return[cx+(u-.5)*w,cy+(v-.5)*h,cz+(f?d:-d)*.5];if(f<4)return[cx+(f===2?w:-w)*.5,cy+(u-.5)*h,cz+(v-.5)*d];return[cx+(u-.5)*w,cy+(f===4?h:-h)*.5,cz+(v-.5)*d];}
for(let i=0;i<count;i++){
let p;
// Terrain, rounded stratified rocks, and trees with distinct trunks and canopies.
if(i<count*.36){const x=(r()-.5)*17,z=-1-r()*8;p=[x,-1.55+.12*Math.sin(x*.7)*Math.cos(z*.6),z];}
else if(i<count*.85){const tree=Math.floor(r()*14),side=tree%2?1:-1,cx=side*(2.3+(tree%7)*.67),cz=-1.7-Math.floor(tree/4)*1.1,a=r()*tau,h=1.8+(tree%4)*.27;if(r()<.24){p=[cx+.065*Math.cos(a),-1.5+r()*h,cz+.065*Math.sin(a)];}else{const yy=r()*2-1,rad=Math.sqrt(1-yy*yy)*(.55+(tree%3)*.13),rr=Math.sqrt(r())*rad;p=[cx+Math.cos(a)*rr,-1.5+h+yy*.8,cz+Math.sin(a)*rr];}}
else{const b=Math.floor(r()*7),a=r()*tau,v=r()*Math.PI,rad=.5+r()*.25;p=[(b%2?1:-1)*(2.3+b*.4)+Math.cos(a)*Math.sin(v)*rad,-1.4+Math.cos(v)*.3,-1.8-b*.4+Math.sin(a)*Math.sin(v)*rad];}worlds[0].push(...p);
// Classical architecture: fluted columns, capitals, stepped plinth, pediment and arches.
const q=r();if(q<.40){const col=Math.floor(r()*12),side=col%2?1:-1,cx=side*(1.7+Math.floor(col/2)%3*1.03),cz=-2-Math.floor(col/6)*1.6,a=r()*tau,rad=.17+.018*Math.cos(a*12);p=[cx+Math.cos(a)*rad,-1.35+r()*2.45,cz+Math.sin(a)*rad];}
else if(q<.53){const col=Math.floor(r()*12),side=col%2?1:-1,cx=side*(1.7+Math.floor(col/2)%3*1.03),cz=-2-Math.floor(col/6)*1.6;p=box(cx,r()<.5?-1.28:1.12,cz,.52,.16,.52);}
else if(q<.67){const step=Math.floor(r()*4);p=box(0,-1.64+step*.085,-2.8,10-step*.34,.08,3.2-step*.28);}
else if(q<.79){p=box(0,1.30,-2.8,8.7,.27,1.9);}
else if(q<.89){const x=(r()-.5)*8.6,z=-2.3-r()*.15,y=1.55+(1-Math.abs(x)/4.3)*1.18;p=[x,y,z];}
else{const side=r()<.5?-1:1,a=r()*Math.PI,rad=1+r()*.13;p=[side*5.0+Math.cos(a)*rad,-.3+Math.sin(a)*rad,-3+r()*.4];}worlds[1].push(...p);
// City: facades, roof planes, podiums, windows, streets and a recessed skyline.
const b=Math.floor(r()*32),side=b%2?1:-1,bx=side*(1.65+(Math.floor(b/2)%4)*1.12),bz=-1.6-Math.floor(b/8)*1.8,bh=1.2+(Math.sin(b*2.73)+1)*1.6;
if(r()<.83){p=box(bx,-1.5+bh*.5,bz,.68,bh,.85);if(i%4===0){p[1]=-1.45+Math.floor(r()*Math.max(3,Math.floor(bh/.17)))*.17;p[0]=bx+(Math.round(r()*4)/4-.5)*.68;}}
else if(r()<.7)p=box(bx,-1.38,bz,.95,.23,1.1);else p=[(r()-.5)*15,-1.54,-r()*9];worlds[2].push(...p);
// Open-pit mine: elliptical benches, vertical retaining faces and a helical haul road.
const ring=Math.floor(r()*14),a=r()*tau,base=.65+ring*.24,rr=base+r()*.22;let x=Math.cos(a)*rr*1.9,z=Math.sin(a)*rr-2.4,y=-2.65+ring*.12;
if(i%4===0){x=Math.cos(a)*(base+.22)*1.9;z=Math.sin(a)*(base+.22)-2.4;y+=r()*.12;}
if(i%7===0){const t=r()*tau*3,rad=.9+t/(tau*3)*3.2;x=Math.cos(t)*rad*1.9;z=Math.sin(t)*rad-2.4;y=-2.55+t/(tau*3)*1.55;}
worlds[3].push(x,y,z);
}
return worlds;}
return{make};
})();
