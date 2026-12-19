"use strict";
// renderer, scene, geometry toolkit, time of day

// =====================================================================
//  renderer / scene / camera
// =====================================================================
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
let pixelRatio = Math.min(window.devicePixelRatio||1, 2);
renderer.setPixelRatio(pixelRatio);
const MAX_ANISO = Math.min(4, renderer.capabilities.getMaxAnisotropy());
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe4ff, 38, 122);
const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 220);
let baseFov = 62;
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a98b4, 0.95); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d0, 0.75); sun.position.set(-6, 12, 6); scene.add(sun);

function resize(){
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(w, h, false);
  camera.aspect = w/h;
  // narrower (portrait) screens need a wider vertical FOV to keep all 3 lanes visible
  baseFov = camera.aspect < 1 ? 62 + (1-camera.aspect)*28 : 62;
  camera.fov = baseFov;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize); resize();

// ---------- tiny geometry toolkit ----------
const box = (w,h,d) => new THREE.BoxGeometry(w,h,d);
const cyl = (rt,rb,h,s) => new THREE.CylinderGeometry(rt,rb,h,s||10);
const sph = (r,ws,hs) => new THREE.SphereGeometry(r, ws||10, hs||8);
// cel shading: 3 flat light steps instead of smooth gradients
const toonGrad = (function(){
  const t = new THREE.DataTexture(new Uint8Array([105,185,255]), 3, 1, THREE.LuminanceFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
})();
const toon = o => new THREE.MeshToonMaterial(Object.assign({gradientMap:toonGrad}, o));
const mat = (c, o) => toon(Object.assign({color:c}, o||{}));
const vcMat   = toon({vertexColors:true});
const glowMat = new THREE.MeshBasicMaterial({vertexColors:true});

// merge many coloured parts into ONE geometry (one draw call per object)
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(),
      _p = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Matrix3(),
      _v = new THREE.Vector3(), _c = new THREE.Color();
function P(g, c, x, y, z, o){ return Object.assign({g, c, x:x||0, y:y||0, z:z||0}, o||{}); }
function mergeParts(parts){
  const pos = [], nor = [], col = [];
  for(const pt of parts){
    const g = pt.g.index ? pt.g.toNonIndexed() : pt.g;
    _e.set(pt.rx||0, pt.ry||0, pt.rz||0); _q.setFromEuler(_e);
    _p.set(pt.x, pt.y, pt.z); _s.set(pt.sx||1, pt.sy||1, pt.sz||1);
    _m.compose(_p, _q, _s); _n.getNormalMatrix(_m); _c.set(pt.c);
    const pa = g.attributes.position, na = g.attributes.normal;
    for(let i=0;i<pa.count;i++){
      _v.fromBufferAttribute(pa,i).applyMatrix4(_m); pos.push(_v.x,_v.y,_v.z);
      _v.fromBufferAttribute(na,i).applyMatrix3(_n).normalize(); nor.push(_v.x,_v.y,_v.z);
      col.push(_c.r,_c.g,_c.b);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
  out.setAttribute('normal',   new THREE.Float32BufferAttribute(nor,3));
  out.setAttribute('color',    new THREE.Float32BufferAttribute(col,3));
  return out;
}

// ---------- cartoon ink outlines ----------
function smoothNormals(geo){
  if(geo.attributes.onorm || !geo.attributes.position) return;
  const pa = geo.attributes.position, na = geo.attributes.normal, sum = new Map(), key = i =>
    Math.round(pa.getX(i)*500)+','+Math.round(pa.getY(i)*500)+','+Math.round(pa.getZ(i)*500);
  for(let i=0;i<pa.count;i++){
    const k = key(i); let a = sum.get(k); if(!a){ a = [0,0,0]; sum.set(k,a); }
    a[0]+=na.getX(i); a[1]+=na.getY(i); a[2]+=na.getZ(i);
  }
  const out = new Float32Array(pa.count*3);
  for(let i=0;i<pa.count;i++){
    const a = sum.get(key(i)), l = Math.hypot(a[0],a[1],a[2]) || 1;
    out[i*3] = a[0]/l; out[i*3+1] = a[1]/l; out[i*3+2] = a[2]/l;
  }
  geo.setAttribute('onorm', new THREE.BufferAttribute(out,3));
}
const INK = 0x1a1433;
const outlineMat = new THREE.MeshBasicMaterial({color:INK, side:THREE.BackSide});
outlineMat.onBeforeCompile = sh => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>','#include <common>\nattribute vec3 onorm;')
    .replace('#include <begin_vertex>','vec3 transformed = position + onorm*0.065;');
};
function outlined(mesh){
  smoothNormals(mesh.geometry);
  mesh.add(new THREE.Mesh(mesh.geometry, outlineMat));
  return mesh;
}

// ---------- canvas texture toolkit ----------
function canvasTex(w, h, draw, rx, ry){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if(rx) t.repeat.set(rx, ry);
  t.anisotropy = MAX_ANISO;
  return t;
}
function noiseDots(ctx, w, h, n, lo, hi, size){
  for(let i=0;i<n;i++){
    const v = Math.floor(rand(lo,hi));
    ctx.fillStyle = 'rgb('+v+','+v+','+(v-4)+')';
    ctx.fillRect(Math.random()*w, Math.random()*h, size||2, size||2);
  }
}
function glowTexture(){
  return canvasTex(64,64,(ctx,w,h)=>{
    const g = ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(0.35,'rgba(255,255,255,0.55)'); g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
  });
}
const glowTex = glowTexture();

// =====================================================================
//  time of day  (day -> sunset -> night -> day ... as you run farther)
// =====================================================================
const PH = [
  {top:0x2b78ff, hor:0xbfe6ff, hs:0xffffff, hg:0x8a98b4, hi:0.95, sc:0xfff1d0, si:0.75, sunEl:0.36, sunCol:0xfff4cc, cloud:0xffffff, night:0},
  {top:0x4a3f9a, hor:0xffa86b, hs:0xffd2a8, hg:0x7a6580, hi:0.85, sc:0xff9a5a, si:0.8,  sunEl:0.06, sunCol:0xff8a3d, cloud:0xffc9a0, night:0.25},
  {top:0x0a0f2e, hor:0x2c3d85, hs:0x93a6ff, hg:0x2b3050, hi:0.62, sc:0x8fa4ff, si:0.4,  sunEl:-0.3, sunCol:0x8fa4ff, cloud:0x56669f, night:1}
];
const PH_LEN = 1100;           // metres per phase
let nightNow = -1;

const skyU = {top:{value:new THREE.Color()}, hor:{value:new THREE.Color()}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(170,16,12), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite:false,
  vertexShader: 'varying float vH; void main(){ vH = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying float vH; void main(){ float t = pow(clamp(vH*1.7,0.0,1.0),0.7); gl_FragColor = vec4(mix(hor,top,t),1.0); }'
}));
sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

