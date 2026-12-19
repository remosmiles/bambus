/* ==========================================================================
   BAMBUS OS 90 – RETRO WARTUNGSFENSTER, PROGRAMME & EASTER EGGS
   ==========================================================================
   SCHALTER: Auf false stellen, um die normale Bambus News sofort wieder
   freizugeben (oder ?preview=live an die URL hängen zum selbst Testen).
   ========================================================================== */
const WARTUNG_AKTIV = true;

(function () {
    const urlParams = new URLSearchParams(window.location.search);
    if (!WARTUNG_AKTIV || urlParams.get('preview') === 'live') return;

    const originalCheckAccess = window.checkAccess;
    let currentDeckname = 'Gast';
    let w90SoundOn = true;
    let w90AudioCtx = null;
    let activeGameCleanup = null;
    let statusLoopInterval = null;
    let clockInterval = null;
    let topZIndex = 30;
    let clockClickCount = 0;
    let currentPhotoIndex = 0;

    // Deine 6 hochgeladenen Bilder im Papierkorb (exakte Dateinamen aus GitHub!)
    const TRASH_PHOTOS = [
        { file: '1.jpg',      label: 'Beweisfoto_01.jpg',       origin: 'C:\\KAPO\\GEHEIM\\',   size: '412 KB', note: 'Gelöscht von: Polizist XY (14.03.1994)' },
        { file: '2.jpg',      label: 'Beweisfoto_02.jpg',       origin: 'C:\\SVZ\\ARCHIV\\',    size: '389 KB', note: 'Klassifizierung: STRENG VERTRAULICH' },
        { file: '3.jpg',      label: 'Akte_X_Fund_03.jpg',      origin: 'C:\\KELLER\\KISTE4\\', size: '504 KB', note: 'Sollte eigentlich geschreddert werden!' },
        { file: '4.jpg',      label: 'Flurfunk_Leak_04.jpg',    origin: 'C:\\KDO\\ENTWUERFE\\', size: '298 KB', note: 'Achtung: Nicht dem Dienstchef zeigen!' },
        { file: '5.jpg',      label: 'Zensiert_05.jpg',         origin: 'C:\\PAUSENRAUM\\',     size: '447 KB', note: 'Gesichert vor der grossen Razzia 1996' },
        { file: '6.jpg.jpeg', label: 'TopSecret_06.jpeg',       origin: 'C:\\TRESOR\\TOP\\',    size: '615 KB', note: 'Letzte bekannte Aufnahme – absolut legendär' }
    ];

    /* ----------------------------------------------------------------------
       1. EASTER EGG TRACKER (6 VERSTECKTE EIER)
       ---------------------------------------------------------------------- */
    const TOTAL_EGGS = 6;
    function unlockEgg(eggKey, toastText) {
        const found = JSON.parse(localStorage.getItem('w90_eggs') || '[]');
        if (!found.includes(eggKey)) {
            found.push(eggKey);
            localStorage.setItem('w90_eggs', JSON.stringify(found));
            playBootChime();
            showRetroBalloon(`🥚 EASTER EGG #${found.length}/${TOTAL_EGGS} ENTDECKT!\n${toastText}`);
        }
        updateEggBadge();
    }

    function updateEggBadge() {
        const found = JSON.parse(localStorage.getItem('w90_eggs') || '[]');
        const el = document.getElementById('w90-egg-status');
        if (el) {
            el.innerText = found.length >= TOTAL_EGGS
                ? `🏆 Alle ${TOTAL_EGGS} Eier gefunden!`
                : `🥚 Easter Eggs: ${found.length}/${TOTAL_EGGS}`;
        }
    }

    function showRetroBalloon(msg) {
        const box = document.getElementById('w90-balloon');
        if (!box) return;
        box.innerText = msg;
        box.style.display = 'block';
        clearTimeout(box._t);
        box._t = setTimeout(() => { box.style.display = 'none'; }, 4800);
    }

    /* ----------------------------------------------------------------------
       2. RETRO 8-BIT CHIPTUNE SOUND ENGINE
       ---------------------------------------------------------------------- */
    function initW90Audio() {
        if (!w90AudioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) w90AudioCtx = new Ctx();
        }
        if (w90AudioCtx && w90AudioCtx.state === 'suspended') {
            w90AudioCtx.resume();
        }
    }

    function play8Bit(freq, duration = 0.08, type = 'square', vol = 0.04) {
        if (!w90SoundOn) return;
        try {
            initW90Audio();
            if (!w90AudioCtx) return;
            const now = w90AudioCtx.currentTime;
            const osc = w90AudioCtx.createOscillator();
            const gain = w90AudioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(vol, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(w90AudioCtx.destination);
            osc.start(now);
            osc.stop(now + duration);
        } catch (e) {}
    }

    function playBootChime() {
        const notes = [330, 440, 554, 659];
        notes.forEach((n, i) => setTimeout(() => play8Bit(n, 0.18, 'triangle', 0.05), i * 110));
    }

    /* ----------------------------------------------------------------------
       3. LOGIN-HOOK (ORIGINAL FLOW & FIREBASE TRACKING BLEIBEN 100% ERHALTEN)
       ---------------------------------------------------------------------- */
    window.checkAccess = function () {
        const nameEl = document.getElementById('visitorName');
        const codeEl = document.getElementById('accessCode');
        const errEl = document.getElementById('login-error');

        const nameInput = nameEl ? nameEl.value.trim() : '';
        const codeInput = codeEl ? codeEl.value : '';

        // Admin-Protokoll 9999 bleibt unverändert aktiv!
        if (codeInput === '9999') {
            if (typeof originalCheckAccess === 'function') originalCheckAccess();
            return;
        }

        if (codeInput === '1291') {
            if (nameInput === '') {
                if (errEl) {
                    errEl.innerText = '🚨 Bitte gib einen Decknamen ein!';
                    errEl.style.display = 'block';
                }
                return;
            }

            currentDeckname = nameInput;
            if (window.logVisit) window.logVisit(nameInput);

            initW90Audio();
            startRetroMaintenanceSequence();
        } else {
            if (errEl) {
                errEl.innerText = '🚨 Falscher Code! Rapport ist raus.';
                errEl.style.display = 'block';
            }
        }
    };

    /* ----------------------------------------------------------------------
       4. RETRO WINDOWS 1990 CSS & HTML INJEKTION
       ---------------------------------------------------------------------- */
    function injectRetroStyles() {
        if (document.getElementById('w90-styles')) return;
        const style = document.createElement('style');
        style.id = 'w90-styles';
        style.textContent = `
            #w90-root {
                position: fixed;
                inset: 0;
                z-index: 200000;
                font-family: "MS Sans Serif", "Tahoma", "Segoe UI", Arial, sans-serif;
                font-size: 13px;
                user-select: none;
                overflow: hidden;
                color: #000;
                background: #000;
            }
            #w90-root * { box-sizing: border-box; }

            /* DOS BOOT SCREEN */
            #w90-boot {
                position: absolute;
                inset: 0;
                background: #000;
                color: #c0c0c0;
                font-family: "Courier New", Courier, monospace;
                padding: 28px;
                font-size: 15px;
                line-height: 1.6;
                z-index: 200050;
            }
            .w90-boot-cursor {
                display: inline-block;
                width: 9px;
                height: 16px;
                background: #c0c0c0;
                vertical-align: middle;
                animation: w90Blink 0.7s steps(2) infinite;
            }
            @keyframes w90Blink { 50% { opacity: 0; } }

            /* WINDOWS 90 DESKTOP */
            #w90-desktop {
                position: absolute;
                inset: 0;
                background: #008080;
                display: none;
                flex-direction: column;
                justify-content: space-between;
            }
            #w90-desktop.crt::after {
                content: '';
                position: fixed;
                inset: 0;
                background: repeating-linear-gradient(
                    0deg,
                    rgba(0, 0, 0, 0.12) 0px,
                    rgba(0, 0, 0, 0.12) 1px,
                    transparent 1px,
                    transparent 3px
                );
                pointer-events: none;
                z-index: 200090;
            }

            /* DESKTOP ICONS (2 SPALTEN LINKS) */
            .w90-icons-grid {
                position: absolute;
                top: 12px;
                left: 12px;
                display: grid;
                grid-template-columns: repeat(2, 82px);
                gap: 10px 6px;
                z-index: 2;
            }
            .w90-icon {
                width: 82px;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                cursor: pointer;
                padding: 5px 3px;
                border: 1px dotted transparent;
                color: #fff;
                text-shadow: 1px 1px 0 #000;
                font-size: 11px;
                line-height: 1.2;
            }
            .w90-icon:hover, .w90-icon:active {
                background: rgba(0, 0, 128, 0.58);
                border-color: #ffff00;
            }
            .w90-icon-img {
                font-size: 28px;
                margin-bottom: 3px;
                filter: drop-shadow(2px 2px 0 rgba(0,0,0,0.45));
            }

            /* KLASSISCHES WIN90 FENSTER */
            .w90-window {
                position: absolute;
                background: #c0c0c0;
                border-top: 2px solid #ffffff;
                border-left: 2px solid #ffffff;
                border-right: 2px solid #404040;
                border-bottom: 2px solid #404040;
                box-shadow: inset -1px -1px 0 #808080, inset 1px 1px 0 #dfdfdf, 6px 6px 0 rgba(0,0,0,0.35);
                display: flex;
                flex-direction: column;
                max-width: 96vw;
                max-height: calc(100vh - 52px);
                z-index: 10;
            }

            .w90-titlebar {
                background: linear-gradient(90deg, #000080 0%, #1084d0 100%);
                color: #ffffff;
                padding: 4px 6px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-weight: bold;
                font-size: 13px;
                letter-spacing: 0.2px;
                cursor: move;
                gap: 10px;
                flex-shrink: 0;
            }
            .w90-title-text {
                display: flex;
                align-items: center;
                gap: 6px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .w90-win-btns {
                display: flex;
                gap: 3px;
                flex-shrink: 0;
            }
            .w90-win-btn {
                width: 18px;
                height: 16px;
                background: #c0c0c0;
                border-top: 1.5px solid #fff;
                border-left: 1.5px solid #fff;
                border-right: 1.5px solid #404040;
                border-bottom: 1.5px solid #404040;
                font-size: 11px;
                font-weight: 900;
                line-height: 1;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                color: #000;
                padding: 0;
            }
            .w90-win-btn:active {
                border-top: 1.5px solid #404040;
                border-left: 1.5px solid #404040;
                border-right: 1.5px solid #fff;
                border-bottom: 1.5px solid #fff;
            }

            .w90-menubar {
                display: flex;
                gap: 10px;
                padding: 3px 8px;
                border-bottom: 1px solid #808080;
                font-size: 12px;
                background: #c0c0c0;
                flex-wrap: wrap;
                flex-shrink: 0;
            }
            .w90-menubar span { cursor: pointer; padding: 1px 4px; }
            .w90-menubar span:hover { background: #000080; color: #fff; }

            .w90-body {
                padding: 14px;
                overflow-y: auto;
                flex: 1;
            }

            /* 3D RETRO BUTTONS */
            .w90-btn {
                background: #c0c0c0;
                color: #000;
                border-top: 2px solid #ffffff;
                border-left: 2px solid #ffffff;
                border-right: 2px solid #404040;
                border-bottom: 2px solid #404040;
                box-shadow: inset -1px -1px 0 #808080;
                padding: 6px 12px;
                font-family: inherit;
                font-size: 12px;
                font-weight: bold;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 6px;
            }
            .w90-btn:active, .w90-btn.pressed {
                border-top: 2px solid #404040;
                border-left: 2px solid #404040;
                border-right: 2px solid #ffffff;
                border-bottom: 2px solid #ffffff;
                box-shadow: none;
            }
            .w90-btn:focus { outline: 1px dotted #000; outline-offset: -4px; }

            /* INSET PANEL & PROGRESS BAR */
            .w90-inset {
                background: #ffffff;
                border-top: 2px solid #808080;
                border-left: 2px solid #808080;
                border-right: 2px solid #ffffff;
                border-bottom: 2px solid #ffffff;
                padding: 10px;
            }
            .w90-progress-wrap {
                height: 19px;
                background: #fff;
                border-top: 2px solid #808080;
                border-left: 2px solid #808080;
                border-right: 2px solid #fff;
                border-bottom: 2px solid #fff;
                padding: 2px;
                margin: 8px 0 6px 0;
                overflow: hidden;
            }
            .w90-progress-fill {
                height: 100%;
                width: 68%;
                background: repeating-linear-gradient(
                    90deg,
                    #000080 0px,
                    #000080 10px,
                    #c0c0c0 10px,
                    #c0c0c0 13px
                );
                animation: w90ProgressAnim 4.5s steps(12) infinite;
            }
            @keyframes w90ProgressAnim {
                0% { width: 14%; }
                75% { width: 96%; }
                92% { width: 99%; }
                100% { width: 14%; }
            }

            /* WARTUNG HAUPTFENSTER */
            #w90-main-win {
                width: 550px;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -53%);
                z-index: 25;
            }
            .w90-alert-row {
                display: flex;
                gap: 14px;
                align-items: flex-start;
                margin-bottom: 12px;
            }
            .w90-big-icon { font-size: 44px; line-height: 1; flex-shrink: 0; }
            .w90-maint-title { margin: 0 0 5px 0; font-size: 17.5px; font-weight: 900; color: #000080; }
            .w90-game-grid {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
                margin-top: 9px;
            }
            .w90-game-card {
                flex-direction: column;
                padding: 10px 6px;
                text-align: center;
                line-height: 1.25;
            }
            .w90-game-card .g-ico { font-size: 24px; margin-bottom: 2px; }
            .w90-game-card small { font-weight: normal; font-size: 10.5px; color: #333; }

            .w90-statusbar {
                display: flex;
                gap: 4px;
                padding: 3px 4px;
                background: #c0c0c0;
                border-top: 1px solid #808080;
                font-size: 11px;
                flex-shrink: 0;
            }
            .w90-status-cell {
                border-top: 1px solid #808080;
                border-left: 1px solid #808080;
                border-right: 1px solid #fff;
                border-bottom: 1px solid #fff;
                padding: 2px 6px;
                flex: 1;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }

            /* ALLE PROGRAMM-FENSTER */
            #w90-game-win { width: 400px; top: 50%; left: 50%; transform: translate(-50%, -53%); display: none; }
            #w90-notepad-win { width: 430px; top: 46%; left: 52%; transform: translate(-50%, -50%); display: none; }
            #w90-word-win { width: 640px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-trash-win { width: 560px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-viewer-win { width: 520px; top: 48%; left: 52%; transform: translate(-50%, -50%); display: none; }
            #w90-dos-win { width: 540px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-calc-win { width: 280px; top: 46%; left: 54%; transform: translate(-50%, -50%); display: none; }

            /* BAMBUS WORD 2.0 */
            .word-toolbar {
                display: flex;
                align-items: center;
                gap: 5px;
                padding: 5px 8px;
                background: #c0c0c0;
                border-bottom: 1px solid #808080;
                flex-wrap: wrap;
                flex-shrink: 0;
            }
            .word-select {
                background: #fff;
                border: 2px inset #808080;
                font-size: 11.5px;
                padding: 2px 4px;
                font-family: inherit;
            }
            .word-ruler {
                background: #dfdfdf;
                border-bottom: 1px solid #808080;
                font-family: "Courier New", monospace;
                font-size: 10px;
                color: #404040;
                padding: 2px 14px;
                letter-spacing: 3px;
                overflow: hidden;
                white-space: nowrap;
                flex-shrink: 0;
            }
            .word-page-wrap {
                background: #808080;
                padding: 14px;
                overflow-y: auto;
                max-height: 55vh;
            }
            .word-page {
                background: #ffffff;
                color: #111;
                padding: 22px 26px;
                box-shadow: 4px 4px 0 rgba(0,0,0,0.45);
                font-family: "Times New Roman", Times, Georgia, serif;
                font-size: 14.5px;
                line-height: 1.5;
                user-select: text;
                outline: none;
            }
            .word-stamp {
                display: inline-block;
                border: 2px solid #b91c1c;
                color: #b91c1c;
                font-family: "Courier New", monospace;
                font-weight: 900;
                font-size: 12px;
                padding: 2px 8px;
                transform: rotate(-3deg);
                margin-bottom: 8px;
            }
            .word-clippy {
                display: none;
                background: #ffffcc;
                border: 2px solid #000;
                border-radius: 8px;
                padding: 10px;
                margin-top: 10px;
                font-family: "MS Sans Serif", Arial, sans-serif;
                font-size: 12px;
                box-shadow: 3px 3px 0 rgba(0,0,0,0.3);
            }

            /* PAPIERKORB EXPLORER */
            .trash-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 12px;
            }
            .trash-table th {
                text-align: left;
                background: #c0c0c0;
                border-top: 1px solid #fff;
                border-left: 1px solid #fff;
                border-right: 1px solid #808080;
                border-bottom: 1px solid #808080;
                padding: 4px 6px;
                font-weight: bold;
            }
            .trash-table td {
                padding: 6px 6px;
                border-bottom: 1px dotted #d0d0d0;
                cursor: pointer;
            }
            .trash-table tr.trash-row:hover {
                background: #000080;
                color: #ffffff;
            }

            /* BILD-VIEWER */
            .viewer-frame {
                background: #111;
                border: 2px inset #808080;
                min-height: 240px;
                max-height: 52vh;
                display: flex;
                align-items: center;
                justify-content: center;
                overflow: hidden;
                position: relative;
            }
            .viewer-frame img {
                max-width: 100%;
                max-height: 50vh;
                display: block;
                object-fit: contain;
            }
            .viewer-stamp {
                position: absolute;
                top: 10px;
                right: 10px;
                background: rgba(185, 28, 28, 0.88);
                color: #fff;
                font-family: "Courier New", monospace;
                font-size: 11px;
                font-weight: 900;
                padding: 3px 8px;
                border: 1.5px solid #fff;
                transform: rotate(4deg);
                pointer-events: none;
            }

            /* MS-DOS KONSOLE */
            .dos-screen {
                background: #000;
                color: #c0c0c0;
                font-family: "Courier New", Courier, monospace;
                font-size: 13px;
                line-height: 1.45;
                height: 260px;
                overflow-y: auto;
                padding: 10px;
                border: 2px inset #808080;
                user-select: text;
            }
            .dos-screen.matrix-green { color: #00ff41; }
            .dos-input-row {
                display: flex;
                align-items: center;
                gap: 6px;
                margin-top: 6px;
                background: #000;
                padding: 5px 8px;
                border: 2px inset #808080;
                font-family: "Courier New", monospace;
                color: #c0c0c0;
            }
            .dos-input-row input {
                flex: 1;
                background: transparent;
                border: none;
                outline: none;
                color: inherit;
                font-family: inherit;
                font-size: 13px;
                font-weight: bold;
            }

            /* LOHN-RECHNER 90 */
            .calc-display {
                background: #fff;
                border: 2px inset #808080;
                font-family: "Courier New", monospace;
                font-size: 22px;
                font-weight: 900;
                text-align: right;
                padding: 6px 8px;
                margin-bottom: 8px;
                overflow: hidden;
            }
            .calc-grid {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 5px;
            }
            .calc-btn { padding: 8px 4px; font-size: 13px; }
            .calc-lohn-btn {
                grid-column: span 4;
                background: #b91c1c;
                color: #ffff00;
                margin-top: 4px;
                padding: 8px;
            }

            /* MINESWEEPER */
            .ms-hud {
                display: flex;
                justify-content: space-between;
                align-items: center;
                background: #c0c0c0;
                border-top: 2px solid #808080;
                border-left: 2px solid #808080;
                border-right: 2px solid #fff;
                border-bottom: 2px solid #fff;
                padding: 6px 10px;
                margin-bottom: 8px;
            }
            .ms-led {
                background: #000;
                color: #ff0000;
                font-family: "Courier New", monospace;
                font-size: 20px;
                font-weight: 900;
                padding: 2px 6px;
                letter-spacing: 2px;
                border: 1px inset #808080;
                min-width: 52px;
                text-align: center;
            }
            .ms-grid {
                display: grid;
                grid-template-columns: repeat(9, 1fr);
                border-top: 3px solid #808080;
                border-left: 3px solid #808080;
                border-right: 3px solid #fff;
                border-bottom: 3px solid #fff;
                background: #808080;
                margin: 0 auto;
                max-width: 288px;
            }
            .ms-cell {
                width: 31px;
                height: 31px;
                background: #c0c0c0;
                border-top: 2px solid #fff;
                border-left: 2px solid #fff;
                border-right: 2px solid #808080;
                border-bottom: 2px solid #808080;
                display: flex;
                align-items: center;
                justify-content: center;
                font-weight: 900;
                font-size: 15px;
                cursor: pointer;
                padding: 0;
            }
            .ms-cell.open { border: 1px solid #808080; background: #bdbdbd; cursor: default; }
            .ms-cell.boom { background: #ff0000; }

            /* SNAKE & BREAKOUT CANVAS */
            .w90-canvas {
                display: block;
                margin: 0 auto;
                background: #000;
                border-top: 2px solid #808080;
                border-left: 2px solid #808080;
                border-right: 2px solid #fff;
                border-bottom: 2px solid #fff;
                max-width: 100%;
                touch-action: none;
            }
            .w90-dpad {
                display: grid;
                grid-template-columns: repeat(3, 52px);
                gap: 4px;
                justify-content: center;
                margin-top: 10px;
            }

            /* RETRO BALLOON BENACHRICHTIGUNG */
            #w90-balloon {
                position: fixed;
                bottom: 44px;
                right: 12px;
                max-width: 320px;
                background: #ffffe1;
                color: #000;
                border: 2px solid #000;
                box-shadow: 4px 4px 0 rgba(0,0,0,0.4);
                padding: 10px 12px;
                font-size: 12px;
                font-weight: bold;
                line-height: 1.4;
                white-space: pre-line;
                display: none;
                z-index: 200080;
            }

            /* TASKLEISTE & STARTMENÜ */
            #w90-taskbar {
                position: fixed;
                bottom: 0;
                left: 0;
                right: 0;
                height: 36px;
                background: #c0c0c0;
                border-top: 2px solid #ffffff;
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 2px 6px;
                z-index: 200040;
                gap: 6px;
            }
            .w90-task-left {
                display: flex;
                align-items: center;
                gap: 5px;
                overflow: hidden;
            }
            .w90-start-btn {
                padding: 3px 10px;
                height: 28px;
                font-weight: 900;
                font-size: 13px;
                flex-shrink: 0;
            }
            .w90-task-tab {
                height: 26px;
                padding: 0 9px;
                font-size: 11.5px;
                max-width: 155px;
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
            }
            .w90-tray {
                border-top: 1.5px solid #808080;
                border-left: 1.5px solid #808080;
                border-right: 1.5px solid #fff;
                border-bottom: 1.5px solid #fff;
                height: 26px;
                padding: 0 8px;
                display: flex;
                align-items: center;
                gap: 8px;
                font-size: 12px;
                font-weight: bold;
                flex-shrink: 0;
            }
            .w90-tray-btn { cursor: pointer; font-size: 14px; }

            #w90-startmenu {
                position: fixed;
                bottom: 36px;
                left: 4px;
                width: 260px;
                max-height: calc(100vh - 50px);
                background: #c0c0c0;
                border-top: 2px solid #fff;
                border-left: 2px solid #fff;
                border-right: 2px solid #404040;
                border-bottom: 2px solid #404040;
                box-shadow: 4px 4px 0 rgba(0,0,0,0.45);
                display: none;
                z-index: 200045;
            }
            #w90-startmenu.open { display: flex; }
            .w90-start-stripe {
                width: 28px;
                background: linear-gradient(180deg, #000080 0%, #1084d0 100%);
                color: #c0c0c0;
                writing-mode: vertical-rl;
                transform: rotate(180deg);
                font-weight: 900;
                font-size: 16px;
                letter-spacing: 2px;
                padding: 10px 4px;
                text-align: left;
                flex-shrink: 0;
            }
            .w90-start-items {
                flex: 1;
                padding: 4px 2px;
                overflow-y: auto;
            }
            .w90-start-item {
                padding: 6px 10px;
                display: flex;
                align-items: center;
                gap: 8px;
                cursor: pointer;
                font-size: 12px;
                font-weight: bold;
            }
            .w90-start-item:hover { background: #000080; color: #ffffff; }
            .w90-start-sep {
                height: 1px;
                background: #808080;
                border-bottom: 1px solid #fff;
                margin: 4px 6px;
            }

            /* BLUESCREEN EASTER EGG */
            #w90-bsod {
                position: fixed;
                inset: 0;
                background: #0000aa;
                color: #ffffff;
                font-family: "Courier New", Courier, monospace;
                z-index: 200100;
                display: none;
                flex-direction: column;
                justify-content: center;
                align-items: center;
                padding: 28px;
                text-align: left;
                cursor: pointer;
            }
            #w90-bsod .bsod-box { max-width: 640px; line-height: 1.65; font-size: 15px; }
            .bsod-badge {
                background: #aaaaaa;
                color: #0000aa;
                font-weight: bold;
                padding: 2px 10px;
                display: inline-block;
                margin-bottom: 18px;
            }

            @media (max-width: 680px) {
                .w90-icons-grid { grid-template-columns: repeat(3, 1fr); width: calc(100vw - 24px); }
                .w90-game-grid { grid-template-columns: 1fr; }
                .w90-game-card { flex-direction: row; justify-content: flex-start; text-align: left; padding: 8px 12px; }
                .w90-alert-row { flex-direction: column; align-items: center; text-align: center; gap: 8px; }
                .w90-task-tab { display: none; }
                .trash-table th:nth-child(2), .trash-table td:nth-child(2) { display: none; }
            }
        `;
        document.head.appendChild(style);
    }

    function buildRetroDOM() {
        if (document.getElementById('w90-root')) return;
        const root = document.createElement('div');
        root.id = 'w90-root';
        root.innerHTML = `
            <!-- DOS BOOT -->
            <div id="w90-boot">
                <div id="w90-boot-log"></div>
                <span class="w90-boot-cursor"></span>
            </div>

            <!-- WINDOWS 1990 DESKTOP -->
            <div id="w90-desktop" class="crt">

                <!-- DESKTOP SYMBOLE -->
                <div class="w90-icons-grid">
                    <div class="w90-icon" id="ico-maint">
                        <div class="w90-icon-img">⚠️</div>
                        <div>Wartung.exe</div>
                    </div>
                    <div class="w90-icon" id="ico-word">
                        <div class="w90-icon-img">📘</div>
                        <div>Word_90.doc</div>
                    </div>
                    <div class="w90-icon" id="ico-snake">
                        <div class="w90-icon-img">🐍</div>
                        <div>Snake_90.exe</div>
                    </div>
                    <div class="w90-icon" id="ico-mine">
                        <div class="w90-icon-img">💣</div>
                        <div>Sweeper.exe</div>
                    </div>
                    <div class="w90-icon" id="ico-break">
                        <div class="w90-icon-img">🧱</div>
                        <div>Breakout.exe</div>
                    </div>
                    <div class="w90-icon" id="ico-dos">
                        <div class="w90-icon-img">💻</div>
                        <div>MS-DOS.exe</div>
                    </div>
                    <div class="w90-icon" id="ico-calc">
                        <div class="w90-icon-img">🧮</div>
                        <div>Lohn_Rechner</div>
                    </div>
                    <div class="w90-icon" id="ico-note">
                        <div class="w90-icon-img">📄</div>
                        <div>Liesmich.txt</div>
                    </div>
                    <div class="w90-icon" id="ico-trash">
                        <div class="w90-icon-img">🗑️</div>
                        <div>Papierkorb (7)</div>
                    </div>
                </div>

                <!-- HAUPT-WARTUNGSFENSTER -->
                <div class="w90-window" id="w90-main-win">
                    <div class="w90-titlebar" data-drag="w90-main-win">
                        <span class="w90-title-text">⚠️ BAMBUS NEWS 90 – Systemwartung.exe</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-min-maint" title="Minimieren (Desktop zeigen)">_</button>
                            <button class="w90-win-btn" id="btn-bsod-x" title="Schliessen">X</button>
                        </div>
                    </div>
                    <div class="w90-menubar">
                        <span id="menu-datei"><u>D</u>atei</span>
                        <span id="menu-spiele"><u>S</u>piele</span>
                        <span id="menu-programme"><u>P</u>rogramme</span>
                        <span id="menu-hilfe"><u>H</u>ilfe</span>
                    </div>
                    <div class="w90-body">
                        <div class="w90-alert-row">
                            <div class="w90-big-icon">🚧</div>
                            <div>
                                <h2 class="w90-maint-title">Wegen vorübergehenden Wartungsarbeiten geschlossen...</h2>
                                <p style="margin:0; line-height:1.45;">
                                    Salü <b id="w90-user-greet">Kollege</b>! Bambus News macht eine kurze schöpferische Pause.
                                    Die Redaktion ölt die Server, füttert Wachtmeister Krümel und sammelt frischen Flurfunk im Kanton Uri.
                                </p>
                            </div>
                        </div>

                        <div class="w90-inset">
                            <div style="font-weight:bold; font-size:12px; display:flex; justify-content:space-between;">
                                <span>System-Status:</span>
                                <span style="color:#000080;">WARTUNG AKTIV</span>
                            </div>
                            <div class="w90-progress-wrap">
                                <div class="w90-progress-fill"></div>
                            </div>
                            <div id="w90-status-ticker" style="font-family:'Courier New',monospace; font-size:12px; color:#333;">
                                Initialisiere Kaffeemaschine...
                            </div>
                        </div>

                        <div style="margin-top:12px; font-weight:bold; font-size:12.5px;">
                            🕹️ Wähle ein Retro-Spiel, um fortzufahren:
                        </div>

                        <div class="w90-game-grid">
                            <button class="w90-btn w90-game-card" id="launch-snake">
                                <span class="g-ico">🐍</span>
                                <span>SNAKE '90<br><small>Klassiker-Jagd</small></span>
                            </button>
                            <button class="w90-btn w90-game-card" id="launch-mine">
                                <span class="g-ico">💣</span>
                                <span>MINESWEEPER<br><small>Win-90 Original</small></span>
                            </button>
                            <button class="w90-btn w90-game-card" id="launch-break">
                                <span class="g-ico">🧱</span>
                                <span>BREAKOUT<br><small>Arcade-Ziegel</small></span>
                            </button>
                        </div>

                        <div style="margin-top:11px; padding:7px 9px; background:#ffffe1; border:1px solid #808080; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span>🕵️‍♂️ <b>Tipp:</b> Im System sind alte Akten & 6 Easter Eggs versteckt (Startmenü / Desktop)!</span>
                            <button class="w90-btn" id="btn-show-desktop" style="padding:3px 8px; font-size:11px;">🖥️ Desktop zeigen</button>
                        </div>
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell">User: <b id="w90-status-user">---</b></div>
                        <div class="w90-status-cell" id="w90-ram-cell" style="cursor:pointer;" title="Klicken für RAM-Check">640 KB RAM frei</div>
                        <div class="w90-status-cell" id="w90-egg-status">🥚 Easter Eggs: 0/6</div>
                    </div>
                </div>

                <!-- PROGRAMM 1: BAMBUS WORD 2.0 (INTERNE SCHADENSMELDUNG) -->
                <div class="w90-window" id="w90-word-win">
                    <div class="w90-titlebar" data-drag="w90-word-win">
                        <span class="w90-title-text">📘 BambusWord 2.0 – [Schadensmeldung_1994.doc]</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-word">X</button>
                        </div>
                    </div>
                    <div class="w90-menubar">
                        <span id="word-save"><u>D</u>atei speichern</span>
                        <span id="word-print"><u>D</u>rucken</span>
                        <span id="word-clippy-btn"><u>H</u>ilfe (Klämmerli)</span>
                    </div>
                    <div class="word-toolbar">
                        <select class="word-select" disabled><option>Times New Roman</option></select>
                        <select class="word-select" disabled><option>12</option></select>
                        <button class="w90-btn" style="padding:2px 7px;" onclick="document.execCommand('bold')"><b>F</b></button>
                        <button class="w90-btn" style="padding:2px 7px;" onclick="document.execCommand('italic')"><i>K</i></button>
                        <button class="w90-btn" style="padding:2px 7px;" onclick="document.execCommand('underline')"><u>U</u></button>
                        <button class="w90-btn" style="padding:2px 8px;" id="word-print-ico">🖨️ Drucken</button>
                        <button class="w90-btn" style="padding:2px 8px;" id="word-clippy-ico">📎 Assistent</button>
                    </div>
                    <div class="word-ruler">1····|····2····|····3····|····4····|····5····|····6····|····7</div>
                    <div class="word-page-wrap">
                        <div class="word-page" id="word-doc-content" contenteditable="true">
                            <div class="word-stamp">INTERNE MITTEILUNG • VERTRAULICH</div>
                            <div style="text-align:right; font-size:12.5px; color:#444;">Altdorf, den 14. März 1994</div>
                            <h3 style="margin:6px 0 10px 0; text-decoration:underline; font-size:16px;">
                                BETRIFFT: Ungeklärter Vorfall / Bagatellschaden an Dienstfahrzeug «UR-9012»
                            </h3>
                            <p style="margin:0 0 8px 0;"><b>An:</b> Kommando / Fahrzeugpark-Verwaltung<br><b>Von:</b> Nachtschicht-Patrouille (Name aus Datenschutzgründen geschwärzt)</p>
                            <p style="margin:0 0 8px 0;">Geschätzte Vorgesetzte,</p>
                            <p style="margin:0 0 8px 0;">
                                hiermit melde ich pflichtbewusst eine minimale, rein kosmetische Verformung an der vorderen Stossstange, dem rechten Kotflügel sowie dem Unterboden unseres neuen Einsatzfahrzeugs.
                            </p>
                            <p style="margin:0 0 8px 0;">
                                <b>Sachverhalt:</b> Beim absolut vorschriftsgemässen Rückwärts-Manövrieren beim Seerestaurant (Geschwindigkeit max. 2 km/h, eher rückwärts stehend) tauchte völlig unvermittelt ein massiver Betonpfosten auf. Dieser war weder beleuchtet noch trug er eine Warnweste und befand sich nachweislich in einem heimtückischen toten Winkel. Es besteht der dringende Verdacht, dass der Pfosten erst nach Beginn des Parkmanövers mutwillig in die Fahrspur gesprungen ist.
                            </p>
                            <p style="margin:0 0 8px 0;">
                                Dass daraufhin sämtliche vier Räder des Streifenwagens rund 30 cm frei in der Luft schwebten, ist einzig und allein auf die hervorragende Gewichtsverteilung des Fahrzeugs sowie die damalige Schwerkraft-Anomalie am Urnersee zurückzuführen.
                            </p>
                            <p style="margin:0 0 8px 0;">
                                <b>Zeugen:</b> 14 applaudierende Gäste auf der Restaurant-Terrasse sowie der legendäre <b>Polizist XY</b> (war rein zufällig gerade beim Kaffeeholen und hat offiziell «nichts gesehen»).
                            </p>
                            <p style="margin:0 0 10px 0;">
                                <b>Beurteilung:</b><br>
                                [X] Höhere Gewalt / aggressiver Betonpfosten<br>
                                [ ] Fahrfehler (kategorisch ausgeschlossen)
                            </p>
                            <p style="margin:0;">Mit kameradschaftlichen Grüssen,<br><i>Die völlig unschuldige Patrouille</i></p>
                        </div>

                        <!-- RETRO BÜROKLAMMER ASSISTENT -->
                        <div class="word-clippy" id="word-clippy-box">
                            <div style="display:flex; gap:10px; align-items:flex-start;">
                                <div style="font-size:32px; line-height:1;">📎🐼</div>
                                <div>
                                    <b>Bambus-Klämmerli fragt:</b><br>
                                    «Es sieht so aus, als würdest du einen Blechschaden elegant vertuschen wollen! Soll ich dir noch eine professionelle Ausrede anhängen?»
                                    <div style="margin-top:8px; display:flex; gap:6px; flex-wrap:wrap;">
                                        <button class="w90-btn" id="btn-clippy-add">✅ Ja, Ausrede einfügen!</button>
                                        <button class="w90-btn" id="btn-clippy-close">Nein, danke</button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell">Seite 1  Abs 1  1/1</div>
                        <div class="w90-status-cell">Tipp: Du kannst im Dokument direkt mitschreiben!</div>
                    </div>
                </div>

                <!-- PROGRAMM 2: PAPIERKORB (MIT DEINEN 6 VERSTECKTEN BILDERN) -->
                <div class="w90-window" id="w90-trash-win">
                    <div class="w90-titlebar" data-drag="w90-trash-win">
                        <span class="w90-title-text">🗑️ Papierkorb – C:\\RECYCLED\\</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-trash">X</button>
                        </div>
                    </div>
                    <div class="w90-menubar">
                        <span id="trash-empty-btn"><u>P</u>apierkorb leeren</span>
                        <span id="trash-restore-all"><u>A</u>lle wiederherstellen</span>
                    </div>
                    <div class="w90-body" style="padding:10px;">
                        <div style="font-size:12px; margin-bottom:8px;">
                            📂 Klicke auf eine gelöschte Datei, um die streng geheime Vorschau zu öffnen:
                        </div>
                        <div class="w90-inset" style="padding:0; max-height:270px; overflow-y:auto;">
                            <table class="trash-table">
                                <thead>
                                    <tr>
                                        <th>Name</th>
                                        <th>Ursprungsort</th>
                                        <th>Grösse</th>
                                    </tr>
                                </thead>
                                <tbody id="w90-trash-list"></tbody>
                            </table>
                        </div>
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell">7 gelöschte Objekte</div>
                        <div class="w90-status-cell">2.66 MB (Streng Geheim)</div>
                    </div>
                </div>

                <!-- PROGRAMM 3: BAMBUS BILDBETRACHTER 1.0 (FÜR DIE PAPIERKORB-FOTOS) -->
                <div class="w90-window" id="w90-viewer-win">
                    <div class="w90-titlebar" data-drag="w90-viewer-win">
                        <span class="w90-title-text" id="viewer-title">🖼️ Bildbetrachter 1.0</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-viewer">X</button>
                        </div>
                    </div>
                    <div class="w90-body" style="padding:10px;">
                        <div class="viewer-frame">
                            <img id="viewer-img" src="" alt="Geheimes Beweisfoto">
                            <div class="viewer-stamp">GELÖSCHT / AKTE</div>
                        </div>
                        <div id="viewer-caption" style="margin-top:8px; font-family:'Courier New',monospace; font-size:12px; background:#ffffe1; border:1px solid #808080; padding:6px 8px;"></div>
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; gap:6px; flex-wrap:wrap;">
                            <button class="w90-btn" id="viewer-prev">◄ Vorheriges</button>
                            <button class="w90-btn" id="viewer-restore">♻️ Wiederherstellen</button>
                            <button class="w90-btn" id="viewer-next">Nächstes ►</button>
                        </div>
                    </div>
                </div>

                <!-- PROGRAMM 4: MS-DOS EINGABEAUFFORDERUNG -->
                <div class="w90-window" id="w90-dos-win">
                    <div class="w90-titlebar" data-drag="w90-dos-win">
                        <span class="w90-title-text">💻 MS-DOS Eingabeaufforderung – COMMAND.COM</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-dos">X</button>
                        </div>
                    </div>
                    <div class="w90-body" style="padding:10px;">
                        <div class="dos-screen" id="dos-output"></div>
                        <div class="dos-input-row">
                            <span>C:\\BAMBUS&gt;</span>
                            <input type="text" id="dos-input" placeholder="Tippe 'help' und Enter..." autocomplete="off">
                            <button class="w90-btn" id="dos-send" style="padding:2px 8px;">Enter</button>
                        </div>
                    </div>
                </div>

                <!-- PROGRAMM 5: LOHN-RECHNER 90 -->
                <div class="w90-window" id="w90-calc-win">
                    <div class="w90-titlebar" data-drag="w90-calc-win">
                        <span class="w90-title-text">🧮 Lohn-Rechner 90</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-calc">X</button>
                        </div>
                    </div>
                    <div class="w90-body" style="padding:10px;">
                        <div class="calc-display" id="calc-disp">0</div>
                        <div id="calc-note" style="font-size:11px; color:#000080; min-height:15px; margin-bottom:6px; font-weight:bold;">Bereit für Budget-Berechnung</div>
                        <div class="calc-grid" id="calc-grid"></div>
                    </div>
                </div>

                <!-- RETRO GAME FENSTER -->
                <div class="w90-window" id="w90-game-win">
                    <div class="w90-titlebar" data-drag="w90-game-win">
                        <span class="w90-title-text" id="w90-game-title">🕹️ Retro Spiel</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-game" title="Spiel schliessen">X</button>
                        </div>
                    </div>
                    <div class="w90-body" id="w90-game-stage"></div>
                </div>

                <!-- NOTEPAD LIESMICH.TXT FENSTER -->
                <div class="w90-window" id="w90-notepad-win">
                    <div class="w90-titlebar" data-drag="w90-notepad-win">
                        <span class="w90-title-text">📄 Liesmich.txt – Editor</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-close-note">X</button>
                        </div>
                    </div>
                    <div class="w90-body" style="padding:8px;">
                        <div class="w90-inset" style="font-family:'Courier New',monospace; font-size:12px; line-height:1.55; max-height:260px; overflow-y:auto;">
                            === BAMBUS NEWS WARTUNGS-PROTOKOLL ===<br><br>
                            Status: Vorübergehend wegen Wartung geschlossen<br>
                            Artikel-Archiv: Sicher im Tresor<br>
                            Polizist XY: Weiterhin unauffindbar<br>
                            Sofortmassnahmen: Geplant für 2030<br><br>
                            --- GEHEIME HINWEISE (6 EASTER EGGS) ---<br>
                            1. Schau mal ganz genau in den Papierkorb...<br>
                            2. Lies die alte Schadensmeldung in Word &amp; ruf Klämmerli!<br>
                            3. Öffne MS-DOS und tippe 'help' ein.<br>
                            4. Rechne deine Lohnerhöhung im Lohn-Rechner aus.<br>
                            5. Versuch bloss nicht, das Wartungsfenster mit X zu schliessen!<br>
                            6. Was passiert, wenn man 5x auf die Uhr unten rechts klickt?
                        </div>
                        <div style="text-align:right; margin-top:8px;">
                            <button class="w90-btn" id="btn-ok-note">OK</button>
                        </div>
                    </div>
                </div>

                <!-- BALLOON TOAST -->
                <div id="w90-balloon"></div>

                <!-- STARTMENÜ -->
                <div id="w90-startmenu">
                    <div class="w90-start-stripe">BAMBUS 90</div>
                    <div class="w90-start-items">
                        <div class="w90-start-item" id="sm-maint">⚠️ Wartungs-Meldung</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-word">📘 BambusWord (Schaden '94)</div>
                        <div class="w90-start-item" id="sm-trash">🗑️ Papierkorb (6 Fotos!)</div>
                        <div class="w90-start-item" id="sm-dos">💻 MS-DOS Konsole</div>
                        <div class="w90-start-item" id="sm-calc">🧮 Lohn-Rechner 90</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-snake">🐍 Bambus Snake '90</div>
                        <div class="w90-start-item" id="sm-mine">💣 Rapport-Sweeper</div>
                        <div class="w90-start-item" id="sm-break">🧱 Bambus Breakout</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-note">📄 Liesmich.txt (Tipps)</div>
                        <div class="w90-start-item" id="sm-bsod">💥 System abstürzen</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-logout">🚪 Abmelden / Neustart</div>
                    </div>
                </div>

                <!-- TASKLEISTE -->
                <div id="w90-taskbar">
                    <div class="w90-task-left">
                        <button class="w90-btn w90-start-btn" id="w90-start-btn">🪟 Start</button>
                        <button class="w90-btn w90-task-tab pressed" id="tab-maint">⚠️ Wartung</button>
                        <button class="w90-btn w90-task-tab" id="tab-word" style="display:none;">📘 Word '90</button>
                        <button class="w90-btn w90-task-tab" id="tab-trash" style="display:none;">🗑️ Papierkorb</button>
                        <button class="w90-btn w90-task-tab" id="tab-game" style="display:none;">🕹️ Spiel</button>
                    </div>
                    <div class="w90-tray">
                        <span class="w90-tray-btn" id="w90-crt-toggle" title="CRT-Röhrenmonitor Effekt umschalten">📺</span>
                        <span class="w90-tray-btn" id="w90-snd-toggle" title="8-Bit Sound An/Aus">🔊</span>
                        <span id="w90-clock" style="cursor:pointer;" title="Systemzeit">12:00</span>
                    </div>
                </div>
            </div>

            <!-- BLUESCREEN EASTER EGG -->
            <div id="w90-bsod">
                <div class="bsod-box">
                    <div style="text-align:center;"><span class="bsod-badge">BAMBUS-OS 90</span></div>
                    Der schwere Ausnahmefehler <b>0E</b> ist an Adresse <b>0028:C0011E36</b> in der VXD-Datei <b>KAFFEEMASCHINE(01)</b> aufgetreten.<br><br>
                    Die Wartungsarbeiten können nicht einfach mit dem X weggeklickt werden!<br><br>
                    * Drücke eine beliebige Taste oder tippe auf den Bildschirm, um zur Retro-Oberfläche zurückzukehren.<br>
                    * Oder schau mal heimlich in den Papierkorb auf dem Desktop...<br><br>
                    <div style="text-align:center; margin-top:20px;">Weiter mit beliebiger Taste oder Klick _</div>
                </div>
            </div>
        `;
        document.body.appendChild(root);
        bindRetroEvents();
        buildTrashList();
        initDosConsole();
        initCalculator();
        updateEggBadge();
    }

    /* ----------------------------------------------------------------------
       5. BOOT-SEQUENZ & DESKTOP-STEUERUNG
       ---------------------------------------------------------------------- */
    function startRetroMaintenanceSequence() {
        injectRetroStyles();
        buildRetroDOM();

        const loginOv = document.getElementById('login-overlay');
        if (loginOv) loginOv.style.display = 'none';
        document.body.classList.add('locked');

        document.getElementById('w90-user-greet').innerText = currentDeckname;
        document.getElementById('w90-status-user').innerText = currentDeckname;

        const bootLog = document.getElementById('w90-boot-log');
        const lines = [
            'BAMBUS-BIOS (C) 1990 Kanton Uri Systems Inc.',
            'Prozessor: Intel 386DX-33 MHz  |  Speichertest: 640 KB OK',
            `Authentifiziert als: ${currentDeckname.toUpperCase()} ... [OK]`,
            'Lade C:\\BAMBUS\\WARTUNG.SYS ...',
            'WARNUNG: Portal vorübergehend wegen Wartungsarbeiten gesperrt.',
            'Starte BAMBUS-OS 90 Retro-Oberfläche...'
        ];

        bootLog.innerHTML = '';
        lines.forEach((line, idx) => {
            setTimeout(() => {
                bootLog.innerHTML += line + '<br>';
                play8Bit(240 + idx * 55, 0.04, 'square', 0.025);
            }, idx * 200);
        });

        setTimeout(() => {
            document.getElementById('w90-boot').style.display = 'none';
            document.getElementById('w90-desktop').style.display = 'flex';
            playBootChime();
            startStatusTicker();
            startRetroClock();
        }, lines.length * 200 + 360);
    }

    function startStatusTicker() {
        const msgs = [
            'Entstaube Akte X im Kellergewölbe...',
            'Poliere Kaffeemaschine im Pausenraum...',
            'Suche nach dem legendären Polizisten XY...',
            'Lade Sofortmassnahmen für das Jahr 2030...',
            'Füttere Wachtmeister Krümel (Hamster)...',
            'Prüfe geheimen Papierkorb auf Beweisfotos...'
        ];
        let i = 0;
        if (statusLoopInterval) clearInterval(statusLoopInterval);
        statusLoopInterval = setInterval(() => {
            const el = document.getElementById('w90-status-ticker');
            if (el) el.innerText = msgs[i % msgs.length];
            i++;
        }, 2800);
    }

    function startRetroClock() {
        const update = () => {
            const el = document.getElementById('w90-clock');
            if (el) {
                el.innerText = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
            }
        };
        update();
        if (clockInterval) clearInterval(clockInterval);
        clockInterval = setInterval(update, 10000);
    }

    function bringToFront(winId) {
        const el = document.getElementById(winId);
        if (el) {
            topZIndex++;
            el.style.zIndex = topZIndex;
        }
    }

    function openWindow(winId, tabId) {
        closeStartMenu();
        const el = document.getElementById(winId);
        if (el) {
            el.style.display = 'flex';
            bringToFront(winId);
        }
        if (tabId) {
            const t = document.getElementById(tabId);
            if (t) t.style.display = 'inline-flex';
        }
        play8Bit(540, 0.04);
    }

    function closeWindow(winId, tabId) {
        const el = document.getElementById(winId);
        if (el) el.style.display = 'none';
        if (tabId) {
            const t = document.getElementById(tabId);
            if (t) t.style.display = 'none';
        }
        play8Bit(320, 0.04);
    }

    function closeStartMenu() {
        const sm = document.getElementById('w90-startmenu');
        if (sm) sm.classList.remove('open');
    }

    function showBSOD() {
        closeStartMenu();
        play8Bit(140, 0.25, 'sawtooth', 0.06);
        document.getElementById('w90-bsod').style.display = 'flex';
        unlockEgg('bsod', 'Du hast den legendären BAMBUS-Bluescreen ausgelöst!');
    }

    function bindRetroEvents() {
        const startBtn = document.getElementById('w90-start-btn');
        const startMenu = document.getElementById('w90-startmenu');

        startBtn.onclick = (e) => {
            e.stopPropagation();
            play8Bit(520, 0.04);
            startMenu.classList.toggle('open');
        };
        document.getElementById('w90-desktop').addEventListener('click', (e) => {
            if (!startMenu.contains(e.target) && e.target !== startBtn) closeStartMenu();
        });

        // Klick auf irgendein Fenster holt es nach vorne
        document.querySelectorAll('.w90-window').forEach(win => {
            win.addEventListener('mousedown', () => bringToFront(win.id));
        });

        // Wartung & Desktop
        document.getElementById('ico-maint').onclick = () => openWindow('w90-main-win');
        document.getElementById('tab-maint').onclick = () => openWindow('w90-main-win');
        document.getElementById('sm-maint').onclick = () => openWindow('w90-main-win');
        document.getElementById('btn-min-maint').onclick = () => closeWindow('w90-main-win');
        document.getElementById('btn-show-desktop').onclick = () => {
            closeWindow('w90-main-win');
            showRetroBalloon('🖥️ Desktop freigelegt! Klick auf die Symbole links oder auf «Start» unten links.');
        };

        // RAM-Statusbar Mini-Gag
        document.getElementById('w90-ram-cell').onclick = function () {
            play8Bit(760, 0.06);
            this.innerText = '1280 KB (Turbo!)';
            showRetroBalloon('⚡ TURBO-TASTE GEDRÜCKT!\nArbeitsspeicher auf 1280 KB verdoppelt. Reicht jetzt für 2 Kaffeepausen gleichzeitig.');
        };

        // Uhr Easter Egg (5x klicken)
        document.getElementById('w90-clock').onclick = () => {
            clockClickCount++;
            play8Bit(500 + clockClickCount * 70, 0.04);
            if (clockClickCount >= 5) {
                clockClickCount = 0;
                unlockEgg('clock', 'ZEITSPRUNG NACH 2030! Die angekündigten «Sofortmassnahmen» wurden leider auf 2034 verschoben.');
            }
        };

        // BambusWord 2.0
        const openWord = () => openWindow('w90-word-win', 'tab-word');
        document.getElementById('ico-word').onclick = openWord;
        document.getElementById('sm-word').onclick = openWord;
        document.getElementById('tab-word').onclick = openWord;
        document.getElementById('menu-programme').onclick = openWord;
        document.getElementById('btn-close-word').onclick = () => closeWindow('w90-word-win', 'tab-word');

        const printJoke = () => {
            play8Bit(180, 0.16, 'sawtooth', 0.05);
            alert('🖨️ DRUCKERFEHLER (LPT1):\n\nNadeldrucker «EPSON FX-80» meldet Papierstau!\nAusserdem wurde das Farbband aus Spargründen erst auf 2030 bewilligt.');
        };
        document.getElementById('word-print').onclick = printJoke;
        document.getElementById('word-print-ico').onclick = printJoke;
        document.getElementById('word-save').onclick = () => {
            play8Bit(680, 0.06);
            showRetroBalloon('💾 Auf 3.5"-Diskette (Laufwerk A:) gespeichert!\n(Keine Sorge, bleibt streng unter uns.)');
        };

        const toggleClippy = () => {
            const box = document.getElementById('word-clippy-box');
            box.style.display = box.style.display === 'block' ? 'none' : 'block';
            play8Bit(700, 0.05);
        };
        document.getElementById('word-clippy-btn').onclick = toggleClippy;
        document.getElementById('word-clippy-ico').onclick = toggleClippy;
        document.getElementById('btn-clippy-close').onclick = () => {
            document.getElementById('word-clippy-box').style.display = 'none';
        };
        document.getElementById('btn-clippy-add').onclick = () => {
            const excuses = [
                'P.S.: Zudem blendete die tiefstehende Mondschein-Reflektion vom Vierwaldstättersee genau im entscheidenden Moment.',
                'Nachtrag: Eine freilaufende Bergziege hat kurzzeitig das Lenkrad übernommen.',
                'Ergänzung: Laut Gutachten von Polizist XY war der Betonpfosten mindestens 15 km/h zu schnell unterwegs.'
            ];
            const pick = excuses[Math.floor(Math.random() * excuses.length)];
            const docEl = document.getElementById('word-doc-content');
            const p = document.createElement('p');
            p.style.cssText = 'margin:8px 0 0 0; color:#000080; font-style:italic;';
            p.innerText = pick;
            docEl.appendChild(p);
            document.getElementById('word-clippy-box').style.display = 'none';
            unlockEgg('word', 'Bambus-Klämmerli hat eine erstklassige Ausrede in die Schadensmeldung geschmuggelt!');
        };

        // Papierkorb & Bildbetrachter
        const openTrash = () => openWindow('w90-trash-win', 'tab-trash');
        document.getElementById('ico-trash').onclick = openTrash;
        document.getElementById('sm-trash').onclick = openTrash;
        document.getElementById('tab-trash').onclick = openTrash;
        document.getElementById('btn-close-trash').onclick = () => closeWindow('w90-trash-win', 'tab-trash');
        document.getElementById('trash-empty-btn').onclick = () => {
            play8Bit(190, 0.14, 'sawtooth', 0.05);
            alert('🚨 ZUGRIFF VERWEIGERT!\n\nBeweismittel dürfen nicht vernichtet werden! Die Akten bleiben schön hier drin.');
        };
        document.getElementById('trash-restore-all').onclick = () => {
            play8Bit(240, 0.1);
            alert('⚠️ Nicht genügend Speicherplatz auf Laufwerk C: (640 KB voll). Schau dir die Fotos einfach direkt hier an!');
        };

        document.getElementById('btn-close-viewer').onclick = () => closeWindow('w90-viewer-win');
        document.getElementById('viewer-prev').onclick = () => showPhotoInViewer((currentPhotoIndex - 1 + TRASH_PHOTOS.length) % TRASH_PHOTOS.length);
        document.getElementById('viewer-next').onclick = () => showPhotoInViewer((currentPhotoIndex + 1) % TRASH_PHOTOS.length);
        document.getElementById('viewer-restore').onclick = () => {
            play8Bit(220, 0.1);
            alert('🔒 WIEDERHERSTELLUNG GESPERRT!\n\nDieses Foto ist zu brisant für den normalen Desktop und bleibt sicher im Papierkorb.');
        };

        // MS-DOS Konsole
        const openDos = () => {
            openWindow('w90-dos-win');
            setTimeout(() => { const inp = document.getElementById('dos-input'); if (inp) inp.focus(); }, 50);
        };
        document.getElementById('ico-dos').onclick = openDos;
        document.getElementById('sm-dos').onclick = openDos;
        document.getElementById('btn-close-dos').onclick = () => closeWindow('w90-dos-win');

        // Lohn-Rechner 90
        const openCalc = () => openWindow('w90-calc-win');
        document.getElementById('ico-calc').onclick = openCalc;
        document.getElementById('sm-calc').onclick = openCalc;
        document.getElementById('btn-close-calc').onclick = () => closeWindow('w90-calc-win');

        // Liesmich.txt
        const openNote = () => openWindow('w90-notepad-win');
        document.getElementById('ico-note').onclick = openNote;
        document.getElementById('sm-note').onclick = openNote;
        document.getElementById('menu-hilfe').onclick = openNote;
        document.getElementById('btn-close-note').onclick = () => closeWindow('w90-notepad-win');
        document.getElementById('btn-ok-note').onclick = () => closeWindow('w90-notepad-win');

        // BSOD & Abmelden
        document.getElementById('btn-bsod-x').onclick = showBSOD;
        document.getElementById('sm-bsod').onclick = showBSOD;
        document.getElementById('menu-datei').onclick = () => {
            if (confirm('Möchtest du dich von BAMBUS-OS 90 abmelden und neu einloggen?')) location.reload();
        };
        document.getElementById('sm-logout').onclick = () => location.reload();

        document.getElementById('w90-bsod').onclick = () => {
            document.getElementById('w90-bsod').style.display = 'none';
            play8Bit(600, 0.05);
        };
        window.addEventListener('keydown', () => {
            const bsod = document.getElementById('w90-bsod');
            if (bsod && bsod.style.display === 'flex') bsod.style.display = 'none';
        });

        // Sound & CRT Toggles
        document.getElementById('w90-snd-toggle').onclick = function () {
            w90SoundOn = !w90SoundOn;
            this.innerText = w90SoundOn ? '🔊' : '🔇';
            if (w90SoundOn) play8Bit(660, 0.06);
        };
        document.getElementById('w90-crt-toggle').onclick = function () {
            const desk = document.getElementById('w90-desktop');
            desk.classList.toggle('crt');
            this.style.opacity = desk.classList.contains('crt') ? '1' : '0.4';
            play8Bit(500, 0.04);
        };

        // Spiele starten
        const bindGame = (id, type) => { document.getElementById(id).onclick = () => launchRetroGame(type); };
        bindGame('launch-snake', 'snake');
        bindGame('ico-snake', 'snake');
        bindGame('sm-snake', 'snake');
        bindGame('menu-spiele', 'snake');

        bindGame('launch-mine', 'minesweeper');
        bindGame('ico-mine', 'minesweeper');
        bindGame('sm-mine', 'minesweeper');

        bindGame('launch-break', 'breakout');
        bindGame('ico-break', 'breakout');
        bindGame('sm-break', 'breakout');

        document.getElementById('btn-close-game').onclick = closeRetroGame;
        document.getElementById('tab-game').onclick = () => openWindow('w90-game-win');

        // Alle Fenster ziehbar machen
        document.querySelectorAll('.w90-titlebar').forEach(bar => {
            bar.addEventListener('mousedown', (e) => {
                if (e.target.closest('button')) return;
                const winId = bar.dataset.drag;
                const win = document.getElementById(winId);
                bringToFront(winId);
                const rect = win.getBoundingClientRect();
                win.style.transform = 'none';
                win.style.left = rect.left + 'px';
                win.style.top = rect.top + 'px';
                const offX = e.clientX - rect.left;
                const offY = e.clientY - rect.top;

                const onMove = (ev) => {
                    const nx = Math.max(0, Math.min(window.innerWidth - 100, ev.clientX - offX));
                    const ny = Math.max(0, Math.min(window.innerHeight - 60, ev.clientY - offY));
                    win.style.left = nx + 'px';
                    win.style.top = ny + 'px';
                };
                const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
            });
        });
    }

    /* ----------------------------------------------------------------------
       6. PAPIERKORB & GEHEIMER BILDBETRACHTER (DEINE 6 FOTOS)
       ---------------------------------------------------------------------- */
    function buildTrashList() {
        const tbody = document.getElementById('w90-trash-list');
        if (!tbody) return;
        tbody.innerHTML = '';

        TRASH_PHOTOS.forEach((item, idx) => {
            const tr = document.createElement('tr');
            tr.className = 'trash-row';
            tr.innerHTML = `
                <td>🖼️ <b>${item.label}</b></td>
                <td style="font-family:'Courier New',monospace; font-size:11px;">${item.origin}</td>
                <td>${item.size}</td>
            `;
            tr.onclick = () => showPhotoInViewer(idx);
            tbody.appendChild(tr);
        });

        // Zusätzliche Scherz-Datei im Papierkorb
        const jokeRow = document.createElement('tr');
        jokeRow.className = 'trash-row';
        jokeRow.innerHTML = `
            <td>⚙️ <b>Lohnerhoehung_2026.exe</b></td>
            <td style="font-family:'Courier New',monospace; font-size:11px;">C:\\KANTON\\FINANZEN\\</td>
            <td>0 KB</td>
        `;
        jokeRow.onclick = () => {
            play8Bit(180, 0.16, 'sawtooth', 0.05);
            alert('❌ FEHLER 404:\n\n«Lohnerhoehung_2026.exe» hat 0 KB und kann nicht ausgeführt werden. Bitte warten Sie auf das Update 2030!');
        };
        tbody.appendChild(jokeRow);
    }

    function showPhotoInViewer(idx) {
        currentPhotoIndex = idx;
        const photo = TRASH_PHOTOS[idx];
        const img = document.getElementById('viewer-img');
        document.getElementById('viewer-title').innerText = `🖼️ Bildbetrachter 1.0 – [${photo.label}] (${idx + 1}/${TRASH_PHOTOS.length})`;
        document.getElementById('viewer-caption').innerText = `📁 Herkunft: ${photo.origin}${photo.label}  |  ${photo.note}`;
        img.onerror = () => {
            document.getElementById('viewer-caption').innerText = `⚠️ Bild '${photo.file}' noch nicht gefunden – ist der GitHub-Commit schon durch?`;
        };
        img.src = photo.file;
        openWindow('w90-viewer-win');
        unlockEgg('trash', 'Geheime Beweisfotos im Papierkorb aufgespürt!');
    }

    /* ----------------------------------------------------------------------
       7. MS-DOS KONSOLE MIT GEHEIMEN BEFEHLEN
       ---------------------------------------------------------------------- */
    function initDosConsole() {
        const out = document.getElementById('dos-output');
        const inp = document.getElementById('dos-input');
        const send = document.getElementById('dos-send');

        function printDos(text) {
            out.innerHTML += text + '<br>';
            out.scrollTop = out.scrollHeight;
        }

        printDos('BAMBUS-DOS Version 4.01 (C) 1990 Kanton Uri');
        printDos('Tippe <b>help</b> für alle geheimen Befehle.<br>');

        function runCommand() {
            const raw = inp.value.trim();
            if (!raw) return;
            const cmd = raw.toLowerCase();
            inp.value = '';
            printDos(`<span style="color:#fff;">C:\\BAMBUS&gt; ${raw}</span>`);
            play8Bit(560, 0.03);

            if (cmd === 'help') {
                printDos('Verfügbare Befehle:');
                printDos('  DIR      - Versteckte Dateien auflisten');
                printDos('  XY       - Geheimakte Polizist XY öffnen');
                printDos('  KAFFEE   - Pausenraum-Status abfragen');
                printDos('  KRUEMEL  - Wachtmeister Krümel grüssen');
                printDos('  LOHN     - Lohn-Prognose berechnen');
                printDos('  COLOR    - Matrix-Hacker-Modus umschalten');
                printDos('  BSOD     - System kontrolliert sprengen');
                printDos('  CLS      - Bildschirm leeren');
            } else if (cmd === 'dir') {
                printDos(' Datenträger in Laufwerk C: ist BAMBUS_90');
                printDos('  SCHADEN  DOC    14.03.94  -> Siehe BambusWord!');
                printDos('  RECYCLED &lt;DIR&gt;  6 GEHEIME FOTOS IM PAPIERKORB!');
                printDos('  XY_AKTE  TXT    [VERSCHLÜSSELT]');
            } else if (cmd === 'xy') {
                printDos('=== AKTE POLIZIST XY ===');
                printDos('Status: Legendär. Aufenthaltsort: Unbekannt.');
                printDos('Letzte Sichtung: Hat im Pausenraum den letzten Kaffee genommen und ist durch die Wand verschwunden. 👻');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt! Echter 90er-Hacker!');
            } else if (cmd === 'kaffee') {
                printDos('   ( (');
                printDos('    ) )');
                printDos(' ........');
                printDos(' |      |]  Füllstand: 12% (ALARMSTUFE ROT!)');
                printDos(' \\      /');
                printDos('  `----\'');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt! Echter 90er-Hacker!');
            } else if (cmd === 'kruemel') {
                printDos('🐹 WACHTMEISTER KRÜMEL MELDET SICH ZUM DIENST!');
                printDos('«Hab die Sonnenblumenkerne gezählt. Alles ruhig am Gotthard.»');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt! Echter 90er-Hacker!');
            } else if (cmd === 'lohn') {
                printDos('Berechne Lohnanpassung 2026...');
                printDos('Ergebnis: + 0.00 CHF + 1x feuchter Händedruck.');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt! Echter 90er-Hacker!');
            } else if (cmd === 'color') {
                out.classList.toggle('matrix-green');
                printDos('Hacker-Farbschema umgeschaltet!');
            } else if (cmd === 'bsod') {
                showBSOD();
            } else if (cmd === 'cls') {
                out.innerHTML = '';
            } else {
                printDos(`Befehl oder Dateiname '${raw}' nicht gefunden. Tippe <b>help</b>.`);
            }
            printDos('');
        }

        send.onclick = runCommand;
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') runCommand(); });
    }

    /* ----------------------------------------------------------------------
       8. LOHN-RECHNER 90 (FUNKTIONIERENDER RECHNER + LOHN-EASTER-EGG)
       ---------------------------------------------------------------------- */
    function initCalculator() {
        const grid = document.getElementById('calc-grid');
        const disp = document.getElementById('calc-disp');
        const note = document.getElementById('calc-note');
        let expr = '';

        const btns = ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', 'C', '0', '=', '+'];
        btns.forEach(b => {
            const el = document.createElement('button');
            el.className = 'w90-btn calc-btn';
            el.innerText = b;
            el.onclick = () => {
                play8Bit(580, 0.03);
                note.innerText = 'Bereit für Budget-Berechnung';
                if (b === 'C') {
                    expr = '';
                    disp.innerText = '0';
                } else if (b === '=') {
                    try {
                        if (/^[0-9+\-*/.() ]+$/.test(expr)) {
                            const res = Function('"use strict";return (' + expr + ')')();
                            expr = String(Math.round(res * 100) / 100);
                            disp.innerText = expr;
                        }
                    } catch (e) {
                        disp.innerText = 'ERROR';
                        expr = '';
                    }
                } else {
                    expr += b;
                    disp.innerText = expr;
                }
            };
            grid.appendChild(el);
        });

        const lohnBtn = document.createElement('button');
        lohnBtn.className = 'w90-btn calc-lohn-btn';
        lohnBtn.innerText = '💰 + LOHNERHÖHUNG BERECHNEN';
        lohnBtn.onclick = () => {
            play8Bit(240, 0.18, 'sawtooth', 0.05);
            disp.innerText = '0.00 CHF';
            expr = '';
            note.innerText = 'Abgelehnt! Neue Einreihung erst ab 2030 😉';
            unlockEgg('calc', 'Lohn-Rechner 90 getestet: Mathematisch exakt 0.00 CHF Plus!');
        };
        grid.appendChild(lohnBtn);
    }

    /* ----------------------------------------------------------------------
       9. RETRO-SPIELE STARTER & SCHLIESSEN
       ---------------------------------------------------------------------- */
    function closeRetroGame() {
        if (activeGameCleanup) { activeGameCleanup(); activeGameCleanup = null; }
        closeWindow('w90-game-win', 'tab-game');
        document.getElementById('w90-game-stage').innerHTML = '';
        openWindow('w90-main-win');
    }

    function launchRetroGame(type) {
        closeStartMenu();
        if (activeGameCleanup) { activeGameCleanup(); activeGameCleanup = null; }

        const gw = document.getElementById('w90-game-win');
        const tab = document.getElementById('tab-game');
        gw.style.display = 'flex';
        gw.style.left = '50%';
        gw.style.top = '50%';
        gw.style.transform = 'translate(-50%, -53%)';
        bringToFront('w90-game-win');
        tab.style.display = 'inline-flex';
        play8Bit(680, 0.06);

        if (type === 'snake') {
            document.getElementById('w90-game-title').innerText = '🐍 SNAKE_90.EXE';
            tab.innerText = '🐍 Snake';
            startSnakeGame();
        } else if (type === 'minesweeper') {
            document.getElementById('w90-game-title').innerText = '💣 RAPPORT-SWEEPER.EXE';
            tab.innerText = '💣 Sweeper';
            startMinesweeperGame();
        } else if (type === 'breakout') {
            document.getElementById('w90-game-title').innerText = '🧱 BREAKOUT_91.EXE';
            tab.innerText = '🧱 Breakout';
            startBreakoutGame();
        }
    }

    /* ----------------------------------------------------------------------
       10. RETRO SPIEL 1: BAMBUS SNAKE '90
       ---------------------------------------------------------------------- */
    function startSnakeGame() {
        const hs = parseInt(localStorage.getItem('w90_snake_hs') || '0', 10);
        const stage = document.getElementById('w90-game-stage');
        stage.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-weight:bold;">
                <span>Punkte: <b id="snk-score">0</b></span>
                <span>Highscore: <b id="snk-hs">${hs}</b></span>
            </div>
            <canvas id="snk-canvas" class="w90-canvas" width="300" height="300"></canvas>
            <div class="w90-dpad">
                <div></div>
                <button class="w90-btn" id="snk-up">▲</button>
                <div></div>
                <button class="w90-btn" id="snk-left">◄</button>
                <button class="w90-btn" id="snk-down">▼</button>
                <button class="w90-btn" id="snk-right">►</button>
            </div>
            <div style="text-align:center; margin-top:10px;">
                <button class="w90-btn" id="snk-restart">🔄 Neu starten</button>
            </div>
        `;

        const canvas = document.getElementById('snk-canvas');
        const ctx = canvas.getContext('2d');
        const grid = 20, count = 15;
        let snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
        let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
        let food = { x: 11, y: 7 }, score = 0, alive = true;

        function placeFood() {
            let tries = 0;
            while (tries < 100) {
                const fx = Math.floor(Math.random() * count);
                const fy = Math.floor(Math.random() * count);
                if (!snake.some(s => s.x === fx && s.y === fy)) { food = { x: fx, y: fy }; return; }
                tries++;
            }
        }

        function setDir(nx, ny) {
            if (nx === -dir.x && ny === -dir.y) return;
            nextDir = { x: nx, y: ny };
        }

        const onKey = (e) => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
            if (e.key === 'ArrowUp' || e.key === 'w') setDir(0, -1);
            if (e.key === 'ArrowDown' || e.key === 's') setDir(0, 1);
            if (e.key === 'ArrowLeft' || e.key === 'a') setDir(-1, 0);
            if (e.key === 'ArrowRight' || e.key === 'd') setDir(1, 0);
        };
        window.addEventListener('keydown', onKey);

        document.getElementById('snk-up').onclick = () => setDir(0, -1);
        document.getElementById('snk-down').onclick = () => setDir(0, 1);
        document.getElementById('snk-left').onclick = () => setDir(-1, 0);
        document.getElementById('snk-right').onclick = () => setDir(1, 0);
        document.getElementById('snk-restart').onclick = () => startSnakeGame();

        function draw() {
            ctx.fillStyle = '#9bbc0f';
            ctx.fillRect(0, 0, 300, 300);
            ctx.strokeStyle = 'rgba(15, 56, 15, 0.12)';
            for (let i = 0; i <= count; i++) {
                ctx.beginPath(); ctx.moveTo(i * grid, 0); ctx.lineTo(i * grid, 300); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i * grid); ctx.lineTo(300, i * grid); ctx.stroke();
            }
            ctx.fillStyle = '#0f380f';
            ctx.fillRect(food.x * grid + 4, food.y * grid + 4, grid - 8, grid - 8);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(food.x * grid + 6, food.y * grid + 6, grid - 12, grid - 12);

            snake.forEach((seg, idx) => {
                ctx.fillStyle = idx === 0 ? '#0f380f' : '#306230';
                ctx.fillRect(seg.x * grid + 1, seg.y * grid + 1, grid - 2, grid - 2);
            });

            if (!alive) {
                ctx.fillStyle = 'rgba(15, 56, 15, 0.85)';
                ctx.fillRect(25, 105, 250, 90);
                ctx.fillStyle = '#9bbc0f';
                ctx.font = 'bold 22px Courier New, monospace';
                ctx.textAlign = 'center';
                ctx.fillText('GAME OVER!', 150, 142);
                ctx.font = 'bold 14px Courier New, monospace';
                ctx.fillText('Punkte: ' + score, 150, 172);
            }
        }

        const tick = setInterval(() => {
            if (!alive) return;
            dir = nextDir;
            const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
            if (head.x < 0 || head.x >= count || head.y < 0 || head.y >= count ||
                snake.some(s => s.x === head.x && s.y === head.y)) {
                alive = false;
                play8Bit(150, 0.25, 'sawtooth', 0.06);
                draw();
                return;
            }
            snake.unshift(head);
            if (head.x === food.x && head.y === food.y) {
                score += 10;
                play8Bit(780, 0.07, 'square', 0.04);
                document.getElementById('snk-score').innerText = score;
                const prevHS = parseInt(localStorage.getItem('w90_snake_hs') || '0', 10);
                if (score > prevHS) {
                    localStorage.setItem('w90_snake_hs', score);
                    document.getElementById('snk-hs').innerText = score;
                }
                placeFood();
            } else {
                snake.pop();
            }
            draw();
        }, 125);

        draw();
        activeGameCleanup = () => { clearInterval(tick); window.removeEventListener('keydown', onKey); };
    }

    /* ----------------------------------------------------------------------
       11. RETRO SPIEL 2: RAPPORT-SWEEPER (WIN 90 MINESWEEPER)
       ---------------------------------------------------------------------- */
    function startMinesweeperGame() {
        const SIZE = 9, MINES = 10;
        const stage = document.getElementById('w90-game-stage');
        stage.innerHTML = `
            <div class="ms-hud">
                <div class="ms-led" id="ms-mines">010</div>
                <button class="w90-btn" id="ms-face" style="font-size:20px; padding:2px 8px;">🙂</button>
                <div class="ms-led" id="ms-timer">000</div>
            </div>
            <div class="ms-grid" id="ms-grid"></div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:10px; gap:8px;">
                <button class="w90-btn" id="ms-flag-mode" style="flex:1;">⛏️ Modus: Aufdecken</button>
                <span style="font-size:11px; color:#333;">Rechtsklick = 🚩</span>
            </div>
        `;

        let board = [], revealed = [], flagged = [];
        let firstClick = true, gameOver = false, flagMode = false;
        let seconds = 0, timerId = null, revealedCount = 0;
        const colors = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];

        for (let r = 0; r < SIZE; r++) {
            board[r] = Array(SIZE).fill(0);
            revealed[r] = Array(SIZE).fill(false);
            flagged[r] = Array(SIZE).fill(false);
        }

        function plantMines(safeR, safeC) {
            let placed = 0;
            while (placed < MINES) {
                const r = Math.floor(Math.random() * SIZE);
                const c = Math.floor(Math.random() * SIZE);
                if (board[r][c] === -1 || (r === safeR && c === safeC)) continue;
                board[r][c] = -1;
                placed++;
            }
            for (let r = 0; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    if (board[r][c] === -1) continue;
                    let cnt = 0;
                    for (let dr = -1; dr <= 1; dr++) {
                        for (let dc = -1; dc <= 1; dc++) {
                            const nr = r + dr, nc = c + dc;
                            if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === -1) cnt++;
                        }
                    }
                    board[r][c] = cnt;
                }
            }
        }

        function updateMinesLed() {
            let flags = 0;
            flagged.forEach(row => row.forEach(f => { if (f) flags++; }));
            document.getElementById('ms-mines').innerText = String(Math.max(0, MINES - flags)).padStart(3, '0');
        }

        function revealCell(r, c) {
            if (r < 0 || r >= SIZE || c < 0 || c >= SIZE) return;
            if (revealed[r][c] || flagged[r][c] || gameOver) return;

            revealed[r][c] = true;
            revealedCount++;
            const cellEl = document.getElementById(`ms-${r}-${c}`);
            cellEl.classList.add('open');

            if (board[r][c] === -1) {
                gameOver = true;
                clearInterval(timerId);
                cellEl.classList.add('boom');
                cellEl.innerText = '💣';
                document.getElementById('ms-face').innerText = '😵';
                play8Bit(110, 0.3, 'sawtooth', 0.06);
                for (let rr = 0; rr < SIZE; rr++) {
                    for (let cc = 0; cc < SIZE; cc++) {
                        if (board[rr][cc] === -1 && !(rr === r && cc === c)) {
                            const el = document.getElementById(`ms-${rr}-${cc}`);
                            el.classList.add('open');
                            el.innerText = '💣';
                        }
                    }
                }
                return;
            }

            if (board[r][c] > 0) {
                cellEl.innerText = board[r][c];
                cellEl.style.color = colors[board[r][c]];
            } else {
                for (let dr = -1; dr <= 1; dr++) {
                    for (let dc = -1; dc <= 1; dc++) {
                        if (dr !== 0 || dc !== 0) revealCell(r + dr, c + dc);
                    }
                }
            }

            if (revealedCount === SIZE * SIZE - MINES) {
                gameOver = true;
                clearInterval(timerId);
                document.getElementById('ms-face').innerText = '😎';
                playBootChime();
            }
        }

        function toggleFlag(r, c) {
            if (revealed[r][c] || gameOver) return;
            flagged[r][c] = !flagged[r][c];
            document.getElementById(`ms-${r}-${c}`).innerText = flagged[r][c] ? '🚩' : '';
            updateMinesLed();
            play8Bit(520, 0.04);
        }

        const gridEl = document.getElementById('ms-grid');
        for (let r = 0; r < SIZE; r++) {
            for (let c = 0; c < SIZE; c++) {
                const btn = document.createElement('button');
                btn.className = 'ms-cell';
                btn.id = `ms-${r}-${c}`;
                btn.onclick = () => {
                    if (gameOver) return;
                    if (flagMode) { toggleFlag(r, c); return; }
                    if (firstClick) {
                        firstClick = false;
                        plantMines(r, c);
                        timerId = setInterval(() => {
                            seconds = Math.min(999, seconds + 1);
                            const tEl = document.getElementById('ms-timer');
                            if (tEl) tEl.innerText = String(seconds).padStart(3, '0');
                        }, 1000);
                    }
                    play8Bit(640, 0.03);
                    revealCell(r, c);
                };
                btn.oncontextmenu = (e) => { e.preventDefault(); toggleFlag(r, c); };
                gridEl.appendChild(btn);
            }
        }

        document.getElementById('ms-face').onclick = () => startMinesweeperGame();
        document.getElementById('ms-flag-mode').onclick = function () {
            flagMode = !flagMode;
            this.classList.toggle('pressed', flagMode);
            this.innerText = flagMode ? '🚩 Modus: Fahne setzen' : '⛏️ Modus: Aufdecken';
            play8Bit(440, 0.04);
        };

        activeGameCleanup = () => { if (timerId) clearInterval(timerId); };
    }

    /* ----------------------------------------------------------------------
       12. RETRO SPIEL 3: BAMBUS BREAKOUT '91
       ---------------------------------------------------------------------- */
    function startBreakoutGame() {
        const hs = parseInt(localStorage.getItem('w90_break_hs') || '0', 10);
        const stage = document.getElementById('w90-game-stage');
        stage.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-weight:bold;">
                <span>Punkte: <b id="brk-score">0</b></span>
                <span>Leben: <b id="brk-lives">❤️❤️❤️</b></span>
                <span>Rekord: <b id="brk-hs">${hs}</b></span>
            </div>
            <canvas id="brk-canvas" class="w90-canvas" width="320" height="300"></canvas>
            <div style="text-align:center; margin-top:8px; font-size:11.5px; color:#333;">
                Steuerung: Maus / Finger ziehen oder ← / →
            </div>
            <div style="text-align:center; margin-top:8px;">
                <button class="w90-btn" id="brk-restart">🔄 Neu starten</button>
            </div>
        `;

        const canvas = document.getElementById('brk-canvas');
        const ctx = canvas.getContext('2d');
        let rafId = null, running = true, score = 0, lives = 3;
        let paddle = { w: 72, h: 10, x: 124 };
        let ball = { x: 160, y: 240, vx: 3.1, vy: -3.2, r: 6 };
        let keys = { left: false, right: false };

        const rows = 5, cols = 7;
        const rowColors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8'];
        let bricks = [];

        function initBricks() {
            bricks = [];
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    bricks.push({ x: 12 + c * 43, y: 28 + r * 20, w: 38, h: 14, alive: true, color: rowColors[r] });
                }
            }
        }
        initBricks();

        const movePaddleToClientX = (clientX) => {
            const rect = canvas.getBoundingClientRect();
            const scaleX = canvas.width / rect.width;
            const relX = (clientX - rect.left) * scaleX;
            paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, relX - paddle.w / 2));
        };

        canvas.addEventListener('mousemove', (e) => movePaddleToClientX(e.clientX));
        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches[0]) movePaddleToClientX(e.touches[0].clientX);
        }, { passive: false });

        const onDown = (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a') { e.preventDefault(); keys.left = true; }
            if (e.key === 'ArrowRight' || e.key === 'd') { e.preventDefault(); keys.right = true; }
        };
        const onUp = (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
        };
        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);
        document.getElementById('brk-restart').onclick = () => startBreakoutGame();

        function loop() {
            if (!running) return;
            ctx.fillStyle = '#090d16';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (keys.left) paddle.x -= 5.5;
            if (keys.right) paddle.x += 5.5;
            paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, paddle.x));

            ball.x += ball.vx;
            ball.y += ball.vy;

            if (ball.x - ball.r < 0 || ball.x + ball.r > canvas.width) { ball.vx *= -1; play8Bit(420, 0.03); }
            if (ball.y - ball.r < 0) { ball.vy *= -1; play8Bit(420, 0.03); }

            if (ball.vy > 0 && ball.y + ball.r >= 274 && ball.y - ball.r <= 284 &&
                ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
                const offset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
                ball.vx = offset * 4.5;
                ball.vy = -Math.abs(ball.vy);
                play8Bit(600, 0.05);
            }

            let remaining = 0;
            bricks.forEach(b => {
                if (!b.alive) return;
                remaining++;
                if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w &&
                    ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
                    b.alive = false;
                    remaining--;
                    ball.vy *= -1;
                    score += 15;
                    play8Bit(840, 0.05);
                    document.getElementById('brk-score').innerText = score;
                    const prevHS = parseInt(localStorage.getItem('w90_break_hs') || '0', 10);
                    if (score > prevHS) {
                        localStorage.setItem('w90_break_hs', score);
                        document.getElementById('brk-hs').innerText = score;
                    }
                }
                if (b.alive) {
                    ctx.fillStyle = b.color;
                    ctx.fillRect(b.x, b.y, b.w, b.h);
                    ctx.fillStyle = 'rgba(255,255,255,0.3)';
                    ctx.fillRect(b.x, b.y, b.w, 3);
                }
            });

            if (remaining === 0) {
                score += 100;
                initBricks();
                ball.x = 160; ball.y = 220;
                ball.vy = -Math.min(5.5, Math.abs(ball.vy) + 0.5);
                playBootChime();
            }

            if (ball.y > canvas.height + 10) {
                lives--;
                document.getElementById('brk-lives').innerText = '❤️'.repeat(Math.max(0, lives)) || '💀';
                play8Bit(180, 0.2, 'sawtooth', 0.05);
                if (lives <= 0) {
                    running = false;
                    ctx.fillStyle = 'rgba(0,0,0,0.8)';
                    ctx.fillRect(30, 110, 260, 80);
                    ctx.fillStyle = '#fff';
                    ctx.font = 'bold 22px Courier New, monospace';
                    ctx.textAlign = 'center';
                    ctx.fillText('GAME OVER!', 160, 145);
                    ctx.font = 'bold 14px Courier New, monospace';
                    ctx.fillStyle = '#fbbf24';
                    ctx.fillText('Endstand: ' + score + ' Punkte', 160, 173);
                    return;
                }
                ball = { x: 160, y: 230, vx: 3.1, vy: -3.2, r: 6 };
            }

            ctx.fillStyle = '#c0c0c0';
            ctx.fillRect(paddle.x, 274, paddle.w, paddle.h);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(paddle.x, 274, paddle.w, 2);

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
            ctx.fill();

            rafId = requestAnimationFrame(loop);
        }

        rafId = requestAnimationFrame(loop);
        activeGameCleanup = () => {
            running = false;
            if (rafId) cancelAnimationFrame(rafId);
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
        };
    }
})();
