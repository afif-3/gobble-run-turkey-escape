// art.js — every picture in Gobble Run is drawn here with canvas paths: no image files, no
// sprites, nothing borrowed. Warm autumn-morning palette, layered parallax scenery, and two
// hand-built characters (Gertie the turkey, Farmer Hank) animated from code.

export const W = 960;
export const H = 540;
export const GROUND_Y = 452;

export function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

// ---------------------------------------------------------------- scenery

export function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#7ec8e3');
  sky.addColorStop(0.45, '#bfe6ef');
  sky.addColorStop(0.78, '#fdeec9');
  sky.addColorStop(1, '#ffe9bd');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y + 4);

  // Sun with a soft halo, upper right.
  const sunX = 806;
  const sunY = 84;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 120);
  halo.addColorStop(0, 'rgba(255,236,160,0.85)');
  halo.addColorStop(1, 'rgba(255,236,160,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 130, sunY - 130, 260, 260);
  ctx.fillStyle = '#ffd94d';
  ellipse(ctx, sunX, sunY, 34, 34);
  ctx.fill();
  ctx.fillStyle = '#ffe98a';
  ellipse(ctx, sunX, sunY, 26, 26);
  ctx.fill();

  // Drifting clouds: puffy clusters at two depths.
  drawCloud(ctx, ((t * 6) % (W + 260)) - 130, 62, 1.0);
  drawCloud(ctx, ((t * 9 + 420) % (W + 300)) - 150, 118, 0.7);
  drawCloud(ctx, ((t * 4 + 760) % (W + 240)) - 120, 40, 0.55);
}

function drawCloud(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ellipse(ctx, 0, 0, 46, 20);
  ctx.fill();
  ellipse(ctx, -30, 6, 30, 14);
  ctx.fill();
  ellipse(ctx, 32, 7, 34, 15);
  ctx.fill();
  ellipse(ctx, 4, -12, 28, 16);
  ctx.fill();
  ctx.restore();
}

// Far ridge: rolling hills and the dark tree line of Freedom Woods on the horizon.
export function drawHills(ctx, scroll) {
  ctx.fillStyle = '#9ccb6b';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= W; x += 16) {
    const y = GROUND_Y - 118 + Math.sin((x + scroll * 0.15) * 0.006) * 22 + Math.sin((x + scroll * 0.15) * 0.017) * 9;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Tree blobs along the ridge.
  ctx.fillStyle = '#6fae4e';
  const off = -(scroll * 0.15) % 170;
  for (let x = off - 60; x < W + 80; x += 170) {
    const baseY = GROUND_Y - 108 + Math.sin((x + scroll * 0.15) * 0.006) * 22;
    ellipse(ctx, x, baseY, 34, 26);
    ctx.fill();
    ellipse(ctx, x + 30, baseY + 6, 26, 19);
    ctx.fill();
    ctx.fillStyle = '#8bc34a';
    ellipse(ctx, x - 6, baseY - 8, 20, 14);
    ctx.fill();
    ctx.fillStyle = '#6fae4e';
  }
}

// Middle layer: the farm itself — red barn, silo, a turning windmill, round haystacks.
export function drawFarmLayer(ctx, scroll) {
  const period = 1240;
  const off = -(scroll * 0.4) % period;
  for (let base = off - period; base < W + period; base += period) {
    drawBarn(ctx, base + 90, GROUND_Y - 96);
    drawWindmill(ctx, base + 560, GROUND_Y - 100, scroll * 0.002);
    drawHaystack(ctx, base + 880, GROUND_Y - 40);
    drawHaystack(ctx, base + 950, GROUND_Y - 34);
  }
}

