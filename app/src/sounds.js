// "Time's up" sounds, synthesised with the Web Audio API: no audio files,
// nothing to download, works offline.

export const TIMER_SOUNDS = ['bell', 'goose', 'buzzer', 'gameover', 'whistle', 'alarm', 'beep'];

// Each sound schedules its nodes on `ctx` starting at time `t` and returns its length in seconds
const SOUNDS = {
    // Classic single beep (the original sound)
    beep(ctx, out, t) {
        tone(ctx, out, { type: 'sine', freq: 800, start: t, dur: 0.5, gain: 0.3 });
        return 0.5;
    },

    // Two-note "ding-dong" doorbell
    bell(ctx, out, t) {
        bellNote(ctx, out, 1318.5, t, 1.4); // E6
        bellNote(ctx, out, 1046.5, t + 0.38, 1.8); // C6
        return 2.2;
    },

    // Game-show buzzer: low, rough and a little detuned
    buzzer(ctx, out, t) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        filter.connect(out);
        for (const freq of [138, 146.5]) {
            tone(ctx, filter, { type: 'sawtooth', freq, start: t, dur: 0.85, gain: 0.16, attack: 0.01, release: 0.08 });
        }
        return 0.9;
    },

    // Descending "game over" arpeggio
    gameover(ctx, out, t) {
        const notes = [783.99, 659.25, 523.25, 392.0]; // G5 E5 C5 G4
        notes.forEach((freq, i) => {
            const last = i === notes.length - 1;
            tone(ctx, out, {
                type: 'triangle', freq, start: t + i * 0.17, dur: last ? 0.7 : 0.16,
                gain: 0.32, attack: 0.005, release: last ? 0.5 : 0.05,
            });
        });
        return 1.3;
    },

    // Two goose honks, to match the game's mascot
    goose(ctx, out, t) {
        honk(ctx, out, t, 0.26);
        honk(ctx, out, t + 0.34, 0.36);
        return 0.8;
    },

    // Referee whistle: a high trill
    whistle(ctx, out, t) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 2800;
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 28;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 140;
        lfo.connect(lfoGain).connect(osc.frequency);
        const g = envelope(ctx, out, t, 0.9, 0.22, 0.02, 0.12);
        osc.connect(g);
        osc.start(t); lfo.start(t);
        osc.stop(t + 0.95); lfo.stop(t + 0.95);
        return 0.95;
    },

    // Three quick alarm beeps
    alarm(ctx, out, t) {
        for (let i = 0; i < 3; i++) {
            tone(ctx, out, { type: 'square', freq: 1046.5, start: t + i * 0.22, dur: 0.12, gain: 0.12, attack: 0.003, release: 0.02 });
        }
        return 0.7;
    },
};

function envelope(ctx, out, start, dur, peak, attack = 0.01, release = 0.1) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + attack);
    g.gain.setValueAtTime(peak, Math.max(start + attack, start + dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    g.connect(out);
    return g;
}

function tone(ctx, out, { type, freq, start, dur, gain, attack = 0.01, release = 0.1 }) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    osc.connect(envelope(ctx, out, start, dur, gain, attack, release));
    osc.start(start);
    osc.stop(start + dur + 0.02);
}

function bellNote(ctx, out, freq, start, dur) {
    // A few inharmonic partials with fast-to-slow decay give a struck-metal sound
    [[1, 0.3], [2.76, 0.09], [5.4, 0.04]].forEach(([ratio, peak]) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq * ratio;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(peak, start + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur / ratio ** 0.5);
        osc.connect(g).connect(out);
        osc.start(start);
        osc.stop(start + dur);
    });
}

function honk(ctx, out, start, dur) {
    // Nasal sawtooth with a falling pitch, shaped by two resonant filters
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, start);
    osc.frequency.linearRampToValueAtTime(480, start + dur * 0.25);
    osc.frequency.exponentialRampToValueAtTime(300, start + dur);
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass'; f1.frequency.value = 1100; f1.Q.value = 3;
    const f2 = ctx.createBiquadFilter();
    f2.type = 'peaking'; f2.frequency.value = 2400; f2.Q.value = 2; f2.gain.value = 8;
    osc.connect(f1).connect(f2).connect(envelope(ctx, out, start, dur, 0.55, 0.02, 0.08));
    osc.start(start);
    osc.stop(start + dur + 0.02);
}

// One shared context, unlocked on the first tap (iOS and Chrome only allow
// audio to start after a user gesture).
let sharedCtx = null;
function getContext() {
    if (sharedCtx) return sharedCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    sharedCtx = new Ctx();
    return sharedCtx;
}

if (typeof window !== 'undefined') {
    const unlock = () => {
        getContext()?.resume().catch(() => {});
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('keydown', unlock, true);
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
}

export function playTimerSound(id) {
    const ctx = getContext();
    if (!ctx) return;
    ctx.resume?.().catch(() => {});
    (SOUNDS[id] || SOUNDS.bell)(ctx, ctx.destination, ctx.currentTime + 0.02);
}

// Renders a sound to a WAV blob (used to preview/test sounds offline)
export async function renderTimerSound(id, sampleRate = 44100) {
    const length = 3 * sampleRate;
    const ctx = new OfflineAudioContext(1, length, sampleRate);
    const dur = (SOUNDS[id] || SOUNDS.bell)(ctx, ctx.destination, 0.01);
    const buffer = await ctx.startRendering();
    const samples = buffer.getChannelData(0).slice(0, Math.ceil((dur + 0.1) * sampleRate));
    const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const str = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); str(8, 'WAVE');
    str(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * 2, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    str(36, 'data'); view.setUint32(40, samples.length * 2, true);
    samples.forEach((v, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
    return new Blob([view], { type: 'audio/wav' });
}