const skyGroup = new THREE.Group(); scene.add(skyGroup);
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, transparent:true, depthWrite:false, fog:false, blending:THREE.AdditiveBlending}));
sunGlow.scale.set(95,95,1); skyGroup.add(sunGlow);
const sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, transparent:true, depthWrite:false, fog:false, color:0xffffff}));
sunDisc.scale.set(26,26,1); skyGroup.add(sunDisc);

const cloudTex = canvasTex(128,64,(ctx,w,h)=>{
  for(let i=0;i<14;i++){
    const x = rand(26,102), y = rand(26,42), r = rand(12,22);
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba(255,255,255,0.9)'); g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0,0,w,h);
  }
});
const cloudMat = new THREE.SpriteMaterial({map:cloudTex, transparent:true, depthWrite:false, fog:false, opacity:0.9});
const clouds = [];
for(let i=0;i<9;i++){
  const s = new THREE.Sprite(cloudMat);
  s.scale.set(rand(34,60), rand(11,18), 1);
  s.position.set(rand(-120,120), rand(26,52), rand(-150,-60));
  skyGroup.add(s); clouds.push(s);
}
const starPos = [];
for(let i=0;i<160;i++){
  const a = rand(0,Math.PI*2), e = rand(0.12,1.3), r = 160;
  starPos.push(Math.cos(a)*Math.cos(e)*r, Math.sin(e)*r, Math.sin(a)*Math.cos(e)*r);
}
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos,3));
const starMat = new THREE.PointsMaterial({color:0xffffff, size:1.5, transparent:true, opacity:0, depthWrite:false, fog:false});
const stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; skyGroup.add(stars);

// things that react to night
const windowMats = [];
const lampGlowMat = new THREE.MeshBasicMaterial({color:0x9a8a70});
const lampSpriteMat = new THREE.SpriteMaterial({map:glowTex, color:0xffc870, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending});
const blinkMat = new THREE.MeshBasicMaterial({vertexColors:true});

const _a = new THREE.Color(), _b = new THREE.Color();
const lerpHex = (ha, hb, k) => _a.setHex(ha).lerp(_b.setHex(hb), k);
function applyTimeOfDay(dist){
  const p = dist/PH_LEN, i = Math.floor(p)%3, fr = p - Math.floor(p);
  const k = smooth(0.55, 1, fr);
  const a = PH[i], b = PH[(i+1)%3];
  skyU.top.value.copy(lerpHex(a.top,b.top,k));
  const hor = lerpHex(a.hor,b.hor,k);
  skyU.hor.value.copy(hor);
  scene.fog.color.copy(hor);
  renderer.setClearColor(hor);
  hemi.color.copy(lerpHex(a.hs,b.hs,k)); hemi.groundColor.copy(lerpHex(a.hg,b.hg,k));
  hemi.intensity = (a.hi + (b.hi-a.hi)*k)*0.68;
  sun.color.copy(lerpHex(a.sc,b.sc,k)); sun.intensity = (a.si + (b.si-a.si)*k)*1.35;
  const el = a.sunEl + (b.sunEl-a.sunEl)*k;
  const sc = lerpHex(a.sunCol,b.sunCol,k);
  sunGlow.material.color.copy(sc); sunDisc.material.color.copy(sc).lerp(_b.setHex(0xffffff),0.6);
  const vis = clamp((el+0.08)*6,0,1);
  sunGlow.material.opacity = 0.75*vis; sunDisc.material.opacity = vis;
  const dir = _v.set(0.28, el, -1).normalize().multiplyScalar(150);
  sunGlow.position.copy(dir); sunDisc.position.copy(dir);
  cloudMat.color.copy(lerpHex(a.cloud,b.cloud,k));
  const n = a.night + (b.night-a.night)*k;
  if(Math.abs(n-nightNow) > 0.004){
    nightNow = n;
    starMat.opacity = smooth(0.4,1,n);
    windowMats.forEach(m => m.emissive.setRGB(1.0*n*0.9, 0.82*n*0.9, 0.55*n*0.9));
    lampGlowMat.color.setRGB(0.6+0.4*n, 0.54+0.36*n, 0.44+0.12*n);
    lampSpriteMat.opacity = 0.9*smooth(0.15,0.9,n);
    roofLightMat.color.setRGB(0.78+0.22*n, 0.82+0.1*n, 0.9-0.2*n);
  }
}

