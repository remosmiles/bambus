/* ==========================================================================
   BAMBUS OS 90 – RETRO WARTUNG, INTERAKTIVE APPS & 4-MINUTEN-PRANK
   ==========================================================================
   SCHALTER:
   - WARTUNG_AKTIV auf false stellen = normale Bambus News wieder online
   - Zum selbst Testen ohne Wartezeit: ?prank=fast an die URL hängen (10 Sek.)
     oder in der MS-DOS Konsole einfach 'prank' eintippen!
   - Zum Prüfen der echten Seite trotz Wartung: ?preview=live an URL hängen
   ========================================================================== */
const WARTUNG_AKTIV = true;
const PRANK_WARTEZEIT_SEKUNDEN = 240; // 4 Minuten = 240 Sekunden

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
    let prankTimeoutId = null;
    let prankRunning = false;
    let prankTimers = [];
    let customFolderCount = 0;
    let wallpaperIndex = 0;

    const WALLPAPERS = [
        { name: 'Windows 90 Türkis', bg: '#008080' },
        { name: 'Kapo Nachtblau', bg: '#163a6b' },
        { name: 'Nachtschicht Dunkel', bg: '#1e293b' },
        { name: 'SVZ Tannengrün', bg: '#14532d' },
        { name: 'Retro Violett', bg: '#4c1d95' }
    ];

    // Deine 6 hochgeladenen Bilder im Papierkorb (exakte Dateinamen aus GitHub!)
    const TRASH_PHOTOS = [
        { file: '1.jpg',      label: 'Beweisfoto_01.jpg',    origin: 'C:\\KAPO\\GEHEIM\\',   size: '412 KB', note: 'Gelöscht von: Polizist XY (14.03.1994)' },
        { file: '2.jpg',      label: 'Beweisfoto_02.jpg',    origin: 'C:\\SVZ\\ARCHIV\\',    size: '389 KB', note: 'Klassifizierung: STRENG VERTRAULICH' },
        { file: '3.jpg',      label: 'Akte_X_Fund_03.jpg',   origin: 'C:\\KELLER\\KISTE4\\', size: '504 KB', note: 'Sollte eigentlich geschreddert werden!' },
        { file: '4.jpg',      label: 'Flurfunk_Leak_04.jpg', origin: 'C:\\KDO\\ENTWUERFE\\', size: '298 KB', note: 'Achtung: Nicht dem Dienstchef zeigen!' },
        { file: '5.jpg',      label: 'Zensiert_05.jpg',      origin: 'C:\\PAUSENRAUM\\',     size: '447 KB', note: 'Gesichert vor der grossen Razzia 1996' },
        { file: '6.jpg.jpeg', label: 'TopSecret_06.jpeg',    origin: 'C:\\TRESOR\\TOP\\',    size: '615 KB', note: 'Letzte bekannte Aufnahme – absolut legendär' }
    ];

    /* ----------------------------------------------------------------------
       1. EASTER EGG TRACKER (8 VERSTECKTE EIER)
       ---------------------------------------------------------------------- */
    const TOTAL_EGGS = 8;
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
       2. RETRO 8-BIT SOUND ENGINE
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

    function playShutdownPowerOff() {
        if (!w90SoundOn) return;
        try {
            initW90Audio();
            if (!w90AudioCtx) return;
            const now = w90AudioCtx.currentTime;
            const osc = w90AudioCtx.createOscillator();
            const gain = w90AudioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(38, now + 0.55);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);
            osc.connect(gain);
            gain.connect(w90AudioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.6);
        } catch (e) {}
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
                transition: background-color 0.3s ease, filter 0.8s ease;
            }
            #w90-desktop.shutting-down {
                filter: grayscale(92%) brightness(0.55);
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

            /* DESKTOP ICONS */
            .w90-icons-grid {
                position: absolute;
                top: 12px;
                left: 12px;
                display: grid;
                grid-template-columns: repeat(2, 82px);
                gap: 8px 6px;
                z-index: 2;
            }
            .w90-icons-grid.flicker { opacity: 0.15; }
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
                font-size: 27px;
                margin-bottom: 3px;
                filter: drop-shadow(2px 2px 0 rgba(0,0,0,0.45));
            }

            /* RECHTSKLICK KONTEXTMENÜ */
            #w90-ctx-menu {
                position: fixed;
                width: 215px;
                background: #c0c0c0;
                border-top: 2px solid #fff;
                border-left: 2px solid #fff;
                border-right: 2px solid #404040;
                border-bottom: 2px solid #404040;
                box-shadow: 4px 4px 0 rgba(0,0,0,0.45);
                padding: 3px 2px;
                display: none;
                z-index: 200075;
            }
            .w90-ctx-item {
                padding: 6px 12px;
                cursor: pointer;
                font-size: 12px;
                font-weight: bold;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .w90-ctx-item:hover { background: #000080; color: #fff; }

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
                max-height: calc(100vh - 50px);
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
            .w90-titlebar.danger-bar {
                background: linear-gradient(90deg, #991b1b 0%, #dc2626 100%);
            }
            .w90-title-text {
                display: flex;
                align-items: center;
                gap: 6px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .w90-win-btns { display: flex; gap: 3px; flex-shrink: 0; }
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
            .w90-alert-row { display: flex; gap: 14px; align-items: flex-start; margin-bottom: 12px; }
            .w90-big-icon { font-size: 44px; line-height: 1; flex-shrink: 0; }
            .w90-maint-title { margin: 0 0 5px 0; font-size: 17.5px; font-weight: 900; color: #000080; }
            .w90-game-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 9px; }
            .w90-game-card { flex-direction: column; padding: 10px 6px; text-align: center; line-height: 1.25; }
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
            #w90-game-win    { width: 400px; top: 50%; left: 50%; transform: translate(-50%, -53%); display: none; }
            #w90-notepad-win { width: 430px; top: 46%; left: 52%; transform: translate(-50%, -50%); display: none; }
            #w90-word-win    { width: 640px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-trash-win   { width: 560px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-viewer-win  { width: 520px; top: 48%; left: 52%; transform: translate(-50%, -50%); display: none; }
            #w90-dos-win     { width: 540px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-calc-win    { width: 280px; top: 46%; left: 54%; transform: translate(-50%, -50%); display: none; }
            #w90-paint-win   { width: 460px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }
            #w90-ie-win      { width: 640px; top: 48%; left: 50%; transform: translate(-50%, -50%); display: none; }

            /* BAMBUS PAINT 90 */
            .paint-bar {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                align-items: center;
                margin-bottom: 8px;
            }
            .paint-swatch {
                width: 22px;
                height: 22px;
                border: 2px inset #808080;
                cursor: pointer;
                padding: 0;
            }
            .paint-swatch.active { outline: 2px solid #000; outline-offset: 1px; }
            #paint-canvas {
                background: #ffffff;
                border: 2px inset #808080;
                display: block;
                margin: 0 auto;
                cursor: crosshair;
                max-width: 100%;
                touch-action: none;
            }

            /* RETRO INTERNET EXPLORER + GOOGLE 1998 */
            .ie-address-bar {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 5px 8px;
                background: #c0c0c0;
                border-bottom: 1px solid #808080;
                font-size: 12px;
            }
            .ie-url-box {
                flex: 1;
                background: #fff;
                border: 2px inset #808080;
                padding: 3px 6px;
                font-family: "Courier New", monospace;
                font-size: 12px;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .ie-viewport {
                background: #ffffff;
                border: 2px inset #808080;
                padding: 18px 16px;
                min-height: 310px;
                max-height: 55vh;
                overflow-y: auto;
                font-family: Arial, Helvetica, sans-serif;
            }
            .retro-google-logo {
                font-family: "Times New Roman", Georgia, serif;
                font-size: 46px;
                font-weight: bold;
                letter-spacing: -2px;
                text-align: center;
                margin-bottom: 12px;
                text-shadow: 2px 2px 0 rgba(0,0,0,0.12);
            }
            .retro-search-row {
                display: flex;
                gap: 6px;
                justify-content: center;
                max-width: 460px;
                margin: 0 auto 12px auto;
            }
            .retro-search-row input {
                flex: 1;
                padding: 6px 8px;
                font-size: 14px;
                border: 2px inset #808080;
                font-family: Arial, sans-serif;
            }
            .retro-result-item {
                margin-bottom: 13px;
                padding-bottom: 10px;
                border-bottom: 1px dotted #cbd5e1;
            }
            .retro-result-item a {
                color: #0000cc;
                font-size: 15px;
                font-weight: bold;
                text-decoration: underline;
            }
            .retro-result-url { color: #008000; font-size: 12px; margin: 2px 0; }
            .retro-result-desc { color: #222; font-size: 12.5px; line-height: 1.4; }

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
            .word-select { background: #fff; border: 2px inset #808080; font-size: 11.5px; padding: 2px 4px; font-family: inherit; }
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
            .word-page-wrap { background: #808080; padding: 14px; overflow-y: auto; max-height: 55vh; }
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

            /* PAPIERKORB & BILDBETRACHTER */
            .trash-table { width: 100%; border-collapse: collapse; font-size: 12px; }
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
            .trash-table td { padding: 6px 6px; border-bottom: 1px dotted #d0d0d0; cursor: pointer; }
            .trash-table tr.trash-row:hover { background: #000080; color: #ffffff; }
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
            .viewer-frame img { max-width: 100%; max-height: 50vh; display: block; object-fit: contain; }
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
                height: 250px;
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
            .calc-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
            .calc-btn { padding: 8px 4px; font-size: 13px; }
            .calc-lohn-btn { grid-column: span 4; background: #b91c1c; color: #ffff00; margin-top: 4px; padding: 8px; }

            /* MINESWEEPER, SNAKE, BREAKOUT */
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
            .w90-dpad { display: grid; grid-template-columns: repeat(3, 52px); gap: 4px; justify-content: center; margin-top: 10px; }

            /* SHUTDOWN COUNTDOWN MODAL & BIG SMILEY PRANK REVEAL */
            #w90-shutdown-overlay {
                position: fixed;
                inset: 0;
                z-index: 200120;
                display: none;
                align-items: center;
                justify-content: center;
                background: rgba(0, 0, 0, 0.45);
                padding: 16px;
            }
            #w90-shutdown-win {
                position: relative;
                width: 440px;
                max-width: 95vw;
            }
            .shutdown-timer-led {
                background: #000;
                color: #ff2222;
                font-family: "Courier New", monospace;
                font-size: 46px;
                font-weight: 900;
                text-align: center;
                padding: 10px;
                margin: 12px 0;
                border: 3px inset #808080;
                letter-spacing: 4px;
                text-shadow: 0 0 12px rgba(255, 34, 34, 0.7);
            }

            #w90-blackout {
                position: fixed;
                inset: 0;
                background: #000000;
                z-index: 200150;
                display: none;
                align-items: center;
                justify-content: center;
                flex-direction: column;
                text-align: center;
                padding: 24px;
            }
            .crt-off-line {
                width: 100%;
                height: 3px;
                background: #ffffff;
                box-shadow: 0 0 24px #ffffff;
                animation: crtPowerOff 0.55s ease-out forwards;
            }
            @keyframes crtPowerOff {
                0% { transform: scaleY(80) scaleX(1); opacity: 1; }
                50% { transform: scaleY(1) scaleX(1); opacity: 1; }
                100% { transform: scaleY(0.2) scaleX(0); opacity: 0; }
            }

            #w90-smiley-reveal {
                display: none;
                flex-direction: column;
                align-items: center;
                animation: smileyPop 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
            }
            @keyframes smileyPop {
                from { transform: scale(0.25) rotate(-14deg); opacity: 0; }
                to { transform: scale(1) rotate(0deg); opacity: 1; }
            }
            .giant-smiley {
                font-size: 138px;
                line-height: 1;
                filter: drop-shadow(0 0 30px rgba(250, 204, 21, 0.65));
                animation: smileyBounce 1.4s ease-in-out infinite;
            }
            @keyframes smileyBounce {
                0%, 100% { transform: translateY(0) scale(1); }
                50% { transform: translateY(-10px) scale(1.06); }
            }
            .prank-title {
                color: #facc15;
                font-family: "Courier New", Courier, monospace;
                font-size: 46px;
                font-weight: 900;
                margin: 14px 0 8px 0;
                letter-spacing: 3px;
                text-transform: uppercase;
                text-shadow: 0 0 18px rgba(250, 204, 21, 0.55);
            }
            .prank-sub {
                color: #e2e8f0;
                font-size: 16px;
                max-width: 440px;
                line-height: 1.5;
                margin-bottom: 24px;
            }

            /* BALLOON TOAST */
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
            .w90-task-left { display: flex; align-items: center; gap: 5px; overflow: hidden; }
            .w90-start-btn { padding: 3px 10px; height: 28px; font-weight: 900; font-size: 13px; flex-shrink: 0; }
            .w90-task-tab {
                height: 26px;
                padding: 0 9px;
                font-size: 11.5px;
                max-width: 145px;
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
                width: 265px;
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
            .w90-start-items { flex: 1; padding: 4px 2px; overflow-y: auto; }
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
            .w90-start-sep { height: 1px; background: #808080; border-bottom: 1px solid #fff; margin: 4px 6px; }

            /* BLUESCREEN */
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
            .bsod-badge { background: #aaaaaa; color: #0000aa; font-weight: bold; padding: 2px 10px; display: inline-block; margin-bottom: 18px; }

            @media (max-width: 680px) {
                .w90-icons-grid { grid-template-columns: repeat(3, 1fr); width: calc(100vw - 24px); }
                .w90-game-grid { grid-template-columns: 1fr; }
                .w90-game-card { flex-direction: row; justify-content: flex-start; text-align: left; padding: 8px 12px; }
                .w90-alert-row { flex-direction: column; align-items: center; text-align: center; gap: 8px; }
                .w90-task-tab { display: none; }
                .trash-table th:nth-child(2), .trash-table td:nth-child(2) { display: none; }
                .giant-smiley { font-size: 105px; }
                .prank-title { font-size: 34px; }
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
                <div class="w90-icons-grid" id="w90-icons-grid">
                    <div class="w90-icon" id="ico-maint"><div class="w90-icon-img">⚠️</div><div>Wartung.exe</div></div>
                    <div class="w90-icon" id="ico-word"><div class="w90-icon-img">📘</div><div>Word_90.doc</div></div>
                    <div class="w90-icon" id="ico-paint"><div class="w90-icon-img">🎨</div><div>BambusPaint</div></div>
                    <div class="w90-icon" id="ico-ie"><div class="w90-icon-img">🌐</div><div>Explorer 90</div></div>
                    <div class="w90-icon" id="ico-snake"><div class="w90-icon-img">🐍</div><div>Snake_90.exe</div></div>
                    <div class="w90-icon" id="ico-mine"><div class="w90-icon-img">💣</div><div>Sweeper.exe</div></div>
                    <div class="w90-icon" id="ico-break"><div class="w90-icon-img">🧱</div><div>Breakout.exe</div></div>
                    <div class="w90-icon" id="ico-dos"><div class="w90-icon-img">💻</div><div>MS-DOS.exe</div></div>
                    <div class="w90-icon" id="ico-calc"><div class="w90-icon-img">🧮</div><div>Lohn_Rechner</div></div>
                    <div class="w90-icon" id="ico-note"><div class="w90-icon-img">📄</div><div>Liesmich.txt</div></div>
                    <div class="w90-icon" id="ico-trash"><div class="w90-icon-img">🗑️</div><div>Papierkorb (7)</div></div>
                </div>

                <!-- DESKTOP RECHTSKLICK-MENÜ -->
                <div id="w90-ctx-menu">
                    <div class="w90-ctx-item" id="ctx-refresh">🔄 Aktualisieren</div>
                    <div class="w90-ctx-item" id="ctx-wallpaper">🎨 Hintergrund wechseln</div>
                    <div class="w90-ctx-item" id="ctx-newfolder">📁 Neuen Ordner erstellen</div>
                    <div class="w90-start-sep"></div>
                    <div class="w90-ctx-item" id="ctx-paint">🖌️ BambusPaint starten</div>
                    <div class="w90-ctx-item" id="ctx-sysinfo">ℹ️ System-Eigenschaften</div>
                </div>

                <!-- HAUPT-WARTUNGSFENSTER -->
                <div class="w90-window" id="w90-main-win">
                    <div class="w90-titlebar" data-drag="w90-main-win">
                        <span class="w90-title-text">⚠️ BAMBUS NEWS 90 – Systemwartung.exe</span>
                        <div class="w90-win-btns">
                            <button class="w90-win-btn" id="btn-min-maint" title="Minimieren">_</button>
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
                            <div class="w90-progress-wrap"><div class="w90-progress-fill"></div></div>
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
                            <span>🕵️‍♂️ <b>Tipp:</b> Probier Paint, Word, Papierkorb &amp; Rechtsklick auf dem Desktop!</span>
                            <button class="w90-btn" id="btn-show-desktop" style="padding:3px 8px; font-size:11px;">🖥️ Desktop zeigen</button>
                        </div>
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell">User: <b id="w90-status-user">---</b></div>
                        <div class="w90-status-cell" id="w90-ram-cell" style="cursor:pointer;" title="Klicken für RAM-Turbo">640 KB RAM frei</div>
                        <div class="w90-status-cell" id="w90-egg-status">🥚 Easter Eggs: 0/8</div>
                    </div>
                </div>

                <!-- PROGRAMM 1: BAMBUS WORD 2.0 (SCHADENSMELDUNG 1994) -->
                <div class="w90-window" id="w90-word-win">
                    <div class="w90-titlebar" data-drag="w90-word-win">
                        <span class="w90-title-text">📘 BambusWord 2.0 – [Schadensmeldung_1994.doc]</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-word">X</button></div>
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
                        <div class="w90-status-cell">Tipp: Du kannst direkt im Dokument weiterschreiben!</div>
                    </div>
                </div>

                <!-- PROGRAMM 2: BAMBUS PAINT 90 -->
                <div class="w90-window" id="w90-paint-win">
                    <div class="w90-titlebar" data-drag="w90-paint-win">
                        <span class="w90-title-text">🎨 BambusPaint 90 – [Unbenannt.bmp]</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-paint">X</button></div>
                    </div>
                    <div class="w90-body" style="padding:10px;">
                        <div class="paint-bar" id="paint-colors"></div>
                        <div class="paint-bar">
                            <button class="w90-btn pressed" id="pt-pen" style="padding:4px 8px;">✏️ Stift</button>
                            <button class="w90-btn" id="pt-erase" style="padding:4px 8px;">🧽 Radierer</button>
                            <button class="w90-btn" id="pt-size" style="padding:4px 8px;">● Grösse: 4px</button>
                            <button class="w90-btn" id="pt-stamp-car" style="padding:4px 7px;" title="Stempel Polizei">🚓</button>
                            <button class="w90-btn" id="pt-stamp-ham" style="padding:4px 7px;" title="Stempel Krümel">🐹</button>
                            <button class="w90-btn" id="pt-stamp-bam" style="padding:4px 7px;" title="Stempel Bambus">🎋</button>
                        </div>
                        <canvas id="paint-canvas" width="420" height="230"></canvas>
                        <div style="display:flex; justify-content:space-between; margin-top:8px; gap:6px;">
                            <button class="w90-btn" id="pt-clear">🗑️ Alles leeren</button>
                            <button class="w90-btn" id="pt-save">💾 Kunstwerk speichern</button>
                        </div>
                    </div>
                </div>

                <!-- PROGRAMM 3: RETRO INTERNET EXPLORER / GOOGLE (AUCH FÜR 4-MIN-PRANK) -->
                <div class="w90-window" id="w90-ie-win">
                    <div class="w90-titlebar" data-drag="w90-ie-win">
                        <span class="w90-title-text" id="ie-title">🌐 Bambus Internet Explorer – Google</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-ie">X</button></div>
                    </div>
                    <div class="ie-address-bar">
                        <b>Adresse:</b>
                        <div class="ie-url-box" id="ie-url">http://www.google.ch/</div>
                        <button class="w90-btn" id="ie-go-real" style="padding:2px 8px; font-size:11px;">↗️ Echt</button>
                    </div>
                    <div class="w90-body" style="padding:8px;">
                        <div class="ie-viewport">
                            <div class="retro-google-logo">
                                <span style="color:#1a0dab;">G</span><span style="color:#ea4335;">o</span><span style="color:#fbbc05;">o</span><span style="color:#1a0dab;">g</span><span style="color:#34a853;">l</span><span style="color:#ea4335;">e</span><span style="color:#666; font-size:20px;">!</span>
                            </div>
                            <div class="retro-search-row">
                                <input type="text" id="ie-search-input" placeholder="Google-Suche eingeben...">
                                <button class="w90-btn" id="ie-search-btn">Google-Suche</button>
                            </div>
                            <div id="ie-results-area" style="margin-top:14px;"></div>
                        </div>
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell" id="ie-status">Fertig</div>
                        <div class="w90-status-cell">56k Modem • Uri-Net</div>
                    </div>
                </div>

                <!-- PROGRAMM 4: PAPIERKORB (MIT DEINEN 6 VERSTECKTEN BILDERN) -->
                <div class="w90-window" id="w90-trash-win">
                    <div class="w90-titlebar" data-drag="w90-trash-win">
                        <span class="w90-title-text">🗑️ Papierkorb – C:\\RECYCLED\\</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-trash">X</button></div>
                    </div>
                    <div class="w90-menubar">
                        <span id="trash-empty-btn"><u>P</u>apierkorb leeren</span>
                        <span id="trash-restore-all"><u>A</u>lle wiederherstellen</span>
                    </div>
                    <div class="w90-body" style="padding:10px;">
                        <div style="font-size:12px; margin-bottom:8px;">📂 Klicke auf eine gelöschte Datei, um die streng geheime Vorschau zu öffnen:</div>
                        <div class="w90-inset" style="padding:0; max-height:260px; overflow-y:auto;">
                            <table class="trash-table">
                                <thead><tr><th>Name</th><th>Ursprungsort</th><th>Grösse</th></tr></thead>
                                <tbody id="w90-trash-list"></tbody>
                            </table>
                        </div>
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell">7 gelöschte Objekte</div>
                        <div class="w90-status-cell">2.66 MB (Streng Geheim)</div>
                    </div>
                </div>

                <!-- PROGRAMM 5: BILDBETRACHTER 1.0 -->
                <div class="w90-window" id="w90-viewer-win">
                    <div class="w90-titlebar" data-drag="w90-viewer-win">
                        <span class="w90-title-text" id="viewer-title">🖼️ Bildbetrachter 1.0</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-viewer">X</button></div>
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

                <!-- PROGRAMM 6: MS-DOS KONSOLE -->
                <div class="w90-window" id="w90-dos-win">
                    <div class="w90-titlebar" data-drag="w90-dos-win">
                        <span class="w90-title-text">💻 MS-DOS Eingabeaufforderung – COMMAND.COM</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-dos">X</button></div>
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

                <!-- PROGRAMM 7: LOHN-RECHNER 90 -->
                <div class="w90-window" id="w90-calc-win">
                    <div class="w90-titlebar" data-drag="w90-calc-win">
                        <span class="w90-title-text">🧮 Lohn-Rechner 90</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-calc">X</button></div>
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
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-game">X</button></div>
                    </div>
                    <div class="w90-body" id="w90-game-stage"></div>
                </div>

                <!-- NOTEPAD LIESMICH.TXT -->
                <div class="w90-window" id="w90-notepad-win">
                    <div class="w90-titlebar" data-drag="w90-notepad-win">
                        <span class="w90-title-text">📄 Liesmich.txt – Editor</span>
                        <div class="w90-win-btns"><button class="w90-win-btn" id="btn-close-note">X</button></div>
                    </div>
                    <div class="w90-body" style="padding:8px;">
                        <div class="w90-inset" style="font-family:'Courier New',monospace; font-size:12px; line-height:1.55; max-height:260px; overflow-y:auto;">
                            === BAMBUS NEWS WARTUNGS-PROTOKOLL ===<br><br>
                            Status: Vorübergehend wegen Wartung geschlossen<br>
                            Artikel-Archiv: Sicher im Tresor<br>
                            Polizist XY: Weiterhin unauffindbar<br>
                            Sofortmassnahmen: Geplant für 2030<br><br>
                            --- GEHEIME HINWEISE (8 EASTER EGGS) ---<br>
                            1. Schau mal ganz genau in den Papierkorb...<br>
                            2. Lies die Schadensmeldung in Word &amp; ruf Klämmerli!<br>
                            3. Öffne MS-DOS und tippe 'help' ein.<br>
                            4. Rechne deine Lohnerhöhung im Lohn-Rechner aus.<br>
                            5. Mal ein Kunstwerk in BambusPaint &amp; speichere es.<br>
                            6. Versuch bloss nicht, die Wartung mit X zu schliessen!<br>
                            7. Klick 5x auf die Uhr unten rechts.<br>
                            8. Bleib einfach mal länger als 4 Minuten hier... 😉
                        </div>
                        <div style="text-align:right; margin-top:8px;"><button class="w90-btn" id="btn-ok-note">OK</button></div>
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
                        <div class="w90-start-item" id="sm-paint">🎨 BambusPaint 90</div>
                        <div class="w90-start-item" id="sm-ie">🌐 Internet Explorer 90</div>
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
                        <button class="w90-btn w90-task-tab" id="tab-word" style="display:none;">📘 Word</button>
                        <button class="w90-btn w90-task-tab" id="tab-paint" style="display:none;">🎨 Paint</button>
                        <button class="w90-btn w90-task-tab" id="tab-ie" style="display:none;">🌐 Explorer</button>
                        <button class="w90-btn w90-task-tab" id="tab-trash" style="display:none;">🗑️ Papierkorb</button>
                        <button class="w90-btn w90-task-tab" id="tab-game" style="display:none;">🕹️ Spiel</button>
                    </div>
                    <div class="w90-tray">
                        <span class="w90-tray-btn" id="w90-crt-toggle" title="CRT-Röhrenmonitor umschalten">📺</span>
                        <span class="w90-tray-btn" id="w90-snd-toggle" title="8-Bit Sound An/Aus">🔊</span>
                        <span id="w90-clock" style="cursor:pointer;" title="Systemzeit">12:00</span>
                    </div>
                </div>
            </div>

            <!-- SHUTDOWN COUNTDOWN OVERLAY (4-MINUTEN-PRANK FINALE) -->
            <div id="w90-shutdown-overlay">
                <div class="w90-window" id="w90-shutdown-win">
                    <div class="w90-titlebar danger-bar">
                        <span class="w90-title-text">🛑 SYSTEM-HERUNTERFAHREN (KRITISCH)</span>
                    </div>
                    <div class="w90-body">
                        <div style="display:flex; gap:14px; align-items:center;">
                            <div style="font-size:44px; line-height:1;">💻🔥</div>
                            <div>
                                <div style="font-weight:900; font-size:16px; color:#991b1b; margin-bottom:4px;">
                                    ACHTUNG: Der PC wird heruntergefahren!
                                </div>
                                <div style="font-size:12.5px; line-height:1.45;">
                                    Unerlaubte Überschreitung der maximalen Pausenzeit (4 Minuten) erkannt. Alle Explorer-Fenster wurden geschlossen.
                                </div>
                            </div>
                        </div>
                        <div class="shutdown-timer-led" id="w90-sd-led">00:10</div>
                        <div style="font-size:11.5px; color:#333; text-align:center; margin-bottom:12px;" id="w90-sd-sub">
                            Speichere geheime Browser-Chronik auf dem Kommando-Server...
                        </div>
                        <div style="display:flex; justify-content:center; min-height:38px;">
                            <button class="w90-btn" id="w90-sd-cancel">Abbrechen</button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- BLACKOUT + GROSSES SMILEY "NUR SPASS!" -->
            <div id="w90-blackout">
                <div id="w90-crt-flash" class="crt-off-line" style="display:none;"></div>
                <div id="w90-smiley-reveal">
                    <div class="giant-smiley">😄</div>
                    <div class="prank-title">NUR SPASS!</div>
                    <div class="prank-sub">
                        Keine Panik, <b id="prank-user-name">Kollege</b> – dein PC läuft noch einwandfrei und es wurde natürlich nichts heruntergefahren! 😉<br>
                        <small style="color:#94a3b8;">(Aber dein Gesichtsausdruck beim Countdown war sicher Gold wert.)</small>
                    </div>
                    <button class="w90-btn" id="btn-prank-back" style="padding:10px 22px; font-size:14px;">
                        😂 Zurück zu BAMBUS-OS 90
                    </button>
                </div>
            </div>

            <!-- BLUESCREEN -->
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
        initPaintApp();
        initRetroBrowser();
        updateEggBadge();
    }

    /* ----------------------------------------------------------------------
       5. BOOT-SEQUENZ & 4-MINUTEN-PRANK TIMER
       ---------------------------------------------------------------------- */
    function startRetroMaintenanceSequence() {
        injectRetroStyles();
        buildRetroDOM();

        const loginOv = document.getElementById('login-overlay');
        if (loginOv) loginOv.style.display = 'none';
        document.body.classList.add('locked');

        document.getElementById('w90-user-greet').innerText = currentDeckname;
        document.getElementById('w90-status-user').innerText = currentDeckname;
        document.getElementById('prank-user-name').innerText = currentDeckname;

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
            }, idx * 195);
        });

        setTimeout(() => {
            document.getElementById('w90-boot').style.display = 'none';
            document.getElementById('w90-desktop').style.display = 'flex';
            playBootChime();
            startStatusTicker();
            startRetroClock();

            // 4-Minuten-Prank starten (oder 10 Sek. mit ?prank=fast)
            const delaySec = urlParams.get('prank') === 'fast' ? 10 : PRANK_WARTEZEIT_SEKUNDEN;
            scheduleFourMinutePrank(delaySec);
        }, lines.length * 195 + 340);
    }

    function scheduleFourMinutePrank(seconds) {
        clearTimeout(prankTimeoutId);
        prankTimeoutId = setTimeout(() => {
            triggerFourMinutePrank();
        }, seconds * 1000);
    }

    function clearPrankTimers() {
        prankTimers.forEach(t => clearTimeout(t));
        prankTimers = [];
    }

    function triggerFourMinutePrank() {
        if (prankRunning) return;
        prankRunning = true;
        clearPrankTimers();
        closeStartMenu();
        hideContextMenu();

        // Laufendes Spiel sauber stoppen
        if (activeGameCleanup) { activeGameCleanup(); activeGameCleanup = null; }

        // 1. Alle offenen Fenster nacheinander automatisch schliessen!
        const allWins = Array.from(document.querySelectorAll('#w90-desktop .w90-window'))
            .filter(w => w.style.display !== 'none' && getComputedStyle(w).display !== 'none');

        ['tab-word', 'tab-paint', 'tab-ie', 'tab-trash', 'tab-game'].forEach(id => {
            const tab = document.getElementById(id);
            if (tab) tab.style.display = 'none';
        });

        let delay = 0;
        if (allWins.length > 0) {
            allWins.forEach((win, idx) => {
                prankTimers.push(setTimeout(() => {
                    win.style.display = 'none';
                    play8Bit(420 - idx * 55, 0.09, 'square', 0.05);
                }, delay));
                delay += 220;
            });
        } else {
            play8Bit(300, 0.1);
            delay = 250;
        }

        // 2. Retro Google-Fenster automatisch öffnen & Suche eintippen
        prankTimers.push(setTimeout(() => {
            const searchQuery = 'wer ist der schönste urner Polizist?';
            const ieWin = document.getElementById('w90-ie-win');
            const ieInput = document.getElementById('ie-search-input');
            const ieResults = document.getElementById('ie-results-area');
            const ieUrl = document.getElementById('ie-url');
            const ieStatus = document.getElementById('ie-status');

            ieWin.style.left = '50%';
            ieWin.style.top = '48%';
            ieWin.style.transform = 'translate(-50%, -50%)';
            ieInput.value = '';
            ieResults.innerHTML = '<div style="text-align:center; color:#666; font-size:12px;">Verbinde mit Google Schweiz...</div>';
            ieUrl.innerText = 'http://www.google.ch/';
            ieStatus.innerText = 'Automatische Suchanfrage läuft...';
            openWindow('w90-ie-win', 'tab-ie');

            // Buchstabe für Buchstabe eintippen
            let charIdx = 0;
            const typeNext = () => {
                if (!prankRunning) return;
                if (charIdx < searchQuery.length) {
                    ieInput.value += searchQuery[charIdx];
                    charIdx++;
                    play8Bit(520 + (charIdx % 4) * 35, 0.025, 'square', 0.025);
                    prankTimers.push(setTimeout(typeNext, 55));
                } else {
                    // Suche auslösen
                    prankTimers.push(setTimeout(() => {
                        renderRetroGoogleResults(searchQuery);
                        ieStatus.innerText = 'Ergebnisse geladen • Fenster wird überwacht...';

                        // 3. Ca. 10 Sekunden später: Google-Fenster automatisch schliessen!
                        prankTimers.push(setTimeout(() => {
                            closeWindow('w90-ie-win', 'tab-ie');
                            play8Bit(180, 0.18, 'sawtooth', 0.06);

                            // 4. Meldung: "Der PC wird heruntergefahren" mit Countdown!
                            prankTimers.push(setTimeout(() => {
                                startShutdownCountdown();
                            }, 550));
                        }, 10000));
                    }, 350));
                }
            };
            prankTimers.push(setTimeout(typeNext, 450));
        }, delay + 450));
    }

    function startShutdownCountdown() {
        const desk = document.getElementById('w90-desktop');
        const sdOverlay = document.getElementById('w90-shutdown-overlay');
        const sdLed = document.getElementById('w90-sd-led');
        const sdSub = document.getElementById('w90-sd-sub');
        const cancelBtn = document.getElementById('w90-sd-cancel');

        desk.classList.add('shutting-down');
        sdOverlay.style.display = 'flex';
        cancelBtn.style.transform = 'none';
        cancelBtn.innerText = 'Abbrechen';

        const subMsgs = [
            'Schliesse sämtliche geheimen Explorer-Fenster...',
            'Sichere Kaffeepausen-Protokoll...',
            'Deaktiviere Wachtmeister Krümel...',
            'Trenne Verbindung zum Schwerverkehrszentrum...',
            'System wird JETZT abgeschaltet!'
        ];

        let sec = 10;
        sdLed.innerText = '00:10';
        play8Bit(320, 0.12, 'sawtooth', 0.05);

        const step = () => {
            if (!prankRunning) return;
            sec--;
            sdLed.innerText = '00:' + String(Math.max(0, sec)).padStart(2, '0');
            sdSub.innerText = subMsgs[Math.min(subMsgs.length - 1, Math.floor((10 - sec) / 2))];

            if (sec > 0) {
                play8Bit(sec <= 3 ? 880 : 440, 0.1, 'square', 0.05);
                prankTimers.push(setTimeout(step, 1000));
            } else {
                // 5. Bildschirm schwarz (CRT Aus-Effekt) -> Grosses Smiley "NUR SPASS!"
                sdOverlay.style.display = 'none';
                const blackout = document.getElementById('w90-blackout');
                const crtFlash = document.getElementById('w90-crt-flash');
                const reveal = document.getElementById('w90-smiley-reveal');

                reveal.style.display = 'none';
                crtFlash.style.display = 'block';
                blackout.style.display = 'flex';
                playShutdownPowerOff();

                prankTimers.push(setTimeout(() => {
                    crtFlash.style.display = 'none';
                }, 600));

                prankTimers.push(setTimeout(() => {
                    reveal.style.display = 'flex';
                    playBootChime();
                    unlockEgg('prank', 'Du hast den 4-Minuten-Shutdown-Prank überlebt! 😄');
                }, 1700));
            }
        };
        prankTimers.push(setTimeout(step, 1000));
    }

    function finishPrankAndReturn() {
        clearPrankTimers();
        prankRunning = false;
        document.getElementById('w90-blackout').style.display = 'none';
        document.getElementById('w90-shutdown-overlay').style.display = 'none';
        document.getElementById('w90-desktop').classList.remove('shutting-down');
        openWindow('w90-main-win');
        play8Bit(660, 0.06);
        // Nach dem ersten Prank kein erneutes automatisches Auslösen mehr in derselben Sitzung
    }

    /* ----------------------------------------------------------------------
       6. DESKTOP-STEUERUNG, RECHTSKLICK-MENÜ & FENSTER-LOGIK
       ---------------------------------------------------------------------- */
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
            if (el) el.innerText = new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });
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
        hideContextMenu();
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

    function hideContextMenu() {
        const cm = document.getElementById('w90-ctx-menu');
        if (cm) cm.style.display = 'none';
    }

    function showBSOD() {
        closeStartMenu();
        hideContextMenu();
        play8Bit(140, 0.25, 'sawtooth', 0.06);
        document.getElementById('w90-bsod').style.display = 'flex';
        unlockEgg('bsod', 'Du hast den legendären BAMBUS-Bluescreen ausgelöst!');
    }

    function bindRetroEvents() {
        const startBtn = document.getElementById('w90-start-btn');
        const startMenu = document.getElementById('w90-startmenu');
        const desk = document.getElementById('w90-desktop');
        const ctxMenu = document.getElementById('w90-ctx-menu');

        startBtn.onclick = (e) => {
            e.stopPropagation();
            hideContextMenu();
            play8Bit(520, 0.04);
            startMenu.classList.toggle('open');
        };

        desk.addEventListener('click', (e) => {
            if (!startMenu.contains(e.target) && e.target !== startBtn) closeStartMenu();
            if (!ctxMenu.contains(e.target)) hideContextMenu();
        });

        // RECHTSKLICK AUF DESKTOP
        desk.addEventListener('contextmenu', (e) => {
            if (e.target.closest('.w90-window') || e.target.closest('#w90-taskbar')) return;
            e.preventDefault();
            closeStartMenu();
            const x = Math.min(window.innerWidth - 225, e.clientX);
            const y = Math.min(window.innerHeight - 190, e.clientY);
            ctxMenu.style.left = x + 'px';
            ctxMenu.style.top = y + 'px';
            ctxMenu.style.display = 'block';
            play8Bit(480, 0.03);
        });

        document.getElementById('ctx-refresh').onclick = () => {
            hideContextMenu();
            const grid = document.getElementById('w90-icons-grid');
            grid.classList.add('flicker');
            play8Bit(600, 0.03);
            setTimeout(() => grid.classList.remove('flicker'), 140);
        };
        document.getElementById('ctx-wallpaper').onclick = () => {
            hideContextMenu();
            wallpaperIndex = (wallpaperIndex + 1) % WALLPAPERS.length;
            const wp = WALLPAPERS[wallpaperIndex];
            desk.style.backgroundColor = wp.bg;
            play8Bit(700, 0.05);
            showRetroBalloon(`🎨 Hintergrund geändert:\n${wp.name}`);
        };
        document.getElementById('ctx-newfolder').onclick = () => {
            hideContextMenu();
            customFolderCount++;
            const names = ['Geheim_Ordner', 'Kaffee_Rezepte', 'Lohn_2030', 'Akte_XY', 'Bullenpower'];
            const folderName = names[(customFolderCount - 1) % names.length] + '_' + customFolderCount;
            const icon = document.createElement('div');
            icon.className = 'w90-icon';
            icon.innerHTML = `<div class="w90-icon-img">📁</div><div>${folderName}</div>`;
            icon.onclick = () => {
                play8Bit(420, 0.05);
                alert(`📁 ${folderName}\n\nDieser Ordner ist komplett leer – genau wie die Kaffeekanne im Pausenraum!`);
            };
            document.getElementById('w90-icons-grid').appendChild(icon);
            play8Bit(640, 0.04);
        };
        document.getElementById('ctx-paint').onclick = () => openWindow('w90-paint-win', 'tab-paint');
        document.getElementById('ctx-sysinfo').onclick = () => {
            hideContextMenu();
            alert('🖥️ BAMBUS-OS 90 – SYSTEM-EIGENSCHAFTEN\n\nProzessor: Intel 386DX-33 MHz\nRAM: 640 KB (reicht für ewig)\nBenutzer: ' + currentDeckname + '\nKaffee-Pegel: Kritisch (12%)');
        };

        // Fenster nach vorne holen bei Klick
        document.querySelectorAll('.w90-window').forEach(win => {
            win.addEventListener('mousedown', () => bringToFront(win.id));
        });

        // Shutdown Abbrechen-Button weicht aus!
        const sdCancel = document.getElementById('w90-sd-cancel');
        const dodgeCancel = () => {
            const rx = Math.floor(Math.random() * 140) - 70;
            const ry = Math.floor(Math.random() * 26) - 13;
            sdCancel.style.transform = `translate(${rx}px, ${ry}px)`;
            sdCancel.innerText = 'Zu spät! 😅';
            play8Bit(240, 0.05);
        };
        sdCancel.addEventListener('mouseenter', dodgeCancel);
        sdCancel.addEventListener('click', dodgeCancel);
        document.getElementById('btn-prank-back').onclick = finishPrankAndReturn;

        // Wartung & Desktop
        document.getElementById('ico-maint').onclick = () => openWindow('w90-main-win');
        document.getElementById('tab-maint').onclick = () => openWindow('w90-main-win');
        document.getElementById('sm-maint').onclick = () => openWindow('w90-main-win');
        document.getElementById('btn-min-maint').onclick = () => closeWindow('w90-main-win');
        document.getElementById('btn-show-desktop').onclick = () => {
            closeWindow('w90-main-win');
            showRetroBalloon('🖥️ Desktop freigelegt! Klick auf die Symbole links, mach einen Rechtsklick oder öffne «Start».');
        };

        // RAM-Turbo
        document.getElementById('w90-ram-cell').onclick = function () {
            play8Bit(760, 0.06);
            this.innerText = '1280 KB (Turbo!)';
            showRetroBalloon('⚡ TURBO-TASTE GEDRÜCKT!\nArbeitsspeicher auf 1280 KB verdoppelt.');
        };

        // Uhr Easter Egg (5x klicken)
        document.getElementById('w90-clock').onclick = () => {
            clockClickCount++;
            play8Bit(500 + clockClickCount * 70, 0.04);
            if (clockClickCount >= 5) {
                clockClickCount = 0;
                unlockEgg('clock', 'ZEITSPRUNG NACH 2030! Die «Sofortmassnahmen» wurden leider auf 2034 verschoben.');
            }
        };

        // BambusWord
        const openWord = () => openWindow('w90-word-win', 'tab-word');
        document.getElementById('ico-word').onclick = openWord;
        document.getElementById('sm-word').onclick = openWord;
        document.getElementById('tab-word').onclick = openWord;
        document.getElementById('menu-programme').onclick = openWord;
        document.getElementById('btn-close-word').onclick = () => closeWindow('w90-word-win', 'tab-word');

        const printJoke = () => {
            play8Bit(180, 0.16, 'sawtooth', 0.05);
            alert('🖨️ DRUCKERFEHLER (LPT1):\n\nNadeldrucker «EPSON FX-80» meldet Papierstau!\nNeues Farbband wurde erst für 2030 budgetiert.');
        };
        document.getElementById('word-print').onclick = printJoke;
        document.getElementById('word-print-ico').onclick = printJoke;
        document.getElementById('word-save').onclick = () => {
            play8Bit(680, 0.06);
            showRetroBalloon('💾 Auf 3.5"-Diskette (Laufwerk A:) gespeichert!');
        };

        const toggleClippy = () => {
            const box = document.getElementById('word-clippy-box');
            box.style.display = box.style.display === 'block' ? 'none' : 'block';
            play8Bit(700, 0.05);
        };
        document.getElementById('word-clippy-btn').onclick = toggleClippy;
        document.getElementById('word-clippy-ico').onclick = toggleClippy;
        document.getElementById('btn-clippy-close').onclick = () => { document.getElementById('word-clippy-box').style.display = 'none'; };
        document.getElementById('btn-clippy-add').onclick = () => {
            const excuses = [
                'P.S.: Zudem blendete die tiefstehende Mondschein-Reflektion vom Vierwaldstättersee genau im entscheidenden Moment.',
                'Nachtrag: Eine freilaufende Bergziege hat kurzzeitig das Lenkrad übernommen.',
                'Ergänzung: Laut Gutachten von Polizist XY war der Betonpfosten mindestens 15 km/h zu schnell unterwegs.'
            ];
            const p = document.createElement('p');
            p.style.cssText = 'margin:8px 0 0 0; color:#000080; font-style:italic;';
            p.innerText = excuses[Math.floor(Math.random() * excuses.length)];
            document.getElementById('word-doc-content').appendChild(p);
            document.getElementById('word-clippy-box').style.display = 'none';
            unlockEgg('word', 'Bambus-Klämmerli hat eine erstklassige Ausrede in die Schadensmeldung geschmuggelt!');
        };

        // BambusPaint
        const openPaint = () => openWindow('w90-paint-win', 'tab-paint');
        document.getElementById('ico-paint').onclick = openPaint;
        document.getElementById('sm-paint').onclick = openPaint;
        document.getElementById('tab-paint').onclick = openPaint;
        document.getElementById('btn-close-paint').onclick = () => closeWindow('w90-paint-win', 'tab-paint');

        // Internet Explorer
        const openIE = () => openWindow('w90-ie-win', 'tab-ie');
        document.getElementById('ico-ie').onclick = openIE;
        document.getElementById('sm-ie').onclick = openIE;
        document.getElementById('tab-ie').onclick = openIE;
        document.getElementById('btn-close-ie').onclick = () => closeWindow('w90-ie-win', 'tab-ie');

        // Papierkorb & Bildbetrachter
        const openTrash = () => openWindow('w90-trash-win', 'tab-trash');
        document.getElementById('ico-trash').onclick = openTrash;
        document.getElementById('sm-trash').onclick = openTrash;
        document.getElementById('tab-trash').onclick = openTrash;
        document.getElementById('btn-close-trash').onclick = () => closeWindow('w90-trash-win', 'tab-trash');
        document.getElementById('trash-empty-btn').onclick = () => {
            play8Bit(190, 0.14, 'sawtooth', 0.05);
            alert('🚨 ZUGRIFF VERWEIGERT!\n\nBeweismittel dürfen nicht vernichtet werden!');
        };
        document.getElementById('trash-restore-all').onclick = () => {
            play8Bit(240, 0.1);
            alert('⚠️ Laufwerk C: voll (640 KB). Schau dir die Fotos einfach direkt hier an!');
        };

        document.getElementById('btn-close-viewer').onclick = () => closeWindow('w90-viewer-win');
        document.getElementById('viewer-prev').onclick = () => showPhotoInViewer((currentPhotoIndex - 1 + TRASH_PHOTOS.length) % TRASH_PHOTOS.length);
        document.getElementById('viewer-next').onclick = () => showPhotoInViewer((currentPhotoIndex + 1) % TRASH_PHOTOS.length);
        document.getElementById('viewer-restore').onclick = () => {
            play8Bit(220, 0.1);
            alert('🔒 WIEDERHERSTELLUNG GESPERRT!\n\nDieses Foto ist zu brisant für den normalen Desktop.');
        };

        // MS-DOS, Rechner, Liesmich
        const openDos = () => {
            openWindow('w90-dos-win');
            setTimeout(() => { const inp = document.getElementById('dos-input'); if (inp) inp.focus(); }, 50);
        };
        document.getElementById('ico-dos').onclick = openDos;
        document.getElementById('sm-dos').onclick = openDos;
        document.getElementById('btn-close-dos').onclick = () => closeWindow('w90-dos-win');

        document.getElementById('ico-calc').onclick = () => openWindow('w90-calc-win');
        document.getElementById('sm-calc').onclick = () => openWindow('w90-calc-win');
        document.getElementById('btn-close-calc').onclick = () => closeWindow('w90-calc-win');

        document.getElementById('ico-note').onclick = () => openWindow('w90-notepad-win');
        document.getElementById('sm-note').onclick = () => openWindow('w90-notepad-win');
        document.getElementById('menu-hilfe').onclick = () => openWindow('w90-notepad-win');
        document.getElementById('btn-close-note').onclick = () => closeWindow('w90-notepad-win');
        document.getElementById('btn-ok-note').onclick = () => closeWindow('w90-notepad-win');

        // BSOD & Abmelden
        document.getElementById('btn-bsod-x').onclick = showBSOD;
        document.getElementById('sm-bsod').onclick = showBSOD;
        document.getElementById('menu-datei').onclick = () => {
            if (confirm('Von BAMBUS-OS 90 abmelden und neu einloggen?')) location.reload();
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

        // Alle Fenster ziehbar machen (Maus & Touch)
        document.querySelectorAll('.w90-titlebar[data-drag]').forEach(bar => {
            const startDrag = (clientX, clientY) => {
                const winId = bar.dataset.drag;
                const win = document.getElementById(winId);
                bringToFront(winId);
                const rect = win.getBoundingClientRect();
                win.style.transform = 'none';
                win.style.left = rect.left + 'px';
                win.style.top = rect.top + 'px';
                const offX = clientX - rect.left;
                const offY = clientY - rect.top;

                const onMove = (mx, my) => {
                    win.style.left = Math.max(0, Math.min(window.innerWidth - 90, mx - offX)) + 'px';
                    win.style.top = Math.max(0, Math.min(window.innerHeight - 55, my - offY)) + 'px';
                };
                const mm = (ev) => onMove(ev.clientX, ev.clientY);
                const tm = (ev) => { if (ev.touches[0]) onMove(ev.touches[0].clientX, ev.touches[0].clientY); };
                const stop = () => {
                    window.removeEventListener('mousemove', mm);
                    window.removeEventListener('mouseup', stop);
                    window.removeEventListener('touchmove', tm);
                    window.removeEventListener('touchend', stop);
                };
                window.addEventListener('mousemove', mm);
                window.addEventListener('mouseup', stop);
                window.addEventListener('touchmove', tm, { passive: true });
                window.addEventListener('touchend', stop);
            };

            bar.addEventListener('mousedown', (e) => { if (!e.target.closest('button')) startDrag(e.clientX, e.clientY); });
            bar.addEventListener('touchstart', (e) => { if (!e.target.closest('button') && e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
        });
    }

    /* ----------------------------------------------------------------------
       7. RETRO INTERNET EXPLORER & GOOGLE-SUCHE
       ---------------------------------------------------------------------- */
    function initRetroBrowser() {
        const inp = document.getElementById('ie-search-input');
        const btn = document.getElementById('ie-search-btn');
        const realBtn = document.getElementById('ie-go-real');

        const doSearch = () => {
            const q = inp.value.trim() || 'wer ist der schönste urner Polizist?';
            inp.value = q;
            renderRetroGoogleResults(q);
            play8Bit(640, 0.04);
        };
        btn.onclick = doSearch;
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSearch(); });
        realBtn.onclick = () => {
            const q = inp.value.trim() || 'wer ist der schönste urner Polizist?';
            window.open('https://www.google.com/search?q=' + encodeURIComponent(q), '_blank');
        };
    }

    function renderRetroGoogleResults(query) {
        const area = document.getElementById('ie-results-area');
        const urlBox = document.getElementById('ie-url');
        urlBox.innerText = 'http://www.google.ch/search?q=' + encodeURIComponent(query).replace(/%20/g, '+');

        const isBeautyQuery = query.toLowerCase().includes('schönste') || query.toLowerCase().includes('polizist');
        if (isBeautyQuery) {
            area.innerHTML = `
                <div style="font-size:11.5px; color:#555; margin-bottom:10px;">
                    Ergebnisse <b>1 - 3</b> von ungefähr <b>1'291'000</b> für <b>${query}</b> (0.04 Sekunden)
                </div>
                <div class="retro-result-item">
                    <a href="https://www.google.com/search?q=${encodeURIComponent(query)}" target="_blank">🏆 Offizielles Ranking: Der schönste Urner Polizist (Kanton Uri)</a>
                    <div class="retro-result-url">www.bullenpower-uri.ch/hall-of-fame/top-model</div>
                    <div class="retro-result-desc">
                        Unabhängige Experten bestätigen: Die Konkurrenz am Werkhof Flüelen und im SVZ Erstfeld ist gigantisch. <b>${currentDeckname}</b> landet knapp auf Platz 2 – direkt hinter dem legendären Polizisten XY!
                    </div>
                </div>
                <div class="retro-result-item">
                    <a href="https://www.google.com/search?q=${encodeURIComponent(query)}" target="_blank">🐹 Sensation: Wachtmeister Krümel gewinnt Publikumspreis 2026</a>
                    <div class="retro-result-url">www.bambus-news.ch/archiv/hamster-skandal</div>
                    <div class="retro-result-desc">
                        Mit unschlagbarem Blick auf dem Streifenwagen-Lenkrad stiehlt der kleine Nager der gesamten Truppe die Show.
                    </div>
                </div>
                <div class="retro-result-item" style="border-bottom:none;">
                    <a href="https://www.google.com/search?q=${encodeURIComponent(query)}" target="_blank">🔍 «${query}» im echten Google öffnen</a>
                    <div class="retro-result-url">www.google.ch/search</div>
                    <div class="retro-result-desc">Klicke hier, falls du dir wirklich die echten Suchergebnisse ansehen willst.</div>
                </div>
            `;
        } else {
            area.innerHTML = `
                <div style="font-size:11.5px; color:#555; margin-bottom:10px;">
                    Ergebnisse für <b>${query}</b> im Urner 56k-Archiv:
                </div>
                <div class="retro-result-item" style="border-bottom:none;">
                    <a href="https://www.google.com/search?q=${encodeURIComponent(query)}" target="_blank">🔍 «${query}» direkt bei Google.ch suchen</a>
                    <div class="retro-result-url">www.google.ch/search?q=${encodeURIComponent(query)}</div>
                    <div class="retro-result-desc">Bambus Explorer 90 leitet deine Anfrage direkt ans moderne Internet weiter.</div>
                </div>
            `;
        }
    }

    /* ----------------------------------------------------------------------
       8. BAMBUS PAINT 90 (INTERAKTIVES MALPROGRAMM)
       ---------------------------------------------------------------------- */
    function initPaintApp() {
        const canvas = document.getElementById('paint-canvas');
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const palette = ['#000000', '#e2001a', '#0055a4', '#059669', '#f59e0b', '#7c3aed', '#808080', '#ffffff'];
        const colorsBar = document.getElementById('paint-colors');
        let color = '#000000', tool = 'pen', brushSize = 4, drawing = false, activeStamp = null;

        palette.forEach((col, i) => {
            const btn = document.createElement('button');
            btn.className = 'paint-swatch' + (i === 0 ? ' active' : '');
            btn.style.background = col;
            btn.onclick = () => {
                color = col;
                tool = 'pen';
                activeStamp = null;
                document.querySelectorAll('.paint-swatch').forEach(s => s.classList.remove('active'));
                btn.classList.add('active');
                updatePaintToolUI();
                play8Bit(600, 0.03);
            };
            colorsBar.appendChild(btn);
        });

        function updatePaintToolUI() {
            document.getElementById('pt-pen').classList.toggle('pressed', tool === 'pen');
            document.getElementById('pt-erase').classList.toggle('pressed', tool === 'erase');
            document.getElementById('pt-stamp-car').classList.toggle('pressed', activeStamp === '🚓');
            document.getElementById('pt-stamp-ham').classList.toggle('pressed', activeStamp === '🐹');
            document.getElementById('pt-stamp-bam').classList.toggle('pressed', activeStamp === '🎋');
        }

        document.getElementById('pt-pen').onclick = () => { tool = 'pen'; activeStamp = null; updatePaintToolUI(); };
        document.getElementById('pt-erase').onclick = () => { tool = 'erase'; activeStamp = null; updatePaintToolUI(); };
        document.getElementById('pt-size').onclick = function () {
            brushSize = brushSize === 4 ? 10 : (brushSize === 10 ? 18 : 4);
            this.innerText = `● Grösse: ${brushSize}px`;
            play8Bit(520, 0.03);
        };
        document.getElementById('pt-stamp-car').onclick = () => { tool = 'stamp'; activeStamp = '🚓'; updatePaintToolUI(); };
        document.getElementById('pt-stamp-ham').onclick = () => { tool = 'stamp'; activeStamp = '🐹'; updatePaintToolUI(); };
        document.getElementById('pt-stamp-bam').onclick = () => { tool = 'stamp'; activeStamp = '🎋'; updatePaintToolUI(); };

        document.getElementById('pt-clear').onclick = () => {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            play8Bit(280, 0.06);
        };

        document.getElementById('pt-save').onclick = () => {
            const link = document.createElement('a');
            link.download = 'bambus_kunstwerk_1990.png';
            link.href = canvas.toDataURL('image/png');
            link.click();
            unlockEgg('paint', 'Meisterwerk in BambusPaint 90 gesichert! Ab ins Kunstmuseum Altdorf!');
        };

        function getPos(clientX, clientY) {
            const rect = canvas.getBoundingClientRect();
            return {
                x: (clientX - rect.left) * (canvas.width / rect.width),
                y: (clientY - rect.top) * (canvas.height / rect.height)
            };
        }

        function startDraw(cx, cy) {
            const pos = getPos(cx, cy);
            if (tool === 'stamp' && activeStamp) {
                ctx.font = '32px Arial';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(activeStamp, pos.x, pos.y);
                play8Bit(780, 0.04);
                return;
            }
            drawing = true;
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = tool === 'erase' ? brushSize * 2.2 : brushSize;
            ctx.strokeStyle = tool === 'erase' ? '#ffffff' : color;
            ctx.lineTo(pos.x + 0.1, pos.y + 0.1);
            ctx.stroke();
        }

        function moveDraw(cx, cy) {
            if (!drawing) return;
            const pos = getPos(cx, cy);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
        }

        canvas.addEventListener('mousedown', (e) => startDraw(e.clientX, e.clientY));
        window.addEventListener('mousemove', (e) => moveDraw(e.clientX, e.clientY));
        window.addEventListener('mouseup', () => { drawing = false; });

        canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (e.touches[0]) startDraw(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });
        canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (e.touches[0]) moveDraw(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });
        canvas.addEventListener('touchend', () => { drawing = false; });
    }

    /* ----------------------------------------------------------------------
       9. PAPIERKORB & BILDBETRACHTER (DEINE 6 FOTOS)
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
            document.getElementById('viewer-caption').innerText = `⚠️ Bild '${photo.file}' nicht gefunden – ist der GitHub-Upload schon committet?`;
        };
        img.src = photo.file;
        openWindow('w90-viewer-win');
        unlockEgg('trash', 'Geheime Beweisfotos im Papierkorb aufgespürt!');
    }

    /* ----------------------------------------------------------------------
       10. MS-DOS KONSOLE (INKL. GEHEIM-TESTBEFEHL 'prank')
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
                printDos('  PAINT90  EXE    Malprogramm installiert');
            } else if (cmd === 'xy') {
                printDos('=== AKTE POLIZIST XY ===');
                printDos('Status: Legendär. Letzte Sichtung: Hat den letzten Kaffee geholt und ist durch die Wand verschwunden. 👻');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt!');
            } else if (cmd === 'kaffee') {
                printDos('   ( (');
                printDos('    ) )');
                printDos(' ........');
                printDos(' |      |]  Füllstand: 12% (ALARMSTUFE ROT!)');
                printDos(' \\      /');
                printDos('  `----\'');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt!');
            } else if (cmd === 'kruemel') {
                printDos('🐹 WACHTMEISTER KRÜMEL MELDET SICH ZUM DIENST!');
                printDos('«Hab die Sonnenblumenkerne gezählt. Alles ruhig am Gotthard.»');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt!');
            } else if (cmd === 'lohn') {
                printDos('Berechne Lohnanpassung... Ergebnis: +0.00 CHF + 1x feuchter Händedruck.');
                unlockEgg('dos', 'MS-DOS Geheim-Befehl geknackt!');
            } else if (cmd === 'color') {
                out.classList.toggle('matrix-green');
                printDos('Hacker-Farbschema umgeschaltet!');
            } else if (cmd === 'bsod') {
                showBSOD();
            } else if (cmd === 'prank' || cmd === 'shutdown') {
                printDos('Starte 4-Minuten-Überraschung sofort...');
                setTimeout(() => triggerFourMinutePrank(), 400);
            } else if (cmd === 'cls') {
                out.innerHTML = '';
            } else {
                printDos(`Befehl '${raw}' nicht gefunden. Tippe <b>help</b>.`);
            }
            printDos('');
        }

        send.onclick = runCommand;
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') runCommand(); });
    }

    /* ----------------------------------------------------------------------
       11. LOHN-RECHNER 90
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
                if (b === 'C') { expr = ''; disp.innerText = '0'; }
                else if (b === '=') {
                    try {
                        if (/^[0-9+\-*/.() ]+$/.test(expr)) {
                            const res = Function('"use strict";return (' + expr + ')')();
                            expr = String(Math.round(res * 100) / 100);
                            disp.innerText = expr;
                        }
                    } catch (e) { disp.innerText = 'ERROR'; expr = ''; }
                } else { expr += b; disp.innerText = expr; }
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
            unlockEgg('calc', 'Lohn-Rechner 90 getestet: Exakt 0.00 CHF Plus!');
        };
        grid.appendChild(lohnBtn);
    }

    /* ----------------------------------------------------------------------
       12. RETRO-SPIELE (SNAKE, MINESWEEPER, BREAKOUT)
       ---------------------------------------------------------------------- */
    function closeRetroGame() {
        if (activeGameCleanup) { activeGameCleanup(); activeGameCleanup = null; }
        closeWindow('w90-game-win', 'tab-game');
        document.getElementById('w90-game-stage').innerHTML = '';
        openWindow('w90-main-win');
    }

    function launchRetroGame(type) {
        closeStartMenu();
        hideContextMenu();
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

    function startSnakeGame() {
        const hs = parseInt(localStorage.getItem('w90_snake_hs') || '0', 10);
        document.getElementById('w90-game-stage').innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-weight:bold;">
                <span>Punkte: <b id="snk-score">0</b></span>
                <span>Highscore: <b id="snk-hs">${hs}</b></span>
            </div>
            <canvas id="snk-canvas" class="w90-canvas" width="300" height="300"></canvas>
            <div class="w90-dpad">
                <div></div><button class="w90-btn" id="snk-up">▲</button><div></div>
                <button class="w90-btn" id="snk-left">◄</button><button class="w90-btn" id="snk-down">▼</button><button class="w90-btn" id="snk-right">►</button>
            </div>
            <div style="text-align:center; margin-top:10px;"><button class="w90-btn" id="snk-restart">🔄 Neu starten</button></div>
        `;

        const canvas = document.getElementById('snk-canvas');
        const ctx = canvas.getContext('2d');
        const grid = 20, count = 15;
        let snake = [{ x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
        let dir = { x: 1, y: 0 }, nextDir = { x: 1, y: 0 };
        let food = { x: 11, y: 7 }, score = 0, alive = true;

        function placeFood() {
            for (let t = 0; t < 100; t++) {
                const fx = Math.floor(Math.random() * count), fy = Math.floor(Math.random() * count);
                if (!snake.some(s => s.x === fx && s.y === fy)) { food = { x: fx, y: fy }; return; }
            }
        }
        function setDir(nx, ny) { if (!(nx === -dir.x && ny === -dir.y)) nextDir = { x: nx, y: ny }; }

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
            if (head.x < 0 || head.x >= count || head.y < 0 || head.y >= count || snake.some(s => s.x === head.x && s.y === head.y)) {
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
                if (score > prevHS) { localStorage.setItem('w90_snake_hs', score); document.getElementById('snk-hs').innerText = score; }
                placeFood();
            } else { snake.pop(); }
            draw();
        }, 125);

        draw();
        activeGameCleanup = () => { clearInterval(tick); window.removeEventListener('keydown', onKey); };
    }

    function startMinesweeperGame() {
        const SIZE = 9, MINES = 10;
        document.getElementById('w90-game-stage').innerHTML = `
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
        let firstClick = true, gameOver = false, flagMode = false, seconds = 0, timerId = null, revealedCount = 0;
        const colors = ['', '#0000ff', '#008000', '#ff0000', '#000080', '#800000', '#008080', '#000000', '#808080'];

        for (let r = 0; r < SIZE; r++) {
            board[r] = Array(SIZE).fill(0);
            revealed[r] = Array(SIZE).fill(false);
            flagged[r] = Array(SIZE).fill(false);
        }

        function plantMines(safeR, safeC) {
            let placed = 0;
            while (placed < MINES) {
                const r = Math.floor(Math.random() * SIZE), c = Math.floor(Math.random() * SIZE);
                if (board[r][c] === -1 || (r === safeR && c === safeC)) continue;
                board[r][c] = -1;
                placed++;
            }
            for (let r = 0; r < SIZE; r++) {
                for (let c = 0; c < SIZE; c++) {
                    if (board[r][c] === -1) continue;
                    let cnt = 0;
                    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
                        const nr = r + dr, nc = c + dc;
                        if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE && board[nr][nc] === -1) cnt++;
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
            if (r < 0 || r >= SIZE || c < 0 || c >= SIZE || revealed[r][c] || flagged[r][c] || gameOver) return;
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
                for (let rr = 0; rr < SIZE; rr++) for (let cc = 0; cc < SIZE; cc++) {
                    if (board[rr][cc] === -1 && !(rr === r && cc === c)) {
                        const el = document.getElementById(`ms-${rr}-${cc}`);
                        el.classList.add('open');
                        el.innerText = '💣';
                    }
                }
                return;
            }

            if (board[r][c] > 0) {
                cellEl.innerText = board[r][c];
                cellEl.style.color = colors[board[r][c]];
            } else {
                for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (dr !== 0 || dc !== 0) revealCell(r + dr, c + dc);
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

    function startBreakoutGame() {
        const hs = parseInt(localStorage.getItem('w90_break_hs') || '0', 10);
        document.getElementById('w90-game-stage').innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-weight:bold;">
                <span>Punkte: <b id="brk-score">0</b></span>
                <span>Leben: <b id="brk-lives">❤️❤️❤️</b></span>
                <span>Rekord: <b id="brk-hs">${hs}</b></span>
            </div>
            <canvas id="brk-canvas" class="w90-canvas" width="320" height="300"></canvas>
            <div style="text-align:center; margin-top:8px; font-size:11.5px; color:#333;">Steuerung: Maus / Finger ziehen oder ← / →</div>
            <div style="text-align:center; margin-top:8px;"><button class="w90-btn" id="brk-restart">🔄 Neu starten</button></div>
        `;

        const canvas = document.getElementById('brk-canvas');
        const ctx = canvas.getContext('2d');
        let rafId = null, running = true, score = 0, lives = 3;
        let paddle = { w: 72, h: 10, x: 124 };
        let ball = { x: 160, y: 240, vx: 3.1, vy: -3.2, r: 6 };
        let keys = { left: false, right: false };
        const rows = 5, cols = 7, rowColors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8'];
        let bricks = [];

        function initBricks() {
            bricks = [];
            for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
                bricks.push({ x: 12 + c * 43, y: 28 + r * 20, w: 38, h: 14, alive: true, color: rowColors[r] });
            }
        }
        initBricks();

        const movePaddle = (cx) => {
            const rect = canvas.getBoundingClientRect();
            const relX = (cx - rect.left) * (canvas.width / rect.width);
            paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, relX - paddle.w / 2));
        };
        canvas.addEventListener('mousemove', (e) => movePaddle(e.clientX));
        canvas.addEventListener('touchmove', (e) => { e.preventDefault(); if (e.touches[0]) movePaddle(e.touches[0].clientX); }, { passive: false });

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
                if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
                    b.alive = false;
                    remaining--;
                    ball.vy *= -1;
                    score += 15;
                    play8Bit(840, 0.05);
                    document.getElementById('brk-score').innerText = score;
                    const prevHS = parseInt(localStorage.getItem('w90_break_hs') || '0', 10);
                    if (score > prevHS) { localStorage.setItem('w90_break_hs', score); document.getElementById('brk-hs').innerText = score; }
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
                ball = { x: 160, y: 220, vx: 3.1, vy: -Math.min(5.5, Math.abs(ball.vy) + 0.5), r: 6 };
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
        activeGameCleanup = () => { running = false; if (rafId) cancelAnimationFrame(rafId); window.removeEventListener('keydown', onDown); window.removeEventListener('keyup', onUp); };
    }
})();
