(() => {
  const vertex = `#version 300 es
precision highp float;
out vec2 vUv;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  vUv = p;
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const common = `
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 id = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(id), hash(id + vec2(1,0)), f.x),
    mix(hash(id + vec2(0,1)), hash(id + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0.0;
  float amp = .53;
  mat2 orbit = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < 3; ++i) {
    sum += amp * noise(p);
    p = orbit * p * 2.07 + 9.3;
    amp *= .49;
  }
  return sum;
}
float shock(vec2 uv, vec3 click, float aspect) {
  float radius = length((uv - click.xy) * vec2(aspect,1));
  float age = click.z;
  return exp(-abs(radius - age * .72) * 47.0) * exp(-age * 3.6) * step(.001,age);
}
float vignette(vec2 uv) {
  return clamp(1.0 - dot((uv-.5)*vec2(1.15,1.28),(uv-.5)*vec2(1.15,1.28)), 0.0, 1.0);
}
`;

  const atmosphere = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uClick;
uniform vec3 uThemeColor;
${common}
float emberLayer(vec2 p, float scale, float rate) {
  vec2 q = p * scale + vec2(uTime * .12, -uTime * rate);
  vec2 cell = floor(q);
  float seed = hash(cell);
  vec2 center = vec2(hash(cell + 1.9), hash(cell + 7.3)) * .66 + .17;
  vec2 d = (fract(q) - center) * vec2(1.0,.57);
  float flash = .35 + .65 * pow(.5 + .5 * sin(seed * 41.3 + uTime * (1.0 + seed)), 3.0);
  return (exp(-dot(d,d)*240.0) + .19*exp(-dot(d,d)*45.0)) * step(.79,seed)*flash;
}
void main() {
  vec2 uv = vUv;
  float aspect = uResolution.x / uResolution.y;
  vec2 p = (uv-.5)*vec2(aspect,1);
  vec2 cursor = uPointer - .5;
  vec2 drift = vec2(uTime*.065,-uTime*.048);
  vec2 b = p * 3.0 + cursor*.46;
  vec2 warp = vec2(fbm(b+drift),fbm(b+vec2(4.7,9.2)-drift));
  float fog = fbm(b + (warp-.5)*2.35 + drift);
  float grain = hash(gl_FragCoord.xy + floor(uTime*26.0));
  float pulse = shock(uv,uClick,aspect);
  float aperture = exp(-length(p-vec2(.22,.07)) * 1.68);
  vec3 color = vec3(.018,.016,.028) + uThemeColor * aperture * (.11 + .54*pow(fog,1.85));
  for (int i=0; i<4; ++i) {
    float fi = float(i);
    float center = -.63 + fi*.37 + sin(uTime*.27+fi)*.12 + cursor.x*.16;
    float lane = p.x-center-(1.0-uv.y)*(.22+fi*.082);
    float beam = exp(-abs(lane) / (.021+(1.0-uv.y)*.080));
    color += mix(uThemeColor, vec3(.86,.83,.96),.29) * beam * (.05+fog*.16) * uv.y;
  }
  float flare = exp(-abs(uv.y-.39-cursor.y*.12)*79.0)
    * exp(-abs(p.x-.33)*1.8) * (.16+fog*.24);
  float embers = emberLayer(p,18.0,.58) + emberLayer(p+.31,29.0,1.3)*.55 + emberLayer(p+.78,43.0,1.75)*.29;
  color += mix(uThemeColor,vec3(1,.81,.65),.37) * (embers*.63+flare*.39+pulse*.25);
  color = color * vignette(uv) + grain*.025;
  outColor = vec4(color,1);
}`;

  const episode = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uPointer;
uniform vec3 uClick;
uniform vec3 uThemeColor;
uniform int uMode;
uniform float uSplit;
uniform float uScanlines;
uniform float uChromatic;
uniform float uZoom;
uniform float uEnergy;
${common}
vec3 paint(vec2 uv) {
  float aspect = uResolution.x/uResolution.y;
  vec2 p = (uv-.5)*vec2(aspect,1) / uZoom;
  vec2 center = (uPointer-.5)*vec2(aspect,1)*.33;
  vec2 v=p-center;
  float r=length(v);
  float a=atan(v.y,v.x);
  float t=uTime*(.58+uEnergy*.72);
  float atmosphere = fbm(p*4.0 + vec2(t*.18,t*.09));
  float accent = 0.0;
  float detail = 0.0;
  if (uMode == 0 || uMode == 6) {
    float sea = uMode == 6 ? 1.0 : 0.0;
    float wave=p.y+sin(p.x*7.5+t*(1.0-sea*.2))*(.105-sea*.062)+sin(p.x*15.0-t*1.25)*.035;
    accent=pow(.5+.5*cos(wave*(66.0+sea*29.0)),12.0)*exp(-abs(wave)*4.8);
    detail=pow(.5+.5*sin(wave*44.0+p.x*3.0),6.0)*exp(-abs(p.y+.24)*5.0);
  } else if (uMode == 1) {
    float col=floor((p.x+1.4)*15.0);
    float tower=fract((p.x+1.4)*15.0);
    float height = .12+hash(vec2(col,8))* .37;
    accent = (1.0-smoothstep(.016,.048,min(tower,1.0-tower))) * (1.0-step(height,p.y+.27));
    detail = pow(.5+.5*sin((p.y+noise(vec2(col,t*.18))*.023)*73.0),15.0)*.24;
  } else if (uMode == 2) {
    accent=pow(.5+.5*sin(r*31.0-a*6.0-t*4.1),16.0)*exp(-r*2.4);
    detail=pow(.5+.5*sin(a*13.0+r*9.0+t),18.0)*smoothstep(.08,.35,r);
  } else if (uMode == 3) {
    accent=pow(.5+.5*cos(r*96.0),21.0)*(.64+.36*cos(a*9.0+t));
    detail=pow(.5+.5*cos(a*12.0-t),24.0)*pow(.5+.5*sin(r*58.0),5.0);
  } else if (uMode == 4) {
    float angle=a + (noise(vec2(r*48.0,floor(t*11.0)*.284))-.5)*.63;
    accent=pow(.5+.5*cos(angle*12.0+r*2.5+t*.8),29.0)*exp(-r*1.8);
    detail=pow(.5+.5*cos(angle*8.0-t*2.0),36.0)*(.52+.48*sin(t*11.0));
  } else if (uMode == 5) {
    accent=pow(.5+.5*sin(a*5.0-r*38.0+t*1.7),15.0)*exp(-r*1.75);
    detail=pow(.5+.5*cos(a*5.0-r*23.0+t),18.0)*smoothstep(.11,.41,r);
  } else {
    vec2 q=p*5.0+vec2(-t*.12,t*.09);
    float mist=fbm(q+vec2(atmosphere*2.4,fbm(q+6.3)));
    accent=pow(mist,3.0)*2.1;
    detail=pow(.5+.5*sin(a*5.0+r*14.0+mist*5.0),12.0)*exp(-r*2.4)*.65;
  }
  vec2 sparkCell=floor(p*44.0+vec2(t*.48,-t*.94));
  vec2 sparkPosition=fract(p*44.0+vec2(t*.48,-t*.94))-.5;
  float spark=exp(-dot(sparkPosition,sparkPosition)*52.0)*step(.91,hash(sparkCell));
  vec3 ground=vec3(.024,.020,.037)+uThemeColor*(atmosphere*.24+accent*.61)*( .77+.25*uEnergy);
  ground+=mix(uThemeColor,vec3(1,.77,.55),.45)*(detail*.35+spark*.49);
  return ground;
}
void main() {
  vec2 uv=vUv;
  float aspect=uResolution.x/uResolution.y;
  float pulse=shock(uv,uClick,aspect);
  vec3 color;
  if (uv.x < uSplit) {
    float pitch=max(4.0,uResolution.y/94.0);
    vec2 pixel=uv*uResolution;
    vec2 inkUV=(floor(pixel/pitch)+.5)*pitch/uResolution;
    vec3 sampled=paint(inkUV);
    float luminance=dot(sampled,vec3(.2126,.7152,.0722));
    float paperInk=clamp(smoothstep(.016,.95,luminance),0.0,1.0);
    float radius=.16+.49*(1.0-paperInk);
    vec2 dotPosition=fract(pixel/pitch)-.5;
    float dotEdge=length(dotPosition);
    float mask=1.0-smoothstep(radius-.06,radius+.065,dotEdge);
    float paper=.96+.032*hash(floor(pixel));
    color=vec3(mix(paper,.034,mask));
  } else {
    vec2 lens=uv-.5;
    vec2 sceneUv=.5+lens*(1.0+dot(lens,lens)*uScanlines*.16);
    vec2 delta=normalize(lens+vec2(.0001))*uChromatic*(.003+.022*dot(lens,lens)+pulse*.016);
    color=paint(sceneUv);
    if (uChromatic>.002) color=vec3(paint(sceneUv+delta).r,color.g,paint(sceneUv-delta).b);
    vec2 speed=(sceneUv-uPointer)*vec2(aspect,1);
    float angle=atan(speed.y,speed.x);
    float distance=length(speed);
    float ray = pow(.5+.5*cos(angle*49.0+sin(angle*7.0)*2.5),27.0);
    float streak = ray*smoothstep(.14,.85,distance)*(.26+.74*pow(.5+.5*sin(distance*22.0-uTime*13.0),5.0));
    color += mix(uThemeColor,vec3(1,.90,.81),.28)*(streak*.69*uEnergy+pulse*.32);
    color*= (1.0-uScanlines*(.115+.105*sin(gl_FragCoord.y*1.72))) * vignette(uv);
    color+=hash(gl_FragCoord.xy+floor(uTime*29.0))*.014;
  }
  outColor=vec4(color,1);
}`;

  function programFor(gl, fragment) {
    const stages = [];
    let program;
    try {
      for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader = gl.createShader(kind);
        if (!shader) throw Error("Criação de shader indisponível.");
        stages.push(shader);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      }
      program = gl.createProgram();
      for (const shader of stages) gl.attachShader(program,shader);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      return program;
    } catch (error) {
      if (program) gl.deleteProgram(program);
      console.warn("BRAnimes: Canvas 2D ativo.",error.message);
      return null;
    } finally {
      for (const shader of stages) gl.deleteShader(shader);
    }
  }

  const rgb = color => [1,3,5].map(i=>parseInt(color.slice(i,i+2),16)/255);
  const motion = window.studio.motion;

  function layer(canvas, fragment, draw2D, pointerSurface = canvas.parentElement) {
    let gl;
    try { gl = canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false}); } catch { /* 2D still available. */ }
    let program, locations, vao;
    let context, spare;
    let frame = 0, previous = null, width = 0, height = 0, ratio = 1, visible = false;
    const state={
      time:0, theme:rgb("#e11d48"), themeTarget:rgb("#e11d48"),
      pointer:[.56,.49], pointerTarget:[.56,.49], click:[.5,.5,99],
      split:.46, scan:.44, chroma:.25, zoom:1, energy:.86, mode:0
    };
    function prepare() {
      if (!gl) return false;
      program=programFor(gl,fragment);
      if (!program) return false;
      gl.useProgram(program);
      vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      locations=Object.fromEntries(
        ["uTime","uResolution","uPointer","uClick","uThemeColor","uMode","uSplit","uScanlines","uChromatic","uZoom","uEnergy"]
          .map(name=>[name,gl.getUniformLocation(program,name)])
      );
      return true;
    }
    function fallback() {
      if (!spare) {
        spare=document.createElement("canvas");
        spare.className="graphics-fallback";
        spare.setAttribute("aria-hidden","true");
        canvas.after(spare);
        context=spare.getContext("2d",{alpha:false});
      }
      canvas.classList.add("graphics-muted");
      spare.hidden=false;
    }
    if (!prepare()) fallback();

    function move(event) {
      const r=canvas.getBoundingClientRect();
      if (!r.width||!r.height) return;
      state.pointerTarget=[
        Math.max(0,Math.min(1,(event.clientX-r.left)/r.width)),
        Math.max(0,Math.min(1,1-(event.clientY-r.top)/r.height))
      ];
      if (motion.matches) queue();
    }
    function pulse() {
      if (motion.matches) return;
      state.click=[...state.pointerTarget,.001];
      queue();
    }
    pointerSurface.addEventListener("pointermove",move,{passive:true});
    pointerSurface.addEventListener("pointerdown",event=>{ move(event);pulse(); },{passive:true});
    function resize() {
      const rect=canvas.getBoundingClientRect();
      if (!rect.width||!rect.height) return;
      width=rect.width;
      height=rect.height;
      // Diffuse light needs fewer samples than the foreground artwork.
      const budget=canvas.id==="beams" ? 110000 : 540000;
      ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(budget/Math.max(1,width*height)));
      const physicalWidth=Math.round(width*ratio);
      const physicalHeight=Math.round(height*ratio);
      if(canvas.width!==physicalWidth||canvas.height!==physicalHeight){
        canvas.width=physicalWidth;
        canvas.height=physicalHeight;
      }
      if (spare && (spare.width!==physicalWidth||spare.height!==physicalHeight)) {
        spare.width=physicalWidth;
        spare.height=physicalHeight;
      }
      if (program) gl.viewport(0,0,canvas.width,canvas.height);
      queue();
    }
    function queue() {
      if (!frame && visible && !document.hidden && (program||context)) frame=requestAnimationFrame(tick);
    }
    function tick(now) {
      frame=0;
      if (!width||!height||document.hidden) return;
      const reduced=motion.matches;
      const dt=previous===null ? 0 : Math.min(.05,(now-previous)/1000);
      previous=now;
      if (!reduced) {
        state.time+=dt;
        state.click[2]=Math.min(99,state.click[2]+dt);
      } else state.click[2]=99;
      const ease=reduced ? 1 : 1-Math.exp(-dt*7);
      const steer=reduced ? 1 : 1-Math.exp(-dt*13);
      state.theme=state.theme.map((value,i)=>value+(state.themeTarget[i]-value)*ease);
      state.pointer=state.pointer.map((value,i)=>value+(state.pointerTarget[i]-value)*steer);
      if (program) {
        gl.useProgram(program);
        gl.bindVertexArray(vao);
        gl.uniform1f(locations.uTime,state.time);
        gl.uniform2f(locations.uResolution,canvas.width,canvas.height);
        gl.uniform2fv(locations.uPointer,state.pointer);
        gl.uniform3fv(locations.uClick,state.click);
        gl.uniform3fv(locations.uThemeColor,state.theme);
        gl.uniform1i(locations.uMode,state.mode);
        for (const [name,value] of [["uSplit",state.split],["uScanlines",state.scan],["uChromatic",state.chroma],["uZoom",state.zoom],["uEnergy",state.energy]]) {
          gl.uniform1f(locations[name],value);
        }
        gl.drawArrays(gl.TRIANGLES,0,3);
      } else if (context) {
        context.setTransform(ratio,0,0,ratio,0,0);
        draw2D(context,width,height,state);
      }
      if (!reduced) queue();
    }
    function stop() {
      if (frame) cancelAnimationFrame(frame);
      frame=0;
      previous=null;
    }
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;
      if (!visible) stop();
      else { resize(); queue(); }
    }).observe(canvas);
    document.addEventListener("visibilitychange",()=>{
      if (document.hidden) stop();
      else queue();
    });
    motion.addEventListener("change",()=>{ stop();queue(); });
    canvas.addEventListener("webglcontextlost",event=>{
      event.preventDefault();
      program=null;
      fallback();
      resize();
    });
    canvas.addEventListener("webglcontextrestored",()=>{
      if (prepare()) {
        canvas.classList.remove("graphics-muted");
        if (spare) spare.hidden=true;
      }
      resize();
    });
    resize();
    return {
      state, pulse,
      theme(color) { state.themeTarget=rgb(color);queue(); },
      update(values) { Object.assign(state,values);queue(); }
    };
  }
  window.neoGraphics={ atmosphere,episode,layer };
})();
