(() => {
  const one = (selector, parent=document) => parent.querySelector(selector);
  const root=document.documentElement, body=document.body, story=one('main');
  const cover=one('#entrance'), details=one('#details'), replay=one('#replay'), modal=one('dialog');
  const readAgain=one('#read-again');
  let trigger=details;
  const intro=one('#sunset'), family=one('#family'), portrait=one('#portrait'), last=one('#reception');
  const arch=one('.arch'), shore=one('.shore'), mist=one('.mist'), stars=one('.stars');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let state='closed', origin=0, ticket=0, startY=0, lastY=0;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const groups=Array.from(story.querySelectorAll('.rise'));
  const scenes=[intro,family,portrait,last];
  function render(){
    ticket=0;
    const y=scrollY,h=innerHeight,fast=Math.abs(y-lastY)>h*.42;
    if(state==='open'&&!modal.open){
      if(y>24)travelled=true;
      if(travelled&&y<=1&&y<lastY){reseal(true);return}
    }
    lastY=y;
    const rects=scenes.map(s=>s.getBoundingClientRect());
    const tops=groups.map(s=>s.getBoundingClientRect().top);
    const advance=smooth(y/rects[0].height);
    if (y>18) body.classList.add('moved');

    scenes.forEach((s,i)=>s.classList.toggle('away',rects[i].bottom < -30 || rects[i].top>h+40));
    groups.forEach((el,i)=>{
      if(tops[i]<h*.96 || calm.matches){
        if(fast||tops[i]<h*.55) el.classList.add('fast');
        el.classList.add('in');
      }
    });
    if(calm.matches){arch.style.transform=shore.style.transform='';stars.style.opacity='1';return}
    arch.style.transform='translateY('+(-advance*9)+'%) scale('+(1+advance*.51)+')';
    shore.style.transform='scale('+(1+advance*.12)+')';
    intro.style.setProperty('--fade',smooth((y/rects[0].height-.04)/.7));
    const reveal=smooth((h-rects[2].top)/(h*.58));
    mist.style.setProperty('--veil',.88-.88*reveal);
    mist.style.setProperty('--x',(-15+reveal*31)+'%');
    mist.style.setProperty('--y',(-6+reveal*21)+'%');
    stars.style.opacity=.35+.65*smooth((h-rects[3].top)/(.69*h));
  }
  function queue(){if(!ticket)ticket=requestAnimationFrame(render)}
  // A single crack defines both mating edges, the hairline and the missing chips.
  const seam=[[50,0],[48,8],[52,16],[49,22],[51,28],[46,33],[48,39],[45,43],[51,49],[49,56],[52,61],[49,67],[53,74],[50,79],[52,86],[48,93],[50,100]];
  const fragments=[
    {i:3,tip:[43,23],side:0,vx:-1.55,vy:-.6,spin:-385},
    {i:8,tip:[56,45],side:1,vx:1.14,vy:-1.1,spin:490},
    {i:12,tip:[44,74],side:0,vx:-.8,vy:.22,spin:275}
  ];
  const polygon=pts=>'polygon('+pts.map(([x,y])=>x+'% '+y+'%').join(',')+')';
  one('.fault').setAttribute('d','M'+seam.map(p=>p.join(' ')).join(' L'));
  const chips=fragments.map(f=>{
    const p=document.createElement('i');
    p.style.setProperty('--cut',polygon([seam[f.i-1],f.tip,seam[f.i]]));
    p.style.transformOrigin=seam[f.i].map(v=>v+'%').join(' ');
    one('.chips').append(p);return p;
  });
  for(const side of [0,1]){
    const edge=seam.flatMap((pt,i)=>{
      const f=fragments.find(f=>f.i===i&&f.side===side);
      return f?[f.tip,pt]:[pt];
    });
    one(side?'.right .broken':'.left .broken').style.setProperty('--cut',polygon([[side*100,0],...edge,[side*100,100]]));
  }
  function breakWax(){
    if(calm.matches||!cover.animate)return;
    const size=one('.wax').offsetWidth;
    // Small shards leave the stressed edge, then fall with constant downward acceleration.
    chips.forEach((p,i)=>{
      const f=fragments[i], g=size*32;
      const frames=Array.from({length:41},(_,k)=>{
        const t=k/40*.82;
        return {transform:'translate('+size*f.vx*t+'px,'+(size*f.vy*t+.5*g*t*t)+'px) rotate('+f.spin*t+'deg)',opacity:k<39?1:0};
      });
      p.animate(frames,{duration:820,delay:460,easing:'linear'});
    });
  }

  // A supplied track is enabled by setting the audio element's src in the HTML.
  const music=one('#music'), sound=one('#sound');
  const hasTrack=Boolean(music.getAttribute('src'));
  let muted=false, soundTimer;
  const syncSound=()=>{
    const playing=!music.paused&&!music.muted;
    sound.classList.toggle('playing',playing);
    sound.setAttribute('aria-label',playing?'Pause music':'Play music');
  };
  function beginSound(){
    if(!hasTrack||muted)return;
    music.muted=true;
    music.play().catch(syncSound);
    soundTimer=setTimeout(()=>{
      if(state==='closed'||state==='returning'||muted)return;
      music.muted=false;syncSound();
    },calm.matches?0:500);
  }
  function silence(){
    clearTimeout(soundTimer);sound.hidden=true;
    if(hasTrack){music.pause();music.currentTime=0}
  }
  sound.addEventListener('click',()=>{
    muted=!music.paused&&!music.muted;
    if(muted)music.pause();
    else{music.muted=false;music.play().catch(syncSound)}
    syncSound();
  });
  for(const type of ['playing','pause','volumechange'])music.addEventListener(type,syncSound);
  let travelled=false, restingUntil=0, swipeY=null, wheelPull=0, lastWheel=0;
  function finish(){
    if(state!=='opening')return;
    state='open';cover.hidden=true;story.inert=false;details.hidden=false;sound.hidden=!hasTrack;
    root.classList.remove('locked');body.classList.remove('opening-now');
    story.focus({preventScroll:true});queue();
  }
  function enter(){
    if(state!=='closed')return;
    scrollTo(0,0);travelled=false;wheelPull=0;
    state='opening';body.classList.add('opening-now','play');
    beginSound();breakWax();
    if(calm.matches)finish();else setTimeout(finish,2340);
  }
  function closeCover(){
    state='closed';root.classList.add('locked');body.classList.remove('play','moved','opening-now','returning');
    story.inert=true;details.hidden=true;cover.hidden=false;travelled=false;swipeY=null;
    groups.forEach(g=>g.classList.remove('in','fast'));
    scrollTo(0,0);render();
  }
  function reseal(fromTop){
    if(state!=='open'||modal.open)return;
    state='returning';silence();story.inert=true;details.hidden=true;
    root.classList.add('locked');cover.hidden=false;
    const reset=()=>{
      closeCover();restingUntil=performance.now()+400;
      cover.focus({preventScroll:true});
    };
    if(calm.matches||!cover.animate){reset();return}
    if(fromTop){
      body.classList.add('returning');
      setTimeout(reset,1460);
    }else{
      cover.animate([{opacity:0},{opacity:1}],{duration:560,easing:'ease-in-out'}).finished.then(reset,reset);
    }
  }
  cover.addEventListener('click',enter);
  cover.addEventListener('touchstart',e=>{startY=e.touches[0].clientY},{passive:true});
  cover.addEventListener('touchmove',e=>{if(e.touches.length===1&&startY-e.touches[0].clientY>38)enter()},{passive:true});
  cover.addEventListener('wheel',e=>{if(e.deltaY>8&&!e.ctrlKey&&performance.now()>restingUntil)enter()},{passive:true});
  // A deliberate pull towards the top also works when the first scene hasn't moved yet.
  story.addEventListener('touchstart',e=>{
    swipeY=scrollY<=1&&e.touches.length===1?e.touches[0].clientY:null;
  },{passive:true});
  story.addEventListener('touchmove',e=>{
    if(e.touches.length!==1||scrollY>2) swipeY=null;
    if(swipeY!==null&&e.touches[0].clientY-swipeY>65)reseal(true);
  },{passive:true});
  story.addEventListener('wheel',e=>{
    const now=performance.now();
    if(e.ctrlKey||e.deltaY>=0||scrollY>1){wheelPull=0;return}
    if(now-lastWheel>280)wheelPull=0;
    lastWheel=now;wheelPull-=e.deltaY*(e.deltaMode===1?16:1);
    if(wheelPull>70)reseal(true);
  },{passive:true});
  addEventListener('keydown',e=>{
    if(!modal.open&&state==='open'&&scrollY<=1&&['Home','PageUp','ArrowUp'].includes(e.key))reseal(true);
  });
  replay.addEventListener('click',()=>reseal(false));
  for(const button of story.querySelectorAll('[data-next]')){
    button.hidden=false;
    const target=document.getElementById(button.dataset.next);
    target.tabIndex=-1;
    button.addEventListener('click',()=>{
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:calm.matches?'instant':'smooth'});
    });
  }
  for(const selector of ['.prayer','.letter','.evening']){
    const clone=one(selector,story).cloneNode(true);
    clone.querySelectorAll('button').forEach(b=>b.remove());
    one('article',modal).append(clone);
  }
  for (const button of [details,readAgain]) button.addEventListener('click',()=>{
    trigger=button;
    origin=scrollY;root.classList.add('reading');modal.showModal();modal.scrollTop=0;
  });
  modal.addEventListener('close',()=>{
    root.classList.remove('reading');scrollTo(0,origin);trigger.focus({preventScroll:true});
  });
  for(let i=1;i<=16;i++){
    const speck=document.createElement('i');
    speck.className='dust';
    speck.style.cssText='top:'+(30+(i*23)%62)+'%;left:'+(i%2?6:85+(i*5)%12)+'%;animation-delay:-'+i*.75+'s';
    if(i%2)speck.style.left=(1+(i*5)%7)+'%';
    one('.lamps').append(speck);
  }
  cover.addEventListener('keydown',e=>{if(['ArrowDown','PageDown'].includes(e.key))enter()});
  addEventListener('scroll',queue,{passive:true});
  addEventListener('resize',queue);
  document.addEventListener('visibilitychange',()=>body.classList.toggle('paused',document.hidden));
  if(window.ResizeObserver)new ResizeObserver(queue).observe(story);
  document.fonts.ready.then(queue);
  calm.addEventListener('change',()=>{if(calm.matches)finish();queue()});
  history.scrollRestoration='manual';
  replay.hidden=readAgain.hidden=false;body.classList.add('active');closeCover();
  root.classList.remove('preparing');
})();
