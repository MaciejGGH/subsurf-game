"use strict";
// constants, ground/tracks, city buildings and props

// =====================================================================
//  constants
// =====================================================================
const LANE = 2.2;
const LANES = [-LANE, 0, LANE];
const GRAVITY = 30, JUMP_V = 10.5;
const SPAWN_Z = -95, DESPAWN_Z = 10;

// =====================================================================
//  world: ground, tracks, dividers
// =====================================================================
const world = new THREE.Group(); scene.add(world);
const scrollTex = [];      // [texture, tileLengthInMetres] — scrolled to fake speed
function scrolling(tex, tile){ scrollTex.push([tex, tile]); return tex; }

// concrete platform
const concreteTex = scrolling(canvasTex(256,256,(ctx,w,h)=>{
  ctx.fillStyle = '#b9c2cc'; ctx.fillRect(0,0,w,h);
  noiseDots(ctx,w,h,500,160,182,3);
  for(let i=0;i<8;i++){ ctx.fillStyle='rgba(90,95,100,0.07)'; ctx.fillRect(Math.random()*w,Math.random()*h,rand(20,70),rand(20,70)); }
  ctx.fillStyle = 'rgba(70,76,84,0.55)';
  ctx.fillRect(0,0,w,3); ctx.fillRect(0,0,3,h); ctx.fillRect(0,h/2,w,2); ctx.fillRect(w/2,0,2,h);
}, 120/8, 270/8), 8);
const snowGroundTex = scrolling(canvasTex(256,256,(ctx,w,h)=>{
  ctx.fillStyle = '#eef4fb'; ctx.fillRect(0,0,w,h);
  noiseDots(ctx,w,h,500,226,246,3);
  for(let i=0;i<10;i++){ ctx.fillStyle='rgba(150,175,215,0.13)'; ctx.fillRect(Math.random()*w,Math.random()*h,rand(24,80),rand(24,80)); }
  ctx.fillStyle = 'rgba(150,170,205,0.35)';
  ctx.fillRect(0,0,w,2); ctx.fillRect(0,0,2,h); ctx.fillRect(0,h/2,w,1); ctx.fillRect(w/2,0,1,h);
}, 120/8, 270/8), 8);
const ground = new THREE.Mesh(box(120,0.2,270), toon({map:concreteTex}));
ground.position.set(0,-0.1,-110); world.add(ground);

// gravel track bed with sleepers baked into the texture (scrolls)
const bedTex = scrolling(canvasTex(128,256,(ctx,w,h)=>{
  ctx.fillStyle = '#7a736b'; ctx.fillRect(0,0,w,h);
  noiseDots(ctx,w,h,260,112,138,5);
  [0, h/2].forEach(y0 => {
    ctx.fillStyle = '#4d3727'; ctx.fillRect(w*0.08, y0+4, w*0.84, 20);
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(w*0.08, y0+22, w*0.84, 4);
    ctx.fillStyle = '#6a4d37'; for(let i=0;i<5;i++) ctx.fillRect(w*0.1+Math.random()*w*0.78, y0+6+Math.random()*14, rand(8,24), 1);
    ctx.fillStyle = '#9aa1a8'; [0.21,0.79].forEach(fx => ctx.fillRect(w*fx-7, y0+5, 14, 18));   // rail plates
  });
}, 1, 270/5), 5);
const bedSnowTex = scrolling(canvasTex(128,256,(ctx,w,h)=>{
  ctx.fillStyle = '#c9d3df'; ctx.fillRect(0,0,w,h);
  noiseDots(ctx,w,h,260,205,240,5);
  [0, h/2].forEach(y0 => {
    ctx.fillStyle = '#5a4332'; ctx.fillRect(w*0.08, y0+4, w*0.84, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(w*0.08, y0+4, w*0.84, 7);         // snow on the sleepers
    ctx.fillStyle = '#9aa1a8'; [0.21,0.79].forEach(fx => ctx.fillRect(w*fx-7, y0+5, 14, 18));
  });
}, 1, 270/5), 5);
const bedGeo = box(1.9,0.22,270), bedMat = toon({map:bedTex});
LANES.forEach(x => { const b = new THREE.Mesh(bedGeo, bedMat); b.position.set(x,-0.09,-110); world.add(b); });

// rails (merged)
const railParts = [];
LANES.forEach(x => [-0.55,0.55].forEach(dx => {
  railParts.push(P(box(0.1,0.12,270), 0xd5dbe2, x+dx, 0.05, -110));
  railParts.push(P(box(0.05,0.03,270), 0xffffff, x+dx, 0.12, -110));
}));
const rails = new THREE.Mesh(mergeParts(railParts), vcMat); world.add(rails);

// hazard-striped dividers (scroll)
const hazardTex = scrolling(canvasTex(32,128,(ctx,w,h)=>{
  ctx.fillStyle = '#f5c518'; ctx.fillRect(0,0,w,h);
  ctx.fillStyle = '#1d1d1d';
  for(let y=-w; y<h+w; y+=h/2){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y-w); ctx.lineTo(w,y-w+h/4); ctx.lineTo(0,y+h/4); ctx.fill(); }
}, 1, 270/1.12), 1.12);
const divSide = mat(0xe9b616);
const divMats = [divSide,divSide,toon({map:hazardTex}),divSide,divSide,divSide];
const divGeo = box(0.28,0.3,270);
[-1.5*LANE, -0.5*LANE, 0.5*LANE, 1.5*LANE].forEach(x => {
  const d = new THREE.Mesh(divGeo, divMats); d.position.set(x,0.05,-110); world.add(d);
});

