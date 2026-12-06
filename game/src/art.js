// Painted scenes for The Clockwork Conservatory. Everything is drawn with
// canvas gradients and shapes — no image files — in a warm storybook style:
// layered backgrounds with parallax, soft shadows, rim light on the
// characters, a vignette and a whisper of grain over every room.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

export function glow(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function shadow(ctx, x, y, w, alpha = 0.3) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#04141a';
  ctx.beginPath();
  ctx.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

let grainCanvas = null;
export function drawGrain(ctx, w, h) {
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 256; grainCanvas.height = 256;
    const g = grainCanvas.getContext('2d');
    const img = g.createImageData(256, 256);
    const rnd = mulberry32(4242);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 118 + Math.floor(rnd() * 40);
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grainCanvas, 'repeat');
  ctx.fillStyle = pat;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

export function drawVignette(ctx, w, h) {
  const g = ctx.createRadialGradient(w / 2, h / 2, h * 0.42, w / 2, h / 2, h * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(2,10,14,0.42)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ---- Wren, the botanist-mechanic -----------------------------------------
// Drawn at (x, y) = feet position. scale ~0.82..1.05 by depth, facing 1/-1,
// walkPhase advances while walking, reach 0..1 raises the near arm.
export function drawWren(ctx, x, y, scale, facing, walkPhase, moving, reach = 0) {
  const s = scale;
  const bob = moving ? Math.abs(Math.sin(walkPhase * 2)) * 3 * s : Math.sin(walkPhase) * 0.8 * s;
  shadow(ctx, x, y + 4 * s, 30 * s, 0.32);
  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing * s, s);
  const legSwing = moving ? Math.sin(walkPhase * 2) * 13 : 3;
  // legs + boots
  ctx.strokeStyle = '#24343c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-4 - legSwing * 0.6, -18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -52); ctx.lineTo(5 + legSwing * 0.6, -18); ctx.stroke();
  ctx.fillStyle = '#3a2a1e';
  rr(ctx, -12 - legSwing * 0.6, -14, 17, 8, 3); ctx.fill();
  rr(ctx, -3 + legSwing * 0.6, -14, 17, 8, 3); ctx.fill();
  // coat (teal), flared hem
  ctx.fillStyle = grad(ctx, 0, -118, 0, -40, [[0, '#2b8a86'], [0.6, '#1d6a68'], [1, '#14494c']]);
  ctx.beginPath();
  ctx.moveTo(-14, -116); ctx.lineTo(15, -116); ctx.lineTo(21, -44); ctx.lineTo(8, -50);
  ctx.lineTo(2, -44); ctx.lineTo(-6, -50); ctx.lineTo(-20, -44); ctx.closePath(); ctx.fill();
  // coat trim + belt + satchel
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(1, -114); ctx.lineTo(2, -52); ctx.stroke();
  ctx.fillStyle = '#5a3d22'; rr(ctx, -16, -74, 34, 7, 3); ctx.fill();
  ctx.fillStyle = '#7a5327'; rr(ctx, -24, -70, 14, 16, 3); ctx.fill();
  ctx.strokeStyle = '#4a3419'; ctx.lineWidth = 1.5; rr(ctx, -24, -70, 14, 16, 3); ctx.stroke();
  // arms: far arm swings, near arm reaches when interacting
  const armSwing = moving ? Math.sin(walkPhase * 2) * 8 : 2;
  ctx.strokeStyle = '#1d6a68'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-12, -108); ctx.lineTo(-16 - armSwing * 0.4, -74); ctx.stroke();
  const rx = 14 + reach * 16, ry = -104 + reach * -16 + (1 - reach) * (30 + armSwing * 0.3);
  ctx.beginPath(); ctx.moveTo(13, -108); ctx.lineTo(rx, ry); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(rx, ry, 4.5, 0, Math.PI * 2); ctx.fill();
  // head, bob hair, face
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(1, -130, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2320';
  ctx.beginPath(); ctx.arc(-1, -134, 14.5, Math.PI * 0.95, Math.PI * 2.15); ctx.fill();
  rr(ctx, -15, -136, 7, 20, 3); ctx.fill();
  ctx.fillStyle = '#24343c';
  ctx.beginPath(); ctx.arc(7, -130, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(6, -124, 3.4, 0.15, Math.PI * 0.75); ctx.stroke();
  // amber scarf with trailing tail
  ctx.fillStyle = '#e8a33d';
  rr(ctx, -11, -121, 24, 8, 4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-9, -114); ctx.quadraticCurveTo(-20, -100, -16, -84);
  ctx.lineTo(-8, -86); ctx.quadraticCurveTo(-10, -100, -4, -112); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c47f24'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-16, -84); ctx.lineTo(-8, -86); ctx.stroke();
  // rim light on the facing side
  ctx.strokeStyle = 'rgba(255,214,140,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(15, -112); ctx.lineTo(20, -48); ctx.stroke();
  ctx.beginPath(); ctx.arc(3, -131, 13.5, -0.7, 0.7); ctx.stroke();
  ctx.restore();
}

// ---- Pell, the gardener automaton ----------------------------------------
export function drawPell(ctx, x, y, scale, t, facing = -1) {
  const s = scale;
  shadow(ctx, x, y + 4 * s, 34 * s, 0.3);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * s, s);
  const sway = Math.sin(t * 0.8) * 1.6;
  // wheeled base + legs
  ctx.fillStyle = '#4a3a26';
  ctx.beginPath(); ctx.arc(-10, -8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6a34';
  ctx.beginPath(); ctx.arc(-10, -8, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -8, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6a5326'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(-5, -34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -14); ctx.lineTo(7, -34); ctx.stroke();
  // round brass body + apron
  ctx.fillStyle = grad(ctx, 0, -104, 0, -30, [[0, '#c99b4e'], [0.55, '#a87c36'], [1, '#7c5a24']]);
  ctx.beginPath(); ctx.ellipse(sway * 0.3, -66, 27, 37, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4e7a5e';
  ctx.beginPath(); ctx.moveTo(-17, -78); ctx.lineTo(17, -78); ctx.lineTo(13, -36); ctx.lineTo(-13, -36); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3d6149'; rr(ctx, -8, -56, 16, 12, 2); ctx.fill();
  // chest gauge + rivets
  ctx.fillStyle = '#f4e3bb'; ctx.beginPath(); ctx.arc(0, -88, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a4318'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, -88, 7, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(4, -92); ctx.stroke();
  ctx.fillStyle = '#5a4318';
  for (const rx of [-20, 20]) { ctx.beginPath(); ctx.arc(rx, -96, 2, 0, Math.PI * 2); ctx.fill(); }
  // arms, one holding a watering can
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-24, -82); ctx.quadraticCurveTo(-36, -64, -30, -48); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(24, -82); ctx.quadraticCurveTo(36, -70, 34, -56); ctx.stroke();
  ctx.fillStyle = '#5f8a72';
  rr(ctx, 26, -58, 17, 13, 3); ctx.fill();
  ctx.strokeStyle = '#4e7260'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(42, -54); ctx.lineTo(50, -60); ctx.stroke();
  // dome head, glowing eye, voice-box grille, sprout on top
  ctx.fillStyle = grad(ctx, 0, -142, 0, -104, [[0, '#dcb264'], [1, '#a87c36']]);
  ctx.beginPath(); ctx.arc(sway * 0.3, -118, 19, Math.PI, 0); ctx.closePath(); ctx.fill();
  rr(ctx, -19 + sway * 0.3, -120, 38, 14, 4); ctx.fill();
  const blink = (t % 4.2) > 4.05 ? 0.15 : 1;
  glow(ctx, 6, -116, 16, '#ffd98a', 0.5 * blink);
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.ellipse(6, -116, 4.2, 4.2 * blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2c12';
  ctx.beginPath(); ctx.arc(6, -116, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5a4318'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-9, -110 + i * 3); ctx.lineTo(1, -110 + i * 3); ctx.stroke(); }
  ctx.strokeStyle = '#4e7a5e'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(sway * 0.3, -137); ctx.quadraticCurveTo(2, -144, 5, -148); ctx.stroke();
  ctx.fillStyle = '#6fae7e';
  ctx.beginPath(); ctx.ellipse(8, -149, 5, 2.6, -0.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-2, -147, 4.4, 2.3, 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Small painted portraits for the dialogue box.
export function drawPortrait(ctx, who, x, y, size) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = who === 'Pell' ? '#2c2417' : '#17333a';
  ctx.fillRect(x, y, size, size);
  if (who === 'Pell') {
    ctx.translate(x + size / 2, y + size * 0.92);
    ctx.scale(size / 90, size / 90);
    ctx.fillStyle = '#c99b4e'; ctx.beginPath(); ctx.arc(0, -34, 26, Math.PI, 0); ctx.closePath(); ctx.fill();
    rr(ctx, -26, -36, 52, 22, 6); ctx.fill();
    ctx.fillStyle = '#ffe9b0'; ctx.beginPath(); ctx.arc(8, -26, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3a2c12'; ctx.beginPath(); ctx.arc(8, -26, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4318'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14, -16 + i * 4); ctx.lineTo(-2, -16 + i * 4); ctx.stroke(); }
    ctx.fillStyle = '#6fae7e'; ctx.beginPath(); ctx.ellipse(4, -62, 7, 3.4, -0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.translate(x + size / 2, y + size * 0.98);
    ctx.scale(size / 90, size / 90);
    ctx.fillStyle = '#1d6a68'; ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-18, -26); ctx.lineTo(18, -26); ctx.lineTo(26, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8a33d'; rr(ctx, -15, -30, 30, 9, 4); ctx.fill();
    ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -46, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e2320'; ctx.beginPath(); ctx.arc(-2, -51, 19, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    rr(ctx, -20, -54, 8, 26, 3); ctx.fill(); rr(ctx, 12, -54, 8, 22, 3); ctx.fill();
    ctx.fillStyle = '#24343c';
    ctx.beginPath(); ctx.arc(-6, -45, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(6, -45, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a3a'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(0, -38, 4.5, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2 - 1, 0, Math.PI * 2); ctx.stroke();
}

// ---- Room 1: the flooded conservatory ------------------------------------
// state: { water: 0..1 level, vineCut, shearsTaken, basinLooted, gateOpen,
//          leverPulled }  t: seconds, par: parallax offset px, rnd: seeded
export function drawRoom1(ctx, st, t, par, rnd) {
  const W = 1280, H = 720;
  // glasshouse sky beyond the panes
  ctx.fillStyle = grad(ctx, 0, 0, 0, 470, [[0, '#9fc4bd'], [0.55, '#6fa39b'], [1, '#4d857c']]);
  ctx.fillRect(0, 0, W, 470);
  // distant flooded rooftops
  ctx.fillStyle = 'rgba(38,84,84,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 400);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, 392 - ((x * 37) % 60));
  ctx.lineTo(W, 470); ctx.lineTo(0, 470); ctx.closePath(); ctx.fill();
  // chimneys + lit windows so the silhouette reads as flooded rooftops
  ctx.fillStyle = 'rgba(38,84,84,0.55)';
  for (const [rx, ry] of [[150, 348], [420, 360], [690, 344], [950, 356], [1140, 350]]) ctx.fillRect(rx, ry, 14, 30);
  ctx.fillStyle = 'rgba(255,217,138,0.75)';
  const winR = mulberry32(61);
  for (let i = 0; i < 26; i++) ctx.fillRect(20 + winR() * 1240, 396 + winR() * 52, 5, 7);
  // arched window frames
  ctx.strokeStyle = 'rgba(23,58,60,0.85)'; ctx.lineWidth = 10;
  for (let i = 0; i < 5; i++) {
    const x = 70 + i * 250 - par * 0.4;
    ctx.beginPath(); ctx.arc(x + 95, 210, 95, Math.PI, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, 210); ctx.lineTo(x, 470); ctx.moveTo(x + 190, 210); ctx.lineTo(x + 190, 470); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x + 95, 118); ctx.lineTo(x + 95, 470); ctx.moveTo(x, 300); ctx.lineTo(x + 190, 300); ctx.stroke();
    ctx.lineWidth = 10;
  }
  // rain streaks on the glass (soft, sparse)
  ctx.strokeStyle = 'rgba(220,245,240,0.5)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  const rain = mulberry32(77);
  for (let i = 0; i < 30; i++) {
    const x = rain() * W, speed = 50 + rain() * 70, len = 10 + rain() * 18;
    const y = ((rain() * 500 + t * speed) % 500);
    ctx.globalAlpha = 0.12 + rain() * 0.22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + len); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // plant silhouettes pressed against the panes
  ctx.fillStyle = 'rgba(20,60,50,0.35)';
  for (const [px, ps] of [[180, 1], [430, 0.8], [700, 1.1], [960, 0.85], [1180, 1]]) {
    ctx.save(); ctx.translate(px, 462); ctx.scale(ps, ps);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * 11, -34 - Math.abs(i) * 3, 7, 36, i * 0.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // hanging lamps with flicker
  for (const lx of [210, 640, 1070]) {
    const flick = 0.85 + Math.sin(t * 7 + lx) * 0.08 + Math.sin(t * 23 + lx * 2) * 0.04;
    ctx.strokeStyle = '#1c3538'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx - par * 0.6, 0); ctx.lineTo(lx - par * 0.6, 86); ctx.stroke();
    glow(ctx, lx - par * 0.6, 108, 120, '#ffd98a', 0.35 * flick);
    ctx.fillStyle = '#2c4a4c';
    ctx.beginPath(); ctx.moveTo(lx - 26 - par * 0.6, 104); ctx.lineTo(lx + 26 - par * 0.6, 104); ctx.lineTo(lx + 12 - par * 0.6, 84); ctx.lineTo(lx - 12 - par * 0.6, 84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath(); ctx.arc(lx - par * 0.6, 108, 9 * flick, 0, Math.PI * 2); ctx.fill();
  }
  // hanging baskets of trailing plants between the lamps
  for (const bx of [425, 855]) {
    ctx.strokeStyle = '#1c3538'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(bx - 18, 0); ctx.lineTo(bx, 96); ctx.moveTo(bx + 18, 0); ctx.lineTo(bx, 96); ctx.stroke();
    ctx.fillStyle = '#7a5327';
    ctx.beginPath(); ctx.moveTo(bx - 26, 96); ctx.lineTo(bx + 26, 96); ctx.lineTo(bx + 16, 120); ctx.lineTo(bx - 16, 120); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f8a4e';
    for (let i = -3; i <= 3; i++) {
      const sway = Math.sin(t * 1.1 + bx + i) * 2;
      ctx.beginPath(); ctx.ellipse(bx + i * 8 + sway, 104 + Math.abs(i) * 3, 6, 13 - Math.abs(i), i * 0.3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(bx - 14, 118); ctx.quadraticCurveTo(bx - 20, 150, bx - 12, 172); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + 16, 118); ctx.quadraticCurveTo(bx + 24, 146, bx + 18, 164); ctx.stroke();
  }
  // tiled floor with a darker wainscot band where wall meets floor
  ctx.fillStyle = '#2c5049'; ctx.fillRect(0, 428, W, 34);
  ctx.fillStyle = '#1e3a35'; ctx.fillRect(0, 458, W, 6);
  ctx.fillStyle = grad(ctx, 0, 460, 0, H, [[0, '#4d7d71'], [1, '#27463f']]);
  ctx.fillRect(0, 460, W, H - 460);
  ctx.strokeStyle = 'rgba(180,220,205,0.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - par, 462); ctx.lineTo(i * 160 - 60 - par, H); ctx.stroke(); }
  for (const y of [500, 552, 614, 686]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // loose floor tile (slightly raised, cracked)
  ctx.save();
  ctx.translate(430, 582); ctx.rotate(-0.02);
  ctx.fillStyle = '#527f73'; rr(ctx, -52, -14, 104, 28, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,28,0.7)'; ctx.lineWidth = 2; rr(ctx, -52, -14, 104, 28, 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-30, -6); ctx.lineTo(-8, 2); ctx.lineTo(12, -4); ctx.lineTo(30, 6); ctx.stroke();
  ctx.restore();
  // plant benches with pots (left + mid)
  drawBench(ctx, 96, 472, 1, t);
  drawBench(ctx, 760, 464, 0.92, t + 2);
  // pump machine (centre-left) with vine + red lever
  drawPump(ctx, st, t);
  // drained basin (centre-right) holding key + vial until looted
  drawBasin(ctx, st, t);
  // tide-gate at the right edge
  drawGate(ctx, st, t);
  // foreground vines from the top corners
  drawHangingVines(ctx, t, par);
  // ankle-deep water with shimmer + reflections
  if (st.water > 0.02) {
    const wy = 470 + (1 - st.water) * 190;
    ctx.fillStyle = 'rgba(64,160,150,0.34)';
    ctx.fillRect(0, wy, W, H - wy);
    ctx.strokeStyle = 'rgba(210,250,240,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      const x = (i * 173 + ((t * 30 + i * 40) % 90)) % W;
      const y = wy + 8 + ((i * 67) % Math.max(10, H - wy - 16));
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 2 + i));
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 22 + (i % 4) * 7, y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const lx of [210, 640, 1070]) glow(ctx, lx, wy + 40, 90, '#ffd98a', 0.18);
  }
}

function drawBench(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 90, 66, 110, 0.25);
  ctx.fillStyle = '#4a3620'; rr(ctx, 0, 34, 190, 12, 3); ctx.fill();
  ctx.fillStyle = '#3a2a18';
  rr(ctx, 10, 44, 12, 26, 2); ctx.fill(); rr(ctx, 168, 44, 12, 26, 2); ctx.fill();
  const pots = [[26, '#b06a44'], [78, '#8a9a5b'], [128, '#a8563c']];
  for (const [px, col] of pots) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(px - 15, 34); ctx.lineTo(px + 15, 34); ctx.lineTo(px + 10, 12); ctx.lineTo(px - 10, 12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3f7a4e';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(px + i * 7, 2 - Math.abs(i) * 2 + Math.sin(t * 1.3 + px + i) * 1.2, 6, 12, i * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPump(ctx, st, t) {
  const x = 512, y = 498;
  shadow(ctx, x + 40, y + 58, 84, 0.3);
  // pipe rising to the roof gutter
  ctx.fillStyle = '#5a6a6e'; rr(ctx, x + 30, 150, 20, y - 150 + 10, 6); ctx.fill();
  ctx.fillStyle = 'rgba(220,240,240,0.35)'; rr(ctx, x + 34, 156, 5, y - 160, 2); ctx.fill();
  ctx.fillStyle = '#47565a';
  for (const py of [220, 320, 420]) rr(ctx, x + 25, py, 30, 12, 3), ctx.fill();
  ctx.strokeStyle = '#5a6a6e'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 40, 152); ctx.quadraticCurveTo(x + 40, 118, x + 84, 112); ctx.stroke();
  // pump body
  ctx.fillStyle = grad(ctx, x, y - 60, x, y + 56, [[0, '#7d8b8f'], [0.5, '#5a6a6e'], [1, '#3d4c50']]);
  rr(ctx, x - 8, y - 58, 96, 116, 14); ctx.fill();
  ctx.strokeStyle = '#2c3a3e'; ctx.lineWidth = 3; rr(ctx, x - 8, y - 58, 96, 116, 14); ctx.stroke();
  ctx.fillStyle = '#2c3a3e'; ctx.beginPath(); ctx.arc(x + 40, y - 20, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fb4b8'; ctx.beginPath(); ctx.arc(x + 40, y - 20, 16, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c3a3e'; ctx.lineWidth = 3;
  const needle = st.leverPulled ? -0.6 : 0.7 + Math.sin(t * 2) * 0.05;
  ctx.beginPath(); ctx.moveTo(x + 40, y - 20); ctx.lineTo(x + 40 + Math.cos(needle - 1.57) * 12, y - 20 + Math.sin(needle - 1.57) * 12); ctx.stroke();
  // gear that turns once the pump runs
  ctx.save(); ctx.translate(x + 40, y + 30); ctx.rotate(st.leverPulled ? t * 2.4 : 0.4);
  ctx.fillStyle = '#c99b4e';
  for (let i = 0; i < 8; i++) { ctx.rotate(Math.PI / 4); rr(ctx, -4, -20, 8, 9, 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7c5a24'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // red lever
  const ang = st.leverPulled ? 0.85 : -0.5;
  ctx.strokeStyle = '#8a3324'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 92, y - 6);
  ctx.lineTo(x + 92 + Math.sin(ang) * 52, y - 6 - Math.cos(ang) * 52); ctx.stroke();
  ctx.fillStyle = '#c0452f';
  ctx.beginPath(); ctx.arc(x + 92 + Math.sin(ang) * 56, y - 6 - Math.cos(ang) * 56, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e88a72'; ctx.beginPath(); ctx.arc(x + 92 + Math.sin(ang) * 56 - 3, y - 6 - Math.cos(ang) * 56 - 3, 3.5, 0, Math.PI * 2); ctx.fill();
  // choking vine (until cut)
  if (!st.vineCut) {
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x + 22, y + 52);
    ctx.bezierCurveTo(x - 6, y + 10, x + 84, y + 26, x + 62, y - 24);
    ctx.bezierCurveTo(x + 48, y - 52, x + 20, y - 30, x + 34, y - 58); ctx.stroke();
    ctx.fillStyle = '#3f8a4e';
    for (const [lx, ly, r] of [[x + 8, y + 30, 0.6], [x + 72, y + 8, -0.4], [x + 40, y - 44, 0.9], [x + 60, y - 30, 0.2]]) {
      ctx.beginPath(); ctx.ellipse(lx, ly, 11, 6, r, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x + 22, y + 52); ctx.quadraticCurveTo(x + 10, y + 40, x + 16, y + 30); ctx.stroke();
  }
}

function drawBasin(ctx, st, t) {
  const x = 905, y = 536;
  shadow(ctx, x + 60, y + 44, 92, 0.28);
  ctx.fillStyle = grad(ctx, x, y - 24, x, y + 40, [[0, '#6a7d80'], [1, '#41565a']]);
  ctx.beginPath(); ctx.ellipse(x + 60, y, 86, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#93a8ac'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x + 60, y - 3, 86, 30, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,36,40,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(x + 60, y + 4, 76, 25, 0, Math.PI * 0.08, Math.PI * 0.92); ctx.stroke();
  ctx.fillStyle = st.water > 0.4 ? '#57b8ac' : '#2e4a4e';
  ctx.beginPath(); ctx.ellipse(x + 60, y - 6, 72, 21, 0, 0, Math.PI * 2); ctx.fill();
  if (st.water <= 0.4 && !st.basinLooted) {
    // brass key + glass vial glinting in the drained basin
    ctx.save(); ctx.translate(x + 34, y - 10); ctx.rotate(-0.4);
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(24, 0); ctx.moveTo(19, 0); ctx.lineTo(19, 6); ctx.moveTo(24, 0); ctx.lineTo(24, 7); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = 'rgba(200,240,235,0.85)';
    rr(ctx, x + 78, y - 26, 13, 24, 4); ctx.fill();
    ctx.fillStyle = '#8a6a34'; rr(ctx, x + 80, y - 30, 9, 6, 2); ctx.fill();
    glow(ctx, x + 60, y - 12, 46, '#ffd98a', 0.22 + Math.sin(t * 3) * 0.06);
  }
  ctx.fillStyle = '#33484c'; rr(ctx, x - 6, y + 18, 12, 26, 3); ctx.fill(); rr(ctx, x + 114, y + 18, 12, 26, 3); ctx.fill();
  // stone pedestal so the basin sits like a font, not a trampoline
  ctx.fillStyle = grad(ctx, x, y + 30, x, y + 74, [[0, '#55686c'], [1, '#33484c']]);
  ctx.beginPath(); ctx.moveTo(x + 18, y + 34); ctx.lineTo(x + 102, y + 34); ctx.lineTo(x + 112, y + 72); ctx.lineTo(x + 8, y + 72); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#41565a'; rr(ctx, x + 2, y + 68, 116, 10, 3); ctx.fill();
}

function drawGate(ctx, st, t) {
  const x = 1176, y = 300;
  ctx.fillStyle = '#2c3a3e'; rr(ctx, x - 8, y - 16, 96, 268, 10); ctx.fill();
  const open = st.gateOpen ? 1 : 0;
  ctx.fillStyle = grad(ctx, x, y, x, y + 250, [[0, '#4e6a6e'], [1, '#2e4448']]);
  rr(ctx, x + open * 52, y, 80 - open * 52, 252, 8); ctx.fill();
  ctx.strokeStyle = '#1c2c30'; ctx.lineWidth = 3;
  for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 20 + open * 52, y + 8); ctx.lineTo(x + i * 20 + open * 52, y + 244); ctx.stroke(); }
  if (!st.gateOpen) {
    ctx.fillStyle = '#c99b4e'; ctx.beginPath(); ctx.arc(x + 16, y + 126, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5a4318'; ctx.beginPath(); ctx.arc(x + 16, y + 124, 3.4, 0, Math.PI * 2); ctx.fill();
    rr(ctx, x + 14.4, y + 124, 3.2, 7, 1); ctx.fill();
  } else {
    glow(ctx, x + 30, y + 120, 90, '#ffd98a', 0.3);
  }
  // porthole
  ctx.fillStyle = '#9fd8cf'; ctx.beginPath(); ctx.arc(x + 40 + open * 30, y + 52, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c99b4e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 40 + open * 30, y + 52, 15, 0, Math.PI * 2); ctx.stroke();
}

function drawHangingVines(ctx, t, par) {
  ctx.strokeStyle = '#2f6a3e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (const [vx, len] of [[60, 170], [150, 120], [1180, 150], [1090, 105]]) {
    const sway = Math.sin(t * 0.9 + vx) * 6 - par * 1.4;
    ctx.beginPath(); ctx.moveTo(vx, 0); ctx.quadraticCurveTo(vx + sway, len * 0.6, vx + sway * 1.6, len); ctx.stroke();
    ctx.fillStyle = '#3f8a4e';
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath(); ctx.ellipse(vx + sway * (i / 3) + (i % 2 ? 8 : -8), (len / 3) * i, 10, 5.5, i % 2 ? 0.5 : -0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- Room 2: the tide library ---------------------------------------------
// st: { dials: [0..2 x3] symbol per dial, dialSpin: [0..1 x3] spin anim,
//       vaultOpen, seedTaken, chartRead }
export const SYMBOLS = ['shell', 'wave', 'star'];
export function drawSymbol(ctx, sym, x, y, s, color) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  if (sym === 0) { // shell: fan arcs
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(Math.sin(a) * 11, 7 - Math.cos(a) * 13); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(0, 7, 11.5, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  } else if (sym === 1) { // wave: two stacked curls over a swell line
    ctx.beginPath(); ctx.arc(-4, -3, 5.6, Math.PI * 0.1, Math.PI * 1.45); ctx.stroke();
    ctx.beginPath(); ctx.arc(5, -1, 4.6, Math.PI * 1.05, Math.PI * 2.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-11, 6); ctx.quadraticCurveTo(-5.5, 1.5, 0, 6); ctx.quadraticCurveTo(5.5, 10.5, 11, 6); ctx.stroke();
    ctx.beginPath(); ctx.arc(8.5, -7.5, 1.7, 0, Math.PI * 2); ctx.fill();
  } else { // star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 5 : 12, a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawRoom2(ctx, st, t, par) {
  const W = 1280, H = 720;
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#16283e'], [0.6, '#1d3350'], [1, '#101e30']]);
  ctx.fillRect(0, 0, W, H);
  // tall bookshelves with book spines
  for (let shelf = 0; shelf < 3; shelf++) {
    const sx = 60 + shelf * 300 - par * 0.3;
    ctx.fillStyle = '#2c1f12'; rr(ctx, sx, 60, 262, 400, 8); ctx.fill();
    ctx.fillStyle = '#3d2c18'; rr(ctx, sx + 8, 68, 246, 384, 6); ctx.fill();
    const rnd = mulberry32(100 + shelf);
    for (let row = 0; row < 4; row++) {
      const ry = 84 + row * 94;
      let bx = sx + 18;
      while (bx < sx + 230) {
        const bw = 13 + rnd() * 12, bh = 52 + rnd() * 22;
        const cols = ['#7a3b2e', '#2e5a6e', '#c99b4e', '#4e7a5e', '#5e3a6e', '#a8563c', '#31506e'];
        ctx.fillStyle = cols[Math.floor(rnd() * cols.length)];
        rr(ctx, bx, ry + 66 - bh, bw, bh, 2); ctx.fill();
        ctx.fillStyle = 'rgba(244,227,187,0.5)'; rr(ctx, bx + 2, ry + 66 - bh + 6, bw - 4, 3, 1); ctx.fill();
        bx += bw + 3;
      }
      ctx.fillStyle = '#2c1f12'; rr(ctx, sx + 12, ry + 66, 238, 9, 2); ctx.fill();
    }
  }
  // round window with moonlit sea
  const wx = 1052 - par * 0.5, wy = 158;
  glow(ctx, wx, wy, 130, '#7fb8d8', 0.25);
  ctx.fillStyle = '#274b66'; ctx.beginPath(); ctx.arc(wx, wy, 74, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8eef2'; ctx.beginPath(); ctx.arc(wx + 24, wy - 26, 15, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(180,220,240,0.6)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(wx - 52, wy + 16 + i * 13);
    ctx.quadraticCurveTo(wx - 18, wy + 8 + i * 13 + Math.sin(t * 1.6 + i) * 2, wx + 12, wy + 16 + i * 13);
    ctx.quadraticCurveTo(wx + 34, wy + 22 + i * 13, wx + 54, wy + 15 + i * 13);
    ctx.stroke();
  }
  ctx.strokeStyle = '#c99b4e'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(wx, wy, 76, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(wx - 76, wy); ctx.lineTo(wx + 76, wy); ctx.moveTo(wx, wy - 76); ctx.lineTo(wx, wy + 76); ctx.stroke();
  // floor: dark planks with a brass tide-line inlay
  ctx.fillStyle = grad(ctx, 0, 460, 0, H, [[0, '#33241a'], [1, '#1c130c']]);
  ctx.fillRect(0, 460, W, H - 460);
  ctx.strokeStyle = 'rgba(220,180,110,0.14)'; ctx.lineWidth = 2;
  for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.moveTo(i * 140 - par, 462); ctx.lineTo(i * 140 - 50 - par, H); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(201,155,78,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 556); ctx.quadraticCurveTo(320, 542, 640, 556); ctx.quadraticCurveTo(960, 570, W, 552); ctx.stroke();
  // tide chart on the wall (left of the dials)
  drawTideChart(ctx, st, t);
  // three brass sluice dials (centre)
  drawDials(ctx, st, t);
  // glowing plankton pool (right-centre floor)
  drawPool(ctx, st, t);
  // vault door (right)
  drawVault(ctx, st, t);
  // drifting plankton sparkles in the air
  const rnd = mulberry32(55);
  for (let i = 0; i < 30; i++) {
    const x = (rnd() * W + Math.sin(t * 0.4 + i * 2.1) * 22) % W;
    const y = 90 + ((rnd() * 480 + t * 7 * (0.5 + rnd())) % 480);
    ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.8 + i * 1.7));
    ctx.fillStyle = '#9fe8d8';
    ctx.beginPath(); ctx.arc(x, y, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // candle lanterns in the gaps between shelves
  for (const lx of [420, 985]) {
    glow(ctx, lx - par * 0.6, 96, 90, '#ffb45e', 0.3 + Math.sin(t * 9 + lx) * 0.05);
    ctx.strokeStyle = '#101820'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx - par * 0.6, 0); ctx.lineTo(lx - par * 0.6, 74); ctx.stroke();
    ctx.fillStyle = '#1c2836'; rr(ctx, lx - 15 - par * 0.6, 74, 30, 38, 5); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.ellipse(lx - par * 0.6, 94, 5, 9 + Math.sin(t * 11 + lx) * 1.6, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawTideChart(ctx, st, t) {
  const x = 120, y = 330;
  ctx.save();
  shadow(ctx, x + 78, y + 132, 84, 0.25);
  ctx.fillStyle = '#e9d9ae'; rr(ctx, x, y, 156, 126, 6); ctx.fill();
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 3; rr(ctx, x, y, 156, 126, 6); ctx.stroke();
  ctx.fillStyle = '#5a4318'; ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('TIDE CHART', x + 78, y + 24);
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 14, y + 34); ctx.lineTo(x + 142, y + 34); ctx.stroke();
  // three symbol rows in sluice order with little arrows
  for (let i = 0; i < 3; i++) {
    const ry = y + 58 + i * 26;
    ctx.fillStyle = '#5a4318'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}.`, x + 16, ry + 5);
    drawSymbol(ctx, i, x + 52, ry, 1.05, '#31506e');
    ctx.fillStyle = '#5a4318'; ctx.font = '13px Georgia, serif';
    ctx.fillText(SYMBOLS[i][0].toUpperCase() + SYMBOLS[i].slice(1), x + 72, ry + 5);
    if (i < 2) {
      ctx.strokeStyle = '#a8563c'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 52, ry + 12); ctx.lineTo(x + 52, ry + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 48, ry + 17); ctx.lineTo(x + 52, ry + 22); ctx.lineTo(x + 56, ry + 17); ctx.stroke();
    }
  }
  if (st.chartRead) glow(ctx, x + 78, y + 63, 80, '#ffd98a', 0.14);
  ctx.restore();
}

function drawDials(ctx, st, t) {
  const baseX = 470, y = 392;
  // brass plate + pipes down to the sluice
  ctx.fillStyle = grad(ctx, baseX, y - 66, baseX, y + 66, [[0, '#a87c36'], [1, '#6e5220']]);
  rr(ctx, baseX - 34, y - 68, 330, 136, 16); ctx.fill();
  ctx.strokeStyle = '#4a3812'; ctx.lineWidth = 3; rr(ctx, baseX - 34, y - 68, 330, 136, 16); ctx.stroke();
  ctx.fillStyle = '#4a3812';
  for (const [rx, ry] of [[baseX - 18, y - 52], [baseX + 280, y - 52], [baseX - 18, y + 52], [baseX + 280, y + 52]]) {
    ctx.beginPath(); ctx.arc(rx, ry, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#5a6a6e';
  for (let i = 0; i < 3; i++) rr(ctx, baseX + 34 + i * 100, y + 66, 18, 90, 5), ctx.fill();
  ctx.fillStyle = '#f4e3bb'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('SLUICE DIALS', baseX + 131, y - 44);
  for (let i = 0; i < 3; i++) {
    const cx = baseX + 43 + i * 100, cy = y + 6;
    const spin = st.dialSpin[i] || 0;
    ctx.fillStyle = '#2c2417'; ctx.beginPath(); ctx.arc(cx, cy, 41, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = grad(ctx, cx, cy - 38, cx, cy + 38, [[0, '#dcb264'], [1, '#a87c36']]);
    ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5a4318'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke();
    // tick marks rotate while spinning
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(spin * Math.PI * 2);
    ctx.strokeStyle = '#5a4318'; ctx.lineWidth = 3;
    for (let k = 0; k < 6; k++) { ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -27); ctx.stroke(); }
    ctx.restore();
    const correct = st.dials[i] === i;
    if (correct && st.chartRead) glow(ctx, cx, cy, 52, '#9fe8d8', 0.3);
    drawSymbol(ctx, st.dials[i], cx, cy, 1.7, '#2c2417');
    // pointer at top
    ctx.fillStyle = '#a8563c';
    ctx.beginPath(); ctx.moveTo(cx - 6, cy - 50); ctx.lineTo(cx + 6, cy - 50); ctx.lineTo(cx, cy - 40); ctx.closePath(); ctx.fill();
  }
}

function drawPool(ctx, st, t) {
  const x = 880, y = 578;
  ctx.fillStyle = '#22384a';
  ctx.beginPath(); ctx.ellipse(x, y, 110, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c99b4e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(x, y, 110, 34, 0, 0, Math.PI * 2); ctx.stroke();
  const g = ctx.createRadialGradient(x, y, 6, x, y, 104);
  g.addColorStop(0, 'rgba(120,240,210,0.85)');
  g.addColorStop(0.6, 'rgba(64,180,170,0.55)');
  g.addColorStop(1, 'rgba(30,90,110,0.4)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, 100, 28, 0, 0, Math.PI * 2); ctx.fill();
  glow(ctx, x, y - 6, 130, '#7fe8c8', 0.3 + Math.sin(t * 2.2) * 0.06);
  const rnd = mulberry32(9);
  for (let i = 0; i < 22; i++) {
    const px = x - 84 + rnd() * 168, py = y - 18 + rnd() * 34;
    ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 3 + i * 2.3));
    ctx.fillStyle = '#d8fff2';
    ctx.beginPath(); ctx.arc(px, py, 1.6 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawVault(ctx, st, t) {
  const x = 1086, y = 320;
  ctx.fillStyle = '#16222e'; rr(ctx, x - 10, y - 12, 164, 252, 14); ctx.fill();
  const open = st.vaultOpen ? 1 : 0;
  ctx.fillStyle = grad(ctx, x, y, x + 144, y, [[0, '#4e5e6e'], [0.5, '#67798c'], [1, '#3c4c5e']]);
  rr(ctx, x + open * 96, y, 144 - open * 96, 240, 12); ctx.fill();
  ctx.strokeStyle = '#222f3c'; ctx.lineWidth = 3;
  rr(ctx, x + open * 96, y, 144 - open * 96, 240, 12); ctx.stroke();
  if (!st.vaultOpen) {
    // wheel handle
    ctx.save(); ctx.translate(x + 72, y + 118);
    ctx.strokeStyle = '#c99b4e'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 3; i++) { ctx.rotate((Math.PI * 2) / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke(); }
    ctx.fillStyle = '#c99b4e'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#f4e3bb'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('SEED VAULT', x + 72, y + 44);
  } else {
    // warm interior + sun-seed on a cushion until taken
    ctx.fillStyle = '#3a2c14'; rr(ctx, x + 6, y + 10, 88, 220, 10); ctx.fill();
    glow(ctx, x + 50, y + 120, 90, '#ffd98a', 0.45);
    ctx.fillStyle = '#7a3b2e'; rr(ctx, x + 20, y + 150, 62, 18, 6); ctx.fill();
    if (!st.seedTaken) drawSeed(ctx, x + 51, y + 128, 1.15, t);
  }
}

export function drawSeed(ctx, x, y, s, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  glow(ctx, 0, 0, 34, '#ffd98a', 0.4 + Math.sin(t * 3) * 0.08);
  ctx.fillStyle = grad(ctx, 0, -16, 0, 16, [[0, '#ffe9a8'], [0.6, '#e8b34b'], [1, '#b57e24']]);
  ctx.beginPath(); ctx.ellipse(0, 0, 11, 16, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5f16'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(4, 0, 0, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -14); ctx.quadraticCurveTo(-4, 0, 0, 14); ctx.stroke();
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.ellipse(-3.4, -6, 2.6, 5, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- Room 3: the bell garden rooftop ---------------------------------------
// st: { planted, sprout: 0..1 growth, litChime: -1 or 0..3, dawn: 0..1,
//       bloom: 0..1, chimeSwing: [0..1 x4] }
export function drawRoom3(ctx, st, t, par) {
  const W = 1280, H = 720;
  const dawn = st.dawn || 0;
  // dusk sky that warms as dawn breaks
  ctx.fillStyle = grad(ctx, 0, 0, 0, 480, [
    [0, dawn > 0.5 ? '#7a9cc4' : '#3c3260'],
    [0.55, dawn > 0.5 ? '#e8a878' : '#8a4a6e'],
    [1, dawn > 0.5 ? '#ffd98a' : '#d87a4e'],
  ]);
  ctx.fillRect(0, 0, W, 480);
  // stars fade with dawn
  const rnd = mulberry32(31);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    const x = rnd() * W, y = rnd() * 260;
    ctx.globalAlpha = (1 - dawn) * (0.3 + 0.7 * Math.abs(Math.sin(t * 1.4 + i * 2.7)));
    ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // sun rising with dawn (off-centre so the win panel never hides it)
  if (dawn > 0.02) {
    const sy = 470 - dawn * 190;
    glow(ctx, 1040, sy, 320, '#ffd98a', 0.5 * dawn);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(1040, sy, 44, 0, Math.PI * 2); ctx.fill();
  }
  // flooded city silhouette
  ctx.fillStyle = dawn > 0.5 ? 'rgba(70,70,90,0.8)' : 'rgba(24,20,44,0.9)';
  ctx.beginPath(); ctx.moveTo(0, 470);
  const city = mulberry32(17);
  let cx = 0;
  while (cx < W) {
    const bw = 46 + city() * 70, bh = 60 + city() * 150;
    ctx.lineTo(cx, 470 - bh); ctx.lineTo(cx + bw, 470 - bh); ctx.lineTo(cx + bw, 470);
    cx += bw + 6;
  }
  ctx.lineTo(W, 470); ctx.closePath(); ctx.fill();
  // lit windows
  const win = mulberry32(23);
  ctx.fillStyle = '#ffd98a';
  for (let i = 0; i < 70; i++) {
    ctx.globalAlpha = 0.35 + win() * 0.6;
    ctx.fillRect(win() * W, 330 + win() * 125, 5, 7);
  }
  ctx.globalAlpha = 1;
  // rooftop floor + parapet
  ctx.fillStyle = grad(ctx, 0, 462, 0, H, [[0, '#4a3a4e'], [1, '#2c2233']]);
  ctx.fillRect(0, 462, W, H - 462);
  ctx.fillStyle = '#5a4763'; rr(ctx, 0, 452, W, 16, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,160,0.14)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - par, 470); ctx.lineTo(i * 160 - 50 - par, H); ctx.stroke(); }
  // great bell on its timber frame (left-centre)
  drawBell(ctx, st, t);
  // four chimes hanging from the frame beam
  drawChimes(ctx, st, t);
  // planters: side pots + the central planter
  drawPlanter(ctx, 150, 545, 0.85, t, 0);
  drawPlanter(ctx, 1090, 542, 0.9, t + 3, 0);
  drawPlanter(ctx, 640, 558, 1.35, t, st.planted ? 0.25 + st.sprout * 0.75 : 0, st.bloom || 0);
  // string of paper lanterns
  ctx.strokeStyle = 'rgba(20,14,26,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(30, 120); ctx.quadraticCurveTo(640, 190, 1250, 110); ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9;
    const lx = 30 + u * 1220, ly = 120 + Math.sin(u * Math.PI) * 58 - u * 10;
    const cols = ['#e88a72', '#ffd98a', '#9fe8d8', '#e8a8c8'];
    glow(ctx, lx, ly + 10, 34, cols[i % 4], 0.3);
    ctx.fillStyle = cols[i % 4];
    ctx.beginPath(); ctx.ellipse(lx, ly + 10, 11, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,20,0.5)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(lx, ly + 10, 5, 14, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // fireflies
  const ff = mulberry32(41);
  for (let i = 0; i < 26; i++) {
    const x = (ff() * W + Math.sin(t * 0.7 + i * 3.1) * 30 + W) % W;
    const y = 300 + ((ff() * 260 + Math.cos(t * 0.5 + i * 1.9) * 24 + 260) % 260);
    const pulse = Math.abs(Math.sin(t * 2 + i * 2.4));
    ctx.globalAlpha = 0.25 + pulse * 0.75;
    glow(ctx, x, y, 12, '#ffe98a', 0.5 * pulse);
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // falling petals at the ending
  if ((st.bloom || 0) > 0.3) {
    const pr = mulberry32(97);
    ctx.fillStyle = '#ffb7c9';
    for (let i = 0; i < 34; i++) {
      const x = (pr() * W + Math.sin(t * 0.9 + i * 2.2) * 26 + W) % W;
      const y = ((pr() * H + t * (26 + (i % 5) * 7)) % H);
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i);
      ctx.beginPath(); ctx.ellipse(x, y, 6, 3.4, t + i, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawBell(ctx, st, t) {
  const x = 330, topY = 150;
  // timber frame
  ctx.fillStyle = '#3a2a1e';
  rr(ctx, x - 92, topY, 16, 330, 4); ctx.fill();
  rr(ctx, x + 76, topY, 16, 330, 4); ctx.fill();
  rr(ctx, x - 108, topY - 14, 216, 18, 5); ctx.fill();
  ctx.strokeStyle = '#2c2016'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 84, topY + 90); ctx.lineTo(x - 20, topY + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 84, topY + 90); ctx.lineTo(x + 20, topY + 4); ctx.stroke();
  // the bell itself, swinging a little after a toll
  const swing = Math.sin(t * 2.2) * (st.bellSwing || 0) * 0.12;
  ctx.save(); ctx.translate(x, topY + 8); ctx.rotate(swing);
  ctx.strokeStyle = '#8a6a34'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 22); ctx.stroke();
  ctx.fillStyle = grad(ctx, -60, 20, 60, 130, [[0, '#dcb264'], [0.5, '#c99b4e'], [1, '#8a6526']]);
  ctx.beginPath();
  ctx.moveTo(-14, 22);
  ctx.quadraticCurveTo(-46, 60, -52, 112);
  ctx.lineTo(-62, 126); ctx.lineTo(62, 126); ctx.lineTo(52, 112);
  ctx.quadraticCurveTo(46, 60, 14, 22); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6e5220'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-58, 118); ctx.lineTo(58, 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, 66); ctx.quadraticCurveTo(0, 76, 40, 66); ctx.stroke();
  ctx.fillStyle = '#5a4318'; ctx.beginPath(); ctx.arc(0, 132, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,216,0.65)';
  ctx.beginPath(); ctx.ellipse(-24, 58, 7, 26, 0.24, 0, Math.PI * 2); ctx.fill();
  // sun emblem on the bell
  ctx.strokeStyle = '#6e5220'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 88, 10, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 13, 88 + Math.sin(a) * 13); ctx.lineTo(Math.cos(a) * 18, 88 + Math.sin(a) * 18); ctx.stroke();
  }
  ctx.restore();
  // pull rope
  ctx.strokeStyle = '#c8b088'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 62, topY + 130); ctx.quadraticCurveTo(x + 72, topY + 210, x + 64, topY + 290); ctx.stroke();
  ctx.fillStyle = '#a8563c'; rr(ctx, x + 56, topY + 286, 16, 22, 5); ctx.fill();
}

export const CHIME_X = [560, 660, 760, 860];
function drawChimes(ctx, st, t) {
  const beamY = 196;
  ctx.fillStyle = '#3a2a1e'; rr(ctx, 520, beamY - 10, 390, 14, 5); ctx.fill();
  rr(ctx, 532, beamY, 13, 260, 4); ctx.fill(); rr(ctx, 886, beamY, 13, 260, 4); ctx.fill();
  const cols = ['#e88a72', '#ffd98a', '#9fe8d8', '#c8a8e8'];
  for (let i = 0; i < 4; i++) {
    const x = CHIME_X[i];
    const lit = st.litChime === i;
    const swing = Math.sin(t * 6 + i) * (st.chimeSwing?.[i] || 0) * 0.2;
    ctx.save(); ctx.translate(x, beamY + 4); ctx.rotate(swing);
    ctx.strokeStyle = '#c8b088'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.stroke();
    if (lit) glow(ctx, 0, 58, 58, cols[i], 0.75);
    ctx.fillStyle = grad(ctx, -13, 26, 13, 92, [[0, cols[i]], [1, '#8a6526']]);
    rr(ctx, -13, 26, 26, 66 - i * 5, 8); ctx.fill();
    ctx.strokeStyle = '#5a4318'; ctx.lineWidth = 2.4; rr(ctx, -13, 26, 26, 66 - i * 5, 8); ctx.stroke();
    ctx.fillStyle = '#5a4318'; ctx.beginPath(); ctx.arc(0, 40, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,246,216,0.7)'; rr(ctx, -8, 32, 5, 34, 2); ctx.fill();
    ctx.restore();
    if (lit) {
      // firefly halo ring marks the flashing chime
      ctx.strokeStyle = cols[i]; ctx.lineWidth = 3;
      ctx.globalAlpha = 0.65 + Math.sin(t * 8) * 0.3;
      ctx.beginPath(); ctx.arc(x, beamY + 66, 34 + Math.sin(t * 8) * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
}

function drawPlanter(ctx, x, y, s, t, growth = 0, bloom = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 0, 40, 64, 0.28);
  ctx.fillStyle = grad(ctx, 0, -8, 0, 42, [[0, '#a8563c'], [1, '#74382a']]);
  ctx.beginPath(); ctx.moveTo(-58, -6); ctx.lineTo(58, -6); ctx.lineTo(44, 40); ctx.lineTo(-44, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a4632'; rr(ctx, -62, -14, 124, 12, 4); ctx.fill();
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.ellipse(0, -8, 54, 9, 0, 0, Math.PI * 2); ctx.fill();
  if (growth > 0) {
    const hgt = 20 + growth * 88;
    ctx.strokeStyle = '#3f8a4e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -10);
    ctx.quadraticCurveTo(Math.sin(t * 1.2) * 4, -10 - hgt * 0.55, Math.sin(t * 1.2 + 1) * 5, -10 - hgt); ctx.stroke();
    ctx.fillStyle = '#4e9a5e';
    const topX = Math.sin(t * 1.2 + 1) * 5, topY = -10 - hgt;
    for (const [lx, ly, r] of [[-14, -hgt * 0.45, 0.6], [13, -hgt * 0.62, -0.6], [-10, -hgt * 0.8, 0.4]]) {
      ctx.beginPath(); ctx.ellipse(lx, -10 + ly, 13, 6.5, r, 0, Math.PI * 2); ctx.fill();
    }
    if (bloom > 0.05) {
      // the radiant dawn flower
      glow(ctx, topX, topY - 8, 90 * bloom + 20, '#ffd98a', 0.55 * bloom);
      ctx.save(); ctx.translate(topX, topY - 8);
      const petals = 8;
      for (let i = 0; i < petals; i++) {
        const a = (i / petals) * Math.PI * 2 + Math.sin(t * 0.8) * 0.05;
        ctx.save(); ctx.rotate(a);
        ctx.fillStyle = i % 2 ? '#ffb7c9' : '#ffd98a';
        ctx.beginPath(); ctx.ellipse(0, -22 * bloom - 4, 9 * bloom + 2, 20 * bloom + 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.arc(0, 0, 10 * bloom + 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8a33d'; ctx.beginPath(); ctx.arc(0, 0, 5 * bloom + 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = '#9fe8a8';
      ctx.beginPath(); ctx.ellipse(topX, topY - 4, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
      glow(ctx, topX, topY - 4, 26, '#b8ffc8', 0.4);
    }
  } else {
    // dormant side plants
    ctx.fillStyle = '#3f7a4e';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.ellipse(i * 13, -20 - Math.abs(i) * 2, 7, 14, i * 0.3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// ---- inventory item icons ---------------------------------------------------
export function drawItemIcon(ctx, id, x, y, s, t = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round';
  if (id === 'shears') {
    ctx.strokeStyle = '#c8d4d8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(14, -14); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(-14, -14); ctx.stroke();
    ctx.strokeStyle = '#a8563c'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(-7, 8, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(7, 8, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#e8b34b'; ctx.beginPath(); ctx.arc(0, -1, 2.6, 0, Math.PI * 2); ctx.fill();
  } else if (id === 'key') {
    ctx.strokeStyle = '#e8b34b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-8, 0, 6.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-1.5, 0); ctx.lineTo(15, 0); ctx.moveTo(10, 0); ctx.lineTo(10, 6); ctx.moveTo(15, 0); ctx.lineTo(15, 7); ctx.stroke();
  } else if (id === 'vial' || id === 'glowvial') {
    if (id === 'glowvial') glow(ctx, 0, 2, 26, '#7fe8c8', 0.55 + Math.sin(t * 3) * 0.1);
    ctx.fillStyle = id === 'glowvial' ? 'rgba(127,232,200,0.9)' : 'rgba(200,240,235,0.75)';
    rr(ctx, -7, -8, 14, 20, 4); ctx.fill();
    ctx.strokeStyle = '#9fb4b8'; ctx.lineWidth = 2; rr(ctx, -7, -8, 14, 20, 4); ctx.stroke();
    ctx.fillStyle = '#8a6a34'; rr(ctx, -4.5, -14, 9, 6, 2); ctx.fill();
    if (id === 'glowvial') { ctx.fillStyle = '#eafff8'; ctx.beginPath(); ctx.arc(-2, 4, 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(3, 8, 1.6, 0, Math.PI * 2); ctx.fill(); }
  } else if (id === 'seed') {
    drawSeed(ctx, 0, 0, 0.85, t);
  }
  ctx.restore();
}

// Title-screen vista: the conservatory at dawn, simplified but painted.
export function drawTitleVista(ctx, t) {
  const W = 1280, H = 720;
  ctx.fillStyle = grad(ctx, 0, 0, 0, H, [[0, '#2c4a5e'], [0.55, '#4d857c'], [1, '#1d3a3a']]);
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 640, 362, 420, '#ffd98a', 0.35);
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(640, 362, 44, 0, Math.PI * 2); ctx.fill();
  // glass dome silhouette
  ctx.strokeStyle = 'rgba(16,40,44,0.9)'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(640, 520, 330, Math.PI, 0); ctx.stroke();
  ctx.lineWidth = 6;
  for (const a of [0.35, 0.7, 1.05, 1.4, 1.75, 2.1, 2.45]) {
    ctx.beginPath(); ctx.moveTo(640 + Math.cos(Math.PI + a) * 330, 520 + Math.sin(Math.PI + a) * 330);
    ctx.lineTo(640, 520); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(310, 520); ctx.lineTo(310, 640); ctx.moveTo(970, 520); ctx.lineTo(970, 640); ctx.stroke();
  // water foreground with reflections
  ctx.fillStyle = 'rgba(64,160,150,0.4)'; ctx.fillRect(0, 560, W, 160);
  ctx.strokeStyle = 'rgba(255,233,168,0.5)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 18; i++) {
    const x = 480 + ((i * 53 + Math.sin(t * 2 + i) * 8) % 320), y = 580 + (i % 5) * 24;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 30, y); ctx.stroke();
  }
  // plants silhouettes
  ctx.fillStyle = '#14302c';
  for (const [px, s] of [[180, 1.2], [1080, 1.1], [90, 0.9], [1180, 0.95]]) {
    ctx.save(); ctx.translate(px, 600); ctx.scale(s, s);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * 12, -40 - Math.abs(i) * 4, 8, 42, i * 0.3, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}
