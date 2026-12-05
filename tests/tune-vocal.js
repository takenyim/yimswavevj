// Offline replica of the test mix + the app's vocal DSP chain.
// Lets us grid-search detector parameters in seconds instead of
// 30-second browser round-trips.
'use strict';

const SR = 48000;
const DUR = 12;                      // seconds
const N_SAMPLES = SR * DUR;

/* ---------- signal generators (mirror test-mix-stub.js) ---------- */
const MELODY = [
    ['A3', 220.0], ['C4', 261.63], ['E4', 329.63], ['G4', 392.0],
    ['A4', 440.0], ['G4', 392.0], ['E4', 329.63], ['C4', 261.63],
];
const CELL = 0.62, NOTE_LEN = 0.55;

function tri (ph) {                    // triangle from phase (cycles)
    const t = ph - Math.floor(ph);
    return t < 0.5 ? 4 * t - 1 : 3 - 4 * t;
}
function saw (ph) {
    const t = ph - Math.floor(ph);
    return 2 * t - 1;
}

// one-pole exponential approach, replicates setTargetAtTime
function envStep (g, target, dt, tc) { return target + (g - target) * Math.exp(-dt / tc); }

function buildMix (voiceOn) {
    const x = new Float32Array(N_SAMPLES);
    // voice note schedule
    const notes = [];
    for (let t = 0.25, s = 0; t < DUR; t += CELL, s++) {
        const [name, f] = MELODY[s % MELODY.length];
        notes.push({ t0: t, t1: t + NOTE_LEN, name, f });
    }
    let vg = 0, bg = 0, kg = 0, hg = 0;
    let vph = 0, bph = 0, kph = 0;
    const padPh = [0, 0, 0, 0], padF = [110, 220, 261.63, 329.63];
    const padLp = [0, 0, 0, 0];        // crude LP750 for the pad saws
    const lpA = 1 - Math.exp(-2 * Math.PI * 750 / SR);
    let hpHatX = 0, hpHatY = 0;        // crude HP for hat noise
    let rng = 12345;
    const noise = () => (rng = (rng * 1103515245 + 12345) & 0x7fffffff) / 0x3fffffff - 1;
    const dt = 1 / SR;
    for (let i = 0; i < N_SAMPLES; i++) {
        const t = i * dt;
        // envelopes — accompaniment events run in every cell regardless
        // of whether the voice is on; the voice only sings when voiceOn
        let vT = 0, bT = 0, kT = 0, hT = 0, curF = MELODY[0][1];
        for (const n of notes) {
            if (t < n.t0) break;
            curF = n.f;
            if (voiceOn && t < n.t1) vT = 1;
            if (t < n.t0 + 0.4) bT = 0.9;
            if (t < n.t0 + 0.09) kT = 1;
            const half = n.t0 + CELL / 2;
            if (t >= half && t < half + 0.09) kT = Math.max(kT, 0.8);
            if ((t - n.t0) % (CELL / 4) < 0.04) hT = 0.5;
        }
        vg = envStep(vg, vT, dt, vT > vg ? 0.02 : 0.03);
        bg = envStep(bg, bT, dt, bT > bg ? 0.01 : 0.05);
        kg = envStep(kg, kT, dt, kT > kg ? 0.004 : 0.02);
        hg = envStep(hg, hT, dt, hT > hg ? 0.003 : 0.012);
        // voice: triangle + vibrato ±1%
        const fv = curF * (1 + 0.01 * Math.sin(2 * Math.PI * 5.5 * t));
        vph += fv * dt;
        bph += (curF / 4) * dt;
        kph += 58 * dt;
        let s = 0;
        s += tri(vph) * vg * 0.4;                       // voice
        s += Math.sin(2 * Math.PI * bph) * bg * 0.55;   // bass f/4
        for (let p = 0; p < 4; p++) {                   // pad saws -> LP750
            padPh[p] += padF[p] * dt;
            padLp[p] += lpA * (saw(padPh[p]) - padLp[p]);
            s += padLp[p] * 0.14;
        }
        s += Math.sin(2 * Math.PI * kph) * kg * 0.8;    // kick
        const nz = noise();                             // hat: crude HP
        hpHatY = 0.94 * (hpHatY + nz - hpHatX); hpHatX = nz;
        s += hpHatY * hg * 0.4;
        x[i] = s * 0.9;
    }
    return { x, notes };
}

