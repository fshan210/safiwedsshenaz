(() => {
  const one = (selector, parent=document) => parent.querySelector(selector);
  const root=document.documentElement, body=document.body, story=one('main');
  const cover=one('#entrance'), details=one('#details'), replay=one('#replay'), modal=one('dialog');
  const readAgain=one('#read-again');
  let trigger=details;
  const intro=one('#sunset'), family=one('#family'), portrait=one('#portrait'), last=one('#reception');
  const arch=one('.arch'), shore=one('.shore'), paint=one('.paint');
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  let state='closed', origin=0, ticket=0, startY=0, lastY=0;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const groups=Array.from(story.querySelectorAll('.rise'));
  const scenes=[intro,family,portrait,last];
  const sky=window.createSky?.(one('#heavens'),calm);
  if(sky)body.classList.add('sky-ready');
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
    if(rects[2].top<h*.92||calm.matches)paint.classList.add('unveiled');
    const fi=rects[1],po=rects[2],night=rects[3];
    // Daylight stays above the reading area until the last family line moves up.
    const times=[
      [0,0],[fi.top+y,.245],[fi.bottom+y-h*.62,.415],
      [fi.bottom+y-h*.10,.582],[po.top+y-h*.49,.716],
      [po.top+y,.784],[po.bottom+y-h*.5,.915],[night.top+y,1]
    ];
    let time=0;
    for(let i=1;i<times.length;i++){
      const [a,v]=times[i-1],[b,u]=times[i];
      if(y>=b){time=u;continue}
      time=v+(u-v)*clamp((y-a)/Math.max(b-a,1));break
    }
    if(calm.matches)time=y<fi.bottom+y-.26*h?.19:y<night.top+y-.5*h?.78:1;
    const titleY=one('.evening').getBoundingClientRect().top;
    const clear=Math.min(innerWidth,h*.71,660)*.071+10;
    const gapTop=Math.max(0,night.top);
    const moonTop=gapTop+Math.min(h*.123,106,(titleY-gapTop)*.5,titleY-gapTop-clear);
    sky?.(time,state!=='closed'&&!modal.open,moonTop);
    if(calm.matches)return;
    arch.style.transform='translateY('+(-advance*9)+'%) scale('+(1+advance*.51)+')';
    shore.style.transform='scale('+(1+advance*.085)+')';
    shore.style.opacity=1-smooth((y/rects[0].height-.25)/.69);
    const show=smooth((h-po.top)/(h*.75));
    paint.style.transform='translateY('+((1-show)*21)+'px) scale('+(1-(1-show)*.04)+')';
    paint.style.opacity=.14+.86*smooth((h-po.top)/(h*.48));
  }
  function queue(){if(!ticket)ticket=requestAnimationFrame(render)}
  // A new fracture graph is built at every opening. The same points define
  // the fault, the remaining wax and the fragments that detach from the rim.
  const random=(lo,hi)=>lo+Math.random()*(hi-lo);
  const polygon=points=>'polygon('+points.map(([x,y])=>x+'% '+y+'%').join(',')+')';
  let lastDirection=Math.random()<.5?-1:1;
  function breakWax(){
    if(calm.matches||!cover.animate)return;
    const size=one('.wax').offsetWidth, chips=one('.chips');
    chips.replaceChildren();
    const dir=lastDirection*=-1;
    const bend=random(10,19)*(Math.random()<.5?-1:1);
    const offset=random(19,31);
    const ridge=Array.from({length:23},(_,i)=>{
      const t=i/22, y=i===0?0:i===22?100:100*t+random(-1.3,1.3);
      const bias=offset*(2*t-1)+bend*Math.sin(t*Math.PI)+4*Math.sin(t*12);
      return [Math.max(17,Math.min(83,50+dir*bias+random(-4.8,4.8))),y];
    });
    const pieces=[], edges=[[],[]], branches=[];
    one('.fault').setAttribute('d','M'+ridge.map(p=>p.join(' ')).join(' L'));
    const breaks=[4,8,12,17,20].map(n=>n+Math.floor(random(0,2)));
    for(let i=0;i<ridge.length;i++){
      const [x,y]=ridge[i], next=ridge[i+1];
      edges.forEach(e=>e.push(ridge[i]));
      if(!breaks.includes(i))continue;
      const side=Math.random()<.5?0:1,sign=side?1:-1;
      const radius=Math.sqrt(Math.max(0,47**2-(y-50)**2));
      const span=Math.max(0,Math.min(i===12||i===13?16:10,radius-sign*(x-50)-1));
      if(span<4)continue;
      const tip=[x+sign*random(.63,1)*span,y+random(-2,2)];
      const knee=[(next[0]+tip[0])*.5+sign*random(0,1.9),y+random(2,4)];
      edges[side].push(tip,knee);
      branches.push('M'+ridge[i]+'L'+tip+'L'+knee+'L'+next);
      pieces.push({cut:[ridge[i],tip,knee,next],tip,vx:sign*random(.48,1.55),vy:random(-1.65,.14),spin:sign*random(165,560)});
    }
    one('.branch').setAttribute('d',branches.join(' '));
    for(const side of [0,1]){
      one(side?'.right .broken':'.left .broken').style.setProperty('--cut',polygon([[side*100,0],...edges[side],[side*100,100]]));
    }
    for(const f of pieces){
      const chip=document.createElement('i');
      chip.style.setProperty('--cut',polygon(f.cut));
      chip.style.transformOrigin=f.tip.join('% ')+'%';
      chips.append(chip);
      const duration=Math.sqrt(2*(innerHeight*.7+size)/(size*32))+.14;
      const frames=Array.from({length:37},(_,k)=>{
        const t=k*duration/36;
        return {transform:'translate('+size*f.vx*t+'px,'+size*(f.vy*t+16*t*t)+'px) rotate('+f.spin*t+'deg) rotateX('+f.spin*t*.72+'deg)',opacity:1};
      });
      chip.animate(frames,{duration:duration*1000,delay:460,easing:'linear'});
    }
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
    beginSound();breakWax();queue();
    if(calm.matches)finish();else setTimeout(finish,2340);
  }
  function closeCover(){
    state='closed';root.classList.add('locked');body.classList.remove('play','moved','opening-now','returning');
    story.inert=true;details.hidden=true;cover.hidden=false;travelled=false;swipeY=null;
    paint.classList.remove("unveiled");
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
  // Button travel has a measured duration. Native scrolling always wins.
  let cruise=0;
  function stopCruise(){cancelAnimationFrame(cruise);cruise=0}
  for(const input of ['touchstart','wheel','keydown','pointerdown'])addEventListener(input,stopCruise,{passive:true});
  function travel(target){
    stopCruise();
    const start=scrollY, distance=Math.min(target.getBoundingClientRect().top,root.scrollHeight-innerHeight-start);
    if(calm.matches){scrollTo(0,start+distance);return}
    const duration=target===portrait?2350:1450,from=performance.now();
    function step(now){
      if(state!=='open')return;
      const u=clamp((now-from)/duration);
      scrollTo(0,start+distance*smooth(u));
      if(u<1)cruise=requestAnimationFrame(step);else cruise=0;
    }
    cruise=requestAnimationFrame(step);
  }
  for(const button of story.querySelectorAll('[data-next]')){
    button.hidden=false;
    const target=document.getElementById(button.dataset.next);
    target.tabIndex=-1;
    button.addEventListener('click',()=>{
      target.focus({preventScroll:true});
      travel(target);
    });
  }
  for(const selector of ['.prayer','.letter','.evening']){
    const clone=one(selector,story).cloneNode(true);
    clone.querySelectorAll('button').forEach(b=>b.remove());
    one('article',modal).append(clone);
  }
  for (const button of [details,readAgain]) button.addEventListener('click',()=>{
    trigger=button;
    origin=scrollY;root.classList.add('reading');modal.showModal();modal.scrollTop=0;queue();
  });
  modal.addEventListener('close',()=>{
    root.classList.remove('reading');scrollTo(0,origin);trigger.focus({preventScroll:true});queue();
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
  document.addEventListener('visibilitychange',()=>{body.classList.toggle('paused',document.hidden);queue()});
  if(window.ResizeObserver)new ResizeObserver(queue).observe(story);
  document.fonts.ready.then(queue);
  calm.addEventListener('change',()=>{if(calm.matches)finish();queue()});
  history.scrollRestoration='manual';
  replay.hidden=readAgain.hidden=false;body.classList.add('active');closeCover();
  root.classList.remove('preparing');
})();
