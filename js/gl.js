/* Önder Ofset — WebGL2 motoru (kütüphanesiz)
   Sıra: mürekkep dalgası -> akan renk + gölge + kelime -> kütük / hamur / tabaka / kalıp / kutu -> yonga ve talaş -> ASCII karışımı */
(function () {
  const U = window.ONDER;
  const HALF = 1.35, DIST = 8, K = 6; // K: kütüğün dilim sayısı
  const canvas = document.getElementById("gl");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) { document.documentElement.classList.add("no-gl"); U.gfx = null; return; }
  const floatRT = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const small = Math.min(innerWidth, innerHeight) < 600;

  /* ---------- GLSL ---------- */
  const HEAD = "#version 300 es\nprecision highp float;\n";
  const NOISE = `
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return -1.+2.*fract(sin(p)*43758.5453); }
  float noise(vec3 p){ vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
    return mix(mix(mix(dot(h3(i),f),dot(h3(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(h3(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(h3(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),
      mix(mix(dot(h3(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(h3(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(h3(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(h3(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z); }`;
  const QUAD = HEAD + `out vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

  const PROJ = `
  uniform float uTime,uAspect,uScale; uniform vec3 uPos; uniform mat3 uRot;
  const float PI2=6.2831853;
  vec4 proj(vec3 w){ float z=${DIST}.-w.z; return vec4(w.x*${DIST}./(${HALF}*uAspect),w.y*${DIST}./${HALF},((z-3.)/10.*2.-1.)*z,z); }`;

  // Hamur ve tabaka: döner gövde, karelik değeriyle levhaya döner
  const BODY = `
  uniform sampler2D uProf; uniform vec3 uShape,uDim; uniform float uSq,uNoise,uBend;
  const float ROWS=${U.names.length}.;
  vec2 prof(float v){ float x=v*(${U.GLN - 1}./${U.GLN}.)+.5/${U.GLN}.;
    return mix(texture(uProf,vec2(x,(uShape.x+.5)/ROWS)).rg,texture(uProf,vec2(x,(uShape.y+.5)/ROWS)).rg,uShape.z); }
  vec3 bodyP(float u,float v){
    vec2 p=prof(v); float a=u*PI2; vec2 d=vec2(cos(a),sin(a)); d=mix(d,d/max(abs(d.x),abs(d.y)),uSq);
    vec3 q=vec3(d.x*p.x,p.y,d.y*p.x)*uDim;
    if(uNoise>.0005){ float n=noise(q*1.25+vec3(0.,-uTime*.45,uTime*.2)); n+=.34*noise(q*3.3+vec3(uTime*.25,0.,-uTime*.2))+.13*noise(q*8.+vec3(0.,uTime*.3,0.)); q+=normalize(q+vec3(1e-4))*n*uNoise*2.2; }
    if(uBend>.0005) q.z+=uBend*(sin(q.x*2.1+q.y*.8+uTime*1.1)*.55+sin(q.y*2.7-uTime*.8+q.x*.6)*.35);
    return q; }`;
  // Kütük: dilimler ayrı çizilir, doku bütün kütükte süreklidir
  const LOG = `
  uniform float uOff[${K}],uTil[${K}];
  float wob(float a){ return 1.+.035*sin(2.*a+.6)+.025*sin(3.*a+2.1)+.012*sin(5.*a+.4); }
  vec3 logP(float u,float v,float id,out vec3 solid){
    float a=u*PI2,e=v<.5?v:1.-v,r,t; if(e<.15){ r=e/.15*.965; t=0.; } else if(e<.2){ float q=(e-.15)/.05; r=.965+.035*q; t=.02*q; } else { r=1.; t=.02+(e-.2)/.6*.96; }
    if(v>.5) t=1.-t;
    float y=-1.+2.*(id+t)/${K}.; vec3 d=vec3(cos(a),0.,sin(a));
    float b=.034*noise(vec3(d.x*4.5,y*1.6,d.z*4.5))+.05*noise(vec3(d.x*1.4,y*.8,d.z*1.4)+4.);
    float R=.52*wob(-a)*(1.+b*(.35+.65*smoothstep(.85,1.,r)));
    solid=vec3(d.x*r,y,d.z*r); vec3 q=vec3(d.x*R*r,y,d.z*R*r);
    int i=int(id+.5); float c=-1.+2.*(id+.5)/${K}.,ti=uTil[i]; q.y-=c; q.xy=mat2(cos(ti),sin(ti),-sin(ti),cos(ti))*q.xy; q.y+=c+uOff[i];
    return q; }`;
  const START = `float startAt(float y,float h){ return (1.-clamp(y*.5+.5,0.,1.))*.42+h*.2; }`;

  const LIGHT = `
  uniform vec3 uC1,uC2,uC3;
  const vec3 LK=vec3(-.49,.67,.557);
  float box(vec2 p,vec2 b,float s){ vec2 d=abs(p)-b; return (1.-smoothstep(-s,s,d.x))*(1.-smoothstep(-s,s,d.y)); }
  vec3 isik(vec3 N,float wrap){ float d=clamp((dot(N,LK)+wrap)/(1.+wrap),0.,1.); return vec3(1.02,1.,.965)*d*.86+mix(uC2*.6+.12,vec3(1.),N.y*.5+.5)*.36; }
  vec3 env(vec3 d){ float a=atan(d.x,d.z); float w=box(vec2(a+.85,d.y-.34),vec2(.36,.36),.03)*(1.-box(vec2(a+.85,d.y-.34),vec2(.025,.5),.01)); return vec3(1.,.99,.97)*(w*1.5+box(vec2(a-1.15,d.y-.05),vec2(.09,.72),.04)+smoothstep(.78,.96,d.y)*.7); }`;

  const FLAT_FS = HEAD + `out vec4 o; void main(){ o=vec4(1.); }`;

  const LOG_VS = HEAD + NOISE + PROJ + LOG + `
  uniform float uGL[${K}],uGR[${K}];
  in vec2 aUV; out vec3 vN,vP,vS,vNl; out float vAo,vId;
  void main(){ float id=float(gl_InstanceID); vec3 s,s1,s2; vec3 p=logP(aUV.x,aUV.y,id,s); float e=.006,sv=aUV.y>.5?-1.:1.;
    vec3 du=logP(aUV.x+e,aUV.y,id,s1)-p,dv=(logP(aUV.x,aUV.y+e*sv,id,s2)-p)*sv; vec3 n=cross(dv,du);
    n=(aUV.y<.14||aUV.y>.86)?vec3(0.,aUV.y<.5?-1.:1.,0.):normalize(n+vec3(1e-9));
    int i=gl_InstanceID; vAo=smoothstep(.0,.16,aUV.y<.5?uGL[i]:uGR[i]); vId=id;
    vec3 w=uRot*(p*uScale)+uPos; vN=uRot*n; vNl=n; vP=w; vS=s; gl_Position=proj(w); }`;

  // Ağaç dokusu değişmez: açılışta bir kez basılır (enine kesit ve kabuk)
  const KESIT_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o; uniform float uYil;
  void main(){
    vec2 p=(uv*2.-1.)*1.08; float r=length(p),a=atan(-p.y,p.x);
    vec3 sp=vec3(p.x,0.,p.y); float w=noise(sp*3.2+2.)*.030+noise(sp*8.)*.010, rr=clamp(r+w*smoothstep(.02,.5,r),0.,1.2), q=pow(clamp(rr/.9,0.,1.3),1.064)*uYil-.05;
    float f=fract(q),fw=fwidth(q); float late=smoothstep(.2,.86,f)*(1.-smoothstep(.9,1.,f)); late=mix(late,.4,smoothstep(.5,1.3,fw));
    float yas=.7+.3*hash(vec2(floor(q),3.));
    vec3 wood=mix(vec3(.90,.59,.31),vec3(.985,.835,.60),smoothstep(.28,.64,rr)); wood=mix(wood,wood*vec3(.64,.41,.26),late*.95*yas);
    wood*=1.+.12*noise(vec3(vec2(cos(a),sin(a))*24.,rr*3.))+.14*noise(vec3(p*70.,1.))+.10*noise(vec3(p*5.,8.));
    for(int i=0;i<5;i++){ float fi=float(i),a0=.7+fi*1.31+sin(fi*4.)*.4; float da=abs(mod(a-a0+3.14159,6.2831853)-3.14159),kk=noise(vec3(r*9.,a0*5.,0.))*.05,cr=1.-smoothstep(0.,.010+.010*(1.-r),abs(da+kk)*r); wood*=1.-cr*.74*smoothstep(.03,.1,r)*(1.-smoothstep(.38+.11*fi,.55+.11*fi,r)); }
    wood*=1.-.55*(1.-smoothstep(.0,.026,rr)); wood*=1.+.04*sin(dot(p,vec2(.83,.55))*150.+noise(vec3(p*5.,2.))*5.);
    float kb=smoothstep(.895,.91,rr); wood=mix(wood,vec3(.34,.17,.09),kb*.9);
    float n=noise(vec3(vec2(cos(a),sin(a))*9.,r*14.))+.6*noise(vec3(p*26.,4.)); wood=mix(wood,mix(vec3(.13,.065,.04),vec3(.46,.27,.16),smoothstep(-.35,.45,n)),smoothstep(.925,.94,rr));
    o=vec4(wood,1.);
  }`;
  const KABUK_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o;
  void main(){ float a=uv.x*6.2831853,y=uv.y*2.-1.; vec3 d=vec3(cos(a),0.,sin(a)); vec3 b=d*vec3(1.,0.,1.);
    float s=noise(vec3(b.x*2.,y*1.2,b.z*2.))*.5; float n1=noise(vec3(b.x*6.2+s,y*1.35,b.z*6.2)),n2=noise(vec3(b.x*14.,y*4.2+s*3.,b.z*14.)),n3=noise(vec3(b.x*36.,y*16.,b.z*36.)),n4=noise(vec3(b.x*80.,y*50.,b.z*80.));
    float yar=abs(n1+n2*.34),en=smoothstep(.0,.05,abs(noise(vec3(b.x*5.,y*7.,b.z*5.))+.18)); float h=smoothstep(.01,.17,yar)*(.72+.28*en)+.30*n2+.28*n3+.12*n4;
    vec3 c=mix(vec3(.115,.055,.038),vec3(.47,.275,.17),clamp(h*1.02,0.,1.)); c=mix(c,vec3(.70,.43,.27),smoothstep(.72,1.2,h+n2*.6)*.75); c=mix(c,vec3(.52,.47,.40),smoothstep(.18,.5,noise(vec3(b.x*3.,y*2.,b.z*3.)+9.))*.35*smoothstep(.5,.9,h)); c*=.92+.55*n3+.3*n4;
    o=vec4(c,clamp(h*.6+.2,0.,1.)); }`;
  // Lif dokusu: hamur ve kağıt buradan okur
  const LIF_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o;
  void main(){ vec2 p=uv*6.; float n=0.; for(int i=0;i<5;i++){ float a=float(i)*.63+.3; vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p; q.y+=.06*sin(q.x*3.+float(i)); n+=smoothstep(.085,.0,abs(noise(vec3(q.x*2.2,q.y*22.,float(i)*7.))))*smoothstep(-.1,.25,noise(vec3(q*1.4,float(i)*3.)))*.5; }
    o=vec4(clamp(n,0.,1.),noise(vec3(p*38.,0.))*.5+.5,noise(vec3(p*11.,3.))*.5+.5,1.); }`;

  const LOG_FS = HEAD + NOISE + LIGHT + START + `
  in vec3 vN,vP,vS,vNl; in float vAo,vId; out vec4 o; uniform float uSand; uniform sampler2D uKesit,uKabuk;
  void main(){
    float a=atan(vS.z,vS.x),r=length(vS.xz);
    if(uSand>.001){ vec2 q=vec2(floor(a*26.),floor(vS.y*44.)+floor(r*9.)*7.); float h=hash(q+vId); if(uSand>startAt(vS.y,h)) discard; }
    vec3 N=normalize(vN),V=normalize(vec3(0.,0.,${DIST}.)-vP); if(dot(N,V)<0.) N=-N;
    float cap=smoothstep(.6,.75,abs(normalize(vNl).y));
    vec2 kt=vec2(a/6.2831853,vS.y*.5+.5); vec2 k2=vec2(fract(kt.x+.5)-.5,kt.y); bool d1=fwidth(kt.x)<fwidth(k2.x); vec4 kb=texture(uKabuk,d1?kt:k2); vec4 ks=texture(uKesit,vS.xz/2.16+.5);
    float hb=kb.a; vec3 c=mix(kb.rgb,ks.rgb,cap); float ao=mix(1.,mix(.22,1.,vAo),cap);
    vec3 px=dFdx(vP),py=dFdy(vP); float hx=dFdx(hb),hy=dFdy(hb); vec3 r1=cross(py,N),r2=cross(N,px); float det=dot(px,r1); vec3 g=sign(det)*(hx*r1+hy*r2); N=mix(normalize(abs(det)*N-g*.045),N,cap);
    vec3 L=isik(N,mix(.5,.22,cap)); c*=L*ao*mix(1.55,1.04,cap);
    float ndv=clamp(dot(N,V),0.,1.); c+=uC3*.16*pow(1.-ndv,3.)*(1.-cap); c+=vec3(1.,.93,.8)*pow(max(dot(reflect(-LK,N),V),0.),22.)*.10*cap*ao;
    o=vec4(c,1.);
  }`;

  const BODY_VS = HEAD + NOISE + PROJ + BODY + `
  in vec2 aUV; out vec3 vN,vP,vL; out vec2 vUv;
  void main(){ vec3 p=bodyP(aUV.x,aUV.y); float e=.004,sv=aUV.y>.5?-1.:1.;
    vec3 du=bodyP(aUV.x+e,aUV.y)-p,dv=(bodyP(aUV.x,aUV.y+e*sv)-p)*sv; vec3 n=cross(dv,du); n=length(n)<1e-8?vec3(0.,sign(p.y),0.):normalize(n);
    if(uSq>.75){ float A=p.x*2.1+p.y*.8+uTime*1.1,B=p.y*2.7-uTime*.8+p.x*.6; vec3 f=normalize(vec3(-uBend*(cos(A)*1.155+cos(B)*.21),-uBend*(cos(A)*.44+cos(B)*.945),1.)); n=normalize(mix(n,f*(sin(aUV.x*PI2)<0.?-1.:1.),smoothstep(.75,1.,uSq))); }
    vec3 w=uRot*(p*uScale)+uPos; vN=uRot*n; vP=w; vL=p; vUv=aUV; gl_Position=proj(w); }`;

  const BODY_FS = HEAD + NOISE + LIGHT + START + `
  in vec3 vN,vP,vL; in vec2 vUv; out vec4 o; uniform float uSand,uTime,uPap,uBle; uniform sampler2D uLif;
  void main(){
    if(uSand>.001){ float h=hash(floor(vUv*vec2(170.,110.))); if(uSand>startAt(vL.y,h)) discard; }
    vec3 N=normalize(vN),V=normalize(vec3(0.,0.,${DIST}.)-vP); if(dot(N,V)<0.) N=-N;
    float ndv=clamp(dot(N,V),0.,1.); vec3 ak=texture(uLif,vL.xy*.21+vec2(.0,uTime*.004)).rgb; vec2 kay=(ak.gb-.5)*.02;
    float l=max(texture(uLif,vL.xy*.42+vL.z*.2+kay+vec2(uTime*.006,0.)).r,texture(uLif,vL.yx*.31-vL.z*.15+kay).r*.8);
    vec3 ham=mix(vec3(.70,.42,.20),vec3(.975,.945,.875),uBle),wet=ham*(isik(N,.55)+.06); wet*=mix(vec3(1.04,1.02,1.),vec3(.78,.70,.60),l*(.75-.35*uBle))*(.93+.14*ak.b);
    vec3 R=reflect(-V,N); float fr=.04+.96*pow(1.-ndv,4.); wet+=env(normalize(R+vec3(ak.gb-.5,0.)*.5+(l-.3)*.10))*(.05+fr*.55)*.6; wet+=ham*.22*pow(1.-ndv,2.);
    vec3 pl=texture(uLif,vL.xy*.6).rgb; float tex=(pl.g+pl.b-1.); vec3 pap=vec3(.985,.99,1.)*(.50+.57*clamp(dot(N,normalize(vec3(-.35,.45,.85))),0.,1.))*(1.+.035*tex)*(1.-.02*pl.r);
    o=vec4(mix(wet,pap,uPap),1.);
  }`;

  // Esnek tabaka: dört film (çarpım) ya da basılı iş
  const SHEET_VS = HEAD + PROJ + `
  in vec2 aUV; out vec3 vN,vP; out vec2 vUv; uniform vec2 uDim2; uniform float uBend,uCurl;
  vec3 sP(vec2 g){ vec2 p=(g*2.-1.)*uDim2; return vec3(p,uBend*(sin(p.x*2.1+p.y*.8+uTime*1.1)*.55+sin(p.y*2.7-uTime*.8+p.x*.6)*.35)+uCurl*p.x*p.x); }
  void main(){ vec3 p=sP(aUV); float e=.01; vec3 n=normalize(cross(sP(aUV+vec2(e,0.))-p,sP(aUV+vec2(0.,e))-p)); vec3 w=uRot*(p*uScale)+uPos; vN=uRot*n; vP=w; vUv=vec2(aUV.x,1.-aUV.y); gl_Position=proj(w); }`;

  const FILM_FS = HEAD + U.TRAM + `
  in vec2 vUv; in vec3 vN,vP; out vec4 o; uniform sampler2D uTex; uniform float uInk,uAlpha,uAng; uniform vec3 uInkC; uniform vec2 uCells,uKirp;
  void main(){ vec2 n=uCells; mat2 R=aci(uAng); vec2 q=R*(vUv*n); vec2 s=((floor(q)+.5)*R)/n; vec4 k=ayir(texture(uTex,.5+(clamp(s,0.,1.)-.5)*uKirp).rgb); int i=int(uInk+.5); float cov=i==0?k.x:i==1?k.y:i==2?k.z:k.w;
    vec2 m=min(vUv,1.-vUv)*vec2(uCells.x/uCells.y,1.); float in_=step(.028,min(m.x,m.y)); float d=nokta(cov,q)*in_;
    float ed=1.-smoothstep(.0,.006,min(m.x,m.y));
    vec2 z=vec2(vUv.x*uCells.x/uCells.y-.06,vUv.y-.014); for(int j=0;j<5;j++) d=max(d,(1.-smoothstep(.007,.0085,length(z-vec2(float(j)*.026,0.))))*(j==i?1.:.25));
    vec3 film=mix(vec3(1.),vec3(.93,.95,.97),uAlpha); o=vec4(mix(vec3(1.),mix(film,uInkC,max(d,ed*.8)),uAlpha),1.); }`;

  const FOTO_FS = HEAD + LIGHT + U.TRAM + `
  in vec2 vUv; in vec3 vN,vP; out vec4 o; uniform sampler2D uTA,uTB,uBack; uniform float uM; uniform vec2 uCells;
  vec3 im(vec2 p){ float e=uM*1.5-.25; float w=smoothstep(e-.08,e+.08,p.x*.8+p.y*.2); return mix(texture(uTB,p).rgb,texture(uTA,p).rgb,w); }
  void main(){
    vec3 N=normalize(vN),V=normalize(vec3(0.,0.,${DIST}.)-vP); bool front=dot(N,V)>0.; if(!front) N=-N;
    vec2 a=vec2(uCells.x/uCells.y,1.); vec2 p=vUv; vec3 c=KAGIT;
    if(front){
      vec2 b=vec2(.035)/a; vec2 q=(p-b)/(1.-2.*b); float in_=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
      vec2 qc=clamp(q,0.,1.); float e=uM*1.5-.25,d=abs(p.x*.8+p.y*.2-e); float h=(1.-smoothstep(.05,.34,d))*step(.001,uM)*step(uM,.999);
      vec3 ph=im(qc); if(h>.002){ vec3 t=KAGIT; float A[4]=float[4](AC,AM,AY,AK); vec3 I[4]=vec3[4](MC,MM,MY,MK); for(int i=0;i<4;i++){ mat2 R=aci(A[i]); vec2 g=R*(q*uCells*.62); vec4 k=ayir(im(clamp(((floor(g)+.5)*R)/(uCells*.62),0.,1.))); float cov=i==0?k.x:i==1?k.y:i==2?k.z:k.w; t*=mix(vec3(1.),I[i],nokta(cov,g)); } ph=mix(ph,t,h); }
      c=mix(c,ph,in_);
      vec2 z=vec2((1.-vUv.x)*a.x-.05,vUv.y-(1.-.0165)); for(int j=0;j<4;j++){ float m=1.-smoothstep(.0075,.009,length(z-vec2(float(3-j)*.026,0.))); c=mix(c,j==0?MC:j==1?MM:j==2?MY:MK,m); }
    } else { vec2 q=vec2((1.-vUv.x-.5)*a.x,vUv.y-.5)/.56+.5; if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) c=mix(c,vec3(.894,.008,.172),texture(uBack,q).a); }
    float l=.50+.56*clamp(dot(N,normalize(vec3(-.35,.5,.8))),0.,1.); c*=l; c+=env(reflect(-V,N))*.07*(front?1.:.3);
    o=vec4(c,1.);
  }`;

  const CARTON_VS = HEAD + PROJ + `in vec3 aP,aN; in vec2 aT; out vec3 vN,vP; out vec2 vUv; void main(){ vec3 w=uRot*(aP*uScale)+uPos; vN=uRot*aN; vP=w; vUv=aT; gl_Position=proj(w); }`;
  const CARTON_FS = HEAD + NOISE + LIGHT + `
  in vec3 vN,vP; in vec2 vUv; out vec4 o; uniform sampler2D uArt; uniform float uFire;
  void main(){ vec4 t=texture(uArt,vUv); vec3 N=normalize(vN),V=normalize(vec3(0.,0.,${DIST}.)-vP); bool front=dot(N,V)>0.; if(!front) N=-N; vec3 c;
    if(uFire>.5){ if(t.a>.5) discard; c=front?vec3(.97,.975,.985):vec3(.8,.78,.75); }
    else { c=front?t.rgb:vec3(.80,.775,.74)*(1.+.12*noise(vec3(vUv*160.,0.))); }
    c*=(.60+.52*max(dot(N,vec3(-.339,.533,.775)),0.))*mix(vec3(1.),uC3,.08)*(front?1.:.80); if(front){ float f=pow(1.-clamp(dot(N,V),0.,1.),4.); c+=env(reflect(-V,N))*(.10+.4*f); }
    o=vec4(c,1.); }`;

  // Testere: ince disk, dişleri gölgelendiricide kesilir
  const BLADE_VS = HEAD + PROJ + `
  uniform vec4 uBlade[${K - 1}]; out vec2 vB; out vec3 vP; out vec3 vN; flat out float vSp;
  void main(){ vec2 c=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; vec4 b=uBlade[gl_InstanceID]; vB=c*1.12; vec3 q=vec3(b.x+c.x*1.12*.92,b.y,c.y*1.12*.92); vec3 w=uRot*(q*uScale)+uPos; vP=w; vN=uRot*vec3(0.,1.,0.); vSp=b.w; gl_Position=b.z>.5?proj(w):vec4(2.,2.,2.,1.); }`;
  const BLADE_FS = HEAD + LIGHT + `
  in vec2 vB; in vec3 vP,vN; flat in float vSp; out vec4 o; uniform float uTime;
  void main(){ float r=length(vB),a=atan(vB.y,vB.x),sp=uTime*vSp; float n=30.; float f=fract((a+sp)/6.2831853*n); float edge=.93+.07*pow(f,1.3)*step(f,.86); float w=fwidth(r)*1.2;
    float al=1.-smoothstep(edge-w,edge+w,r); float s=abs(mod(a+sp,1.2566)-.6283); al*=1.-(1.-smoothstep(.012,.02,s*r))*smoothstep(.66,.68,r)*(1.-smoothstep(.88,.9,r)); if(al<.02) discard;
    float b=.5+.5*cos(2.*a+.9),b2=.5+.5*cos(2.*a+2.6); float m=.34+.62*pow(b,5.)+.22*pow(b2,9.); m*=1.+.045*sin(r*260.); m*=.92+.08*smoothstep(.15,.9,r);
    vec3 c=vec3(m*.97,m,m*1.03); c=mix(c,vec3(1.),smoothstep(.925,.95,r)*.35); float ring=smoothstep(.3,.306,r)*(1.-smoothstep(.334,.34,r)); c=mix(c,vec3(.07,.07,.09),(1.-smoothstep(.2,.206,r))+ring);
    c=mix(c,uC3,.07); o=vec4(c,al); }`;

  const DUST_VS = HEAD + NOISE + PROJ + `
  in vec4 aS; out vec3 vC; out float vA,vR; uniform vec4 uBlade[${K - 1}]; uniform float uAct[${K - 1}],uPx;
  void main(){ int j=int(aS.x*${K - 1}.); float act=uAct[j]; vec4 b=uBlade[j]; float t=fract(uTime*(.5+aS.y*.6)+aS.z*7.31);
    float h1=fract(aS.w*13.7),h2=fract(aS.w*91.3),h3_=fract(aS.w*417.9),h4=fract(aS.z*53.1);
    float lx=mix(.5,max(-.5,b.x-.92),h1*h1),lz=(h2-.2)*.95*sqrt(max(.26-lx*lx,.01))*1.8;
    vec3 p=uRot*(vec3(lx,b.y,lz)*uScale)+uPos; vec3 v=vec3((h3_-.5)*1.5-.35,.35+1.5*h4*h4,.35+h2*1.2); p+=v*t*.95*uScale; p.y-=1.9*t*t*uScale; p.xy+=.05*vec2(sin(t*9.+h1*20.),cos(t*7.+h2*20.))*t;
    gl_Position=proj(p); vA=step(h4*.96+.02,act)*(1.-smoothstep(.65,1.,t)); vC=mix(vec3(.99,.86,.64),vec3(.82,.55,.30),h3_*h3_); vR=h1*6.28+t*9.; gl_PointSize=uPx*(.35+1.25*h3_*h3_*h3_)*(${DIST}./gl_Position.w); if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`;
  const DUST_FS = HEAD + `in vec3 vC; in float vA,vR; out vec4 o; void main(){ vec2 p=gl_PointCoord-.5; p=mat2(cos(vR),sin(vR),-sin(vR),cos(vR))*p; float g=(1.-smoothstep(.40,.46,abs(p.x)))*(1.-smoothstep(.15,.21,abs(p.y))); if(g<.1) discard; o=vec4(vC,g*vA); }`;

  const FLOW_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o; uniform float uTime,uAspect; uniform vec3 uC1,uC2,uC3;
  void main(){ vec2 p=vec2(uv.x*uAspect,uv.y); float t=uTime*.05; vec2 q=vec2(noise(vec3(p*.9,t)),noise(vec3(p*.9+7.,t*1.1)));
    float n1=noise(vec3(p*.8+q*1.5,t*.8)),n2=noise(vec3(p*1.15-q*1.8+3.,t*1.4)); vec3 c=mix(uC2,uC1,smoothstep(-.32,.22,n1)); o=vec4(mix(c,uC3,smoothstep(.02,.46,n2)*.9),0.); }`;

  const BLUR_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir; void main(){ float s=0.,w=0.; for(int i=-5;i<=5;i++){ float g=exp(-float(i*i)*.09); s+=texture(uTex,uv+uDir*float(i)).r*g; w+=g; } o=vec4(s/w); }`;

  const BG_FS = HEAD + `
  float wob(float a,float b){ return sin(a)*.5+sin(a*2.3+b)*.3+sin(a*4.7-b*1.7)*.2; }
  in vec2 uv; out vec4 o;
  uniform sampler2D uFlow,uWave,uText,uGolge; uniform float uTime,uAspect,uWord,uDrip,uHasWave,uGS; uniform vec2 uTexel;
  uniform vec3 uC2,uC3,uWordCol; uniform float uL[13],uE[12],uM[13],uH[12]; uniform int uN; uniform vec2 uTY;
  void main(){
    vec2 g=vec2(0.); float sp=0.;
    if(uHasWave>.5){
      float a=texture(uWave,uv-vec2(uTexel.x,0.)).r,b=texture(uWave,uv+vec2(uTexel.x,0.)).r,c=texture(uWave,uv-vec2(0.,uTexel.y)).r,d=texture(uWave,uv+vec2(0.,uTexel.y)).r;
      g=vec2(b-a,d-c); vec3 n=normalize(vec3(-g*6.,1.)); sp=clamp(pow(max(dot(n,normalize(vec3(-.45,.6,.7))),0.),26.)-.0035,0.,1.);
    }
    vec3 c=texture(uFlow,uv+g*vec2(.5/uAspect,.5)).rgb; float m=0.;
    if(uWord>.002){
      vec2 w=uv+g*.16; w.x+=uDrip*wob(w.y*5.+w.x*2.,uTime*.3)*.035; float fall=wob(w.x*17.,1.5)*.5+.5; fall*=fall;
      for(int i=0;i<12;i++){ if(i>=uN) break;
        if(w.x>=uL[i]&&w.x<uE[i]){ float hh=uTY.y*uH[i]*(1.+uDrip*fall*2.4),top=uTY.x+uTY.y*uH[i]*.5,ty=(top-w.y)/max(hh,1e-4),tx=mix(uM[i],uM[i+1],(w.x-uL[i])/max(uE[i]-uL[i],1e-4)); if(ty>0.&&ty<1.&&uH[i]>.01) m=textureLod(uText,vec2(tx,ty),0.).r; } }
      m=smoothstep(.28,.72,m)*uWord;
    }
    c=mix(c,uWordCol,m);
    float s=texture(uGolge,uv+vec2(-.016,.05*1.)+g*.1).r*uGS; c=mix(c,mix(uC2*.42,c*vec3(.50,.47,.52),.5),s*.62);
    c+=sp*mix(vec3(1.),uC3,.3)*.5; o=vec4(c,m*.5);
  }`;

  const WAVE_FS = HEAD + `
  in vec2 uv; out vec4 o; uniform sampler2D uPrev; uniform vec2 uTexel; uniform vec4 uHit,uRing; uniform float uAspect;
  void main(){ vec2 s=texture(uPrev,uv).rg; float n=texture(uPrev,uv+vec2(uTexel.x,0.)).r+texture(uPrev,uv-vec2(uTexel.x,0.)).r+texture(uPrev,uv+vec2(0.,uTexel.y)).r+texture(uPrev,uv-vec2(0.,uTexel.y)).r;
    float h=(n*.5-s.g)*.978; vec2 d=(uv-uHit.xy)*vec2(uAspect,1.); h+=uHit.z*exp(-dot(d,d)*900.); vec2 e=(uv-uRing.xy)*vec2(uAspect,1.); float r=length(e)-uRing.w; h+=uRing.z*exp(-r*r*700.); o=vec4(clamp(h,-1.,1.),s.r,0.,1.); }`;

  const COPY_FS = HEAD + `in vec2 uv; out vec4 o; uniform sampler2D uScene; void main(){ o=texture(uScene,uv); }`;

  const POST_FS = HEAD + NOISE + `
  in vec2 uv; out vec4 o; uniform sampler2D uScene,uGlyph; uniform vec2 uRes,uCell,uMouse; uniform float uAscii,uLens,uGN,uTime,uAspect; uniform vec3 uC1,uC2,uInk;
  void main(){
    vec4 s=texture(uScene,uv); vec3 c=s.rgb;
    if(uAscii>.001||uLens>.001){
      vec2 f=gl_FragCoord.xy,id=floor(f/uCell),cc=(id+.5)*uCell/uRes; float h=hash(id+3.1),sweep=clamp(uAscii*2.2-(1.-cc.y)*1.1-.05,0.,1.1);
      float d=length((cc-uMouse)*vec2(uAspect,1.)),lens=0.; if(uLens>.001&&d<.34){ d+=noise(vec3(cc*vec2(uAspect,1.)*7.,uTime*.6))*.09; lens=uLens*(1.-smoothstep(.13,.24,d)); }
      if(h<max(sweep,lens)){
        vec2 q=uCell*.25/uRes; vec4 a=(texture(uScene,cc+q)+texture(uScene,cc-q)+texture(uScene,cc+vec2(q.x,-q.y))+texture(uScene,cc+vec2(-q.x,q.y)))*.25;
        vec3 base=mix(uC1,uC2,.55); float isV=smoothstep(.6,.95,a.a),isT=smoothstep(.2,.45,a.a)*(1.-isV),dif=length(a.rgb-base);
        float v=isV>.3?clamp(.16+dif*.95,0.,1.):(isT>.3?.62+.25*h:(h>.965?.1:0.)); v+=(hash(id+floor(uTime*6.+h*9.))-.5)*.08*step(.01,v);
        float ix=floor(clamp(v,0.,.999)*uGN),g=texture(uGlyph,vec2((ix+fract(f.x/uCell.x))/uGN,1.-fract(f.y/uCell.y))).r;
        vec3 gc=isV>.3?mix(uInk,a.rgb,.45):uInk; c=mix(mix(s.rgb,base*.92,max(isV,isT)),gc,g);
      }
    }
    c+=(hash(gl_FragCoord.xy+fract(uTime))-.5)/180.; o=vec4(c,1.);
  }`;

  const SAND_VS = HEAD + NOISE + PROJ + BODY + LOG + START + `
  in vec4 aS; out vec3 vC; out float vA,vG,vR,vT; uniform float uSand,uPx,uGN,uWet,uLog; uniform vec2 uMouseW;
  void main(){
    float h=fract(sin(dot(aS.zw,vec2(12.9898,78.233)))*43758.5453); vec3 local,sl; float sy; if(uLog>.5){ local=logP(aS.x,aS.y,floor(h*97.1-floor(h*97.1)<0.?0.:fract(h*97.1)*${K}.),sl); sy=sl.y; } else { local=bodyP(aS.x,aS.y); sy=local.y; }
    vec3 a=uRot*(local*uScale)+uPos; float st=startAt(sy,h),k=clamp((uSand-st)/.38,0.,1.),W=${HALF}*uAspect,x=(aS.z-.5)*2.*W*1.12,z=(aS.w-.5)*2.6;
    float dune=.2*sin(x*1.15+.8)+.1*sin(x*2.7+z*1.4)+.05*sin(x*6.+z*3.); vec3 b=vec3(x,-1.06+dune+z*.07-h*h*.42,z); float kk=k*k*k,air=sin(k*3.14159); vec3 p=mix(a,b,vec3(kk*k,k*k,kk));
    vec3 f=vec3(noise(a*1.3+vec3(uTime*.25,h*4.,0.)),noise(a*1.3+vec3(5.,uTime*.2,h*3.)),noise(a*1.1+vec3(h*3.,2.,uTime*.2))); p+=f*air*vec3(.95,.7,1.1); p.y+=air*.1*h;
    p.xy+=vec2(sin(uTime*.7+h*40.),cos(uTime*.6+h*70.))*.006*k; vec2 m=p.xy-uMouseW; p.xy+=normalize(m+1e-4)*exp(-dot(m,m)*9.)*.2*k;
    gl_Position=proj(p); vA=smoothstep(0.,.04,k); if(uSand<=.001) vA=0.; float t=fract(h*17.3);
    vC=t<.5?vec3(.99,.84,.60):t<.72?vec3(.86,.60,.34):t<.86?vec3(.55,.33,.19):t<.975?vec3(1.,.96,.90):vec3(.95,.10,.20); vC=mix(vC,mix(vec3(1.,.97,.90),vec3(.93,.80,.58),h),uWet); vC*=.80+.28*fract(h*7.);
    vG=floor(fract(h*53.)*uGN*.7+uGN*.22); vT=fract(h*29.)<.2?1.:0.; vR=h*60.+air*5.*(h-.4)+uTime*.2*(h-.5)*(1.-k); gl_PointSize=uPx*(.42+.85*h*h+.35*air)*(vT>.5?.95:1.15)*(${DIST}./gl_Position.w); if(vA<.01) gl_Position=vec4(2.,2.,2.,1.);
  }`;
  const SAND_FS = HEAD + `
  in vec3 vC; in float vA,vG,vR,vT; out vec4 o; uniform sampler2D uGlyph; uniform float uGN;
  void main(){ vec2 p=gl_PointCoord; float g,s=1.; if(vT>.5) g=texture(uGlyph,vec2((vG+p.x)/uGN,p.y)).r; else { p-=.5; p=mat2(cos(vR),sin(vR),-sin(vR),cos(vR))*p; g=(1.-smoothstep(.40,.46,abs(p.x)))*(1.-smoothstep(.17,.23,abs(p.y+.04*sin(p.x*9.+vR)))); s=.86+.14*step(.0,sin(p.y*60.))+p.y*.5; }
    if(g<.12) discard; o=vec4(vC*s,g*vA); }`;

  const CARD_FS = HEAD + U.TRAM + `
  in vec2 uv; out vec4 o; uniform sampler2D uTex; uniform vec2 uOdak,uPtr; uniform float uOran,uKart,uT,uHot;
  vec2 kap(vec2 p){ vec2 k=uOran>uKart?vec2(uKart/uOran,1.):vec2(1.,uOran/uKart); return mix(k*.5,1.-k*.5,uOdak)+(p-.5)*k; }
  vec3 im(vec2 p){ return texture(uTex,clamp(kap(p),0.,1.)).rgb; }
  void main(){
    vec2 p=vec2(uv.x,1.-uv.y); vec2 a=vec2(uKart,1.); vec2 d=(p-uPtr)*a; float l=length(d),R=.27*uHot,lu=0.; vec2 q=p;
    if(uHot>.01&&l<R){ float z=l/R; lu=1.; q=uPtr+(p-uPtr)*mix(.42,1.,pow(z,5.)); }
    vec2 n=a*62.; float foto=smoothstep(.74,1.,uT)*(1.-lu); vec3 c=KAGIT; float A[4]=float[4](AK,AC,AM,AY); vec3 I[4]=vec3[4](MK,MC,MM,MY);
    if(foto<.999){ for(int i=0;i<4;i++){ float t0=float(i)*.15,e=clamp((uT-t0)/.34,0.,1.)*1.15; float on=smoothstep(e,e-.04,p.y+.02*sin(p.x*9.+float(i)*2.)); mat2 M=aci(A[i]); vec2 g=M*(q*n); vec4 k=ayir(im(((floor(g)+.5)*M)/n)); float cov=i==0?k.w:i==1?k.x:i==2?k.y:k.z; c*=mix(vec3(1.),I[i],nokta(cov,g)*max(on,lu)); } }
    c=mix(c,im(p),foto);
    if(lu>.5){ float z=l/R; c*=1.-.35*smoothstep(.86,1.,z); c+=.55*smoothstep(.9,.95,z)*(1.-smoothstep(.96,1.,z))*(.5+.5*dot(normalize(d+1e-4),vec2(-.6,-.8))); }
    o=vec4(c,1.);
  }`;

  /* ---------- yardımcılar ---------- */
  function prog(vs, fs, attribs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error("Shader:", gl.getShaderInfoLog(s), src.slice(40, 160));
      gl.attachShader(p, s);
    });
    (attribs || []).forEach((a, i) => gl.bindAttribLocation(p, i, a));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error("Program:", gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace("[0]", "")] = { loc: gl.getUniformLocation(p, a.name), type: a.type, size: a.size }; }
    return { p, u };
  }
  const blank = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, blank); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  let unit = 0;
  function use(pr, ...sets) {
    gl.useProgram(pr.p); unit = 0;
    for (const vals of sets) for (const k in vals) {
      const u = pr.u[k]; if (!u) continue; const v = vals[k];
      switch (u.type) {
        case gl.FLOAT: u.size > 1 ? gl.uniform1fv(u.loc, v) : gl.uniform1f(u.loc, v); break;
        case gl.INT: gl.uniform1i(u.loc, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(u.loc, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(u.loc, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(u.loc, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.loc, false, v); break;
        case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v || blank); gl.uniform1i(u.loc, unit++); break;
      }
    }
  }
  function tex(w, h, int, fmt, type, data, filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, int, w, h, 0, fmt, type, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const aniso = gl.getExtension("EXT_texture_filter_anisotropic");
  function pic(img) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t;
  }
  function fbo(t) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return f; }
  function targets(w, h) {
    const T = { w, h, t: [], f: [], g: [], gf: [], fw: Math.max(40, Math.round(w / 9)), fh: Math.max(40, Math.round(h / 9)), gw: Math.max(40, Math.round(w / 7)), gh: Math.max(40, Math.round(h / 7)) };
    T.flow = floatRT ? tex(T.fw, T.fh, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null) : tex(T.fw, T.fh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); T.ff = fbo(T.flow);
    for (let i = 0; i < 2; i++) { T.t[i] = i ? null : tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); if (!i) T.f[i] = fbo(T.t[i]); T.g[i] = tex(T.gw, T.gh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); T.gf[i] = fbo(T.g[i]); }
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    T.ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms);
    T.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.RGBA8, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, T.rc);
    T.rd = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, T.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, T.rd);
    return T;
  }
  function drop(T) {
    if (!T) return; gl.deleteTexture(T.t[0]); gl.deleteFramebuffer(T.f[0]); T.g.forEach((t) => gl.deleteTexture(t)); T.gf.forEach((f) => gl.deleteFramebuffer(f));
    gl.deleteTexture(T.flow); gl.deleteFramebuffer(T.ff); gl.deleteFramebuffer(T.ms); gl.deleteRenderbuffer(T.rc); gl.deleteRenderbuffer(T.rd);
  }
  const tri = () => { gl.bindVertexArray(null); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  /* ---------- geometri ---------- */
  function grid(nu, nv) {
    const verts = new Float32Array((nu + 1) * (nv + 1) * 2), idx = new Uint32Array(nu * nv * 6); let i = 0;
    for (let j = 0; j <= nv; j++) for (let k = 0; k <= nu; k++) { verts[i++] = k / nu; verts[i++] = j / nv; } i = 0;
    for (let j = 0; j < nv; j++) for (let k = 0; k < nu; k++) { const a = j * (nu + 1) + k, b = a + 1, c = a + nu + 1; idx.set([a, b, c, b, c + 1, c], i); i += 6; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return (inst) => { gl.bindVertexArray(vao); inst ? gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0, inst) : gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_INT, 0); };
  }
  const M = { govde: grid(small ? 104 : 136, small ? 100 : 120), dilim: grid(small ? 72 : 96, 40), kagit: grid(40, 32) };
  const points = (n, lo) => {
    const s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i += 4) { s[i] = Math.random(); s[i + 1] = lo + Math.random() * (1 - lo); s[i + 2] = Math.random(); s[i + 3] = Math.random(); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    return () => { gl.bindVertexArray(vao); gl.drawArrays(gl.POINTS, 0, n); };
  };
  M.yonga = points(small ? 13000 : 30000, 0.06); M.talas = points(small ? 2200 : 4200, 0);
  const kvao = gl.createVertexArray(), kbuf = gl.createBuffer(); gl.bindVertexArray(kvao); gl.bindBuffer(gl.ARRAY_BUFFER, kbuf); gl.bufferData(gl.ARRAY_BUFFER, U.koli(0), gl.DYNAMIC_DRAW); const KN = U.koli(0).length / 8;
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); });
  // düz tabaka artığı (bıçağın dışı)
  const fvao = gl.createVertexArray(); gl.bindVertexArray(fvao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  { const b = U.KUTU, hw = b.w / 2 + 0.09, hh = b.h / 2 + 0.09, q = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], d = []; [0, 1, 2, 0, 2, 3].forEach((i) => d.push(q[i][0], q[i][1], 0, 0, 0, 1, q[i][0] / b.w + 0.5, 0.5 - q[i][1] / b.h)); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); }
  [[0, 3, 0], [1, 3, 12], [2, 2, 24]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); }); gl.bindVertexArray(null);

  const row = {}, pd = new Float32Array(U.GLN * U.names.length * 2);
  U.names.forEach((n, j) => { row[n] = j; U.gl[n].forEach((p, i) => { pd[(j * U.GLN + i) * 2] = p[0]; pd[(j * U.GLN + i) * 2 + 1] = p[1]; }); });
  const profTex = tex(U.GLN, U.names.length, gl.RG16F, gl.RG, gl.FLOAT, pd);

  const P = {
    kutuk: prog(LOG_VS, LOG_FS, ["aUV"]), kutukG: prog(LOG_VS, FLAT_FS, ["aUV"]), govde: prog(BODY_VS, BODY_FS, ["aUV"]), govdeG: prog(BODY_VS, FLAT_FS, ["aUV"]),
    film: prog(SHEET_VS, FILM_FS, ["aUV"]), foto: prog(SHEET_VS, FOTO_FS, ["aUV"]), fotoG: prog(SHEET_VS, FLAT_FS, ["aUV"]), koli: prog(CARTON_VS, CARTON_FS, ["aP", "aN", "aT"]), koliG: prog(CARTON_VS, FLAT_FS, ["aP", "aN", "aT"]),
    bicak: prog(BLADE_VS, BLADE_FS), bicakG: prog(BLADE_VS, HEAD + `in vec2 vB; out vec4 o; void main(){ if(length(vB)>.96) discard; o=vec4(1.); }`), talas: prog(DUST_VS, DUST_FS, ["aS"]), yonga: prog(SAND_VS, SAND_FS, ["aS"]),
    flow: prog(QUAD, FLOW_FS), blur: prog(QUAD, BLUR_FS), bg: prog(QUAD, BG_FS), wave: prog(QUAD, WAVE_FS), copy: prog(QUAD, COPY_FS), post: prog(QUAD, POST_FS), card: prog(QUAD, CARD_FS)
  };
  // sabit dokular
  function bas(fs, w, h, wrapS, u) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const f = fbo(t), p = prog(QUAD, fs);
    gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); use(p, u || {}); tri(); gl.deleteFramebuffer(f); gl.deleteProgram(p.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrapS); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrapS); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
  }
  const DOKU = { kesit: bas(KESIT_FS, small ? 1024 : 1536, small ? 1024 : 1536, gl.CLAMP_TO_EDGE, { uYil: U.YIL }), kabuk: bas(KABUK_FS, small ? 1024 : 2048, small ? 512 : 1024, gl.REPEAT), lif: bas(LIF_FS, 1024, 1024, gl.MIRRORED_REPEAT) };

  /* ---------- dokular ---------- */
  const R = { resim: null, baski: null, amblem: null, foto: {} };
  function textures() { // yazı tipleri yüklendikten sonra
    R.resim = pic(U.resim()); R.baski = pic(U.kutuBaski());
    const c = document.createElement("canvas"); c.width = c.height = 512; U.amblem(c.getContext("2d"), 256, 256, 250, "#fff"); R.amblem = pic(c);
  }
  const foto = (id) => { const f = U.fotolar[id]; if (!f) return null; return R.foto[id] || (R.foto[id] = pic(f.img)); };

  /* ---------- ASCII atlası: karakterler mürekkep yoğunluğuna göre sıralanır ---------- */
  const CW = 40, CH = 64; let glyphTex = null, GN = 1;
  function buildGlyphs() {
    const set = Array.from("·.:-~+=ıiöonderfstkuKO1993#%&@"), c = document.createElement("canvas"); c.width = CW; c.height = CH;
    const x = c.getContext("2d", { willReadFrequently: true });
    const draw = (ctx, ch, ox) => { ctx.fillStyle = "#fff"; ctx.font = `700 ${CH * 0.74}px Martian, Consolas, monospace`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(ch, ox + CW / 2, CH * 0.53, CW); };
    const ink = set.map((ch) => { x.clearRect(0, 0, CW, CH); draw(x, ch, 0); const d = x.getImageData(0, 0, CW, CH).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; return [ch, s]; }).sort((a, b) => a[1] - b[1]);
    const a = document.createElement("canvas"); GN = ink.length + 1; a.width = CW * GN; a.height = CH; const y = a.getContext("2d");
    y.fillStyle = "#000"; y.fillRect(0, 0, a.width, CH); ink.forEach(([ch], i) => draw(y, ch, (i + 1) * CW));
    if (glyphTex) gl.deleteTexture(glyphTex); glyphTex = tex(a.width, CH, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, a);
  }

  /* ---------- Kelime: her harf kendi hücresinde, genişliği yaylı ---------- */
  const word = { tex: tex(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])), n: 0, M: new Float32Array(13), L: new Float32Array(13), E: new Float32Array(12), gap: 0, gapAt: 0, H: new Float32Array(12).fill(1), w: [], vw: [], vh: [], text: "", aspect: 3 };
  const wc = document.createElement("canvas"), wx = wc.getContext("2d");
  function setWord(text, narrow) {
    const W = small ? 1400 : 2560, H = small ? 700 : 1100; wc.width = W; wc.height = H;
    wx.fillStyle = "#000"; wx.fillRect(0, 0, W, H); wx.fillStyle = "#fff"; wx.textBaseline = "alphabetic"; wx.font = `800 200px Anybody, "Arial Black", sans-serif`; if ("fontStretch" in wx) wx.fontStretch = narrow ? "condensed" : "extra-expanded";
    const ch = Array.from(text), adv = ch.map((c) => wx.measureText(c).width), tot = adv.reduce((a, b) => a + b, 0), m = wx.measureText(text), asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent, sx = (W - 8) / tot, sy = (H - 24) / (asc + desc);
    let x = 4; word.M[0] = 0; ch.forEach((c, i) => { wx.setTransform(sx, 0, 0, sy, x, 12 + asc * sy); wx.fillText(c, 0, 0); x += adv[i] * sx; word.M[i + 1] = x / W; }); wx.setTransform(1, 0, 0, 1, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, word.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, wc);
    word.n = ch.length; word.text = text; word.aspect = tot / (asc + desc); word.base = adv.map((a) => a / tot); word.w = word.base.slice(); word.vw = adv.map(() => 0); word.vh = adv.map(() => 0);
  }

  /* ---------- durum ---------- */
  const S = {
    a: "kutuk", b: "kutuk", mix: 0, x: 0, y: 0, s: 1, rx: 0, ry: 0, rz: 0, dim: null, dik: false,
    noise: 0, bend: 0, pap: 0, ble: 0, cut: 0, hold: 0, crack: 0, heal: 0, toz: 0, sand: 0, film: 0, fold: 0, fire: 0, golge: 1,
    c1: [1, 0, 0], c2: [0.6, 0, 0], c3: [1, 0.3, 0.4], ink: [1, 1, 1], word: 1, wordCol: [1, 1, 1], drip: 0, ascii: 0, lens: 0, wy: 0.5, wh: 0.6, wx: 0.02
  };
  const ptr = { x: 0.5, y: 0.5, px: 0.5, py: 0.5, sx: 0.5, sy: 0.5, live: 0 }, ring = { z: 0, r: 0, x: 0.5, y: 0.5 };
  let main = null, waves = [], wi = 0, quality = 1, acc = 0, W = 0, H = 0, time = 0;
  const CARD = [small ? 440 : 600, small ? 520 : 710];

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, small ? 2 : 1.5) * quality, w = Math.max(2, Math.round(canvas.clientWidth * dpr)), h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    U.gfx.dpr = dpr; if (w === W && h === H) return;
    W = w; H = h; canvas.width = w; canvas.height = h; drop(main); main = targets(w, h);
    if (floatRT) { waves.forEach((o) => { gl.deleteTexture(o.t); gl.deleteFramebuffer(o.f); }); const a = w / h, ww = a > 1 ? 240 : Math.round(240 * a), wh = a > 1 ? Math.round(240 / a) : 240; waves = [0, 1].map(() => { const t = tex(ww, wh, gl.RG16F, gl.RG, gl.HALF_FLOAT, null), f = fbo(t); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); return { t, f, w: ww, h: wh }; }); }
  }
  function rot(rx, ry, rz) { // Rz * Rx * Ry, sütun öncelikli
    const [a, b, c, d, e, f] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
    return new Float32Array([e * c - f * b * d, f * c + e * b * d, -a * d, -f * a, e * a, b, e * d + f * b * c, f * d - e * b * c, a * c]);
  }
  const c01 = (v) => Math.max(0, Math.min(1, v)), span = (v, a, b) => c01((v - a) / (b - a)), geri = (t) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);

  // Kesim: beş testere sırayla iner, geçtiği yerde dilimler ayrılır
  const KES = { off: new Float32Array(K), til: new Float32Array(K), gl: new Float32Array(K), gr: new Float32Array(K), bl: new Float32Array((K - 1) * 4), act: new Float32Array(K - 1), on: false };
  function kesim(s) {
    const gap = [], mx = s.dik ? 0.1 : 0.17; let tot = 0; KES.on = false;
    for (let j = 0; j < K - 1; j++) {
      let v = span(s.cut, (K - 2 - j) * 0.12, (K - 2 - j) * 0.12 + 0.5), g = mx * (v > 0 ? geri(span(v, 0.3, 0.62)) : 0);
      if (j === 2) { const q = s.hold * 0.37 + s.crack * 0.63; if (q > v) v = q; g = Math.max(g, 0.62 * geri(span(s.crack, 0.02, 0.5)) * (s.crack > 0 ? 1 : 0)); }
      const bx = 1.72 - 3.44 * v, vis = v > 0.005 && v < 0.995 && !(j === 2 && s.heal) ? 1 : 0; if (vis) KES.on = true;
      const c = bx - 0.92 < 0.5 && bx > 0.2 ? 1 : 0; KES.act[j] = c * vis * s.toz; KES.bl.set([bx, 0, vis, 4.5 + j * 0.3], j * 4); gap.push(g); tot += g;
    }
    let o = -tot / 2; for (let i = 0; i < K; i++) { KES.off[i] = o; KES.gl[i] = i ? gap[i - 1] : 1; KES.gr[i] = i < K - 1 ? gap[i] : 1; const q = Math.min(1, ((gap[i - 1] || 0) + (gap[i] || 0)) / 0.34); KES.til[i] = Math.sin(i * 2.3 + 0.7) * 0.055 * q; if (i < K - 1) { KES.bl[i * 4 + 1] = -1 + (2 * (i + 1)) / K + o + gap[i] / 2; o += gap[i]; } }
    return tot;
  }

  const INKS = [["film", 3, [0.07, 0.07, 0.09], 0.7854], ["film", 0, [0, 0.63, 0.885], 0.2618], ["film", 1, [0.9, 0, 0.49], 1.309], ["film", 2, [1, 0.9, 0.02], 0]];
  let koliF = -1;
  function nesne(T, s, g) { // g: gölge geçişi
    const aspect = T.w / T.h, t = s.mix < 0.5 ? s.a : s.b, pos = [s.x, s.y, 0], R0 = rot(s.rx, s.ry, s.rz), base = { uTime: time, uAspect: aspect, uScale: s.s, uPos: pos, uRot: R0, uC1: s.c1, uC2: s.c2, uC3: s.c3 };
    const kat = t === "kutuk" || t === "koli" || t === "foto" ? t : "govde";
    if (kat === "kutuk") {
      const k = { uOff: KES.off, uTil: KES.til, uGL: KES.gl, uGR: KES.gr, uSand: s.sand, uKesit: DOKU.kesit, uKabuk: DOKU.kabuk };
      if (s.sand < 0.66) { use(g ? P.kutukG : P.kutuk, base, k); M.dilim(K); }
      if (KES.on && s.sand < 0.01) { gl.bindVertexArray(null); if (!g) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); use(g ? P.bicakG : P.bicak, base, { uRot: rot(s.rx, 0, s.rz), uBlade: KES.bl }); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, K - 1); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
    } else if (kat === "govde") {
      const d = U.tabaka(s.dik), sh = { uProf: profTex, uShape: [row[s.a] === undefined ? row[s.b] : row[s.a], row[s.b] === undefined ? row[s.a] : row[s.b], s.mix] };
      const A = s.a === "tabaka" ? 1 : 0, B = s.b === "tabaka" ? 1 : 0, q = A + (B - A) * s.mix, z = Math.pow(1 - q, 1.6), dim = [1 + (d[0] - 1) * q, 1 + (d[1] - 1) * q, 0.004 + 0.996 * z];
      if (s.sand < 0.66) { use(g ? P.govdeG : P.govde, base, sh, { uDim: dim, uSq: q * q * (3 - 2 * q), uNoise: s.noise, uBend: s.bend, uSand: s.sand, uPap: s.pap, uBle: s.ble, uLif: DOKU.lif }); M.govde(); }
      if (s.film > 0.001 && !g) { // dört film: çarpımla üst üste
        const ac = s.film <= 1 ? s.film : 1, git = Math.max(0, s.film - 1), e = ac * ac * (3 - 2 * ac), dz = 0.36 * e * (1 - git * 0.85); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.DST_COLOR, gl.ZERO, gl.ZERO, gl.ONE); gl.depthMask(false);
        INKS.forEach(([, i, c, ang], n) => {
          const a = c01(ac * 2.6 - (3 - n) * 0.4), yan = n ? git * git : 0, L = [(n - 1.5) * -0.10 * e * (1 - git), (n - 1.5) * 0.05 * e * (1 - git), (3 - n) * dz + 0.012], dir = [0, -1, 0, 1][n];
          const w = [R0[0] * L[0] + R0[3] * L[1] + R0[6] * L[2], R0[1] * L[0] + R0[4] * L[1] + R0[7] * L[2], R0[2] * L[0] + R0[5] * L[1] + R0[8] * L[2]];
          use(P.film, base, { uPos: [s.x + w[0] * s.s + dir * yan * 4.4, s.y + w[1] * s.s + (n === 2 ? yan * 3.4 : 0), w[2] * s.s], uDim2: d, uBend: 0, uCurl: 0, uTex: R.resim, uInk: i, uInkC: c, uAng: ang, uAlpha: a, uCells: [d[0] * U.TRAMSIK, d[1] * U.TRAMSIK], uKirp: s.dik ? [0.592, 1] : [1, 1] }); M.kagit();
        });
        gl.disable(gl.BLEND); gl.depthMask(true);
      }
    } else if (kat === "koli") {
      if (koliF !== s.fold) { koliF = s.fold; gl.bindBuffer(gl.ARRAY_BUFFER, kbuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, U.koli(s.fold)); }
      use(g ? P.koliG : P.koli, base, { uArt: R.baski, uFire: 0 }); gl.bindVertexArray(kvao); gl.drawArrays(gl.TRIANGLES, 0, KN);
      if (s.fire < 1 && s.fold < 0.02 && !g) { const q = s.fire * s.fire; use(P.koli, base, { uArt: R.baski, uFire: 1, uPos: [s.x - q * 0.3, s.y - q * 4.2, -0.02 - q * 0.6], uRot: rot(s.rx - q * 1.1, s.ry, s.rz + q * 0.35) }); gl.bindVertexArray(fvao); gl.drawArrays(gl.TRIANGLES, 0, 6); }
    } else {
      use(g ? P.fotoG : P.foto, base, { uDim2: s.dim, uBend: s.bend, uCurl: s.curl || 0, uTA: foto(s.fa), uTB: foto(s.fb), uBack: R.amblem, uM: s.fm, uCells: [s.dim[0] * 120, s.dim[1] * 120] }); M.kagit();
    }
    return kat;
  }

  function drawScene(T, s) {
    const aspect = T.w / T.h, t = s.mix < 0.5 ? s.a : s.b, gor = s.s > 0.01 && Math.abs(s.y) < HALF + 1.5 * s.s;
    if (t === "kutuk") { const tot = kesim(s); s.uzun = 1 + tot / 2; }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.viewport(0, 0, T.fw, T.fh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, T.ff); use(P.flow, { uTime: time, uAspect: aspect, uC1: s.c1, uC2: s.c2, uC3: s.c3 }); tri();
    const gs = gor ? s.golge * (1 - c01(s.sand * 2.2)) : 0;
    if (gs > 0.01) { // gölge: küçük siluet, iki yönde bulanık
      gl.viewport(0, 0, T.gw, T.gh); gl.bindFramebuffer(gl.FRAMEBUFFER, T.gf[0]); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); nesne(T, s, true);
      for (let i = 0; i < 2; i++) { const r = i ? 0.8 : 1.7; gl.bindFramebuffer(gl.FRAMEBUFFER, T.gf[1]); use(P.blur, { uTex: T.g[0], uDir: [r / T.gw, 0] }); tri(); gl.bindFramebuffer(gl.FRAMEBUFFER, T.gf[0]); use(P.blur, { uTex: T.g[1], uDir: [0, r / T.gh] }); tri(); }
    }
    gl.viewport(0, 0, T.w, T.h); gl.bindFramebuffer(gl.FRAMEBUFFER, T.f[0]); const wv = waves.length ? waves[wi] : null;
    use(P.bg, { uFlow: T.flow, uWave: wv ? wv.t : blank, uText: word.tex, uGolge: T.g[0], uGS: gs, uHasWave: wv ? 1 : 0, uTexel: wv ? [1 / wv.w, 1 / wv.h] : [0.01, 0.01], uTime: time, uAspect: aspect, uWord: s.word, uDrip: s.drip || 0, uC2: s.c2, uC3: s.c3, uWordCol: s.wordCol || s.ink, uL: word.L, uE: word.E, uM: word.M, uH: word.H, uN: word.n, uTY: [(s.wy || 0.5) + (s.wo || 0), (s.wh || 0.5) * (s.wk || 1)] }); tri();
    if (gor) {
      const tam = s.sand > 0.001 || (t === "kutuk" && KES.on) || s.film > 0 || (t === "koli" && s.fold < 0.02), r = (t === "kutuk" ? (s.uzun || 1) + 0.25 : t === "koli" ? 1.9 : 1.35) * s.s + 0.1, u = T.h / 2 / HALF, c0 = (v, m) => Math.max(0, Math.min(m, Math.round(v)));
      const b = tam ? [0, 0, T.w, T.h] : [c0(T.w / 2 + (s.x - r) * u, T.w), c0(T.h / 2 + (s.y - r) * u, T.h), c0(T.w / 2 + (s.x + r) * u, T.w), c0(T.h / 2 + (s.y + r) * u, T.h)];
      gl.enable(gl.SCISSOR_TEST); gl.scissor(b[0], b[1], Math.max(1, b[2] - b[0]), Math.max(1, b[3] - b[1]));
      gl.bindFramebuffer(gl.FRAMEBUFFER, T.ms); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); use(P.copy, { uScene: T.t[0] }); tri();
      gl.enable(gl.DEPTH_TEST); nesne(T, s, false);
      const R0 = rot(s.rx, s.ry, s.rz), ortak = { uTime: time, uAspect: aspect, uScale: s.s, uPos: [s.x, s.y, 0] };
      gl.depthMask(false); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (s.sand > 0.001) {
        const log = t === "kutuk" ? 1 : 0, q = row[t] || 0;
        use(P.yonga, ortak, { uRot: R0, uProf: profTex, uShape: [q, q, 0], uDim: [1, 1, 1], uSq: 0, uNoise: s.noise, uBend: 0, uOff: KES.off, uTil: KES.til, uLog: log, uSand: s.sand, uWet: s.wet || 0, uPx: (small ? 8.5 : 10) * U.gfx.dpr, uGN: GN, uGlyph: glyphTex, uMouseW: ptr.live ? [(ptr.sx * 2 - 1) * HALF * aspect, (ptr.sy * 2 - 1) * HALF] : [99, 99] }); M.yonga();
      }
      if (t === "kutuk" && KES.on && s.toz > 0.01 && s.sand < 0.01) { use(P.talas, ortak, { uRot: rot(s.rx, 0, s.rz), uBlade: KES.bl, uAct: KES.act, uPx: (small ? 7 : 9) * U.gfx.dpr }); M.talas(); }
      gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.f[0]); gl.blitFramebuffer(b[0], b[1], b[2], b[3], b[0], b[1], b[2], b[3], gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.disable(gl.SCISSOR_TEST);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, T.w, T.h); const c = (small ? 8 : 10) * U.gfx.dpr;
    use(P.post, { uScene: T.t[0], uGlyph: glyphTex, uRes: [T.w, T.h], uCell: [c, c * 1.6], uMouse: [ptr.sx, ptr.sy], uAscii: s.ascii, uLens: s.lens * ptr.live, uGN: GN, uTime: time, uAspect: aspect, uC1: s.c1, uC2: s.c2, uInk: s.ink }); tri();
  }

  function stepWaves() {
    if (!waves.length) return; const speed = Math.min(1, Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py) * 14), cur = waves[wi], nxt = waves[1 - wi];
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.viewport(0, 0, cur.w, cur.h); gl.bindFramebuffer(gl.FRAMEBUFFER, nxt.f);
    use(P.wave, { uPrev: cur.t, uTexel: [1 / cur.w, 1 / cur.h], uHit: [ptr.x, ptr.y, ptr.live * speed * 0.16, 0], uRing: [ring.x, ring.y, ring.z, ring.r], uAspect: W / H }); tri(); wi = 1 - wi; ring.z = 0; ptr.px = ptr.x; ptr.py = ptr.y;
  }
  // Harf genişlikleri: hedefe yay ile gider
  function springWord(dt, targetW, targetH, stiff) {
    const k = stiff || 120, damp = 9, n = word.n, h = Math.min(dt, 0.033); let sum = 0;
    for (let i = 0; i < n; i++) { word.vw[i] += ((targetW[i] - word.w[i]) * k - word.vw[i] * damp) * h; word.w[i] = Math.max(0.0005, word.w[i] + word.vw[i] * h); sum += word.w[i]; word.vh[i] += ((targetH[i] - word.H[i]) * k - word.vh[i] * damp) * h; word.H[i] = Math.max(0, word.H[i] + word.vh[i] * h); }
    let x = S.wx; const sp = 1 - S.wx * 2 - word.gap; word.L[0] = x;
    for (let i = 0; i < n; i++) { x += (word.w[i] / Math.max(sum, 1e-4)) * sp; word.E[i] = x; if (word.gap && i === word.gapAt - 1) { word.gapX = x + word.gap / 2; x += word.gap; } word.L[i + 1] = x; }
  }
  function render(dt) {
    time += dt; ptr.sx += (ptr.x - ptr.sx) * Math.min(1, dt * 9); ptr.sy += (ptr.y - ptr.sy) * Math.min(1, dt * 9);
    acc = Math.min(acc + dt, 0.05); while (acc >= 1 / 60) { stepWaves(); acc -= 1 / 60; } drawScene(main, S);
  }
  // Kart: fotoğraf dört renkte basılır, sonuç 2B tuvale kopyalanır
  function renderCard(p, t, ptrC, hot, ctx) {
    const f = U.fotolar[p.foto], x = foto(p.foto); if (!x || !f) return false; const w = Math.min(W, ctx.canvas.width), h = Math.min(H, ctx.canvas.height);
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    use(P.card, { uTex: x, uOdak: p.odak, uOran: f.w / f.h, uKart: ctx.canvas.width / ctx.canvas.height, uT: t, uHot: hot, uPtr: ptrC }); tri();
    ctx.drawImage(canvas, 0, H - h, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height); return true;
  }

  U.gfx = {
    S, ptr, ring, word, HALF, CARD, dpr: 1, resize, render, renderCard, setWord, springWord, buildGlyphs, textures,
    get time() { return time; },
    calibrate() {
      const px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), keep = time;
      for (let i = 0; i < 12; i++) render(0.001); sync(); const t0 = performance.now(); for (let i = 0; i < 8; i++) render(0.001); sync();
      const ms = (performance.now() - t0) / 8; time = keep; if (ms > 11.5) { quality = Math.max(0.6, Math.sqrt(11.5 / ms)); resize(); } return { ms, quality };
    },
    lower() { if (quality > 0.55) { quality *= 0.82; resize(); return true; } return false; }
  };
})();
