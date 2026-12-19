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
// Christmas palette: crisp winter day, rosy dusk, deep teal night
const PH_X = [
  {top:0x5a9be8, hor:0xe4f1ff, hs:0xf2f8ff, hg:0x9fb4d0, hi:0.98, sc:0xfff6e4, si:0.7,  sunEl:0.30, sunCol:0xfff8e0, cloud:0xffffff, night:0},
  {top:0x6d4a9e, hor:0xffb4b8, hs:0xffd9e0, hg:0x8c7098, hi:0.88, sc:0xffa0a0, si:0.75, sunEl:0.06, sunCol:0xff9a8a, cloud:0xffd2d8, night:0.25},
  {top:0x050d26, hor:0x1d4a68, hs:0x8fbfff, hg:0x253a58, hi:0.66, sc:0x9fc4ff, si:0.42, sunEl:-0.3, sunCol:0x9fc4ff, cloud:0x4f6f9a, night:1}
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
  const T = XMAS ? PH_X : PH, a = T[i], b = T[(i+1)%3];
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



// =====================================================================
//  Christmas: falling snow + Santa's sleigh crossing the sky
// =====================================================================
const SNOW_N = 700, SNOW_X = 16, SNOW_Y = 20, SNOW_Z0 = -50, SNOW_Z1 = 10;
const snowArr = new Float32Array(SNOW_N*3), snowVel = new Float32Array(SNOW_N*2);
for(let i=0;i<SNOW_N;i++){
  snowArr[i*3]   = rand(-SNOW_X,SNOW_X);
  snowArr[i*3+1] = rand(0,SNOW_Y);
  snowArr[i*3+2] = rand(SNOW_Z0,SNOW_Z1);
  snowVel[i*2] = rand(1.6,3.2); snowVel[i*2+1] = rand(0,6.28);
}
const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowArr,3));
const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({map:glowTex, color:0xffffff, size:0.55, transparent:true, opacity:1, depthWrite:false}));
snow.frustumCulled = false; scene.add(snow); xm(snow,'on');
function updateSnow(dt, speed){
  if(!XMAS) return;
  const t = performance.now()*0.001;
  for(let i=0;i<SNOW_N;i++){
    const k = i*3;
    snowArr[k+1] -= snowVel[i*2]*dt;
    snowArr[k]   += Math.sin(t*0.8 + snowVel[i*2+1])*0.6*dt;
    snowArr[k+2] += speed*dt;                       // the flakes rush past as you run
    if(snowArr[k+1] < 0){ snowArr[k+1] = SNOW_Y; snowArr[k] = rand(-SNOW_X,SNOW_X); }
    if(snowArr[k+2] > SNOW_Z1){ snowArr[k+2] = SNOW_Z0; snowArr[k] = rand(-SNOW_X,SNOW_X); }
  }
  snowGeo.attributes.position.needsUpdate = true;
}