function drawBarn(ctx, x, baseY) {
  ctx.save();
  ctx.translate(x, baseY);
  // Silo behind the barn.
  ctx.fillStyle = '#c8ccd2';
  rr(ctx, 118, -108, 40, 108, 6);
  ctx.fill();
  ctx.fillStyle = '#9aa0a8';
  ctx.beginPath();
  ctx.ellipse(138, -108, 20, 9, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(130, -104, 6, 100);
  // Barn body and gambrel roof.
  ctx.fillStyle = '#b3402f';
  ctx.fillRect(-78, -74, 156, 74);
  ctx.fillStyle = '#93321f';
  ctx.beginPath();
  ctx.moveTo(-90, -74);
  ctx.lineTo(-52, -104);
  ctx.lineTo(52, -104);
  ctx.lineTo(90, -74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7c2818';
  ctx.fillRect(-56, -108, 112, 7);
  // Door with white cross braces, and a hayloft window.
  ctx.fillStyle = '#8f2d1e';
  ctx.fillRect(-26, -46, 52, 46);
  ctx.strokeStyle = '#f3e9d2';
  ctx.lineWidth = 4;
  ctx.strokeRect(-26, -46, 52, 46);
  ctx.beginPath();
  ctx.moveTo(-26, -46);
  ctx.lineTo(26, 0);
  ctx.moveTo(26, -46);
  ctx.lineTo(-26, 0);
  ctx.stroke();
  ctx.fillStyle = '#f7d774';
  ctx.fillRect(-11, -96, 22, 18);
  ctx.strokeStyle = '#f3e9d2';
  ctx.lineWidth = 3;
  ctx.strokeRect(-11, -96, 22, 18);
  ctx.restore();
}

function drawWindmill(ctx, x, baseY, angle) {
  ctx.save();
  ctx.translate(x, baseY);
  ctx.strokeStyle = '#7d7468';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.lineTo(0, -118);
  ctx.lineTo(16, 0);
  ctx.moveTo(-9, -52);
  ctx.lineTo(9, -52);
  ctx.stroke();
  // Four blades turning slowly.
  ctx.save();
  ctx.translate(0, -118);
  ctx.rotate(angle);
  ctx.fillStyle = '#d8d2c4';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(7, -12);
    ctx.lineTo(5, -44);
    ctx.lineTo(-5, -44);
    ctx.lineTo(-7, -12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#5d564c';
  ellipse(ctx, 0, -118, 6, 6);
  ctx.fill();
  ctx.restore();
}

function drawHaystack(ctx, x, baseY) {
  ctx.fillStyle = '#e3b94e';
  ctx.beginPath();
  ctx.ellipse(x, baseY, 34, 30, 0, Math.PI, 0);
  ctx.fill();
  ctx.strokeStyle = '#c79a35';
  ctx.lineWidth = 3;
  for (const dy of [-10, -20]) {
    ctx.beginPath();
    ctx.ellipse(x, baseY, 30, 26 + dy * 0.4, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
}

// Near layer: split-rail fence and corn stalks whipping past.
export function drawFenceLayer(ctx, scroll, groundY) {
  const spacing = 118;
  const off = -(scroll * 0.75) % spacing;
  ctx.fillStyle = '#a9805a';
  for (let x = off - spacing; x < W + spacing; x += spacing) {
    ctx.fillRect(x, groundY - 118, 9, 52);
  }
  ctx.fillRect(0, groundY - 108, W, 7);
  ctx.fillRect(0, groundY - 84, W, 7);
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.fillRect(0, groundY - 66, W, 4);
}

export function drawCornRow(ctx, scroll, groundY) {
  const spacing = 86;
  const off = -(scroll) % spacing;
  for (let x = off - spacing; x < W + spacing; x += spacing) {
    const sway = Math.sin(scroll * 0.01 + x * 0.7) * 2;
    ctx.strokeStyle = '#5d9b3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, groundY + 6);
    ctx.quadraticCurveTo(x + sway, groundY - 40, x + sway * 1.6, groundY - 74);
    ctx.stroke();
    ctx.fillStyle = '#79b34a';
    ellipse(ctx, x - 8, groundY - 34, 12, 5);
    ctx.fill();
    ellipse(ctx, x + 9, groundY - 52, 12, 5);
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    ellipse(ctx, x + sway * 1.4, groundY - 60, 6, 11);
    ctx.fill();
  }
}

export function drawGround(ctx, scroll) {
  // Grass strip then the dirt track Gertie runs on.
  ctx.fillStyle = '#77b255';
  ctx.fillRect(0, GROUND_Y - 66, W, 20);
  ctx.fillStyle = '#8fca67';
  ctx.fillRect(0, GROUND_Y - 66, W, 6);
  const dirt = ctx.createLinearGradient(0, GROUND_Y - 46, 0, H);
  dirt.addColorStop(0, '#c99a5e');
  dirt.addColorStop(1, '#a87c44');
  ctx.fillStyle = dirt;
  ctx.fillRect(0, GROUND_Y - 46, W, H - GROUND_Y + 46);

  // Pebbles and scuffs scrolling with the world.
  ctx.fillStyle = 'rgba(90,60,25,0.35)';
  const spacing = 74;
  const off = -(scroll) % spacing;
  for (let x = off - spacing; x < W + spacing; x += spacing) {
    ellipse(ctx, x + 18, GROUND_Y + 34, 9, 3);
    ctx.fill();
    ellipse(ctx, x + 48, GROUND_Y + 62, 6, 2.4);
    ctx.fill();
  }
  // Grass tufts on the near edge.
  ctx.strokeStyle = '#5d9b3a';
  ctx.lineWidth = 3;
  const tuftOff = -(scroll * 1.0) % 130;
  for (let x = tuftOff - 130; x < W + 130; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, H - 8);
    ctx.lineTo(x - 5, H - 24);
    ctx.moveTo(x + 6, H - 8);
    ctx.lineTo(x + 8, H - 28);
    ctx.moveTo(x + 12, H - 8);
    ctx.lineTo(x + 18, H - 22);
    ctx.stroke();
  }
}

// ---------------------------------------------------------------- characters

// Gertie the turkey. Origin: ground point under her body. opts:
//   phase — run cycle clock; air — 0 on ground, 1 fully airborne pose; duck — 0..1 crouch;
//   flap — wing flap amount 0..1; blink — eyes closed; panic — wide eye, open beak.
export function drawTurkey(ctx, x, y, o = {}) {
  const phase = o.phase ?? 0;
  const air = o.air ?? 0;
  const duck = o.duck ?? 0;
  const flap = o.flap ?? 0;
  const bob = Math.sin(phase * 2) * (1 - air) * 2.2;
  const bodyY = y - 34 - duck * 12 + bob;
  const stretch = 1 + duck * 0.12;

  ctx.save();
  ctx.translate(x, 0);

  // Legs: scissoring run cycle on the ground, tucked trail in the air.
  ctx.strokeStyle = '#e8862e';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const legSwing = Math.sin(phase) * 15 * (1 - air);
  for (const s of [1, -1]) {
    const lx = s * legSwing * 0.6 - 2;
    const ly = air > 0.3 ? y - 12 : y - 2;
    ctx.beginPath();
    ctx.moveTo(s * 4 - 4, bodyY + 16);
    ctx.lineTo(lx, ly - 8);
    ctx.lineTo(lx + (air > 0.3 ? -8 : 5), ly);
    ctx.stroke();
  }

  // Tail fan: five autumn feathers fanned behind her, always glorious.
  const fanCols = ['#a34d24', '#c96a2c', '#e39a3b', '#c96a2c', '#a34d24'];
  ctx.save();
  ctx.translate(-26, bodyY - 2);
  ctx.rotate(-0.12 - duck * 0.2 + Math.sin(phase) * 0.03);
  for (let i = 0; i < 5; i++) {
    const a = -0.95 + i * 0.42;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = fanCols[i];
    ctx.beginPath();
    ctx.ellipse(-24, 0, 26, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3d9a4';
    ctx.beginPath();
    ctx.ellipse(-42, 0, 7, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Plump body.
  const bodyGrad = ctx.createLinearGradient(0, bodyY - 26, 0, bodyY + 24);
  bodyGrad.addColorStop(0, '#a06a38');
  bodyGrad.addColorStop(1, '#7c4f26');
  ctx.fillStyle = bodyGrad;
  ctx.save();
  ctx.translate(0, bodyY);
  ctx.scale(stretch, 1 - duck * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, 0, 33, 25, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // Breast shading.
  ctx.fillStyle = 'rgba(255,230,180,0.35)';
  ctx.beginPath();
  ctx.ellipse(13, 6, 15, 13, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Wing: layered feathers, flaps hard when airborne.
  const wingA = -0.25 - flap * 0.85 + Math.sin(phase * 2) * 0.06;
  ctx.save();
  ctx.translate(-4, bodyY - 4);
  ctx.rotate(wingA);
  ctx.fillStyle = '#8a5a2e';
  ctx.beginPath();
  ctx.ellipse(-8, 6, 20, 11, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6f4520';
  ctx.beginPath();
  ctx.ellipse(-13, 9, 13, 7, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck and head, stretched forward when ducking.
  const headX = 30 + duck * 10;
  const headY = bodyY - 24 + duck * 20;
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(20, bodyY - 10);
  ctx.quadraticCurveTo(28, bodyY - 18, headX, headY + 4);
  ctx.stroke();
  ctx.fillStyle = '#9c6a36';
  ellipse(ctx, headX + 4, headY, 13.5, 12);
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f2a52e';
  ctx.beginPath();
  ctx.moveTo(headX + 14, headY - 3);
  ctx.lineTo(headX + 30, headY + 1.5);
  ctx.lineTo(headX + 14, headY + 6);
  ctx.closePath();
  ctx.fill();
  if (o.panic) {
    ctx.fillStyle = '#e2543e';
    ellipse(ctx, headX + 26, headY + 4, 3.4, 3.4);
    ctx.fill();
  }
  // Snood: the famous red wobble over the beak.
  ctx.fillStyle = '#d93a2b';
  ctx.beginPath();
  ctx.ellipse(headX + 13, headY + 6, 4.4, 8.5, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Wattle under the chin.
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY + 11, 5.4, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye: white, pupil, shine — or a squeezed-shut happy arc when blinking.
  if (o.blink) {
    ctx.strokeStyle = '#2d1c0e';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(headX + 7, headY - 3, 4.4, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, headX + 7, headY - 3, 5.2, 5.6);
    ctx.fill();
    ctx.fillStyle = '#2d1c0e';
    ellipse(ctx, headX + 8.6, headY - 3, o.panic ? 3.2 : 2.6, o.panic ? 3.6 : 3);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, headX + 9.6, headY - 4.6, 1.2, 1.2);
    ctx.fill();
  }
  ctx.restore();
}

// Farmer Hank. Origin: ground point under his boots. He runs leaning forward, arms pumping,
// a carving fork in one fist and a big net in the other. opts: phase, reach (0..1 lunge),
// grab (0..1 net closing in), shout (open mouth).
export function drawFarmer(ctx, x, y, o = {}) {
  const phase = o.phase ?? 0;
  const reach = o.reach ?? 0;
  const bob = Math.abs(Math.sin(phase)) * 4;
  const hipY = y - 62 - bob;
  ctx.save();
  ctx.translate(x, 0);

  // Legs in blue overalls, boots kicking up dust.
  ctx.lineCap = 'round';
  for (const s of [1, -1]) {
    const swing = Math.sin(phase + (s > 0 ? 0 : Math.PI)) * 20;
    ctx.strokeStyle = '#33549c';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(s * 5, hipY);
    ctx.lineTo(s * 5 + swing * 0.6, y - 26 - Math.max(0, swing) * 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#4a3220';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(s * 5 + swing * 0.6, y - 26 - Math.max(0, swing) * 0.3);
    ctx.lineTo(s * 5 + swing * 0.6 + 10, y - 20 - Math.max(0, swing) * 0.3);
    ctx.stroke();
  }

  // Torso: red plaid shirt leaning into the chase.
  ctx.save();
  ctx.translate(2, hipY);
  ctx.rotate(0.16);
  ctx.fillStyle = '#c03a30';
  rr(ctx, -17, -44, 36, 48, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  for (const px of [-8, 4]) {
    ctx.beginPath();
    ctx.moveTo(px, -44);
    ctx.lineTo(px, 4);
    ctx.stroke();
  }
  for (const py of [-30, -14]) {
    ctx.beginPath();
    ctx.moveTo(-17, py);
    ctx.lineTo(19, py);
    ctx.stroke();
  }
  // Overall bib and straps.
  ctx.fillStyle = '#33549c';
  ctx.fillRect(-11, -20, 24, 24);
  ctx.fillRect(-13, -44, 6, 26);
  ctx.fillRect(9, -44, 6, 26);
  ctx.fillStyle = '#f2c230';
  ellipse(ctx, -10, -18, 2.6, 2.6);
  ctx.fill();
  ellipse(ctx, 12, -18, 2.6, 2.6);
  ctx.fill();
  ctx.restore();

  const shoulderY = hipY - 40;

  // Back arm pumping.
  const backSwing = Math.sin(phase + Math.PI) * 14;
  ctx.strokeStyle = '#c03a30';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(-8, shoulderY);
  ctx.lineTo(-20 - backSwing * 0.4, shoulderY + 26);
  ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ellipse(ctx, -22 - backSwing * 0.4, shoulderY + 30, 6, 6);
  ctx.fill();

  // Head: sunburnt face, big nose, straw hat, determined grin or shout.
  const headX = 12;
  const headY = shoulderY - 16;
  ctx.fillStyle = '#e8b08a';
  ellipse(ctx, headX, headY, 14.5, 15.5);
  ctx.fill();
  ellipse(ctx, headX + 14, headY + 3, 5, 4); // nose
  ctx.fill();
  ctx.fillStyle = '#8a5a2e'; // bushy brows + moustache
  ctx.fillRect(headX - 2, headY - 7, 9, 3.4);
  ctx.fillRect(headX + 6, headY + 7.4, 11, 4.4);
  ctx.fillStyle = '#2d1c0e';
  ellipse(ctx, headX + 3, headY - 2, 2.1, 2.6);
  ctx.fill();
  if (o.shout) {
    ctx.fillStyle = '#7c2418';
    ellipse(ctx, headX + 8, headY + 13, 4.6, 5.6);
    ctx.fill();
  }
  // Straw hat with a wide brim.
  ctx.fillStyle = '#eec95e';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 11, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 1, headY - 16, 12.5, 8, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c03a30';
  ctx.fillRect(headX - 12, headY - 13.4, 23, 3.6);

  // Front arm reaching with the carving fork; reach lunges it toward Gertie.
  const reachX = 26 + reach * 34;
  const handX = reachX + 16;
  const handY = shoulderY + 8 - reach * 6;
  ctx.strokeStyle = '#c03a30';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(10, shoulderY);
  ctx.quadraticCurveTo(reachX, shoulderY + 16, handX, handY);
  ctx.stroke();
  ctx.fillStyle = '#e8b08a';
  ellipse(ctx, handX, handY, 6.4, 6.4);
  ctx.fill();
  // The fork: wooden handle, two steel prongs.
  ctx.save();
  ctx.translate(handX, handY);
  ctx.rotate(-0.35 - reach * 0.2);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(2, -2.6, 15, 5.2);
  ctx.strokeStyle = '#cfd6dd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(17, -4);
  ctx.lineTo(33, -5);
  ctx.moveTo(17, 0);
  ctx.lineTo(34, 0);
  ctx.moveTo(17, 4);
  ctx.lineTo(33, 5);
  ctx.stroke();
  ctx.restore();

  // The net, hoisted behind his shoulder, hoop + mesh.
  ctx.save();
  ctx.translate(-16, shoulderY - 6);
  ctx.rotate(-0.5 + Math.sin(phase) * 0.07 - (o.grab ?? 0) * 0.55);
  ctx.strokeStyle = '#8a5a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-12, -44);
  ctx.stroke();
  ctx.translate(-14, -58);
  ctx.strokeStyle = '#5d564c';
  ctx.lineWidth = 3.4;
  ellipse(ctx, 0, 0, 27, 21);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(93,86,76,0.55)';
  ctx.lineWidth = 1.4;
  for (const dx of [-16, -6, 5, 15]) {
    ctx.beginPath();
    ctx.moveTo(dx, -19);
    ctx.lineTo(dx - 3, 19);
    ctx.stroke();
  }
  for (const dy of [-11, 0, 11]) {
    ctx.beginPath();
    ctx.moveTo(-25, dy);
    ctx.lineTo(25, dy - 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();
}

// ---------------------------------------------------------------- props
// All props take (ctx, x, groundY, ...) with x = center, groundY = track surface line.

// A hulking steel oven, door aglow — jump it or lose a feather. Smoke puffs from its stack.
export function drawOven(ctx, x, groundY, t) {
  const w = 74;
  const h = 86;
  const top = groundY - h;
  ctx.save();
  ctx.translate(x, groundY);
  // Little claw feet.
  ctx.fillStyle = '#3c4148';
  ctx.fillRect(-w / 2 + 4, -8, 12, 8);
  ctx.fillRect(w / 2 - 16, -8, 12, 8);
  // Body with a brushed-steel gradient and rivets.
  const steel = ctx.createLinearGradient(0, -h, 0, 0);
  steel.addColorStop(0, '#9aa3ad');
  steel.addColorStop(0.5, '#767f89');
  steel.addColorStop(1, '#565e66');
  ctx.fillStyle = steel;
  rr(ctx, -w / 2, -h, w, h, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(-w / 2 + 5, -h + 5, w - 10, 5);
  ctx.fillStyle = '#3c4148';
  for (const [rx, ry] of [[-w / 2 + 9, -h + 12], [w / 2 - 9, -h + 12], [-w / 2 + 9, -13], [w / 2 - 9, -13]]) {
    ellipse(ctx, rx, ry, 2.4, 2.4);
    ctx.fill();
  }
  // Chimney with wobbling smoke.
  ctx.fillStyle = '#565e66';
  ctx.fillRect(w / 2 - 20, -h - 18, 13, 20);
  ctx.fillStyle = 'rgba(240,240,240,0.75)';
  for (let i = 0; i < 3; i++) {
    const p = (t * 0.5 + i / 3) % 1;
    ellipse(ctx, w / 2 - 13 + Math.sin(p * 6 + i) * 5, -h - 24 - p * 34, 5 + p * 8, 4 + p * 6);
    ctx.fill();
  }
  // The door: dark glass lit from inside by a flickering fire.
  const flick = 0.82 + Math.sin(t * 11) * 0.1 + Math.sin(t * 23.7) * 0.08;
  const fire = ctx.createRadialGradient(0, -34, 4, 0, -34, 34);
  fire.addColorStop(0, `rgba(255,214,90,${flick})`);
  fire.addColorStop(0.55, `rgba(255,120,40,${0.85 * flick})`);
  fire.addColorStop(1, 'rgba(120,30,10,0.9)');
  ctx.fillStyle = '#22262b';
  rr(ctx, -24, -62, 48, 52, 7);
  ctx.fill();
  ctx.fillStyle = fire;
  rr(ctx, -19, -57, 38, 42, 5);
  ctx.fill();
  // A roast silhouette taunting from inside the glass.
  ctx.fillStyle = 'rgba(90,35,10,0.85)';
  ellipse(ctx, 0, -32, 12, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,35,10,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, -36);
  ctx.lineTo(16, -42);
  ctx.stroke();
  ellipse(ctx, 17, -43, 3, 3);
  ctx.fill();
  // Handle + temperature dial.
  ctx.strokeStyle = '#2f343a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-22, -68);
  ctx.lineTo(22, -68);
  ctx.stroke();
  ctx.fillStyle = '#f3e9d2';
  ellipse(ctx, -26, -76, 6, 6);
  ctx.fill();
  ctx.strokeStyle = '#c03a30';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-26, -76);
  ctx.lineTo(-23, -80);
  ctx.stroke();
  ctx.restore();
}

// A thrown carving knife, spinning through the air at head height — duck!
export function drawKnife(ctx, x, y, spin) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  // Blade.
  const blade = ctx.createLinearGradient(0, -7, 0, 7);
  blade.addColorStop(0, '#eef3f7');
  blade.addColorStop(0.5, '#b9c4cd');
  blade.addColorStop(1, '#8d99a3');
  ctx.fillStyle = blade;
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.lineTo(14, -6);
  ctx.quadraticCurveTo(30, -4, 34, 2);
  ctx.quadraticCurveTo(20, 6, 8, 6);
  ctx.lineTo(-26, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(-22, -4, 34, 2.4);
  // Dark wooden handle with brass rivets.
  ctx.fillStyle = '#5a3a1e';
  rr(ctx, -44, -5.4, 19, 10.8, 5);
  ctx.fill();
  ctx.fillStyle = '#f2c230';
  ellipse(ctx, -38, 0, 1.9, 1.9);
  ctx.fill();
  ellipse(ctx, -30, 0, 1.9, 1.9);
  ctx.fill();
  ctx.restore();
}

// A round hay bale: cozy, golden, and very much in the way.
export function drawHayBale(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY - 26);
  const g = ctx.createRadialGradient(-8, -8, 6, 0, 0, 30);
  g.addColorStop(0, '#f6d678');
  g.addColorStop(1, '#d9a83e');
  ctx.fillStyle = g;
  ellipse(ctx, 0, 0, 30, 26);
  ctx.fill();
  ctx.strokeStyle = '#b9872e';
  ctx.lineWidth = 2.6;
  for (const r of [20, 12.5, 6]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.86, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#a87c2a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-30, -6);
  ctx.lineTo(30, -6);
  ctx.moveTo(-30, 8);
  ctx.lineTo(30, 8);
  ctx.stroke();
  ctx.restore();
}

// A wooden farm hurdle to hop.
export function drawHurdle(ctx, x, groundY) {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = '#9a6b3f';
  ctx.fillRect(-30, -46, 7, 46);
  ctx.fillRect(23, -46, 7, 46);
  ctx.fillStyle = '#b07f4a';
  ctx.fillRect(-34, -48, 68, 9);
  ctx.fillRect(-34, -28, 68, 8);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.fillRect(-34, -41, 68, 3);
  // A warning stripe of harvest ribbon.
  ctx.fillStyle = '#c03a30';
  ctx.fillRect(-34, -48, 12, 9);
  ctx.fillRect(-6, -48, 12, 9);
  ctx.fillRect(22, -48, 12, 9);
  ctx.restore();
}

// A mud puddle: splashy, sticky, slows Gertie and lets Hank gain.
export function drawPuddle(ctx, x, groundY, t) {
  ctx.save();
  ctx.translate(x, groundY + 16);
  ctx.fillStyle = '#6d4a26';
  ellipse(ctx, 0, 0, 56, 11);
  ctx.fill();
  ctx.fillStyle = '#86602f';
  ellipse(ctx, -8, -2, 42, 8);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ellipse(ctx, -18, -3.4, 16, 3);
  ctx.fill();
  const p = (t * 0.8) % 1;
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(14, -1, 4 + p * 9, (4 + p * 9) * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// A fat ear of sweet corn on a little stalk tuft — Gertie's rocket fuel.
export function drawCorn(ctx, x, y, t, golden = false) {
  const bobY = y + Math.sin(t * 3 + x * 0.05) * 4;
  ctx.save();
  ctx.translate(x, bobY);
  // Sparkle halo for the golden ear.
  if (golden) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    glow.addColorStop(0, 'rgba(255,220,90,0.55)');
    glow.addColorStop(1, 'rgba(255,220,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-30, -30, 60, 60);
  }
  ctx.rotate(Math.sin(t * 2.2 + x) * 0.1);
  // Husks.
  ctx.fillStyle = golden ? '#7fae3e' : '#69a845';
  ctx.beginPath();
  ctx.ellipse(-8, 12, 6, 13, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(8, 12, 6, 13, 0.5, 0, Math.PI * 2);
  ctx.fill();
  // Cob.
  const cob = ctx.createLinearGradient(-9, 0, 9, 0);
  if (golden) {
    cob.addColorStop(0, '#ffdf5e');
    cob.addColorStop(0.5, '#ffd21f');
    cob.addColorStop(1, '#f0a90c');
  } else {
    cob.addColorStop(0, '#ffd94d');
    cob.addColorStop(0.5, '#f7bd1d');
    cob.addColorStop(1, '#e09c0a');
  }
  ctx.fillStyle = cob;
  rr(ctx, -9, -18, 18, 34, 8);
  ctx.fill();
  // Kernel grid.
  ctx.fillStyle = 'rgba(160,100,0,0.35)';
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      ctx.fillRect(-6.4 + col * 6.4, -13 + row * 8.4, 1.6, 5.4);
    }
  }
  ctx.restore();
}

// A slice of pumpkin pie: rare, restores a heart. Whipped-cream dollop included.
export function drawPie(ctx, x, y, t) {
  const bobY = y + Math.sin(t * 2.6 + x * 0.04) * 4;
  ctx.save();
  ctx.translate(x, bobY);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
  glow.addColorStop(0, 'rgba(255,180,90,0.5)');
  glow.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-32, -32, 64, 64);
  // Slice: spiced orange wedge on a golden crust, seen from the side.
  ctx.fillStyle = '#d98a3d';
  ctx.beginPath();
  ctx.moveTo(-22, 8);
  ctx.lineTo(22, 8);
  ctx.lineTo(0, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b85c14';
  ctx.beginPath();
  ctx.moveTo(-22, 8);
  ctx.lineTo(22, 8);
  ctx.lineTo(16, 1);
  ctx.lineTo(-16, 1);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8a4a1f';
  ctx.fillRect(-23, 8, 46, 5);
  // Cream dollop.
  ctx.fillStyle = '#fff6e8';
  ellipse(ctx, 0, -12, 8, 6);
  ctx.fill();
  ellipse(ctx, 0, -17, 4.6, 4);
  ctx.fill();
  ctx.restore();
}

// The Freedom Woods gate: two old oaks and a garland arch — run under it to win.
export function drawGate(ctx, x, groundY, t) {
  ctx.save();
  ctx.translate(x, groundY);
  for (const s of [-1, 1]) {
    // Trunk.
    ctx.fillStyle = '#6d4a26';
    ctx.beginPath();
    ctx.moveTo(s * 118 - 13, 0);
    ctx.quadraticCurveTo(s * 118 - 6, -90, s * 108, -168);
    ctx.lineTo(s * 128, -168);
    ctx.quadraticCurveTo(s * 130, -90, s * 118 + 13, 0);
    ctx.closePath();
    ctx.fill();
    // Canopy: deep green with autumn flecks.
    ctx.fillStyle = '#3f7a2e';
    ellipse(ctx, s * 116, -196, 62, 44);
    ctx.fill();
    ctx.fillStyle = '#4c8a37';
    ellipse(ctx, s * 96, -214, 40, 30);
    ctx.fill();
    ctx.fillStyle = '#e39a3b';
    ellipse(ctx, s * 128, -182, 13, 9);
    ctx.fill();
    ctx.fillStyle = '#c9542c';
    ellipse(ctx, s * 100, -226, 10, 7);
    ctx.fill();
  }
  // Garland arch between the oaks.
  ctx.strokeStyle = '#3f7a2e';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-108, -168);
  ctx.quadraticCurveTo(0, -238 - Math.sin(t * 1.4) * 3, 108, -168);
  ctx.stroke();
  const leafCols = ['#e39a3b', '#c9542c', '#f2c230', '#79b34a'];
  for (let i = 0; i <= 10; i++) {
    const p = i / 10;
    const lx = -108 + p * 216;
    const ly = -168 - Math.sin(p * Math.PI) * 62 + Math.sin(t * 2 + i) * 2;
    ctx.fillStyle = leafCols[i % leafCols.length];
    ellipse(ctx, lx, ly, 8, 5.4);
    ctx.fill();
  }
  // Hanging sign.
  ctx.fillStyle = '#8a5a2e';
  rr(ctx, -72, -196, 144, 34, 6);
  ctx.fill();
  ctx.strokeStyle = '#5d3c1c';
  ctx.lineWidth = 3;
  rr(ctx, -72, -196, 144, 34, 6);
  ctx.stroke();
  ctx.fillStyle = '#ffeec2';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FREEDOM WOODS', 0, -178);
  ctx.restore();
}
