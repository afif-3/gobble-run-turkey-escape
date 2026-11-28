// main.js — Gobble Run: Gertie's Great Escape.
//
// A side-scrolling chase runner. Gertie the turkey bolts from Farmer Hank's farmyard the day
// before Thanksgiving. The world scrolls past; she jumps ovens, hay bales and hurdles, ducks
// thrown carving knives, splashes through mud, and gobbles corn to keep her speed — and her
// distance from Hank's net — up. Reach the Freedom Woods gate at 2,200 m to escape. Get
// grabbed, or stumble three times, and it's dinner.
//
// Controls: Space / W / Up / click = jump (press again mid-air to flutter), Down / S = duck
// and dive, P = pause, M = mute, Enter = start / restart. Fully offline; all art is drawn
// with canvas paths (art.js) and all sound is synthesized (audio.js).

import {
  W, H, GROUND_Y,
  drawSky, drawHills, drawFarmLayer, drawFenceLayer, drawCornRow, drawGround,
  drawTurkey, drawFarmer, drawOven, drawKnife, drawHayBale, drawHurdle, drawPuddle,
  drawCorn, drawPie, drawGate, rr,
} from './art.js';
import { SoundKit } from './audio.js';

const RUN_Y = GROUND_Y + 18;      // the dirt line Gertie's feet run on
const TURKEY_X = 336;             // her fixed screen position; the world moves
const ESCAPE_METERS = 2200;       // distance to the Freedom Woods gate
const PX_PER_METER = 46;
const CATCH_GAP = 54;             // farmer gap (px) at which the net lands

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundKit();

// ------------------------------------------------------------ seeded random
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------ game state
const S = {
  mode: 'title', // title | play | pause | caught | escaped
  t: 0,
  seed: 1,
  rand: mulberry32(1),
  scroll: 0,
  speed: 0,
  dist: 0,
  score: 0,
  corn: 0,
  hearts: 3,
  gap: 300, // farmer distance behind Gertie, px
  turkey: { h: 0, vy: 0, duck: 0, ducking: false, jumps: 0, coyote: 0, inv: 0, runPhase: 0 },
  farmerPhase: 0,
  obstacles: [], // {kind, x, y?, spin?, passed}
  pickups: [],   // {kind, x, y, taken}
  particles: [],
  popups: [],    // {x, y, text, t, color}
  shake: 0,
  spawnIn: 0,
  gateX: null,
  endAt: 0,
  flash: 0,
  best: 0,
};

try {
  S.best = Number(localStorage.getItem('gobble-run-best') || 0) || 0;
} catch {
  S.best = 0;
}

function saveBest() {
  if (S.score > S.best) {
    S.best = S.score;
    try {
      localStorage.setItem('gobble-run-best', String(S.best));
    } catch { /* private mode: best score just won't persist */ }
  }
}

function reset(seed) {
  S.rand = mulberry32(seed);
  S.scroll = 0;
  S.speed = 330;
  S.dist = 0;
  S.score = 0;
  S.corn = 0;
  S.hearts = 3;
  S.gap = 300;
  S.turkey = { h: 0, vy: 0, duck: 0, ducking: false, jumps: 0, coyote: 0, inv: 0, runPhase: 0 };
  S.farmerPhase = 0;
  S.obstacles = [];
  S.pickups = [];
  S.particles = [];
  S.popups = [];
  S.shake = 0;
  S.spawnIn = 1.1;
  S.gateX = null;
  S.flash = 0;
  S.bonus = 0;
  S.surge = 0;
}

function startRun() {
  reset((Math.random() * 1e9) | 0);
  S.mode = 'play';
  sound.unlock();
  sound.gobble();
}

// ------------------------------------------------------------ particles & popups
function burst(x, y, n, opts) {
  for (let i = 0; i < n; i++) {
    const a = S.rand() * Math.PI * 2;
    const sp = (opts.spMin ?? 30) + S.rand() * ((opts.spMax ?? 130) - (opts.spMin ?? 30));
    S.particles.push({
      x, y,
      vx: Math.cos(a) * sp + (opts.vx ?? 0),
      vy: Math.sin(a) * sp + (opts.vy ?? 0) - (opts.lift ?? 0),
      life: 0,
      ttl: (opts.ttlMin ?? 0.35) + S.rand() * ((opts.ttlMax ?? 0.8) - (opts.ttlMin ?? 0.35)),
      size: (opts.sizeMin ?? 2) + S.rand() * ((opts.sizeMax ?? 5) - (opts.sizeMin ?? 2)),
      color: opts.colors[(S.rand() * opts.colors.length) | 0],
      grav: opts.grav ?? 300,
      shape: opts.shape ?? 'dot',
      rot: S.rand() * Math.PI * 2,
      vr: (S.rand() - 0.5) * 9,
    });
  }
}