// Santa, sleigh and four reindeer (built facing -x, i.e. flying to the left)
const santaMat = toon({vertexColors:true, fog:false});
const santaNoseMat = new THREE.MeshBasicMaterial({color:0xff2a2a, fog:false});
const santa = new THREE.Group(); xm(santa,'on'); santa.visible = false;
function santaPart(g, m){ const me = new THREE.Mesh(g, m); me.renderOrder = -5; m.depthTest = false; m.depthWrite = false; santa.add(me); return me; }
const sleighGeo = mergeParts([
  P(box(2.6,0.25,1.3), 0x7a1f1f, 0, 0.5, 0),                       // floor
  P(box(2.6,0.7,0.14), 0xd7263d, 0, 0.95, 0.62),                    // sides
  P(box(2.6,0.7,0.14), 0xd7263d, 0, 0.95, -0.62),
  P(box(0.14,1.2,1.3), 0xd7263d, 1.25, 1.2, 0),                     // back rest
  P(box(0.7,0.5,1.3), 0xd7263d, -1.35, 0.8, 0),                     // curled front
  P(box(0.14,0.5,1.3), 0xffd23f, -1.7, 1.15, 0),
  P(box(3.4,0.1,0.12), 0xffc61a, 0, 0.1, 0.55),                     // runners
  P(box(3.4,0.1,0.12), 0xffc61a, 0, 0.1, -0.55),
  P(box(0.1,0.4,0.1), 0xffc61a, -0.8, 0.3, 0.55), P(box(0.1,0.4,0.1), 0xffc61a, 0.8, 0.3, 0.55),
  P(box(0.1,0.4,0.1), 0xffc61a, -0.8, 0.3, -0.55), P(box(0.1,0.4,0.1), 0xffc61a, 0.8, 0.3, -0.55),
  P(sph(0.8,10,8), 0x8b5e3c, 0.75, 1.4, 0, {sy:0.9}),                // sack of presents
  P(box(0.4,0.4,0.4), 0x3fa9f5, 0.35, 1.9, 0.3), P(box(0.36,0.36,0.36), 0x57c84d, 0.9, 2.0, -0.3),
  P(box(0.9,1.0,0.8), 0xd7263d, -0.2, 1.4, 0),                       // Santa: coat
  P(box(0.92,0.18,0.82), 0x222222, -0.2, 1.2, 0),                    // belt
  P(box(0.1,0.7,0.84), 0xffffff, -0.65, 1.4, 0),                     // coat trim
  P(sph(0.34,10,8), 0xffd2b0, -0.35, 2.1, 0),                        // head
  P(box(0.2,0.3,0.5), 0xffffff, -0.6, 1.95, 0),                      // beard
  P(cyl(0.02,0.36,0.7,8), 0xd7263d, -0.25, 2.6, 0, {rz:0.35}),      // hat
  P(sph(0.13,8,6), 0xffffff, 0.0, 2.9, 0),
  P(box(0.7,0.12,0.5), 0xffffff, -0.3, 2.35, 0),                     // hat band
  P(box(0.1,0.1,0.5), 0x222222, -0.5, 1.45, 0)
]);
const deerGeo = mergeParts([
  P(box(1.5,0.7,0.6), 0x8b5a2b, 0, 1.5, 0),                         // body
  P(box(0.5,0.4,0.55), 0xf2e6d0, 0.5, 1.35, 0),                     // belly patch
  P(box(0.14,0.8,0.16), 0x6b4423, -0.55, 0.75, 0.2), P(box(0.14,0.8,0.16), 0x6b4423, -0.55, 0.75, -0.2),
  P(box(0.14,0.8,0.16), 0x6b4423, 0.55, 0.75, 0.2), P(box(0.14,0.8,0.16), 0x6b4423, 0.55, 0.75, -0.2),
  P(box(0.4,0.9,0.3), 0x8b5a2b, -0.85, 2.0, 0, {rz:-0.35}),         // neck
  P(box(0.6,0.4,0.4), 0x8b5a2b, -1.25, 2.4, 0),                     // head
  P(box(0.1,0.35,0.06), 0xdcc08a, -1.3, 2.85, 0.12, {rz:0.3}), P(box(0.1,0.35,0.06), 0xdcc08a, -1.3, 2.85, -0.12, {rz:0.3}),
  P(box(0.08,0.5,0.06), 0xdcc08a, -1.2, 3.1, 0.14, {rz:-0.3}), P(box(0.08,0.5,0.06), 0xdcc08a, -1.2, 3.1, -0.14, {rz:-0.3}),
  P(box(0.3,0.08,0.08), 0xdcc08a, -1.35, 3.25, 0.22), P(box(0.3,0.08,0.08), 0xdcc08a, -1.35, 3.25, -0.22),
  P(box(0.2,0.2,0.1), 0x6b4423, 0.78, 1.8, 0),                      // tail
  P(box(0.9,0.12,0.5), 0xd7263d, -0.55, 1.9, 0)                     // harness
]);
const sleighMesh = santaPart(sleighGeo, santaMat);
const deer = [];
for(let i=0;i<4;i++){ const d = santaPart(deerGeo, santaMat); d.position.x = -4.6 - i*2.6; deer.push(d); }
const ropeGeo = mergeParts([P(box(11.0,0.06,0.06), 0xc9a24a, -6.0, 1.7, 0.18), P(box(11.0,0.06,0.06), 0xc9a24a, -6.0, 1.7, -0.18)]);
santaPart(ropeGeo, santaMat);
const noseX = -4.6 - 3*2.6 - 1.55;
const nose = santaPart(new THREE.SphereGeometry(0.16,8,6), santaNoseMat); nose.position.set(noseX, 2.35, 0);
const noseGlow = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:0xff3030, transparent:true, depthWrite:false, depthTest:false, fog:false, blending:THREE.AdditiveBlending}));
noseGlow.scale.set(3,3,1); noseGlow.position.set(noseX, 2.35, 0.3); noseGlow.renderOrder = -4; santa.add(noseGlow);
const sparkMat = new THREE.SpriteMaterial({map:glowTex, color:0xffe9a0, transparent:true, depthWrite:false, depthTest:false, fog:false, blending:THREE.AdditiveBlending});
for(let i=0;i<8;i++){ const s = new THREE.Sprite(sparkMat); s.scale.setScalar(1.6 - i*0.15); s.position.set(2.2 + i*1.6, 0.4 + (i%2)*0.5, 0); s.renderOrder = -4; santa.add(s); }
santa.scale.setScalar(3.2);
skyGroup.add(santa);

const SANTA_Y = 25, SANTA_Z = -95, SANTA_SPAN = 150, SANTA_SPEED = 17;
let santaTimer = 6, santaFly = false;           // seconds until the next fly-by; first one comes soon
function updateSanta(dt){
  if(!XMAS){ santa.visible = false; santaFly = false; return; }
  if(!santaFly){
    santaTimer -= dt;
    if(santaTimer <= 0){ santaFly = true; santa.position.set(SANTA_SPAN, SANTA_Y, SANTA_Z); santa.visible = true; sfx.sleigh(); }
    return;
  }
  santa.position.x -= SANTA_SPEED*dt;
  const t = performance.now()*0.001;
  santa.position.y = SANTA_Y + Math.sin(t*1.6)*1.6;
  santa.rotation.z = Math.sin(t*1.6 + 0.5)*0.05;
  deer.forEach((d,i) => { d.position.y = Math.sin(t*5 + i*0.9)*0.25; d.rotation.z = Math.sin(t*5 + i*0.9)*0.06; });
  nose.position.y = 2.35 + deer[3].position.y; noseGlow.position.y = nose.position.y;
  noseGlow.material.opacity = 0.7 + 0.3*Math.sin(t*9);
  if(santa.position.x < -SANTA_SPAN){ santaFly = false; santa.visible = false; santaTimer = rand(25,45); }
}
