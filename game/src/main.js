// Entry point: fixed 1/60s simulation loop, screen transitions, WebAudio triggers, and ?shot= runner.
import { STEP, UI_BUTTONS } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import {
  createWorld,
  EVENT_FULLTIME,
  EVENT_GOAL,
  EVENT_KICK,
  EVENT_KICKOFF,
  EVENT_PASS,
  EVENT_POST,
  PHASE_FULLTIME,
} from './world.js';
import {
  createRenderer,
  SCREEN_FULLTIME,
  SCREEN_PAUSED,
  SCREEN_PLAY,
  SCREEN_TITLE,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');

const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);

function hitButton(click, rect) {
  return (
    click.viewX >= rect.x &&
    click.viewX <= rect.x + rect.w &&
    click.viewY >= rect.y &&
    click.viewY <= rect.y + rect.h
  );
}

function runShot(name) {
  const scene = stageShot(name, world, random);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, { muted: false, pointer: null });
    painted += 1;
    if (painted < 2) {
      requestAnimationFrame(paint);
    } else {
      window.__shotReady = true;
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let lastTime = performance.now();

  function announce(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function startMatch() {
    audio.unlock();
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.playWhistle('kickoff');
    announce('Kickoff! Garuda FC versus Komodo United.');
  }

  function handleUiAndActions() {
    const actions = input.consume();
    if (actions.mute) {
      audio.toggleMute();
      announce(audio.isMuted() ? 'Sound muted.' : 'Sound unmuted.');
    }

    let aimPoint = null;
    for (let i = 0; i < actions.clicks.length; i += 1) {
      const click = actions.clicks[i];
      audio.unlock();

      if (hitButton(click, UI_BUTTONS.mute)) {
        audio.toggleMute();
        if (!audio.isMuted()) audio.playUiClick();
        continue;
      }
      if (hitButton(click, UI_BUTTONS.pause) && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) {
        audio.playUiClick();
        screen = screen === SCREEN_PLAY ? SCREEN_PAUSED : SCREEN_PLAY;
        announce(screen === SCREEN_PAUSED ? 'Paused.' : 'Resumed.');
        continue;
      }

      if (screen === SCREEN_TITLE) {
        audio.playUiClick();
        startMatch();
        return null;
      }
      if (screen === SCREEN_PAUSED) {
        if (hitButton(click, UI_BUTTONS.resume)) {
          audio.playUiClick();
          screen = SCREEN_PLAY;
          announce('Resumed.');
        } else if (hitButton(click, UI_BUTTONS.restartPaused)) {
          audio.playUiClick();
          startMatch();
        }
        return null;
      }
      if (screen === SCREEN_FULLTIME) {
        if (hitButton(click, UI_BUTTONS.playAgain)) {
          audio.playUiClick();
          startMatch();
        }
        return null;
      }
      if (screen === SCREEN_PLAY) {
        aimPoint = { x: click.pitchX, y: click.pitchY };
      }
    }

    if (actions.confirm && screen === SCREEN_TITLE) {
      startMatch();
      return null;
    }
    if (actions.restart && (screen === SCREEN_FULLTIME || screen === SCREEN_PAUSED)) {
      startMatch();
      return null;
    }
    if (actions.confirm && screen === SCREEN_FULLTIME) {
      startMatch();
      return null;
    }
    if (actions.pause && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      audio.playUiClick();
      announce('Paused.');
      return null;
    }
    if ((actions.pause || actions.confirm) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      audio.playUiClick();
      announce('Resumed.');
      return null;
    }

    return {
      shoot: actions.shoot,
      pass: actions.pass,
      switchPlayer: actions.switchPlayer,
      aimPoint,
    };
  }

  function stepSimulation(edgeInput) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, null, true);
      return;
    }
    const mv = input.moveVector();
    const events = world.step(STEP, {
      moveDx: mv.dx,
      moveDy: mv.dy,
      shoot: edgeInput ? edgeInput.shoot : false,
      pass: edgeInput ? edgeInput.pass : false,
      switchPlayer: edgeInput ? edgeInput.switchPlayer : false,
      aimPoint: edgeInput ? edgeInput.aimPoint : null,
    });

    if (events & EVENT_KICK) audio.playKick(1);
    if (events & EVENT_PASS) audio.playPass();
    if (events & EVENT_POST) audio.playPost();
    if (events & EVENT_GOAL) {
      audio.playGoalCheer();
      const s = world.state.score;
      announce(`Goal! Garuda FC ${s[0]}, Komodo United ${s[1]}.`);
    }
    if (events & EVENT_KICKOFF) audio.playWhistle('kickoff');
    if ((events & EVENT_FULLTIME) || world.state.phase === PHASE_FULLTIME) {
      if (screen !== SCREEN_FULLTIME) {
        screen = SCREEN_FULLTIME;
        audio.playWhistle('fulltime');
        const s = world.state.score;
        announce(`Full time! Garuda FC ${s[0]}, Komodo United ${s[1]}. Press R or click Play Again.`);
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - lastTime) / 1000, MAX_FRAME);
    lastTime = now;

    let edgeInput = handleUiAndActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        stepSimulation(edgeInput);
        edgeInput = null;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }

    renderer.draw(world.state, screen, {
      muted: audio.isMuted(),
      pointer: input.pointer,
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Garuda Strikers. Press Space or click Kick Off to start.');
  requestAnimationFrame(frame);
}

if (shotParam) {
  runShot(shotParam);
} else {
  runGame();
}
