// Gobble Dash art: every character and prop is drawn here with canvas paths —
// no image files. One function per thing, all in the same chunky autumn style.
// Ground-based drawings take (x, groundY) and draw upward from the dirt.

function ellipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function poly(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

// The hero. box is the turkey's collision box; phase drives the leg cycle.
export function drawTurkey(ctx, box, { phase = 0, ducking = false, airborne = false, flash = false } = {}) {
  const cx = box.x + box.w / 2;
  const feet = box.y + box.h;
  const bodyY = feet - (ducking ? 26 : 40);
  const runA = airborne ? 0.5 : Math.sin(phase * 2) * 0.55;

  ctx.save();
  if (flash) ctx.globalAlpha = 0.45;

  // Legs: two orange sticks scissoring as it runs.
  ctx.strokeStyle = '#e07b28';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const swing = Math.sin(phase * 2 + (side > 0 ? Math.PI : 0)) * (airborne ? 6 : 15);
    ctx.beginPath();
    ctx.moveTo(cx + side * 8, bodyY + 16);
    ctx.lineTo(cx + side * 8 + swing, feet - 2);
    ctx.stroke();
  }

  // Tail fan: five feathers spread behind.
  const tailX = cx - 30;
  for (let i = -2; i <= 2; i += 1) {
    const angle = i * 0.32 - 0.25;
    const len = ducking ? 34 : 44;
    const fx = tailX + Math.sin(angle) * 8 - Math.cos(angle) * len * 0.4;
    const fy = bodyY - 8 + Math.sin(angle) * len * 0.55 - 8;
    ctx.save();
    ctx.translate(tailX, bodyY - 4);
    ctx.rotate(angle - 0.5);
    ellipse(ctx, -len / 2, 0, len / 2, 9, i % 2 ? '#8a5a2b' : '#a06a35');
    ellipse(ctx, -len + 8, 0, 7, 5, '#e07b28');
    ctx.restore();
    void fx;
    void fy;
  }

  // Body and wing.
  ellipse(ctx, cx, bodyY, ducking ? 40 : 36, ducking ? 22 : 27, '#9c6b33');
  ellipse(ctx, cx - 2, bodyY + 3, 30, 21, '#b07c3e');
  ellipse(ctx, cx + 2, bodyY + 2, 17, 12, '#7d5326');

  // Neck and head, stretched forward when ducking.
  const headX = cx + (ducking ? 38 : 27);
  const headY = bodyY - (ducking ? 6 : 24);
  ctx.strokeStyle = '#9c6b33';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(cx + 18, bodyY - 8);
  ctx.lineTo(headX - 4, headY + 6);
  ctx.stroke();
  ellipse(ctx, headX, headY, 13, 12, '#a8743a');
  // Beak, wattle and a determined eye.
  poly(ctx, [[headX + 10, headY - 3], [headX + 24, headY + 1], [headX + 10, headY + 5]], '#f2b234');
  ellipse(ctx, headX + 6, headY + 9, 4, 7, '#b3392c');
  ellipse(ctx, headX + 4, headY - 3, 3.4, 3.4, '#1d1005');
  void runA;
  ctx.restore();
}

