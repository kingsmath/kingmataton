// Main Entry Point for Mobile Otamatone App (Footer Link 킹수학.com / kingsmath.com)

import { audioEngine } from './audioEngine.js';
import { OtamatoneCharacter } from './character.js';
import { TouchRibbon } from './touchRibbon.js';

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Character Stage
    const characterContainer = document.getElementById('characterStage');
    const character = new OtamatoneCharacter(characterContainer);

    let currentLang = 'kr';

    // 2. Initialize Touch Ribbon (Default: Continuous mode '연속', Key: 'C' (다), Scale: 'major' (장음계))
    const ribbonContainer = document.getElementById('touchRibbonContainer');
    const touchRibbon = new TouchRibbon(ribbonContainer, {
        mode: 'continuous',
        rootKey: 'C',
        scaleType: 'major',
        lang: currentLang,
        
        onNoteStart: (data) => {
            audioEngine.startNote(data.freq, data.mouthX);
            character.update({
                isPlaying: true,
                mouthX: data.mouthX,
                pitchRatio: data.pitchRatio,
                noteName: data.noteName
            });
        },

        onNoteChange: (data) => {
            audioEngine.updateNote(data.freq, data.mouthX);
            character.update({
                isPlaying: true,
                mouthX: data.mouthX,
                pitchRatio: data.pitchRatio,
                noteName: data.noteName
            });
        },

        onNoteEnd: () => {
            audioEngine.stopNote();
            character.update({
                isPlaying: false,
                noteName: ''
            });
        }
    });

    // 3. UI Control Elements
    const keySelect = document.getElementById('keySelect');
    const scaleSelect = document.getElementById('scaleSelect');
    const btnPartitionMode = document.getElementById('btnPartitionMode');
    const btnContinuousMode = document.getElementById('btnContinuousMode');
    const btnVibrato = document.getElementById('btnVibrato');

    // UI Text Label Elements
    const txtModePartition = document.getElementById('txtModePartition');
    const txtModeContinuous = document.getElementById('txtModeContinuous');
    const txtVibrato = document.getElementById('txtVibrato');
    const footerText = document.getElementById('footerText');
    const footerLink = document.getElementById('footerLink');
    const startTitle = document.getElementById('startTitle');

    // Pure Language UI Updater
    const updateLanguageUI = (lang) => {
        currentLang = lang;
        touchRibbon.setLanguage(lang);
        character.setTitle(lang);

        if (lang === 'kr') {
            txtModeContinuous.textContent = '연속';
            txtModePartition.textContent = '칸';
            txtVibrato.textContent = '떨림';
            footerText.innerHTML = '⬆️ 음높이 ⬇️ &nbsp;|&nbsp; ⬅️ 입벌리기 ➡️';
            footerLink.textContent = '킹수학.com';
            footerLink.href = 'https://킹수학.com';
            startTitle.textContent = '킹마타톤';

            // Key Select options in Pure KR (다, 라, 마, 바, 사, 가, 나)
            keySelect.options[0].text = '다';
            keySelect.options[1].text = '올림 다';
            keySelect.options[2].text = '라';
            keySelect.options[3].text = '올림 라';
            keySelect.options[4].text = '마';
            keySelect.options[5].text = '바';
            keySelect.options[6].text = '올림 바';
            keySelect.options[7].text = '사';
            keySelect.options[8].text = '올림 사';
            keySelect.options[9].text = '가';
            keySelect.options[10].text = '올림 가';
            keySelect.options[11].text = '나';

            // Scale select options in Pure KR (Includes Arabic)
            scaleSelect.options[0].text = '장음계';
            scaleSelect.options[1].text = '단음계';
            scaleSelect.options[2].text = '오음계';
            scaleSelect.options[3].text = '마이너 오음계';
            scaleSelect.options[4].text = '블루스';
            scaleSelect.options[5].text = '도리안';
            scaleSelect.options[6].text = '아랍 음계';
            scaleSelect.options[7].text = '일본 음계';
            scaleSelect.options[8].text = '반음계';
        } else {
            // Compact English mode labels
            txtModeContinuous.textContent = 'Slide';
            txtModePartition.textContent = 'Tiles';
            txtVibrato.textContent = 'Vib';
            footerText.innerHTML = '⬆️ Pitch ⬇️ &nbsp;|&nbsp; ⬅️ Mouth ➡️';
            footerLink.textContent = 'kingsmath.com';
            footerLink.href = 'https://kingsmath.com';
            startTitle.textContent = 'KINGMATATONE';

            // Key Select options in Pure EN
            keySelect.options[0].text = 'C';
            keySelect.options[1].text = 'C#';
            keySelect.options[2].text = 'D';
            keySelect.options[3].text = 'D#';
            keySelect.options[4].text = 'E';
            keySelect.options[5].text = 'F';
            keySelect.options[6].text = 'F#';
            keySelect.options[7].text = 'G';
            keySelect.options[8].text = 'G#';
            keySelect.options[9].text = 'A';
            keySelect.options[10].text = 'A#';
            keySelect.options[11].text = 'B';

            // Scale select options in Pure EN (Includes Arabic Hijaz)
            scaleSelect.options[0].text = 'Major';
            scaleSelect.options[1].text = 'Minor';
            scaleSelect.options[2].text = 'Pentatonic';
            scaleSelect.options[3].text = 'Minor Penta';
            scaleSelect.options[4].text = 'Blues';
            scaleSelect.options[5].text = 'Dorian';
            scaleSelect.options[6].text = 'Arabic (Hijaz)';
            scaleSelect.options[7].text = 'Japanese Insen';
            scaleSelect.options[8].text = 'Chromatic';
        }
    };

    // Control Event Listeners
    keySelect.addEventListener('change', (e) => {
        touchRibbon.setScale(e.target.value, scaleSelect.value);
    });

    scaleSelect.addEventListener('change', (e) => {
        touchRibbon.setScale(keySelect.value, e.target.value);
    });

    btnPartitionMode.addEventListener('click', () => {
        btnPartitionMode.classList.add('active');
        btnContinuousMode.classList.remove('active');
        touchRibbon.setMode('partition');
    });

    btnContinuousMode.addEventListener('click', () => {
        btnContinuousMode.classList.add('active');
        btnPartitionMode.classList.remove('active');
        touchRibbon.setMode('continuous');
    });

    let vibratoEnabled = false;
    btnVibrato.addEventListener('click', () => {
        vibratoEnabled = !vibratoEnabled;
        btnVibrato.classList.toggle('active', vibratoEnabled);
        audioEngine.setVibrato(vibratoEnabled);
        character.update({ vibrato: vibratoEnabled });
    });

    // Initial Language Choice Overlay Handling
    const audioOverlay = document.getElementById('audioStartOverlay');
    const btnChooseKr = document.getElementById('btnChooseKr');
    const btnChooseEn = document.getElementById('btnChooseEn');

    let appStarted = false;
    const startAppWithLanguage = (lang) => {
        if (appStarted) return;
        appStarted = true;

        audioEngine.ensureContext();
        updateLanguageUI(lang);

        audioOverlay.style.pointerEvents = 'none';
        audioOverlay.style.opacity = '0';
        setTimeout(() => {
            audioOverlay.style.display = 'none';
        }, 250);
    };

    btnChooseKr.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        startAppWithLanguage('kr');
    });
    btnChooseKr.addEventListener('click', (e) => {
        e.stopPropagation();
        startAppWithLanguage('kr');
    });

    btnChooseEn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        startAppWithLanguage('en');
    });
    btnChooseEn.addEventListener('click', (e) => {
        e.stopPropagation();
        startAppWithLanguage('en');
    });

    // Default setup (C Major / 다 장음계)
    updateLanguageUI('kr');
});
