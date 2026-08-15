// Touch Ribbon Controller (Partition Mode 100% Exact Bounding Hit Test Fix)

import { positionToFreq, positionToScaleNote, getScaleNotes } from './scales.js';

export class TouchRibbon {
    constructor(element, options = {}) {
        this.element = element;
        this.mode = options.mode || 'continuous';
        this.rootKey = options.rootKey || 'C';
        this.scaleType = options.scaleType || 'major';
        this.lang = options.lang || 'kr';
        
        this.activePointerId = null;
        this.scaleNotes = [];
        this.currentNote = null;
        this.currentFreq = 261.63;
        this.mouthX = 0.5;
        this.pitchRatio = 0.5;

        this.onNoteStart = options.onNoteStart || (() => {});
        this.onNoteChange = options.onNoteChange || (() => {});
        this.onNoteEnd = options.onNoteEnd || (() => {});

        this.init();
    }

    init() {
        this.updateScaleNotes();
        this.render();
        this.bindEvents();
    }

    updateScaleNotes() {
        this.scaleNotes = getScaleNotes(this.rootKey, this.scaleType);
    }

    setScale(rootKey, scaleType) {
        this.rootKey = rootKey;
        this.scaleType = scaleType;
        this.updateScaleNotes();
        this.render();
    }

    setMode(mode) {
        this.mode = mode;
        this.render();
    }

    setLanguage(lang) {
        this.lang = lang;
        this.render();
    }

    getNoteDisplayName(note) {
        if (this.lang === 'kr') {
            return note.krName;
        }
        return note.fullName;
    }

    render() {
        this.element.innerHTML = '';
        this.element.className = `touch-ribbon mode-${this.mode}`;

        if (this.mode === 'partition') {
            this.renderPartitionMode();
        } else {
            this.renderContinuousMode();
        }
    }

    renderPartitionMode() {
        const displayNotes = [...this.scaleNotes].reverse();

        const grid = document.createElement('div');
        grid.className = 'partition-grid';

        const rootBadgeText = this.lang === 'kr' ? '근음' : 'ROOT';
        const mouthText = this.lang === 'kr' ? '◀ 입 열기 ▶' : '◀ Mouth ▶';

        const totalNotes = displayNotes.length;
        const topIndex = 0;
        const bottomIndex = totalNotes - 1;

        displayNotes.forEach((note, index) => {
            const tile = document.createElement('div');
            tile.className = `partition-tile ${note.isRoot ? 'is-root' : ''}`;
            tile.dataset.midi = note.midi;
            tile.dataset.freq = note.freq;
            tile.dataset.name = this.getNoteDisplayName(note);
            
            const showMouthText = (index === topIndex || index === bottomIndex);

            tile.innerHTML = `
                <div class="tile-bg"></div>
                <div class="tile-content">
                    <span class="note-name-kr">${this.getNoteDisplayName(note)}</span>
                    ${note.isRoot ? `<span class="root-badge">${rootBadgeText}</span>` : ''}
                </div>
                ${showMouthText ? `
                    <div class="mouth-indicator">
                        <span>${mouthText}</span>
                    </div>
                ` : ''}
            `;

            grid.appendChild(tile);
        });

        this.element.appendChild(grid);
    }

    renderContinuousMode() {
        const ribbonContainer = document.createElement('div');
        ribbonContainer.className = 'continuous-ribbon-container';
        
        const displayNotes = [...this.scaleNotes].reverse();
        let ticksHtml = '';

        const rootBadgeText = this.lang === 'kr' ? '★ 근음' : '★ ROOT';

        displayNotes.forEach((note) => {
            const minMidi = 55;
            const maxMidi = 77;
            const normY = (note.midi - minMidi) / (maxMidi - minMidi);
            const topPercent = (1 - normY) * 100;
            const displayName = this.getNoteDisplayName(note);

            ticksHtml += `
                <div class="ribbon-tick ${note.isRoot ? 'is-root' : ''}" style="top: ${topPercent}%;">
                    <span class="tick-line"></span>
                    <span class="tick-label">${displayName} ${note.isRoot ? rootBadgeText : ''}</span>
                </div>
            `;
        });

        ribbonContainer.innerHTML = `
            <div class="continuous-bg"></div>
            <div class="ticks-layer">${ticksHtml}</div>
            <div class="active-touch-indicator" id="touchIndicator"></div>
        `;

        this.element.appendChild(ribbonContainer);
        this.touchIndicator = ribbonContainer.querySelector('#touchIndicator');
    }

