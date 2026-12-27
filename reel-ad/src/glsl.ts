export const NOISE = /* glsl */ `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.03+7.)*.28+vn(p*4.1+3.)*.17;}
`;
export const STUDIO = /* glsl */ `
float studio(vec3 r){ float a=atan(r.x,r.z); float s=smoothstep(.2,.0,abs(a-.75))*smoothstep(-.5,.5,r.y+.35)+.55*smoothstep(.12,.0,abs(a+1.05))*smoothstep(-.6,.4,r.y+.3); return s+pow(max(r.y,0.),6.)*.35; }
`;
export const LID_V = `varying vec3 vP,vN; varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
export const PROD_V = `varying vec2 vU,vU0; varying vec3 vP; varying float vD; void main(){ vU=uv; vU0=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vec4 e=viewMatrix*w; vD=-e.z; gl_Position=projectionMatrix*e; }`;
/** The pixels are always the original footage. Light may only scale them: twinkle is applied where a real facet is already bright. */
export const PROD_F = /* glsl */ `
varying vec2 vU0; varying vec3 vP; varying float vD;
uniform sampler2D uA,uB; uniform float uMix,uCut,uGain,uTw,uT,uSweep,uOp,uCell,uGamma,uShade,uPure; uniform vec2 uRes,uEnds; uniform float uSway;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
vec4 one(vec2 uv,float lod){ vec4 a=textureLod(uA,uv,lod); if(uMix>.001) a=mix(a,textureLod(uB,uv,lod),uMix); return a; }
void main(){ vec2 vU=vU0; vU.x+=sin(uT*1.9+vU0.x*17.)*uSway*smoothstep(.75,.1,vU0.y); vU.y+=sin(uT*2.3+vU0.x*23.)*uSway*.35; vec4 t=uMix>.001? mix(texture2D(uA,vU),texture2D(uB,vU),uMix):texture2D(uA,vU);
 vec3 raw=t.rgb; t.rgb=clamp(t.rgb+(t.rgb-one(vU,1.6).rgb)*.45*(1.-uPure),0.,1.); // a touch of unsharp: crisp stones, same stones
 vec3 col=pow(max(t.rgb,0.),vec3(uGamma)); float l=max(max(t.r,t.g),t.b);
 vec2 g=vU*uRes/uCell; vec2 id=floor(g); float tw=0.; vec3 tint=vec3(1);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=id+vec2(x,y); float r=h2(q),r2=h2(q+17.3); vec2 o=q+.5+(vec2(r,r2)-.5)*.7; float d=length(g-o);
   float w=pow(.5+.5*sin(uT*(1.1+r*1.7)+r2*40.+vU.x*9.+vU.y*5.),22.)*exp(-d*d*7.); tw+=w; tint=mix(tint,.82+.3*cos(6.283*(r+vec3(0.,.33,.67))),w*.55); }
 // a few larger stones catch the lamp as the piece turns: a quick, bright flash that becomes a four-point star
 vec2 G2=vU*uRes/(uCell*3.6), I2=floor(G2); float fl=0.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 q=I2+vec2(x,y)+91.; float r=h2(q),r2=h2(q+5.7); vec2 o=I2+vec2(x,y)+.5+(vec2(r,r2)-.5)*.8; float d=length(G2-o); fl+=pow(.5+.5*sin(uT*(1.5+r*1.5)+r2*37.),30.)*exp(-d*d*42.); }
 vec3 lo=one(vU,4.5).rgb; float loc=max(max(lo.r,lo.g),lo.b); vec3 dv=abs(t.rgb-one(vU,2.).rgb); float mc=smoothstep(.06,.20,max(max(dv.r,dv.g),dv.b)); float facet=smoothstep(.45,.88,l)*mc*smoothstep(.98,.7,loc);
 float band=exp(-pow((vU.x*.75+vU.y*.45-uSweep)/.10,2.));
 float ly=smoothstep(.05,.5,l);
 col*=uGain*uShade*(1.+band*(.16+.55*facet)*ly);
 col+=pow(max(t.rgb,0.),vec3(1.2))*tint*tw*facet*uTw;
 float al = uCut>.5? t.a : smoothstep(.03,.30,l);
 al*=uOp*(uEnds.x>0.?smoothstep(.01,uEnds.x,vU0.y):1.)*(uEnds.y>0.?smoothstep(1.-uEnds.y*.4,1.-uEnds.y,vU0.y):1.);
 col=col/(1.+max(col-.55,0.)*.62); if(uPure>.5) col=pow(raw,vec3(2.2))*uShade*(1.+band*.55*facet)+tint*tw*facet*uTw; col+=vec3(1.,.985,.97)*fl*facet*uTw*2.6;
 gl_FragColor=vec4(col*al,al); }
