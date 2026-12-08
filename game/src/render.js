// High-craft 2D Canvas renderer for Garuda Strikers (zero external assets).
import {
  DISPLAY_FONT,
  FONT,
  GOAL_BOTTOM,
  GOAL_TOP,
  PALETTE,
  PITCH,
  project,
  TEAMS,
  UI_BUTTONS,
  VIEW,
} from './config.js';
import { createRandom } from './random.js';
import { PHASE_FULLTIME, PHASE_GOAL } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FULLTIME = 'fulltime';

const AISLES_X = [160, 400, 640, 880, 1120];
const AD_BOARDS = [
  { label: 'GARUDA AIR', bg: '#b91c1c', bg2: '#7f1d1d', fg: '#fef08a', glow: 'rgba(239, 68, 68, 0.25)' },
  { label: 'SUNSET CUP', bg: '#312e81', bg2: '#1e1b4b', fg: '#fbbf24', glow: 'rgba(251, 191, 36, 0.22)' },
  { label: 'KOMODO ENERGY', bg: '#15803d', bg2: '#14532d', fg: '#ecfdf5', glow: 'rgba(34, 197, 94, 0.25)' },
  { label: 'NUSANTARA', bg: '#9a3412', bg2: '#7c2d12', fg: '#fed7aa', glow: 'rgba(249, 115, 22, 0.22)' },
  { label: 'STRIKER PRO', bg: '#0f172a', bg2: '#1e293b', fg: '#38bdf8', glow: 'rgba(56, 189, 248, 0.22)' },
  { label: 'GARUDA FC', bg: '#991b1b', bg2: '#450a0a', fg: '#ffffff', glow: 'rgba(220, 38, 38, 0.24)' },
];

