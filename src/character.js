// Interactive Character Controller (Idle Note Badge Text: "화면 터치" / "Touch Screen")

export class OtamatoneCharacter {
    constructor(containerElement) {
        this.container = containerElement;
        this.mouthX = 0.5;
        this.pitchRatio = 0.5;
        this.isPlaying = false;
        this.vibrato = false;
        this.lang = 'kr';
        
        this.render();
        this.bindElements();
    }

    render() {
        this.container.innerHTML = `
            <div class="otamatone-face-wrapper" id="faceWrapper">
                <!-- Floating Semi-Transparent Title Above Character -->
                <div class="character-overlay-title" id="overlayTitle">킹마타톤</div>

                <!-- 2x Enlarged SVG Character Assembly -->
                <div class="note-character-svg-wrapper" id="noteCharacter">
                    <svg viewBox="0 0 400 400" class="character-svg">
                        <!-- Floor Shadow -->
                        <ellipse class="floor-shadow" cx="200" cy="325" rx="75" ry="12" fill="#3D220F" opacity="0.35" />
                        
                        <!-- Stem & Flag -->
                        <path d="M 245 155 L 265 55 C 315 65 345 110 325 140 C 300 120 280 105 270 90 L 255 155 Z" 
                              fill="#FFDC33" stroke="#3D220F" stroke-width="7" stroke-linejoin="round"/>
                        
                        <!-- Main Head Circle -->
                        <circle cx="200" cy="210" r="85" fill="#FFDC33" stroke="#3D220F" stroke-width="8"/>
                        
                        <!-- Glossy Highlight -->
                        <ellipse cx="165" cy="160" rx="22" ry="12" fill="#FFFFFF" opacity="0.6" transform="rotate(-20 165 160)"/>
                        
                        <!-- Blue Bowler Hat -->
                        <g transform="translate(145, 110) rotate(-12)">
                            <ellipse cx="30" cy="25" rx="36" ry="10" fill="#1A54B8"/>
                            <ellipse cx="30" cy="22" rx="34" ry="8" fill="#2575FC" stroke="#3D220F" stroke-width="5"/>
                            <path d="M 12 20 C 12 0 48 0 48 20 Z" fill="#2575FC" stroke="#3D220F" stroke-width="5" stroke-linejoin="round"/>
                        </g>
                        
                        <!-- Left Eye (^ Happy Arch) -->
                        <path id="leftEye" d="M 148 192 Q 162 176 176 192" fill="none" stroke="#3D220F" stroke-width="7" stroke-linecap="round"/>
                        
                        <!-- Right Eye (^ Happy Arch) -->
                        <path id="rightEye" d="M 224 192 Q 238 176 252 192" fill="none" stroke="#3D220F" stroke-width="7" stroke-linecap="round"/>
                        
                        <!-- Pink Cheeks -->
                        <ellipse class="cheek cheek-left" cx="145" cy="212" rx="14" ry="8" fill="#FF7B9C" opacity="0.85"/>
                        <ellipse class="cheek cheek-right" cx="255" cy="212" rx="14" ry="8" fill="#FF7B9C" opacity="0.85"/>
                        
                        <!-- Dynamic Mouth Group (Closed slit to Natural Open) -->
                        <g class="mouth-group" id="mouthGroup" style="transform-origin: 200px 235px;">
                            <path id="mouthOuter" d="M 168 220 Q 200 220 232 220 Q 232 256 200 256 Q 168 256 168 220 Z" fill="#8B1E0F" stroke="#3D220F" stroke-width="6" stroke-linejoin="round"/>
                            <path id="mouthTongue" d="M 180 240 Q 200 228 220 240 Q 212 253 188 253 Z" fill="#FF6584"/>
                            <path d="M 165 219 Q 170 215 174 219" fill="none" stroke="#3D220F" stroke-width="4" stroke-linecap="round"/>
                            <path d="M 226 219 Q 230 215 235 219" fill="none" stroke="#3D220F" stroke-width="4" stroke-linecap="round"/>
                        </g>
                    </svg>

                    <!-- Floating Current Note Badge (Idle text: "화면 터치") -->
                    <div class="current-note-badge" id="noteBadge">👆 화면 터치</div>
                </div>
            </div>
        `;
    }

    bindElements() {
        this.faceWrapper = this.container.querySelector('#faceWrapper');
        this.overlayTitle = this.container.querySelector('#overlayTitle');
        this.noteCharacter = this.container.querySelector('#noteCharacter');
        this.mouthGroup = this.container.querySelector('#mouthGroup');
        this.mouthOuter = this.container.querySelector('#mouthOuter');
        this.mouthTongue = this.container.querySelector('#mouthTongue');
        this.noteBadge = this.container.querySelector('#noteBadge');
        this.cheeks = this.container.querySelectorAll('.cheek');
    }

    setTitle(lang) {
        this.lang = lang;
        if (this.overlayTitle) {
            if (lang === 'kr') {
                this.overlayTitle.textContent = '킹마타톤';
                this.overlayTitle.className = 'character-overlay-title title-kr';
            } else {
                this.overlayTitle.textContent = 'KINGMATATONE';
                this.overlayTitle.className = 'character-overlay-title title-en';
            }
        }
        if (!this.isPlaying && this.noteBadge) {
            this.noteBadge.textContent = this.lang === 'kr' ? '👆 화면 터치' : '👆 Touch Screen';
        }
    }

    update(state) {
        if (state.mouthX !== undefined) this.mouthX = Math.max(0, Math.min(1, state.mouthX));
        if (state.pitchRatio !== undefined) this.pitchRatio = Math.max(0, Math.min(1, state.pitchRatio));
        if (state.isPlaying !== undefined) this.isPlaying = state.isPlaying;
        if (state.vibrato !== undefined) this.vibrato = state.vibrato;

        this.updateMouth();
        this.updateHeadWiggle();
        
        if (state.noteName) {
            this.noteBadge.textContent = state.noteName;
            this.noteBadge.classList.add('active');
        } else if (!this.isPlaying) {
            this.noteBadge.textContent = this.lang === 'kr' ? '👆 화면 터치' : '👆 Touch Screen';
            this.noteBadge.classList.remove('active');
        }
    }

    updateMouth() {
        const x = this.mouthX;
        const mouthScaleY = 0.25 + x * 0.85;
        const mouthScaleX = 0.65 + x * 0.45;

        if (this.mouthGroup) {
            this.mouthGroup.style.transform = `scale(${mouthScaleX}, ${mouthScaleY})`;
        }
    }

    updateHeadWiggle() {
        if (this.isPlaying) {
            const rotate = (this.pitchRatio - 0.5) * 55;
            
            if (this.noteCharacter) {
                this.noteCharacter.style.transform = `rotate(${rotate}deg)`;
            }

            if (this.vibrato) {
                this.faceWrapper.classList.add('vibrato-shake');
            } else {
                this.faceWrapper.classList.remove('vibrato-shake');
            }
        } else {
            if (this.noteCharacter) {
                this.noteCharacter.style.transform = 'rotate(0deg)';
            }
            this.faceWrapper.classList.remove('vibrato-shake');
        }
    }
}