`;
/** each glint swells and fades over about half a second, a few at a time, never all at once */
export const GLINT_V = `attribute vec2 aC; attribute vec3 aS; varying vec2 vC; varying float vK; varying vec3 vT; uniform float uT,uSize; void main(){ float k=pow(.5+.5*sin(uT*(1.7+aS.x*1.5)+aS.y*6.2832),11.); vC=aC; vK=k; vT=.86+.20*cos(6.2832*(aS.x*3.+vec3(0.,.33,.67))); float s=uSize*(.40+.95*pow(fract(aS.x*7.3),2.))*(.55+.45*k); gl_Position=projectionMatrix*modelViewMatrix*vec4(position+vec3(aC*s,0.),1.); if(k<.02) gl_Position=vec4(2.,2.,2.,1.); }`;
export const GLINT_F = `varying vec2 vC; varying float vK; varying vec3 vT; uniform float uShade; void main(){ vec2 p=mat2(.978,.208,-.208,.978)*vC; float r=length(p); float f=pow(max(1.-r,0.),2.); vec2 a=abs(p); float ray=(exp(-a.x*70.)*exp(-a.y*3.2)+exp(-a.y*70.)*exp(-a.x*3.2))*f; float core=exp(-r*r*260.)*1.9+exp(-r*r*22.)*.10; vec3 c=(vec3(1.)*core+vT*ray*1.9)*f/max(f,.0001)*step(r,1.)*vK*uShade; gl_FragColor=vec4(c,0.); }`;
/** the logo's plum, #5B134F, lit from behind the product; the emblem turns very faintly in it */
export const BG = /* glsl */ `
uniform sampler2D uEmb; uniform vec2 uScr,uC; uniform vec3 uEm;
vec3 back(vec2 s){ vec2 q=(s-uC)*vec2(1.,uScr.y/uScr.x); float r=length(q); vec3 c=vec3(.1036,.0033,.0760)*(.085+.20*exp(-r*r*3.2));
 float a=uEm.y; vec2 e=mat2(cos(a),-sin(a),sin(a),cos(a))*q/uEm.x+.5; if(e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.) c+=vec3(.030,.005,.024)*texture2D(uEmb,e).a*uEm.z; return c; }
`;
export const BACK_F = `${BG} void main(){ gl_FragColor=vec4(back(gl_FragCoord.xy/uScr),1.); }`;
export const GLOSS_F = /* glsl */ `
varying vec3 vP; uniform sampler2D uRef; uniform vec3 uP[7]; ${BG}
void main(){ vec2 s=gl_FragCoord.xy/uScr; vec3 b=back(s); float far=smoothstep(16.,5.,length(vP.xz)); vec3 r=vec3(0); for(int i=0;i<8;i++){ float k=float(i)/8.; r+=texture2D(uRef,s+vec2(sin(float(i)*2.4),k*1.6)*.0030).rgb;} r/=8.;
 float sh=1.; for(int i=0;i<7;i++){ if(uP[i].z>0.){ float d=length(vP.xz-uP[i].xy)-uP[i].z; sh*=1.-.55*exp(-max(d,0.)*1.5);} }
 gl_FragColor=vec4(mix(b,b*.86*sh+max(r-b*.6,0.)*.15,far),1.); }
`;
/** sculpted petals: deep plum satin, seen only by a grazing light along their folds */
export const PETAL_F = /* glsl */ `
varying vec3 vP,vN; varying vec2 vU; uniform float uT; ${STUDIO}
void main(){ vec3 V=normalize(cameraPosition-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 L=normalize(vec3(-.75,.65,.35)),L2=normalize(vec3(.9,-.1,.25));
 float d=max(dot(N,L),0.), d2=max(dot(N,L2),0.), s=pow(max(dot(N,normalize(L+V)),0.),18.), f=pow(1.-max(dot(N,V),0.),3.);
 vec3 pl=vec3(.1036,.0040,.0760); vec3 c=pl*(.035+.44*d*d*d+.12*d2*d2)+vec3(.20,.045,.155)*(s*.20+f*.16); c*=mix(.35,1.,smoothstep(0.,.35,vU.y)); 
 float e=min(vU.x,1.-vU.x); c+=vec3(.16,.035,.12)*smoothstep(.07,.0,e)*.14; gl_FragColor=vec4(c,1.); }
`;
/** round stage: satin plum with a pearl edge */
export const STAGE_F = /* glsl */ `
varying vec3 vP,vN; varying vec2 vU; uniform float uR; uniform vec3 uC0; ${STUDIO}
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vP),R=reflect(-V,N); vec3 pl=vec3(.030,.0022,.0225),pe=vec3(.46,.38,.36); vec3 c; float d=length(vP.xz-uC0.xz)/uR;
 if(N.y>.5){ c=pl*(.75+.65*smoothstep(-1.,1.,(vP.z-uC0.z)/uR)); c*=1.-.45*exp(-pow(d/.66,4.)); float w=fwidth(d)*1.5; c=mix(c,pe*.92,smoothstep(1.-.030/uR-w,1.-.030/uR,d)); }
 else { c=pl*(.45+.5*max(N.z,0.))+vec3(.95,.60,.86)*studio(R)*.075; c=mix(c,pe*(.55+.4*max(N.z,0.)),smoothstep(.86,.90,vU.y)); }
 gl_FragColor=vec4(c,1.); }
