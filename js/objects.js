"use strict";
// obstacle/coin geometry and game state

// =====================================================================
//  obstacles & coins geometry
// =====================================================================
function buildTrain(cb, ca, snowy){
  const p = [];
  p.push(P(box(1.7,0.5,7.4), 0x23262b, 0, 0.35, 0));
  [-2.6,2.6].forEach(sz => {
    p.push(P(box(1.9,0.3,1.7), 0x15171a, 0, 0.3, sz));
    [-0.97,0.97].forEach(sx => [-0.55,0.55].forEach(dz => p.push(P(cyl(0.3,0.3,0.12,8), 0x0d0e10, sx, 0.3, sz+dz, {rz:Math.PI/2}))));
  });
  p.push(P(box(2.0,1.1,8), cb, 0, 1.0, 0));
  p.push(P(box(2.02,0.25,8.02), ca, 0, 1.675, 0));
  p.push(P(box(2.0,1.2,8), cb, 0, 2.4, 0));
  [-1,1].forEach(side => {
    for(let i=0;i<6;i++){
      const z = -3.1 + i*1.24;
      p.push(P(box(0.06,0.72,0.95), 0x1b2838, side*1.0, 2.35, z));
      p.push(P(box(0.07,0.12,0.8),  0x6f93b8, side*1.0, 2.62, z));
    }
    p.push(P(box(0.06,0.5,0.06), 0x2a2d33, side*1.02, 1.0, 0));       // door seam
  });
  p.push(P(box(1.7,0.18,7.6), 0x8e949c, 0, 3.08, 0));                  // roof
  if(snowy){ p.push(P(box(1.8,0.12,7.5), 0xffffff, 0, 3.23, 0)); [-3.2,3.2].forEach(z => p.push(P(box(1.9,0.1,0.9), 0xffffff, 0, 3.17, z)));
             for(let i=0;i<7;i++) p.push(P(sph(0.1,6,5), i%2 ? 0xffd23f : 0xff3b3b, -0.65+(i%3)*0.65, 3.36, -3 + i)); }   // snow + a few baubles
  [-2.4,0,2.4].forEach(z => p.push(P(box(1.0,0.32,1.4), 0xc2c8d0, 0, 3.32, z)));
  [-1.2,1.2].forEach(z => p.push(P(box(0.5,0.2,0.5), 0x6c727a, 0.3, 3.25, z)));
  // front
  p.push(P(box(1.62,1.07,0.04), 0x0e1116, 0, 2.35, 4.0));
  p.push(P(box(1.5,0.95,0.06),  0x16202c, 0, 2.35, 4.02));
  p.push(P(box(0.1,0.95,0.07),  0x0e1116, 0, 2.35, 4.03));
  p.push(P(box(1.2,0.5,0.06),   0x1a1c20, 0, 0.95, 4.02));
  p.push(P(box(2.0,0.28,0.2),   0x2a2d33, 0, 0.55, 4.05));
  p.push(P(box(0.5,0.2,0.05),   0xf4f1e8, 0, 1.3, 4.03));
  p.push(P(box(1.9,0.1,0.26),   0x2c3038, 0, 3.0, 4.06));
  return mergeParts(p);
}
const trainGlowGeo = mergeParts([
  P(box(0.3,0.22,0.08), 0xfff3b0, -0.62, 1.1, 4.09),
  P(box(0.3,0.22,0.08), 0xfff3b0,  0.62, 1.1, 4.09),
  P(box(0.9,0.14,0.05), 0xffb347, 0, 2.9, 4.1)
]);
const trainColors = [[0xd7263d,0xffffff],[0x1b998b,0xffd166],[0x2e86ab,0xffffff],[0xf46036,0x222222],[0x7a3fb0,0xffd166]];
const trainGeos = trainColors.map(c => buildTrain(c[0], c[1]));
const xmasTrainColors = [[0xd7263d,0xffffff],[0x1f8a4c,0xffd166],[0xb3122a,0xf2e9c9],[0x14653a,0xffffff],[0xd7263d,0x1f8a4c],[0x1f8a4c,0xd7263d]];
const xmasTrainGeos = xmasTrainColors.map(c => buildTrain(c[0], c[1], true));

