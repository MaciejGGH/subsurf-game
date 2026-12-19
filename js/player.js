"use strict";
// player model, looks, shop accessories and shop UI

// =====================================================================
//  player (merged parts, animated limbs)
// =====================================================================
const player = new THREE.Group(); scene.add(player);
const body = new THREE.Group(); player.add(body);
const SKIN = 0xf1c27d;
// two looks: same skeleton, different outfit and hair
const LOOKS = {
  boy:  {hoodie:0x2f6bff, band:0x1f4fc2, pack:0xffc300, pack2:0xe09f00, pack3:0xffd84d, pants:0x2b3a67, shoe:0xe63946, sole:0xffffff, head:'cap'},
  girl: {hoodie:0xff5fa2, band:0xd63d86, pack:0x2ec4b6, pack2:0x1a9e92, pack3:0x6ee7dc, pants:0x5b3fa0, shoe:0xffffff, sole:0xff5fa2, head:'pony'}
};
const baseTorso = L => [
  P(cyl(0.36,0.33,0.85,10), L.hoodie, 0, 1.1, 0, {sz:0.62}),
  P(cyl(0.375,0.375,0.1,10), 0xffffff, 0, 1.22, 0, {sz:0.64}),
  P(cyl(0.345,0.345,0.1,10), L.band, 0, 0.7, 0, {sz:0.64}),
  P(sph(0.23,8,6), L.hoodie, 0, 1.55, 0.17, {sz:0.8}),                       // hood
  P(box(0.5,0.55,0.22), L.pack, 0, 1.15, 0.31),                              // backpack
  P(box(0.4,0.22,0.08), L.pack2, 0, 0.98, 0.44),
  P(box(0.46,0.05,0.2), L.pack3, 0, 1.45, 0.31),
  P(box(0.07,0.55,0.05), 0x2d2d2d, -0.2, 1.3, 0.12, {rx:-0.2}),
  P(box(0.07,0.55,0.05), 0x2d2d2d,  0.2, 1.3, 0.12, {rx:-0.2})
];
const baseHead = L => {
  const p = [P(sph(0.24,10,8), SKIN, 0, 1.78, 0)];
  if(L.head === 'cap'){
    p.push(P(new THREE.SphereGeometry(0.265,12,6,0,Math.PI*2,0,Math.PI/2), 0xff3b30, 0, 1.82, 0));   // cap
    p.push(P(box(0.3,0.04,0.24), 0xd92b21, 0, 1.8, -0.27));                                         // brim
    p.push(P(box(0.3,0.15,0.1), 0x4a2f1b, 0, 1.7, 0.2));                                            // hair tuft
    p.push(P(box(0.05,0.06,0.04), 0xffffff, 0, 1.9, 0.26));                                         // cap strap clip
  } else {
    const HAIR = 0x3a2318;
    p.push(P(new THREE.SphereGeometry(0.27,12,8,0,Math.PI*2,0,Math.PI*0.62), HAIR, 0, 1.8, 0.02));   // hair cap
    p.push(P(box(0.32,0.09,0.07), HAIR, 0, 1.92, -0.22));                                          // fringe
    p.push(P(sph(0.07,6,5), 0xff5fa2, 0.0, 1.88, 0.27));                                           // hair tie
    p.push(P(sph(0.12,8,6), HAIR, 0, 1.78, 0.34));                                                 // ponytail
    p.push(P(sph(0.1,8,6),  HAIR, 0, 1.66, 0.4, {sy:1.3}));
    p.push(P(sph(0.07,8,6), HAIR, 0, 1.54, 0.42, {sy:1.4}));
  }
  return p;
};
const baseLegs = L => [P(cyl(0.13,0.11,0.72,8), L.pants, 0, -0.4, 0),
                         P(box(0.25,0.14,0.38), L.shoe, 0, -0.78, -0.06),
                         P(box(0.27,0.04,0.4), L.sole, 0, -0.83, -0.06)];