// The chaser. x is his centre; he pumps his arms and waves a carving fork.
export function drawFarmer(ctx, x, groundY, { phase = 0, windup = false, lunging = false, stumble = 0 } = {}) {
  const lean = lunging ? 0.24 : windup ? -0.1 : 0.1;
  const bob = stumble > 0 ? 8 : Math.abs(Math.sin(phase * 2)) * 5;
  const feet = groundY - bob;
  ctx.save();
  ctx.translate(x, feet);
  ctx.rotate(lean + (stumble > 0 ? Math.sin(stumble * 30) * 0.06 : 0));

  // Legs in overalls, boots kicking up dust.
  ctx.strokeStyle = '#33549e';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const swing = Math.sin(phase * 2 + (side > 0 ? Math.PI : 0)) * 20;
    ctx.beginPath();
    ctx.moveTo(side * 9, -62);
    ctx.lineTo(side * 9 + swing, -6);
    ctx.stroke();
    ellipse(ctx, side * 9 + swing + 4, -3, 10, 5, '#3a2a18');
  }

  // Torso: red plaid shirt under denim overalls.
  rect(ctx, -24, -128, 48, 70, '#b3392c');
  ctx.strokeStyle = 'rgba(253,243,216,0.5)';
  ctx.lineWidth = 3;
  for (const off of [-12, 4]) {
    ctx.beginPath();
    ctx.moveTo(off, -128);
    ctx.lineTo(off, -58);
    ctx.stroke();
  }
  rect(ctx, -20, -96, 40, 40, '#33549e');
  rect(ctx, -24, -128, 9, 34, '#33549e');
  rect(ctx, 15, -128, 9, 34, '#33549e');

  // Arms: one pumping, one brandishing the carving fork.
  ctx.strokeStyle = '#b3392c';
  ctx.lineWidth = 11;
  const pump = Math.sin(phase * 2) * 14;
  ctx.beginPath();
  ctx.moveTo(-22, -118);
  ctx.lineTo(-34, -88 + pump);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(22, -118);
  ctx.lineTo(40, -104 - (windup ? 16 : 0));
  ctx.stroke();
  // The fork.
  ctx.strokeStyle = '#c8ccd2';
  ctx.lineWidth = 4;
  const fx = 44;
  const fy = -106 - (windup ? 16 : 0);
  ctx.beginPath();
  ctx.moveTo(fx - 8, fy + 10);
  ctx.lineTo(fx + 8, fy - 8);
  ctx.moveTo(fx + 8, fy - 8);
  ctx.lineTo(fx + 16, fy - 14);
  ctx.moveTo(fx + 8, fy - 8);
  ctx.lineTo(fx + 18, fy - 6);
  ctx.stroke();

  // Head with a straw hat and a very determined face.
  ellipse(ctx, 2, -146, 16, 15, '#e8b08a');
  ellipse(ctx, 2, -152, 26, 6, '#e8c96a');
  rect(ctx, -12, -166, 28, 10, '#dcb954');
  ellipse(ctx, -4, -144, 2.6, 2.6, '#1d1005');
  ellipse(ctx, 10, -144, 2.6, 2.6, '#1d1005');
  ctx.strokeStyle = '#7a4a21';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(3, -134, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

// One obstacle, drawn from its world record {kind, x, w, h, ...}. y base is groundY.
export function drawObstacle(ctx, ob, groundY, time) {
  const { kind, x, w } = ob;
  if (kind === 'hay') {
    ellipse(ctx, x + w / 2, groundY - 26, w / 2, 27, '#dcb954');
    ellipse(ctx, x + w / 2, groundY - 26, w / 2 - 12, 18, '#e8c96a');
    ctx.strokeStyle = '#b8933a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, groundY - 26, w / 2 - 20, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    rect(ctx, x + 8, groundY - 50, 6, 48, '#b3392c');
    rect(ctx, x + w - 14, groundY - 50, 6, 48, '#b3392c');
  } else if (kind === 'fence') {
    rect(ctx, x, groundY - 62, w, 9, '#8a5a2b');
    rect(ctx, x, groundY - 30, w, 9, '#8a5a2b');
    for (let px = x + 6; px < x + w - 8; px += 22) {
      poly(ctx, [[px, groundY], [px, groundY - 74], [px + 7, groundY - 82], [px + 14, groundY - 74], [px + 14, groundY]], '#a06a35');
    }
  } else if (kind === 'mud') {
    ellipse(ctx, x + w / 2, groundY + 4, w / 2, 10, '#5d4126');
    ellipse(ctx, x + w / 2 - 14, groundY + 2, w / 4, 5, '#75572f');
  } else if (kind === 'crate') {
    rect(ctx, x, groundY - 64, w, 64, '#b58548');
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 5;
    ctx.strokeRect(x + 3, groundY - 61, w - 6, 58);
    ctx.beginPath();
    ctx.moveTo(x + 4, groundY - 60);
    ctx.lineTo(x + w - 4, groundY - 4);
    ctx.moveTo(x + w - 4, groundY - 60);
    ctx.lineTo(x + 4, groundY - 4);
    ctx.stroke();
  } else if (kind === 'barrel') {
    rect(ctx, x + 4, groundY - 76, w - 8, 76, '#7d5326');
    ellipse(ctx, x + w / 2, groundY - 76, w / 2 - 4, 8, '#9c6b33');
    rect(ctx, x + 2, groundY - 58, w - 4, 7, '#4c4c4c');
    rect(ctx, x + 2, groundY - 22, w - 4, 7, '#4c4c4c');
  } else if (kind === 'oven') {
    rect(ctx, x, groundY - 100, w, 100, '#3d3d44');
    rect(ctx, x, groundY - 100, w, 14, '#55555e');
    rect(ctx, x + w - 26, groundY - 126, 14, 28, '#55555e');
    // Door with a fire glowing inside, flickering with time.
    rect(ctx, x + 16, groundY - 78, w - 32, 56, '#232328');
    const flick = 0.75 + Math.sin(time * 11 + x) * 0.25;
    ellipse(ctx, x + w / 2, groundY - 34, (w - 48) / 2, 14 * flick, '#e07b28');
    ellipse(ctx, x + w / 2, groundY - 32, (w - 70) / 2, 8 * flick, '#f2b234');
    rect(ctx, x + 10, groundY - 92, 12, 6, '#c8ccd2');
    rect(ctx, x + w - 22, groundY - 92, 12, 6, '#c8ccd2');
    ctx.fillStyle = '#f7e3bb';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('OVEN', x + w / 2, groundY - 88 + 16);
  } else if (kind === 'table') {
    // A kitchen table with a checkered cloth: duck to slide underneath it.
    const top = groundY - 118;
    rect(ctx, x + 8, groundY - 52, 10, 52, '#6e5133');
    rect(ctx, x + w - 18, groundY - 52, 10, 52, '#6e5133');
    rect(ctx, x, top, w, 14, '#f7e3bb');
    for (let cx = x; cx < x + w; cx += 18) {
      rect(ctx, cx, top, 9, 14, '#b3392c');
    }
    rect(ctx, x, top + 14, w, 8, '#d8c49a');
    // A pie and plates waiting on top — for somebody else's dinner.
    ellipse(ctx, x + 34, top - 5, 17, 6, '#c8ccd2');
    ellipse(ctx, x + 34, top - 8, 13, 5, '#b5651d');
    ellipse(ctx, x + w - 30, top - 4, 13, 4, '#c8ccd2');
  } else if (kind === 'knife') {
    ctx.save();
    ctx.translate(ob.x + ob.w / 2, ob.y + ob.h / 2);
    ctx.rotate(Math.sin(time * 9 + ob.x * 0.05) * 0.35 - 0.15);
    poly(ctx, [[-26, 0], [6, -8], [16, 0], [6, 8]], '#d7dbe0');
    rect(ctx, 14, -4, 16, 8, '#6e5133');
    ctx.restore();
  }
}

// Corn pickups: a plain cob, or a golden one worth a feast of points.
export function drawPickup(ctx, pickup, groundY, time) {
  const bob = Math.sin(time * 4 + pickup.x * 0.07) * 4;
  const cx = pickup.x + 15;
  const cy = pickup.y + 15 + bob;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.5);
  ellipse(ctx, 0, 0, 9, 16, pickup.golden ? '#ffd94d' : '#f2b234');
  ctx.fillStyle = pickup.golden ? '#e07b28' : '#d18f1f';
  for (let r = -10; r <= 10; r += 6) ctx.fillRect(-8, r, 16, 2);
  poly(ctx, [[-6, 10], [-14, 22], [-2, 14]], '#5d8a3c');
  poly(ctx, [[6, 10], [14, 22], [2, 14]], '#6fa34a');
  ctx.restore();
  if (pickup.golden) {
    ctx.fillStyle = 'rgba(255,217,77,0.85)';
    const tw = 3 + Math.sin(time * 7 + pickup.x) * 1.5;
    poly(ctx, [[cx + 16, cy - 16 - tw], [cx + 18, cy - 10], [cx + 22, cy - 16 + tw], [cx + 18, cy - 18]], '#ffd94d');
  }
  void groundY;
}