`;
/** closed gift box: the photographed lid and card, evenly lit so the engraved name reads at once */
export const GIFT_F = /* glsl */ `
varying vec3 vP,vN; varying vec2 vU; uniform sampler2D uMap; uniform vec4 uUV; uniform float uName,uSweep; ${STUDIO}
void main(){ vec3 t0=texture2D(uMap,uUV.xy+vU*uUV.zw).rgb; vec3 t1=textureLod(uMap,uUV.xy+vU*uUV.zw,1.6).rgb; vec3 t=pow(clamp(t0+(t0-t1)*.6,0.,1.),vec3(2.)); float l=dot(t,vec3(.333)); vec3 N=normalize(vN),V=normalize(cameraPosition-vP);
 vec3 c=vec3(l)*vec3(1.03,.97,1.03)*mix(.12,.80,uName)*(.55+.55*max(N.z,0.)+.5*max(N.y,0.));
 float nm=smoothstep(.10,.30,l)*uName*step(.06,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y))); float sw=exp(-pow((vU.x*.8+vU.y*.3-uSweep)/.16,2.));
 c+=nm*vec3(.95,.92,.93)*(.50+.12*sw); c+=vec3(.95,.8,.92)*(studio(reflect(-V,N))*.05+pow(1.-max(dot(N,V),0.),4.)*.10+sw*.012);
 vec2 e=min(vU,1.-vU); c+=vec3(.5,.4,.47)*smoothstep(.012,.0,min(e.x,e.y))*.25; gl_FragColor=vec4(c,1.); }
`;
export const POST_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`;
export const BRIGHT_F = `varying vec2 vU; uniform sampler2D uTx; uniform float uTh; void main(){ vec3 c=min(texture2D(uTx,vU).rgb,vec3(6.)); float l=max(max(c.r,c.g),c.b); gl_FragColor=vec4(c*smoothstep(uTh,uTh+.7,l),1.); }`;
export const BLUR_F = `varying vec2 vU; uniform sampler2D uTx; uniform vec2 uD; void main(){ vec3 s=vec3(0); float w=0.; for(int i=-8;i<=8;i++){ float g=exp(-float(i*i)/26.); s+=texture2D(uTx,vU+uD*float(i)).rgb*g; w+=g;} gl_FragColor=vec4(s/w,1.); }`;
/** four-point diffraction from the brightest facets only */
export const STAR_F = `varying vec2 vU; uniform sampler2D uTx; uniform vec2 uPx; void main(){ vec3 s=vec3(0); for(int i=1;i<=22;i++){ float f=float(i); float g=exp(-f*.17); vec2 a=vec2(.978,.208)*f*uPx*1.35; vec2 b=vec2(-.208,.978)*f*uPx*1.35; s+=(texture2D(uTx,vU+a).rgb+texture2D(uTx,vU-a).rgb+texture2D(uTx,vU+b).rgb+texture2D(uTx,vU-b).rgb)*g; } gl_FragColor=vec4(s*.078,1.); }`;
export const MIX_F = /* glsl */ `
varying vec2 vU; uniform sampler2D uA,uB,uEmb; uniform float uP,uMode,uAsp; ${NOISE}
vec4 petal(vec2 uv,float sz){ return texture2D(uEmb,uv/sz+.5); }
void main(){ vec3 a=texture2D(uA,vU).rgb,b=texture2D(uB,vU).rgb; float p=uP; vec3 c;
 if(uMode<.5){ c=a; }
 else if(uMode<1.5){ // Flora iris: the four petals of the emblem open onto the next scene
   vec2 q=(vU-vec2(.5,.52))*vec2(1.,uAsp); float an=(1.-p)*.7; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q;
   float th=atan(q.y,q.x), r=length(q); float k=abs(cos(2.*th)); float tt=abs(mod(th+.7854,1.5708)-.7854)/.7854; float pet=.40+.30*smoothstep(1.,.15,tt)+.30*exp(-tt*6.5); float e0=p*p*(3.-2.*p); float R=mix(p,e0,.5)*p*2.9*pet; float w=.04+.20*p;
   float m=smoothstep(R+w*.5,R-w*.5,r); float edge=exp(-pow((r-R)/(w*.9),2.))*smoothstep(0.,.08,p)*(1.-p*.8);
   float glow=exp(-max(r-R,0.)*7.)*smoothstep(0.,.15,p)*(1.-p);
   c=mix(a,b,m)+vec3(1.,.97,.91)*(edge*.035*(1.-p)); }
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
 float n=h21(vU*vec2(1080.,1920.)*.5+fract(uF*.137)*91.)-.5; c+=n*.007;
 gl_FragColor=vec4(c,1.); }
`;