    bindEvents() {
        this.element.addEventListener('pointerdown', (e) => this.handlePointerDown(e));
        this.element.addEventListener('pointermove', (e) => this.handlePointerMove(e));
        this.element.addEventListener('pointerup', (e) => this.handlePointerUp(e));
        this.element.addEventListener('pointercancel', (e) => this.handlePointerUp(e));

        this.element.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
        this.element.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    }

    getTouchCoords(e) {
        const rect = this.element.getBoundingClientRect();
        const clientX = e.clientX;
        const clientY = e.clientY;

        const mouthX = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
        const pitchRatio = Math.max(0, Math.min(1, 1 - ((clientY - rect.top) / Math.max(1, rect.height))));

        return { mouthX, pitchRatio, clientX, clientY, rect };
    }

    handlePointerDown(e) {
        this.activePointerId = e.pointerId;
        this.element.setPointerCapture(e.pointerId);

        const { mouthX, pitchRatio, clientX, clientY } = this.getTouchCoords(e);
        this.mouthX = mouthX;
        this.pitchRatio = pitchRatio;

        this.calculateNoteAndFreq(pitchRatio, clientX, clientY);
        this.updateActiveTileHighlight(e);

        this.onNoteStart({
            freq: this.currentFreq,
            mouthX: this.mouthX,
            pitchRatio: this.pitchRatio,
            noteName: this.currentNote ? this.getNoteDisplayName(this.currentNote) : ''
        });
    }

    handlePointerMove(e) {
        if (this.activePointerId !== e.pointerId) return;

        const { mouthX, pitchRatio, clientX, clientY } = this.getTouchCoords(e);
        this.mouthX = mouthX;
        this.pitchRatio = pitchRatio;

        this.calculateNoteAndFreq(pitchRatio, clientX, clientY);
        this.updateActiveTileHighlight(e);

        this.onNoteChange({
            freq: this.currentFreq,
            mouthX: this.mouthX,
            pitchRatio: this.pitchRatio,
            noteName: this.currentNote ? this.getNoteDisplayName(this.currentNote) : ''
        });
    }

    handlePointerUp(e) {
        if (this.activePointerId === e.pointerId) {
            try {
                this.element.releasePointerCapture(e.pointerId);
            } catch (err) {}
            this.activePointerId = null;
            this.clearActiveHighlights();

            this.onNoteEnd();
        }
    }

    calculateNoteAndFreq(pitchRatio, clientX, clientY) {
        if (this.mode === 'partition') {
            const displayNotes = [...this.scaleNotes].reverse();
            const grid = this.element.querySelector('.partition-grid');
            
            if (grid && clientY !== undefined) {
                const gridRect = grid.getBoundingClientRect();
                const relativeY = clientY - gridRect.top;
                const normY = Math.max(0, Math.min(0.9999, relativeY / Math.max(1, gridRect.height)));
                
                // 100% exact mathematical mapping to physical partition tile lines!
                const tileIndex = Math.floor(normY * displayNotes.length);
                const selectedNote = displayNotes[tileIndex];
                
                if (selectedNote) {
                    this.currentNote = selectedNote;
                    this.currentFreq = selectedNote.freq;
                    return;
                }
            }
            
            this.currentNote = positionToScaleNote(pitchRatio, this.scaleNotes);
            this.currentFreq = this.currentNote.freq;
        } else {
            this.currentFreq = positionToFreq(pitchRatio);
            this.currentNote = positionToScaleNote(pitchRatio, this.scaleNotes);
        }
    }

    updateActiveTileHighlight(e) {
        if (this.mode === 'partition') {
            const tiles = this.element.querySelectorAll('.partition-tile');
            tiles.forEach(tile => {
                if (this.currentNote && parseInt(tile.dataset.midi) === this.currentNote.midi) {
                    tile.classList.add('active');
                } else {
                    tile.classList.remove('active');
                }
            });
        } else if (this.touchIndicator) {
            const rect = this.element.getBoundingClientRect();
            const topPos = (1 - this.pitchRatio) * rect.height;
            const leftPos = this.mouthX * rect.width;

            this.touchIndicator.style.display = 'block';
            this.touchIndicator.style.top = `${topPos}px`;
            this.touchIndicator.style.left = `${leftPos}px`;
        }
    }

    clearActiveHighlights() {
        const tiles = this.element.querySelectorAll('.partition-tile');
        tiles.forEach(tile => tile.classList.remove('active'));
        if (this.touchIndicator) {
            this.touchIndicator.style.display = 'none';
        }
    }
}
