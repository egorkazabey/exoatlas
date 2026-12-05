// Ashima / Ian McEwan 3D simplex noise + fbm
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){float v=0.0;float a=0.5;for(int i=0;i<5;i++){v+=a*snoise(p);p*=2.03;a*=0.5;}return v;}
`;

/* ---------- Galaxy star field (instanced points) ---------- */
export const starPointsVertex = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
attribute float aActive;
attribute float aSeed;
attribute float aIndex;
uniform float uTime;
uniform float uPixelRatio;
uniform float uHover;
uniform float uSelected;
varying vec3 vColor;
varying float vActive;
varying float vMark;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float twinkle = 0.82 + 0.18 * sin(uTime * (1.5 + aSeed * 2.0) + aSeed * 60.0);
  float mark = max(step(abs(aIndex - uHover), 0.5), step(abs(aIndex - uSelected), 0.5));
  float size = aSize * mix(0.55, 1.0, aActive) * twinkle * (1.0 + mark * 1.6);
  gl_PointSize = clamp(size * uPixelRatio * (600.0 / -mv.z), 2.5 * uPixelRatio, 36.0 * uPixelRatio * (1.0 + mark));
  gl_Position = projectionMatrix * mv;
  vColor = aColor;
  vActive = aActive;
  vMark = mark;
}`;

export const starPointsFragment = /* glsl */ `
varying vec3 vColor;
varying float vActive;
varying float vMark;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float core = smoothstep(0.5, 0.0, d);
  float glow = pow(core, 3.4);
  float hot = pow(core, 14.0);
  // diffraction spikes for a photographic look
  float spikes = (smoothstep(0.018, 0.0, abs(c.x)) + smoothstep(0.018, 0.0, abs(c.y))) * pow(smoothstep(0.5, 0.0, d), 3.0) * 0.5;
  vec3 col = mix(vColor, vec3(1.0), hot) * (glow + spikes);
  float ring = smoothstep(0.46, 0.43, d) * smoothstep(0.38, 0.42, d) * vMark;
  col += ring * vec3(0.55, 0.85, 1.0);
  float alpha = (glow + spikes) * mix(0.12, 1.0, vActive) + ring;
  gl_FragColor = vec4(col * mix(0.35, 1.6, vActive), alpha);
}`;

/* ---------- Background nebula sphere ---------- */
export const nebulaVertex = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const nebulaFragment = /* glsl */ `
${NOISE}
uniform float uTime;
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  // tilted "galactic" band
  vec3 axis = normalize(vec3(0.25, 1.0, 0.4));
  float band = exp(-pow(dot(d, axis) * 3.2, 2.0));
  float n = fbm(d * 2.4 + vec3(0.0, 0.0, uTime * 0.004));
  float n2 = fbm(d * 5.0 - 3.0);
  vec3 deep = vec3(0.012, 0.012, 0.03);
  vec3 violet = vec3(0.32, 0.12, 0.45);
  vec3 teal = vec3(0.05, 0.28, 0.42);
  vec3 col = deep;
  col += violet * smoothstep(-0.2, 0.8, n) * (0.25 + band * 0.9) * 0.55;
  col += teal * smoothstep(0.0, 0.9, n2) * band * 0.45;
  col += vec3(0.9, 0.8, 0.7) * pow(band, 3.0) * smoothstep(0.1, 0.7, n) * 0.12;
  // dust lanes
  col *= 1.0 - 0.6 * band * smoothstep(0.25, 0.6, fbm(d * 9.0));
  gl_FragColor = vec4(col, 1.0);
}`;

export const skyFragment = /* glsl */ `
uniform samplerCube uSky;
varying vec3 vDir;
void main(){ gl_FragColor = vec4(textureCube(uSky, normalize(vDir)).rgb, 1.0); }`;

/* ---------- Star surface (system view) ---------- */
export const sunVertex = /* glsl */ `
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vPos = position;
  vNormal = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

export const sunFragment = /* glsl */ `
${NOISE}
uniform float uTime;
uniform vec3 uColor;
varying vec3 vPos;
varying vec3 vNormal;
varying vec3 vView;
void main(){
  vec3 p = normalize(vPos);
  float gran = fbm(p * 6.0 + vec3(uTime * 0.05));
  float spots = smoothstep(0.55, 0.75, fbm(p * 2.0 - uTime * 0.01));
  float limb = pow(max(dot(vNormal, vView), 0.0), 0.45);
  vec3 base = pow(uColor, vec3(1.6));            // deepen the hue so red dwarfs read as red
  vec3 col = base * (0.9 + gran * 0.6);
  col = mix(col, base * 0.2, spots * 0.7);
  col += vec3(1.0) * pow(limb, 6.0) * 0.12;     // slightly hotter centre
  gl_FragColor = vec4(col * (0.3 + limb) * 0.8, 1.0);
}`;

export const coronaFragment = /* glsl */ `
${NOISE}
uniform float uTime;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  vec2 c = vUv - 0.5;
  float d = length(c) * 2.0;
  float a = atan(c.y, c.x);
  float rays = 0.6 + 0.4 * snoise(vec3(cos(a) * 2.5, sin(a) * 2.5, uTime * 0.15));
  float glow = pow(max(1.0 - d, 0.0), 3.0) * (0.6 + rays * 0.8);
  gl_FragColor = vec4(pow(uColor, vec3(1.4)) * glow * 1.3, glow);
}`;

export const uvVertex = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

/* ---------- Procedural planets ---------- */
export const planetVertex = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;
void main(){
  vObj = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const planetFragment = /* glsl */ `
