// High-craft 2D Canvas renderer for Garuda Strikers (zero external assets).
import {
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
import { PHASE_GOAL } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_FULLTIME = 'fulltime';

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
  return pt && pt.viewX >= rect.x && pt.viewX <= rect.x + rect.w && pt.viewY >= rect.y && pt.viewY <= rect.y + rect.h;
}

function buildCrowdData() {
  const rng = createRandom(42026);
  const colors = [
    '#ef4444', '#dc2626', '#f8fafc', '#fde047',
    '#22c55e', '#16a34a', '#1e293b', '#f97316', '#38bdf8',
  ];
  const crowd = [];
  const rows = 5;
  for (let row = 0; row < rows; row += 1) {
    const y = 136 + row * 12.5;
    const cols = 68;
    for (let col = 0; col < cols; col += 1) {
      const x = 44 + col * 17.6 + (row % 2) * 8 + (rng() - 0.5) * 4;
      const color = colors[Math.floor(rng() * colors.length)];
      const phase = rng() * Math.PI * 2;
      const amp = 0.6 + rng() * 0.8;
      crowd.push({ x, y, color, phase, amp });
    }
  }
  return crowd;
}

const CROWD = buildCrowdData();

const AD_BOARDS = [
  { label: 'GARUDA AIR', bg: '#b91c1c', fg: '#fef08a' },
  { label: 'SUNSET CUP', bg: '#1e1b4b', fg: '#fbbf24' },
  { label: 'KOMODO ENERGY', bg: '#15803d', fg: '#ecfdf5' },
  { label: 'NUSANTARA', bg: '#7c2d12', fg: '#fed7aa' },
  { label: 'STRIKER PRO', bg: '#0f172a', fg: '#38bdf8' },
  { label: 'GARUDA FC', bg: '#991b1b', fg: '#ffffff' },
];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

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

  function drawSunsetStadium(state) {
    // 1. Sunset gradient sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 230);
    skyGrad.addColorStop(0, '#160b2e');
    skyGrad.addColorStop(0.32, '#4c1d57');
    skyGrad.addColorStop(0.64, '#b83b4c');
    skyGrad.addColorStop(0.88, '#ee7c3b');
    skyGrad.addColorStop(1, '#fbbf5c');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, VIEW.width, 240);

    // 2. Setting sun glow on the horizon
    const sunX = 430;
    const sunY = 148;
    const sunGlow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 210);
    sunGlow.addColorStop(0, 'rgba(255, 243, 184, 0.85)');
    sunGlow.addColorStop(0.25, 'rgba(255, 180, 82, 0.42)');
    sunGlow.addColorStop(1, 'rgba(255, 110, 60, 0)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(140, 0, 580, 230);

    // 3. Soft sunset clouds
    ctx.fillStyle = 'rgba(255, 196, 152, 0.16)';
    const clouds = [
      [190, 58, 170, 18],
      [620, 42, 220, 20],
      [960, 66, 190, 16],
      [340, 92, 140, 12],
      [810, 96, 150, 13],
    ];
    for (let i = 0; i < clouds.length; i += 1) {
      const [cx, cy, cw, ch] = clouds[i];
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Distant city & stadium silhouette behind stands
    ctx.fillStyle = '#251436';
    ctx.beginPath();
    ctx.moveTo(0, 145);
    ctx.lineTo(70, 145);
    ctx.lineTo(70, 116);
    ctx.lineTo(106, 116);
    ctx.lineTo(106, 145);
    ctx.lineTo(190, 145);
    ctx.lineTo(190, 108);
    ctx.lineTo(222, 108);
    ctx.lineTo(222, 145);
    ctx.lineTo(1040, 145);
    ctx.lineTo(1040, 112);
    ctx.lineTo(1078, 112);
    ctx.lineTo(1078, 145);
    ctx.lineTo(1160, 145);
    ctx.lineTo(1160, 120);
    ctx.lineTo(1204, 120);
    ctx.lineTo(1204, 145);
    ctx.lineTo(1280, 145);
    ctx.lineTo(1280, 210);
    ctx.lineTo(0, 210);
    ctx.closePath();
    ctx.fill();

    // 5. Floodlight towers (4 towers)
    const towers = [148, 428, 852, 1132];
    for (let i = 0; i < towers.length; i += 1) {
      const tx = towers[i];
      // Volumetric light beam
      const beam = ctx.createLinearGradient(tx, 34, tx, 270);
      beam.addColorStop(0, 'rgba(255, 250, 224, 0.22)');
      beam.addColorStop(1, 'rgba(255, 250, 224, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(tx - 24, 38);
      ctx.lineTo(tx + 24, 38);
      ctx.lineTo(tx + 125, 270);
      ctx.lineTo(tx - 125, 270);
      ctx.closePath();
      ctx.fill();

      // Tower mast
      ctx.strokeStyle = '#312545';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tx - 8, 130);
      ctx.lineTo(tx - 3, 32);
      ctx.moveTo(tx + 8, 130);
      ctx.lineTo(tx + 3, 32);
      ctx.stroke();

      // Lamp bank housing
      ctx.fillStyle = '#1e1b2e';
      roundRectPath(ctx, tx - 26, 20, 52, 20, 3);
      ctx.fill();

      // Glowing bulbs
      ctx.fillStyle = '#fef9c3';
      for (let r = 0; r < 2; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          ctx.beginPath();
          ctx.arc(tx - 18 + c * 9, 26 + r * 8, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 6. Grandstand canopy & seating tiers
    ctx.fillStyle = '#191428';
    ctx.beginPath();
    ctx.moveTo(26, 126);
    ctx.lineTo(70, 96);
    ctx.lineTo(1210, 96);
    ctx.lineTo(1254, 126);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 215, 170, 0.2)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(70, 96);
    ctx.lineTo(1210, 96);
    ctx.stroke();

    // Seating bowl
    const standGrad = ctx.createLinearGradient(0, 122, 0, 206);
    standGrad.addColorStop(0, '#1e1b33');
    standGrad.addColorStop(1, '#111827');
    ctx.fillStyle = standGrad;
    ctx.fillRect(26, 124, 1228, 80);

    // 7. Animated crowd dots
    const excite = state.crowdExcitement;
    const isGoal = state.phase === PHASE_GOAL;
    for (let i = 0; i < CROWD.length; i += 1) {
      const c = CROWD[i];
      const wave = Math.sin(state.crowdPhase + c.phase);
      const jump = (isGoal ? 5.5 : 1.4 + excite * 2.2) * c.amp * Math.max(0, wave);
      const cy = c.y - jump;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x, cy, 3.1, 0, Math.PI * 2);
      ctx.fill();
      if (isGoal && wave > 0.35) {
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(c.x - 3, cy);
        ctx.lineTo(c.x - 5, cy - 4);
        ctx.moveTo(c.x + 3, cy);
        ctx.lineTo(c.x + 5, cy - 4);
        ctx.stroke();
      }
    }

    // 8. Perimeter LED sponsor boards
    ctx.fillStyle = '#0b101b';
    ctx.fillRect(24, 201, 1232, 22);
    const boardCount = AD_BOARDS.length * 2;
    const boardW = 1140 / boardCount;
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < boardCount; i += 1) {
      const ad = AD_BOARDS[i % AD_BOARDS.length];
      const bx = 70 + i * boardW;
      ctx.fillStyle = ad.bg;
      ctx.fillRect(bx + 1, 203, boardW - 2, 18);
      ctx.fillStyle = ad.fg;
      ctx.fillText(ad.label, bx + boardW / 2, 212.5);
    }
  }

  function drawPitch() {
    // Grass apron
    ctx.fillStyle = PALETTE.turfApron;
    ctx.fillRect(0, 222, VIEW.width, VIEW.height - 222);

    const tl = project(0, 0);
    const tr = project(PITCH.width, 0);
    const br = project(PITCH.width, PITCH.height);
    const bl = project(0, PITCH.height);

    // Clip pitch polygon and paint alternating mowing stripes
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.clip();

    const stripes = 12;
    const stripeW = PITCH.width / stripes;
    for (let i = 0; i < stripes; i += 1) {
      const x0 = i * stripeW;
      const x1 = (i + 1) * stripeW;
      const p0 = project(x0, 0);
      const p1 = project(x1, 0);
      const p2 = project(x1, PITCH.height);
      const p3 = project(x0, PITCH.height);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.turfA : PALETTE.turfB;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();
    }

    // Subtle stadium floodlight sheen across pitch center
    const sheen = ctx.createRadialGradient(VIEW.width / 2, 430, 40, VIEW.width / 2, 430, 560);
    sheen.addColorStop(0, 'rgba(255, 252, 220, 0.10)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 222, VIEW.width, VIEW.height - 222);
    ctx.restore();

    // Crisp white pitch lines
    ctx.strokeStyle = PALETTE.line;
    ctx.lineWidth = 2.6;

    const linePoly = (pts) => {
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        const p = project(pts[i][0], pts[i][1]);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
    };

    // Outer boundary
    linePoly([
      [0, 0],
      [PITCH.width, 0],
      [PITCH.width, PITCH.height],
      [0, PITCH.height],
      [0, 0],
    ]);

    // Halfway line
    linePoly([
      [PITCH.width / 2, 0],
      [PITCH.width / 2, PITCH.height],
    ]);

    // Center circle (projected points around circle)
    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2;
      const pt = project(
        PITCH.width / 2 + Math.cos(a) * PITCH.centerRadius,
        PITCH.height / 2 + Math.sin(a) * PITCH.centerRadius,
      );
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.stroke();

    // Center spot
    const centerPt = project(PITCH.width / 2, PITCH.height / 2);
    ctx.fillStyle = PALETTE.line;
    ctx.beginPath();
    ctx.ellipse(centerPt.x, centerPt.y, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Penalty & goal boxes (left and right)
    const penTop = (PITCH.height - PITCH.penaltyHeight) / 2;
    const penBot = (PITCH.height + PITCH.penaltyHeight) / 2;
    const sixTop = (PITCH.height - PITCH.goalBoxHeight) / 2;
    const sixBot = (PITCH.height + PITCH.goalBoxHeight) / 2;

    // Left penalty & 6-yard box
    linePoly([[0, penTop], [PITCH.penaltyWidth, penTop], [PITCH.penaltyWidth, penBot], [0, penBot]]);
    linePoly([[0, sixTop], [PITCH.goalBoxWidth, sixTop], [PITCH.goalBoxWidth, sixBot], [0, sixBot]]);

    // Right penalty & 6-yard box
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

    // Penalty spots
    for (const px of [112, PITCH.width - 112]) {
      const sp = project(px, PITCH.height / 2);
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y, 3.6, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Penalty arcs
    const drawArc = (cx, startAng, endAng) => {
      ctx.beginPath();
      for (let i = 0; i <= 20; i += 1) {
        const a = startAng + (endAng - startAng) * (i / 20);
        const pt = project(cx + Math.cos(a) * 66, PITCH.height / 2 + Math.sin(a) * 66);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    };
    drawArc(112, -0.68, 0.68);
    drawArc(PITCH.width - 112, Math.PI - 0.68, Math.PI + 0.68);
  }

  function drawGoalBack(isLeft, bulge) {
    const gx = isLeft ? 0 : PITCH.width;
    const bx = isLeft ? -PITCH.goalDepth - bulge * 8 : PITCH.width + PITCH.goalDepth + bulge * 8;
    const h = PITCH.goalHeight;

    const fTopG = project(gx, GOAL_TOP, 0);
    const fBotG = project(gx, GOAL_BOTTOM, 0);
    const fTopU = project(gx, GOAL_TOP, h);
    const fBotU = project(gx, GOAL_BOTTOM, h);

    const bTopG = project(bx, GOAL_TOP + 4, 0);
    const bBotG = project(bx, GOAL_BOTTOM - 4, 0);
    const bTopU = project(bx, GOAL_TOP + 4, h * 0.9);
    const bBotU = project(bx, GOAL_BOTTOM - 4, h * 0.9);

    // Goal shadow on grass
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.moveTo(fTopG.x, fTopG.y);
    ctx.lineTo(bTopG.x, bTopG.y);
    ctx.lineTo(bBotG.x, bBotG.y);
    ctx.lineTo(fBotG.x, fBotG.y);
    ctx.closePath();
    ctx.fill();

    // Netting panels (back, far side, top)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.beginPath();
    ctx.moveTo(bTopG.x, bTopG.y);
    ctx.lineTo(bTopU.x, bTopU.y);
    ctx.lineTo(bBotU.x, bBotU.y);
    ctx.lineTo(bBotG.x, bBotG.y);
    ctx.closePath();
    ctx.fill();

    // Net mesh lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    const rows = 5;
    for (let r = 0; r <= rows; r += 1) {
      const t = r / rows;
      // Horizontal back net lines
      ctx.moveTo(bTopG.x + (bTopU.x - bTopG.x) * t, bTopG.y + (bTopU.y - bTopG.y) * t);
      ctx.lineTo(bBotG.x + (bBotU.x - bBotG.x) * t, bBotG.y + (bBotU.y - bBotG.y) * t);
      // Side net lines
      ctx.moveTo(fTopG.x + (fTopU.x - fTopG.x) * t, fTopG.y + (fTopU.y - fTopG.y) * t);
      ctx.lineTo(bTopG.x + (bTopU.x - bTopG.x) * t, bTopG.y + (bTopU.y - bTopG.y) * t);
      ctx.moveTo(fBotG.x + (fBotU.x - fBotG.x) * t, fBotG.y + (fBotU.y - fBotG.y) * t);
      ctx.lineTo(bBotG.x + (bBotU.x - bBotG.x) * t, bBotG.y + (bBotU.y - bBotG.y) * t);
    }
    const cols = 7;
    for (let c = 0; c <= cols; c += 1) {
      const t = c / cols;
      // Vertical back net lines
      ctx.moveTo(bTopG.x + (bBotG.x - bTopG.x) * t, bTopG.y + (bBotG.y - bTopG.y) * t);
      ctx.lineTo(bTopU.x + (bBotU.x - bTopU.x) * t, bTopU.y + (bBotU.y - bTopU.y) * t);
      // Roof net lines
      ctx.moveTo(fTopU.x + (fBotU.x - fTopU.x) * t, fTopU.y + (fBotU.y - fTopU.y) * t);
      ctx.lineTo(bTopU.x + (bBotU.x - bTopU.x) * t, bTopU.y + (bBotU.y - bTopU.y) * t);
    }
    ctx.stroke();

    // Back stanchions
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.lineWidth = 2.6;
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

    // Far post (y = GOAL_TOP)
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fTopG.x, fTopG.y);
    ctx.lineTo(fTopU.x, fTopU.y);
    ctx.stroke();
  }

  function drawGoalFrontFrame(isLeft) {
    const gx = isLeft ? 0 : PITCH.width;
    const h = PITCH.goalHeight;
    const fTopU = project(gx, GOAL_TOP, h);
    const fBotG = project(gx, GOAL_BOTTOM, 0);
    const fBotU = project(gx, GOAL_BOTTOM, h);

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fTopU.x, fTopU.y);
    ctx.lineTo(fBotU.x, fBotU.y);
    ctx.lineTo(fBotG.x, fBotG.y);
    ctx.stroke();
  }

  function drawPlayer(p, isControlled, isPassTarget, state) {
    const pos = project(p.x, p.y, 0);
    const s = pos.scale;
    const team = TEAMS[p.team];
    const isGk = p.role === 'gk';
    const shirt = isGk ? team.gkShirt : team.shirt;
    const shirtDark = isGk ? team.gkShirtDark : team.shirtDark;
    const shorts = isGk ? team.gkShorts : team.shorts;

    // Ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.groundY + 1, 13 * s, 5.5 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Controlled player indicator ring + aim arrow
    if (isControlled && state.phase !== PHASE_GOAL) {
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.groundY, 17 * s, 7.5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Aim chevron on ground
      const ax = pos.x + Math.cos(p.facing) * 23 * s;
      const ay = pos.groundY + Math.sin(p.facing) * 10 * s;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(ax, ay, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (isPassTarget && state.ball.ownerId === state.controlledId) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.groundY, 15 * s, 6.5 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const speed = Math.hypot(p.vx, p.vy);
    const stride = speed > 14 ? Math.sin(p.runPhase) : 0;
    const kickSwing = p.kickTimer > 0 ? Math.sin((p.kickTimer / 0.22) * Math.PI) * 7 : 0;
    const dirX = Math.cos(p.facing) >= 0 ? 1 : -1;

    ctx.save();
    ctx.translate(pos.x, pos.groundY);
    if (isGk && p.diveTimer > 0) {
      ctx.rotate(p.diveDirY * 0.58);
    }

    // Legs & boots
    const legLiftA = stride * 4.5 * s;
    const legLiftB = -stride * 4.5 * s + kickSwing * s;
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 3.8 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4 * s, -12 * s);
    ctx.lineTo(-4 * s + stride * 3 * s, -2 * s - Math.max(0, legLiftA));
    ctx.moveTo(4 * s, -12 * s);
    ctx.lineTo(4 * s - stride * 3 * s + kickSwing * dirX * s, -2 * s - Math.max(0, legLiftB));
    ctx.stroke();

    // Socks
    ctx.strokeStyle = team.socks;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(-4 * s + stride * 1.5 * s, -6 * s);
    ctx.lineTo(-4 * s + stride * 3 * s, -2 * s - Math.max(0, legLiftA));
    ctx.moveTo(4 * s - stride * 1.5 * s, -6 * s);
    ctx.lineTo(4 * s - stride * 3 * s + kickSwing * dirX * s, -2 * s - Math.max(0, legLiftB));
    ctx.stroke();

    // Boots
    ctx.fillStyle = '#111827';
    ctx.fillRect(-6 * s + stride * 3 * s, -3 * s - Math.max(0, legLiftA), 5.5 * s, 3 * s);
    ctx.fillRect(1.5 * s - stride * 3 * s + kickSwing * dirX * s, -3 * s - Math.max(0, legLiftB), 5.5 * s, 3 * s);

    // Shorts
    ctx.fillStyle = shorts;
    roundRectPath(ctx, -8 * s, -17 * s, 16 * s, 7.5 * s, 2 * s);
    ctx.fill();

    // Jersey torso
    const bob = Math.abs(stride) * 1.6 * s;
    ctx.fillStyle = shirt;
    roundRectPath(ctx, -9.5 * s, -31 * s - bob, 19 * s, 16 * s, 4 * s);
    ctx.fill();

    // Shirt shoulder / side shading
    ctx.fillStyle = shirtDark;
    ctx.fillRect(-9.5 * s, -31 * s - bob, 4 * s, 14 * s);

    // Arms (GK wears white/bright gloves)
    ctx.strokeStyle = p.skin;
    ctx.lineWidth = 3.2 * s;
    ctx.beginPath();
    ctx.moveTo(-9 * s, -28 * s - bob);
    ctx.lineTo(-13 * s, -20 * s - bob - stride * 3 * s);
    ctx.moveTo(9 * s, -28 * s - bob);
    ctx.lineTo(13 * s, -20 * s - bob + stride * 3 * s);
    ctx.stroke();

    if (isGk) {
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(-13 * s, -20 * s - bob - stride * 3 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.arc(13 * s, -20 * s - bob + stride * 3 * s, 3.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Jersey number on shirt
    ctx.fillStyle = isGk ? '#ffffff' : team.numberColor;
    ctx.font = `800 ${Math.round(10 * s)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), 0, -23 * s - bob);

    // Head
    ctx.fillStyle = p.skin;
    ctx.beginPath();
    ctx.arc(0, -37 * s - bob, 6.4 * s, 0, Math.PI * 2);
    ctx.fill();

    // Hair style variations
    ctx.fillStyle = p.hairColor;
    ctx.beginPath();
    ctx.arc(0, -38.8 * s - bob, 6.2 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    if (p.hair === 'spiky') {
      ctx.beginPath();
      ctx.moveTo(-4 * s, -42 * s - bob);
      ctx.lineTo(-1 * s, -47 * s - bob);
      ctx.lineTo(2 * s, -43 * s - bob);
      ctx.lineTo(5 * s, -46 * s - bob);
      ctx.lineTo(5 * s, -40 * s - bob);
      ctx.fill();
    } else if (p.hair === 'band') {
      ctx.fillStyle = team.trim;
      ctx.fillRect(-6 * s, -40.5 * s - bob, 12 * s, 2 * s);
    }

    // Eyes facing direction
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(dirX * 2.2 * s, -36.5 * s - bob, 1.1 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Floating indicator arrow over controlled player
    if (isControlled) {
      const topY = pos.groundY - 50 * s;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(pos.x, topY + 6);
      ctx.lineTo(pos.x - 5.5, topY - 2);
      ctx.lineTo(pos.x + 5.5, topY - 2);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBall(ball) {
    // Trail
    for (let i = 0; i < ball.trail.length; i += 1) {
      const tPt = ball.trail[i];
      const tp = project(tPt.x, tPt.y, tPt.z);
      const alpha = ((i + 1) / ball.trail.length) * 0.34;
      const rad = (3 + 4 * ((i + 1) / ball.trail.length)) * tp.scale;
      ctx.fillStyle = `rgba(253, 224, 71, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(tp.x, tp.y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    const pos = project(ball.x, ball.y, ball.z);
    const s = pos.scale;
    const heightScale = Math.max(0.45, 1 - ball.z / 120);

    // Shadow on grass
    ctx.fillStyle = `rgba(0, 0, 0, ${(0.36 * heightScale).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.groundY + 1, 8.5 * s * heightScale, 4 * s * heightScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sphere
    const r = 7.8 * s;
    ctx.save();
    ctx.translate(pos.x, pos.y - r * 0.65);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating soccer pentagon patches
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(ball.angle);
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Shading & outline
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.3, r * 0.24, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawParticles(particles) {
    for (let i = 0; i < particles.length; i += 1) {
      const pt = particles[i];
      const pos = project(pt.x, pt.y, pt.z);
      const alpha = Math.max(0, Math.min(1, pt.life / 0.4));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pos.x, pos.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      if (pt.kind === 'confetti') {
        ctx.fillRect(-pt.size * 0.5, -pt.size * 0.28, pt.size, pt.size * 0.56);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawCrest(cx, cy, teamIndex) {
    ctx.save();
    ctx.translate(cx, cy);
    if (teamIndex === 0) {
      // Garuda wing emblem
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(-10, 4);
      ctx.lineTo(0, -10);
      ctx.lineTo(10, -2);
      ctx.lineTo(3, 8);
      ctx.lineTo(-4, 2);
      ctx.closePath();
      ctx.fill();
    } else {
      // Komodo shield emblem
      ctx.fillStyle = '#bbf7d0';
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(9, -4);
      ctx.lineTo(6, 7);
      ctx.lineTo(0, 10);
      ctx.lineTo(-6, 7);
      ctx.lineTo(-9, -4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawButton(rect, label, accent, hovered) {
    ctx.save();
    ctx.fillStyle = hovered ? accent : 'rgba(15, 23, 42, 0.92)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.4;
    roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = hovered ? '#0f172a' : '#ffffff';
    ctx.font = `800 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    ctx.restore();
  }

  function drawScoreboard(state, muted, pointer) {
    const barW = 580;
    const barH = 52;
    const barX = (VIEW.width - barW) / 2;
    const barY = 12;

    // Glass scoreboard panel
    ctx.fillStyle = PALETTE.hudBg;
    ctx.strokeStyle = PALETTE.hudBorder;
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, barX, barY, barW, barH, 10);
    ctx.fill();
    ctx.stroke();

    // Home team badge (Garuda FC)
    ctx.fillStyle = TEAMS[0].shirt;
    roundRectPath(ctx, barX + 6, barY + 6, 196, barH - 12, 7);
    ctx.fill();
    drawCrest(barX + 24, barY + barH / 2, 0);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARUDA FC', barX + 40, barY + barH / 2 + 1);

    // Home score
    ctx.fillStyle = '#090d16';
    roundRectPath(ctx, barX + 162, barY + 9, 34, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = `900 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(state.score[0]), barX + 179, barY + barH / 2 + 1);

    // Center title + clock
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `800 10px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('GARUDA STRIKERS', VIEW.width / 2, barY + 13);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText(formatClock(state.clock), VIEW.width / 2, barY + 35);

    // Away team badge (Komodo United)
    ctx.fillStyle = TEAMS[1].shirt;
    roundRectPath(ctx, barX + barW - 202, barY + 6, 196, barH - 12, 7);
    ctx.fill();
    drawCrest(barX + barW - 24, barY + barH / 2, 1);

    // Away score
    ctx.fillStyle = '#090d16';
    roundRectPath(ctx, barX + barW - 196, barY + 9, 34, 34, 6);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(state.score[1]), barX + barW - 179, barY + barH / 2 + 1);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('KOMODO UTD', barX + barW - 40, barY + barH / 2 + 1);

    // Top-right Mute & Pause pill buttons
    const drawMiniPill = (rect, label, active) => {
      const hovered = pointInRect(pointer, rect);
      ctx.fillStyle = hovered ? 'rgba(250, 204, 21, 0.25)' : PALETTE.hudBg;
      ctx.strokeStyle = active ? '#f87171' : PALETTE.hudBorder;
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active ? '#fca5a5' : '#f8fafc';
      ctx.font = `700 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
    };

    drawMiniPill(UI_BUTTONS.mute, muted ? 'OFF' : 'SFX', muted);
    drawMiniPill(UI_BUTTONS.pause, 'II', false);
  }

  function drawTitleOverlay(pointer) {
    // Sleek compact top banner that leaves kickoff players & center circle unobstructed
    const bannerW = 470;
    const bannerH = 66;
    const bannerX = (VIEW.width - bannerW) / 2;
    const bannerY = 76;

    ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.55)';
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, bannerX, bannerY, bannerW, bannerH, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = `900 28px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GARUDA STRIKERS', VIEW.width / 2, bannerY + 25);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = `700 12px ${FONT}`;
    ctx.fillText('5v5 SUNSET STADIUM CUP  •  GARUDA FC vs KOMODO UNITED', VIEW.width / 2, bannerY + 49);

    // Compact controls strip + Kick Off CTA at bottom without hiding kickoff players
    const stripW = 860;
    const stripH = 34;
    const stripX = (VIEW.width - stripW) / 2;
    const stripY = 592;

    ctx.fillStyle = 'rgba(10, 14, 24, 0.86)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1.2;
    roundRectPath(ctx, stripX, stripY, stripW, stripH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `600 13px ${FONT}`;
    ctx.fillText(
      'WASD / Arrows: Move   •   Space / X / Click: Shoot   •   Z / C: Pass   •   Tab: Switch   •   P: Pause   •   M: Mute',
      VIEW.width / 2,
      stripY + stripH / 2 + 1,
    );

    drawButton(UI_BUTTONS.kickoff, 'KICK OFF  (Space / Click)', '#facc15', pointInRect(pointer, UI_BUTTONS.kickoff));
  }

  function drawGoalBanner(state) {
    const scoringTeam = state.lastGoal ? state.lastGoal.team : 0;
    const team = TEAMS[scoringTeam];
    const num = state.lastGoal ? state.lastGoal.number : 10;

    const w = 520;
    const h = 132;
    const x = (VIEW.width - w) / 2;
    const y = 148;

    ctx.save();
    ctx.fillStyle = 'rgba(9, 13, 24, 0.90)';
    ctx.strokeStyle = scoringTeam === 0 ? '#facc15' : '#4ade80';
    ctx.lineWidth = 3;
    roundRectPath(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = team.shirtLight;
    ctx.font = `900 54px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('GOAL!', VIEW.width / 2, y + 48);

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 18px ${FONT}`;
    ctx.fillText(`${team.name}  #${num}   •   ${state.score[0]} - ${state.score[1]}`, VIEW.width / 2, y + 98);
    ctx.restore();
  }

  function drawPausedModal(pointer) {
    ctx.fillStyle = 'rgba(8, 11, 20, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const w = 440;
    const h = 290;
    const x = (VIEW.width - w) / 2;
    const y = (VIEW.height - h) / 2 - 12;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.96)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, w, h, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = `900 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('MATCH PAUSED', VIEW.width / 2, y + 54);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = `600 14px ${FONT}`;
    ctx.fillText('Move: WASD / Arrows  •  Shoot: Space / Click', VIEW.width / 2, y + 102);
    ctx.fillText('Pass: Z / C  •  Switch: Tab  •  Mute: M', VIEW.width / 2, y + 128);

    drawButton(UI_BUTTONS.resume, 'RESUME  (P)', '#facc15', pointInRect(pointer, UI_BUTTONS.resume));
    drawButton(UI_BUTTONS.restartPaused, 'RESTART MATCH  (R)', '#38bdf8', pointInRect(pointer, UI_BUTTONS.restartPaused));
  }

  function drawFulltimeModal(state, pointer) {
    ctx.fillStyle = 'rgba(8, 11, 20, 0.56)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    const w = 540;
    const h = 304;
    const x = (VIEW.width - w) / 2;
    const y = 224;

    ctx.fillStyle = 'rgba(13, 18, 32, 0.95)';
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FULL TIME', VIEW.width / 2, y + 38);

    const s0 = state.score[0];
    const s1 = state.score[1];
    const winnerLine =
      s0 > s1 ? 'GARUDA FC WINS!' : s1 > s0 ? 'KOMODO UNITED WINS!' : 'MATCH DRAW!';
    const winnerColor =
      s0 > s1 ? '#facc15' : s1 > s0 ? '#4ade80' : '#f8fafc';

    ctx.fillStyle = winnerColor;
    ctx.font = `900 34px ${FONT}`;
    ctx.fillText(winnerLine, VIEW.width / 2, y + 84);

    // Big score card
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    roundRectPath(ctx, x + 44, y + 118, w - 88, 76, 12);
    ctx.fill();

    ctx.fillStyle = '#f87171';
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('GARUDA FC', VIEW.width / 2 - 58, y + 157);

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 40px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${s0}  -  ${s1}`, VIEW.width / 2, y + 157);

    ctx.fillStyle = '#4ade80';
    ctx.font = `800 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('KOMODO UTD', VIEW.width / 2 + 58, y + 157);

    drawButton(
      UI_BUTTONS.playAgain,
      'PLAY AGAIN  (R / Click)',
      '#facc15',
      pointInRect(pointer, UI_BUTTONS.playAgain),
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
    drawPitch();

    // Draw goal back nets and far posts before players/ball
    drawGoalBack(true, state.ball.netBulgeLeft);
    drawGoalBack(false, state.ball.netBulgeRight);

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
        drawPlayer(p, p.id === state.controlledId, p.id === state.passTargetId, state);
      } else {
        drawBall(ent.ref);
      }
    }

    // Draw near goalposts & crossbars over entities behind them
    drawGoalFrontFrame(true);
    drawGoalFrontFrame(false);

    // Confetti & dust particles
    drawParticles(state.particles);
    ctx.restore();

    // HUD & Screen overlays
    drawScoreboard(state, muted, pointer);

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