function formatClock(seconds) {
  const whole = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function roundRectPath(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function pointInRect(pt, rect) {
  return Boolean(pt && pt.viewX >= rect.x && pt.viewX <= rect.x + rect.w && pt.viewY >= rect.y && pt.viewY <= rect.y + rect.h);
}

function buildTurfPattern() {
  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  const rng = createRandom(9191);
  for (let i = 0; i < 420; i += 1) {
    const x = rng() * 128;
    const y = rng() * 128;
    const w = 1.5 + rng() * 3.5;
    const h = 1 + rng() * 2;
    tctx.fillStyle = rng() > 0.5 ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.035)';
    tctx.fillRect(x, y, w, h);
  }
  return tile;
}

function isNearAisle(x) {
  for (let i = 0; i < AISLES_X.length; i += 1) {
    if (Math.abs(x - AISLES_X[i]) < 15) return true;
  }
  return false;
}

function buildCrowdData() {
  const rng = createRandom(42026);
  const homeColors = ['#dc2626', '#ef4444', '#b91c1c', '#f8fafc', '#facc15', '#fb923c'];
  const awayColors = ['#16a34a', '#22c55e', '#15803d', '#a3e635', '#f8fafc', '#1e293b'];
  const skins = ['#f0c6a2', '#e5b38c', '#d49a70', '#b57449', '#8c5535', '#7c4b2f'];
  const crowd = [];

  const tierRows = [
    { yStart: 114, stepY: 9.5, count: 4, scale: 0.88 },
    { yStart: 168, stepY: 8.6, count: 4, scale: 0.96 },
  ];

  for (let t = 0; t < tierRows.length; t += 1) {
    const tier = tierRows[t];
    for (let row = 0; row < tier.count; row += 1) {
      const y = tier.yStart + row * tier.stepY;
      const cols = 64;
      for (let col = 0; col < cols; col += 1) {
        const x = 42 + col * 18.8 + (row % 2) * 8.5 + (rng() - 0.5) * 4;
        if (isNearAisle(x)) continue;
        const homeBias = x < VIEW.width * 0.52 ? rng() < 0.82 : rng() < 0.18;
        const palette = homeBias ? homeColors : awayColors;
        crowd.push({
          x,
          y,
          shirt: palette[Math.floor(rng() * palette.length)],
          skin: skins[Math.floor(rng() * skins.length)],
          phase: rng() * Math.PI * 2,
          amp: 0.65 + rng() * 0.85,
          size: tier.scale * (0.9 + rng() * 0.18),
        });
      }
    }
  }
  return crowd;
}

function buildFlagsData() {
  const rng = createRandom(77331);
  const flags = [];
  for (let i = 0; i < 12; i += 1) {
    const x = 85 + i * 102 + (rng() - 0.5) * 26;
    const isHome = x < VIEW.width * 0.52;
    const y = i % 2 === 0 ? 124 + rng() * 14 : 170 + rng() * 16;
    flags.push({
      x,
      y,
      color: isHome ? (i % 3 === 0 ? '#facc15' : '#dc2626') : (i % 3 === 0 ? '#a3e635' : '#16a34a'),
      trim: isHome ? '#ffffff' : '#0f172a',
      phase: rng() * Math.PI * 2,
      scale: i % 2 === 0 ? 0.85 : 1.05,
    });
  }
  return flags;
}

function buildFlashCoords() {
  const rng = createRandom(55119);
  const flashes = [];
  for (let i = 0; i < 14; i += 1) {
    flashes.push({
      x: 70 + rng() * 1140,
      y: rng() > 0.5 ? 115 + rng() * 26 : 162 + rng() * 28,
      phase: rng() * Math.PI * 2,
      size: 6 + rng() * 6,
    });
  }
  return flashes;
}

function buildStars() {
  const rng = createRandom(1307);
  const stars = [];
  for (let i = 0; i < 38; i += 1) {
    stars.push({
      x: rng() * VIEW.width,
      y: 4 + rng() * 54,
      r: 0.6 + rng() * 1.1,
      a: 0.25 + rng() * 0.55,
    });
  }
  return stars;
}

function buildOverlayConfetti() {
  const rng = createRandom(88421);
  const colors = ['#facc15', '#ef4444', '#ffffff', '#22c55e', '#38bdf8', '#fb923c'];
  const pieces = [];
  let attempts = 0;
  while (pieces.length < 96 && attempts < 400) {
    attempts += 1;
    const x = 24 + rng() * (VIEW.width - 48);
    const y = 70 + rng() * 595;
    if (x > 410 && x < 870 && y > 85 && y < 245) continue;
    pieces.push({
      x,
      y,
      w: 6 + rng() * 6,
      h: 3 + rng() * 3.5,
      rot: rng() * Math.PI * 2,
      color: colors[Math.floor(rng() * colors.length)],
      phase: rng() * Math.PI * 2,
    });
  }
  return pieces;
}

const CROWD = buildCrowdData();
const FLAGS = buildFlagsData();
const CAMERA_FLASHES = buildFlashCoords();
const STARS = buildStars();
const OVERLAY_CONFETTI = buildOverlayConfetti();

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const turfPatternCanvas = buildTurfPattern();
  let turfPattern = null;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.max(1, Math.round(window.innerWidth * ratio));
    const height = Math.max(1, Math.round(window.innerHeight * ratio));
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }

  function drawSkyAndSun() {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 224);
    skyGrad.addColorStop(0, '#0d0824');
    skyGrad.addColorStop(0.24, '#2d1247');
    skyGrad.addColorStop(0.5, '#7a224d');
    skyGrad.addColorStop(0.74, '#c84245');
    skyGrad.addColorStop(0.9, '#ef7b38');
    skyGrad.addColorStop(1, '#ffd166');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIEW.width, 228);

    // Subtle twilight stars
    for (let i = 0; i < STARS.length; i += 1) {
      const st = STARS[i];
      ctx.fillStyle = `rgba(255, 250, 235, ${st.a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Setting sun peeking above left-center canopy
    const sunX = 320;
    const sunY = 108;
    const outerGlow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
    outerGlow.addColorStop(0, 'rgba(255, 248, 210, 0.95)');
    outerGlow.addColorStop(0.18, 'rgba(255, 206, 98, 0.58)');
    outerGlow.addColorStop(0.45, 'rgba(249, 115, 22, 0.24)');
    outerGlow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = outerGlow;
    ctx.fillRect(40, 0, 560, 224);

    // Sun disc
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Multi-puff sunset clouds with plum undersides and sunlit golden rims
    const clouds = [
      { x: 185, y: 52, w: 120, h: 16 },
      { x: 475, y: 68, w: 145, h: 17 },
      { x: 690, y: 40, w: 165, h: 18 },
      { x: 965, y: 56, w: 140, h: 15 },
      { x: 830, y: 84, w: 110, h: 12 },
      { x: 1140, y: 74, w: 95, h: 13 },
    ];
    for (let i = 0; i < clouds.length; i += 1) {
      const c = clouds[i];
      ctx.fillStyle = 'rgba(76, 29, 87, 0.42)';
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, c.w, c.h, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - c.w * 0.42, c.y + 3, c.w * 0.48, c.h * 0.72, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + c.w * 0.38, c.y + 2, c.w * 0.45, c.h * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 204, 128, 0.34)';
      ctx.beginPath();
      ctx.ellipse(c.x - 4, c.y + 4, c.w * 0.86, c.h * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant city & hills silhouette
    ctx.fillStyle = '#1f1030';
    ctx.beginPath();
    ctx.moveTo(0, 142);
    ctx.quadraticCurveTo(180, 114, 380, 134);
    ctx.quadraticCurveTo(640, 124, 920, 136);
    ctx.quadraticCurveTo(1120, 116, 1280, 138);
    ctx.lineTo(1280, 210);
    ctx.lineTo(0, 210);
    ctx.closePath();
    ctx.fill();
  }

  function drawFloodlights() {
    const towers = [132, 412, 868, 1106];
    for (let i = 0; i < towers.length; i += 1) {
      const tx = towers[i];
      const aimX = i < 2 ? tx + 95 : tx - 95;

      // Overlapping volumetric beam toward pitch
      const beam = ctx.createLinearGradient(tx, 34, aimX, 278);
      beam.addColorStop(0, 'rgba(255, 250, 224, 0.25)');
      beam.addColorStop(0.5, 'rgba(255, 245, 200, 0.09)');
      beam.addColorStop(1, 'rgba(255, 245, 200, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(tx - 26, 36);
      ctx.lineTo(tx + 26, 36);
      ctx.lineTo(aimX + 165, 278);
      ctx.lineTo(aimX - 165, 278);
      ctx.closePath();
      ctx.fill();

      // Steel truss pylon with X cross-bracing
      ctx.strokeStyle = '#33244a';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(tx - 10, 128);
      ctx.lineTo(tx - 4, 32);
      ctx.moveTo(tx + 10, 128);
      ctx.lineTo(tx + 4, 32);
      ctx.stroke();

      ctx.lineWidth = 1.4;
      for (let y = 48; y < 118; y += 22) {
        const w1 = 4 + ((y - 32) / 96) * 6;
        const w2 = 4 + ((y + 22 - 32) / 96) * 6;
        ctx.beginPath();
        ctx.moveTo(tx - w1, y);
        ctx.lineTo(tx + w2, y + 22);
        ctx.moveTo(tx + w1, y);
        ctx.lineTo(tx - w2, y + 22);
        ctx.stroke();
      }

      // Lamp bank housing
      ctx.fillStyle = '#141122';
      ctx.strokeStyle = 'rgba(255, 240, 190, 0.35)';
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, tx - 30, 16, 60, 22, 4);
      ctx.fill();
      ctx.stroke();

      // Radial lens-flare glow + anamorphic streak
      const flare = ctx.createRadialGradient(tx, 27, 2, tx, 27, 56);
      flare.addColorStop(0, 'rgba(255, 252, 225, 0.55)');
      flare.addColorStop(0.4, 'rgba(255, 232, 165, 0.16)');
      flare.addColorStop(1, 'rgba(255, 232, 165, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(tx - 58, 0, 116, 84);

      const streak = ctx.createLinearGradient(tx - 62, 27, tx + 62, 27);
      streak.addColorStop(0, 'rgba(255, 250, 220, 0)');
      streak.addColorStop(0.5, 'rgba(255, 250, 220, 0.38)');
      streak.addColorStop(1, 'rgba(255, 250, 220, 0)');
      ctx.fillStyle = streak;
      ctx.fillRect(tx - 62, 25.5, 124, 3);

      // 3x6 lamp bulbs
      ctx.fillStyle = '#fefce8';
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 6; c += 1) {
          ctx.beginPath();
          ctx.arc(tx - 21 + c * 8.4, 21 + r * 6, 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawStandsAndCrowd(state) {
    // Grandstand roof canopy
    const roofGrad = ctx.createLinearGradient(0, 82, 0, 112);
    roofGrad.addColorStop(0, '#271e3f');
    roofGrad.addColorStop(1, '#120f22');
    ctx.fillStyle = roofGrad;
    ctx.beginPath();
    ctx.moveTo(22, 112);
    ctx.lineTo(66, 84);
    ctx.lineTo(1214, 84);
    ctx.lineTo(1258, 112);
    ctx.closePath();
    ctx.fill();

    // Canopy roof ribs + golden rim highlight
    ctx.strokeStyle = 'rgba(255, 210, 145, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(66, 84);
    ctx.lineTo(1214, 84);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.2;
    for (let x = 110; x <= 1170; x += 106) {
      ctx.beginPath();
      ctx.moveTo(x, 85);
      ctx.lineTo(x + (x - 640) * 0.03, 112);
      ctx.stroke();
    }

    // Two-tier seating bowl
    const upperGrad = ctx.createLinearGradient(0, 108, 0, 152);
    upperGrad.addColorStop(0, '#18142b');
    upperGrad.addColorStop(1, '#101528');
    ctx.fillStyle = upperGrad;
    ctx.fillRect(24, 108, 1232, 44);

    const lowerGrad = ctx.createLinearGradient(0, 158, 0, 202);
    lowerGrad.addColorStop(0, '#1b1d36');
    lowerGrad.addColorStop(1, '#0d1323');
    ctx.fillStyle = lowerGrad;
    ctx.fillRect(24, 158, 1232, 44);

    // Concrete stairway aisles with horizontal step lines
    for (let i = 0; i < AISLES_X.length; i += 1) {
      const ax = AISLES_X[i];
      ctx.fillStyle = '#252945';
      ctx.beginPath();
      ctx.moveTo(ax - 7, 108);
      ctx.lineTo(ax + 7, 108);
      ctx.lineTo(ax + 11, 200);
      ctx.lineTo(ax - 11, 200);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      for (let sy = 114; sy < 198; sy += 6) {
        ctx.beginPath();
        ctx.moveTo(ax - 8, sy);
        ctx.lineTo(ax + 8, sy);
        ctx.stroke();
      }
    }

    // Mid-tier glowing fascia ribbon
    ctx.fillStyle = '#090d1a';
    ctx.fillRect(24, 149, 1232, 11);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.fillRect(24, 149, 1232, 1.2);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
    ctx.font = `700 8px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SUNSET STADIUM   •   GARUDA CUP 5v5   •   SUNSET STADIUM   •   GARUDA CUP 5v5   •   SUNSET STADIUM', VIEW.width / 2, 155);

    // Animated spectators (torso + head + cheering arms)
    const excite = state.crowdExcitement;
    const isCeleb = state.phase === PHASE_GOAL || state.phase === PHASE_FULLTIME;
    for (let i = 0; i < CROWD.length; i += 1) {
      const c = CROWD[i];
      const wave = Math.sin(state.crowdPhase + c.phase);
      const jump = (isCeleb ? 5.2 : 1.1 + excite * 2.0) * c.amp * Math.max(0, wave);
      const cy = c.y - jump;
      const sc = c.size;

      // Torso
      ctx.fillStyle = c.shirt;
      roundRectPath(ctx, c.x - 4.2 * sc, cy - 1 * sc, 8.4 * sc, 6.2 * sc, 2.2 * sc);
      ctx.fill();

      // Head
      ctx.fillStyle = c.skin;
      ctx.beginPath();
      ctx.arc(c.x, cy - 3.6 * sc, 2.5 * sc, 0, Math.PI * 2);
      ctx.fill();

      if (isCeleb && wave > 0.2) {
        ctx.strokeStyle = c.shirt;
        ctx.lineWidth = 1.6 * sc;
        ctx.beginPath();
        ctx.moveTo(c.x - 3.5 * sc, cy + 0.5 * sc);
        ctx.lineTo(c.x - 5.8 * sc, cy - 4.5 * sc);
        ctx.moveTo(c.x + 3.5 * sc, cy + 0.5 * sc);
        ctx.lineTo(c.x + 5.8 * sc, cy - 4.5 * sc);
        ctx.stroke();
      }
    }

    // Waving supporter flags
    for (let i = 0; i < FLAGS.length; i += 1) {
      const f = FLAGS[i];
      const flutter = Math.sin(state.crowdPhase * 0.9 + f.phase);
      const fx = f.x + flutter * 3;
      const fy = f.y - (isCeleb ? Math.abs(flutter) * 4 : 0);
      const s = f.scale;

      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(fx, fy + 6);
      ctx.lineTo(fx + flutter * 2, fy - 18 * s);
      ctx.stroke();

      ctx.fillStyle = f.color;
      ctx.beginPath();
      ctx.moveTo(fx + flutter * 2, fy - 18 * s);
      ctx.quadraticCurveTo(fx + 10 * s, fy - 16 * s + flutter * 3, fx + 20 * s, fy - 13 * s - flutter * 2);
      ctx.lineTo(fx + flutter * 2, fy - 7 * s);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = f.trim;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Camera flashes during goal / fulltime celebration
    if (isCeleb) {
      for (let i = 0; i < CAMERA_FLASHES.length; i += 1) {
        const fl = CAMERA_FLASHES[i];
        const pulse = Math.sin(state.crowdPhase * 1.4 + fl.phase);
        if (pulse > 0.35) {
          const alpha = (pulse - 0.35) * 1.2;
          const grad = ctx.createRadialGradient(fl.x, fl.y, 0.5, fl.x, fl.y, fl.size);
          grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(2)})`);
          grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(fl.x, fl.y, fl.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Front metallic tier railing
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(24, 198);
    ctx.lineTo(1256, 198);
    ctx.stroke();
  }

  function drawPerimeterBoardsAndDugouts() {
    ctx.fillStyle = '#070b14';
    ctx.fillRect(20, 200, 1240, 24);

    const boardCount = AD_BOARDS.length * 2;
    const boardW = 1140 / boardCount;
    ctx.font = `800 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < boardCount; i += 1) {
      const ad = AD_BOARDS[i % AD_BOARDS.length];
      const bx = 70 + i * boardW;

      const grad = ctx.createLinearGradient(bx, 202, bx, 221);
      grad.addColorStop(0, ad.bg);
      grad.addColorStop(1, ad.bg2);
      ctx.fillStyle = grad;
      ctx.fillRect(bx + 1.5, 202, boardW - 3, 19);

      // Gloss strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.fillRect(bx + 1.5, 202, boardW - 3, 5);

      // LED glow spill onto apron below
      ctx.fillStyle = ad.glow;
      ctx.fillRect(bx + 2, 224, boardW - 4, 8);

      ctx.fillStyle = ad.fg;
      ctx.fillText(ad.label, bx + boardW / 2, 212.5);
    }

    // Mini sideline team dugouts
    const dugouts = [
      { x: 26, color: '#dc2626', accent: '#facc15' },
      { x: 1214, color: '#16a34a', accent: '#bbf7d0' },
    ];
    for (let i = 0; i < dugouts.length; i += 1) {
      const d = dugouts[i];
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, d.x, 202, 40, 22, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = d.color;
      ctx.fillRect(d.x + 3, 205, 34, 4);
      ctx.fillStyle = d.accent;
      ctx.fillRect(d.x + 6, 213, 28, 3);
    }
  }

  function drawSunsetStadium(state) {
    drawSkyAndSun();
    drawFloodlights();
    drawStandsAndCrowd(state);
    drawPerimeterBoardsAndDugouts();
  }

  function drawPitch(state, screen) {
    // Grass apron with depth gradient and board shadow
    const apronGrad = ctx.createLinearGradient(0, 224, 0, VIEW.height);
    apronGrad.addColorStop(0, PALETTE.turfApronDark);
    apronGrad.addColorStop(0.25, PALETTE.turfApron);
    apronGrad.addColorStop(1, '#123e1d');
    ctx.fillStyle = apronGrad;
    ctx.fillRect(0, 224, VIEW.width, VIEW.height - 224);

    const tl = project(0, 0);
    const tr = project(PITCH.width, 0);
    const br = project(PITCH.width, PITCH.height);
    const bl = project(0, PITCH.height);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.clip();

    // 14 alternating mowing stripes with vertical depth gradient
    const stripes = 14;
    const stripeW = PITCH.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      const x0 = i * stripeW;
      const x1 = (i + 1) * stripeW;
      const p0 = project(x0, 0);
      const p1 = project(x1, 0);
      const p2 = project(x1, PITCH.height);
      const p3 = project(x0, PITCH.height);
      const g = ctx.createLinearGradient(0, p0.y, 0, p3.y);
      if (i % 2 === 0) {
        g.addColorStop(0, '#1e7130');
        g.addColorStop(0.55, PALETTE.turfA);
        g.addColorStop(1, '#298f3f');
      } else {
        g.addColorStop(0, '#278b3b');
        g.addColorStop(0.55, PALETTE.turfB);
        g.addColorStop(1, '#34ad4b');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle horizontal cross-mow bands
    for (let row = 0; row < 5; row += 1) {
      if (row % 2 === 1) {
        const y0 = (row / 5) * PITCH.height;
        const y1 = ((row + 1) / 5) * PITCH.height;
        const a = project(0, y0);
        const b = project(PITCH.width, y1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.fillRect(0, a.y, VIEW.width, b.y - a.y);
      }
    }

    // Smooth grass texture grain
    if (!turfPattern) {
      turfPattern = ctx.createPattern(turfPatternCanvas, 'repeat');
    }
    if (turfPattern) {
      ctx.fillStyle = turfPattern;
      ctx.fillRect(0, 224, VIEW.width, VIEW.height - 224);
    }

    // Worn grass patches in 6-yard goalmouths and center spot
    const wearSpots = [
      { x: 34, y: PITCH.height / 2, rx: 46, ry: 54 },
      { x: PITCH.width - 34, y: PITCH.height / 2, rx: 46, ry: 54 },
      { x: PITCH.width / 2, y: PITCH.height / 2, rx: 32, ry: 18 },
    ];
    for (let i = 0; i < wearSpots.length; i += 1) {
      const w = wearSpots[i];
      const wp = project(w.x, w.y);
      const wg = ctx.createRadialGradient(wp.x, wp.y, 4, wp.x, wp.y, w.rx * wp.scale);
      wg.addColorStop(0, 'rgba(138, 120, 62, 0.19)');
      wg.addColorStop(1, 'rgba(138, 120, 62, 0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.ellipse(wp.x, wp.y, w.rx * wp.scale, w.ry * wp.scale * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Faint mowed Garuda emblem inside center circle
    const cPt = project(PITCH.width / 2, PITCH.height / 2);
    ctx.save();
    ctx.translate(cPt.x, cPt.y);
    ctx.scale(2.8, 1.55);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(-12, 4);
    ctx.lineTo(-2, -10);
    ctx.lineTo(12, -2);
    ctx.lineTo(4, 9);
    ctx.lineTo(-4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 4 floodlight light pools + golden sunset upper touchline sheen
    const pools = [
      { x: 260, y: 360, r: 220 },
      { x: 640, y: 420, r: 300 },
      { x: 1020, y: 360, r: 220 },
      { x: 640, y: 560, r: 280 },
    ];
    for (let i = 0; i < pools.length; i += 1) {
      const pl = pools[i];
      const pg = ctx.createRadialGradient(pl.x, pl.y, 18, pl.x, pl.y, pl.r);
      pg.addColorStop(0, 'rgba(255, 252, 224, 0.11)');
      pg.addColorStop(1, 'rgba(255, 252, 224, 0)');
      ctx.fillStyle = pg;
      ctx.fillRect(pl.x - pl.r, pl.y - pl.r, pl.r * 2, pl.r * 2);
    }

    const sunsetBounce = ctx.createLinearGradient(0, tl.y, 0, tl.y + 90);
    sunsetBounce.addColorStop(0, 'rgba(255, 190, 100, 0.12)');
    sunsetBounce.addColorStop(1, 'rgba(255, 190, 100, 0)');
    ctx.fillStyle = sunsetBounce;
    ctx.fillRect(0, tl.y, VIEW.width, 90);

    // Kickoff spotlight over center spot
    if (screen === SCREEN_TITLE) {
      const spot = ctx.createRadialGradient(cPt.x, cPt.y, 16, cPt.x, cPt.y, 195);
      spot.addColorStop(0, 'rgba(254, 240, 138, 0.20)');
      spot.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = spot;
      ctx.beginPath();
      ctx.ellipse(cPt.x, cPt.y, 195, 105, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle dark pitch edge vignette
    const vig = ctx.createRadialGradient(VIEW.width / 2, 455, 260, VIEW.width / 2, 455, 680);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(0, 12, 6, 0.24)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 224, VIEW.width, VIEW.height - 224);

    ctx.restore();

    // Crisp pitch lines rendered with subtle soft chalk glow pass + bright line pass
    const linePoly = (pts) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        const p = project(pts[i][0], pts[i][1]);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    };

    const drawAllPitchLines = () => {
      // Outer boundary & halfway
      linePoly([[0, 0], [PITCH.width, 0], [PITCH.width, PITCH.height], [0, PITCH.height], [0, 0]]);
      linePoly([[PITCH.width / 2, 0], [PITCH.width / 2, PITCH.height]]);

      // Center circle
      ctx.beginPath();
      for (let i = 0; i <= 44; i += 1) {
        const a = (i / 44) * Math.PI * 2;
        const pt = project(
          PITCH.width / 2 + Math.cos(a) * PITCH.centerRadius,
          PITCH.height / 2 + Math.sin(a) * PITCH.centerRadius,
        );
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();

      const penTop = (PITCH.height - PITCH.penaltyHeight) / 2;
      const penBot = (PITCH.height + PITCH.penaltyHeight) / 2;
      const sixTop = (PITCH.height - PITCH.goalBoxHeight) / 2;
      const sixBot = (PITCH.height + PITCH.goalBoxHeight) / 2;

      linePoly([[0, penTop], [PITCH.penaltyWidth, penTop], [PITCH.penaltyWidth, penBot], [0, penBot]]);
      linePoly([[0, sixTop], [PITCH.goalBoxWidth, sixTop], [PITCH.goalBoxWidth, sixBot], [0, sixBot]]);
      linePoly([
        [PITCH.width, penTop],
        [PITCH.width - PITCH.penaltyWidth, penTop],
        [PITCH.width - PITCH.penaltyWidth, penBot],
        [PITCH.width, penBot],
      ]);
      linePoly([
        [PITCH.width, sixTop],
        [PITCH.width - PITCH.goalBoxWidth, sixTop],
        [PITCH.width - PITCH.goalBoxWidth, sixBot],
        [PITCH.width, sixBot],
      ]);

      const drawArc = (cx, cy, r, startAng, endAng) => {
        ctx.beginPath();
        for (let i = 0; i <= 18; i += 1) {
          const a = startAng + (endAng - startAng) * (i / 18);
          const pt = project(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
          if (i === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      };

      // Penalty arcs
      drawArc(112, PITCH.height / 2, 66, -0.68, 0.68);
      drawArc(PITCH.width - 112, PITCH.height / 2, 66, Math.PI - 0.68, Math.PI + 0.68);

      // 4 Corner arcs
      drawArc(0, 0, 20, 0, Math.PI * 0.5);
      drawArc(PITCH.width, 0, 20, Math.PI * 0.5, Math.PI);
      drawArc(PITCH.width, PITCH.height, 20, Math.PI, Math.PI * 1.5);
      drawArc(0, PITCH.height, 20, Math.PI * 1.5, Math.PI * 2);
    };

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 6.2;
    drawAllPitchLines();

    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2.6;
    drawAllPitchLines();

    // Center spot & penalty spots
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.ellipse(cPt.x, cPt.y, 4.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    for (const px of [112, PITCH.width - 112]) {
      const sp = project(px, PITCH.height / 2);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 3.8, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4 Corner flags
    const corners = [
      { x: 0, y: 0, dir: 1, color: '#ef4444' },
      { x: PITCH.width, y: 0, dir: -1, color: '#22c55e' },
      { x: 0, y: PITCH.height, dir: 1, color: '#ef4444' },
      { x: PITCH.width, y: PITCH.height, dir: -1, color: '#22c55e' },
    ];
    for (let i = 0; i < corners.length; i += 1) {
      const c = corners[i];
      const base = project(c.x, c.y, 0);
      const top = project(c.x, c.y, 20);
      const wave = Math.sin(state.crowdPhase * 0.8 + i) * 2;
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();

      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(top.x + c.dir * 10, top.y + 3 + wave);
      ctx.lineTo(top.x, top.y + 7);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawGoalBack(isLeft, bulge) {
    const gx = isLeft ? 0 : PITCH.width;
    const bx = isLeft ? -PITCH.goalDepth - bulge * 10 : PITCH.width + PITCH.goalDepth + bulge * 10;
    const h = PITCH.goalHeight;

    const fTopG = project(gx, GOAL_TOP, 0);
    const fBotG = project(gx, GOAL_BOTTOM, 0);
    const fTopU = project(gx, GOAL_TOP, h);
    const fBotU = project(gx, GOAL_BOTTOM, h);

    const bTopG = project(bx, GOAL_TOP + 4, 0);
    const bBotG = project(bx, GOAL_BOTTOM - 4, 0);
    const bTopU = project(bx, GOAL_TOP + 4, h * 0.9);
    const bBotU = project(bx, GOAL_BOTTOM - 4, h * 0.9);

    // Darker goal ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.moveTo(fTopG.x, fTopG.y);
    ctx.lineTo(bTopG.x, bTopG.y);
    ctx.lineTo(bBotG.x, bBotG.y);
    ctx.lineTo(fBotG.x, fBotG.y);
    ctx.closePath();
    ctx.fill();

    // Translucent shaded net panels
    ctx.fillStyle = 'rgba(255, 255, 255, 0.09)';
    ctx.beginPath();
    ctx.moveTo(bTopG.x, bTopG.y);
    ctx.lineTo(bTopU.x, bTopU.y);
    ctx.lineTo(bBotU.x, bBotU.y);
    ctx.lineTo(bBotG.x, bBotG.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.beginPath();
    ctx.moveTo(fTopU.x, fTopU.y);
    ctx.lineTo(bTopU.x, bTopU.y);
    ctx.lineTo(bBotU.x, bBotU.y);
    ctx.lineTo(fBotU.x, fBotU.y);
    ctx.closePath();
    ctx.fill();

    // Denser 6x9 net mesh lines with curved bulge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const rows = 6;
    const bulgeShift = (isLeft ? -1 : 1) * bulge * 10;
    for (let r = 0; r <= rows; r += 1) {
      const t = r / rows;
      const ly = bTopG.y + (bTopU.y - bTopG.y) * t;
      const lx = bTopG.x + (bTopU.x - bTopG.x) * t;
      const ry = bBotG.y + (bBotU.y - bBotG.y) * t;
      const rx = bBotG.x + (bBotU.x - bBotG.x) * t;
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo((lx + rx) / 2 + bulgeShift, (ly + ry) / 2, rx, ry);

      ctx.moveTo(fTopG.x + (fTopU.x - fTopG.x) * t, fTopG.y + (fTopU.y - fTopG.y) * t);
      ctx.lineTo(lx, ly);
      ctx.moveTo(fBotG.x + (fBotU.x - fBotG.x) * t, fBotG.y + (fBotU.y - fBotG.y) * t);
      ctx.lineTo(rx, ry);
    }
    const cols = 9;
    for (let c = 0; c <= cols; c += 1) {
      const t = c / cols;
      const gxB = bTopG.x + (bBotG.x - bTopG.x) * t;
      const gyB = bTopG.y + (bBotG.y - bTopG.y) * t;
      const uxB = bTopU.x + (bBotU.x - bTopU.x) * t;
      const uyB = bTopU.y + (bBotU.y - bTopU.y) * t;
      ctx.moveTo(gxB, gyB);
      ctx.quadraticCurveTo((gxB + uxB) / 2 + bulgeShift * Math.sin(t * Math.PI), (gyB + uyB) / 2, uxB, uyB);

      ctx.moveTo(fTopU.x + (fBotU.x - fTopU.x) * t, fTopU.y + (fBotU.y - fTopU.y) * t);
      ctx.lineTo(uxB, uyB);
    }
    ctx.stroke();

    // Back stanchions
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(bTopG.x, bTopG.y);
    ctx.lineTo(bTopU.x, bTopU.y);
    ctx.lineTo(fTopU.x, fTopU.y);
    ctx.moveTo(bBotG.x, bBotG.y);
    ctx.lineTo(bBotU.x, bBotU.y);
    ctx.lineTo(fBotU.x, fBotU.y);
    ctx.moveTo(bTopU.x, bTopU.y);
    ctx.lineTo(bBotU.x, bBotU.y);
    ctx.stroke();

    // Far post 3D pipe
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 6.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fTopG.x, fTopG.y);
    ctx.lineTo(fTopU.x, fTopU.y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(fTopG.x, fTopG.y);
    ctx.lineTo(fTopU.x, fTopU.y);
    ctx.stroke();

    // Base collar
    ctx.fillStyle = isLeft ? TEAMS[0].shirt : TEAMS[1].shirt;
    ctx.fillRect(fTopG.x - 3, fTopG.y - 3, 6, 4);
  }

  function drawGoalFrontFrame(isLeft) {
    const gx = isLeft ? 0 : PITCH.width;
    const h = PITCH.goalHeight;
    const fTopU = project(gx, GOAL_TOP, h);
    const fBotG = project(gx, GOAL_BOTTOM, 0);
    const fBotU = project(gx, GOAL_BOTTOM, h);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Dark outer bevel
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(fTopU.x, fTopU.y);
    ctx.lineTo(fBotU.x, fBotU.y);
    ctx.lineTo(fBotG.x, fBotG.y);
    ctx.stroke();

    // Bright metallic white post & crossbar
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fTopU.x, fTopU.y);
    ctx.lineTo(fBotU.x, fBotU.y);
    ctx.lineTo(fBotG.x, fBotG.y);
    ctx.stroke();

    // Specular highlight edge
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fTopU.x - 1, fTopU.y - 1);
    ctx.lineTo(fBotU.x - 1, fBotU.y - 1);
    ctx.lineTo(fBotG.x - 1, fBotG.y - 1);
    ctx.stroke();

    // Base collar
    ctx.fillStyle = isLeft ? TEAMS[0].shirt : TEAMS[1].shirt;
    ctx.fillRect(fBotG.x - 3, fBotG.y - 3, 6, 4);
  }

  function drawPlayer(p, isControlled, isPassTarget, state, screen) {
    const pos = project(p.x, p.y, 0);
    const k = pos.scale * 1.28;
    const team = TEAMS[p.team];
    const isGk = p.role === 'gk';
    const isDivingGk = isGk && p.diveTimer > 0;
    const isCelebrating =
      (state.phase === PHASE_GOAL && state.lastGoal && p.team === state.lastGoal.team && !isGk) ||
      (screen === SCREEN_FULLTIME && state.score[0] !== state.score[1] && p.team === (state.score[0] > state.score[1] ? 0 : 1) && !isGk);

    const shirt = isGk ? team.gkShirt : team.shirt;
    const shirtDark = isGk ? team.gkShirtDark : team.shirtDark;
    const shorts = isGk ? team.gkShorts : team.shorts;

    // Ground shadows (contact + directional floodlight shadow)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    ctx.beginPath();
    ctx.ellipse(pos.x + 5 * k, pos.groundY + 2 * k, 15 * k, 5.2 * k, 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.groundY + 1, 12.5 * k, 5.2 * k, 0, 0, Math.PI * 2);
    ctx.fill();

    // Controlled player pulsing ring + directional chevron
    if (isControlled && state.phase !== PHASE_GOAL && screen !== SCREEN_FULLTIME) {
      const pulse = 1 + Math.sin(state.elapsed * 7) * 0.08;
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.groundY, 19 * k * pulse, 8.2 * k * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.groundY, 16 * k, 6.8 * k, 0, 0, Math.PI * 2);
      ctx.stroke();

      const ax = pos.x + Math.cos(p.facing) * 24 * k;
      const ay = pos.groundY + Math.sin(p.facing) * 10.5 * k;
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(p.facing);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(5.5 * k, 0);
      ctx.lineTo(-3.5 * k, -3.5 * k);
      ctx.lineTo(-3.5 * k, 3.5 * k);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (isPassTarget && state.ball.ownerId === state.controlledId && screen === SCREEN_PLAY) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.groundY, 15 * k, 6.5 * k, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const speed = Math.hypot(p.vx, p.vy);
    const stride = speed > 14 ? Math.sin(p.runPhase) : 0;
    const kickSwing = p.kickTimer > 0 ? Math.sin((p.kickTimer / 0.22) * Math.PI) * 9 : 0;
    const dirX = Math.cos(p.facing) >= 0 ? 1 : -1;

    const diveProgress = isDivingGk ? Math.min(1, p.diveTimer / 0.44) : 0;
    const diveLift = isDivingGk ? Math.sin(diveProgress * Math.PI) * 18 * k : 0;
    const celebJump = isCelebrating ? Math.abs(Math.sin(state.crowdPhase * 0.65 + p.id)) * 5.5 * k : 0;

    // Air whoosh streaks behind diving GK
    if (isDivingGk) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      ctx.lineWidth = 2 * k;
      ctx.lineCap = 'round';
      for (let w = -1; w <= 1; w += 1) {
        const wy = pos.groundY - diveLift - 16 * k + w * 7 * k;
        const wx = pos.x + (p.team === 0 ? -12 : 12) * k;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + (p.team === 0 ? -16 : 16) * k, wy - p.diveDirY * 9 * k);
        ctx.stroke();
      }
    }

    ctx.save();
    ctx.translate(pos.x, pos.groundY - diveLift - celebJump);
    if (isDivingGk) {
      ctx.rotate(p.diveDirY * 1.15);
    } else if (kickSwing > 1) {
      ctx.rotate(-dirX * 0.12);
    }

    // Legs & Socks & Cleats
    const legLiftA = isDivingGk ? -2 * k : stride * 4.5 * k;
    const legLiftB = isDivingGk ? -3 * k : -stride * 4.5 * k + kickSwing * k;
    const footAX = (isDivingGk ? -5 : -4 + stride * 3.4) * k;
    const footBX = (isDivingGk ? 5 : 4 - stride * 3.4 + kickSwing * dirX) * k;
    const footAY = -2 * k - Math.max(0, legLiftA);
    const footBY = -2 * k - Math.max(0, legLiftB);

    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 3.8 * k;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * k, -12 * k);
    ctx.lineTo(footAX, footAY);
    ctx.moveTo(4 * k, -12 * k);
    ctx.lineTo(footBX, footBY);
    ctx.stroke();

    // Socks + sock bands
    ctx.strokeStyle = team.socks;
    ctx.lineWidth = 4.2 * k;
    ctx.beginPath();
    ctx.moveTo(-4 * k + stride * 1.5 * k, -7 * k);
    ctx.lineTo(footAX, footAY);
    ctx.moveTo(4 * k - stride * 1.5 * k, -7 * k);
    ctx.lineTo(footBX, footBY);
    ctx.stroke();

    ctx.strokeStyle = team.sockBand;
    ctx.lineWidth = 1.6 * k;
    ctx.beginPath();
    ctx.moveTo(footAX - 1.5 * k, footAY - 3.5 * k);
    ctx.lineTo(footAX + 1.5 * k, footAY - 3.5 * k);
    ctx.moveTo(footBX - 1.5 * k, footBY - 3.5 * k);
    ctx.lineTo(footBX + 1.5 * k, footBY - 3.5 * k);
    ctx.stroke();

    // Cleats with sole highlight
    ctx.fillStyle = '#0f172a';
    roundRectPath(ctx, footAX - 2.6 * k, footAY - 1 * k, 6.2 * k, 3.2 * k, 1.2 * k);
    ctx.fill();
    roundRectPath(ctx, footBX - 2.6 * k, footBY - 1 * k, 6.2 * k, 3.2 * k, 1.2 * k);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.fillRect(footAX - 1.6 * k, footAY - 0.5 * k, 3 * k, 0.9 * k);
    ctx.fillRect(footBX - 1.6 * k, footBY - 0.5 * k, 3 * k, 0.9 * k);

    // Shorts with trim side stripe
    ctx.fillStyle = shorts;
    roundRectPath(ctx, -8.2 * k, -17.5 * k, 16.4 * k, 7.6 * k, 2.2 * k);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.fillRect(-8 * k, -16.5 * k, 1.6 * k, 5.5 * k);
    ctx.fillRect(6.4 * k, -16.5 * k, 1.6 * k, 5.5 * k);

    // Jersey torso
    const bob = isDivingGk ? 0 : Math.abs(stride) * 1.5 * k;
    ctx.save();
    roundRectPath(ctx, -9.8 * k, -31.5 * k - bob, 19.6 * k, 16 * k, 4.2 * k);
    ctx.clip();
    ctx.fillStyle = shirt;
    ctx.fillRect(-10 * k, -32 * k - bob, 20 * k, 17 * k);

    if (isGk) {
      // GK chest V-chevron
      ctx.fillStyle = shirtDark;
      ctx.beginPath();
      ctx.moveTo(-10 * k, -28 * k - bob);
      ctx.lineTo(0, -21 * k - bob);
      ctx.lineTo(10 * k, -28 * k - bob);
      ctx.lineTo(10 * k, -24 * k - bob);
      ctx.lineTo(0, -17 * k - bob);
      ctx.lineTo(-10 * k, -24 * k - bob);
      ctx.closePath();
      ctx.fill();
    } else {
      // Vertical stripes + side shadow
      ctx.fillStyle = team.stripe;
      ctx.fillRect(-5.5 * k, -32 * k - bob, 3.2 * k, 17 * k);
      ctx.fillRect(2.3 * k, -32 * k - bob, 3.2 * k, 17 * k);
      ctx.fillStyle = shirtDark;
      ctx.fillRect(-9.8 * k, -32 * k - bob, 3.4 * k, 17 * k);
    }

    // Collar trim
    ctx.fillStyle = team.collar;
    ctx.beginPath();
    ctx.ellipse(0, -31.2 * k - bob, 4.5 * k, 2.1 * k, 0, 0, Math.PI);
    ctx.fill();
    ctx.restore();

    // Arms (normal run, kick balance, celebratory V-raise, or diving stretch)
    let armLX = -13 * k;
    let armLY = (-20 - stride * 3) * k - bob;
    let armRX = 13 * k;
    let armRY = (-20 + stride * 3) * k - bob;

    if (isDivingGk) {
      armLX = -8 * k;
      armLY = -44 * k;
      armRX = 8 * k;
      armRY = -44 * k;
    } else if (isCelebrating) {
      armLX = -13 * k;
      armLY = -41 * k - bob;
      armRX = 13 * k;
      armRY = -41 * k - bob;
    } else if (kickSwing > 1) {
      armLX = (-14 - dirX * 2) * k;
      armLY = -25 * k - bob;
      armRX = (14 - dirX * 2) * k;
      armRY = -19 * k - bob;
    }

    // Sleeves
    ctx.strokeStyle = isGk ? shirtDark : shirt;
    ctx.lineWidth = 4.4 * k;
    ctx.beginPath();
    ctx.moveTo(-9 * k, -28 * k - bob);
    ctx.lineTo(-9 * k + (armLX + 9 * k) * (isGk ? 0.8 : 0.45), -28 * k - bob + (armLY + 28 * k + bob) * (isGk ? 0.8 : 0.45));
    ctx.moveTo(9 * k, -28 * k - bob);
    ctx.lineTo(9 * k + (armRX - 9 * k) * (isGk ? 0.8 : 0.45), -28 * k - bob + (armRY + 28 * k + bob) * (isGk ? 0.8 : 0.45));
    ctx.stroke();

    // Forearms
    if (!isGk) {
      ctx.strokeStyle = p.skin;
      ctx.lineWidth = 3.1 * k;
      ctx.beginPath();
      ctx.moveTo(-9 * k + (armLX + 9 * k) * 0.42, -28 * k - bob + (armLY + 28 * k + bob) * 0.42);
      ctx.lineTo(armLX, armLY);
      ctx.moveTo(9 * k + (armRX - 9 * k) * 0.42, -28 * k - bob + (armRY + 28 * k + bob) * 0.42);
      ctx.lineTo(armRX, armRY);
      ctx.stroke();
    }

    if (isGk) {
      // Oversized padded GK gloves + dark wrist straps
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(armLX, armLY, 4.1 * k, 0, Math.PI * 2);
      ctx.arc(armRX, armRY, 4.1 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(armLX, armLY, 3.3 * k, 0, Math.PI * 2);
      ctx.arc(armRX, armRY, 3.3 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = team.gkAccent;
      ctx.beginPath();
      ctx.arc(armLX, armLY, 1.7 * k, 0, Math.PI * 2);
      ctx.arc(armRX, armRY, 1.7 * k, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jersey number with subtle drop shadow
    ctx.font = `900 ${Math.round(9.5 * k)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillText(String(p.number), 0.7 * k, -22.5 * k - bob);
    ctx.fillStyle = isGk ? '#ffffff' : team.numberColor;
    ctx.fillText(String(p.number), 0, -23.2 * k - bob);

    // Head + jaw shading
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(0, -37.2 * k - bob, 6.4 * k, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.beginPath();
    ctx.arc(0, -37.2 * k - bob, 6.4 * k, 0.25, Math.PI - 0.25);
    ctx.fill();

    // Hair styles
    ctx.fillStyle = p.hairColor;
    ctx.beginPath();
    ctx.arc(0, -39 * k - bob, 6.3 * k, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    if (p.hair === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-4.5 * k, -42 * k - bob);
      ctx.lineTo(-1.5 * k, -47.5 * k - bob);
      ctx.lineTo(1.5 * k, -43.5 * k - bob);
      ctx.lineTo(4.8 * k, -46.8 * k - bob);
      ctx.lineTo(5.5 * k, -40.5 * k - bob);
      ctx.fill();
    } else if (p.hair === 'swept') {
      ctx.beginPath();
      ctx.ellipse(dirX * 1.6 * k, -42.5 * k - bob, 5.2 * k, 2.6 * k, dirX * -0.25, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.hair === 'fade') {
      ctx.fillRect(-5.4 * k, -43.2 * k - bob, 10.8 * k, 2.8 * k);
    } else if (p.hair === 'band') {
      ctx.fillStyle = team.trim;
      ctx.fillRect(-6.1 * k, -40.8 * k - bob, 12.2 * k, 2.1 * k);
    }

    // Eye & brow facing direction
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(dirX * 2.3 * k, -36.8 * k - bob, 1.15 * k, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Floating beveled controlled indicator above head
    if (isControlled && screen !== SCREEN_FULLTIME && state.phase !== PHASE_GOAL) {
      const bobArrow = Math.sin(state.elapsed * 6) * 2;
      const topY = pos.groundY - 54 * k + bobArrow;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.beginPath();
      ctx.moveTo(pos.x, topY + 8);
      ctx.lineTo(pos.x - 6.5, topY - 2);
      ctx.lineTo(pos.x + 6.5, topY - 2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(pos.x, topY + 6);
      ctx.lineTo(pos.x - 5.2, topY - 2);
      ctx.lineTo(pos.x + 5.2, topY - 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawImpactRings(rings) {
    for (let i = 0; i < rings.length; i += 1) {
      const ring = rings[i];
      const pos = project(ring.x, ring.y, ring.z);
      const alpha = Math.max(0, ring.life / ring.maxLife) * 0.72;
      ctx.save();
      ctx.strokeStyle = ring.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, ring.radius * pos.scale, ring.radius * pos.scale * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBall(ball) {
    // Tapered glowing comet motion trail + flanking air speed-lines
    if (ball.trail.length >= 2) {
      const pts = [];
      for (let i = 0; i < ball.trail.length; i += 1) {
        pts.push(project(ball.trail[i].x, ball.trail[i].y, ball.trail[i].z));
      }
      pts.push(project(ball.x, ball.y, ball.z));

      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < pts.length; i += 1) {
        const t = i / (pts.length - 1);
        const a = pts[i - 1];
        const b = pts[i];
        const yOffA = -6 * a.scale;
        const yOffB = -6 * b.scale;

        ctx.strokeStyle = `rgba(249, 115, 22, ${(t * 0.28).toFixed(3)})`;
        ctx.lineWidth = (2 + 12 * t) * b.scale;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + yOffA);
        ctx.lineTo(b.x, b.y + yOffB);
        ctx.stroke();

        ctx.strokeStyle = `rgba(253, 224, 71, ${(t * 0.45).toFixed(3)})`;
        ctx.lineWidth = (1 + 6.5 * t) * b.scale;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + yOffA);
        ctx.lineTo(b.x, b.y + yOffB);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 255, 255, ${(t * 0.58).toFixed(3)})`;
        ctx.lineWidth = (0.5 + 2.6 * t) * b.scale;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y + yOffA);
        ctx.lineTo(b.x, b.y + yOffB);
        ctx.stroke();
      }

      // Flanking air speed lines
      const tail = pts[Math.max(0, pts.length - 5)];
      const head = pts[pts.length - 1];
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      ctx.lineWidth = 1.4;
      for (const offset of [-10, 10]) {
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y - 6 * tail.scale + offset);
        ctx.lineTo(head.x - 10, head.y - 6 * head.scale + offset);
        ctx.stroke();
      }
      ctx.restore();
    }

    const pos = project(ball.x, ball.y, ball.z);
    const s = pos.scale;
    const heightScale = Math.max(0.42, 1 - ball.z / 120);

    // Ball shadow on grass
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.38 * heightScale).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.groundY + 1.5, 9.6 * s * heightScale, 4.4 * s * heightScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sphere
    const r = 9.2 * s;
    ctx.save();
    ctx.translate(pos.x, pos.y - r * 0.65);

    const sphereGrad = ctx.createRadialGradient(-r * 0.32, -r * 0.32, r * 0.1, 0, 0, r);
    sphereGrad.addColorStop(0, '#ffffff');
    sphereGrad.addColorStop(0.65, '#f1f5f9');
    sphereGrad.addColorStop(1, '#94a3b8');
    ctx.fillStyle = sphereGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating pentagon patches
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(ball.angle);
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Specular highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.32, r * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawParticles(particles) {
    for (let i = 0; i < particles.length; i += 1) {
      const pt = particles[i];
      const pos = project(pt.x, pt.y, pt.z);
      const alpha = Math.max(0, Math.min(1, pt.life / 0.35));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'confetti') {
        ctx.fillRect(-pt.size * 0.55, -pt.size * 0.28, pt.size * 1.1, pt.size * 0.56);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.fillRect(-pt.size * 0.55, -pt.size * 0.28, pt.size * 0.45, pt.size * 0.24);
      } else if (pt.kind === 'spark') {
        ctx.fillRect(-pt.size * 1.4, -pt.size * 0.28, pt.size * 2.8, pt.size * 0.56);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawCelebratoryScreenConfetti(state) {
    ctx.save();
    for (let i = 0; i < OVERLAY_CONFETTI.length; i += 1) {
      const c = OVERLAY_CONFETTI[i];
      const driftX = Math.sin(state.elapsed * 2.2 + c.phase) * 8;
      const driftY = Math.cos(state.elapsed * 1.7 + c.phase) * 5;
      ctx.save();
      ctx.translate(c.x + driftX, c.y + driftY);
      ctx.rotate(c.rot + state.elapsed * 1.6);
      ctx.fillStyle = c.color;
      ctx.globalAlpha = 0.88;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawCrest(cx, cy, teamIndex, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    if (teamIndex === 0) {
      // Garuda FC pointed shield + golden spread-wing emblem
      ctx.fillStyle = '#7f1d1d';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, -7);
      ctx.lineTo(8, 5);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 5);
      ctx.lineTo(-10, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-8, -1);
      ctx.lineTo(-2, -6);
      ctx.lineTo(0, -3);
      ctx.lineTo(2, -6);
      ctx.lineTo(8, -1);
      ctx.lineTo(3, 5);
      ctx.lineTo(0, 8);
      ctx.lineTo(-3, 5);
      ctx.closePath();
      ctx.fill();
    } else {
      // Komodo United heater shield + emerald crest
      ctx.fillStyle = '#064e3b';
      ctx.strokeStyle = '#a3e635';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, -7);
      ctx.lineTo(8, 5);
      ctx.lineTo(0, 12);
      ctx.lineTo(-8, 5);
      ctx.lineTo(-10, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.moveTo(-6, -3);
      ctx.lineTo(0, -7);
      ctx.lineTo(6, -3);
      ctx.lineTo(4, 5);
      ctx.lineTo(0, 8);
      ctx.lineTo(-4, 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGlossButton(rect, label, hovered, primary = true) {
    ctx.save();
    if (primary) {
      ctx.shadowColor = 'rgba(250, 204, 21, 0.45)';
      ctx.shadowBlur = hovered ? 20 : 12;
      const g = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
      g.addColorStop(0, hovered ? '#fef08a' : '#fde047');
      g.addColorStop(0.55, '#facc15');
      g.addColorStop(1, '#d97706');
      ctx.fillStyle = g;
      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 12);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // Top gloss sheen
      ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
      roundRectPath(ctx, rect.x + 4, rect.y + 3, rect.w - 8, rect.h * 0.42, 9);
      ctx.fill();

      ctx.fillStyle = '#18100a';
      ctx.font = `900 18px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    } else {
      ctx.fillStyle = hovered ? '#38bdf8' : 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hovered ? '#0f172a' : '#ffffff';
      ctx.font = `800 17px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    }
    ctx.restore();
  }

  function drawScoreboard(state, screen, muted, pointer) {
    const barW = 620;
    const barH = 50;
    const barX = (VIEW.width - barW) / 2;
    const barY = 10;

    // Outer glass chassis
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
    roundRectPath(ctx, barX, barY, barW, barH, 11);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.4;
    roundRectPath(ctx, barX, barY, barW, barH, 11);
    ctx.stroke();

    // Home team pill
    const homeGrad = ctx.createLinearGradient(barX + 5, barY, barX + 216, barY + barH);
    homeGrad.addColorStop(0, '#dc2626');
    homeGrad.addColorStop(1, '#991b1b');
    ctx.fillStyle = homeGrad;
    roundRectPath(ctx, barX + 5, barY + 5, 212, barH - 10, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRectPath(ctx, barX + 5, barY + 5, 212, (barH - 10) * 0.45, 8);
    ctx.fill();

    drawCrest(barX + 24, barY + barH / 2, 0, 0.95);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 15px ${DISPLAY_FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARUDA FC', barX + 41, barY + barH / 2 + 1);

    // Home score box
    ctx.fillStyle = '#070a12';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, barX + 174, barY + 8, 36, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = `900 22px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(state.score[0]), barX + 192, barY + barH / 2 + 1);

    // Center clock & period badge
    const periodLabel =
      screen === SCREEN_TITLE
        ? 'KICKOFF'
        : screen === SCREEN_FULLTIME
          ? 'FULL TIME'
          : state.phase === PHASE_GOAL
            ? 'GOAL!'
            : '● LIVE';
    ctx.fillStyle = state.phase === PHASE_GOAL ? '#f87171' : screen === SCREEN_PLAY ? '#4ade80' : PALETTE.gold;
    ctx.font = `800 9.5px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(periodLabel, VIEW.width / 2, barY + 13);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 23px ${DISPLAY_FONT}`;
    ctx.fillText(formatClock(state.clock), VIEW.width / 2, barY + 34);

    // Away team pill
    const awayGrad = ctx.createLinearGradient(barX + barW - 217, barY, barX + barW - 5, barY + barH);
    awayGrad.addColorStop(0, '#14532d');
    awayGrad.addColorStop(1, '#16a34a');
    ctx.fillStyle = awayGrad;
    roundRectPath(ctx, barX + barW - 217, barY + 5, 212, barH - 10, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    roundRectPath(ctx, barX + barW - 217, barY + 5, 212, (barH - 10) * 0.45, 8);
    ctx.fill();

    // Away score box
    ctx.fillStyle = '#070a12';
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.4)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, barX + barW - 210, barY + 8, 36, 34, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 22px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(state.score[1]), barX + barW - 192, barY + barH / 2 + 1);

    drawCrest(barX + barW - 24, barY + barH / 2, 1, 0.95);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 15px ${DISPLAY_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('KOMODO UTD', barX + barW - 41, barY + barH / 2 + 1);

    // Slim momentum / possession bar underneath
    const momW = 340;
    const momH = 5;
    const momX = (VIEW.width - momW) / 2;
    const momY = barY + barH + 4;
    const homePct = (state.possession ? state.possession[0] : 50) / 100;

    ctx.fillStyle = 'rgba(9, 13, 24, 0.85)';
    roundRectPath(ctx, momX - 2, momY - 1, momW + 4, momH + 2, 3);
    ctx.fill();

    ctx.fillStyle = '#dc2626';
    roundRectPath(ctx, momX, momY, momW * homePct, momH, 2.5);
    ctx.fill();
    ctx.fillStyle = '#16a34a';
    roundRectPath(ctx, momX + momW * homePct, momY, momW * (1 - homePct), momH, 2.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(momX + momW * homePct - 1, momY - 1, 2, momH + 2);

    // Top-right Mute & Pause vector icon glass buttons
    const drawIconButton = (rect, isMuteBtn, active) => {
      const hovered = pointInRect(pointer, rect);
      ctx.fillStyle = hovered ? 'rgba(250, 204, 21, 0.25)' : 'rgba(9, 13, 24, 0.88)';
      ctx.strokeStyle = active ? '#f87171' : 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 9);
      ctx.fill();
      ctx.stroke();

      const cx = rect.x + rect.w / 2;
      const cy = rect.y + rect.h / 2;
      if (isMuteBtn) {
        ctx.fillStyle = active ? '#fca5a5' : '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy - 3);
        ctx.lineTo(cx - 4, cy - 3);
        ctx.lineTo(cx + 2, cy - 7);
        ctx.lineTo(cx + 2, cy + 7);
        ctx.lineTo(cx - 4, cy + 3);
        ctx.lineTo(cx - 9, cy + 3);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = active ? '#f87171' : '#fde047';
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        if (active) {
          ctx.beginPath();
          ctx.moveTo(cx + 5, cy - 4);
          ctx.lineTo(cx + 11, cy + 4);
          ctx.moveTo(cx + 11, cy - 4);
          ctx.lineTo(cx + 5, cy + 4);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(cx + 3, cy, 4.5, -0.7, 0.7);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx + 3, cy, 8, -0.7, 0.7);
          ctx.stroke();
        }
      } else {
        ctx.fillStyle = '#f8fafc';
        roundRectPath(ctx, cx - 6, cy - 7, 4, 14, 1.2);
        ctx.fill();
        roundRectPath(ctx, cx + 2, cy - 7, 4, 14, 1.2);
        ctx.fill();
      }
    };

    drawIconButton(UI_BUTTONS.mute, true, muted);
    drawIconButton(UI_BUTTONS.pause, false, false);
  }

  function drawTitleOverlay(pointer) {
    // Crowning golden Garuda crest above layered athletic title (over stands/sky)
    drawCrest(VIEW.width / 2, 88, 0, 1.04);

    // Soft dark horizontal radial halo behind title so gold pops over crowd
    ctx.save();
    ctx.translate(VIEW.width / 2, 126);
    ctx.scale(260 / 44, 1);
    const titleHalo = ctx.createRadialGradient(0, 0, 4, 0, 0, 44);
    titleHalo.addColorStop(0, 'rgba(9, 12, 26, 0.72)');
    titleHalo.addColorStop(0.65, 'rgba(9, 12, 26, 0.36)');
    titleHalo.addColorStop(1, 'rgba(9, 12, 26, 0)');
    ctx.fillStyle = titleHalo;
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 900 46px ${DISPLAY_FONT}`;

    // Warm sunset halo + 3D extrusion + dark contour + metallic gold gradient
    ctx.shadowColor = 'rgba(249, 115, 22, 0.55)';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#140b24';
    ctx.fillText('GARUDA STRIKERS', VIEW.width / 2 + 3, 127);

    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#0f081c';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeText('GARUDA STRIKERS', VIEW.width / 2, 123);

    const titleGrad = ctx.createLinearGradient(0, 102, 0, 146);
    titleGrad.addColorStop(0, '#ffffff');
    titleGrad.addColorStop(0.45, '#fde047');
    titleGrad.addColorStop(1, '#f59e0b');
    ctx.fillStyle = titleGrad;
    ctx.fillText('GARUDA STRIKERS', VIEW.width / 2, 123);
    ctx.restore();

    // Sleek angled glass-and-gold subtitle ribbon
    const ribW = 470;
    const ribH = 26;
    const ribX = (VIEW.width - ribW) / 2;
    const ribY = 152;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.84)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ribX + 12, ribY);
    ctx.lineTo(ribX + ribW, ribY);
    ctx.lineTo(ribX + ribW - 12, ribY + ribH);
    ctx.lineTo(ribX, ribY + ribH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `800 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★  5v5 SUNSET STADIUM CUP  •  GARUDA FC vs KOMODO UNITED  ★', VIEW.width / 2, ribY + ribH / 2 + 0.5);

    // Polished bottom controls hint bar with dynamically centered keycap pills
    const hints = [
      ['WASD / ARROWS', 'Move'],
      ['SPACE / CLICK', 'Shoot'],
      ['Z / C', 'Pass'],
      ['TAB', 'Switch'],
      ['P', 'Pause'],
      ['M', 'Mute'],
    ];
    const measured = [];
    let totalW = 0;
    for (let i = 0; i < hints.length; i += 1) {
      const [key, act] = hints[i];
      ctx.font = `800 10.5px ${FONT}`;
      const kw = ctx.measureText(key).width + 14;
      ctx.font = `600 12.5px ${FONT}`;
      const aw = ctx.measureText(act).width;
      measured.push({ key, act, kw, aw });
      totalW += kw + 7 + aw + (i < hints.length - 1 ? 20 : 0);
    }

    const stripW = Math.ceil(totalW) + 44;
    const stripH = 36;
    const stripX = (VIEW.width - stripW) / 2;
    const stripY = 582;

    ctx.fillStyle = 'rgba(9, 13, 24, 0.88)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.3;
    roundRectPath(ctx, stripX, stripY, stripW, stripH, 10);
    ctx.fill();
    ctx.stroke();

    let cursorX = stripX + 22;
    const cy = stripY + stripH / 2;
    for (let i = 0; i < measured.length; i += 1) {
      const { key, act, kw, aw } = measured[i];
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
      ctx.lineWidth = 1;
      roundRectPath(ctx, cursorX, cy - 10, kw, 20, 5);
      ctx.fill();
      ctx.stroke();

      ctx.font = `800 10.5px ${FONT}`;
      ctx.fillStyle = '#fde047';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(key, cursorX + kw / 2, cy + 0.5);

      cursorX += kw + 7;
      ctx.fillStyle = '#e2e8f0';
      ctx.font = `600 12.5px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(act, cursorX, cy + 0.5);
      cursorX += aw + 20;
    }

    drawGlossButton(UI_BUTTONS.kickoff, '▶  KICK OFF  (SPACE / CLICK)', pointInRect(pointer, UI_BUTTONS.kickoff), true);
  }

  function drawGoalBanner(state) {
    const scoringTeam = state.lastGoal ? state.lastGoal.team : 0;
    const team = TEAMS[scoringTeam];
    const num = state.lastGoal ? state.lastGoal.number : 10;

    // Soft dark-crimson/navy horizontal radial backdrop behind GOAL! for explosive contrast
    ctx.save();
    ctx.translate(VIEW.width / 2, 146);
    ctx.scale(280 / 64, 1);
    const goalBackdrop = ctx.createRadialGradient(0, 0, 6, 0, 0, 64);
    goalBackdrop.addColorStop(0, 'rgba(12, 8, 26, 0.62)');
    goalBackdrop.addColorStop(0.65, 'rgba(12, 8, 26, 0.34)');
    goalBackdrop.addColorStop(1, 'rgba(12, 8, 26, 0)');
    ctx.fillStyle = goalBackdrop;
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dramatic warm radial light flash & broadcast sunburst rays
    const flashAlpha = Math.max(0.28, state.goalFlash || 0.5);
    const flash = ctx.createRadialGradient(VIEW.width / 2, 152, 10, VIEW.width / 2, 152, 420);
    flash.addColorStop(0, `rgba(255, 248, 205, ${(0.55 * flashAlpha).toFixed(2)})`);
    flash.addColorStop(0.4, `rgba(250, 204, 21, ${(0.24 * flashAlpha).toFixed(2)})`);
    flash.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = flash;
    ctx.fillRect(0, 64, VIEW.width, 320);

    ctx.save();
    ctx.translate(VIEW.width / 2, 146);
    for (let i = 0; i < 12; i += 1) {
      ctx.rotate((Math.PI * 2) / 12);
      ctx.fillStyle = 'rgba(255, 245, 190, 0.08)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14, -220);
      ctx.lineTo(14, -220);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Flanking speed slashes
    ctx.save();
    ctx.fillStyle = scoringTeam === 0 ? '#facc15' : '#4ade80';
    for (const side of [-1, 1]) {
      for (let s = 0; s < 3; s += 1) {
        const sx = VIEW.width / 2 + side * (186 + s * 22);
        const sy = 128 + s * 10;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + side * 34, sy - 6);
        ctx.lineTo(sx + side * 28, sy + 2);
        ctx.lineTo(sx - side * 6, sy + 6);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Huge kinetic GOAL! typography
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `italic 900 102px ${DISPLAY_FONT}`;

    ctx.fillStyle = '#090d1a';
    ctx.fillText('GOAL!', VIEW.width / 2 + 5, 152);

    ctx.strokeStyle = '#090d1a';
    ctx.lineWidth = 13;
    ctx.lineJoin = 'round';
    ctx.strokeText('GOAL!', VIEW.width / 2, 146);

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4.2;
    ctx.strokeText('GOAL!', VIEW.width / 2, 146);

    const gGrad = ctx.createLinearGradient(0, 98, 0, 192);
    gGrad.addColorStop(0, '#ffffff');
    gGrad.addColorStop(0.45, scoringTeam === 0 ? '#fde047' : '#bbf7d0');
    gGrad.addColorStop(1, scoringTeam === 0 ? '#ef4444' : '#22c55e');
    ctx.fillStyle = gGrad;
    ctx.fillText('GOAL!', VIEW.width / 2, 146);
    ctx.restore();

    // Sleek angled team ribbon below GOAL!
    const ribW = 420;
    const ribH = 38;
    const ribX = (VIEW.width - ribW) / 2;
    const ribY = 198;
    ctx.fillStyle = 'rgba(9, 13, 24, 0.92)';
    ctx.strokeStyle = scoringTeam === 0 ? '#facc15' : '#4ade80';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ribX + 14, ribY);
    ctx.lineTo(ribX + ribW, ribY);
    ctx.lineTo(ribX + ribW - 14, ribY + ribH);
    ctx.lineTo(ribX, ribY + ribH);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawCrest(ribX + 36, ribY + ribH / 2, scoringTeam, 1.0);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 18px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${team.name}  #${num} SCORES!   •   ${state.score[0]} - ${state.score[1]}`, VIEW.width / 2 + 8, ribY + ribH / 2 + 1);
  }

  function drawTrophy(cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    // Golden sunburst aura behind trophy
    const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 86);
    glow.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
    glow.addColorStop(0.5, 'rgba(250, 204, 21, 0.22)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();

    // Curved handles
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(-18, -10, 11, Math.PI * 0.45, Math.PI * 1.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(18, -10, 11, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();

    // Cup bowl
    const cupGrad = ctx.createLinearGradient(-22, -26, 22, 12);
    cupGrad.addColorStop(0, '#fef9c3');
    cupGrad.addColorStop(0.45, '#facc15');
    cupGrad.addColorStop(1, '#b45309');
    ctx.fillStyle = cupGrad;
    ctx.beginPath();
    ctx.moveTo(-20, -24);
    ctx.lineTo(20, -24);
    ctx.quadraticCurveTo(18, 6, 6, 12);
    ctx.lineTo(-6, 12);
    ctx.quadraticCurveTo(-18, 6, -20, -24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Rim & stem
    ctx.fillStyle = '#fef08a';
    roundRectPath(ctx, -22, -27, 44, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#eab308';
    ctx.fillRect(-5, 11, 10, 13);

    // Base pedestal
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, -18, 24, 36, 10, 3);
    ctx.fill();
    ctx.stroke();

    // 4-point star sparkles
    const stars = [
      [-32, -24, 5],
      [34, -18, 6],
      [-26, 14, 4],
      [28, 12, 4.5],
    ];
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < stars.length; i += 1) {
      const [sx, sy, sr] = stars[i];
      ctx.beginPath();
      ctx.moveTo(sx, sy - sr);
      ctx.lineTo(sx + sr * 0.28, sy - sr * 0.28);
      ctx.lineTo(sx + sr, sy);
      ctx.lineTo(sx + sr * 0.28, sy + sr * 0.28);
      ctx.lineTo(sx, sy + sr);
      ctx.lineTo(sx - sr * 0.28, sy + sr * 0.28);
      ctx.lineTo(sx - sr, sy);
      ctx.lineTo(sx - sr * 0.28, sy - sr * 0.28);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPausedModal(pointer) {
    ctx.fillStyle = 'rgba(8, 11, 20, 0.58)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const w = 440;
    const h = 290;
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2 - 12;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = `900 34px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MATCH PAUSED', VIEW.width / 2, y + 54);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('Move: WASD / Arrows  •  Shoot: Space / Click', VIEW.width / 2, y + 102);
    ctx.fillText('Pass: Z / C  •  Switch: Tab  •  Mute: M', VIEW.width / 2, y + 128);

    drawGlossButton(UI_BUTTONS.resume, 'RESUME  (P)', pointInRect(pointer, UI_BUTTONS.resume), true);
    drawGlossButton(UI_BUTTONS.restartPaused, 'RESTART MATCH  (R)', pointInRect(pointer, UI_BUTTONS.restartPaused), false);
  }

  function drawFulltimeModal(state, pointer) {
    // Bright celebratory subtle edge vignette (keep pitch & celebrating players bright!)
    const vig = ctx.createRadialGradient(VIEW.width / 2, 360, 220, VIEW.width / 2, 360, 740);
    vig.addColorStop(0, 'rgba(250, 204, 21, 0.08)');
    vig.addColorStop(1, 'rgba(12, 8, 28, 0.30)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    drawCelebratoryScreenConfetti(state);

    // Compact elevated Victory Card leaving left/right pitch players visible
    const w = 480;
    const h = 296;
    const x = (VIEW.width - w) / 2;
    const y = 264;

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = 'rgba(12, 17, 32, 0.90)';
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(250, 204, 21, 0.85)';
    ctx.lineWidth = 2.6;
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, x + 5, y + 5, w - 10, h - 10, 14);
    ctx.stroke();

    // Crowning Trophy graphic above card
    drawTrophy(VIEW.width / 2, 248);

    ctx.fillStyle = '#fde047';
    ctx.font = `800 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★   FULL TIME   ★', VIEW.width / 2, y + 48);

    const s0 = state.score[0];
    const s1 = state.score[1];
    const winnerLine =
      s0 > s1 ? 'GARUDA FC WINS!' : s1 > s0 ? 'KOMODO UNITED WINS!' : 'MATCH DRAW!';

    const wGrad = ctx.createLinearGradient(0, y + 66, 0, y + 106);
    wGrad.addColorStop(0, '#ffffff');
    wGrad.addColorStop(0.5, s1 > s0 ? '#bbf7d0' : '#fde047');
    wGrad.addColorStop(1, s1 > s0 ? '#22c55e' : '#f59e0b');
    ctx.fillStyle = wGrad;
    ctx.font = `900 36px ${DISPLAY_FONT}`;
    ctx.fillText(winnerLine, VIEW.width / 2, y + 86);

    // Big score strip with crests
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, x + 28, y + 120, w - 56, 78, 12);
    ctx.fill();
    ctx.stroke();

    drawCrest(x + 58, y + 159, 0, 1.3);
    ctx.fillStyle = '#fca5a5';
    ctx.font = `900 16px ${DISPLAY_FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('GARUDA FC', x + 78, y + 159);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 44px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${s0}  -  ${s1}`, VIEW.width / 2, y + 160);

    drawCrest(x + w - 58, y + 159, 1, 1.3);
    ctx.fillStyle = '#86efac';
    ctx.font = `900 16px ${DISPLAY_FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('KOMODO UTD', x + w - 78, y + 159);

    drawGlossButton(
      UI_BUTTONS.playAgain,
      'PLAY AGAIN  (R / CLICK)',
      pointInRect(pointer, UI_BUTTONS.playAgain),
      true,
    );
  }

  function draw(state, screen, options = {}) {
    const muted = Boolean(options.muted);
    const pointer = options.pointer ?? null;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);

    // Screen shake offset during goals
    ctx.save();
    if (state.shake && (state.shake.x !== 0 || state.shake.y !== 0)) {
      ctx.translate(state.shake.x, state.shake.y);
    }

    drawSunsetStadium(state);
    drawPitch(state, screen);

    drawGoalBack(true, state.ball.netBulgeLeft);
    drawGoalBack(false, state.ball.netBulgeRight);

    if (state.impactRings && state.impactRings.length > 0) {
      drawImpactRings(state.impactRings);
    }

    // Y-sort players and ball for clean 2.5D overlap
    const entities = [];
    for (let i = 0; i < state.players.length; i += 1) {
      entities.push({ kind: 'player', y: state.players[i].y, ref: state.players[i] });
    }
    entities.push({ kind: 'ball', y: state.ball.y, ref: state.ball });
    entities.sort((a, b) => a.y - b.y);

    for (let i = 0; i < entities.length; i += 1) {
      const ent = entities[i];
      if (ent.kind === 'player') {
        const p = ent.ref;
        drawPlayer(p, p.id === state.controlledId, p.id === state.passTargetId, state, screen);
      } else {
        drawBall(ent.ref);
      }
    }

    drawGoalFrontFrame(true);
    drawGoalFrontFrame(false);

    drawParticles(state.particles);
    if (state.phase === PHASE_GOAL && screen === SCREEN_PLAY) {
      drawCelebratoryScreenConfetti(state);
    }
    ctx.restore();

    // HUD & Screen overlays
    drawScoreboard(state, screen, muted, pointer);

    if (screen === SCREEN_TITLE) {
      drawTitleOverlay(pointer);
    } else if (state.phase === PHASE_GOAL && screen === SCREEN_PLAY) {
      drawGoalBanner(state);
    } else if (screen === SCREEN_PAUSED) {
      drawPausedModal(pointer);
    } else if (screen === SCREEN_FULLTIME) {
      drawFulltimeModal(state, pointer);
    }

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