function dust(x, y, n = 2) {
  burst(x, y, n, { colors: ['#d9b77c', '#c49a58', '#e8d3a0'], spMin: 12, spMax: 55, ttlMin: 0.25, ttlMax: 0.55, sizeMin: 2.5, sizeMax: 6, grav: -40, vy: -14 });
}
function feathers(x, y, n = 9) {
  burst(x, y, n, { colors: ['#a34d24', '#c96a2c', '#e39a3b', '#f3d9a4'], spMin: 40, spMax: 190, ttlMin: 0.5, ttlMax: 1.1, sizeMin: 3, sizeMax: 6.5, grav: 210, shape: 'feather' });
}
function sparks(x, y, n = 10) {
  burst(x, y, n, { colors: ['#ffd94d', '#fff3b0', '#f2a52e'], spMin: 50, spMax: 170, ttlMin: 0.3, ttlMax: 0.6, sizeMin: 1.8, sizeMax: 3.6, grav: 60, shape: 'spark' });
}
function splashP(x, y, n = 12) {
  burst(x, y, n, { colors: ['#86602f', '#6d4a26', '#a87c44'], spMin: 40, spMax: 150, ttlMin: 0.3, ttlMax: 0.6, sizeMin: 2, sizeMax: 4.6, grav: 420, vy: -60 });
}
function confetti(x, y, n = 26) {
  burst(x, y, n, { colors: ['#e39a3b', '#c9542c', '#f2c230', '#79b34a', '#c03a30'], spMin: 60, spMax: 260, ttlMin: 0.8, ttlMax: 1.7, sizeMin: 3, sizeMax: 6, grav: 190, shape: 'leaf' });
}

function popup(x, y, text, color = '#fff3b0') {
  S.popups.push({ x, y, text, t: 0, color });
}

// ------------------------------------------------------------ spawning
const OBSTACLE_KINDS = ['oven', 'hay', 'hurdle', 'knife', 'puddle'];

function spawnPattern() {
  const r = S.rand();
  const diff = Math.min(1, S.dist / ESCAPE_METERS); // 0..1 across the run
  if (r < 0.30) {
    // A ground obstacle, sometimes with a corn arc over it.
    const kind = OBSTACLE_KINDS[(S.rand() * 3) | 0]; // oven | hay | hurdle
    S.obstacles.push({ kind, x: W + 90, passed: false });
    if (S.rand() < 0.65) {
      for (let i = 0; i < 5; i++) {
        S.pickups.push({ kind: 'corn', x: W + 40 + i * 44, y: RUN_Y - 118 - Math.sin((i / 4) * Math.PI) * 52, taken: false });
      }
    }
    S.spawnIn = 0.95 + S.rand() * 0.7 - diff * 0.25;
  } else if (r < 0.52) {
    // A thrown knife at head height — duck!
    S.obstacles.push({ kind: 'knife', x: W + 70, y: RUN_Y - 74, spin: 0, passed: false });
    if (S.rand() < 0.4) S.obstacles.push({ kind: 'knife', x: W + 240, y: RUN_Y - 74, spin: 2, passed: false });
    S.spawnIn = 1.0 + S.rand() * 0.6 - diff * 0.2;
  } else if (r < 0.66) {
    // Mud puddle, with corn tempting on the far side.
    S.obstacles.push({ kind: 'puddle', x: W + 120, passed: false });
    for (let i = 0; i < 3; i++) {
      S.pickups.push({ kind: 'corn', x: W + 240 + i * 46, y: RUN_Y - 44, taken: false });
    }
    S.spawnIn = 1.1 + S.rand() * 0.6;
  } else if (r < 0.86) {
    // A corn trail, low or in a hop arc.
    const hop = S.rand() < 0.5;
    for (let i = 0; i < 6; i++) {
      S.pickups.push({ kind: 'corn', x: W + 60 + i * 46, y: hop ? RUN_Y - 60 - Math.sin((i / 5) * Math.PI) * 66 : RUN_Y - 46, taken: false });
    }
    S.spawnIn = 0.8 + S.rand() * 0.6;
  } else if (r < 0.94) {
    // Golden corn: rare, juicy, pushes Hank way back.
    S.pickups.push({ kind: 'golden', x: W + 80, y: RUN_Y - 70, taken: false });
    S.spawnIn = 0.9 + S.rand() * 0.5;
  } else {
    // Pumpkin pie: a heart back, if she needs it.
    S.pickups.push({ kind: 'pie', x: W + 80, y: RUN_Y - 56, taken: false });
    S.spawnIn = 1.0 + S.rand() * 0.5;
  }
}

// ------------------------------------------------------------ collisions
function turkeyBox() {
  const tk = S.turkey;
  const ducking = tk.duck > 0.55;
  return {
    x0: TURKEY_X - 30,
    x1: TURKEY_X + 42,
    top: RUN_Y - tk.h - (ducking ? 44 : 76),
    bottom: RUN_Y - tk.h,
  };
}