const baseArms = L => [P(cyl(0.1,0.085,0.55,8), L.hoodie, 0, -0.28, 0),
                         P(cyl(0.09,0.09,0.07,8), 0xffffff, 0, -0.55, 0),
                         P(sph(0.09,8,6), SKIN, 0, -0.64, 0)];

// ---------- shop accessories ----------
const CANE_ICON = '<svg viewBox="0 0 32 32" width="30" height="30"><path d="M11 29V12a6 6 0 0 1 12 0v3" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M11 29V12a6 6 0 0 1 12 0v3" fill="none" stroke="#d7263d" stroke-width="5" stroke-linecap="round" stroke-dasharray="4 4"/></svg>';
const ACC = [
  {id:'party',  slot:'head',  name:'Party hat',     icon:'🎉', price:40},
  {id:'phones', slot:'head',  name:'Headphones',    icon:'🎧', price:60},
  {id:'crown',  slot:'head',  name:'Crown',         icon:'👑', price:150},
  {id:'scarf',  slot:'neck',  name:'Scarf',         icon:'🧣', price:50},
  {id:'cape',   slot:'back',  name:'Hero cape',     icon:'🦸', price:90},
  {id:'wings',  slot:'back',  name:'Angel wings',   icon:'🕊️', price:180},
  {id:'gloves', slot:'hands', name:'Gold gloves',   icon:'🧤', price:35},
  {id:'gold',   slot:'feet',  name:'Gold sneakers', icon:'👟', price:120},
  // Christmas shop: replaces the regular items while the Christmas theme is on
  {id:'elfhat',  slot:'head',  name:"Elf's hat",   icon:'🧝', price:80,  xmas:true},
  {id:'elfears', slot:'ears',  name:"Elf's ears",  icon:'👂', price:60,  xmas:true},
  {id:'cane',    slot:'hold',  name:'Candy cane',  icon:CANE_ICON, price:70, xmas:true},
  {id:'santahat',slot:'head',  name:'Santa hat',   icon:'🎅', price:90,  xmas:true},
  {id:'beard',   slot:'face',  name:'Santa beard', icon:'🧔', price:110, xmas:true},
  {id:'sack',    slot:'back',  name:'Gift sack',   icon:'🎁', price:130, xmas:true}
];
const shopItems = () => ACC.filter(it => !!it.xmas === !!XMAS);
const worn = id => { const it = ACC.find(a => a.id === id); return !!it && eq[it.slot] === id && (!!it.xmas === !!XMAS); };
let wallet = 0, owned = [], eq = {};
try {
  wallet = +localStorage.getItem('citydash_wallet') || 0;
  const a = JSON.parse(localStorage.getItem('citydash_acc') || '{}');
  owned = Array.isArray(a.owned) ? a.owned : []; eq = a.eq && typeof a.eq === 'object' ? a.eq : {};
} catch(e){}
function saveWallet(){ try{ localStorage.setItem('citydash_wallet', wallet); }catch(_){} }
function saveAcc(){ try{ localStorage.setItem('citydash_acc', JSON.stringify({owned, eq})); }catch(_){} }
const GOLD = 0xffc61a;
const torsoParts = L => {
  const p = baseTorso(L);
  if(worn('scarf')){
    p.push(P(new THREE.TorusGeometry(0.27,0.08,6,12), 0xff7a1a, 0, 1.5, 0.02, {rx:Math.PI/2, sy:0.8}));
    p.push(P(box(0.14,0.6,0.07), 0xe85d04, 0.12, 1.2, 0.27, {rx:0.12}));
    p.push(P(box(0.14,0.08,0.075), 0xffffff, 0.12, 1.0, 0.27, {rx:0.12}));
  }
  if(worn('sack')){
    p.push(P(sph(0.32,10,8), 0xc1121f, 0, 0.95, 0.66, {sy:1.2, sz:0.75}));
    p.push(P(cyl(0.1,0.1,0.1,8), GOLD, 0, 1.38, 0.64));
    p.push(P(sph(0.1,8,6), 0xc1121f, 0, 1.5, 0.64, {sy:0.8}));
    p.push(P(sph(0.07,6,5), 0xffffff, 0, 0.9, 0.95));
  }
  if(worn('cape')){
    const cs = new THREE.Shape(); cs.moveTo(-0.3,0); cs.lineTo(0.3,0); cs.lineTo(0.45,-0.85); cs.lineTo(-0.45,-0.85); cs.closePath();
    p.push(P(new THREE.ExtrudeGeometry(cs,{depth:0.05,bevelEnabled:false}), 0xd7263d, 0, 1.45, 0.46, {rx:-0.16}));
    p.push(P(box(0.9,0.07,0.07), GOLD, 0, 0.62, 0.56, {rx:-0.16}));
    [-1,1].forEach(sd => p.push(P(sph(0.07,6,5), GOLD, sd*0.3, 1.5, 0.4)));
  }
  if(worn('wings')){
    [-1,1].forEach(sd => [[0.55,1.55,0.7,0],[0.62,1.35,0.35,1],[0.56,1.17,0.1,0]].forEach(w => {
      p.push(P(sph(0.28,8,6), w[3] ? 0xcfe9ff : 0xffffff, sd*w[0], w[1], 0.5, {rz:sd*w[2], sx:1.6, sy:0.45, sz:0.2}));
    }));
  }
  return p;
};
const headParts = L => {
  const p = baseHead(L);
  if(worn('elfhat')){
    const GR = 0x1f8a4c;
    p.push(P(cyl(0.29,0.29,0.09,12), 0xffffff, 0, 2.0, 0));                       // fluffy brim
    p.push(P(cyl(0.01,0.26,0.5,12), GR, 0, 2.26, 0.04, {rx:0.35}));               // green cone, tipped back
    p.push(P(cyl(0.265,0.265,0.07,12), 0xd7263d, 0, 2.07, 0.0));                  // red band
    p.push(P(sph(0.075,8,6), 0xffffff, 0, 2.5, 0.14));                            // pom-pom
    p.push(P(sph(0.045,6,5), GOLD, 0, 2.07, -0.265));                             // little bell
  }
  if(worn('santahat')){
    p.push(P(cyl(0.02,0.27,0.46,12), 0xd7263d, 0, 2.2, 0.05, {rx:0.6}));
    p.push(P(cyl(0.3,0.3,0.1,12), 0xffffff, 0, 2.01, 0));
    p.push(P(sph(0.09,8,6), 0xffffff, 0, 2.36, 0.22));
  }
  if(worn('beard')){
    p.push(P(sph(0.2,10,8), 0xffffff, 0, 1.62, -0.12, {sy:1.15, sz:0.8}));
    [-1,1].forEach(sd => { p.push(P(sph(0.1,8,6), 0xffffff, sd*0.12, 1.68, -0.15, {sz:0.8}));
                           p.push(P(sph(0.07,6,5), 0xffffff, sd*0.06, 1.72, -0.25, {sx:1.5, sy:0.7})); });
  }
  if(worn('elfears')){
    [-1,1].forEach(sd => {
      p.push(P(cyl(0.0,0.075,0.34,6), SKIN, sd*0.31, 1.86, 0.0, {rz:-sd*1.05, sz:0.45}));
      p.push(P(cyl(0.0,0.04,0.2,6), 0xf2a3a0, sd*0.285, 1.84, -0.015, {rz:-sd*1.05, sz:0.3}));
    });
  }
  if(worn('party')){
    p.push(P(cyl(0.01,0.2,0.42,10), 0xff4fa3, 0, 2.28, 0, {rx:0.1}));
    p.push(P(cyl(0.205,0.205,0.04,10), 0xffd93d, 0, 2.08, 0));
    p.push(P(sph(0.07,6,5), 0xffd93d, 0, 2.5, -0.02));
  }
  if(worn('phones')){
    p.push(P(new THREE.TorusGeometry(0.33,0.035,6,14,Math.PI), 0x2d2d2d, 0, 1.78, 0));
    [-1,1].forEach(sd => p.push(P(cyl(0.12,0.12,0.09,10), 0x00c2ff, sd*0.33, 1.78, 0, {rz:Math.PI/2})));
  }
  if(worn('crown')){
    p.push(P(cyl(0.25,0.25,0.12,10), GOLD, 0, 2.12, 0));
    for(let i=0;i<5;i++){ const a = i/5*Math.PI*2; p.push(P(cyl(0.0,0.06,0.17,4), GOLD, Math.cos(a)*0.2, 2.26, Math.sin(a)*0.2)); }
    p.push(P(sph(0.045,6,5), 0xe63946, 0, 2.12, 0.25));
  }
  return p;
};
const legPartsOf = L => baseLegs(worn('gold') ? Object.assign({}, L, {shoe:GOLD, sole:0xffffff}) : L);
const armPartsOf = (L, right) => {
  const p = baseArms(L);
  if(worn('gloves')) p.push(P(sph(0.125,8,6), GOLD, 0, -0.64, 0));
  if(worn('cane') && right){                                                       // gripped in the fist, pointing forward and up
    const ang = 0.45, dy = Math.sin(ang), dz = -Math.cos(ang), hy = -0.64;
    for(let i=0;i<8;i++){ const t = -0.15 + i*0.1;
      p.push(P(cyl(0.028,0.028,0.1), i%2 ? 0xffffff : 0xd7263d, 0, hy + dy*t, dz*t, {rx:-(Math.PI/2-ang)})); }
    const r = 0.09, tipY = hy + dy*0.6, tipZ = dz*0.6, cy = tipY + r*Math.cos(ang), cz = tipZ + r*Math.sin(ang);
    p.push(P(new THREE.TorusGeometry(r,0.028,6,8,Math.PI/2), 0xd7263d, 0, cy, cz, {rx:ang, ry:Math.PI/2, rz:-Math.PI/2}));
    p.push(P(new THREE.TorusGeometry(r,0.028,6,8,Math.PI/2), 0xffffff, 0, cy, cz, {rx:ang, ry:Math.PI/2}));
  }
  return p;
};

