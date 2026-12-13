import { formFor, blockedStrike } from "./campaign.mjs";
import { flightTime } from "./weight.mjs";
import { nextHit } from "./sim.mjs";
import { outer } from "./frontier.mjs";

// Audio is built locally. No samples, background timers or requests for autoplay.
// Events follow simulation time. The audio clock only shapes sounds once triggered.
import { activeTeam, teams } from "./squads.mjs";
export class Soundscape {
  enabled = false;
  active = false;
  last = null;
  ctx = null;
  nextBeat = 0;
  beat = 0;
  nextBird = 0;
  seed = 87653;
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  open() {
    const c = (this.ctx = new AudioContext());
    const bus = (this.bus = c.createGain());
    bus.gain.value = 0.0001;
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 10;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.006;
    limiter.release.value = 0.28;
    bus.connect(limiter).connect(c.destination);
    this.noise = c.createBuffer(1, 4 * c.sampleRate, c.sampleRate);
    const samples = this.noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = this.random() * 2 - 1;
    this.air = c.createBiquadFilter();
    this.air.type = "lowpass";
    this.air.frequency.value = 365;
    const wind = c.createBufferSource();
    wind.buffer = this.noise;
    wind.loop = true;
    const level = c.createGain();
    level.gain.value = 0.126;
    wind.connect(this.air).connect(level).connect(bus);
    wind.start();
  }
  toggle() {
    if (!this.ctx) {
      try {
        this.open();
      } catch {
        return false;
      }
    }
    this.enabled = !this.enabled;
    this.listen(this.enabled);
    if (this.enabled) this.tone(480);
    return this.enabled;
  }
  listen(desired) {
    const on = this.enabled && desired && !document.hidden;
    if (!this.ctx || on === this.active) return;
    const c = this.ctx;
    this.active = on;
    if (on) {
      this.nextBeat = c.currentTime + 0.35;
      this.nextBird = c.currentTime + 1.5;
      this.last = null;
      if (c.state === "suspended") c.resume().catch(() => {});
    }
    this.bus.gain.setTargetAtTime(on ? 0.48 : 0, c.currentTime, 0.045);
  }
  // Each cue is a short one-shot. Even pitched noise stops and disconnects.
  voice(type, from, to, duration, volume, offset = 0, attack = 0.006, pan = 0) {
    if (!this.active) return;
    const c = this.ctx;
    const at = c.currentTime + offset;
    const env = c.createGain();
    let src, mod, frequency;
    if (type === "noise") {
      src = c.createBufferSource();
      src.buffer = this.noise;
      mod = c.createBiquadFilter();
      mod.type = "bandpass";
      mod.Q.value = 0.741;
      frequency = mod.frequency;
      src.connect(mod).connect(env);
    } else {
      src = c.createOscillator();
      src.type = type;
      frequency = src.frequency;
      src.connect(env);
    }
    frequency.setValueAtTime(from, at);
    frequency.exponentialRampToValueAtTime(to, at + duration);
    env.gain.setValueAtTime(0.00001, at);
    env.gain.exponentialRampToValueAtTime(volume, at + attack);
    env.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    let side;
    if (pan && c.createStereoPanner) {
      side = c.createStereoPanner();
      side.pan.value = pan;
      env.connect(side).connect(this.bus);
    } else env.connect(this.bus);
    if (mod) src.start(at, this.random() * 1.7);
    else src.start(at);
    src.stop(at + duration + 0.025);
    src.onended = () => {
      src.disconnect();
      mod?.disconnect();
      env.disconnect();
      side?.disconnect();
    };
  }
  tone(f = 270) {
    if (!this.active || this.announce > this.ctx.currentTime) return;
    this.announce = this.ctx.currentTime + 0.052;
    this.voice("sine", f, f * 0.992, 0.33, 0.079);
    this.voice("triangle", f * 2, f * 2, 0.16, 0.045, 0.025);
    this.voice("noise", 1500, 490, 0.076, 0.068);
  }
  drum(level = 1, offset = 0) {
    this.voice("sine", 122, 33, 0.774, 0.323 * level, offset, 0.014);
    this.voice("triangle", 81, 37, 0.872, 0.168 * level, offset + 0.009);
    this.voice("noise", 630, 85, 0.659, 0.467 * level, offset);
  }
  footfall(form, distance, leg, weight) {
    if (!this.active) return;
    const scale = [1.19, 0.52, 0.43, 0.686, 0.204, 0.143, 0.473, 0.442][form];
    const gain = (scale * weight) / (1 + Math.max(0, distance - 25) * 0.0138);
    const side = leg ? 0.27 : -0.27;
    const duration = form === 0 ? 0.714 : form === 5 || form === 4 ? 0.158 : 0.367;
    this.voice("sine", 108 / Math.sqrt(scale), 32, duration, 0.261 * gain, 0, 0.008, side);
    this.voice("noise", 470, 68, duration, 0.324 * gain, 0.018, 0.015, side);
    this.voice("noise", 1670, 406, duration * 0.585, 0.14 * gain, 0.051, 0.014, side * 0.717);
  }
  impact(form, deflected) {
    if (!this.active) return;
    if (deflected) {
      this.chimes(660);
      return;
    }
    this.drum(form === 0 || form === 3 ? 1.69 : 1.14);
    if (form === 7) this.chimes(380);
    if (form === 5) this.call();
    if (form === 6 || form === 3 || form === 0 || form === 7) {
      for (let i = 0; i < 7; i++)
        this.voice(
          "noise",
          1050 + this.random() * 1600,
          130,
          0.42,
          0.157,
          i * 0.076,
          0.01,
          this.random() - 0.5,
        );
    }
    if (form === 0) this.voice("noise", 190, 1200, 1.83, 0.218, 0.16, 0.31);
  }
  chimes(hz) {
    for (let j = 0; j < 5; j++) {
      const f = hz * [1, 1.5, 2, 2.75, 3][j];
      this.voice("sine", f, f * 1.009, 1.31, 0.082, j * 0.081, 0.012, (j - 2) * 0.28);
      this.voice("sine", f + 2, f * 0.992, 1.1, 0.039, j * 0.081 + 0.01);
    }
  }
  call() {
    for (const n of [73.42, 109.99, 146.83]) {
      this.voice("triangle", n * 0.91, n, 2.15, 0.09, 0.015, 0.33);
      this.voice("sine", n * 2, n * 2.018, 1.5, 0.063, 0.16, 0.3);
    }
  }
  score(battle, map) {
    const t = this.ctx.currentTime;
    if (t >= this.nextBeat) {
      const n = this.beat++ % 16;
      const base = [73.42, 65.41, 55][map];
      if (battle) {
        this.drum(n % 4 === 0 ? 0.276 : 0.131);
        if (n % 4 === 2) this.drum(0.093, 0.291);
        if (n % 2 === 0) this.voice("triangle", base, base * 0.997, 0.8, 0.064, 0.032, 0.068);
      } else {
        const index = [
          1, 1.5, 2, 1.5, 1.333, 1.5, 2, 2.245, 1.778, 1.5, 1.333, 1.121, 1, 1.5, 1.333, 1.121,
        ][n];
        this.voice(
          "sine",
          base * 2 * index,
          base * 2 * index,
          2.928,
          0.047,
          0.05,
          0.635,
          Math.sin(n * 0.436) * 0.52,
        );
        if (n % 4 === 0) this.voice("triangle", base, base * 1.01, 3.15, 0.053, 0.09, 0.74);
      }
      this.nextBeat = t + (battle ? 0.585 : 1.417);
    }
    if (!battle && t >= this.nextBird) {
      const base = 1700 + this.random() * 600,
        pan = this.random() * 1.35 - 0.675;
      this.voice("sine", base, base * 1.43, 0.214, 0.014, 0, 0.099, pan);
      this.voice("sine", base * 1.28, base * 0.97, 0.282, 0.011, 0.194, 0.083, pan);
      this.nextBird = t + 6 + this.random() * 12;
    }
  }
  update(s, playing) {
    this.listen(playing);
    if (!this.active) return;
    const t = this.ctx.currentTime;
    const q = activeTeam(s).target ? activeTeam(s) : teams(s).find((q) => q.target) || activeTeam(s);
    const form = formFor(s),
      wind = nextHit(s);
    const current = {
      s,
      level: s.wave,
      threat: !s.peace,
      rest: q.rest > 0,
      contact: !!q.target,
      flash: q.flash,
      cut: q.impact?.at,
      parry: q.riposte?.at,
      call: s.called,
      air: q.evade > 0,
      rush: s.boost > 0,
      warning: q.counter < 1.18 && q.target === -1 && !q.evade,
      alert: s.breaches,
      fire: s.hazards?.active?.start,
      saved: s.hazards?.saved,
      cast: !s.peace && wind < 3.2 && !blockedStrike(s),
      release: !s.peace && wind < flightTime && !blockedStrike(s),
      delivered: Object.values(s.delivered).reduce((a, b) => a + b, 0),
      kills: s.kills,
      close: s.pures.some((p) => !outer(p)),
      issue: s.tactic.flash,
      ride: s.rider?.walk ? Math.floor(s.rider.step / 2.7) : 0,
    };
    this.air.frequency.setTargetAtTime(331 + 87 * Math.sin(t * 0.32) + s.map * 32, t, 0.2);
    this.score(current.threat || current.close || current.contact, s.map);
    const prev = this.last;
    this.last = current;
    if (!prev || prev.s !== s) return;
    if (current.fire && current.fire !== prev.fire) {
      if (s.hazards.active.storm) {
        this.voice("noise", 1300, 140, 0.82, 0.567);
        this.voice("noise", 245, 43, 3.6, 0.57, 0.096, 0.085);
      }
      for (const delay of [0.29, 0.95, 1.62]) {
        this.voice("sine", 444, 441, 1.62, 0.094, delay);
        this.voice("triangle", 905, 887, 0.79, 0.057, delay);
      }
    }
    if (current.saved > prev.saved) this.chimes(602);
    if (current.alert > prev.alert || (current.threat && !prev.threat)) {
      this.call();
      this.drum();
      this.nextBeat = t + 0.62;
    }
    if (current.issue !== prev.issue && current.issue) this.chimes(form === 7 ? 738 : 490);
    if ((current.air && !prev.air) || (current.rush && !prev.rush)) {
      this.voice("noise", 410, 3860, 0.721, 0.28, 0, 0.13, -0.54);
      this.voice("noise", 3950, 840, 0.772, 0.229, 0.103, 0.159, 0.59);
    }
    if (current.warning && !prev.warning) {
      this.voice("noise", 110, 1210, 0.77, 0.24, 0, 0.43);
      this.voice("triangle", 178, 213, 0.89, 0.072, 0.01, 0.49);
    }
    if (current.flash !== prev.flash && current.flash) {
      if (q.result === "Dodged") this.tone(720);
      else this.drum(0.535);
    }
    if (current.delivered > prev.delivered && (!this.nextLoad || t > this.nextLoad)) {
      this.voice("triangle", 520, 402, 0.213, 0.035);
      this.voice("sine", 832, 829, 0.212, 0.039, 0.077);
      this.nextLoad = t + 1;
    }
    if (current.ride && current.ride !== prev.ride) {
      this.voice("noise", 509, 173, 0.145, 0.167, 0, 0.006, 0.28);
      this.voice("triangle", 170, 104, 0.128, 0.062, 0.054);
    }
    if (current.kills > prev.kills) {
      this.voice("noise", 1200, 360, 0.818, 0.26, 0.03, 0.097);
      this.tone(395);
    }
    if (current.parry != null && current.parry !== prev.parry) {
      this.voice("sine", 818, 1230, 0.182, 0.072, 0.041);
      this.voice("triangle", 1280, 1660, 0.293, 0.079, 0.108);
    }
    if (
      current.cut != null &&
      current.cut !== prev.cut &&
      q.impact.at > s.time - 0.231 &&
      (!this.nextLine || t > this.nextLine)
    ) {
      const pan = q.impact.index % 2 ? 0.41 : -0.41;
      const force = q.impact.perfect ? 0.195 : s.boost ? 0.139 : 0.099;
      this.voice("noise", 3331, 891, 0.194, force, 0, 0.016, pan);
      this.voice("sine", 1375, 764, 0.263, 0.032, 0.015, 0.018, pan * 0.49);
      this.voice("noise", 161, 38, 0.166, force * 0.78, 0.035, 0.008, -pan * 0.304);
      this.nextLine = t + 0.104;
    }
    if (current.threat) {
      if (form === 7 && current.cast && !prev.cast) this.chimes(428);
      if (form === 6 && current.release && !prev.release)
        this.voice("noise", 822, 87, 1.014, 0.38, 0, 0.145);
      if (form === 2 && current.call && !prev.call && s.tactic.spent !== -2) this.call();
    }
  }
}
