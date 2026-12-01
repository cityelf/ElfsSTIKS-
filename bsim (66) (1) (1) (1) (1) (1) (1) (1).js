<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>S-T-I-K-S // Боевой модуль и Симулятор (bsim v2.4)</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0b0d0c; color: #d6e5db; font-family: monospace; font-size: 12px; line-height: 1.35; padding: 8px; max-width: 540px; margin: 0 auto; }
  .box { background: #111613; border: 1px solid #6e2626; border-radius: 6px; padding: 8px; margin-bottom: 8px; }
  .hdr { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #5c2828; padding-bottom: 6px; margin-bottom: 8px; gap: 6px; }
  .hdr b { color: #ff9e9e; font-size: 12px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; margin-bottom: 6px; }
  label { display: block; font-size: 10px; color: #a87f7f; margin-bottom: 2px; }
  select, input { width: 100%; background: #080a09; color: #e6f2ea; border: 1px solid #4a1c1c; border-radius: 4px; padding: 5px; font-family: monospace; font-size: 11px; }
  select:disabled { opacity: 0.65; color: #9ab0a2; }
  .btn { background: #1b221e; color: #d6e5db; border: 1px solid #6e2626; border-radius: 4px; padding: 6px 8px; font-family: monospace; font-size: 11px; cursor: pointer; text-align: center; user-select: none; }
  .btn:active { transform: scale(0.98); }
  .btn:disabled { opacity: 0.45; cursor: not-allowed; }
  .btn-primary { background: #3b1515; border-color: #8f2d2d; color: #f5d6d6; font-weight: bold; }
  .btn-mana { background: #14263b; border-color: #2d6a8f; color: #b8dcff; font-weight: bold; }
  .btn-ok { background: #153322; border-color: #2e7d4f; color: #b6f5cf; font-weight: bold; }
  .btn-dar { background: #221633; border-color: #6b3fa0; color: #e2caff; font-weight: bold; text-align: left; }
  .btn-sm { padding: 3px 6px; font-size: 10px; width: auto; }
  .chip-list { display: flex; flex-direction: column; gap: 4px; margin: 6px 0; }
  .chip-row { display: flex; justify-content: space-between; align-items: center; background: #0b0e0c; border: 1px solid #3d1c1c; border-radius: 4px; padding: 4px 6px; font-size: 11px; gap: 6px; }
  .passive-badge { background: #1a1810; border: 1px solid #8c7326; color: #f2dc88; border-radius: 4px; padding: 5px 7px; font-size: 10px; display: flex; justify-content: space-between; align-items: center; transition: all 0.25s; }
  .passive-badge.flash { background: #4a3c12; border-color: #ffd54f; box-shadow: 0 0 10px #ffd54f; color: #fff; }
  .passive-badge.empty { opacity: 0.45; border-color: #4a422b; color: #8c8265; }
  #combat-stage { position: relative; width: 100%; height: 240px; border: 1px solid #8f2d2d; border-radius: 6px; overflow: hidden; background: #090b0a; margin-bottom: 8px; }
  #stage-bg-svg { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1; }
  .dist-pill { position: absolute; top: 5px; left: 50%; transform: translateX(-50%); z-index: 4; background: rgba(10,12,11,0.9); border: 1px solid #6e2626; color: #e6c86e; padding: 2px 8px; border-radius: 10px; font-size: 10px; white-space: nowrap; }
  .col-fighters { position: absolute; top: 26px; bottom: 6px; z-index: 2; display: flex; flex-direction: column; justify-content: center; gap: 4px; pointer-events: none; }
  .enemy-lane { position: relative; height: 31px; width: 100%; }
  .enemy-lane .mini-unit { position: absolute; transition: right 0.55s ease, transform 0.25s ease, opacity 0.35s ease; }
  .mini-unit { position: relative; display: flex; align-items: center; gap: 4px; background: rgba(10,13,12,0.88); border: 1px solid #5c2828; border-radius: 4px; padding: 2px 4px; transition: transform 0.25s ease, box-shadow 0.25s ease; }
  .mini-unit.ally { border-color: #2e7d4f; }
  .mini-unit.enemy { flex-direction: row-reverse; }
  .mini-unit.dead { opacity: 0.32; filter: grayscale(1); border-color: #333; }
  .mini-unit.active-turn { transform: scale(1.08); box-shadow: 0 0 8px #ff9e9e; border-color: #ff9e9e; z-index: 4; }
  .mini-unit.stun { border-color: #facc15; box-shadow: 0 0 6px #facc15; }
  .mini-unit.debuff { border-color: #38bdf8; box-shadow: 0 0 6px #38bdf8; }
  .stun-tag { position: absolute; top: -9px; left: 50%; transform: translateX(-50%); background: #3b2f08; border: 1px solid #facc15; color: #ffe66d; font-size: 8px; font-weight: bold; padding: 0 4px; border-radius: 3px; white-space: nowrap; z-index: 6; }
  .debuff-tag { position: absolute; top: -9px; left: 50%; transform: translateX(-50%); background: #0c2a3d; border: 1px solid #38bdf8; color: #bae6fd; font-size: 8px; font-weight: bold; padding: 0 4px; border-radius: 3px; white-space: nowrap; z-index: 6; }
  .dist-mini { font-size: 8px; color: #e6c86e; margin-left: 2px; }
  .mini-pic { width: 22px; height: 25px; border-radius: 3px; overflow: hidden; flex: 0 0 auto; background: #140e0e; }
  .mini-pic img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .mini-meta { display: flex; flex-direction: column; min-width: 0; }
  .mini-lbl { font-size: 9px; color: #eef7f1; max-width: 74px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .mini-bar { width: 56px; height: 3px; background: #241212; border-radius: 2px; overflow: hidden; margin-top: 2px; }
  .mini-fill { height: 100%; background: #e53935; transition: width 0.25s ease; }
  .mini-fill.ally { background: #4caf50; }
  .float-layer { position: absolute; inset: 0; z-index: 5; pointer-events: none; }
  .float-pop { position: absolute; font-weight: bold; font-size: 10px; text-shadow: 0 1px 2px #000, 0 0 4px #000; animation: popBack 1.5s ease-out forwards; white-space: nowrap; padding: 1px 4px; border-radius: 3px; }
  .float-dmg { color: #ffffff; background: rgba(0,0,0,0.65); }
  .float-crit { color: #ff3b3b; font-size: 11px; background: rgba(35,5,5,0.85); border: 1px solid #8f2d2d; }
  .float-sfx { color: #ffd54f; font-style: italic; }
  .float-skill { color: #9be6ff; background: rgba(12,22,34,0.9); border: 1px solid #3b7ea1; }
  .skill-banner { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 78%; background: rgba(18, 12, 28, 0.94); border: 2px solid #a855f7; box-shadow: 0 0 18px rgba(168, 85, 247, 0.75); border-radius: 8px; padding: 10px; text-align: center; z-index: 8; animation: bannerPop 1.6s ease-out forwards; }
  .skill-banner-ico { font-size: 28px; line-height: 1.1; margin-bottom: 4px; }
  .skill-banner-title { font-size: 13px; font-weight: bold; color: #f3e8ff; text-transform: uppercase; letter-spacing: 0.5px; }
  .skill-banner-sub { font-size: 10px; color: #d8b4fe; margin-top: 3px; font-style: italic; }
  @keyframes bannerPop { 0% { opacity: 0; transform: translate(-50%, -50%) scale(0.7); } 15% { opacity: 1; transform: translate(-50%, -50%) scale(1.04); } 82% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -55%) scale(0.95); } }
  @keyframes popBack { 0% { opacity: 0; transform: translateY(4px) scale(0.9); } 15% { opacity: 1; transform: translateY(0) scale(1.05); } 82% { opacity: 1; transform: translateY(-14px) scale(1); } 100% { opacity: 0; transform: translateY(-22px) scale(0.95); } }
  .stat-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; background: #140e0e; border: 1px solid #4a1c1c; padding: 5px; border-radius: 4px; margin-bottom: 6px; font-size: 10px; }
  .xp-strip { background: #101614; border: 1px solid #2e523f; color: #9be6b8; padding: 4px 6px; border-radius: 4px; margin-bottom: 8px; font-size: 10px; display: flex; flex-wrap: wrap; gap: 6px; justify-content: space-between; }
  .abilities-grid { display: flex; flex-direction: column; gap: 5px; margin-bottom: 8px; }
  .feed { background: #080908; border: 1px solid #3d1c1c; border-radius: 4px; padding: 6px; height: 145px; overflow-y: auto; font-size: 11px; line-height: 1.4; }
  .feed-line { padding: 2px 0; border-bottom: 1px dashed #1f1212; }
  .authors-footer { margin-top: 10px; padding-top: 8px; border-top: 1px solid #6e2626; text-align: center; font-size: 11px; color: #d68a8a; line-height: 1.45; }
  .authors-portraits { display: flex; justify-content: center; gap: 12px; margin-bottom: 6px; }
  .author-card { width: 58px; height: 70px; border: 1px solid #6e2626; border-radius: 6px; overflow: hidden; background: #140e0e; }
  .author-card svg { width: 100%; height: 100%; display: block; }
  .hidden { display: none !important; }
</style>
</head>

<body>

<div class="box" style="padding:6px 8px;">
  <div class="hdr" style="margin-bottom:0;border-bottom:none;padding-bottom:0;">
    <b>⚔️ S-T-I-K-S // BSIM v2.4</b>
    <div style="display:flex;gap:4px;">
      <button id="btn-bgm" class="btn btn-sm" onclick="BSIM_AUDIO.toggleBgm()">🎵 1/23: ВЫКЛ</button>
      <button class="btn btn-sm" onclick="BSIM_AUDIO.nextTrack(true)" title="Следующий трек">⏭️</button>
      <button id="btn-mode-toggle" class="btn btn-sm hidden" onclick="BSIM_UI.showSetup()">⚙️ Конструктор</button>
    </div>
  </div>
</div>

<!-- ЭКРАН 1: КОНСТРУКТОР ПОДГОТОВКИ БОЯ -->
<div id="screen-setup">
  <div class="box">
    <div style="color:#ff9e9e;font-weight:bold;margin-bottom:6px;">1. БОЕЦ, РЕЖИМ ЯДРА И СНАРЯЖЕНИЕ</div>
    <div class="grid-3">
      <div>
        <label>Режим боя</label>
        <select id="sim-mode">
          <option value="sandbox" selected>🧪 Песочница (1M HP)</option>
          <option value="game">⚔️ Реальный бой (Ядро)</option>
        </select>
      </div>
      <div>
        <label>Локация (SVG)</label>
        <select id="sim-loc">
          <option value="city">🏙️ Город</option>
          <option value="ruins">🏚️ Развалины</option>
          <option value="park">🌳 Парк</option>
        </select>
      </div>
      <div>
        <label>Архетип / Форма</label>
        <select id="sim-arch" onchange="BSIM_UI.syncSexByArch()"></select>
      </div>
    </div>
    <div class="grid-3">
      <div>
        <label>Пол / Уровень</label>
        <div style="display:flex;gap:3px;">
          <select id="sim-sex" style="flex:1;">
            <option value="m">М</option>
            <option value="f">Ж</option>
          </select>
          <input id="sim-lvl" type="number" min="0" max="60" value="15" style="flex:1;">
        </div>
      </div>
      <div>
        <label>Оружие (Ранг 1–4)</label>
        <select id="sim-weap">
          <option value="none">Без оружия (кулаки/когти)</option>
          <option value="melee_1">Холодное Р1 (Нож)</option>
          <option value="melee_3">Холодное Р3 (Мачете)</option>
          <option value="gun_1">Огнестрел Р1 (Обрез 12к)</option>
          <option value="gun_2" selected>Огнестрел Р2 (АК-74)</option>
          <option value="gun_3">Огнестрел Р3 (ВСС Винторез)</option>
          <option value="gun_4">Огнестрел Р4 (Гаусс-М1)</option>
        </select>
      </div>
      <div>
        <label>Броня (Класс 0–4)</label>
        <select id="sim-armor">
          <option value="0">Без брони (0)</option>
          <option value="1">Класс 1 (Защита 5)</option>
          <option value="2" selected>Класс 2 (Защита 15)</option>
          <option value="3">Класс 3 (Защита 30)</option>
          <option value="4">Класс 4 (Защита 75)</option>
        </select>
      </div>
    </div>
  </div>

  <div class="box">
    <div style="color:#d6b8ff;font-weight:bold;margin-bottom:6px;">2. ВЫУЧЕННЫЕ ДАРЫ УЛЬЯ И ВЕТКИ</div>
    <div class="grid-3">
      <div>
        <label>Дар (16)</label>
        <select id="sim-dar" onchange="BSIM_UI.syncBranches()"></select>
      </div>
      <div>
        <label>База / Ветка</label>
        <select id="sim-branch"></select>
      </div>
      <div>
        <label>Ур. Дара (1–30)</label>
        <div style="display:flex;gap:3px;">
          <input id="sim-darlvl" type="number" min="1" max="30" value="15" style="flex:1;">
          <button class="btn btn-primary btn-sm" onclick="BSIM_UI.addLearnedGift()">+ Взять</button>
        </div>
      </div>
    </div>
    <div id="learned-list" class="chip-list"></div>
  </div>

  <div class="box">
    <div style="color:#ff9e9e;font-weight:bold;margin-bottom:6px;">3. СБОРНЫЙ ОТРЯД ВРАГОВ (ДО 6 В ОДНОЙ СХВАТКЕ)</div>
    <div style="display:flex;gap:5px;margin-bottom:6px;">
      <select id="sim-erank" style="flex:2;"></select>
      <button class="btn btn-primary btn-sm" onclick="BSIM_UI.addEnemyToRoster()">+ Добавить врага</button>
    </div>
    <div id="enemy-roster-list" class="chip-list"></div>
    <button class="btn btn-ok" style="width:100%;padding:9px;font-size:12px;margin-top:6px;" onclick="BSIM_UI.enterBattle()">⚔️ НАЧАТЬ БОЙ</button>
  </div>
</div>

<!-- ЭКРАН 2: БОЕВАЯ СЦЕНА И КНОПКИ СПОСОБНОСТЕЙ -->
<div id="screen-battle" class="hidden">
  <div id="combat-stage">
    <svg id="stage-bg-svg" viewBox="0 0 400 240" preserveAspectRatio="none"></svg>
    <div id="stage-dist" class="dist-pill">Раунд 1</div>
    <div id="col-allies" class="col-fighters" style="left:4%;"></div>
    <div id="col-enemies" class="col-fighters" style="right:2%;"></div>
    <div id="stage-floats" class="float-layer"></div>
  </div>

  <div class="box">
    <div id="sim-bars" class="stat-strip"></div>
    <div id="sim-xp-strip" class="xp-strip"></div>
    <div style="display:flex;gap:6px;margin-bottom:8px;">
      <button id="btn-act-atk" class="btn btn-primary" style="flex:2;" onclick="BSIM_UI.actAttack()">🎲 Атака (2d6)</button>
      <button id="btn-refill-mana" class="btn btn-mana" style="flex:1;" onclick="BSIM_UI.refillMana()">🔮 Мана 100%</button>
    </div>
    <div id="battle-abilities" class="abilities-grid"></div>
    <div id="sim-feed" class="feed"></div>
  </div>
</div>

<!-- БЛОК АВТОРОВ ПРОЕКТА (С ДВУМЯ ВЕКТОРНЫМИ ПОРТРЕТАМИ ИЗ ЯДРА) -->
<div id="authors-footer" class="authors-footer">
  <div class="authors-portraits">
    <div class="author-card" title="Автор №1">
      <svg viewBox="0 0 360 440" xmlns="http://w3.org">
        <rect width="360" height="440" fill="#111613"/>
        <path d="M70 440 C75 330, 285 330, 290 440 Z" fill="#121417" stroke="#2d3748" stroke-width="4"/>
        <path d="M125 350 Q180 410 235 350" fill="none" stroke="#38bdf8" stroke-width="4"/>
        <path d="M145 375 Q180 425 215 375" fill="none" stroke="#0284c7" stroke-width="3"/>
        <rect x="166" y="388" width="12" height="22" rx="3" fill="none" stroke="#94a3b8" stroke-width="3"/>
        <rect x="182" y="388" width="12" height="22" rx="3" fill="none" stroke="#94a3b8" stroke-width="3"/>
        <line x1="178" y1="396" x2="182" y2="396" stroke="#94a3b8" stroke-width="3"/>
        <rect x="152" y="265" width="56" height="65" rx="16" fill="#e5b89b"/>
        <ellipse cx="180" cy="195" rx="74" ry="92" fill="#f1c6ab"/>
        <path d="M106 175 C106 95, 254 95, 254 175 C242 135, 118 135, 106 175 Z" fill="#d6b46c"/>
        <path d="M115 130 L145 102 L180 112 L215 102 L245 130" fill="#e2c37d"/>
        <rect x="116" y="172" width="54" height="32" rx="8" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
        <rect x="190" y="172" width="54" height="32" rx="8" fill="#0f172a" stroke="#64748b" stroke-width="4"/>
        <line x1="170" y1="180" x2="190" y2="180" stroke="#94a3b8" stroke-width="3"/>
        <line x1="170" y1="188" x2="190" y2="188" stroke="#94a3b8" stroke-width="3"/>
        <path d="M254 175 Q272 195 262 232 L222 246" fill="none" stroke="#475569" stroke-width="6" stroke-linecap="round"/>
        <circle cx="220" cy="246" r="6" fill="#38bdf8"/>
        <path d="M158 244 Q180 256 202 244" fill="none" stroke="#8c5843" stroke-width="4" stroke-linecap="round"/>
      </svg>
    </div>
    <div class="author-card" title="Автор №2">
      <svg viewBox="0 0 360 440" xmlns="http://w3.org">
        <rect width="360" height="440" fill="#111613"/>
        <path d="M245 225 C285 245, 295 315, 275 365 C262 340, 255 290, 240 265 Z" fill="#5c3a21"/>
        <path d="M68 440 C75 318, 285 318, 292 440 Z" fill="#f1f5f9" stroke="#94a3b8" stroke-width="4"/>
        <path d="M145 325 L180 390 L215 325" fill="none" stroke="#cbd5e1" stroke-width="5"/>
        <rect x="218" y="378" width="54" height="62" rx="6" fill="#e2e8f0" stroke="#94a3b8" stroke-width="3"/>
        <rect x="230" y="344" width="30" height="44" rx="4" fill="#d99b82" stroke="#8c533e" stroke-width="3"/>
        <line x1="230" y1="344" x2="260" y2="344" stroke="#f3c6b4" stroke-width="4"/>
        <path d="M95 405 Q180 385 265 405" fill="none" stroke="#cbd5e1" stroke-width="14" stroke-linecap="round"/>
        <ellipse cx="180" cy="195" rx="68" ry="86" fill="#f5d0ba"/>
        <path d="M110 185 C108 102, 252 102, 250 185 C235 130, 125 130, 110 185 Z" fill="#5c3a21"/>
        <path d="M114 175 Q102 225 118 268" fill="none" stroke="#5c3a21" stroke-width="11" stroke-linecap="round"/>
        <path d="M246 175 Q258 225 242 268" fill="none" stroke="#5c3a21" stroke-width="11" stroke-linecap="round"/>
        <circle cx="154" cy="190" r="6" fill="#3b2f2f"/>
        <circle cx="206" cy="190" r="6" fill="#3b2f2f"/>
        <path d="M164 238 Q173 232 180 237 Q187 232 196 238 Q180 250 164 238 Z" fill="#d97777"/>
      </svg>
    </div>
  </div>
  <div>Авторы проекта — семейство эльфов</div>
  <div style="font-size:10px;color:#b87474;">по мотивам произведений Артема Каменистого</div>
</div>

<script>
window.BSIM_AUDIO = {
  ctx: null,
  bgmOn: false,
  bgmTimer: null,
  stepIdx: 0,
  trackIdx: 0,

  TRACKS: [
    // 1. Пас-дам-бас
    { name: 'Пас-дам-бас', ms: 195, notes: [
      { f: 110.0, d: 0.16, t: 'triangle', v: 0.045 }, { f: 130.8, d: 0.16, t: 'triangle', v: 0.045 }, { f: 98.0, d: 0.24, t: 'triangle', v: 0.055 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 146.8, d: 0.13, t: 'triangle', v: 0.045 }, { f: 164.8, d: 0.13, t: 'triangle', v: 0.045 }, { f: 130.8, d: 0.22, t: 'triangle', v: 0.055 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 164.8, d: 0.10, t: 'triangle', v: 0.045 }, { f: 174.6, d: 0.10, t: 'triangle', v: 0.045 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.045 }, { f: 164.8, d: 0.11, t: 'triangle', v: 0.045 },
      { f: 146.8, d: 0.11, t: 'triangle', v: 0.045 }, { f: 110.0, d: 0.24, t: 'triangle', v: 0.055 }, { f: 0, d: 0.12, t: 'sine', v: 0 },
      { f: 329.6, d: 0.09, t: 'sine', v: 0.032 }, { f: 392.0, d: 0.09, t: 'sine', v: 0.032 }, { f: 440.0, d: 0.16, t: 'sine', v: 0.036 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 293.7, d: 0.09, t: 'sine', v: 0.032 }, { f: 349.2, d: 0.09, t: 'sine', v: 0.032 }, { f: 392.0, d: 0.18, t: 'sine', v: 0.036 }, { f: 0, d: 0.16, t: 'sine', v: 0 }
    ]},
    // 2. Пульс Улья
    { name: 'Пульс Улья', ms: 215, notes: [
      { f: 82.4, d: 0.18, t: 'sawtooth', v: 0.030 }, { f: 82.4, d: 0.12, t: 'sawtooth', v: 0.025 }, { f: 98.0, d: 0.18, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.22, t: 'triangle', v: 0.045 },
      { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 82.4, d: 0.18, t: 'sawtooth', v: 0.030 }, { f: 123.5, d: 0.16, t: 'triangle', v: 0.040 }, { f: 116.5, d: 0.24, t: 'triangle', v: 0.048 },
      { f: 0, d: 0.12, t: 'sine', v: 0 }, { f: 220.0, d: 0.12, t: 'sine', v: 0.030 }, { f: 246.9, d: 0.12, t: 'sine', v: 0.030 }, { f: 261.6, d: 0.20, t: 'sine', v: 0.034 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 3. Боевой ритм
    { name: 'Боевой ритм', ms: 175, notes: [
      { f: 130.8, d: 0.14, t: 'triangle', v: 0.048 }, { f: 130.8, d: 0.10, t: 'triangle', v: 0.040 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.050 }, { f: 174.6, d: 0.14, t: 'triangle', v: 0.045 },
      { f: 164.8, d: 0.14, t: 'triangle', v: 0.045 }, { f: 146.8, d: 0.20, t: 'triangle', v: 0.050 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 261.6, d: 0.11, t: 'sine', v: 0.035 }, { f: 329.6, d: 0.11, t: 'sine', v: 0.035 }, { f: 392.0, d: 0.22, t: 'sine', v: 0.038 }, { f: 0, d: 0.12, t: 'sine', v: 0 }
    ]},
    // 4. Carry On Wayward Son (Supernatural)
    { name: 'Carry On Wayward Son (Supernatural)', ms: 185, notes: [
      { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.20, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.18, t: 'triangle', v: 0.046 },
      { f: 196.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 130.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.24, t: 'triangle', v: 0.052 },
      { f: 164.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 110.0, d: 0.28, t: 'triangle', v: 0.054 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 5. Highway to Hell (Supernatural)
    { name: 'Highway to Hell (Supernatural)', ms: 180, notes: [
      { f: 110.0, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.20, t: 'sawtooth', v: 0.036 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 92.5, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 92.5, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 98.0, d: 0.20, t: 'sawtooth', v: 0.036 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 92.5, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 98.0, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.24, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.14, t: 'sine', v: 0 },
      { f: 146.8, d: 0.16, t: 'triangle', v: 0.046 }, { f: 130.8, d: 0.16, t: 'triangle', v: 0.046 }, { f: 110.0, d: 0.26, t: 'triangle', v: 0.050 }, { f: 0, d: 0.16, t: 'sine', v: 0 }
    ]},
    // 6. Back in Black (Supernatural)
    { name: 'Back in Black (Supernatural)', ms: 165, notes: [
      { f: 164.8, d: 0.22, t: 'sawtooth', v: 0.034 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 146.8, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 146.8, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 146.8, d: 0.20, t: 'sawtooth', v: 0.035 },
      { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 110.0, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.20, t: 'sawtooth', v: 0.035 },
      { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 196.0, d: 0.11, t: 'triangle', v: 0.044 }, { f: 164.8, d: 0.11, t: 'triangle', v: 0.044 }, { f: 146.8, d: 0.11, t: 'triangle', v: 0.044 }, { f: 123.5, d: 0.20, t: 'triangle', v: 0.046 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 7. Eye of the Tiger (Supernatural)
    { name: 'Eye of the Tiger (Supernatural)', ms: 170, notes: [
      { f: 130.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.12, t: 'sine', v: 0 },
      { f: 130.8, d: 0.11, t: 'triangle', v: 0.046 }, { f: 116.5, d: 0.11, t: 'triangle', v: 0.046 }, { f: 130.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.12, t: 'sine', v: 0 },
      { f: 130.8, d: 0.11, t: 'triangle', v: 0.046 }, { f: 116.5, d: 0.11, t: 'triangle', v: 0.046 }, { f: 130.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 130.8, d: 0.11, t: 'triangle', v: 0.046 }, { f: 116.5, d: 0.11, t: 'triangle', v: 0.046 }, { f: 103.8, d: 0.30, t: 'triangle', v: 0.054 }, { f: 0, d: 0.16, t: 'sine', v: 0 }
    ]},
    // 8. Heat of the Moment (Supernatural)
    { name: 'Heat of the Moment (Supernatural)', ms: 185, notes: [
      { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.15, t: 'triangle', v: 0.046 }, { f: 277.2, d: 0.20, t: 'triangle', v: 0.050 },
      { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.20, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 185.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 9. Bad Moon Rising (Supernatural)
    { name: 'Bad Moon Rising (Supernatural)', ms: 165, notes: [
      { f: 146.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 },
      { f: 196.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.22, t: 'triangle', v: 0.050 }, { f: 0, d: 0.10, t: 'sine', v: 0 },
      { f: 110.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 138.6, d: 0.15, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.22, t: 'triangle', v: 0.050 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 10. Калинка-Малинка
    { name: 'Калинка-Малинка', ms: 155, notes: [
      { f: 246.9, d: 0.22, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 },
      { f: 185.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 185.0, d: 0.12, t: 'triangle', v: 0.044 },
      { f: 164.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 329.6, d: 0.10, t: 'sine', v: 0.038 }, { f: 293.7, d: 0.10, t: 'sine', v: 0.038 }, { f: 246.9, d: 0.10, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.10, t: 'sine', v: 0.038 }, { f: 293.7, d: 0.18, t: 'sine', v: 0.040 }, { f: 0, d: 0.12, t: 'sine', v: 0 }
    ]},

    // 11. К Элизе (Бетховен)
    { name: 'К Элизе (Бетховен)', ms: 165, notes: [
      { f: 329.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 311.1, d: 0.14, t: 'sine', v: 0.040 }, { f: 329.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 311.1, d: 0.14, t: 'sine', v: 0.040 },
      { f: 329.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 246.9, d: 0.14, t: 'sine', v: 0.040 }, { f: 293.7, d: 0.14, t: 'sine', v: 0.040 }, { f: 261.6, d: 0.14, t: 'sine', v: 0.040 },
      { f: 220.0, d: 0.26, t: 'triangle', v: 0.048 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 130.8, d: 0.14, t: 'triangle', v: 0.044 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.14, t: 'triangle', v: 0.044 }, { f: 246.9, d: 0.26, t: 'triangle', v: 0.048 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 12. Турецкий марш (Моцарт)
    { name: 'Турецкий марш (Моцарт)', ms: 135, notes: [
      { f: 246.9, d: 0.11, t: 'sine', v: 0.038 }, { f: 220.0, d: 0.11, t: 'sine', v: 0.038 }, { f: 207.6, d: 0.11, t: 'sine', v: 0.038 }, { f: 220.0, d: 0.11, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.22, t: 'sine', v: 0.042 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 293.7, d: 0.11, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.11, t: 'sine', v: 0.038 }, { f: 246.9, d: 0.11, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.11, t: 'sine', v: 0.038 }, { f: 329.6, d: 0.22, t: 'sine', v: 0.042 }, { f: 0, d: 0.12, t: 'sine', v: 0 }
    ]},
    // 13. В пещере горного короля (Григ)
    { name: 'В пещере горного короля (Григ)', ms: 160, notes: [
      { f: 146.8, d: 0.14, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.046 }, { f: 174.6, d: 0.14, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.14, t: 'triangle', v: 0.046 },
      { f: 220.0, d: 0.14, t: 'triangle', v: 0.050 }, { f: 174.6, d: 0.14, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 207.6, d: 0.14, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.046 }, { f: 207.6, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 14. Полёт валькирий (Вагнер)
    { name: 'Полёт валькирий (Вагнер)', ms: 165, notes: [
      { f: 146.8, d: 0.15, t: 'sawtooth', v: 0.032 }, { f: 196.0, d: 0.11, t: 'sawtooth', v: 0.032 }, { f: 146.8, d: 0.11, t: 'sawtooth', v: 0.032 }, { f: 196.0, d: 0.15, t: 'sawtooth', v: 0.035 },
      { f: 246.9, d: 0.26, t: 'triangle', v: 0.050 }, { f: 196.0, d: 0.24, t: 'triangle', v: 0.048 }, { f: 246.9, d: 0.15, t: 'sawtooth', v: 0.035 }, { f: 293.7, d: 0.28, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 15. Smoke on the Water (Deep Purple)
    { name: 'Smoke on the Water (Deep Purple)', ms: 215, notes: [
      { f: 146.8, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 174.6, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.28, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.08, t: 'sine', v: 0 },
      { f: 146.8, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 174.6, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 207.6, d: 0.15, t: 'sawtooth', v: 0.036 }, { f: 196.0, d: 0.28, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 16. Seven Nation Army (White Stripes)
    { name: 'Seven Nation Army (White Stripes)', ms: 210, notes: [
      { f: 164.8, d: 0.26, t: 'triangle', v: 0.054 }, { f: 164.8, d: 0.13, t: 'triangle', v: 0.048 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.18, t: 'triangle', v: 0.050 },
      { f: 146.8, d: 0.18, t: 'triangle', v: 0.050 }, { f: 130.8, d: 0.28, t: 'triangle', v: 0.054 }, { f: 123.5, d: 0.28, t: 'triangle', v: 0.054 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 17. Группа крови (Кино)
    { name: 'Группа крови (Кино)', ms: 205, notes: [
      { f: 220.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.15, t: 'triangle', v: 0.046 }, { f: 261.6, d: 0.24, t: 'triangle', v: 0.050 },
      { f: 246.9, d: 0.17, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.17, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.24, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.26, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 18. Звезда по имени Солнце (Кино)
    { name: 'Звезда по имени Солнце (Кино)', ms: 215, notes: [
      { f: 220.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 261.6, d: 0.18, t: 'triangle', v: 0.048 }, { f: 246.9, d: 0.18, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.24, t: 'triangle', v: 0.050 },
      { f: 196.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 164.8, d: 0.28, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 19. Пачка сигарет (Кино)
    { name: 'Пачка сигарет (Кино)', ms: 195, notes: [
      { f: 164.8, d: 0.18, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.22, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 },
      { f: 246.9, d: 0.18, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 164.8, d: 0.26, t: 'triangle', v: 0.050 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 20. Комбат (Любэ)
    { name: 'Комбат (Любэ)', ms: 185, notes: [
      { f: 220.0, d: 0.15, t: 'triangle', v: 0.048 }, { f: 261.6, d: 0.15, t: 'triangle', v: 0.048 }, { f: 329.6, d: 0.22, t: 'triangle', v: 0.052 }, { f: 329.6, d: 0.15, t: 'triangle', v: 0.048 },
      { f: 293.7, d: 0.17, t: 'triangle', v: 0.048 }, { f: 261.6, d: 0.17, t: 'triangle', v: 0.048 }, { f: 246.9, d: 0.24, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.26, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }
    ]},
    // 21. Конь (Любэ)
    { name: 'Конь (Любэ)', ms: 260, notes: [
      { f: 164.8, d: 0.26, t: 'sine', v: 0.044 }, { f: 220.0, d: 0.24, t: 'sine', v: 0.044 }, { f: 246.9, d: 0.24, t: 'sine', v: 0.044 }, { f: 261.6, d: 0.30, t: 'sine', v: 0.048 },
      { f: 246.9, d: 0.24, t: 'sine', v: 0.044 }, { f: 220.0, d: 0.24, t: 'sine', v: 0.044 }, { f: 196.0, d: 0.26, t: 'sine', v: 0.044 }, { f: 220.0, d: 0.32, t: 'sine', v: 0.048 }, { f: 0, d: 0.18, t: 'sine', v: 0 }
    ]},
    // 22. Имперский марш (Star Wars)
    { name: 'Имперский марш (Star Wars)', ms: 230, notes: [
      { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.034 },
      { f: 155.6, d: 0.18, t: 'sawtooth', v: 0.034 }, { f: 233.1, d: 0.10, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.036 },
      { f: 155.6, d: 0.18, t: 'sawtooth', v: 0.034 }, { f: 233.1, d: 0.10, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.32, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.16, t: 'sine', v: 0 }
    ]},
    // 23. Коробейники (Тетрис)
    { name: 'Коробейники (Тетрис)', ms: 165, notes: [
      { f: 329.6, d: 0.18, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.11, t: 'triangle', v: 0.044 }, { f: 261.6, d: 0.11, t: 'triangle', v: 0.044 }, { f: 293.7, d: 0.18, t: 'triangle', v: 0.046 },
      { f: 261.6, d: 0.11, t: 'triangle', v: 0.044 }, { f: 246.9, d: 0.11, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.22, t: 'triangle', v: 0.050 }, { f: 0, d: 0.12, t: 'sine', v: 0 }
    ]}
  ],

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  },

  updateBtnLabel() {
    const btn = document.getElementById('btn-bgm');
    if (btn) btn.textContent = '🎵 ' + (this.trackIdx + 1) + '/' + this.TRACKS.length + ': ' + (this.bgmOn ? 'ВКЛ' : 'ВЫКЛ');
  },

  nextTrack(announce) {
    this.trackIdx = (this.trackIdx + 1) % this.TRACKS.length;
    this.stepIdx = 0;
    this.updateBtnLabel();
    if (this.bgmOn) {
      this.startLoop();
    }
    const tr = this.TRACKS.at(this.trackIdx);
    if (announce && window.BSIM_UI && tr) {
      window.BSIM_UI.log('🎵 Трек ' + (this.trackIdx + 1) + '/' + this.TRACKS.length + ': <b>' + tr.name + '</b>');
    }
  },

  toggleBgm() {
    this.bgmOn = !this.bgmOn;
    this.updateBtnLabel();
    if (this.bgmOn) {
      this.ensureCtx();
      this.stepIdx = 0;
      this.startLoop();
      const tr = this.TRACKS.at(this.trackIdx);
      if (window.BSIM_UI && tr) {
        window.BSIM_UI.log('🎵 Играет (' + (this.trackIdx + 1) + '/' + this.TRACKS.length + '): <b>' + tr.name + '</b>');
      }
    } else if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  },

  startLoop() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    const tr = this.TRACKS.at(this.trackIdx) || this.TRACKS.at(0);
    const stepMs = (tr && tr.ms) ? tr.ms : 190;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmOn) return;
      const c = this.ensureCtx();
      if (!c) return;
      const curTr = this.TRACKS.at(this.trackIdx) || this.TRACKS.at(0);
      const seq = curTr.notes || [];
      const note = seq.at(this.stepIdx % seq.length);
      this.stepIdx++;
      if (note && note.f > 0) {
        const now = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = note.t;
        o.frequency.setValueAtTime(note.f, now);
        g.gain.setValueAtTime(note.v, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + note.d);
        o.connect(g);
        g.connect(c.destination);
        o.start(now);
        o.stop(now + note.d + 0.01);
      }
    }, stepMs);
  },

  playSfx(kind) {
    const c = this.ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    if (kind === 'gun') {
      const buf = c.createBuffer(1, c.sampleRate * 0.16, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.04));
      const src = c.createBufferSource();
      src.buffer = buf;
      const g = c.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(g);
      g.connect(c.destination);
      src.start(now);
    } else if (kind === 'melee') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(420, now);
      o.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.16);
    } else if (kind === 'card') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(950, now);
      o.frequency.exponentialRampToValueAtTime(420, now + 0.06);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.075);
    } else if (kind === 'bite') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(160, now);
      o.frequency.exponentialRampToValueAtTime(52, now + 0.13);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.connect(g);
      g.connect(c.destination);
      o.start(now);
      o.stop(now + 0.15);
    } else if (kind === 'shout') {
      [280, 440, 587.33].forEach((freq, idx) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(freq, now + idx * 0.06);
        o.frequency.linearRampToValueAtTime(freq * 1.18, now + idx * 0.06 + 0.16);
        g.gain.setValueAtTime(0.14, now + idx * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.18);
        o.connect(g);
        g.connect(c.destination);
        o.start(now + idx * 0.06);
        o.stop(now + idx * 0.06 + 0.19);
      });
    } else if (kind === 'crit' || kind === 'dar') {
      [523.25, 783.99].forEach((freq, idx) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, now + idx * 0.07);
        g.gain.setValueAtTime(0.16, now + idx * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.18);
        o.connect(g);
        g.connect(c.destination);
        o.start(now + idx * 0.07);
        o.stop(now + idx * 0.07 + 0.19);
      });
    }
  }
};

window.BSIM_DATA = {
  MULT_MAP: {
    tatan:      { str: 3, agi: 0.5, spd: 0.5, end: 2, int: 1, spi: 1 },
    kachok:     { str: 3, agi: 1, spd: 0.5, end: 3, int: 0.2, spi: 1 },
    asiat:      { str: 1, agi: 3, spd: 1, end: 1, int: 0.5, spi: 0.5 },
    prof:       { str: 0.5, agi: 0.5, spd: 0.5, end: 0.5, int: 3, spi: 2 },
    alkash:     { str: 1.5, agi: 0.5, spd: 0.5, end: 2.5, int: 0.5, spi: 1.5 },
    strip:      { str: 0.5, agi: 2.5, spd: 2.5, end: 1, int: 1, spi: 1 },
    surgeon:    { str: 0.5, agi: 2, spd: 1, end: 1, int: 2.5, spi: 1 },
    nanny:      { str: 0.5, agi: 1, spd: 1, end: 1.5, int: 1.5, spi: 2.5 },
    cashier:    { str: 0.5, agi: 1.5, spd: 1.5, end: 1.5, int: 1.5, spi: 1.5 },
    gigolo:     { str: 1, agi: 2, spd: 2, end: 1, int: 1.5, spi: 2 },
    schoolgirl: { str: 0.5, agi: 2, spd: 2.5, end: 0.5, int: 1.5, spi: 1.5 },
    vet:        { str: 0.5, agi: 1.5, spd: 1.5, end: 1.5, int: 2.5, spi: 1.5 },
    psih:       { str: 0.8, agi: 1.2, spd: 1.2, end: 1.2, int: 2, spi: 2.5 },
    infected:   { str: 2, agi: 2, spd: 2, end: 2, int: 0.5, spi: 1 },
    kvaz:       { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 1.5, spi: 1.5 }
  },

  ARCHETYPES: {
    surgeon:    { name: 'Хирург', sex: 'm', img: 'img/surgeon.jpg', ico: '🔪', skill: 'Точный разрез', skillType: 'active', phrase: 'Скальпель, зажим... готово!', stats: { str: 8, agi: 14, spd: 9, end: 9, int: 14, spi: 6 } },
    asiat:      { name: 'Подозрительно знакомый азиат', sex: 'm', img: 'img/asiat.jpeg', ico: '🥋', skill: 'Акробатический уход', skillType: 'active', phrase: 'Йа сейчас кое-что учужу!', stats: { str: 8, agi: 18, spd: 12, end: 10, int: 6, spi: 6 } },
    schoolgirl: { name: 'Школьница', sex: 'f', img: 'img/scoolgerl.jpg', ico: '📢', skill: 'Крик ультразвука', skillType: 'active', phrase: 'АААААА! НЕ ПОДХОДИ!', stats: { str: 6, agi: 14, spd: 15, end: 7, int: 10, spi: 8 } },
    nanny:      { name: 'Воспитательница', sex: 'f', img: 'img/vospit.jpg', ico: '☝️', skill: 'Строгий выговор', skillType: 'active', phrase: 'А НУ-КА ПРЕКРАТИЛИ БЕЗОБРАЗИЕ!', stats: { str: 7, agi: 10, spd: 10, end: 11, int: 11, spi: 11 } },
    alkash:     { name: 'Алкаш', sex: 'm', img: 'img/alkash.jpg', ico: '🍾', skill: 'Пьяный кулак', skillType: 'active', phrase: 'ИК! СЕЙЧАС ПОКАЖУ МАСТЕР-КЛАСС!', stats: { str: 10, agi: 7, spd: 8, end: 16, int: 5, spi: 14 } },
    cashier:    { name: 'Кассирша', sex: 'f', img: 'img/cashier.jpg', ico: '🧾', skill: 'Галя, у нас отмена!', skillType: 'trigger', phrase: 'ГАЛЯ, У НАС ОТМЕНА!', stats: { str: 8, agi: 11, spd: 11, end: 11, int: 10, spi: 9 } },
    gigolo:     { name: 'Жиголо', sex: 'm', img: 'img/gigalo.jpg', ico: '🌹', skill: 'Обезоруживающий шарм', skillType: 'active', phrase: 'Не стоит так нервничать, крошка!', stats: { str: 9, agi: 12, spd: 12, end: 9, int: 9, spi: 9 } },
    tatan:      { name: 'Татань', sex: 'f', img: 'img/tatan.jpg', ico: '🫰', skill: 'По щелчку в три пятнадцать', skillType: 'active', phrase: 'ПО ЩЕЛЧКУ В ТРИ ПЯТНАДЦАТЬ! ВСЕМ СТОЯТЬ!', stats: { str: 15, agi: 6, spd: 7, end: 14, int: 10, spi: 8 } },
    prof:       { name: 'Профессор', sex: 'm', img: 'img/prof.jpg', ico: '🪄', skill: 'Магнификус мэджик', skillType: 'active', phrase: 'LOOKS LIKE MAGNIFICUS MAGIC!', stats: { str: 6, agi: 8, spd: 8, end: 6, int: 20, spi: 12 } },
    psih:       { name: 'Военный психолог', sex: 'both', imgM: 'img/Psihm.jpg', imgF: 'img/Psihf.jpeg', ico: '🧠', skill: 'Холодный анализ', skillType: 'active', phrase: 'Психологический профиль цели вскрыт!', stats: { str: 8, agi: 10, spd: 10, end: 10, int: 11, spi: 11 } },
    strip:      { name: 'Стриптизёрша', sex: 'f', img: 'img/strip.jpg', ico: '💃', skill: 'Ослепляющий пируэт', skillType: 'active', phrase: 'СМОТРИ СЮДА, КРАСАВЧИК!', stats: { str: 7, agi: 19, spd: 16, end: 8, int: 5, spi: 5 } },
    vet:        { name: 'Ветеринар', sex: 'f', img: 'img/vetgirl.jpg', ico: '💉', skill: 'Успокаивающий укол', skillType: 'active', phrase: 'А НУ-КА ДАЙ ЛАПУ!', stats: { str: 7, agi: 11, spd: 11, end: 10, int: 12, spi: 9 } },
    kachok:     { name: 'Качок', sex: 'm', img: 'img/kachok.jpeg', ico: '💪', skill: 'Прямиком в ад', skillType: 'active', phrase: 'ПРЯМИКОМ В АД! ННАХХ!!!', stats: { str: 22, agi: 9, spd: 5, end: 18, int: 1, spi: 5 } },
    infected:   { name: 'Особый заражённый', sex: 'm', img: 'img/infected.jpg', ico: '☣️', skill: 'Ярость Улья', skillType: 'active', phrase: 'КРРРРОВЬ И ПЛОТЬ!', stats: { str: 14, agi: 14, spd: 14, end: 14, int: 2, spi: 2 } },
    kvaz:       { name: 'Кваз (мутант Улья)', sex: 'both', imgM: 'img/Kvazm.jpg', imgF: 'img/Kvazf.jpg', ico: '👹', skill: 'Рёв Кваза', skillType: 'active', phrase: 'РРРРААААГХ! РАЗОРВУ!', stats: { str: 26, agi: 22, spd: 20, end: 26, int: 12, spi: 14 } }
  },

  Z_RANKS: [
    { r: 0, name: 'Ползун',     minLvl: 0,  maxLvl: 0,  hp: 10,   agi: 10,   dmg: 2,   sound: 'Царап!', sfx: 'bite' },
    { r: 1, name: 'Медляк',     minLvl: 1,  maxLvl: 4,  hp: 36,   agi: 15,   dmg: 5,   sound: 'Цап!',   sfx: 'bite' },
    { r: 2, name: 'Джампер',    minLvl: 5,  maxLvl: 10, hp: 76,   agi: 26,   dmg: 12,  sound: 'Вжик!',  sfx: 'melee' },
    { r: 3, name: 'Бегун',      minLvl: 11, maxLvl: 20, hp: 140,  agi: 52,   dmg: 24,  sound: 'Кусь!',  sfx: 'bite' },
    { r: 4, name: 'Лотерейщик', minLvl: 21, maxLvl: 30, hp: 220,  agi: 126,  dmg: 40,  sound: 'Бум!',   sfx: 'gun' },
    { r: 5, name: 'Топтун',     minLvl: 31, maxLvl: 36, hp: 290,  agi: 241,  dmg: 70,  sound: 'БА-БАХ!',sfx: 'gun' },
    { r: 6, name: 'Кусач',      minLvl: 37, maxLvl: 40, hp: 330,  agi: 358,  dmg: 116, sound: 'ХРУСТЬ!',sfx: 'bite' },
    { r: 7, name: 'Рубер',      minLvl: 41, maxLvl: 49, hp: 380,  agi: 596,  dmg: 184, sound: 'РАЗРЫВ!',sfx: 'bite' },
    { r: 8, name: 'Элита',      minLvl: 50, maxLvl: 60, hp: 460,  agi: 1468, dmg: 355, sound: 'КРАШ!',  sfx: 'gun' },
    { r: 9, name: 'Суперэлита (Скреббер)', minLvl: 61, maxLvl: 70, hp: 600, agi: 2563, dmg: 554, sound: 'АННИГИЛЯЦИЯ!', sfx: 'crit' }
  ],

  WEAPONS: {
    none:    { name: 'Кулаки / Когти', cls: 1, dmg: 4,   isGun: false, sound: 'Дыщ!',      sfx: 'melee' },
    melee_1: { name: 'Нож [Р1]',        cls: 1, dmg: 10,  isGun: false, sound: 'Вжик!',     sfx: 'melee' },
    melee_3: { name: 'Мачете [Р3]',     cls: 3, dmg: 32,  isGun: false, sound: 'Хрясь!',    sfx: 'melee' },
    gun_1:   { name: 'Обрез 12к [Р1]',  cls: 1, dmg: 16,  isGun: true,  sound: 'Бах!',      sfx: 'gun' },
    gun_2:   { name: 'АК-74 [Р2]',      cls: 2, dmg: 32,  isGun: true,  sound: 'Тра-та-та!',sfx: 'gun' },
    gun_3:   { name: 'ВСС Винторез [Р3]',cls: 3, dmg: 64, isGun: true,  sound: 'Пшш-БАХ!',  sfx: 'gun' },
    gun_4:   { name: 'Гаусс-М1 [Р4]',   cls: 4, dmg: 140, isGun: true,  sound: 'БУМ!!!',    sfx: 'gun' }
  },

  ARMOR_FLAT: { 0: 0, 1: 5, 2: 15, 3: 30, 4: 75 },

  getSceneBgSvg(loc) {
    if (loc === 'park') {
      return '<rect width="400" height="240" fill="#0d1b14"/><circle cx="320" cy="40" r="20" fill="#274734"/><rect x="0" y="190" width="400" height="50" fill="#131915"/><circle cx="55" cy="115" r="28" fill="#183322"/><rect x="52" y="135" width="6" height="55" fill="#2b211a"/><circle cx="345" cy="110" r="30" fill="#183322"/><rect x="342" y="133" width="6" height="57" fill="#2b211a"/>';
    }
    if (loc === 'ruins') {
      return '<rect width="400" height="240" fill="#1b0e0e"/><polygon points="15,195 15,80 45,65 70,100 85,195" fill="#140d0d" stroke="#3b1d1d"/><polygon points="315,195 330,70 360,90 385,60 385,195" fill="#140d0d" stroke="#3b1d1d"/><rect x="0" y="190" width="400" height="50" fill="#120c0c"/>';
    }
    return '<rect width="400" height="240" fill="#0e141d"/><rect x="15" y="60" width="55" height="135" fill="#151d29" stroke="#283445"/><rect x="80" y="85" width="45" height="110" fill="#18212e" stroke="#283445"/><rect x="280" y="70" width="50" height="125" fill="#151d29" stroke="#283445"/><rect x="340" y="53" width="48" height="142" fill="#18212e" stroke="#283445"/><rect x="0" y="190" width="400" height="50" fill="#111317"/>';
  },

  getRankFallbackSvg(rank, isPlayer) {
    const r = Number(rank) || 0;
    const cols = ['#8c9ba5','#6ee794','#38bdf8','#818cf8','#facc15','#fb923c','#f87171','#e879f9','#ef4444','#ff1e56'];
    const c = isPlayer ? '#4ade80' : (cols.at(Math.min(9, Math.max(0, r))) || '#ef4444');
    const lbl = isPlayer ? 'Я' : ('Р' + r);
    const ns = 'http:' + '//www.w3.org/2000/svg';
    return '<svg xmlns="' + ns + '" viewBox="0 0 32 36"><rect width="32" height="36" fill="#120d0d"/><circle cx="16" cy="11" r="6" fill="none" stroke="' + c + '" stroke-width="2"/><path d="M6 29 C6 21, 26 21, 26 29" fill="none" stroke="' + c + '" stroke-width="2"/><text x="16" y="34" text-anchor="middle" fill="' + c + '" font-size="8" font-family="monospace" font-weight="bold">' + lbl + '</text></svg>';
  }
};

window.BSIM_DATA.DARS = {
  stone_skin: { name: 'Каменная кожа', type: 'passive', mana1: 0, mana30: 0, branches: [
    { id: 'b1', name: 'Временная неуязвимость', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b2', name: 'Отрядный щит', type: 'active', mana1: 60, mana30: 10 },
    { id: 'b3', name: 'Колючая стена', type: 'active', mana1: 50, mana30: 10 }
  ]},
  healer: { name: 'Знахарь', type: 'active', mana1: 40, mana30: 10, branches: [
    { id: 'b1', name: 'Мастер усиления', type: 'active', mana1: 100, mana30: 10 },
    { id: 'b2', name: 'Ветка поддержки', type: 'active', mana1: 10, mana30: 2 },
    { id: 'b3', name: 'Ветка любимчика', type: 'active', mana1: 40, mana30: 10 }
  ]},
  clockstopper: { name: 'Клокстопер', type: 'active', mana1: 100, mana30: 15, branches: [
    { id: 'b1', name: 'Ножи-ракеты', type: 'active', mana1: 45, mana30: 10 },
    { id: 'b2', name: 'Скачок без ОХ', type: 'active', mana1: 40, mana30: 10 },
    { id: 'b3', name: 'Сумасшедшее уклонение', type: 'passive', mana1: 0, mana30: 0 },
    { id: 'b4', name: 'Избегание смерти', type: 'trigger', mana1: 50, mana30: 15 }
  ]},
  stealth: { name: 'Скрыт', type: 'active', mana1: 50, mana30: 1, branches: [
    { id: 'b1', name: 'Общий скрыт', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b2', name: 'Призрак', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b3', name: 'Бесплотность', type: 'active', mana1: 50, mana30: 10 }
  ]},
  fire_master: { name: 'Мастер огня', type: 'active', mana1: 50, mana30: 10, branches: [
    { id: 'b1', name: 'Огненный щит', type: 'active', mana1: 50, mana30: 5 },
    { id: 'b2', name: 'Стена огня', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b3', name: 'Друг огня', type: 'passive', mana1: 0, mana30: 0 }
  ]},
  sonic: { name: 'Соник', type: 'active', mana1: 100, mana30: 10, branches: [
    { id: 'b1', name: 'Купол тишины', type: 'passive', mana1: 0, mana30: 0 },
    { id: 'b2', name: 'Эхолокатор', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b3', name: 'Инфразвук', type: 'active', mana1: 60, mana30: 10 }
  ]},
  mentalist: { name: 'Менталист', type: 'active', mana1: 100, mana30: 10, branches: [
    { id: 'b1', name: 'Ментальный барьер', type: 'passive', mana1: 0, mana30: 0 },
    { id: 'b2', name: 'Активная глушилка', type: 'active', mana1: 30, mana30: 1 },
    { id: 'b3', name: 'Бу!', type: 'active', mana1: 60, mana30: 10 }
  ]},
  nymph: { name: 'Нимфа', type: 'passive', mana1: 0, mana30: 0, branches: [
    { id: 'b1', name: 'Подчинение', type: 'active', mana1: 100, mana30: 10 },
    { id: 'b2', name: 'Песнь сирены', type: 'active', mana1: 50, mana30: 5 },
    { id: 'b3', name: 'Томный взгляд', type: 'active', mana1: 50, mana30: 10 }
  ]},
  gigolo_gift: { name: 'Жиголо (Дар)', type: 'passive', mana1: 0, mana30: 0, branches: [
    { id: 'b1', name: 'Соблазнение', type: 'active', mana1: 100, mana30: 10 },
    { id: 'b2', name: 'Зов хищника', type: 'active', mana1: 50, mana30: 5 },
    { id: 'b3', name: 'Роковая ухмылка', type: 'active', mana1: 50, mana30: 10 }
  ]},
  illusionist: { name: 'Иллюзионист', type: 'active', mana1: 100, mana30: 10, branches: [
    { id: 'b1', name: 'Фокусник', type: 'passive', mana1: 0, mana30: 0 },
    { id: 'b2', name: 'Распили меня полностью', type: 'active', mana1: 100, mana30: 10 },
    { id: 'b3', name: 'Жонглёр', type: 'active', mana1: 100, mana30: 10 }
  ]},
  tank: { name: 'Танк', type: 'trigger', mana1: 25, mana30: 5, branches: [
    { id: 'b1', name: 'Бывалый танкист', type: 'passive', mana1: 0, mana30: 0 },
    { id: 'b2', name: 'Грязь — это загар', type: 'active', mana1: 0, mana30: 0 },
    { id: 'b3', name: 'Танкам дорога не нужна', type: 'active', mana1: 50, mana30: 0 }
  ]},
  sense: { name: 'Сенс', type: 'active', mana1: 50, mana30: 5, branches: [
    { id: 'b1', name: 'Чувствительность', type: 'passive', mana1: 0, mana30: 0 },
    { id: 'b2', name: 'Знание сути', type: 'active', mana1: 50, mana30: 5 },
    { id: 'b3', name: 'Знаток восприятия', type: 'active', mana1: 50, mana30: 10 }
  ]},
  ice_master: { name: 'Мастер льда', type: 'active', mana1: 50, mana30: 10, branches: [
    { id: 'b1', name: 'Ледяной панцирь', type: 'active', mana1: 50, mana30: 5 },
    { id: 'b2', name: 'Гололёд', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b3', name: 'Хладнокровие', type: 'passive', mana1: 0, mana30: 0 }
  ]},
  vaishnavism: { name: 'Приступ вайшнавизма', type: 'passive', mana1: 0, mana30: 0, branches: [
    { id: 'b1', name: 'Харе Кришна, чувак!', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b2', name: 'Человеческая суть', type: 'active', mana1: 40, mana30: 10 },
    { id: 'b3', name: 'Нечеловеческая предусмотрительность', type: 'active', mana1: 10, mana30: 1 }
  ]},
  gigantism: { name: 'Гигантизм', type: 'passive', mana1: 0, mana30: 0, branches: [
    { id: 'b1', name: 'Танк (Гигант)', type: 'trigger', mana1: 25, mana30: 5 },
    { id: 'b2', name: 'Голод гиганта', type: 'active', mana1: 50, mana30: 10 },
    { id: 'b3', name: 'Чудовищная регенерация', type: 'active', mana1: 50, mana30: 10 }
  ]},
  hive_child: { name: 'Дитя Улья', type: 'passive', mana1: 0, mana30: 0, branches: [
    { id: 'b1', name: 'Активная маскировка', type: 'active', mana1: 40, mana30: 10 },
    { id: 'b2', name: 'Родная среда', type: 'active', mana1: 30, mana30: 5 },
    { id: 'b3', name: 'Аура ужаса', type: 'active', mana1: 50, mana30: 10 }
  ]}
};

window.STIKS_COMBAT_CORE = {
  state: null,
  calcMana(m1, m30, lvl) {
    if (!m1 && !m30) return 0;
    const ratio = (Math.max(1, Math.min(30, lvl)) - 1) / 29;
    return Math.max(0, Math.round(m1 - (m1 - m30) * ratio));
  },
  calcMaxCharges(lvl) {
    const l = Math.max(1, Math.min(30, Number(lvl) || 1));
    if (l >= 30) return 4;
    if (l >= 20) return 3;
    if (l >= 10) return 2;
    return 1;
  },
  getPlayerRankByLvl(lvl) {
    const l = Math.max(0, Number(lvl) || 0);
    const rows = (window.BSIM_DATA && window.BSIM_DATA.Z_RANKS) || [];
    for (let i = 0; i < rows.length; i++) {
      if (l >= rows.at(i).minLvl && l <= rows.at(i).maxLvl) return rows.at(i).r;
    }
    return l > 60 ? 9 : 0;
  },
  getMult(wCls, eRank) {
    const d = wCls - eRank;
    if (wCls === 2) return d > 0 ? 3 : (d === 0 ? 2 : (d === -1 ? 1.5 : 1));
    if (wCls === 3) return d > 0 ? 2 : (d === 0 ? 3 : 1);
    if (wCls >= 4 && d >= 0) return 3;
    return 1;
  },
  grantCombatXp(statKey, baseDelta) {
    const st = this.state;
    if (!st || !st.player || !statKey || !baseDelta) return 0;
    const p = st.player;
    const D = window.BSIM_DATA;
    const mMap = (D.MULT_MAP && D.MULT_MAP[p.archKey]) || {};
    let m = Number(mMap[statKey]) || 1;
    if (p.archKey === 'kachok' && p.lvl >= 15 && (statKey === 'str' || statKey === 'end')) m = 4;
    if (p.archKey === 'tatan' && p.lvl >= 15 && (statKey === 'agi' || statKey === 'spd') && m < 1) m = 1;
    if (p.archKey === 'asiat' && p.lvl >= 15 && (statKey === 'int' || statKey === 'spi') && m < 1) m = 1;
    const delta = Math.round(baseDelta * m * 100) / 100;
    if (delta <= 0) return 0;
    p.stats[statKey] = Math.round(((Number(p.stats[statKey]) || 10) + delta) * 100) / 100;
    p.xpGained[statKey] = Math.round(((Number(p.xpGained[statKey]) || 0) + delta) * 100) / 100;
    p.stat = Math.round((p.stats.str + p.stats.agi + p.stats.spd + p.stats.end + p.stats.int + p.stats.spi) / 6);
    if (st.mode === 'game') {
      const oldMax = p.maxHp;
      const calcMax = Math.max(42, Math.round((14 + p.stats.end * 1.35) * 3.5));
      p.maxHp = Math.max(oldMax, calcMax);
      if (p.maxHp > oldMax) p.hp += (p.maxHp - oldMax);
      p.maxMana = Math.max(p.maxMana, 10 + Math.floor(p.stats.spi) * 2);
    }
    return delta;
  },
  start(cfg) {
    const D = window.BSIM_DATA;
    const mode = cfg.mode === 'game' ? 'game' : 'sandbox';
    const arch = D.ARCHETYPES[cfg.archKey] || D.ARCHETYPES.kachok;
    const weap = D.WEAPONS[cfg.weapKey] || D.WEAPONS.gun_2;
    let img = arch.img || 'img/kachok.jpeg';
    if (cfg.archKey === 'psih') img = cfg.sex === 'f' ? arch.imgF : arch.imgM;
    if (cfg.archKey === 'kvaz') img = cfg.sex === 'f' ? arch.imgF : arch.imgM;

    const lvl = Math.max(0, Number(cfg.lvl) || 0);
    const pRank = this.getPlayerRankByLvl(lvl);
    const baseSt = Object.assign({ str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 }, arch.stats || {});
    const multSt = (D.MULT_MAP && D.MULT_MAP[cfg.archKey]) || {};
    const stats = {};
    ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => {
      stats[k] = Math.round((baseSt[k] + lvl * 1.6 * (Number(multSt[k]) || 1)) * 10) / 10;
    });
    const statAvg = Math.round((stats.str + stats.agi + stats.spd + stats.end + stats.int + stats.spi) / 6);

    const realMaxHp = Math.max(10, 10 + Math.floor(stats.end));
    const realMaxMana = Math.max(25, 10 + Math.floor(stats.spi) * 2);
    const pMaxHp = mode === 'sandbox' ? 1000000 : realMaxHp;
    const pMaxMana = mode === 'sandbox' ? Math.max(100, 10 + statAvg * 2) : realMaxMana;

    const rList = (cfg.enemyRanks && cfg.enemyRanks.length) ? cfg.enemyRanks : Array.of(1, 3, 2);
    const enemies = rList.map((rNum, idx) => {
      const zInfo = D.Z_RANKS.find(z => z.r === rNum) || D.Z_RANKS.at(0);
      const eDist = weap.isGun ? Math.max(0, 2 + (pRank - zInfo.r)) : 0;
      const eHp = mode === 'sandbox' ? 1000000 : (zInfo.hp || 40);
      return {
        id: 'en_' + idx,
        name: zInfo.name + (rList.length > 1 ? ' #' + (idx + 1) : ''),
        rank: zInfo.r,
        dist: eDist,
        maxDist: Math.max(1, eDist),
        hp: eHp,
        maxHp: eHp,
        agi: zInfo.agi,
        dmg: zInfo.dmg,
        sound: zInfo.sound,
        sfx: zInfo.sfx || 'bite',
        stun: 0,
        debuff: 0,
        dead: false
      };
    });

    let stoneBonus = 0;
    const learnedWithCharges = (cfg.learned || []).map(item => {
      const dar = D.DARS[item.darKey];
      const br = (dar && item.branchId) ? dar.branches.find(b => b.id === item.branchId) : null;
      const tp = br ? br.type : (dar ? dar.type : 'active');
      if (item.darKey === 'stone_skin' && !item.branchId) {
        stoneBonus += Math.round((1.0 + (item.lvl - 1) * 0.1) * 5);
      }
      const maxC = tp === 'passive' ? 0 : this.calcMaxCharges(item.lvl);
      return {
        darKey: item.darKey,
        branchId: item.branchId || '',
        lvl: item.lvl,
        charges: maxC,
        maxCharges: maxC,
        usedRound: false
      };
    });

    this.state = {
      mode: mode,
      loc: cfg.loc,
      round: 1,
      busy: false,
      finished: false,
      activeId: '',
      player: {
        name: arch.name,
        archKey: cfg.archKey,
        ico: arch.ico || '✨',
        lvl: lvl,
        rank: pRank,
        img: img,
        hp: pMaxHp,
        maxHp: pMaxHp,
        mana: pMaxMana,
        maxMana: pMaxMana,
        stats: stats,
        xpGained: { str: 0, agi: 0, spd: 0, end: 0, int: 0, spi: 0 },
        stat: statAvg,
        weap: weap,
        armCls: cfg.armCls,
        armFlat: (D.ARMOR_FLAT[cfg.armCls] || 0) + stoneBonus,
        skill: arch.skill,
        skillType: arch.skillType || 'active',
        skillUsed: false,
        phrase: arch.phrase,
        learned: learnedWithCharges,
        buff: 1,
        shieldHits: 0
      },
      enemies: enemies
    };
    return this.state;
  }
};

window.BSIM_UI = {
  learned: [
    { darKey: 'sonic', branchId: '', lvl: 15 },
    { darKey: 'tank', branchId: '', lvl: 15 }
  ],
  enemyRanks: Array.of(1, 3, 5),
  battlesCount: 0,

  wait(ms) {
    return new Promise(res => setTimeout(res, ms));
  },

  init() {
    const D = window.BSIM_DATA;
    const aSel = document.getElementById('sim-arch');
    if (aSel) {
      aSel.innerHTML = Object.keys(D.ARCHETYPES).map(k => '<option value="' + k + '">' + D.ARCHETYPES[k].name + '</option>').join('');
      aSel.value = 'kachok';
    }
    const eSel = document.getElementById('sim-erank');
    if (eSel) {
      eSel.innerHTML = D.Z_RANKS.map(z => '<option value="' + z.r + '">Р.' + z.r + ' ' + z.name + '</option>').join('');
      eSel.value = '5';
    }
    const dSel = document.getElementById('sim-dar');
    if (dSel) {
      dSel.innerHTML = Object.keys(D.DARS).map(k => '<option value="' + k + '">' + D.DARS[k].name + '</option>').join('');
      dSel.value = 'sonic';
    }
    this.syncSexByArch();
    this.syncBranches();
    this.renderSetupLists();
  },

  syncSexByArch() {
    const D = window.BSIM_DATA;
    const aKey = (document.getElementById('sim-arch') || {}).value || 'kachok';
    const sSel = document.getElementById('sim-sex');
    const arch = D.ARCHETYPES[aKey];
    if (!sSel || !arch) return;
    if (arch.sex === 'f') {
      sSel.value = 'f';
      sSel.disabled = true;
    } else if (arch.sex === 'm') {
      sSel.value = 'm';
      sSel.disabled = true;
    } else {
      sSel.disabled = false;
    }
  },

  syncBranches() {
    const D = window.BSIM_DATA;
    const dKey = (document.getElementById('sim-dar') || {}).value || '';
    const bSel = document.getElementById('sim-branch');
    if (!bSel || !D.DARS[dKey]) return;
    bSel.innerHTML = '<option value="">[База] ' + D.DARS[dKey].name + '</option>' +
      D.DARS[dKey].branches.map(b => '<option value="' + b.id + '">[Ветка] ' + b.name + '</option>').join('');
  },

  addLearnedGift() {
    const dKey = (document.getElementById('sim-dar') || {}).value || '';
    const branchId = (document.getElementById('sim-branch') || {}).value || '';
    const lvl = Math.max(1, Math.min(30, Number((document.getElementById('sim-darlvl') || {}).value) || 1));
    if (!dKey) return;
    const exists = this.learned.find(x => x.darKey === dKey && x.branchId === branchId);
    if (exists) exists.lvl = lvl;
    else this.learned.push({ darKey: dKey, branchId: branchId, lvl: lvl });
    this.renderSetupLists();
  },

  removeLearned(idx) {
    this.learned.splice(idx, 1);
    this.renderSetupLists();
  },

  addEnemyToRoster() {
    if (this.enemyRanks.length >= 6) return;
    const r = Number((document.getElementById('sim-erank') || {}).value) || 0;
    this.enemyRanks.push(r);
    this.renderSetupLists();
  },

  removeEnemyRoster(idx) {
    if (this.enemyRanks.length <= 1) return;
    this.enemyRanks.splice(idx, 1);
    this.renderSetupLists();
  },

  renderSetupLists() {
    const D = window.BSIM_DATA;
    const lBox = document.getElementById('learned-list');
    if (lBox) {
      if (!this.learned.length) {
        lBox.innerHTML = '<div style="font-size:10px;color:#7a6060;">Дары не выбраны (доступен только навык архетипа).</div>';
      } else {
        lBox.innerHTML = this.learned.map((item, idx) => {
          const dar = D.DARS[item.darKey];
          const br = item.branchId ? dar.branches.find(b => b.id === item.branchId) : null;
          const title = br ? (dar.name + ' → ' + br.name) : dar.name;
          const tp = br ? br.type : dar.type;
          const tag = tp === 'passive' ? 'ПАССИВ' : (tp === 'trigger' ? 'ТРИГГЕР' : 'АКТИВ');
          const maxC = tp === 'passive' ? '∞' : (window.STIKS_COMBAT_CORE.calcMaxCharges(item.lvl) + ' зар.');
          return '<div class="chip-row"><span>🧬 <b>' + title + '</b> (Ур.' + item.lvl + ') [' + tag + ' • ' + maxC + ']</span><button class="btn btn-sm" onclick="BSIM_UI.removeLearned(' + idx + ')">✖</button></div>';
        }).join('');
      }
    }
    const eBox = document.getElementById('enemy-roster-list');
    if (eBox) {
      eBox.innerHTML = this.enemyRanks.map((r, idx) => {
        const z = D.Z_RANKS.find(x => x.r === r) || D.Z_RANKS.at(0);
        return '<div class="chip-row"><span>🧟 <b>Р.' + z.r + ' ' + z.name + '</b> (ОЗ: ' + z.hp + ', Ур.' + z.minLvl + '-' + z.maxLvl + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(' + idx + ')">✖</button></div>';
      }).join('');
    }
  },

  showSetup() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (st && st.busy) return;
    document.getElementById('screen-battle').classList.add('hidden');
    document.getElementById('screen-setup').classList.remove('hidden');
    document.getElementById('btn-mode-toggle').classList.add('hidden');
  },

  enterBattle() {
    if (!this.enemyRanks.length) this.enemyRanks = new Array(1).fill(0);
    if (this.battlesCount > 0 && window.BSIM_AUDIO) {
      window.BSIM_AUDIO.nextTrack(false);
    }
    this.battlesCount++;

    const cfg = {
      mode: (document.getElementById('sim-mode') || {}).value || 'sandbox',
      loc: (document.getElementById('sim-loc') || {}).value || 'city',
      archKey: (document.getElementById('sim-arch') || {}).value || 'kachok',
      sex: (document.getElementById('sim-sex') || {}).value || 'm',
      lvl: Number((document.getElementById('sim-lvl') || {}).value) || 15,
      weapKey: (document.getElementById('sim-weap') || {}).value || 'gun_2',
      armCls: Number((document.getElementById('sim-armor') || {}).value) || 2,
      learned: this.learned,
      enemyRanks: this.enemyRanks
    };
    const st = window.STIKS_COMBAT_CORE.start(cfg);
    document.getElementById('screen-setup').classList.add('hidden');
    document.getElementById('screen-battle').classList.remove('hidden');
    document.getElementById('btn-mode-toggle').classList.remove('hidden');

    const refillBtn = document.getElementById('btn-refill-mana');
    if (refillBtn) {
      if (st.mode === 'game') refillBtn.classList.add('hidden');
      else refillBtn.classList.remove('hidden');
    }

    const svg = document.getElementById('stage-bg-svg');
    if (svg) svg.innerHTML = window.BSIM_DATA.getSceneBgSvg(cfg.loc);
    const feed = document.getElementById('sim-feed');
    if (feed) feed.innerHTML = '';
    this.renderBattle();
    const modeLbl = st.mode === 'game' ? 'РЕАЛЬНЫЙ БОЙ (ЯДРО)' : 'ПЕСОЧНИЦА (1M HP)';
    const distInfo = st.enemies.map(e => e.name + ' (' + e.dist + ' х.)').join(', ');
    this.log('⚔️ Бой #' + this.battlesCount + ' [' + modeLbl + '] | Ур.' + cfg.lvl + ' (усл. Ранг ' + st.player.rank + ') | Дистанция: ' + distInfo);
  },

  refillMana() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (!st || st.busy || st.mode === 'game') return;
    st.player.mana = st.player.maxMana;
    st.player.learned.forEach(item => { item.charges = item.maxCharges; item.usedRound = false; });
    window.BSIM_AUDIO.playSfx('dar');
    this.popBack('u-player', true, '🔮 Мана и заряды 100%', 'float-skill');
    this.log('🔮 Мана и заряды всех Даров восполнены до 100%!');
    this.renderBattle();
  },

  log(html) {
    const feed = document.getElementById('sim-feed');
    if (!feed) return;
    const d = document.createElement('div');
    d.className = 'feed-line';
    d.innerHTML = html;
    feed.appendChild(d);
    feed.scrollTop = feed.scrollHeight;
  },

  showSkillBanner(ico, title, shout) {
    const layer = document.getElementById('stage-floats');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'skill-banner';
    el.innerHTML = '<div class="skill-banner-ico">' + ico + '</div><div class="skill-banner-title">' + title + '</div><div class="skill-banner-sub">«' + shout + '»</div>';
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 1650);
  },

  popBack(unitDomId, isLeftSide, txt, cls) {
    const layer = document.getElementById('stage-floats');
    const unit = document.getElementById(unitDomId);
    const stage = document.getElementById('combat-stage');
    if (!layer || !unit || !stage) return;
    const uRect = unit.getBoundingClientRect();
    const sRect = stage.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'float-pop ' + cls;
    el.textContent = txt;
    el.style.top = Math.max(20, Math.round(uRect.top - sRect.top - 4)) + 'px';
    if (isLeftSide) {
      el.style.left = Math.max(4, Math.round(uRect.left - sRect.left - 6)) + 'px';
    } else {
      el.style.right = Math.max(4, Math.round(sRect.right - uRect.right - 6)) + 'px';
    }
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 1500);
  },

  setButtonsDisabled(flag) {
    const box = document.getElementById('screen-battle');
    const st = window.STIKS_COMBAT_CORE.state;
    if (!box || !st) return;
    box.querySelectorAll('button').forEach(b => {
      if (st.finished) {
        b.disabled = true;
      } else if (b.id === 'btn-skill-act' && st.player.skillUsed) {
        b.disabled = true;
      } else if (b.dataset && b.dataset.darIdx !== undefined) {
        const dItem = st.player.learned.at(Number(b.dataset.darIdx));
        const noChg = dItem && dItem.maxCharges > 0 && dItem.charges <= 0;
        b.disabled = flag || (dItem && dItem.usedRound) || noChg;
      } else {
        b.disabled = flag;
      }
    });
  },

  renderBattle() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (!st) return;
    const D = window.BSIM_DATA;
    const p = st.player;

    const colA = document.getElementById('col-allies');
    const colE = document.getElementById('col-enemies');
    if (colA) {
      colA.style.left = '4%';
      const pFb = encodeURIComponent(D.getRankFallbackSvg(p.rank, true));
      const actCls = st.activeId === 'u-player' ? ' active-turn' : '';
      const pDeadCls = p.hp <= 0 ? ' dead' : '';
      const pPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
      colA.innerHTML = '<div id="u-player" class="mini-unit ally' + actCls + pDeadCls + '"><div class="mini-pic"><img src="' + p.img + '" onerror="this.onerror=null;this.src=\'data:image/svg+xml;utf8,' + pFb + '\';"></div><div class="mini-meta"><div class="mini-lbl">' + p.name + '</div><div class="mini-bar"><div class="mini-fill ally" style="width:' + pPct + '%;"></div></div></div></div>';
    }
    if (colE) {
      colE.style.right = '2%';
      colE.style.width = '64%';
      colE.innerHTML = st.enemies.map(en => {
        const eFb = encodeURIComponent(D.getRankFallbackSvg(en.rank, false));
        const ratio = en.maxDist > 0 ? Math.max(0, Math.min(1, en.dist / en.maxDist)) : 0;
        const rPct = en.dist <= 0 ? 52 : Math.round(2 + (1 - ratio) * 44);
        const actCls = st.activeId === ('u-' + en.id) ? ' active-turn' : '';
        const deadCls = en.dead ? ' dead' : '';
        const stunCls = (!en.dead && en.stun > 0) ? ' stun' : ((!en.dead && en.debuff > 0) ? ' debuff' : '');
        let topBadge = '';
        if (!en.dead && en.stun > 0) topBadge = '<div class="stun-tag">💫 ОГЛУШЁН (' + en.stun + ')</div>';
        else if (!en.dead && en.debuff > 0) topBadge = '<div class="debuff-tag">⬇️ ДЕБАФ -25% (' + en.debuff + ')</div>';
        const distTag = en.dead ? ' [💀]' : (en.dist > 0 ? (' [' + en.dist + 'х]') : ' [УПОР]');
        const ePct = Math.max(0, Math.min(100, Math.round((en.hp / Math.max(1, en.maxHp)) * 100)));
        return '<div class="enemy-lane"><div id="u-' + en.id + '" class="mini-unit enemy' + actCls + stunCls + deadCls + '" style="right:' + rPct + '%;">' + topBadge + '<div class="mini-pic"><img src="data:image/svg+xml;utf8,' + eFb + '"></div><div class="mini-meta"><div class="mini-lbl">' + en.name + '<span class="dist-mini">' + distTag + '</span></div><div class="mini-bar"><div class="mini-fill" style="width:' + ePct + '%;"></div></div></div></div></div>';
      }).join('');
    }

    const distEl = document.getElementById('stage-dist');
    if (distEl) {
      const aliveCnt = st.enemies.filter(e => !e.dead).length;
      const closeCnt = st.enemies.filter(e => !e.dead && e.dist <= 0).length;
      if (st.finished) {
        distEl.textContent = p.hp > 0 ? '🏆 БОЙ ЗАВЕРШЁН (ПОБЕДА)' : '💀 БОЙ ЗАВЕРШЁН (ПОРАЖЕНИЕ)';
      } else {
        distEl.textContent = st.busy ? ('Раунд ' + st.round + ' • Идёт обмен ударами...') : ('Раунд ' + st.round + ' • Живых: ' + aliveCnt + ' (В упор: ' + closeCnt + ')');
      }
    }

    const bars = document.getElementById('sim-bars');
    if (bars) {
      const hpTxt = st.mode === 'game' ? (p.hp + '/' + p.maxHp) : p.hp.toLocaleString('ru-RU');
      bars.innerHTML = '<div>❤️ ОЗ: <b>' + hpTxt + '</b></div><div>🔮 Мана: <b>' + p.mana + '/' + p.maxMana + '</b></div><div>🛡 Броня: <b>' + p.armFlat + ' (Р' + p.armCls + ')</b></div>';
    }

    const xpStrip = document.getElementById('sim-xp-strip');
    if (xpStrip) {
      const names = { str: 'Сил', agi: 'Ловк', spd: 'Скор', end: 'Вын', int: 'Инт', spi: 'Дух' };
      const parts = Object.keys(names).map(k => {
        const g = p.xpGained[k] || 0;
        const gStr = g > 0 ? (' <b style="color:#4ade80;">(+' + g + ')</b>') : '';
        return names[k] + ':' + p.stats[k] + gStr;
      });
      xpStrip.innerHTML = '<span>📈 Статы: ' + parts.join(' • ') + '</span>';
    }

    const abBox = document.getElementById('battle-abilities');
    if (abBox) {
      let abHtml = '';
      if (p.skillType === 'trigger' || p.skillType === 'passive') {
        abHtml += '<div id="badge-skill" class="passive-badge"><span>' + p.ico + ' [Триггер] ' + p.skill + '</span><span>АВТО</span></div>';
      } else {
        const usedTxt = p.skillUsed ? ' (Использовано)' : ' (Бонус)';
        abHtml += '<button id="btn-skill-act" class="btn" style="text-align:left;" onclick="BSIM_UI.actSkill()">' + p.ico + ' [Навык] ' + p.skill + usedTxt + '</button>';
      }
      p.learned.forEach((item, idx) => {
        const dar = D.DARS[item.darKey];
        if (!dar) return;
        const br = item.branchId ? dar.branches.find(b => b.id === item.branchId) : null;
        const title = br ? br.name : dar.name;
        const tp = br ? br.type : dar.type;
        const pct = window.STIKS_COMBAT_CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
        const cost = Math.floor(p.maxMana * (pct / 100));
        const chgTxt = item.maxCharges > 0 ? (' [' + item.charges + '/' + item.maxCharges + ']') : ' [∞]';
        if (tp === 'passive' || tp === 'trigger') {
          const emptyCls = (item.maxCharges > 0 && item.charges <= 0) ? ' empty' : '';
          abHtml += '<div id="badge-dar-' + idx + '" class="passive-badge' + emptyCls + '"><span>🧬 [' + (tp === 'trigger' ? 'Триггер' : 'Пассив') + '] ' + title + ' (Ур.' + item.lvl + ')' + chgTxt + '</span><span>' + (cost > 0 ? cost + ' м.' : '0%') + '</span></div>';
        } else {
          const rTxt = item.usedRound ? ' • Готово в след. р.' : (' • ' + cost + ' м. (Без траты атаки)');
          abHtml += '<button data-dar-idx="' + idx + '" class="btn btn-dar" onclick="BSIM_UI.actLearned(' + idx + ')">🧬 ' + title + ' (Ур.' + item.lvl + chgTxt + rTxt + ')</button>';
        }
      });
      abBox.innerHTML = abHtml;
    }
    this.setButtonsDisabled(st.busy);
  },

  getTargetsPool() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (!st || !st.enemies.length) return [];
    const alive = st.enemies.filter(e => !e.dead);
    if (!alive.length) return [];
    const sorted = alive.slice().sort((a, b) => a.dist - b.dist);
    if (!st.player.weap.isGun) {
      const close = sorted.filter(e => e.dist <= 0);
      return close.length ? close : sorted.slice(0, 1);
    }
    return sorted;
  },

  checkBattleEnd() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (!st || st.mode !== 'game' || st.finished) return false;
    const alive = st.enemies.filter(e => !e.dead);
    if (!alive.length) {
      st.finished = true;
      st.busy = false;
      st.activeId = '';
      this.log('🏆 <b>ПОБЕДА!</b> Все противники уничтожены!');
      this.renderBattle();
      return true;
    }
    if (st.player.hp <= 0) {
      st.finished = true;
      st.busy = false;
      st.activeId = '';
      this.log('💀 <b>ПОРАЖЕНИЕ!</b> ' + st.player.name + ' пал в бою.');
      this.renderBattle();
      return true;
    }
    return false;
  },

  async actAttack() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (!st || st.busy || st.finished) return;
    const p = st.player;
    const pool = this.getTargetsPool();
    if (!pool.length) return;

    st.busy = true;
    st.activeId = 'u-player';
    this.renderBattle();

    let reroll = true;
    let combo = 0;
    while (reroll && combo < 5) {
      reroll = false;
      combo++;
      const curPool = this.getTargetsPool();
      if (!curPool.length) break;

      const d1 = Math.floor(Math.random() * 6) + 1;
      const d2 = Math.floor(Math.random() * 6) + 1;
      const isDouble = (d1 === d2);
      const isCritLuck = (d1 === 1 && d2 === 1);
      const isCritFail = (d1 === 6 && d2 === 6);

      if (isDouble) {
        window.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);
      }

      if (isCritFail) {
        window.BSIM_AUDIO.playSfx('bite');
        this.popBack('u-player', true, '🎲 [6-6] ОСЕЧКА!', 'float-crit');
        this.log('💀 Бросок <b>[6-6] КРИТ НЕУДАЧИ</b>: срыв атаки / осечка!');
        await this.wait(1400);
        break;
      }

      const targets = curPool.slice(0, Math.min(d1, curPool.length));
      const dblTag = isCritLuck ? ' <span style="color:#ff4444;">[1-1 КРИТ УДАЧИ + ПЕРЕБРОС!]</span>' : (isDouble ? ' <span style="color:#ffd54f;">[ДУБЛЬ ' + d1 + '-' + d2 + ' → ПЕРЕБРОС!]</span>' : '');
      this.log('🎲 <b>' + p.name + '</b> бросок <b>[' + d1 + '-' + d2 + ']</b> (целей: ' + targets.length + ', сила +' + d2 + ')' + dblTag);

      for (let t = 0; t < targets.length; t++) {
        const trg = targets.at(t);
        if (trg.dead) continue;
        const mult = window.STIKS_COMBAT_CORE.getMult(p.weap.cls, trg.rank);
        const statAdd = Math.round((p.weap.isGun ? p.stats.agi * 0.25 : p.stats.str * 0.35));
        const base = p.weap.dmg + d2 + statAdd;
        let dmg = Math.max(1, Math.round(base * mult * p.buff * (isCritLuck ? 2.0 : 1)));

        if (st.mode === 'game') {
          trg.hp = Math.max(0, trg.hp - dmg);
          if (trg.hp <= 0) trg.dead = true;
        } else {
          trg.hp = Math.max(1, trg.hp - dmg);
        }

        const xpStat = p.weap.isGun ? 'agi' : 'str';
        const xpGain = window.STIKS_COMBAT_CORE.grantCombatXp(xpStat, 1);
        const xpLbl = p.weap.isGun ? 'Ловк' : 'Сил';

        window.BSIM_AUDIO.playSfx(isCritLuck ? 'crit' : p.weap.sfx);
        this.popBack('u-player', true, p.weap.sound, 'float-sfx');
        this.popBack('u-' + trg.id, false, '-' + dmg + (trg.dead ? ' 💀' : (isCritLuck ? ' КРИТ!' : '')), (isCritLuck || trg.dead) ? 'float-crit' : 'float-dmg');
        this.log('↳ ' + p.weap.sound + ' <b>' + trg.name + '</b> [Р' + trg.rank + ']: (ор.' + p.weap.dmg + ' + куб.' + d2 + ' + стат.' + statAdd + ') × ' + mult + ' = <b>-' + dmg + '</b> (ОЗ: ' + trg.hp + ') <span style="color:#6ee794;">[+' + xpGain + ' ' + xpLbl + ']</span>');
        this.renderBattle();
        if (this.checkBattleEnd()) return;
        if (t < targets.length - 1) await this.wait(260);
      }

      await this.wait(1300);
      if (isDouble) reroll = true;
    }

    if (this.checkBattleEnd()) return;
    await this.runEnemiesTurn();
  },

  actSkill() {
    const st = window.STIKS_COMBAT_CORE.state;
    if (!st || st.busy || st.finished || st.player.skillUsed) return;
    const p = st.player;
    const pool = this.getTargetsPool();
    if (!pool.length) return;

    if (p.archKey === 'stab_nickolay' || p.archKey === 'stab_nataly' || p.archKey === 'stab_mary') {
      p.skillUsed = true;
      window.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);
      window.BSIM_AUDIO.playSfx('shout');
      this.showSkillBanner(p.ico, p.skill, p.phrase);

      if (p.archKey === 'stab_nickolay') {
        const trg = pool.at(0);
        const dmg = Math.max(10, Math.round(((p.stats.str || 18) * 1.6 + (p.stats.end || 16) * 1.4) * p.buff));
        if (st.mode === 'game') { trg.hp = Math.max(0, trg.hp - dmg); if (trg.hp <= 0) trg.dead = true; }
        else trg.hp = Math.max(1, trg.hp - dmg);
        const stunTurns = trg.rank <= p.rank ? 2 : 1;
        if (!trg.dead) trg.stun = Math.max(trg.stun || 0, stunTurns);
        p.shieldHits += 2;
        if (Array.isArray(st.allies)) st.allies.forEach(a => { if (a && a.hp > 0 && a !== p) a.shieldHits = (a.shieldHits || 0) + 1; });
        this.popBack('u-' + trg.id, false, '-' + dmg + (trg.dead ? ' 💀' : ' 💫СТАН ' + stunTurns + 'р'), 'float-crit');
        this.popBack('u-player', true, '🔨 Бастион (+2 уд.)', 'float-skill');
        this.log('🔨 <b>[Чугунный аргумент]</b>: удар -' + dmg + ' по <b>' + trg.name + '</b>, стан <b>' + stunTurns + ' р.</b> (без ограничений!) и щит отряду!');
      } else if (p.archKey === 'stab_nataly') {
        const alive = st.enemies.filter(e => !e.dead);
        const top = alive.slice().sort((a, b) => (b.rank - a.rank) || (b.hp - a.hp)).at(0);
        if (top) {
          if (top.rank - p.rank <= 1) {
            top.charmedAlly = true;
            this.popBack('u-' + top.id, false, '👁️ УСМИРЁН (БЬЁТ СВОИХ!)', 'float-crit');
            this.log('👁️ <b>[Взгляд Хозяйки Стаба]</b>: <b>' + top.name + '</b> усмирён и бьёт своих!');
          } else {
            top.stun = Math.max(top.stun || 0, 2);
            top.debuff = Math.max(top.debuff || 0, 2);
            this.popBack('u-' + top.id, false, '👁️ СТУПОР (2р + -25%)', 'float-crit');
            this.log('👁️ <b>[Взгляд Хозяйки Стаба]</b>: босс <b>' + top.name + '</b> в ступоре на 2 раунда!');
          }
        }
        const team = (Array.isArray(st.allies) && st.allies.length) ? st.allies : Array.of(p);
        team.forEach(a => { if (a && a.hp > 0) a.mana = Math.min(a.maxMana, a.mana + Math.max(6, Math.round(a.maxMana * 0.30))); });
        this.popBack('u-player', true, '👁️ +30% маны отряду', 'float-skill');
      } else if (p.archKey === 'stab_mary') {
        const hitDmg = Math.max(5, Math.round(((p.stats.agi || 18) * 0.65 + (p.stats.spd || 18) * 0.65) * p.buff));
        for (let k = 0; k < 5; k++) {
          const cur = st.enemies.filter(e => !e.dead);
          if (!cur.length) break;
          const t = cur.at(k % cur.length);
          if (st.mode === 'game') { t.hp = Math.max(0, t.hp - hitDmg); if (t.hp <= 0) t.dead = true; }
          else t.hp = Math.max(1, t.hp - hitDmg);
          if (!t.dead) t.stun = Math.max(t.stun || 0, 1);
          this.popBack('u-' + t.id, false, '⚡ -' + hitDmg + (t.dead ? ' 💀' : ' 💫'), 'float-crit');
        }
        this.popBack('u-player', true, '⚡ 5 ударов!', 'float-skill');
        this.log('⚡ <b>[Раньше, чем моргнёшь]</b>: Мэри нанесла 5 безответных ударов по ' + hitDmg + ' и оглушила цели!');
      }

      this.renderBattle();
      this.checkBattleEnd();
      return;
    }

    p.skillUsed = true;
    const trg = pool.at(0);
    const dmg = Math.round((p.weap.dmg * 1.2 + p.stats.spi * 0.8) * p.buff);
    if (st.mode === 'game') {
      trg.hp = Math.max(0, trg.hp - dmg);
      if (trg.hp <= 0) trg.dead = true;
    } else {
      trg.hp = Math.max(1, trg.hp - dmg);
    }

    const isStronger = trg.rank > p.rank;
    if (!trg.dead) {
      if (isStronger) trg.debuff = Math.max(trg.debuff, 2);
      else trg.stun = Math.max(trg.stun, 1);
    }
    const spiGain = window.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);

    window.BSIM_AUDIO.playSfx('shout');
    this.showSkillBanner(p.ico, p.skill, p.phrase);
    const ccPop = trg.dead ? ' 💀' : (isStronger ? ' ⬇️ДЕБАФ' : ' 💫СТАН');
    this.popBack('u-' + trg.id, false, '-' + dmg + ccPop, 'float-crit');
    const ccLog = trg.dead ? 'враг повержен!' : (isStronger ? 'сильный враг устоял от стана → <b>Дебаф -25%</b>!' : 'оглушён!');
    this.log('🗣️ <b>' + p.name + '</b> кричит: «<b>' + p.phrase + '</b>» → <b>[' + p.skill + ']</b> (бонус): <b>' + trg.name + '</b> (-' + dmg + ', ' + ccLog + ') <span style="color:#6ee794;">[+' + spiGain + ' Дух]</span>');
    this.renderBattle();
    this.checkBattleEnd();
  },

  async actLearned(idx) {
    const st = window.STIKS_COMBAT_CORE.state;
    const D = window.BSIM_DATA;
    if (!st || st.busy || st.finished || !st.player.learned.at(idx)) return;
    const p = st.player;
    const item = p.learned.at(idx);
    if (item.usedRound) return;

    const dar = D.DARS[item.darKey];
    const br = item.branchId ? dar.branches.find(b => b.id === item.branchId) : null;
    const title = br ? br.name : dar.name;

    if (item.maxCharges > 0 && item.charges <= 0) {
      this.popBack('u-player', true, '❌ Заряды 0/' + item.maxCharges, 'float-crit');
      this.log('❌ Заряды Дара <b>[' + title + ']</b> на этот бой исчерпаны!');
      return;
    }

    const pct = window.STIKS_COMBAT_CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
    const cost = Math.floor(p.maxMana * (pct / 100));
    if (p.mana < cost) {
      this.popBack('u-player', true, '❌ Мало маны!', 'float-crit');
      this.log('❌ Не хватает маны на <b>[' + title + ']</b> (нужно ' + cost + ').');
      return;
    }

    st.busy = true;
    st.activeId = 'u-player';
    p.mana -= cost;
    item.usedRound = true;
    if (item.maxCharges > 0) item.charges--;
    const spiGain = window.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);
    this.renderBattle();

    const alive = st.enemies.filter(e => !e.dead);
    const intMult = 1 + Math.floor((p.stats.int || 10) / 20) * 0.01;

    if (item.darKey === 'illusionist' && !item.branchId) {
      window.BSIM_AUDIO.playSfx('dar');
      this.showSkillBanner('🃏', 'Иллюзионист: 36 Карт!', 'Колода веером по врагам!');
      const suits = Array.of('♠️', '♥️', '♦️', '♣️');
      const cardDmg = Math.max(2, Math.round((4 + p.stats.int * 0.16 + item.lvl * 0.65) * intMult));
      const tally = {};
      alive.forEach(e => { tally[e.id] = { name: e.name, hits: 0, total: 0 }; });

      for (let c = 0; c < 36; c++) {
        const curAlive = st.enemies.filter(e => !e.dead);
        if (!curAlive.length) break;
        const en = curAlive.at(Math.floor(Math.random() * curAlive.length));
        if (st.mode === 'game') {
          en.hp = Math.max(0, en.hp - cardDmg);
          if (en.hp <= 0) en.dead = true;
        } else {
          en.hp = Math.max(1, en.hp - cardDmg);
        }
        tally[en.id].hits++;
        tally[en.id].total += cardDmg;
        if (c % 2 === 0) window.BSIM_AUDIO.playSfx('card');
        if (c % 3 === 0) {
          this.popBack('u-' + en.id, false, suits.at(c % 4) + ' -' + cardDmg + (en.dead ? ' 💀' : ''), 'float-dmg');
        }
        await this.wait(38);
      }

      const summary = Object.values(tally).filter(x => x.hits > 0).map(x => '<b>' + x.name + '</b>: ' + x.hits + ' карт (-' + x.total + ')').join(', ');
      this.log('🃏 Дар <b>[Иллюзионист: 36 карт]</b> (Ур.' + item.lvl + ', -' + cost + ' м., зар. ' + item.charges + '/' + item.maxCharges + ') → ' + summary + ' <span style="color:#6ee794;">[+' + spiGain + ' Дух]</span>');
      st.activeId = '';
      st.busy = false;
      this.renderBattle();
      this.checkBattleEnd();
      return;
    }

    if (item.darKey === 'sonic' && !item.branchId) {
      window.BSIM_AUDIO.playSfx('dar');
      this.showSkillBanner('🔊', 'Соник: Акустический удар!', 'Ударная волна по врагам!');
      const ratio = (Math.max(1, Math.min(30, item.lvl)) - 1) / 29;
      const pctMult = 1.5 + ratio * 1.5;
      const baseWave = Math.round((20 + p.stats.spi * 0.9) * pctMult * intMult);
      const resLines = [];

      alive.forEach(en => {
        const diff = en.rank - p.rank;
        if (diff <= 1) {
          const stunR = diff < 0 ? 3 : (diff === 0 ? 2 : 1);
          const lightDmg = Math.max(2, Math.round(baseWave * 0.35));
          if (st.mode === 'game') {
            en.hp = Math.max(0, en.hp - lightDmg);
            if (en.hp <= 0) en.dead = true;
          } else {
            en.hp = Math.max(1, en.hp - lightDmg);
          }
          if (!en.dead) en.stun = Math.max(en.stun, stunR);
          this.popBack('u-' + en.id, false, '-' + lightDmg + (en.dead ? ' 💀' : ' 💫СТАН ' + stunR + 'р'), 'float-crit');
          resLines.push('<b>' + en.name + '</b> [Р' + en.rank + ']: -' + lightDmg + ' + стан ' + stunR + 'р');
        } else {
          const dmg = baseWave;
          if (st.mode === 'game') {
            en.hp = Math.max(0, en.hp - dmg);
            if (en.hp <= 0) en.dead = true;
          } else {
            en.hp = Math.max(1, en.hp - dmg);
          }
          if (!en.dead) en.debuff = Math.max(en.debuff, 2);
          this.popBack('u-' + en.id, false, '-' + dmg + (en.dead ? ' 💀' : ' ⬇️ДЕБАФ'), 'float-skill');
          resLines.push('<b>' + en.name + '</b> [Р' + en.rank + ', сильнее!]: устоял от стана → <b>-' + dmg + '</b> + <b>Дебаф -25%</b>');
        }
      });

      this.log('🔊 Дар <b>[Соник]</b> (Ур.' + item.lvl + ', -' + cost + ' м., зар. ' + item.charges + '/' + item.maxCharges + ', атака свободна!): ' + resLines.join('; ') + ' <span style="color:#6ee794;">[+' + spiGain + ' Дух]</span>');
      st.activeId = '';
      st.busy = false;
      this.renderBattle();
      this.checkBattleEnd();
      return;
    }

    window.BSIM_AUDIO.playSfx('dar');
    this.showSkillBanner('🧬', title + ' (Ур.' + item.lvl + ')', 'Активация Дара Улья!');
    const dmg = Math.round((55 + p.stats.int * 1.1) * (1 + item.lvl * 0.08) * intMult);
    const hasControl = (item.darKey === 'ice_master' || item.darKey === 'mentalist' || item.darKey === 'nymph' || item.darKey === 'gigolo_gift' || item.darKey === 'hive_child');
    const isShield = (item.darKey === 'stone_skin' || (item.darKey === 'fire_master' && item.branchId === 'b1') || (item.darKey === 'ice_master' && item.branchId === 'b1'));

    const isFieldOnly = (
      (item.darKey === 'stealth' && (!item.branchId || item.branchId === 'b3')) ||
      (item.darKey === 'tank' && (item.branchId === 'b2' || item.branchId === 'b3')) ||
      (item.darKey === 'clockstopper' && item.branchId === 'b2') ||
      (item.darKey === 'sense' && (!item.branchId || item.branchId === 'b2')) ||
      (item.darKey === 'sonic' && item.branchId === 'b2') ||
      (item.darKey === 'hive_child' && item.branchId === 'b2') ||
      (item.darKey === 'healer' && item.branchId === 'b1')
    );
    const isStealth = (item.darKey === 'stealth' && (item.branchId === 'b1' || item.branchId === 'b2'));
    const isHeal = (item.darKey === 'healer' && !item.branchId);
    const isRealShield = (isShield || item.darKey === 'tank');

    if (isFieldOnly) {
      p.mana = Math.min(p.maxMana, p.mana + cost);
      item.usedRound = false;
      if (item.maxCharges > 0) item.charges++;
      this.popBack('u-player', true, '🗺️ Только на карте!', 'float-skill');
      this.log('🗺️ Дар <b>[' + title + ']</b> применяется только на глобальной карте (мана и заряд возвращены)!');
    } else if (isStealth) {
      p.shieldHits += (item.branchId === 'b2' ? 2 : 1);
      this.popBack('u-player', true, '👻 Невидимость (+укл.)', 'float-skill');
      this.log('👻 Дар <b>[' + title + ']</b> (-' + cost + ' м.): боец скрыт от атак врагов (без урона)!');
    } else if (isHeal) {
      const healAmt = Math.max(10, Math.round(p.maxHp * (0.25 + (item.lvl / 30) * 0.75)));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      this.popBack('u-player', true, '💚 +' + healAmt + ' ОЗ', 'float-skill');
      this.log('🌿 Дар <b>[' + title + ']</b> (-' + cost + ' м.): восстановлено <b>+' + healAmt + ' ОЗ</b>!');
    } else if (isRealShield) {
      const hits = (item.darKey === 'tank' && !item.branchId) ? 1 : 2;
      p.shieldHits += hits;
      this.popBack('u-player', true, '🛡 Щит +' + hits + ' уд.', 'float-skill');
      this.log('🛡 Дар <b>[' + title + ']</b> (-' + cost + ' м.): активирован защитный барьер (+' + hits + ' уд., без урона врагам)!');
    } else {
      alive.forEach(en => {
        if (st.mode === 'game') {
          en.hp = Math.max(0, en.hp - dmg);
          if (en.hp <= 0) en.dead = true;
        } else {
          en.hp = Math.max(1, en.hp - dmg);
        }
        let tag = en.dead ? ' 💀' : '!';
        if (!en.dead && hasControl) {
          if (en.rank > p.rank) {
            en.debuff = Math.max(en.debuff, 2);
            tag = ' ⬇️ДЕБАФ';
          } else {
            en.stun = Math.max(en.stun, 1);
            tag = ' 💫СТАН';
          }
        }
        this.popBack('u-' + en.id, false, '-' + dmg + tag, 'float-crit');
      });
      this.log('🧬 Дар <b>[' + title + ']</b> (Ур.' + item.lvl + ', -' + cost + ' м., зар. ' + item.charges + '/' + item.maxCharges + ', атака свободна!): урон <b>-' + dmg + '</b>! <span style="color:#6ee794;">[+' + spiGain + ' Дух]</span>');
    }

    st.activeId = '';
    st.busy = false;
    this.renderBattle();
    this.checkBattleEnd();
  },

  tryTankTrigger(rawDmg) {
    const st = window.STIKS_COMBAT_CORE.state;
    const D = window.BSIM_DATA;
    const p = st.player;
    const tIdx = p.learned.findIndex(x => x.darKey === 'tank' || (x.darKey === 'gigantism' && x.branchId === 'b1'));
    if (tIdx < 0) return { blocked: false, dmg: rawDmg };

    if (st.mode === 'game' && rawDmg < Math.ceil(p.maxHp * 0.1)) {
      return { blocked: false, dmg: rawDmg };
    }

    const item = p.learned.at(tIdx);
    const dar = D.DARS[item.darKey];
    const br = item.branchId ? dar.branches.find(b => b.id === item.branchId) : null;
    const title = br ? br.name : dar.name;

    if (item.maxCharges > 0 && item.charges <= 0) {
      return { blocked: false, dmg: rawDmg, exhausted: true, title: title };
    }

    const pct = window.STIKS_COMBAT_CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
    const cost = Math.max(1, Math.floor(p.maxMana * (pct / 100)));
    if (p.mana < cost) return { blocked: false, dmg: rawDmg };

    p.mana -= cost;
    if (item.maxCharges > 0) item.charges--;
    const badge = document.getElementById('badge-dar-' + tIdx);
    if (badge) {
      badge.classList.add('flash');
      setTimeout(() => badge.classList.remove('flash'), 1200);
    }
    return { blocked: true, dmg: 0, cost: cost, title: title, left: item.charges, max: item.maxCharges };
  },

  async runEnemiesTurn() {
    const st = window.STIKS_COMBAT_CORE.state;
    const p = st.player;

    for (let i = 0; i < st.enemies.length; i++) {
      const en = st.enemies.at(i);
      if (en.dead) continue;
      st.activeId = 'u-' + en.id;
      this.renderBattle();

      if (en.charmedAlly) {
        const foe = st.enemies.find(e => !e.dead && !e.charmedAlly && e.id !== en.id);
        if (foe) {
          const cDmg = Math.max(2, Math.round(en.dmg || 8));
          if (st.mode === 'game') { foe.hp = Math.max(0, foe.hp - cDmg); if (foe.hp <= 0) foe.dead = true; }
          else foe.hp = Math.max(1, foe.hp - cDmg);
          this.popBack('u-' + foe.id, false, '👁️ Свой удар -' + cDmg + (foe.dead ? ' 💀' : ''), 'float-crit');
          this.log('👁️ Усмирённый <b>' + en.name + '</b> атакует своего (<b>' + foe.name + '</b>): <b>-' + cDmg + '</b>!');
          this.renderBattle();
          if (this.checkBattleEnd()) return;
          await this.wait(1100);
        }
        continue;
      }

      if (en.stun > 0) {
        en.stun--;
        this.popBack('u-' + en.id, false, '💫 Оглушён', 'float-skill');
        this.log('💫 <b>' + en.name + '</b> оглушён и пропускает ход (осталось: ' + en.stun + ').');
        this.renderBattle();
        await this.wait(1500);
        continue;
      }

      if (en.dist > 0) {
        en.dist = Math.max(0, en.dist - 1);
        this.popBack('u-' + en.id, false, en.dist === 0 ? '⚡ В УПОР!' : ('🏃 Шаг (' + en.dist + 'х)'), 'float-sfx');
        this.log('🏃 <b>' + en.name + '</b> бежит вперёд → дистанция: <b>' + (en.dist === 0 ? 'В УПОР!' : (en.dist + ' х.')) + '</b>');
        this.renderBattle();
        await this.wait(1500);
      } else {
        const debuffMult = en.debuff > 0 ? 0.75 : 1;
        if (en.debuff > 0) en.debuff--;
        const effDmg = Math.max(1, Math.round(en.dmg * debuffMult));
        const raw = Math.max(1, effDmg - p.armFlat);

        if (p.shieldHits > 0) {
          p.shieldHits--;
          window.BSIM_AUDIO.playSfx('dar');
          this.popBack('u-player', true, '🛡 Барьер!', 'float-skill');
          this.log('🛡 Барьер Дара полностью поглотил удар <b>' + en.name + '</b> (осталось ударов: ' + p.shieldHits + ').');
        } else {
          const trig = this.tryTankTrigger(raw);
          if (trig.blocked) {
            window.BSIM_AUDIO.playSfx('dar');
            this.popBack('u-' + en.id, false, en.sound, 'float-sfx');
            this.popBack('u-player', true, '🛡 ТАНК! (' + trig.left + '/' + trig.max + ')', 'float-skill');
            this.log('🛡 Триггер <b>[' + trig.title + ']</b> перехватил удар <b>' + en.name + '</b> (' + effDmg + ' − броня ' + p.armFlat + ' = ' + raw + ') за <b>' + trig.cost + ' маны</b> (зарядов: <b>' + trig.left + '/' + trig.max + '</b>)!');
          } else {
            if (st.mode === 'game') {
              p.hp = Math.max(0, p.hp - raw);
            } else {
              p.hp = Math.max(1, p.hp - raw);
            }
            const endGain = window.STIKS_COMBAT_CORE.grantCombatXp('end', 1);
            window.BSIM_AUDIO.playSfx(en.sfx || 'bite');
            this.popBack('u-' + en.id, false, en.sound, 'float-sfx');
            this.popBack('u-player', true, '-' + raw, 'float-dmg');
            const exTxt = trig.exhausted ? ' <i>(заряды Танка исчерпаны)</i>' : '';
            const dbTxt = debuffMult < 1 ? ' [дебаф -25%]' : '';
            this.log(en.sound + ' <b>' + en.name + '</b>' + dbTxt + ': база ' + effDmg + ' − броня (' + p.armFlat + ') = <b>-' + raw + '</b> <span style="color:#6ee794;">[+' + endGain + ' Вын]</span>' + exTxt);
          }
        }
        this.renderBattle();
        if (this.checkBattleEnd()) return;
        await this.wait(1700);
      }
    }

    p.learned.forEach(item => { item.usedRound = false; });
    st.activeId = '';
    st.busy = false;
    st.round++;
    this.renderBattle();
  }
};

(function() {
  const UI = window.BSIM_UI;
  const CORE = window.STIKS_COMBAT_CORE;
  if (!UI || !CORE) return;

  const origRender = UI.renderBattle.bind(UI);
  UI.renderBattle = function() {
    origRender();
    const st = CORE.state, p = st && st.player;
    if (!p || !Array.isArray(p.learned)) return;
    document.querySelectorAll('#battle-abilities button').forEach(btn => {
      const oc = String(btn.getAttribute('onclick') || '');
      const m = oc.match(/actLearned\((\d+)\)/);
      if (!m) return;
      const it = p.learned.at(Number(m.at(1)));
      if (it && (it.isLegendaryDar || Number(it.lvl) > 30) && !btn.textContent.includes('👑 Легендарный')) {
        btn.textContent = btn.textContent.replace('🧬 ', '🧬 👑 Легендарный ');
        btn.style.borderColor = '#38bdf8';
        btn.style.color = '#bae6fd';
      }
    });
  };

  const origActL = UI.actLearned.bind(UI);
  UI.actLearned = async function(idx) {
    const st = CORE.state, p = st && st.player;
    const it = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    const isLeg = Boolean(it && (it.isLegendaryDar || Number(it.lvl) > 30));
    const beforeHps = (st && st.enemies || Array.of()).map(e => e.hp);
    await origActL(idx);
    if (isLeg && st && Array.isArray(st.enemies)) {
      st.enemies.forEach((en, i) => {
        const lost = (beforeHps.at(i) || 0) - en.hp;
        if (lost > 0 && !en.dead) {
          const bonus = Math.max(2, Math.round(lost * 0.25));
          en.hp = Math.max(0, en.hp - bonus);
          if (en.hp <= 0) en.dead = true;
          if (en.stun > 0) en.stun += 1;
          if (en.debuff > 0) en.debuff += 1;
          UI.popBack('u-' + en.id, false, '👑 +' + bonus, 'float-crit');
        }
      });
      this.renderBattle();
      this.checkBattleEnd();
    }
  };
})();
window.BSIM_UI.init();
</script>
<script src="three.min.js?v=160"></script>
<script src="stiks_battle_3d.js?v=1"></script>
<script>
(function(global) {
  'use strict';
  global._installDars1to4 = function() {
    const DATA = global.BSIM_DATA, AUD = global.BSIM_AUDIO, UI = global.BSIM_UI;
    if (!DATA || !UI) return;

    DATA.darScale = function(lvl, v1, v30, cap) {
      const baseCap = cap || 30, c = Math.max(1, Number(lvl) || 1);
      if (c === 1) return v1;
      return Number((v1 + (v30 - v1) * ((c - 1) / Math.max(1, baseCap - 1))).toFixed(2));
    };

    DATA.isMapOnlyDar = function(darKey, branchId) {
      const b = branchId || '';
      return (darKey === 'healer' && b === 'b1') || (darKey === 'clockstopper' && b === 'b2') ||
        (darKey === 'stealth' && (b === '' || b === 'b1' || b === 'b3')) ||
        (darKey === 'fire_master' && b === 'b2') || (darKey === 'sonic' && b === 'b2') ||
        (darKey === 'mentalist' && b === 'b2') || ((darKey === 'nymph' || darKey === 'gigolo_gift') && b === 'b2') ||
        (darKey === 'tank' && (b === 'b2' || b === 'b3')) || (darKey === 'sense' && b === '') ||
        (darKey === 'ice_master' && b === 'b2') || (darKey === 'hive_child' && b === 'b2');
    };

    DATA.hasCharmImmunity = function(tU, aU) {
      if (!tU || !aU) return false;
      const tA = tU.arch || tU.archKey || '', aA = aU.arch || aU.archKey || '';
      const tN = tA === 'tatan' || tA === 'gigolo' || (Array.isArray(tU.learned) && tU.learned.some(x => x.darKey === 'nymph' || x.darKey === 'gigolo_gift'));
      const aN = aA === 'tatan' || aA === 'gigolo' || (Array.isArray(aU.learned) && aU.learned.some(x => x.darKey === 'nymph' || x.darKey === 'gigolo_gift'));
      return tN && aN;
    };

    DATA.DAR_HANDLERS = {
      stone_skin(ctx) {
        if (ctx.branchId === 'b1') {
          const hits = Math.round(DATA.darScale(ctx.lvl, 1, 7));
          ctx.p.shieldHits = (ctx.p.shieldHits || 0) + hits;
          ctx.popPlayer(`🛡 Неуязвимость (${hits} уд.)`);
          ctx.log(`🛡 <b>[Временная неуязвимость]</b> (без урона): панцирь поглотит <b>${hits}</b> ударов!`);
        } else if (ctx.branchId === 'b2') {
          ctx.p.squadShield = { fixedManaPerHit: Math.max(1, ctx.cost), active: true };
          ctx.popPlayer(`🔰 Отрядный щит`);
          ctx.log(`🔰 <b>[Отрядный щит]</b> (без урона): защита активна (${ctx.cost} м/уд)!`);
        } else {
          const mult = DATA.darScale(ctx.lvl, 2.0, 3.5);
          ctx.p.thornsWall = { mult, hitsLeft: 3 };
          ctx.popPlayer(`🌵 Шипы (${Math.round(mult * 100)}%)`);
          ctx.log(`🌵 <b>[Колючая стена]</b> (без урона при касте): возврат <b>${Math.round(mult * 100)}%</b> (3 удара)!`);
        }
      },
      healer(ctx) {
        if (ctx.branchId === 'b2') {
          const pct = DATA.darScale(ctx.lvl, 0.10, 0.50), wasOn = Boolean(ctx.p.supportAura && ctx.p.supportAura.active);
          ctx.p.supportAura = { active: !wasOn, pct, tickMana: Math.max(1, ctx.cost) };
          ctx.popPlayer(wasOn ? '🌿 Аура выкл.' : `💚 Аура ±${Math.round(pct * 100)}%`);
          ctx.log(wasOn ? '🌿 <b>[Ветка поддержки]</b> отключена.' : `🌿 <b>[Ветка поддержки]</b> (без урона): урон/защита ±${Math.round(pct * 100)}%!`);
        } else if (ctx.branchId === 'b3') {
          const trg = ctx.alive.at(0); if (!trg) return;
          const plusR = Math.round(DATA.darScale(ctx.lvl, 1, 3)), calmR = Math.round(DATA.darScale(ctx.lvl, 2, 6));
          if ((trg.rank || 0) <= (ctx.p.rank || 0) + plusR) { trg.stun = Math.max(trg.stun || 0, calmR); ctx.popEnemy(trg, `🐾 Укрощён (${calmR}р)`); ctx.log(`🐾 <b>[Ветка любимчика]</b> (без урона): <b>${trg.name}</b> укрощён на ${calmR} р.!`); }
          else { trg.debuff = Math.max(trg.debuff || 0, 2); ctx.popEnemy(trg, '⬇️ -25%'); ctx.log(`🐾 <b>[Ветка любимчика]</b> (без урона): <b>${trg.name}</b> ослаблен (-25%)!`); }
        } else {
          const pct = DATA.darScale(ctx.lvl, 0.25, 1.0);
          const targets = (Array.isArray(ctx.st.allies) && ctx.st.allies.length) ? ctx.st.allies.filter(a => a && a.hp > 0) : Array.of(ctx.p);
          targets.forEach(a => { const heal = Math.max(5, Math.round(a.maxHp * pct)); a.hp = Math.min(a.maxHp, a.hp + heal); UI.popBack(a.domId || 'u-player', true, `💚 +${heal} ОЗ`, 'float-skill'); });
          ctx.log(`🌿 <b>[Знахарь]</b> (без урона): исцелено <b>${Math.round(pct * 100)}% ОЗ</b>!`);
        }
      },
      async clockstopper(ctx) {
        if (ctx.branchId === 'b1') {
          const cnt = Math.round(DATA.darScale(ctx.lvl, 2, 8, 20)), mult = DATA.darScale(ctx.lvl, 1.5, 3.5, 20);
          const dmg = Math.max(4, Math.round(((ctx.p.stats.agi || 10) * 0.45 + (ctx.p.stats.str || 10) * 0.25) * mult * ctx.intMult));
          for (let i = 0; i < cnt; i++) { const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break; if (AUD) AUD.playSfx('melee'); ctx.dealDamage(cur.at(i % cur.length), dmg, `🚀 -${dmg}`); UI.renderBattle(); await ctx.wait(75); }
          ctx.log(`🚀 <b>[Ножи-ракеты]</b>: ${cnt} ножей по ${dmg} урона!`);
          return;
        }
        const hits = Math.round(DATA.darScale(ctx.lvl, 4, 15, 20)), w = ctx.p.weap || { dmg: 6, isGun: false, sfx: 'melee' };
        const perHit = Math.max(3, Math.round((w.dmg + Math.round(w.isGun ? (ctx.p.stats.agi || 10) * 0.25 : (ctx.p.stats.str || 10) * 0.35)) * (ctx.p.buff || 1)));
        for (let i = 0; i < hits; i++) { const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break; if (AUD && i % 2 === 0) AUD.playSfx(w.sfx || 'melee'); ctx.dealDamage(cur.at(0), perHit, i % 2 === 0 ? `⚡ -${perHit}` : null); UI.renderBattle(); await ctx.wait(55); }
        ctx.log(`⏳ <b>[Клокстопер]</b>: <b>${hits} безответных ударов</b> по ${perHit} урона!`);
      },
      stealth(ctx) {
        const wasOn = Boolean(ctx.p.ghostMode && ctx.p.ghostMode.active);
        ctx.p.ghostMode = { active: !wasOn, tickMana: Math.max(1, ctx.cost) };
        ctx.popPlayer(wasOn ? '👻 Призрак выкл.' : '👻 Призрак (90% укл)');
        ctx.log(wasOn ? '👻 <b>[Призрак]</b> отключён.' : '👻 <b>[Призрак]</b> (без урона): 90% уклонения от физических атак!');
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  global._installDars5to8 = function() {
    const DATA = global.BSIM_DATA;
    if (!DATA || !DATA.DAR_HANDLERS) return;

    DATA.runCharmAll = function(ctx, isGigolo) {
      if (DATA.hasCharmImmunity(ctx.alive.at(0), ctx.p) && ctx.alive.every(e => DATA.hasCharmImmunity(e, ctx.p))) {
        ctx.log('🛡️ Все цели обладают взаимным иммунитетом к чарам Нимфы/Жиголо!');
        return;
      }
      const isCap = Number(ctx.lvl) >= 30, virtRank = (Number(ctx.p.rank) || 0) + (isCap ? 1 : 0), capBonus = isCap ? 0.05 : 0;
      if (!ctx.branchId || ctx.branchId === 'b1') {
        let turned = 0;
        const freeAlive = ctx.alive.filter(e => !e.charmedAlly);
        freeAlive.forEach((en, idx) => {
          if (DATA.hasCharmImmunity(en, ctx.p) || (freeAlive.length > 1 && idx % 2 === 1)) return;
          const ch = Math.max(0.10, Math.min(0.98, 0.75 - ((Number(en.rank) || 0) - virtRank) * 0.25 + capBonus));
          let ok = Math.random() < ch;
          if (!ok && en.faction === 'atomit') ok = Math.random() < 0.70;
          if (ok) { en.charmedAlly = true; turned++; ctx.popEnemy(en, isGigolo ? '🌹 СОБЛАЗНЁН!' : '💋 ПОДЧИНЁН!'); }
          else { ctx.popEnemy(en, `🛡️ УСТОЯЛ [Р${en.rank}]`); }
        });
        ctx.log(`${isGigolo ? '🌹' : '💋'} <b>[${ctx.title}]</b> (вирт. ранг Р${virtRank}, без урона): подчинено целей: <b>${turned}</b>!`);
        return;
      }
      const missPct = DATA.darScale(ctx.lvl, 0.50, 0.75), dur = Number(ctx.lvl) >= 15 ? 3 : 2, half = Math.max(1, Math.ceil(ctx.alive.length / 2));
      ctx.alive.forEach((en, idx) => {
        if (DATA.hasCharmImmunity(en, ctx.p)) return;
        if (idx < half && ((Number(en.rank) || 0) - virtRank) <= 1) { en.stun = Math.max(en.stun || 0, 2); ctx.popEnemy(en, '💫 СТАН (2р)'); }
        else { en.concussion = { rounds: dur, missChance: missPct }; en.debuff = Math.max(en.debuff || 0, dur); ctx.popEnemy(en, `👁️ -${Math.round(missPct * 100)}%`); }
      });
      ctx.log(`${isGigolo ? '😏' : '😍'} <b>[${ctx.title}]</b> (без урона): половина врагов оглушена, остальным срезана меткость!`);
    };

    Object.assign(DATA.DAR_HANDLERS, {
      fire_master(ctx) {
        if (ctx.branchId === 'b1') {
          const retMult = DATA.darScale(ctx.lvl, 1.5, 2.5), wasOn = Boolean(ctx.p.fireShield && ctx.p.fireShield.active);
          ctx.p.fireShield = { active: !wasOn, retMult, tickMana: Math.max(1, ctx.cost) };
          ctx.popPlayer(wasOn ? '🔥 Щит выкл.' : `🔥 Огн. щит (${Math.round(retMult * 100)}%)`);
          ctx.log(wasOn ? '🔥 <b>[Огненный щит]</b> отключён.' : `🔥 <b>[Огненный щит]</b> (без урона при касте): -50% урона, ответный ожог ${Math.round(retMult * 100)}%!`);
          return;
        }
        const maxTrg = Math.round(DATA.darScale(ctx.lvl, 1, 6)), mult = DATA.darScale(ctx.lvl, 3.0, 5.0);
        const dmg = Math.max(6, Math.round((12 + (ctx.p.stats.int || 10) * 0.6 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult * 0.5));
        ctx.alive.slice(0, maxTrg).forEach(en => ctx.dealDamage(en, dmg, `🔥 -${dmg}`));
        ctx.log(`🔥 <b>[Мастер огня]</b> (${Math.round(mult * 100)}%): огненный залп по ${dmg} урона!`);
      },
      sonic(ctx) {
        if (ctx.branchId === 'b3') {
          ctx.alive.forEach(en => { en.stun = Math.max(en.stun || 0, 1); en.debuff = Math.max(en.debuff || 0, 2); ctx.popEnemy(en, '📉 ИНФРАЗВУК'); });
          ctx.log('📉 <b>[Инфразвук]</b> (без урона): ОХ противников сожжены до 0, статус «Вонь»!');
          return;
        }
        const dMult = DATA.darScale(ctx.lvl, 1.5, 3.0), missPct = DATA.darScale(ctx.lvl, 0.70, 0.90);
        const wave = Math.max(12, Math.round((18 + (ctx.p.stats.spi || 10) * 0.9) * dMult * ctx.intMult));
        ctx.alive.forEach(en => {
          const diff = (en.rank || 0) - (ctx.p.rank || 0);
          if (diff <= 0) { const stunR = diff < 0 ? 3 : 2; en.stun = Math.max(en.stun || 0, stunR); ctx.popEnemy(en, `💫 СТАН (${stunR}р)`); }
          else if (diff === 1 && Math.random() < 0.5) { en.stun = Math.max(en.stun || 0, 1); ctx.popEnemy(en, '💫 СТАН (1р)'); }
          else if (Math.random() < 0.5) { ctx.dealDamage(en, wave, `🔊 -${wave}`); }
          else { en.concussion = { rounds: 2, missChance: missPct }; en.debuff = Math.max(en.debuff || 0, 2); ctx.popEnemy(en, `😵 -${Math.round(missPct * 100)}%`); }
        });
        ctx.log('🔊 <b>[Соник]</b>: акустический импульс накрыл врагов!');
      },
      mentalist(ctx) {
        if (ctx.branchId === 'b3') {
          const trg = ctx.alive.at(0); if (!trg) return;
          const diff = (trg.rank || 0) - (ctx.p.rank || 0), ch = diff < 0 ? 1.0 : (diff === 0 ? 0.50 : (diff === 1 ? 0.25 : 0));
          let ok = Math.random() < ch; if (!ok && trg.faction === 'atomit') ok = Math.random() < 0.65;
          if (!ok) { ctx.popEnemy(trg, '😒 Устоял'); ctx.log(`👻 <b>[Бу!]</b>: <b>${trg.name}</b> не поддался!`); }
          else if (Math.random() < 0.50) { trg.dead = true; ctx.popEnemy(trg, '🏃 СБЕЖАЛ!'); ctx.log(`😱 <b>[Бу!]</b> (без урона): <b>${trg.name}</b> сбежал с поля боя!`); }
          else { trg.charmedAlly = true; ctx.popEnemy(trg, '🧠 ПОДЧИНЁН!'); ctx.log(`🧠 <b>[Бу!]</b> (без урона): <b>${trg.name}</b> теперь атакует своих!`); }
          return;
        }
        if (ctx.p._mentCd > 0) { ctx.p.mana += ctx.cost; if (ctx.item) ctx.item.usedRound = false; ctx.log(`⏳ <b>[Менталист]</b> на перезарядке (${ctx.p._mentCd} р., мана возвращена)!`); return; }
        const trg = ctx.alive.at(0); if (!trg) return;
        ctx.p._mentCd = 3;
        const dur = Math.min(3, 1 + Math.floor((Number(ctx.lvl) - 1) / 14));
        trg.stun = Math.max(trg.stun || 0, dur);
        ctx.p.buff = Math.max(ctx.p.buff || 1, 1.35);
        ctx.popEnemy(trg, `🌀 ПОДАВЛЕН (${dur}р)`);
        ctx.log(`🌀 <b>[Менталист]</b> (без урона): воля <b>${trg.name}</b> подавлена на ${dur} р.!`);
      },
      nymph(ctx) { DATA.runCharmAll(ctx, false); }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  global._installDars9to16 = function() {
    const DATA = global.BSIM_DATA, AUD = global.BSIM_AUDIO, UI = global.BSIM_UI;
    if (!DATA || !DATA.DAR_HANDLERS || !UI) return;

    Object.assign(DATA.DAR_HANDLERS, {
      gigolo_gift(ctx) { DATA.runCharmAll(ctx, true); },
      async illusionist(ctx) {
        if (ctx.branchId === 'b2') {
          const healPct = DATA.darScale(ctx.lvl, 0.10, 0.25), turns = Number(ctx.lvl) >= 20 ? 2 : 1;
          ctx.p.sawBox = { rounds: turns, healPct };
          ctx.popPlayer(`🪚 Ящик (${turns}р)`);
          ctx.log(`🪚 <b>[Распили меня полностью]</b> (без урона): входящий удар вылечит <b>${Math.round(healPct * 100)}% ОЗ</b> (${turns} р.)!`);
          return;
        }
        if (ctx.branchId === 'b3') {
          const turns = Number(ctx.lvl) >= 20 ? 2 : 1;
          ctx.p.jugglerTrap = { rounds: turns };
          ctx.popPlayer(`🤹 Жонглёр (${turns}р)`);
          ctx.log(`🤹 <b>[Жонглёр]</b> (без урона): отражение 100% входящего урона во врага (${turns} р.)!`);
          return;
        }
        const minP = DATA.darScale(ctx.lvl, 0.005, 0.015), maxP = DATA.darScale(ctx.lvl, 0.050, 0.150);
        const flatPool = ((ctx.p.stats.int || 10) * 1.5 + (ctx.p.stats.spi || 10) * 1.5) * ctx.intMult;
        const suits = Array.of('♠️', '♥️', '♦️', '♣️');
        let totalDmg = 0;
        for (let i = 0; i < 36; i++) {
          const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
          const en = cur.at(Math.floor(Math.random() * cur.length));
          const dmg = Math.max(1, Math.round(flatPool * (minP + Math.random() * (maxP - minP))));
          totalDmg += dmg;
          if (AUD && i % 3 === 0) AUD.playSfx('card');
          ctx.dealDamage(en, dmg, i % 4 === 0 ? `${suits.at(i % 4)} -${dmg}` : null);
          if (i % 4 === 0) UI.renderBattle();
          if (i % 3 === 0) await ctx.wait(25);
        }
        ctx.log(`🃏 <b>[Иллюзионист: 36 карт]</b>: суммарно <b>-${totalDmg}</b> урона!`);
      },
      tank(ctx) {
        ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 1;
        ctx.popPlayer('🛡 Окопался (+1 уд.)');
        ctx.log('🚜 <b>[Танк]</b> (без урона): боец занял глухую оборону (+1 поглощение удара)!');
      },
      sense(ctx) {
        if (ctx.branchId === 'b3') {
          const cnt = Math.round(DATA.darScale(ctx.lvl, 1, 3)), rnds = Math.round(DATA.darScale(ctx.lvl, 1, 5));
          ctx.p.decoys = { count: cnt, rounds: rnds };
          ctx.popPlayer(`🎎 Куклы: ${cnt} шт. (${rnds}р)`);
          ctx.log(`🎎 <b>[Знаток восприятия]</b> (без урона): выставлено <b>${cnt} кукол-приманок</b> на ${rnds} р.!`);
          return;
        }
        const mult = DATA.darScale(ctx.lvl, 1.50, 3.00), dur = Number(ctx.lvl) >= 15 ? 2 : 1;
        ctx.p.buff = Math.max(ctx.p.buff || 1, mult);
        ctx.popPlayer(`🎯 Суть (×${mult})`);
        ctx.log(`📡 <b>[Знание сути]</b> (без урона, атака свободна!): урон следующей атаки <b>×${mult}</b> на ${dur} р.!`);
      },
      ice_master(ctx) {
        if (ctx.branchId === 'b1') {
          const retMult = DATA.darScale(ctx.lvl, 1.2, 2.2), wasOn = Boolean(ctx.p.iceShell && ctx.p.iceShell.active);
          ctx.p.iceShell = { active: !wasOn, retMult, tickMana: Math.max(1, ctx.cost) };
          ctx.popPlayer(wasOn ? '❄️ Панцирь выкл.' : `❄️ Панцирь (${Math.round(retMult * 100)}%)`);
          ctx.log(wasOn ? '❄️ <b>[Ледяной панцирь]</b> отключён.' : `❄️ <b>[Ледяной панцирь]</b> (без урона при касте): -50% урона, ответный холод ${Math.round(retMult * 100)}%!`);
          return;
        }
        const maxTrg = Math.round(DATA.darScale(ctx.lvl, 1, 6)), mult = DATA.darScale(ctx.lvl, 2.2, 4.0);
        const frostCut = DATA.darScale(ctx.lvl, 0.25, 0.50), freezeCh = DATA.darScale(ctx.lvl, 0.30, 0.60);
        const dmg = Math.max(6, Math.round((11 + (ctx.p.stats.int || 10) * 0.55 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult * 0.5));
        ctx.alive.slice(0, maxTrg).forEach(en => {
          const wasFrosted = Boolean(en.frostbite && en.frostbite.rounds > 0);
          en.frostbite = { rounds: 2, cut: frostCut };
          en.debuff = Math.max(en.debuff || 0, 2);
          if (wasFrosted && Math.random() < freezeCh) { en.stun = Math.max(en.stun || 0, 1); ctx.dealDamage(en, dmg, `🧊 ЗАМОРОЗКА 1р (-${dmg})`); }
          else { ctx.dealDamage(en, dmg, `❄️ -${dmg} (Обморожение)`); }
        });
        ctx.log(`❄️ <b>[Ледяной шквал]</b> (${Math.round(mult * 100)}%): крио-урон -${dmg} и обморожение!`);
      },
      async vaishnavism(ctx) {
        if (ctx.branchId === 'b1') {
          const trg = ctx.alive.at(0); if (!trg) return;
          const baseCh = DATA.darScale(ctx.lvl, 0.50, 1.0);
          const ch = Math.max(0.05, Math.min(0.98, baseCh - ((trg.rank || 0) - (ctx.p.rank || 0)) * 0.25));
          let ok = Math.random() < ch; if (!ok && trg.faction === 'atomit') ok = Math.random() < 0.65;
          if (ok) { trg.charmedAlly = true; ctx.popEnemy(trg, '🕉️ ХАРЕ КРИШНА!'); ctx.log(`🕉️ <b>[Харе Кришна, чувак!]</b> (без урона): <b>${trg.name}</b> просветлел и бьёт врагов!`); }
          else { ctx.popEnemy(trg, '😒 Не уверовал'); ctx.log(`🕉️ <b>[Харе Кришна, чувак!]</b>: <b>${trg.name}</b> не поддался.`); }
          return;
        }
        if (ctx.branchId === 'b2') {
          const ch = DATA.darScale(ctx.lvl, 0.50, 0.90);
          if (Math.random() < ch) {
            const pool = Array.of('fire_master', 'ice_master', 'sonic', 'illusionist');
            const pick = pool.at(Math.floor(Math.random() * pool.length));
            ctx.log(`✨ <b>[Человеческая суть]</b>: пробуждён Дар «<b>${(DATA.DARS[pick] && DATA.DARS[pick].name) || pick}</b>»!`);
            await DATA.DAR_HANDLERS[pick](Object.assign({}, ctx, { branchId: '', intMult: ctx.intMult * ch }));
          } else {
            const fury = DATA.darScale(ctx.lvl, 1.10, 1.40);
            ctx.p.buff = Math.max(ctx.p.buff || 1, fury);
            ctx.popPlayer(`🐺 Звериная ярость (×${fury})`);
            ctx.log(`🐺 <b>[Звериная ярость]</b>: урон следующей атаки вырос до <b>×${fury}</b>!`);
          }
          return;
        }
        const res = DATA.darScale(ctx.lvl, 0.40, 0.80), wasOn = Boolean(ctx.p.foresightAura && ctx.p.foresightAura.active);
        ctx.p.foresightAura = { active: !wasOn, res, tickMana: Math.max(1, ctx.cost) };
        ctx.popPlayer(wasOn ? '🕉️ Аура выкл.' : `🕉️ Анти-контроль ${Math.round(res * 100)}%`);
        ctx.log(wasOn ? '🕉️ <b>[Предусмотрительность]</b> отключена.' : `🕉️ <b>[Нечеловеческая предусмотрительность]</b> (без урона): устойчивость ${Math.round(res * 100)}%!`);
      },
      gigantism(ctx) {
        if (ctx.branchId === 'b3') {
          const pct = DATA.darScale(ctx.lvl, 0.05, 0.25), turns = Math.round(DATA.darScale(ctx.lvl, 2, 6));
          ctx.p.giantRegen = { pct, rounds: turns };
          ctx.popPlayer(`🧬 Реген ${Math.round(pct * 100)}%/р (${turns}р)`);
          ctx.log(`🦍 <b>[Чудовищная регенерация]</b> (без урона): +${Math.round(pct * 100)}% ОЗ/раунд на ${turns} р.!`);
          return;
        }
        const trg = ctx.alive.at(0); if (!trg) return;
        const mult = DATA.darScale(ctx.lvl, 1.5, 3.0);
        const dmg = Math.max(8, Math.round(((ctx.p.stats.str || 14) + (ctx.p.stats.end || 14) * 0.5) * (ctx.p.buff || 1) * mult));
        ctx.dealDamage(trg, dmg, `🦷 ГОЛОД -${dmg}`);
        if (trg.dead) {
          const heal = Math.max(5, Math.round(ctx.p.maxHp * DATA.darScale(ctx.lvl, 0.10, 0.50)));
          ctx.p.hp = Math.min(ctx.p.maxHp, ctx.p.hp + heal);
          ctx.popPlayer(`🥩 Съел! +${heal} ОЗ`);
        }
        ctx.log(`🦍 <b>[Голод гиганта]</b> (${Math.round(mult * 100)}%): укус на -${dmg}!`);
      },
      hive_child(ctx) {
        if (ctx.branchId === 'b3') {
          const ch = DATA.darScale(ctx.lvl, 0.20, 0.50); let cnt = 0;
          ctx.alive.forEach(en => { if (Math.random() < ch) { en.stun = Math.max(en.stun || 0, 1); cnt++; ctx.popEnemy(en, '😱 ТРАНС УЛЬЯ'); } });
          ctx.log(`☣️ <b>[Аура ужаса]</b> (без урона): в трансе без ответа: <b>${cnt}</b> врагов!`);
          return;
        }
        ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 1; ctx.p.buff = Math.max(ctx.p.buff || 1, 2.0);
        ctx.popPlayer('☣️ Тень Улья (+укл / ×2 удар)');
        ctx.log('☣️ <b>[Активная маскировка]</b> (без урона): хозяин скрыт за стаей (+1 уклонение, удар исподтишка ×2)!');
      }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  function bootAll16DarsRouter() {
    const DATA = global.BSIM_DATA, CORE = global.STIKS_COMBAT_CORE, UI = global.BSIM_UI, AUD = global.BSIM_AUDIO;
    if (!DATA || !CORE || !UI || UI._all16DarsBooted) return;
    UI._all16DarsBooted = true;

    if (typeof global._installDars1to4 === 'function') global._installDars1to4();
    if (typeof global._installDars5to8 === 'function') global._installDars5to8();
    if (typeof global._installDars9to16 === 'function') global._installDars9to16();

    // 1. Канонический роутер всех 16 Даров + бонус Легендарных Даров (>30 ур.)
    UI.actLearned = async function(idx) {
      const st = CORE.state, p = st && st.player;
      const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
      if (!st || !p || !item || st.busy || st.finished || item.usedRound) return;

      const dar = DATA.DARS[item.darKey], handler = DATA.DAR_HANDLERS && DATA.DAR_HANDLERS[item.darKey];
      if (!dar || typeof handler !== 'function') return;

      const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
      const title = br ? br.name : dar.name;

      if (typeof DATA.isMapOnlyDar === 'function' && DATA.isMapOnlyDar(item.darKey, item.branchId)) {
        this.popBack(p.domId || 'u-player', true, '🗺️ Дар карты (не для боя)!', 'float-skill');
        this.log(`🗺️ Дар <b>[${title}]</b> применяется только на карте — в бою не тратит ману и заряды!`);
        return;
      }
      if (item.maxCharges > 0 && item.charges <= 0) {
        this.popBack(p.domId || 'u-player', true, `❌ Заряды 0/${item.maxCharges}`, 'float-crit');
        this.log(`❌ Заряды Дара <b>[${title}]</b> на этот бой исчерпаны!`);
        return;
      }

      const pct = CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
      const cost = Number(item.manaAnchor) > 0 ? Number(item.manaAnchor) : Math.floor(p.maxMana * (pct / 100));
      if (p.mana < cost) {
        this.popBack(p.domId || 'u-player', true, '❌ Мало маны!', 'float-crit');
        this.log(`❌ Не хватает маны на <b>[${title}]</b> (нужно ${cost}).`);
        return;
      }

      st.busy = true; st.activeId = p.domId || 'u-player';
      p.mana -= cost; item.usedRound = true;
      if (item.maxCharges > 0) item.charges--;
      const spiGain = CORE.grantCombatXp('spi', 1);
      if (AUD) AUD.playSfx('dar');
      this.showSkillBanner('🧬', `${title} (Ур.${item.lvl})`, 'Активация Дара Улья!');
      this.renderBattle();

      const isLeg = Boolean(item.isLegendaryDar || Number(item.lvl) > 30);
      const beforeHps = (st.enemies || []).map(e => e.hp);
      const intBonus = 1 + Math.floor((Number((p.stats && p.stats.int) || 10)) / 20) * 0.01;

      await handler({
        p, st, dar, br, item, title, lvl: item.lvl, branchId: item.branchId || '', cost,
        enemies: st.enemies, alive: st.enemies.filter(e => !e.dead), intMult: intBonus,
        wait: this.wait.bind(this), log: this.log.bind(this),
        popPlayer: (t) => this.popBack(p.domId || 'u-player', true, t, 'float-skill'),
        popEnemy: (en, t) => this.popBack('u-' + en.id, false, t, 'float-skill'),
        dealDamage: (en, raw, txt) => {
          const d = Math.max(1, Math.round(raw));
          if (st.mode === 'game') { en.hp = Math.max(0, en.hp - d); if (en.hp <= 0) en.dead = true; }
          else en.hp = Math.max(1, en.hp - d);
          if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), 'float-crit');
        }
      });

      if (isLeg && Array.isArray(st.enemies)) {
        st.enemies.forEach((en, i) => {
          const lost = (beforeHps.at(i) || 0) - en.hp;
          if (lost > 0 && !en.dead) {
            const bonus = Math.max(2, Math.round(lost * 0.25));
            if (st.mode === 'game') { en.hp = Math.max(0, en.hp - bonus); if (en.hp <= 0) en.dead = true; }
            else en.hp = Math.max(1, en.hp - bonus);
            this.popBack('u-' + en.id, false, `👑 +${bonus}`, 'float-crit');
          }
          if (!en.dead && en.stun > 0 && !en._legStunAdded) { en.stun += 1; en._legStunAdded = true; }
          if (!en.dead && en.debuff > 0 && !en._legDebAdded) { en.debuff += 1; en._legDebAdded = true; }
        });
      }

      if (spiGain > 0) this.log(`<span style="color:#6ee794;">[+${spiGain} Дух]</span>`);
      st.activeId = ''; st.busy = false;
      this.renderBattle();
      this.checkBattleEnd();
    };

    // 2. Все защитные/ответные эффекты Даров и тики аур в ходе врагов
    const prevRunEn = UI.runEnemiesTurn.bind(UI);
    UI.runEnemiesTurn = async function() {
      const st = CORE.state, p = st && st.player, hpBefore = p ? p.hp : 0;
      await prevRunEn();
      const curSt = CORE.state, curP = curSt && curSt.player;
      if (!curP || curSt.finished) return;

      if (curP.hp < hpBefore) {
        const lost = hpBefore - curP.hp;
        const attacker = (curSt.enemies || []).find(e => !e.dead && e.dist <= 0) || (curSt.enemies || []).find(e => !e.dead);
        if (curP.decoys && curP.decoys.rounds > 0 && Math.random() < 0.50) { curP.hp = hpBefore; this.popBack(curP.domId || 'u-player', true, '🎎 КУКЛА!', 'float-skill'); this.log('🎎 <b>[Кукла-приманка]</b> приняла удар на себя!'); }
        else if (curP.ghostMode && curP.ghostMode.active && Math.random() < 0.90) { curP.hp = hpBefore; this.popBack(curP.domId || 'u-player', true, '👻 ПРИЗРАК!', 'float-skill'); this.log('👻 <b>[Призрак]</b>: удар прошёл сквозь фантом!'); }
        else if (curP.jugglerTrap && curP.jugglerTrap.rounds > 0 && attacker) { curP.hp = hpBefore; if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - lost); if (attacker.hp <= 0) attacker.dead = true; } else attacker.hp = Math.max(1, attacker.hp - lost); this.popBack('u-' + attacker.id, false, `🤹 -${lost}`, 'float-crit'); this.log(`🤹 <b>[Жонглёр]</b> отразил -${lost} урона!`); }
        else if (curP.sawBox && curP.sawBox.rounds > 0) { const heal = Math.max(4, Math.round(curP.maxHp * curP.sawBox.healPct)); curP.hp = Math.min(curP.maxHp, hpBefore + heal); this.popBack(curP.domId || 'u-player', true, `🪚 +${heal} ОЗ!`, 'float-skill'); this.log(`🪚 <b>[Распили меня]</b>: +${heal} ОЗ!`); }
        else if (curP.thornsWall && curP.thornsWall.hitsLeft > 0) { curP.thornsWall.hitsLeft--; curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.10))); if (attacker) { const ret = Math.max(1, Math.round(lost * curP.thornsWall.mult)); if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - ret); if (attacker.hp <= 0) attacker.dead = true; } else attacker.hp = Math.max(1, attacker.hp - ret); this.popBack('u-' + attacker.id, false, `🌵 -${ret}`, 'float-crit'); } }
        else if (curP.fireShield && curP.fireShield.active) { curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.5))); if (attacker) { const b = Math.max(1, Math.round(lost * curP.fireShield.retMult)); if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - b); if (attacker.hp <= 0) attacker.dead = true; } else attacker.hp = Math.max(1, attacker.hp - b); this.popBack('u-' + attacker.id, false, `🔥 -${b}`, 'float-crit'); } }
        else if (curP.iceShell && curP.iceShell.active) { curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.5))); if (attacker) { const c = Math.max(1, Math.round(lost * curP.iceShell.retMult)); if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - c); if (attacker.hp <= 0) attacker.dead = true; } else attacker.hp = Math.max(1, attacker.hp - c); this.popBack('u-' + attacker.id, false, `❄️ -${c}`, 'float-crit'); } }
        else if (curP.supportAura && curP.supportAura.active) { curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * (1 - curP.supportAura.pct)))); }
      }
      if (curP.giantRegen && curP.giantRegen.rounds > 0) { curP.giantRegen.rounds--; const rh = Math.max(3, Math.round(curP.maxHp * curP.giantRegen.pct)); curP.hp = Math.min(curP.maxHp, curP.hp + rh); this.log(`🦍 <b>[Регенерация]</b>: +${rh} ОЗ.`); }
      Array.of('supportAura', 'ghostMode', 'fireShield', 'iceShell', 'jammerAura', 'foresightAura').forEach(ak => { if (curP[ak] && curP[ak].active) { const mc = curP[ak].tickMana || 2; if (curP.mana >= mc) curP.mana -= mc; else curP[ak].active = false; } });
      if (curP._mentCd > 0) curP._mentCd--;
      if (curP.sawBox && curP.sawBox.rounds > 0) curP.sawBox.rounds--;
      if (curP.jugglerTrap && curP.jugglerTrap.rounds > 0) curP.jugglerTrap.rounds--;
      if (curP.decoys && curP.decoys.rounds > 0) curP.decoys.rounds--;
      this.renderBattle();
      this.checkBattleEnd();
    };

    // 3. Мгновенное завершение боя (и в рейде, и в конструкторе), если остались ТОЛЬКО подчинённые враги
    const prevCheckEnd = UI.checkBattleEnd.bind(UI);
    UI.checkBattleEnd = function() {
      const st = CORE.state;
      if (!st || st.finished) return false;
      const freeFoes = (st.enemies || []).filter(e => e && !e.dead && !e.charmedAlly);
      const charmed = (st.enemies || []).filter(e => e && !e.dead && e.charmedAlly);
      if (charmed.length > 0 && freeFoes.length === 0) {
        const surv = charmed.at(0);
        st.subjugatedSurvivor = Object.assign({}, surv);
        charmed.slice(1).forEach(ex => { ex.dead = true; });
        st.finished = true; st.busy = false; st.activeId = '';
        this.log(`💋 <b>АБСОЛЮТНОЕ ПОДЧИНЕНИЕ!</b> Свободных врагов больше нет — <b>${surv.name}</b> остался один и покорно следует за вами!`);
        this.renderBattle();
        return true;
      }
      return prevCheckEnd();
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(bootAll16DarsRouter, 90));
  else setTimeout(bootAll16DarsRouter, 90);
})(typeof window !== 'undefined' ? window : globalThis);
</script>
</body>
<script>
(function(global) {
  'use strict';
  function fixBsimAll16Dars() {
    const DATA = global.BSIM_DATA;
    const CORE = global.STIKS_COMBAT_CORE;
    const UI = global.BSIM_UI;
    const AUD = global.BSIM_AUDIO;
    if (!DATA || !CORE || !UI) return;

    if (typeof global._installDars1to4 === 'function') global._installDars1to4();
    if (typeof global._installDars5to8 === 'function') global._installDars5to8();
    if (typeof global._installDars9to16 === 'function') global._installDars9to16();

    UI.actLearned = async function(idx) {
      const st = CORE.state, p = st && st.player;
      const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
      if (!st || !p || !item || st.busy || st.finished || item.usedRound) return;

      if (!DATA.DAR_HANDLERS || typeof DATA.DAR_HANDLERS[item.darKey] !== 'function') {
        if (typeof global._installDars1to4 === 'function') global._installDars1to4();
        if (typeof global._installDars5to8 === 'function') global._installDars5to8();
        if (typeof global._installDars9to16 === 'function') global._installDars9to16();
      }

      const dar = DATA.DARS && DATA.DARS[item.darKey];
      const handler = DATA.DAR_HANDLERS && DATA.DAR_HANDLERS[item.darKey];
      if (!dar || typeof handler !== 'function') {
        this.log(`❌ Ошибка: обработчик Дара [${item.darKey}] не найден.`);
        return;
      }

      const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
      const title = br ? br.name : dar.name;

      if (typeof DATA.isMapOnlyDar === 'function' && DATA.isMapOnlyDar(item.darKey, item.branchId)) {
        this.popBack(p.domId || 'u-player', true, '🗺️ Дар карты (не для боя)!', 'float-skill');
        this.log(`🗺️ Дар <b>[${title}]</b> применяется только на карте — мана и заряды не потрачены.`);
        return;
      }

      if (item.maxCharges > 0 && item.charges <= 0) {
        this.popBack(p.domId || 'u-player', true, `❌ Заряды 0/${item.maxCharges}`, 'float-crit');
        this.log(`❌ Заряды Дара <b>[${title}]</b> на этот бой исчерпаны!`);
        return;
      }

      const pct = CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
      const cost = Number(item.manaAnchor) > 0 ? Number(item.manaAnchor) : Math.floor(p.maxMana * (pct / 100));
      if (p.mana < cost) {
        this.popBack(p.domId || 'u-player', true, '❌ Мало маны!', 'float-crit');
        this.log(`❌ Не хватает маны на <b>[${title}]</b> (нужно ${cost}).`);
        return;
      }

      st.busy = true;
      st.activeId = p.domId || 'u-player';
      p.mana -= cost;
      item.usedRound = true;
      if (item.maxCharges > 0) item.charges--;
      const spiGain = CORE.grantCombatXp('spi', 1);
      if (AUD) AUD.playSfx('dar');
      this.showSkillBanner('🧬', `${title} (Ур.${item.lvl})`, 'Активация Дара Улья!');
      this.renderBattle();

      const isLeg = Boolean(item.isLegendaryDar || Number(item.lvl) > 30);
      const beforeHps = (st.enemies || []).map(e => e.hp);
      const intBonus = 1 + Math.floor((Number((p.stats && p.stats.int) || 10)) / 20) * 0.01;

      try {
        await handler({
          p, st, dar, br, item, title, lvl: item.lvl, branchId: item.branchId || '', cost,
          enemies: st.enemies, alive: st.enemies.filter(e => !e.dead), intMult: intBonus,
          wait: this.wait.bind(this),
          log: this.log.bind(this),
          popPlayer: (t) => this.popBack(p.domId || 'u-player', true, t, 'float-skill'),
          popEnemy: (en, t) => this.popBack('u-' + en.id, false, t, 'float-skill'),
          dealDamage: (en, raw, txt) => {
            const d = Math.max(1, Math.round(raw));
            if (st.mode === 'game') { en.hp = Math.max(0, en.hp - d); if (en.hp <= 0) en.dead = true; }
            else en.hp = Math.max(1, en.hp - d);
            if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), 'float-crit');
          }
        });

        if (isLeg && Array.isArray(st.enemies)) {
          st.enemies.forEach((en, i) => {
            const lost = (beforeHps.at(i) || 0) - en.hp;
            if (lost > 0 && !en.dead) {
              const bonus = Math.max(2, Math.round(lost * 0.25));
              if (st.mode === 'game') { en.hp = Math.max(0, en.hp - bonus); if (en.hp <= 0) en.dead = true; }
              else en.hp = Math.max(1, en.hp - bonus);
              this.popBack('u-' + en.id, false, `👑 +${bonus}`, 'float-crit');
            }
            if (!en.dead && en.stun > 0 && !en._legStunAdded) { en.stun += 1; en._legStunAdded = true; }
            if (!en.dead && en.debuff > 0 && !en._legDebAdded) { en.debuff += 1; en._legDebAdded = true; }
          });
        }
      } finally {
        if (spiGain > 0) this.log(`<span style="color:#6ee794;">[+${spiGain} Дух]</span>`);
        st.activeId = '';
        st.busy = false;
        this.renderBattle();
        this.checkBattleEnd();
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(fixBsimAll16Dars, 150));
  } else {
    setTimeout(fixBsimAll16Dars, 150);
  }
})(typeof window !== 'undefined' ? window : globalThis);
</script>
</html>

<script>
// ============================================================================
// ПАТЧ v1.9.0-p3 (BSIM): ПОРТРЕТЫ ЗАРАЖЁННЫХ (Z_01..Z_10) В КАРТОЧКАХ БОЯ
// ============================================================================
(function(global) {
  'use strict';

  const Z_IMGS = [
    'img/Z_01.png', 'img/Z_02.png', 'img/Z_03.png', 'img/Z_04.png', 'img/Z_05.png',
    'img/Z_06.png', 'img/Z_07.png', 'img/Z_08.png', 'img/Z_09.png', 'img/Z_10.png'
  ];

  if (global.BSIM_DATA && Array.isArray(global.BSIM_DATA.Z_RANKS)) {
    global.BSIM_DATA.Z_RANKS.forEach((z, idx) => {
      if (z && Z_IMGS[idx]) z.img = Z_IMGS[idx];
    });
  }
  if (global.STIKS_COMBAT_CORE && Array.isArray(global.STIKS_COMBAT_CORE.Z_RANKS)) {
    global.STIKS_COMBAT_CORE.Z_RANKS.forEach((z, idx) => {
      if (z && Z_IMGS[idx]) z.img = Z_IMGS[idx];
    });
  }

  function resolveEnemyImg(en) {
    if (!en) return 'img/Z_01.png';
    if (en.img) return en.img;
    if (en.isHuman && global.STIKS && global.STIKS.ARCHETYPES) {
      const a = global.STIKS.ARCHETYPES[en.arch || 'kachok'];
      if (a && a.img) return a.img;
    }
    const idx = Math.max(0, Math.min(9, Number(en.rank) || 0));
    return Z_IMGS[idx];
  }

  if (typeof document !== 'undefined' && !document.getElementById('stiks-bsim-enemy-pic-css')) {
    const st = document.createElement('style');
    st.id = 'stiks-bsim-enemy-pic-css';
    st.textContent = '#col-enemies .mini-pic{background:#1b1416 !important;border:1px solid #4a1c1c;}#col-enemies .mini-pic img{object-fit:contain !important;}';
    document.head.appendChild(st);
  }

  function injectEnemyPortraits() {
    const CORE = global.STIKS_COMBAT_CORE;
    const st = CORE && CORE.state;
    if (!st || !Array.isArray(st.enemies)) return;

    st.enemies.forEach(en => {
      const card = document.getElementById('u-' + en.id);
      if (!card) return;
      const src = resolveEnemyImg(en);
      let picBox = card.querySelector('.mini-pic');
      if (!picBox) {
        picBox = document.createElement('div');
        picBox.className = 'mini-pic';
        const img = document.createElement('img');
        img.src = src;
        picBox.appendChild(img);
        card.insertBefore(picBox, card.firstChild);
      } else {
        const img = picBox.querySelector('img');
        if (img && img.getAttribute('src') !== src) {
          img.onerror = null;
          img.src = src;
        }
      }
    });
  }

  const UI = global.BSIM_UI;
  if (UI) {
    if (typeof UI.renderBattle === 'function') {
      const origBattle = UI.renderBattle.bind(UI);
      UI.renderBattle = function() {
        origBattle();
        injectEnemyPortraits();
      };
    }
    if (typeof UI.renderStage === 'function') {
      const origStage = UI.renderStage.bind(UI);
      UI.renderStage = function() {
        origStage();
        injectEnemyPortraits();
      };
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
// ============================================================================
// ПАТЧ v1.9.0-p15 (BSIM): БОЕВЫЕ МИНИАТЮРЫ ЛЕГЕНДАРНЫХ (LM_battle / LG_battle)
// ============================================================================
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const UI = global.BSIM_UI;
  if (!DATA || !DATA.ARCHETYPES || typeof DATA.ARCHETYPES !== 'object') return;

  DATA.ARCHETYPES.legend_m = {
    name: '👑 Легендарный Воин Улья',
    sex: 'm',
    img: 'img/LM_battle.png',
    ico: '⚡',
    skill: 'Ужас Улья',
    skillType: 'active',
    phrase: 'Вот он — реальный ужас Улья!',
    stats: { str: 65, agi: 60, spd: 55, end: 65, int: 50, spi: 55 }
  };

  DATA.ARCHETYPES.legend_f = {
    name: '👑 Легендарная Воительница Улья',
    sex: 'f',
    img: 'img/LG_battle.png',
    ico: '🔥',
    skill: 'Ужас Улья',
    skillType: 'active',
    phrase: 'Вот он — реальный ужас Улья!',
    stats: { str: 58, agi: 68, spd: 62, end: 58, int: 55, spi: 60 }
  };

  DATA.ARCHETYPES.stab_nickolay = {
    name: '👑 Владелец Стаба (Nickolay)', sex: 'm', img: 'img/Nickolay_1.png', ico: '🔨',
    skill: 'Чугунный аргумент', skillType: 'active', phrase: 'Ни шагу назад — Стаб за спиной!',
    stats: { str: 18, agi: 8, spd: 6, end: 16, int: 6, spi: 6 }
  };
  DATA.ARCHETYPES.stab_nataly = {
    name: '👑 Владелица Стаба (Nataly)', sex: 'f', img: 'img/Nataly_1.png', ico: '👁️',
    skill: 'Взгляд Хозяйки Стаба', skillType: 'active', phrase: 'Стоять! Куда собрался?!',
    stats: { str: 5, agi: 17, spd: 8, end: 7, int: 16, spi: 7 }
  };
  DATA.ARCHETYPES.stab_mary = {
    name: '👑 Наследница Стаба (Mary)', sex: 'f', img: 'img/Mary_1.png', ico: '⚡',
    skill: 'Раньше, чем моргнёшь', skillType: 'active', phrase: 'Даже ствол поднять не успеете!',
    stats: { str: 5, agi: 18, spd: 18, end: 7, int: 7, spi: 5 }
  };

  if (DATA.MULT_MAP) {
    DATA.MULT_MAP.legend_m = { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 2.0, spi: 2.0 };
    DATA.MULT_MAP.legend_f = { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 2.0, spi: 2.0 };
  }

  if (typeof document !== 'undefined' && !document.getElementById('stiks-bsim-ally-pic-css')) {
    const st = document.createElement('style');
    st.id = 'stiks-bsim-ally-pic-css';
    st.textContent = '#col-allies .mini-pic{background:#121822 !important;border:1px solid #38bdf8;}#col-allies .mini-pic img{object-fit:contain !important;}';
    document.head.appendChild(st);
  }

  if (UI && typeof UI.init === 'function') {
    const curArch = (document.getElementById('sim-arch') || {}).value;
    UI.init();
    const aSel = document.getElementById('sim-arch');
    if (aSel && curArch && DATA.ARCHETYPES[curArch]) {
      aSel.value = curArch;
      if (typeof UI.syncSexByArch === 'function') UI.syncSexByArch();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
// ============================================================================
// ПАТЧ v1.9.0-p16a (BSIM): 17 АМУЛЕТОВ ПОЗОРА, ОПИСАНИЕ И ПАУЗА 2.2 СЕК
// ============================================================================
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const UI = global.BSIM_UI;
  if (!DATA || !UI) return;

  DATA.SHAME_AMULETS = {
    surgeon:    { n: '🤡 Игрушечный стетоскоп «Доктор Плюшева»', trig: 'atk', log: 'Хирург с ледяным лицом прикладывает розовый пластиковый стетоскоп к груди мутанта и ставит диагноз «воспаление хитрости». Тварь впадает в ступор!' },
    asiat:      { n: '👞 Связанные шнурками клоунские ботинки 59-го размера', trig: 'start', log: 'Азиат с боевым кличем раскручивает гигантские башмаки как нунчаки, но один с громким писком прилетает ему же по лбу. Мутанты складываются пополам от дикого ржача!' },
    schoolgirl: { n: '🍼 Рюкзачок с говорящим хомяком-повторюшкой', trig: 'hit', log: 'Хомяк пискляво передразнивает рык мутанта. Тварь замирает и начинает неуверенно ощупывать собственную пасть!' },
    nanny:      { n: '📣 Свисток физрука на радужном шнурке', trig: 'start', log: 'Воспитательница оглушительно свистит и грозит пальцем: «А ну марш в угол!». Даже элитник Улья вжимает голову в плечи!' },
    alkash:     { n: '🪣 Пластиковое ведро-шапка «Король похмелья»', trig: 'atk', log: 'Алкаш бьёт себя кулаком по ведру на голове — гулкий звон резонирует с перегаром, пробуждая древнюю ярость берсерка!' },
    cashier:    { n: '🏷️ Бейдж «Стажёр — Пятый год без отпуска»', trig: 'hit', log: 'Кассирша медленно поднимает пустой, мёртвый взгляд из-под бейджа. У мутанта стынет кровь в жилах от такой безысходности!' },
    gigolo:     { n: '🩲 Леопардовые стринги с хоботком «Аполлон»', trig: 'start', log: 'Жиголо эффектно распахивает полы плаща, демонстрируя трофейный леопард с пищащим хоботком. Мутанты замирают с отвисшими челюстями!' },
    tatan:      { n: '👡 Резиновый тапок «Прощай, молодость» на верёвочке', trig: 'hit', log: 'Удар сбивает с Татани любимый тапок! С диким рыком «ТЫ МНЕ ЕГО ТОЛЬКО ПОРВИ!» она обрушивает на врага всю мощь разъярённой фурии!' },
    prof:       { n: '🎓 Шапочка из фольги «Академик Улья»', trig: 'atk', log: 'Профессор поправляет антенну на фольге и зачитывает мутанту лекцию о квантовой природе спорового распада. Мозг твари уходит в перезагрузку!' },
    psih:       { n: '🧸 Плюшевый мишка с оторванным ухом «Доктор Фрейд»', trig: 'start', log: 'Психолог протягивает мутанту потрёпанного медведя и ледяным тоном спрашивает: «Расскажи, где тётя трогала?». Тварь в ужасе пятится!' },
    strip:      { n: '🪠 Вантуз со стразами «Шест на выезд»', trig: 'atk', log: 'Стриптизёрша с чпоком приклеивает блестящий вантуз к асфальту и исполняет вокруг него зажигательный пируэт. Мутант забывает, зачем нападал!' },
    vet:        { n: '🐕 Елизаветинский воротник «Конус стыда»', trig: 'hit', log: 'Ветеринар застревает конусом в дверном проёме, озверевает от собственного позора и бросается в яростную контратаку!' },
    kachok:     { n: '🦄 Гигантский «ЭТОТ САМЫЙ» на присоске (на лоб)', trig: 'hit', log: 'Приклеенный ко лбу качка гигантский «ЭТОТ САМЫЙ» на присоске при замахе врага пружинит и бьёт атакующего прямо в глаз! Враг ослеплён и оглушён!' },
    infected:   { n: '🚽 Ободок от унитаза на шее (трофей Улья)', trig: 'start', log: 'Заражённый грозно клацает челюстями сквозь фаянсовый ободок на шее. Вид «коронованного» мутанта вызывает у противников нервный тик!' },
    kvaz:       { n: '🍾 Тройной одеколон «Эликсир 1982»', trig: 'atk', log: 'Кваз случайно разбивает пузырёк на своей могучей груди — выдержанное облако спирта и хвои накрывает арену. Враг лупит вслепую, утирая едкие слёзы!' },
    legend_m:   { n: '🏋️ Легендарный эспандер Кегеля «Стальной хват»', trig: 'start', log: 'Легендарный воин с суровым лицом сжимает титановый тренажёр с лязгом капкана. Самый матёрый враг понимает, что с этим психом лучше не связываться!' },
    legend_f:   { n: '👑 Легендарный страпон «Власть матриарха»', trig: 'start', log: 'Легендарная воительница с суровым видом поправляет ремни и угрожающе потрясает «трофеем» старого мира. Самый матёрый враг мгновенно теряет боевой дух!' },
    stab_nickolay: { n: '⛓️ Ошейник-стальная цепь', trig: 'atk', chance: 0.30, log: 'Звенья стальной цепи на шее Николая со звоном срываются в удар, оглушая противника!' },
    stab_nataly:   { n: '📖 Книга Гарри Поттера', trig: 'hit', chance: 0.30, log: 'Страницы книги Натали вспыхивают синим светом — удар врага рассеивается в пустоту!' },
    stab_mary:     { n: '📱 Сотовый телефон', trig: 'start', chance: 0.40, log: 'Мэри включает вспышку смартфона на максимум — противник полностью ослеплён (-100% меткости)!' }
  };

  UI.showAmuletBanner = function(title, desc) {
    const layer = document.getElementById('stage-floats');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'skill-banner';
    el.style.cssText = 'width:88%;border-color:#f59e0b;background:rgba(24,14,12,0.96);animation:none;opacity:1;';
    el.innerHTML = `<div style="font-size:20px;">🧿</div><div class="skill-banner-title" style="color:#fbbf24;font-size:11px;">${title}</div>` +
      `<div style="font-size:10px;color:#f8fafc;margin-top:4px;line-height:1.3;">${desc}</div>`;
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 2150);
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
// ============================================================================
// ПАТЧ v1.9.0-p16b (BSIM): БОЕВЫЕ ТРИГГЕРЫ АМУЛЕТОВ ПОЗОРА И ПАУЗА 2.2 СЕК
// ============================================================================
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!DATA || !CORE || !UI) return;

  async function tryFireBsimAmulet(phase) {
    const st = CORE.state;
    if (!st || st.finished || !st.player) return;
    const p = st.player;
    const am = DATA.SHAME_AMULETS && DATA.SHAME_AMULETS[p.archKey];
    if (!am || am.trig !== phase) return;
    if (st.isRaidBridge && !p.hasTalisman) return;
    const fireCh = am.chance || 0.25;
    if (Math.random() >= fireCh) return;

    const alive = (st.enemies || []).filter(e => !e.dead);
    if (!alive.length) return;

    if (AUD) AUD.playSfx('shout');
    UI.showAmuletBanner(am.n, am.log);
    UI.log(`🧿 <b>[${am.n}]</b>: ${am.log}`);

    const key = p.archKey;
    if (key === 'surgeon' || key === 'prof') {
      const trg = alive[0];
      trg.debuff = Math.max(trg.debuff || 0, 2);
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '💫 УДИВЛЕНИЕ (-25%)', 'float-crit');
    } else if (key === 'asiat' || key === 'gigolo') {
      alive.slice(0, 2).forEach(e => {
        e.stun = Math.max(e.stun || 0, 1);
        UI.popBack('u-' + e.id, false, '😂 СТУПОР (1х)', 'float-crit');
      });
    } else if (key === 'schoolgirl' || key === 'strip' || key === 'kachok') {
      const trg = alive[0];
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '💫 ОГЛУШЁН (1х)', 'float-crit');
    } else if (key === 'nanny' || key === 'psih' || key === 'legend_m' || key === 'legend_f') {
      const top = alive.slice().sort((a, b) => b.rank - a.rank)[0];
      top.debuff = Math.max(top.debuff || 0, 2);
      UI.popBack('u-' + top.id, false, '😱 СТРАХ (-25%)', 'float-skill');
    } else if (key === 'alkash') {
      p.buff = Math.max(p.buff || 1, 1.5);
      const heal = Math.max(1, Math.round(p.maxHp * 0.10));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      UI.popBack('u-player', true, `🔥 КУРАЖ (+${heal} ОЗ)`, 'float-skill');
    } else if (key === 'cashier') {
      const trg = alive[0];
      trg.dist = (trg.dist || 0) + 1;
      trg.debuff = Math.max(trg.debuff || 0, 2);
      UI.popBack('u-' + trg.id, false, '😱 ОТСТУПИЛ (-25%)', 'float-skill');
    } else if (key === 'tatan' || key === 'vet') {
      p.buff = Math.max(p.buff || 1, key === 'tatan' ? 1.45 : 1.35);
      UI.popBack('u-player', true, '😡 ЯРОСТЬ (+УРОН)', 'float-skill');
    } else if (key === 'infected') {
      alive.forEach(e => {
        if (e.rank < p.rank) { e.stun = Math.max(e.stun || 0, 1); UI.popBack('u-' + e.id, false, '😱 УЖАС (1х)', 'float-crit'); }
        else { e.debuff = Math.max(e.debuff || 0, 2); UI.popBack('u-' + e.id, false, '😂 ХОХОТ (-25%)', 'float-skill'); }
      });
    } else if (key === 'kvaz') {
      const trg = alive[0];
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '🤢 СЛЁЗЫ (ПРОМАХ)', 'float-skill');
    } else if (key === 'stab_nickolay') {
      const trg = alive[0];
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '⛓️ СТАН ЦЕПЬЮ (1х)', 'float-crit');
    } else if (key === 'stab_nataly') {
      p.shieldHits = (p.shieldHits || 0) + 1;
      UI.popBack('u-player', true, '📖 МАГИЯ: УКЛОНЕНИЕ!', 'float-skill');
    } else if (key === 'stab_mary') {
      const trg = alive[Math.floor(Math.random() * alive.length)];
      trg.stun = Math.max(trg.stun || 0, 1);
      trg.debuff = Math.max(trg.debuff || 0, 1);
      UI.popBack('u-' + trg.id, false, '📱 СЛЕПОТА -100%', 'float-crit');
    }

    UI.renderBattle();
    await UI.wait(2200);
  }

  const origEnter = UI.enterBattle.bind(UI);
  UI.enterBattle = async function() {
    origEnter();
    const st = CORE.state;
    const am = st && st.player && DATA.SHAME_AMULETS[st.player.archKey];
    if (am) this.log(`🧿 Амулет в слоте: <b>${am.n}</b> (шанс 25%)`);
    if (st) {
      st.busy = true;
      this.renderBattle();
      await tryFireBsimAmulet('start');
      st.busy = false;
      this.renderBattle();
    }
  };

  const origActAttack = UI.actAttack.bind(UI);
  UI.actAttack = async function() {
    const st = CORE.state;
    if (!st || st.busy || st.finished) return;
    st.busy = true;
    this.renderBattle();
    await tryFireBsimAmulet('atk');
    st.busy = false;
    await origActAttack();
    if (CORE.state && CORE.state.player) CORE.state.player.buff = 1;
  };

  const origRunEnemies = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    const hpBefore = st && st.player ? st.player.hp : 0;
    await origRunEnemies();
    if (CORE.state && !CORE.state.finished) {
      CORE.state.busy = true;
      this.renderBattle();
      if (CORE.state.player.hp < hpBefore) await tryFireBsimAmulet('hit');
      await tryFireBsimAmulet('start');
      CORE.state.busy = false;
      this.renderBattle();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
// ============================================================================
// ПАТЧ v1.9.0-p27-bsim1: ПОДДЕРЖКА АВТО («КОРД»/РАКЕТЫ) И СТАИ В BSIM
// ============================================================================
(function(global) {
  'use strict';
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!UI || !CORE) return;

  const SUPPORT_OPTS = {
    none:   null,
    kord:   { kind: 'car',  name: '🔫 Пулемёт «Корд» (10с)',      maxRank: 8, durSec: 10, stun: 0 },
    rockets:{ kind: 'car',  name: '🚀 Ракетный комплекс (15с)',   maxRank: 9, durSec: 15, stun: 2 },
    fierce: { kind: 'pack', name: '🐾 Свора Бешеных Лютых (10с)', maxRank: 8, durSec: 10, stun: 0 },
    titan:  { kind: 'pack', name: '👹 Альфа-Титан Улья (15с)',    maxRank: 9, durSec: 15, stun: 2 }
  };

  // Добавляем выпадающий список «Поддержка» в конструктор bsim.html
  const startBtn = document.querySelector('button[onclick="BSIM_UI.enterBattle()"]');
  if (startBtn && startBtn.parentNode && !document.getElementById('sim-support')) {
    const row = document.createElement('div');
    row.style.marginTop = '6px';
    row.innerHTML = '<label>Огневая поддержка / Сопровождение стаи</label>' +
      '<select id="sim-support">' +
      '<option value="none">Без поддержки</option>' +
      '<option value="kord">🔫 Джип: Пулемёт «Корд» (10с • Элита и ниже)</option>' +
      '<option value="rockets">🚀 Грузовик: Ракетный комплекс (15с • Скреббер + стан 2х)</option>' +
      '<option value="fierce">🐾 Стая: Свора Бешеных Лютых (10с • мяу/шмяк)</option>' +
      '<option value="titan">👹 Стая: Альфа-Титан Улья (15с • стан 2х + плюх/косяк)</option>' +
      '</select>';
    startBtn.parentNode.insertBefore(row, startBtn);
  }

  UI.playSupportSfx = function(isPack, isHeavy) {
    const AUD = global.BSIM_AUDIO;
    const c = AUD && AUD.ensureCtx();
    const shouts = ['🐱 МЯУ-РРР!', '💦 ШМЯК!', '🫧 ПЛЮХ!', '🤪 КОСЯК!'];
    const shout = shouts[Math.floor(Math.random() * shouts.length)];
    if (!c) return shout;
    const now = c.currentTime, o = c.createOscillator(), g = c.createGain();
    if (isPack) {
      o.type = shout.includes('МЯУ') ? 'triangle' : 'sawtooth';
      o.frequency.setValueAtTime(shout.includes('МЯУ') ? 340 : 190, now);
      o.frequency.exponentialRampToValueAtTime(shout.includes('МЯУ') ? 620 : 45, now + 0.25);
    } else {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(isHeavy ? 130 : 280, now);
      o.frequency.exponentialRampToValueAtTime(38, now + (isHeavy ? 0.35 : 0.14));
    }
    g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + 0.37);
    return shout;
  };

  UI.runSupportStrikeAnim = function(sup, enemies) {
    return new Promise(resolve => {
      const isPack = sup.kind === 'pack', isHeavy = sup.durSec >= 15;
      const totalMs = sup.durSec * 1000, stepMs = 650, ticks = Math.floor(totalMs / stepMs);
      const ov = document.createElement('div');
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(6,4,8,0.95);z-index:9990;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#fff;';
      ov.innerHTML = `<div style="width:100%;max-width:400px;background:#191018;border:2px solid #ef4444;border-radius:10px;padding:14px;text-align:center;">` +
        `<div style="color:#fde047;font-weight:bold;font-size:13px;margin-bottom:8px;">${sup.name}</div>` +
        `<div id="bsim-sup-shout" style="font-size:20px;color:#ff8a8a;margin:12px 0;font-weight:bold;">${isPack ? '🐱 МЯУ-РРР!' : '💥 ОГОНЬ!'}</div>` +
        `<div style="width:100%;height:8px;background:#291518;border-radius:4px;overflow:hidden;"><div id="bsim-sup-bar" style="width:0%;height:100%;background:#ef4444;"></div></div></div>`;
      document.body.appendChild(ov);

      let t = 0;
      const tm = setInterval(() => {
        t++;
        const shout = UI.playSupportSfx(isPack, isHeavy);
        const sEl = document.getElementById('bsim-sup-shout'), bEl = document.getElementById('bsim-sup-bar');
        if (sEl) sEl.textContent = isPack ? shout : (isHeavy ? `🚀 ЗАЛП #${t}/${ticks}!` : `🔥 ОЧЕРЕДЬ #${t}/${ticks}!`);
        if (bEl) bEl.style.width = Math.min(100, Math.round((t / ticks) * 100)) + '%';
        if (t >= ticks) {
          clearInterval(tm);
          const alive = enemies.filter(e => !e.dead && Number(e.rank || 0) <= sup.maxRank);
          let killed = 0, damaged = 0;
          if (alive.length > 0) {
            if (Math.random() < 0.50) {
              const trg = alive.slice().sort((a, b) => Number(b.rank || 0) - Number(a.rank || 0))[0];
              trg.hp = CORE.state.mode === 'game' ? 0 : 1;
              if (CORE.state.mode === 'game') trg.dead = true;
              killed = 1;
            } else {
              alive.forEach(en => {
                const cut = Math.max(1, Math.round((en.maxHp || en.hp || 50) * 0.30));
                en.hp = Math.max(1, (en.hp || 10) - cut);
                damaged++;
              });
            }
          }
          if (sup.stun > 0) enemies.filter(e => !e.dead).forEach(en => { en.stun = Math.max(en.stun || 0, sup.stun); });
          setTimeout(() => { if (ov.parentNode) ov.remove(); resolve({ killed, damaged, stun: sup.stun }); }, 350);
        }
      }, stepMs);
    });
  };

  global.BSIM_SUPPORT_OPTS = SUPPORT_OPTS;
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
// ============================================================================
// ПАТЧ v1.9.0-p27-bsim2: КНОПКА ПОДДЕРЖКИ В БОЮ И СРАБАТЫВАНИЕ ПЕРЕД ХОДОМ
// ============================================================================
(function(global) {
  'use strict';
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!UI || !CORE) return;

  const origEnter = UI.enterBattle.bind(UI);
  UI.enterBattle = async function() {
    await origEnter();
    const selKey = (document.getElementById('sim-support') || {}).value || 'none';
    const sup = global.BSIM_SUPPORT_OPTS && global.BSIM_SUPPORT_OPTS[selKey];
    if (CORE.state && sup) {
      CORE.state.supportCfg = Object.assign({}, sup);
      CORE.state.supportUsed = false;
      CORE.state.supportQueued = false;
      this.renderBattle();
    }
  };

  UI.callSimSupport = async function() {
    const st = CORE.state;
    if (!st || st.busy || st.finished || !st.supportCfg || st.supportUsed) return;
    st.supportUsed = true;
    st.supportQueued = true;
    st.busy = true;
    this.log(`📡 <b>${st.player.name}</b> запрашивает: <b>${st.supportCfg.name}</b>! Атака пропущена, удар накроет врагов перед следующим ходом.`);
    this.renderBattle();
    await this.runEnemiesTurn();
  };

  const origActAttack = UI.actAttack.bind(UI);
  UI.actAttack = async function() {
    const st = CORE.state;
    if (st && st.supportQueued && st.supportCfg && !st.finished) {
      st.supportQueued = false;
      st.busy = true;
      this.renderBattle();
      const res = await this.runSupportStrikeAnim(st.supportCfg, st.enemies);
      this.log(`💥 <b>[${st.supportCfg.name}]</b>: убито ${res.killed}, ранено (-30% ОЗ) ${res.damaged}${res.stun ? ', оглушение на 2 хода!' : '!'}`);
      st.busy = false;
      this.renderBattle();
      if (this.checkBattleEnd()) return;
    }
    await origActAttack();
  };

  const origRenderBattle = UI.renderBattle.bind(UI);
  UI.renderBattle = function() {
    origRenderBattle();
    const st = CORE.state;
    const abBox = document.getElementById('battle-abilities');
    if (!st || !st.supportCfg || !abBox || document.getElementById('btn-bsim-support')) return;
    const btn = document.createElement('button');
    btn.id = 'btn-bsim-support';
    btn.className = 'btn btn-primary';
    btn.disabled = Boolean(st.busy || st.finished || st.supportUsed);
    btn.textContent = st.supportUsed
      ? `${st.supportCfg.name} — Использовано`
      : `📡 Вызвать: ${st.supportCfg.name} (пропуск атаки → удар перед след. ходом)`;
    btn.onclick = () => UI.callSimSupport();
    abBox.appendChild(btn);
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
// ============================================================================
// ПАТЧ BSIM-COOP (ЧАСТЬ 1): ОТРЯД 1-5 ИГРОКОВ И РЕНДЕР КОМАНДЫ В BSIM.HTML
// ============================================================================
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  CORE.startFromBridgePayload = function(payload) {
    const alliesRaw = Array.isArray(payload.allies) && payload.allies.length ? payload.allies : [payload.player];
    const enemiesRaw = Array.isArray(payload.enemies) ? payload.enemies : [];
    const loc = payload.loc || 'city';

    const allies = alliesRaw.slice(0, 5).map((h, idx) => {
      const archKey = h.archKey || h.arch || 'kachok';
      const arch = DATA.ARCHETYPES[archKey] || DATA.ARCHETYPES.kachok;
      const lvl = Math.max(0, Number(h.lvl) || 0);
      const pRank = this.getPlayerRankByLvl(lvl);
      const weap = h.weap || { name: 'Кулаки', cls: 1, dmg: 4, isGun: false, sound: 'Дыщ!', sfx: 'melee' };
      const learned = (h.learned || []).map(item => {
        const dar = DATA.DARS[item.darKey];
        const br = (dar && item.branchId) ? (dar.branches || []).find(b => b.id === item.branchId) : null;
        const tp = br ? br.type : (dar ? dar.type : 'active');
        const maxC = tp === 'passive' ? 0 : this.calcMaxCharges(item.lvl);
        return {
          darKey: item.darKey,
          branchId: item.branchId || '',
          lvl: Number(item.lvl) || 1,
          manaAnchor: Number(item.manaAnchor) || 0,
          charges: item.charges !== undefined ? item.charges : maxC,
          maxCharges: maxC,
          usedRound: false
        };
      });

      return {
        uid: h.uid || ('ally_' + idx),
        domId: idx === 0 ? 'u-player' : ('u-ally-' + idx),
        name: h.name || arch.name,
        archKey,
        ico: h.ico || arch.ico || '✨',
        lvl,
        rank: pRank,
        img: h.img || arch.img || 'img/kachok.jpeg',
        hp: Math.max(1, Number(h.hp) || 20),
        maxHp: Math.max(10, Number(h.maxHp) || 20),
        mana: Math.max(0, Number(h.mana) || 10),
        maxMana: Math.max(10, Number(h.maxMana) || 20),
        stats: Object.assign({ str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 }, h.stats || {}),
        xpGained: { str: 0, agi: 0, spd: 0, end: 0, int: 0, spi: 0 },
        stat: 10,
        weap,
        altWeap: h.altWeap || null,
        armCls: Number(h.armCls) || 0,
        armFlat: Number(h.armFlat) || 0,
        skill: h.skill || arch.skill,
        skillType: h.skillType || arch.skillType || 'active',
        skillUsed: false,
        hasTalisman: Boolean(h.hasTalisman),
        phrase: h.phrase || arch.phrase,
        learned,
        buff: 1,
        shieldHits: 0
      };
    });

    const lead = allies.at(0);
    const hasAnyGun = allies.some(a => a && a.weap && a.weap.isGun);
    const bestGunRank = allies.reduce((mx, a) => (a && a.weap && a.weap.isGun) ? Math.max(mx, a.rank) : mx, lead.rank);
    const enemies = enemiesRaw.map((en, idx) => {
      const rNum = Math.max(0, Math.min(9, Number(en.rank) || 0));
      const zInfo = DATA.Z_RANKS.find(z => z.r === rNum) || DATA.Z_RANKS.at(0);
      const eDist = hasAnyGun ? Math.max(0, 2 + (bestGunRank - rNum)) : 0;
      const eHp = Number(en.hp) || zInfo.hp || 40;
      return {
        id: 'en_' + idx,
        name: en.name || zInfo.name,
        rank: rNum,
        lvl: Number(en.lvl) || zInfo.minLvl || 0,
        dist: eDist,
        maxDist: Math.max(1, eDist),
        hp: eHp,
        maxHp: Number(en.maxHp) || eHp,
        agi: Number(en.agi) || zInfo.agi,
        dmg: Number(en.dmg) || zInfo.dmg,
        sound: zInfo.sound,
        sfx: zInfo.sfx || 'bite',
        stun: 0,
        debuff: 0,
        dead: false,
        isHuman: Boolean(en.isHuman),
        isScrubber: Boolean(en.isScrubber)
      };
    });

    this.state = {
      mode: 'game',
      isRaidBridge: true,
      zId: payload.zId || '',
      loc,
      round: 1,
      busy: false,
      finished: false,
      activeId: lead.domId,
      allies,
      allyIdx: 0,
      player: lead,
      enemies
    };
    return this.state;
  };

  const origRenderBattle = UI.renderBattle.bind(UI);
  UI.renderBattle = function() {
    origRenderBattle();
    const st = CORE.state;
    if (!st) return;

    if (Array.isArray(st.allies) && st.allies.length > 1) {
      const colA = document.getElementById('col-allies');
      if (colA) {
        colA.innerHTML = st.allies.map((al, i) => {
          const pFb = encodeURIComponent(DATA.getRankFallbackSvg(al.rank, true));
          const isCur = (!st.finished && i === st.allyIdx && al.hp > 0);
          const pct = Math.max(0, Math.min(100, Math.round((al.hp / Math.max(1, al.maxHp)) * 100)));
          return `<div id="${al.domId}" class="mini-unit ally ${isCur ? 'active-turn' : ''} ${al.hp <= 0 ? 'dead' : ''}">` +
            `<div class="mini-pic"><img src="${al.img}" onerror="this.onerror=null;this.src='data:image/svg+xml;utf8,${pFb}';"></div>` +
            `<div class="mini-meta"><div class="mini-lbl">${isCur ? '▶ ' : ''}${al.name}</div>` +
            `<div class="mini-bar"><div class="mini-fill ally" style="width:${pct}%;"></div></div></div></div>`;
        }).join('');
      }
      const distEl = document.getElementById('stage-dist');
      if (distEl && !st.finished && st.player) {
        const aliveEn = st.enemies.filter(e => !e.dead).length;
        distEl.textContent = `Раунд ${st.round} • Ход: ${st.player.name} (${st.allyIdx + 1}/${st.allies.length}) • Врагов: ${aliveEn}`;
      }
    }

    const abBox = document.getElementById('battle-abilities');
    if (abBox && !st.finished && st.player && st.player.altWeap && !document.getElementById('btn-bsim-switch-w')) {
      const sw = document.createElement('button');
      sw.id = 'btn-bsim-switch-w';
      sw.className = 'btn';
      sw.disabled = Boolean(st.busy);
      sw.style.cssText = 'text-align:left;border-color:#38bdf8;color:#bae6fd;font-weight:bold;';
      sw.textContent = `🔄 Сменить оружие (0 ОХ): ${st.player.weap.name} → ${st.player.altWeap.name}`;
      sw.onclick = () => {
        const tmp = st.player.weap;
        st.player.weap = st.player.altWeap;
        st.player.altWeap = tmp;
        UI.log(`🔄 <b>${st.player.name}</b> сменил оружие (0 ОХ): <b>${st.player.weap.name}</b>!`);
        UI.renderBattle();
      };
      abBox.insertBefore(sw, abBox.firstChild);
    }

    if (st.isRaidBridge && st.finished && abBox && !document.getElementById('btn-return-to-raid')) {
      const ret = document.createElement('button');
      ret.id = 'btn-return-to-raid';
      ret.className = 'btn btn-ok';
      ret.style.cssText = 'width:100%;padding:10px;font-size:12px;margin-top:6px;';
      ret.textContent = '▶ Вернуться на карту рейда';
      ret.onclick = () => UI.finishRaidBridge();
      abBox.appendChild(ret);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  const BRIDGE_KEY = 'stiks_bsim_raid_bridge_v1';

  const origActAttack = UI.actAttack.bind(UI);
  UI.actAttack = async function() {
    const st = CORE.state;
    if (!st || !Array.isArray(st.allies) || st.allies.length <= 1) {
      return origActAttack();
    }

    const savedRunEn = UI.runEnemiesTurn;
    let passed = false;

    UI.runEnemiesTurn = async function() {
      const sNow = CORE.state;
      if (!sNow || sNow.finished) return;
      let nextIdx = -1;
      for (let i = sNow.allyIdx + 1; i < sNow.allies.length; i++) {
        if (sNow.allies[i] && sNow.allies[i].hp > 0) {
          nextIdx = i;
          break;
        }
      }
      if (nextIdx !== -1) {
        passed = true;
        sNow.allyIdx = nextIdx;
        sNow.player = sNow.allies[nextIdx];
        sNow.activeId = sNow.player.domId;
        sNow.busy = false;
        UI.log('👉 Ход союзника: <b>' + sNow.player.name + '</b>!');
        UI.renderBattle();
      } else {
        UI.runEnemiesTurn = savedRunEn;
        await savedRunEn.call(UI);
      }
    };

    try {
      await origActAttack();
    } finally {
      UI.runEnemiesTurn = savedRunEn;
      if (passed && CORE.state && !CORE.state.finished) {
        CORE.state.busy = false;
        this.renderBattle();
      }
    }
  };

  const origRunEnemies = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    if (st && Array.isArray(st.allies) && st.allies.length > 1) {
      const aliveAllies = st.allies.filter(function(a) { return a && a.hp > 0; });
      if (aliveAllies.length > 0) {
        st.player = aliveAllies[Math.floor(Math.random() * aliveAllies.length)];
      }
    }

    await origRunEnemies();

    const cur = CORE.state;
    if (cur && !cur.finished && Array.isArray(cur.allies) && cur.allies.length > 1) {
      cur.allies.forEach(function(al) {
        al.learned.forEach(function(it) { it.usedRound = false; });
      });
      const firstAlive = cur.allies.findIndex(function(a) { return a && a.hp > 0; });
      if (firstAlive !== -1) {
        cur.allyIdx = firstAlive;
        cur.player = cur.allies[firstAlive];
        cur.activeId = cur.player.domId;
        this.renderBattle();
      }
    }
  };

  const origCheckEnd = UI.checkBattleEnd.bind(UI);
  UI.checkBattleEnd = function() {
    const st = CORE.state;
    if (!st || st.mode !== 'game' || st.finished) return false;
    if (Array.isArray(st.allies) && st.allies.length > 1) {
      const anyAliveAlly = st.allies.some(function(a) { return a && a.hp > 0; });
      const anyAliveEnemy = st.enemies.some(function(e) { return e && !e.dead; });
      if (!anyAliveEnemy) {
        st.finished = true;
        st.busy = false;
        st.activeId = '';
        this.log('🏆 <b>СОВМЕСТНАЯ ПОБЕДА!</b> Все противники уничтожены!');
        this.renderBattle();
        return true;
      }
      if (!anyAliveAlly) {
        st.finished = true;
        st.busy = false;
        st.activeId = '';
        this.log('💀 <b>ОТРЯД ПОГИБ!</b> Все участники боя пали.');
        this.renderBattle();
        return true;
      }
      if (st.player && st.player.hp <= 0) {
        const nextA = st.allies.findIndex(function(a) { return a && a.hp > 0; });
        if (nextA !== -1) {
          st.allyIdx = nextA;
          st.player = st.allies[nextA];
          st.activeId = st.player.domId;
          st.busy = false;
          this.log('⚠️ Боец пал, ход переходит к <b>' + st.player.name + '</b>!');
          this.renderBattle();
        }
      }
      return false;
    }
    return origCheckEnd();
  };

  UI.finishRaidBridge = function() {
    const st = CORE.state;
    if (!st) return;
    const result = {
      done: true,
      zId: st.zId,
      victory: st.enemies.every(function(e) { return e.dead; }),
      allies: (st.allies || [st.player]).map(function(a) {
        return {
          uid: a.uid,
          hp: Math.max(0, Math.round(a.hp)),
          mana: Math.max(0, Math.round(a.mana)),
          stats: a.stats,
          xpGained: a.xpGained
        };
      }),
      enemies: st.enemies.map(function(e) {
        return {
          name: e.name,
          rank: e.rank,
          lvl: e.lvl,
          dead: Boolean(e.dead),
          isHuman: Boolean(e.isHuman),
          isScrubber: Boolean(e.isScrubber)
        };
      })
    };
    try { localStorage.setItem(BRIDGE_KEY + '_res', JSON.stringify(result)); } catch (e) {}
    if (global.parent && global.parent !== global) {
      try { global.parent.postMessage({ type: 'STIKS_BSIM_DONE', payload: result }, '*'); } catch (e) {}
    }
  };

  function bootRaidBridgeIfNeeded() {
    const searchStr = String((global.location && global.location.search) || '');
    if (searchStr.indexOf('raid=1') === -1) return;
    let raw = null;
    try { raw = JSON.parse(localStorage.getItem(BRIDGE_KEY + '_req') || 'null'); } catch (e) {}
    if (!raw || typeof CORE.startFromBridgePayload !== 'function') return;

    CORE.startFromBridgePayload(raw);
    document.getElementById('screen-setup').classList.add('hidden');
    document.getElementById('screen-battle').classList.remove('hidden');
    document.getElementById('btn-mode-toggle').classList.add('hidden');
    const refillBtn = document.getElementById('btn-refill-mana');
    if (refillBtn) refillBtn.classList.add('hidden');
    const svg = document.getElementById('stage-bg-svg');
    if (svg) svg.innerHTML = DATA.getSceneBgSvg(raw.loc || 'city');
    const feed = document.getElementById('sim-feed');
    if (feed) feed.innerHTML = '';
    UI.renderBattle();
    const names = CORE.state.allies.map(function(a) { return a.name; }).join(', ');
    UI.log('⚔ <b>РЕАЛЬНЫЙ БОЙ!</b> Участники отряда (радиус 3 кл.): <b>' + names + '</b>');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootRaidBridgeIfNeeded);
  else setTimeout(bootRaidBridgeIfNeeded, 50);
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
// ============================================================================
// ПАТЧ BSIM-COOP (ЧАСТЬ 3): ДОБАВЛЕНИЕ СОЮЗНИКОВ (ДО 5) В КОНСТРУКТОР BSIM.HTML
// ============================================================================
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  UI.extraAllies = [];

  // 1. Встраиваем блок «Союзники отряда (до 5)» в Секцию 1 конструктора
  const archSel = document.getElementById('sim-arch');
  const setupBox1 = archSel && archSel.closest('.box');
  if (setupBox1 && !document.getElementById('bsim-allies-builder')) {
    const wrap = document.createElement('div');
    wrap.id = 'bsim-allies-builder';
    wrap.style.cssText = 'margin-top:8px;padding-top:6px;border-top:1px dashed #4a1c1c;';
    wrap.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">' +
        '<span style="color:#86efac;font-size:10.5px;font-weight:bold;">🤝 Союзники в отряде (всего до 5 бойцов):</span>' +
        '<button type="button" class="btn btn-primary btn-sm" onclick="BSIM_UI.addExtraAlly()">+ Союзник</button>' +
      '</div>' +
      '<div id="bsim-extra-allies-list" class="chip-list"></div>';
    setupBox1.appendChild(wrap);
  }

  UI.addExtraAlly = function() {
    if (this.extraAllies.length >= 4) return;
    const archKey = (document.getElementById('sim-arch') || {}).value || 'kachok';
    const sex = (document.getElementById('sim-sex') || {}).value || 'm';
    const lvl = Math.max(0, Number((document.getElementById('sim-lvl') || {}).value) || 15);
    const weapKey = (document.getElementById('sim-weap') || {}).value || 'gun_2';
    const armCls = Number((document.getElementById('sim-armor') || {}).value) || 2;
    this.extraAllies.push({
      archKey,
      sex,
      lvl,
      weapKey,
      armCls,
      learned: JSON.parse(JSON.stringify(this.learned || []))
    });
    this.renderExtraAlliesList();
  };

  UI.removeExtraAlly = function(idx) {
    this.extraAllies.splice(idx, 1);
    this.renderExtraAlliesList();
  };

  UI.renderExtraAlliesList = function() {
    const box = document.getElementById('bsim-extra-allies-list');
    if (!box) return;
    if (!this.extraAllies.length) {
      box.innerHTML = '<div style="font-size:10px;color:#7a8a80;">Союзники не добавлены (соло-тест 1 боец). Выберите параметры выше и нажмите «+ Союзник».</div>';
      return;
    }
    box.innerHTML = this.extraAllies.map((al, i) => {
      const aMeta = DATA.ARCHETYPES[al.archKey] || { name: al.archKey, ico: '✨' };
      const wMeta = DATA.WEAPONS[al.weapKey] || { name: 'Кулаки' };
      return `<div class="chip-row"><span>🤝 <b>${aMeta.ico || '✨'} ${aMeta.name} #${i + 2}</b> (Ур.${al.lvl} • ${wMeta.name} • Бр.${al.armCls})</span>` +
        `<button type="button" class="btn btn-sm" onclick="BSIM_UI.removeExtraAlly(${i})">✖</button></div>`;
    }).join('');
  };

  UI.renderExtraAlliesList();

  // 2. Перехватываем enterBattle: если добавлены союзники, запускаем совместный бой (1 + extraAllies)
  const origEnter = UI.enterBattle.bind(UI);
  UI.enterBattle = async function() {
    if (!this.extraAllies || !this.extraAllies.length) {
      return origEnter();
    }

    if (!this.enemyRanks.length) this.enemyRanks = Array.of(0);
    if (this.battlesCount > 0 && global.BSIM_AUDIO) global.BSIM_AUDIO.nextTrack(false);
    this.battlesCount++;

    const mode = (document.getElementById('sim-mode') || {}).value || 'sandbox';
    const loc = (document.getElementById('sim-loc') || {}).value || 'city';

    const leadCfg = {
      archKey: (document.getElementById('sim-arch') || {}).value || 'kachok',
      sex: (document.getElementById('sim-sex') || {}).value || 'm',
      lvl: Number((document.getElementById('sim-lvl') || {}).value) || 15,
      weapKey: (document.getElementById('sim-weap') || {}).value || 'gun_2',
      armCls: Number((document.getElementById('sim-armor') || {}).value) || 2,
      learned: this.learned
    };

    const allConfigs = [leadCfg].concat(this.extraAllies).slice(0, 5);
    const alliesPayload = allConfigs.map((c, idx) => {
      const arch = DATA.ARCHETYPES[c.archKey] || DATA.ARCHETYPES.kachok;
      const weap = DATA.WEAPONS[c.weapKey] || DATA.WEAPONS.gun_2;
      let img = arch.img || 'img/kachok.jpeg';
      if (c.archKey === 'psih' || c.archKey === 'kvaz') img = c.sex === 'f' ? arch.imgF : arch.imgM;
      const lvl = Math.max(0, Number(c.lvl) || 0);
      const baseSt = Object.assign({ str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 }, arch.stats || {});
      const multSt = (DATA.MULT_MAP && DATA.MULT_MAP[c.archKey]) || {};
      const stats = {};
      ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => {
        stats[k] = Math.round((baseSt[k] + lvl * 1.6 * (Number(multSt[k]) || 1)) * 10) / 10;
      });
      const realHp = Math.max(12, Math.round(14 + stats.end * 1.35));
      const realMana = Math.max(25, 10 + Math.floor(stats.spi) * 2);
      const hp = mode === 'sandbox' ? 1000000 : realHp;
      const mana = mode === 'sandbox' ? Math.max(120, realMana) : realMana;

      return {
        uid: 'sim_ally_' + idx,
        name: `${arch.name} #${idx + 1}`,
        archKey: c.archKey,
        ico: arch.ico || '✨',
        lvl,
        img,
        hp,
        maxHp: hp,
        mana,
        maxMana: mana,
        stats,
        weap: Object.assign({}, weap),
        armCls: c.armCls,
        armFlat: DATA.ARMOR_FLAT[c.armCls] || 0,
        skill: arch.skill,
        skillType: arch.skillType || 'active',
        phrase: arch.phrase,
        learned: c.learned || []
      };
    });

    const enemiesPayload = this.enemyRanks.map(rNum => {
      const z = DATA.Z_RANKS.find(x => x.r === rNum) || DATA.Z_RANKS.at(0);
      const hp = mode === 'sandbox' ? 1000000 : (z.hp || 40);
      return { name: z.name, rank: z.r, lvl: z.minLvl || 0, hp, maxHp: hp, agi: z.agi, dmg: z.dmg };
    });

    const st = CORE.startFromBridgePayload({
      zId: 'sim_coop',
      loc,
      player: alliesPayload.at(0),
      allies: alliesPayload,
      enemies: enemiesPayload
    });
    st.mode = mode;
    st.isRaidBridge = false;

    document.getElementById('screen-setup').classList.add('hidden');
    document.getElementById('screen-battle').classList.remove('hidden');
    document.getElementById('btn-mode-toggle').classList.remove('hidden');
    const refillBtn = document.getElementById('btn-refill-mana');
    if (refillBtn) refillBtn.classList.toggle('hidden', mode === 'game');

    const svg = document.getElementById('stage-bg-svg');
    if (svg) svg.innerHTML = DATA.getSceneBgSvg(loc);
    const feed = document.getElementById('sim-feed');
    if (feed) feed.innerHTML = '';

    this.renderBattle();
    this.log(`🤝 <b>СОВМЕСТНЫЙ ТЕСТ (${st.allies.length} бойцов):</b> ${st.allies.map(a => a.name).join(', ')}`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
(function(global) {
  'use strict';
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!CORE || !UI) return;

  // 1. Сохраняем поля faction, isSenior, img, hasGun, murDar, atomitShield при старте из рейда
  if (typeof CORE.startFromBridgePayload === 'function') {
    const prevBridgeStart = CORE.startFromBridgePayload.bind(CORE);
    CORE.startFromBridgePayload = function(payload) {
      const st = prevBridgeStart(payload);
      const rawEns = (payload && Array.isArray(payload.enemies)) ? payload.enemies : Array.of();
      if (st && Array.isArray(st.enemies)) {
        st.enemies.forEach((en, idx) => {
          const src = rawEns.at(idx);
          if (src && src.faction) {
            en.faction = src.faction;
            en.isSenior = Boolean(src.isSenior);
            en.img = src.img || '';
            en.hasGun = Boolean(src.hasGun);
            en.murDar = src.murDar || null;
            en.atomitShield = src.atomitShield || null;
          }
        });
      }
      return st;
    };
  }

  // 2. Передаём faction/isSenior обратно в движок после победы для выдачи трофеев
  if (typeof UI.finishRaidBridge === 'function') {
    const prevFinish = UI.finishRaidBridge.bind(UI);
    UI.finishRaidBridge = function() {
      const st = CORE.state;
      const origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(k, v) {
        if (k === 'stiks_bsim_raid_bridge_v1_res' && st && Array.isArray(st.enemies)) {
          try {
            const parsed = JSON.parse(v);
            if (parsed && Array.isArray(parsed.enemies)) {
              parsed.enemies.forEach((eRes, i) => {
                const src = st.enemies.at(i);
                if (src && src.faction) {
                  eRes.faction = src.faction;
                  eRes.isSenior = Boolean(src.isSenior);
                }
              });
            }
            v = JSON.stringify(parsed);
          } catch (e) {}
        }
        return origSetItem.call(this, k, v);
      };
      try {
        prevFinish();
      } finally {
        Storage.prototype.setItem = origSetItem;
      }
    };
  }

  // 3. Повторный бросок контроля/подчинения на Атомитов при использовании Даров влияния
  const prevActLearned = UI.actLearned.bind(UI);
  UI.actLearned = async function(idx) {
    const st = CORE.state, p = st && st.player;
    const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    const isInfluence = item && Array.of('mentalist', 'nymph', 'gigolo_gift', 'vaishnavism').includes(item.darKey);
    const before = (st && st.enemies || Array.of()).map(e => ({ id: e.id, stun: e.stun || 0, charmed: Boolean(e.charmedAlly) }));

    await prevActLearned(idx);

    if (isInfluence && st && Array.isArray(st.enemies)) {
      st.enemies.forEach((en, i) => {
        const prev = before.at(i);
        if (!en || en.dead || en.faction !== 'atomit' || !prev) return;
        const controlledNow = (en.stun || 0) > prev.stun || (en.charmedAlly && !prev.charmed);
        if (!controlledNow && Math.random() < 0.65) {
          en.stun = Math.max(en.stun || 0, 2);
          this.popBack('u-' + en.id, false, '☢️ СЛАБАЯ ВОЛЯ: ПОВТОРНЫЙ КОНТРОЛЬ!', 'float-crit');
          this.log(`🧠 <b>${en.name}</b> не устоял при повторной проверке воли — разум затуманен (стан 2 р.)!`);
        }
      });
      this.renderBattle();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!CORE || !UI) return;

  const MUR_LINES = Array.of(
    'Чё вылупился, фраер?! Ща по понятиям разберёмся, бл*!',
    'А-а-а, с*ка, вали его! Пацаны, не щелкаем еб*лом, гаси!',
    'Ты чё, беспредельщик, на серьёзных людей попёр?! Ща на перо посажу!',
    'Бл*, опять ствол греется! Ну ничё, ща мы тебя в натуре порешаем!',
    'Слышь, терпила, хабар на бочку, или ща в фарш раскатаем, нах!'
  );

  const ATOMIT_LINES = Array.of(
    'Атомит хочет мясо... Мясо тёплое, как сиси... Ррр, фон гудит...',
    'Атомит хороший! Атомит стукнет палкой, потом потрогает сиси и пожуёт мяса... А-а-а, голова фонит!',
    'Не трогай Атомита! У Атомита внутри реактор греет... Сиси... Где сиси и свежее мясо?!',
    'Атомит стреляет... Ой, Атомит забыл куда... Мясо-мясо-сиси-фон!',
    'Реактор поёт, кости чешутся... Атомит сейчас сделает кусь-кусь, а потом спать в излучение!'
  );

  function speakFactionUnit(en) {
    const pool = en.faction === 'mur' ? MUR_LINES : ATOMIT_LINES;
    const line = pool.at(Math.floor(Math.random() * pool.length));
    const ico = en.faction === 'mur' ? '🤬' : '☢️';
    UI.log(`${ico} <b>${en.name}:</b> «<i>${line}</i>»`);
    if ('speechSynthesis' in global) {
      try {
        global.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(line.replace(/\*/g, ''));
        u.lang = 'ru-RU';
        u.pitch = en.faction === 'mur' ? 0.95 : 0.62;
        u.rate = en.faction === 'mur' ? 1.15 : 0.85;
        global.speechSynthesis.speak(u);
      } catch (e) {}
    }
  }

  const prevRunEn = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    if (!st || !Array.isArray(st.enemies)) return prevRunEn();

    const customEnemies = st.enemies.filter(e => e && !e.dead && e.faction);
    if (!customEnemies.length) return prevRunEn();

    for (let i = 0; i < customEnemies.length; i++) {
      const en = customEnemies.at(i);
      if (en.dead) continue;
      st.activeId = 'u-' + en.id;
      this.renderBattle();

      if (en.charmedAlly) {
        const foe = st.enemies.find(e => !e.dead && !e.charmedAlly && e.id !== en.id);
        if (foe) {
          const cDmg = Math.max(2, Math.round(en.dmg || 8));
          foe.hp = Math.max(0, foe.hp - cDmg);
          if (foe.hp <= 0) foe.dead = true;
          this.popBack('u-' + foe.id, false, `🧠 Свой удар -${cDmg}${foe.dead ? ' 💀' : ''}`, 'float-crit');
          this.log(`🧠 Подчинённый <b>${en.name}</b> бьёт своего (<b>${foe.name}</b>): <b>-${cDmg}</b>!`);
          this.renderBattle();
          if (this.checkBattleEnd()) return;
          await this.wait(1000);
        }
        continue;
      }

      if (en.stun > 0) {
        en.stun--;
        this.popBack('u-' + en.id, false, '💫 Оглушён', 'float-skill');
        this.log(`💫 <b>${en.name}</b> оглушён и пропускает ход.`);
        this.renderBattle();
        await this.wait(900);
        continue;
      }

      speakFactionUnit(en);

      // Защитный Дар старшего Атомита
      if (en.faction === 'atomit' && en.isSenior && !en._shieldUsed && Math.random() < 0.45) {
        en._shieldUsed = true;
        const shieldHp = Math.round(en.maxHp * 0.25);
        en.hp = Math.min(en.maxHp + shieldHp, en.hp + shieldHp);
        if (AUD) AUD.playSfx('dar');
        this.popBack('u-' + en.id, false, `🛡️ ЗАЩИТНЫЙ ДАР (+${shieldHp} ОЗ)`, 'float-skill');
        this.log(`☢️ <b>${en.name}</b> активировал защитный Дар Улья (+${shieldHp} ОЗ)!`);
        this.renderBattle();
        await this.wait(900);
      }

      // Ход Мура: 1-1/6-6 по своим, любой другой дубль = клин, -30% меткость, Дары 1-2 ур. у старших
      if (en.faction === 'mur') {
        const d1 = Math.floor(Math.random() * 6) + 1;
        const d2 = Math.floor(Math.random() * 6) + 1;
        if ((d1 === 1 && d2 === 1) || (d1 === 6 && d2 === 6)) {
          const aliveMurs = st.enemies.filter(x => !x.dead);
          const victim = aliveMurs.at(Math.floor(Math.random() * aliveMurs.length)) || en;
          const selfDmg = Math.max(5, Math.round(en.dmg * 0.8));
          victim.hp = Math.max(0, victim.hp - selfDmg);
          if (victim.hp <= 0) victim.dead = true;
          if (AUD) AUD.playSfx('gun');
          this.popBack('u-' + victim.id, false, `💥 [${d1}-${d2}] ПО СВОИМ -${selfDmg}`, 'float-crit');
          this.log(`💥 <b>[${d1}-${d2}] КОСЯК МУРА!</b> У ${en.name} разорвало грязный патрон в стволе — урон <b>-${selfDmg}</b> получил <b>${victim.name}</b>!`);
          this.renderBattle();
          await this.wait(1100);
        } else if (d1 === d2) {
          this.popBack('u-' + en.id, false, `🪫 [${d1}-${d2}] КЛИН СТВОЛА!`, 'float-skill');
          this.log(`🪫 <b>[${d1}-${d2}] ЗАКЛИНИЛО!</b> Нечищенный ствол ${en.name} заклинил: «Бл*, опять эта х*йня зажевала!»`);
          this.renderBattle();
          await this.wait(1100);
        } else if (Math.random() < 0.30) {
          this.popBack('u-' + en.id, false, '💨 ПРОМАХ (-30% метк.)', 'float-sfx');
          this.log(`💨 <b>${en.name}</b> палит веером с трясущихся рук и мажет (-30% меткость)!`);
          this.renderBattle();
          await this.wait(950);
        } else {
          const aliveAllies = (Array.isArray(st.allies) && st.allies.length)
            ? st.allies.filter(a => a && a.hp > 0) : Array.of(st.player);
          const targetP = aliveAllies.at(Math.floor(Math.random() * aliveAllies.length)) || st.player;
          const darBonus = (en.murDar && Math.random() < 0.40) ? 1.25 : 1.0;
          const hit = Math.max(1, Math.round(en.dmg * darBonus) - (targetP.armFlat || 0));
          targetP.hp = Math.max(0, targetP.hp - hit);
          if (AUD) AUD.playSfx('gun');
          this.popBack(targetP.domId || 'u-player', true, `-${hit}${darBonus > 1 ? ' 🔥Дар' : ''}`, darBonus > 1 ? 'float-crit' : 'float-dmg');
          this.log(`🔫 <b>${en.name}</b>${darBonus > 1 ? ' (с Даром 1-2 ур.)' : ''} попал по <b>${targetP.name}</b>: <b>-${hit} ОЗ</b> (${targetP.hp}/${targetP.maxHp})!`);
          this.renderBattle();
          await this.wait(1100);
        }
      }

      // Ход Атомита: 2/3 выстрелов по своим/себе, -40% меткость
      if (en.faction === 'atomit') {
        if (en.hasGun && Math.random() < (2 / 3)) {
          const aliveAtoms = st.enemies.filter(x => !x.dead);
          const victim = aliveAtoms.at(Math.floor(Math.random() * aliveAtoms.length)) || en;
          const ffDmg = Math.max(4, Math.round(en.dmg * 0.7));
          victim.hp = Math.max(0, victim.hp - ffDmg);
          if (victim.hp <= 0) victim.dead = true;
          if (AUD) AUD.playSfx('gun');
          this.popBack('u-' + victim.id, false, `☢️ ПАЛЬБА ПО СВОИМ -${ffDmg}`, 'float-crit');
          this.log(`☢️ <b>${en.name}</b> перепутал стороны и выстрелил в <b>${victim.name}</b>: <b>-${ffDmg} ОЗ</b>!`);
          this.renderBattle();
          await this.wait(1100);
        } else if (Math.random() < 0.40) {
          this.popBack('u-' + en.id, false, '🥴 НЕУКЛЮЖИЙ ПРОМАХ (-40%)', 'float-sfx');
          this.log(`🥴 <b>${en.name}</b> неуклюже размахнулся и промахнулся (-40% меткость)!`);
          this.renderBattle();
          await this.wait(950);
        } else {
          const aliveAllies = (Array.isArray(st.allies) && st.allies.length)
            ? st.allies.filter(a => a && a.hp > 0) : Array.of(st.player);
          const targetP = aliveAllies.at(Math.floor(Math.random() * aliveAllies.length)) || st.player;
          const hit = Math.max(1, Math.round(en.dmg) - (targetP.armFlat || 0));
          targetP.hp = Math.max(0, targetP.hp - hit);
          if (AUD) AUD.playSfx('melee');
          this.popBack(targetP.domId || 'u-player', true, `-${hit}`, 'float-dmg');
          this.log(`☢️ <b>${en.name}</b> со всей дури приложил <b>${targetP.name}</b>: <b>-${hit} ОЗ</b> (${targetP.hp}/${targetP.maxHp})!`);
          this.renderBattle();
          await this.wait(1100);
        }
      }

      if (this.checkBattleEnd()) return;
    }

    // Временно скрываем customEnemies от базового цикла prevRunEn, чтобы не ходили дважды
    const saved = customEnemies.map(e => ({ ref: e, dead: e.dead }));
    customEnemies.forEach(e => { e.dead = true; });
    try {
      await prevRunEn();
    } finally {
      saved.forEach(x => { if (x.ref && x.ref.hp > 0) x.ref.dead = x.dead; });
      this.renderBattle();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  const FACTION_ROSTER_ITEMS = {
    mur_junior:    { label: '🤬 Младший Мур (Без Даров)',     faction: 'mur',    isSenior: false, rank: 4, lvl: 24, hp: 260, dmg: 38, img: 'img/Mur_1icon.jpg',    isHuman: true,  hasGun: true,  murDar: null,          atomitShield: null },
    mur_senior:    { label: '🤬 Старший Мур (Дары 1-2 ур.)',  faction: 'mur',    isSenior: true,  rank: 6, lvl: 38, hp: 410, dmg: 56, img: 'img/Mur_2icon.jpg',    isHuman: true,  hasGun: true,  murDar: 'fire_master', atomitShield: null },
    atomit_junior: { label: '☢️ Младший Атомит (ОЗ×2, Сил×2)', faction: 'atomit', isSenior: false, rank: 4, lvl: 25, hp: 380, dmg: 64, img: 'img/Atomit_1icon.jpg', isHuman: false, hasGun: false, murDar: null,          atomitShield: null },
    atomit_senior: { label: '☢️ Старший Атомит (Защит. Дары)', faction: 'atomit', isSenior: true,  rank: 6, lvl: 40, hp: 620, dmg: 92, img: 'img/Atomit_2icon.jpg', isHuman: false, hasGun: true,  murDar: null,          atomitShield: 'stone_skin' }
  };

  // 1. Добавляем Муров и Атомитов в выпадающий список врагов конструктора (#sim-erank)
  const prevInit = UI.init.bind(UI);
  UI.init = function() {
    prevInit();
    const eSel = document.getElementById('sim-erank');
    if (eSel && !eSel.querySelector('option[value="mur_junior"]')) {
      Object.keys(FACTION_ROSTER_ITEMS).forEach(k => {
        const opt = document.createElement('option');
        opt.value = k;
        opt.textContent = FACTION_ROSTER_ITEMS[k].label;
        eSel.appendChild(opt);
      });
    }
  };
  UI.init();

  // 2. Разрешаем addEnemyToRoster принимать строковые ключи Муров и Атомитов
  UI.addEnemyToRoster = function() {
    if (this.enemyRanks.length >= 6) return;
    const rawVal = (document.getElementById('sim-erank') || {}).value;
    const val = FACTION_ROSTER_ITEMS[rawVal] ? rawVal : (Number(rawVal) || 0);
    this.enemyRanks.push(val);
    this.renderSetupLists();
  };

  // 3. Корректно отображаем Муров и Атомитов в списке выбранного отряда врагов
  const prevRenderSetup = UI.renderSetupLists.bind(UI);
  UI.renderSetupLists = function() {
    prevRenderSetup();
    const eBox = document.getElementById('enemy-roster-list');
    if (!eBox) return;
    eBox.innerHTML = this.enemyRanks.map((r, idx) => {
      const fItem = FACTION_ROSTER_ITEMS[r];
      if (fItem) {
        return `<div class="chip-row"><span><b>${fItem.label}</b> (ОЗ: ${fItem.hp}, Ур.${fItem.lvl})</span>` +
          `<button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(${idx})">✖</button></div>`;
      }
      const z = DATA.Z_RANKS.find(x => x.r === r) || DATA.Z_RANKS.at(0);
      return `<div class="chip-row"><span>🧟 <b>Р.${z.r} ${z.name}</b> (ОЗ: ${z.hp}, Ур.${z.minLvl}-${z.maxLvl})</span>` +
        `<button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(${idx})">✖</button></div>`;
    }).join('');
  };
  UI.renderSetupLists();

  // 4. Подменяем шаблоны Муров и Атомитов при старте боя в конструкторе (соло и кооп)
  function applyFactionTemplates(st, rawList) {
    if (!st || !Array.isArray(st.enemies) || !Array.isArray(rawList)) return;
    st.enemies.forEach((en, idx) => {
      const key = rawList.at(idx);
      const tpl = FACTION_ROSTER_ITEMS[key];
      if (!tpl) return;
      const isSandbox = st.mode === 'sandbox';
      en.name = tpl.label.replace(/\s*\([^)]+\)/, '') + (rawList.length > 1 ? ` #${idx + 1}` : '');
      en.faction = tpl.faction;
      en.isSenior = tpl.isSenior;
      en.rank = tpl.rank;
      en.lvl = tpl.lvl;
      en.hp = isSandbox ? 1000000 : tpl.hp;
      en.maxHp = isSandbox ? 1000000 : tpl.hp;
      en.dmg = tpl.dmg;
      en.img = tpl.img;
      en.isHuman = tpl.isHuman;
      en.hasGun = tpl.hasGun;
      en.murDar = tpl.murDar;
      en.atomitShield = tpl.atomitShield;
    });
  }

  const prevCoreStart = CORE.start.bind(CORE);
  CORE.start = function(cfg) {
    const st = prevCoreStart(cfg);
    applyFactionTemplates(st, cfg && cfg.enemyRanks);
    return st;
  };

  const prevEnter = UI.enterBattle.bind(UI);
  UI.enterBattle = async function() {
    await prevEnter();
    if (CORE.state && Array.isArray(this.enemyRanks)) {
      applyFactionTemplates(CORE.state, this.enemyRanks);
      this.renderBattle();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  // Точные описания всех 16 Даров и веток из stiks_engine.js (Файлы 6B и 6C)
  const CANON_DARS = {
    stone_skin: { name: 'Каменная кожа', desc: 'Пассивно: +1.0 -> +3.9 к рангу брони (+0.1 за уровень).', branches: {
      b1: 'Игнорирует 1 -> 7 входящих ударов.',
      b2: 'Поглощает урон по себе и союзникам.',
      b3: 'Герой получает 10% урона, ближний бой возвращает 200% -> 350%.'
    }},
    healer: { name: 'Знахарь', desc: 'Исцеляет себя и союзников на 25% -> 100% ОЗ.', branches: {
      b1: 'Карта: +1 ур. к случайному Дару (1 раз за рейд/уровень).',
      b2: 'Режет урон по отряду и повышает урон на 10% -> 50%.',
      b3: 'Укрощает или приручает заражённых (до 10 питомцев).'
    }},
    clockstopper: { name: 'Клокстопер', desc: 'Кап 20 ур.: 4 -> 15 безответных ударов без контрудара.', branches: {
      b1: 'Залп 2 -> 8 ножей с пробитием брони.',
      b2: 'Карта: перемещение на 2 -> 8 шагов за 0 ОХ.',
      b3: 'Пассив: +20% -> +80% к шансу уклонения.',
      b4: 'Триггер: спасает от смерти, оставляя 10% -> 40% ОЗ.'
    }},
    stealth: { name: 'Скрыт', desc: 'Карта: невидимость на карте, обыск нычек и сбор споранов.', branches: {
      b1: 'Укрывает отряд от агра в радиусе 2 -> 10 кл.',
      b2: '-90% меткости врагов и иммунитет к физ. атакам.',
      b3: 'Карта: проход сквозь препятствия за 3 ОХ.'
    }},
    fire_master: { name: 'Мастер огня', desc: 'Огненный залп без потери атаки (300% -> 500%).', branches: {
      b1: '-50% входящего урона, ответный ожог 150% -> 250%.',
      b2: 'Карта: преграда на 1 -> 5 кл. (отброс или урон 33% -> 75% ОЗ).',
      b3: 'Поглощает 80% -> 100% огня и лечится от него.'
    }},
    sonic: { name: 'Соник', desc: 'Оглушение врагов на 1..3 раунда или акустический урон.', branches: {
      b1: 'Бесшумный бег и глушение звуков отряда.',
      b2: 'Карта: вскрывает засады и указывает на ценный лут.',
      b3: 'Сжигает ОХ врагов до 0 + статус «Вонь».'
    }},
    mentalist: { name: 'Менталист', desc: 'Подавляет волю врага на 1..3 раунда и забирает ход.', branches: {
      b1: 'Пассив: 50% -> 100% защита от дебаффов и пси-атак.',
      b2: 'Карта: подавляет Дары в радиусе 2 -> 10 кл.',
      b3: 'Вызывает паническое бегство или подчинение врага.'
    }},
    nymph: { name: 'Нимфа', desc: 'Лояльные бьют слабее/прикрывают на 30%, нелояльные бьют сильнее.', branches: {
      b1: 'Бой (без урона): стравливает половины врагов насмерть.',
      b2: 'Карта: приманивает группу и приручает одного с начала боя.',
      b3: 'Бой (без урона): оглушает половину врагов и режет меткость остальным.'
    }},
    gigolo_gift: { name: 'Жиголо', desc: 'Зеркало Нимфы, взаимный иммунитет с Нимфой.', branches: {
      b1: 'Бой (без урона): стравливает половины врагов насмерть.',
      b2: 'Карта: приманивает группу и приручает одного с начала боя.',
      b3: 'Бой (без урона): оглушает половину врагов и режет меткость остальным.'
    }},
    illusionist: { name: 'Иллюзионист', desc: 'Бросок 36 карт веером (0.5-5% -> 1.5-15% урона за карту).', branches: {
      b1: 'Пассив: +25% -> +50% анти-пси и шанс доп. лута.',
      b2: 'Входящий ближний удар лечит 10% -> 25% ОЗ.',
      b3: 'Отражает дальнобойный снаряд обратно во врага.'
    }},
    tank: { name: 'Танк', desc: 'Авто-щит: поглощает удары >= 10% ОЗ за счёт маны.', branches: {
      b1: 'Пассив: 50% -> 100% иммунитет к оглушению и слепоте.',
      b2: 'Карта: ползком = скрыт за 2 ОХ/кл.',
      b3: 'Карта: проламывает проход сквозь препятствие (до 3 за рейд).'
    }},
    sense: { name: 'Сенс', desc: 'Карта: пеленг живых целей и Скрытов в радиусе 8 -> 20 кл.', branches: {
      b1: 'Пассив: 50% -> 100% анти-слепота и 25% -> 50% анти-пси.',
      b2: 'Бой без траты атаки: +50% -> +200% к меткости, урону и уклонению.',
      b3: 'Оставляет 1 -> 3 куклы-приманки, отвлекающие 50% атак.'
    }},
    ice_master: { name: 'Мастер льда', desc: 'Ледяной залп без потери атаки (220% -> 400%) + обморожение.', branches: {
      b1: '-50% входящего урона, ответный крио-урон 120% -> 220%.',
      b2: 'Карта: наледь на 1 -> 5 кл.: срыв ОХ и перелом у врагов.',
      b3: 'Пассив: 80% -> 100% анти-лёд + 20% -> 50% анти-огонь.'
    }},
    vaishnavism: { name: 'Приступ вайшнавизма', desc: 'Отказ от плоти, x2 сытости от еды и +Инт/Дух.', branches: {
      b1: 'Подчиняет ИИ-иммунного в свиту / в бою переводит врага на свою сторону.',
      b2: 'Применяет случайный человеческий боевой Дар или даёт ярость.',
      b3: '+40% -> +80% устойчивость ко всем дебаффам и контролю.'
    }},
    gigantism: { name: 'Гигантизм', desc: '50% шанс перебросить прирост стата в Силу/Выносливость x2 -> x4.', branches: {
      b1: 'Поглощает пробивший защиту удар за ману.',
      b2: '150% -> 300% урона, фатальный удар лечит 10% -> 50% ОЗ.',
      b3: 'Восполняет 5% -> 25% ОЗ за раунд (2 -> 6 раундов).'
    }},
    hive_child: { name: 'Дитя Улья', desc: 'Стая до 10 заражённых (в бою 5 сильнейших).', branches: {
      b1: 'Скрывает хозяина за спиной стаи, удар исподтишка 200%.',
      b2: 'Карта: игнорирование препятствий и скрытие внутри них.',
      b3: 'Вводит врагов в транс в радиусе 3 -> 6 кл.'
    }}
  };

  Object.keys(CANON_DARS).forEach(k => {
    if (!DATA.DARS[k]) return;
    DATA.DARS[k].name = CANON_DARS[k].name;
    DATA.DARS[k].desc = CANON_DARS[k].desc;
    (DATA.DARS[k].branches || []).forEach(b => {
      if (CANON_DARS[k].branches[b.id]) b.desc = CANON_DARS[k].branches[b.id];
    });
  });

  // Плашка с полным описанием выбранного Дара/ветки в конструкторе bsim.html
  function updateDarDescBox() {
    const dKey = (document.getElementById('sim-dar') || {}).value || '';
    const bId = (document.getElementById('sim-branch') || {}).value || '';
    const dar = DATA.DARS[dKey];
    if (!dar) return;
    const br = bId ? (dar.branches || []).find(b => b.id === bId) : null;
    const title = br ? `${dar.name} → ${br.name}` : dar.name;
    const desc = br ? br.desc : dar.desc;

    let box = document.getElementById('bsim-dar-desc-preview');
    if (!box) {
      const lList = document.getElementById('learned-list');
      if (!lList || !lList.parentNode) return;
      box = document.createElement('div');
      box.id = 'bsim-dar-desc-preview';
      box.style.cssText = 'background:#161022;border:1px solid #6b3fa0;border-radius:4px;padding:6px 8px;margin-bottom:6px;font-size:10.5px;color:#e9d5ff;line-height:1.4;';
      lList.parentNode.insertBefore(box, lList);
    }
    box.innerHTML = `<b style="color:#fde047;">📖 ${title}:</b> ${desc}`;
  }

  const prevSyncBranches = UI.syncBranches.bind(UI);
  UI.syncBranches = function() {
    prevSyncBranches();
    updateDarDescBox();
  };
  const bSel = document.getElementById('sim-branch');
  if (bSel) bSel.addEventListener('change', updateDarDescBox);
  updateDarDescBox();

  // Строгий список Даров и веток карты (не для боя) по ядру stiks_engine.js
  DATA.isMapOnlyDar = function(darKey, branchId) {
    const b = branchId || '';
    if (darKey === 'healer' && b === 'b1') return true;
    if (darKey === 'clockstopper' && b === 'b2') return true;
    if (darKey === 'stealth' && (b === '' || b === 'b3')) return true;
    if (darKey === 'fire_master' && b === 'b2') return true;
    if (darKey === 'sonic' && b === 'b2') return true;
    if (darKey === 'mentalist' && b === 'b2') return true;
    if ((darKey === 'nymph' || darKey === 'gigolo_gift') && b === 'b2') return true;
    if (darKey === 'tank' && (b === 'b2' || b === 'b3')) return true;
    if (darKey === 'sense' && b === '') return true;
    if (darKey === 'ice_master' && b === 'b2') return true;
    if (darKey === 'hive_child' && b === 'b2') return true;
    return false;
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!DATA || !CORE || !UI) return;

  function calcScale(lvl, v1, v30) {
    const c = Math.max(1, Math.min(30, Number(lvl) || 1));
    if (c === 1) return v1;
    return Number((v1 + (v30 - v1) * ((c - 1) / 29)).toFixed(2));
  }

  function hasCharmImmunity(targetUnit, attackerUnit) {
    if (!targetUnit || !attackerUnit) return false;
    const tArch = targetUnit.arch || targetUnit.archKey || '';
    const aArch = attackerUnit.arch || attackerUnit.archKey || '';
    const tNymph = tArch === 'tatan' || tArch === 'gigolo' || (Array.isArray(targetUnit.learned) && targetUnit.learned.some(x => x.darKey === 'nymph' || x.darKey === 'gigolo_gift'));
    const aNymph = aArch === 'tatan' || aArch === 'gigolo' || (Array.isArray(attackerUnit.learned) && attackerUnit.learned.some(x => x.darKey === 'nymph' || x.darKey === 'gigolo_gift'));
    return tNymph && aNymph;
  }

  const prevActLearned = UI.actLearned.bind(UI);
  UI.actLearned = async function(idx) {
    const st = CORE.state;
    const p = st && st.player;
    const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    if (!item || st.busy || st.finished || item.usedRound) return;

    const dar = DATA.DARS[item.darKey];
    const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
    const title = br ? br.name : dar.name;

    // 1. Единый ответ для ВСЕХ Даров и веток карты (без траты маны и зарядов)
    if (typeof DATA.isMapOnlyDar === 'function' && DATA.isMapOnlyDar(item.darKey, item.branchId)) {
      this.popBack(p.domId || 'u-player', true, '🗺️ Дар карты (не для боя)!', 'float-skill');
      this.log(`🗺️ Дар <b>[${title}]</b> применяется только на глобальной карте — в бою не используется (мана и заряд не потрачены)!`);
      return;
    }

    // 2. Каноничные Нимфа и Жиголо (ветки b1 и b3) — строго по рангам и БЕЗ урона
    if ((item.darKey === 'nymph' || item.darKey === 'gigolo_gift') && (item.branchId === 'b1' || item.branchId === 'b3')) {
      if (item.maxCharges > 0 && item.charges <= 0) {
        this.popBack(p.domId || 'u-player', true, '❌ Заряды 0/' + item.maxCharges, 'float-crit');
        this.log(`❌ Заряды Дара <b>[${title}]</b> на этот бой исчерпаны!`);
        return;
      }
      const pct = CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
      const cost = Math.floor(p.maxMana * (pct / 100));
      if (p.mana < cost) {
        this.popBack(p.domId || 'u-player', true, '❌ Мало маны!', 'float-crit');
        this.log(`❌ Не хватает маны на <b>[${title}]</b> (нужно ${cost}).`);
        return;
      }

      const alive = (st.enemies || []).filter(e => e && !e.dead);
      if (!alive.length) return;

      st.busy = true;
      st.activeId = p.domId || 'u-player';
      p.mana -= cost;
      item.usedRound = true;
      if (item.maxCharges > 0) item.charges--;
      const spiGain = CORE.grantCombatXp('spi', 1);

      const isGigolo = (item.darKey === 'gigolo_gift');
      if (AUD) AUD.playSfx('dar');
      this.showSkillBanner(isGigolo ? '🌹' : '💋', `${title} (Ур.${item.lvl})`, 'Чары Улья (без урона)!');

      if (alive.every(e => hasCharmImmunity(e, p))) {
        this.log(`🛡️ Все цели обладают взаимным иммунитетом Нимфы/Жиголо!`);
        st.activeId = ''; st.busy = false; this.renderBattle();
        return;
      }

      const isCap = Number(item.lvl) >= 30;
      const virtRank = (Number(p.rank) || 0) + (isCap ? 1 : 0);
      const capBonus = isCap ? 0.05 : 0;

      if (item.branchId === 'b1') {
        let turned = 0;
        alive.forEach((en, i) => {
          if (hasCharmImmunity(en, p) || en.charmedAlly || i % 2 === 1) return;
          const rankDiff = (Number(en.rank) || 0) - virtRank;
          const ch = Math.max(0.05, Math.min(0.98, 0.75 - rankDiff * 0.25 + capBonus));
          let ok = Math.random() < ch;
          if (!ok && en.faction === 'atomit') ok = Math.random() < 0.65;

          if (ok) {
            en.charmedAlly = true;
            turned++;
            this.popBack('u-' + en.id, false, isGigolo ? '🌹 СОБЛАЗНЁН (БЬЁТ СВОИХ!)' : '💋 ПОДЧИНЁН (БЬЁТ СВОИХ!)', 'float-skill');
          } else {
            this.popBack('u-' + en.id, false, `🛡️ УСТОЯЛ [Р${en.rank}]`, 'float-sfx');
          }
        });
        this.log(`${isGigolo ? '🌹' : '💋'} Дар <b>[${title}]</b> (-${cost} м., вирт. ранг Р${virtRank}, без урона): перевербовано целей: <b>${turned}</b>! <span style="color:#6ee794;">[+${spiGain} Дух]</span>`);
      } else {
        const missPct = calcScale(item.lvl, 0.50, 0.75);
        const dur = Number(item.lvl) >= 15 ? 3 : 2;
        const half = Math.max(1, Math.ceil(alive.length / 2));
        alive.forEach((en, i) => {
          if (hasCharmImmunity(en, p)) return;
          const rankDiff = (Number(en.rank) || 0) - virtRank;
          if (i < half && rankDiff <= 1) {
            en.stun = Math.max(en.stun || 0, 2);
            this.popBack('u-' + en.id, false, '💫 СТАН (2р)', 'float-crit');
          } else {
            en.debuff = Math.max(en.debuff || 0, dur);
            en.concussion = { rounds: dur, missChance: missPct };
            this.popBack('u-' + en.id, false, `👁️ -${Math.round(missPct * 100)}% метк. (${dur}р)`, 'float-skill');
          }
        });
        this.log(`${isGigolo ? '😏' : '😍'} Дар <b>[${title}]</b> (-${cost} м., без урона): половина врагов оглушена, остальным срезана меткость на ${Math.round(missPct * 100)}% (${dur} р.)! <span style="color:#6ee794;">[+${spiGain} Дух]</span>`);
      }

      st.activeId = '';
      st.busy = false;
      this.renderBattle();
      return;
    }

    return prevActLearned(idx);
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!DATA || !CORE || !UI) return;

  DATA.darScale = function(lvl, v1, v30, cap) {
    const maxL = cap || 30;
    const c = Math.max(1, Math.min(maxL, Number(lvl) || 1));
    if (c === 1) return v1;
    return Number((v1 + (v30 - v1) * ((c - 1) / Math.max(1, maxL - 1))).toFixed(2));
  };

  DATA.isMapOnlyDar = function(darKey, branchId) {
    const b = branchId || '';
    if (darKey === 'healer' && b === 'b1') return true;
    if (darKey === 'clockstopper' && b === 'b2') return true;
    if (darKey === 'stealth' && (b === '' || b === 'b1' || b === 'b3')) return true;
    if (darKey === 'fire_master' && b === 'b2') return true;
    if (darKey === 'sonic' && b === 'b2') return true;
    if (darKey === 'mentalist' && b === 'b2') return true;
    if ((darKey === 'nymph' || darKey === 'gigolo_gift') && b === 'b2') return true;
    if (darKey === 'tank' && (b === 'b2' || b === 'b3')) return true;
    if (darKey === 'sense' && b === '') return true;
    if (darKey === 'ice_master' && b === 'b2') return true;
    if (darKey === 'hive_child' && b === 'b2') return true;
    return false;
  };

  DATA.hasCharmImmunity = function(targetUnit, attackerUnit) {
    if (!targetUnit || !attackerUnit) return false;
    const tArch = targetUnit.arch || targetUnit.archKey || '';
    const aArch = attackerUnit.arch || attackerUnit.archKey || '';
    const tNymph = tArch === 'tatan' || tArch === 'gigolo' || (Array.isArray(targetUnit.learned) && targetUnit.learned.some(x => x.darKey === 'nymph' || x.darKey === 'gigolo_gift'));
    const aNymph = aArch === 'tatan' || aArch === 'gigolo' || (Array.isArray(attackerUnit.learned) && attackerUnit.learned.some(x => x.darKey === 'nymph' || x.darKey === 'gigolo_gift'));
    return tNymph && aNymph;
  };

  DATA.DAR_HANDLERS = {
    // 1. КАМЕННАЯ КОЖА (b1 Неуязвимость, b2 Отрядный щит, b3 Колючая стена — без урона врагам)
    stone_skin(ctx) {
      if (ctx.branchId === 'b1') {
        const hits = Math.round(DATA.darScale(ctx.lvl, 1, 7));
        ctx.p.shieldHits = (ctx.p.shieldHits || 0) + hits;
        ctx.popPlayer(`🛡 Неуязвимость (${hits} уд.)`);
        ctx.log(`🛡 <b>[Временная неуязвимость]</b>: панцирь поглотит <b>${hits}</b> входящих ударов!`);
      } else if (ctx.branchId === 'b2') {
        ctx.p.squadShield = { fixedManaPerHit: Math.max(1, ctx.cost), active: true };
        ctx.popPlayer(`🔰 Отрядный щит (${ctx.cost}м/уд)`);
        ctx.log(`🔰 <b>[Отрядный щит]</b>: защита отряда активна (${ctx.cost} маны за удар)!`);
      } else {
        const mult = DATA.darScale(ctx.lvl, 2.0, 3.5);
        ctx.p.thornsWall = { mult, hitsLeft: 3 };
        ctx.popPlayer(`🌵 Шипы (${Math.round(mult * 100)}%)`);
        ctx.log(`🌵 <b>[Колючая стена]</b>: входящий урон 10%, возврат в ближнем бою <b>${Math.round(mult * 100)}%</b> (3 удара)!`);
      }
    },

    // 2. ЗНАХАРЬ (База: лечение 25-100%, b2 Поддержка, b3 Любимчик — без прямого урона)
    healer(ctx) {
      if (ctx.branchId === 'b2') {
        const pct = DATA.darScale(ctx.lvl, 0.10, 0.50);
        const wasOn = Boolean(ctx.p.supportAura && ctx.p.supportAura.active);
        ctx.p.supportAura = { active: !wasOn, pct, tickMana: Math.max(1, ctx.cost) };
        ctx.popPlayer(wasOn ? '🌿 Аура выкл.' : `💚 Аура ±${Math.round(pct * 100)}%`);
        ctx.log(wasOn ? '🌿 <b>[Ветка поддержки]</b> отключена.' : `🌿 <b>[Ветка поддержки]</b>: снижение входящего и рост исходящего урона на <b>${Math.round(pct * 100)}%</b>!`);
      } else if (ctx.branchId === 'b3') {
        const trg = ctx.alive.at(0); if (!trg) return;
        const plusR = Math.round(DATA.darScale(ctx.lvl, 1, 3));
        const calmR = Math.round(DATA.darScale(ctx.lvl, 2, 6));
        if ((trg.rank || 0) <= (ctx.p.rank || 0) + plusR) {
          trg.stun = Math.max(trg.stun || 0, calmR);
          ctx.popEnemy(trg, `🐾 Укрощён (${calmR}р)`);
          ctx.log(`🐾 <b>[Ветка любимчика]</b>: <b>${trg.name}</b> укрощён на ${calmR} р.!`);
        } else {
          trg.debuff = Math.max(trg.debuff || 0, 2);
          ctx.popEnemy(trg, '⬇️ -25%');
          ctx.log(`🐾 <b>[Ветка любимчика]</b>: <b>${trg.name}</b> слишком силён для приручения, но ослаблен (-25%)!`);
        }
      } else {
        const pct = DATA.darScale(ctx.lvl, 0.25, 1.0);
        const targets = (Array.isArray(ctx.st.allies) && ctx.st.allies.length)
          ? ctx.st.allies.filter(a => a && a.hp > 0) : Array.of(ctx.p);
        targets.forEach(a => {
          const heal = Math.max(5, Math.round(a.maxHp * pct));
          a.hp = Math.min(a.maxHp, a.hp + heal);
          UI.popBack(a.domId || 'u-player', true, `💚 +${heal} ОЗ`, 'float-skill');
        });
        ctx.log(`🌿 <b>[Знахарь]</b>: исцелено <b>${Math.round(pct * 100)}% ОЗ</b> союзникам!`);
      }
    },

    // 3. КЛОКСТОПЕР (кап 20 ур.: база 4->15 ударов оружием; b1 Ножи-ракеты 2->8 ножей)
    async clockstopper(ctx) {
      if (ctx.branchId === 'b1') {
        const cnt = Math.round(DATA.darScale(ctx.lvl, 2, 8, 20));
        const mult = DATA.darScale(ctx.lvl, 1.5, 3.5, 20);
        const dmg = Math.max(4, Math.round(((ctx.p.stats.agi || 10) * 0.45 + (ctx.p.stats.str || 10) * 0.25) * mult * ctx.intMult));
        for (let i = 0; i < cnt; i++) {
          const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
          if (AUD) AUD.playSfx('melee');
          ctx.dealDamage(cur.at(i % cur.length), dmg, `🚀 -${dmg}`);
          UI.renderBattle();
          await ctx.wait(85);
        }
        ctx.log(`🚀 <b>[Ножи-ракеты]</b>: выпущено <b>${cnt} ножей</b> по ${dmg} урона!`);
        return;
      }
      const hits = Math.round(DATA.darScale(ctx.lvl, 4, 15, 20));
      const w = ctx.p.weap || { dmg: 6, isGun: false, sfx: 'melee' };
      const statAdd = Math.round(w.isGun ? (ctx.p.stats.agi || 10) * 0.25 : (ctx.p.stats.str || 10) * 0.35);
      const perHit = Math.max(3, Math.round((w.dmg + statAdd) * (ctx.p.buff || 1)));
      for (let i = 0; i < hits; i++) {
        const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
        if (AUD && i % 2 === 0) AUD.playSfx(w.sfx || 'melee');
        ctx.dealDamage(cur.at(0), perHit, i % 2 === 0 ? `⚡ -${perHit}` : null);
        UI.renderBattle();
        await ctx.wait(65);
      }
      ctx.log(`⏳ <b>[Клокстопер]</b>: <b>${hits} безответных ударов</b> по ${perHit} урона!`);
    },

    // 4. СКРЫТ (b2 Призрак: 90% уклонение от физических атак, без урона)
    stealth(ctx) {
      const wasOn = Boolean(ctx.p.ghostMode && ctx.p.ghostMode.active);
      ctx.p.ghostMode = { active: !wasOn, tickMana: Math.max(1, ctx.cost) };
      ctx.popPlayer(wasOn ? '👻 Призрак выкл.' : `👻 Призрак (${ctx.cost}м/р)`);
      ctx.log(wasOn ? '👻 <b>[Призрак]</b> отключён.' : `👻 <b>[Призрак]</b>: 90% уклонения от физических атак (${ctx.cost} маны/р)!`);
    },

    // 5. МАСТЕР ОГНЯ (База: залпы 300-500%, b1 Огненный щит — без урона при активации)
    fire_master(ctx) {
      if (ctx.branchId === 'b1') {
        const retMult = DATA.darScale(ctx.lvl, 1.5, 2.5);
        const wasOn = Boolean(ctx.p.fireShield && ctx.p.fireShield.active);
        ctx.p.fireShield = { active: !wasOn, retMult, tickMana: Math.max(1, ctx.cost) };
        ctx.popPlayer(wasOn ? '🔥 Щит выкл.' : `🔥 Огн. щит (${Math.round(retMult * 100)}%)`);
        ctx.log(wasOn ? '🔥 <b>[Огненный щит]</b> отключён.' : `🔥 <b>[Огненный щит]</b>: -50% урона, ответный ожог ${Math.round(retMult * 100)}%!`);
        return;
      }
      const maxTrg = Math.round(DATA.darScale(ctx.lvl, 1, 6));
      const mult = DATA.darScale(ctx.lvl, 3.0, 5.0);
      const dmg = Math.max(6, Math.round((12 + (ctx.p.stats.int || 10) * 0.6 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult * 0.5));
      ctx.alive.slice(0, maxTrg).forEach(en => ctx.dealDamage(en, dmg, `🔥 -${dmg}`));
      ctx.log(`🔥 <b>[Мастер огня]</b> (${Math.round(mult * 100)}%): огненный залп по ${dmg} урона!`);
    },

    // 6. СОНИК (База: стан 2-3р или урон/контузия; b3 Инфразвук: сжигает ОХ + дебаф, без урона)
    sonic(ctx) {
      if (ctx.branchId === 'b3') {
        ctx.alive.forEach(en => {
          en.stun = Math.max(en.stun || 0, 1);
          en.debuff = Math.max(en.debuff || 0, 2);
          ctx.popEnemy(en, '📉 ИНФРАЗВУК (0 ОХ + ВОНЬ)');
        });
        ctx.log('📉 <b>[Инфразвук]</b>: ОХ противников сожжены до 0, наложен статус «Вонь» (-25%)!');
        return;
      }
      const dMult = DATA.darScale(ctx.lvl, 1.5, 3.0);
      const missPct = DATA.darScale(ctx.lvl, 0.70, 0.90);
      const wave = Math.max(12, Math.round((18 + (ctx.p.stats.spi || 10) * 0.9) * dMult * ctx.intMult));
      ctx.alive.forEach(en => {
        const diff = (en.rank || 0) - (ctx.p.rank || 0);
        if (diff <= 0) {
          const stunR = diff < 0 ? 3 : 2;
          en.stun = Math.max(en.stun || 0, stunR);
          ctx.popEnemy(en, `💫 СТАН (${stunR}р)`);
        } else if (diff === 1 && Math.random() < 0.5) {
          en.stun = Math.max(en.stun || 0, 1);
          ctx.popEnemy(en, '💫 СТАН (1р)');
        } else if (Math.random() < 0.5) {
          ctx.dealDamage(en, wave, `🔊 -${wave}`);
        } else {
          en.concussion = { rounds: 2, missChance: missPct };
          en.debuff = Math.max(en.debuff || 0, 2);
          ctx.popEnemy(en, `😵 КОНТУЗИЯ (-${Math.round(missPct * 100)}%)`);
        }
      });
      ctx.log('🔊 <b>[Соник]</b>: акустический импульс накрыл врагов!');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!DATA || !DATA.DAR_HANDLERS || !UI) return;

  function runCharmGift(ctx, isGigolo) {
    if (DATA.hasCharmImmunity && ctx.alive.every(e => DATA.hasCharmImmunity(e, ctx.p))) {
      ctx.log('🛡️ Все цели обладают взаимным иммунитетом к чарам Нимфы/Жиголо!');
      return;
    }
    const isCap = Number(ctx.lvl) >= 30;
    const virtRank = (Number(ctx.p.rank) || 0) + (isCap ? 1 : 0);
    const capBonus = isCap ? 0.05 : 0;

    if (ctx.branchId === 'b1') {
      let turned = 0;
      ctx.alive.forEach((en, idx) => {
        if (DATA.hasCharmImmunity && DATA.hasCharmImmunity(en, ctx.p)) return;
        if (en.charmedAlly || idx % 2 === 1) return;
        const ch = Math.max(0.05, Math.min(0.98, 0.75 - ((en.rank || 0) - virtRank) * 0.25 + capBonus));
        let ok = Math.random() < ch;
        if (!ok && en.faction === 'atomit') ok = Math.random() < 0.65;
        if (ok) {
          en.charmedAlly = true;
          turned++;
          ctx.popEnemy(en, isGigolo ? '🌹 СОБЛАЗНЁН (БЬЁТ СВОИХ!)' : '💋 ПОДЧИНЁН (БЬЁТ СВОИХ!)');
        } else {
          ctx.popEnemy(en, `🛡️ УСТОЯЛ [Р${en.rank}]`);
        }
      });
      ctx.log(`${isGigolo ? '🌹' : '💋'} <b>[${ctx.title}]</b> (вирт. ранг Р${virtRank}, без урона): перевербовано целей: <b>${turned}</b>!`);
      return;
    }

    const missPct = DATA.darScale(ctx.lvl, 0.50, 0.75);
    const dur = Number(ctx.lvl) >= 15 ? 3 : 2;
    const half = Math.max(1, Math.ceil(ctx.alive.length / 2));
    ctx.alive.forEach((en, idx) => {
      if (DATA.hasCharmImmunity && DATA.hasCharmImmunity(en, ctx.p)) return;
      if (idx < half && ((en.rank || 0) - virtRank) <= 1) {
        en.stun = Math.max(en.stun || 0, 2);
        ctx.popEnemy(en, '💫 СТАН (2р)');
      } else {
        en.concussion = { rounds: dur, missChance: missPct };
        en.debuff = Math.max(en.debuff || 0, dur);
        ctx.popEnemy(en, `👁️ -${Math.round(missPct * 100)}% метк. (${dur}р)`);
      }
    });
    ctx.log(`${isGigolo ? '😏' : '😍'} <b>[${ctx.title}]</b> (без урона): враги ошеломлены, меткость снижена на ${Math.round(missPct * 100)}% (${dur} р.)!`);
  }

  Object.assign(DATA.DAR_HANDLERS, {
    // 7. МЕНТАЛИСТ (База: подавление воли 1..3р с КД 3р; b3 Бу!: побег или подчинение по рангу — без урона)
    mentalist(ctx) {
      if (ctx.branchId === 'b3') {
        const trg = ctx.alive.at(0); if (!trg) return;
        const diff = (trg.rank || 0) - (ctx.p.rank || 0);
        const ch = diff < 0 ? 1.0 : (diff === 0 ? 0.50 : (diff === 1 ? 0.25 : 0));
        let ok = Math.random() < ch;
        if (!ok && trg.faction === 'atomit') ok = Math.random() < 0.65;

        if (!ok) {
          ctx.popEnemy(trg, `😒 Устоял [Р${trg.rank}]`);
          ctx.log(`👻 <b>[Бу!]</b>: <b>${trg.name}</b> [Р${trg.rank}] не поддался!`);
        } else if (Math.random() < 0.50) {
          trg.dead = true;
          ctx.popEnemy(trg, '🏃 В УЖАСЕ СБЕЖАЛ!');
          ctx.log(`😱 <b>[Бу!]</b>: <b>${trg.name}</b> в панике сбежал с поля боя!`);
        } else {
          trg.charmedAlly = true;
          ctx.popEnemy(trg, '🧠 ПОДЧИНЁН (БЬЁТ СВОИХ!)');
          ctx.log(`🧠 <b>[Бу!]</b>: <b>${trg.name}</b> подчинён и теперь атакует своих!`);
        }
        return;
      }

      if (ctx.p._mentCd > 0) {
        ctx.p.mana += ctx.cost;
        if (ctx.item) ctx.item.usedRound = false;
        ctx.log(`⏳ <b>[Менталист]</b> на перезарядке (осталось ${ctx.p._mentCd} р., мана возвращена)!`);
        return;
      }
      const trg = ctx.alive.at(0); if (!trg) return;
      ctx.p._mentCd = 3;
      const dur = Math.min(3, 1 + Math.floor((Number(ctx.lvl) - 1) / 14));
      trg.stun = Math.max(trg.stun || 0, dur);
      ctx.p.buff = Math.max(ctx.p.buff || 1, 1.35);
      ctx.popEnemy(trg, `🌀 ПОДАВЛЕН (${dur}р)`);
      ctx.log(`🌀 <b>[Менталист]</b> (без урона): воля <b>${trg.name}</b> подавлена на ${dur} р., атака усилена ×1.35!`);
    },

    // 8–9. НИМФА И ЖИГОЛО
    nymph(ctx) { runCharmGift(ctx, false); },
    gigolo_gift(ctx) { runCharmGift(ctx, true); },

    // 10. ИЛЛЮЗИОНИСТ (База: 36 карт, b2 Распили меня, b3 Жонглёр)
    async illusionist(ctx) {
      if (ctx.branchId === 'b2') {
        const healPct = DATA.darScale(ctx.lvl, 0.10, 0.25);
        const turns = Number(ctx.lvl) >= 20 ? 2 : 1;
        ctx.p.sawBox = { rounds: turns, healPct };
        ctx.popPlayer(`🪚 Ящик (${turns}р)`);
        ctx.log(`🪚 <b>[Распили меня полностью]</b> (без урона): входящий удар вылечит <b>${Math.round(healPct * 100)}% ОЗ</b> (${turns} р.)!`);
        return;
      }
      if (ctx.branchId === 'b3') {
        const turns = Number(ctx.lvl) >= 20 ? 2 : 1;
        ctx.p.jugglerTrap = { rounds: turns };
        ctx.popPlayer(`🤹 Жонглёр (${turns}р)`);
        ctx.log(`🤹 <b>[Жонглёр]</b> (без урона): отражение 100% входящего урона во врага (${turns} р.)!`);
        return;
      }
      const minP = DATA.darScale(ctx.lvl, 0.005, 0.015);
      const maxP = DATA.darScale(ctx.lvl, 0.050, 0.150);
      const flatPool = ((ctx.p.stats.int || 10) * 1.5 + (ctx.p.stats.spi || 10) * 1.5) * ctx.intMult;
      const suits = Array.of('♠️', '♥️', '♦️', '♣️');
      let totalDmg = 0;
      for (let i = 0; i < 36; i++) {
        const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
        const en = cur.at(Math.floor(Math.random() * cur.length));
        const dmg = Math.max(1, Math.round(flatPool * (minP + Math.random() * (maxP - minP))));
        totalDmg += dmg;
        if (AUD && i % 3 === 0) AUD.playSfx('card');
        ctx.dealDamage(en, dmg, i % 4 === 0 ? `${suits.at(i % 4)} -${dmg}` : null);
        if (i % 4 === 0) UI.renderBattle();
        if (i % 3 === 0) await ctx.wait(28);
      }
      ctx.log(`🃏 <b>[Иллюзионист: 36 карт]</b>: суммарно <b>-${totalDmg}</b> урона!`);
    },

    // 11. ТАНК (ручное окапывание +1 поглощение удара, без урона)
    tank(ctx) {
      ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 1;
      ctx.popPlayer('🛡 Окопался (+1 уд.)');
      ctx.log('🚜 <b>[Танк]</b> (без урона): боец занял глухую оборону (+1 поглощение удара)!');
    },

    // 12. СЕНС (b2 Знание сути ×1.5..×3.0 без прямого урона; b3 Куклы-приманки 1..3 шт. без урона)
    sense(ctx) {
      if (ctx.branchId === 'b3') {
        const cnt = Math.round(DATA.darScale(ctx.lvl, 1, 3));
        const rnds = Math.round(DATA.darScale(ctx.lvl, 1, 5));
        ctx.p.decoys = { count: cnt, rounds: rnds };
        ctx.popPlayer(`🎎 Куклы: ${cnt} шт. (${rnds}р)`);
        ctx.log(`🎎 <b>[Знаток восприятия]</b> (без урона): выставлено <b>${cnt} кукол-приманок</b> на ${rnds} р. (50% шанс отвлечь атаку)!`);
        return;
      }
      const mult = DATA.darScale(ctx.lvl, 1.50, 3.00);
      const dur = Number(ctx.lvl) >= 15 ? 2 : 1;
      ctx.p.buff = Math.max(ctx.p.buff || 1, mult);
      ctx.popPlayer(`🎯 Суть (×${mult})`);
      ctx.log(`📡 <b>[Знание сути]</b> (без урона, атака свободна!): уязвимость цели вскрыта — урон следующей атаки <b>×${mult}</b> на ${dur} р.!`);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!DATA || !DATA.DAR_HANDLERS || !CORE || !UI) return;

  Object.assign(DATA.DAR_HANDLERS, {
    ice_master(ctx) {
      if (ctx.branchId === 'b1') {
        const retMult = DATA.darScale(ctx.lvl, 1.2, 2.2);
        const wasOn = Boolean(ctx.p.iceShell && ctx.p.iceShell.active);
        ctx.p.iceShell = { active: !wasOn, retMult, tickMana: Math.max(1, ctx.cost) };
        ctx.popPlayer(wasOn ? '❄️ Панцирь выкл.' : `❄️ Панцирь (${Math.round(retMult * 100)}%)`);
        ctx.log(wasOn ? '❄️ <b>[Ледяной панцирь]</b> отключён.' : `❄️ <b>[Ледяной панцирь]</b>: -50% урона, ответный холод ${Math.round(retMult * 100)}%!`);
        return;
      }
      const maxTrg = Math.round(DATA.darScale(ctx.lvl, 1, 6));
      const mult = DATA.darScale(ctx.lvl, 2.2, 4.0);
      const frostCut = DATA.darScale(ctx.lvl, 0.25, 0.50);
      const freezeCh = DATA.darScale(ctx.lvl, 0.30, 0.60);
      const dmg = Math.max(6, Math.round((11 + (ctx.p.stats.int || 10) * 0.55 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult * 0.5));

      ctx.alive.slice(0, maxTrg).forEach(en => {
        const wasFrosted = Boolean(en.frostbite && en.frostbite.rounds > 0);
        en.frostbite = { rounds: 2, cut: frostCut };
        en.debuff = Math.max(en.debuff || 0, 2);
        if (wasFrosted && Math.random() < freezeCh) {
          en.stun = Math.max(en.stun || 0, 1);
          ctx.dealDamage(en, dmg, `🧊 ЗАМОРОЗКА 1р (-${dmg})`);
        } else {
          ctx.dealDamage(en, dmg, `❄️ -${dmg} (Обморожение)`);
        }
      });
      ctx.log(`❄️ <b>[Ледяной шквал]</b> (${Math.round(mult * 100)}%): крио-урон -${dmg} и обморожение!`);
    },

    async vaishnavism(ctx) {
      if (ctx.branchId === 'b1') {
        const trg = ctx.alive.at(0); if (!trg) return;
        const baseCh = DATA.darScale(ctx.lvl, 0.50, 1.0);
        const ch = Math.max(0.05, Math.min(0.98, baseCh - ((trg.rank || 0) - (ctx.p.rank || 0)) * 0.25));
        let ok = Math.random() < ch;
        if (!ok && trg.faction === 'atomit') ok = Math.random() < 0.65;
        if (ok) {
          trg.charmedAlly = true;
          ctx.popEnemy(trg, '🕉️ ХАРЕ КРИШНА!');
          ctx.log(`🕉️ <b>[Харе Кришна, чувак!]</b> (без урона): <b>${trg.name}</b> просветлел и бьёт врагов!`);
        } else {
          ctx.popEnemy(trg, '😒 Не уверовал');
          ctx.log(`🕉️ <b>[Харе Кришна, чувак!]</b>: <b>${trg.name}</b> не поддался.`);
        }
        return;
      }
      if (ctx.branchId === 'b2') {
        const ch = DATA.darScale(ctx.lvl, 0.50, 0.90);
        if (Math.random() < ch) {
          const pool = Array.of('fire_master', 'ice_master', 'sonic', 'illusionist');
          const pick = pool.at(Math.floor(Math.random() * pool.length));
          ctx.log(`✨ <b>[Человеческая суть]</b>: пробуждён Дар «<b>${(DATA.DARS[pick] && DATA.DARS[pick].name) || pick}</b>»!`);
          await DATA.DAR_HANDLERS[pick](Object.assign({}, ctx, { branchId: '', intMult: ctx.intMult * ch }));
        } else {
          const fury = DATA.darScale(ctx.lvl, 1.10, 1.40);
          ctx.p.buff = Math.max(ctx.p.buff || 1, fury);
          ctx.popPlayer(`🐺 Звериная ярость (×${fury})`);
          ctx.log(`🐺 <b>[Звериная ярость]</b>: урон следующей атаки вырос до <b>×${fury}</b>!`);
        }
        return;
      }
      const res = DATA.darScale(ctx.lvl, 0.40, 0.80);
      const wasOn = Boolean(ctx.p.foresightAura && ctx.p.foresightAura.active);
      ctx.p.foresightAura = { active: !wasOn, res, tickMana: Math.max(1, ctx.cost) };
      ctx.popPlayer(wasOn ? '🕉️ Аура выкл.' : `🕉️ Анти-контроль ${Math.round(res * 100)}%`);
      ctx.log(wasOn ? '🕉️ <b>[Предусмотрительность]</b> отключена.' : `🕉️ <b>[Нечеловеческая предусмотрительность]</b> (без урона): устойчивость к дебафам ${Math.round(res * 100)}%!`);
    },

    gigantism(ctx) {
      if (ctx.branchId === 'b3') {
        const pct = DATA.darScale(ctx.lvl, 0.05, 0.25);
        const turns = Math.round(DATA.darScale(ctx.lvl, 2, 6));
        ctx.p.giantRegen = { pct, rounds: turns };
        ctx.popPlayer(`🧬 Реген ${Math.round(pct * 100)}%/р (${turns}р)`);
        ctx.log(`🦍 <b>[Чудовищная регенерация]</b> (без урона): +${Math.round(pct * 100)}% ОЗ/раунд на ${turns} р.!`);
        return;
      }
      const trg = ctx.alive.at(0); if (!trg) return;
      const mult = DATA.darScale(ctx.lvl, 1.5, 3.0);
      const flatBase = ((ctx.p.stats.str || 14) + (ctx.p.stats.end || 14) * 0.5) * (ctx.p.buff || 1);
      const dmg = Math.max(8, Math.round(flatBase * mult));
      ctx.dealDamage(trg, dmg, `🦷 ГОЛОД -${dmg}`);
      if (trg.dead) {
        const healPct = DATA.darScale(ctx.lvl, 0.10, 0.50);
        const heal = Math.max(5, Math.round(ctx.p.maxHp * healPct));
        ctx.p.hp = Math.min(ctx.p.maxHp, ctx.p.hp + heal);
        ctx.popPlayer(`🥩 Съел! +${heal} ОЗ`);
      }
      ctx.log(`🦍 <b>[Голод гиганта]</b> (${Math.round(mult * 100)}%): укус на -${dmg}!`);
    },

    hive_child(ctx) {
      if (ctx.branchId === 'b3') {
        const ch = DATA.darScale(ctx.lvl, 0.20, 0.50);
        let cnt = 0;
        ctx.alive.forEach(en => {
          if (Math.random() < ch) {
            en.stun = Math.max(en.stun || 0, 1);
            cnt++;
            ctx.popEnemy(en, '😱 ТРАНС УЛЬЯ (БЕЗ ОТВЕТА)');
          }
        });
        ctx.log(`☣️ <b>[Аура ужаса]</b> (без урона): в трансе без ответа: <b>${cnt}</b> врагов!`);
        return;
      }
      ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 1;
      ctx.p.buff = Math.max(ctx.p.buff || 1, 2.0);
      ctx.popPlayer('☣️ Тень Улья (+укл / ×2 удар)');
      ctx.log('☣️ <b>[Активная маскировка]</b> (без урона): хозяин скрыт за стаей (+1 уклонение, удар исподтишка ×2)!');
    }
  });

  UI.actLearned = async function(idx) {
    const st = CORE.state, p = st && st.player;
    const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    if (!st || !p || !item || st.busy || st.finished || item.usedRound) return;

    const dar = DATA.DARS[item.darKey], handler = DATA.DAR_HANDLERS[item.darKey];
    if (!dar || typeof handler !== 'function') return;

    const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
    const title = br ? br.name : dar.name;

    if (typeof DATA.isMapOnlyDar === 'function' && DATA.isMapOnlyDar(item.darKey, item.branchId)) {
      this.popBack(p.domId || 'u-player', true, '🗺️ Дар карты (не для боя)!', 'float-skill');
      this.log(`🗺️ Дар <b>[${title}]</b> применяется только на глобальной карте — в бою не используется (мана и заряд не потрачены)!`);
      return;
    }
    if (item.maxCharges > 0 && item.charges <= 0) {
      this.popBack(p.domId || 'u-player', true, `❌ Заряды 0/${item.maxCharges}`, 'float-crit');
      this.log(`❌ Заряды Дара <b>[${title}]</b> на этот бой исчерпаны!`);
      return;
    }

    const pct = CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
    const cost = Number(item.manaAnchor) > 0 ? Number(item.manaAnchor) : Math.floor(p.maxMana * (pct / 100));
    if (p.mana < cost) {
      this.popBack(p.domId || 'u-player', true, '❌ Мало маны!', 'float-crit');
      this.log(`❌ Не хватает маны на <b>[${title}]</b> (нужно ${cost}).`);
      return;
    }

    st.busy = true; st.activeId = p.domId || 'u-player';
    p.mana -= cost; item.usedRound = true;
    if (item.maxCharges > 0) item.charges--;
    const spiGain = CORE.grantCombatXp('spi', 1);
    if (AUD) AUD.playSfx('dar');
    this.showSkillBanner('🧬', `${title} (Ур.${item.lvl})`, 'Активация Дара Улья!');
    this.renderBattle();

    const intBonus = 1 + Math.floor((Number((p.stats && p.stats.int) || 10)) / 20) * 0.01;
    await handler({
      p, st, dar, br, item, title, lvl: item.lvl, branchId: item.branchId || '', cost,
      enemies: st.enemies, alive: st.enemies.filter(e => !e.dead), intMult: intBonus,
      wait: this.wait.bind(this), log: this.log.bind(this),
      popPlayer: (t) => this.popBack(p.domId || 'u-player', true, t, 'float-skill'),
      popEnemy: (en, t) => this.popBack('u-' + en.id, false, t, 'float-skill'),
      dealDamage: (en, raw, txt) => {
        const d = Math.max(1, Math.round(raw));
        if (st.mode === 'game') { en.hp = Math.max(0, en.hp - d); if (en.hp <= 0) en.dead = true; }
        else en.hp = Math.max(1, en.hp - d);
        if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), 'float-crit');
      }
    });

    if (spiGain > 0) this.log(`<span style="color:#6ee794;">[+${spiGain} Дух]</span>`);
    st.activeId = ''; st.busy = false;
    this.renderBattle();
    this.checkBattleEnd();
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!CORE || !UI) return;

  const prevRunEn = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    const p = st && st.player;
    const hpBefore = p ? p.hp : 0;

    await prevRunEn();

    const curSt = CORE.state;
    const curP = curSt && curSt.player;
    if (!curP || curSt.finished) return;

    if (curP.hp < hpBefore) {
      const lost = hpBefore - curP.hp;
      const attacker = (curSt.enemies || []).find(e => !e.dead && e.dist <= 0) || (curSt.enemies || []).find(e => !e.dead);

      if (curP.decoys && curP.decoys.rounds > 0 && Math.random() < 0.50) {
        curP.hp = hpBefore;
        this.popBack(curP.domId || 'u-player', true, '🎎 КУКЛА ОТВЛЕКЛА!', 'float-skill');
        this.log('🎎 <b>[Кукла-приманка]</b> приняла удар врага на себя!');
      } else if (curP.ghostMode && curP.ghostMode.active && Math.random() < 0.90) {
        curP.hp = hpBefore;
        this.popBack(curP.domId || 'u-player', true, '👻 ПРИЗРАК: МИМО!', 'float-skill');
        this.log('👻 <b>[Призрак]</b>: физическая атака прошла сквозь бесплотный фантом!');
      } else if (curP.jugglerTrap && curP.jugglerTrap.rounds > 0 && attacker) {
        curP.hp = hpBefore;
        if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - lost); if (attacker.hp <= 0) attacker.dead = true; }
        else attacker.hp = Math.max(1, attacker.hp - lost);
        this.popBack('u-' + attacker.id, false, `🤹 -${lost}`, 'float-crit');
        this.log(`🤹 <b>[Жонглёр]</b> отразил -${lost} урона обратно в <b>${attacker.name}</b>!`);
      } else if (curP.sawBox && curP.sawBox.rounds > 0) {
        const heal = Math.max(4, Math.round(curP.maxHp * curP.sawBox.healPct));
        curP.hp = Math.min(curP.maxHp, hpBefore + heal);
        this.popBack(curP.domId || 'u-player', true, `🪚 +${heal} ОЗ!`, 'float-skill');
        this.log(`🪚 <b>[Распили меня полностью]</b>: входящий удар превращён в <b>+${heal} ОЗ</b>!`);
      } else if (curP.thornsWall && curP.thornsWall.hitsLeft > 0) {
        curP.thornsWall.hitsLeft--;
        const keep = Math.max(1, Math.round(lost * 0.10));
        curP.hp = Math.min(curP.maxHp, hpBefore - keep);
        if (attacker) {
          const ret = Math.max(1, Math.round(lost * curP.thornsWall.mult));
          if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - ret); if (attacker.hp <= 0) attacker.dead = true; }
          else attacker.hp = Math.max(1, attacker.hp - ret);
          this.popBack('u-' + attacker.id, false, `🌵 -${ret}`, 'float-crit');
          this.log(`🌵 <b>[Колючая стена]</b>: получено ${keep}, возвращено <b>-${ret}</b> по <b>${attacker.name}</b>!`);
        }
      } else if (curP.fireShield && curP.fireShield.active) {
        curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.5)));
        if (attacker) {
          const burn = Math.max(1, Math.round(lost * curP.fireShield.retMult));
          if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - burn); if (attacker.hp <= 0) attacker.dead = true; }
          else attacker.hp = Math.max(1, attacker.hp - burn);
          this.popBack('u-' + attacker.id, false, `🔥 -${burn}`, 'float-crit');
          this.log(`🔥 <b>[Огненный щит]</b>: урон -50%, ответный ожог <b>-${burn}</b>!`);
        }
      } else if (curP.iceShell && curP.iceShell.active) {
        curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.5)));
        if (attacker) {
          const cryo = Math.max(1, Math.round(lost * curP.iceShell.retMult));
          if (curSt.mode === 'game') { attacker.hp = Math.max(0, attacker.hp - cryo); if (attacker.hp <= 0) attacker.dead = true; }
          else attacker.hp = Math.max(1, attacker.hp - cryo);
          this.popBack('u-' + attacker.id, false, `❄️ -${cryo}`, 'float-crit');
          this.log(`❄️ <b>[Ледяной панцирь]</b>: урон -50%, ответный холод <b>-${cryo}</b>!`);
        }
      } else if (curP.supportAura && curP.supportAura.active) {
        curP.hp = Math.min(curP.maxHp, hpBefore - Math.max(1, Math.round(lost * (1 - curP.supportAura.pct))));
      }
    }

    if (curP.giantRegen && curP.giantRegen.rounds > 0) {
      curP.giantRegen.rounds--;
      const rHeal = Math.max(3, Math.round(curP.maxHp * curP.giantRegen.pct));
      curP.hp = Math.min(curP.maxHp, curP.hp + rHeal);
      this.popBack(curP.domId || 'u-player', true, `🦍 +${rHeal} ОЗ`, 'float-skill');
      this.log(`🦍 <b>[Чудовищная регенерация]</b>: восстановлено <b>+${rHeal} ОЗ</b>.`);
    }

    Array.of('supportAura', 'ghostMode', 'fireShield', 'iceShell', 'jammerAura', 'foresightAura').forEach(ak => {
      if (curP[ak] && curP[ak].active) {
        const mCost = curP[ak].tickMana || 2;
        if (curP.mana >= mCost) curP.mana -= mCost;
        else { curP[ak].active = false; this.log(`🔮 Мана иссякла — поддерживаемый Дар [${ak}] отключён.`); }
      }
    });

    if (curP._mentCd > 0) curP._mentCd--;
    if (curP.sawBox && curP.sawBox.rounds > 0) curP.sawBox.rounds--;
    if (curP.jugglerTrap && curP.jugglerTrap.rounds > 0) curP.jugglerTrap.rounds--;
    if (curP.decoys && curP.decoys.rounds > 0) curP.decoys.rounds--;

    this.renderBattle();
    this.checkBattleEnd();
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  const EXP_RANK_HP = Array.of(12, 36, 85, 190, 440, 980, 1850, 3100, 6800, 15500);
  const BASE_RANK_DMG = Array.of(2, 5, 12, 24, 40, 70, 116, 184, 355, 554);

  // 1. Синхронизируем таблицу рангов Z_RANKS (экспонента ОЗ + урон ×0.9)
  if (Array.isArray(DATA.Z_RANKS)) {
    DATA.Z_RANKS.forEach((z, idx) => {
      if (!z) return;
      if (EXP_RANK_HP.at(idx)) z.hp = EXP_RANK_HP.at(idx);
      if (BASE_RANK_DMG.at(idx)) z.dmg = Math.max(1, Math.round(BASE_RANK_DMG.at(idx) * 0.9));
    });
  }

  // 2. Синхронизируем множители оружия (×0.5 огнестрел / ×0.65 холодное)
  if (DATA.WEAPONS) {
    const scaledWeaps = {
      none:    { name: 'Кулаки / Когти',  cls: 1, dmg: 3,  isGun: false, sound: 'Дыщ!',       sfx: 'melee' },
      melee_1: { name: 'Нож [Р1]',         cls: 1, dmg: 6,  isGun: false, sound: 'Вжик!',      sfx: 'melee' },
      melee_3: { name: 'Мачете [Р3]',      cls: 3, dmg: 21, isGun: false, sound: 'Хрясь!',     sfx: 'melee' },
      gun_1:   { name: 'Обрез 12к [Р1]',   cls: 1, dmg: 8,  isGun: true,  sound: 'Бах!',       sfx: 'gun' },
      gun_2:   { name: 'АК-74 [Р2]',       cls: 2, dmg: 16, isGun: true,  sound: 'Тра-та-та!', sfx: 'gun' },
      gun_3:   { name: 'ВСС Винторез [Р3]',cls: 3, dmg: 32, isGun: true,  sound: 'Пшш-БАХ!',   sfx: 'gun' },
      gun_4:   { name: 'Гаусс-М1 [Р4]',    cls: 4, dmg: 70, isGun: true,  sound: 'БУМ!!!',     sfx: 'gun' }
    };
    Object.assign(DATA.WEAPONS, scaledWeaps);
  }

  CORE.getMult = function(wCls, eRank) {
    const rMap = { 1: 1, 2: 2, 3: 3, 4: 3.5, 5: 4 };
    const ew = rMap[Math.max(1, Math.min(5, Math.round(wCls || 1)))] || 1;
    const ee = Math.min(4, 1 + Math.floor((Number(eRank) || 0) / 2));
    const d = ew - ee;
    if (ew <= 1) return 1;
    if (d > 0) return Number((1.5 + d * 0.45).toFixed(2));
    return d === 0 ? Number((1.25 + (ew - 1) * 0.15).toFixed(2)) : Math.max(0.75, Number((1 + d * 0.15).toFixed(2)));
  };

  // 3. Актуальные ХП и урон Муров (×1.5 от человека ×3.5) и Атомитов (×2.0 от человека ×3.5)
  function calcFactionHp(lvl, mult) {
    const baseHumanHp = Math.round((14 + (10 + lvl * 1.4) * 1.35) * 3.5);
    return Math.round(baseHumanHp * mult);
  }

  const FIXED_FACTION_TEMPLATES = {
    mur_junior:    { faction: 'mur',    isSenior: false, rank: 4, lvl: 24, hp: calcFactionHp(24, 1.5), dmg: Math.max(6, Math.round((10 + 24 * 1.8) * 0.85)), img: 'img/Mur_1icon.jpg',    isHuman: true,  hasGun: true,  murDar: null,          atomitShield: null },
    mur_senior:    { faction: 'mur',    isSenior: true,  rank: 6, lvl: 38, hp: calcFactionHp(38, 1.5), dmg: Math.max(6, Math.round((10 + 38 * 1.8) * 0.85)), img: 'img/Mur_2icon.jpg',    isHuman: true,  hasGun: true,  murDar: 'fire_master', atomitShield: null },
    atomit_junior: { faction: 'atomit', isSenior: false, rank: 4, lvl: 25, hp: calcFactionHp(25, 2.0), dmg: Math.max(8, Math.round((10 + 25 * 1.8) * 1.45)), img: 'img/Atomit_1icon.jpg', isHuman: false, hasGun: false, murDar: null,          atomitShield: null },
    atomit_senior: { faction: 'atomit', isSenior: true,  rank: 6, lvl: 40, hp: calcFactionHp(40, 2.0), dmg: Math.max(8, Math.round((10 + 40 * 1.8) * 1.45)), img: 'img/Atomit_2icon.jpg', isHuman: false, hasGun: true,  murDar: null,          atomitShield: 'stone_skin' }
  };

  // 4. Патчим старт боя в конструкторе: ХП игрока ×3.5 и точные ОЗ врагов/Муров/Атомитов
  const prevCoreStart = CORE.start.bind(CORE);
  CORE.start = function(cfg) {
    const st = prevCoreStart(cfg);
    if (!st || !st.player) return st;

    if (st.mode === 'game') {
      const endVal = Number((st.player.stats && st.player.stats.end) || 10);
      const isKvaz = (st.player.archKey === 'kvaz');
      const calcHp = Math.max(42, Math.round((14 + endVal * 1.35) * 3.5 * (isKvaz ? 1.5 : 1)));
      st.player.hp = st.player.maxHp = calcHp;
    }

    const rList = (cfg && Array.isArray(cfg.enemyRanks)) ? cfg.enemyRanks : Array.of();
    st.enemies.forEach((en, idx) => {
      const rawKey = rList.at(idx);
      const fTpl = FIXED_FACTION_TEMPLATES[rawKey];
      if (fTpl) {
        const isSb = (st.mode === 'sandbox');
        en.faction = fTpl.faction;
        en.isSenior = fTpl.isSenior;
        en.rank = fTpl.rank;
        en.lvl = fTpl.lvl;
        en.hp = en.maxHp = isSb ? 1000000 : fTpl.hp;
        en.dmg = fTpl.dmg;
        en.img = fTpl.img;
        en.isHuman = fTpl.isHuman;
        en.hasGun = fTpl.hasGun;
        en.murDar = fTpl.murDar;
        en.atomitShield = fTpl.atomitShield;
      } else if (st.mode === 'game' && !en.isHuman) {
        const r = Math.max(0, Math.min(9, Number(en.rank) || 0));
        en.hp = en.maxHp = EXP_RANK_HP.at(r) || en.hp;
        en.dmg = Math.max(1, Math.round((BASE_RANK_DMG.at(r) || en.dmg) * 0.9));
      }
    });

    return st;
  };

  // 5. Возвращаем ранговую порезку урона: -4%/ранг у заражённых и -3%/ранг у игрока (Патч №36)
  const prevActAttack = UI.actAttack.bind(UI);
  UI.actAttack = async function() {
    const st = CORE.state;
    const beforeEn = (st && st.enemies || Array.of()).map(e => e.hp);
    await prevActAttack();
    if (st && Array.isArray(st.enemies)) {
      st.enemies.forEach((e, i) => {
        const lost = (beforeEn.at(i) || 0) - e.hp;
        if (lost > 0 && !e.isHuman && (e.rank || 0) > 0 && e.hp > 0) {
          const refund = Math.floor(lost * Math.min(0.40, e.rank * 0.04));
          if (refund > 0) e.hp = Math.min(e.maxHp, e.hp + refund);
        }
      });
      this.renderBattle();
    }
  };

  const prevRunEn = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    const p = st && st.player;
    const hpBefore = p ? p.hp : 0;
    await prevRunEn();
    const curP = CORE.state && CORE.state.player;
    if (curP && curP.hp < hpBefore && curP.hp > 0) {
      const lost = hpBefore - curP.hp;
      const pRank = Number(curP.rank) || (CORE.getPlayerRankByLvl ? CORE.getPlayerRankByLvl(curP.lvl || 0) : 0);
      const refund = Math.floor(lost * Math.min(0.30, pRank * 0.03));
      if (refund > 0) {
        curP.hp = Math.min(curP.maxHp, curP.hp + refund);
        this.renderBattle();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const DATA = global.BSIM_DATA;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!DATA || !CORE || !UI) return;

  // 1. Снимаем потолок 30 в шкале darScale для Легендарных Даров (до 40 ур. / Кап+10)
  DATA.darScale = function(lvl, v1, v30, cap) {
    const baseCap = cap || 30;
    const c = Math.max(1, Number(lvl) || 1);
    if (c === 1) return v1;
    const t = (c - 1) / Math.max(1, baseCap - 1);
    return Number((v1 + (v30 - v1) * t).toFixed(2));
  };

  // 2. Разрешаем в конструкторе bsim.html вводить уровень Дара до 40 (Кап+10)
  const lvlInp = document.getElementById('sim-darlvl');
  if (lvlInp) lvlInp.max = '40';

  UI.addLearnedGift = function() {
    const dKey = (document.getElementById('sim-dar') || {}).value || '';
    const branchId = (document.getElementById('sim-branch') || {}).value || '';
    const lvl = Math.max(1, Math.min(40, Number((document.getElementById('sim-darlvl') || {}).value) || 1));
    if (!dKey) return;
    const isLeg = lvl > 30;
    const exists = this.learned.find(x => x.darKey === dKey && x.branchId === branchId);
    if (exists) { exists.lvl = lvl; exists.isLegendaryDar = isLeg; }
    else this.learned.push({ darKey: dKey, branchId, lvl, isLegendaryDar: isLeg });
    this.renderSetupLists();
  };

  // 3. Возвращаем +25% к мощи и +1 раунд контроля для Легендарных Даров (>30 ур.) поверх нового actLearned
  const prevActL = UI.actLearned.bind(UI);
  UI.actLearned = async function(idx) {
    const st = CORE.state, p = st && st.player;
    const it = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    const isLeg = Boolean(it && (it.isLegendaryDar || Number(it.lvl) > 30));
    const beforeHps = (st && st.enemies || Array.of()).map(e => e.hp);

    await prevActL(idx);

    if (isLeg && st && Array.isArray(st.enemies)) {
      st.enemies.forEach((en, i) => {
        const lost = (beforeHps.at(i) || 0) - en.hp;
        if (lost > 0 && !en.dead) {
          const bonus = Math.max(2, Math.round(lost * 0.25));
          if (st.mode === 'game') { en.hp = Math.max(0, en.hp - bonus); if (en.hp <= 0) en.dead = true; }
          else en.hp = Math.max(1, en.hp - bonus);
          UI.popBack('u-' + en.id, false, `👑 +${bonus}`, 'float-crit');
        }
        if (!en.dead && en.stun > 0 && !en._legStunAdded) { en.stun += 1; en._legStunAdded = true; }
        if (!en.dead && en.debuff > 0 && !en._legDebAdded) { en.debuff += 1; en._legDebAdded = true; }
      });
      this.renderBattle();
      this.checkBattleEnd();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!CORE || !UI) return;

  function captureLastCharmed(st) {
    if (!st || !Array.isArray(st.enemies)) return;
    const charmed = st.enemies.filter(e => e && !e.dead && e.charmedAlly);
    const freeFoes = st.enemies.filter(e => e && !e.dead && !e.charmedAlly);
    if (charmed.length > 0 && freeFoes.length === 0) {
      const survivor = charmed.at(0);
      st.subjugatedSurvivor = Object.assign({}, survivor);
      // Если подчинённых было несколько, лишние разбегаются, а один остаётся спутником
      charmed.slice(1).forEach(extra => { extra.dead = true; });
    }
  }

  // 1. Бой победно завершается, если не осталось свободных врагов (подчинённый выживает как спутник)
  const prevCheckEnd = UI.checkBattleEnd.bind(UI);
  UI.checkBattleEnd = function() {
    const st = CORE.state;
    if (!st || st.mode !== 'game' || st.finished) return false;

    const freeFoes = (st.enemies || []).filter(e => e && !e.dead && !e.charmedAlly);
    const charmed = (st.enemies || []).filter(e => e && !e.dead && e.charmedAlly);

    if (charmed.length > 0 && freeFoes.length === 0) {
      captureLastCharmed(st);
      st.finished = true;
      st.busy = false;
      st.activeId = '';
      const surv = st.subjugatedSurvivor;
      this.log(`💋 <b>АБСОЛЮТНОЕ ПОДЧИНЕНИЕ!</b> Врагов больше нет — <b>${surv.name}</b> остался один, преклонил колено и покорно идёт за вами до конца рейда!`);
      this.renderBattle();
      return true;
    }

    return prevCheckEnd();
  };

  // 2. Передаём захваченного спутника (и подчинённого игрока в PvP) обратно в рейд
  if (typeof UI.finishRaidBridge === 'function') {
    const prevFinish = UI.finishRaidBridge.bind(UI);
    UI.finishRaidBridge = function() {
      const st = CORE.state;
      const origSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function(k, v) {
        if (k === 'stiks_bsim_raid_bridge_v1_res' && st) {
          try {
            const parsed = JSON.parse(v);
            if (st.subjugatedSurvivor) {
              parsed.victory = true;
              parsed.subjugatedSurvivor = st.subjugatedSurvivor;
              // Исключаем выжившего раба из убитых врагов, чтобы лут с него упал только при приказе харакири
              parsed.enemies = (parsed.enemies || []).filter(e => e && e.dead);
            }
            const charmedPvp = (st.enemies || []).find(e => e && !e.dead && e.charmedAlly && e.pvpPlayerUid);
            if (charmedPvp) {
              parsed.subjugatedPlayerUid = charmedPvp.pvpPlayerUid;
            }
            v = JSON.stringify(parsed);
          } catch (e) {}
        }
        return origSetItem.call(this, k, v);
      };
      try {
        prevFinish();
      } finally {
        Storage.prototype.setItem = origSetItem;
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  function forceAll16Dars() {
    const DATA = global.BSIM_DATA, UI = global.BSIM_UI;
    if (!DATA || !UI) return;
    if (typeof global._installDars1to4 === 'function') global._installDars1to4();
    if (typeof global._installDars5to8 === 'function') global._installDars5to8();
    if (typeof global._installDars9to16 === 'function') global._installDars9to16();

    const prevAct = UI.actLearned.bind(UI);
    UI.actLearned = async function(idx) {
      if (!DATA.DAR_HANDLERS || !DATA.DAR_HANDLERS.sonic || !DATA.DAR_HANDLERS.hive_child) {
        if (typeof global._installDars1to4 === 'function') global._installDars1to4();
        if (typeof global._installDars5to8 === 'function') global._installDars5to8();
        if (typeof global._installDars9to16 === 'function') global._installDars9to16();
      }
      return prevAct(idx);
    };
  }
  setTimeout(forceAll16Dars, 250);
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  function patchDirectDars() {
    const DATA = global.BSIM_DATA, UI = global.BSIM_UI;
    if (!DATA || !UI) return;

    const origAct = UI.actLearned.bind(UI);
    UI.actLearned = async function(idx) {
      if (typeof global._installDars1to4 === 'function') global._installDars1to4();
      if (typeof global._installDars5to8 === 'function') global._installDars5to8();
      if (typeof global._installDars9to16 === 'function') global._installDars9to16();
      return origAct(idx);
    };
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(patchDirectDars, 400));
  } else {
    setTimeout(patchDirectDars, 400);
  }
})(typeof window !== 'undefined' ? window : globalThis);
</script>