const torsoMesh = outlined(new THREE.Mesh(new THREE.BufferGeometry(), vcMat)); body.add(torsoMesh);
const headMesh = outlined(new THREE.Mesh(new THREE.BufferGeometry(), vcMat));
headMesh.scale.setScalar(1.3); headMesh.position.y = -1.55*1.3;   // big cartoon head, same neck position
const headPivot = new THREE.Group(); headPivot.position.y = 1.55;    // pivot at the neck so the head can loll
headPivot.add(headMesh); body.add(headPivot);
function makeLimb(x, y){
  const g = new THREE.Group(); g.position.set(x,y,0);
  g.add(outlined(new THREE.Mesh(new THREE.BufferGeometry(), vcMat))); body.add(g); return g;
}
const legL = makeLimb(-0.17,0.85), legR = makeLimb(0.17,0.85);
const armL = makeLimb(-0.47,1.52), armR = makeLimb(0.47,1.52);

// swap the geometry of a mesh (and of its outline child)
function setGeo(mesh, geo){
  smoothNormals(geo);
  if(mesh.geometry && mesh.geometry.dispose) mesh.geometry.dispose();
  mesh.geometry = geo; mesh.children[0].geometry = geo;
}
let charName = 'boy';
try { const c = localStorage.getItem('citydash_char'); if(LOOKS[c]) charName = c; } catch(e){}
function applyLook(name){
  charName = name; const L = LOOKS[name];
  setGeo(torsoMesh, mergeParts(torsoParts(L)));
  setGeo(headMesh, mergeParts(headParts(L)));
  [legL, legR].forEach(g => setGeo(g.children[0], mergeParts(legPartsOf(L))));
  setGeo(armL.children[0], mergeParts(armPartsOf(L, false)));
  setGeo(armR.children[0], mergeParts(armPartsOf(L, true)));
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('sel', c.dataset.c === name));
}