// The Freedom Gate, standing at the goal: two posts, a banner, open sky beyond.
export function drawGate(ctx, x, groundY, time) {
  rect(ctx, x, groundY - 210, 16, 210, '#6e5133');
  rect(ctx, x + 150, groundY - 210, 16, 210, '#6e5133');
  rect(ctx, x - 8, groundY - 222, 182, 16, '#8a5a2b');
  const wave = Math.sin(time * 3) * 3;
  poly(ctx, [[x + 8, groundY - 206], [x + 158, groundY - 206], [x + 150, groundY - 168 + wave], [x + 16, groundY - 168 - wave]], '#b3392c');
  ctx.fillStyle = '#fdf3d8';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('FREEDOM', x + 83, groundY - 180 + wave * 0.4);
  ellipse(ctx, x + 40, groundY - 236, 5, 5, '#f2b234');
  ellipse(ctx, x + 126, groundY - 236, 5, 5, '#f2b234');
}

// For the caught screen: the farmer carries the turkey off by its feet, comic-style.
export function drawCaughtPair(ctx, x, groundY, phase) {
  drawFarmer(ctx, x, groundY, { phase });
  ctx.save();
  ctx.translate(x + 58, groundY - 118);
  ctx.rotate(Math.PI * 0.92 + Math.sin(phase * 2) * 0.05);
  ellipse(ctx, 0, 0, 30, 22, '#9c6b33');
  ellipse(ctx, 0, 2, 20, 14, '#b07c3e');
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.rotate(i * 0.3);
    ellipse(ctx, -30, 0, 18, 7, i % 2 ? '#8a5a2b' : '#a06a35');
    ctx.restore();
  }
  ellipse(ctx, 26, 6, 11, 10, '#a8743a');
  poly(ctx, [[34, 3], [46, 7], [34, 11]], '#f2b234');
  ellipse(ctx, 30, 16, 3.6, 5.6, '#b3392c');
  ctx.restore();
}