/* ---------- RBJ biquads ---------- */
function biquad (type, f0, Q) {
    const w = 2 * Math.PI * f0 / SR, a = Math.sin(w) / 2 / Q;
    const cw = Math.cos(w);
    let b0, b1, b2, a0, a1, a2;
    if (type === 'hp') {
        b0 = (1 + cw) / 2; b1 = -(1 + cw); b2 = b0;
    } else {
        b0 = (1 - cw) / 2; b1 = 1 - cw; b2 = b0;
    }
    a0 = 1 + a; a1 = -2 * cw; a2 = 1 - a;
    return { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0, x1: 0, x2: 0, y1: 0, y2: 0 };
}
function biquadStep (f, x) {
    const y = f.b0 * x + f.b1 * f.x1 + f.b2 * f.x2 - f.a1 * f.y1 - f.a2 * f.y2;
    f.x2 = f.x1; f.x1 = x; f.y2 = f.y1; f.y1 = y;
    return y;
}

/* ---------- the app's YIN (parameterized) ---------- */
function makeYin (P) {
    const d = new Float32Array(4096), c = new Float32Array(4096);
    return function yin (buf, sr, prevTau) {
        const N = buf.length >> 1;
        const tauMin = Math.max(2, Math.floor(sr / 1050));
        const tauMax = Math.min(Math.floor(sr / P.fLo), N - 2);
        for (let tau = tauMin; tau <= tauMax + 1; tau++) {
            let sum = 0;
            for (let j = 0; j < N; j++) { const df = buf[j] - buf[j + tau]; sum += df * df; }
            d[tau] = sum;
        }
        let run = 0;
        for (let tau = tauMin; tau <= tauMax + 1; tau++) { run += d[tau]; c[tau] = run > 0 ? d[tau] * tau / run : 1; }
        let minVal = Infinity;
        for (let tau = tauMin + 1; tau <= tauMax - 1; tau++) if (c[tau] < minVal) minVal = c[tau];
        const thr = P.thr;
        if (minVal > thr) return { f0: 0, tau: 0 };
        let best = -1;
        for (let tau = tauMin + 1; tau <= tauMax - 1; tau++)
            if (c[tau] < thr && c[tau] <= c[tau - 1] && c[tau] < c[tau + 1]) { best = tau; break; }
        if (best < 0) return { f0: 0, tau: 0 };
        if (P.probe) {
            while (best / 2 >= tauMin + 1) {
                let bt = -1, bv = Infinity;
                const half = Math.round(best / 2);
                for (let tau = Math.max(tauMin + 1, half - 2); tau <= Math.min(tauMax - 1, half + 2); tau++)
                    if (c[tau] < bv) { bv = c[tau]; bt = tau; }
                if (bt > 0 && bv < thr * P.probe) best = bt; else break;
            }
        }
        if (prevTau >= tauMin && prevTau <= tauMax) {
            let bt = -1, bv = Infinity;
            const lo = Math.max(tauMin + 1, Math.round(prevTau * 0.94));
            const hi = Math.min(tauMax - 1, Math.round(prevTau * 1.06));
            for (let tau = lo; tau <= hi; tau++) if (c[tau] < bv) { bv = c[tau]; bt = tau; }
            if (bt > 0 && bv < c[best] + 0.06 && bt < best * 1.8) best = bt;
        }
        if (sr / best < P.guardHz && c[best] > thr * P.guardK) return { f0: 0, tau: 0 };
        const a2 = c[best - 1], b2 = c[best], c2 = c[best + 1];
        const den = a2 - 2 * b2 + c2;
        const shift = den !== 0 ? 0.5 * (a2 - c2) / den : 0;
        const period = best + Math.max(-0.5, Math.min(0.5, shift));
        return period > 0 ? { f0: sr / period, tau: period } : { f0: 0, tau: 0 };
    };
}