document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', e => {
  applyLook(c.dataset.c); try{ localStorage.setItem('citydash_char', c.dataset.c); }catch(_){}
  initAudio(); tone(660,0.08,'triangle',0.08,880); e.currentTarget.blur();
}));
applyLook(charName);

// ---------- shop UI ----------
function updateWalletLabels(){
  $('shopBtn').textContent = '🛍 SHOP · 🪙 ' + wallet;
  $('shopWallet').textContent = '🪙 ' + wallet;
}
function renderShop(){
  const g = $('shopGrid'); g.innerHTML = '';
  shopItems().forEach(it => {
    const has = owned.indexOf(it.id) >= 0, on = worn(it.id);
    const d = document.createElement('div'); d.className = 'card' + (on ? ' on' : '');
    const label = on ? '✓ WEARING' : has ? 'WEAR' : '🪙 ' + it.price;
    const cls = on ? 'wearing' : has ? 'own' : (wallet >= it.price ? 'buy' : 'poor');
    d.innerHTML = '<div class="ic">'+it.icon+'</div><div class="nm">'+it.name+'</div><button class="shopact '+cls+'" data-id="'+it.id+'">'+label+'</button>';
    g.appendChild(d);
  });
  updateWalletLabels();
}
function shopAction(id){
  const it = ACC.find(a => a.id === id); if(!it) return;
  const has = owned.indexOf(id) >= 0;
  if(!has){
    if(wallet < it.price){ tone(150,0.2,'sawtooth',0.1,90); const w = $('shopWallet'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); return; }
    wallet -= it.price; owned.push(id); eq[it.slot] = id; saveWallet();
    tone(784,0.08,'square',0.07); setTimeout(()=>tone(1175,0.16,'square',0.07),70);
  } else if(worn(id)){ delete eq[it.slot]; tone(440,0.06,'triangle',0.07,330); }
  else { eq[it.slot] = id; tone(660,0.07,'triangle',0.08,880); }
  saveAcc(); applyLook(charName); renderShop();
}
$('shopGrid').addEventListener('click', e => { const b = e.target.closest('.shopact'); if(b){ initAudio(); shopAction(b.dataset.id); b.blur(); } });
function openShop(){
  if(S.state === 'dead'){     // back to a standing runner so the shop preview looks right
    clearAll();
    Object.assign(S, {state:'menu', px:0, py:0, vy:0, pz:0, vx:0, vz:0, lane:1, onGround:true, rolling:0, stumble:0, speed:8, shake:0});
  }
  S.shopOpen = true; renderShop();
  $('overlay').classList.add('hidden'); $('shop').classList.remove('hidden'); $('toggles').style.display = 'none'; $('hud').style.display = 'none';
}
function closeShop(){
  S.shopOpen = false; player.rotation.y = 0;
  $('shop').classList.add('hidden'); $('overlay').classList.remove('hidden'); $('toggles').style.display = ''; $('hud').style.display = '';
  updateWalletLabels();
}
$('shopBtn').addEventListener('click', () => { initAudio(); openShop(); });
$('shopBack').addEventListener('click', closeShop);
updateWalletLabels();

// dizzy stars orbiting the head
const starTex = canvasTex(64,64,(ctx,w,h)=>{
  ctx.translate(w/2,h/2+2); ctx.beginPath();
  for(let i=0;i<10;i++){ const r = i%2 ? 10 : 26, a = -Math.PI/2 + i*Math.PI/5; ctx.lineTo(Math.cos(a)*r, Math.sin(a)*r); }
  ctx.closePath(); ctx.fillStyle = '#ffd93d'; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#1a1433'; ctx.lineJoin = 'round'; ctx.stroke();
});
starTex.wrapS = starTex.wrapT = THREE.ClampToEdgeWrapping;
const dizzy = new THREE.Group(); dizzy.visible = false; player.add(dizzy);
const dizzyStars = [];
for(let i=0;i<4;i++){
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({map:starTex, transparent:true, fog:false}));
  sp.scale.set(0.36,0.36,1); dizzy.add(sp); dizzyStars.push(sp);
}

// soft blob shadow under the runner
const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),
  new THREE.MeshBasicMaterial({map:glowTexture(), color:0x000000, transparent:true, opacity:0.5, depthWrite:false, fog:false}));
shadow.rotation.x = -Math.PI/2; shadow.position.y = 0.04; scene.add(shadow);

