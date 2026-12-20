/* Önder Ofset — baskı penceresi. Resim önce yalnızca siyah kalıpla görünür,
   sonra camgöbeği, macenta ve sarı merdaneler sırayla geçer. Fare bir lup taşır. */
(function () {
  const U = window.ONDER;
  const canvas = document.getElementById("view");
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) { U.view = null; return; }
  const VS = "#version 300 es\nout vec2 uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }";
  const FS = `#version 300 es
  precision highp float; in vec2 uv; out vec4 o;
  uniform sampler2D uPic,uCar; uniform vec2 uRes,uM,uCells,uKirp; uniform vec4 uRect; uniform vec3 uPass; uniform float uT,uAmp,uShip,uLup;
  ${U.TRAM}
  vec3 kab(vec3 c,vec2 p,float t){ vec2 a=vec2(-.01,.6408),b=vec2(1.01,.2982); vec2 k=mix(a,b,fract(t)); vec2 q=(p-k)/vec2(.058,.0754); q.x-=sin(uT*.9+t*20.)*.03*q.y; q.x+=.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return c; vec4 f=texture(uCar,q); return mix(c,f.rgb,f.a); }
  vec3 sahne(vec2 p){ p=.5+(p-.5)*uKirp; vec3 c=texture(uPic,clamp(p,0.,1.)).rgb; if(p.y>.26&&p.y<.74){ c=kab(c,p,uShip); c=kab(c,p,uShip+.42); c=kab(c,p,uShip+.74); } return c; }
  float kan(vec2 p,float a,int i,vec2 n){ mat2 R=aci(a); vec2 g=R*(p*n); vec4 k=ayir(sahne(((floor(g)+.5)*R)/n)); return nokta(i==0?k.x:i==1?k.y:i==2?k.z:k.w,g); }
  float merdane(float e,float w){ return step(e,uv.x)*step(uv.x,e+w); }
  void main(){
    float A=uRes.x/uRes.y; vec2 d=(uv-uM)*vec2(A,1.); float l=length(d)+1e-4; vec2 s=uv;
    s+=d/l*sin(l*46.-uT*9.)*exp(-l*5.5)*uAmp*.016;
    float R=.2*uLup,lu=0.; if(uLup>.01&&l<R){ float z=l/R; lu=1.; s=uM+(uv-uM)*mix(.30,1.,pow(z,6.)); }
    vec2 p=(s-uRect.xy)/uRect.zw+.5; p.y=1.-p.y;
    vec3 c=KAGIT; c*=mix(vec3(1.),MK,kan(p,AK,3,uCells));
    vec3 on=smoothstep(uPass+.0012,uPass-.0012,vec3(uv.x));
    if(on.x>.01) c*=mix(vec3(1.),MC,kan(p,AC,0,uCells)*on.x);
    if(on.y>.01) c*=mix(vec3(1.),MM,kan(p,AM,1,uCells)*on.y);
    if(on.z>.01) c*=mix(vec3(1.),MY,kan(p,AY,2,uCells)*on.z);
    // merdaneler: ıslak mürekkepli üç silindir
    for(int i=0;i<3;i++){ float e=uPass[i],w=.052; vec3 m=i==0?MC:i==1?MM:MY; if(e>-.06&&e<1.02){ float x=(uv.x-e)/w; if(x>0.&&x<1.){ float n=sqrt(max(0.,1.-pow(x*2.-1.,2.))); float sp=exp(-pow((x-.3)/.07,2.))+.4*exp(-pow((x-.74)/.04,2.)); c=m*(.30+.78*n)+sp*.6+.02*sin(uv.y*uRes.y*.6+uT*30.); } c*=1.-.35*smoothstep(1.,0.,(uv.x-e-w)/.05)*step(e+w,uv.x); c*=1.-.28*smoothstep(1.,0.,(e-uv.x)/.02)*step(uv.x,e); } }
    if(lu>.5){ float z=l/R; c*=1.-.4*smoothstep(.88,1.,z); c+=.7*smoothstep(.93,.955,z)*(1.-smoothstep(.975,1.,z))*(.55+.45*dot(normalize(d),vec2(-.6,.8))); }
    c*=1.-.62*smoothstep(.46,.02,uv.y)*(1.-lu);
    o=vec4(c,1.);
  }`;
  const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error("View:", gl.getShaderInfoLog(q)); return q; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  const u = {}; ["uPic", "uCar", "uRes", "uM", "uCells", "uKirp", "uRect", "uPass", "uT", "uAmp", "uShip", "uLup"].forEach((n) => (u[n] = gl.getUniformLocation(p, n)));
  const up = (img, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  };
  gl.uniform1i(u.uPic, 0); gl.uniform1i(u.uCar, 1);

  const V = { c: -0.1, m: -0.1, y: -0.1, amp: 0, ship: 0.2, lup: 0, mx: 0.5, my: 0.5, rect: [0.5, 0.5, 1, 1], cells: [125, 96], kirp: [1, 1] };
  U.view = {
    V,
    hazirla() { up(U.resim(), 0); up(U.kabin(), 1); },
    resize() { const d = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(canvas.clientWidth * d), h = Math.round(canvas.clientHeight * d); if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; } },
    render(t) {
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uM, V.mx, V.my); gl.uniform2fv(u.uCells, V.cells); gl.uniform2fv(u.uKirp, V.kirp); gl.uniform4fv(u.uRect, V.rect); gl.uniform3f(u.uPass, V.c, V.m, V.y);
      gl.uniform1f(u.uT, t); gl.uniform1f(u.uAmp, V.amp); gl.uniform1f(u.uShip, V.ship); gl.uniform1f(u.uLup, V.lup); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
})();
