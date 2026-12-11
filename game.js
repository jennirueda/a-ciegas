import * as T from 'three';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
const $ = id => document.getElementById(id), W = 5, GOAL = 29, R0 = 13, R1 = 16, CW = 1.2, CD = 1.6, LIMIT = 75;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

const COND = {
  cataratas: { n: 'Cataratas', d: 'El cristalino se nubla: todo se ve borroso, pálido y con deslumbramiento.', f: 'Las cataratas son la principal causa de ceguera en el mundo, y se operan. Para millones de personas, la barrera es llegar a esa cirugía.' },
  glaucoma: { n: 'Glaucoma', d: 'Se daña el nervio óptico y la visión de los lados se va perdiendo, muchas veces sin que lo notes.', f: 'El glaucoma casi no avisa y lo que se pierde no regresa. Una revisión de ojos a tiempo puede frenarlo.' },
  macular: { n: 'Degeneración macular', d: 'Se pierde el centro de la visión: ves los lados, pero no lo que miras de frente.', f: 'Con degeneración macular puedes caminar por la calle y no reconocer la cara de quien te saluda. No es mala educación.' },
  ceguera: { n: 'Ceguera total', d: 'No hay imagen. La calle se entiende con el bastón, el oído y la memoria.', f: 'La mayoría de las personas ciegas conserva algo de visión o percibe la luz. El negro total es la excepción.' } };
const FIX = {
  guia: ['Guía podotáctil', 'La franja amarilla con relieve que marca un camino libre.'],
  semaforo: ['Semáforo sonoro', 'Suena cuando es seguro cruzar.'],
  libre: ['Banqueta libre', 'Sin coladeras abiertas, motos ni puestos que tapen el paso.'],
  persona: ['Alguien que pregunta', '«¿Te ayudo?» Alguien te orienta con palabras, sin jalarte.'] };
const PLEDGE = { banqueta: 'No estacionarme en la banqueta', pregunto: 'Preguntar antes de ayudar', reporto: 'Reportar coladeras y baches', describo: 'Describir mis fotos en redes' };
const OB = { poste: ['¡Un poste!', '🚧'], puesto: ['¡Un puesto en la banqueta!', '🌮'], moto: ['¡Una moto estacionada!', '🛵'], coladera: ['¡Coladera abierta!', '🕳️'], rama: ['¡Una rama! El bastón no detecta lo que cuelga.', '🌿'], basura: ['¡Bolsas de basura!', '🗑️'] };

/* ---------- nivel ---------- */
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const key = (x, z) => x + ',' + z;
function makeLevel(seed, fixes = []) {
  const r = rng(seed), free = new Set(), obs = {}, kinds = Object.keys(OB); let x = 2;
  for (let z = 0; z <= GOAL; z++) {
    free.add(key(x, z));
    if (z > 1 && z < GOAL - 1 && (z < R0 - 1 || z > R1) && r() < .55) {
      const nx = Math.max(0, Math.min(W - 1, x + (r() < .5 ? -1 : 1)));
      if (nx !== x) { free.add(key(nx, z)); obs[key(x, z + 1)] = kinds[r() * 6 | 0]; x = nx; }
    }
  }
  for (let z = 2; z < GOAL; z++) if (z < R0 - 1 || z > R1 + 1)
    for (let i = 0; i < W; i++) if (!free.has(key(i, z)) && r() < (z % 2 ? .5 : .16)) obs[key(i, z)] = kinds[r() * 6 | 0];
  for (const k in obs) { const z = +k.split(',')[1]; if (free.has(k) || z >= R0 - 1 && z <= R1 + 1) delete obs[k]; }
  if (fixes.includes('libre')) for (const k in obs) if (r() < .75) delete obs[k];
  return { seed, obs, free, fixes: [...fixes] };
}
function nextStep(L, x, z) { // primer paso de la ruta más corta
  const q = [[x, z, '']], seen = new Set([key(x, z)]);
  while (q.length) {
    const [a, b, m] = q.shift(); if (b >= GOAL) return m;
    for (const [dx, dz, n] of [[0, 1, 'f'], [-1, 0, 'l'], [1, 0, 'r'], [0, -1, 'b']]) {
      const c = a + dx, d = b + dz, k = key(c, d);
      if (c < 0 || c >= W || d < 0 || seen.has(k) || L.obs[k]) continue; seen.add(k); q.push([c, d, m || n]);
    }
  }
  return 'f';
}