${NOISE}
uniform float uKind;
uniform float uSeed;
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uAtmo;
uniform vec3 uStar;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vWorld;

void main(){
  vec3 p = normalize(vObj);
  vec3 sp = p * 1.6 + uSeed * 17.0;
  vec3 col;
  vec3 emissive = vec3(0.0);
  float k = uKind;

  if (k < 0.5) {               // lava
    float n = fbm(sp * 2.2);
    float cracks = pow(1.0 - abs(fbm(sp * 4.0 + n)), 10.0);
    col = mix(uA, uA * 2.5, smoothstep(-0.4, 0.6, n));
    emissive = mix(uB, uC, cracks) * (cracks * 1.8 + smoothstep(0.35, 0.7, n) * 0.6);
  } else if (k < 1.5) {        // rocky / desert
    float n = fbm(sp * 2.0);
    float craters = smoothstep(0.55, 0.65, snoise(sp * 6.0)) * 0.35;
    col = mix(uA, uB, smoothstep(-0.5, 0.5, n));
    col = mix(col, uC, smoothstep(0.35, 0.8, fbm(sp * 5.0)) * 0.6);
    col *= 1.0 - craters;
  } else if (k < 2.5) {        // ocean / earth-like
    float n = fbm(sp * 1.5);
    float land = smoothstep(0.05, 0.1, n);
    vec3 ground = mix(uB, uC, smoothstep(0.1, 0.5, n));
    col = mix(uA * (0.8 + 0.3 * n), ground, land);
    float caps = smoothstep(0.72, 0.8, abs(p.y) + n * 0.1);
    col = mix(col, vec3(0.95), caps);
    float clouds = smoothstep(0.1, 0.55, fbm(sp * 2.5 + vec3(uTime * 0.02, 0.0, 0.0)));
    col = mix(col, vec3(1.0), clouds * 0.75);
  } else if (k < 3.5) {        // ice
    float n = fbm(sp * 2.5);
    float cracks = pow(1.0 - abs(snoise(sp * 5.0)), 18.0);
    col = mix(uA, uB, smoothstep(-0.4, 0.5, n));
    col = mix(col, uC, cracks * 0.8);
  } else {                     // gas & ice giants
    float turb = fbm(sp * vec3(1.0, 3.0, 1.0) + vec3(uTime * 0.015, 0.0, 0.0));
    float lat = p.y * (k < 4.5 ? 4.0 : 9.0) + turb * (k < 4.5 ? 0.8 : 1.6);
    float bands = 0.5 + 0.5 * sin(lat * 3.14159 + uSeed * 10.0);
    col = mix(uA, uB, bands);
    col = mix(col, uC, smoothstep(0.3, 0.8, fbm(sp * 3.0 + turb)) * 0.5);
    if (k > 4.5) {
      // giant storm
      vec3 storm = normalize(vec3(0.7, -0.35 + uSeed * 0.2, 0.6));
      float s = smoothstep(0.22, 0.0, distance(p, storm) + turb * 0.05);
      col = mix(col, uB * 1.4, s);
    }
    if (k > 4.5 && k < 5.5) emissive = uC * pow(bands, 3.0) * 0.25;
  }

  vec3 N = normalize(vNormalW);
  vec3 L = normalize(-vWorld);
  vec3 V = normalize(cameraPosition - vWorld);
  float diff = max(dot(N, L), 0.0);
  float wrap = max((dot(N, L) + 0.25) / 1.25, 0.0);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  vec3 lit = col * (0.03 + wrap * 1.15) * uStar;
  if (k > 1.5 && k < 2.5) {
    vec3 H = normalize(L + V);
    lit += vec3(0.6, 0.7, 0.8) * pow(max(dot(N, H), 0.0), 40.0) * 0.5 * diff;
  }
  lit += uAtmo * rim * (0.15 + diff * 1.2);
  lit += emissive * (1.0 - diff * 0.4);
  gl_FragColor = vec4(lit, 1.0);
}`;
