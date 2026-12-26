export const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.03+7.)*.28+vn(p*4.1+3.)*.17;}
`;
/** one travelling light, shaped like the Flora emblem, shared by every surface in the scene */
export const LIGHT = /* glsl */ `
uniform sampler2D uEmb; uniform vec4 uG; uniform vec3 uGp; uniform vec4 uS; uniform float uAmb;
float gobo(vec2 p){ vec2 d=p-uG.xy; float c=cos(uG.w),s=sin(uG.w); d=mat2(c,-s,s,c)*d; vec2 uv=d/(uG.z*1.3)+.5;
 float a=0.; if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){ for(int i=0;i<4;i++){vec2 o=vec2(i%2,i/2)-.5; a+=textureLod(uEmb,uv+o*.006*exp2(uGp.y*.55),uGp.y).a*.25;} }
 return (a+exp(-dot(d,d)/(uG.z*uG.z)*7.)*uGp.z)*uGp.x; }
float soft(vec2 p){ vec2 d=(p-uS.xy)/uS.z; return exp(-dot(d,d))*uS.w; }
float lightAt(vec2 p){ return gobo(p)+soft(p); }
`;
export const STUDIO = /* glsl */ `
float studio(vec3 r){ float a=atan(r.x,r.z); float s=smoothstep(.2,.0,abs(a-.75))*smoothstep(-.5,.5,r.y+.35)+.55*smoothstep(.12,.0,abs(a+1.05))*smoothstep(-.6,.4,r.y+.3); return s+pow(max(r.y,0.),6.)*.35; }
`;
export const SILK_V = `varying vec3 vP; varying vec2 vU; uniform vec2 uSize; void main(){ vU=(uv-.5)*uSize; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
export const SILK_F = /* glsl */ `
varying vec3 vP; varying vec2 vU; uniform float uT,uScale,uDepth,uSpec,uRefl,uWall; uniform vec3 uCol,uTint; uniform vec4 uBox[7]; uniform int uNB; uniform vec2 uShadowDir;
${NOISE}${LIGHT}
float H(vec2 p){ p*=uScale; float a=fbm(p*.45+vec2(0.,uT*.03)); vec2 q=p+vec2(a*2.6,a*1.5+uT*.02);
 float x=q.x*1.7+q.y*.9+fbm(q*.5+3.)*4.2; float f=.5+.5*sin(x); f=pow(f,1.7); float f2=.5+.5*sin(x*2.3+vn(q*1.2)*5.+q.y*1.4);
 float g=smoothstep(.2,.8,vn(q*vec2(.7,.4)+4.)); return f*.62*(.35+g)+f2*.16*g+vn(q*vec2(1.1,.6))*.55; }
float sdB(vec2 p,vec4 b){ vec2 d=p-b.xy; float c=cos(b.w),s=sin(b.w); d=mat2(c,-s,s,c)*d; d=abs(d)-b.z; return length(max(d,0.))+min(max(d.x,d.y),0.); }
void main(){
 vec2 P=vU; float e=.035/uScale; float h=H(P); vec2 g=vec2(H(P+vec2(e,0))-h,H(P+vec2(0,e))-h)/e*uDepth/ (1./uScale) ;
 vec2 lp = uWall>.5? vP.xy : vP.xz;
 vec3 T= vec3(1,0,0), B= uWall>.5? vec3(0,1,0):vec3(0,0,-1), N0= uWall>.5? vec3(0,0,1):vec3(0,1,0);
 vec3 N=normalize(N0-T*g.x-B*g.y); vec3 V=normalize(cameraPosition-vP);
 vec3 L=normalize(uWall>.5? vec3(uG.x*.4+2.5,5.,6.)-vec3(0,vP.y*.3,0) : vec3(uG.x-vP.x-2.5,6.,uG.y-vP.z-4.));
 vec3 Hh=normalize(L+V); float nl=max(dot(N,L),0.), nh=max(dot(N,Hh),0.);
 float li=lightAt(lp);
 float sp=pow(nh,26.)*.42+pow(nh,90.)*.5; float fr=pow(1.-max(dot(N,V),0.),3.);
 float sh=1.; for(int i=0;i<7;i++){ if(i>=uNB)break; float d=sdB(lp-uShadowDir*.0,uBox[i]); float d2=sdB(lp-uShadowDir,uBox[i]); sh*=mix(.12,1.,smoothstep(-.1,.42,d))*mix(.45,1.,smoothstep(-.35,.9,d2)); }
 float ao=uWall>.5&&uCol.x>.3?1.:mix(.25,1.25,smoothstep(.25,1.35,h)); vec3 c=ao*(uCol*(nl*nl*1.25+.05)*(li+uAmb)+uTint*sp*uSpec*(li*.75+uAmb*.6))+uTint*fr*uRefl*(uAmb+li*.3);
 c*=sh; gl_FragColor=vec4(c,1.); }
`;
export const LID_V = `varying vec3 vP,vN; varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
export const LID_F = /* glsl */ `
varying vec3 vP,vN; varying vec2 vU; varying float vD; uniform sampler2D uMap; uniform vec4 uUV; uniform float uGain,uName,uT,uFocus,uDof,uSweep,uIn;
${LIGHT}${STUDIO}
vec3 smp(vec2 uv){ float c=clamp(abs(vD-uFocus)*uDof,0.,5.); if(c<.15) return texture2D(uMap,uv).rgb; vec3 s=vec3(0); for(int i=0;i<9;i++){ float a=float(i)*2.4,r=sqrt(float(i)/9.); s+=textureLod(uMap,clamp(uv+vec2(cos(a),sin(a))*r*c*.007,.004,.996),c*.75).rgb;} return s/9.; }
void main(){ vec2 uv=uUV.xy+vU*uUV.zw; vec3 t=pow(smp(uv),vec3(2.2)); float l=dot(t,vec3(.33)); t=mix(vec3(l),t,.35*step(.4,normalize(vN).y));
 vec3 N=normalize(vN),V=normalize(cameraPosition-vP); float up=max(N.y,0.); float li=mix(soft(vP.xz)*1.6+.25*uGp.x*exp(-dot(vP.xz-uG.xy,vP.xz-uG.xy)/(uG.z*uG.z)*3.),lightAt(vP.xz),step(.4,up)); float side=1.-up;
 vec3 R=reflect(-V,N); float fr=.04+.5*pow(1.-max(dot(N,V),0.),4.);
 vec3 c=t*uGain*(uAmb*1.2+li*mix(.55,1.,up)); 
 float nm=smoothstep(.13,.3,l)*uName; float sw=exp(-pow((vU.x*.8+vU.y*.35-uSweep)/.13,2.));
 c+=nm*vec3(1.,.985,.95)*(li*.42+sw*.62+uAmb*.25);
 c+=vec3(.9,.94,1.)*studio(R)*fr*(uAmb+li*.45)*(1.-nm)*.55;
 c+=uIn*vec3(1.,.95,.86);
 gl_FragColor=vec4(c,1.); }
`;
export const PROD_V = `varying vec2 vU,vU0; varying vec3 vP; varying float vD; void main(){ vU=uv; vU0=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
/** The pixels are always the original footage. Light may only scale them: twinkle is applied where a real facet is already bright. */
export const PROD_F = /* glsl */ `
varying vec2 vU0; varying vec3 vP; varying float vD;
uniform sampler2D uA,uB; uniform float uMix,uCut,uGain,uTw,uT,uFocus,uDof,uSweep,uBand,uOp,uCell,uGamma,uFadeY; uniform vec2 uRes; uniform vec3 uShade; uniform float uSway;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 one(vec2 uv,float lod){ vec4 a=textureLod(uA,uv,lod); if(uMix>.001) a=mix(a,textureLod(uB,uv,lod),uMix); return a; }
void main(){ vec2 vU=vU0; vU.x+=sin(uT*1.9+vU0.x*17.)*uSway*smoothstep(.75,.1,vU0.y); vU.y+=sin(uT*2.3+vU0.x*23.)*uSway*.35; float c=clamp(abs(vD-uFocus)*uDof,0.,6.); vec4 t;
 if(c<.12) t = uMix>.001? mix(texture2D(uA,vU),texture2D(uB,vU),uMix):texture2D(uA,vU);
 else { t=vec4(0); for(int i=0;i<14;i++){ float a=float(i)*2.4,r=sqrt(float(i)/14.); t+=one(vU+vec2(cos(a),sin(a)*uRes.x/uRes.y)*r*c*.006,c*.55);} t/=14.; }
 vec3 col=pow(max(t.rgb,0.),vec3(uGamma)); float l=max(max(t.r,t.g),t.b);
 vec2 g=vU*uRes/uCell; vec2 id=floor(g); float tw=0.; vec3 tint=vec3(1);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=id+vec2(x,y); float r=h2(q),r2=h2(q+17.3); vec2 o=q+.5+(vec2(r,r2)-.5)*.7; float d=length(g-o);
   float w=pow(.5+.5*sin(uT*(1.1+r*1.7)+r2*40.+vU.x*9.+vU.y*5.),22.)*exp(-d*d*7.); tw+=w; tint=mix(tint,.82+.3*cos(6.283*(r+vec3(0.,.33,.67))),w*.55); }
 vec3 lo=one(vU,4.5).rgb; float loc=max(max(lo.r,lo.g),lo.b); vec3 dv=abs(t.rgb-one(vU,2.).rgb); float mc=smoothstep(.06,.20,max(max(dv.r,dv.g),dv.b)); float facet=smoothstep(.45,.88,l)*mc*smoothstep(.98,.7,loc)*exp(-c*.6);
 float band=exp(-pow((vU.x*.75+vU.y*.45-uSweep)/.10,2.))*uBand;
 float ly=smoothstep(.05,.5,l);
 col*=uGain*uShade*(1.+band*(.16+.55*facet)*ly);
 col+=pow(max(t.rgb,0.),vec3(1.2))*tint*tw*facet*uTw;
 float al = uCut>.5? t.a : smoothstep(.02,.22,l);
 if(uCut>.5) col*=t.a;
 float f=uOp; if(uFadeY>0.) col*=mix(smoothstep(.04,uFadeY,vU0.y),1.,smoothstep(.34,.6,l));
 gl_FragColor=vec4(col*f,al*f); }
`;
export const PED_F = /* glsl */ `
varying vec3 vP,vN; varying vec2 vU; uniform float uR; uniform vec3 uC,uC0; ${LIGHT}${STUDIO}${NOISE}
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP); vec3 R=reflect(-V,N); float li=lightAt(vP.xz);
 vec3 c; float d=length(vP.xz-uC0.xz)/uR;
 if(N.y>.5){ c=uC*(.05+li*.42)*(1.-.75*exp(-pow(d/.62,4.))); float rim=smoothstep(.955,.985,d); c+=rim*vec3(.95,.95,1.)*(.10+li*.55); }
 else { c=uC*(.03+.10*li)+vec3(.85,.9,1.)*studio(R)*(.10+.12*li)*smoothstep(-.1,1.,vU.y); c+=smoothstep(.95,.985,vU.y)*vec3(.35)*(.3+li); }
 gl_FragColor=vec4(c,1.); }
`;
export const FLOOR_F = /* glsl */ `
varying vec3 vP; varying vec2 vU; uniform sampler2D uRef; uniform vec2 uScr; uniform float uT,uRip,uStr; ${NOISE}${LIGHT}
void main(){ vec2 s=gl_FragCoord.xy/uScr; vec3 V=normalize(cameraPosition-vP); float r=length(vP.xz);
 vec2 n=vec2(vn(vP.xz*2.2+uT*.35)-.5,vn(vP.xz*2.2+9.-uT*.3)-.5)*uRip; float ring=sin(r*7.-uT*2.2)*exp(-r*.35)*uRip*.35; n+=normalize(vP.xz+1e-4)*ring;
 vec3 c=vec3(0); for(int i=0;i<8;i++){ float k=float(i)/8.; c+=texture2D(uRef,s+n*.05+vec2(sin(float(i)*2.4),k*1.6)*.0035).rgb;} c/=8.;
 float fr=.16+.84*pow(1.-max(V.y,0.),3.); float li=lightAt(vP.xz);
 c=c*fr*uStr+vec3(.035,.034,.038)*li+vec3(.9,.93,1.)*max(ring,0.)*.05*li;
 gl_FragColor=vec4(c,1.); }
`;
export const POST_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const BRIGHT_F = `varying vec2 vU; uniform sampler2D uTx; uniform float uTh; void main(){ vec3 c=min(texture2D(uTx,vU).rgb,vec3(6.)); float l=max(max(c.r,c.g),c.b); gl_FragColor=vec4(c*smoothstep(uTh,uTh+.7,l),1.); }`;
export const BLUR_F = `varying vec2 vU; uniform sampler2D uTx; uniform vec2 uD; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-8;i<=8;i++){ float g=exp(-float(i*i)/26.); s+=texture2D(uTx,vU+uD*float(i)).rgb*g; w+=g;} gl_FragColor=vec4(s/w,1.); }`;
/** four-point diffraction from the brightest facets only */
export const STAR_F = `varying vec2 vU; uniform sampler2D uTx; uniform vec2 uPx; void main(){ vec3 s=vec3(0); for(int i=1;i<=22;i++){ float f=float(i); float g=exp(-f*.17); vec2 a=vec2(.978,.208)*f*uPx*1.35; vec2 b=vec2(-.208,.978)*f*uPx*1.35; s+=(texture2D(uTx,vU+a).rgb+texture2D(uTx,vU-a).rgb+texture2D(uTx,vU+b).rgb+texture2D(uTx,vU-b).rgb)*g; } gl_FragColor=vec4(s*.040,1.); }`;
export const MIX_F = /* glsl */ `
varying vec2 vU; uniform sampler2D uA,uB,uEmb; uniform float uP,uMode,uAsp; ${NOISE}
vec4 petal(vec2 uv,float sz){ return texture2D(uEmb,uv/sz+.5); }
void main(){ vec3 a=texture2D(uA,vU).rgb,b=texture2D(uB,vU).rgb; float p=uP; vec3 c;
 if(uMode<.5){ c=a; }
 else if(uMode<1.5){ // Flora iris: the four petals of the emblem open onto the next scene
   vec2 q=(vU-vec2(.5,.52))*vec2(1.,uAsp); float an=(1.-p)*.7; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
   float th=atan(q.y,q.x), r=length(q); float k=abs(cos(2.*th)); float tt=abs(mod(th+.7854,1.5708)-.7854)/.7854; float pet=.40+.30*smoothstep(1.,.15,tt)+.30*exp(-tt*6.5); float R=p*p*2.9*pet; float w=.012+.05*p;
   float m=smoothstep(R+w*.5,R-w*.5,r); float edge=exp(-pow((r-R)/(w*.9),2.))*smoothstep(0.,.08,p)*(1.-p*.8);
   float glow=exp(-max(r-R,0.)*7.)*smoothstep(0.,.15,p)*(1.-p);
   c=mix(a,b,m)+vec3(1.,.97,.91)*(edge*.75+glow*.16); }
 else if(uMode<2.5){ // light-bar wipe
   float x=vU.x*.86+vU.y*.5; float R=mix(1.55,-.25,p); float m=smoothstep(R-.13,R+.13,x); float e=exp(-pow((x-R)/.10,2.)); c=mix(a,b,m)+vec3(1.,.97,.93)*e*.30*sin(p*3.1416); }
 else { float m=smoothstep(0.,1.,p); c=a*pow(1.-m,1.3)+b*pow(m,1.3); }
 gl_FragColor=vec4(c,1.); }
`;
export const FINAL_F = /* glsl */ `
varying vec2 vU; uniform sampler2D uTx,uBl,uBw,uSt; uniform float uF,uVig,uExp,uIv,uBloom; ${NOISE}
vec3 tone(vec3 x){ x*=uExp; vec3 y=x*(1.+x/7.)/(1.+x*.62); return y; }
void main(){ vec3 c=texture2D(uTx,vU).rgb; c+=(texture2D(uBl,vU).rgb*.30+texture2D(uBw,vU).rgb*.34)*uBloom+texture2D(uSt,vU).rgb*uBloom;
 c=mix(max(tone(c)-.0055,0.)*1.04,min(c,1.),uIv); vec2 q=(vU-.5)*vec2(.95,1.05); float v=1.-dot(q,q)*uVig; c*=clamp(v,0.,1.);
 float l=dot(c,vec3(.3,.59,.11)); c=mix(c,c*vec3(1.015,1.,.975),1.-uIv); c=mix(vec3(l),c,.94+.06*uIv);
 c=pow(max(c,0.),vec3(1./2.2)); 
 float n=h21(vU*vec2(1080.,1920.)*.5+fract(uF*.137)*91.)-.5; c+=n*(.022-.008*uIv);
 gl_FragColor=vec4(c,1.); }
`;
export const DUST_V = `attribute vec4 aD; uniform float uT; varying float vA; void main(){ vec3 p=position; p.y+=mod(uT*aD.x*.12+aD.y*7.,7.)-2.5; p.x+=sin(uT*.3+aD.y*20.)*.25; vec4 e=viewMatrix*vec4(p,1.); float d=-e.z; vA=aD.z*(.45+.55*sin(uT*.9+aD.w*30.))*smoothstep(1.2,3.,d); gl_PointSize=clamp(aD.w*90./d,2.,70.); gl_Position=projectionMatrix*e; }`;
export const DUST_F = `varying float vA; uniform float uOp; void main(){ float r=length(gl_PointCoord-.5)*2.; float m=smoothstep(1.,.75,r)*(.55+.45*r); gl_FragColor=vec4(vec3(1.,.97,.92)*m*vA*uOp,0.); }`;
export const CONE_F = `varying vec2 vU; uniform float uI,uT; ${NOISE} void main(){ float w=mix(.10,.5,1.-vU.y); float x=abs(vU.x-.5)/w; float a=smoothstep(1.,.0,x)*smoothstep(0.,.35,vU.y)*smoothstep(1.,.7,vU.y)*(.7+.3*fbm(vU*vec2(5.,3.)+uT*.1)); gl_FragColor=vec4(vec3(.92,.95,1.)*a*uI,0.); }`;
