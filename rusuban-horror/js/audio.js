// Doorbell chime is audio/doorchime.mp3. The room hum is synthesized.
// If the file cannot be decoded, the chime falls back to the synth.
// Everything starts only after the first user gesture (resume).

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let bedOn = false;
  let clips = null;
  let loading = null;

  function ensure() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      return true;
    } catch (err) {
      ctx = null;
      return false;
    }
  }

  function resume() {
    if (!ensure()) return;
    if (ctx.state === "suspended") ctx.resume();
    ensureClips();
    if (!bedOn) {
      startBed();
      bedOn = true;
    }
  }

  function loadClip(url) {
    return fetch(url).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.arrayBuffer();
    }).then((buf) => ctx.decodeAudioData(buf));
  }

  function ensureClips() {
    if (clips || loading || !ctx) return loading;
    loading = Promise.all([
      loadClip("audio/doorchime.mp3").catch(() => null),
      loadClip("audio/doorknob.mp3").catch(() => null),
    ]).then(([chime, knob]) => {
      clips = { chime, knob };
    });
    return loading;
  }

  function playClip(buf, gain) {
    if (!ctx || !buf) return false;
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    src.buffer = buf;
    amp.gain.value = gain;
    src.connect(amp);
    amp.connect(master);
    src.start();
    return true;
  }

  function setMuted(next) {
    muted = next;
    if (master) master.gain.setTargetAtTime(next ? 0 : 0.9, ctx.currentTime, 0.03);
  }

  function startBed() {
    const hum = ctx.createBiquadFilter();
    hum.type = "lowpass";
    hum.frequency.value = 180;
    hum.Q.value = 0.7;

    const g = ctx.createGain();
    g.gain.value = 0.045;
    hum.connect(g);
    g.connect(master);

    [58, 61.7].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      og.gain.value = i === 0 ? 0.8 : 0.45;
      osc.connect(og);
      og.connect(hum);
      osc.start();
    });

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    lfo.start();

    const noise = noiseBuffer();
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = "lowpass";
    bp.frequency.value = 420;
    bp.Q.value = 0.5;
    const ng = ctx.createGain();
    ng.gain.value = 0.006;
    src.connect(bp);
    bp.connect(ng);
    ng.connect(master);
    src.start();
  }

  function noiseBuffer() {
    const length = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.96 + white * 0.04;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  function tone(freq, when, dur, gain, type) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const amp = ctx.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, when);
    filter.type = "lowpass";
    filter.frequency.value = 2400;
    amp.gain.setValueAtTime(0.0001, when);
    amp.gain.exponentialRampToValueAtTime(Math.max(gain, 0.0002), when + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(master);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  }

  function synthChime(level) {
    const t = ctx.currentTime + 0.02;
    const pin = level >= 2 ? 820 : 880;
    const pon = level >= 2 ? 590 : level === 1 ? 630 : 659;
    tone(pin, t, 0.16, 0.07);
    tone(pon, t + 0.18, 0.46, 0.06);
    if (level >= 2) tone(180, t + 0.04, 0.4, 0.02, "sine");
  }

  function doorbell(level) {
    if (!ctx) return;
    const play = () => {
      if (clips && playClip(clips.chime, 0.9)) {
        if (level >= 2) tone(96, ctx.currentTime, 0.4, 0.025, "sine");
        return;
      }
      synthChime(level);
    };
    if (clips) play();
    else if (loading) loading.then(play);
    else synthChime(level);
  }

  function knob() {
    if (!ctx) return;
    if (clips && playClip(clips.knob, 0.85)) return;
    thud();
  }

  function staticBurst(amount) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const dur = 0.12;
    const length = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "highpass";
    bp.frequency.value = 1800;
    const amp = ctx.createGain();
    amp.gain.value = 0.03 + (amount || 0) * 0.02;
    src.connect(bp);
    bp.connect(amp);
    amp.connect(master);
    src.start(t);
    src.stop(t + dur);
  }

  function thud() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(70, t, 0.28, 0.08, "sine");
  }

  // Two soft footfalls outside, the second cut short mid-step — the sound
  // of someone simply stopping, not a scream.
  function footstepsCutoff() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(58, t, 0.1, 0.045, "sine");
    tone(55, t + 0.34, 0.04, 0.04, "sine");
  }

  // Duck the whole mix (including the room hum) to near-silence for a
  // stretch, then let it settle back. Used for the beat of silence after
  // a wrong open, before the cut to the next screen.
  function duck(durationSec) {
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    const normal = muted ? 0 : 0.9;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(0, t + 0.2);
    master.gain.setValueAtTime(0, t + 0.2 + durationSec);
    master.gain.linearRampToValueAtTime(normal, t + 0.2 + durationSec + 0.5);
  }

  function keyTurn() {
    if (!ctx) return;
    const t = ctx.currentTime + 0.05;
    [0, 0.12, 0.26].forEach((offset, i) => {
      tone(1800 - i * 280, t + offset, 0.05, 0.03, "square");
    });
    tone(140, t + 0.34, 0.12, 0.04, "sine");
  }

  return {
    resume,
    setMuted,
    doorbell,
    knob,
    staticBurst,
    thud,
    footstepsCutoff,
    duck,
    keyTurn,
    isMuted() {
      return muted;
    },
  };
}
