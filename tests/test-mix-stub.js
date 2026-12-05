// Shared stub injected before the app script: fake getUserMedia that
// returns a synthesized mix — triangle-wave "voice" with vibrato and
// note envelopes, plus bass, kick, chord pad and hats underneath.
const MIX_STUB = `
<script>
/* TEST STUB: synthesized band mix with a real melody line */
(() => {
    let built = null;
    const MELODY = [
        ['A3', 220.0], ['C4', 261.63], ['E4', 329.63], ['G4', 392.0],
        ['A4', 440.0], ['G4', 392.0], ['E4', 329.63], ['C4', 261.63],
    ];
    const CELL = 0.62, NOTE_LEN = 0.55;
    navigator.mediaDevices.getUserMedia = async () => {
        if (built) return built.stream;
        const ctx = new AudioContext();
        const dest = ctx.createMediaStreamDestination();
        const master = ctx.createGain();
        master.gain.value = 0.9;
        master.connect(dest);

        // voice: triangle + 5.5 Hz vibrato, enveloped notes
        const voice = ctx.createOscillator(); voice.type = 'triangle';
        const vib = ctx.createOscillator(); vib.frequency.value = 5.5;
        const vibG = ctx.createGain(); vibG.gain.value = 4;
        vib.connect(vibG); vibG.connect(voice.frequency);
        const vEnv = ctx.createGain(); vEnv.gain.value = 0;
        const vLvl = ctx.createGain(); vLvl.gain.value = 0.4;
        voice.connect(vEnv); vEnv.connect(vLvl); vLvl.connect(master);

        // bass: sine an octave-ish below
        const bass = ctx.createOscillator(); bass.type = 'sine';
        const bEnv = ctx.createGain(); bEnv.gain.value = 0;
        const bLvl = ctx.createGain(); bLvl.gain.value = 0.55;
        bass.connect(bEnv); bEnv.connect(bLvl); bLvl.connect(master);

        // pad: detuned saws through a lowpass
        const padF = ctx.createBiquadFilter(); padF.type = 'lowpass'; padF.frequency.value = 750;
        const pLvl = ctx.createGain(); pLvl.gain.value = 0.14;
        padF.connect(pLvl); pLvl.connect(master);
        [110, 220, 261.63, 329.63].forEach(f => {
            const o = ctx.createOscillator(); o.type = 'sawtooth';
            o.frequency.value = f; o.detune.value = Math.random() * 12 - 6;
            o.connect(padF); o.start();
        });

        // kick: enveloped 58 Hz bursts; hats: bandpassed noise ticks
        const kick = ctx.createOscillator(); kick.frequency.value = 58;
        const kEnv = ctx.createGain(); kEnv.gain.value = 0;
        const kLvl = ctx.createGain(); kLvl.gain.value = 0.8;
        kick.connect(kEnv); kEnv.connect(kLvl); kLvl.connect(master);
        const nbuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const nd = nbuf.getChannelData(0);
        for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
        const hat = ctx.createBufferSource(); hat.buffer = nbuf; hat.loop = true;
        const hbp = ctx.createBiquadFilter(); hbp.type = 'bandpass'; hbp.frequency.value = 7500; hbp.Q.value = 1.1;
        const hEnv = ctx.createGain(); hEnv.gain.value = 0;
        const hLvl = ctx.createGain(); hLvl.gain.value = 0.4;
        hat.connect(hbp); hbp.connect(hEnv); hEnv.connect(hLvl); hLvl.connect(master);
        [voice, vib, bass, kick, hat].forEach(o => o.start());

        // sequencer: one voice note per CELL, kick on halves, hat quarters,
        // bass note per cell an octave under the voice
        const schedule = [];
        let step = 0, nextT = ctx.currentTime + 0.25, voiceOn = true;
        const g = (param, v, t, tc) => param.setTargetAtTime(v, t, tc);
        setInterval(() => {
            const ahead = ctx.currentTime + 0.3;
            while (nextT < ahead) {
                const t = nextT;
                if (voiceOn) {
                    const [name, f] = MELODY[step % MELODY.length];
                    voice.frequency.setValueAtTime(f, t);
                    g(vEnv.gain, 1.0, t, 0.02);
                    g(vEnv.gain, 0, t + NOTE_LEN, 0.03);
                    bass.frequency.setValueAtTime(f / 4, t);
                    schedule.push({ t0: t, t1: t + NOTE_LEN, name });
                }
                g(bEnv.gain, 0.9, t, 0.01); g(bEnv.gain, 0, t + 0.4, 0.05);
                g(kEnv.gain, 1.0, t, 0.004); g(kEnv.gain, 0, t + 0.09, 0.02);
                g(kEnv.gain, 0.8, t + CELL / 2, 0.004); g(kEnv.gain, 0, t + CELL / 2 + 0.09, 0.02);
                for (let q = 0; q < 4; q++) {
                    g(hEnv.gain, 0.5, t + q * CELL / 4, 0.003);
                    g(hEnv.gain, 0, t + q * CELL / 4 + 0.04, 0.012);
                }
                nextT += CELL; step++;
            }
        }, 60);

        window.__expectedNote = () => {
            const now = ctx.currentTime;
            for (const s of schedule)
                if (now >= s.t0 + 0.12 && now <= s.t1 - 0.02) return s.name;
            return null;
        };
        window.__stopVoice = () => { voiceOn = false; };
        window.__mixCtx = ctx;
        built = dest;
        return dest.stream;
    };
})();
</scr` + `ipt>
`;
module.exports = { MIX_STUB };