/* ---------- sonido y voz ---------- */
let AC, sound = true, engine;
function audio() {
  if (AC) return AC.resume();
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); let v = 0;
    for (let i = 0; i < d.length; i++) { v = v * .97 + (Math.random() * 2 - 1) * .1; d[i] = v; }
    const s = AC.createBufferSource(); s.buffer = b; s.loop = true; engine = AC.createGain(); engine.gain.value = 0; s.connect(engine).connect(AC.destination); s.start();
  } catch { AC = null; }
}
function tone(f, dur = .12, vol = .2, pan = 0, delay = 0, type = 'sine', f2 = f) {
  if (!AC || !sound) return; const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain(), p = AC.createStereoPanner();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); p.pan.value = Math.max(-1, Math.min(1, pan));
  o.connect(g).connect(p).connect(AC.destination); o.start(t); o.stop(t + dur);
}
function say(txt) { $('live').textContent = txt; if (!sound || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-MX'; u.rate = 1.2; speechSynthesis.speak(u); }
let mt; function msg(t) { $('msg').textContent = t; $('msg').classList.add('on'); clearTimeout(mt); mt = setTimeout(() => $('msg').classList.remove('on'), 1900); say(t); }
const ARW = { l: '←', r: '→', f: '↑', b: '↓', s: '✋' }; let at;
function arrow(k) { $('arrow').textContent = ARW[k]; $('arrow').classList.add('on'); clearTimeout(at); at = setTimeout(() => $('arrow').classList.remove('on'), 800); tone(700, .12, .2, k === 'l' ? -1 : k === 'r' ? 1 : 0); }
$('snd').onclick = e => { sound = !sound; e.target.textContent = 'Sonido: ' + (sound ? 'sí' : 'no'); e.target.setAttribute('aria-pressed', sound); e.target.blur(); if (!sound) { window.speechSynthesis?.cancel(); if (engine) engine.gain.value = 0; } };

/* ---------- escena ---------- */
let ren, scene, cam, world, cars = [], cane, lightR, lightG, sky, goalT, facT;
const U = { uBlind: { value: 0 }, uO: { value: new T.Vector3() }, uR: { value: 99 }, uI: { value: 0 } };
const mats = {};
function mat(color, o = {}) {
  const id = color + JSON.stringify([o.ob, o.em, o.map?.uuid]); if (mats[id]) return mats[id];
  const m = new T.MeshLambertMaterial({ color, map: o.map || null }); if (o.em) { m.emissive.set(color); m.emissiveIntensity = o.em; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uOb: { value: o.ob ? 1 : 0 } });
    s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = 'varying vec3 vWP;uniform float uBlind,uR,uI,uOb;uniform vec3 uO;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
    float d=distance(vWP.xz,uO.xz);float q=(d-uR)/.45;float ring=exp(-q*q)+.4*smoothstep(uR-5.,uR,d)*step(d,uR);
    vec2 g=abs(fract(vWP.xz*vec2(.8333,.625)+vec2(0.,.5))-.5);float ln=.3+.7*smoothstep(.44,.49,max(g.x,g.y));
    vec3 p=mix(vec3(1.,.78,0.)*ln*(.35+dot(gl_FragColor.rgb,vec3(.4))),vec3(1.,.95,.85),uOb)*ring*min(uI,1.);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,p,uBlind);`);
  };
  return mats[id] = m;
}
const add = (geo, m, x, y, z, p) => { const b = new T.Mesh(geo, m); b.position.set(x, y, z); p.add(b); return b; };
const box = (w, h, d, m, x, y, z, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);
const cyl = (r1, r2, h, m, x, y, z, p) => add(new T.CylinderGeometry(r1, r2, h, 14), m, x, y, z, p);
const ball = (r, m, x, y, z, p) => add(new T.SphereGeometry(r, 12, 9), m, x, y, z, p);
function tex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const FAC = ['#d6246e', '#1f5fb8', '#e9a51c', '#c8512e', '#2f8f83', '#f0dcc0', '#7b4aa8'], SIGN = ['TACOS', 'PANADERÍA', 'FARMACIA', 'PAPELERÍA', 'JUGOS', 'TORTILLAS', 'FONDA'];
function facades() {
  return facT ||= FAC.map((c, i) => tex(256, 384, g => {
    g.fillStyle = c; g.fillRect(0, 0, 256, 384); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 290, 256, 94); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 168, 256, 6); g.fillRect(0, 0, 256, 10);
    for (let x = 0; x < 2; x++) {
      const a = 34 + x * 108, b = 34; g.fillStyle = '#fff'; g.fillRect(a - 5, b - 5, 90, 112); g.fillStyle = (x + i) % 2 ? '#ffe08a' : '#34415f'; g.fillRect(a, b, 80, 102);
      g.fillStyle = '#fff'; g.fillRect(a + 38, b, 4, 102); g.fillStyle = '#26202f'; for (let k = 0; k < 8; k++) g.fillRect(a - 4 + k * 12, b + 70, 4, 38); g.fillRect(a - 8, b + 68, 98, 5);
    }
    g.fillStyle = '#fff7e6'; g.fillRect(14, 186, 228, 46); g.fillStyle = '#15121f'; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.fillText(SIGN[i], 128, 221);
    g.fillStyle = '#3c2a26'; g.fillRect(30, 250, 70, 134); g.fillStyle = '#ffdf91'; g.fillRect(124, 252, 102, 82); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(172, 252, 5, 82);
  }));
}
function obstacle(k, p) {
  const M = c => mat(c, { ob: 1 });
  if (k === 'poste') { cyl(.11, .13, 4, M('#8b8f99'), 0, 2, 0, p); box(.62, .62, .06, M('#e23b30'), 0, 2.5, .13, p); }
  if (k === 'puesto') { box(1, .95, .8, M('#f5f1e8'), 0, .48, 0, p); box(1.02, .2, .82, M('#e4337c'), 0, .7, 0, p); for (let i = 0; i < 5; i++) box(.24, .08, 1.15, M(i % 2 ? '#ffffff' : '#e23b30'), -.48 + i * .24, 1.95, 0, p); [-.5, .5].forEach(x => cyl(.03, .03, 1.95, M('#aaaaaa'), x, .97, .4, p)); [[-.25, '#ffb321'], [.05, '#5cae3c'], [.3, '#ff6a2b']].forEach(a => ball(.14, M(a[1]), a[0], 1.05, .1, p)); }
  if (k === 'moto') { [-.45, .45].forEach(z => { const w = cyl(.3, .3, .12, M('#1b1a20'), 0, .3, z, p); w.rotation.z = Math.PI / 2; }); box(.26, .32, .9, M('#16a3a0'), 0, .6, 0, p); box(.24, .1, .5, M('#1b1a20'), 0, .84, .15, p); box(.7, .06, .06, M('#333333'), 0, 1.08, -.38, p); box(.42, .36, .36, M('#ff7a1a'), 0, 1.05, .5, p); }
  if (k === 'coladera') { cyl(.52, .52, .03, M('#ff7a1a'), 0, .03, 0, p); cyl(.42, .42, .04, mat('#030303'), 0, .04, 0, p); const l = cyl(.42, .42, .05, M('#70747e'), .35, .1, .5, p); l.rotation.x = .2; }
  if (k === 'rama') { [[0, 1.72, 0, .36], [-.36, 1.85, .1, .3], [.36, 1.82, -.1, .32]].forEach(a => ball(a[3], mat('#5d9a3a'), a[0], a[1], a[2], p)); cyl(.04, .05, 2, mat('#5a4032'), 0, 2.9, 0, p); }
  if (k === 'basura') [[-.22, .28, 0, .32], [.24, .25, .1, .28], [.02, .55, -.05, .27]].forEach((a, i) => ball(a[3], M(i === 1 ? '#3f4a7a' : '#24222b'), a[0], a[1], a[2], p));
}
function build(L) {
  if (world) { scene.remove(world); world.traverse(o => o.geometry?.dispose()); }
  const P = world = new T.Group(); scene.add(P); cars = [];
  const r = rng(L.seed + 9), sw = mat('#b9aebd'), sw2 = mat('#a99fb0');
  for (let z = -3; z < GOAL + 6; z++) {
    if (z >= R0 && z <= R1) { box(40, .1, CD, mat('#3b3846'), 0, -.12, -z * CD, P); continue; }
    for (let x = 0; x < W; x++) box(CW - .03, .1, CD - .03, (x + z) % 2 ? sw : sw2, (x - 2) * CW, -.05, -z * CD, P);
    box(7, .06, CD, mat('#6f667a'), 0, -.1, -z * CD, P);
  }
  for (let i = 0; i < 6; i++) box(.6, .02, CD * 4, mat('#ffffff'), -2.6 + i * 1.05, -.05, -(R0 + 1.5) * CD, P);
  const ft = facades(); let fi = L.seed % 7;
  for (const s of [-1, 1]) for (let z = -3; z < GOAL + 8; z += 3) { if (z + 2 >= R0 && z <= R1) continue; const h = 5 + r() * 3.5; box(3, h, CD * 3 - .05, mat('#ffffff', { map: ft[fi++ * 3 % 7] }), s * 4.75, h / 2 - .05, -(z + 1) * CD, P); }
  [3, 8, 11.6, 18, 23, 27].forEach((z, i) => { const s = i % 2 ? 1 : -1; cyl(.1, .16, 3.4, mat('#54403a'), s * 3.05, 1.7, -z * CD, P); [[0, 3.9, 0, .95], [.5, 4.2, .5, .7], [-.5, 4.1, -.4, .75]].forEach(a => ball(a[3], mat('#a77be0'), s * 2.85 + a[0], a[1], -z * CD + a[2], P)); });
  const pc = ['#ff2e88', '#ffc800', '#24c1b0', '#ff6a2b', '#7d5cff', '#ffffff'];
  for (const z of [5, 10, 20, 25]) for (let i = 0; i < 13; i++) { const x = -3 + i * .5, y = 4.5 - (1 - (x / 3) ** 2) * .7; const b = box(.4, .48, .01, mat(pc[(i + z) % 6], { em: .25 }), x, y - .25, -z * CD, P); b.rotation.x = (r() - .5) * .5; }
  for (const k in L.obs) { const [x, z] = k.split(',').map(Number), g = new T.Group(); g.position.set((x - 2) * CW, 0, -z * CD); obstacle(L.obs[k], g); P.add(g); }
  if (L.fixes.includes('guia')) for (const k of L.free) { const [x, z] = k.split(',').map(Number); box(.62, .05, CD, mat('#ffc800', { em: .3 }), (x - 2) * CW, .02, -z * CD, P); for (let i = 0; i < 3; i++) box(.07, .08, CD * .9, mat('#e0a800'), (x - 2) * CW - .2 + i * .2, .03, -z * CD, P); }
  for (let i = 0; i < 3; i++) { const g = new T.Group(); box(3.2, .7, 1.4, mat(['#e23b30', '#f3f3f3', '#ff4f9a'][i]), 0, .6, 0, g); box(1.7, .6, 1.25, mat('#20242f'), -.1, 1.2, 0, g); [-1, 1].forEach(x => [-.6, .6].forEach(z => { const w = cyl(.34, .34, .2, mat('#111111'), x, .3, z, g); w.rotation.x = Math.PI / 2; })); g.position.z = -(R0 + .4 + i * 1.1) * CD; g.visible = false; P.add(g); cars.push(g); }
  const lx = 2.6, lz = -(R1 + 1) * CD; cyl(.07, .07, 3, mat('#333333'), lx, 1.5, lz, P); box(.5, 1, .3, mat('#1a1820'), lx, 3, lz, P); lightR = ball(.19, mat('#ff3b30', { em: 1.2 }), lx, 3.24, lz + .12, P); lightG = ball(.19, mat('#3dff8f', { em: 1.2 }), lx, 2.78, lz + .12, P);
  const gz = -GOAL * CD - .6, yl = mat('#ffc800', { em: .5 }); box(.4, 4, .4, yl, -2.9, 2, gz, P); box(.4, 4, .4, yl, 2.9, 2, gz, P); box(6.2, .9, .4, yl, 0, 4, gz, P);
  goalT ||= tex(512, 64, g => { g.fillStyle = '#ffc800'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#15121f'; g.font = 'bold 50px sans-serif'; g.textAlign = 'center'; g.fillText('LLEGASTE', 256, 50); });
  add(new T.PlaneGeometry(5.4, .72), mat('#ffffff', { map: goalT }), 0, 4, gz + .22, P);
}
function initScene() {
  ren = new T.WebGLRenderer({ canvas: $('c'), antialias: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 1.6)); scene = new T.Scene(); scene.fog = new T.Fog('#f7b6a0', 14, 52); cam = new T.PerspectiveCamera(68, 1, .05, 90); scene.add(cam);
  sky = tex(8, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#4a5fc4'); q.addColorStop(.45, '#c98bc9'); q.addColorStop(.75, '#ffb48f'); q.addColorStop(1, '#ffd6a0'); g.fillStyle = q; g.fillRect(0, 0, 8, 256); });
  scene.add(new T.HemisphereLight('#fff0f5', '#8a6f8f', 2)); const s = new T.DirectionalLight('#ffd9a8', 1.9); s.position.set(-4, 9, 6); scene.add(s);
  cane = new T.Group(); cyl(.012, .016, 1.5, new T.MeshBasicMaterial({ color: '#fff', fog: false }), 0, 0, 0, cane); cyl(.018, .018, .25, new T.MeshBasicMaterial({ color: '#ff4a3d', fog: false }), 0, .76, 0, cane); cane.position.set(.22, -.62, -1); cane.rotation.x = -1.05; cam.add(cane);
  const fit = () => { ren.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = innerWidth < innerHeight ? 80 : 64; cam.updateProjectionMatrix(); }; addEventListener('resize', fit); fit();
}
let pulseT = -9, shake = 0, cx = 0, cz = 0; const clock = new T.Clock();
function frame() {
  requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), .1), t = clock.elapsedTime; let y = 1.6;
  if (G.on || G.hold) { const k = 1 - Math.exp(-dt * 13); cx += ((G.x - 2) * CW - cx) * k; cz += (-G.z * CD + .7 - cz) * k; if (!calm) y += Math.sin(t * 2) * .015; if (G.on) tick(dt); }
  else { cx = calm ? 0 : Math.sin(t * .3) * .9; cz = calm ? -3 : -3 - (Math.sin(t * .12 - 1.5) + 1) * 7; }
  shake *= .88; cam.position.set(cx + (calm ? 0 : (Math.random() - .5) * shake), y, cz); cam.lookAt(cx, 1.25, cz - 6);
  const pa = t - pulseT; U.uR.value = pa * 5.5; U.uI.value = Math.max(0, 1.5 - pa * .7); cane.rotation.z = pa < .4 ? Math.sin(pa * 16) * .35 : 0; cane.visible = G.on || G.hold;
  const fl = flow(); cars.forEach((c, i) => { c.visible = fl !== null && fl > i * .5; c.position.x = -18 + ((fl ?? 0) - i * .5) * 13 % 36; }); if (lightR) { lightR.visible = fl !== null; lightG.visible = fl === null; }
  ren.render(scene, cam);
}
const flow = () => { const p = (G.ct + 3) % 8; return p < 4 ? p : null; }; // segundos de tráfico, o null = paso libre

/* ---------- juego ---------- */
const G = { on: false, hold: false, x: 2, z: 0, t: 0, ct: 2, round: 1, cond: 'cataratas', hits: [], path: [], res: [], fixes: [], L: null, duo: false, seed: 7 };
let db = null, net = null, rows = [];
const SCR = ['home', 'brief', 'hud', 'fix', 'end', 'guide'];
function show(id) { SCR.forEach(s => $(s).hidden = s !== id); const h = $(id).querySelector('h1,h2'); if (h && id !== 'home') { h.tabIndex = -1; h.style.outline = 'none'; h.focus(); } $(id).scrollTop = 0; }
function vision(c) { $('stage').className = c || ''; const b = c === 'ceguera'; U.uBlind.value = b ? 1 : 0; scene.background = b ? new T.Color(0) : sky; }
function pick(c) { G.cond = c; vision(c); pulseT = clock.elapsedTime; U.uO.value.set(cx, 0, cz); $('what').textContent = COND[c].d; [...$('cards').children].forEach(b => { b.setAttribute('aria-checked', b.dataset.c === c); b.tabIndex = b.dataset.c === c ? 0 : -1; }); }
function home() { G.on = G.hold = false; if (engine) engine.gain.value = 0; net?.close(); net = null; G.duo = false; G.ct = 2; build(makeLevel(7)); show('home'); pick(G.cond); }
for (const c in COND) { const b = document.createElement('button'); b.dataset.c = c; b.setAttribute('role', 'radio'); b.textContent = COND[c].n; b.onclick = () => pick(c); $('cards').append(b); }
$('cards').onkeydown = e => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const k = Object.keys(COND), n = k[(k.indexOf(G.cond) + d + 4) % 4]; pick(n); $('cards').querySelector(`[data-c=${n}]`).focus(); };
// En la portada, el bastón late solo para que se vea qué pasa con ceguera total
setInterval(() => { if (!$('home').hidden) { pulseT = clock.elapsedTime; U.uO.value.set(cx, 0, cz); } }, 2200);
function brief(duo) {
  G.duo = duo; G.seed = 1 + Math.random() * 99999 | 0; G.fixes = []; G.res = []; G.round = 1; G.L = null; G.x = 2; G.z = 0;
  $('bt').textContent = 'Hoy vas a cruzar con ' + COND[G.cond].n.toLowerCase(); $('bp').textContent = 'Llega al arco amarillo en menos de 75 segundos. La calle tiene lo de siempre: postes, puestos, motos y coladeras.';
  $('room').hidden = !duo; if (duo) openRoom(); show('brief');
}
$('solo').onclick = () => { audio(); brief(false); }; $('duo').onclick = () => { audio(); brief(true); };
document.querySelectorAll('.home').forEach(b => b.onclick = home);
$('go').onclick = start; $('again').onclick = () => { G.round = 2; start(); };
function start() {
  audio(); document.activeElement?.blur(); G.L = makeLevel(G.seed, G.fixes); build(G.L);
  Object.assign(G, { on: true, hold: false, x: 2, z: 0, t: 0, ct: 2, hits: [], path: [[2, 0]], last: 0, was: null, lastM: '' }); cx = 0; cz = .7; vision(G.cond); show('hud'); hud(); sync();
  msg(G.round === 1 ? 'Camina hacia adelante. Usa tu bastón.' : 'Misma calle, ya arreglada.'); setTimeout(() => G.on && pulse(), 500); setTimeout(help, 2200);
}
function hud() { $('rd').textContent = G.round === 1 ? 'La calle de hoy' : 'La calle arreglada'; $('hits').textContent = G.hits.length + (G.hits.length === 1 ? ' choque' : ' choques'); $('bar').firstElementChild.style.width = G.z / GOAL * 100 + '%'; }
function tick(dt) {
  G.t += dt; G.ct += dt; $('tm').textContent = Math.max(0, Math.ceil(LIMIT - G.t)) + ' s'; const f = flow(), near = G.z >= R0 - 4 && G.z <= R1 + 1, sema = G.L.fixes.includes('semaforo');
  if (engine && AC) engine.gain.setTargetAtTime(sound && f !== null && near ? 1.6 : 0, AC.currentTime, .12);
  if (f === null && near && sema && G.t - G.last > .4) { G.last = G.t; tone(1500, .09, .2, 0, 0, 'sine', 900); }
  if (G.was !== (f === null)) { G.was = f === null; if (G.z === R0 - 1 && G.was) { if (sema) msg('Puedes cruzar'); help(); } }
  if (f !== null && f > .7 && G.z >= R0 && G.z <= R1) { hit('¡Un coche! Regresas a la esquina.', G.x, G.z); G.z = R0 - 1; G.path.push([G.x, G.z]); hud(); sync(); }
  if (G.t > LIMIT) finish(false);
}
function hit(t, x, z) { G.hits.push([x, z]); shake = .35; $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 90); tone(130, .35, .5, 0, 0, 'sawtooth', 50); navigator.vibrate?.(180); msg(t); hud(); net?.send('st', { ...pub(), hit: t }); }
function move(k) {
  if (!G.on) return; const nx = G.x + (k === 'l' ? -1 : k === 'r' ? 1 : 0), nz = G.z + (k === 'f' ? 1 : k === 'b' ? -1 : 0);
  if (nz < 0) return; if (nx < 0 || nx >= W) { tone(200, .1, .3, nx < 0 ? -1 : 1); return msg('Pared'); }
  const o = G.L.obs[key(nx, nz)]; if (o) return hit(OB[o][0], nx, nz);
  G.x = nx; G.z = nz; G.path.push([nx, nz]); tone(95, .07, .35, k === 'l' ? -.7 : k === 'r' ? .7 : 0, 0, 'triangle', 60);
  if (G.L.fixes.includes('guia') && G.L.free.has(key(nx, nz))) tone(420, .04, .1, 0, .04, 'square');
  hud(); sync(); if (nz >= GOAL) return finish(true);
  if (nz === R0 - 1 && k === 'f' && !G.L.fixes.includes('persona')) msg('Cruce. Escucha si hay motores.'); else help();
}
function help() {
  if (!G.on || !G.L.fixes.includes('persona')) return; let m = nextStep(G.L, G.x, G.z); if (G.z === R0 - 1 && flow() !== null && m === 'f') m = 's';
  arrow(m); if (m !== 'f' || G.lastM !== 'f') say({ l: 'Izquierda', r: 'Derecha', f: 'Adelante', b: 'Atrás', s: 'Espera' }[m]); G.lastM = m;
}
function pulse() {
  if (!G.on) return; pulseT = clock.elapsedTime; U.uO.value.set((G.x - 2) * CW, 0, -G.z * CD); tone(1900, .04, .25, 0, 0, 'square', 700);
  for (const k in G.L.obs) { const [x, z] = k.split(',').map(Number), dx = x - G.x, dz = z - G.z; if (G.L.obs[k] === 'rama' || dz < 0 || dz > 2 || Math.abs(dx) > 2 || (dz === 0 && Math.abs(dx) > 1)) continue; tone(dz <= 1 ? 820 : 520, .13, .3 / (1 + Math.abs(dx) * .5 + Math.max(0, dz - 1)), dx * .75, .16 + dz * .13 + Math.abs(dx) * .03, 'triangle'); }
}
function finish(ok) {
  G.on = false; G.hold = true; if (engine) engine.gain.value = 0; const n = G.hits.length; G.res.push({ ok, t: G.t, hits: G.hits, path: G.path, L: G.L }); if (ok) [523, 659, 784, 1047].forEach((f, i) => tone(f, .25, .25, 0, i * .12)); sync();
  setTimeout(() => {
    $('msg').classList.remove('on'); if (G.round === 2) return end();
    $('fh').textContent = (ok ? 'Llegaste' : 'Se acabó el tiempo') + (n ? `, con ${n} ${n === 1 ? 'choque' : 'choques'}` : ', sin un solo choque'); G.fixes = []; drawFix(); show('fix'); say($('fh').textContent + '. No eras tú, era la calle. Elige tres mejoras.');
  }, ok ? 900 : 300);
}
function drawFix() {
  $('again').disabled = true; $('again').textContent = 'Elige 3 mejoras';
  $('fixes').replaceChildren(...Object.keys(FIX).map(k => {
    const b = document.createElement('button'), s = document.createElement('small'); b.textContent = FIX[k][0]; s.textContent = FIX[k][1]; b.append(s); b.setAttribute('aria-pressed', 'false');
    b.onclick = () => { const i = G.fixes.indexOf(k); if (i >= 0) G.fixes.splice(i, 1); else if (G.fixes.length < 3) G.fixes.push(k); b.setAttribute('aria-pressed', G.fixes.includes(k)); const r = 3 - G.fixes.length; $('again').disabled = r > 0; $('again').textContent = r ? `Elige ${r} ${r === 1 ? 'mejora' : 'mejoras'}` : 'Cruzar otra vez'; };
    return b;
  }));
}
function end() {
  const [a, b] = G.res, n = a.hits.length, m = b.hits.length; vision(''); // se revela la calle
  $('eh').textContent = n > m ? `De ${n} ${n === 1 ? 'choque' : 'choques'} a ${m}. Tú no cambiaste: cambió la calle.` : !a.ok && b.ok ? 'Esta vez sí llegaste. Tú no cambiaste: cambió la calle.' : 'La calle también decide quién puede caminarla.';
  $('ep').textContent = 'Esto es lo que no alcanzaste a ver. La línea es tu recorrido y las equis son tus choques.';
  const sm = r => `${r.ok ? 'Llegaste en ' + Math.round(r.t) + ' segundos' : 'No llegaste a tiempo'}, ${r.hits.length} ${r.hits.length === 1 ? 'choque' : 'choques'}.`;
  $('s1').textContent = sm(a); $('s2').textContent = sm(b); $('fact').textContent = COND[G.cond].f; $('saved').textContent = ''; show('end'); strip($('m1'), a); strip($('m2'), b); say($('eh').textContent);
  $('pledges').replaceChildren(...Object.keys(PLEDGE).map(k => { const bt = document.createElement('button'); bt.textContent = PLEDGE[k]; bt.setAttribute('aria-pressed', 'false'); bt.onclick = () => pledge(k, bt); return bt; })); wall();
}
async function pledge(k, bt) {
  const all = [...$('pledges').children]; all.forEach(b => b.disabled = true);
  const row = { apodo: $('nick').value.trim() || 'Alguien', condicion: G.cond, choques_antes: Math.min(200, G.res[0].hits.length), choques_despues: Math.min(200, G.res[1].hits.length), compromiso: k };
  let err = null; if (db) ({ error: err } = await db.from('cruces').insert(row)); else addRow({ ...row, id: Date.now() });
  if (err) { console.error(err); all.forEach(b => b.disabled = false); $('saved').textContent = 'No se pudo guardar. Revisa tu conexión e intenta otra vez.'; return; }
  bt.setAttribute('aria-pressed', 'true'); $('saved').textContent = 'Compromiso guardado. Gracias por mirar distinto.'; tone(880, .2, .2);
}
function strip(c, r) {
  const s = 26; c.width = (GOAL + 1) * s; c.height = W * s; const g = c.getContext('2d'); g.fillStyle = '#cfc6d6'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#4a4658'; g.fillRect(R0 * s, 0, 4 * s, c.height); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) g.fillRect(R0 * s, i * s + 6, 4 * s, 13);
  if (r.L.fixes.includes('guia')) { g.fillStyle = '#ffc800'; for (const k of r.L.free) { const [x, z] = k.split(',').map(Number); g.fillRect(z * s, x * s + 4, s, s - 8); } }
  g.fillStyle = '#ffc800'; g.fillRect(GOAL * s, 0, s, c.height); g.fillStyle = '#15121f'; g.font = '18px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const k in r.L.obs) { const [x, z] = k.split(',').map(Number); g.fillText(OB[r.L.obs[k]][1], (z + .5) * s, (x + .55) * s); }
  g.strokeStyle = '#5b2bd0'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); r.path.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((z + .5) * s, (x + .5) * s)); g.stroke();
  g.strokeStyle = '#e0180c'; r.hits.forEach(([x, z]) => { const a = (z + .5) * s, b = (x + .5) * s; g.beginPath(); g.moveTo(a - 9, b - 9); g.lineTo(a + 9, b + 9); g.moveTo(a + 9, b - 9); g.lineTo(a - 9, b + 9); g.stroke(); });
}

/* ---------- controles ---------- */
addEventListener('keydown', e => { if (!G.on) return; const k = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'f', ArrowDown: 'b', a: 'l', d: 'r', w: 'f', s: 'b' }[e.key]; if (k) { e.preventDefault(); if (!e.repeat) move(k); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); if (!e.repeat) pulse(); } });
$('pad').querySelectorAll('button').forEach(b => b.onclick = () => { b.dataset.k === 'c' ? pulse() : move(b.dataset.k); });
$('c').addEventListener('pointerdown', () => pulse());

/* ---------- Supabase ---------- */
async function initDb() {
  if (SUPABASE_URL && SUPABASE_KEY) try {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'); db = createClient(SUPABASE_URL, SUPABASE_KEY);
    const { data, error } = await db.from('cruces').select('*').order('id', { ascending: false }).limit(1000); if (error) throw error; rows = data;
    db.channel('muro').on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'cruces' }, p => addRow(p.new)).subscribe();
  } catch (e) { console.error('Supabase', e); }
  stats(); wall();
}
function addRow(r) { if (rows.some(q => q.id === r.id)) return; rows.unshift(r); stats(); wall(); }
function stats() { const n = rows.length, h = rows.reduce((s, r) => s + r.choques_antes, 0), m = rows.reduce((s, r) => s + r.choques_despues, 0); $('stats').textContent = n ? `${n} ${n === 1 ? 'persona ha cruzado' : 'personas han cruzado'}: ${h} choques en la calle de hoy, ${m} en la calle arreglada.` : 'En México, unos 2.7 millones de personas viven con una discapacidad visual.'; }
function wall() { $('wh').hidden = !rows.length; $('wall').replaceChildren(...rows.slice(0, 8).map(r => { const l = document.createElement('li'), b = document.createElement('b'); b.textContent = r.apodo; l.append(b, ` cruzó con ${COND[r.condicion]?.n.toLowerCase()} y se comprometió a: ${PLEDGE[r.compromiso]?.toLowerCase()}`); return l; })); }
function connect(code, on) { // Broadcast de Supabase; en local sin claves usa BroadcastChannel
  if (db) { const ch = db.channel('sala-' + code); ch.on('broadcast', { event: 'm' }, ({ payload: p }) => on(p.e, p.d)).subscribe(s => s === 'SUBSCRIBED' && on('ready')); return { send: (e, d) => ch.send({ type: 'broadcast', event: 'm', payload: { e, d } }), close: () => db.removeChannel(ch) }; }
  const b = new BroadcastChannel('sala-' + code); b.onmessage = m => on(m.data.e, m.data.d); setTimeout(() => on('ready')); return { send: (e, d) => b.postMessage({ e, d }), close: () => b.close() };
}
const pub = () => ({ seed: G.seed, fixes: G.L?.fixes || [], x: G.x, z: G.z, on: G.on, ct: G.ct });
const sync = () => net?.send('st', pub());
async function openRoom() {
  net?.close(); const code = Array.from({ length: 5 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ'[Math.random() * 23 | 0]).join(''), url = location.origin + location.pathname + '?sala=' + code; $('link').href = url; $('link').textContent = url; $('rst').textContent = 'Esperando a tu Guía…'; $('qr').replaceChildren();
  net = connect(code, (e, d) => { if (e === 'join') { $('rst').textContent = 'Tu Guía ya está conectado. ¡Empieza!'; tone(880, .15, .2); sync(); } if (e === 'cmd' && G.on) { arrow({ izq: 'l', der: 'r', ade: 'f', alto: 's' }[d] || 's'); say({ izq: 'Izquierda', der: 'Derecha', ade: 'Adelante', alto: '¡Alto!' }[d] || ''); } });
  try { const { default: q } = await import('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/+esm'); const c = q(0, 'M'); c.addData(url); c.make(); const i = new Image(); i.src = c.createDataURL(5, 2); i.alt = 'Código QR para tu Guía'; $('qr').replaceChildren(i); } catch (e) { console.warn('QR', e); }
}
setInterval(() => G.on && sync(), 1000);

/* ---------- vista del Guía ---------- */
function guide(code) {
  let S = null, L = null, got = 0, crash = '';
  net = connect(code, (e, d) => {
    if (e === 'ready') { net.send('join'); $('gmsg').textContent = 'Conectado. Espera a que tu pareja empiece.'; }
    if (e === 'st') { if (!L || L.seed !== d.seed || L.fixes.join() !== d.fixes.join()) L = makeLevel(d.seed, d.fixes); S = d; got = performance.now(); if (d.hit) { crash = d.hit; setTimeout(() => crash = '', 1500); } }
  });
  const j = setInterval(() => S ? clearInterval(j) : net.send('join'), 2000);
  document.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { net.send('cmd', b.dataset.g); navigator.vibrate?.(30); });
  const c = $('gm'), g = c.getContext('2d'); let y = 0;
  (function draw() {
    requestAnimationFrame(draw); const w = c.width = c.clientWidth * devicePixelRatio, h = c.height = c.clientHeight * devicePixelRatio; if (!S || !L) return;
    const s = Math.min(w / W, h / 9), ox = (w - s * W) / 2; y += (S.z - y) * .15; const py = z => h - (z - y + 2) * s, tr = (S.ct + (S.on ? (performance.now() - got) / 1000 : 0) + 3) % 8 < 4;
    for (let z = Math.floor(y) - 2; z < y + 12; z++) for (let x = 0; x < W; x++) {
      const road = z >= R0 && z <= R1; g.fillStyle = z < 0 || z > GOAL ? '#15121f' : z === GOAL ? '#ffc800' : road ? (tr ? '#a3231c' : '#1f7a4a') : (x + z) % 2 ? '#cfc6d6' : '#c1b7ca'; g.fillRect(ox + x * s, py(z), s + 1, s + 1);
      if (L.fixes.includes('guia') && L.free.has(key(x, z))) { g.fillStyle = '#ffc800'; g.fillRect(ox + (x + .3) * s, py(z), s * .4, s); }
      const o = L.obs[key(x, z)]; if (o) { g.font = s * .62 + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(OB[o][1], ox + (x + .5) * s, py(z) + s * .55); }
    }
    g.fillStyle = '#5b2bd0'; g.strokeStyle = '#fff'; g.lineWidth = s * .07; g.beginPath(); g.arc(ox + (S.x + .5) * s, py(S.z) + s * .5, s * .32, 0, 7); g.fill(); g.stroke();
    const tx = !S.on ? (S.z >= GOAL ? '¡Llegaron!' : 'Espera a que tu pareja empiece.') : crash || (S.z >= R0 - 2 && S.z < R0 ? (tr ? 'Pasan coches: que espere' : 'Pueden cruzar') : 'Tú ves. Tu pareja no. Guíala.');
    if ($('gmsg').textContent !== tx) $('gmsg').textContent = tx;
  })();
}

/* ---------- arranque ---------- */
const sala = new URLSearchParams(location.search).get('sala');
if (sala) { show('guide'); $('snd').hidden = true; initDb().then(() => guide(sala.slice(0, 8))); }
else {
  try { initScene(); home(); frame(); } catch (e) { console.error(e); $('what').textContent = 'Tu navegador no pudo abrir la escena 3D. Prueba con Chrome o Safari actualizado.'; }
  initDb();
}
window.__t = { G, nextStep, flow, makeLevel };
