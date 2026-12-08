// Synthesized WebAudio sound effects (zero external audio files).
// Sounds: kick thump, pass tap, goalpost clang, referee whistle, goal cheer, UI click.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuffer && ctx) {
      const length = Math.floor(ctx.sampleRate * 1.8);
      noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function isMuted() {
    return muted;
  }

  function setMuted(next) {
    muted = Boolean(next);
    if (!muted) ensureContext();
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function playKick(power = 1) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const gain = audio.createGain();
    const osc = audio.createOscillator();
    osc.type = 'sine';
    const startFreq = 135 + 35 * power;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);

    gain.gain.setValueAtTime(0.32 * Math.min(1.2, power), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    if (noiseBuffer) {
      const src = audio.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(900, now);
      filter.Q.value = 1.2;
      const nGain = audio.createGain();
      nGain.gain.setValueAtTime(0.14 * Math.min(1.2, power), now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      src.connect(filter);
      filter.connect(nGain);
      nGain.connect(audio.destination);
      src.start(now);
      src.stop(now + 0.07);
    }
  }

  function playPass() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.07);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playPost() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const freqs = [680, 1045];
    for (let i = 0; i < freqs.length; i += 1) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freqs[i], now);
      gain.gain.setValueAtTime(i === 0 ? 0.2 : 0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(now);
      osc.stop(now + 0.36);
    }
  }

  function playWhistleBurst(startOffset, duration) {
    const audio = ensureContext();
    if (!audio) return;
    const start = audio.currentTime + startOffset;
    const carrier = audio.createOscillator();
    const carrierB = audio.createOscillator();
    const lfo = audio.createOscillator();
    const lfoGain = audio.createGain();
    const gain = audio.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(2820, start);
    carrierB.type = 'sine';
    carrierB.frequency.setValueAtTime(3040, start);

    // Pea-whistle trill modulation
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(36, start);
    lfoGain.gain.setValueAtTime(95, start);

    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);
    lfoGain.connect(carrierB.frequency);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.13, start + 0.018);
    gain.gain.setValueAtTime(0.12, start + Math.max(0.02, duration - 0.04));
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    carrier.connect(gain);
    carrierB.connect(gain);
    gain.connect(audio.destination);

    lfo.start(start);
    carrier.start(start);
    carrierB.start(start);
    lfo.stop(start + duration + 0.02);
    carrier.stop(start + duration + 0.02);
    carrierB.stop(start + duration + 0.02);
  }

  function playWhistle(kind = 'kickoff') {
    if (kind === 'fulltime') {
      playWhistleBurst(0, 0.22);
      playWhistleBurst(0.29, 0.16);
      playWhistleBurst(0.52, 0.48);
    } else {
      playWhistleBurst(0, 0.32);
    }
  }

  function playGoalCheer() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;

    // Crowd roar (bandpass noise swell)
    if (noiseBuffer) {
      const src = audio.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(650, now);
      filter.frequency.linearRampToValueAtTime(1100, now + 0.45);
      filter.frequency.linearRampToValueAtTime(750, now + 1.6);
      filter.Q.value = 0.7;

      const gain = audio.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.18);
      gain.gain.setValueAtTime(0.24, now + 0.9);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.75);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.destination);
      src.start(now);
      src.stop(now + 1.8);
    }

    // Rising celebratory fanfare notes
    const notes = [523.25, 659.25, 783.99, 1046.5];
    for (let i = 0; i < notes.length; i += 1) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      const t = now + i * 0.075;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    }
  }

  function playUiClick() {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.045);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  return {
    unlock,
    isMuted,
    setMuted,
    toggleMute,
    playKick,
    playPass,
    playPost,
    playWhistle,
    playGoalCheer,
    playUiClick,
  };
}
