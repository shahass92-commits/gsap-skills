/** All custom materials write display-ready colour; tone mapping is skipped. */
export const NOISE = /* glsl */ `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 grad(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float noise(vec3 x){vec3 i=floor(x),f=fract(x),u=f*f*f*(f*(f*6.-15.)+10.);
 #define G(o) dot(grad(i+o),f-o)
 float n=mix(mix(mix(G(vec3(0,0,0)),G(vec3(1,0,0)),u.x),mix(G(vec3(0,1,0)),G(vec3(1,1,0)),u.x),u.y),
 mix(mix(G(vec3(0,0,1)),G(vec3(1,0,1)),u.x),mix(G(vec3(0,1,1)),G(vec3(1,1,1)),u.x),u.y),u.z);return clamp(.5+n*.82,0.,1.);}
const mat3 TURN=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);
float fbm(vec3 p){float a=.533,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=TURN*p*2.03+vec3(7.1,3.3,5.7);a*=.5;}return s;}
vec2 cell(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z);
 vec3 o=vec3(hash(i+g),hash(i+g+19.7),hash(i+g+47.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return vec2(a,b);}
`;

export const sphereVert = /* glsl */ `
varying vec3 vO;varying vec3 vN;varying vec3 vW;
void main(){vO=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;
vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`;

/** One planet shader with eight surfaces, picked by uKind. Lit from the origin, where the sun is. */
export const planetFrag = /* glsl */ `
uniform vec3 uA,uB,uC;uniform float uKind,uTime,uDay,uGlow,uCut;
varying vec3 vO;varying vec3 vN;varying vec3 vW;
${NOISE}
void main(){
 if(uCut*vO.y<0.)discard;
 vec3 V=normalize(cameraPosition-vW),L=normalize(-vW),N=normalize(vN);
 if(uKind>3.5&&uKind<4.5)N=normalize(mix(N,normalize(cross(dFdx(vW),dFdy(vW))),.72));
 vec3 p=vO;vec3 col=uB;float glow=0.;
 if(uKind<.5){float n=fbm(p*2.2+3.);col=mix(uB,uA,smoothstep(.42,.62,n));col=mix(col,uC,smoothstep(.5,.3,n)*.7);
  vec2 c=cell(p*5.5);float edge=1.-smoothstep(.0,.055,c.y-c.x);float dot_=1.-smoothstep(.04,.15,c.x);
  float run=.45+.55*sin(uTime*1.6+hash(floor(p*5.5))*20.);glow=edge*.42+dot_*(.7+run*.9);}
 else if(uKind<1.5){float b=sin(p.y*16.+fbm(p*vec3(2.,6.,2.))*5.);col=mix(uB,uA,smoothstep(-.6,.9,b));col=mix(col,uC,smoothstep(.55,.95,abs(p.y))*.5);}
 else if(uKind<2.5){float n=fbm(p*1.7+vec3(0.,uTime*.02,0.));col=mix(uC,uB,smoothstep(.25,.5,n));col=mix(col,uA,smoothstep(.5,.72,n));}
 else if(uKind<3.5){float la=abs(fract(asin(clamp(p.y,-1.,1.))*5.73)-.5),lo=abs(fract(atan(p.z,p.x)*3.82)-.5);
  float g=max(1.-smoothstep(0.,.045,.5-la),(1.-smoothstep(0.,.045,.5-lo))*smoothstep(1.,.8,abs(p.y)));col=mix(uB,uA,g);glow=g*.35;}
 else if(uKind<4.5){float n=fbm(p*3.);col=mix(uC,uA,smoothstep(.3,.68,n));}
 else if(uKind<5.5){vec3 q=p*1.5;q+=1.6*vec3(fbm(q+1.7),fbm(q+9.2),fbm(q+4.4));float n=fbm(q*1.6);
  col=mix(uC,uB,smoothstep(.3,.48,n));col=mix(col,uA,smoothstep(.5,.58,n));col=mix(col,vec3(1.,.78,.36),smoothstep(.62,.68,n));}
 else if(uKind<6.5){float n=fbm(p*2.);float l=abs(fract(n*13.)-.5);float ln=1.-smoothstep(.0,.09,.5-l);col=mix(uB,uC,smoothstep(.35,.65,n));col=mix(col,uA,ln);glow=ln*.2;}
 else{vec3 q=p*2.1+vec3(uTime*.02,0.,0.);float n=fbm(q+fbm(q*1.8)*1.4);col=mix(uC,uB,smoothstep(.3,.5,n));col=mix(col,uA,smoothstep(.5,.7,n));}
 float nl=dot(N,L),lit=smoothstep(-.28,.8,nl);
 vec3 shade=mix(uC*.3+col*.1,col*mix(.5,.86,N.y*.5+.5)+uC*.06,uDay);
 vec3 warm=mix(vec3(1.14,1.02,.88),vec3(1.1,1.04,.97),uDay);
 vec3 c=mix(shade,col*warm,lit);
 float fr=pow(1.-max(dot(N,V),0.),2.6);
 c+=mix(uA,vec3(1.),.3)*fr*mix(.85,.4,uDay)*(.25+lit);
 c+=vec3(1.,.72,.42)*pow(1.-max(dot(N,V),0.),4.)*max(-dot(V,L),0.)*(1.-uDay*.6)*1.3;
 vec3 H=normalize(L+V);c+=vec3(1.,.96,.9)*pow(max(dot(N,H),0.),90.)*.9*step(0.,nl+.2);
 // A soft window reflection gives every sphere a glass skin.
 vec3 R=reflect(-V,N);c+=vec3(1.)*smoothstep(.55,.95,R.y)*mix(.12,.3,uDay)*(1.-fr*.5);
 c+=mix(uA,vec3(.8,.92,1.),.5)*glow*(1.-lit*.72)*mix(1.,.55,uDay);
 c*=1.+uGlow*.18;
 gl_FragColor=vec4(c,1.);}`;

