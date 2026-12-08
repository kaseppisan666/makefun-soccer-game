// Deterministic screenshot scenes for ?shot=kickoff|play|goal|fulltime&seed=1.
import { PITCH, STEP } from './config.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { PHASE_FULLTIME, PHASE_PLAY } from './world.js';

export function stageShot(name, world, random) {
  world.reset();

  if (name === 'play') {
    const s = world.state;
    s.phase = PHASE_PLAY;
    s.score = [1, 0];
    s.clock = 47 + 13 * STEP;

    // Position a clean, dramatic goalmouth attack in front of Komodo United's right goal
    const p = s.players;
    // Garuda FC (attacking right)
    p[0].x = 46; p[0].y = 250;   // #1 GK
    p[1].x = 425; p[1].y = 258;  // #4 DEF holding midfield
    p[2].x = 625; p[2].y = 148;  // #8 MID supporting top channel
    p[3].x = 838; p[3].y = 355;  // #7 FWD making far-post run
    p[4].x = 720; p[4].y = 252;  // #10 FWD controlled striker

    // Komodo United (defending right goal)
    p[5].x = 972; p[5].y = 272;  // #1 GK poised to dive toward upper corner
    p[6].x = 776; p[6].y = 324;  // #5 DEF closing down clear below shot line
    p[7].x = 705; p[7].y = 168;  // #6 MID chasing above
    p[8].x = 675; p[8].y = 362;  // #11 FWD tracking back
    p[9].x = 555; p[9].y = 232;  // #9 FWD waiting for counter

    // Seeded slight variation so seed=N stays deterministic yet unique per seed
    for (let i = 1; i < p.length; i += 1) {
      if (p[i].role !== 'gk' && i !== 4) {
        p[i].x += (random() - 0.5) * 10;
        p[i].y += (random() - 0.5) * 10;
      }
    }

    s.controlledId = 4;
    s.ball.ownerId = 4;
    s.ball.x = p[4].x + 15;
    s.ball.y = p[4].y - 2;

    // Step forward 13 real ticks: #10 strikes cleanly, ball races mid-air, GK dives!
    for (let tick = 0; tick < 13; tick += 1) {
      const shootNow = tick === 2;
      world.step(STEP, {
        moveDx: 0.94,
        moveDy: -0.32,
        shoot: shootNow,
        aimPoint: shootNow ? { x: PITCH.width + 18, y: 196 + (random() - 0.5) * 8 } : null,
      });
    }
    s.clock = 47;
    s.possession = [62, 38];
    return { screen: SCREEN_PLAY };
  }

  if (name === 'goal') {
    const s = world.state;
    s.phase = PHASE_PLAY;
    s.score = [0, 0];
    s.clock = 24;

    const p = s.players;
    // Set up Garuda #10 firing into the upper-right net
    p[0].x = 55; p[0].y = 250;
    p[1].x = 460; p[1].y = 240;
    p[2].x = 760; p[2].y = 140;
    p[3].x = 865; p[3].y = 322;
    p[4].x = 918; p[4].y = 232;

    p[5].x = 976; p[5].y = 292; // GK beaten toward lower corner
    p[6].x = 892; p[6].y = 276;
    p[7].x = 838; p[7].y = 180;
    p[8].x = 720; p[8].y = 325;
    p[9].x = 580; p[9].y = 245;

    s.controlledId = 4;
    s.ball.ownerId = 4;
    s.ball.x = p[4].x + 14;
    s.ball.y = p[4].y - 4;

    // Step until shot crosses goal line + 18 frames into confetti burst
    let postGoalTicks = 0;
    for (let tick = 0; tick < 60; tick += 1) {
      world.step(STEP, {
        moveDx: 1,
        moveDy: -0.2,
        shoot: tick === 1,
        aimPoint: tick === 1 ? { x: PITCH.width + 25, y: 212 } : null,
      });
      if (s.phase !== PHASE_PLAY) {
        postGoalTicks += 1;
        if (postGoalTicks >= 18) break;
      }
    }
    s.shake.x *= 0.2;
    s.shake.y *= 0.2;
    s.goalFlash = 0.65;
    s.possession = [64, 36];
    return { screen: SCREEN_PLAY };
  }

  if (name === 'fulltime') {
    const s = world.state;
    s.score = [2, 1];
    s.clock = 0;
    s.phase = PHASE_FULLTIME;
    s.crowdExcitement = 1.0;
    s.possession = [58, 42];

    // Frame the victory trophy card cleanly with celebrating Garuda left & Komodo right
    const p = s.players;
    p[0].x = 88; p[0].y = 250;
    p[1].x = 185; p[1].y = 175;
    p[2].x = 172; p[2].y = 355;
    p[3].x = 248; p[3].y = 435;
    p[4].x = 228; p[4].y = 278;
    p[5].x = 915; p[5].y = 250;
    p[6].x = 815; p[6].y = 225;
    p[7].x = 830; p[7].y = 345;
    p[8].x = 768; p[8].y = 425;
    p[9].x = 788; p[9].y = 160;

    const colors = ['#ef4444', '#ffffff', '#facc15', '#fb923c', '#38bdf8'];
    world.spawnParticles(220, 220, 45, 36, colors, [70, 210], [140, 260]);
    world.spawnParticles(500, 140, 60, 32, colors, [90, 240], [120, 240]);
    world.spawnParticles(780, 220, 45, 36, colors, [70, 210], [140, 260]);
    for (let i = 0; i < 16; i += 1) {
      world.step(STEP, null, true);
    }
    return { screen: SCREEN_FULLTIME };
  }

  // Default: 'kickoff'
  for (let i = 0; i < 6; i += 1) {
    world.step(STEP, null, true);
  }
  world.state.possession = [50, 50];
  return { screen: SCREEN_TITLE };
}
