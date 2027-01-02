/* One sky for the entire invitation. The clock is derived from the measured scroll
   positions, so there is no accumulating error when guests change direction. */
window.createSky = function(canvas, motion) {
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)return null;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
  const lerp=(a,b,t)=>a+(b-a)*t;
  let width=0,height=0,scale=1,clock=0,drift=0,moonY=0,frame=0,lastDraw=0;
  let enabled=false;
  const keys=[
    [0,    'a8cedc','ffeacb','ffebcf','f5b37c'],
    [.20,  'a1c9e0','ffefd9','fff1d6','ffcca1'],
    [.37,  'a7cfdf','fae8d5','ffebcd','f6bf88'],
    [.50,  'a8a5c0','ffdfc2','ffd9a2','f8915b'],
    [.595, '6869a0','e68e83','ffc174','b65c51'],
    [.65,  '293765','a95472','fa8967','792b46'],
    [.74,  '101c41','4f284a','7d263b','361734'],
    [.84,  '0b1939','371f40','542033','201631'],
    [1,    '06132f','11244b','182949','64537c']
  ].map(([p,...colors])=>[p,...colors.map(c=>c.match(/../g).map(s=>parseInt(s,16)))]);
  const mix=(a,b,t)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],t))).join(',')+')';
  const field=(x,y,r,stops)=>{
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    for(const [p,color] of stops)g.addColorStop(p,color);
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  };
  function disk(x,y,r,color){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=color;ctx.fill()
  }
  let seed=715;
  const random=()=>((seed=seed*16807%2147483647)/2147483647);
  const pinpoints=Array.from({length:148},()=>[random(),random()*.88,.28+random()**4*1.1,random()*6]);
  const ripples=Array.from({length:160},()=>[random(),random()-.5,random()]);
  // Preserve the irregular cloud contours from desilia's photograph. Prepare
  // transparent daylight, copper and moonlit layers once, outside the scroll loop.
  const plates=[];
  function buffer(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
  const photo=new Image();
  photo.onload=()=>{
    const w=1080,h=720,temp=buffer(w,h),c=temp.getContext('2d');
    c.drawImage(photo,0,0,w,h);
    let src;
    try{src=c.getImageData(0,0,w,h).data}catch{return} // Local file previews may restrict pixel reads.
    for(const [dark,light] of [[[180,142,127],[255,254,239]],[[117,60,94],[255,191,124]],[[12,23,55],[121,153,206]]]){
      const plate=buffer(w,h),dc=plate.getContext('2d'),out=dc.createImageData(w,h);
      const arr=out.data;
      for(let i=0;i<src.length;i+=4){
        const u=(i/4%w)/w, v=Math.floor(i/4/w)/h;
        const l=clamp((src[i]*.72+src[i+1]*.28-70)/145);
        const border=ease(0,.09,u)*ease(1,.9,u)*ease(.19,.45,v)*ease(.98,.76,v);
        const density=ease(.24,.77,l)*.76+.24;
        for(let j=0;j<3;j++)arr[i+j]=lerp(dark[j],light[j],l*l);
        arr[i+3]=255*border*density;
      }
      dc.putImageData(out,0,0);plates.push(plate);
    }
    draw();
  };
  photo.src='art/cumulus.webp';
  const night=new Image();
  let coast;
  night.onload=()=>{
    const w=night.naturalWidth,h=night.naturalHeight,y=Math.floor(h*.737);
    coast=buffer(w,h-y);const c=coast.getContext('2d');
    c.drawImage(night,0,y,w,h-y,0,0,w,h-y);
    const g=c.createLinearGradient(0,0,0,coast.height*.3);
    g.addColorStop(0,'transparent');g.addColorStop(1,'black');c.globalCompositeOperation='destination-in';
    c.fillStyle=g;c.fillRect(0,0,w,coast.height);draw()
  };
  night.src='art/night.webp';
  const lunar=buffer(256,256),lc=lunar.getContext('2d');
  lc.beginPath();lc.arc(128,128,119,0,Math.PI*2);lc.clip();
  const pearl=lc.createRadialGradient(99,160,14,128,128,124);
  pearl.addColorStop(0,'#fff2ca');pearl.addColorStop(.94,'#fff5dc');pearl.addColorStop(1,'#ffda9b');
  lc.fillStyle=pearl;lc.fillRect(0,0,256,256);
  for(let i=0;i<520;i++){
    lc.fillStyle='rgba(149,116,72,'+(random()*.115)+')';lc.beginPath();
    lc.arc(random()*256,random()*256,random()**3*21,0,Math.PI*2);lc.fill()
  }
  lc.globalCompositeOperation='destination-out';lc.beginPath();lc.arc(163,91,122,0,Math.PI*2);lc.fillStyle='#000';lc.fill();
  function draw(){
    if(!width||!height)return;
    const w=width,h=height,t=clock,unit=Math.min(w,h*.71,660);
    let k=1;while(keys[k][0]<t)k++;
    const a=keys[k-1],b=keys[k],m=(t-a[0])/(b[0]-a[0]);
    const sky=ctx.createLinearGradient(0,0,0,h);
    [0,.36,.76,1].forEach((p,i)=>sky.addColorStop(p,mix(a[i+1],b[i+1],m)));
    ctx.globalAlpha=1;ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const noon=ease(0,.32,t),setting=ease(.32,.645,t);
    const cw=Math.max(w,unit*1.19),ch=Math.min(cw*.467,h*.84),horizon=h-.51*ch;
    const sx=w*(.141+noon*.409+setting*.24);
    const sy=h*(.575-.515*noon)+(horizon+unit*.075-h*.06)*setting;
    const sunset=ease(.37,.61,t),blue=ease(.59,.76,t);
    const starLight=ease(.584,.77,t);
    if(starLight>0){
      for(const [x,y,r,f] of pinpoints){
        const a=starLight*(.51+.28*Math.sin(f+drift*.91));
        ctx.globalAlpha=a*(.27+.73*Math.abs(x-.5)*2);
        disk(x*w,y*h,r,'#fff3c9');
        if(r>1.18){ctx.fillStyle='#ffeed4';ctx.fillRect(x*w-.35,y*h-3,.7,6);ctx.fillRect(x*w-2.8,y*h-.35,5.6,.7)}
      }
      ctx.globalAlpha=1
    }
    if(t<.656){
      const power=1-ease(.61,.656,t),r=unit*(.052+sunset*.021);
      ctx.save();ctx.beginPath();ctx.rect(0,0,w,lerp(h,horizon,ease(.46,.56,t)));ctx.clip();
      ctx.globalAlpha=power;
      field(sx,sy,unit*.67,[[0,'#fffde9'],[.17,'#ffe196db'],[.48,'#ffe8b26b'],[1,'#ffd57a00']]);
      ctx.save();ctx.translate(sx,sy);
      for(let i=0;i<23;i++){
        ctx.rotate(.273);let len=unit*(.4+.32*Math.sin(i*2.184));
        let ray=ctx.createLinearGradient(0,0,len,0);ray.addColorStop(0,'#fff9d94c');ray.addColorStop(1,'#fff6cb00');
        ctx.fillStyle=ray;ctx.beginPath();ctx.moveTo(r*.65,0);ctx.lineTo(len,-len*.019);ctx.lineTo(len,len*.019);ctx.fill()
      }
      ctx.restore();
      field(sx,sy,r*2.65,[[0,'#fff'],[.38,'#fff7ce'],[.55,'#ffc162a0'],[1,'#ffb35300']]);
      disk(sx,sy,r,'#fffef2');ctx.restore()
    }
    const lunarTime=ease(.63,.98,t);
    if(lunarTime>0){
      const wide=w>=660;
      const x=wide?lerp(.92,.816,lunarTime)*w:lerp(.85,.5,ease(.82,.993,t))*w;
      const y=wide?lerp(h*.8,h*.17,lunarTime):moonY;
      const radius=unit*.071;
      ctx.globalAlpha=wide?ease(.65,.76,t):ease(.79,.887,t);
      field(x,y,radius*5,[[0,'#d0dbff70'],[.3,'#acbcff2b'],[1,'#98acf800']]);
      field(x,y,radius*1.6,[[0,'#feeab139'],[1,'#ffe2a300']]);
      ctx.drawImage(lunar,x-radius,y-radius,2*radius,2*radius);
      ctx.globalAlpha=1
    }
    if(plates.length){
      const cloud=(px,py,span,strength,reverse)=>{
        const size=Math.max(unit*span,w*.86);
        ctx.save();ctx.translate(px*w,py*h);if(reverse)ctx.scale(-1,1);
        const weights=[1-sunset,sunset*(1-blue),blue];
        weights.forEach((v,j)=>{if(v>.001){
          ctx.globalAlpha=strength*v;
          ctx.drawImage(plates[j],-size*.5,-size*.33,size,size*.6667)
        }});
        ctx.restore();
      };
      const wind=(motion.matches?0:Math.sin(drift*.047)*.04);
      const slide=motion.matches?.5:t;
      const cloudPower=1-.58*ease(.05,.24,t)+.63*ease(.45,.6,t)-.48*ease(.66,.8,t);
      cloud(.13+.35*slide+wind,.18-.03*slide,1.58,.57*cloudPower,false);
      cloud(.93-.23*slide-wind,.30-.16*slide,1.15,.69*cloudPower,true);
      cloud(.16-.45*slide-wind,.61+.05*slide,1.1,.67*cloudPower,true);
      cloud(1.1-.37*slide+wind,.68+.04*slide,1.38,.73*cloudPower,false);
      cloud(-.93+slide*1.02+wind,.72,1.75,.76*cloudPower,true);
      if(t>.5)cloud(1.83-1.02*slide+wind,.43,1.15,.19*blue,false);
    }
    const wash=1-ease(.415,.57,t);
    if(wash>.001){
      ctx.globalAlpha=wash;ctx.save();ctx.translate(w*.5,h*.43);ctx.scale(Math.min(w,820),h);
      field(0,0,.57,[[0,'#fff2dde3'],[.48,'#fff2ddab'],[1,'#ffedd500']]);ctx.restore();ctx.globalAlpha=1
    }
    if(t<.28){
      ctx.globalAlpha=.98*(1-ease(.055,.28,t));
      field(sx,sy,unit*.218,[[0,'#fffef5'],[.28,'#ffe393e0'],[.6,'#ffbe4372'],[1,'#ffb24300']]);
      disk(sx,sy,unit*.047,'#fffef1');ctx.globalAlpha=1
    }
    if(blue>0){
      ctx.save();ctx.globalAlpha=blue;ctx.translate(w*.5,h*.47);ctx.scale(Math.min(w,840),h);
      field(0,0,.57,[[0,'#0a0e2e85'],[.46,'#130e2a58'],[1,'#08153100']]);ctx.restore()
    }
    // Lights on the opposite shore emerge as the sun meets the treetops.
    const visit=ease(.46,.565,t)*(1-ease(.636,.736,t));
    if(visit>.001&&coast){
      const y=horizon;
      ctx.globalAlpha=visit*(.55+.45*blue);
      ctx.drawImage(coast,(w-cw)/2,h-ch,cw,ch);
      if(t<.65){
        ctx.globalAlpha=visit*(1-ease(.589,.65,t));
        field(sx,sy,.47*unit,[[0,'#fff5cf'],[.21,'#ffb24a91'],[1,'#f45e3e00']]);
        ctx.save();ctx.beginPath();ctx.rect(0,0,w,y);ctx.clip();
        disk(sx,sy,.063*unit,'#fff7d0');ctx.restore();
        for(const [v,u,s] of ripples){
          ctx.fillStyle=s>.57?'#ffcf8c96':'#fff9d9aa';
          ctx.fillRect(sx+u*(v+.13)*unit*.46+Math.sin(v*60+drift)*2,y+(h-y)*v,s*unit*.058,1.1)
        }
      }
      ctx.globalAlpha=1
    }
  }
  function breathe(now){
    frame=0;
    if(!enabled||motion.matches||document.hidden)return;
    if(now-lastDraw>55){drift=now*.001;draw();lastDraw=now}
    frame=requestAnimationFrame(breathe)
  }
  return function update(value,active,top){
    clock=clamp(value);enabled=active;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(width!==w||height!==h){
      width=w;height=h;scale=Math.min(1.65,devicePixelRatio,1450/Math.max(w,h));
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);ctx.setTransform(scale,0,0,scale,0,0)
    }
    moonY=top;draw();lastDraw=performance.now();
    if(enabled&&!frame&&!motion.matches&&!document.hidden)frame=requestAnimationFrame(breathe)
  };
};