function hitObstacle(ob) {
  const tk = S.turkey;
  tk.inv = 1.15;
  S.hearts -= 1;
  S.gap = Math.max(CATCH_GAP - 6, S.gap - 88);
  S.shake = 13;
  S.flash = 0.35;
  feathers(TURKEY_X, RUN_Y - tk.h - 34, 11);
  popup(TURKEY_X + 10, RUN_Y - tk.h - 104, 'OUCH!', '#ff9d8a');
  sound.thud();
  if (S.hearts <= 0) {
    endCaught('stumble');
  }
}

function endCaught(why) {
  if (S.mode !== 'play') return;
  S.mode = 'caught';
  S.endAt = S.t;
  S.endWhy = why;
  S.shake = 16;
  feathers(TURKEY_X + 6, RUN_Y - 60, 14);
  saveBest();
  sound.sting();
}

function endEscaped() {
  if (S.mode !== 'play') return;
  S.mode = 'escaped';
  S.endAt = S.t;
  confetti(TURKEY_X + 60, RUN_Y - 150, 34);
  confetti(TURKEY_X + 190, RUN_Y - 190, 26);
  saveBest();
  sound.fanfare();
  sound.gobble();
}

// ------------------------------------------------------------ update
function updatePlay(dt) {
  const tk = S.turkey;
  const diff = Math.min(1, S.dist / ESCAPE_METERS);

  // Speed climbs steadily; corn gives a little surge, mud drags.
  const inMud = S.obstacles.some((ob) => ob.kind === 'puddle' && tk.h < 4 && Math.abs(ob.x - TURKEY_X) < 52);
  const targetSpeed = 330 + diff * 300 + (S.surge > 0 ? 60 : 0);
  S.speed += (targetSpeed - S.speed) * Math.min(1, dt * 2.2);
  if (S.surge > 0) S.surge -= dt;
  const effSpeed = inMud ? S.speed * 0.52 : S.speed;
  if (inMud && Math.random() < 0.35) splashP(TURKEY_X - 10, RUN_Y - 2, 2);

  S.scroll += effSpeed * dt;
  S.dist += (effSpeed * dt) / PX_PER_METER;
  S.score = Math.floor(S.dist) + S.corn * 50 + (S.bonus || 0);
  tk.runPhase += dt * (7 + effSpeed * 0.021);
  S.farmerPhase += dt * (7.6 + effSpeed * 0.02);

  // Hank gains slowly, faster late and much faster through mud; corn pushes him back.
  S.gap -= dt * (7 + diff * 13 + (inMud ? 30 : 0));
  S.gap = Math.min(430, S.gap);
  if (S.gap <= CATCH_GAP) {
    endCaught('grabbed');
    return;
  }

  // Turkey vertical physics: gravity, coyote time, flutter double-jump.
  if (tk.h > 0 || tk.vy !== 0) {
    tk.vy -= 2350 * dt;
    if (tk.ducking) tk.vy -= 1500 * dt; // dive
    tk.h += tk.vy * dt;
    if (tk.h <= 0) {
      tk.h = 0;
      tk.vy = 0;
      tk.jumps = 0;
      dust(TURKEY_X - 6, RUN_Y - 2, 6);
    }
  } else {
    tk.coyote = 0.09;
  }
  if (tk.coyote > 0) tk.coyote -= dt;
  const duckTarget = tk.ducking && tk.h === 0 ? 1 : 0;
  tk.duck += (duckTarget - tk.duck) * Math.min(1, dt * 14);
  if (tk.inv > 0) tk.inv -= dt;
  if (tk.h === 0 && !tk.ducking && S.rand() < dt * 9) dust(TURKEY_X - 26, RUN_Y - 2, 1);

  // The gate appears once the distance is covered.
  if (S.dist >= ESCAPE_METERS && S.gateX === null) {
    S.gateX = W + 320;
    popup(TURKEY_X + 90, RUN_Y - 190, 'FREEDOM WOODS AHEAD!', '#b6ffb0');
  }
  if (S.gateX !== null) {
    S.gateX -= effSpeed * dt;
    if (S.gateX < TURKEY_X + 40) {
      endEscaped();
      return;
    }
  }

  // Spawning (paused once the gate is rolling in).
  if (S.gateX === null) {
    S.spawnIn -= dt * (0.75 + effSpeed / 620);
    if (S.spawnIn <= 0) spawnPattern();
  }

  const box = turkeyBox();

  // Obstacles.
  for (const ob of S.obstacles) {
    ob.x -= effSpeed * dt;
    if (ob.kind === 'knife') {
      ob.x -= 265 * dt;
      ob.spin += dt * 11;
    }
    if (ob.passed || ob.x > TURKEY_X + 60) continue;
    let hit = false;
    let near = false;
    if (ob.kind === 'oven') {
      const top = RUN_Y - 86;
      if (ob.x - 37 < box.x1 && ob.x + 37 > box.x0 && box.bottom > top + 12) hit = true;
      else if (ob.x + 37 < box.x0 + 4 && !ob.passed) near = box.bottom > top - 30;
    } else if (ob.kind === 'hay') {
      if (Math.abs(ob.x - TURKEY_X) < 52 && box.bottom > RUN_Y - 40) hit = true;
      else if (ob.x + 30 < box.x0 + 4 && !ob.passed) near = box.bottom > RUN_Y - 66;
    } else if (ob.kind === 'hurdle') {
      if (Math.abs(ob.x - TURKEY_X) < 46 && box.bottom > RUN_Y - 42) hit = true;
      else if (ob.x + 34 < box.x0 + 4 && !ob.passed) near = box.bottom > RUN_Y - 68;
    } else if (ob.kind === 'knife') {
      const headTop = box.top;
      if (Math.abs(ob.x - TURKEY_X) < 52 && ob.y > headTop - 8 && ob.y < box.bottom - 6) hit = true;
      else if (ob.x + 40 < box.x0 + 2 && !ob.passed) near = Math.abs(ob.y - headTop) < 42;
    }
    if (hit && tk.inv <= 0 && ob.kind !== 'puddle') {
      ob.passed = true;
      hitObstacle(ob);
      if (S.mode !== 'play') return;
    } else if (near && !ob.passed) {
      ob.passed = true;
      S.bonus = (S.bonus || 0) + 25;
      popup(TURKEY_X + 16, RUN_Y - tk.h - 116, 'CLOSE! +25', '#ffe98a');
      sound.whoosh();
    } else if (ob.x + 60 < box.x0 && ob.kind !== 'puddle') {
      ob.passed = true;
    }
  }
  S.obstacles = S.obstacles.filter((ob) => ob.x > -150);

  // Pickups.
  for (const p of S.pickups) {
    p.x -= effSpeed * dt;
    if (p.taken) continue;
    const cy = RUN_Y - tk.h - 38;
    if (Math.abs(p.x - TURKEY_X) < 46 && Math.abs(p.y - cy) < 52) {
      p.taken = true;
      if (p.kind === 'corn') {
        S.corn += 1;
        S.gap = Math.min(430, S.gap + 15);
        S.surge = 0.7;
        sparks(p.x, p.y, 8);
        sound.corn();
      } else if (p.kind === 'golden') {
        S.corn += 3;
        S.bonus = (S.bonus || 0) + 100;
        S.gap = Math.min(430, S.gap + 34);
        S.surge = 1.2;
        sparks(p.x, p.y, 18);
        popup(p.x, p.y - 34, 'GOLDEN CORN! +100', '#ffd21f');
        sound.golden();
      } else if (p.kind === 'pie') {
        if (S.hearts < 3) {
          S.hearts += 1;
          popup(p.x, p.y - 34, '+1 HEART', '#ffb0c8');
        } else {
          S.bonus = (S.bonus || 0) + 75;
          popup(p.x, p.y - 34, 'PIE! +75', '#ffb0c8');
        }
        sparks(p.x, p.y, 12);
        sound.golden();
      }
    }
  }
  S.pickups = S.pickups.filter((p) => !p.taken && p.x > -80);
}