// =====================================================================
//  city: near buildings (windows texture, lit at night), far skyline, props
// =====================================================================
const palette = [0xff7f9c,0xffa94d,0xffd93d,0x5fd97a,0x4d9bff,0xa97bff,0xff6363,0x3fd5e8,0xf283ff,0xffb07a];
function windowTextures(cols, rows){
  const W = 128, H = 256, cw = W/cols, ch = H/rows;
  const lit = []; for(let r=0;r<rows;r++){ lit[r] = []; for(let c=0;c<cols;c++) lit[r][c] = Math.random() < 0.55; }
  const awning = pick(['#e63946','#2a9d8f','#f4a261','#6a4c93']);
  const diffuse = canvasTex(W,H,(ctx)=>{
    ctx.fillStyle = '#f6f2ea'; ctx.fillRect(0,0,W,H);
    for(let r=0;r<rows;r++){
      const y0 = r*ch;
      ctx.fillStyle = 'rgba(0,0,0,0.07)'; ctx.fillRect(0,y0,W,2);
      if(r === rows-1){
        ctx.fillStyle = '#4b6283'; ctx.fillRect(4, y0+ch*0.32, W-8, ch*0.62);
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(4, y0+ch*0.32, W-8, ch*0.12);
        ctx.fillStyle = awning; ctx.fillRect(0, y0+ch*0.14, W, ch*0.2);
        ctx.fillStyle = 'rgba(255,255,255,0.7)'; for(let x=0;x<W;x+=16) ctx.fillRect(x, y0+ch*0.14, 8, ch*0.2);
      } else for(let c=0;c<cols;c++){
        const x0 = c*cw;
        ctx.fillStyle = '#34465f'; ctx.fillRect(x0+cw*0.2, y0+ch*0.2, cw*0.6, ch*0.58);
        ctx.fillStyle = 'rgba(190,225,255,0.35)';
        ctx.beginPath(); ctx.moveTo(x0+cw*0.2,y0+ch*0.2); ctx.lineTo(x0+cw*0.55,y0+ch*0.2); ctx.lineTo(x0+cw*0.2,y0+ch*0.5); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(x0+cw*0.16, y0+ch*0.78, cw*0.68, ch*0.05);
      }
    }
  });
  const emissive = canvasTex(W,H,(ctx)=>{
    ctx.fillStyle = '#000'; ctx.fillRect(0,0,W,H);
    for(let r=0;r<rows;r++){
      const y0 = r*ch;
      if(r === rows-1){ ctx.fillStyle = '#ffe2a0'; ctx.fillRect(4, y0+ch*0.32, W-8, ch*0.62); }
      else for(let c=0;c<cols;c++) if(lit[r][c]){ ctx.fillStyle = Math.random()<0.8 ? '#fff0c8' : '#bfe0ff'; ctx.fillRect(c*cw+cw*0.2, y0+ch*0.2, cw*0.6, ch*0.58); }
    }
  });
  return {diffuse, emissive};
}
function roofParts(w, d, h){
  const parts = [P(box(w+0.3,0.5,d+0.3), 0x4e5561, 0, h+0.25, 0),
                 P(box(w-0.3,0.1,d-0.3), 0x2f343d, 0, h+0.48, 0)];
  const r = Math.random();
  if(r < 0.35){            // water tower
    parts.push(P(cyl(0.9,0.9,1.5,10), 0x8b5e3c, 0.5, h+1.7, 0));
    parts.push(P(cyl(0.02,1.0,0.7,10), 0x5a3d28, 0.5, h+2.8, 0));
    [-0.6,0.6].forEach(dz => [0,1.0].forEach(dx => parts.push(P(box(0.1,1.0,0.1), 0x3b3b3b, dx, h+1.0, dz))));
  } else if(r < 0.7){      // AC units + antenna
    parts.push(P(box(1.4,0.8,1.0), 0xb9c0c8, -0.8, h+0.9, 0.6));
    parts.push(P(box(1.0,0.6,0.8), 0xaab1b9, 0.9, h+0.8, -0.8));
    parts.push(P(box(0.1,3.4,0.1), 0x3b3b3b, 0.3, h+2.2, 0.8));
    parts.push(P(box(0.9,0.08,0.08), 0x3b3b3b, 0.3, h+3.3, 0.8));
  }
  return parts;
}
// ---------- Christmas decorations ----------
const snowMat = toon({color:0xf6f9ff});
const bulbMats = [0xff3b3b,0x3bff6a,0xffd23f,0x4db8ff].map(c => new THREE.MeshBasicMaterial({color:c}));
const bulbBase = bulbMats.map(m => m.color.clone());
// points: [[x,y,z],...] -> group of 4 merged meshes (one per bulb colour)
function bulbString(pts, size){
  const g = new THREE.Group(), sz = size||0.24;
  for(let k=0;k<4;k++){
    const parts = pts.filter((_,i) => i%4===k).map(p => P(box(sz,sz*1.2,sz), 0xffffff, p[0], p[1], p[2]));
    if(parts.length) g.add(new THREE.Mesh(mergeParts(parts), bulbMats[k]));   // vertex colour is multiplied away: material colour wins
  }
  return xm(g,'on');
}
function twinkleBulbs(t){
  bulbMats.forEach((m,i) => m.color.copy(bulbBase[i]).multiplyScalar(0.45 + 0.55*(0.5+0.5*Math.sin(t*3.2 + i*1.7))));
}
function perimeter(w, d, y, step){
  const pts = [], hx = w/2+0.14, hz = d/2+0.14;
  for(let x=-hx; x<=hx; x+=step){ pts.push([x,y,hz],[x,y,-hz]); }
  for(let z=-hz+step; z<hz; z+=step){ pts.push([hx,y,z],[-hx,y,z]); }
  return pts;
}
function makeBuilding(far){
  const w = far ? rand(10,14) : rand(5,8), d = far ? rand(9,12) : rand(6,8);
  const h = far ? 3*Math.round(rand(10,16)) : 3*Math.round(rand(3,8));
  const cols = Math.max(2, Math.round(w/1.7)), rows = Math.max(2, Math.round(h/3));
  const t = windowTextures(cols, rows);
  const m = toon({map:t.diffuse, emissiveMap:t.emissive, emissive:0x000000, color:pick(palette)});
  windowMats.push(m);
  const g = new THREE.Group();
  const body = new THREE.Mesh(box(w,h,d), m); body.position.y = h/2; if(!far) outlined(body); g.add(body);
  g.add(new THREE.Mesh(mergeParts(roofParts(w,d,h)), vcMat));
  // Christmas: snow on the roof, string lights under the eaves
  const cap = new THREE.Mesh(box(w+0.4,0.22,d+0.4), snowMat); cap.position.y = h+0.58; g.add(xm(cap,'on'));
  const cap2 = new THREE.Mesh(box(w-0.5,0.16,d-0.5), snowMat); cap2.position.y = h+0.75; g.add(xm(cap2,'on'));
  if(!far){
    g.add(bulbString(perimeter(w,d,h-0.35,0.75)));
    g.add(bulbString(perimeter(w,d,2.85,0.9)));
  } else {
    g.add(bulbString(perimeter(w,d,h-0.4,1.4), 0.4));
  }
  g.userData.w = w;
  return g;
}
const NEAR_PROTO = [], FAR_PROTO = [];
for(let i=0;i<14;i++) NEAR_PROTO.push(makeBuilding(false));
for(let i=0;i<6;i++)  FAR_PROTO.push(makeBuilding(true));

