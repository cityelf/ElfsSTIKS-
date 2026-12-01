<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>S-T-I-K-S // BSIM SLIM v3.0</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #0b0d0c; color: #d6e5db; font-family: monospace; font-size: 12px; line-height: 1.35; padding: 8px; max-width: 540px; margin: 0 auto; }
  .box { background: #111613; border: 1px solid #6e2626; border-radius: 6px; padding: 8px; margin-bottom: 8px; }
  .hdr { display: flex; justify-content: space-between; align-items: center; gap: 6px; flex-wrap: wrap; }
  .hdr b { color: #ff9e9e; font-size: 12px; }
  .slim-badge { background: linear-gradient(90deg, #064e3b, #0f766e); border: 1px solid #34d399; color: #a7f3d0; font-size: 9.5px; font-weight: bold; padding: 2px 6px; border-radius: 4px; letter-spacing: 0.4px; box-shadow: 0 0 8px rgba(52,211,153,0.35); }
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
  .stun-tag, .debuff-tag { position: absolute; top: -9px; left: 50%; transform: translateX(-50%); font-size: 8px; font-weight: bold; padding: 0 4px; border-radius: 3px; white-space: nowrap; z-index: 6; }
  .stun-tag { background: #3b2f08; border: 1px solid #facc15; color: #ffe66d; }
  .debuff-tag { background: #0c2a3d; border: 1px solid #38bdf8; color: #bae6fd; }
  .dist-mini { font-size: 8px; color: #e6c86e; margin-left: 2px; }
  .mini-pic { width: 22px; height: 25px; border-radius: 3px; overflow: hidden; flex: 0 0 auto; background: #140e0e; }
  .mini-pic img { width: 100%; height: 100%; object-fit: contain; display: block; }
  #col-allies .mini-pic { background: #121822; border: 1px solid #38bdf8; }
  #col-enemies .mini-pic { background: #1b1416; border: 1px solid #4a1c1c; }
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
  .skill-banner { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 82%; background: rgba(18, 12, 28, 0.94); border: 2px solid #a855f7; box-shadow: 0 0 18px rgba(168, 85, 247, 0.75); border-radius: 8px; padding: 10px; text-align: center; z-index: 8; animation: bannerPop 1.6s ease-out forwards; }
  .skill-banner-ico { font-size: 26px; line-height: 1.1; margin-bottom: 4px; }
  .skill-banner-title { font-size: 12px; font-weight: bold; color: #f3e8ff; text-transform: uppercase; }
  .skill-banner-sub { font-size: 10px; color: #d8b4fe; margin-top: 3px; font-style: italic; }
  @keyframes bannerPop { 0% { opacity: 0; transform: translate(-50%, -50%) scale(0.7); } 15% { opacity: 1; transform: translate(-50%, -50%) scale(1.04); } 85% { opacity: 1; transform: translate(-50%, -50%) scale(1); } 100% { opacity: 0; transform: translate(-50%, -55%) scale(0.95); } }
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
  <div class="hdr">
    <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
      <b>⚔️ S-T-I-K-S</b>
      <span id="slim-core-badge" class="slim-badge">⚡ SLIM v3.0 • ЯДРО</span>
    </div>
    <div style="display:flex;gap:4px;">
      <button id="btn-bgm" class="btn btn-sm" onclick="BSIM_AUDIO.toggleBgm()">🎵 МУЗЫКА: ВЫКЛ</button>
      <button class="btn btn-sm" onclick="BSIM_AUDIO.nextTrack(true)" title="Следующий трек">⏭️</button>
      <button id="btn-mode-toggle" class="btn btn-sm hidden" onclick="BSIM_UI.showSetup()">⚙️ Конструктор</button>
    </div>
  </div>
</div>

<div id="screen-setup">
  <div class="box">
    <div style="color:#ff9e9e;font-weight:bold;margin-bottom:6px;">1. БОЕЦ, РЕЖИМ ЯДРА И СНАРЯЖЕНИЕ</div>
    <div class="grid-3">
      <div><label>Режим боя</label><select id="sim-mode"><option value="sandbox" selected>🧪 Песочница (1M HP)</option><option value="game">⚔️ Реальный бой (Ядро)</option></select></div>
      <div><label>Локация (SVG)</label><select id="sim-loc"><option value="city">🏙️ Город</option><option value="ruins">🏚️ Развалины</option><option value="park">🌳 Парк</option></select></div>
      <div><label>Архетип / Форма</label><select id="sim-arch" onchange="BSIM_UI.syncSexByArch()"></select></div>
    </div>
    <div class="grid-3">
      <div><label>Пол / Уровень</label><div style="display:flex;gap:3px;"><select id="sim-sex" style="flex:1;"><option value="m">М</option><option value="f">Ж</option></select><input id="sim-lvl" type="number" min="0" max="60" value="15" style="flex:1;"></div></div>
      <div><label>Оружие (Ранг 1–5)</label><select id="sim-weap"><option value="none">Без оружия (кулаки)</option><option value="melee_1">Холодное Р1 (Нож)</option><option value="melee_3">Холодное Р3 (Мачете)</option><option value="gun_1">Огнестрел Р1 (Обрез 12к)</option><option value="gun_2" selected>Огнестрел Р2 (АК-74)</option><option value="gun_3">Огнестрел Р3 (ВСС Винторез)</option><option value="gun_4">Огнестрел Р4 (Гаусс-М1)</option></select></div>
      <div><label>Броня (Класс 0–4)</label><select id="sim-armor"><option value="0">Без брони (0)</option><option value="1">Класс 1 (Защита 5)</option><option value="2" selected>Класс 2 (Защита 15)</option><option value="3">Класс 3 (Защита 30)</option><option value="4">Класс 4 (Защита 75)</option></select></div>
    </div>
    <div id="bsim-allies-builder" style="margin-top:8px;padding-top:6px;border-top:1px dashed #4a1c1c;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span style="color:#86efac;font-size:10.5px;font-weight:bold;">🤝 Союзники в отряде (до 5 бойцов):</span>
        <button type="button" class="btn btn-primary btn-sm" onclick="BSIM_UI.addExtraAlly()">+ Союзник</button>
      </div>
      <div id="bsim-extra-allies-list" class="chip-list"></div>
    </div>
  </div>

  <div class="box">
    <div style="color:#d6b8ff;font-weight:bold;margin-bottom:6px;">2. ВЫУЧЕННЫЕ ДАРЫ УЛЬЯ И ВЕТКИ (1–40 УР.)</div>
    <div class="grid-3">
      <div><label>Дар (16)</label><select id="sim-dar" onchange="BSIM_UI.syncBranches()"></select></div>
      <div><label>База / Ветка</label><select id="sim-branch"></select></div>
      <div><label>Ур. Дара (1–40)</label><div style="display:flex;gap:3px;"><input id="sim-darlvl" type="number" min="1" max="40" value="15" style="flex:1;"><button class="btn btn-primary btn-sm" onclick="BSIM_UI.addLearnedGift()">+ Взять</button></div></div>
    </div>
    <div id="bsim-dar-desc-preview" style="background:#161022;border:1px solid #6b3fa0;border-radius:4px;padding:6px 8px;margin-bottom:6px;font-size:10.5px;color:#e9d5ff;line-height:1.4;"></div>
    <div id="learned-list" class="chip-list"></div>
  </div>

  <div class="box">
    <div style="color:#ff9e9e;font-weight:bold;margin-bottom:6px;">3. СБОРНЫЙ ОТРЯД ВРАГОВ (ДО 6 В ОДНОЙ СХВАТКЕ)</div>
    <div style="display:flex;gap:5px;margin-bottom:6px;"><select id="sim-erank" style="flex:2;"></select><button class="btn btn-primary btn-sm" onclick="BSIM_UI.addEnemyToRoster()">+ Добавить врага</button></div>
    <div id="enemy-roster-list" class="chip-list"></div>
    <div style="margin-top:6px;"><label>Огневая поддержка / Сопровождение стаи</label><select id="sim-support"><option value="none">Без поддержки</option><option value="kord">🔫 Джип: Пулемёт «Корд» (10с • Элита и ниже)</option><option value="rockets">🚀 Грузовик: Ракетный комплекс (15с • Скреббер + стан 2х)</option><option value="fierce">🐾 Стая: Свора Бешеных Лютых (10с • мяу/шмяк)</option><option value="titan">👹 Стая: Альфа-Титан Улья (15с • стан 2х + плюх/косяк)</option></select></div>
    <button class="btn btn-ok" style="width:100%;padding:9px;font-size:12px;margin-top:6px;" onclick="BSIM_UI.enterBattle()">⚔️ НАЧАТЬ БОЙ</button>
  </div>
</div>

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
    <div style="display:flex;gap:6px;margin-bottom:8px;"><button id="btn-act-atk" class="btn btn-primary" style="flex:2;" onclick="BSIM_UI.actAttack()">🎲 Атака (2d6)</button><button id="btn-refill-mana" class="btn btn-mana" style="flex:1;" onclick="BSIM_UI.refillMana()">🔮 Мана 100%</button></div>
    <div id="battle-abilities" class="abilities-grid"></div>
    <div id="sim-feed" class="feed"></div>
  </div>
</div>

<div id="authors-footer" class="authors-footer">
  <div class="authors-portraits">
    <div class="author-card" title="Автор №1"><svg viewBox="0 0 360 440" xmlns="http://w3.org"><rect width="360" height="440" fill="#111613"/><path d="M70 440 C75 330, 285 330, 290 440 Z" fill="#121417" stroke="#2d3748" stroke-width="4"/><path d="M125 350 Q180 410 235 350" fill="none" stroke="#38bdf8" stroke-width="4"/><rect x="152" y="265" width="56" height="65" rx="16" fill="#e5b89b"/><ellipse cx="180" cy="195" rx="74" ry="92" fill="#f1c6ab"/><path d="M106 175 C106 95, 254 95, 254 175 C242 135, 118 135, 106 175 Z" fill="#d6b46c"/><rect x="116" y="172" width="54" height="32" rx="8" fill="#0f172a" stroke="#64748b" stroke-width="4"/><rect x="190" y="172" width="54" height="32" rx="8" fill="#0f172a" stroke="#64748b" stroke-width="4"/><path d="M158 244 Q180 256 202 244" fill="none" stroke="#8c5843" stroke-width="4" stroke-linecap="round"/></svg></div>
    <div class="author-card" title="Автор №2"><svg viewBox="0 0 360 440" xmlns="http://w3.org"><rect width="360" height="440" fill="#111613"/><path d="M68 440 C75 318, 285 318, 292 440 Z" fill="#f1f5f9" stroke="#94a3b8" stroke-width="4"/><ellipse cx="180" cy="195" rx="68" ry="86" fill="#f5d0ba"/><path d="M110 185 C108 102, 252 102, 250 185 C235 130, 125 130, 110 185 Z" fill="#5c3a21"/><circle cx="154" cy="190" r="6" fill="#3b2f2f"/><circle cx="206" cy="190" r="6" fill="#3b2f2f"/><path d="M164 238 Q173 232 180 237 Q187 232 196 238 Q180 250 164 238 Z" fill="#d97777"/></svg></div>
  </div>
  <div>Авторы проекта — семейство эльфов</div>
  <div style="font-size:10px;color:#b87474;">по мотивам произведений Артема Каменистого</div>
</div>

<script>
(function(global) {
  'use strict';
  function getEng() { return (global.parent && global.parent !== global && global.parent.STIKS) ? global.parent.STIKS : (global.STIKS || null); }
  function getEngAudio() { return (global.parent && global.parent !== global && global.parent.BSIM_AUDIO) ? global.parent.BSIM_AUDIO : null; }

  global._getEng = getEng;
  global._updateSlimBadge = function() {
    const el = document.getElementById('slim-core-badge');
    if (!el) return;
    if (global.parent && global.parent !== global && global.parent.STIKS) el.textContent = '⚡ SLIM v3.0 • МОСТ РЕЙДА (ЯДРО)';
    else if (global.STIKS) el.textContent = '⚡ SLIM v3.0 • ЯДРО ПОДКЛЮЧЕНО';
    else { el.textContent = '⚡ SLIM v3.0 • АВТОНОМНЫЙ РЕЖИМ'; el.style.borderColor = '#fbbf24'; el.style.color = '#fde68a'; }
  };

  global.BSIM_AUDIO = {
    ctx: null, bgmOn: false,
    updateBtnLabel() {
      const eng = getEngAudio(), btn = document.getElementById('btn-bgm');
      if (!btn) return;
      if (eng) { this.bgmOn = Boolean(eng.bgmOn); btn.textContent = '🎵 ' + ((eng.trackIdx || 0) + 1) + '/23: ' + (this.bgmOn ? 'ВКЛ' : 'ВЫКЛ'); }
      else btn.textContent = '🎵 ЗВУК: ' + (this.bgmOn ? 'ВКЛ' : 'ВЫКЛ');
    },
    toggleBgm() {
      const eng = getEngAudio();
      if (eng && typeof eng.toggleBgm === 'function') { eng.toggleBgm(); this.updateBtnLabel(); return; }
      this.bgmOn = !this.bgmOn; this.updateBtnLabel(); if (this.bgmOn) this.playSfx('dar');
    },
    nextTrack(announce) {
      const eng = getEngAudio();
      if (eng && typeof eng.nextTrack === 'function') {
        eng.nextTrack(false); this.updateBtnLabel();
        const tr = eng.TRACKS && eng.TRACKS.at(eng.trackIdx || 0);
        if (announce && tr && global.BSIM_UI) global.BSIM_UI.log('🎵 Трек: <b>' + tr.name + '</b>');
        return;
      }
      this.playSfx('card');
    },
    ensureCtx() {
      const eng = getEngAudio();
      if (eng && typeof eng.ensureCtx === 'function') return eng.ensureCtx();
      if (!this.ctx) { const AC = global.AudioContext || global.webkitAudioContext; if (AC) this.ctx = new AC(); }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },
    playSfx(kind) {
      const eng = getEngAudio();
      if (eng && typeof eng.playSfx === 'function') return eng.playSfx(kind);
      const c = this.ensureCtx(); if (!c) return;
      const now = c.currentTime, o = c.createOscillator(), g = c.createGain();
      o.type = kind === 'gun' ? 'sawtooth' : (kind === 'dar' ? 'triangle' : 'sine');
      o.frequency.setValueAtTime(kind === 'dar' ? 523 : 220, now);
      o.frequency.exponentialRampToValueAtTime(kind === 'dar' ? 784 : 65, now + 0.14);
      g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + 0.16);
    }
  };

  const EXP_HP = Array.of(12, 36, 85, 190, 440, 980, 1850, 3100, 6800, 15500);
  const BASE_DMG = Array.of(2, 5, 11, 22, 36, 63, 104, 166, 320, 499);
  const Z_NAMES = Array.of('Ползун','Медляк','Джампер','Бегун','Лотерейщик','Топтун','Кусач','Рубер','Элита','Суперэлита (Скреббер)');
  const Z_LVLS = Array.of([0,0],[1,4],[5,10],[11,20],[21,30],[31,36],[37,40],[41,49],[50,60],[61,70]);
  const Z_AGIS = Array.of(10, 15, 26, 52, 126, 241, 358, 596, 1468, 2563);
  const Z_SNDS = Array.of(['Царап!','bite'],['Цап!','bite'],['Вжик!','melee'],['Кусь!','bite'],['Бум!','gun'],['БА-БАХ!','gun'],['ХРУСТЬ!','bite'],['РАЗРЫВ!','bite'],['КРАШ!','gun'],['АННИГИЛЯЦИЯ!','crit']);

  global.BSIM_DATA = {
    MULT_MAP: {
      tatan:{str:3,agi:.5,spd:.5,end:2,int:1,spi:1}, kachok:{str:3,agi:1,spd:.5,end:3,int:.2,spi:1}, asiat:{str:1,agi:3,spd:1,end:1,int:.5,spi:.5},
      prof:{str:.5,agi:.5,spd:.5,end:.5,int:3,spi:2}, alkash:{str:1.5,agi:.5,spd:.5,end:2.5,int:.5,spi:1.5}, strip:{str:.5,agi:2.5,spd:2.5,end:1,int:1,spi:1},
      surgeon:{str:.5,agi:2,spd:1,end:1,int:2.5,spi:1}, nanny:{str:.5,agi:1,spd:1,end:1.5,int:1.5,spi:2.5}, cashier:{str:.5,agi:1.5,spd:1.5,end:1.5,int:1.5,spi:1.5},
      gigolo:{str:1,agi:2,spd:2,end:1,int:1.5,spi:2}, schoolgirl:{str:.5,agi:2,spd:2.5,end:.5,int:1.5,spi:1.5}, vet:{str:.5,agi:1.5,spd:1.5,end:1.5,int:2.5,spi:1.5},
      psih:{str:.8,agi:1.2,spd:1.2,end:1.2,int:2,spi:2.5}, infected:{str:2,agi:2,spd:2,end:2,int:.5,spi:1}, kvaz:{str:2.5,agi:2.5,spd:2.5,end:2.5,int:1.5,spi:1.5},
      legend_m:{str:2.5,agi:2.5,spd:2.5,end:2.5,int:2,spi:2}, legend_f:{str:2.5,agi:2.5,spd:2.5,end:2.5,int:2,spi:2}
    },
    ARCHETYPES: {
      surgeon:{name:'Хирург',sex:'m',img:'img/surgeon.jpg',ico:'🔪',skill:'Точный разрез',phrase:'Скальпель, зажим... готово!',stats:{str:8,agi:14,spd:9,end:9,int:14,spi:6}},
      asiat:{name:'Подозрительно знакомый азиат',sex:'m',img:'img/asiat.jpeg',ico:'🥋',skill:'Акробатический уход',phrase:'Йа сейчас кое-что учужу!',stats:{str:8,agi:18,spd:12,end:10,int:6,spi:6}},
      schoolgirl:{name:'Школьница',sex:'f',img:'img/scoolgerl.jpg',ico:'📢',skill:'Крик ультразвука',phrase:'АААААА! НЕ ПОДХОДИ!',stats:{str:6,agi:14,spd:15,end:7,int:10,spi:8}},
      nanny:{name:'Воспитательница',sex:'f',img:'img/vospit.jpg',ico:'☝️',skill:'Строгий выговор',phrase:'А НУ-КА ПРЕКРАТИЛИ БЕЗОБРАЗИЕ!',stats:{str:7,agi:10,spd:10,end:11,int:11,spi:11}},
      alkash:{name:'Алкаш',sex:'m',img:'img/alkash.jpg',ico:'🍾',skill:'Пьяный кулак',phrase:'ИК! СЕЙЧАС ПОКАЖУ МАСТЕР-КЛАСС!',stats:{str:10,agi:7,spd:8,end:16,int:5,spi:14}},
      cashier:{name:'Кассирша',sex:'f',img:'img/cashier.jpg',ico:'🧾',skill:'Галя, у нас отмена!',skillType:'trigger',phrase:'ГАЛЯ, У НАС ОТМЕНА!',stats:{str:8,agi:11,spd:11,end:11,int:10,spi:9}},
      gigolo:{name:'Жиголо',sex:'m',img:'img/gigalo.jpg',ico:'🌹',skill:'Обезоруживающий шарм',phrase:'Не стоит так нервничать, крошка!',stats:{str:9,agi:12,spd:12,end:9,int:9,spi:9}},
      tatan:{name:'Татань',sex:'f',img:'img/tatan.jpg',ico:'🫰',skill:'По щелчку в три пятнадцать',phrase:'ПО ЩЕЛЧКУ В ТРИ ПЯТНАДЦАТЬ! ВСЕМ СТОЯТЬ!',stats:{str:15,agi:6,spd:7,end:14,int:10,spi:8}},
      prof:{name:'Профессор',sex:'m',img:'img/prof.jpg',ico:'🪄',skill:'Магнификус мэджик',phrase:'LOOKS LIKE MAGNIFICUS MAGIC!',stats:{str:6,agi:8,spd:8,end:6,int:20,spi:12}},
      psih:{name:'Военный психолог',sex:'both',imgM:'img/Psihm.jpg',imgF:'img/Psihf.jpeg',ico:'🧠',skill:'Холодный анализ',phrase:'Психологический профиль цели вскрыт!',stats:{str:8,agi:10,spd:10,end:10,int:11,spi:11}},
      strip:{name:'Стриптизёрша',sex:'f',img:'img/strip.jpg',ico:'💃',skill:'Ослепляющий пируэт',phrase:'СМОТРИ СЮДА, КРАСАВЧИК!',stats:{str:7,agi:19,spd:16,end:8,int:5,spi:5}},
      vet:{name:'Ветеринар',sex:'f',img:'img/vetgirl.jpg',ico:'💉',skill:'Успокаивающий укол',phrase:'А НУ-КА ДАЙ ЛАПУ!',stats:{str:7,agi:11,spd:11,end:10,int:12,spi:9}},
      kachok:{name:'Качок',sex:'m',img:'img/kachok.jpeg',ico:'💪',skill:'Прямиком в ад',phrase:'ПРЯМИКОМ В АД! ННАХХ!!!',stats:{str:22,agi:9,spd:5,end:18,int:1,spi:5}},
      infected:{name:'Особый заражённый',sex:'m',img:'img/infected.jpg',ico:'☣️',skill:'Ярость Улья',phrase:'КРРРРОВЬ И ПЛОТЬ!',stats:{str:14,agi:14,spd:14,end:14,int:2,spi:2}},
      kvaz:{name:'Кваз (мутант Улья)',sex:'both',imgM:'img/Kvazm.jpg',imgF:'img/Kvazf.jpg',ico:'👹',skill:'Рёв Кваза',phrase:'РРРРААААГХ! РАЗОРВУ!',stats:{str:26,agi:22,spd:20,end:26,int:12,spi:14}},
      legend_m:{name:'👑 Легендарный Воин Улья',sex:'m',img:'img/LM_battle.png',ico:'⚡',skill:'Ужас Улья',phrase:'Вот он — реальный ужас Улья!',stats:{str:65,agi:60,spd:55,end:65,int:50,spi:55}},
      legend_f:{name:'👑 Легендарная Воительница Улья',sex:'f',img:'img/LG_battle.png',ico:'🔥',skill:'Ужас Улья',phrase:'Вот он — реальный ужас Улья!',stats:{str:58,agi:68,spd:62,end:58,int:55,spi:60}},
      stab_nickolay:{name:'👑 Владелец Стаба (Nickolay)',sex:'m',img:'img/Nickolay_1.png',ico:'🔨',skill:'Чугунный аргумент',phrase:'Ни шагу назад — Стаб за спиной!',stats:{str:18,agi:8,spd:6,end:16,int:6,spi:6}},
      stab_nataly:{name:'👑 Владелица Стаба (Nataly)',sex:'f',img:'img/Nataly_1.png',ico:'👁️',skill:'Взгляд Хозяйки Стаба',phrase:'Стоять! Куда собрался?!',stats:{str:5,agi:17,spd:8,end:7,int:16,spi:7}},
      stab_mary:{name:'👑 Наследница Стаба (Mary)',sex:'f',img:'img/Mary_1.png',ico:'⚡',skill:'Раньше, чем моргнёшь',phrase:'Даже ствол поднять не успеете!',stats:{str:5,agi:18,spd:18,end:7,int:7,spi:5}}
    },
    Z_RANKS: Z_NAMES.map((n, r) => ({ r, name: n, minLvl: Z_LVLS[r][0], maxLvl: Z_LVLS[r][1], hp: EXP_HP[r], agi: Z_AGIS[r], dmg: BASE_DMG[r], sound: Z_SNDS[r][0], sfx: Z_SNDS[r][1], img: 'img/Z_' + String(r + 1).padStart(2, '0') + '.png' })),

    WEAPONS: {
      none:{name:'Кулаки / Когти',cls:1,dmg:3,isGun:false,sound:'Дыщ!',sfx:'melee'}, melee_1:{name:'Нож [Р1]',cls:1,dmg:6,isGun:false,sound:'Вжик!',sfx:'melee'},
      melee_3:{name:'Мачете [Р3]',cls:3,dmg:21,isGun:false,sound:'Хрясь!',sfx:'melee'}, gun_1:{name:'Обрез 12к [Р1]',cls:1,dmg:8,isGun:true,sound:'Бах!',sfx:'gun'},
      gun_2:{name:'АК-74 [Р2]',cls:2,dmg:16,isGun:true,sound:'Тра-та-та!',sfx:'gun'}, gun_3:{name:'ВСС Винторез [Р3]',cls:3,dmg:32,isGun:true,sound:'Пшш-БАХ!',sfx:'gun'},
      gun_4:{name:'Гаусс-М1 [Р4]',cls:4,dmg:70,isGun:true,sound:'БУМ!!!',sfx:'gun'}
    },
    ARMOR_FLAT: { 0: 0, 1: 5, 2: 15, 3: 30, 4: 75 },
    FACTION_ROSTER: {
      mur_junior:    { label: '🤬 Младший Мур (Без Даров)',      faction: 'mur',    isSenior: false, rank: 4, lvl: 24, hp: 332, dmg: 45, img: 'img/Mur_1icon.jpg',    isHuman: true,  hasGun: true,  murDar: null,          atomitShield: null },
      mur_senior:    { label: '🤬 Старший Мур (Дары 1-2 ур.)',   faction: 'mur',    isSenior: true,  rank: 6, lvl: 38, hp: 486, dmg: 67, img: 'img/Mur_2icon.jpg',    isHuman: true,  hasGun: true,  murDar: 'fire_master', atomitShield: null },
      atomit_junior: { label: '☢️ Младший Атомит (ОЗ×2, Сил×2)', faction: 'atomit', isSenior: false, rank: 4, lvl: 25, hp: 462, dmg: 80, img: 'img/Atomit_1icon.jpg', isHuman: false, hasGun: false, murDar: null,          atomitShield: null },
      atomit_senior: { label: '☢️ Старший Атомит (Защит. Дары)', faction: 'atomit', isSenior: true,  rank: 6, lvl: 40, hp: 686, dmg: 119,img: 'img/Atomit_2icon.jpg', isHuman: false, hasGun: true,  murDar: null,          atomitShield: 'stone_skin' }
    },
    DARS: {
      stone_skin:  { name:'Каменная кожа',type:'passive',m1:0,m30:0,desc:'+1.0->+3.9 к рангу брони.',br:[['b1','Временная неуязвимость','active',50,10,'Игнор 1->7 ударов.'],['b2','Отрядный щит','active',60,10,'Щит отряду за ману.'],['b3','Колючая стена','active',50,10,'10% урона себе, возврат 200->350%.']]},
      healer:      { name:'Знахарь',type:'active',m1:40,m30:10,desc:'Лечит отряд на 25->100% ОЗ.',br:[['b1','Мастер усиления','active',100,10,'Карта: +1 ур. к Дару.'],['b2','Ветка поддержки','active',10,2,'Аура ±10->50% урона/защиты.'],['b3','Ветка любимчика','active',40,10,'Укрощает заражённого на 2->6 р.']]},
      clockstopper:{ name:'Клокстопер',type:'active',m1:100,m30:15,desc:'4->15 безответных ударов (кап 20).',br:[['b1','Ножи-ракеты','active',45,10,'Залп 2->8 ножей.'],['b2','Скачок без ОХ','active',40,10,'Карта: рывок 2->8 кл.'],['b3','Сумасшедшее уклонение','passive',0,0,'+20->80% уклонения.'],['b4','Избегание смерти','trigger',50,15,'Спасает с 10->40% ОЗ.']]},
      stealth:     { name:'Скрыт',type:'active',m1:50,m30:1,desc:'Карта: невидимость.',br:[['b1','Общий скрыт','active',50,10,'Карта: скрывает отряд.'],['b2','Призрак','active',50,10,'90% уклонения в бою.'],['b3','Бесплотность','active',50,10,'Карта: шаг сквозь стены.']]},
      fire_master: { name:'Мастер огня',type:'active',m1:50,m30:10,desc:'Огненный залп 300->500%.',br:[['b1','Огненный щит','active',50,5,'-50% урона, ответный ожог 150->250%.'],['b2','Стена огня','active',50,10,'Карта: огненная преграда.'],['b3','Друг огня','passive',0,0,'Поглощает огонь.']]},
      sonic:       { name:'Соник',type:'active',m1:100,m30:10,desc:'Оглушение 1..3 р. или волна.',br:[['b1','Купол тишины','passive',0,0,'Бесшумный бег.'],['b2','Эхолокатор','active',50,10,'Карта: пеленг лута.'],['b3','Инфразвук','active',60,10,'Сжигает ОХ + статус Вонь.']]},
      mentalist:   { name:'Менталист',type:'active',m1:100,m30:10,desc:'Подавляет волю на 1..3 р.',br:[['b1','Ментальный барьер','passive',0,0,'Анти-пси 50->100%.'],['b2','Активная глушилка','active',30,1,'Карта: подавление Даров.'],['b3','Бу!','active',60,10,'Панический побег или подчинение.']]},
      nymph:       { name:'Нимфа',type:'passive',m1:0,m30:0,desc:'Чары и лояльность.',br:[['b1','Подчинение','active',100,10,'Перевербовка половины врагов.'],['b2','Песнь сирены','active',50,5,'Карта: приманивание.'],['b3','Томный взгляд','active',50,10,'Стан половины и -50..75% меткости.']]},
      gigolo_gift: { name:'Жиголо (Дар)',type:'passive',m1:0,m30:0,desc:'Зеркало Нимфы.',br:[['b1','Соблазнение','active',100,10,'Перевербовка половины врагов.'],['b2','Зов хищника','active',50,5,'Карта: приманивание.'],['b3','Роковая ухмылка','active',50,10,'Стан половины и -50..75% меткости.']]},
      illusionist: { name:'Иллюзионист',type:'active',m1:100,m30:10,desc:'Веер 36 карт.',br:[['b1','Фокусник','passive',0,0,'Анти-пси + доп. лут.'],['b2','Распили меня полностью','active',100,10,'Удар лечит 10->25% ОЗ.'],['b3','Жонглёр','active',100,10,'Отражает 100% урона.']]},
      tank:        { name:'Танк',type:'trigger',m1:25,m30:5,desc:'Авто-блок ударов >=10% ОЗ за ману.',br:[['b1','Бывалый танкист','passive',0,0,'Анти-стан 50->100%.'],['b2','Грязь — это загар','active',0,0,'Карта: скрыт ползком.'],['b3','Танкам дорога не нужна','active',50,0,'Карта: пролом стен.']]},
      sense:       { name:'Сенс',type:'active',m1:50,m30:5,desc:'Карта: радар целей.',br:[['b1','Чувствительность','passive',0,0,'Анти-слепота.'],['b2','Знание сути','active',50,5,'Урон атаки ×1.5->×3.0.'],['b3','Знаток восприятия','active',50,10,'1->3 куклы-приманки.']]},
      ice_master:  { name:'Мастер льда',type:'active',m1:50,m30:10,desc:'Ледяной залп 220->400% + обморожение.',br:[['b1','Ледяной панцирь','active',50,5,'-50% урона, ответный холод 120->220%.'],['b2','Гололёд','active',50,10,'Карта: наледь.'],['b3','Хладнокровие','passive',0,0,'Анти-лёд 80->100%.']]},
      vaishnavism: { name:'Приступ вайшнавизма',type:'passive',m1:0,m30:0,desc:'Отказ от плоти, +Инт/Дух.',br:[['b1','Харе Кришна, чувак!','active',50,10,'Переводит врага на свою сторону.'],['b2','Человеческая суть','active',40,10,'Случайный Дар или ярость.'],['b3','Нечеловеческая предусмотрительность','active',10,1,'Анти-контроль 40->80%.']]},
      gigantism:   { name:'Гигантизм',type:'passive',m1:0,m30:0,desc:'Рост Силы/Вын ×2->×4.',br:[['b1','Танк (Гигант)','trigger',25,5,'Поглощает удар за ману.'],['b2','Голод гиганта','active',50,10,'Укус 150->300%, добивание лечит.'],['b3','Чудовищная регенерация','active',50,10,'+5->25% ОЗ/раунд.']]},
      hive_child:  { name:'Дитя Улья',type:'passive',m1:0,m30:0,desc:'Стая до 10 заражённых.',br:[['b1','Активная маскировка','active',40,10,'Уклонение + удар ×2.'],['b2','Родная среда','active',30,5,'Карта: скрыт в препятствиях.'],['b3','Аура ужаса','active',50,10,'Вводит врагов в транс.']]}
    },

    SHAME_AMULETS: {
      surgeon:{n:'🤡 Стетоскоп «Доктор Плюшева»',trig:'atk',log:'Хирург ставит диагноз «воспаление хитрости» — тварь в ступоре!'},
      asiat:{n:'👞 Клоунские ботинки 59-го размера',trig:'start',log:'Азиат крутит ботинки как нунчаки — мутанты ржут до колик!'},
      schoolgirl:{n:'🍼 Хомяк-повторюшка',trig:'hit',log:'Хомяк передразнивает рык мутанта — тварь в замешательстве!'},
      nanny:{n:'📣 Свисток физрука',trig:'start',log:'Воспитательница свистит: «А ну в угол!» — враги вжимают головы!'},
      alkash:{n:'🪣 Ведро «Король похмелья»',trig:'atk',log:'Гулкий звон по ведру пробуждает ярость берсерка!'},
      cashier:{n:'🏷️ Бейдж «Стажёр 5-й год»',trig:'hit',log:'Пустой взгляд кассирши вселяет в мутанта экзистенциальный ужас!'},
      gigolo:{n:'🩲 Леопардовые стринги «Аполлон»',trig:'start',log:'Жиголо распахивает плащ — враги замирают с отвисшими челюстями!'},
      tatan:{n:'👡 Тапок «Прощай, молодость»',trig:'hit',log:'«ТЫ МНЕ ЕГО ТОЛЬКО ПОРВИ!» — Татань впадает в ярость фурии!'},
      prof:{n:'🎓 Шапочка из фольги «Академик Улья»',trig:'atk',log:'Лекция о споровом распаде отправляет мозг твари в перезагрузку!'},
      psih:{n:'🧸 Мишка «Доктор Фрейд»',trig:'start',log:'«Расскажи, где тётя трогала?» — мутант в ужасе пятится!'},
      strip:{n:'🪠 Вантуз со стразами',trig:'atk',log:'Зажигательный пируэт вокруг вантуза заставляет врага забыть об атаке!'},
      vet:{n:'🐕 Воротник «Конус стыда»',trig:'hit',log:'Застряв конусом, ветеринар озверевает и бьёт в ответ!'},
      kachok:{n:'🦄 Гигантский «ЭТОТ САМЫЙ» на лоб',trig:'hit',log:'При замахе врага пружинит прямо ему в глаз — цель ослеплена!'},
      infected:{n:'🚽 Ободок от унитаза на шее',trig:'start',log:'Коронованный фаянсом мутант вызывает у врагов нервный тик!'},
      kvaz:{n:'🍾 Одеколон «Эликсир 1982»',trig:'atk',log:'Облако спирта и хвои выедает глаза — враг лупит вслепую!'},
      legend_m:{n:'🏋️ Эспандер Кегеля «Стальной хват»',trig:'start',log:'Лязг титана заставляет сильнейшего врага потерять боевой дух!'},
      legend_f:{n:'👑 Страпон «Власть матриарха»',trig:'start',log:'Грозный вид трофея старого мира подавляет волю лидера врагов!'},
      stab_nickolay:{n:'⛓️ Ошейник-стальная цепь',trig:'atk',chance:0.30,log:'Звенья цепи со звоном срываются в удар, оглушая врага!'},
      stab_nataly:{n:'📖 Книга Гарри Поттера',trig:'hit',chance:0.30,log:'Страницы вспыхивают синим светом — удар рассеивается в пустоту!'},
      stab_mary:{n:'📱 Сотовый телефон',trig:'start',chance:0.40,log:'Вспышка смартфона на максимум слепит противника!'}
    },
    darScale(lvl, v1, v30, cap) { const c = Math.max(1, Number(lvl) || 1); return c === 1 ? v1 : Number((v1 + (v30 - v1) * ((c - 1) / Math.max(1, (cap || 30) - 1))).toFixed(2)); },
    isMapOnlyDar(k, b) {
      const br = b || '';
      return (k === 'healer' && br === 'b1') || (k === 'clockstopper' && br === 'b2') || (k === 'stealth' && br !== 'b2') ||
        (k === 'fire_master' && br === 'b2') || (k === 'sonic' && br === 'b2') || (k === 'mentalist' && br === 'b2') ||
        ((k === 'nymph' || k === 'gigolo_gift') && br === 'b2') || (k === 'tank' && (br === 'b2' || br === 'b3')) ||
        (k === 'sense' && br === '') || (k === 'ice_master' && br === 'b2') || (k === 'hive_child' && br === 'b2');
    },
    getSceneBgSvg(loc) {
      if (loc === 'park') return '<rect width="400" height="240" fill="#0d1b14"/><circle cx="320" cy="40" r="20" fill="#274734"/><rect x="0" y="190" width="400" height="50" fill="#131915"/>';
      if (loc === 'ruins') return '<rect width="400" height="240" fill="#1b0e0e"/><polygon points="15,195 15,80 45,65 70,100 85,195" fill="#140d0d" stroke="#3b1d1d"/><rect x="0" y="190" width="400" height="50" fill="#120c0c"/>';
      return '<rect width="400" height="240" fill="#0e141d"/><rect x="15" y="60" width="55" height="135" fill="#151d29" stroke="#283445"/><rect x="340" y="53" width="48" height="142" fill="#18212e" stroke="#283445"/><rect x="0" y="190" width="400" height="50" fill="#111317"/>';
    },
    getRankFallbackSvg(rank, isPlayer) {
      const c = isPlayer ? '#4ade80' : '#ef4444', lbl = isPlayer ? 'Я' : ('Р' + (Number(rank) || 0));
      return '<svg xmlns="http://w3.org" viewBox="0 0 32 36"><rect width="32" height="36" fill="#120d0d"/><circle cx="16" cy="11" r="6" fill="none" stroke="' + c + '" stroke-width="2"/><text x="16" y="32" text-anchor="middle" fill="' + c + '" font-size="8" font-family="monospace">' + lbl + '</text></svg>';
    }
  };

  global.STIKS_COMBAT_CORE = {
    state: null,
    calcMana(m1, m30, lvl) {
      if (!m1 && !m30) return 0;
      const ratio = (Math.max(1, Math.min(30, lvl)) - 1) / 29;
      return Math.max(0, Math.round(m1 - (m1 - m30) * ratio));
    },
    calcMaxCharges(lvl) { const l = Math.max(1, Number(lvl) || 1); return l >= 30 ? 4 : (l >= 20 ? 3 : (l >= 10 ? 2 : 1)); },
    getPlayerRankByLvl(lvl) {
      const l = Math.max(0, Number(lvl) || 0), rows = global.BSIM_DATA.Z_RANKS || [];
      for (let i = 0; i < rows.length; i++) if (l >= rows[i].minLvl && l <= rows[i].maxLvl) return rows[i].r;
      return l > 60 ? 9 : 0;
    },
    getMult(wCls, eRank) {
      const rMap = { 1: 1, 2: 2, 3: 3, 4: 3.5, 5: 4 };
      const ew = rMap[Math.max(1, Math.min(5, Math.round(wCls || 1)))] || 1;
      const ee = Math.min(4, 1 + Math.floor((Number(eRank) || 0) / 2));
      const d = ew - ee;
      if (ew <= 1) return 1;
      if (d > 0) return Number((1.5 + d * 0.45).toFixed(2));
      return d === 0 ? Number((1.25 + (ew - 1) * 0.15).toFixed(2)) : Math.max(0.75, Number((1 + d * 0.15).toFixed(2)));
    },
    grantCombatXp(statKey, baseDelta) {
      const st = this.state, p = st && st.player;
      if (!p || !statKey || !baseDelta) return 0;
      const mMap = (global.BSIM_DATA.MULT_MAP && global.BSIM_DATA.MULT_MAP[p.archKey]) || {};
      let m = Number(mMap[statKey]) || 1;
      if (p.archKey === 'kachok' && p.lvl >= 15 && (statKey === 'str' || statKey === 'end')) m = 4;
      const delta = Math.round(baseDelta * m * 100) / 100;
      if (delta <= 0) return 0;
      p.stats[statKey] = Math.round(((Number(p.stats[statKey]) || 10) + delta) * 100) / 100;
      p.xpGained[statKey] = Math.round(((Number(p.xpGained[statKey]) || 0) + delta) * 100) / 100;
      if (st.mode === 'game') {
        const oldM = p.maxHp, calcM = Math.max(42, Math.round((14 + p.stats.end * 1.35) * 3.5));
        p.maxHp = Math.max(oldM, calcM); if (p.maxHp > oldM) p.hp += (p.maxHp - oldM);
        p.maxMana = Math.max(p.maxMana, 10 + Math.floor(p.stats.spi) * 2);
      }
      return delta;
    },
    buildUnit(h, idx, mode) {
      const D = global.BSIM_DATA, archKey = h.archKey || h.arch || 'kachok', arch = D.ARCHETYPES[archKey] || D.ARCHETYPES.kachok;
      const lvl = Math.max(0, Number(h.lvl) || 0), pRank = this.getPlayerRankByLvl(lvl);
      const weap = h.weap || D.WEAPONS[h.weapKey] || D.WEAPONS.gun_2;
      let img = h.img || arch.img || 'img/kachok.jpeg';
      if (archKey === 'psih' || archKey === 'kvaz') img = (h.sex === 'f') ? arch.imgF : arch.imgM;
      const baseSt = Object.assign({ str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 }, arch.stats || {});
      const multSt = (D.MULT_MAP && D.MULT_MAP[archKey]) || {}, stats = {};
      ['str','agi','spd','end','int','spi'].forEach(k => { stats[k] = h.stats ? h.stats[k] : Math.round((baseSt[k] + lvl * 1.6 * (Number(multSt[k]) || 1)) * 10) / 10; });
      const isKvaz = archKey === 'kvaz';
      const realHp = h.maxHp || Math.max(42, Math.round((14 + stats.end * 1.35) * 3.5 * (isKvaz ? 1.5 : 1)));
      const realMana = h.maxMana || Math.max(25, 10 + Math.floor(stats.spi) * 2);
      let stoneBonus = 0;
      const learned = (h.learned || []).map(it => {
        const dar = D.DARS[it.darKey], br = (dar && it.branchId) ? (dar.br || []).find(b => b[0] === it.branchId) : null;
        const tp = br ? br[2] : (dar ? dar.type : 'active');
        if (it.darKey === 'stone_skin' && !it.branchId) stoneBonus += Math.round((1 + (it.lvl - 1) * 0.1) * 5);
        const maxC = tp === 'passive' ? 0 : this.calcMaxCharges(it.lvl);
        return Object.assign({}, it, { charges: it.charges !== undefined ? it.charges : maxC, maxCharges: maxC, usedRound: false });
      });
      return {
        uid: h.uid || ('ally_' + idx), domId: idx === 0 ? 'u-player' : ('u-ally-' + idx), name: h.name || arch.name, archKey,
        ico: h.ico || arch.ico || '✨', lvl, rank: pRank, img, hp: mode === 'sandbox' ? 1000000 : (h.hp || realHp),
        maxHp: mode === 'sandbox' ? 1000000 : realHp, mana: mode === 'sandbox' ? Math.max(120, realMana) : (h.mana !== undefined ? h.mana : realMana),
        maxMana: mode === 'sandbox' ? Math.max(120, realMana) : realMana, stats, xpGained: { str:0,agi:0,spd:0,end:0,int:0,spi:0 },
        weap, altWeap: h.altWeap || null, armCls: Number(h.armCls) || 0, armFlat: (h.armFlat !== undefined ? h.armFlat : (D.ARMOR_FLAT[h.armCls] || 0)) + stoneBonus,
        skill: h.skill || arch.skill, skillType: h.skillType || arch.skillType || 'active', skillUsed: false, hasTalisman: Boolean(h.hasTalisman),
        phrase: h.phrase || arch.phrase, learned, buff: 1, shieldHits: 0
      };
    },

    start(cfg) {
      const D = global.BSIM_DATA, mode = cfg.mode === 'game' ? 'game' : 'sandbox';
      const alliesRaw = Array.isArray(cfg.allies) && cfg.allies.length ? cfg.allies : Array.of(cfg);
      const allies = alliesRaw.slice(0, 5).map((a, i) => this.buildUnit(a, i, mode));
      const lead = allies[0], hasGun = allies.some(a => a.weap && a.weap.isGun);
      const bestRank = allies.reduce((m, a) => (a.weap && a.weap.isGun) ? Math.max(m, a.rank) : m, lead.rank);
      const rList = (cfg.enemyRanks && cfg.enemyRanks.length) ? cfg.enemyRanks : Array.of(1, 3, 5);
      const enemies = rList.map((rKey, idx) => {
        const fTpl = D.FACTION_ROSTER && D.FACTION_ROSTER[rKey];
        if (fTpl) {
          const eDist = hasGun ? Math.max(0, 2 + (bestRank - fTpl.rank)) : 0;
          const eHp = mode === 'sandbox' ? 1000000 : fTpl.hp;
          return { id: 'en_' + idx, name: fTpl.label.replace(/\s*\([^)]+\)/, '') + (rList.length > 1 ? ' #' + (idx + 1) : ''), faction: fTpl.faction, isSenior: fTpl.isSenior, rank: fTpl.rank, lvl: fTpl.lvl, dist: eDist, maxDist: Math.max(1, eDist), hp: eHp, maxHp: eHp, agi: 40, dmg: fTpl.dmg, sound: 'Огонь!', sfx: 'gun', img: fTpl.img, isHuman: fTpl.isHuman, hasGun: fTpl.hasGun, murDar: fTpl.murDar, atomitShield: fTpl.atomitShield, stun: 0, debuff: 0, dead: false };
        }
        const z = D.Z_RANKS.find(x => x.r === Number(rKey)) || D.Z_RANKS[0];
        const eDist = hasGun ? Math.max(0, 2 + (bestRank - z.r)) : 0;
        const eHp = mode === 'sandbox' ? 1000000 : z.hp;
        return { id: 'en_' + idx, name: z.name + (rList.length > 1 ? ' #' + (idx + 1) : ''), rank: z.r, lvl: z.minLvl, dist: eDist, maxDist: Math.max(1, eDist), hp: eHp, maxHp: eHp, agi: z.agi, dmg: z.dmg, sound: z.sound, sfx: z.sfx, img: z.img, stun: 0, debuff: 0, dead: false };
      });
      this.state = { mode, isRaidBridge: Boolean(cfg.isRaidBridge), zId: cfg.zId || '', loc: cfg.loc || 'city', round: 1, busy: false, finished: false, activeId: lead.domId, allies, allyIdx: 0, player: lead, enemies, supportCfg: cfg.supportCfg || null, supportUsed: false, supportQueued: false };
      return this.state;
    },
    startFromBridgePayload(p) {
      const alliesRaw = (Array.isArray(p.allies) && p.allies.length) ? p.allies : Array.of(p.player);
      const st = this.start({ mode: 'game', isRaidBridge: true, zId: p.zId, loc: p.loc, allies: alliesRaw, enemyRanks: (p.enemies || []).map(e => e.rank || 0) });
      (p.enemies || []).forEach((src, i) => {
        const en = st.enemies[i]; if (!en) return;
        Object.assign(en, { name: src.name || en.name, rank: Number(src.rank) || 0, lvl: Number(src.lvl) || 0, hp: Number(src.hp) || en.hp, maxHp: Number(src.maxHp) || Number(src.hp) || en.maxHp, dmg: Number(src.dmg) || en.dmg, agi: Number(src.agi) || en.agi, isHuman: Boolean(src.isHuman), isScrubber: Boolean(src.isScrubber), faction: src.faction || null, isSenior: Boolean(src.isSenior), img: src.img || en.img, hasGun: Boolean(src.hasGun), murDar: src.murDar || null, atomitShield: src.atomitShield || null, pvpPlayerUid: src.pvpPlayerUid || null });
      });
      return st;
    }
  };

  global.BSIM_UI = {
    learned: Array.of({ darKey: 'sonic', branchId: '', lvl: 15 }, { darKey: 'tank', branchId: '', lvl: 15 }),
    enemyRanks: Array.of(1, 3, 5), extraAllies: [], battlesCount: 0,
    wait(ms) { return new Promise(r => setTimeout(r, ms)); },
    init() {
      const D = global.BSIM_DATA, aSel = document.getElementById('sim-arch'), eSel = document.getElementById('sim-erank'), dSel = document.getElementById('sim-dar');
      if (aSel) { aSel.innerHTML = Object.keys(D.ARCHETYPES).map(k => '<option value="' + k + '">' + D.ARCHETYPES[k].name + '</option>').join(''); aSel.value = 'kachok'; }
      if (eSel) {
        eSel.innerHTML = D.Z_RANKS.map(z => '<option value="' + z.r + '">Р.' + z.r + ' ' + z.name + '</option>').join('') +
          Object.keys(D.FACTION_ROSTER).map(k => '<option value="' + k + '">' + D.FACTION_ROSTER[k].label + '</option>').join('');
        eSel.value = '5';
      }
      if (dSel) { dSel.innerHTML = Object.keys(D.DARS).map(k => '<option value="' + k + '">' + D.DARS[k].name + '</option>').join(''); dSel.value = 'sonic'; }
      this.syncSexByArch(); this.syncBranches(); this.renderSetupLists(); this.renderExtraAlliesList();
    },
    syncSexByArch() {
      const a = global.BSIM_DATA.ARCHETYPES[(document.getElementById('sim-arch') || {}).value], s = document.getElementById('sim-sex');
      if (!s || !a) return;
      if (a.sex === 'f' || a.sex === 'm') { s.value = a.sex; s.disabled = true; } else s.disabled = false;
    },
    syncBranches() {
      const dKey = (document.getElementById('sim-dar') || {}).value, dar = global.BSIM_DATA.DARS[dKey], bSel = document.getElementById('sim-branch');
      if (!bSel || !dar) return;
      bSel.innerHTML = '<option value="">[База] ' + dar.name + '</option>' + (dar.br || []).map(b => '<option value="' + b[0] + '">[Ветка] ' + b[1] + '</option>').join('');
      const br = (dar.br || []).find(b => b[0] === bSel.value), box = document.getElementById('bsim-dar-desc-preview');
      if (box) box.innerHTML = '<b style="color:#fde047;">📖 ' + (br ? dar.name + ' → ' + br[1] : dar.name) + ':</b> ' + (br ? br[5] : dar.desc);
    },

    async tryFireAmulet(phase) {
      const st = global.STIKS_COMBAT_CORE.state, D = global.BSIM_DATA;
      if (!st || st.finished || !st.player) return;
      const p = st.player, am = D.SHAME_AMULETS && D.SHAME_AMULETS[p.archKey];
      if (!am || am.trig !== phase || (st.isRaidBridge && !p.hasTalisman) || Math.random() >= (am.chance || 0.25)) return;
      const alive = st.enemies.filter(e => !e.dead); if (!alive.length) return;
      if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('shout');
      this.showSkillBanner('🧿', am.n, am.log); this.log('🧿 <b>[' + am.n + ']</b>: ' + am.log);
      if (p.archKey === 'alkash' || p.archKey === 'tatan' || p.archKey === 'vet') { p.buff = Math.max(p.buff, 1.45); this.popBack(p.domId, true, '🔥 ЯРОСТЬ (+УРОН)', 'float-skill'); }
      else if (p.archKey === 'stab_nataly') { p.shieldHits++; this.popBack(p.domId, true, '📖 УКЛОНЕНИЕ!', 'float-skill'); }
      else { alive.stun = Math.max(alive.stun || 0, 1); alive.debuff = Math.max(alive.debuff || 0, 2); this.popBack('u-' + alive.id, false, '💫 ОШЕЛОМЛЁН!', 'float-crit'); }
      this.renderBattle(); await this.wait(2200);
    },
    async actAttack() {
      const st = global.STIKS_COMBAT_CORE.state, CORE = global.STIKS_COMBAT_CORE;
      if (!st || st.busy || st.finished) return;
      st.busy = true; st.activeId = st.player.domId; this.renderBattle();
      await this.tryFireAmulet('atk');
      const p = st.player; let reroll = true, combo = 0;
      while (reroll && combo < 5) {
        reroll = false; combo++;
        const alive = st.enemies.filter(e => !e.dead).sort((a, b) => a.dist - b.dist);
        const pool = p.weap.isGun ? alive : (alive.filter(e => e.dist <= 0).length ? alive.filter(e => e.dist <= 0) : alive.slice(0, 1));
        if (!pool.length) break;
        const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
        if (d1 === d2) CORE.grantCombatXp('spi', 1);
        if (d1 === 6 && d2 === 6) { global.BSIM_AUDIO.playSfx('bite'); this.popBack(p.domId, true, '🎲 [6-6] ОСЕЧКА!', 'float-crit'); this.log('💀 <b>[6-6] КРИТ НЕУДАЧИ</b>: осечка!'); await this.wait(1100); break; }
        const targets = pool.slice(0, Math.min(d1, pool.length));
        this.log('🎲 <b>' + p.name + '</b> [' + d1 + '-' + d2 + ']' + (d1 === d2 ? ' <b>[ДУБЛЬ → ПЕРЕБРОС!]</b>' : ''));
        for (let t = 0; t < targets.length; t++) {
          const trg = targets[t]; if (trg.dead) continue;
          const mult = CORE.getMult(p.weap.cls, trg.rank), resMult = (!trg.isHuman && trg.rank > 0) ? Math.max(0.60, 1 - trg.rank * 0.04) : 1;
          const base = p.weap.dmg + d2 + Math.round(p.weap.isGun ? p.stats.agi * 0.25 : p.stats.str * 0.35);
          const dmg = Math.max(1, Math.round(base * mult * p.buff * (d1 === 1 && d2 === 1 ? 2 : 1) * resMult));
          if (st.mode === 'game') { trg.hp = Math.max(0, trg.hp - dmg); if (trg.hp <= 0) trg.dead = true; } else trg.hp = Math.max(1, trg.hp - dmg);
          CORE.grantCombatXp(p.weap.isGun ? 'agi' : 'str', 1);
          global.BSIM_AUDIO.playSfx(d1 === 1 && d2 === 1 ? 'crit' : p.weap.sfx);
          this.popBack('u-' + trg.id, false, '-' + dmg + (trg.dead ? ' 💀' : ''), 'float-dmg');
          this.log('↳ <b>' + trg.name + '</b>: <b>-' + dmg + '</b> (ОЗ: ' + trg.hp + ')');
          this.renderBattle(); if (this.checkBattleEnd()) return;
        }
        await this.wait(1000); if (d1 === d2) reroll = true;
      }
      p.buff = 1;
      let nextIdx = -1;
      for (let i = st.allyIdx + 1; i < st.allies.length; i++) if (st.allies[i] && st.allies[i].hp > 0) { nextIdx = i; break; }
      if (nextIdx !== -1) { st.allyIdx = nextIdx; st.player = st.allies[nextIdx]; st.activeId = st.player.domId; st.busy = false; this.log('👉 Ход союзника: <b>' + st.player.name + '</b>'); this.renderBattle(); return; }
      await this.runEnemiesTurn();
    },
    actSkill() {
      const st = global.STIKS_COMBAT_CORE.state, p = st && st.player;
      if (!p || st.busy || st.finished || p.skillUsed) return;
      const alive = st.enemies.filter(e => !e.dead); if (!alive.length) return;
      p.skillUsed = true; global.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);
      global.BSIM_AUDIO.playSfx('shout'); this.showSkillBanner(p.ico, p.skill, p.phrase);
      const E = global._getEng && global._getEng();
      if (E && E.ARCH_SKILLS && typeof E.ARCH_SKILLS[p.archKey] === 'function') {
        E.ARCH_SKILLS[p.archKey]({ p, st, alive, log: this.log.bind(this), popEnemy: (en, t) => this.popBack('u-' + en.id, false, t, 'float-crit'), popPlayer: (t) => this.popBack(p.domId, true, t, 'float-skill') });
      } else {
        const trg = alive, dmg = Math.round((p.weap.dmg * 1.2 + p.stats.spi * 0.8) * p.buff);
        if (st.mode === 'game') { trg.hp = Math.max(0, trg.hp - dmg); if (trg.hp <= 0) trg.dead = true; } else trg.hp = Math.max(1, trg.hp - dmg);
        if (!trg.dead) { if (trg.rank > p.rank) trg.debuff = Math.max(trg.debuff, 2); else trg.stun = Math.max(trg.stun, 1); }
        this.popBack('u-' + trg.id, false, '-' + dmg + (trg.dead ? ' 💀' : ' 💫'), 'float-crit');
        this.log('🗣️ <b>[' + p.skill + ']</b>: <b>' + trg.name + '</b> (-' + dmg + ')');
      }
      this.renderBattle(); this.checkBattleEnd();
    },

    async callSupport() {
      const st = global.STIKS_COMBAT_CORE.state; if (!st || st.busy || !st.supportCfg || st.supportUsed) return;
      st.supportUsed = true; st.busy = true;
      const alive = st.enemies.filter(e => !e.dead && e.rank <= st.supportCfg.maxRank);
      if (alive.length) {
        if (Math.random() < 0.5) { const t = alive.sort((a, b) => b.rank - a.rank)[0]; t.hp = st.mode === 'game' ? 0 : 1; if (st.mode === 'game') t.dead = true; this.popBack('u-' + t.id, false, '💥 УНИЧТОЖЕН!', 'float-crit'); }
        else alive.forEach(e => { e.hp = Math.max(1, Math.round(e.hp * 0.7)); this.popBack('u-' + e.id, false, '💥 -30%', 'float-dmg'); });
      }
      if (st.supportCfg.stun > 0) st.enemies.filter(e => !e.dead).forEach(e => { e.stun = Math.max(e.stun, st.supportCfg.stun); });
      this.log('📡 <b>[' + st.supportCfg.name + ']</b> накрыл врагов!'); this.renderBattle();
      if (!this.checkBattleEnd()) await this.runEnemiesTurn();
    },
    async runEnemiesTurn() {
      const st = global.STIKS_COMBAT_CORE.state, CORE = global.STIKS_COMBAT_CORE;
      for (let i = 0; i < st.enemies.length; i++) {
        const en = st.enemies[i]; if (en.dead) continue;
        st.activeId = 'u-' + en.id; this.renderBattle();
        if (en.charmedAlly) {
          const foe = st.enemies.find(e => !e.dead && !e.charmedAlly && e.id !== en.id);
          if (foe) { const d = Math.max(2, en.dmg); if (st.mode === 'game') { foe.hp = Math.max(0, foe.hp - d); if (foe.hp <= 0) foe.dead = true; } else foe.hp = Math.max(1, foe.hp - d); this.popBack('u-' + foe.id, false, '💋 -' + d, 'float-crit'); this.log('💋 Подчинённый <b>' + en.name + '</b> бьёт <b>' + foe.name + '</b> (-' + d + ')!'); this.renderBattle(); if (this.checkBattleEnd()) return; await this.wait(800); }
          continue;
        }
        if (en.stun > 0) { en.stun--; this.popBack('u-' + en.id, false, '💫 СТАН', 'float-skill'); await this.wait(700); continue; }
        if (en.dist > 0) { en.dist--; this.popBack('u-' + en.id, false, '🏃 ' + en.dist + 'х', 'float-sfx'); await this.wait(700); continue; }
        if (en.faction === 'mur') {
          const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
          if ((d1 === 1 && d2 === 1) || (d1 === 6 && d2 === 6)) { en.hp = Math.max(0, en.hp - Math.round(en.dmg * 0.8)); if (en.hp <= 0) en.dead = true; this.popBack('u-' + en.id, false, '💥 ПО СВОИМ!', 'float-crit'); this.log('🤬 Мур подорвался на кривом патроне!'); await this.wait(800); continue; }
          if (d1 === d2 || Math.random() < 0.30) { this.popBack('u-' + en.id, false, '🪫 КЛИН/ПРОМАХ', 'float-sfx'); await this.wait(700); continue; }
        }
        if (en.faction === 'atomit') {
          if (en.hasGun && Math.random() < 0.66) { const v = st.enemies.find(x => !x.dead) || en; v.hp = Math.max(0, v.hp - Math.round(en.dmg * 0.7)); if (v.hp <= 0) v.dead = true; this.popBack('u-' + v.id, false, '☢️ ПО СВОИМ!', 'float-crit'); this.log('☢️ Атомит палит по своим!'); await this.wait(800); continue; }
          if (Math.random() < 0.40) { this.popBack('u-' + en.id, false, '🥴 ПРОМАХ', 'float-sfx'); await this.wait(700); continue; }
        }
        const aliveAllies = st.allies.filter(a => a.hp > 0);
        const trgP = aliveAllies[Math.floor(Math.random() * aliveAllies.length)] || st.player;
        const raw = Math.max(1, Math.round(en.dmg * (en.debuff > 0 ? 0.75 : 1)) - trgP.armFlat);
        if (en.debuff > 0) en.debuff--;
        if (trgP.decoys && trgP.decoys.rounds > 0 && Math.random() < 0.5) { this.popBack(trgP.domId, true, '🎎 КУКЛА!', 'float-skill'); }
        else if (trgP.ghostMode && trgP.ghostMode.active && Math.random() < 0.9) { this.popBack(trgP.domId, true, '👻 ПРИЗРАК!', 'float-skill'); }
        else if (trgP.shieldHits > 0) { trgP.shieldHits--; this.popBack(trgP.domId, true, '🛡 БЛОК!', 'float-skill'); }
        else if (trgP.jugglerTrap && trgP.jugglerTrap.rounds > 0) { en.hp = Math.max(0, en.hp - raw); if (en.hp <= 0) en.dead = true; this.popBack('u-' + en.id, false, '🤹 -' + raw, 'float-crit'); }
        else if (trgP.sawBox && trgP.sawBox.rounds > 0) { const hl = Math.max(4, Math.round(trgP.maxHp * trgP.sawBox.healPct)); trgP.hp = Math.min(trgP.maxHp, trgP.hp + hl); this.popBack(trgP.domId, true, '🪚 +' + hl, 'float-skill'); }
        else {
          let finalDmg = raw;
          if (trgP.thornsWall && trgP.thornsWall.hitsLeft > 0) { trgP.thornsWall.hitsLeft--; finalDmg = Math.max(1, Math.round(raw * 0.1)); en.hp = Math.max(0, en.hp - Math.round(raw * trgP.thornsWall.mult)); if (en.hp <= 0) en.dead = true; this.popBack('u-' + en.id, false, '🌵 ШИПЫ', 'float-crit'); }
          else if (trgP.fireShield && trgP.fireShield.active) { finalDmg = Math.max(1, Math.round(raw * 0.5)); en.hp = Math.max(0, en.hp - Math.round(raw * trgP.fireShield.retMult)); if (en.hp <= 0) en.dead = true; this.popBack('u-' + en.id, false, '🔥 ОЖОГ', 'float-crit'); }
          else if (trgP.iceShell && trgP.iceShell.active) { finalDmg = Math.max(1, Math.round(raw * 0.5)); en.hp = Math.max(0, en.hp - Math.round(raw * trgP.iceShell.retMult)); if (en.hp <= 0) en.dead = true; this.popBack('u-' + en.id, false, '❄️ ХОЛОД', 'float-crit'); }
          else if (trgP.supportAura && trgP.supportAura.active) finalDmg = Math.max(1, Math.round(raw * (1 - trgP.supportAura.pct)));
          if (st.mode === 'game') trgP.hp = Math.max(0, trgP.hp - finalDmg); else trgP.hp = Math.max(1, trgP.hp - finalDmg);
          CORE.grantCombatXp('end', 1);
          this.popBack(trgP.domId, true, '-' + finalDmg, 'float-dmg');
          this.log(en.sound + ' <b>' + en.name + '</b> → <b>' + trgP.name + '</b>: <b>-' + finalDmg + '</b>');
        }
        this.renderBattle(); if (this.checkBattleEnd()) return; await this.wait(900);
      }
      st.allies.forEach(a => {
        a.learned.forEach(x => { x.usedRound = false; });
        if (a.giantRegen && a.giantRegen.rounds > 0) { a.giantRegen.rounds--; a.hp = Math.min(a.maxHp, a.hp + Math.max(3, Math.round(a.maxHp * a.giantRegen.pct))); }
        if (a.sawBox && a.sawBox.rounds > 0) a.sawBox.rounds--;
        if (a.jugglerTrap && a.jugglerTrap.rounds > 0) a.jugglerTrap.rounds--;
        if (a.decoys && a.decoys.rounds > 0) a.decoys.rounds--;
      });
      const firstA = st.allies.findIndex(a => a.hp > 0);
      if (firstA !== -1) { st.allyIdx = firstA; st.player = st.allies[firstA]; st.activeId = st.player.domId; }
      st.busy = false; st.round++; this.renderBattle();
      await this.tryFireAmulet('hit'); await this.tryFireAmulet('start');
    },
    finishRaidBridge() {
      const st = global.STIKS_COMBAT_CORE.state; if (!st) return;
      const res = { done: true, zId: st.zId, victory: Boolean(st.subjugatedSurvivor) || st.enemies.every(e => e.dead), subjugatedSurvivor: st.subjugatedSurvivor || null, allies: st.allies.map(a => ({ uid: a.uid, hp: Math.max(0, Math.round(a.hp)), mana: Math.max(0, Math.round(a.mana)), stats: a.stats, xpGained: a.xpGained })), enemies: st.enemies.filter(e => e.dead).map(e => ({ name: e.name, rank: e.rank, lvl: e.lvl, dead: true, isHuman: Boolean(e.isHuman), isScrubber: Boolean(e.isScrubber), faction: e.faction || null, isSenior: Boolean(e.isSenior) })) };
      try { localStorage.setItem('stiks_bsim_raid_bridge_v1_res', JSON.stringify(res)); } catch (e) {}
      if (global.parent && global.parent !== global) try { global.parent.postMessage({ type: 'STIKS_BSIM_DONE', payload: res }, '*'); } catch (e) {}
    }
  };

  function boot() {
    global.BSIM_UI.init();
    if (typeof global._updateSlimBadge === 'function') global._updateSlimBadge();
    if (global.BSIM_AUDIO) global.BSIM_AUDIO.updateBtnLabel();
    if (String((global.location && global.location.search) || '').indexOf('raid=1') !== -1) {
      let raw = null; try { raw = JSON.parse(localStorage.getItem('stiks_bsim_raid_bridge_v1_req') || 'null'); } catch (e) {}
      if (raw) {
        global.STIKS_COMBAT_CORE.startFromBridgePayload(raw);
        document.getElementById('screen-setup').classList.add('hidden');
        document.getElementById('screen-battle').classList.remove('hidden');
        document.getElementById('btn-mode-toggle').classList.add('hidden');
        document.getElementById('btn-refill-mana').classList.add('hidden');
        document.getElementById('stage-bg-svg').innerHTML = global.BSIM_DATA.getSceneBgSvg(raw.loc || 'city');
        global.BSIM_UI.renderBattle();
        global.BSIM_UI.log('⚡ <b>BSIM SLIM v3.0 • МОСТ РЕЙДА</b> активирован!');
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(typeof window !== 'undefined' ? window : globalThis);
</script>
</body>
</html>

<script>
(function(global) {
  'use strict';
  const D = global.BSIM_DATA, CORE = global.STIKS_COMBAT_CORE, UI = global.BSIM_UI;
  if (!D || !CORE || !UI) return;

  if (!Array.isArray(UI.enemyRanks) || !UI.enemyRanks.length) UI.enemyRanks = Array.of(1, 3, 5);
  UI.renderSetupLists();

  const origStart = CORE.start.bind(CORE);
  CORE.start = function(cfg) {
    if (!cfg.enemyRanks || !cfg.enemyRanks.length) cfg.enemyRanks = Array.of(1, 3, 5);
    return origStart(cfg);
  };

  UI.actLearned = async function(idx) {
    const st = CORE.state, p = st && st.player, it = p && p.learned[idx];
    if (!it || st.busy || st.finished || it.usedRound) return;
    const dar = D.DARS[it.darKey]; if (!dar) return;
    const br = it.branchId ? (dar.br || []).find(b => b[0] === it.branchId) : null;
    const title = br ? br[1] : dar.name;
    if (D.isMapOnlyDar(it.darKey, it.branchId)) { this.popBack(p.domId, true, '🗺️ Дар карты!', 'float-skill'); this.log('🗺️ <b>[' + title + ']</b> применяется только на карте.'); return; }
    if (it.maxCharges > 0 && it.charges <= 0) { this.popBack(p.domId, true, '❌ Заряды 0', 'float-crit'); return; }
    const pct = CORE.calcMana(br ? br[3] : dar.m1, br ? br[4] : dar.m30, it.lvl);
    const cost = Number(it.manaAnchor) > 0 ? Number(it.manaAnchor) : Math.floor(p.maxMana * (pct / 100));
    if (p.mana < cost) { this.popBack(p.domId, true, '❌ Мало маны!', 'float-crit'); return; }
    st.busy = true; st.activeId = p.domId; p.mana -= cost; it.usedRound = true;
    if (it.maxCharges > 0) it.charges--;
    CORE.grantCombatXp('spi', 1);
    if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('dar');
    this.showSkillBanner('🧬', title + ' (Ур.' + it.lvl + ')', 'Активация Дара Улья!');
    this.renderBattle();
    const alive = st.enemies.filter(e => !e.dead), intMult = 1 + Math.floor((p.stats.int || 10) / 20) * 0.01;
    const isLeg = Boolean(it.isLegendaryDar || Number(it.lvl) > 30), beforeHps = st.enemies.map(e => e.hp);
    const deal = (en, raw, txt) => {
      const d = Math.max(1, Math.round(raw));
      if (st.mode === 'game') { en.hp = Math.max(0, en.hp - d); if (en.hp <= 0) en.dead = true; } else en.hp = Math.max(1, en.hp - d);
      if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), 'float-crit');
    };
    const k = it.darKey, b = it.branchId || '';
    if (k === 'stone_skin' && b === 'b1') { const h = Math.round(D.darScale(it.lvl, 1, 7)); p.shieldHits += h; this.popBack(p.domId, true, '🛡 +' + h + ' уд.', 'float-skill'); }
    else if (k === 'stone_skin' && b === 'b3') { const m = D.darScale(it.lvl, 2.0, 3.5); p.thornsWall = { mult: m, hitsLeft: 3 }; this.popBack(p.domId, true, '🌵 Шипы ' + Math.round(m * 100) + '%', 'float-skill'); }
    else if (k === 'healer' && b === 'b2') { const pctA = D.darScale(it.lvl, 0.1, 0.5); p.supportAura = { active: !(p.supportAura && p.supportAura.active), pct: pctA, tickMana: Math.max(1, cost) }; this.popBack(p.domId, true, '💚 Аура', 'float-skill'); }
    else if (k === 'healer' && b === 'b3') { const t = alive[0]; if (t) { t.stun = Math.max(t.stun, Math.round(D.darScale(it.lvl, 2, 6))); this.popBack('u-' + t.id, false, '🐾 Укрощён', 'float-skill'); } }
    else if (k === 'healer') { const pctH = D.darScale(it.lvl, 0.25, 1.0); st.allies.filter(a => a.hp > 0).forEach(a => { const hl = Math.max(5, Math.round(a.maxHp * pctH)); a.hp = Math.min(a.maxHp, a.hp + hl); this.popBack(a.domId, true, '💚 +' + hl, 'float-skill'); }); }
    else if (k === 'clockstopper') { const cnt = Math.round(D.darScale(it.lvl, b === 'b1' ? 2 : 4, b === 'b1' ? 8 : 15, 20)); const hit = Math.max(3, Math.round((p.weap.dmg + p.stats.agi * 0.3) * (b === 'b1' ? 2.2 : 1))); for (let i = 0; i < cnt; i++) { const cur = st.enemies.filter(e => !e.dead); if (!cur.length) break; deal(cur[i % cur.length], hit, i % 2 === 0 ? '⚡ -' + hit : null); await this.wait(45); } }
    else if (k === 'stealth') { p.ghostMode = { active: !(p.ghostMode && p.ghostMode.active), tickMana: Math.max(1, cost) }; this.popBack(p.domId, true, '👻 Призрак (90%)', 'float-skill'); }
    else if (k === 'fire_master' && b === 'b1') { p.fireShield = { active: !(p.fireShield && p.fireShield.active), retMult: D.darScale(it.lvl, 1.5, 2.5), tickMana: Math.max(1, cost) }; this.popBack(p.domId, true, '🔥 Огн. щит', 'float-skill'); }
    else if (k === 'ice_master' && b === 'b1') { p.iceShell = { active: !(p.iceShell && p.iceShell.active), retMult: D.darScale(it.lvl, 1.2, 2.2), tickMana: Math.max(1, cost) }; this.popBack(p.domId, true, '❄️ Панцирь', 'float-skill'); }
    else if (k === 'sonic') { const wv = Math.round((18 + p.stats.spi * 0.9) * D.darScale(it.lvl, 1.5, 3.0) * intMult); alive.forEach(en => { if (b === 'b3' || en.rank <= p.rank) { en.stun = Math.max(en.stun, 2); en.debuff = Math.max(en.debuff, 2); this.popBack('u-' + en.id, false, '💫 СТАН', 'float-crit'); } else deal(en, wv, '🔊 -' + wv); }); }
    else if (k === 'mentalist' || k === 'nymph' || k === 'gigolo_gift' || (k === 'vaishnavism' && b === 'b1')) {
      alive.forEach((en, i) => {
        if ((b === 'b1' || b === 'b3') && (i % 2 === 0 || k === 'mentalist' || k === 'vaishnavism')) {
          let ok = Math.random() < Math.max(0.15, 0.75 - (en.rank - p.rank) * 0.2);
          if (!ok && en.faction === 'atomit') ok = Math.random() < 0.65;
          if (ok) { en.charmedAlly = true; this.popBack('u-' + en.id, false, '💋 ПОДЧИНЁН!', 'float-skill'); }
          else { en.stun = Math.max(en.stun, 1); this.popBack('u-' + en.id, false, '💫 СТАН', 'float-crit'); }
        } else { en.debuff = Math.max(en.debuff, 2); this.popBack('u-' + en.id, false, '⬇️ -25%', 'float-skill'); }
      });
    }
    else if (k === 'illusionist' && b === 'b2') { p.sawBox = { rounds: 2, healPct: D.darScale(it.lvl, 0.1, 0.25) }; this.popBack(p.domId, true, '🪚 Ящик', 'float-skill'); }
    else if (k === 'illusionist' && b === 'b3') { p.jugglerTrap = { rounds: 2 }; this.popBack(p.domId, true, '🤹 Жонглёр', 'float-skill'); }
    else if (k === 'illusionist') { const poolD = (p.stats.int * 1.5 + p.stats.spi * 1.5) * intMult; for (let c = 0; c < 36; c++) { const cur = st.enemies.filter(e => !e.dead); if (!cur.length) break; deal(cur[Math.floor(Math.random() * cur.length)], Math.max(2, poolD * 0.03), c % 6 === 0 ? '🃏' : null); } }
    else if (k === 'tank' || (k === 'hive_child' && b === 'b1')) { p.shieldHits += 1; if (k === 'hive_child') p.buff = Math.max(p.buff, 2.0); this.popBack(p.domId, true, '🛡 Защита', 'float-skill'); }
    else if (k === 'sense' && b === 'b3') { p.decoys = { count: Math.round(D.darScale(it.lvl, 1, 3)), rounds: 3 }; this.popBack(p.domId, true, '🎎 Куклы', 'float-skill'); }
    else if (k === 'sense') { p.buff = Math.max(p.buff, D.darScale(it.lvl, 1.5, 3.0)); this.popBack(p.domId, true, '🎯 Суть ×' + p.buff, 'float-skill'); }
    else if (k === 'gigantism' && b === 'b3') { p.giantRegen = { pct: D.darScale(it.lvl, 0.05, 0.25), rounds: 3 }; this.popBack(p.domId, true, '🧬 Реген', 'float-skill'); }
    else if (k === 'hive_child' && b === 'b3') { alive.forEach(en => { if (Math.random() < 0.4) { en.stun = Math.max(en.stun, 1); this.popBack('u-' + en.id, false, '😱 ТРАНС', 'float-skill'); } }); }
    else { const dmg = Math.round((45 + p.stats.int * 1.1) * (1 + it.lvl * 0.08) * intMult); alive.forEach(en => deal(en, dmg, '🧬 -' + dmg)); }
    if (isLeg) st.enemies.forEach((en, i) => { const lost = (beforeHps[i] || 0) - en.hp; if (lost > 0 && !en.dead) deal(en, Math.max(2, lost * 0.25), '👑 +' + Math.max(2, Math.round(lost * 0.25))); });
    this.log('🧬 Дар <b>[' + title + ']</b> (Ур.' + it.lvl + ', -' + cost + 'м) применён!');
    st.activeId = ''; st.busy = false; this.renderBattle(); this.checkBattleEnd();
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
</body>
</html>

<script>
(function(global) {
  'use strict';
  const D = global.BSIM_DATA, CORE = global.STIKS_COMBAT_CORE, UI = global.BSIM_UI;
  if (!D || !CORE || !UI) return;

  UI.addLearnedGift = function() {
    const dKey = (document.getElementById('sim-dar') || {}).value, branchId = (document.getElementById('sim-branch') || {}).value || '';
    const lvl = Math.max(1, Math.min(40, Number((document.getElementById('sim-darlvl') || {}).value) || 1));
    if (!dKey) return;
    const ex = this.learned.find(x => x.darKey === dKey && x.branchId === branchId);
    if (ex) { ex.lvl = lvl; ex.isLegendaryDar = lvl > 30; } else this.learned.push({ darKey: dKey, branchId, lvl, isLegendaryDar: lvl > 30 });
    this.renderSetupLists();
  };
  UI.removeLearned = function(i) { this.learned.splice(i, 1); this.renderSetupLists(); };
  UI.addEnemyToRoster = function() {
    if (this.enemyRanks.length >= 6) return;
    const v = (document.getElementById('sim-erank') || {}).value;
    this.enemyRanks.push(D.FACTION_ROSTER[v] ? v : (Number(v) || 0));
    this.renderSetupLists();
  };
  UI.removeEnemyRoster = function(i) { if (this.enemyRanks.length > 1) { this.enemyRanks.splice(i, 1); this.renderSetupLists(); } };
  UI.addExtraAlly = function() {
    if (this.extraAllies.length >= 4) return;
    this.extraAllies.push({ archKey: document.getElementById('sim-arch').value, sex: document.getElementById('sim-sex').value, lvl: Number(document.getElementById('sim-lvl').value) || 15, weapKey: document.getElementById('sim-weap').value, armCls: Number(document.getElementById('sim-armor').value) || 2, learned: JSON.parse(JSON.stringify(this.learned)) });
    this.renderExtraAlliesList();
  };
  UI.removeExtraAlly = function(i) { this.extraAllies.splice(i, 1); this.renderExtraAlliesList(); };
  UI.renderExtraAlliesList = function() {
    const box = document.getElementById('bsim-extra-allies-list'); if (!box) return;
    box.innerHTML = !this.extraAllies.length ? '<div style="font-size:10px;color:#7a8a80;">Союзники не добавлены (соло-тест 1 боец).</div>' :
      this.extraAllies.map((a, i) => '<div class="chip-row"><span>🤝 <b>' + (D.ARCHETYPES[a.archKey] || {}).name + ' #' + (i + 2) + '</b> (Ур.' + a.lvl + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeExtraAlly(' + i + ')">✖</button></div>').join('');
  };
  UI.renderSetupLists = function() {
    const lBox = document.getElementById('learned-list'), eBox = document.getElementById('enemy-roster-list');
    if (lBox) lBox.innerHTML = !this.learned.length ? '<div style="font-size:10px;color:#7a6060;">Дары не выбраны.</div>' : this.learned.map((it, i) => {
      const d = D.DARS[it.darKey], br = it.branchId ? (d.br || []).find(b => b[0] === it.branchId) : null;
      return '<div class="chip-row"><span>🧬 <b>' + (br ? d.name + ' → ' + br[1] : d.name) + '</b> (Ур.' + it.lvl + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeLearned(' + i + ')">✖</button></div>';
    }).join('');
    if (eBox) eBox.innerHTML = this.enemyRanks.map((r, i) => {
      const f = D.FACTION_ROSTER[r]; if (f) return '<div class="chip-row"><span><b>' + f.label + '</b> (ОЗ: ' + f.hp + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(' + i + ')">✖</button></div>';
      const z = D.Z_RANKS.find(x => x.r === r) || D.Z_RANKS[0];
      return '<div class="chip-row"><span>🧟 <b>Р.' + z.r + ' ' + z.name + '</b> (ОЗ: ' + z.hp + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(' + i + ')">✖</button></div>';
    }).join('');
  };
  UI.showSetup = function() { if (!(CORE.state && CORE.state.busy)) { document.getElementById('screen-battle').classList.add('hidden'); document.getElementById('screen-setup').classList.remove('hidden'); document.getElementById('btn-mode-toggle').classList.add('hidden'); } };
  UI.log = function(html) { const f = document.getElementById('sim-feed'); if (!f) return; const d = document.createElement('div'); d.className = 'feed-line'; d.innerHTML = html; f.appendChild(d); f.scrollTop = f.scrollHeight; };
  UI.showSkillBanner = function(ico, title, shout) {
    const l = document.getElementById('stage-floats'); if (!l) return;
    const el = document.createElement('div'); el.className = 'skill-banner';
    el.innerHTML = '<div class="skill-banner-ico">' + ico + '</div><div class="skill-banner-title">' + title + '</div><div class="skill-banner-sub">«' + shout + '»</div>';
    l.appendChild(el); setTimeout(() => { if (el.parentNode) el.remove(); }, 1650);
  };

  UI.popBack = function(domId, isLeft, txt, cls) {
    const l = document.getElementById('stage-floats'), u = document.getElementById(domId), s = document.getElementById('combat-stage');
    if (!l || !u || !s) return;
    const ur = u.getBoundingClientRect(), sr = s.getBoundingClientRect(), el = document.createElement('div');
    el.className = 'float-pop ' + cls; el.textContent = txt; el.style.top = Math.max(20, Math.round(ur.top - sr.top - 4)) + 'px';
    if (isLeft) el.style.left = Math.max(4, Math.round(ur.left - sr.left - 6)) + 'px'; else el.style.right = Math.max(4, Math.round(sr.right - ur.right - 6)) + 'px';
    l.appendChild(el); setTimeout(() => { if (el.parentNode) el.remove(); }, 1500);
  };
  UI.refillMana = function() {
    const st = CORE.state; if (!st || st.busy || st.mode === 'game') return;
    st.player.mana = st.player.maxMana; st.player.learned.forEach(x => { x.charges = x.maxCharges; x.usedRound = false; });
    global.BSIM_AUDIO.playSfx('dar'); this.popBack(st.player.domId, true, '🔮 Мана 100%', 'float-skill'); this.renderBattle();
  };
  UI.enterBattle = async function() {
    if (!this.enemyRanks.length) this.enemyRanks = Array.of(1, 3, 5);
    if (this.battlesCount > 0 && global.BSIM_AUDIO) global.BSIM_AUDIO.nextTrack(false);
    this.battlesCount++;
    const mode = document.getElementById('sim-mode').value, loc = document.getElementById('sim-loc').value;
    const lead = { archKey: document.getElementById('sim-arch').value, sex: document.getElementById('sim-sex').value, lvl: Number(document.getElementById('sim-lvl').value) || 15, weapKey: document.getElementById('sim-weap').value, armCls: Number(document.getElementById('sim-armor').value) || 2, learned: this.learned };
    const supOpts = { kord:{kind:'car',name:'🔫 Пулемёт «Корд» (10с)',maxRank:8,durSec:10,stun:0}, rockets:{kind:'car',name:'🚀 Ракетный комплекс (15с)',maxRank:9,durSec:15,stun:2}, fierce:{kind:'pack',name:'🐾 Свора Бешеных Лютых (10с)',maxRank:8,durSec:10,stun:0}, titan:{kind:'pack',name:'👹 Альфа-Титан Улья (15с)',maxRank:9,durSec:15,stun:2} };
    const st = CORE.start({ mode, loc, allies: Array.of(lead).concat(this.extraAllies), enemyRanks: this.enemyRanks, supportCfg: supOpts[document.getElementById('sim-support').value] || null });
    document.getElementById('screen-setup').classList.add('hidden'); document.getElementById('screen-battle').classList.remove('hidden'); document.getElementById('btn-mode-toggle').classList.remove('hidden');
    document.getElementById('btn-refill-mana').classList.toggle('hidden', mode === 'game');
    document.getElementById('stage-bg-svg').innerHTML = D.getSceneBgSvg(loc); document.getElementById('sim-feed').innerHTML = '';
    this.renderBattle();
    this.log('⚡ <b>BSIM SLIM v3.0</b> • Бой #' + this.battlesCount + ' [' + (mode === 'game' ? 'ЯДРО' : 'ПЕСОЧНИЦА') + ']');
    await this.tryFireAmulet('start');
  };
  UI.renderBattle = function() {
    const st = CORE.state; if (!st) return;
    const p = st.player, colA = document.getElementById('col-allies'), colE = document.getElementById('col-enemies');
    if (colA) colA.innerHTML = st.allies.map((al, i) => {
      const fb = encodeURIComponent(D.getRankFallbackSvg(al.rank, true)), cur = !st.finished && i === st.allyIdx && al.hp > 0;
      const pct = Math.max(0, Math.min(100, Math.round((al.hp / Math.max(1, al.maxHp)) * 100)));
      return '<div id="' + al.domId + '" class="mini-unit ally' + (cur ? ' active-turn' : '') + (al.hp <= 0 ? ' dead' : '') + '"><div class="mini-pic"><img src="' + al.img + '" onerror="this.onerror=null;this.src=\'data:image/svg+xml;utf8,' + fb + '\';"></div><div class="mini-meta"><div class="mini-lbl">' + (cur ? '▶ ' : '') + al.name + '</div><div class="mini-bar"><div class="mini-fill ally" style="width:' + pct + '%;"></div></div></div></div>';
    }).join('');
    if (colE) { colE.style.width = '64%'; colE.innerHTML = st.enemies.map(en => {
      const fb = encodeURIComponent(D.getRankFallbackSvg(en.rank, false)), rPct = en.dist <= 0 ? 52 : Math.round(2 + (1 - Math.min(1, en.dist / Math.max(1, en.maxDist))) * 44);
      const pct = Math.max(0, Math.min(100, Math.round((en.hp / Math.max(1, en.maxHp)) * 100)));
      const tag = !en.dead && en.stun > 0 ? '<div class="stun-tag">💫 СТАН (' + en.stun + ')</div>' : (!en.dead && en.debuff > 0 ? '<div class="debuff-tag">⬇️ -25% (' + en.debuff + ')</div>' : '');
      return '<div class="enemy-lane"><div id="u-' + en.id + '" class="mini-unit enemy' + (st.activeId === 'u-' + en.id ? ' active-turn' : '') + (en.dead ? ' dead' : '') + '" style="right:' + rPct + '%;">' + tag + '<div class="mini-pic"><img src="' + (en.img || 'data:image/svg+xml;utf8,' + fb) + '" onerror="this.onerror=null;this.src=\'data:image/svg+xml;utf8,' + fb + '\';"></div><div class="mini-meta"><div class="mini-lbl">' + en.name + '<span class="dist-mini">' + (en.dead ? ' [💀]' : (en.dist > 0 ? ' [' + en.dist + 'х]' : ' [УПОР]')) + '</span></div><div class="mini-bar"><div class="mini-fill" style="width:' + pct + '%;"></div></div></div></div></div>';
    }).join(''); }
    document.getElementById('stage-dist').textContent = st.finished ? (st.enemies.every(e => e.dead) ? '🏆 ПОБЕДА' : '💀 ПОРАЖЕНИЕ') : ('Раунд ' + st.round + ' • Ход: ' + p.name);
    document.getElementById('sim-bars').innerHTML = '<div>❤️ ОЗ: <b>' + (st.mode === 'game' ? p.hp + '/' + p.maxHp : p.hp.toLocaleString('ru-RU')) + '</b></div><div>🔮 Мана: <b>' + p.mana + '/' + p.maxMana + '</b></div><div>🛡 Броня: <b>' + p.armFlat + ' (Р' + p.armCls + ')</b></div>';
    const abBox = document.getElementById('battle-abilities'); if (!abBox) return;
    let html = p.skillType === 'trigger' ? '<div class="passive-badge"><span>' + p.ico + ' [Триггер] ' + p.skill + '</span><span>АВТО</span></div>' :
      '<button class="btn" style="text-align:left;" ' + (st.busy || st.finished || p.skillUsed ? 'disabled' : '') + ' onclick="BSIM_UI.actSkill()">' + p.ico + ' [Навык] ' + p.skill + (p.skillUsed ? ' (Исп.)' : '') + '</button>';
    if (!st.finished && p.altWeap) html += '<button class="btn" style="text-align:left;border-color:#38bdf8;color:#bae6fd;" ' + (st.busy ? 'disabled' : '') + ' onclick="BSIM_UI.switchWeap()">🔄 Оружие (0 ОХ): ' + p.weap.name + ' → ' + p.altWeap.name + '</button>';
    p.learned.forEach((it, idx) => {
      const d = D.DARS[it.darKey]; if (!d) return;
      const br = it.branchId ? (d.br || Array.of()).find(b => b[0] === it.branchId) : null, title = br ? br[1] : d.name, tp = br ? br[2] : d.type;
      const cost = Math.floor(p.maxMana * (CORE.calcMana(br ? br[3] : d.m1, br ? br[4] : d.m30, it.lvl) / 100));
      if (tp === 'passive' || tp === 'trigger') html += '<div class="passive-badge"><span>🧬 [' + tp + '] ' + title + ' (Ур.' + it.lvl + ')</span><span>' + cost + 'м</span></div>';
      else html += '<button class="btn btn-dar" ' + (st.busy || st.finished || it.usedRound || (it.maxCharges > 0 && it.charges <= 0) ? 'disabled' : '') + ' onclick="BSIM_UI.actLearned(' + idx + ')">🧬 ' + (it.lvl > 30 ? '👑 ' : '') + title + ' (Ур.' + it.lvl + ' [' + it.charges + '/' + it.maxCharges + '] • ' + cost + 'м)</button>';
    });
    if (st.supportCfg && !st.finished) html += '<button class="btn btn-primary" ' + (st.busy || st.supportUsed ? 'disabled' : '') + ' onclick="BSIM_UI.callSupport()">📡 ' + st.supportCfg.name + '</button>';
    if (st.isRaidBridge && st.finished) html += '<button class="btn btn-ok" style="width:100%;padding:10px;" onclick="BSIM_UI.finishRaidBridge()">▶ Вернуться на карту рейда</button>';
    abBox.innerHTML = html;
    document.getElementById('btn-act-atk').disabled = Boolean(st.busy || st.finished);
  };
  UI.switchWeap = function() { const p = CORE.state.player, t = p.weap; p.weap = p.altWeap; p.altWeap = t; this.log('🔄 Смена оружия (0 ОХ): <b>' + p.weap.name + '</b>'); this.renderBattle(); };
  UI.checkBattleEnd = function() {
    const st = CORE.state; if (!st || st.finished) return false;
    const freeFoes = st.enemies.filter(e => !e.dead && !e.charmedAlly), charmed = st.enemies.filter(e => !e.dead && e.charmedAlly);
    if (charmed.length && !freeFoes.length) { st.subjugatedSurvivor = Object.assign({}, charmed[0]); charmed.slice(1).forEach(x => { x.dead = true; }); st.finished = true; st.busy = false; this.log('💋 <b>ПОДЧИНЕНИЕ!</b> ' + st.subjugatedSurvivor.name + ' покорно идёт за вами!'); this.renderBattle(); return true; }
    if (st.mode === 'game' && !st.enemies.some(e => !e.dead)) { st.finished = true; st.busy = false; this.log('🏆 <b>ПОБЕДА!</b> Все враги повержены!'); this.renderBattle(); return true; }
    if (st.mode === 'game' && !st.allies.some(a => a.hp > 0)) { st.finished = true; st.busy = false; this.log('💀 <b>ПОРАЖЕНИЕ!</b> Отряд пал.'); this.renderBattle(); return true; }
    return false;
  };
  UI.renderSetupLists();
  UI.renderExtraAlliesList();
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
(function(global) {
  'use strict';
  const D = global.BSIM_DATA, CORE = global.STIKS_COMBAT_CORE, UI = global.BSIM_UI;
  if (!D || !CORE || !UI) return;

  UI.renderSetupLists = function() {
    const lBox = document.getElementById('learned-list'), eBox = document.getElementById('enemy-roster-list');
    if (lBox) lBox.innerHTML = !this.learned.length ? '<div style="font-size:10px;color:#7a6060;">Дары не выбраны.</div>' : this.learned.map((it, i) => {
      const d = D.DARS[it.darKey], br = it.branchId ? (d.br || Array.of()).find(b => b[0] === it.branchId) : null;
      return '<div class="chip-row"><span>🧬 <b>' + (br ? d.name + ' → ' + br[1] : d.name) + '</b> (Ур.' + it.lvl + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeLearned(' + i + ')">✖</button></div>';
    }).join('');
    if (eBox) eBox.innerHTML = this.enemyRanks.map((r, i) => {
      const f = D.FACTION_ROSTER[r]; if (f) return '<div class="chip-row"><span><b>' + f.label + '</b> (ОЗ: ' + f.hp + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(' + i + ')">✖</button></div>';
      const z = D.Z_RANKS.find(x => x.r === r) || D.Z_RANKS[0];
      return '<div class="chip-row"><span>🧟 <b>Р.' + z.r + ' ' + z.name + '</b> (ОЗ: ' + z.hp + ')</span><button class="btn btn-sm" onclick="BSIM_UI.removeEnemyRoster(' + i + ')">✖</button></div>';
    }).join('');
  };

  const prevRenderBattle = UI.renderBattle.bind(UI);
  UI.renderBattle = function() {
    prevRenderBattle();
    const st = CORE.state, p = st && st.player, abBox = document.getElementById('battle-abilities');
    if (!st || !p || !abBox) return;
    let html = p.skillType === 'trigger' ? '<div class="passive-badge"><span>' + p.ico + ' [Триггер] ' + p.skill + '</span><span>АВТО</span></div>' :
      '<button class="btn" style="text-align:left;" ' + (st.busy || st.finished || p.skillUsed ? 'disabled' : '') + ' onclick="BSIM_UI.actSkill()">' + p.ico + ' [Навык] ' + p.skill + (p.skillUsed ? ' (Исп.)' : '') + '</button>';
    if (!st.finished && p.altWeap) html += '<button class="btn" style="text-align:left;border-color:#38bdf8;color:#bae6fd;" ' + (st.busy ? 'disabled' : '') + ' onclick="BSIM_UI.switchWeap()">🔄 Оружие (0 ОХ): ' + p.weap.name + ' → ' + p.altWeap.name + '</button>';
    p.learned.forEach((it, idx) => {
      const d = D.DARS[it.darKey]; if (!d) return;
      const br = it.branchId ? (d.br || Array.of()).find(b => b[0] === it.branchId) : null;
      const title = br ? br[1] : d.name, tp = br ? br[2] : d.type;
      const cost = Math.floor(p.maxMana * (CORE.calcMana(br ? br[3] : d.m1, br ? br[4] : d.m30, it.lvl) / 100));
      if (tp === 'passive' || tp === 'trigger') html += '<div class="passive-badge"><span>🧬 [' + tp + '] ' + title + ' (Ур.' + it.lvl + ')</span><span>' + cost + 'м</span></div>';
      else html += '<button class="btn btn-dar" ' + (st.busy || st.finished || it.usedRound || (it.maxCharges > 0 && it.charges <= 0) ? 'disabled' : '') + ' onclick="BSIM_UI.actLearned(' + idx + ')">🧬 ' + (it.lvl > 30 ? '👑 ' : '') + title + ' (Ур.' + it.lvl + ' [' + it.charges + '/' + it.maxCharges + '] • ' + cost + 'м)</button>';
    });
    if (st.supportCfg && !st.finished) html += '<button class="btn btn-primary" ' + (st.busy || st.supportUsed ? 'disabled' : '') + ' onclick="BSIM_UI.callSupport()">📡 ' + st.supportCfg.name + '</button>';
    if (st.isRaidBridge && st.finished) html += '<button class="btn btn-ok" style="width:100%;padding:10px;" onclick="BSIM_UI.finishRaidBridge()">▶ Вернуться на карту рейда</button>';
    abBox.innerHTML = html;
  };

  UI.tryFireAmulet = async function(phase) {
    const st = CORE.state; if (!st || st.finished || !st.player) return;
    const p = st.player, am = D.SHAME_AMULETS && D.SHAME_AMULETS[p.archKey];
    if (!am || am.trig !== phase || (st.isRaidBridge && !p.hasTalisman) || Math.random() >= (am.chance || 0.25)) return;
    const alive = st.enemies.filter(e => !e.dead); if (!alive.length) return;
    if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('shout');
    this.showSkillBanner('🧿', am.n, am.log); this.log('🧿 <b>[' + am.n + ']</b>: ' + am.log);
    if (p.archKey === 'alkash' || p.archKey === 'tatan' || p.archKey === 'vet') { p.buff = Math.max(p.buff, 1.45); this.popBack(p.domId, true, '🔥 ЯРОСТЬ (+УРОН)', 'float-skill'); }
    else if (p.archKey === 'stab_nataly') { p.shieldHits++; this.popBack(p.domId, true, '📖 УКЛОНЕНИЕ!', 'float-skill'); }
    else { const t0 = alive[0]; t0.stun = Math.max(t0.stun || 0, 1); t0.debuff = Math.max(t0.debuff || 0, 2); this.popBack('u-' + t0.id, false, '💫 ОШЕЛОМЛЁН!', 'float-crit'); }
    this.renderBattle(); await this.wait(2200);
  };

  UI.actSkill = function() {
    const st = CORE.state, p = st && st.player;
    if (!p || st.busy || st.finished || p.skillUsed) return;
    const alive = st.enemies.filter(e => !e.dead); if (!alive.length) return;
    p.skillUsed = true; CORE.grantCombatXp('spi', 1);
    global.BSIM_AUDIO.playSfx('shout'); this.showSkillBanner(p.ico, p.skill, p.phrase);
    const E = global._getEng && global._getEng();
    if (E && E.ARCH_SKILLS && typeof E.ARCH_SKILLS[p.archKey] === 'function') {
      E.ARCH_SKILLS[p.archKey]({ p, st, alive, log: this.log.bind(this), popEnemy: (en, t) => this.popBack('u-' + en.id, false, t, 'float-crit'), popPlayer: (t) => this.popBack(p.domId, true, t, 'float-skill') });
    } else {
      const trg = alive[0], dmg = Math.round((p.weap.dmg * 1.2 + p.stats.spi * 0.8) * p.buff);
      if (st.mode === 'game') { trg.hp = Math.max(0, trg.hp - dmg); if (trg.hp <= 0) trg.dead = true; } else trg.hp = Math.max(1, trg.hp - dmg);
      if (!trg.dead) { if (trg.rank > p.rank) trg.debuff = Math.max(trg.debuff, 2); else trg.stun = Math.max(trg.stun, 1); }
      this.popBack('u-' + trg.id, false, '-' + dmg + (trg.dead ? ' 💀' : ' 💫'), 'float-crit');
      this.log('🗣️ <b>[' + p.skill + ']</b>: <b>' + trg.name + '</b> (-' + dmg + ')');
    }
    this.renderBattle(); this.checkBattleEnd();
  };

  UI.renderSetupLists();
})(typeof window !== 'undefined' ? window : globalThis);
</script>

<script>
(function(global) {
  'use strict';
  const D = global.BSIM_DATA, CORE = global.STIKS_COMBAT_CORE, UI = global.BSIM_UI;
  if (!D || !CORE || !UI) return;

  const prevEnterBattle = UI.enterBattle.bind(UI);
  UI.enterBattle = async function() {
    try {
      await prevEnterBattle();
    } finally {
      if (CORE.state && !CORE.state.finished) {
        CORE.state.busy = false;
        this.renderBattle();
      }
    }
  };

  UI.actLearned = async function(idx) {
    const st = CORE.state;
    const p = st && st.player;
    const it = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    if (!st || !p || !it || st.finished) return;

    if (st.busy) st.busy = false;
    if (it.usedRound) {
      this.log('⏳ Этот Дар уже использован в текущем раунде.');
      return;
    }

    const dar = D.DARS && D.DARS[it.darKey];
    if (!dar) return;

    const br = it.branchId ? (dar.br || Array.of()).find(b => b.at(0) === it.branchId) : null;
    const title = br ? br.at(1) : dar.name;

    if (D.isMapOnlyDar(it.darKey, it.branchId)) {
      this.popBack(p.domId, true, '🗺️ Дар карты!', 'float-skill');
      this.log('🗺️ Дар <b>[' + title + ']</b> применяется только на карте.');
      return;
    }

    if (st.mode !== 'sandbox' && it.maxCharges > 0 && it.charges <= 0) {
      this.popBack(p.domId, true, '❌ Заряды 0', 'float-crit');
      return;
    }

    const pct = CORE.calcMana(br ? br.at(3) : dar.m1, br ? br.at(4) : dar.m30, it.lvl);
    const cost = Number(it.manaAnchor) > 0 ? Number(it.manaAnchor) : Math.floor(p.maxMana * (pct / 100));

    if (p.mana < cost) {
      this.popBack(p.domId, true, '❌ Мало маны!', 'float-crit');
      this.log('❌ Нужно маны: ' + cost + ', есть: ' + p.mana);
      return;
    }

    st.busy = true;
    st.activeId = p.domId;
    p.mana -= cost;
    it.usedRound = true;
    if (st.mode !== 'sandbox' && it.maxCharges > 0) it.charges--;

    try {
      CORE.grantCombatXp('spi', 1);
      if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('dar');
      this.showSkillBanner('🧬', title + ' (Ур.' + it.lvl + ')', 'Активация Дара Улья!');
      this.renderBattle();
      if (typeof UI._execDarEffect === 'function') {
        await UI._execDarEffect(st, p, it, title, cost);
      }
      this.log('🧬 Дар <b>[' + title + ']</b> (Ур.' + it.lvl + ', -' + cost + 'м) применён!');
    } finally {
      st.activeId = '';
      st.busy = false;
      this.renderBattle();
      this.checkBattleEnd();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const D = global.BSIM_DATA, UI = global.BSIM_UI;
  if (!D || !UI) return;

  UI._execDarEffect = async function(st, p, it, title, cost) {
    const alive = st.enemies.filter(e => !e.dead);
    const intMult = 1 + Math.floor((p.stats.int || 10) / 20) * 0.01;
    const isLeg = Boolean(it.isLegendaryDar || Number(it.lvl) > 30);
    const beforeHps = st.enemies.map(e => e.hp);

    const deal = (en, raw, txt) => {
      const d = Math.max(1, Math.round(raw));
      if (st.mode === 'game') {
        en.hp = Math.max(0, en.hp - d);
        if (en.hp <= 0) en.dead = true;
      } else {
        en.hp = Math.max(1, en.hp - d);
      }
      if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), 'float-crit');
    };

    const k = it.darKey, b = it.branchId || '';

    if (k === 'stone_skin' && b === 'b1') {
      const h = Math.round(D.darScale(it.lvl, 1, 7));
      p.shieldHits += h;
      this.popBack(p.domId, true, '🛡 +' + h + ' уд.', 'float-skill');
    } else if (k === 'stone_skin' && b === 'b3') {
      const m = D.darScale(it.lvl, 2.0, 3.5);
      p.thornsWall = { mult: m, hitsLeft: 3 };
      this.popBack(p.domId, true, '🌵 Шипы ' + Math.round(m * 100) + '%', 'float-skill');
    } else if (k === 'healer' && b === 'b2') {
      const pctA = D.darScale(it.lvl, 0.1, 0.5);
      p.supportAura = { active: !(p.supportAura && p.supportAura.active), pct: pctA, tickMana: Math.max(1, cost) };
      this.popBack(p.domId, true, '💚 Аура', 'float-skill');
    } else if (k === 'healer' && b === 'b3') {
      const t = alive.at(0);
      if (t) {
        t.stun = Math.max(t.stun, Math.round(D.darScale(it.lvl, 2, 6)));
        this.popBack('u-' + t.id, false, '🐾 Укрощён', 'float-skill');
      }
    } else if (k === 'healer') {
      const pctH = D.darScale(it.lvl, 0.25, 1.0);
      st.allies.filter(a => a.hp > 0).forEach(a => {
        const hl = Math.max(5, Math.round(a.maxHp * pctH));
        a.hp = Math.min(a.maxHp, a.hp + hl);
        this.popBack(a.domId, true, '💚 +' + hl, 'float-skill');
      });
    } else if (k === 'clockstopper') {
      const cnt = Math.round(D.darScale(it.lvl, b === 'b1' ? 2 : 4, b === 'b1' ? 8 : 15, 20));
      const hit = Math.max(3, Math.round((p.weap.dmg + p.stats.agi * 0.3) * (b === 'b1' ? 2.2 : 1)));
      for (let i = 0; i < cnt; i++) {
        const cur = st.enemies.filter(e => !e.dead);
        if (!cur.length) break;
        deal(cur.at(i % cur.length), hit, i % 2 === 0 ? '⚡ -' + hit : null);
        await this.wait(40);
      }
    } else if (k === 'stealth') {
      p.ghostMode = { active: !(p.ghostMode && p.ghostMode.active), tickMana: Math.max(1, cost) };
      this.popBack(p.domId, true, '👻 Призрак (90%)', 'float-skill');
    } else if (k === 'fire_master' && b === 'b1') {
      p.fireShield = { active: !(p.fireShield && p.fireShield.active), retMult: D.darScale(it.lvl, 1.5, 2.5), tickMana: Math.max(1, cost) };
      this.popBack(p.domId, true, '🔥 Огн. щит', 'float-skill');
    } else if (k === 'fire_master') {
      const maxTrg = Math.round(D.darScale(it.lvl, 1, 6));
      const mult = D.darScale(it.lvl, 3.0, 5.0);
      const dmg = Math.max(6, Math.round((12 + (p.stats.int || 10) * 0.6 + (p.stats.spi || 10) * 0.4) * mult * intMult * 0.5));
      alive.slice(0, maxTrg).forEach(en => deal(en, dmg, '🔥 -' + dmg));
    } else if (k === 'ice_master' && b === 'b1') {
      p.iceShell = { active: !(p.iceShell && p.iceShell.active), retMult: D.darScale(it.lvl, 1.2, 2.2), tickMana: Math.max(1, cost) };
      this.popBack(p.domId, true, '❄️ Панцирь', 'float-skill');
    } else if (k === 'ice_master') {
      const maxTrg = Math.round(D.darScale(it.lvl, 1, 6));
      const mult = D.darScale(it.lvl, 2.2, 4.0);
      const dmg = Math.max(6, Math.round((11 + (p.stats.int || 10) * 0.55 + (p.stats.spi || 10) * 0.4) * mult * intMult * 0.5));
      alive.slice(0, maxTrg).forEach(en => {
        en.debuff = Math.max(en.debuff || 0, 2);
        if (Math.random() < 0.45) en.stun = Math.max(en.stun || 0, 1);
        deal(en, dmg, '❄️ -' + dmg);
      });
    } else if (k === 'sonic') {
      const wv = Math.round((18 + p.stats.spi * 0.9) * D.darScale(it.lvl, 1.5, 3.0) * intMult);
      alive.forEach(en => {
        if (b === 'b3' || en.rank <= p.rank) {
          en.stun = Math.max(en.stun, 2);
          en.debuff = Math.max(en.debuff, 2);
          this.popBack('u-' + en.id, false, '💫 СТАН', 'float-crit');
        } else {
          deal(en, wv, '🔊 -' + wv);
        }
      });
    } else if (k === 'mentalist' || k === 'nymph' || k === 'gigolo_gift' || (k === 'vaishnavism' && b === 'b1')) {
      alive.forEach((en, i) => {
        if ((b === 'b1' || b === 'b3') && (i % 2 === 0 || k === 'mentalist' || k === 'vaishnavism')) {
          let ok = Math.random() < Math.max(0.15, 0.75 - (en.rank - p.rank) * 0.2);
          if (!ok && en.faction === 'atomit') ok = Math.random() < 0.65;
          if (ok) {
            en.charmedAlly = true;
            this.popBack('u-' + en.id, false, '💋 ПОДЧИНЁН!', 'float-skill');
          } else {
            en.stun = Math.max(en.stun, 1);
            this.popBack('u-' + en.id, false, '💫 СТАН', 'float-crit');
          }
        } else {
          en.debuff = Math.max(en.debuff, 2);
          this.popBack('u-' + en.id, false, '⬇️ -25%', 'float-skill');
        }
      });
    } else if (k === 'illusionist' && b === 'b2') {
      p.sawBox = { rounds: 2, healPct: D.darScale(it.lvl, 0.1, 0.25) };
      this.popBack(p.domId, true, '🪚 Ящик', 'float-skill');
    } else if (k === 'illusionist' && b === 'b3') {
      p.jugglerTrap = { rounds: 2 };
      this.popBack(p.domId, true, '🤹 Жонглёр', 'float-skill');
    } else if (k === 'illusionist') {
      const poolD = (p.stats.int * 1.5 + p.stats.spi * 1.5) * intMult;
      for (let c = 0; c < 36; c++) {
        const cur = st.enemies.filter(e => !e.dead);
        if (!cur.length) break;
        deal(cur.at(Math.floor(Math.random() * cur.length)), Math.max(2, poolD * 0.03), c % 6 === 0 ? '🃏' : null);
      }
    } else if (k === 'tank' || (k === 'hive_child' && b === 'b1')) {
      p.shieldHits += 1;
      if (k === 'hive_child') p.buff = Math.max(p.buff, 2.0);
      this.popBack(p.domId, true, '🛡 Защита', 'float-skill');
    } else if (k === 'sense' && b === 'b3') {
      p.decoys = { count: Math.round(D.darScale(it.lvl, 1, 3)), rounds: 3 };
      this.popBack(p.domId, true, '🎎 Куклы', 'float-skill');
    } else if (k === 'sense') {
      p.buff = Math.max(p.buff, D.darScale(it.lvl, 1.5, 3.0));
      this.popBack(p.domId, true, '🎯 Суть ×' + p.buff, 'float-skill');
    } else if (k === 'gigantism' && b === 'b3') {
      p.giantRegen = { pct: D.darScale(it.lvl, 0.05, 0.25), rounds: 3 };
      this.popBack(p.domId, true, '🧬 Реген', 'float-skill');
    } else if (k === 'hive_child' && b === 'b3') {
      alive.forEach(en => {
        if (Math.random() < 0.4) {
          en.stun = Math.max(en.stun, 1);
          this.popBack('u-' + en.id, false, '😱 ТРАНС', 'float-skill');
        }
      });
    } else {
      const dmg = Math.round((45 + p.stats.int * 1.1) * (1 + it.lvl * 0.08) * intMult);
      alive.forEach(en => deal(en, dmg, '🧬 -' + dmg));
    }

    if (isLeg) {
      st.enemies.forEach((en, i) => {
        const lost = (beforeHps.at(i) || 0) - en.hp;
        if (lost > 0 && !en.dead) deal(en, Math.max(2, lost * 0.25), '👑 +' + Math.max(2, Math.round(lost * 0.25)));
      });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>
<script>
(function(global) {
  'use strict';
  const CORE = global.STIKS_COMBAT_CORE, UI = global.BSIM_UI;
  if (!CORE || !UI) return;

  // 1. Корректная проверка конца боя с учётом подчинённых врагов
  UI.checkBattleEnd = function() {
    const st = CORE.state;
    if (!st || st.finished) return false;

    const freeFoes = st.enemies.filter(e => !e.dead && !e.charmedAlly);
    const aliveCharmed = st.enemies.filter(e => !e.dead && e.charmedAlly);

    // Если все свободные враги мертвы и остался живой подчинённый — это ПОБЕДА
    if (aliveCharmed.length > 0 && freeFoes.length === 0) {
      st.subjugatedSurvivor = Object.assign({}, aliveCharmed.at(0));
      st.victory = true;
      st.finished = true;
      st.busy = false;
      this.log('🏆 <b>ПОБЕДА (ПОДЧИНЕНИЕ)!</b> ' + st.subjugatedSurvivor.name + ' покорно идёт за вами!');
      this.renderBattle();
      return true;
    }

    // Если все враги (включая погибшего подчинённого) мертвы, а отряд жив — это ПОБЕДА
    if (st.mode === 'game' && !st.enemies.some(e => !e.dead)) {
      st.victory = true;
      st.finished = true;
      st.busy = false;
      this.log('🏆 <b>ПОБЕДА!</b> Все враги повержены!');
      this.renderBattle();
      return true;
    }

    // Поражение наступает ТОЛЬКО если пали все бойцы отряда игрока
    if (st.mode === 'game' && !st.allies.some(a => a.hp > 0)) {
      st.victory = false;
      st.finished = true;
      st.busy = false;
      this.log('💀 <b>ПОРАЖЕНИЕ!</b> Отряд пал.');
      this.renderBattle();
      return true;
    }

    return false;
  };

  // 2. Исправляем заголовок плашки #stage-dist (показывает ПОБЕДА, если отряд жив или есть подчинённый)
  const prevRenderBattle = UI.renderBattle.bind(UI);
  UI.renderBattle = function() {
    prevRenderBattle();
    const st = CORE.state;
    const distEl = document.getElementById('stage-dist');
    if (!st || !st.finished || !distEl) return;

    const isWin = Boolean(st.victory || st.subjugatedSurvivor || (st.allies.some(a => a.hp > 0) && !st.enemies.some(e => !e.dead && !e.charmedAlly)));
    distEl.textContent = isWin ? '🏆 ПОБЕДА' : '💀 ПОРАЖЕНИЕ';
  };
})(typeof window !== 'undefined' ? window : globalThis);
</script>