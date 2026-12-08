// Soccer simulation, physics, 5v5 AI, and deterministic match state (no rendering or DOM).
import {
  AWAY_SLOTS,
  GOAL_BOTTOM,
  GOAL_CELEBRATION_SECONDS,
  GOAL_TOP,
  KICKOFF_SLOTS,
  MATCH_DURATION,
  PHYSICS,
  PITCH,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_KICK = 1;
export const EVENT_PASS = 2;
export const EVENT_POST = 4;
export const EVENT_GOAL = 8;
export const EVENT_KICKOFF = 16;
export const EVENT_FULLTIME = 32;

export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_FULLTIME = 'fulltime';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function hypot(dx, dy) {
  return Math.sqrt(dx * dx + dy * dy);
}

function createPlayers() {
  const players = [];
  for (let i = 0; i < KICKOFF_SLOTS.length; i += 1) {
    const slot = KICKOFF_SLOTS[i];
    players.push({
      id: players.length,
      team: 0,
      role: slot.role,
      number: slot.number,
      hair: slot.hair,
      skin: slot.skin,
      hairColor: slot.hairColor,
      anchorX: slot.x * PITCH.width,
      anchorY: slot.y * PITCH.height,
      x: slot.x * PITCH.width,
      y: slot.y * PITCH.height,
      vx: 0,
      vy: 0,
      facing: 0,
      runPhase: i * 0.9,
      kickTimer: 0,
      tackleCooldown: 0,
      diveTimer: 0,
      diveDirY: 0,
      gkHoldTimer: 0,
    });
  }
  for (let i = 0; i < AWAY_SLOTS.length; i += 1) {
    const slot = AWAY_SLOTS[i];
    players.push({
      id: players.length,
      team: 1,
      role: slot.role,
      number: slot.number,
      hair: slot.hair,
      skin: slot.skin,
      hairColor: slot.hairColor,
      anchorX: slot.x * PITCH.width,
      anchorY: slot.y * PITCH.height,
      x: slot.x * PITCH.width,
      y: slot.y * PITCH.height,
      vx: 0,
      vy: 0,
      facing: Math.PI,
      runPhase: i * 1.1,
      kickTimer: 0,
      tackleCooldown: 0,
      diveTimer: 0,
      diveDirY: 0,
      gkHoldTimer: 0,
    });
  }
  return players;
}

export function createWorld(random) {
  const state = {
    phase: PHASE_PLAY,
    clock: MATCH_DURATION,
    elapsed: 0,
    score: [0, 0],
    players: createPlayers(),
    controlledId: 4, // Garuda #10 forward
    ball: {
      x: PITCH.width / 2,
      y: PITCH.height / 2,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      spin: 0,
      angle: 0,
      ownerId: -1,
      lastTouchTeam: 0,
      lastTouchNumber: 10,
      pickupCooldown: 0,
      trail: [],
      netBulgeLeft: 0,
      netBulgeRight: 0,
    },
    goalTimer: 0,
    goalFlash: 0,
    lastGoal: null,
    particles: [],
    impactRings: [],
    possession: [50, 50],
    shake: { time: 0, intensity: 0, x: 0, y: 0 },
    crowdPhase: 0,
    crowdExcitement: 0.15,
    passTargetId: 3,
    aiPassCooldown: 0,
  };

  function spawnImpactRing(x, y, z, maxRadius, color = '#fef08a') {
    state.impactRings.push({
      x,
      y,
      z,
      radius: 4,
      maxRadius,
      life: 0.34,
      maxLife: 0.34,
      color,
    });
  }

  function spawnSparks(x, y, z, count = 6, color = '#fef08a') {
    for (let i = 0; i < count; i += 1) {
      const ang = random() * Math.PI * 2;
      const spd = 80 + random() * 140;
      state.particles.push({
        x,
        y,
        z: z + random() * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.7,
        vz: 40 + random() * 80,
        size: 2.2 + random() * 2.2,
        color,
        life: 0.22 + random() * 0.16,
        maxLife: 0.38,
        rot: ang,
        rotSpeed: 0,
        kind: 'spark',
      });
    }
  }

  function spawnParticles(x, y, z, count, colors, speedRange, upward) {
    for (let i = 0; i < count; i += 1) {
      const ang = random() * Math.PI * 2;
      const spd = speedRange[0] + random() * (speedRange[1] - speedRange[0]);
      state.particles.push({
        x,
        y,
        z: z + random() * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.75,
        vz: upward[0] + random() * (upward[1] - upward[0]),
        size: 4 + random() * 5,
        color: colors[Math.floor(random() * colors.length)],
        life: 1.1 + random() * 1.4,
        maxLife: 2.5,
        rot: random() * Math.PI * 2,
        rotSpeed: (random() - 0.5) * 14,
        kind: 'confetti',
      });
    }
  }

  function spawnGrassPuff(x, y, count = 4) {
    const colors = ['#74c67a', '#a7f3d0', '#d9f99d'];
    for (let i = 0; i < count; i += 1) {
      const ang = random() * Math.PI * 2;
      const spd = 25 + random() * 60;
      state.particles.push({
        x,
        y,
        z: 2,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd * 0.6,
        vz: 35 + random() * 55,
        size: 2.5 + random() * 2.5,
        color: colors[Math.floor(random() * colors.length)],
        life: 0.28 + random() * 0.22,
        maxLife: 0.5,
        rot: 0,
        rotSpeed: 0,
        kind: 'dust',
      });
    }
  }

  function resetPositions(kickoffTeam = 0) {
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      p.x = p.anchorX;
      p.y = p.anchorY;
      p.vx = 0;
      p.vy = 0;
      p.facing = p.team === 0 ? 0 : Math.PI;
      p.kickTimer = 0;
      p.tackleCooldown = 0;
      p.diveTimer = 0;
      p.diveDirY = 0;
      p.gkHoldTimer = 0;
    }
    // Slight kickoff spot stagger depending on which team kicks off
    if (kickoffTeam === 1) {
      state.players[4].x = 0.42 * PITCH.width;
      state.players[9].x = 0.53 * PITCH.width;
      state.players[9].y = 0.50 * PITCH.height;
    } else {
      state.players[4].x = 0.465 * PITCH.width;
      state.players[4].y = 0.50 * PITCH.height;
      state.players[9].x = 0.58 * PITCH.width;
      state.players[9].y = 0.45 * PITCH.height;
    }
    state.controlledId = 4;
    state.ball.x = PITCH.width / 2;
    state.ball.y = PITCH.height / 2;
    state.ball.z = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    state.ball.vz = 0;
    state.ball.ownerId = -1;
    state.ball.pickupCooldown = 0;
    state.ball.trail.length = 0;
    state.ball.netBulgeLeft = 0;
    state.ball.netBulgeRight = 0;
  }

  function reset() {
    state.phase = PHASE_PLAY;
    state.clock = MATCH_DURATION;
    state.elapsed = 0;
    state.score = [0, 0];
    state.goalTimer = 0;
    state.goalFlash = 0;
    state.lastGoal = null;
    state.particles.length = 0;
    state.impactRings.length = 0;
    state.possession = [50, 50];
    state.shake.time = 0;
    state.shake.intensity = 0;
    state.shake.x = 0;
    state.shake.y = 0;
    state.crowdExcitement = 0.2;
    state.aiPassCooldown = 0;
    resetPositions(0);
  }

  function findBestPassTarget(passer, aimDx, aimDy) {
    const hasAim = Math.abs(aimDx) > 0.1 || Math.abs(aimDy) > 0.1;
    let best = null;
    let bestScore = -Infinity;
    for (let i = 0; i < state.players.length; i += 1) {
      const cand = state.players[i];
      if (cand.team !== passer.team || cand.id === passer.id) continue;
      const dx = cand.x - passer.x;
      const dy = cand.y - passer.y;
      const dist = hypot(dx, dy);
      if (dist < 18) continue;
      let score = -dist * 0.45;
      if (cand.role === 'gk') score -= 180;
      if (hasAim) {
        const dot = (dx * aimDx + dy * aimDy) / dist;
        score += dot * 260;
      } else {
        // Favor forward pass toward opponent goal
        const attackDir = passer.team === 0 ? 1 : -1;
        score += (dx / dist) * attackDir * 110;
      }
      if (score > bestScore) {
        bestScore = score;
        best = cand;
      }
    }
    return best;
  }

  function updatePassTargetHint(moveDx, moveDy) {
    const controlled = state.players[state.controlledId];
    const target = findBestPassTarget(controlled, moveDx, moveDy);
    state.passTargetId = target ? target.id : -1;
  }

  function kickBall(player, vx, vy, vz) {
    const ball = state.ball;
    ball.ownerId = -1;
    ball.pickupCooldown = 0.16;
    ball.vx = vx;
    ball.vy = vy;
    ball.vz = vz;
    ball.spin = (vx >= 0 ? 1 : -1) * 9;
    ball.lastTouchTeam = player.team;
    ball.lastTouchNumber = player.number;
    player.kickTimer = 0.22;
    player.tackleCooldown = PHYSICS.kickCooldown;
    player.facing = Math.atan2(vy, vx);
    spawnGrassPuff(ball.x, ball.y, 7);
    if (hypot(vx, vy) > 440) {
      spawnImpactRing(ball.x, ball.y, 6, 34, '#fef08a');
      spawnSparks(ball.x, ball.y, 6, 6, '#fef08a');
    }
  }

  function switchControlled(cycleNext) {
    const ball = state.ball;
    // If a teammate owns the ball, always follow the owner
    if (ball.ownerId !== -1 && state.players[ball.ownerId].team === 0 && state.players[ball.ownerId].role !== 'gk') {
      state.controlledId = ball.ownerId;
      return;
    }
    const candidates = [];
    for (let i = 0; i < 5; i += 1) {
      const p = state.players[i];
      if (p.role === 'gk') continue;
      candidates.push({ id: p.id, dist: hypot(p.x - ball.x, p.y - ball.y) });
    }
    candidates.sort((a, b) => a.dist - b.dist);
    if (cycleNext) {
      if (candidates[0].id === state.controlledId && candidates.length > 1) {
        state.controlledId = candidates[1].id;
      } else {
        state.controlledId = candidates[0].id;
      }
    } else {
      const current = state.players[state.controlledId];
      const curDist = hypot(current.x - ball.x, current.y - ball.y);
      if (candidates[0].id !== state.controlledId && candidates[0].dist + 26 < curDist) {
        state.controlledId = candidates[0].id;
      }
    }
  }

  function movePlayerToward(p, tx, ty, speed, dt) {
    const dx = tx - p.x;
    const dy = ty - p.y;
    const dist = hypot(dx, dy);
    if (dist > 3) {
      const nx = dx / dist;
      const ny = dy / dist;
      const stepSpd = Math.min(speed, dist / Math.max(dt, 0.016));
      p.vx = nx * stepSpd;
      p.vy = ny * stepSpd;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.facing = Math.atan2(ny, nx);
      p.runPhase += (stepSpd / 32) * dt;
    } else {
      p.vx *= 0.6;
      p.vy *= 0.6;
    }
  }

  function updateGoalkeeper(gk, dt) {
    const ball = state.ball;
    const isHome = gk.team === 0;
    const goalX = isHome ? 22 : PITCH.width - 22;

    if (gk.diveTimer > 0) {
      gk.diveTimer = Math.max(0, gk.diveTimer - dt);
      gk.y = clamp(gk.y + gk.diveDirY * 290 * dt, GOAL_TOP + 12, GOAL_BOTTOM - 12);
      gk.x = clamp(gk.x, 12, PITCH.width - 12);
      return;
    }

    // Check incoming dangerous shot -> dive!
    const incoming = isHome
      ? ball.ownerId === -1 && ball.vx < -220 && ball.x < 330
      : ball.ownerId === -1 && ball.vx > 220 && ball.x > PITCH.width - 330;

    if (incoming && Math.abs(ball.vx) > 10) {
      const tHit = Math.abs((goalX - ball.x) / ball.vx);
      const predY = clamp(ball.y + ball.vy * tHit, GOAL_TOP + 14, GOAL_BOTTOM - 14);
      const dy = predY - gk.y;
      if (Math.abs(dy) > 14 && tHit < 0.7) {
        gk.diveTimer = 0.44;
        gk.diveDirY = Math.sign(dy);
        gk.facing = isHome ? 0 : Math.PI;
        return;
      }
    }

    // If GK holds ball, hold briefly then pass out to an open teammate
    if (ball.ownerId === gk.id) {
      gk.gkHoldTimer -= dt;
      gk.vx = 0;
      gk.vy = 0;
      gk.facing = isHome ? 0 : Math.PI;
      if (gk.gkHoldTimer <= 0) {
        const target = findBestPassTarget(gk, isHome ? 1 : -1, 0);
        if (target) {
          const dx = target.x - gk.x;
          const dy = target.y - gk.y;
          const dist = Math.max(1, hypot(dx, dy));
          const spd = clamp(dist * 1.45, PHYSICS.passSpeedMin, PHYSICS.passSpeedMax);
          kickBall(gk, (dx / dist) * spd, (dy / dist) * spd, 42);
          if (isHome && target.role !== 'gk') state.controlledId = target.id;
        }
      }
      return;
    }

    // Normal positioning along goal line, stepping out slightly when ball is near box
    const ballNearBox = isHome ? ball.x < 220 : ball.x > PITCH.width - 220;
    const targetX = ballNearBox
      ? isHome
        ? clamp(22 + (ball.x / 220) * 32, 20, 62)
        : clamp(PITCH.width - 22 - ((PITCH.width - ball.x) / 220) * 32, PITCH.width - 62, PITCH.width - 20)
      : goalX;
    const targetY = clamp(ball.y, GOAL_TOP + 18, GOAL_BOTTOM - 18);
    movePlayerToward(gk, targetX, targetY, PHYSICS.gkSpeed, dt);
    gk.facing = Math.atan2(ball.y - gk.y, ball.x - gk.x);
  }

  function updateTeamAI(team, dt, eventsRef) {
    const ball = state.ball;
    const owner = ball.ownerId !== -1 ? state.players[ball.ownerId] : null;
    const hasPossession = owner !== null && owner.team === team;
    const attackDir = team === 0 ? 1 : -1;
    const oppGoalX = team === 0 ? PITCH.width : 0;

    // Find closest outfielder on this team to the ball
    let closestId = -1;
    let closestDist = Infinity;
    const startIdx = team === 0 ? 0 : 5;
    for (let i = startIdx; i < startIdx + 5; i += 1) {
      const p = state.players[i];
      if (p.role === 'gk') continue;
      if (team === 0 && p.id === state.controlledId) continue;
      const d = hypot(p.x - ball.x, p.y - ball.y);
      if (d < closestDist) {
        closestDist = d;
        closestId = p.id;
      }
    }

    for (let i = startIdx; i < startIdx + 5; i += 1) {
      const p = state.players[i];
      if (p.role === 'gk') {
        updateGoalkeeper(p, dt);
        continue;
      }
      if (team === 0 && p.id === state.controlledId) continue;

      // AI with the ball (Komodo United AI, or briefly Garuda AI before control switches)
      if (ball.ownerId === p.id) {
        const distToGoal = Math.abs(oppGoalX - p.x);
        // Check pressure from nearest opponent
        let minOppDist = Infinity;
        let oppAhead = false;
        for (let j = 0; j < state.players.length; j += 1) {
          const opp = state.players[j];
          if (opp.team === team) continue;
          const d = hypot(opp.x - p.x, opp.y - p.y);
          if (d < minOppDist) minOppDist = d;
          if (d < 78 && (opp.x - p.x) * attackDir > 0) oppAhead = true;
        }

        // Shoot when in range!
        if (distToGoal < 305 && (distToGoal < 210 || !oppAhead || random() < 0.04)) {
          const aimY = PITCH.height / 2 + (random() - 0.5) * (PITCH.goalWidth * 0.72);
          const dx = oppGoalX - p.x;
          const dy = aimY - p.y;
          const d = Math.max(1, hypot(dx, dy));
          const spd = PHYSICS.shootSpeedMin + random() * 85;
          kickBall(p, (dx / d) * spd, (dy / d) * spd, 85 + random() * 65);
          eventsRef.flags |= EVENT_KICK;
          continue;
        }

        // Pass if pressured
        if (oppAhead && minOppDist < 62 && state.aiPassCooldown <= 0) {
          const mate = findBestPassTarget(p, attackDir, 0);
          if (mate && (mate.x - p.x) * attackDir > -20) {
            const dx = mate.x - p.x;
            const dy = mate.y - p.y;
            const d = Math.max(1, hypot(dx, dy));
            const spd = clamp(d * 1.4, PHYSICS.passSpeedMin, PHYSICS.passSpeedMax);
            kickBall(p, (dx / d) * spd, (dy / d) * spd, 28);
            state.aiPassCooldown = 0.65;
            eventsRef.flags |= EVENT_PASS;
            continue;
          }
        }

        // Dribble toward goal with slight lane weaving
        const goalBiasY = PITCH.height / 2 + Math.sin(state.elapsed * 1.8 + p.id) * 48;
        const tx = clamp(p.x + attackDir * 120, 40, PITCH.width - 40);
        const ty = clamp(p.y * 0.6 + goalBiasY * 0.4, 34, PITCH.height - 34);
        movePlayerToward(p, tx, ty, PHYSICS.playerSpeed * 0.94, dt);
        continue;
      }

      // Off-the-ball movement
      let targetX = p.anchorX;
      let targetY = p.anchorY;
      let moveSpd = PHYSICS.playerSpeed * 0.88;

      if (hasPossession) {
        // Support attack: push forward into open lanes
        const ballProgress = team === 0 ? ball.x / PITCH.width : (PITCH.width - ball.x) / PITCH.width;
        const push = (p.role === 'fwd' ? 210 : p.role === 'mid' ? 155 : 95) * (0.45 + 0.65 * ballProgress);
        targetX = clamp(p.anchorX + attackDir * push, 70, PITCH.width - 70);
        targetY = clamp(p.anchorY * 0.72 + ball.y * 0.28 + (p.id % 2 === 0 ? -38 : 38), 40, PITCH.height - 40);
        moveSpd = PHYSICS.playerSpeed * 0.92;
      } else if (p.id === closestId) {
        // Press the ball or ball carrier
        targetX = ball.x;
        targetY = ball.y;
        moveSpd = PHYSICS.playerSpeed * (team === 1 ? 0.95 : 0.93);
      } else {
        // Defend / track back goal-side
        const shiftX = (ball.x - PITCH.width / 2) * 0.36;
        const shiftY = (ball.y - PITCH.height / 2) * 0.28;
        targetX = clamp(p.anchorX + shiftX, 65, PITCH.width - 65);
        targetY = clamp(p.anchorY + shiftY, 45, PITCH.height - 45);
      }

      movePlayerToward(p, targetX, targetY, moveSpd, dt);
    }
  }

  function resolvePlayerSeparation() {
    const minDist = PHYSICS.playerRadius * 1.95;
    for (let i = 0; i < state.players.length; i += 1) {
      const a = state.players[i];
      for (let j = i + 1; j < state.players.length; j += 1) {
        const b = state.players[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = hypot(dx, dy);
        if (d > 0.01 && d < minDist) {
          const push = (minDist - d) * 0.5;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
      a.x = clamp(a.x, 12, PITCH.width - 12);
      a.y = clamp(a.y, 16, PITCH.height - 16);
    }
  }

  function checkGoalpostCollision(px, py, eventsRef) {
    const ball = state.ball;
    if (ball.z > PITCH.goalHeight + PHYSICS.ballRadius) return;
    const dx = ball.x - px;
    const dy = ball.y - py;
    const dist = hypot(dx, dy);
    const minDist = PHYSICS.postRadius + PHYSICS.ballRadius;
    if (dist > 0.001 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      ball.x = px + nx * minDist;
      ball.y = py + ny * minDist;
      const vn = ball.vx * nx + ball.vy * ny;
      if (vn < 0) {
        ball.vx -= 1.82 * vn * nx;
        ball.vy -= 1.82 * vn * ny;
        eventsRef.flags |= EVENT_POST;
        spawnImpactRing(px, py, ball.z, 36, '#fde047');
        spawnParticles(px, py, ball.z, 10, ['#fde047', '#ffffff'], [50, 140], [60, 150]);
      }
    }
  }

  function updateBall(dt, eventsRef) {
    const ball = state.ball;
    if (ball.pickupCooldown > 0) ball.pickupCooldown = Math.max(0, ball.pickupCooldown - dt);
    ball.netBulgeLeft = Math.max(0, ball.netBulgeLeft - dt * 2.5);
    ball.netBulgeRight = Math.max(0, ball.netBulgeRight - dt * 2.5);

    // Ball attached to dribbler
    if (ball.ownerId !== -1) {
      const owner = state.players[ball.ownerId];
      const targetX = clamp(owner.x + Math.cos(owner.facing) * PHYSICS.dribbleDistance, 6, PITCH.width - 6);
      const targetY = clamp(owner.y + Math.sin(owner.facing) * PHYSICS.dribbleDistance, 6, PITCH.height - 6);
      ball.x += (targetX - ball.x) * Math.min(1, dt * 22);
      ball.y += (targetY - ball.y) * Math.min(1, dt * 22);
      ball.z = 0;
      ball.vx = owner.vx;
      ball.vy = owner.vy;
      ball.vz = 0;
      ball.angle += hypot(owner.vx, owner.vy) * dt * 0.08;
      if (ball.trail.length > 0) ball.trail.shift();

      // Check tackles / dispossession
      for (let i = 0; i < state.players.length; i += 1) {
        const other = state.players[i];
        if (other.team === owner.team || other.tackleCooldown > 0) continue;
        const reach = other.role === 'gk' && other.diveTimer > 0 ? 28 : PHYSICS.captureDistance;
        if (hypot(other.x - ball.x, other.y - ball.y) < reach) {
          owner.tackleCooldown = PHYSICS.tackleCooldown;
          ball.ownerId = other.id;
          ball.lastTouchTeam = other.team;
          ball.lastTouchNumber = other.number;
          if (other.role === 'gk') other.gkHoldTimer = 0.38;
          if (other.team === 0 && other.role !== 'gk') state.controlledId = other.id;
          spawnGrassPuff(ball.x, ball.y, 4);
          break;
        }
      }
      return;
    }

    // Free ball motion
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= PHYSICS.gravity * dt;

    if (ball.z <= 0) {
      ball.z = 0;
      if (Math.abs(ball.vz) > 48) {
        ball.vz = -ball.vz * PHYSICS.bounceRestitution;
      } else {
        ball.vz = 0;
      }
      const damp = Math.exp(-PHYSICS.groundFriction * dt);
      ball.vx *= damp;
      ball.vy *= damp;
    } else {
      const airDamp = Math.exp(-PHYSICS.airDrag * dt);
      ball.vx *= airDamp;
      ball.vy *= airDamp;
    }

    const speed = hypot(ball.vx, ball.vy);
    ball.angle += (speed * 0.06 + ball.spin) * dt;
    ball.spin *= Math.exp(-1.5 * dt);

    // Trail for fast shots
    if (speed > 210) {
      ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
      if (ball.trail.length > 18) ball.trail.shift();
    } else if (ball.trail.length > 0) {
      ball.trail.shift();
    }

    // Goalpost collisions
    checkGoalpostCollision(0, GOAL_TOP, eventsRef);
    checkGoalpostCollision(0, GOAL_BOTTOM, eventsRef);
    checkGoalpostCollision(PITCH.width, GOAL_TOP, eventsRef);
    checkGoalpostCollision(PITCH.width, GOAL_BOTTOM, eventsRef);

    // Touchlines (top & bottom) soft bounce
    if (ball.y < PHYSICS.ballRadius) {
      ball.y = PHYSICS.ballRadius;
      ball.vy = Math.abs(ball.vy) * 0.72;
    } else if (ball.y > PITCH.height - PHYSICS.ballRadius) {
      ball.y = PITCH.height - PHYSICS.ballRadius;
      ball.vy = -Math.abs(ball.vy) * 0.72;
    }

    // Endlines & goal detection
    const inGoalMouthY = ball.y > GOAL_TOP + 4 && ball.y < GOAL_BOTTOM - 4;
    const underCrossbar = ball.z < PITCH.goalHeight - 2;

    if (state.phase === PHASE_PLAY) {
      if (ball.x < -PHYSICS.ballRadius * 0.35 && inGoalMouthY && underCrossbar) {
        // Komodo United scores!
        triggerGoal(1, eventsRef);
        return;
      }
      if (ball.x > PITCH.width + PHYSICS.ballRadius * 0.35 && inGoalMouthY && underCrossbar) {
        // Garuda FC scores!
        triggerGoal(0, eventsRef);
        return;
      }
    }

    // Keep ball inside net during goal celebration, or bounce off endlines outside goal
    if (state.phase === PHASE_GOAL) {
      if (ball.x < 0) {
        ball.x = clamp(ball.x, -PITCH.goalDepth + 8, 0);
        ball.y = clamp(ball.y, GOAL_TOP + 8, GOAL_BOTTOM - 8);
        ball.vx *= 0.75;
        ball.vy *= 0.75;
        if (ball.x <= -PITCH.goalDepth + 12) {
          ball.vx = Math.abs(ball.vx) * 0.25;
          state.ball.netBulgeLeft = 1;
        }
      } else if (ball.x > PITCH.width) {
        ball.x = clamp(ball.x, PITCH.width, PITCH.width + PITCH.goalDepth - 8);
        ball.y = clamp(ball.y, GOAL_TOP + 8, GOAL_BOTTOM - 8);
        ball.vx *= 0.75;
        ball.vy *= 0.75;
        if (ball.x >= PITCH.width + PITCH.goalDepth - 12) {
          ball.vx = -Math.abs(ball.vx) * 0.25;
          state.ball.netBulgeRight = 1;
        }
      }
      return;
    }

    // Outside goal mouth: bounce off endline (keeps play lively)
    if (!inGoalMouthY || !underCrossbar) {
      if (ball.x < PHYSICS.ballRadius) {
        ball.x = PHYSICS.ballRadius;
        ball.vx = Math.abs(ball.vx) * 0.72;
      } else if (ball.x > PITCH.width - PHYSICS.ballRadius) {
        ball.x = PITCH.width - PHYSICS.ballRadius;
        ball.vx = -Math.abs(ball.vx) * 0.72;
      }
    }

    // Player ball pickup / GK save
    if (ball.pickupCooldown <= 0 && ball.z < 26) {
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        if (p.tackleCooldown > 0) continue;
        const reach = p.role === 'gk' ? (p.diveTimer > 0 ? 30 : 22) : PHYSICS.captureDistance;
        if (hypot(p.x - ball.x, p.y - ball.y) < reach) {
          ball.ownerId = p.id;
          ball.lastTouchTeam = p.team;
          ball.lastTouchNumber = p.number;
          if (p.role === 'gk') {
            p.gkHoldTimer = 0.38;
            p.diveTimer = 0;
          } else if (p.team === 0) {
            state.controlledId = p.id;
          }
          break;
        }
      }
    }
  }

  function triggerGoal(scoringTeam, eventsRef) {
    state.score[scoringTeam] += 1;
    state.phase = PHASE_GOAL;
    state.goalTimer = GOAL_CELEBRATION_SECONDS;
    state.goalFlash = 1.0;
    const scorerNum = state.ball.lastTouchTeam === scoringTeam ? state.ball.lastTouchNumber : (scoringTeam === 0 ? 10 : 9);
    state.lastGoal = { team: scoringTeam, number: scorerNum };
    state.crowdExcitement = 1;
    state.shake.time = 0.58;
    state.shake.intensity = 12;
    if (scoringTeam === 0) state.ball.netBulgeRight = 1;
    else state.ball.netBulgeLeft = 1;

    const palette = scoringTeam === 0
      ? ['#ef4444', '#ffffff', '#facc15', '#fb923c', '#38bdf8']
      : ['#22c55e', '#ffffff', '#facc15', '#4ade80', '#38bdf8'];

    const burstX = scoringTeam === 0 ? PITCH.width - 10 : 10;
    spawnImpactRing(burstX, PITCH.height / 2, 22, 85, scoringTeam === 0 ? '#fde047' : '#4ade80');
    spawnParticles(burstX, PITCH.height / 2, 24, 65, palette, [90, 290], [160, 360]);
    spawnParticles(PITCH.width * 0.25, PITCH.height * 0.35, 36, 35, palette, [80, 240], [150, 320]);
    spawnParticles(PITCH.width * 0.55, PITCH.height * 0.25, 42, 42, palette, [80, 240], [150, 320]);
    spawnParticles(PITCH.width * 0.82, PITCH.height * 0.45, 36, 35, palette, [80, 240], [150, 320]);
    eventsRef.flags |= EVENT_GOAL;
  }

  function updateParticlesAndEffects(dt) {
    if (state.goalFlash > 0) {
      state.goalFlash = Math.max(0, state.goalFlash - dt * 1.35);
    }

    for (let i = state.impactRings.length - 1; i >= 0; i -= 1) {
      const ring = state.impactRings[i];
      ring.life -= dt;
      if (ring.life <= 0) {
        state.impactRings.splice(i, 1);
        continue;
      }
      const progress = 1 - ring.life / ring.maxLife;
      ring.radius = 4 + (ring.maxRadius - 4) * progress;
    }

    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.z += pt.vz * dt;
      const grav = pt.kind === 'confetti' ? 280 : pt.kind === 'spark' ? 180 : 380;
      pt.vz -= grav * dt;
      pt.vx *= Math.exp(-1.1 * dt);
      pt.vy *= Math.exp(-1.1 * dt);
      pt.rot += pt.rotSpeed * dt;
      if (pt.z < 0) {
        pt.z = 0;
        pt.vz = -pt.vz * 0.35;
        pt.vx *= 0.6;
        pt.vy *= 0.6;
      }
    }

    if (state.phase === PHASE_PLAY) {
      const ball = state.ball;
      const targetHome = ball.ownerId !== -1
        ? (state.players[ball.ownerId].team === 0 ? 68 : 32)
        : (ball.lastTouchTeam === 0 ? 58 : 42);
      state.possession[0] = clamp(
        state.possession[0] + (targetHome - state.possession[0]) * Math.min(1, dt * 0.35),
        25,
        75,
      );
      state.possession[1] = 100 - state.possession[0];
    }

    if (state.shake.time > 0) {
      state.shake.time = Math.max(0, state.shake.time - dt);
      const decay = state.shake.time / 0.58;
      const mag = state.shake.intensity * decay;
      state.shake.x = (random() * 2 - 1) * mag;
      state.shake.y = (random() * 2 - 1) * mag;
    } else {
      state.shake.x = 0;
      state.shake.y = 0;
    }
  }

  function step(dt, input, isTitleIdle = false) {
    const eventsRef = { flags: EVENT_NONE };
    state.elapsed += dt;
    state.crowdPhase += dt * (state.phase === PHASE_GOAL ? 12 : 3.2);
    state.crowdExcitement = Math.max(0.18, state.crowdExcitement - dt * 0.28);

    if (isTitleIdle || state.phase === PHASE_FULLTIME) {
      updateParticlesAndEffects(dt);
      return eventsRef.flags;
    }

    // Cooldowns
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      if (p.kickTimer > 0) p.kickTimer = Math.max(0, p.kickTimer - dt);
      if (p.tackleCooldown > 0) p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
    }
    if (state.aiPassCooldown > 0) state.aiPassCooldown = Math.max(0, state.aiPassCooldown - dt);

    if (state.phase === PHASE_GOAL) {
      state.goalTimer -= dt;
      // Players celebrate / jog slightly
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        if (state.lastGoal && p.team === state.lastGoal.team && p.role !== 'gk') {
          p.runPhase += dt * 7;
        }
      }
      updateBall(dt, eventsRef);
      updateParticlesAndEffects(dt);
      if (state.goalTimer <= 0) {
        state.phase = PHASE_PLAY;
        const kickoffTeam = state.lastGoal ? 1 - state.lastGoal.team : 0;
        resetPositions(kickoffTeam);
        eventsRef.flags |= EVENT_KICKOFF;
      }
      return eventsRef.flags;
    }

    // Match clock
    state.clock = Math.max(0, state.clock - dt);
    if (state.clock <= 0) {
      state.phase = PHASE_FULLTIME;
      state.crowdExcitement = 0.85;
      eventsRef.flags |= EVENT_FULLTIME;
      return eventsRef.flags;
    }

    // User controls
    const moveDx = input?.moveDx ?? 0;
    const moveDy = input?.moveDy ?? 0;
    if (input?.switchPlayer) {
      switchControlled(true);
    } else {
      switchControlled(false);
    }

    const controlled = state.players[state.controlledId];
    if (Math.abs(moveDx) > 0.01 || Math.abs(moveDy) > 0.01) {
      const spd = PHYSICS.playerSpeed * (state.ball.ownerId === controlled.id ? 0.96 : PHYSICS.sprintBoost);
      controlled.vx = moveDx * spd;
      controlled.vy = moveDy * spd;
      controlled.x += controlled.vx * dt;
      controlled.y += controlled.vy * dt;
      controlled.facing = Math.atan2(moveDy, moveDx);
      controlled.runPhase += (spd / 30) * dt;
    } else {
      controlled.vx *= 0.65;
      controlled.vy *= 0.65;
    }

    updatePassTargetHint(moveDx, moveDy);

    // User shoot (Space/X or Mouse click)
    const canStrikeBall =
      state.ball.ownerId === controlled.id ||
      (state.ball.ownerId === -1 && hypot(state.ball.x - controlled.x, state.ball.y - controlled.y) < 34 && state.ball.z < 24);

    if ((input?.shoot || input?.aimPoint) && canStrikeBall) {
      let dirX;
      let dirY;
      if (input.aimPoint) {
        dirX = input.aimPoint.x - controlled.x;
        dirY = input.aimPoint.y - controlled.y;
      } else if (Math.abs(moveDx) > 0.05 || Math.abs(moveDy) > 0.05) {
        dirX = moveDx;
        dirY = moveDy;
      } else {
        // Aim toward Komodo goal center with slight corner variation
        dirX = PITCH.width - controlled.x;
        dirY = PITCH.height / 2 - controlled.y;
      }
      const d = Math.max(1, hypot(dirX, dirY));
      const power = 0.88 + random() * 0.2;
      const spd = PHYSICS.shootSpeedMin + (PHYSICS.shootSpeedMax - PHYSICS.shootSpeedMin) * 0.72 * power;
      kickBall(controlled, (dirX / d) * spd, (dirY / d) * spd, 108 + random() * 44);
      eventsRef.flags |= EVENT_KICK;
    } else if (input?.pass && canStrikeBall) {
      const target = findBestPassTarget(controlled, moveDx, moveDy);
      if (target) {
        const leadX = target.x + target.vx * 0.16;
        const leadY = target.y + target.vy * 0.16;
        const dx = leadX - controlled.x;
        const dy = leadY - controlled.y;
        const d = Math.max(1, hypot(dx, dy));
        const spd = clamp(d * 1.48, PHYSICS.passSpeedMin, PHYSICS.passSpeedMax);
        kickBall(controlled, (dx / d) * spd, (dy / d) * spd, 26);
        if (target.role !== 'gk') state.controlledId = target.id;
        eventsRef.flags |= EVENT_PASS;
      }
    }

    // AI updates
    updateTeamAI(0, dt, eventsRef);
    updateTeamAI(1, dt, eventsRef);
    resolvePlayerSeparation();
    updateBall(dt, eventsRef);
    updateParticlesAndEffects(dt);

    return eventsRef.flags;
  }

  reset();

  return {
    state,
    reset,
    resetPositions,
    step,
    spawnParticles,
    spawnGrassPuff,
    spawnImpactRing,
  };
}
