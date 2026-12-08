// Deterministic screenshot scenes for ?shot=kickoff|play|goal|fulltime&seed=N.
import { PITCH, STEP } from './config.js';
import { SCREEN_FULLTIME, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { PHASE_FULLTIME, PHASE_PLAY } from './world.js';

export function stageShot(name, world, random) {
  world.reset();

  if (name === 'play') {
    const s = world.state;
    s.phase = PHASE_PLAY;
    s.score = [1, 0];
    s.clock = 47 + 12 * STEP;

    // Position a thrilling goalmouth attack in front of Komodo United's right goal
    const p = s.players;
    // Garuda FC (attacking right)
    p[0].x = 46; p[0].y = 250; // GK
    p[1].x = 435; p[1].y = 245; // #4 DEF holding midfield
    p[2].x = 710; p[2].y = 148; // #8 MID supporting top channel
    p[3].x = 812; p[3].y = 308; // #7 FWD making run into box
    p[4].x = 788; p[4].y = 226; // #10 FWD controlled striker

    // Komodo United (defending right goal)
    p[5].x = 972; p[5].y = 236; // #1 GK poised on line
    p[6].x = 864; p[6].y = 238; // #5 DEF closing down shot
    p[7].x = 830; p[7].y = 186; // #6 MID pressing from side
    p[8].x = 740; p[8].y = 335; // #11 FWD tracking back
    p[9].x = 615; p[9].y = 255; // #9 FWD waiting for counter

    // Seeded slight variation so seed=N stays deterministic yet unique per seed
    for (let i = 1; i < p.length; i += 1) {
      if (p[i].role !== 'gk') {
        p[i].x += (random() - 0.5) * 14;
        p[i].y += (random() - 0.5) * 14;
      }
    }

    s.controlledId = 4;
    s.ball.ownerId = 4;
    s.ball.x = p[4].x + 15;
    s.ball.y = p[4].y + 4;

    // Step forward 12 real ticks: #10 strikes toward the top corner, defenders contest, GK dives!
    for (let tick = 0; tick < 12; tick += 1) {
      const shootNow = tick === 2;
      world.step(STEP, {
        moveDx: 0.92,
        moveDy: -0.35,
        shoot: shootNow,
        aimPoint: shootNow ? { x: PITCH.width + 10, y: 204 + (random() - 0.5) * 18 } : null,
      });
    }
    s.clock = 47;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'goal') {
    const s = world.state;
    s.phase = PHASE_PLAY;
    s.score = [0, 0];
    s.clock = 24;

    const p = s.players;
    // Set up Garuda #10 cleanly firing a winner into the right goal
    p[0].x = 55; p[0].y = 250;
    p[1].x = 460; p[1].y = 240;
    p[2].x = 760; p[2].y = 140;
    p[3].x = 875; p[3].y = 315;
    p[4].x = 918; p[4].y = 232;

    p[5].x = 976; p[5].y = 292; // GK beaten toward lower corner
    p[6].x = 902; p[6].y = 266;
    p[7].x = 845; p[7].y = 185;
    p[8].x = 730; p[8].y = 320;
    p[9].x = 580; p[9].y = 245;

    s.controlledId = 4;
    s.ball.ownerId = 4;
    s.ball.x = p[4].x + 14;
    s.ball.y = p[4].y - 4;

    // Step until shot crosses goal line + 22 frames into confetti burst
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
        if (postGoalTicks >= 22) break;
      }
    }
    return { screen: SCREEN_PLAY };
  }

  if (name === 'fulltime') {
    const s = world.state;
    s.score = [2, 1];
    s.clock = 0;
    s.phase = PHASE_FULLTIME;
    s.crowdExcitement = 0.9;

    // Natural midfield post-match positions
    const p = s.players;
    p[0].x = 120; p[0].y = 250;
    p[1].x = 390; p[1].y = 215;
    p[2].x = 470; p[2].y = 305;
    p[3].x = 525; p[3].y = 210;
    p[4].x = 560; p[4].y = 262;
    p[5].x = 880; p[5].y = 250;
    p[6].x = 640; p[6].y = 230;
    p[7].x = 610; p[7].y = 315;
    p[8].x = 540; p[8].y = 345;
    p[9].x = 685; p[9].y = 185;

    world.spawnParticles(520, 250, 25, 45, ['#ef4444', '#ffffff', '#facc15'], [70, 200], [120, 260]);
    for (let i = 0; i < 20; i += 1) {
      world.step(STEP, null, true);
    }
    return { screen: SCREEN_FULLTIME };
  }

  // Default: 'kickoff'
  world.step(STEP, null, true);
  return { screen: SCREEN_TITLE };
}
