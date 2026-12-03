export const MAX_TOWER_TIER = 12;

export const TOWER_TIERS = [
  {
    tier: 1,
    color: '#94a3b8',
    accent: '#e2e8f0',
    glow: 'rgba(148, 163, 184, 0.45)',
    damage: 12,
    fireRate: 1.35,
    rangeFactor: 0.78,
    style: 'arrow',
    projSpeed: 520,
    splash: 0,
    pierce: 1,
    chain: 0,
    slow: 0
  },
  {
    tier: 2,
    color: '#34d399',
    accent: '#a7f3d0',
    glow: 'rgba(52, 211, 153, 0.5)',
    damage: 24,
    fireRate: 1.65,
    rangeFactor: 0.84,
    style: 'bolt',
    projSpeed: 600,
    splash: 0,
    pierce: 1,
    chain: 0,
    slow: 0
  },
  {
    tier: 3,
    color: '#38bdf8',
    accent: '#bae6fd',
    glow: 'rgba(56, 189, 248, 0.55)',
    damage: 46,
    fireRate: 2.0,
    rangeFactor: 0.9,
    style: 'rapid',
    projSpeed: 680,
    splash: 0,
    pierce: 1,
    chain: 0,
    slow: 0
  },
  {
    tier: 4,
    color: '#818cf8',
    accent: '#c7d2fe',
    glow: 'rgba(129, 140, 248, 0.6)',
    damage: 105,
    fireRate: 2.0,
    rangeFactor: 0.96,
    style: 'laser',
    projSpeed: 0,
    splash: 0,
    pierce: 1,
    chain: 0,
    slow: 0
  },
  {
    tier: 5,
    color: '#f97316',
    accent: '#fed7aa',
    glow: 'rgba(249, 115, 22, 0.6)',
    damage: 260,
    fireRate: 1.55,
    rangeFactor: 1.0,
    style: 'cannon',
    projSpeed: 460,
    splash: 48,
    pierce: 1,
    chain: 0,
    slow: 0
  },
  {
    tier: 6,
    color: '#22d3ee',
    accent: '#cffafe',
    glow: 'rgba(34, 211, 238, 0.65)',
    damage: 480,
    fireRate: 1.9,
    rangeFactor: 1.06,
    style: 'pierce',
    projSpeed: 880,
    splash: 0,
    pierce: 3,
    chain: 0,
    slow: 0
  },
  {
    tier: 7,
    color: '#facc15',
    accent: '#fef08a',
    glow: 'rgba(250, 204, 21, 0.68)',
    damage: 860,
    fireRate: 2.35,
    rangeFactor: 1.1,
    style: 'chain',
    projSpeed: 0,
    splash: 0,
    pierce: 1,
    chain: 3,
    slow: 0
  },
  {
    tier: 8,
    color: '#c084fc',
    accent: '#f3e8ff',
    glow: 'rgba(192, 132, 252, 0.7)',
    damage: 1900,
    fireRate: 2.4,
    rangeFactor: 1.14,
    style: 'chrono',
    projSpeed: 640,
    splash: 54,
    pierce: 1,
    chain: 0,
    slow: 0.35
  },
  {
    tier: 9,
    color: '#f43f5e',
    accent: '#fecdd3',
    glow: 'rgba(244, 63, 94, 0.72)',
    damage: 4100,
    fireRate: 2.7,
    rangeFactor: 1.18,
    style: 'nova',
    projSpeed: 740,
    splash: 38,
    pierce: 2,
    chain: 0,
    slow: 0
  },
  {
    tier: 10,
    color: '#a855f7',
    accent: '#fde047',
    glow: 'rgba(168, 85, 247, 0.78)',
    damage: 9200,
    fireRate: 2.85,
    rangeFactor: 1.24,
    style: 'void',
    projSpeed: 960,
    splash: 58,
    pierce: 4,
    chain: 0,
    slow: 0.3
  },
  {
    tier: 11,
    color: '#fbbf24',
    accent: '#ffffff',
    glow: 'rgba(251, 191, 36, 0.85)',
    damage: 21000,
    fireRate: 3.1,
    rangeFactor: 1.3,
    style: 'archon',
    projSpeed: 0,
    splash: 45,
    pierce: 1,
    chain: 4,
    slow: 0.35
  },
  {
    tier: 12,
    color: '#38bdf8',
    accent: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.95)',
    damage: 50000,
    fireRate: 3.4,
    rangeFactor: 1.4,
    style: 'omega',
    projSpeed: 980,
    splash: 75,
    pierce: 5,
    chain: 3,
    slow: 0.45
  }
];

