// audio.js — every sound is synthesized with WebAudio. No audio files,
// no network: kicks thump, the whistle blows, and the crowd roars on goals.

export function createSoundEngine() {
  let context = null;
  let crowdGain = null;
  let crowdOn = false;

  function ensureContext() {
    if (!context) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      crowdGain = context.createGain();
      crowdGain.gain.value = 0.0;
      crowdGain.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function playTone(frequency, duration, type, volume, slideTo) {
    const ctx = ensureContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  }

  function playKickSound(hard) {
    playTone(hard ? 150 : 110, 0.12, 'sine', hard ? 0.5 : 0.32, 55);
  }

  function playWhistleSound(times) {
    const ctx = ensureContext();
    if (!ctx) return;
    for (let i = 0; i < times; i++) {
      const start = ctx.currentTime + i * 0.35;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(2350, start);
      oscillator.frequency.setValueAtTime(2650, start + 0.08);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
      gain.gain.setValueAtTime(0.12, start + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.32);
    }
  }

  // A goal cheer: filtered noise that swells, holds, then fades away.
  function playCrowdCheer() {
    const ctx = ensureContext();
    if (!ctx) return;
    const length = Math.floor(ctx.sampleRate * 2.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.5, ctx.currentTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2.2);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  // A low, constant murmur underneath play; it swells after a goal.
  function startCrowdMurmur() {
    const ctx = ensureContext();
    if (!ctx || crowdOn) return;
    crowdOn = true;
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    source.connect(filter);
    filter.connect(crowdGain);
    source.start();
    crowdGain.gain.linearRampToValueAtTime(0.035, ctx.currentTime + 1.5);
  }

  function setCrowdExcitement(level) {
    if (!context || !crowdGain) return;
    crowdGain.gain.linearRampToValueAtTime(0.03 + level * 0.12, context.currentTime + 0.4);
  }

  // A short happy jingle for the full-time whistle, three rising notes.
  function playFullTimeJingle() {
    playTone(523, 0.18, 'triangle', 0.25);
    setTimeout(() => playTone(659, 0.18, 'triangle', 0.25), 180);
    setTimeout(() => playTone(784, 0.4, 'triangle', 0.28), 360);
  }

  return {
    unlock: ensureContext,
    playKickSound,
    playWhistleSound,
    playCrowdCheer,
    startCrowdMurmur,
    setCrowdExcitement,
    playFullTimeJingle,
  };
}
