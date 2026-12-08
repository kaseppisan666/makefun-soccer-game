// Tuning constants, team definitions, palette, and 2.5D broadcast pitch projection.
// Logical screen space is fixed at 1280x720; pitch coordinates live in 1000x500 meters-scaled space.

export const VIEW = { width: 1280, height: 720 };

export const STEP = 1 / 60;

export const MATCH_DURATION = 120; // 2:00 match clock in seconds
export const GOAL_CELEBRATION_SECONDS = 2.3;

export const PITCH = {
  width: 1000,
  height: 500,
  goalWidth: 150,
  goalHeight: 58,
  goalDepth: 46,
  penaltyWidth: 165,
  penaltyHeight: 270,
  goalBoxWidth: 66,
  goalBoxHeight: 170,
  centerRadius: 74,
};

export const GOAL_TOP = (PITCH.height - PITCH.goalWidth) / 2;
export const GOAL_BOTTOM = (PITCH.height + PITCH.goalWidth) / 2;

export const PROJECTION = {
  topY: 238,
  bottomY: 676,
  topWidth: 1004,
  bottomWidth: 1196,
  centerX: VIEW.width / 2,
};

/** Project logical pitch coordinates (x, y, z) to 1280x720 screen space. */
export function project(x, y, z = 0) {
  const ty = y / PITCH.height;
  const rowWidth = PROJECTION.topWidth + (PROJECTION.bottomWidth - PROJECTION.topWidth) * ty;
  const sx = PROJECTION.centerX + (x / PITCH.width - 0.5) * rowWidth;
  const groundY = PROJECTION.topY + (PROJECTION.bottomY - PROJECTION.topY) * ty;
  const scale = 0.87 + 0.17 * ty;
  return { x: sx, y: groundY - z * scale, groundY, scale };
}

/** Inverse-project 1280x720 view coordinates (sx, sy) back onto pitch plane (z = 0). */
export function unproject(sx, sy) {
  const rawTy = (sy - PROJECTION.topY) / (PROJECTION.bottomY - PROJECTION.topY);
  const ty = Math.max(0, Math.min(1, rawTy));
  const rowWidth = PROJECTION.topWidth + (PROJECTION.bottomWidth - PROJECTION.topWidth) * ty;
  const x = Math.max(0, Math.min(PITCH.width, ((sx - PROJECTION.centerX) / rowWidth + 0.5) * PITCH.width));
  const y = ty * PITCH.height;
  return { x, y };
}

export const PHYSICS = {
  playerRadius: 14,
  ballRadius: 7.5,
  playerSpeed: 215,
  sprintBoost: 1.08,
  gkSpeed: 195,
  dribbleDistance: 16,
  captureDistance: 21,
  tackleCooldown: 0.42,
  kickCooldown: 0.28,
  gravity: 620,
  groundFriction: 2.3,
  airDrag: 0.45,
  bounceRestitution: 0.58,
  postRadius: 6,
  shootSpeedMin: 530,
  shootSpeedMax: 660,
  passSpeedMin: 350,
  passSpeedMax: 460,
};

export const TEAMS = [
  {
    id: 0,
    name: 'GARUDA FC',
    shortName: 'GAR',
    shirt: '#dc2626',
    shirtDark: '#991b1b',
    shirtLight: '#f87171',
    stripe: '#b91c1c',
    collar: '#ffffff',
    trim: '#facc15',
    shorts: '#f8fafc',
    shortsDark: '#cbd5e1',
    socks: '#dc2626',
    sockBand: '#facc15',
    gkShirt: '#f59e0b',
    gkShirtDark: '#b45309',
    gkShorts: '#1e293b',
    gkAccent: '#fef08a',
    numberColor: '#fef08a',
  },
  {
    id: 1,
    name: 'KOMODO UNITED',
    shortName: 'KOM',
    shirt: '#16a34a',
    shirtDark: '#14532d',
    shirtLight: '#4ade80',
    stripe: '#15803d',
    collar: '#bbf7d0',
    trim: '#a3e635',
    shorts: '#18181b',
    shortsDark: '#09090b',
    socks: '#16a34a',
    sockBand: '#ffffff',
    gkShirt: '#06b6d4',
    gkShirtDark: '#0e7490',
    gkShorts: '#0f172a',
    gkAccent: '#cffafe',
    numberColor: '#ffffff',
  },
];

// 5v5 formations: 1 GK + 1 DEF + 1 MID + 2 FWD (in normalized pitch space)
export const KICKOFF_SLOTS = [
  { role: 'gk', number: 1, x: 0.045, y: 0.50, hair: 'short', skin: '#d99b6c', hairColor: '#1f1a17' },
  { role: 'def', number: 4, x: 0.19, y: 0.50, hair: 'fade', skin: '#b57449', hairColor: '#171514' },
  { role: 'mid', number: 8, x: 0.33, y: 0.27, hair: 'spiky', skin: '#e8b68c', hairColor: '#2c1e16' },
  { role: 'fwd', number: 7, x: 0.34, y: 0.73, hair: 'band', skin: '#8c5535', hairColor: '#121010' },
  { role: 'fwd', number: 10, x: 0.455, y: 0.50, hair: 'swept', skin: '#c9885b', hairColor: '#1c1715' },
];

export const AWAY_SLOTS = [
  { role: 'gk', number: 1, x: 0.955, y: 0.50, hair: 'short', skin: '#e5b38c', hairColor: '#2a1d17' },
  { role: 'def', number: 5, x: 0.81, y: 0.50, hair: 'buzz', skin: '#7c4b2f', hairColor: '#111010' },
  { role: 'mid', number: 6, x: 0.67, y: 0.27, hair: 'fade', skin: '#d49a70', hairColor: '#1c1816' },
  { role: 'fwd', number: 11, x: 0.66, y: 0.73, hair: 'swept', skin: '#f0c6a2', hairColor: '#3d281a' },
  { role: 'fwd', number: 9, x: 0.575, y: 0.44, hair: 'spiky', skin: '#a86b44', hairColor: '#151313' },
];

export const PALETTE = {
  backdrop: '#0c0918',
  turfA: '#238236',
  turfB: '#2ea043',
  turfApron: '#164d23',
  turfApronDark: '#0e3618',
  line: 'rgba(255, 255, 255, 0.92)',
  hudBg: 'rgba(12, 16, 28, 0.88)',
  hudBorder: 'rgba(255, 255, 255, 0.16)',
  gold: '#facc15',
  text: '#f8fafc',
  muted: '#94a3b8',
};

export const FONT = '"Noto Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const DISPLAY_FONT = '"Noto Sans Condensed", "Noto Sans", Impact, "Arial Black", system-ui, sans-serif';

// UI hitboxes in 1280x720 view coordinates
export const UI_BUTTONS = {
  kickoff: { x: 480, y: 632, w: 320, h: 52 },
  playAgain: { x: 485, y: 492, w: 310, h: 54 },
  resume: { x: 495, y: 392, w: 290, h: 48 },
  restartPaused: { x: 495, y: 452, w: 290, h: 44 },
  mute: { x: 1170, y: 14, w: 44, h: 38 },
  pause: { x: 1222, y: 14, w: 44, h: 38 },
};