/* ---------- evaluation ---------- */
function evaluate (P, verbose) {
    const { x, notes } = buildMix(true);
    const { x: xi } = buildMix(false);   // instrumental only
    const hp1 = biquad('hp', P.hp, 0.7071), hp2 = biquad('hp', P.hp, 0.7071);
    const lp1 = biquad('lp', 1100, 0.7071), lp2 = biquad('lp', 1100, 0.7071);
    const hp1i = biquad('hp', P.hp, 0.7071), hp2i = biquad('hp', P.hp, 0.7071);
    const lp1i = biquad('lp', 1100, 0.7071), lp2i = biquad('lp', 1100, 0.7071);
    const yin = makeYin(P);
    const buf = new Float32Array(4096);
    const hop = 1024;
    let det = 0, detN = 0, cor = 0, fp = 0, fpN = 0, prevTau = 0;
    const misses = {};
    for (let off = 0; off + 4096 < N_SAMPLES; off += hop) {
        const t = (off + 2048) / SR;
        for (let j = 0; j < 4096; j++) {
            buf[j] = biquadStep(lp2, biquadStep(lp1, biquadStep(hp2, biquadStep(hp1, x[off + j]))));
        }
        const r = yin(buf, SR, prevTau);
        prevTau = r.f0 > 0 ? r.tau : 0;
        const note = notes.find(n => t >= n.t0 + 0.06 && t <= n.t1 - 0.02);
        if (note) {
            detN++;
            if (r.f0 > 0) {
                det++;
                const n = 69 + 12 * Math.log2(r.f0 / 440);
                const name = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][((Math.round(n) % 12) + 12) % 12] + (Math.floor(Math.round(n) / 12) - 1);
                if (name === note.name) cor++;
                else misses[note.name + '>' + name] = (misses[note.name + '>' + name] || 0) + 1;
            }
        }
    }
    // instrumental pass
    prevTau = 0;
    let fpT = 0;
    for (let off = SR * 2; off + 4096 < N_SAMPLES; off += hop) {
        for (let j = 0; j < 4096; j++) {
            buf[j] = biquadStep(lp2i, biquadStep(lp1i, biquadStep(hp2i, biquadStep(hp1i, xi[off + j]))));
        }
        const r = yin(buf, SR, prevTau);
        prevTau = r.f0 > 0 ? r.tau : 0;
        fpT++;
        if (r.f0 > 0) fp++;
    }
    const R = {
        det: det / detN * 100, acc: det ? cor / det * 100 : 0, fp: fp / fpT * 100,
    };
    if (verbose) {
        console.log(`det=${R.det.toFixed(1)}% acc=${R.acc.toFixed(1)}% fp=${R.fp.toFixed(1)}%`);
        const m = Object.entries(misses).sort((a, b) => b[1] - a[1]).slice(0, 6);
        if (m.length) console.log('  misses:', m.map(([k, v]) => k + 'x' + v).join(' '));
    }
    return R;
}

const grid = process.argv[2] === 'grid';
if (!grid) {
    const P = { hp: 140, fLo: 100, thr: 0.375, probe: 1.0, guardHz: 125, guardK: 0.6 };
    console.log('current app params:');
    evaluate(P, true);
} else {
    const rows = [];
    for (const hp of [140, 180, 220, 260])
        for (const thr of [0.3, 0.375, 0.45, 0.5])
            for (const probe of [0, 0.8, 1.0, 1.2])
                for (const guardHz of [125, 150]) {
                    const P = { hp, fLo: 100, thr, probe, guardHz, guardK: 0.6 };
                    const r = evaluate(P);
                    const score = Math.min(r.det, 100) * 0.35 + r.acc * 0.5 - r.fp * 1.0;
                    rows.push({ ...P, ...r, score });
                }
    rows.sort((a, b) => b.score - a.score);
    console.log('top 12:');
    for (const r of rows.slice(0, 12))
        console.log(`hp=${r.hp} thr=${r.thr} probe=${r.probe} guard=${r.guardHz}  ->  det=${r.det.toFixed(1)} acc=${r.acc.toFixed(1)} fp=${r.fp.toFixed(1)}  score=${r.score.toFixed(1)}`);
}
