"use strict";
// helpers + audio (shared globals; loaded as a classic script, order matters - see index.html)

// =====================================================================
//  helpers
// =====================================================================
const $ = id => document.getElementById(id);
const rand = (a,b) => a + Math.random()*(b-a);
const pick = a => a[Math.floor(Math.random()*a.length)];
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const smooth = (a,b,v) => { const t = clamp((v-a)/(b-a),0,1); return t*t*(3-2*t); };
let best = 0;
// ---------- Christmas theme flag (chosen in the start menu; default on from 1 Dec to 6 Jan) ----------
let XMAS = (function(){
  try { const t = localStorage.getItem('citydash_theme'); if(t) return t === 'xmas'; } catch(e){}
  const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6);
})();
const xm = (o, mode) => { o.userData.xm = mode; return o; };   // 'on' = Christmas only, 'off' = normal city only
try { best = +localStorage.getItem('citydash_best') || 0; } catch(e){}
$('best').textContent = 'Best ' + best;

// =====================================================================
//  audio (SFX generated; music is a recorded track with a generated fallback)
// =====================================================================
let actx = null, musicGain = null, sfxGain = null, noiseBuf = null;
let musicOn = true, sfxOn = true, duck = 1;
try {
  musicOn = localStorage.getItem('citydash_music') !== '0';
  sfxOn   = localStorage.getItem('citydash_sfx') !== '0';
} catch(e){}
const MUSIC_LEVEL = 0.5, SFX_LEVEL = 1;
function applyVolumes(){
  if(!actx) return;
  const t = actx.currentTime;
  musicGain.gain.setTargetAtTime(musicOn ? MUSIC_LEVEL*duck : 0, t, 0.08);
  sfxGain.gain.setTargetAtTime(sfxOn ? SFX_LEVEL : 0, t, 0.02);
}
function initAudio(){
  try {
    if(!actx){
      actx = new (window.AudioContext||window.webkitAudioContext)();
      musicGain = actx.createGain(); sfxGain = actx.createGain();
      musicGain.connect(actx.destination); sfxGain.connect(actx.destination);
      noiseBuf = actx.createBuffer(1, actx.sampleRate*0.5, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
      applyVolumes();
    }
    if(actx.state === 'suspended') actx.resume();
    startMusic(); loadTrack();
  } catch(e){}
}
function tone(f, dur, type, vol, f2){
  if(!actx || !sfxOn) return;
  try {
    const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain();
    o.type = type||'square'; o.frequency.setValueAtTime(f, t);
    if(f2) o.frequency.exponentialRampToValueAtTime(f2, t+dur);
    g.gain.setValueAtTime(vol||0.08, t); g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
    o.connect(g); g.connect(sfxGain); o.start(t); o.stop(t+dur);
  } catch(e){}
}

// ---------- music: a generated chiptune loop (Am - F - C - G) ----------
const BPM = 132, STEP_T = 60/BPM/4;
const CHORDS = [[57,60,64],[53,57,60],[48,52,55],[55,59,62]];   // MIDI notes
const PENT = [69,72,74,76,79,81];
const LEADS = [
  [0,-1,-1,2,-1,-1,1,-1, 3,-1,-1,2,-1,1,-1,-1],
  [4,-1,3,-1,2,-1,-1,-1, 1,-1,2,-1,3,-1,-1,-1],
  [0,-1,1,-1,2,-1,3,-1, 4,-1,-1,-1,3,-1,2,-1],
  [5,-1,-1,4,-1,-1,3,-1, 2,-1,-1,-1,0,-1,-1,-1]
];
const mtof = m => 440*Math.pow(2,(m-69)/12);
function mNote(t, m, dur, type, vol){
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(mtof(m), t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t+0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t+dur);
  o.connect(g); g.connect(musicGain); o.start(t); o.stop(t+dur+0.02);
}
function mKick(t){
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(140,t); o.frequency.exponentialRampToValueAtTime(40,t+0.12);
  g.gain.setValueAtTime(0.5,t); g.gain.exponentialRampToValueAtTime(0.0001,t+0.16);
  o.connect(g); g.connect(musicGain); o.start(t); o.stop(t+0.18);
}
function mNoise(t, dur, vol, hp){
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  src.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  src.connect(f); f.connect(g); g.connect(musicGain); src.start(t); src.stop(t+dur);
}
let mStep = 0, mNext = 0, mTimer = null;
function scheduleStep(s, t){
  const bar = Math.floor(s/16), i = s%16, chord = CHORDS[bar%4];
  if(i%2 === 0) mNote(t, chord[0]-24 + (i===6||i===14 ? 7 : 0), STEP_T*1.8, 'triangle', 0.3);
  mNote(t, chord[[0,1,2,1][i%4]] + 12, STEP_T*0.85, 'square', 0.05);
  if(i%4 === 0) mKick(t);
  if(i === 4 || i === 12) mNoise(t, 0.13, 0.22, 1500);
  if(i%2 === 1 || i === 10) mNoise(t, 0.04, 0.08, 7000);
  const lead = LEADS[Math.floor(bar/2)%4][i];
  if(bar%8 >= 2 && lead >= 0) mNote(t, PENT[lead] + (bar%4===2 ? -2 : 0), STEP_T*1.6, 'square', 0.07);
}
function musicTick(){
  if(!actx || actx.state !== 'running') return;
  if(!musicOn){ mNext = 0; return; }   // no scheduling (saves battery) while muted
  if(mNext < actx.currentTime) mNext = actx.currentTime + 0.05;
  while(mNext < actx.currentTime + 0.2){ scheduleStep(mStep++, mNext); mNext += STEP_T; }
}
function startMusic(){
  if(mTimer || trackSrc || !actx) return;
  mNext = actx.currentTime + 0.05;
  mTimer = setInterval(musicTick, 50);
}

// ---------- music: recorded track (music/rock_rythm.mp3), looped seamlessly.
// The chiptune above plays until the file has loaded and stays as the fallback if it can't.
const TRACK_URL = 'music/rock_rythm.mp3', TRACK_URL_XMAS = 'music/rock_christmas.mp3', TRACK_FADE = 2.0;   // seconds of tail<->head crossfade
let trackSrc = null, trackPlaying = null;
function makeLoopBuffer(buf){
  const sr = buf.sampleRate, ch = buf.numberOfChannels, n = buf.length;
  const data = []; for(let c=0;c<ch;c++) data.push(buf.getChannelData(c));
  // trim silence (and encoder padding) at both ends
  const TH = 0.01; let a = 0, b = n-1;
  const loud = i => { for(let c=0;c<ch;c++) if(Math.abs(data[c][i]) > TH) return true; return false; };
  while(a < n && !loud(a)) a++;
  while(b > a && !loud(b)) b--;
  const len = b - a + 1;
  const C = Math.min(Math.floor(TRACK_FADE*sr), Math.floor(len/3));
  const L = len - C;                         // looped length
  const out = actx.createBuffer(ch, L, sr);
  for(let c=0;c<ch;c++){
    const o = out.getChannelData(c), x = data[c];
    for(let i=0;i<L;i++){
      if(i >= C){ o[i] = x[a+i]; continue; }
      const k = (i+0.5)/C, fin = Math.sin(k*Math.PI/2), fout = Math.cos(k*Math.PI/2);
      o[i] = x[a+i]*fin + x[a+L+i]*fout;     // head fades in while the tail (the track's real ending) fades out
    }
  }
  return out;
}
const trackUrl = () => XMAS ? TRACK_URL_XMAS : TRACK_URL;
const trackBufs = {}, trackPending = {};
function playTrack(url, buf){
  if(url !== trackUrl() || url === trackPlaying) return;             // theme changed while it was loading
  if(trackSrc){ try{ trackSrc.stop(); }catch(_){} trackSrc.disconnect(); trackSrc = null; }
  const src = actx.createBufferSource();
  src.buffer = buf; src.loop = true;
  src.connect(musicGain); src.start();
  trackSrc = src; trackPlaying = url;
  if(mTimer){ clearInterval(mTimer); mTimer = null; }   // retire the chiptune
}
function loadTrack(){
  if(!actx) return;
  const url = trackUrl();
  if(trackBufs[url]){ playTrack(url, trackBufs[url]); return; }
  if(trackPending[url]) return;
  trackPending[url] = true;
  fetch(url).then(r => { if(!r.ok) throw new Error('HTTP '+r.status); return r.arrayBuffer(); })
    .then(ab => new Promise((res, rej) => actx.decodeAudioData(ab, res, rej)))
    .then(buf => { trackBufs[url] = makeLoopBuffer(buf); trackPending[url] = false; playTrack(url, trackBufs[url]); })
    .catch(err => { trackPending[url] = false; console.warn('[music] could not load', url, '- using chiptune fallback.', err || ''); });   // keep the chiptune
}
function setToggle(btn, on){ btn.classList.toggle('off', !on); }
setToggle($('btnMusic'), musicOn); setToggle($('btnSfx'), sfxOn);
$('btnMusic').addEventListener('click', e => {
  musicOn = !musicOn; setToggle(e.currentTarget, musicOn);
  try{ localStorage.setItem('citydash_music', musicOn?'1':'0'); }catch(_){}
  initAudio(); applyVolumes(); e.currentTarget.blur();
});
$('btnSfx').addEventListener('click', e => {
  sfxOn = !sfxOn; setToggle(e.currentTarget, sfxOn);
  try{ localStorage.setItem('citydash_sfx', sfxOn?'1':'0'); }catch(_){}
  initAudio(); applyVolumes(); if(sfxOn) sfx.coin(); e.currentTarget.blur();
});
const sfx = {
  coin: () => {
    if(XMAS){                                   // sleigh-bell jingle
      const f = 1500 + Math.random()*500;
      tone(f,0.28,'sine',0.05); tone(f*1.5,0.22,'triangle',0.035);
      setTimeout(()=>{ tone(f*1.25,0.3,'sine',0.045); tone(f*2,0.2,'triangle',0.03); },55);
      return;
    }
    tone(988,0.07,'square',0.06); setTimeout(()=>tone(1319,0.12,'square',0.06),60);
  },
  sleigh: () => { for(let i=0;i<14;i++) setTimeout(()=>{ tone(2200+Math.random()*1200,0.14,'triangle',0.03); if(i%3===0) tone(1700,0.2,'sine',0.025); }, i*210); },
  jump: () => tone(300,0.18,'sine',0.12,650),
  roll: () => tone(400,0.15,'sine',0.1,150),
  lane: () => tone(220,0.06,'triangle',0.08,330),
  land: () => tone(120,0.08,'sine',0.1,70),
  crash:() => { tone(160,0.5,'sawtooth',0.18,40); tone(90,0.6,'square',0.12,30); }
};