const lowGeo = (function(){
  const p = [];
  [-0.8,0.8].forEach(x => { p.push(P(box(0.12,0.9,0.12), 0x6b6f76, x, 0.45, 0)); p.push(P(box(0.12,0.08,0.6), 0x4d5158, x, 0.04, 0)); p.push(P(box(0.2,0.14,0.2), 0x2d2f33, x, 1.0, 0)); });
  [0.22,0.52,0.8].forEach(y => { for(let i=0;i<6;i++) p.push(P(box(1.9/6+0.005,0.22,0.1), i%2 ? 0xfdfdfd : 0xff7a1a, -0.79+i*(1.9/6), y, 0.04)); });
  return mergeParts(p);
})();
const lowLampGeo = mergeParts([P(box(0.16,0.12,0.16), 0xffa600, -0.8, 1.1, 0), P(box(0.16,0.12,0.16), 0xffa600, 0.8, 1.1, 0)]);

const gantryGeo = (function(){
  const p = [];
  [-0.95,0.95].forEach(x => { p.push(P(box(0.22,3.3,0.35), 0x8d99ae, x, 1.65, 0)); p.push(P(box(0.5,0.1,0.6), 0x5d6778, x, 0.05, 0)); });
  p.push(P(box(2.0,2.1,0.4), 0xd62839, 0, 2.25, 0));
  p.push(P(box(2.02,0.12,0.42), 0x8e1b27, 0, 1.2, 0));
  [1.55,2.95].forEach(y => p.push(P(box(2.02,0.22,0.42), 0xffffff, 0, y, 0)));
  p.push(P(box(0.32,0.62,0.04), 0xffd60a, 0, 2.5, 0.22));
  const sh = new THREE.Shape(); sh.moveTo(-0.42,0); sh.lineTo(0.42,0); sh.lineTo(0,-0.5); sh.closePath();   // flat symmetric triangle, tip down
  const tip = new THREE.ExtrudeGeometry(sh, {depth:0.05, bevelEnabled:false});
  p.push(P(tip, 0xffd60a, 0, 2.2, 0.2));
  return mergeParts(p);
})();
const gantryLampGeo = mergeParts([P(box(0.2,0.14,0.2), 0xff3030, -0.95, 3.4, 0), P(box(0.2,0.14,0.2), 0xff3030, 0.95, 3.4, 0)]);

const coinGeo = mergeParts([
  P(cyl(0.36,0.36,0.1,16), 0xd99a00, 0, 0, 0, {rx:Math.PI/2}),
  P(cyl(0.3,0.3,0.13,16),  0xffc61a, 0, 0, 0, {rx:Math.PI/2}),
  P(cyl(0.16,0.16,0.15,12), 0xffe680, 0, 0, 0, {rx:Math.PI/2})
]);
const coinMat = toon({vertexColors:true, emissive:0x6a4500});

let obstacles = [], coins = [];
function makeObstacle(type, lane, z){
  const g = new THREE.Group();
  let hl = 0.4, move = 0;
  if(type==='train'){
    g.add(outlined(new THREE.Mesh(pick(XMAS ? xmasTrainGeos : trainGeos), vcMat)));
    g.add(new THREE.Mesh(trainGlowGeo, glowMat));
    hl = 4;
  } else if(type==='low'){
    g.add(outlined(new THREE.Mesh(lowGeo, vcMat)));
    g.add(new THREE.Mesh(lowLampGeo, blinkMat));
    hl = 0.3;
  } else {
    g.add(outlined(new THREE.Mesh(gantryGeo, vcMat)));
    g.add(new THREE.Mesh(gantryLampGeo, blinkMat));
    hl = 0.3;
  }
  g.position.set(LANES[lane], 0, z);
  scene.add(g);
  return {type, lane, hl, move, mesh:g};
}
function makeCoin(lane, y, z){
  const m = new THREE.Mesh(coinGeo, coinMat);
  m.position.set(LANES[lane], y, z); scene.add(m);
  coins.push({mesh:m, lane, y, ph:Math.random()*6});
}
function coinLine(lane, n, z0, y){
  for(let i=0;i<n;i++) makeCoin(lane, y||1.0, z0 - i*1.6);
}

// =====================================================================
//  game state
// =====================================================================
const S = {
  state:'menu', speed:8, dist:0, score:0, coins:0,
  lane:1, px:0, py:0, vy:0, rolling:0, rollSpin:0, onGround:true,
  gapAcc:0, time:0, shake:0, deadT:0, pz:0, vz:0, vx:0, dust:0, pending:[], stumble:0, grace:0, stumbleObj:null, prevLane:1, avoidLane:-1, paused:false, shopOpen:false
};
const BASE_SPEED = 13, MAX_SPEED = 34;
window.CityDash = {S, make:(t,l,z)=>{ const o = makeObstacle(t,l,z); obstacles.push(o); return o; }, obstacles:()=>obstacles, spawn:()=>spawnRow(), roofs, clear:()=>clearAll()};   // debugging hooks
