// Web Audio API Synthesizer for Otamatone vocal sounds

class AudioEngine {
    constructor() {
        this.ctx = null;
        this.oscSaw = null;
        this.oscSquare = null;
        this.filterNode = null;
        this.gainNode = null;
        this.masterGain = null;
        this.lfo = null;
        this.lfoGain = null;
        
        this.isPlaying = false;
        this.currentFreq = 261.63; // C4 default
        this.mouthOpenness = 0.5; // X-axis 0 ~ 1
        this.vibratoSpeed = 6; // Hz
        this.vibratoDepth = 0; // Cents or Hz
        this.isMuted = false;
        
        this.volume = 0.7;
    }

    init() {
        if (this.ctx) return;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioContext();

        // Master Volume
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
        this.masterGain.connect(this.ctx.destination);

        // Main Envelope Gain
        this.gainNode = this.ctx.createGain();
        this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);

        // Biquad Formant / Wah Filter
        this.filterNode = this.ctx.createBiquadFilter();
        this.filterNode.type = 'lowpass';
        this.filterNode.Q.setValueAtTime(4.5, this.ctx.currentTime); // Otamatone nasal resonance Q
        this.filterNode.frequency.setValueAtTime(800, this.ctx.currentTime);

        // Connect filter -> main gain -> master gain
        this.filterNode.connect(this.gainNode);
        this.gainNode.connect(this.masterGain);

        // LFO for Vibrato
        this.lfo = this.ctx.createOscillator();
        this.lfo.type = 'sine';
        this.lfo.frequency.setValueAtTime(this.vibratoSpeed, this.ctx.currentTime);

        this.lfoGain = this.ctx.createGain();
        this.lfoGain.gain.setValueAtTime(0, this.ctx.currentTime);

        this.lfo.connect(this.lfoGain);
        this.lfo.start();
    }

    ensureContext() {
        if (!this.ctx) {
            this.init();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    startNote(freq, mouthX = 0.5) {
        this.ensureContext();

        this.currentFreq = freq;
        this.mouthOpenness = mouthX;

        const now = this.ctx.currentTime;

        if (!this.isPlaying) {
            // Stop previous oscillators if existing
            this.stopOscillators();

            // Create Sawtooth oscillator
            this.oscSaw = this.ctx.createOscillator();
            this.oscSaw.type = 'sawtooth';
            this.oscSaw.frequency.setValueAtTime(freq, now);

            // Create Square oscillator (sub harmonic nasal layer)
            this.oscSquare = this.ctx.createOscillator();
            this.oscSquare.type = 'square';
            this.oscSquare.frequency.setValueAtTime(freq, now);

            // Connect LFO vibrato to oscillator pitch
            this.lfoGain.connect(this.oscSaw.frequency);
            this.lfoGain.connect(this.oscSquare.frequency);

            // Mix oscillators (Saw: 0.7, Square: 0.3)
            const sawGain = this.ctx.createGain();
            sawGain.gain.value = 0.7;
            const squareGain = this.ctx.createGain();
            squareGain.gain.value = 0.3;

            this.oscSaw.connect(sawGain);
            this.oscSquare.connect(squareGain);

            sawGain.connect(this.filterNode);
            squareGain.connect(this.filterNode);

            this.oscSaw.start(now);
            this.oscSquare.start(now);

            this.isPlaying = true;
        } else {
            // Glissando / quick pitch update
            this.oscSaw.frequency.setTargetAtTime(freq, now, 0.015);
            this.oscSquare.frequency.setTargetAtTime(freq, now, 0.015);
        }

        // Update Wah filter based on X mouth opening
        this.updateMouthFilter(mouthX);

        // Attack envelope
        this.gainNode.gain.cancelScheduledValues(now);
        this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
        this.gainNode.gain.linearRampToValueAtTime(0.8, now + 0.02);
    }

    updateNote(freq, mouthX = 0.5) {
        if (!this.isPlaying || !this.ctx) return;

        this.currentFreq = freq;
        this.mouthOpenness = mouthX;
        const now = this.ctx.currentTime;

        this.oscSaw.frequency.setTargetAtTime(freq, now, 0.012);
        this.oscSquare.frequency.setTargetAtTime(freq, now, 0.012);

        this.updateMouthFilter(mouthX);
    }

    stopNote() {
        if (!this.isPlaying || !this.ctx) return;

        const now = this.ctx.currentTime;
        this.gainNode.gain.cancelScheduledValues(now);
        this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
        this.gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

        setTimeout(() => {
            if (!this.isPlaying) {
                this.stopOscillators();
            }
        }, 70);

        this.isPlaying = false;
    }

    stopOscillators() {
        if (this.oscSaw) {
            try { this.oscSaw.stop(); } catch (e) {}
            this.oscSaw.disconnect();
            this.oscSaw = null;
        }
        if (this.oscSquare) {
            try { this.oscSquare.stop(); } catch (e) {}
            this.oscSquare.disconnect();
            this.oscSquare = null;
        }
    }

    updateMouthFilter(mouthX) {
        if (!this.filterNode || !this.ctx) return;
        // mouthX ranges from 0 (closed, low pass ~400Hz) to 1 (wide open, low pass ~3600Hz)
        const minCutoff = 350;
        const maxCutoff = 3800;
        const cutoffFreq = minCutoff + Math.pow(mouthX, 1.5) * (maxCutoff - minCutoff);
        const qValue = 3.5 + mouthX * 3.0; // Q increases slightly as mouth opens for squawky vocal tone

        const now = this.ctx.currentTime;
        this.filterNode.frequency.setTargetAtTime(cutoffFreq, now, 0.01);
        this.filterNode.Q.setTargetAtTime(qValue, now, 0.01);
    }

    setVibrato(enabled, depth = 8) {
        this.vibratoDepth = enabled ? depth : 0;
        if (this.lfoGain && this.ctx) {
            this.lfoGain.gain.setTargetAtTime(this.vibratoDepth, this.ctx.currentTime, 0.05);
        }
    }

    setVolume(val) {
        this.volume = val;
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.05);
        }
    }
}

export const audioEngine = new AudioEngine();