const NEAR_N = 14, NEAR_STEP = 9, NEAR_LOOP = NEAR_N*NEAR_STEP;
const FAR_N = 5,  FAR_STEP = 28, FAR_LOOP = FAR_N*FAR_STEP;
const nearB = [], farB = [];
for(let side=-1; side<=1; side+=2){
  for(let i=0;i<NEAR_N;i++){
    const b = NEAR_PROTO[(i*5 + (side>0?3:0)) % NEAR_PROTO.length].clone();
    b.position.set(side*(LANE*1.5+5+b.userData.w/2+rand(0,2)), 0, 10 - i*NEAR_STEP);
    world.add(b); nearB.push(b);
  }
  for(let i=0;i<FAR_N;i++){
    const b = FAR_PROTO[(i*2 + (side>0?1:0)) % FAR_PROTO.length].clone();
    b.position.set(side*(LANE*1.5+17+b.userData.w/2+rand(0,8)), 0, -10 - i*FAR_STEP);
    world.add(b); farB.push(b);
  }
}

// side props: street lamps & trees alternate
const lampGeo = mergeParts([
  P(box(0.34,0.3,0.34), 0x3f444c, 0, 0.15, 0),
  P(box(0.12,3.7,0.12), 0x4a4f57, 0, 1.85, 0),
  P(box(1.1,0.1,0.1),  0x4a4f57, 0.5, 3.7, 0),
  P(box(0.46,0.12,0.28), 0x3a3f46, 1.0, 3.7, 0)
]);
const lampGlowGeo = new THREE.BoxGeometry(0.38,0.05,0.22);
const treeGeo = mergeParts([
  P(cyl(0.11,0.15,1.3,6), 0x6d4c2f, 0, 0.65, 0),
  P(new THREE.IcosahedronGeometry(1.05,0), 0x3f9a45, 0, 2.2, 0, {sy:0.95}),
  P(new THREE.IcosahedronGeometry(0.8,0),  0x57b856, 0.15, 3.05, 0.1),
  P(new THREE.IcosahedronGeometry(0.55,0), 0x6fcf63, -0.2, 3.6, -0.1)
]);
const xtreeGeo = (function(){
  const p = [P(cyl(0.14,0.18,0.9,6), 0x6d4c2f, 0, 0.45, 0)];
  [[1.25,1.2,0.95,0x1d7a3a],[1.0,2.0,0.9,0x249347],[0.75,2.75,0.85,0x2bab53],[0.5,3.45,0.8,0x33c260]].forEach(([r,y,h,c]) => {
    p.push(P(cyl(0.02,r,h,8), c, 0, y, 0));
    p.push(P(cyl(0.02,r*0.55,h*0.4,8), 0xffffff, 0, y+h*0.3, 0));              // snow on the boughs
  });
  [[0.75,1.0,0.55,0xff3b3b],[-0.7,1.35,0.4,0xffd23f],[0.35,1.9,-0.7,0x4db8ff],[-0.5,2.1,0.55,0xff3b3b],[0.45,2.7,0.35,0xffd23f],[-0.25,2.95,-0.4,0xff7ad9],[0.2,3.5,0.3,0x4db8ff]]
    .forEach(([x,y,z,c]) => p.push(P(sph(0.13,6,5), c, x, y, z)));
  p.push(P(new THREE.OctahedronGeometry(0.28,0), 0xffd23f, 0, 4.05, 0, {sy:1.3}));   // star
  return mergeParts(p);
})();
const wreathGeo = mergeParts([
  P(new THREE.TorusGeometry(0.34,0.1,6,12), 0x1f8a4c, 0, 0, 0),
  P(box(0.34,0.14,0.06), 0xd7263d, -0.1, -0.32, 0.06, {rz:0.5}), P(box(0.34,0.14,0.06), 0xd7263d, 0.1, -0.32, 0.06, {rz:-0.5}),
  P(sph(0.07,6,5), 0xffd23f, 0, -0.3, 0.1)
]);
const lampBulbs = [];
for(let i=0;i<8;i++) lampBulbs.push([0.1+i*0.13, 3.7+ (i%2?-0.12:-0.02), 0.07]);
const PROP_N = 10, PROP_STEP = 12, PROP_LOOP = PROP_N*PROP_STEP;
const props = [];
for(let side=-1; side<=1; side+=2){
  for(let i=0;i<PROP_N;i++){
    const g = new THREE.Group();
    const isLamp = (i + (side>0?1:0)) % 2 === 0;
    if(isLamp){
      g.add(new THREE.Mesh(lampGeo, vcMat));
      const gl = new THREE.Mesh(lampGlowGeo, lampGlowMat); gl.position.set(1.0,3.62,0); g.add(gl);
      const sp = new THREE.Sprite(lampSpriteMat); sp.scale.set(3.2,3.2,1); sp.position.set(1.0,3.4,0); g.add(sp);
      const wr = new THREE.Mesh(wreathGeo, vcMat); wr.position.set(0, 2.7, 0.14); g.add(xm(wr,'on'));
      g.add(bulbString(lampBulbs, 0.12));
      g.scale.x = -side;       // arm reaches over the tracks
    } else {
      g.add(xm(outlined(new THREE.Mesh(treeGeo, vcMat)),'off'));
      g.add(xm(outlined(new THREE.Mesh(xtreeGeo, vcMat)),'on'));
      const gs = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex, color:0xffe27a, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0.8}));
      gs.scale.set(1.6,1.6,1); gs.position.y = 4.05; g.add(xm(gs,'on'));
      g.rotation.y = rand(0,6.28);
    }
    g.position.set(side*5.3, 0, 8 - i*PROP_STEP - (side>0?6:0));
    world.add(g); props.push(g);
  }
}

