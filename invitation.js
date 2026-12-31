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
    const reveal=smooth((h-rects[2].top)/(h*.86));
    mist.style.setProperty('--veil',.96-.92*reveal);
    mist.style.setProperty('--x',(-15+reveal*31)+'%');
    mist.style.setProperty('--y',(-24+reveal*38)+'%');
    stars.style.opacity=.35+.65*smooth((h-rects[3].top)/(.69*h));
  }
  function queue(){if(!ticket)ticket=requestAnimationFrame(render)}
  function finish(){
    if(state!=='opening') return;
    state='open';cover.hidden=true;story.inert=false;details.hidden=false;
    root.classList.remove('locked');body.classList.remove('opening-now');
    story.focus({preventScroll:true});queue();
  }
  function enter(){
    if(state!=='closed')return;
    scrollTo(0,0);
    state='opening';body.classList.add('opening-now','play');
    if(calm.matches)finish();else setTimeout(finish,2340);
  }
  function closeCover(){
    state='closed';root.classList.add('locked');body.classList.remove('play','moved','opening-now');
    story.inert=true;details.hidden=true;cover.hidden=false;
    groups.forEach(g=>g.classList.remove('in','fast'));
    scrollTo(0,0);render();
  }
  function again(){
    if(state!=='open')return;
    state='replaying';cover.hidden=false;
    const reset=()=>{closeCover();cover.focus({preventScroll:true})};
    if(calm.matches||!cover.animate)reset();
    else cover.animate([{opacity:0},{opacity:1}],{duration:540,easing:'ease-in-out'}).finished.then(reset,reset);
  }
  cover.addEventListener('click',enter);
  cover.addEventListener('touchstart',e=>{startY=e.touches[0].clientY},{passive:true});
  cover.addEventListener('touchmove',e=>{if(e.touches.length===1&&startY-e.touches[0].clientY>38)enter()},{passive:true});
  cover.addEventListener('wheel',e=>{if(e.deltaY>8&&!e.ctrlKey)enter()},{passive:true});
  replay.addEventListener('click',again);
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
    speck.style.cssText='top:'+(30+(i*23)%62)+'%;left:'+(i%2?6:83+i%4+i%8)+'%;animation-delay:-'+i*.75+'s';
    if(i%2)speck.style.left=(5+(i*5)%14)+'%';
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
