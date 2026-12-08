// Keyboard and mouse input mapped to 1280x720 view space and pitch space.
import { unproject, VIEW } from './config.js';

export function createInput(canvas) {
  const held = new Set();
  const pointer = {
    viewX: VIEW.width * 0.65,
    viewY: VIEW.height * 0.65,
    pitchX: 650,
    pitchY: 250,
    active: false,
  };

  const pending = {
    shoot: false,
    pass: false,
    switchPlayer: false,
    pause: false,
    restart: false,
    mute: false,
    confirm: false,
    clicks: [],
  };

  function clientToView(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const offsetX = (rect.width - VIEW.width * scale) / 2;
    const offsetY = (rect.height - VIEW.height * scale) / 2;
    const viewX = Math.max(0, Math.min(VIEW.width, (clientX - rect.left - offsetX) / scale));
    const viewY = Math.max(0, Math.min(VIEW.height, (clientY - rect.top - offsetY) / scale));
    return { viewX, viewY };
  }

  function updatePointer(clientX, clientY) {
    const { viewX, viewY } = clientToView(clientX, clientY);
    const pitch = unproject(viewX, viewY);
    pointer.viewX = viewX;
    pointer.viewY = viewY;
    pointer.pitchX = pitch.x;
    pointer.pitchY = pitch.y;
    pointer.active = true;
  }

  const PREVENT_CODES = new Set([
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'Tab',
  ]);

  function onKeyDown(e) {
    if (PREVENT_CODES.has(e.code)) e.preventDefault();
    if (!held.has(e.code)) {
      if (e.code === 'Space' || e.code === 'KeyX') {
        pending.shoot = true;
        pending.confirm = true;
      } else if (e.code === 'Enter') {
        pending.confirm = true;
      } else if (e.code === 'KeyZ' || e.code === 'KeyC') {
        pending.pass = true;
      } else if (e.code === 'Tab') {
        pending.switchPlayer = true;
      } else if (e.code === 'KeyP' || e.code === 'Escape') {
        pending.pause = true;
      } else if (e.code === 'KeyR') {
        pending.restart = true;
      } else if (e.code === 'KeyM') {
        pending.mute = true;
      }
    }
    held.add(e.code);
  }

  function onKeyUp(e) {
    held.delete(e.code);
  }

  function onBlur() {
    held.clear();
  }

  function onPointerMove(e) {
    updatePointer(e.clientX, e.clientY);
  }

  function onPointerDown(e) {
    if (e.button !== 0) return;
    updatePointer(e.clientX, e.clientY);
    pending.clicks.push({
      viewX: pointer.viewX,
      viewY: pointer.viewY,
      pitchX: pointer.pitchX,
      pitchY: pointer.pitchY,
    });
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  function moveVector() {
    let dx = 0;
    let dy = 0;
    if (held.has('ArrowLeft') || held.has('KeyA')) dx -= 1;
    if (held.has('ArrowRight') || held.has('KeyD')) dx += 1;
    if (held.has('ArrowUp') || held.has('KeyW')) dy -= 1;
    if (held.has('ArrowDown') || held.has('KeyS')) dy += 1;
    if (dx !== 0 && dy !== 0) {
      const inv = Math.SQRT1_2;
      dx *= inv;
      dy *= inv;
    }
    return { dx, dy };
  }

  function consume() {
    const snapshot = {
      shoot: pending.shoot,
      pass: pending.pass,
      switchPlayer: pending.switchPlayer,
      pause: pending.pause,
      restart: pending.restart,
      mute: pending.mute,
      confirm: pending.confirm,
      clicks: pending.clicks.slice(),
    };
    pending.shoot = false;
    pending.pass = false;
    pending.switchPlayer = false;
    pending.pause = false;
    pending.restart = false;
    pending.mute = false;
    pending.confirm = false;
    pending.clicks.length = 0;
    return snapshot;
  }

  return {
    moveVector,
    consume,
    pointer,
  };
}