// station canopies: purely decorative roofs that pass over the tracks now and then
const roofLightMat = new THREE.MeshBasicMaterial({color:0xcfd8e8});
const ROOF_L = 110, ROOF_N = 2, ROOF_LOOP = 1400;      // one canopy roughly every 700 m
const roofGeo = (function(){
  const p = [];
  p.push(P(box(13.2,0.3,ROOF_L), 0x56688f, 0, 5.85, -ROOF_L/2));                       // slab
  p.push(P(box(13.4,0.7,0.35), 0xffc61a, 0, 5.6, 0.1));                                  // yellow fascia at the front
  p.push(P(box(13.4,0.7,0.35), 0xffc61a, 0, 5.6, -ROOF_L-0.1));
  for(let z=-2; z>-ROOF_L; z-=4) p.push(P(box(12.8,0.35,0.4), 0x3a4766, 0, 5.55, z));    // ribs
  const pillarZ = []; for(let z=-4; z>-ROOF_L; z-=12) pillarZ.push(z);
  [-1,1].forEach(sd => pillarZ.forEach(z => {
    p.push(P(box(0.5,5.7,0.5), 0x8d99ae, sd*6.2, 2.85, z));                             // pillars
    p.push(P(box(0.8,0.3,0.8), 0x5d6778, sd*6.2, 0.15, z));
    p.push(P(box(0.52,0.25,0.52), 0xe63946, sd*6.2, 1.2, z));                           // red band
  }));
  return mergeParts(p);
})();
const roofLightGeo = (function(){
  const p = [];
  [-3.3,0,3.3].forEach(x => { for(let z=-4; z>-ROOF_L; z-=6) p.push(P(box(1.1,0.06,2.2), 0xffffff, x, 5.35, z)); });
  return mergeParts(p);
})();
const roofs = [];
for(let i=0;i<ROOF_N;i++){
  const g = new THREE.Group();
  g.add(outlined(new THREE.Mesh(roofGeo, vcMat)));
  g.add(new THREE.Mesh(roofLightGeo, roofLightMat));
  const rs = new THREE.Mesh(box(13.0,0.3,ROOF_L), snowMat); rs.position.set(0,6.13,-ROOF_L/2); g.add(xm(rs,'on'));
  const cb = []; for(let z=-1; z>-ROOF_L; z-=1.6){ cb.push([-6.6,5.35,z],[6.6,5.35,z]); }
  for(let x=-6.4; x<=6.4; x+=1.0){ cb.push([x,5.35,0.25],[x,5.35,-ROOF_L-0.25]); }
  g.add(bulbString(cb, 0.26));
  g.position.z = -90 - i*ROOF_LOOP/ROOF_N;
  world.add(g); roofs.push(g);
}