function updateFx(dt) {
  for (const p of S.particles) {
    p.life += dt;
    p.vy += p.grav * dt;
    p.x += p.vx * dt - (S.mode === 'play' ? S.speed * 0.25 * dt : 0);
    p.y += p.vy * dt;
    p.rot += p.vr * dt;
  }
  S.particles = S.particles.filter((p) => p.life < p.ttl);
  for (const p of S.popups) p.t += dt;
  S.popups = S.popups.filter((p) => p.t < 1.05);
  if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 26);
  if (S.flash > 0) S.flash = Math.max(0, S.flash - dt * 1.4);
}

// ------------------------------------------------------------ input
function pressJump() {
  sound.unlock();
  if (S.mode === 'title') {
    startRun();
    return;
  }
  if (S.mode === 'caught' || S.mode === 'escaped') {
    if (S.t - S.endAt > 0.5) startRun();
    return;
  }
  if (S.mode !== 'play') return;
  const tk = S.turkey;
  if (tk.h === 0 || tk.coyote > 0) {
    tk.vy = 905;
    tk.h = 0.01;
    tk.jumps = 1;
    tk.coyote = 0;
    dust(TURKEY_X - 4, RUN_Y - 2, 5);
    sound.jump();
  } else if (tk.jumps < 2) {
    tk.vy = 780;
    tk.jumps = 2;
    feathers(TURKEY_X - 16, RUN_Y - tk.h - 20, 4);
    sound.flap();
  }
}

