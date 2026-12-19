/* ==========================================================================
   BAMBUS OS 90 – RETRO WARTUNGSFENSTER & ARCADE SUITE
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

    /* ----------------------------------------------------------------------
       1. RETRO 8-BIT CHIPTUNE SOUND ENGINE (OHNE EXTERNE DATEIEN)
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
       2. LOGIN-HOOK (ORIGINAL FLOW & FIREBASE TRACKING BLEIBEN 100% ERHALTEN)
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
       3. RETRO WINDOWS 1990 CSS & HTML INJEKTION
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
                    rgba(0, 0, 0, 0.13) 0px,
                    rgba(0, 0, 0, 0.13) 1px,
                    transparent 1px,
                    transparent 3px
                );
                pointer-events: none;
                z-index: 200090;
            }

            /* DESKTOP ICONS */
            .w90-icons-col {
                position: absolute;
                top: 14px;
                left: 14px;
                display: flex;
                flex-direction: column;
                gap: 14px;
                z-index: 2;
            }
            .w90-icon {
                width: 78px;
                display: flex;
                flex-direction: column;
                align-items: center;
                text-align: center;
                cursor: pointer;
                padding: 5px 4px;
                border: 1px dotted transparent;
                color: #fff;
                text-shadow: 1px 1px 0 #000;
                font-size: 11.5px;
                line-height: 1.2;
            }
            .w90-icon:hover, .w90-icon:active {
                background: rgba(0, 0, 128, 0.55);
                border-color: #ffff00;
            }
            .w90-icon-img {
                font-size: 30px;
                margin-bottom: 4px;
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
                max-height: calc(100vh - 54px);
                z-index: 10;
            }
            .w90-window.active-win { z-index: 20; }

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
                gap: 12px;
                padding: 3px 8px;
                border-bottom: 1px solid #808080;
                font-size: 12px;
                background: #c0c0c0;
            }
            .w90-menubar span { cursor: pointer; }
            .w90-menubar span:hover { background: #000080; color: #fff; }

            .w90-body {
                padding: 16px;
                overflow-y: auto;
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
                padding: 7px 14px;
                font-family: inherit;
                font-size: 12.5px;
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
                padding-top: 8px;
                padding-bottom: 6px;
            }
            .w90-btn:focus { outline: 1px dotted #000; outline-offset: -4px; }

            /* INSET PANEL & PROGRESS BAR */
            .w90-inset {
                background: #ffffff;
                border-top: 2px solid #808080;
                border-left: 2px solid #808080;
                border-right: 2px solid #ffffff;
                border-bottom: 2px solid #ffffff;
                padding: 12px;
            }
            .w90-progress-wrap {
                height: 20px;
                background: #fff;
                border-top: 2px solid #808080;
                border-left: 2px solid #808080;
                border-right: 2px solid #fff;
                border-bottom: 2px solid #fff;
                padding: 2px;
                margin: 10px 0 6px 0;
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

            /* WARTUNG HAUPTFENSTER LAYOUT */
            #w90-main-win {
                width: 540px;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -54%);
            }
            .w90-alert-row {
                display: flex;
                gap: 16px;
                align-items: flex-start;
                margin-bottom: 14px;
            }
            .w90-big-icon {
                font-size: 46px;
                line-height: 1;
                flex-shrink: 0;
            }
            .w90-maint-title {
                margin: 0 0 6px 0;
                font-size: 18px;
                font-weight: 900;
                color: #000080;
            }
            .w90-game-grid {
                display: grid;
                grid-template-columns: repeat(3, 1fr);
                gap: 8px;
                margin-top: 10px;
            }
            .w90-game-card {
                flex-direction: column;
                padding: 12px 6px;
                text-align: center;
                line-height: 1.25;
            }
            .w90-game-card .g-ico { font-size: 26px; margin-bottom: 2px; }
            .w90-game-card small { font-weight: normal; font-size: 10.5px; color: #333; }

            .w90-statusbar {
                display: flex;
                gap: 4px;
                padding: 3px 4px;
                background: #c0c0c0;
                border-top: 1px solid #808080;
                font-size: 11px;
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

            /* GAME & NOTEPAD FENSTER */
            #w90-game-win {
                width: 400px;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -53%);
                display: none;
            }
            #w90-notepad-win {
                width: 420px;
                top: 45%;
                left: 52%;
                transform: translate(-50%, -50%);
                display: none;
            }

            /* MINESWEEPER SPEZIAL-STYLES */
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
                gap: 0;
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
                box-sizing: border-box;
            }
            .ms-cell.open {
                border: 1px solid #808080;
                background: #bdbdbd;
                cursor: default;
            }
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
                gap: 6px;
                overflow: hidden;
            }
            .w90-start-btn {
                padding: 3px 10px;
                height: 28px;
                font-weight: 900;
                font-size: 13px;
            }
            .w90-task-tab {
                height: 26px;
                padding: 0 10px;
                font-size: 12px;
                max-width: 170px;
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
            .w90-tray-btn {
                cursor: pointer;
                font-size: 14px;
            }

            #w90-startmenu {
                position: fixed;
                bottom: 36px;
                left: 4px;
                width: 240px;
                background: #c0c0c0;
                border-top: 2px solid #fff;
                border-left: 2px solid #fff;
                border-right: 2px solid #404040;
                border-bottom: 2px solid #404040;
                box-shadow: 4px 4px 0 rgba(0,0,0,0.4);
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
            }
            .w90-start-items {
                flex: 1;
                padding: 4px 2px;
            }
            .w90-start-item {
                padding: 7px 10px;
                display: flex;
                align-items: center;
                gap: 8px;
                cursor: pointer;
                font-size: 12.5px;
                font-weight: bold;
            }
            .w90-start-item:hover {
                background: #000080;
                color: #ffffff;
            }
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
            #w90-bsod .bsod-box {
                max-width: 640px;
                line-height: 1.65;
                font-size: 15px;
            }
            .bsod-badge {
                background: #aaaaaa;
                color: #0000aa;
                font-weight: bold;
                padding: 2px 10px;
                display: inline-block;
                margin-bottom: 18px;
            }

            @media (max-width: 640px) {
                .w90-icons-col { display: none; }
                .w90-game-grid { grid-template-columns: 1fr; }
                .w90-game-card { flex-direction: row; justify-content: flex-start; text-align: left; padding: 9px 12px; }
                .w90-alert-row { flex-direction: column; align-items: center; text-align: center; gap: 8px; }
                .w90-task-tab { display: none; }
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
                <div class="w90-icons-col">
                    <div class="w90-icon" id="ico-maint">
                        <div class="w90-icon-img">⚠️</div>
                        <div>Wartung.exe</div>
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
                    <div class="w90-icon" id="ico-note">
                        <div class="w90-icon-img">📄</div>
                        <div>Liesmich.txt</div>
                    </div>
                    <div class="w90-icon" id="ico-trash">
                        <div class="w90-icon-img">🗑️</div>
                        <div>Papierkorb</div>
                    </div>
                </div>

                <!-- HAUPT-WARTUNGSFENSTER -->
                <div class="w90-window active-win" id="w90-main-win">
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

                        <div style="margin-top:14px; font-weight:bold; font-size:12.5px;">
                            🕹️ Wähle ein Retro-Spiel, um die Wartezeit zu überbrücken:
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
                    </div>
                    <div class="w90-statusbar">
                        <div class="w90-status-cell">Benutzer: <b id="w90-status-user">---</b></div>
                        <div class="w90-status-cell">640 KB RAM frei</div>
                        <div class="w90-status-cell">BAMBUS-OS v1.90</div>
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
                        <div class="w90-inset" style="font-family:'Courier New',monospace; font-size:12.5px; line-height:1.55; max-height:240px; overflow-y:auto;">
                            === BAMBUS NEWS WARTUNGS-PROTOKOLL ===<br><br>
                            Datum: Vorübergehend offline<br>
                            Grund: Kurze Pause & System-Upgrade<br><br>
                            - Artikel-Archiv: Sicher im Tresor<br>
                            - Polizist XY: Weiterhin unauffindbar<br>
                            - Sofortmassnahmen: Geplant für 2030<br><br>
                            Tipp: Knack den Highscore in Snake '90 oder räum das Minenfeld in Minesweeper ab. Wir sind bald zurück! 🎋
                        </div>
                        <div style="text-align:right; margin-top:8px;">
                            <button class="w90-btn" id="btn-ok-note">OK</button>
                        </div>
                    </div>
                </div>

                <!-- STARTMENÜ -->
                <div id="w90-startmenu">
                    <div class="w90-start-stripe">BAMBUS 90</div>
                    <div class="w90-start-items">
                        <div class="w90-start-item" id="sm-maint">⚠️ Wartungs-Meldung</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-snake">🐍 Bambus Snake '90</div>
                        <div class="w90-start-item" id="sm-mine">💣 Rapport-Sweeper</div>
                        <div class="w90-start-item" id="sm-break">🧱 Bambus Breakout</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-note">📄 Liesmich.txt</div>
                        <div class="w90-start-item" id="sm-bsod">💥 System abstürzen</div>
                        <div class="w90-start-sep"></div>
                        <div class="w90-start-item" id="sm-logout">🚪 Abmelden / Neustart</div>
                    </div>
                </div>

                <!-- TASKLEISTE -->
                <div id="w90-taskbar">
                    <div class="w90-task-left">
                        <button class="w90-btn w90-start-btn" id="w90-start-btn">🪟 Start</button>
                        <button class="w90-btn w90-task-tab pressed" id="tab-maint">⚠️ Systemwartung.exe</button>
                        <button class="w90-btn w90-task-tab" id="tab-game" style="display:none;">🕹️ Spiel</button>
                    </div>
                    <div class="w90-tray">
                        <span class="w90-tray-btn" id="w90-crt-toggle" title="CRT-Röhrenmonitor Effekt umschalten">📺</span>
                        <span class="w90-tray-btn" id="w90-snd-toggle" title="8-Bit Sound An/Aus">🔊</span>
                        <span id="w90-clock">12:00</span>
                    </div>
                </div>
            </div>

            <!-- BLUESCREEN EASTER EGG -->
            <div id="w90-bsod">
                <div class="bsod-box">
                    <div style="text-align:center;"><span class="bsod-badge">BAMBUS-OS 90</span></div>
                    Der schwere Ausnahmefehler <b>0E</b> ist an Adresse <b>0028:C0011E36</b> in der VXD-Datei <b>KAFFEEMASCHINE(01)</b> aufgetreten.<br><br>
                    Die Wartungsarbeiten können nicht einfach mit dem X weggeklickt werden!<br><br>
                    * Drücke eine beliebige Taste oder tippe auf den Bildschirm, um zur Retro-Spielhalle zurückzukehren.<br>
                    * Oder trink zuerst einen starken Kaffee im Pausenraum.<br><br>
                    <div style="text-align:center; margin-top:20px;">Weiter mit beliebiger Taste oder Klick _</div>
                </div>
            </div>
        `;
        document.body.appendChild(root);
        bindRetroEvents();
    }

    /* ----------------------------------------------------------------------
       4. BOOT-SEQUENZ & DESKTOP-STEUERUNG
       ---------------------------------------------------------------------- */
    function startRetroMaintenanceSequence() {
        injectRetroStyles();
        buildRetroDOM();

        // Original Login-Overlay ausblenden, Body bleibt gesperrt!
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
            }, idx * 210);
        });

        setTimeout(() => {
            document.getElementById('w90-boot').style.display = 'none';
            document.getElementById('w90-desktop').style.display = 'flex';
            playBootChime();
            startStatusTicker();
            startRetroClock();
        }, lines.length * 210 + 380);
    }

    function startStatusTicker() {
        const msgs = [
            'Entstaube Akte X im Kellergewölbe...',
            'Poliere Kaffeemaschine im Pausenraum...',
            'Suche nach dem legendären Polizisten XY...',
            'Lade Sofortmassnahmen für das Jahr 2030...',
            'Füttere Wachtmeister Krümel (Hamster)...',
            'Defragmentiere Flurfunk-Festplatte (99%)...'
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
        document.querySelectorAll('.w90-window').forEach(w => w.classList.remove('active-win'));
        const el = document.getElementById(winId);
        if (el) el.classList.add('active-win');
    }

    function closeStartMenu() {
        const sm = document.getElementById('w90-startmenu');
        if (sm) sm.classList.remove('open');
    }

    function showBSOD() {
        closeStartMenu();
        play8Bit(140, 0.25, 'sawtooth', 0.06);
        document.getElementById('w90-bsod').style.display = 'flex';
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

        // Game & Fenster Launcher
        const openMaint = () => {
            closeStartMenu();
            const w = document.getElementById('w90-main-win');
            w.style.display = 'flex';
            bringToFront('w90-main-win');
            play8Bit(480, 0.04);
        };
        const openNote = () => {
            closeStartMenu();
            const w = document.getElementById('w90-notepad-win');
            w.style.display = 'flex';
            bringToFront('w90-notepad-win');
            play8Bit(560, 0.04);
        };

        document.getElementById('ico-maint').onclick = openMaint;
        document.getElementById('tab-maint').onclick = openMaint;
        document.getElementById('sm-maint').onclick = openMaint;

        document.getElementById('ico-note').onclick = openNote;
        document.getElementById('sm-note').onclick = openNote;
        document.getElementById('menu-hilfe').onclick = openNote;
        document.getElementById('btn-close-note').onclick = () => document.getElementById('w90-notepad-win').style.display = 'none';
        document.getElementById('btn-ok-note').onclick = () => document.getElementById('w90-notepad-win').style.display = 'none';

        document.getElementById('ico-trash').onclick = () => {
            play8Bit(220, 0.08);
            alert('🗑️ PAPIERKORB (2 Dateien):\n\n• Lohnerhoehung_2026.exe (0 KB)\n• Alte_Rapporte_1994.doc (Unlesbar)');
        };

        document.getElementById('btn-min-maint').onclick = () => {
            document.getElementById('w90-main-win').style.display = 'none';
            play8Bit(320, 0.04);
        };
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
        document.getElementById('tab-game').onclick = () => {
            const gw = document.getElementById('w90-game-win');
            gw.style.display = 'flex';
            bringToFront('w90-game-win');
        };

        // Fenster auf Desktop ziehbar machen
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

    function closeRetroGame() {
        if (activeGameCleanup) { activeGameCleanup(); activeGameCleanup = null; }
        document.getElementById('w90-game-win').style.display = 'none';
        document.getElementById('w90-game-stage').innerHTML = '';
        document.getElementById('tab-game').style.display = 'none';
        document.getElementById('w90-main-win').style.display = 'flex';
        bringToFront('w90-main-win');
        play8Bit(340, 0.05);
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
            tab.innerText = '🐍 Snake \'90';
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
       5. RETRO SPIEL 1: BAMBUS SNAKE '90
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
                if (!snake.some(s => s.x === fx && s.y === fy)) {
                    food = { x: fx, y: fy };
                    return;
                }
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
            // Klassischer grüner 90er LCD-Look
            ctx.fillStyle = '#9bbc0f';
            ctx.fillRect(0, 0, 300, 300);

            // Dezentes Raster
            ctx.strokeStyle = 'rgba(15, 56, 15, 0.12)';
            for (let i = 0; i <= count; i++) {
                ctx.beginPath(); ctx.moveTo(i * grid, 0); ctx.lineTo(i * grid, 300); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i * grid); ctx.lineTo(300, i * grid); ctx.stroke();
            }

            // Essen
            ctx.fillStyle = '#0f380f';
            ctx.fillRect(food.x * grid + 4, food.y * grid + 4, grid - 8, grid - 8);
            ctx.fillStyle = '#b91c1c';
            ctx.fillRect(food.x * grid + 6, food.y * grid + 6, grid - 12, grid - 12);

            // Schlange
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
        activeGameCleanup = () => {
            clearInterval(tick);
            window.removeEventListener('keydown', onKey);
        };
    }

    /* ----------------------------------------------------------------------
       6. RETRO SPIEL 2: RAPPORT-SWEEPER (ORIGINAL WIN 90 MINESWEEPER)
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
            const left = Math.max(0, MINES - flags);
            document.getElementById('ms-mines').innerText = String(left).padStart(3, '0');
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
                // Alle Minen zeigen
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
                btn.oncontextmenu = (e) => {
                    e.preventDefault();
                    toggleFlag(r, c);
                };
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
       7. RETRO SPIEL 3: BAMBUS BREAKOUT '91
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

            if (ball.x - ball.r < 0 || ball.x + ball.r > canvas.width) {
                ball.vx *= -1;
                play8Bit(420, 0.03);
            }
            if (ball.y - ball.r < 0) {
                ball.vy *= -1;
                play8Bit(420, 0.03);
            }

            // Paddle-Kollision
            if (ball.vy > 0 && ball.y + ball.r >= 274 && ball.y - ball.r <= 284 &&
                ball.x >= paddle.x && ball.x <= paddle.x + paddle.w) {
                const offset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
                ball.vx = offset * 4.5;
                ball.vy = -Math.abs(ball.vy);
                play8Bit(600, 0.05);
            }

            // Ziegel-Kollision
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

            // Ball verloren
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

            // Paddle & Ball zeichnen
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
