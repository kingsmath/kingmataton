// Note frequencies, Korean traditional key names (다,라,마,바,사,가,나), and scale definitions

const NOTE_NAMES_ENG = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const NOTE_NAMES_KR = ['도', '도#', '레', '레#', '미', '파', '파#', '솔', '솔#', '라', '라#', '시'];

export const KOREAN_KEYS = {
    'C': '다',
    'C#': '올림 다',
    'D': '라',
    'D#': '올림 라',
    'E': '마',
    'F': '바',
    'F#': '올림 바',
    'G': '사',
    'G#': '올림 사',
    'A': '가',
    'A#': '올림 가',
    'B': '나'
};

export function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
}

export const MIN_MIDI = 55; // G3
export const MAX_MIDI = 77; // F5

export const ALL_NOTES = [];
for (let midi = MIN_MIDI; midi <= MAX_MIDI; midi++) {
    const noteIndex = midi % 12;
    const octave = Math.floor(midi / 12) - 1;
    const engName = NOTE_NAMES_ENG[noteIndex];
    const krNameBase = NOTE_NAMES_KR[noteIndex];
    
    let krName = krNameBase;
    let enName = `${engName}${octave}`;

    if (octave === 3) {
        krName = `낮은 ${krNameBase}`;
    } else if (octave === 5) {
        krName = `높은 ${krNameBase}`;
    } else if (midi === 60) {
        krName = `가온 도`;
    }

    const freq = midiToFreq(midi);
    
    ALL_NOTES.push({
        midi,
        name: engName,
        krName,
        fullName: enName,
        octave,
        freq,
        isRoot: engName === 'C'
    });
}

// Pure Korean & Pure English Scale Names (Added Arabic/Hijaz scale!)
export const SCALES = {
    major: {
        kr: '장음계',
        en: 'Major',
        intervals: [0, 2, 4, 5, 7, 9, 11]
    },
    minor: {
        kr: '단음계',
        en: 'Minor',
        intervals: [0, 2, 3, 5, 7, 8, 10]
    },
    pentatonicMajor: {
        kr: '오음계',
        en: 'Pentatonic',
        intervals: [0, 2, 4, 7, 9]
    },
    pentatonicMinor: {
        kr: '마이너 오음계',
        en: 'Minor Pentatonic',
        intervals: [0, 3, 5, 7, 10]
    },
    blues: {
        kr: '블루스',
        en: 'Blues',
        intervals: [0, 3, 5, 6, 7, 10]
    },
    dorian: {
        kr: '도리안',
        en: 'Dorian',
        intervals: [0, 2, 3, 5, 7, 9, 10]
    },
    arabic: {
        kr: '아랍 음계',
        en: 'Arabic (Hijaz)',
        intervals: [0, 1, 4, 5, 7, 8, 10] // Arabic Hijaz Scale
    },
    insen: {
        kr: '일본 음계',
        en: 'Japanese Insen',
        intervals: [0, 1, 5, 7, 10]
    },
    chromatic: {
        kr: '반음계',
        en: 'Chromatic',
        intervals: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    }
};

export const ROOT_KEYS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function getScaleNotes(rootKey = 'C', scaleType = 'major') {
    const rootIndex = NOTE_NAMES_ENG.indexOf(rootKey);
    if (rootIndex === -1) return ALL_NOTES;

    const scaleObj = SCALES[scaleType] || SCALES.major;
    const allowedPitchClasses = scaleObj.intervals.map(interval => (rootIndex + interval) % 12);

    return ALL_NOTES.filter(note => allowedPitchClasses.includes(note.midi % 12)).map(note => ({
        ...note,
        isRoot: (note.midi % 12) === rootIndex
    }));
}

export function positionToFreq(normalizedY) {
    const minFreq = ALL_NOTES[0].freq;
    const maxFreq = ALL_NOTES[ALL_NOTES.length - 1].freq;
    
    const minLog = Math.log2(minFreq);
    const maxLog = Math.log2(maxFreq);
    const currentLog = minLog + normalizedY * (maxLog - minLog);
    
    return Math.pow(2, currentLog);
}

export function positionToScaleNote(normalizedY, scaleNotes) {
    if (!scaleNotes || scaleNotes.length === 0) return ALL_NOTES[0];

    const targetFreq = positionToFreq(normalizedY);
    let closestNote = scaleNotes[0];
    let minDiff = Math.abs(targetFreq - closestNote.freq);

    for (let i = 1; i < scaleNotes.length; i++) {
        const diff = Math.abs(targetFreq - scaleNotes[i].freq);
        if (diff < minDiff) {
            minDiff = diff;
            closestNote = scaleNotes[i];
        }
    }

    return closestNote;
}