export function getTowerDef(tier) {
  return TOWER_TIERS[Math.max(0, Math.min(TOWER_TIERS.length - 1, tier - 1))];
}

function drawPolygonPath(ctx, sides, radius, offsetAngle = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + offsetAngle;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawMuzzleFlash(ctx, x, y, size, intensity, color, accent) {
  if (intensity <= 0.02) return;
  const r = size * (0.38 + intensity * 0.45);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = Math.min(1, intensity * 1.15);

  const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.4);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, accent);
  grad.addColorStop(0.7, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Sharp forward spark star
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(r * 1.35, 0);
  ctx.lineTo(r * 0.18, -r * 0.25);
  ctx.lineTo(-r * 0.2, 0);
  ctx.lineTo(r * 0.18, r * 0.25);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBarrel(ctx, x, y, len, thick, mainColor, trimColor, muzzleColor) {
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = mainColor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y - thick / 2, len, thick, 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = trimColor;
  ctx.fillRect(x + len * 0.15, y - thick * 0.22, len * 0.55, thick * 0.44);

  if (muzzleColor) {
    ctx.fillStyle = muzzleColor;
    ctx.beginPath();
    ctx.roundRect(x + len - Math.max(3, len * 0.22), y - thick * 0.62, Math.max(3.5, len * 0.24), thick * 1.24, 1.5);
    ctx.fill();
  }
}

export function drawTowerSprite(
  ctx,
  cx,
  cy,
  size,
  tier,
  angle = -Math.PI / 2,
  recoil = 0,
  time = 0,
  showBadge = true,
  muzzleFlash = 0
) {
  const def = getTowerDef(tier);
  const r = size * 0.41;

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle aura pulse for mid/high tiers
  if (tier >= 3) {
    const pulse = 0.88 + Math.sin(time * 4 + tier) * 0.12;
    const aura = ctx.createRadialGradient(0, 0, r * 0.18, 0, 0, r * 1.26 * pulse);
    aura.addColorStop(0, def.glow);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.26 * pulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer rotating cyber ring for high tiers
  if (tier >= 7) {
    ctx.save();
    ctx.rotate(time * (0.9 + tier * 0.14));
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = tier >= 11 ? 2.0 : 1.5;
    ctx.setLineDash([r * 0.34, r * 0.24]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Stationary dark-slate armored turret base with corner stabilizers
  const baseSides = tier >= 8 ? 8 : 4;
  ctx.fillStyle = '#0b1222';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  drawPolygonPath(ctx, baseSides, r * 0.92, Math.PI / baseSides);
  ctx.fill();
  ctx.stroke();

  // Base armor corner bolts / glowing trim nodes
  const nodeCount = tier >= 8 ? 8 : 4;
  ctx.fillStyle = def.color;
  for (let i = 0; i < nodeCount; i++) {
    const na = (i / nodeCount) * Math.PI * 2 + Math.PI / nodeCount;
    ctx.beginPath();
    ctx.arc(Math.cos(na) * r * 0.72, Math.sin(na) * r * 0.72, tier >= 9 ? 1.9 : 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotating turret ring / chassis
  ctx.save();
  ctx.rotate(angle);

  // Rotating armored turret body
  ctx.fillStyle = '#172236';
  ctx.strokeStyle = def.color;
  ctx.lineWidth = tier >= 9 ? 2.2 : 1.7;
  drawPolygonPath(ctx, tier >= 6 ? 8 : 6, r * 0.62, Math.PI / 6);
  ctx.fill();
  ctx.stroke();

  // Rear stabilizer / power pack
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = def.accent;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.roundRect(-r * 0.72, -r * 0.28, r * 0.34, r * 0.56, 3);
  ctx.fill();
  ctx.stroke();

  // Recoiling barrel assembly
  const kick = recoil * r * 0.26;
  ctx.save();
  ctx.translate(-kick, 0);

  let muzzleX = r * 0.92;
  let muzzlePositions = [[muzzleX, 0]];

  if (tier === 1) {
    // Scout Ballista Turret: single bolt rail + flexed steel bow limbs
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.14, -r * 0.56);
    ctx.quadraticCurveTo(r * 0.44, 0, r * 0.14, r * 0.56);
    ctx.stroke();
    drawBarrel(ctx, 0, 0, r * 0.88, r * 0.18, def.color, def.accent, '#f8fafc');
    muzzlePositions = [[r * 0.9, 0]];
  } else if (tier === 2) {
    // Heavy Twin-Prod Crossbow Repeater
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(r * 0.18, -r * 0.62);
    ctx.quadraticCurveTo(r * 0.5, -r * 0.18, r * 0.24, 0);
    ctx.quadraticCurveTo(r * 0.5, r * 0.18, r * 0.18, r * 0.62);
    ctx.stroke();
    drawBarrel(ctx, -r * 0.04, 0, r * 0.96, r * 0.22, def.color, '#10b981', def.accent);
    muzzlePositions = [[r * 0.94, 0]];
  } else if (tier === 3) {
    // Twin-barrel Plasma Turret
    drawBarrel(ctx, r * 0.06, -r * 0.22, r * 0.88, r * 0.18, def.color, '#0284c7', def.accent);
    drawBarrel(ctx, r * 0.06, r * 0.22, r * 0.88, r * 0.18, def.color, '#0284c7', def.accent);
    muzzlePositions = [[r * 0.96, -r * 0.22], [r * 0.96, r * 0.22]];
  } else if (tier === 4) {
    // Arcane Prism Emitter: triple focusing prongs
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(r * 0.98, 0);
    ctx.lineTo(r * 0.22, -r * 0.34);
    ctx.lineTo(r * 0.22, -r * 0.14);
    ctx.lineTo(r * 0.68, 0);
    ctx.lineTo(r * 0.22, r * 0.14);
    ctx.lineTo(r * 0.22, r * 0.34);
    ctx.closePath();
    ctx.fill();
    drawBarrel(ctx, r * 0.1, 0, r * 0.72, r * 0.14, def.accent, def.color, '#ffffff');
    muzzlePositions = [[r * 0.98, 0]];
  } else if (tier === 5) {
    // Siege Mortar: wide heavy artillery barrel with blast collar
    ctx.fillStyle = '#334155';
    ctx.fillRect(-r * 0.1, -r * 0.36, r * 0.42, r * 0.72);
    drawBarrel(ctx, r * 0.04, 0, r * 0.9, r * 0.44, def.color, '#ea580c', def.accent);
    muzzlePositions = [[r * 0.96, 0]];
  } else if (tier === 6) {
    // Railgun Sentinel: long parallel magnetic rails with glowing gap
    ctx.fillStyle = def.accent;
    ctx.fillRect(r * 0.12, -r * 0.06, r * 0.9, r * 0.12);
    drawBarrel(ctx, r * 0.02, -r * 0.23, r * 1.04, r * 0.16, def.color, '#0891b2', def.accent);
    drawBarrel(ctx, r * 0.02, r * 0.23, r * 1.04, r * 0.16, def.color, '#0891b2', def.accent);
    muzzlePositions = [[r * 1.08, 0]];
  } else if (tier === 7) {
    // Solar Obelisk: tri-coil tesla emitter lance
    drawBarrel(ctx, r * 0.04, -r * 0.26, r * 0.76, r * 0.14, def.color, '#ca8a04', def.accent);
    drawBarrel(ctx, r * 0.04, r * 0.26, r * 0.76, r * 0.14, def.color, '#ca8a04', def.accent);
    drawBarrel(ctx, r * 0.08, 0, r * 0.98, r * 0.22, def.accent, def.color, '#ffffff');
    muzzlePositions = [[r * 1.08, 0]];
  } else if (tier === 8) {
    // Chrono Titan: heavy winged plasma cannon
    ctx.fillStyle = '#3b0764';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 0.48);
    ctx.lineTo(-r * 0.2, -r * 0.54);
    ctx.lineTo(r * 0.06, 0);
    ctx.lineTo(-r * 0.2, r * 0.54);
    ctx.lineTo(r * 0.56, r * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawBarrel(ctx, r * 0.02, 0, r * 0.98, r * 0.36, def.color, '#9333ea', def.accent);
    muzzlePositions = [[r * 1.02, 0]];
  } else if (tier === 9) {
    // Nova Valkyrie: swept-wing twin lance interceptor
    ctx.fillStyle = '#881337';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(r * 0.65, 0);
    ctx.lineTo(-r * 0.22, -r * 0.68);
    ctx.lineTo(-r * 0.35, -r * 0.18);
    ctx.lineTo(-r * 0.35, r * 0.18);
    ctx.lineTo(-r * 0.22, r * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawBarrel(ctx, r * 0.08, -r * 0.22, r * 0.96, r * 0.16, def.color, '#e11d48', def.accent);
    drawBarrel(ctx, r * 0.08, r * 0.22, r * 0.96, r * 0.16, def.color, '#e11d48', def.accent);
    muzzlePositions = [[r * 1.06, -r * 0.22], [r * 1.06, r * 0.22]];
  } else if (tier === 10) {
    // Void Dragon: horned dual-jaw plasma projector
    ctx.fillStyle = '#3b0764';
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(r * 1.05, -r * 0.12);
    ctx.lineTo(r * 0.16, -r * 0.55);
    ctx.lineTo(-r * 0.3, -r * 0.22);
    ctx.lineTo(r * 0.32, -r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 1.05, r * 0.12);
    ctx.lineTo(r * 0.16, r * 0.55);
    ctx.lineTo(-r * 0.3, r * 0.22);
    ctx.lineTo(r * 0.32, r * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawBarrel(ctx, r * 0.05, 0, r * 0.9, r * 0.2, def.color, def.accent, '#ffffff');
    muzzlePositions = [[r * 1.06, 0]];
  } else if (tier === 11) {
    // Aegis Archon: tri-barrel golden archon battery + halo arc
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();
    drawBarrel(ctx, r * 0.04, -r * 0.26, r * 0.94, r * 0.15, def.color, '#f59e0b', '#ffffff');
    drawBarrel(ctx, r * 0.04, r * 0.26, r * 0.94, r * 0.15, def.color, '#f59e0b', '#ffffff');
    drawBarrel(ctx, r * 0.1, 0, r * 1.02, r * 0.22, '#ffffff', def.color, '#ffffff');
    muzzlePositions = [[r * 1.12, 0]];
  } else {
    // Tier 12 Omega Core: quad-wing dreadnought triple railgun
    ctx.fillStyle = '#0c4a6e';
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 0);
    ctx.lineTo(-r * 0.12, -r * 0.72);
    ctx.lineTo(-r * 0.42, -r * 0.24);
    ctx.lineTo(-r * 0.42, r * 0.24);
    ctx.lineTo(-r * 0.12, r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawBarrel(ctx, r * 0.04, -r * 0.27, r * 1.02, r * 0.15, def.color, def.accent, '#ffffff');
    drawBarrel(ctx, r * 0.04, r * 0.27, r * 1.02, r * 0.15, def.color, def.accent, '#ffffff');
    drawBarrel(ctx, r * 0.08, 0, r * 1.1, r * 0.24, def.accent, def.color, '#ffffff');
    muzzlePositions = [[r * 1.18, 0], [r * 1.06, -r * 0.27], [r * 1.06, r * 0.27]];
  }

  // Bright muzzle flashes at barrel tips
  if (muzzleFlash > 0) {
    for (const [mx, my] of muzzlePositions) {
      drawMuzzleFlash(ctx, mx, my, r, muzzleFlash, def.color, def.accent);
    }
  }

  ctx.restore(); // end recoil transform

  // Pulsing energy core dome on top of turret
  const corePulse = 0.9 + Math.sin(time * 6 + tier) * 0.12;
  const coreGrad = ctx.createRadialGradient(-r * 0.06, -r * 0.06, 0, 0, 0, r * 0.34 * corePulse);
  coreGrad.addColorStop(0, '#ffffff');
  coreGrad.addColorStop(0.45, def.accent);
  coreGrad.addColorStop(1, def.color);

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.26 * corePulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore(); // end turret angle rotation

  // Crisp Tier badge in bottom-right corner
  if (showBadge) {
    const bw = Math.max(16, size * 0.33);
    const bh = Math.max(13, size * 0.25);
    const bx = size * 0.46 - bw;
    const by = size * 0.46 - bh;
    ctx.fillStyle = 'rgba(11, 17, 32, 0.94)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 ${Math.max(10, Math.round(bh * 0.72))}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(tier), bx + bw / 2, by + bh / 2 + 0.5);
  }

  ctx.restore();
}
