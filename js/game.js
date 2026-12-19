"use strict";
// particles, spawning, game flow, input, update loop


// =====================================================================
//  particles (one Points object, additive)
// =====================================================================
const PN = 180;
const pPos = new Float32Array(PN*3), pCol = new Float32Array(PN*3), pBase = new Float32Array(PN*3);
const pVel = new Float32Array(PN*3), pLife = new Float32Array(PN), pMax = new Float32Array(PN), pGrav = new Float32Array(PN);
for(let i=0;i<PN;i++) pPos[i*3+1] = -50;
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos,3));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol,3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({size:0.34, map:glowTex, vertexColors:true, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending}));
particles.frustumCulled = false; scene.add(particles);
let pIdx = 0;
function emit(x,y,z,n,o){
  const c = new THREE.Color(o.c);
  for(let k=0;k<n;k++){
    const i = pIdx++ % PN, j = i*3, sp = o.spread||1;
    pPos[j] = x+rand(-.1,.1); pPos[j+1] = y; pPos[j+2] = z+rand(-.1,.1);
    pVel[j]   = (o.vx||0) + rand(-sp,sp);
    pVel[j+1] = (o.vy||0) + rand(-sp*0.6,sp);
    pVel[j+2] = (o.vz||0) + rand(-sp,sp) + (o.scroll ? S.speed : 0);
    pLife[i] = pMax[i] = (o.life||0.5)*rand(0.7,1.3); pGrav[i] = o.g===undefined ? 6 : o.g;
    pBase[j] = c.r; pBase[j+1] = c.g; pBase[j+2] = c.b;
  }
}
function updateParticles(dt){
  for(let i=0;i<PN;i++){
    const j = i*3;
    if(pLife[i] <= 0){ pCol[j]=pCol[j+1]=pCol[j+2]=0; continue; }
    pLife[i] -= dt;
    pVel[j+1] -= pGrav[i]*dt;
    pPos[j] += pVel[j]*dt; pPos[j+1] = Math.max(0.03, pPos[j+1] + pVel[j+1]*dt); pPos[j+2] += pVel[j+2]*dt;
    const f = Math.max(0, pLife[i]/pMax[i]);
    pCol[j] = pBase[j]*f; pCol[j+1] = pBase[j+1]*f; pCol[j+2] = pBase[j+2]*f;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// ---------- spawning ----------
function spawnRow(zOverride){
  const z = zOverride || SPAWN_Z;
  const avoid = S.avoidLane; S.avoidLane = -1;      // a lane that a moving train from the previous row is still passing through
  const d = Math.min(1, S.dist/1500); // difficulty 0..1
  const r = Math.random();
  const types = d<0.15 ? ['low','high','train'] : ['low','high','train','train'];
  const lanePick = () => { let l; do { l = Math.floor(Math.random()*3); } while(l === avoid); return l; };
  if(r < 0.22){
    coinLine(lanePick(), 6, z+4);
  } else if(r < 0.55){
    const l = lanePick(), t = pick(types);
    S.pending.push(makeObstacle(t,l,z));
    const o = avoid >= 0 && avoid !== l ? 3 - l - avoid : (l + 1 + Math.floor(Math.random()*2)) % 3;
    coinLine(o, 5, z+3);
    if(t==='low') for(let i=0;i<3;i++) makeCoin(l, 1.2 + Math.sin(i/2*Math.PI)*0.9, z+1.6-i*1.6);
  } else if(r < 0.82 || d < 0.1 || avoid >= 0){
    const free = avoid >= 0 ? avoid : Math.floor(Math.random()*3);
    for(let l=0;l<3;l++) if(l!==free) S.pending.push(makeObstacle(pick(types),l,z));
    if(avoid < 0) coinLine(free, 5, z+3);
  } else {
    const safe = Math.floor(Math.random()*3);
    for(let l=0;l<3;l++) S.pending.push(makeObstacle(l===safe ? pick(['low','high']) : pick(types),l,z));
  }
  // Sometimes one train of the row drives toward you on its own. It starts further away so that it
  // reaches you at the same moment a standing train of this row would: the row stays fair and avoidable.
  if(S.dist > 150 && Math.random() < 0.4){
    const trains = S.pending.filter(o => o.type === 'train');
    if(trains.length){
      const o = pick(trains);
      o.move = rand(6,9);
      o.mesh.position.z = z*(S.speed + o.move)/S.speed;
      o.mesh.children[1].material = blinkMat;          // flashing headlights = warning
      S.avoidLane = o.lane;                            // keep its lane clear in the next row (it overtakes that row's objects)
    }
  }
  obstacles.push(...S.pending); S.pending.length = 0;
}

// ---------- side bump: stumble and get dizzy instead of crashing ----------
function stumbleOff(o){
  S.stumble = 1.6; S.grace = 0.35; S.stumbleObj = o;
  // bounce back to the lane we came from (or away from the train)
  let back = S.prevLane;
  if(back === o.lane) back = clamp(S.lane + (S.px < o.mesh.position.x ? -1 : 1), 0, 2);
  S.lane = back;
  S.speed = Math.max(S.speed*0.85, Math.min(S.speed, BASE_SPEED));
  S.shake = 0.3;
  tone(320,0.35,'sine',0.14,110); tone(180,0.25,'triangle',0.1,90);
  emit(S.px, 1.2, 0.1, 10, {c:0xffe27a, spread:2.5, vy:1.5, life:0.5, g:5});
}

// ---------- game flow ----------
function clearAll(){
  obstacles.forEach(o => scene.remove(o.mesh)); obstacles = [];
  coins.forEach(c => scene.remove(c.mesh)); coins = [];
}
function startGame(){
  duck = 1; initAudio(); applyVolumes(); player.rotation.y = 0;
  clearAll();
  Object.assign(S, {state:'play', speed:BASE_SPEED, dist:0, score:0, coins:0, lane:1, px:0, py:0, vy:0,
    rolling:0, rollSpin:0, onGround:true, gapAcc:0, time:0, shake:0, pz:0, vz:0, vx:0, stumble:0, grace:0, stumbleObj:null, prevLane:1, avoidLane:-1});
  player.position.set(0,0,0); body.rotation.set(0,0,0); body.scale.set(1,1,1); body.position.set(0,0,0);
  S.paused = false; $('pauseOverlay').classList.add('hidden');
  spawnRow(-38);   // first obstacles show up within ~3 seconds
  $('overlay').classList.add('hidden');
  $('coinN').textContent = 0; $('score').textContent = 0;
}
function endGame(o){
  S.state = 'dead'; S.deadT = 0; S.shake = 0.5;
  // stop the player from sinking into the obstacle: slide the whole scene back so its front face touches the player
  const front = o.mesh.position.z + o.hl;
  const sideCrash = o.type==='train' && front > 0.9;     // crashed into the side: don't teleport the train
  if(!sideCrash && front > -0.3){
    const shift = -0.3 - front;
    obstacles.forEach(q => q.mesh.position.z += shift);
    coins.forEach(q => q.mesh.position.z += shift);
  }
  // bump: thrown backwards (toward the camera) with a small hop; sideways if clipped from the side
  S.vz = 7; S.pz = 0;
  S.vy = 5; S.onGround = false;
  S.vx = Math.abs(o.mesh.position.x - S.px) > 0.55 ? Math.sign(S.px - o.mesh.position.x)*2.5 : 0;
  S.rolling = 0;
  emit(S.px, 1.1, 0.2, 22, {c:0xffd166, spread:4.5, vy:3, vz:3, life:0.7, g:9});
  emit(S.px, 1.1, 0.2, 14, {c:0xffffff, spread:3.5, vy:2, vz:4, life:0.5, g:9});
  sfx.crash(); duck = 0.3; applyVolumes(); saveWallet();
  const sc = Math.floor(S.score);
  let isBest = false;
  if(sc > best){ best = sc; isBest = true; try{ localStorage.setItem('citydash_best', best); }catch(e){} }
  $('best').textContent = 'Best ' + best;
  setTimeout(() => {
    $('title').textContent = 'CRASH!';
    $('stats').innerHTML = 'Score <b>'+sc+'</b> &nbsp;•&nbsp; Coins <b>'+S.coins+'</b> &nbsp;•&nbsp; Bank <b>🪙 '+wallet+'</b>' + (isBest ? '<br>🏆 New best!' : '');
    $('play').textContent = 'PLAY AGAIN';
    $('overlay').classList.remove('hidden');
  }, 800);
}
$('play').addEventListener('click', startGame);

// ---------- pause ----------
function setPaused(p){
  if(p === S.paused || (p && S.state !== 'play')) return;
  S.paused = p;
  $('pauseOverlay').classList.toggle('hidden', !p);
  if(actx){ if(p) actx.suspend(); else actx.resume(); }
  if(!p) last = 0;
}
$('btnPause').addEventListener('click', e => { setPaused(true); e.currentTarget.blur(); });
$('resume').addEventListener('click', () => setPaused(false));
$('restart').addEventListener('click', startGame);

// ---------- input ----------
function moveLane(dir){
  if(S.state !== 'play' || S.paused) return;
  const n = Math.max(0, Math.min(2, S.lane + dir));
  if(n !== S.lane){ S.prevLane = S.lane; S.lane = n; sfx.lane(); }
}
function jump(){
  if(S.state !== 'play' || S.paused) return;
  if(S.onGround){ S.vy = JUMP_V; S.onGround = false; S.rolling = 0; sfx.jump(); emit(S.px,0.1,0.2,6,{c:0xb4bac2,spread:1.2,vy:0.8,vz:S.speed*0.4,life:0.4,g:1}); }
}
function roll(){
  if(S.state !== 'play' || S.paused) return;
  if(!S.onGround) S.vy = -22;            // fast fall
  if(S.rolling <= 0){ S.rolling = 0.6; S.rollSpin = 0; sfx.roll(); }
}
window.addEventListener('keydown', e => {
  const k = e.key;
  if(k==='ArrowLeft'||k==='a'||k==='A') moveLane(-1);
  else if(k==='ArrowRight'||k==='d'||k==='D') moveLane(1);
  else if(k==='ArrowUp'||k==='w'||k==='W'||k===' ') { jump(); if(k===' ') e.preventDefault(); }
  else if(k==='ArrowDown'||k==='s'||k==='S') roll();
  else if(k==='p'||k==='P'||k==='Escape') setPaused(!S.paused);
  else if(k==='1' && XMAS && !santaFly) santaTimer = 0;   // test: send Santa across the sky now
  else if(k==='Enter' && S.paused) setPaused(false);
  else if(k==='Enter' && S.state!=='play' && !$('overlay').classList.contains('hidden')) startGame();
  if(k.startsWith('Arrow')) e.preventDefault();
});
// swipe: fires as soon as the finger has moved far enough (feels responsive)
let sw = null;
const TH = 22;
canvas.addEventListener('pointerdown', e => { sw = {x:e.clientX, y:e.clientY, done:false}; });
canvas.addEventListener('pointermove', e => {
  if(!sw || sw.done) return;
  const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
  if(Math.abs(dx) < TH && Math.abs(dy) < TH) return;
  sw.done = true;
  if(Math.abs(dx) > Math.abs(dy)) moveLane(dx>0 ? 1 : -1);
  else if(dy < 0) jump(); else roll();
});
const endSw = () => { sw = null; };
canvas.addEventListener('pointerup', endSw);
canvas.addEventListener('pointercancel', endSw);
document.addEventListener('touchmove', e => { if(e.target.closest && e.target.closest('#shopGrid')) return; e.preventDefault(); }, {passive:false});
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => {
  last = 0;
  if(document.hidden){ saveWallet(); if(S.state === 'play') setPaused(true); if(actx) actx.suspend(); }   // auto-pause when you leave the tab
  else if(actx && !S.paused) actx.resume();
});

// =====================================================================
//  update
// =====================================================================
const PLAYER_HALF_W = 0.35;
function setTheme(on, save){
  XMAS = on;
  document.body.classList.toggle('xmas', on);
  document.querySelectorAll('.tchip').forEach(c => c.classList.toggle('sel', (c.dataset.t === 'xmas') === on));
  scene.traverse(o => { if(o.userData.xm) o.visible = (o.userData.xm === 'on') === on; });
  ground.material.map = on ? snowGroundTex : concreteTex; ground.material.needsUpdate = true;
  bedMat.map = on ? bedSnowTex : bedTex; bedMat.needsUpdate = true;
  santa.visible = false; santaFly = false; santaTimer = 5;
  nightNow = -1; applyTimeOfDay(S.dist);
  applyLook(charName); renderShop();
  if(save){ try{ localStorage.setItem('citydash_theme', on ? 'xmas' : 'city'); }catch(_){} }
}
document.querySelectorAll('.tchip').forEach(c => c.addEventListener('click', e => {
  setTheme(c.dataset.t === 'xmas', true);
  initAudio(); if(actx) loadTrack(); if(XMAS) sfx.coin(); else tone(660,0.08,'triangle',0.08,880); e.currentTarget.blur();
}));

function update(dt){
  S.time += dt;
  if(S.state === 'play'){
    S.speed = Math.min(MAX_SPEED, S.speed + 0.18*dt);
    if(S.stumble > 0) S.stumble -= dt;
    if(S.grace > 0) S.grace -= dt;
    S.shake = Math.max(0, S.shake - dt);
    const dz = S.speed*dt;
    S.dist += dz; S.score += dz*0.5;

    // lateral
    const tx = LANES[S.lane];
    S.px += (tx - S.px) * Math.min(1, dt*16);
    // vertical
    if(!S.onGround){
      S.vy -= GRAVITY*dt; S.py += S.vy*dt;
      if(S.py <= 0){ S.py = 0; S.vy = 0; S.onGround = true; sfx.land(); emit(S.px,0.1,0.2,8,{c:0xb4bac2,spread:1.6,vy:0.8,vz:S.speed*0.4,life:0.45,g:1}); }
    }
    if(S.rolling > 0){ S.rolling -= dt; S.rollSpin += dt/0.6; if(S.rolling<=0){ S.rolling = 0; } }

    // running dust
    S.dust -= dt;
    if(S.dust <= 0 && S.onGround){ S.dust = 0.07; emit(S.px+rand(-.2,.2),0.08,0.25,1,{c:0x8a9098,spread:0.25,vy:0.5,vz:S.speed*0.55,life:0.4,g:0}); }

    // spawn
    S.gapAcc += dz;
    const gap = Math.max(17, S.speed*1.15);
    if(S.gapAcc >= gap){ S.gapAcc = 0; spawnRow(); }

    // move obstacles/coins & collide
    const h = S.rolling > 0 ? 0.9 : 1.8;
    for(let i=obstacles.length-1;i>=0;i--){
      const o = obstacles[i];
      o.mesh.position.z += dz + o.move*dt;
      const oz = o.mesh.position.z;
      if(oz > DESPAWN_Z){ scene.remove(o.mesh); obstacles.splice(i,1); continue; }
      if(Math.abs(oz) < o.hl + 0.35 && Math.abs(o.mesh.position.x - S.px) < 0.95 - PLAYER_HALF_W + 0.2){
        let hit = false;
        if(o.type==='train') hit = S.py < 3.0;
        else if(o.type==='low') hit = S.py < 0.9;
        else hit = (S.py + h > 1.2) && S.py < 3.3;
        if(hit && !S.god){
          const side = o.type==='train' && (oz + o.hl) > 0.9;     // the train's front has already passed us: we steered into its side
          if(side && S.stumble <= 0){ stumbleOff(o); }
          else if(side && S.grace > 0 && o === S.stumbleObj){ /* still untangling from this train */ }
          else { endGame(o); break; }
        }
      }
    }
    for(let i=coins.length-1;i>=0;i--){
      const c = coins[i], m = c.mesh;
      m.position.z += dz; m.rotation.y += dt*5; m.position.y = c.y + Math.sin(S.time*5 + c.ph)*0.07;
      if(m.position.z > DESPAWN_Z){ scene.remove(m); coins.splice(i,1); continue; }
      if(Math.abs(m.position.z) < 0.9 && Math.abs(m.position.x - S.px) < 0.9 &&
         c.y > S.py - 0.3 && c.y < S.py + h + 0.3){
        emit(m.position.x, m.position.y, m.position.z, 9, {c:0xffd23f, spread:2.4, vy:1.5, life:0.45, g:5, scroll:true});
        scene.remove(m); coins.splice(i,1); S.coins++; wallet++; S.score += 10; sfx.coin();
        $('coinN').textContent = S.coins;
        const el = $('coins'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      }
    }
    $('score').textContent = Math.floor(S.score);
    applyTimeOfDay(S.dist);
  } else if(S.state === 'dead'){
    S.deadT += dt;
    S.shake = Math.max(0, S.shake - dt);
    // knocked-back physics
    S.pz += S.vz*dt; S.vz = Math.max(0, S.vz - 22*dt);
    S.px += S.vx*dt; S.vx *= Math.max(0, 1 - 6*dt);
    S.px = Math.max(-LANE*1.5, Math.min(LANE*1.5, S.px));
    if(!S.onGround){
      S.vy -= GRAVITY*dt; S.py += S.vy*dt;
      if(S.py <= 0){ S.py = 0; S.vy = 0; S.onGround = true; }
    }
  } else { // menu: gentle idle scroll (the runner turns around in the shop so you can see the outfit)
    S.speed = 8;
    if(S.shopOpen) player.rotation.y = S.time*0.9;
    applyTimeOfDay(S.dist);
  }

  // ----- scenery scroll (always) -----
  const sdz = (S.state==='dead') ? 0 : S.speed*dt;
  scrollTex.forEach(([t, tile]) => { t.offset.y = (t.offset.y + sdz/tile) % 1; });
  nearB.forEach(b => { b.position.z += sdz; if(b.position.z > 14) b.position.z -= NEAR_LOOP; });
  farB.forEach(b  => { b.position.z += sdz*0.98; if(b.position.z > 10) b.position.z -= FAR_LOOP; });
  props.forEach(b => { b.position.z += sdz; if(b.position.z > 14) b.position.z -= PROP_LOOP; });
  roofs.forEach(r => { r.position.z += sdz; if(r.position.z > ROOF_L + 14) r.position.z -= ROOF_LOOP + rand(-150,150); });
  clouds.forEach(c => { c.position.x += dt*1.6; if(c.position.x > 130) c.position.x = -130; });

  // Christmas: snow, twinkling lights, Santa
  if(XMAS){ updateSnow(dt, S.state==='dead' ? 0 : S.speed*0.9); twinkleBulbs(S.time); updateSanta(dt); }

  // blinking warning lights
  const bl = 0.35 + 0.65*(0.5+0.5*Math.sin(S.time*9));
  blinkMat.color.setRGB(bl,bl,bl);

  updateParticles(dt);

  // ----- player pose -----
  const run = S.state==='play' ? S.time*S.speed*0.55 : S.time*5;
  const grounded = S.onGround && S.rolling<=0;
  const sw1 = grounded && S.state!=='dead' ? Math.sin(run) : 0;
  legL.rotation.x = sw1*0.9; legR.rotation.x = -sw1*0.9;
  armL.rotation.x = -sw1*0.8; armR.rotation.x = sw1*0.8;
  if(!S.onGround && S.state==='play'){ armL.rotation.x = armR.rotation.x = -2.4; legL.rotation.x = -0.5; legR.rotation.x = 0.5; }
  const lean = (LANES[S.lane]-S.px)*0.15;
  const dz_k = S.state==='play' && S.stumble>0 ? Math.min(1, S.stumble/0.5) : 0;   // fades out at the end of the stumble
  const pz = S.state==='dead' ? S.pz : 0;
  player.position.set(S.px, S.py, pz);
  body.rotation.z = -lean;
  if(dz_k > 0){
    // dizzy: sway side to side, head lolling, arms drooping
    const w = Math.sin(S.time*11);
    body.rotation.z += w*0.28*dz_k; headPivot.rotation.z = Math.sin(S.time*7+1)*0.35*dz_k; headPivot.rotation.x = 0.15*dz_k;
    armL.rotation.x = armR.rotation.x = 0.35*dz_k + Math.sin(S.time*11)*0.25*dz_k;
    armL.rotation.z = 0.35*dz_k; armR.rotation.z = -0.35*dz_k;
    legL.rotation.x *= 0.6; legR.rotation.x *= 0.6;
  } else { headPivot.rotation.z = 0; headPivot.rotation.x = 0; }
  if(S.rolling > 0){
    // duck: squash toward the feet and lean forward; never rotates below the ground
    const t = S.rollSpin;                       // 0..1 over the slide
    const k = Math.min(1, t*8, (1-t)*8);        // ease in/out of the crouch
    body.scale.y = 1 - 0.48*k;
    body.rotation.x = -0.45*k;  // negative = lean forward
    body.position.y = 0;
    legL.rotation.x = -0.6*k; legR.rotation.x = 0.6*k;
    armL.rotation.x = armR.rotation.x = 0.9*k;
  } else { body.scale.y = 1; body.rotation.x = 0; body.position.y = 0; }
  if(S.state==='dead'){
    // collapse backwards onto the ground, limbs flopping out
    const f = Math.min(1, S.deadT/0.45);
    body.rotation.x = 1.45*f;   // +x rotation tips the head toward the camera (backwards)
    body.position.y = 0.12*f; body.scale.y = 1;
    armL.rotation.x = armR.rotation.x = 2.4*f; legL.rotation.x = -0.3*f; legR.rotation.x = 0.4*f;
    armL.rotation.z = 0.5*f; armR.rotation.z = -0.5*f;
  } else if(dz_k <= 0){ armL.rotation.z = armR.rotation.z = 0; }

  // dizzy stars
  dizzy.visible = S.state==='play' && S.stumble > 0;
  if(dizzy.visible){
    const fade = Math.min(1, S.stumble/0.4);
    dizzyStars.forEach((sp,i) => {
      const a = S.time*7 + i*Math.PI/2;
      sp.position.set(Math.cos(a)*0.5, 2.6 + Math.sin(S.time*5+i)*0.05, Math.sin(a)*0.5);
      sp.scale.setScalar(0.46*fade); sp.material.rotation = S.time*3;
    });
  }

  // blob shadow
  const sh = 1/(1 + S.py*0.6);
  shadow.position.set(S.px, 0.045, pz);
  shadow.scale.set(sh, sh, 1);
  shadow.material.opacity = 0.5*sh;

  // ----- camera -----
  const shx = S.shake>0 ? (Math.random()-0.5)*S.shake*0.8 : 0;
  const shy = S.shake>0 ? (Math.random()-0.5)*S.shake*0.8 : 0;
  const kS = S.state==='play' ? clamp((S.speed-BASE_SPEED)/(MAX_SPEED-BASE_SPEED),0,1) : 0;
  const fov = baseFov + kS*7;
  if(Math.abs(fov-camera.fov) > 0.05){ camera.fov += (fov-camera.fov)*Math.min(1,dt*3); camera.updateProjectionMatrix(); }
  camera.position.set(S.px*0.6 + shx, 3.6 + S.py*0.4 + shy, 7.2);
  camera.lookAt(S.px*0.4, 1.4, -8);
  camera.rotateZ((S.px - LANES[S.lane])*0.02);
  // keep the sky following the camera
  skyGroup.position.copy(camera.position); sky.position.copy(camera.position);
}

// ---------- main loop (+ adaptive resolution for slower phones) ----------
let last = 0, fAcc = 0, fN = 0, pauseBtnShown = false;
function frame(ts){
  requestAnimationFrame(frame);
  if(!last) last = ts;
  const raw = (ts - last)/1000;
  const dt = Math.min(0.05, raw); last = ts;
  if(!S.paused) update(dt);
  const showPause = S.state==='play' && !S.paused;
  if(showPause !== pauseBtnShown){ pauseBtnShown = showPause; $('btnPause').style.display = showPause ? 'flex' : 'none'; }
  renderer.render(scene, camera);
  if(raw > 0 && raw < 0.5){
    fAcc += raw; fN++;
    if(fN >= 90){
      const avg = fAcc/fN; fAcc = 0; fN = 0;
      if(avg > 0.026 && pixelRatio > 1){ pixelRatio = Math.max(1, pixelRatio - 0.25); resize(); }
    }
  }
}
setTheme(XMAS, false);
requestAnimationFrame(frame);
