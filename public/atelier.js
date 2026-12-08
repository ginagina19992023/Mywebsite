'use strict';
(() => {
  const canvas = document.querySelector('#specimen');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width=1,height=1,angle=-.35,drag=false,lastX=0,paused=reduced.matches,visible=true,lastTime=0,frame=0;
  let ink='#20221f',accent='#bd4636';
  const points=[];
  // An original procedural material study, not a project image.
  for(let i=0;i<112;i++)for(let j=0;j<78;j++){
    const v=i/111,u=j/77*Math.PI*2,r=34+105*Math.pow(Math.sin(v*Math.PI),.8),wave=Math.sin(u*5+v*8)*14*Math.sin(v*Math.PI),open=u+v*2.4;
    points.push({x:(r+wave)*Math.cos(open),y:(v-.5)*370,z:(r+wave)*Math.sin(open),red:i>83&&j%13<3});
  }
  function palette(){const s=getComputedStyle(document.body);ink=s.getPropertyValue('--ink').trim();accent=s.getPropertyValue('--red').trim();}
  function draw(){
    if(!ctx)return;ctx.clearRect(0,0,width,height);
    const scale=Math.min(width/450,height/560),ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(-.16),st=Math.sin(-.16);
    const projected=points.map(p=>{const x=p.x*ca+p.z*sa,z=-p.x*sa+p.z*ca,y=p.y*ct-z*st,depth=p.y*st+z*ct,k=650/(650+depth);return{x:width*.51+x*scale*k,y:height*.49+y*scale*k,z:depth,k,red:p.red};}).sort((a,b)=>b.z-a.z);
    projected.forEach(p=>{ctx.globalAlpha=Math.min(1,Math.max(.12,.18+(.5-p.z/500)*.65));ctx.fillStyle=p.red?accent:ink;const r=(p.red?1.15:.65)*scale*p.k;ctx.fillRect(p.x,p.y,Math.max(.6,r),Math.max(.6,r));});
    ctx.strokeStyle=ink;ctx.globalAlpha=.14;ctx.lineWidth=.6;ctx.beginPath();ctx.ellipse(width*.51,height*.87,125*scale,17*scale,-.08,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  }
  function resize(){const r=canvas.getBoundingClientRect();width=r.width;height=r.height;const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*d);canvas.height=Math.round(height*d);if(ctx)ctx.setTransform(d,0,0,d,0,0);draw();}
  function animate(time){if(!paused&&!drag&&visible){angle+=Math.min(time-lastTime,40)*.00012;draw();}lastTime=time;frame=requestAnimationFrame(animate);}
  function setMotion(value){paused=value;const b=document.querySelector('#motion');b.textContent=paused?'Resume motion':'Pause motion';b.setAttribute('aria-pressed',String(paused));draw();}
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||e.isPrimary){drag=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId);}});
  canvas.addEventListener('pointermove',e=>{if(drag){angle+=(e.clientX-lastX)*.008;lastX=e.clientX;draw();}});
  ['pointerup','pointercancel','lostpointercapture'].forEach(event=>canvas.addEventListener(event,()=>drag=false));
  document.querySelector('#rotate-left').addEventListener('click',()=>{angle-=.3;draw();});
  document.querySelector('#rotate-right').addEventListener('click',()=>{angle+=.3;draw();});
  document.querySelector('#motion').addEventListener('click',()=>setMotion(!paused));
  reduced.addEventListener('change',()=>setMotion(reduced.matches));
  document.addEventListener('visibilitychange',()=>visible=!document.hidden);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting&&!document.hidden;}).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  const reality=document.querySelector('#reality');reality.addEventListener('click',()=>{const dark=document.body.classList.toggle('dark');reality.setAttribute('aria-pressed',String(dark));palette();draw();});
  palette();setMotion(paused);resize();frame=requestAnimationFrame(animate);window.addEventListener('pagehide',()=>cancelAnimationFrame(frame));
  function clock(){document.querySelector('#clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Zurich',hour:'2-digit',minute:'2-digit'}).format(new Date())+' LOCAL TIME';}
  clock();setInterval(clock,60000);document.querySelector('#year').textContent=new Date().getFullYear();
  const projectsEl=document.querySelector('#projects'),threads=document.querySelector('#threads'),status=document.querySelector('#archive-status');
  const publicUrl=value=>{try{const u=new URL(value,location.origin);return ['http:','https:'].includes(u.protocol)?u.href:null;}catch{return null;}};
  const category=value=>{const s=String(value||'').toLowerCase();if(/architect|space|building/.test(s))return 'architecture';if(/robot|embodi|hardware/.test(s))return 'robotics';if(/vr|immers|game|virtual/.test(s))return 'immersive';return 'interaction';};
  let currentFilter='all';
  function filter(){document.querySelectorAll('#projects > article,#threads > article').forEach(el=>el.hidden=currentFilter!=='all'&&el.dataset.category!==currentFilter);const cards=[...projectsEl.children];if(cards.length){const count=cards.filter(c=>!c.hidden).length;status.textContent=count?`${count} published project${count===1?'':'s'} in this view.`:'No published projects in this thread yet.';}}
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{currentFilter=button.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));filter();}));
  function showThreads(message){threads.hidden=false;status.textContent=message;filter();}
  fetch('/api/site-data').then(r=>{if(!r.ok)throw Error('Archive unavailable');return r.json();}).then(data=>{
    const projects=Array.isArray(data.projects)?data.projects:[];
    if(!projects.length){showThreads('The archive is being assembled. These are the threads of my practice; individual case studies will follow.');return;}
    projects.forEach(p=>{
      const article=document.createElement('article');article.className='project-card';article.dataset.category=category(p.category);
      const link=document.createElement('a');link.href='/project/'+encodeURIComponent(p.slug);const image=(p.assets||[]).find(a=>a.type==='image'&&publicUrl(a.url));
      if(image){const img=document.createElement('img');img.src=publicUrl(image.url);img.alt=p.title||'Project image';img.loading='lazy';link.append(img);}else{const blank=document.createElement('div');blank.className='no-image';blank.textContent='PROJECT NOTES';link.append(blank);}
      const title=document.createElement('h3');title.textContent=p.title||'Untitled project';const meta=document.createElement('span');meta.className='tiny';meta.textContent=p.category||'Project';const summary=document.createElement('p');summary.textContent=p.summary||'';link.append(meta,title,summary);article.append(link);projectsEl.append(article);
    });filter();
  }).catch(()=>showThreads('The live project archive is unavailable. Explore the themes of my practice below.'));
  document.querySelector('#archive-search').addEventListener('submit',async e=>{
    e.preventDefault();const input=document.querySelector('#archive-question'),answer=document.querySelector('#archive-answer'),button=e.currentTarget.querySelector('button'),message=input.value.trim();if(!message)return;
    button.disabled=true;answer.textContent='Looking through the archive��';
    try{const response=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message}),signal:AbortSignal.timeout(25000)});if(!response.ok)throw Error('unavailable');const data=await response.json();answer.textContent=data.mode==='fallback'?'The conversational archive is not connected yet. You can browse published projects above or contact me directly.':data.reply||'No answer was returned. Please try another question.';}catch{answer.textContent='The archive search is unavailable right now. Please browse the projects or get in touch by email.';}finally{button.disabled=false;}
  });
})();