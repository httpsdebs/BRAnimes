(() => {
  const canvas=document.querySelector("#cinema");
  const ctx=canvas.getContext("2d",{alpha:false});
  const motion=window.studio.motion;
  const tau=Math.PI*2;
  const screen=document.createElement("canvas");
  const ink=screen.getContext("2d",{willReadFrequently:true});
  const points=Array.from({length:144},(_,i)=>({
    x:((i*97)%149)/149,y:((i*67)%151)/151,phase:((i*41)%157)/157*tau,
    life:((i*23)%139)/139,velocity:.45+(i%11)/12
  }));
  let show,act=1,scan=.44,split=.25,wipe=.46,width=1,height=1,visible=false,frame=0,time=0,previous=0;
  function ribbon(t,k,spacing,offset,curve) {
    ctx.beginPath();
    for(let i=0;i<=64;i++){
      const u=i/64;
      const x=u*width;
      const y=height*(offset+spacing*k+curve*Math.sin(u*8+t+k*.23)+.045*Math.sin(u*15-t*1.1));
      if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  function bolt(a,phase,length) {
    for(let j=0;j<3;j++){
      ctx.beginPath();
      for(let i=0;i<9;i++){
        const u=i/8;
        const kink=i===0?0:Math.sin(i*4.11+phase+j*.65)*24;
        const x=width*.5+Math.cos(a)*u*length+Math.sin(a)*kink;
        const y=height*.54+Math.sin(a)*u*length-Math.cos(a)*kink;
        if(!i)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
  }
  function drawing(t,channel,offset=0) {
    const [ground,color,accent]=show.palette;
    const scale=Math.min(width,height);
    const power=[.74,1.23,.43][act-1];
    const tempo=t*[.95,1.6,.55][act-1];
    if(!channel){
      const background=ctx.createRadialGradient(width*.51,height*.48,0,width*.51,height*.48,width*.74);
      background.addColorStop(0,ground);
      background.addColorStop(1,"#07060b");
      ctx.fillStyle=background;
      ctx.fillRect(0,0,width,height);
    }
    ctx.save();
    ctx.translate(offset,0);
    ctx.globalCompositeOperation=channel?"screen":"lighter";
    ctx.strokeStyle=channel||color;
    ctx.fillStyle=channel||color;
    ctx.lineJoin="round";
    ctx.lineWidth=1.35;
    ctx.globalAlpha=channel?.17:.81;
    switch(show.mode){
      case "water":
        for(let i=0;i<8;i++){ctx.lineWidth=i===3?2.7:1.1;ribbon(tempo,i,.027,.34,.13*power);}
        ctx.strokeStyle=channel||accent;
        for(let i=0;i<3;i++)ribbon(-tempo,i,.057,.59,.063*power);
        break;
      case "walls":
        for(let i=0;i<11;i++){
          const x=(i-.4)*width/10;
          const h=height*(.22+.21*(.5+.5*Math.sin(i*1.72+tempo*.34)));
          ctx.strokeRect(x,height*.76-h,width*.094,h);
          ctx.beginPath();
          ctx.moveTo(width*.5,height*.45);
          ctx.lineTo(x,height*.76);
          ctx.lineTo(x*.8+width*.1,height);
          ctx.stroke();
        }
        break;
      case "impact":
        for(let i=0;i<18;i++){
          const a=i/18*tau+tempo*.18;
          const r=(.16+(i%6)*.04)*scale;
          ctx.beginPath();
          ctx.moveTo(width*.5+Math.cos(a)*r,height*.49+Math.sin(a)*r);
          ctx.lineTo(width*.5+Math.cos(a+.13)*r*2.0*power,height*.49+Math.sin(a+.13)*r*2.0*power);
          ctx.stroke();
        }
        break;
      case "runes":
        for(let ring=1;ring<=5;ring++){
          const r=scale*(.055+ring*.059);
          for(let angle=0;angle<8;angle++){
            const a=angle/8*tau+(ring%2?1:-1)*tempo*.31;
            ctx.beginPath();
            ctx.ellipse(width*.5,height*.54,r*1.25,r*.7,-.18,a,a+.59);
            ctx.stroke();
            const x=width*.5+Math.cos(a)*r*1.23;
            const y=height*.54+Math.sin(a)*r*.71;
            ctx.strokeRect(x-3,y-3,6,6);
          }
        }
        break;
      case "lightning":
        for(let i=0;i<9;i++)bolt(i/9*tau+tempo*.22,tempo*5+i*1.3,scale*(.28+i%3*.1)*power);
        break;
      case "spiral":
        for(let arm=0;arm<5;arm++){
          ctx.beginPath();
          for(let j=0;j<110;j++){
            const u=j/109;
            const a=u*tau*1.85+arm/5*tau+tempo*.86;
            const r=scale*u*.48*power;
            const x=width*.52+Math.cos(a)*r*1.31;
            const y=height*.52+Math.sin(a)*r*.71;
            if(!j)ctx.moveTo(x,y);else ctx.lineTo(x,y);
          }
          ctx.stroke();
        }
        break;
      case "sea":
        for(let i=0;i<15;i++){ctx.globalAlpha=channel?.14:(.31+i*.035);ribbon(tempo*.75,i,.031,.43,.072*power);}
        ctx.strokeStyle=channel||accent;
        ctx.beginPath();
        ctx.moveTo(width*.64,height*.51);
        ctx.lineTo(width*.68,height*.22);
        ctx.lineTo(width*.75,height*.47);
        ctx.closePath();
        ctx.stroke();
        break;
      case "fog":
        for(let i=0;i<7;i++){
          const x=width*(.12+i*.127+.09*Math.sin(tempo*.61+i));
          const y=height*(.46+.21*Math.sin(tempo*.74+i*2.2));
          const r=scale*.24*power;
          if(r<1)continue;
          const haze=ctx.createRadialGradient(x,y,0,x,y,r);
          haze.addColorStop(0,channel||color);
          haze.addColorStop(1,"#0000");
          ctx.fillStyle=haze;
          ctx.globalAlpha=channel?.05:.18;
          ctx.fillRect(x-r,y-r,r*2,r*2);
        }
        break;
    }
    if(!channel){
      ctx.fillStyle=accent;
      ctx.globalAlpha=.62;
      ctx.beginPath();
      for(const p of points){
        const drift=tempo*.065*p.velocity;
        const x=((p.x+Math.sin(tempo*.44+p.phase)*.14+1)%1)*width;
        const y=((p.y-drift)%1+1)%1*height;
        const r=(.6+p.life*1.9)*power;
        ctx.moveTo(x+r,y);
        ctx.arc(x,y,r,0,tau);
      }
      ctx.fill();
    }
    ctx.restore();
  }
  function manga() {
    if(!ink||wipe<=0||width<3||height<3)return;
    const cols=screen.width;
    const rows=screen.height;
    ink.drawImage(canvas,0,0,cols,rows);
    const pixels=ink.getImageData(0,0,cols,rows).data;
    const dx=width/cols;
    const dy=height/rows;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,width*wipe,height);
    ctx.clip();
    ctx.fillStyle="#f9f0dc";
    ctx.fillRect(0,0,width,height);
    ctx.fillStyle="#100c15";
    ctx.beginPath();
    for(let j=0;j<rows;j++)for(let i=0;i<Math.ceil(cols*wipe);i++){
      const offset=(j*cols+i)*4;
      const light=(pixels[offset]*.24+pixels[offset+1]*.66+pixels[offset+2]*.10)/255;
      const r=Math.min(dx,dy)*(.16+.32*(1-light));
      const x=i*dx+dx*.5+(j%2)*dx*.14;
      const y=j*dy+dy*.5;
      ctx.moveTo(x+r,y);
      ctx.arc(x,y,r,0,tau);
    }
    ctx.fill();
    ctx.restore();
  }
  function actionLines(t) {
    ctx.save();
    ctx.strokeStyle=show.palette[2];
    ctx.globalAlpha=act===2?.56:.22;
    ctx.lineWidth=act===2?1.6:.7;
    ctx.beginPath();
    const unit=Math.min(width,height);
    for(let i=0;i<34;i++){
      const a=i/34*tau+Math.sin(i)*.18;
      const span=((i/34+t*.37)%1)*unit*.32;
      const r=unit*.39+span;
      const x=width*.53+Math.cos(a)*r*1.5;
      const y=height*.53+Math.sin(a)*r;
      ctx.moveTo(x,y);
      ctx.lineTo(x+Math.cos(a)*unit*.16,y+Math.sin(a)*unit*.16);
    }
    ctx.stroke();
    ctx.restore();
  }
  function tick(now) {
    frame=0;
    if(!ctx||!show||document.hidden)return;
    if(previous&&!motion.matches)time+=Math.min(.035,(now-previous)/1000);
    previous=now;
    drawing(motion.matches?.85:time);
    if(split>.005){
      drawing(time,"#ef236d",split*width*.015);
      drawing(time,"#13cbf0",-split*width*.015);
    }
    actionLines(time);
    manga();
    if(scan>.005){
      ctx.fillStyle="rgba(0,0,0,"+(scan*.53)+")";
      for(let y=0;y<height;y+=4)ctx.fillRect(width*wipe,y,width*(1-wipe),1);
    }
    ctx.fillStyle="#07060b";
    ctx.fillRect(0,0,width,Math.max(4,height*.035));
    ctx.fillRect(0,height*.966,width,height*.035+1);
    if(visible&&!motion.matches)frame=requestAnimationFrame(tick);
  }
  function resume() {
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    previous=0;
    if(!document.hidden)tick(performance.now());
  }
  function size() {
    if(!ctx)return;
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    width=rect.width;
    height=rect.height;
    const ratio=Math.min(devicePixelRatio||1,1.55);
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    screen.width=Math.max(2,Math.min(115,Math.ceil(width/6)));
    screen.height=Math.max(2,Math.min(90,Math.ceil(height/6)));
    ctx.setTransform(ratio,0,0,ratio,0,0);
    resume();
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume();}).observe(canvas);
  motion.addEventListener("change",resume);
  document.addEventListener("visibilitychange",resume);
  window.cinema={ update(anime,scene,line,chroma,divider){
    if(!show||anime.id!==show.id||act!==scene){time=0;previous=0;}
    show=anime;act=scene;scan=line;split=chroma;wipe=divider;
    canvas.setAttribute("aria-label",anime.scene+" · "+anime.id.replaceAll("-"," "));
    if (!frame)resume();
  }};
  size();
})();