function setDuck(down) {
  if (S.mode === 'play') S.turkey.ducking = down;
}

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') pressJump();
  else if (e.code === 'Enter') pressJump();
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') setDuck(true);
  else if (e.code === 'KeyP' || e.code === 'Escape') {
    if (S.mode === 'play') S.mode = 'pause';
    else if (S.mode === 'pause') S.mode = 'play';
  } else if (e.code === 'KeyM') {
    sound.setMuted(!sound.muted);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown' || e.code === 'KeyS') setDuck(false);
});
canvas.addEventListener('pointerdown', () => {
  canvas.focus();
  pressJump();
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ------------------------------------------------------------ drawing helpers
function panel(x, y, w, h, fill = 'rgba(43,26,10,0.55)') {
  ctx.fillStyle = fill;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
}

function bigText(text, x, y, size, fill, stroke = '#4a2c10', lw = 8) {
  ctx.font = `900 ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = lw;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function label(text, x, y, size, fill = '#fff6e0', align = 'left') {
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawHeart(x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -13, 0, -7);
  ctx.bezierCurveTo(6, -13, 11, -4, 0, 5);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = '#e2543e';
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(-3.4, -5.4, 2.4, 1.7, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,240,210,0.75)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles() {
  for (const p of S.particles) {
    const a = 1 - p.life / p.ttl;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 'feather' || p.shape === 'leaf') {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'spark') {
      ctx.fillRect(-p.size, -0.8, p.size * 2, 1.6);
      ctx.fillRect(-0.8, -p.size, 1.6, p.size * 2);
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawPopups() {
  for (const p of S.popups) {
    const a = p.t < 0.7 ? 1 : 1 - (p.t - 0.7) / 0.35;
    ctx.save();
    ctx.globalAlpha = Math.max(0, a);
    ctx.font = '900 21px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(58,32,8,0.85)';
    const y = p.y - p.t * 36;
    ctx.strokeText(p.text, p.x, y);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, y);
    ctx.restore();
  }
}

// ------------------------------------------------------------ the world scene
function drawScene() {
  ctx.save();
  if (S.shake > 0) {
    ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake * 0.7);
  }
  drawSky(ctx, S.t);
  drawHills(ctx, S.scroll);
  drawFarmLayer(ctx, S.scroll);
  drawFenceLayer(ctx, S.scroll, GROUND_Y);
  drawGround(ctx, S.scroll);
  drawCornRow(ctx, S.scroll, GROUND_Y);

  if (S.gateX !== null) drawGate(ctx, S.gateX, RUN_Y, S.t);

  // Puddles lie on the track, under everything else.
  for (const ob of S.obstacles) if (ob.kind === 'puddle') drawPuddle(ctx, ob.x, RUN_Y - 18, S.t);
  for (const p of S.pickups) {
    if (p.kind === 'pie') drawPie(ctx, p.x, p.y, S.t);
    else drawCorn(ctx, p.x, p.y, S.t, p.kind === 'golden');
  }
  for (const ob of S.obstacles) {
    if (ob.kind === 'oven') drawOven(ctx, ob.x, RUN_Y, S.t);
    else if (ob.kind === 'hay') drawHayBale(ctx, ob.x, RUN_Y);
    else if (ob.kind === 'hurdle') drawHurdle(ctx, ob.x, RUN_Y);
    else if (ob.kind === 'knife') drawKnife(ctx, ob.x, ob.y, ob.spin);
  }

  const tk = S.turkey;
  const caught = S.mode === 'caught';
  const gapNow = caught ? 62 : S.gap;
  const farmerX = TURKEY_X - gapNow;
  const danger = Math.max(0, Math.min(1, (210 - gapNow) / 160));
  drawFarmer(ctx, farmerX, RUN_Y, {
    phase: S.farmerPhase,
    reach: caught ? 1 : danger * 0.8,
    grab: caught ? 1 : danger > 0.75 ? 0.5 : 0,
    shout: !caught && danger > 0.55 && Math.sin(S.t * 2.4) > 0.2,
  });

  // Gertie (flickers while invincible after a stumble).
  const flicker = tk.inv > 0 && Math.sin(S.t * 34) > 0.1;
  if (!flicker) {
    ctx.save();
    if (caught) ctx.translate(0, 3);
    drawTurkey(ctx, TURKEY_X, RUN_Y - tk.h, {
      phase: tk.runPhase,
      air: tk.h > 6 ? 1 : 0,
      duck: caught ? 0.55 : tk.duck,
      flap: tk.jumps === 2 && tk.h > 6 ? (0.5 + Math.sin(S.t * 26) * 0.5) : 0,
      blink: S.mode === 'escaped' ? Math.sin(S.t * 2) > -0.6 : (S.t % 3.7) < 0.11,
      panic: caught || danger > 0.45,
    });
    ctx.restore();
  }

  // In the caught pose the net comes down over her.
  if (caught) {
    ctx.save();
    ctx.translate(TURKEY_X + 2, RUN_Y - 40);
    ctx.rotate(0.16);
    ctx.strokeStyle = '#5d564c';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, 52, 42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(93,86,76,0.6)';
    ctx.lineWidth = 1.5;
    for (const dx of [-32, -12, 8, 28]) {
      ctx.beginPath();
      ctx.moveTo(dx, -38);
      ctx.lineTo(dx + 4, 38);
      ctx.stroke();
    }
    for (const dy of [-22, 0, 22]) {
      ctx.beginPath();
      ctx.moveTo(-50, dy);
      ctx.lineTo(50, dy - 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Speed streaks once she's really flying.
  if (S.mode === 'play' && S.speed > 520) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 5; i++) {
      const y = 120 + ((i * 83 + ((S.t * 700) % 240)) % 260);
      const x = W - ((S.t * 1500 + i * 310) % (W + 300)) + 150;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 54, y);
      ctx.stroke();
    }
  }

  drawParticles();
  drawPopups();
  ctx.restore();

  if (S.flash > 0) {
    ctx.fillStyle = `rgba(214,48,32,${S.flash * 0.5})`;
    ctx.fillRect(0, 0, W, H);
  }
}

// ------------------------------------------------------------ HUD
function drawHUD() {
  // Score + distance, top left.
  panel(16, 14, 218, 64);
  label('SCORE', 30, 33, 12.5, '#f7cf7d');
  label(String(S.score).padStart(6, '0'), 30, 58, 25);
  label(`${Math.min(ESCAPE_METERS, Math.floor(S.dist))} m`, 148, 58, 19, '#ffeec2');

  // Road to Freedom Woods, top centre.
  panel(322, 14, 316, 64);
  label('FREEDOM WOODS', 480, 31, 12.5, '#f7cf7d', 'center');
  const bx = 342;
  const bw = 276;
  const by = 56;
  ctx.fillStyle = 'rgba(255,246,224,0.25)';
  rr(ctx, bx, by - 6, bw, 12, 6);
  ctx.fill();
  const frac = Math.max(0, Math.min(1, S.dist / ESCAPE_METERS));
  ctx.fillStyle = '#8fca67';
  rr(ctx, bx, by - 6, Math.max(12, bw * frac), 12, 6);
  ctx.fill();
  ctx.fillStyle = '#fff6e0';
  ctx.beginPath();
  ctx.ellipse(bx + bw * frac, by, 7.5, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c03a30';
  ctx.fillRect(bx + bw - 3, by - 17, 3.4, 17);
  ctx.beginPath();
  ctx.moveTo(bx + bw + 0.4, by - 17);
  ctx.lineTo(bx + bw + 15, by - 12.4);
  ctx.lineTo(bx + bw + 0.4, by - 7.8);
  ctx.closePath();
  ctx.fill();

  // Hearts + corn, top right.
  panel(726, 14, 218, 64);
  for (let i = 0; i < 3; i++) drawHeart(752 + i * 30, 40, 1.25, i < S.hearts);
  drawCorn(ctx, 872, 38, S.t, false);
  label(`x ${S.corn}`, 892, 40, 19);
  label(sound.muted ? 'SOUND OFF (M)' : 'SOUND ON (M)', 830, 64, 10.5, 'rgba(255,246,224,0.7)', 'center');

  // Hank-o-meter, bottom left: how close the net is.
  panel(16, H - 58, 252, 44);
  label('HANK', 28, H - 36, 13, '#f7cf7d');
  const gx = 82;
  const gw = 168;
  ctx.fillStyle = 'rgba(255,246,224,0.25)';
  rr(ctx, gx, H - 43, gw, 14, 7);
  ctx.fill();
  const closeness = 1 - Math.max(0, Math.min(1, (S.gap - CATCH_GAP) / (430 - CATCH_GAP)));
  const grad = ctx.createLinearGradient(gx, 0, gx + gw, 0);
  grad.addColorStop(0, '#8fca67');
  grad.addColorStop(0.6, '#f2c230');
  grad.addColorStop(1, '#e2543e');
  ctx.fillStyle = grad;
  if (closeness > 0.02) {
    rr(ctx, gx, H - 43, Math.max(10, gw * closeness), 14, 7);
    ctx.fill();
  }
  if (S.gap < 118 && Math.sin(S.t * 7) > -0.25) {
    label("HE'S RIGHT BEHIND YOU!", 284, H - 36, 16.5, '#ff8a75');
  }
}

// ------------------------------------------------------------ screens
function drawTitle() {
  // Warm wash so the logo pops, while the chase plays on behind it.
  const wash = ctx.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, 'rgba(58,30,6,0.34)');
  wash.addColorStop(0.55, 'rgba(58,30,6,0.05)');
  wash.addColorStop(1, 'rgba(58,30,6,0.30)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);

  bigText('GOBBLE RUN', W / 2, 76, 84, '#ffd94d', '#7c2d12', 14);
  bigText("Gertie's Great Escape", W / 2, 138, 33, '#fff6e0', 'rgba(90,45,10,0.9)', 7);
  label('Thanksgiving is tomorrow. The oven is lit. The knife is sharp.', W / 2, 180, 17.5, '#fff6e0', 'center');
  label('Run, Gertie. Run.', W / 2, 204, 17.5, '#ffe98a', 'center');

  panel(W / 2 - 252, 222, 504, 112, 'rgba(43,26,10,0.62)');
  label('HOW TO PLAY', W / 2, 243, 14, '#f7cf7d', 'center');
  label('SPACE / CLICK — jump, again mid-air to flutter', W / 2, 268, 16.5, '#fff6e0', 'center');
  label('DOWN — duck the carving knives, dive from a jump', W / 2, 292, 16.5, '#fff6e0', 'center');
  label('Grab corn to stay ahead of Hank. Reach Freedom Woods at 2,200 m!', W / 2, 316, 16.5, '#fff6e0', 'center');

  if (S.shotStage || Math.sin(S.t * 3.2) > -0.35) {
    bigText('PRESS ENTER OR CLICK TO RUN', W / 2, 366, 25, '#ffffff', '#7c2d12', 8);
  }
  if (S.best > 0) label(`BEST SCORE  ${S.best}`, W / 2, 512, 16, '#ffeec2', 'center');
}

function statsPanel(title, titleColor, story, promptY) {
  ctx.fillStyle = 'rgba(40,18,4,0.45)';
  ctx.fillRect(0, 0, W, H);
  bigText(title, W / 2, 120, 76, titleColor, '#3c1c05', 13);
  label(story, W / 2, 176, 19, '#fff6e0', 'center');
  panel(W / 2 - 190, 208, 380, 148, 'rgba(43,26,10,0.66)');
  const rows = [
    ['DISTANCE', `${Math.floor(S.dist)} m`],
    ['CORN GOBBLED', `${S.corn}`],
    ['SCORE', `${S.score}`],
    ['BEST', `${S.best}`],
  ];
  rows.forEach(([k, v], i) => {
    label(k, W / 2 - 158, 240 + i * 32, 16, '#f7cf7d');
    label(v, W / 2 + 158, 240 + i * 32, 19, '#fff6e0', 'right');
  });
  if (S.shotStage || Math.sin(S.t * 3.2) > -0.35) {
    bigText('PRESS ENTER OR CLICK TO RUN AGAIN', W / 2, promptY, 23, '#ffffff', '#7c2d12', 8);
  }
}

function drawCaught() {
  drawScene();
  statsPanel(
    'CAUGHT!',
    '#ff7a5c',
    S.endWhy === 'stumble'
      ? 'Three stumbles — and Hank pounced. Dinner is served…'
      : "Hank's net finally found its turkey. Dinner is served…",
    482,
  );
}

function drawEscaped() {
  drawScene();
  // Golden glow of freedom.
  const glow = ctx.createRadialGradient(W / 2, 210, 40, W / 2, 210, 480);
  glow.addColorStop(0, 'rgba(255,220,110,0.30)');
  glow.addColorStop(1, 'rgba(255,220,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  statsPanel(
    'YOU ESCAPED!',
    '#b6ffb0',
    'Under the Freedom Woods arch and gone — no dinner table this year!',
    482,
  );
}

function drawPause() {
  drawScene();
  drawHUD();
  ctx.fillStyle = 'rgba(40,18,4,0.5)';
  ctx.fillRect(0, 0, W, H);
  bigText('PAUSED', W / 2, 240, 58, '#fff6e0', '#3c1c05', 11);
  label('Press P to keep running', W / 2, 296, 19, '#ffeec2', 'center');
}

// ------------------------------------------------------------ main loop
let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0.0005, (now - lastNow) / 1000));
  lastNow = now;
  S.t += dt;

  if (!S.frozen) {
    if (S.mode === 'play') {
      updatePlay(dt);
      updateFx(dt);
    } else if (S.mode === 'title') {
      S.scroll += 46 * dt;
      S.turkey.runPhase += dt * 6.4;
      S.farmerPhase += dt * 6.9;
      if (S.rand() < dt * 6) dust(TURKEY_X - 26, RUN_Y - 2, 1);
      updateFx(dt);
    } else if (S.mode === 'caught' || S.mode === 'escaped') {
      if (S.mode === 'escaped' && Math.random() < dt * 2.2) {
        confetti(TURKEY_X + 40 + Math.random() * 320, RUN_Y - 190 - Math.random() * 60, 7);
      }
      updateFx(dt);
    }
  }

  ctx.clearRect(0, 0, W, H);
  if (S.mode === 'title') {
    drawScene();
    drawTitle();
  } else if (S.mode === 'play') {
    drawScene();
    drawHUD();
  } else if (S.mode === 'pause') {
    drawPause();
  } else if (S.mode === 'caught') {
    drawCaught();
  } else if (S.mode === 'escaped') {
    drawEscaped();
  }

  if (S.shotStage) {
    S.shotFrames = (S.shotFrames || 0) + 1;
    if (S.shotFrames >= 3) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ screenshot staging
// ?shot=title|play|caught|escaped&seed=n stages a deterministic, lively scene using the
// game's own simulation and rendering, so the maker's screenshots are real renders.
function stageShot() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  if (!shot) return;
  // Screenshot framing: the canvas fills the whole capture, nothing else on the page.
  const style = document.createElement('style');
  style.textContent =
    'body{margin:0;padding:0;background:#000}' +
    'h1,p.hint{display:none}' +
    '#frame{padding:0;border-radius:0;box-shadow:none;background:none}' +
    'canvas{width:1280px;height:720px;border-radius:0}';
  document.head.appendChild(style);
  const seed = Number(q.get('seed') || 7) || 7;
  S.shotStage = true;
  S.frozen = true;

  if (shot === 'title') {
    reset(seed);
    S.mode = 'title';
    S.scroll = 420;
    S.t = 2.4;
    S.best = 3450;
  } else if (shot === 'play') {
    reset(seed);
    S.mode = 'play';
    // Run the real simulation for a few seconds with scripted inputs…
    const step = 1 / 60;
    for (let i = 0; i < 280; i++) {
      if (i === 62 || i === 214) pressJumpSilent();
      if (i === 150) S.turkey.ducking = true;
      if (i === 178) S.turkey.ducking = false;
      if (i === 236) pressJumpSilent();
      updatePlay(step);
      updateFx(step);
      S.t += step;
      if (S.mode !== 'play') break;
    }
    // …then guarantee a dramatic frame whatever the seed dealt: oven ahead, a knife
    // incoming, a corn arc to chase, Hank close enough to matter.
    S.mode = 'play';
    S.obstacles = [];
    S.pickups = [];
    S.obstacles.push({ kind: 'oven', x: 792, passed: false });
    S.obstacles.push({ kind: 'knife', x: 668, y: RUN_Y - 74, spin: 1.15, passed: false });
    for (let i = 0; i < 4; i++) {
      S.pickups.push({ kind: 'corn', x: 492 + i * 42, y: RUN_Y - 96 - Math.sin((i / 3) * Math.PI) * 40, taken: false });
    }
    S.dist = 640;
    S.scroll = 640 * PX_PER_METER;
    S.speed = 560;
    S.turkey.h = 58;
    S.turkey.vy = 130;
    S.turkey.jumps = 1;
    S.gap = 208;
    S.corn = 7;
    S.bonus = 125;
    S.hearts = 3;
    S.score = Math.floor(S.dist) + S.corn * 50 + S.bonus;
    popup(TURKEY_X + 30, RUN_Y - 168, 'CLOSE! +25', '#ffe98a');
    dust(TURKEY_X - 24, RUN_Y - 2, 5);
  } else if (shot === 'caught') {
    reset(seed);
    S.dist = 1187;
    S.corn = 9;
    S.bonus = 75;
    S.score = 1187 + 9 * 50 + 75;
    S.best = Math.max(S.best, S.score);
    S.hearts = 1;
    S.gap = CATCH_GAP;
    S.scroll = 2600;
    S.t = 5.2;
    S.mode = 'caught';
    S.endWhy = 'grabbed';
    S.endAt = 0;
    feathers(TURKEY_X + 4, RUN_Y - 66, 10);
  } else if (shot === 'escaped') {
    reset(seed);
    S.dist = ESCAPE_METERS;
    S.corn = 23;
    S.bonus = 150;
    S.score = ESCAPE_METERS + 23 * 50 + 150;
    S.best = S.score;
    S.hearts = 2;
    S.gap = 415;
    S.scroll = 9200;
    S.gateX = TURKEY_X + 430;
    S.t = 5.6;
    S.mode = 'escaped';
    S.endAt = 0;
    confetti(TURKEY_X + 30, RUN_Y - 96, 22);
    confetti(TURKEY_X + 160, RUN_Y - 64, 16);
  }
}

// Jump without sound, for the staged simulation.
function pressJumpSilent() {
  const tk = S.turkey;
  if (tk.h === 0 || tk.coyote > 0) {
    tk.vy = 905;
    tk.h = 0.01;
    tk.jumps = 1;
    tk.coyote = 0;
  } else if (tk.jumps < 2) {
    tk.vy = 780;
    tk.jumps = 2;
  }
}

stageShot();
canvas.focus();
requestAnimationFrame(frame);