export const sunFrag = /* glsl */ `
uniform float uTime,uDay;varying vec3 vO;varying vec3 vN;varying vec3 vW;
${NOISE}
void main(){vec3 V=normalize(cameraPosition-vW);float mu=max(dot(normalize(vN),V),0.);
 vec3 q=vO*2.4+vec3(0.,uTime*.035,uTime*.02);float w=fbm(q*1.2+fbm(q*2.)*1.5);float f=fbm(q*3.6+w*2.);
 float h=w*.62+f*.5;
 vec3 c=mix(vec3(.98,.36,.07),vec3(1.,.63,.2),smoothstep(.3,.55,h));c=mix(c,vec3(1.,.9,.62),smoothstep(.52,.78,h));
 c=mix(c,vec3(1.,.95,.8),pow(mu,2.2)*.42);
 float rim=pow(1.-mu,2.);c=mix(c,vec3(1.,.46,.12),rim*.55);
 vec3 R=reflect(-V,normalize(vN));c+=vec3(1.)*smoothstep(.6,1.,R.y)*.32*uDay;
 gl_FragColor=vec4(c,1.);}`;

/** Billboard. Output is premultiplied; alpha falls to 0 at night so it adds light to the page behind. */
export const glowVert = /* glsl */ `
varying vec2 vUv;uniform float uSize;
void main(){vUv=uv*2.-1.;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);m.xy+=position.xy*uSize;gl_Position=projectionMatrix*m;}`;
export const glowFrag = /* glsl */ `
varying vec2 vUv;uniform float uTime,uDay,uInner,uPower;uniform vec3 uColor;
${NOISE}
void main(){float r=length(vUv);if(r>1.)discard;float a=atan(vUv.y,vUv.x);
 float ray=.72+.5*fbm(vec3(cos(a)*3.,sin(a)*3.,uTime*.08));
 float d=max(r-uInner,0.)/(1.-uInner);float g=pow(1.-d,3.4)*ray*step(uInner*.9,r);
 g+=pow(1.-r,2.)*.18;g*=uPower;
 vec3 c=mix(uColor,vec3(1.,.8,.55),.35*(1.-d));
 float k=mix(.8,.62,uDay);gl_FragColor=vec4(c*g*k,g*k*uDay);}`;

export const starVert = /* glsl */ `
attribute float aS;varying float vA;uniform float uTime,uPx;
void main(){vec4 m=modelViewMatrix*vec4(position,1.);vA=.45+.55*sin(uTime*.7+aS*40.);gl_PointSize=(aS*2.2+.7)*uPx;gl_Position=projectionMatrix*m;}`;
export const starFrag = /* glsl */ `
varying float vA;uniform float uDay;
void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d)*vA*(1.-uDay);gl_FragColor=vec4(vec3(.84,.91,1.)*a,0.);}`;
