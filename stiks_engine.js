// ============================================================================
// S-T-I-K-S // ЕДИНОЕ ИГРОВОЕ ЯДРО v1.9.0 — ЧАСТЬ 1A (БАЗА И СОХРАНЕНИЯ)
// ============================================================================
(function(global) {
  'use strict';

  const STIKS = global.STIKS = {
    version: 'v1.9.0',
    db: { families: {}, session: null },
    squad: [],
    activeFamily: null,
    invOpen: false,
    profileOpen: false,
    lobbyPaused: false,
    voiceOn: true,
    DB_KEY: 'stiks_prod_db',
    BACKUP_KEY: 'stiks_prod_db_safe_backup',

    log(m) {
      const b = document.getElementById('sys-log');
      if (b) b.innerHTML = '> ' + m + '<br>' + b.innerHTML;
    },

    _hasFamilies(obj) {
      return Boolean(obj && obj.families && typeof obj.families === 'object' && Object.keys(obj.families).length > 0);
    },

    _tryParse(raw) {
      if (!raw || typeof raw !== 'string') return null;
      try { return JSON.parse(raw); } catch (e) { return null; }
    },

    saveDB() {
      try {
        const existing = this._tryParse(localStorage.getItem(this.DB_KEY));
        if (!this._hasFamilies(this.db) && this._hasFamilies(existing)) {
          this.db.families = JSON.parse(JSON.stringify(existing.families));
        }
        const serialized = JSON.stringify(this.db);
        if (serialized && serialized.length > 20) {
          localStorage.setItem(this.DB_KEY, serialized);
          if (this._hasFamilies(this.db)) {
            localStorage.setItem(this.BACKUP_KEY, serialized);
          }
        }
      } catch (e) {}
    },

    loadDB() {
      let loaded = this._tryParse(localStorage.getItem(this.DB_KEY));
      if (!this._hasFamilies(loaded)) {
        const candidates = [this.BACKUP_KEY, 'stiks_prod_db_backup', 'stiks_db', 'STIKS_DB'];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && !candidates.includes(k) && (k.includes('stiks') || k.includes('db') || k.includes('save'))) {
            candidates.push(k);
          }
        }
        for (const k of candidates) {
          const parsed = this._tryParse(localStorage.getItem(k));
          if (this._hasFamilies(parsed)) {
            loaded = parsed;
            break;
          }
        }
      }
      if (loaded && typeof loaded === 'object') {
        this.db = Object.assign({ families: {}, session: null }, loaded);
      }
      if (!this.db.families || typeof this.db.families !== 'object') {
        this.db.families = {};
      }
      this.bindAllHeroesCompat();
      this.sanitizeRoster();
    },

    ensureStaticLabels() {
      document.querySelectorAll('button').forEach(btn => {
        if (btn.innerText.includes('Сейвы Кланов')) {
          btn.innerText = btn.innerText.replace('Сейвы Кланов', 'Сейвы Фамилий');
        }
        if (btn.innerHTML.includes('🚀')) {
          btn.innerHTML = btn.innerHTML.replace(/🚀/g, '🩸');
        }
      });

      const topBar = document.querySelector('.top-controls');
      if (topBar) {
        Array.from(topBar.querySelectorAll('button')).forEach(b => {
          if ((b.textContent || '').includes('Симулятор')) b.remove();
        });
        if (!document.getElementById('btn-open-settlement')) {
          const sBtn = document.createElement('button');
          sBtn.id = 'btn-open-settlement';
          sBtn.type = 'button';
          sBtn.className = 'btn';
          sBtn.style.cssText = 'border-color:#c9a84c;color:#e6c86e;font-weight:bold;';
          sBtn.innerHTML = '🏘️ Поселение';
          sBtn.onclick = () => STIKS.openSettlement();
          topBar.appendChild(sBtn);
        }
        if (!document.getElementById('btn-open-diary')) {
          const dBtn = document.createElement('button');
          dBtn.id = 'btn-open-diary';
          dBtn.type = 'button';
          dBtn.className = 'btn';
          dBtn.style.cssText = 'border-color:#f59e0b;color:#fcd34d;font-weight:bold;';
          dBtn.innerHTML = '📓 Дневник';
          dBtn.onclick = () => STIKS.openCodex('gifts');
          topBar.appendChild(dBtn);
        }
      }

      if (!document.getElementById('stiks-v190-red-theme')) {
        const st = document.createElement('style');
        st.id = 'stiks-v190-red-theme';
        st.textContent = ':root{--stiks-bg:#0b0d0c;--stiks-panel:#140e0e;--stiks-border:#6e2626;--stiks-accent:#d48a8a;--stiks-glow:#ff5a5a;--stiks-text:#e6e2e0;} ' +
          '.wrapper, .box, .card, .panel, .modal-box, .header, #game-viewport > div > div { border-color: #6e2626 !important; } ' +
          '.btn { border-color: #6e2626 !important; } ' +
          '.btn-primary { background: #3b1515 !important; border-color: #8f2d2d !important; color: #f5d6d6 !important; }';
        document.head.appendChild(st);
      }

      const w = document.querySelector('.wrapper') || document.body;
      if (w && !document.getElementById('authors-footer') && typeof this.renderAuthorsFooter === 'function') {
        const ft = document.createElement('div');
        ft.id = 'authors-footer';
        ft.innerHTML = this.renderAuthorsFooter();
        w.appendChild(ft);
      }

      const badge = document.getElementById('patch-status');
      if (badge) badge.innerText = 'Ядро: v1.9.0';
      global.STIKS_ACTIVE_VERSION = 'v1.9.0';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 2 (ЗВУКОВОЙ ДВИЖОК)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    _getAudioCtx() {
      if (global.BSIM_AUDIO && typeof global.BSIM_AUDIO.ensureCtx === 'function') {
        return global.BSIM_AUDIO.ensureCtx();
      }
      const Ctx = global.AudioContext || global.webkitAudioContext;
      if (!Ctx) return null;
      if (!this._ctx) this._ctx = new Ctx();
      if (this._ctx.state === 'suspended') this._ctx.resume().catch(() => {});
      return this._ctx;
    },

    playGrowl(sec) {
      try {
        const ctx = this._getAudioCtx();
        if (!ctx) return;
        const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator();
        const g = ctx.createGain(), lg = ctx.createGain();
        o1.type = 'sawtooth'; o1.frequency.value = 38;
        o2.type = 'triangle'; o2.frequency.value = 65;
        lfo.frequency.value = 15; lg.gain.value = 12;
        lfo.connect(lg); lg.connect(o1.frequency);
        g.gain.setValueAtTime(0.14, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + sec);
        o1.connect(g); o2.connect(g); g.connect(ctx.destination);
        o1.start(); o2.start(); lfo.start();
        o1.stop(ctx.currentTime + sec); o2.stop(ctx.currentTime + sec); lfo.stop(ctx.currentTime + sec);
      } catch (e) {}
    },

    playDoubleSound() {
      try {
        const ctx = this._getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        [523.25, 659.25].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.09);
          gain.gain.setValueAtTime(0.18, now + i * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.16);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.09);
          osc.stop(now + i * 0.09 + 0.17);
        });
      } catch (e) {}
    },

    playStepSound(mode) {
      try {
        const ctx = this._getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const steps = mode === 'run' ? [0, 0.11, 0.22] : (mode === 'fast' ? [0, 0.16] : Array.of(0));
        const baseFreq = mode === 'run' ? 115 : (mode === 'fast' ? 95 : 75);
        const peak = mode === 'run' ? 0.16 : (mode === 'fast' ? 0.11 : 0.06);
        steps.forEach(off => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(baseFreq, now + off);
          osc.frequency.exponentialRampToValueAtTime(34, now + off + 0.08);
          gain.gain.setValueAtTime(peak, now + off);
          gain.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + off);
          osc.stop(now + off + 0.095);
        });
      } catch (e) {}
    },

    playRustleSound() {
      try {
        const ctx = this._getAudioCtx();
        if (!ctx) return;
        const bufSize = Math.floor(ctx.sampleRate * 0.22);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufSize) * Math.PI);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800;
        filter.Q.value = 1.4;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.22, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.21);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch (e) {}
    },

    playWorkSound(kind) {
      try {
        const ctx = this._getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        if (kind === 'snore') {
          [0, 0.55].forEach(off => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sawtooth';
            o.frequency.setValueAtTime(68, now + off);
            o.frequency.linearRampToValueAtTime(46, now + off + 0.38);
            g.gain.setValueAtTime(0.12, now + off);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.42);
            o.connect(g); g.connect(ctx.destination);
            o.start(now + off); o.stop(now + off + 0.44);
          });
        } else if (kind === 'chomp') {
          [0, 0.18, 0.36].forEach(off => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(210, now + off);
            o.frequency.exponentialRampToValueAtTime(85, now + off + 0.11);
            g.gain.setValueAtTime(0.15, now + off);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
            o.connect(g); g.connect(ctx.destination);
            o.start(now + off); o.stop(now + off + 0.13);
          });
        } else if (kind === 'saw') {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(320, now);
          o.frequency.linearRampToValueAtTime(640, now + 0.25);
          o.frequency.linearRampToValueAtTime(280, now + 0.5);
          g.gain.setValueAtTime(0.11, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
          o.connect(g); g.connect(ctx.destination);
          o.start(now); o.stop(now + 0.54);
        } else if (kind === 'anvil') {
          [0, 0.28].forEach(off => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'sine';
            o.frequency.setValueAtTime(1180, now + off);
            o.frequency.exponentialRampToValueAtTime(590, now + off + 0.22);
            g.gain.setValueAtTime(0.16, now + off);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.24);
            o.connect(g); g.connect(ctx.destination);
            o.start(now + off); o.stop(now + off + 0.25);
          });
        } else if (kind === 'pickaxe') {
          [0, 0.25].forEach(off => {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'square';
            o.frequency.setValueAtTime(480, now + off);
            o.frequency.exponentialRampToValueAtTime(110, now + off + 0.14);
            g.gain.setValueAtTime(0.11, now + off);
            g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.15);
            o.connect(g); g.connect(ctx.destination);
            o.start(now + off); o.stop(now + off + 0.16);
          });
        }
      } catch (e) {}
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 3 (РЕЧЕВОЙ ДВИЖОК)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    PRONOUNS: /(^|\s)(я|меня|мне|мной|мною|мы|нас|нам|нами|ты|тебя|тебе|тобой|тобою|вы|вас|вам|вами|он|его|ему|им|нём|она|её|ей|ею|ней|оно|они|их|ими|них|мой|моя|моё|мои|твой|твоя|твоё|твои|свой|своя|своё|свои|наш|наша|наше|наши|ваш|ваша|ваше|ваши|этот|эта|это|эти|тот|та|то|те|кто|что|кого|чего|кому|чему|кем|чем|себя|себе|собой|собою|что-то|кто-то|кое-что)(?=[\s.,!?]|$)/gi,
    HUNT_WORDS: /(^|\s)([а-яА-ЯёЁ]*(?:кров|укус|куса|еда|еду|еды|есть|жра|сожр|пожр|мяс|плот|добыч|голод|разорв|грыз)[а-яА-ЯёЁ]*)(?=[\s.,!?]|$)/gi,

    styleStripWord(w) {
      const m = [...w.matchAll(/[аеёиоуыэюяАЕЁИОУЫЭЮЯ]/g)];
      if (m.length === 0 || m.length > 3) return w;
      const target = m.length === 3 ? 1 : 0;
      const pos = m[target].index;
      return w.slice(0, pos) + w[pos].toUpperCase() + w.slice(pos + 1);
    },

    corruptInfectedGrammar(txt) {
      if (Math.random() >= 0.5) return txt;
      const map = { 'крови': 'кровь', 'плоти': 'плоть', 'добычу': 'добыча', 'куски': 'кускам', 'запах': 'запахом', 'руинах': 'руины', 'след': 'следом', 'врага': 'враг', 'мясо': 'мясу', 'еду': 'еда' };
      return txt.replace(/[а-яА-ЯёЁ]+/g, w => {
        const low = w.toLowerCase();
        if (map[low]) {
          const rep = map[low];
          return w === w.toUpperCase() ? rep.toUpperCase() : rep;
        }
        return w;
      });
    },

    formatSpeech(role, txt) {
      if (role === 'infected') {
        let t = this.corruptInfectedGrammar(txt);
        t = t.replace(this.HUNT_WORDS, (m, sp, w) => sp + w.toUpperCase() + '!');
        return t.replace(/о/g, 'О');
      }
      if (role === 'prof') {
        let t = txt.replace(/[^.!?]+[.!?]*/g, sent => {
          const words = sent.trim().split(/\s+/).filter(Boolean);
          return words.length > 5 ? sent.replace(/,/g, ', мм,') : sent;
        });
        t = t.replace(/р(?=[аА])/g, 'ох').replace(/Р(?=[аА])/g, 'Ох');
        return t.replace(/([рРлЛ])(?=[еиЕИ])/g, '$1ь');
      }
      if (role === 'alkash') return txt.replace(this.PRONOUNS, '$1$2 |HIC| ');
      if (role === 'kachok') return txt.replace(this.PRONOUNS, (m, sp, w) => sp + w.toUpperCase() + '! |KPAUSE|');
      if (role === 'asiat') {
        const t = txt.replace(/,/g, ', эмм, ');
        return t.replace(/я/g, 'йа').replace(/Я/g, 'Йа').replace(/ё/g, 'йо').replace(/Ё/g, 'Йо').replace(/е/g, 'йэ').replace(/Е/g, 'Йэ');
      }
      if (role === 'tatan') return txt.replace(/е/g, 'ее').replace(/Е/g, 'Ее');
      if (role === 'strip') {
        const t = txt.replace(/\?/g, '!?').replace(/\./g, '!');
        return t.replace(/[а-яА-ЯёЁ]+/g, w => this.styleStripWord(w));
      }
      return txt;
    },

    sayAs(role, txt, onDone) {
      const voiceBtn = document.getElementById('btn-voice');
      const isMuted = (voiceBtn && voiceBtn.innerText.includes('ВЫКЛ')) || !this.voiceOn;
      if (isMuted || !('speechSynthesis' in global)) {
        if (onDone) onDone();
        return;
      }
      global.speechSynthesis.cancel();
      const styledTxt = this.formatSpeech(role, txt);
      const dbVoice = (global.STIKS_DB && global.STIKS_DB.VOICE_CFG && global.STIKS_DB.VOICE_CFG[role]) || null;
      const femRoles = ['tatan', 'strip', 'nanny', 'cashier', 'schoolgirl', 'vet'];
      let cfg = dbVoice || { p: femRoles.includes(role) ? 1.18 : (role === 'kvaz' ? 0.55 : 0.9), r: role === 'kvaz' ? 0.85 : 1.05, pause: 180 };
      const s = this.db && this.db.session;
      if (s && s.players && s.players[s.activeIdx] && role === 'tatan' && (s.players[s.activeIdx].lvl || 0) >= 15 && cfg.p15) {
        cfg = Object.assign({}, cfg, { p: cfg.p15 });
      }
      const queue = [];
      styledTxt.split('|HIC|').forEach((seg, idx, arr) => {
        seg.split('|KPAUSE|').forEach((sub, sIdx, sArr) => {
          sub.split(/([.!?]+|,)/).reduce((acc, cur) => {
            const t = cur.trim();
            if (!t) return acc;
            if (/^[.!?]+$|,$/.test(t)) {
              if (acc.length) acc[acc.length - 1] += t;
            } else acc.push(t);
            return acc;
          }, []).forEach((c, cIdx, cArr) => {
            const isLastK = (sIdx < sArr.length - 1 && cIdx === cArr.length - 1);
            const hasPunct = /[.!?,]+$/.test(c);
            queue.push({ t: c, hic: false, kp: isLastK, pp: hasPunct });
          });
        });
        if (idx < arr.length - 1) queue.push({ t: 'иИииК!', hic: true, kp: false, pp: false });
      });

      const vs = global.speechSynthesis.getVoices().filter(v => v.lang.toLowerCase().includes('ru'));
      const mikh = vs.find(v => /mikhail/i.test(v.name)) || vs.at(0);
      if (cfg.growl) this.playGrowl(Math.min(7, styledTxt.length * 0.07));

      const speakNext = () => {
        const item = queue.shift();
        if (!item) {
          if (onDone) setTimeout(onDone, 350);
          return;
        }
        const u = new SpeechSynthesisUtterance(item.t);
        u.lang = /[a-zA-Z]/.test(item.t) ? 'en-US' : 'ru-RU';
        if (mikh && u.lang === 'ru-RU') u.voice = mikh;
        u.pitch = item.hic ? 1.65 : cfg.p;
        u.rate = item.hic ? 2.50 : cfg.r;
        let pause = cfg.pause || 180;
        if (item.hic) pause = 90;
        else if (item.kp) pause = Math.round(pause * 1.2);
        else if (item.pp && cfg.punctPause) pause = cfg.punctPause;
        u.onend = () => setTimeout(speakNext, pause);
        u.onerror = () => setTimeout(speakNext, pause);
        global.speechSynthesis.speak(u);
      };
      speakNext();
    },

    speakPhrase(p, text, onDone) {
      const role = (p && p.isKvaz) ? 'kvaz' : ((p && (p.asInfected || p.isInfected)) ? 'infected' : ((p && p.arch) || 'kachok'));
      this.sayAs(role, text, onDone);
    },

    isFem(p) {
      if (!p) return false;
      if (p.sex === 'f' || p.gender === 'f' || p.gender === 'female') return true;
      if (p.sex === 'm' || p.gender === 'm' || p.gender === 'male') return false;
      return ['tatan', 'strip', 'nanny', 'cashier', 'schoolgirl', 'vet'].includes(p.arch);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 4 (УРОВНИ И МОСТ СОВМЕСТИМОСТИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    LVL_TABLE: Array.of(
      60, 68, 76, 84, 92, 100, 110, 121, 132, 145, 159,
      175, 192, 211, 231, 255, 279, 307, 338, 372, 409,
      449, 493, 541, 594, 653, 718, 790, 869, 955, 1051,
      1155, 1269, 1397, 1535, 1687, 1855, 2039, 2245, 2469, 2717,
      2989, 3287, 3615, 3975, 4373, 4811, 5291, 5819, 6402, 7042,
      7746, 8521, 9375, 10312, 11344, 12479, 13727, 15102, 16613, 18276
    ),

    _round100(v) {
      return Math.round((Number(v) || 0) * 100) / 100;
    },

    _cleanSporans(obj) {
      if (!obj) return 0;
      const a = Number(obj.spores), b = Number(obj.sporans);
      const va = (isFinite(a) && a >= 0 && a <= 10000000) ? Math.floor(a) : 0;
      const vb = (isFinite(b) && b >= 0 && b <= 10000000) ? Math.floor(b) : 0;
      const val = Math.max(va, vb);
      obj.spores = val;
      return val;
    },

    syncSporans(obj) { return this._cleanSporans(obj); },

    defaultSlots() {
      return { main: null, side: null, melee: null, mag: null, mod: null, meleeMod: null, armor: null, clothes: null, boots: null, bag: null, talisman: null };
    },

    bindHeroCompat(hero) {
      if (!hero || typeof hero !== 'object' || hero._compatBound) return hero;
      Object.defineProperty(hero, '_compatBound', { value: true, enumerable: false, configurable: true });
      if (typeof hero.lvl === 'undefined' && typeof hero.level === 'number') hero.lvl = hero.level;
      if (typeof hero.lvl !== 'number') hero.lvl = 0;
      Object.defineProperty(hero, 'level', {
        configurable: true, enumerable: false,
        get() { return Number(this.lvl || 0); },
        set(v) { this.lvl = Math.max(0, Number(v) || 0); }
      });
      hero.spores = Math.max(Number(hero.spores || 0), Number(hero.sporans || 0));
      Object.defineProperty(hero, 'sporans', {
        configurable: true, enumerable: false,
        get() { return Number(this.spores || 0); },
        set(v) { this.spores = Math.max(0, Math.floor(Number(v) || 0)); }
      });
      if (!Array.isArray(hero.inv)) hero.inv = Array.isArray(hero.inventory) ? hero.inventory : [];
      Object.defineProperty(hero, 'inventory', {
        configurable: true, enumerable: false,
        get() { return this.inv; },
        set(v) { this.inv = Array.isArray(v) ? v : []; }
      });
      if (!hero.slots || typeof hero.slots !== 'object') {
        hero.slots = (hero.equip && typeof hero.equip === 'object') ? hero.equip : this.defaultSlots();
      }
      Object.defineProperty(hero, 'equip', {
        configurable: true, enumerable: false,
        get() { return this.slots; },
        set(v) { if (v && typeof v === 'object') this.slots = v; }
      });
      hero.stats = hero.stats || { str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 };
      ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(sk => {
        if (typeof hero[sk] === 'number' && hero[sk] !== hero.stats[sk]) {
          hero.stats[sk] = Math.max(hero.stats[sk] || 0, hero[sk]);
        }
        Object.defineProperty(hero, sk, {
          configurable: true, enumerable: false,
          get() { return Number((this.stats && this.stats[sk]) || 10); },
          set(v) {
            this.stats = this.stats || { str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 };
            this.stats[sk] = Number(v) || 0;
          }
        });
      });
      return hero;
    },

    bindAllHeroesCompat() {
      if (this.db && this.db.families) {
        Object.keys(this.db.families).forEach(fam => (this.db.families[fam] || []).forEach(h => this.bindHeroCompat(h)));
      }
      if (Array.isArray(this.squad)) this.squad.forEach(h => this.bindHeroCompat(h));
      if (this.db && this.db.session && Array.isArray(this.db.session.players)) {
        this.db.session.players.forEach(h => this.bindHeroCompat(h));
      }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 5 (СТАТЫ, ОПЫТ И УРОВНИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    isRealSporeUnlocked(p) {
      if (!p) return false;
      if (p.asInfected || p.isInfected || p.isKvaz) return true;
      if (p._manualBookRead || p._drankZhivchik) return true;
      if ((p.knowsSpores || p.sporeKnown || p.knowsRecipe) && !p._autoSporeBug) {
        p._manualBookRead = true;
        return true;
      }
      return false;
    },

    isRealSkillUnlocked(p) {
      if (!p) return false;
      if (p.asInfected || p.isInfected) return true;
      if (p._skillSuccessUsed || p.skillRevealed) {
        p._skillSuccessUsed = true;
        p.skillUnlocked = true;
        p.skillRevealed = true;
        return true;
      }
      p.skillUnlocked = false;
      p.skillRevealed = false;
      return false;
    },

    normalizePlayerStats(p) {
      if (!p) return;
      this.bindHeroCompat(p);
      if (!p.stats) p.stats = { str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 };
      p.slots = Object.assign(this.defaultSlots(), p.slots || {});

      const endVal = Number(p.stats.end || 10);
      const strVal = Number(p.stats.str || 10);
      const spiVal = Number(p.stats.spi || 10);
      const isTatan = (p.arch === 'tatan' && !p.asInfected && !p.isKvaz);
      const isKachok = (p.arch === 'kachok' && !p.asInfected && !p.isKvaz);
      const isKvaz = Boolean(p.isKvaz);

      const calcMaxHp = Math.max(10, Math.round((10 + endVal) * (isKvaz ? 1.5 : 1)));
      p.maxHp = calcMaxHp;
      if (!p._hpInit || typeof p.hp !== 'number' || p.hp > p.maxHp) {
        p.hp = p.maxHp;
        p._hpInit = true;
      }
      p.hp = Math.max(0, Math.min(p.maxHp, p.hp));

      p.maxFood = (isTatan ? 240 : (isKvaz ? 150 : 50)) + Math.floor(endVal / 10);
      p.maxWater = (isTatan ? 100 : (isKvaz ? 100 : 50)) + Math.floor(endVal / 10);
      p.maxStamina = 50 + Math.floor(endVal / 5);
      p.maxSpore = 50 + Math.floor(endVal / 10) + Math.floor(spiVal / 10);
      p.maxMana = Math.max(10, Math.round((10 + spiVal * 2) * (isKvaz ? 0.5 : 1)));
      p.maxAp = 6 + Math.floor((Number(p.stats.spd) || 10) / 100);

      if (typeof p.food !== 'number' || p.food > p.maxFood) p.food = p.maxFood;
      if (typeof p.water !== 'number' || p.water > p.maxWater) p.water = p.maxWater;
      if (typeof p.stamina !== 'number' || p.stamina > p.maxStamina) p.stamina = p.maxStamina;
      if (typeof p.spore !== 'number') p.spore = p.maxSpore;
      p.spore = Math.max(0, Math.min(p.maxSpore, p.spore));
      if (typeof p.mana !== 'number' || p.mana > p.maxMana) p.mana = p.maxMana;
      if (typeof p.stepsLeft !== 'number') p.stepsLeft = p.maxAp;
      p.stepsLeft = Math.max(0, Math.min(p.maxAp, p.stepsLeft));

      const carryMult = isKachok ? 3 : (isKvaz ? 2 : 1);
      const bagBonus = p.slots.bag ? (Number(p.slots.bag.bag || p.slots.bag.cap || p.slots.bag.bonus || 15) || 15) : 0;
      p.maxWeight = Math.round(((10 + strVal * 0.1) * carryMult + bagBonus) * 10) / 10;

      if (!Array.isArray(p.inv)) p.inv = [];
      this._cleanSporans(p);
      const spOk = this.isRealSporeUnlocked(p);
      p.knowsSpores = p.sporeKnown = p.knowsRecipe = spOk;
      this.isRealSkillUnlocked(p);
    },

    grantActionXp(p, statKey, baseDelta) {
      if (!p || !statKey || !baseDelta) return 0;
      this.bindHeroCompat(p);
      const archKey = p.isKvaz ? 'kvaz' : (p.asInfected ? 'infected' : p.arch);
      const multObj = (this.ARCHETYPES && this.ARCHETYPES[archKey] && this.ARCHETYPES[archKey].mult) || {};
      let m = Number(multObj[statKey]) || 1;
      if (p.isKvaz && ['str', 'end', 'agi'].includes(statKey)) m += 0.5;
      if (archKey === 'kachok' && (p.lvl || 0) >= 15 && (statKey === 'str' || statKey === 'end')) m = 4;
      if (archKey === 'tatan' && (p.lvl || 0) >= 15 && (statKey === 'agi' || statKey === 'spd') && m < 1) m = 1;
      if (archKey === 'asiat' && (p.lvl || 0) >= 15 && (statKey === 'int' || statKey === 'spi') && m < 1) m = 1;

      const delta = this._round100(baseDelta * m);
      if (delta <= 0) return 0;
      p.stats[statKey] = this._round100((Number(p.stats[statKey]) || 10) + delta);
      this.recalcLevel(p);
      this.normalizePlayerStats(p);
      return delta;
    },

    recalcLevel(p) {
      if (!p || !p.stats) return false;
      let sum = 0;
      ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => { sum += Number(p.stats[k]) || 0; });
      sum = this._round100(sum);
      let newLvl = 0;
      for (let i = 1; i < this.LVL_TABLE.length; i++) {
        if (sum >= this.LVL_TABLE[i]) newLvl = i;
        else break;
      }
      const maxTbl = this.LVL_TABLE[this.LVL_TABLE.length - 1];
      if (sum > maxTbl) {
        let curT = maxTbl, l = this.LVL_TABLE.length - 1;
        while (sum >= Math.round(curT * 1.1)) { curT = Math.round(curT * 1.1); l++; }
        newLvl = l;
      }
      const oldLvl = p.lvl || 0;
      if (newLvl > oldLvl) {
        p.lvl = newLvl;
        if (newLvl >= 15 && !p.darUnlocked) {
          p.darUnlocked = true;
          const aInfo = (this.ARCHETYPES && this.ARCHETYPES[p.arch]) || {};
          this.log('🌟 ' + p.name + ' достиг 15 ур. и раскрыл талант: ' + (aInfo.dar15 || 'Пробуждение') + '!');
        }
        this.log('⬆️ Уровень повышен! ' + p.name + ' теперь Ур.' + newLvl + ' (сумма: ' + sum + ').');
      }
      if (typeof this.checkThresholdAwakening === 'function') this.checkThresholdAwakening(p);
      return newLvl > oldLvl;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 6A (АРХЕТИПЫ И ПОРТРЕТЫ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  STIKS.ARCHETYPES = {
    surgeon:    { name: 'Хирург', sex: 'm', img: 'img/surgeon.jpg', ico: '🔪', skill: 'Точный разрез', skillType: 'active', phrase: 'Скальпель, зажим... готово!', affinity: 'stone_skin', dar15: 'Каменная кожа', stats: { str: 8, agi: 14, spd: 9, end: 9, int: 14, spi: 6 }, mult: { str: 0.5, agi: 2, spd: 1, end: 1, int: 2.5, spi: 1 }, hint: 'Осматривает ладони, проверяя стерильность.' },
    asiat:      { name: 'Подозрительно знакомый азиат', sex: 'm', img: 'img/asiat.jpeg', ico: '🥋', skill: 'Акробатический уход', skillType: 'active', phrase: 'Йа сейчас кое-что учужу!', affinity: 'healer', dar15: 'Знахарь', stats: { str: 8, agi: 18, spd: 12, end: 10, int: 6, spi: 6 }, mult: { str: 1, agi: 3, spd: 1, end: 1, int: 0.5, spi: 0.5 }, hint: 'Пружинит на носках, оценивая высоту препятствий.' },
    schoolgirl: { name: 'Школьница', sex: 'f', img: 'img/scoolgerl.jpg', ico: '📢', skill: 'Крик ультразвука', skillType: 'active', phrase: 'АААААА! НЕ ПОДХОДИ!', affinity: 'clockstopper', dar15: 'Клокстопер', stats: { str: 6, agi: 14, spd: 15, end: 7, int: 10, spi: 8 }, mult: { str: 0.5, agi: 2, spd: 2.5, end: 0.5, int: 1.5, spi: 1.5 }, hint: 'Нервно поправляет лямку рюкзака.' },
    nanny:      { name: 'Воспитательница', sex: 'f', img: 'img/vospit.jpg', ico: '☝️', skill: 'Строгий выговор', skillType: 'active', phrase: 'А НУ-КА ПРЕКРАТИЛИ БЕЗОБРАЗИЕ!', affinity: 'stealth', dar15: 'Скрыт', stats: { str: 7, agi: 10, spd: 10, end: 11, int: 11, spi: 11 }, mult: { str: 0.5, agi: 1, spd: 1, end: 1.5, int: 1.5, spi: 2.5 }, hint: 'Окидывает окрестности строгим взглядом.' },
    alkash:     { name: 'Алкаш', sex: 'm', img: 'img/alkash.jpg', ico: '🍾', skill: 'Пьяный кулак', skillType: 'active', phrase: 'ИК! СЕЙЧАС ПОКАЖУ МАСТЕР-КЛАСС!', affinity: 'fire_master', dar15: 'Мастер огня', stats: { str: 10, agi: 7, spd: 8, end: 16, int: 5, spi: 14 }, mult: { str: 1.5, agi: 0.5, spd: 0.5, end: 2.5, int: 0.5, spi: 1.5 }, hint: 'Принюхивается к воздуху и хлопает по карманам.' },
    cashier:    { name: 'Кассирша', sex: 'f', img: 'img/cashier.jpg', ico: '🧾', skill: 'Галя, у нас отмена!', skillType: 'trigger', phrase: 'ГАЛЯ, У НАС ОТМЕНА!', affinity: 'sonic', dar15: 'Соник', stats: { str: 8, agi: 11, spd: 11, end: 11, int: 10, spi: 9 }, mult: { str: 0.5, agi: 1.5, spd: 1.5, end: 1.5, int: 1.5, spi: 1.5 }, hint: 'С ледяным спокойствием смотрит в пустоту.' },
    gigolo:     { name: 'Жиголо', sex: 'm', img: 'img/gigalo.jpg', ico: '🌹', skill: 'Обезоруживающий шарм', skillType: 'active', phrase: 'Не стоит так нервничать, крошка!', affinity: 'mentalist', dar15: 'Менталист', stats: { str: 9, agi: 12, spd: 12, end: 9, int: 9, spi: 9 }, mult: { str: 1, agi: 2, spd: 2, end: 1, int: 1.5, spi: 2 }, hint: 'Поправляет воротник и криво усмехается.' },
    tatan:      { name: 'Татань', sex: 'f', img: 'img/tatan.jpg', ico: '🫰', skill: 'По щелчку в три пятнадцать', skillType: 'active', phrase: 'ПО ЩЕЛЧКУ В ТРИ ПЯТНАДЦАТЬ! ВСЕМ СТОЯТЬ!', affinity: 'nymph', dar15: 'Нимфа', stats: { str: 15, agi: 6, spd: 7, end: 14, int: 10, spi: 8 }, mult: { str: 3, agi: 0.5, spd: 0.5, end: 2, int: 1, spi: 1 }, hint: 'Дергает себя за волосы и рычит от злости.' },
    prof:       { name: 'Профессор', sex: 'm', img: 'img/prof.jpg', ico: '🪄', skill: 'Магнификус мэджик', skillType: 'active', phrase: 'looks like magnificus magic', affinity: 'gigolo_gift', dar15: 'Жиголо', stats: { str: 6, agi: 8, spd: 8, end: 6, int: 20, spi: 12 }, mult: { str: 0.5, agi: 0.5, spd: 0.5, end: 0.5, int: 3, spi: 2 }, hint: 'Протирает несуществующие очки и бормочет формулы.' },
    psih:       { name: 'Военный психолог', sex: 'both', img: 'img/Psihm.jpg', imgM: 'img/Psihm.jpg', imgF: 'img/Psihf.jpeg', ico: '🧠', skill: 'Холодный анализ', skillType: 'active', phrase: 'Психологический профиль цели вскрыт!', affinity: 'illusionist', dar15: 'Иллюзионист', stats: { str: 8, agi: 10, spd: 10, end: 10, int: 11, spi: 11 }, mult: { str: 0.8, agi: 1.2, spd: 1.2, end: 1.2, int: 2, spi: 2.5 }, hint: 'Выравнивает дыхание и сканирует сектор.' },
    strip:      { name: 'Стриптизёрша', sex: 'f', img: 'img/strip.jpg', ico: '💃', skill: 'Ослепляющий пируэт', skillType: 'active', phrase: 'СМОТРИ СЮДА, КРАСАВЧИК!', affinity: 'tank', dar15: 'Танк', stats: { str: 7, agi: 19, spd: 16, end: 8, int: 5, spi: 5 }, mult: { str: 0.5, agi: 2.5, spd: 2.5, end: 1, int: 1, spi: 1 }, hint: 'Делает плавную растяжку и хищно прищуривается.' },
    vet:        { name: 'Ветеринар', sex: 'f', img: 'img/vetgirl.jpg', ico: '💉', skill: 'Успокаивающий укол', skillType: 'active', phrase: 'А ну-ка дай лапу!', affinity: 'sense', dar15: 'Сенс', stats: { str: 7, agi: 11, spd: 11, end: 10, int: 12, spi: 9 }, mult: { str: 0.5, agi: 1.5, spd: 1.5, end: 1.5, int: 2.5, spi: 1.5 }, hint: 'Прислушивается к рыку тварей Улья.' },
    kachok:     { name: 'Качок', sex: 'm', img: 'img/kachok.jpeg', ico: '💪', skill: 'Прямиком в ад', skillType: 'active', phrase: 'ПРЯМИКОМ В АД! ННАХХ!!!', affinity: 'ice_master', dar15: 'Мастер льда', stats: { str: 22, agi: 9, spd: 5, end: 18, int: 1, spi: 5 }, mult: { str: 3, agi: 1, spd: 0.5, end: 3, int: 0.2, spi: 1 }, hint: 'Сжимает кулаки и хрустит костяшками.' },
    infected:   { name: 'Особый заражённый', sex: 'm', img: 'img/infected.jpg', ico: '☣️', skill: 'Ярость Улья', skillType: 'active', phrase: 'КРРРРОВЬ И ПЛОТЬ!', affinity: 'vaishnavism', dar15: 'Дары Улья', stats: { str: 14, agi: 14, spd: 14, end: 14, int: 2, spi: 2 }, mult: { str: 2, agi: 2, spd: 2, end: 2, int: 0.5, spi: 1 }, hint: 'С глухим рыком чует живую плоть.' },
    kvaz:       { name: 'Кваз (мутант Улья)', sex: 'both', img: 'img/Kvazm.jpg', imgM: 'img/Kvazm.jpg', imgF: 'img/Kvazf.jpg', ico: '👹', skill: 'Рёв Кваза', skillType: 'active', phrase: 'РРРРААААГХ! РАЗОРВУ!', affinity: 'gigantism', dar15: 'Мутация Улья', stats: { str: 26, agi: 22, spd: 20, end: 26, int: 12, spi: 14 }, mult: { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 1.5, spi: 1.5 }, hint: 'Тяжело дышит и сжимает мускулистые лапы.' }
  };

  STIKS.resolvePortrait = function(p) {
    if (!p) return 'img/kachok.jpeg';
    const isF = this.isFem(p);
    if (p.isKvaz || p.form === 'kvaz') return isF ? 'img/Kvazf.jpg' : 'img/Kvazm.jpg';
    if (p.asInfected || p.isInfected || p.arch === 'infected') return 'img/infected.jpg';
    const key = p.arch || 'kachok';
    if (key === 'psih') return isF ? 'img/Psihf.jpeg' : 'img/Psihm.jpg';
    const a = this.ARCHETYPES[key];
    return (a && a.img) || (isF ? 'img/tatan.jpg' : 'img/kachok.jpeg');
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 6B (ДАРЫ УЛЬЯ 1–8)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  STIKS.DARS = STIKS.DARS || {};

  Object.assign(STIKS.DARS, {
    stone_skin: { pool: 'human', name: 'Каменная кожа', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассивно: +1.0 -> +3.9 к рангу брони (+0.1 за уровень).', branches: [
      { id: 'b1', name: 'Временная неуязвимость', type: 'active', mana1: 50, mana30: 10, desc: 'Игнорирует 1 -> 7 входящих ударов.' },
      { id: 'b2', name: 'Отрядный щит', type: 'active', mana1: 60, mana30: 10, desc: 'Поглощает урон по себе и союзникам.' },
      { id: 'b3', name: 'Колючая стена', type: 'active', mana1: 50, mana30: 10, desc: 'Герой получает 10% урона, ближний бой возвращает 200% -> 350%.' }
    ]},
    healer: { pool: 'human', name: 'Знахарь', type: 'active', mana1: 40, mana30: 10, desc: 'Исцеляет себя и союзников на 25% -> 100% ОЗ.', branches: [
      { id: 'b1', name: 'Мастер усиления', type: 'active', mana1: 100, mana30: 10, desc: '+1 ур. к случайному Дару (1 раз за рейд/уровень).' },
      { id: 'b2', name: 'Ветка поддержки', type: 'active', mana1: 10, mana30: 2, desc: 'Режет урон по отряду и повышает урон на 10% -> 50%.' },
      { id: 'b3', name: 'Ветка любимчика', type: 'active', mana1: 40, mana30: 10, desc: 'Укрощает или приручает заражённых (до 10 питомцев).' }
    ]},
    clockstopper: { pool: 'human', name: 'Клокстопер', type: 'active', cap: 20, mana1: 100, mana30: 15, desc: 'Кап 20 ур.: 4 -> 15 безответных ударов без контрудара.', branches: [
      { id: 'b1', name: 'Ножи-ракеты', type: 'active', mana1: 45, mana30: 10, desc: 'Залп 2 -> 8 ножей с пробитием брони.' },
      { id: 'b2', name: 'Скачок без ОХ', type: 'active', mana1: 40, mana30: 10, desc: 'Перемещение на 2 -> 8 шагов за 0 ОХ.' },
      { id: 'b3', name: 'Сумасшедшее уклонение', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассив: +20% -> +80% к шансу уклонения.' },
      { id: 'b4', name: 'Избегание смерти', type: 'trigger', mana1: 50, mana30: 15, desc: 'Триггер: спасает от смерти, оставляя 10% -> 40% ОЗ.' }
    ]},
    stealth: { pool: 'human', name: 'Скрыт', type: 'active', mana1: 50, mana30: 1, desc: 'Невидимость на карте, обыск нычек и сбор споранов.', branches: [
      { id: 'b1', name: 'Общий скрыт', type: 'active', mana1: 50, mana30: 10, desc: 'Укрывает отряд от агра в радиусе 2 -> 10 кл.' },
      { id: 'b2', name: 'Призрак', type: 'active', mana1: 50, mana30: 10, desc: '-90% меткости врагов и иммунитет к физ. атакам.' },
      { id: 'b3', name: 'Бесплотность', type: 'active', mana1: 50, mana30: 10, desc: 'Проход сквозь препятствия за 3 ОХ.' }
    ]},
    fire_master: { pool: 'human', name: 'Мастер огня', type: 'active', mana1: 50, mana30: 10, desc: 'Огненный залп без потери атаки (300% -> 500%).', branches: [
      { id: 'b1', name: 'Огненный щит', type: 'active', mana1: 50, mana30: 5, desc: '-50% входящего урона, ответный ожог 150% -> 250%.' },
      { id: 'b2', name: 'Стена огня', type: 'active', mana1: 50, mana30: 10, desc: 'Преграда на 1 -> 5 кл. (отброс или урон 33% -> 75% ОЗ).' },
      { id: 'b3', name: 'Друг огня', type: 'passive', mana1: 0, mana30: 0, desc: 'Поглощает 80% -> 100% огня и лечится от него.' }
    ]},
    sonic: { pool: 'human', name: 'Соник', type: 'active', mana1: 100, mana30: 10, desc: 'Оглушение врагов на 1..3 раунда или акустический урон.', branches: [
      { id: 'b1', name: 'Купол тишины', type: 'passive', mana1: 0, mana30: 0, desc: 'Бесшумный бег и глушение звуков отряда.' },
      { id: 'b2', name: 'Эхолокатор', type: 'active', mana1: 50, mana30: 10, desc: 'Вскрывает засады и указывает на ценный лут.' },
      { id: 'b3', name: 'Инфразвук', type: 'active', mana1: 60, mana30: 10, desc: 'Сжигает ОХ врагов до 0 + статус «Вонь».' }
    ]},
    mentalist: { pool: 'human', name: 'Менталист', type: 'active', mana1: 100, mana30: 10, desc: 'Подавляет волю врага на 1..3 раунда и забирает ход.', branches: [
      { id: 'b1', name: 'Ментальный барьер', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассив: 50% -> 100% защита от дебаффов и пси-атак.' },
      { id: 'b2', name: 'Активная глушилка', type: 'active', mana1: 30, mana30: 1, desc: 'Подавляет Дары в радиусе 2 -> 10 кл.' },
      { id: 'b3', name: 'Бу!', type: 'active', mana1: 60, mana30: 10, desc: 'Вызывает паническое бегство или подчинение врага.' }
    ]},
    nymph: { pool: 'human', name: 'Нимфа', type: 'passive', mana1: 0, mana30: 0, desc: 'Лояльные бьют слабее/прикрывают на 30%, нелояльные бьют сильнее.', branches: [
      { id: 'b1', name: 'Подчинение', type: 'active', mana1: 100, mana30: 10, desc: 'Стравливает половины врагов насмерть.' },
      { id: 'b2', name: 'Песнь сирены', type: 'active', mana1: 50, mana30: 5, desc: 'Приманивает группу и приручает одного с начала боя.' },
      { id: 'b3', name: 'Томный взгляд', type: 'active', mana1: 50, mana30: 10, desc: 'Оглушает половину врагов и режет меткость остальным.' }
    ]}
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 6C (ДАРЫ УЛЬЯ 9–16)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  STIKS.DARS = STIKS.DARS || {};

  Object.assign(STIKS.DARS, {
    gigolo_gift: { pool: 'human', name: 'Жиголо', type: 'passive', mana1: 0, mana30: 0, desc: 'Зеркало Нимфы, взаимный иммунитет с Нимфой.', branches: [
      { id: 'b1', name: 'Соблазнение', type: 'active', mana1: 100, mana30: 10, desc: 'Стравливает половины врагов насмерть.' },
      { id: 'b2', name: 'Зов хищника', type: 'active', mana1: 50, mana30: 5, desc: 'Приманивает группу и приручает одного с начала боя.' },
      { id: 'b3', name: 'Роковая ухмылка', type: 'active', mana1: 50, mana30: 10, desc: 'Оглушает половину врагов и режет меткость остальным.' }
    ]},
    illusionist: { pool: 'human', name: 'Иллюзионист', type: 'active', mana1: 100, mana30: 10, desc: 'Бросок 36 карт веером (0.5-5% -> 1.5-15% урона за карту).', branches: [
      { id: 'b1', name: 'Фокусник', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассив: +25% -> +50% анти-пси и шанс доп. лута.' },
      { id: 'b2', name: 'Распили меня полностью', type: 'active', mana1: 100, mana30: 10, desc: 'Входящий ближний удар лечит 10% -> 25% ОЗ.' },
      { id: 'b3', name: 'Жонглёр', type: 'active', mana1: 100, mana30: 10, desc: 'Отражает дальнобойный снаряд обратно во врага.' }
    ]},
    tank: { pool: 'human', name: 'Танк', type: 'trigger', mana1: 25, mana30: 5, desc: 'Авто-щит: поглощает удары >= 10% ОЗ за счёт маны.', branches: [
      { id: 'b1', name: 'Бывалый танкист', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассив: 50% -> 100% иммунитет к оглушению и слепоте.' },
      { id: 'b2', name: 'Грязь — это загар', type: 'active', mana1: 0, mana30: 0, desc: 'Ползком = скрыт за 2 ОХ/кл.' },
      { id: 'b3', name: 'Танкам дорога не нужна', type: 'active', mana1: 50, mana30: 0, desc: 'Проламывает проход сквозь препятствие (до 3 за рейд).' }
    ]},
    sense: { pool: 'human', name: 'Сенс', type: 'active', mana1: 50, mana30: 5, desc: 'Пеленг живых целей и Скрытов в радиусе 8 -> 20 кл.', branches: [
      { id: 'b1', name: 'Чувствительность', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассив: 50% -> 100% анти-слепота и 25% -> 50% анти-пси.' },
      { id: 'b2', name: 'Знание сути', type: 'active', mana1: 50, mana30: 5, desc: 'Бой без траты атаки: +50% -> +200% к меткости, урону и уклонению.' },
      { id: 'b3', name: 'Знаток восприятия', type: 'active', mana1: 50, mana30: 10, desc: 'Оставляет 1 -> 3 куклы-приманки, отвлекающие 50% атак.' }
    ]},
    ice_master: { pool: 'human', name: 'Мастер льда', type: 'active', mana1: 50, mana30: 10, desc: 'Ледяной залп без потери атаки (220% -> 400%) + обморожение.', branches: [
      { id: 'b1', name: 'Ледяной панцирь', type: 'active', mana1: 50, mana30: 5, desc: '-50% входящего урона, ответный крио-урон 120% -> 220%.' },
      { id: 'b2', name: 'Гололёд', type: 'active', mana1: 50, mana30: 10, desc: 'Наледь на 1 -> 5 кл.: срыв ОХ и перелом у врагов.' },
      { id: 'b3', name: 'Хладнокровие', type: 'passive', mana1: 0, mana30: 0, desc: 'Пассив: 80% -> 100% анти-лёд + 20% -> 50% анти-огонь.' }
    ]},
    vaishnavism: { pool: 'infected', name: 'Приступ вайшнавизма', type: 'passive', mana1: 0, mana30: 0, desc: 'Отказ от плоти, x2 сытости от еды и +Инт/Дух.', branches: [
      { id: 'b1', name: 'Харе Кришна, чувак!', type: 'active', mana1: 40, mana30: 10, desc: 'Подчиняет ИИ-иммунного в свиту (1 -> 3 питомца).' },
      { id: 'b2', name: 'Человеческая суть', type: 'active', mana1: 40, mana30: 10, desc: 'Применяет случайный человеческий боевой Дар или даёт ярость.' },
      { id: 'b3', name: 'Нечеловеческая предусмотрительность', type: 'active', mana1: 10, mana30: 1, desc: '+40% -> +80% устойчивость ко всем дебаффам и контролю.' }
    ]},
    gigantism: { pool: 'infected', name: 'Гигантизм', type: 'passive', mana1: 0, mana30: 0, desc: '50% шанс перебросить прирост стата в Силу/Выносливость x2 -> x4.', branches: [
      { id: 'b1', name: 'Танк (Гигант)', type: 'trigger', mana1: 25, mana30: 5, desc: 'Поглощает пробивший защиту удар за ману.' },
      { id: 'b2', name: 'Голод гиганта', type: 'active', mana1: 50, mana30: 10, desc: '150% -> 300% урона, фатальный удар лечит 10% -> 50% ОЗ.' },
      { id: 'b3', name: 'Чудовищная регенерация', type: 'active', mana1: 50, mana30: 10, desc: 'Восполняет 5% -> 25% ОЗ за раунд (2 -> 6 раундов).' }
    ]},
    hive_child: { pool: 'infected', name: 'Дитя Улья', type: 'passive', mana1: 0, mana30: 0, desc: 'Стая до 10 заражённых (в бою 5 сильнейших).', branches: [
      { id: 'b1', name: 'Активная маскировка', type: 'active', mana1: 35, mana30: 10, desc: 'Скрывает хозяина за спиной стаи, удар исподтишка 200%.' },
      { id: 'b2', name: 'Родная среда', type: 'active', mana1: 30, mana30: 5, desc: 'Игнорирование препятствий и скрытие внутри них.' },
      { id: 'b3', name: 'Аура ужаса', type: 'active', mana1: 50, mana30: 10, desc: 'Вводит врагов в транс в радиусе 3 -> 6 кл.' }
    ]}
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 9 (РУЛЕТКА ПРОБУЖДЕНИЯ ДАРОВ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    getAllGiftsMap() {
      return this.DARS || {};
    },

    calcGiftScale(lvl, v1, v30, cap) {
      const maxL = cap || 30;
      const c = Math.max(1, Math.min(maxL, Number(lvl) || 1));
      if (c === 1) return v1;
      const t = (c - 1) / Math.max(1, maxL - 1);
      return Number((v1 + (v30 - v1) * t).toFixed(2));
    },

    calcAnchorMana(hero, pct) {
      if (!pct || pct <= 0) return 0;
      const maxM = (hero && hero.maxMana) ? Number(hero.maxMana) : 20;
      return Math.max(1, Math.round(maxM * (pct / 100)));
    },

    _pickWeightedRootGift(hero) {
      const db = this.DARS || {};
      const owned = (hero && hero.gifts) ? hero.gifts : {};
      const isInfOnly = Boolean(hero && (hero.isInfected || hero.asInfected) && !hero.isKvaz && !hero.isImennoi);
      const pool = Object.keys(db).map(k => Object.assign({ id: k }, db[k])).filter(g => {
        if (!g || owned[g.id]) return false;
        if (isInfOnly) return g.pool === 'infected';
        if (hero && hero.isKvaz) return true;
        return g.pool === 'human';
      });
      if (!pool.length) return null;
      const archKey = hero ? (hero.origArch || hero.arch) : null;
      const favId = (this.ARCHETYPES && archKey && this.ARCHETYPES[archKey]) ? this.ARCHETYPES[archKey].affinity : null;
      let totalW = 0;
      const weighted = pool.map(g => {
        const w = (g.id === favId) ? 1.6 : 1.0;
        totalW += w;
        return { g, w };
      });
      let r = Math.random() * totalW;
      for (let i = 0; i < weighted.length; i++) {
        r -= weighted[i].w;
        if (r <= 0) return weighted[i].g;
      }
      return weighted[weighted.length - 1].g;
    },

    rollHiveRoulette(hero, source, baseStartLvl) {
      if (!hero) return { type: 'none', msg: '' };
      this.bindHeroCompat(hero);
      hero.gifts = hero.gifts || {};
      const db = this.DARS || {};
      const rootIds = Object.keys(hero.gifts).filter(id => db[id]);
      const K = rootIds.length;
      const isThreshold = (source === 'threshold');
      const gainLvl = isThreshold ? 1 : (source === 'white' ? 30 : (source === 'black' ? 10 : (source === 'red' ? 5 : 7)));
      const startLvl = isThreshold ? 1 : (baseStartLvl || 1);

      let res = null;
      const availNew = this._pickWeightedRootGift(hero);
      const dropNew = (K === 0) ? 1.0 : (availNew ? Math.max(0.10, 0.40 - (K - 1) * 0.10) : 0);
      const dropGrow = (1.0 - dropNew) / 2;
      const r = Math.random();

      if (r < dropNew && availNew) {
        const anchor = this.calcAnchorMana(hero, availNew.mana1 || 0);
        hero.gifts[availNew.id] = { lvl: startLvl, level: startLvl, manaAnchor: anchor, branches: {} };
        res = { type: 'new', giftId: availNew.id, lvl: startLvl, msg: 'Пробуждён новый Дар Улья: «' + availNew.name + '» (' + startLvl + ' ур.)!' };
      } else if (r < dropNew + dropGrow && K > 0) {
        const units = [];
        rootIds.forEach(gid => {
          units.push({ kind: 'root', gid });
          Object.keys(hero.gifts[gid].branches || {}).forEach(bk => units.push({ kind: 'branch', gid, bk }));
        });
        const u = units[Math.floor(Math.random() * units.length)];
        const gMeta = db[u.gid];
        if (u.kind === 'root') {
          const cap = gMeta.cap || 30;
          const nextL = Math.min(cap, Number(hero.gifts[u.gid].lvl || 1) + gainLvl);
          hero.gifts[u.gid].lvl = hero.gifts[u.gid].level = nextL;
          res = { type: 'grow', giftId: u.gid, lvl: nextL, msg: 'Дар «' + gMeta.name + '» усилен до ' + nextL + ' ур.!' };
        } else {
          const bMeta = (gMeta.branches || []).find(b => b.id === u.bk) || { name: u.bk };
          const curB = hero.gifts[u.gid].branches[u.bk];
          const nextBL = Math.min(30, Number((curB && curB.lvl) || curB || 1) + gainLvl);
          hero.gifts[u.gid].branches[u.bk] = { lvl: nextBL, level: nextBL, manaAnchor: (curB && curB.manaAnchor) || 0 };
          res = { type: 'grow', giftId: u.gid, branchKey: u.bk, lvl: nextBL, msg: 'Ветка «' + bMeta.name + '» (' + gMeta.name + ') усилена до ' + nextBL + ' ур.!' };
        }
      } else if (K > 0) {
        const rGid = rootIds[Math.floor(Math.random() * rootIds.length)];
        const rMeta = db[rGid];
        const ownedBrs = hero.gifts[rGid].branches || {};
        const closed = (rMeta.branches || []).filter(b => !ownedBrs[b.id]);
        if (closed.length > 0) {
          const pickB = closed[Math.floor(Math.random() * closed.length)];
          const anchor = this.calcAnchorMana(hero, pickB.mana1 || 0);
          ownedBrs[pickB.id] = { lvl: startLvl, level: startLvl, manaAnchor: anchor };
          res = { type: 'branch', giftId: rGid, branchKey: pickB.id, lvl: startLvl, msg: 'Открыта ветка Дара «' + rMeta.name + '»: «' + pickB.name + '» (' + startLvl + ' ур.)!' };
        } else {
          const bonus = Math.max(1, Math.floor(gainLvl / 2));
          Object.keys(ownedBrs).forEach(bk => {
            const nl = Math.min(30, Number(ownedBrs[bk].lvl || 1) + bonus);
            ownedBrs[bk] = { lvl: nl, level: nl, manaAnchor: (ownedBrs[bk] && ownedBrs[bk].manaAnchor) || 0 };
          });
          res = { type: 'grow', giftId: rGid, msg: 'Все ветки Дара «' + rMeta.name + '» усилены на +' + bonus + ' ур.!' };
        }
      } else {
        return { type: 'none', msg: 'Все доступные Дары уже открыты.' };
      }

      if (res && res.msg) {
        this.log('🧬 ' + res.msg);
        if (typeof this.showGiftAwakenedModal === 'function') {
          this.showGiftAwakenedModal(hero, res);
        }
      }
      return res;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 10 (ПОРОГИ ПРОБУЖДЕНИЯ И ЖЕМЧУГ УЛЬЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    checkThresholdAwakening(hero) {
      if (!hero) return null;
      this.bindHeroCompat(hero);
      const lvl = Number(hero.lvl || 0);
      const isInf = Boolean(hero.isInfected || hero.asInfected);
      const schedule = isInf
        ? Array.of(20, 21, 31, 37, 41, 50, 61)
        : Array.of(15, 30, 45, 60);
      hero.awakenedThresholds = hero.awakenedThresholds || {};
      const pending = schedule.filter(th => lvl >= th && !hero.awakenedThresholds[String(th)]);
      if (!pending.length) return null;
      let last = null;
      pending.forEach(th => {
        hero.awakenedThresholds[String(th)] = true;
        last = this.rollHiveRoulette(hero, 'threshold', 1);
      });
      return last;
    },

    usePearl(p, color) {
      if (!p) return;
      this.bindHeroCompat(p);
      const c = String(color || '').toLowerCase();
      if (c === 'white' || c === 'белый') {
        p.isKvaz = false;
        p.isInfected = false;
        p.asInfected = false;
        p.isImennoi = true;
        this.log('⚪ Белый жемчуг очистил кровь! Присвоен статус Именного с сохранением всей силы!');
        this.rollHiveRoulette(p, 'white', 30);
        return;
      }
      const isBlack = (c === 'black' || c === 'черный' || c === 'чёрный');
      const r = Math.random() * 100;
      const kvazChance = isBlack ? 25 : 8;
      const infChance = isBlack ? 5 : 2;
      if (!p.isKvaz && !p.isImennoi && r < kvazChance) {
        p.isKvaz = true;
        ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => { p.stats[k] = (p.stats[k] || 10) + 12; });
        this.log('☣️ МУТАЦИЯ: ' + p.name + ' стал КВАЗОМ!');
      } else if (!p.isInfected && !p.isKvaz && !p.isImennoi && r < kvazChance + infChance) {
        p.asInfected = p.isInfected = true;
        p.arch = 'infected';
        this.log('🧟 ОБРАЩЕНИЕ: ' + p.name + ' стал ОСОБЫМ ЗАРАЖЁННЫМ!');
      }
      this.rollHiveRoulette(p, isBlack ? 'black' : 'red', isBlack ? 10 : 5);
      this.recalcLevel(p);
      this.normalizePlayerStats(p);
    },

    showGiftAwakenedModal(hero, info) {
      if (typeof document === 'undefined' || !document.body) return;
      const old = document.getElementById('stiks-gift-awake-modal');
      if (old) old.remove();
      const gMeta = (info && info.giftId && this.DARS && this.DARS[info.giftId]) || null;
      const ov = document.createElement('div');
      ov.id = 'stiks-gift-awake-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,6,5,0.92);z-index:9950;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f0e6e6;';
      ov.innerHTML = '<div style="width:100%;max-width:390px;background:#1a1012;border:2px solid #f59e0b;border-radius:10px;padding:14px;">' +
        '<div style="text-align:center;color:#fbbf24;font-weight:bold;font-size:14px;margin-bottom:8px;">🧬 ПРОБУЖДЕНИЕ ДАРА УЛЬЯ!</div>' +
        '<div style="background:#161218;border:1px solid #5c3a6e;padding:9px;border-radius:6px;font-size:12px;margin-bottom:8px;">' + (info.msg || '') + '</div>' +
        (gMeta ? '<div style="font-size:11px;color:#cbd5e1;margin-bottom:10px;">' + gMeta.desc + '</div>' : '') +
        '<button class="btn btn-primary" style="width:100%;padding:8px;" onclick="document.getElementById(\'stiks-gift-awake-modal\').remove()">Принять силу Улья ▶</button></div>';
      document.body.appendChild(ov);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 11 (СЕМЬИ, ПЕРСОНАЖИ, ОТРЯД И ПАУЗА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    exportSave() {
      const cur = JSON.stringify(this.db);
      const d = prompt('Скопируйте код сохранения или вставьте чужой:', cur);
      if (d && d !== cur) {
        try {
          const parsed = JSON.parse(d);
          if (parsed && typeof parsed === 'object') {
            this.db = Object.assign({ families: {}, session: null }, parsed);
            this.saveDB();
            location.reload();
          }
        } catch (e) { alert('Ошибка кода сохранения'); }
      }
    },

    addFamily() {
      const el = document.getElementById('new-fam');
      const val = el ? el.value.trim() : '';
      if (!val) return;
      if (!this.db.families[val]) this.db.families[val] = [];
      this.activeFamily = val;
      if (el) el.value = '';
      this.saveDB();
      if (this.renderLobby) this.renderLobby();
    },

    selectFamily(f) {
      this.activeFamily = f;
      if (this.renderLobby) this.renderLobby();
    },

    addHero() {
      if (!this.activeFamily) return;
      const inp = document.getElementById('hero-name');
      const sexEl = document.getElementById('hero-sex');
      const name = inp ? inp.value.trim() : '';
      if (!name) { this.log('Введите имя персонажа.'); return; }
      const sex = sexEl ? sexEl.value : 'm';
      const archs = this.ARCHETYPES || {};
      const pool = Object.keys(archs).filter(k => k !== 'infected' && k !== 'kvaz' && (archs[k].sex === 'both' || archs[k].sex === sex));
      const chosen = pool[Math.floor(Math.random() * pool.length)] || (sex === 'f' ? 'tatan' : 'kachok');
      const aObj = archs[chosen] || { stats: { str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 } };
      const st = Object.assign({ str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 }, aObj.stats || {});
      const hero = {
        uid: 'h_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
        family: this.activeFamily, name, sex, arch: chosen, origArch: chosen,
        lvl: 0, status: 'ready', isInfected: false, asInfected: false, isKvaz: false,
        stats: st, actionsCount: 0, skillUnlocked: false, darUnlocked: false,
        knowsSpores: false, sporeKnown: false, knowsRecipe: false, missionsDone: 0,
        spores: 0, sporans: 0, hp: 10 + Number(st.end || 10), maxHp: 10 + Number(st.end || 10),
        inv: [], stash: [], slots: this.defaultSlots(), gifts: {}
      };
      this.normalizePlayerStats(hero);
      this.db.families[this.activeFamily].push(hero);
      if (inp) inp.value = '';
      this.saveDB();
      this.log(`Создан персонаж: ${this.activeFamily} ${name} (${sex === 'f' ? 'Жен.' : 'Муж.'}).`);
      if (this.renderLobby) this.renderLobby();
    },

    resetDeadHero(fam, idx) {
      const hr = this.db && this.db.families && this.db.families[fam] && this.db.families[fam][idx];
      if (!hr) return;
      const archs = this.ARCHETYPES || {};
      const targetArch = (hr.origArch && hr.origArch !== 'infected' && archs[hr.origArch]) ? hr.origArch : (hr.sex === 'f' ? 'tatan' : 'kachok');
      const baseStats = (archs[targetArch] && archs[targetArch].stats) ? Object.assign({}, archs[targetArch].stats) : { str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 };
      Object.assign(hr, { arch: targetArch, origArch: targetArch, isInfected: false, asInfected: false, isKvaz: false, status: 'ready', lvl: 0, skillUnlocked: false, darUnlocked: false, stats: baseStats, inv: [], slots: this.defaultSlots(), gifts: {}, _hpInit: false });
      this.normalizePlayerStats(hr);
      this.squad = (this.squad || []).filter(s => s.uid !== hr.uid);
      this.saveDB();
      this.log(`🔄 Персонаж ${hr.name} обнулён до 0 ур.`);
      if (this.renderLobby) this.renderLobby();
    },

    delHero(fam, idx) {
      if (confirm('Точно удалить персонажа навсегда?')) {
        const h = this.db.families[fam][idx];
        if (h) this.squad = this.squad.filter(s => s.uid !== h.uid);
        this.db.families[fam].splice(idx, 1);
        this.saveDB();
        if (this.renderLobby) this.renderLobby();
      }
    },

    unlockHero(fam, idx) {
      const h = this.db && this.db.families && this.db.families[fam] && this.db.families[fam][idx];
      if (!h) return;
      if (h.status === 'dead') { this.resetDeadHero(fam, idx); return; }
      h.status = 'ready';
      this.saveDB();
      if (this.renderLobby) this.renderLobby();
    },

    toggleSquad(fam, idx, forceInfected) {
      const h = this.db && this.db.families && this.db.families[fam] && this.db.families[fam][idx];
      if (!h || this.squad.some(s => s.uid === h.uid)) return;
      if (this.squad.some(s => String(s.family || '').trim().toLowerCase() === String(fam || '').trim().toLowerCase())) {
        this.log('🚫 Правило Фамилий: в рейд может выйти только 1 персонаж от одной фамилии!');
        return;
      }
      const asInf = Boolean(forceInfected) || h.status === 'dead' || Boolean(h.isInfected);
      const copy = JSON.parse(JSON.stringify(h));
      copy.asInfected = copy.isInfected = asInf;
      copy.arch = asInf ? 'infected' : ((copy.arch === 'infected' && copy.origArch) ? copy.origArch : copy.arch);
      this.squad.push(copy);
      this.log(asInf ? `☣️ В отряд добавлен Особый заражённый: ${h.name}` : `➕ В отряд добавлен: ${h.name}`);
      if (this.renderLobby) this.renderLobby();
    },

    removeSquad(i) {
      this.squad.splice(i, 1);
      if (this.renderLobby) this.renderLobby();
    },

    pauseToLobby() {
      const s = this.db && this.db.session;
      if (s && Array.isArray(s.players)) s.players.forEach(pl => this.syncHeroProfile(pl));
      this.profileOpen = this.invOpen = false;
      this.lobbyPaused = true;
      this.saveDB();
      this.log('🏕 Рейд поставлен на паузу.');
      if (this.renderLobby) this.renderLobby();
    },

    resumeRaid() {
      this.lobbyPaused = false;
      if (this.db && this.db.session && this.renderGame) this.renderGame();
    },

    finishPausedRaid() {
      const s = this.db && this.db.session;
      if (!s) return;
      const snaps = Array.isArray(s.raidSnapshot) ? s.raidSnapshot : [];
      (s.players || []).forEach(pl => {
        const target = (this.db.families[pl.family] || []).find(h => h.uid === pl.uid);
        const orig = snaps.find(sn => sn.uid === pl.uid);
        if (target) {
          if (orig) Object.assign(target, { lvl: orig.lvl || 0, stats: orig.stats || {}, inv: orig.inv || [], slots: orig.slots || this.defaultSlots(), spores: orig.spores || 0, sporans: orig.spores || 0, status: orig.dead ? 'dead' : 'ready' });
          else target.status = pl.dead ? 'dead' : 'ready';
        }
      });
      this.db.session = null;
      this.lobbyPaused = false;
      this.squad = [];
      this.saveDB();
      if (this.renderLobby) this.renderLobby();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 12 (СИНХРОНИЗАЦИЯ, ЖОПАКУСЬ И СМЕНА ХОДА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    syncHeroProfile(pl) {
      if (!pl || !this.db || !this.db.families) return null;
      this._cleanSporans(pl);
      pl.inv = this.stackInventory ? this.stackInventory(pl.inv || []) : (pl.inv || []);
      const target = (this.db.families[pl.family] || []).find(h => h.uid === pl.uid);
      if (target) {
        target.lvl = Math.max(Number(target.lvl) || 0, Number(pl.lvl) || 0);
        if (pl.stats) target.stats = Object.assign({}, target.stats || {}, pl.stats);
        target.inv = JSON.parse(JSON.stringify(pl.inv));
        if (pl.slots) target.slots = JSON.parse(JSON.stringify(pl.slots));
        if (pl.gifts) target.gifts = JSON.parse(JSON.stringify(pl.gifts));
        target.spores = target.sporans = pl.spores;
        target.missionsDone = Math.max(Number(target.missionsDone) || 0, Number(pl.missionsDone) || 0);
        if (this.isRealSporeUnlocked(pl)) target.knowsSpores = target.sporeKnown = target.knowsRecipe = target._manualBookRead = true;
        if (this.isRealSkillUnlocked(pl)) target._skillSuccessUsed = target.skillUnlocked = target.skillRevealed = true;
        target.isKvaz = Boolean(pl.isKvaz);
        target.isImennoi = Boolean(pl.isImennoi);
        target.hp = pl.hp; target.maxHp = pl.maxHp;
        target.status = pl.dead ? 'dead' : (pl.escaped ? 'ready' : target.status);
      }
      return target;
    },

    pullProfileToPlayer(pl) {
      if (!pl || !this.db || !this.db.families) return;
      const target = (this.db.families[pl.family] || []).find(h => h && h.uid === pl.uid);
      if (!target) return;
      this._cleanSporans(target);
      pl.lvl = Number(target.lvl) || 0;
      if (target.stats) pl.stats = Object.assign({}, target.stats || {}, target.stats);
      pl.inv = JSON.parse(JSON.stringify(target.inv || []));
      if (target.slots) pl.slots = Object.assign(this.defaultSlots(), JSON.parse(JSON.stringify(target.slots)));
      if (target.gifts) pl.gifts = JSON.parse(JSON.stringify(target.gifts));
      pl.spores = pl.sporans = target.spores;
      pl.isKvaz = Boolean(target.isKvaz);
      pl.isImennoi = Boolean(target.isImennoi);
      if (this.isRealSporeUnlocked(target)) pl.knowsSpores = pl.sporeKnown = pl.knowsRecipe = pl._manualBookRead = true;
      if (this.isRealSkillUnlocked(target)) pl._skillSuccessUsed = pl.skillUnlocked = pl.skillRevealed = true;
    },

    sanitizeRoster() {
      if (!this.db || !this.db.families) return;
      const hasActive = Boolean(this.db.session && Array.isArray(this.db.session.players) && this.db.session.players.length > 0);
      Object.keys(this.db.families).forEach(fam => {
        (this.db.families[fam] || []).forEach(hr => {
          this.bindHeroCompat(hr);
          if (!hasActive && hr.status === 'in_raid') hr.status = 'ready';
          this._cleanSporans(hr);
        });
      });
    },

    renderZhopakusSVG(infName, humName, dmg) {
      return '<svg viewBox="0 0 240 120" width="100%" style="background:#140e0e;border:1px solid #8f2d2d;border-radius:6px;margin:6px 0;">' +
        '<text x="120" y="24" text-anchor="middle" fill="#ff5a5a" font-family="monospace" font-size="14" font-weight="bold">🦷 ЖОПАКУСЬ! (-' + dmg + ' ОЗ)</text>' +
        '<text x="120" y="54" text-anchor="middle" fill="#f0e6e6" font-family="monospace" font-size="11">' + infName + ' вцепился в ' + humName + '!</text>' +
        '<text x="120" y="82" text-anchor="middle" fill="#d48a8a" font-family="monospace" font-size="10">Урон прошёл мимо брони прямо по филейной части!</text>' +
        '<text x="120" y="106" text-anchor="middle" fill="#fbbf24" font-family="monospace" font-size="10">ХРУСТЬ! КЛАЦ! А-А-АЙ!!</text></svg>';
    },

    checkZhopakusOnTurnEnd(p, s) {
      if (!p || !s || !Array.isArray(s.players)) return;
      const isInf = Boolean(p.asInfected || p.isInfected);
      const near = s.players.filter(o => o && o.uid !== p.uid && !o.dead && !o.escaped && Math.abs(o.x - p.x) <= 3 && Math.abs(o.y - p.y) <= 3 && Boolean(o.asInfected || o.isInfected) !== isInf);
      if (!near.length) return;
      const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
      if (d1 === d2) this.playDoubleSound();
      if (d1 === 1 && d2 === 1) {
        const sk = Math.random() < 0.5 ? 'spi' : 'int';
        this.grantActionXp(p, sk, 3);
        this.log(`🧊 [1-1] Выдержка рядом с попутчиком! ${p.name} получает +3 к ${sk === 'spi' ? 'Духу' : 'Интеллекту'}.`);
      } else if (d1 === 6 && d2 === 6) {
        if (!isInf) {
          p.stinkTurns = 10;
          this.log(`💩 [6-6] Нервы не выдержали рядом с заражённым! ${p.name} получил статус «Вонь» на 10 ходов.`);
        } else {
          const trg = near.at(0);
          const dmg = Math.max(2, Math.round(2 + (Number(p.stats.str) || 10) * 0.25));
          trg.hp = Math.max(0, trg.hp - dmg);
          this.log(`🦷 [6-6] ЖОПАКУСЬ! ${p.name} не сдержал голод и укусил ${trg.name} мимо брони на -${dmg} ОЗ!` + this.renderZhopakusSVG(p.name, trg.name, dmg));
          if (trg.hp <= 0) { trg.dead = true; trg.status = 'dead'; this.syncHeroProfile(trg); }
        }
      } else {
        const sk = Math.random() < 0.5 ? 'spi' : 'int';
        this.grantActionXp(p, sk, 1);
      }
    },

    nextTurn() {
      const s = this.db && this.db.session;
      if (!s) return;
      const p = s.players[s.activeIdx];
      if (p && !p.escaped && !p.dead) {
        const dr = p.hp < (p.maxHp * 0.5) ? 2 : 1;
        const tMult = (p.arch === 'tatan' && !p.asInfected && !p.isKvaz) ? 2 : 1;
        p.spore = Math.max(0, (p.spore || 0) - dr);
        p.food = Math.max(0, (p.food || 0) - tMult);
        p.water = Math.max(0, (p.water || 0) - tMult);
        if (p.stinkTurns > 0) p.stinkTurns--;
        this.checkZhopakusOnTurnEnd(p, s);
        this.syncHeroProfile(p);
      }
      s.activeIdx++;
      if (s.activeIdx >= s.players.length) {
        s.activeIdx = 0;
        s.turn++;
        const dirs = Array.of([0, -1], [0, 1], [-1, 0], [1, 0]);
        (s.zombies || []).forEach(z => {
          if (z.type === 'ambush' && z.hidden && !z.tPos) return;
          let tx = z.x, ty = z.y;
          if (z.tPos) {
            tx += Math.sign(z.tPos.x - z.x); ty += Math.sign(z.tPos.y - z.y);
            if (tx === z.tPos.x && ty === z.tPos.y) z.tPos = null;
          } else {
            const d = dirs[Math.floor(Math.random() * 4)];
            tx += d[0]; ty += d[1];
          }
          if (tx >= 0 && tx <= 59 && ty >= 0 && ty <= 59 && !s.grid[ty][tx].blocked) { z.x = tx; z.y = ty; }
        });
        this.log(`--- ХОД ${s.turn} ---`);
      }
      const np = s.players[s.activeIdx];
      if (np.escaped || np.dead) {
        if (s.players.every(pl => pl.escaped || pl.dead)) {
          this.db.session = null; this.lobbyPaused = false; this.squad = [];
          this.sanitizeRoster(); this.saveDB();
          if (this.renderLobby) this.renderLobby();
          return;
        }
        this.nextTurn();
        return;
      }
      this.normalizePlayerStats(np);
      np.stepsLeft = np.maxAp; np.movedThisTurn = false;
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 13 (ГЕНЕРАЦИЯ КАРТЫ 60x60 И СТАРТ РЕЙДА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    validateMap60(g) {
      let dead = 0;
      const dirs = Array.of([0, -1], [1, 0], [-1, 0], [0, 1]);
      for (let y = 0; y < 60; y++) {
        for (let x = 0; x < 60; x++) {
          if (g[y][x].blocked) continue;
          let w = 0;
          for (let i = 0; i < 4; i++) {
            const nx = x + dirs[i][0], ny = y + dirs[i][1];
            if (nx < 0 || nx > 59 || ny < 0 || ny > 59 || g[ny][nx].blocked) w++;
          }
          if (w === 4) return false;
          if (w === 3) dead++;
          if (dead > 1) return false;
        }
      }
      return true;
    },

    applyNewbieStarter(p, diffKey) {
      if (!p || p._starterApplied || (p.lvl || 0) !== 0 || diffKey !== 'start') return;
      p._starterApplied = true;
      this.normalizePlayerStats(p);
      p.slots = Object.assign(this.defaultSlots(), p.slots || {});
      p.inv = Array.isArray(p.inv) ? p.inv : [];
      if (p.asInfected) {
        p.inv.push({ n: 'Походная аптечка', cat: 'med', rank: 1, w: 0.4, q: 2, heal: 25 });
        p.inv.push({ n: 'Сухпаёк Улья', cat: 'food', rank: 1, w: 0.5, q: 2, food: 35 });
        this.log('☣️ Стартовый набор Заражённого (0 ур.): 2 аптечки и 2 комплекта еды.');
      } else {
        const fem = this.isFem(p);
        const wItem = { n: 'Обломок арматуры', cat: 'weapon', slot: 'melee', rank: 1, dmg: 4, w: 1.1, q: 1 };
        const aItem = fem
          ? { n: 'Рваный леопардовый халат', cat: 'armor', slot: 'clothes', rank: 1, def: 2, w: 0.6, q: 1 }
          : { n: 'Грязный рваный пуховик', cat: 'armor', slot: 'clothes', rank: 1, def: 3, w: 1.4, q: 1 };
        if (!p.slots.melee) p.slots.melee = wItem; else p.inv.push(wItem);
        if (!p.slots.clothes) p.slots.clothes = aItem; else p.inv.push(aItem);
        p.inv.push({ id: 'starter_medkit_0', n: 'Базовая аптечка', cat: 'med', type: 'med', heal: 30, w: 0.3, q: 1, rank: 1 });
        this.log(`🎁 Набор новичка (0 ур.): [${wItem.n}], [${aItem.n}] и [Базовая аптечка].`);
      }
    },

    launchMap(dKey = 'start') {
      if (!this.squad || !this.squad.length) return;
      if (dKey === 'hell' && !this.squad.some(s => (s.lvl || 0) >= 30)) {
        this.log('🔥 Режим «Пекло» доступен только отрядам с бойцом от 30 уровня!');
        return;
      }

      const diff = (global.STIKS_DB && global.STIKS_DB.DIFFS && global.STIKS_DB.DIFFS[dKey]) || { mod: (dKey === 'hell' ? 3 : -2) };
      const barriers = (global.STIKS_DB && global.STIKS_DB.BARRIERS) || ['Скала', 'Водоем', 'Руины', 'Обрыв', 'Пожар'];
      const g = [];
      for (let y = 0; y < 60; y++) {
        const r = [];
        for (let x = 0; x < 60; x++) {
          r.push({ x, y, blocked: false, bType: null, lootType: null, domCal: null, valuable: false, exhaust: -(Math.floor(Math.random() * 3) + 1) });
        }
        g.push(r);
      }

      let bC = 0, att = 0;
      while (bC < 420 && att < 12000) {
        att++;
        const x = Math.floor(Math.random() * 58) + 1, y = Math.floor(Math.random() * 58) + 1;
        if (g[y][x].blocked) continue;
        g[y][x].blocked = true;
        g[y][x].bType = barriers[Math.floor(Math.random() * barriers.length)];
        if (!this.validateMap60(g)) { g[y][x].blocked = false; g[y][x].bType = null; } else bC++;
      }

      const cals = ['12g', '12g', '545', '762', '9mm'];
      let lC = 0, lA = 0;
      while (lC < 55 && lA < 4000) {
        lA++;
        const x = Math.floor(Math.random() * 60), y = Math.floor(Math.random() * 60);
        if (g[y][x].blocked || g[y][x].lootType) continue;
        g[y][x].lootType = lC < 14 ? 'weapon' : (lC < 28 ? 'armor' : 'supply');
        g[y][x].domCal = cals[Math.floor(Math.random() * cals.length)];
        g[y][x].valuable = (lC % 3 === 0);
        g[y][x].exhaust = 0;
        lC++;
      }

      const hasNovice = this.squad.some(pl => (Number(pl.lvl) || 0) === 0 && (Number(pl.missionsDone) || 0) === 0);
      const finalDiffMod = (!hasNovice && dKey === 'start') ? Math.max(-1, (diff.mod || -2) + 1) : (diff.mod || 0);

      const pls = this.squad.map(sqItem => {
        const p = JSON.parse(JSON.stringify(sqItem));
        this.pullProfileToPlayer(p);
        const isNovice = (Number(p.lvl) || 0) === 0 && (Number(p.missionsDone) || 0) === 0;
        let px = 30, py = 30, tries = 0;
        do {
          tries++;
          if (isNovice) {
            px = Math.floor(Math.random() * 20) + 20;
            py = Math.floor(Math.random() * 20) + 20;
          } else {
            const side = Math.floor(Math.random() * 4);
            if (side === 0) { px = Math.floor(Math.random() * 3); py = Math.floor(Math.random() * 60); }
            else if (side === 1) { px = 57 + Math.floor(Math.random() * 3); py = Math.floor(Math.random() * 60); }
            else if (side === 2) { px = Math.floor(Math.random() * 60); py = Math.floor(Math.random() * 3); }
            else { px = Math.floor(Math.random() * 60); py = 57 + Math.floor(Math.random() * 3); }
          }
        } while (g[py][px].blocked && tries < 300);

        Object.assign(p, { x: px, y: py, status: 'in_raid', moveMode: 'careful', movedThisTurn: false, escaped: false, dead: false, stinkTurns: 0, _raidStartLvl: Number(p.lvl) || 0, _raidKills: 0 });
        this.normalizePlayerStats(p);
        p.stepsLeft = p.maxAp;
        p.hp = p.maxHp;
        if (isNovice && dKey === 'start') this.applyNewbieStarter(p, dKey);
        return p;
      });

      const archKeys = Object.keys(this.ARCHETYPES || {}).filter(k => k !== 'infected' && k !== 'kvaz');
      const totZ = Math.max(48, pls.length * 48);
      const zms = [];
      let zA = 0;
      while (zms.length < totZ && zA < 3000) {
        zA++;
        const zx = Math.floor(Math.random() * 58) + 1, zy = Math.floor(Math.random() * 58) + 1;
        if (g[zy][zx].blocked || pls.some(pl => Math.abs(pl.x - zx) <= 2 && Math.abs(pl.y - zy) <= 2)) continue;
        const isAmbush = (zms.length % 3 === 0);
        const isHum = !isAmbush && (zms.length % 7 === 0) && archKeys.length > 0;
        zms.push({ id: 'z_' + zms.length, x: zx, y: zy, type: isAmbush ? 'ambush' : 'roam', hidden: isAmbush, rankMod: isAmbush ? -1 : 0, tPos: null, isHuman: isHum, arch: isHum ? archKeys[zms.length % archKeys.length] : 'infected' });
      }

      this.db.session = { turn: 1, activeIdx: 0, diffKey: dKey, diffMod: finalDiffMod, grid: g, players: pls, zombies: zms, pendingSpores: 0, raidSnapshot: JSON.parse(JSON.stringify(pls)) };
      pls.forEach(pl => {
        const o = (this.db.families[pl.family] || []).find(h => h.uid === pl.uid);
        if (o) o.status = 'in_raid';
      });
      this.lobbyPaused = false;
      this.saveDB();
      this.log(`🗺️ Карта 60x60 готова! Барьеров: ${bC}, Точек лута: ${lC}, Угроз: ${zms.length}`);
      const firstPl = pls.at(0);
      if (firstPl && (firstPl.lvl || 0) === 0 && typeof this.showIntro === 'function') this.showIntro(firstPl);
      else if (this.renderGame) this.renderGame();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 14 (ВЕС, ПЕРЕГРУЗ И ПЕРЕДВИЖЕНИЕ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    getMaxWeight(p) {
      if (!p) return 11;
      this.normalizePlayerStats(p);
      return p.maxWeight || 11;
    },

    getInvWeight(p) {
      if (!p) return 0;
      let cur = 0;
      (p.inv || []).forEach(it => {
        if (!it || it.isSporan || it.type === 'sporan') return;
        const w = Number(it.w !== undefined ? it.w : (it.weight !== undefined ? it.weight : 0)) || 0;
        const q = Number(it.q !== undefined ? it.q : (it.qty !== undefined ? it.qty : 1)) || 1;
        cur += w * q;
      });
      return Math.round(cur * 10) / 10;
    },

    getCarryInfo(p) {
      if (!p) return { cur: 0, max: 11, pct: 0, rawPct: 0, col: '#4caf50', mult: 1, blocked: false };
      const max = this.getMaxWeight(p);
      const cur = this.getInvWeight(p);
      const rawPct = max > 0 ? Math.round((cur / max) * 100) : 0;
      let mult = 1, blocked = false;
      if (rawPct > 150) { blocked = true; mult = 999; }
      else if (rawPct > 100) mult = 1.5;
      else if (rawPct > 80) mult = 1.25;
      const col = rawPct > 100 ? '#e53935' : (rawPct > 80 ? '#ffb300' : '#4caf50');
      return { cur, max, pct: Math.min(100, rawPct), rawPct, col, mult, blocked };
    },

    getStepCost(m) {
      const base = m === 'careful' ? 3 : (m === 'fast' ? 2 : 1);
      const s = this.db && this.db.session;
      const p = s && s.players && s.players[s.activeIdx];
      if (!p) return base;
      const ci = this.getCarryInfo(p);
      return ci.blocked ? 999 : Math.ceil(base * ci.mult);
    },

    setMoveMode(m) {
      const s = this.db && this.db.session;
      if (!s) return;
      const p = s.players[s.activeIdx];
      if (p.movedThisTurn) { this.log('❌ Нельзя менять скорость после начала движения в этом ходу.'); return; }
      p.moveMode = m;
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    stepPlayer(dx, dy) {
      const s = this.db && this.db.session;
      if (!s || s.combat || s.humanEncounter) return;
      const p = s.players[s.activeIdx];
      if (!p) return;
      const nx = p.x + dx, ny = p.y + dy;

      if (nx < 0 || nx > 59 || ny < 0 || ny > 59) {
        p.escaped = true;
        p.missionsDone = (Number(p.missionsDone) || 0) + 1;
        p.status = 'ready';
        const lvlGain = Math.max(0, (Number(p.lvl) || 0) - (p._raidStartLvl || 0));
        const kills = Number(p._raidKills) || 0;
        delete p._raidStartLvl; delete p._raidKills;
        const saved = this.syncHeroProfile(p);
        const msg = `🚪 ${p.name} вышел с локации! Уровней: +${lvlGain} (Ур.${p.lvl}), врагов: ${kills}, споранов: ${saved ? saved.spores : p.spores} шт.`;
        this.log(msg);
        this.speakPhrase(p, msg);
        if (!s.players.some(pl => !pl.dead && !pl.escaped)) {
          this.db.session = null; this.lobbyPaused = false; this.squad = [];
          this.sanitizeRoster(); this.saveDB();
          if (this.renderLobby) this.renderLobby();
          if (this.showRaidSummaryModal) this.showRaidSummaryModal({ uid: p.uid, fam: p.family, name: p.name, lvlGain, endLvl: p.lvl, kills, spores: saved ? saved.spores : p.spores, itemsCount: (p.inv || []).length });
          return;
        }
        this.saveDB(); this.nextTurn();
        return;
      }

      const carry = this.getCarryInfo(p);
      if (carry.blocked) { this.log('🎒 Критический перегруз (>150%)! Шаг заблокирован.'); return; }
      const cost = this.getStepCost(p.moveMode);
      if (p.stepsLeft < cost) { this.log(`❌ Нужно ${cost} ОХ, осталось ${p.stepsLeft}.`); return; }
      const c = s.grid[ny][nx];
      if (c.blocked) { this.log(`⛰️ Преграда: ${c.bType}.`); return; }

      p.x = nx; p.y = ny; p.stepsLeft -= cost; p.movedThisTurn = true;
      s.pendingSpores = 0;
      this.playStepSound(p.moveMode || 'careful');
      this.grantActionXp(p, p.moveMode === 'run' ? 'spd' : (p.moveMode === 'careful' ? 'agi' : 'end'), 0.25);
      if (carry.rawPct >= 80) this.grantActionXp(p, 'str', 0.5);

      if (p.moveMode === 'run' || p.stinkTurns > 0) {
        const rad = p.stinkTurns > 0 ? 4 : 3;
        s.zombies.forEach(z => { if (Math.abs(z.x - nx) <= rad && Math.abs(z.y - ny) <= rad) { z.hidden = false; z.tPos = { x: nx, y: ny }; } });
      }
      if (p.moveMode === 'careful') {
        s.zombies.forEach(z => { if (z && z.hidden && Math.abs(z.x - nx) <= 2 && Math.abs(z.y - ny) <= 2) z.hidden = false; });
      }

      const zHit = s.zombies.find(z => z.x === nx && z.y === ny);
      if (zHit) { zHit.hidden = false; this.triggerEncounter(p, zHit); return; }
      if (c.lootType) this.log('👀 Замечено ценное место. Нажмите «🔍 Поиск (3)».');
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 15 (ПОИСК ЛУТА, СПОРАНЫ, ЖИВЧИК, ПОЖИРАНИЕ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    genClusterItem(cat, domCal) {
      const db = global.STIKS_DB || {};
      const poolObj = db.CAL_POOL || { ammo: [], weapon: [], gear: [] };
      if (cat === 'weapon' && poolObj.weapon && poolObj.weapon.length) {
        if (Math.random() < 0.72) {
          const pool = (poolObj.ammo || []).filter(x => x.cal === domCal);
          const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : (poolObj.ammo.at(0) || { n: 'Патроны 12g', cal: '12g', slot: 'mag', w: 0.3, a: 2, rank: 1 });
          return Object.assign({}, pick, { cat: 'ammo', q: 1 });
        }
        const pool = poolObj.weapon.filter(x => x.cal === domCal || !x.cal);
        const pick = pool.length ? pool[Math.floor(Math.random() * pool.length)] : poolObj.weapon.at(0);
        return Object.assign({}, pick, { cat: 'weapon', q: 1 });
      }
      if (cat === 'armor' && poolObj.gear && poolObj.gear.length) {
        const pick = poolObj.gear[Math.floor(Math.random() * pool.length)];
        return Object.assign({}, pick, { cat: 'gear', q: 1 });
      }
      const sup = (db.ITEMS && db.ITEMS.at(0) && db.ITEMS.at(0).supply) || { std: [{ n: 'Консервы', food: 25, w: 0.4, rank: 1 }], luck: [{ n: 'Походная аптечка', heal: 30, w: 0.4, rank: 1 }] };
      const list = [...(sup.std || []), ...(sup.weak || []), ...(sup.luck || [])];
      const pick = list[Math.floor(Math.random() * list.length)] || { n: 'Сухпаёк', food: 20, w: 0.4, rank: 1 };
      return Object.assign({}, pick, { cat: 'supply', slot: 'use', q: 1 });
    },

    canPickItem(p, it) {
      if (!p || !it) return false;
      if ((p.asInfected || p.isInfected) && !p.isKvaz && (p.lvl || 0) < 20) {
        const slot = this.detectSlot ? this.detectSlot(it) : null;
        if (['main', 'side', 'melee', 'armor', 'clothes', 'mag', 'mod', 'meleeMod'].includes(slot)) {
          return typeof this.canInfectedEquipItem === 'function' ? this.canInfectedEquipItem(p, it) : false;
        }
      }
      return true;
    },

    announceLoot(p, foundItems) {
      if (!p || !Array.isArray(foundItems) || !foundItems.length) return;
      const fem = this.isFem(p);
      const totalCount = foundItems.reduce((acc, it) => acc + (Number(it.q) || 1), 0);
      const last = foundItems[foundItems.length - 1];
      const lastName = (last && (last.n || last.name)) || 'добычу';
      const msg = totalCount === 1
        ? (fem ? `Я нашла: ${lastName}.` : `Я нашёл: ${lastName}.`)
        : (fem ? `Я нашла предметов: ${totalCount}, последний — ${lastName}.` : `Я нашёл предметов: ${totalCount}, последний — ${lastName}.`);
      this.speakPhrase(p, msg);
    },

    searchCell(onMove) {
      if (onMove) return;
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players[s.activeIdx];
      const cell = s.grid[p.y][p.x];
      if (p.stepsLeft < 3) { this.log('❌ Для поиска нужно минимум 3 ОХ!'); return; }
      p.stepsLeft -= 3;
      this.playRustleSound();

      const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
      if (d1 === d2) { this.playDoubleSound(); this.grantActionXp(p, 'spi', 1); }

      const bonus = cell.valuable ? 2 : 1;
      let qty = d1 + cell.exhaust + bonus;
      if (d1 === 1 && d2 === 1) qty = Math.max(1, qty);
      if (qty <= 0) {
        this.log(`🔍 Поиск [${p.x + 1}:${p.y + 1}]: пусто.`);
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }

      const cats = ['weapon', 'armor', 'supply'];
      const foundItems = [];
      for (let i = 0; i < qty; i++) {
        const item = this.genClusterItem(cell.lootType || cats[Math.floor(Math.random() * 3)], cell.domCal || '12g');
        if (this.canPickItem(p, item)) { p.inv.push(item); foundItems.push(item); }
      }

      if (!this.isRealSporeUnlocked(p) && !p.asInfected && Math.random() < 0.01) {
        const guide = { n: '📘 Руководство по выживанию в Улье', cat: 'supply', slot: 'use', isGuide: true, w: 0.2, q: 1, rank: 2 };
        p.inv.push(guide);
        foundItems.push(guide);
      }

      cell.exhaust--;
      if (foundItems.length) {
        p.inv = this.stackInventory ? this.stackInventory(p.inv) : p.inv;
        this.grantActionXp(p, 'int', 0.25 * foundItems.length);
        this.log(`🔍 Поиск (${foundItems.length} шт.): ${foundItems.map(x => x.n).join(', ')}.`);
        this.announceLoot(p, foundItems);
      }
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    collectSpores() {
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players[s.activeIdx];
      const pend = Number(s.pendingSpores) || 0;
      if (pend <= 0) { this.log('💎 На клетке нет споранов.'); return; }
      if (p.stepsLeft < 1) { this.log('❌ Нужно 1 ОХ для сбора споранов.'); return; }
      p.stepsLeft -= 1;
      p.spores = p.sporans = this._cleanSporans(p) + pend;
      s.pendingSpores = 0;
      this.grantActionXp(p, 'int', 0.25);
      this.syncHeroProfile(p);
      this.log(`💎 Собрано споранов: +${pend} шт. (Всего: ${p.spores} шт., вес 0 кг).`);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    craftAndDrinkZhivchik() {
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players[s.activeIdx];
      if (!this.isRealSporeUnlocked(p)) {
        this.log('📖 Сначала изучите Руководство по выживанию в Улье!');
        return;
      }
      if (this._cleanSporans(p) < 1) {
        this.log('❌ Для рецепта нужен минимум 1 споран 💎.');
        return;
      }
      const alcIdx = (p.inv || []).findIndex(it => it && (it.alcohol || /водк|спирт|алко|виски|коньяк|самогон/.test(String(it.n || it.name || '').toLowerCase())));
      if (alcIdx === -1) {
        this.log('❌ В рюкзаке нет алкоголя (водка, спирт и т.п.) для растворения спорана.');
        return;
      }
      p.spores = p.sporans = p.spores - 1;
      this.consumeInvOne(p, alcIdx);
      p.inv.push({ n: '🧪 Живчик (настойка Улья)', cat: 'supply', slot: 'use', isZhivchik: true, w: 0.2, q: 3, rank: 2 });
      p.inv = this.stackInventory(p.inv);
      this.grantActionXp(p, 'int', 0.5);
      this.syncHeroProfile(p);
      this.log('🧪 Приготовлено 3 порции «Живчика» (1 споран + 1 алкоголь)!');
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    drinkZhivchik() {
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players[s.activeIdx];
      if (p.asInfected || p.isInfected) {
        this.log('☣️ Заражённым «Живчик» ни к чему — восполняйте баланс пожиранием!');
        return;
      }
      const zIdx = (p.inv || []).findIndex(it => it && (it.isZhivchik || String(it.n || it.name || '').toLowerCase().includes('живчик')));
      if (zIdx === -1) { this.log('❌ В рюкзаке нет «Живчика».'); return; }
      this.normalizePlayerStats(p);
      const fillRatio = (Number(p.spore) || 0) / Math.max(1, Number(p.maxSpore) || 50);
      if (fillRatio > 0.95) {
        this.log('⚠️ Споровый баланс заполнен более чем на 95% — пить «Живчик» сейчас нельзя!');
        return;
      }
      this.consumeInvOne(p, zIdx);
      p._drankZhivchik = p.knowsSpores = p.sporeKnown = p.knowsRecipe = true;
      p.spore = Math.min(p.maxSpore, Math.round((p.spore || 0) + p.maxSpore * 0.50));
      p.stamina = Math.min(p.maxStamina, Math.round((p.stamina || 0) + p.maxStamina * 0.15));
      p.water = Math.min(p.maxWater, Math.round((p.water || 0) + p.maxWater * 0.15));
      p.hp = Math.min(p.maxHp, Math.round((p.hp || 0) + p.maxHp * 0.15));
      this.syncHeroProfile(p);
      this.log(`🥤 Выпит «Живчик»: Споровый баланс +50% (${p.spore}/${p.maxSpore}), ОЗ/Жажда/Бодрость +15%.`);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    devourEnemy() {
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players[s.activeIdx];
      if (!p.asInfected && !p.isInfected) return;
      if (!p.lastKill) { this.log('🍖 Рядом нет свежего тела для пожирания.'); return; }
      if (p.stepsLeft < 1) { this.log('❌ Нужно 1 ОХ для пожирания.'); return; }
      p.stepsLeft -= 1;
      const isHum = Boolean(p.lastKill.isHuman);
      const rankAdd = (Number(p.lastKill.rank) || 0) * 8;
      p.lastKill = null;
      this.normalizePlayerStats(p);
      const spGain = Math.round(p.maxSpore * (isHum ? 0.65 : 0.45)) + rankAdd;
      p.spore = Math.min(p.maxSpore, Math.round((p.spore || 0) + spGain));
      p.food = Math.min(p.maxFood, Math.round((p.food || 0) + p.maxFood * 0.50));
      p.water = Math.min(p.maxWater, Math.round((p.water || 0) + p.maxWater * 0.25));
      p.hp = Math.min(p.maxHp, Math.round((p.hp || 0) + p.maxHp * 0.25));
      this.grantActionXp(p, 'end', 0.5);
      this.playWorkSound('chomp');
      this.syncHeroProfile(p);
      this.log(`🍖 Пожирание завершено: Споровый баланс → ${p.spore}/${p.maxSpore}, Сытость +50%, ОЗ/Жажда +25%.`);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 16 (СТЕКИ, СЛОТЫ И РАНГИ P1–P4)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    stackInventory(inv) {
      if (!Array.isArray(inv)) return [];
      const out = [];
      const equipCats = ['weapon', 'main', 'side', 'melee', 'armor', 'clothes', 'boots', 'bag', 'mod', 'meleemod', 'talisman'];
      inv.forEach(raw => {
        if (!raw) return;
        const nm = String(raw.n || raw.name || '').trim();
        const low = nm.toLowerCase();
        if (raw.isSporan || raw.type === 'sporan' || low === 'споран' || low === 'спораны') return;
        const cat = String(raw.cat || raw.type || raw.slot || '').toLowerCase();
        const qty = Math.max(1, Number(raw.q !== undefined ? raw.q : (raw.qty !== undefined ? raw.qty : 1)) || 1);
        const item = JSON.parse(JSON.stringify(raw));
        item.q = item.qty = qty;
        if (!equipCats.includes(cat)) {
          const found = out.find(x => String(x.n || x.name || '').trim() === nm && Number(x.rank || 1) === Number(item.rank || 1));
          if (found) { found.q = found.qty = (Number(found.q) || 1) + qty; return; }
        }
        out.push(item);
      });
      return out;
    },

    consumeInvOne(holder, idx) {
      if (!holder || !Array.isArray(holder.inv) || !holder.inv[idx]) return null;
      const it = holder.inv[idx];
      const q = Number(it.q !== undefined ? it.q : (it.qty !== undefined ? it.qty : 1));
      if (q > 1) { it.q = q - 1; if (it.qty !== undefined) it.qty = it.q; }
      else holder.inv.splice(idx, 1);
      return it;
    },

    isBookItem(it) {
      if (!it) return false;
      const nm = String(it.n || it.name || '').toLowerCase();
      return Boolean(it.recipe || it.isGuide || nm.includes('руководств') || nm.includes('инструкц') || nm.includes('книг'));
    },

    detectSlot(it) {
      if (!it) return null;
      if (it.slot && ['main', 'side', 'melee', 'mag', 'mod', 'meleeMod', 'armor', 'clothes', 'boots', 'bag', 'talisman'].includes(it.slot)) return it.slot;
      const name = String(it.n || it.name || '').toLowerCase();
      const cat = String(it.cat || it.type || '').toLowerCase();
      if (this.isBookItem(it)) return 'consumable_book';
      if (cat === 'med' || cat === 'heal' || /аптеч|бинт|стимулятор|таблет/.test(name)) return 'consumable_med';
      if (cat === 'food' || cat === 'drink' || cat === 'supply' || /живчик|вода|тушен|консерв|водк|спирт|алко|сок|сухпа/.test(name)) return 'consumable_other';
      if (cat === 'meleemod' || it.isPoison || /яд|отрав|смазк/.test(name)) return 'meleeMod';
      if (cat === 'mod' || /прицел|глушител|обвес|коллиматор/.test(name)) return 'mod';
      if (cat === 'armor' || /бронежилет|брон|жилет|кирас|шлем/.test(name)) return 'armor';
      if (cat === 'clothes' || /халат|куртк|одежд|комбинезон|плащ|пуховик|костюм|ватник|косух|горк/.test(name)) return 'clothes';
      if (cat === 'boots' || /ботин|сапог|берц|кроссов/.test(name)) return 'boots';
      if (cat === 'bag' || /рюкзак|сумк|баул|вещмешок/.test(name)) return 'bag';
      if (cat === 'talisman' || cat === 'amulet' || it.troll || it.shame || /амулет|позор|трусик|дуршлаг/.test(name)) return 'talisman';
      if (cat === 'mag' || cat === 'ammo' || /обойм|магазин|патрон|картеч|дроб/.test(name)) return 'mag';
      if (cat === 'melee' || /нож|топор|бит|монтиров|мачете|дубин|клинок|арматур/.test(name)) return 'melee';
      if (cat === 'side' || /пистолет|револьвер|обрез|пм|тт|глок|glock/.test(name)) return 'side';
      if (cat === 'weapon' || cat === 'main' || /автомат|ружь|винтов|дробовик|карабин|ак-|акм|скс|всс|гаусс/.test(name)) return 'main';
      return null;
    },

    resolveItemRank(it) {
      if (!it) return 1;
      const raw = Number(it.rank || it.cls || it.tier || it.r || 0);
      if (raw >= 1 && raw <= 4) return Math.round(raw);
      if (raw >= 5) return 4;
      const atk = Number(it.a || it.dmg || 0), def = Number(it.d || it.def || 0), heal = Number(it.heal || it.hp || 0);
      if (atk >= 60 || def >= 60 || heal >= 120) return 4;
      if (atk >= 25 || def >= 25 || heal >= 55) return 3;
      if (atk >= 12 || def >= 12 || heal >= 32) return 2;
      return 1;
    },

    canInfectedEquipItem(hero, item) {
      if (!hero || !item) return false;
      if (hero.isKvaz || Number(hero.lvl || 0) >= 20) return true;
      const g = hero.gifts || {};
      const sl = this.detectSlot(item);
      if (sl === 'melee' && g.vaishnavism) return true;
      if ((sl === 'main' || sl === 'side') && g.vaishnavism && Number(g.vaishnavism.lvl || 1) >= 15) return true;
      if (sl === 'armor' && g.gigantism) return true;
      if (sl === 'clothes' && g.hive_child) return true;
      return false;
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 17 (ЭКИПИРОВКА, КНИГА И ОКНО РЮКЗАКА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    showGuideLearnedModal(p, bookName, intGain) {
      if (typeof document === 'undefined' || !document.body) return;
      const old = document.getElementById('stiks-guide-modal');
      if (old) old.remove();
      const ov = document.createElement('div');
      ov.id = 'stiks-guide-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,7,6,0.92);z-index:9800;display:flex;align-items:center;justify-content:center;padding:14px;font-family:monospace;color:#e6f2eb;';
      ov.innerHTML = '<div style="width:100%;max-width:400px;background:#181113;border:2px solid #d48a8a;border-radius:10px;padding:15px;">' +
        '<div style="text-align:center;color:#fbbf24;font-weight:bold;font-size:14px;margin-bottom:8px;">📖 ИЗУЧЕНО: ' + (bookName || 'РУКОВОДСТВО ПО ВЫЖИВАНИЮ') + '</div>' +
        '<div style="font-size:11.5px;line-height:1.45;margin-bottom:10px;">✅ Открыт <b>Споровый баланс</b>.<br>💎 Открыт сбор <b>споранов</b> (1 ОХ, 0 кг) с тварей ранга 2+.<br>🧪 Открыт рецепт <b>«Живчика»</b>: 1 споран + 1 алкоголь = 3 порции.' + (intGain > 0 ? '<br>🧠 Интеллект +' + intGain : '') + '</div>' +
        '<button class="btn btn-primary" style="width:100%;padding:8px;" onclick="document.getElementById(\'stiks-guide-modal\').remove()">Принять к сведению ▶</button></div>';
      document.body.appendChild(ov);
    },

    equipFromInv(idx) {
      const s = this.db && this.db.session;
      if (!s) return;
      const p = s.players[s.activeIdx];
      if (!p || !Array.isArray(p.inv) || !p.inv[idx]) return;
      this.normalizePlayerStats(p);
      const it = p.inv[idx];
      const slot = this.detectSlot(it);
      const name = String(it.n || it.name || 'Предмет');

      if (slot === 'consumable_book') {
        p._manualBookRead = p.knowsSpores = p.sporeKnown = p.knowsRecipe = true;
        delete p._autoSporeBug;
        this.consumeInvOne(p, idx);
        const intGain = this.grantActionXp(p, 'int', 0.5);
        this.syncHeroProfile(p);
        this.log('📖 Изучено руководство по выживанию в Улье!');
        this.saveDB();
        if (this.renderGame) this.renderGame();
        this.showGuideLearnedModal(p, name, intGain);
        return;
      }

      if (slot === 'consumable_med') {
        if (p.hp >= p.maxHp) { this.log(`❤️ Здоровье уже полное (${p.hp}/${p.maxHp}).`); return; }
        const healAmt = Number(it.heal || it.hp || it.val || 0) || Math.max(25, Math.ceil(p.maxHp * 0.6));
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        this.consumeInvOne(p, idx);
        this.log(`💊 Использовано [${name}]: ОЗ → ${p.hp}/${p.maxHp}.`);
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }

      if (slot === 'consumable_other' || it.cat === 'supply' || it.slot === 'use') {
        if (it.isZhivchik || /живчик/.test(name.toLowerCase())) { this.drinkZhivchik(); return; }
        if (it.pearl) { this.usePearl(p, it.pearl); this.consumeInvOne(p, idx); this.saveDB(); if (this.renderGame) this.renderGame(); return; }
        if (it.hp) p.hp = Math.min(p.maxHp, Math.max(1, p.hp + Number(it.hp)));
        if (it.food) p.food = Math.min(p.maxFood, Math.max(0, p.food + Number(it.food)));
        if (it.water) p.water = Math.min(p.maxWater, Math.max(0, p.water + Number(it.water)));
        if (it.stamina) p.stamina = Math.min(p.maxStamina, Math.max(0, p.stamina + Number(it.stamina)));
        if (it.spore) { p.spore = Math.min(p.maxSpore, p.spore + Number(it.spore)); p._manualBookRead = p.knowsSpores = p.knowsRecipe = true; }
        if (it.stink) p.stinkTurns = Number(it.stink);
        this.consumeInvOne(p, idx);
        this.log(`🎒 Использовано: ${name}`);
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }

      if (slot && Object.prototype.hasOwnProperty.call(p.slots, slot)) {
        if ((p.asInfected || p.isInfected) && !p.isKvaz && (p.lvl || 0) < 20 && ['main', 'side', 'melee', 'armor', 'clothes', 'mod', 'meleeMod'].includes(slot) && !this.canInfectedEquipItem(p, it)) {
          this.log('☣️ Заражённый до 20 уровня не может надевать человеческое снаряжение без Дара!');
          return;
        }
        if (slot === 'mod' && !p.slots.main && !p.slots.side) { this.log('🔧 Сначала наденьте огнестрел.'); return; }
        if (slot === 'meleeMod' && !p.slots.melee) { this.log('🧪 Сначала наденьте холодное оружие.'); return; }
        const old = p.slots[slot];
        if (old && old.noDrop) { this.log('🔒 Слот занят неснимаемым предметом!'); return; }
        const single = JSON.parse(JSON.stringify(it));
        single.q = single.qty = 1;
        this.consumeInvOne(p, idx);
        if (old) p.inv.push(old);
        p.slots[slot] = single;
        p.inv = this.stackInventory(p.inv);
        this.normalizePlayerStats(p);
        this.syncHeroProfile(p);
        this.log(`🛡️ Экипировано: ${name}`);
        this.saveDB();
        if (this.renderGame) this.renderGame();
      }
    },

    unequipSlot(slotKey) {
      const s = this.db && this.db.session;
      const p = s && s.players && s.players[s.activeIdx];
      if (!p || !p.slots || !p.slots[slotKey]) return;
      const it = p.slots[slotKey];
      if (it.noDrop) { this.log('🔒 Невозможно снять!'); return; }
      p.slots[slotKey] = null;
      p.inv.push(it);
      p.inv = this.stackInventory(p.inv);
      this.normalizePlayerStats(p);
      this.syncHeroProfile(p);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    dropItem(idx) {
      const s = this.db && this.db.session;
      const p = s && s.players && s.players[s.activeIdx];
      if (!p || !p.inv || !p.inv[idx]) return;
      p.inv.splice(idx, 1);
      this.normalizePlayerStats(p);
      this.syncHeroProfile(p);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    renderEquipModal(p) {
      const carry = this.getCarryInfo(p);
      const rCols = { 1: '#9e9e9e', 2: '#3b82f6', 3: '#a855f7', 4: '#ef4444' };
      const slotDefs = [['main', '🔫 Основное'], ['side', '🔫 Доп. оружие'], ['melee', '🔪 Холодное'], ['mag', '📦 Обойма'], ['mod', '🔭 Обвес'], ['meleeMod', '🧪 Яд клинка'], ['armor', '🛡️ Броня'], ['clothes', '🧥 Одежда'], ['boots', '👢 Обувь'], ['bag', '🎒 Рюкзак'], ['talisman', '🧿 Амулет']];
      let h = '<div style="position:fixed;inset:0;background:rgba(5,7,6,0.92);z-index:9100;display:flex;align-items:center;justify-content:center;padding:10px;">';
      h += '<div style="width:100%;max-width:420px;max-height:92dvh;overflow-y:auto;border:1px solid #6e2626;background:#140e0e;padding:12px;border-radius:6px;">';
      h += `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;border-bottom:1px solid #4a1c1c;padding-bottom:6px;"><b style="color:#d48a8a;">🎒 СНАРЯЖЕНИЕ (${carry.cur}/${carry.max} кг • ${carry.rawPct}%)</b><button class="btn btn-danger" style="width:auto !important;padding:4px 8px;font-size:11px;" onclick="STIKS.toggleInv()">✖</button></div>`;
      h += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;margin-bottom:8px;">';
      slotDefs.forEach(([sk, lbl]) => {
        const eq = p.slots && p.slots[sk];
        const r = eq ? this.resolveItemRank(eq) : 1;
        const eqTxt = eq ? `<b style="color:#f2dada;">${eq.n || eq.name}</b> <span style="color:${rCols[r]};">[P${r}]</span>` : '<span style="color:#6e5252;">пусто</span>';
        const btn = eq ? `<button class="btn" style="width:auto !important;padding:2px 5px;font-size:9px;margin-top:3px;" onclick="STIKS.unequipSlot('${sk}')">Снять</button>` : '';
        h += `<div style="background:#0d0909;border:1px solid #3d1c1c;padding:5px;border-radius:4px;font-size:10px;"><div><div style="color:#a87f7f;font-size:9px;">${lbl}</div><div>${eqTxt}</div></div>${btn}</div>`;
      });
      h += '</div><div style="font-size:11px;color:#d48a8a;font-weight:bold;margin-bottom:4px;">РЮКЗАК (' + p.inv.length + '):</div>';
      if (!p.inv.length) h += '<div style="color:#7a6060;font-size:11px;text-align:center;padding:6px 0;">Рюкзак пуст.</div>';
      else p.inv.forEach((it, idx) => {
        const r = this.resolveItemRank(it);
        const sl = this.detectSlot(it);
        const actLabel = (sl && !sl.startsWith('consumable_')) ? 'Надеть' : 'Исп.';
        h += `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid #2b1515;font-size:11px;"><span><b style="color:${rCols[r]};">[P${r}]</b> ${it.n || it.name}${(it.q || 1) > 1 ? ' x' + it.q : ''}</span><div style="display:flex;gap:4px;"><button class="btn btn-primary" style="width:auto !important;padding:3px 7px;font-size:10px;" onclick="STIKS.equipFromInv(${idx})">${actLabel}</button><button class="btn btn-danger" style="width:auto !important;padding:3px 7px;font-size:10px;" onclick="STIKS.dropItem(${idx})">✖</button></div></div>`;
      });
      return h + '</div></div>';
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 18 (ЛАВКА, АССОРТИМЕНТ И ЧЁРНЫЙ РЫНОК)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    getStashWeight(hr) {
      let sum = 0;
      (Array.isArray(hr.stash) ? hr.stash : []).forEach(it => {
        sum += (Number(it.w !== undefined ? it.w : (it.weight || 0))) * (Number(it.q || 1));
      });
      return Math.round(sum * 10) / 10;
    },

    calcItemPrice(it, hr) {
      const r = Math.max(1, Number(it && (it.rank || it.r || it.lvl || 1)) || 1);
      const base = it && (it.price || it.basePrice) ? Number(it.price || it.basePrice) : (r === 1 ? 5 : (r * 15));
      return base + ((hr && hr.isKvaz) ? 2 : 0);
    },

    findHeroByUid(uid) {
      if (!uid || !this.db || !this.db.families) return null;
      for (const fam of Object.keys(this.db.families)) {
        const found = (this.db.families[fam] || []).find(h => h && h.uid === uid);
        if (found) return found;
      }
      return null;
    },

    ensureTraderStock(hr) {
      const curLvl = hr.lvl || 0;
      const isKvaz = Boolean(hr.isKvaz);
      if (Array.isArray(hr.traderStock) && hr.traderStockLvl === curLvl && hr.traderStockKvaz === isKvaz && hr.traderStock.length > 0) {
        return hr.traderStock;
      }
      const pool = [
        { n: 'Обрез двустволки', cat: 'side', slot: 'side', rank: 1, a: 7, cal: '12g', w: 2.1 },
        { n: 'Косуха', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 5, w: 3.5 },
        { n: 'Горка-3', cat: 'clothes', slot: 'clothes', rank: 1, d: 2, w: 1.8 },
        { n: 'Походная аптечка', cat: 'med', rank: 1, heal: 35, w: 0.4 },
        { n: 'Чекушка водки (алкоголь)', cat: 'supply', slot: 'use', rank: 1, alcohol: true, spi: 3, w: 0.35 },
        { n: 'Тактический рюкзак (+15 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 15, w: 1.1 },
        { n: 'Автомат АК-74', cat: 'weapon', slot: 'main', rank: 2, a: 15, cal: '545', w: 3.6 },
        { n: 'Бронежилет 6Б23-1 (2 кл.)', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 15, w: 7.2 },
        { n: 'Оптический прицел ПСО-1', cat: 'mod', slot: 'mod', rank: 2, a: 3, w: 0.6 },
        { n: 'Яд для клинка «Гюрза»', cat: 'meleeMod', slot: 'meleeMod', rank: 2, poison: 4, w: 0.2 },
        { n: 'ВСС Винторез', cat: 'weapon', slot: 'main', rank: 3, a: 32, cal: '762', w: 2.6 },
        { n: 'Бронежилет 6Б43 (3 кл.)', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 30, w: 11.5 }
      ];
      if (Math.random() < (isKvaz ? 0.15 : 0.08)) {
        pool.push({ n: 'Чёрный жемчуг Улья', cat: 'supply', slot: 'use', rank: 3, pearl: 'black', price: 1000, w: 0.1 });
      }
      if (Math.random() < (isKvaz ? 0.08 : 0.04)) {
        pool.push({ n: 'Красный жемчуг Улья', cat: 'supply', slot: 'use', rank: 2, pearl: 'red', price: 3000, w: 0.1 });
      }
      if (isKvaz) {
        pool.push({ n: 'Белый жемчуг Улья', cat: 'supply', slot: 'use', rank: 4, pearl: 'white', price: 1000000, w: 0.1 });
      }
      hr.traderStock = pool.sort(() => Math.random() - 0.5).slice(0, 10).map(x => Object.assign({ q: 1 }, x));
      hr.traderStockLvl = curLvl;
      hr.traderStockKvaz = isKvaz;
      return hr.traderStock;
    },

    openShop(famOrUid, idx) {
      const hr = (typeof idx === 'number' && this.db.families[famOrUid]) ? this.db.families[famOrUid][idx] : this.findHeroByUid(famOrUid);
      if (!hr) return;
      if ((hr.asInfected || hr.isInfected) && !hr.isKvaz) {
        this.log('☣️ Обычные заражённые не допускаются в Лавку.');
        return;
      }
      this.syncSporans(hr);
      hr.inv = this.stackInventory(hr.inv || []);
      this.shopHeroUid = hr.uid;
      this.shopBarterSel = [];
      this.renderShopModal();
    },

    closeShop() {
      const el = document.getElementById('stiks-shop-modal');
      if (el) el.remove();
      this.shopHeroUid = null;
      this.shopBarterSel = [];
      if (this.renderLobby) this.renderLobby();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 19 (ОПЕРАЦИИ ЛАВКИ, ТАЙНИК И ОКНО)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    moveToStash(invIdx) {
      const hr = this.findHeroByUid(this.shopHeroUid);
      if (!hr || !hr.inv[invIdx]) return;
      const it = hr.inv[invIdx];
      hr.stash = Array.isArray(hr.stash) ? hr.stash : [];
      if (this.getStashWeight(hr) + (Number(it.w || 0) * Number(it.q || 1)) > 200) {
        this.log('❌ В личном тайнике недостаточно места (лимит 200 кг).');
        return;
      }
      hr.stash.push(hr.inv.splice(invIdx, 1).at(0));
      hr.stash = this.stackInventory(hr.stash);
      this.saveDB(); this.renderShopModal();
    },

    moveFromStash(stIdx) {
      const hr = this.findHeroByUid(this.shopHeroUid);
      if (!hr || !hr.stash || !hr.stash[stIdx]) return;
      hr.inv.push(hr.stash.splice(stIdx, 1).at(0));
      hr.inv = this.stackInventory(hr.inv);
      this.saveDB(); this.renderShopModal();
    },

    buyTraderItem(stIdx) {
      const hr = this.findHeroByUid(this.shopHeroUid);
      const stock = hr && this.ensureTraderStock(hr);
      const it = stock && stock[stIdx];
      if (!it) return;
      const price = this.calcItemPrice(it, hr);
      if (this._cleanSporans(hr) < price) { this.log(`❌ Нужно ${price} 🧬.`); return; }
      hr.spores = hr.sporans = hr.spores - price;
      hr.inv.push(JSON.parse(JSON.stringify(it)));
      hr.inv = this.stackInventory(hr.inv);
      stock.splice(stIdx, 1);
      this.saveDB();
      this.log(`🛒 Куплено: ${it.n} за ${price} 🧬.`);
      this.renderShopModal();
    },

    sellToTrader(invIdx) {
      const hr = this.findHeroByUid(this.shopHeroUid);
      const it = hr && hr.inv[invIdx];
      if (!it) return;
      const eq = hr.slots || {};
      if (Object.keys(eq).some(k => eq[k] && (eq[k] === it || (it.uid && eq[k].uid === it.uid)))) {
        this.log('🚫 Нельзя продать надетую вещь!');
        return;
      }
      const sellP = Math.max(1, Math.floor(this.calcItemPrice(it, hr) * 0.5));
      const nm = it.n || it.name || 'Предмет';
      this.consumeInvOne(hr, invIdx);
      hr.spores = hr.sporans = this._cleanSporans(hr) + sellP;
      this.saveDB();
      this.log(`💰 Продано: ${nm} за ${sellP} 🧬.`);
      this.renderShopModal();
    },

    toggleBarter(invIdx) {
      this.shopBarterSel = Array.isArray(this.shopBarterSel) ? this.shopBarterSel : [];
      const pos = this.shopBarterSel.indexOf(invIdx);
      if (pos !== -1) this.shopBarterSel.splice(pos, 1);
      else if (this.shopBarterSel.length < 2) this.shopBarterSel.push(invIdx);
      this.renderShopModal();
    },

    execBarter(traderIdx) {
      const hr = this.findHeroByUid(this.shopHeroUid);
      const stock = hr && this.ensureTraderStock(hr);
      const target = stock && stock[traderIdx];
      const sel = (this.shopBarterSel || []).slice().sort((a, b) => b - a);
      if (!target || sel.length !== 2 || !sel.every(i => hr.inv[i] && Number(hr.inv[i].rank || 1) === Number(target.rank || 1))) {
        this.log(`🔄 Выберите ровно 2 вещи того же ранга (${target ? target.rank : 1}) для обмена.`);
        return;
      }
      sel.forEach(i => this.consumeInvOne(hr, i));
      hr.inv.push(JSON.parse(JSON.stringify(target)));
      hr.inv = this.stackInventory(hr.inv);
      stock.splice(traderIdx, 1);
      this.shopBarterSel = [];
      this.saveDB();
      this.log(`🤝 Бартер 2→1 завершён: получено ${target.n}.`);
      this.renderShopModal();
    },

    renderShopModal() {
      const hr = this.findHeroByUid(this.shopHeroUid);
      if (!hr) return;
      const old = document.getElementById('stiks-shop-modal');
      if (old) old.remove();

      this._cleanSporans(hr);
      const stock = this.ensureTraderStock(hr);
      const stW = this.getStashWeight(hr);
      const sel = this.shopBarterSel || [];
      const title = hr.isKvaz ? '🏴‍☠️ ЧЁРНЫЙ РЫНОК (НАЦЕНКА КВАЗА +2 🧬)' : '🏪 ЛАВКА УЛЬЯ';

      const ov = document.createElement('div');
      ov.id = 'stiks-shop-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,6,0.92);z-index:9500;display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;font-family:monospace;color:#d6e5db;';

      let h = '<div style="width:100%;max-width:440px;max-height:92dvh;overflow-y:auto;border:1px solid #6e2626;background:#111613;padding:12px;border-radius:6px;font-size:11px;">';
      h += `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #5c2828;padding-bottom:6px;margin-bottom:8px;"><b style="color:#ff9e9e;font-size:13px;">${title}: ${hr.name} (Ур.${hr.lvl || 0})</b><button class="btn btn-danger" style="width:auto !important;padding:4px 8px;font-size:11px;" onclick="STIKS.closeShop()">✖ Выйти</button></div>`;
      h += `<div style="background:#1c1212;border:1px solid #5c2828;padding:6px;margin-bottom:8px;display:flex;justify-content:space-between;"><span>🧬 Спораны: <b>${hr.spores}</b> (0 кг)</span><span>📦 Тайник: <b>${stW} / 200 кг</b></span></div>`;
      h += '<div style="color:#e6c86e;font-weight:bold;margin-bottom:4px;">🛒 ТОРГОВЕЦ (обновление раз в уровень | бартер 2→1):</div>';

      stock.forEach((it, idx) => {
        const price = this.calcItemPrice(it, hr);
        h += `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid #253029;gap:4px;"><span>${it.n} [P${it.rank || 1}]</span><div style="display:flex;gap:3px;"><button class="btn btn-primary" style="width:auto !important;padding:2px 6px;font-size:10px;" onclick="STIKS.buyTraderItem(${idx})">${price} 🧬</button><button class="btn" style="width:auto !important;padding:2px 6px;font-size:10px;" onclick="STIKS.execBarter(${idx})">🔄 Бартер</button></div></div>`;
      });

      h += `<div style="color:#7fa88b;font-weight:bold;margin:8px 0 4px 0;">🎒 РЮКЗАК (выбрано для бартера: ${sel.length}/2):</div>`;
      (hr.inv || []).forEach((it, idx) => {
        const sellP = Math.max(1, Math.floor(this.calcItemPrice(it, hr) * 0.5));
        const isSel = sel.includes(idx);
        const qStr = (it.q || 1) > 1 ? ` x${it.q}` : '';
        h += `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid #1f2923;gap:4px;"><span>${it.n || it.name}${qStr} [P${it.rank || 1}]</span><div style="display:flex;gap:3px;"><button class="btn ${isSel ? 'btn-primary' : ''}" style="width:auto !important;padding:2px 5px;font-size:10px;" onclick="STIKS.toggleBarter(${idx})">☑</button><button class="btn" style="width:auto !important;padding:2px 5px;font-size:10px;" onclick="STIKS.sellToTrader(${idx})">+${sellP}🧬</button><button class="btn" style="width:auto !important;padding:2px 5px;font-size:10px;" onclick="STIKS.moveToStash(${idx})">📥 В тайник</button></div></div>`;
      });

      h += `<div style="color:#7fa88b;font-weight:bold;margin:8px 0 4px 0;">📦 ЛИЧНЫЙ ТАЙНИК (${stW} / 200 кг):</div>`;
      (hr.stash || []).forEach((it, idx) => {
        const qStr = (it.q || 1) > 1 ? ` x${it.q}` : '';
        h += `<div style="display:flex;justify-content:space-between;align-items:center;padding:4px 0;border-bottom:1px solid #1f2923;gap:4px;"><span>${it.n || it.name}${qStr}</span><button class="btn btn-primary" style="width:auto !important;padding:2px 6px;font-size:10px;" onclick="STIKS.moveFromStash(${idx})">📤 Взять</button></div>`;
      });

      h += '</div>';
      ov.innerHTML = h;
      document.body.appendChild(ov);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 20 (ПОСЕЛЕНИЕ: ПАНОРАМА 6 ЗДАНИЙ И РАСЧЁТ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  STIKS.settlement = STIKS.settlement || {};

  STIKS.settlement.BUILDINGS = {
    hotel:   { id: 'hotel',   title: '🏨 Гостиница',  cost: 2,  gain: 0, sfx: 'snore',   desc: 'Сон и восстановление ОЗ/бодрости (-2 сп.)' },
    grocery: { id: 'grocery', title: '🥖 Продлавка',  cost: 1,  gain: 0, sfx: 'chomp',   desc: 'Перекус в дорогу: +сытость и жажда (-1 сп.)' },
    canteen: { id: 'canteen', title: '🍲 Столовая',   cost: 2,  gain: 0, sfx: 'chomp',   desc: 'Плотный обед: +1 Вын и полная сытость (-2 сп.)' },
    sawmill: { id: 'sawmill', title: '🪚 Лесопилка',  cost: 0,  gain: 2, sfx: 'saw',     desc: 'Смена на пилораме: +2 сп. и +1 Сила' },
    smithy:  { id: 'smithy',  title: '⚒️ Кузница',    cost: 0,  gain: 2, sfx: 'anvil',   desc: 'Работа у горна: +2 сп. и +1 Выносливость' },
    mine:    { id: 'mine',    title: '⛏️ Шахта',      cost: 0,  gain: 2, sfx: 'pickaxe', desc: 'Добыча руды: +2 сп., +1 Сила и шанс самородка' }
  };

  STIKS.settlement.renderPanoramaSVG = function(hr) {
    const kvazAdd = (hr && hr.isKvaz) ? 2 : 0;
    const b = this.BUILDINGS;
    return '<svg viewBox="0 0 360 120" width="100%" style="background:#0b0d0c;border:1px solid #6e2626;border-radius:6px;display:block;">' +
      '<rect width="360" height="120" fill="#111613"/><line x1="0" y1="104" x2="360" y2="104" stroke="#6e2626" stroke-width="1.5"/>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.runBuildingTask(\'hotel\')"><rect x="8" y="28" width="50" height="76" fill="#1b2430" stroke="#38bdf8"/><text x="33" y="58" text-anchor="middle" fill="#fff" font-size="14">🏨</text><text x="33" y="74" text-anchor="middle" fill="#bae6fd" font-size="7.5" font-family="monospace">Отель</text><text x="33" y="86" text-anchor="middle" fill="#f87171" font-size="7.5" font-family="monospace">-' + (b.hotel.cost + kvazAdd) + '💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.runBuildingTask(\'grocery\')"><rect x="66" y="42" width="50" height="62" fill="#1e2920" stroke="#4ade80"/><text x="91" y="66" text-anchor="middle" fill="#fff" font-size="14">🥖</text><text x="91" y="79" text-anchor="middle" fill="#bbf7d0" font-size="7.5" font-family="monospace">Лавка</text><text x="91" y="90" text-anchor="middle" fill="#f87171" font-size="7.5" font-family="monospace">-' + (b.grocery.cost + kvazAdd) + '💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.runBuildingTask(\'canteen\')"><rect x="124" y="36" width="50" height="68" fill="#291e16" stroke="#fb923c"/><text x="149" y="62" text-anchor="middle" fill="#fff" font-size="14">🍲</text><text x="149" y="76" text-anchor="middle" fill="#fed7aa" font-size="7.5" font-family="monospace">Столовая</text><text x="149" y="88" text-anchor="middle" fill="#f87171" font-size="7.5" font-family="monospace">-' + (b.canteen.cost + kvazAdd) + '💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.runBuildingTask(\'sawmill\')"><rect x="182" y="40" width="52" height="64" fill="#241c14" stroke="#eab308"/><text x="208" y="64" text-anchor="middle" fill="#fff" font-size="14">🪚</text><text x="208" y="77" text-anchor="middle" fill="#fef08a" font-size="7.5" font-family="monospace">Лесопилка</text><text x="208" y="89" text-anchor="middle" fill="#4ade80" font-size="7.5" font-family="monospace">+2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.runBuildingTask(\'smithy\')"><rect x="242" y="34" width="52" height="70" fill="#291414" stroke="#f43f5e"/><text x="268" y="60" text-anchor="middle" fill="#fff" font-size="14">⚒️</text><text x="268" y="74" text-anchor="middle" fill="#fecdd3" font-size="7.5" font-family="monospace">Кузница</text><text x="268" y="86" text-anchor="middle" fill="#4ade80" font-size="7.5" font-family="monospace">+2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.runBuildingTask(\'mine\')"><polygon points="302,104 328,36 354,104" fill="#1c1924" stroke="#a855f7"/><text x="328" y="68" text-anchor="middle" fill="#fff" font-size="14">⛏️</text><text x="328" y="82" text-anchor="middle" fill="#e9d5ff" font-size="7.5" font-family="monospace">Шахта</text><text x="328" y="94" text-anchor="middle" fill="#4ade80" font-size="7.5" font-family="monospace">+2💎</text></g>' +
      '</svg>';
  };

  STIKS.settlement.runBuildingTask = function(bId) {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    const b = this.BUILDINGS[bId];
    if (!hr || !b) return;
    STIKS.bindHeroCompat(hr);
    const kvazAdd = hr.isKvaz ? 2 : 0;
    const realCost = b.cost > 0 ? (b.cost + kvazAdd) : 0;
    if (realCost > 0 && STIKS._cleanSporans(hr) < realCost) {
      STIKS.renderSettlementModal(`⚠️ Недостаточно споранов для «${b.title}» (нужно ${realCost} 💎).`);
      return;
    }
    if (typeof STIKS.playWorkSound === 'function') STIKS.playWorkSound(b.sfx);
    this.showClaimCard(hr, b, realCost);
  };

  STIKS.settlement.showClaimCard = function(hr, b, realCost) {
    const old = document.getElementById('stiks-claim-card');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-claim-card';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.88);z-index:9750;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#e6f5eb;';
    const summary = realCost > 0
      ? `Оплата услуг: <b>-${realCost} 💎</b> | ${b.desc}`
      : `Заработок за смену: <b>+${b.gain} 💎</b> | ${b.desc}`;
    ov.innerHTML = '<div style="width:100%;max-width:370px;background:#141a17;border:2px solid #4ade80;border-radius:8px;padding:14px;text-align:center;">' +
      '<div style="font-size:15px;font-weight:bold;color:#86efac;margin-bottom:8px;">' + b.title + ' — ЗАВЕРШЕНО</div>' +
      '<div style="font-size:11.5px;line-height:1.45;margin-bottom:12px;">' + summary + '</div>' +
      '<button id="btn-claim-confirm" class="btn btn-primary" style="width:100%;padding:8px;font-weight:bold;">✅ Забрать награду и рассчитаться</button></div>';
    document.body.appendChild(ov);
    document.getElementById('btn-claim-confirm').onclick = function() {
      ov.remove();
      if (realCost > 0) hr.spores = hr.sporans = Math.max(0, STIKS._cleanSporans(hr) - realCost);
      if (b.gain > 0) hr.spores = hr.sporans = STIKS._cleanSporans(hr) + b.gain;
      if (b.id === 'hotel') { hr.hp = hr.maxHp; hr.stamina = hr.maxStamina; }
      else if (b.id === 'grocery') { hr.food = hr.maxFood; hr.water = hr.maxWater; }
      else if (b.id === 'canteen') { hr.food = hr.maxFood; hr.water = hr.maxWater; hr.stats.end = STIKS._round100((hr.stats.end || 10) + 1); }
      else if (b.id === 'sawmill') { hr.stats.str = STIKS._round100((hr.stats.str || 10) + 1); }
      else if (b.id === 'smithy') { hr.stats.end = STIKS._round100((hr.stats.end || 10) + 1); }
      else if (b.id === 'mine') { hr.stats.str = STIKS._round100((hr.stats.str || 10) + 1); }
      STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
      STIKS.log(`🏘️ ${hr.name}: расчёт в «${b.title}» выполнен.`);
      STIKS.renderSettlementModal(`✅ Расчёт в «${b.title}» завершён!`);
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 21 (ПОСЕЛЕНИЕ: 5 ЗАВЕДЕНИЙ И СПАРРИНГ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  function calcPlacePrice(count) {
    let price = 1;
    const n = Math.max(0, Math.floor(Number(count) || 0));
    for (let i = 0; i < n; i++) price = Math.ceil(price * 1.3);
    return price;
  }

  Object.assign(STIKS.settlement, {
    PLACES: {
      shaman:  { id: 'shaman',  ico: '🔮', title: 'Знахарь',     desc: '+Цена к Духу и +1 ур. к случайному Дару' },
      library: { id: 'library', ico: '📚', title: 'Библиотека',  desc: '+Цена к Интеллекту и новая запись в Архив' },
      range:   { id: 'range',   ico: '🎯', title: 'Полигон',     desc: '+Цена/2 к Ловкости и +Цена/2 к Скорости' },
      gym:     { id: 'gym',     ico: '🏋️', title: 'Тренажёрка',  desc: '+Цена к Силе' },
      bar:     { id: 'bar',     ico: '🍺', title: 'Бар',         desc: '+Цена к Выносливости (риск пьяного дебоша!)' }
    },

    ensureState(hero) {
      if (!hero) return null;
      STIKS.bindHeroCompat(hero);
      const curLv = Number(hero.lvl || 0);
      const prev = hero.settlementState || {};
      const visited = (prev.level === curLv && prev.visited) ? prev.visited : {};
      const counts = Object.assign({ shaman: 0, library: 0, range: 0, gym: 0, bar: 0 }, prev.counts || {});
      hero.settlementState = {
        level: curLv,
        visited,
        counts,
        healerRitualUsed: (prev.level === curLv) ? Boolean(prev.healerRitualUsed) : false
      };
      hero.settlementFine = Number(hero.settlementFine || 0);
      return hero.settlementState;
    },

    getPlaceCost(hero, placeId) {
      const st = this.ensureState(hero);
      return st ? calcPlacePrice(st.counts[placeId]) : 1;
    },

    payFine(hero) {
      if (!hero) return { ok: false, msg: 'Боец не выбран.' };
      const fine = Number(hero.settlementFine || 0);
      if (fine <= 0) return { ok: true, msg: 'Штрафов нет.' };
      if (STIKS._cleanSporans(hero) < fine) return { ok: false, msg: `Не хватает споранов (нужно ${fine} 💎).` };
      hero.spores = hero.sporans = hero.spores - fine;
      hero.settlementFine = 0;
      STIKS.saveDB();
      return { ok: true, msg: `✅ Штраф ${fine} 💎 погашен! Доступ к заведениям открыт.` };
    },

    visit(hero, placeId) {
      const st = this.ensureState(hero);
      if (Number(hero.settlementFine || 0) > 0) return { ok: false, msg: `Вход закрыт охраной! Штраф: ${hero.settlementFine} 💎.` };
      const place = this.PLACES[placeId];
      if (!place) return { ok: false, msg: 'Неизвестное заведение.' };
      if (st.visited[placeId]) return { ok: false, msg: `Вы уже посещали «${place.title}» на уровне ${st.level}.` };

      const cost = this.getPlaceCost(hero, placeId);
      if (STIKS._cleanSporans(hero) < cost) return { ok: false, msg: `Недостаточно споранов (нужно ${cost} 💎).` };

      hero.spores = hero.sporans = hero.spores - cost;
      st.visited[placeId] = true;
      st.counts[placeId] = Number(st.counts[placeId] || 0) + 1;

      let report = '';
      if (placeId === 'shaman') {
        hero.stats.spi = STIKS._round100((hero.stats.spi || 10) + cost);
        report = `🔮 Знахарь окурил травами Улья: Дух +${cost}.`;
        const gKeys = Object.keys(hero.gifts || {});
        if (gKeys.length) {
          const pick = gKeys[Math.floor(Math.random() * gKeys.length)];
          const nl = Number(hero.gifts[pick].lvl || 1) + 1;
          hero.gifts[pick].lvl = hero.gifts[pick].level = nl;
          report += ` Дар «${(STIKS.DARS[pick] && STIKS.DARS[pick].name) || pick}» повышен до Ур.${nl}!`;
        }
      } else if (placeId === 'library') {
        hero.stats.int = STIKS._round100((hero.stats.int || 10) + cost);
        report = `📚 Изучены архивы рейдеров: Интеллект +${cost}.`;
        if (typeof STIKS.unlockNextArchiveEntry === 'function') {
          const arc = STIKS.unlockNextArchiveEntry();
          if (arc) report += ` Открыта запись Архива #${arc}!`;
        }
      } else if (placeId === 'range') {
        const half = Math.floor(cost / 2), rem = cost - half;
        hero.stats.agi = STIKS._round100((hero.stats.agi || 10) + half);
        hero.stats.spd = STIKS._round100((hero.stats.spd || 10) + rem);
        report = `🎯 Полоса препятствий пройдена: Ловкость +${half}, Скорость +${rem}.`;
      } else if (placeId === 'gym') {
        hero.stats.str = STIKS._round100((hero.stats.str || 10) + cost);
        report = `🏋️ Тренировка с железом: Сила +${cost}.`;
      } else if (placeId === 'bar') {
        if (Math.random() < 0.25) {
          ['str', 'agi', 'spd', 'end'].forEach(k => { hero.stats[k] = STIKS._round100((hero.stats[k] || 10) + cost); });
          hero.settlementFine = cost * 5;
          report = `🍺 ПЬЯНЫЙ ДЕБОШ! Разнесли бар: Сил/Ловк/Скор/Вын +${cost}! Штраф охраны: ${hero.settlementFine} 💎.`;
        } else {
          hero.stats.end = STIKS._round100((hero.stats.end || 10) + cost);
          report = `🍺 Кружка крепкого в Баре: Выносливость +${cost}.`;
        }
      }
      STIKS.recalcLevel(hero); STIKS.normalizePlayerStats(hero); STIKS.saveDB();
      return { ok: true, report: report + ` Следующий вход сюда: ${this.getPlaceCost(hero, placeId)} 💎.` };
    },

    useHealerRitual(hero) {
      const st = this.ensureState(hero);
      if (st.healerRitualUsed) return { ok: false, msg: `Обряд Знахаря уже проведён на уровне ${st.level}.` };
      st.healerRitualUsed = true;
      ['food', 'water', 'stamina', 'spore', 'mana'].forEach(k => {
        const maxK = 'max' + k.charAt(0).toUpperCase() + k.slice(1);
        if (hero[maxK]) hero[k] = Math.min(hero[maxK], Math.round((hero[k] || 0) + hero[maxK] * 0.5));
      });
      STIKS.saveDB();
      return { ok: true, msg: '🌿 Обряд Знахаря завершён: все шкалы жизнеобеспечения восполнены на +50%!' };
    },

    runTrainingDuel(heroA, heroB) {
      if (!heroA || !heroB || heroA.uid === heroB.uid) return { ok: false, msg: 'Выберите другого бойца для спарринга.' };
      if (heroA.family === heroB.family) return { ok: false, msg: 'Бойцы одной фамилии не спаррингуют друг с другом.' };
      const feeA = heroA.isKvaz ? 4 : 2, feeB = heroB.isKvaz ? 4 : 2;
      if (STIKS._cleanSporans(heroA) < feeA || STIKS._cleanSporans(heroB) < feeB) {
        return { ok: false, msg: `Нужно ${feeA} 💎 и ${feeB} 💎 на услуги лекаря после спарринга.` };
      }
      heroA.spores = heroA.sporans = heroA.spores - feeA;
      heroB.spores = heroB.sporans = heroB.spores - feeB;
      const powA = (heroA.stats.str || 10) + (heroA.stats.agi || 10) + Math.random() * 10;
      const powB = (heroB.stats.str || 10) + (heroB.stats.agi || 10) + Math.random() * 10;
      const win = powA >= powB ? heroA : heroB;
      const lose = win.uid === heroA.uid ? heroB : heroA;
      const stats = ['str', 'agi', 'spd', 'end', 'int', 'spi'];
      const wSk = stats[Math.floor(Math.random() * stats.length)];
      const lSk = stats[Math.floor(Math.random() * stats.length)];
      win.stats[wSk] = STIKS._round100((win.stats[wSk] || 10) + 2);
      lose.stats[lSk] = STIKS._round100((lose.stats[lSk] || 10) + 1);
      STIKS.recalcLevel(win); STIKS.recalcLevel(lose);
      STIKS.normalizePlayerStats(win); STIKS.normalizePlayerStats(lose);
      STIKS.saveDB();
      return { ok: true, msg: `🥊 Спарринг завершён! Победитель: <b>${win.name}</b> (+2 к стату), <b>${lose.name}</b> (+1 к стату). Лекарь залечил ссадины.` };
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 22 (ИНТЕРФЕЙС ОКНА ПОСЕЛЕНИЯ УЛЬЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  function getReadyHeroes() {
    const out = [];
    if (!STIKS.db || !STIKS.db.families) return out;
    Object.keys(STIKS.db.families).forEach(fam => {
      (STIKS.db.families[fam] || []).forEach((hr, idx) => {
        if (hr && hr.status !== 'dead') {
          hr.family = hr.family || fam;
          if (!hr.uid) hr.uid = 'hero_' + fam + '_' + idx;
          STIKS.bindHeroCompat(hr);
          out.push(hr);
        }
      });
    });
    return out;
  }

  Object.assign(STIKS, {
    openSettlement(famOrUid, idx) {
      const heroes = getReadyHeroes();
      if (!heroes.length) { this.log('❌ Нет доступных выживших для входа в Поселение.'); return; }
      let sel = (typeof idx === 'number' && this.db.families[famOrUid]) ? this.db.families[famOrUid][idx] : heroes.find(h => String(h.uid) === String(famOrUid));
      if (!sel) sel = heroes.find(h => h.family === this.activeFamily) || heroes[0];
      this._settlementActiveUid = sel.uid;
      this.renderSettlementModal();
    },

    closeSettlement() {
      const el = document.getElementById('stiks-settlement-modal');
      if (el) el.remove();
      this._settlementActiveUid = null;
      if (this.renderLobby) this.renderLobby();
    },

    settlementAction(act, arg) {
      const heroes = getReadyHeroes();
      const hr = heroes.find(h => String(h.uid) === String(this._settlementActiveUid)) || heroes[0];
      if (!hr) return;
      let msg = '';
      if (act === 'payFine') msg = this.settlement.payFine(hr).msg;
      else if (act === 'ritual') msg = this.settlement.useHealerRitual(hr).msg;
      else if (act === 'visit') {
        const r = this.settlement.visit(hr, arg);
        msg = r.ok ? r.report : ('⚠️ ' + r.msg);
      } else if (act === 'duel') {
        const selEl = document.getElementById('stiks-sett-duel-opp');
        const opp = heroes.find(x => String(x.uid) === String(selEl && selEl.value));
        const r = this.settlement.runTrainingDuel(hr, opp);
        msg = r.ok ? r.msg : ('⚠️ ' + r.msg);
      }
      if (msg) this.log(msg.replace(/<[^>]+>/g, ''));
      this.renderSettlementModal(msg);
    },

    renderSettlementModal(lastMsg) {
      const heroes = getReadyHeroes();
      if (!heroes.length) return;
      const hr = heroes.find(h => String(h.uid) === String(this._settlementActiveUid)) || heroes[0];
      this._settlementActiveUid = hr.uid;
      const old = document.getElementById('stiks-settlement-modal');
      if (old) old.remove();

      const st = this.settlement.ensureState(hr);
      const fine = Number(hr.settlementFine || 0);
      const ov = document.createElement('div');
      ov.id = 'stiks-settlement-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,6,0.94);z-index:9550;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#d6e5db;';

      let h = '<div style="width:100%;max-width:450px;max-height:92dvh;overflow-y:auto;border:1px solid #6e2626;background:#111613;padding:12px;border-radius:6px;font-size:11px;">';
      h += '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #5c2828;padding-bottom:6px;margin-bottom:8px;"><b style="color:#ff9e9e;font-size:13px;">🏘️ ПОСЕЛЕНИЕ УЛЬЯ</b><button class="btn btn-danger" style="width:auto;padding:4px 8px;" onclick="STIKS.closeSettlement()">✖ Выйти</button></div>';
      h += '<div style="margin-bottom:8px;">' + this.settlement.renderPanoramaSVG(hr) + '</div>';
      h += '<div style="display:flex;gap:6px;align-items:center;margin-bottom:8px;"><span>Боец:</span><select style="flex:1;background:#0b0d0c;color:#e6f5eb;border:1px solid #6e2626;padding:5px;" onchange="STIKS._settlementActiveUid=this.value;STIKS.renderSettlementModal()">';
      heroes.forEach(item => { h += `<option value="${item.uid}" ${String(item.uid) === String(hr.uid) ? 'selected' : ''}>${item.family} ${item.name} (Ур.${item.lvl || 0} | 💎${item.spores || 0})</option>`; });
      h += '</select></div>';
      h += `<div style="background:#1c1212;border:1px solid #5c2828;padding:6px 8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;"><span>💎 Спораны: <b>${hr.spores || 0}</b></span><button class="btn" ${st.healerRitualUsed ? 'disabled' : ''} style="width:auto;padding:3px 7px;font-size:10px;border-color:#4ade80;color:#86efac;" onclick="STIKS.settlementAction('ritual')">${st.healerRitualUsed ? '✓ Обряд проведён' : '🌿 Обряд Знахаря (+50%)'}</button></div>`;
      if (lastMsg) h += `<div style="background:#132419;border:1px solid #4a7a5c;color:#b8f0ca;padding:7px;margin-bottom:8px;border-radius:4px;">${lastMsg}</div>`;
      if (fine > 0) h += `<div style="background:#2b1111;border:1px solid #b83232;padding:8px;margin-bottom:8px;"><div style="color:#ff8a8a;margin-bottom:5px;">🚨 Штраф за дебош: ${fine} 💎</div><button class="btn btn-primary" style="width:100%;" onclick="STIKS.settlementAction('payFine')">💰 Оплатить штраф</button></div>`;

      Object.keys(this.settlement.PLACES).forEach(pk => {
        const pl = this.settlement.PLACES[pk], visited = Boolean(st.visited && st.visited[pk]), pCost = this.settlement.getPlaceCost(hr, pk);
        h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#0d110f;border:1px solid #2b3830;padding:6px;margin-bottom:5px;border-radius:4px;gap:6px;"><div><b>${pl.ico} ${pl.title}</b><div style="color:#9aa89e;font-size:10px;">${pl.desc}</div></div><button class="btn ${visited ? '' : 'btn-primary'}" ${(visited || fine > 0) ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.settlementAction('visit','${pk}')">${visited ? `✓ (след. ${pCost}💎)` : `Зайти (${pCost}💎)`}</button></div>`;
      });

      const others = heroes.filter(x => String(x.uid) !== String(hr.uid) && x.family !== hr.family);
      if (others.length) {
        h += '<div style="color:#7fa88b;font-weight:bold;margin:8px 0 5px 0;">🥊 СПАРРИНГ (лекарь 2 💎 / 4 💎 Кваз):</div><div style="display:flex;gap:5px;"><select id="stiks-sett-duel-opp" style="flex:1;background:#0b0d0c;color:#d6e5db;border:1px solid #3d4f44;padding:5px;">';
        others.forEach(op => { h += `<option value="${op.uid}">${op.family} ${op.name} (Ур.${op.lvl || 0})</option>`; });
        h += '</select><button class="btn" style="width:auto;padding:5px 8px;border-color:#8f2d2d;color:#ff9e9e;" onclick="STIKS.settlementAction(\'duel\')">⚔️ Бой</button></div>';
      }
      ov.innerHTML = h + '</div>';
      document.body.appendChild(ov);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 23 (БОЕВОЙ АУДИО-ДВИЖОК BSIM_AUDIO)
// ============================================================================
(function(global) {
  'use strict';

  global.BSIM_AUDIO = {
    ctx: null,
    bgmOn: false,
    bgmTimer: null,
    stepIdx: 0,
    trackIdx: 0,

    TRACKS: [
      { name: 'Пас-дам-бас', ms: 195, notes: [{ f: 110, d: 0.16, t: 'triangle', v: 0.045 }, { f: 130.8, d: 0.16, t: 'triangle', v: 0.045 }, { f: 98, d: 0.24, t: 'triangle', v: 0.055 }, { f: 0, d: 0.1, t: 'sine', v: 0 }, { f: 146.8, d: 0.14, t: 'triangle', v: 0.045 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.045 }, { f: 130.8, d: 0.22, t: 'triangle', v: 0.055 }, { f: 0, d: 0.1, t: 'sine', v: 0 }] },
      { name: 'Пульс Улья', ms: 215, notes: [{ f: 82.4, d: 0.18, t: 'sawtooth', v: 0.03 }, { f: 82.4, d: 0.12, t: 'sawtooth', v: 0.025 }, { f: 98, d: 0.18, t: 'sawtooth', v: 0.032 }, { f: 110, d: 0.22, t: 'triangle', v: 0.045 }, { f: 0, d: 0.1, t: 'sine', v: 0 }] },
      { name: 'Carry On Wayward Son', ms: 185, notes: [{ f: 220, d: 0.15, t: 'triangle', v: 0.046 }, { f: 196, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220, d: 0.2, t: 'triangle', v: 0.05 }, { f: 164.8, d: 0.18, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.1, t: 'sine', v: 0 }] },
      { name: 'Калинка-Малинка', ms: 155, notes: [{ f: 246.9, d: 0.22, t: 'triangle', v: 0.05 }, { f: 220, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185, d: 0.12, t: 'triangle', v: 0.044 }, { f: 196, d: 0.12, t: 'triangle', v: 0.044 }, { f: 220, d: 0.18, t: 'triangle', v: 0.048 }, { f: 0, d: 0.1, t: 'sine', v: 0 }] },
      { name: 'Группа крови (Кино)', ms: 205, notes: [{ f: 220, d: 0.2, t: 'triangle', v: 0.048 }, { f: 220, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.15, t: 'triangle', v: 0.046 }, { f: 261.6, d: 0.24, t: 'triangle', v: 0.05 }, { f: 196, d: 0.24, t: 'triangle', v: 0.05 }, { f: 164.8, d: 0.26, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
      { name: 'Имперский марш', ms: 230, notes: [{ f: 196, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 196, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 155.6, d: 0.18, t: 'sawtooth', v: 0.034 }, { f: 233.1, d: 0.1, t: 'sawtooth', v: 0.034 }, { f: 196, d: 0.28, t: 'sawtooth', v: 0.036 }, { f: 0, d: 0.16, t: 'sine', v: 0 }] }
    ],

    ensureCtx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return this.ctx;
    },

    nextTrack() {
      this.trackIdx = (this.trackIdx + 1) % this.TRACKS.length;
      this.stepIdx = 0;
      if (this.bgmOn) this.startLoop();
      const btn = document.getElementById('btn-bsim-bgm');
      if (btn) btn.textContent = '🎵 ' + (this.trackIdx + 1) + '/' + this.TRACKS.length + ': ' + (this.bgmOn ? 'ВКЛ' : 'ВЫКЛ');
    },

    toggleBgm() {
      this.bgmOn = !this.bgmOn;
      const btn = document.getElementById('btn-bsim-bgm');
      if (btn) btn.textContent = '🎵 ' + (this.trackIdx + 1) + '/' + this.TRACKS.length + ': ' + (this.bgmOn ? 'ВКЛ' : 'ВЫКЛ');
      if (this.bgmOn) { this.ensureCtx(); this.stepIdx = 0; this.startLoop(); }
      else if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; }
    },

    startLoop() {
      if (this.bgmTimer) clearInterval(this.bgmTimer);
      const tr = this.TRACKS[this.trackIdx] || this.TRACKS.at(0);
      this.bgmTimer = setInterval(() => {
        if (!this.bgmOn) return;
        const c = this.ensureCtx();
        if (!c) return;
        const curTr = this.TRACKS[this.trackIdx] || this.TRACKS.at(0);
        const note = curTr.notes[this.stepIdx % curTr.notes.length];
        this.stepIdx++;
        if (note && note.f > 0) {
          const now = c.currentTime, o = c.createOscillator(), g = c.createGain();
          o.type = note.t; o.frequency.setValueAtTime(note.f, now);
          g.gain.setValueAtTime(note.v, now); g.gain.exponentialRampToValueAtTime(0.001, now + note.d);
          o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + note.d + 0.01);
        }
      }, tr.ms || 190);
    },

    playSfx(kind) {
      const c = this.ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      if (kind === 'gun') {
        const buf = c.createBuffer(1, c.sampleRate * 0.16, c.sampleRate), data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.04));
        const src = c.createBufferSource(); src.buffer = buf;
        const g = c.createGain(); g.gain.setValueAtTime(0.18, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        src.connect(g); g.connect(c.destination); src.start(now);
      } else if (kind === 'card') {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(950, now); o.frequency.exponentialRampToValueAtTime(420, now + 0.06);
        g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + 0.075);
      } else {
        const o = c.createOscillator(), g = c.createGain();
        o.type = kind === 'shout' || kind === 'dar' ? 'triangle' : 'sawtooth';
        o.frequency.setValueAtTime(kind === 'shout' ? 440 : 280, now);
        o.frequency.exponentialRampToValueAtTime(kind === 'shout' ? 660 : 75, now + 0.15);
        g.gain.setValueAtTime(0.14, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        o.connect(g); g.connect(c.destination); o.start(now); o.stop(now + 0.17);
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 24 (ЕДИНОЕ БОЕВОЕ ЯДРО STIKS_COMBAT_CORE)
// ============================================================================
(function(global) {
  'use strict';

  global.STIKS_COMBAT_CORE = {
    state: null,
    Z_RANKS: [
      { r: 0, name: 'Ползун',     minLvl: 0,  maxLvl: 0,  hp: 10,  agi: 10,   dmg: 2,   sound: 'Царап!', sfx: 'bite' },
      { r: 1, name: 'Медляк',     minLvl: 1,  maxLvl: 4,  hp: 36,  agi: 15,   dmg: 5,   sound: 'Цап!',   sfx: 'bite' },
      { r: 2, name: 'Джампер',    minLvl: 5,  maxLvl: 10, hp: 76,  agi: 26,   dmg: 12,  sound: 'Вжик!',  sfx: 'melee' },
      { r: 3, name: 'Бегун',      minLvl: 11, maxLvl: 20, hp: 140, agi: 52,   dmg: 24,  sound: 'Кусь!',  sfx: 'bite' },
      { r: 4, name: 'Лотерейщик', minLvl: 21, maxLvl: 30, hp: 220, agi: 126,  dmg: 40,  sound: 'Бум!',   sfx: 'gun' },
      { r: 5, name: 'Топтун',     minLvl: 31, maxLvl: 36, hp: 290, agi: 241,  dmg: 70,  sound: 'БА-БАХ!',sfx: 'gun' },
      { r: 6, name: 'Кусач',      minLvl: 37, maxLvl: 40, hp: 330, agi: 358,  dmg: 116, sound: 'ХРУСТЬ!',sfx: 'bite' },
      { r: 7, name: 'Рубер',      minLvl: 41, maxLvl: 49, hp: 380, agi: 596,  dmg: 184, sound: 'РАЗРЫВ!',sfx: 'bite' },
      { r: 8, name: 'Элита',      minLvl: 50, maxLvl: 60, hp: 460, agi: 1468, dmg: 355, sound: 'КРАШ!',  sfx: 'gun' },
      { r: 9, name: 'Суперэлита', minLvl: 61, maxLvl: 70, hp: 600, agi: 2563, dmg: 554, sound: 'АННИГИЛЯЦИЯ!', sfx: 'crit' }
    ],

    calcMana(m1, m30, lvl) {
      if (!m1 && !m30) return 0;
      const ratio = (Math.max(1, Math.min(30, lvl)) - 1) / 29;
      return Math.max(0, Math.round(m1 - (m1 - m30) * ratio));
    },

    calcMaxCharges(lvl) {
      const l = Math.max(1, Math.min(30, Number(lvl) || 1));
      return l >= 30 ? 4 : (l >= 20 ? 3 : (l >= 10 ? 2 : 1));
    },

    getPlayerRankByLvl(lvl) {
      const l = Math.max(0, Number(lvl) || 0);
      for (let i = 0; i < this.Z_RANKS.length; i++) {
        if (l >= this.Z_RANKS[i].minLvl && l <= this.Z_RANKS[i].maxLvl) return this.Z_RANKS[i].r;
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
      if (p.heroRef && global.STIKS && typeof global.STIKS.grantActionXp === 'function') {
        const gained = global.STIKS.grantActionXp(p.heroRef, statKey, baseDelta);
        p.hp = p.heroRef.hp; p.maxHp = p.heroRef.maxHp;
        p.mana = p.heroRef.mana; p.maxMana = p.heroRef.maxMana;
        p.lvl = p.heroRef.lvl; p.rank = this.getPlayerRankByLvl(p.lvl);
        return gained;
      }
      return 0;
    },

    startFromHero(hero, enemiesRaw, zId) {
      const S = global.STIKS;
      const archKey = hero.isKvaz ? 'kvaz' : (hero.asInfected ? 'infected' : (hero.arch || 'kachok'));
      const arch = (S.ARCHETYPES && S.ARCHETYPES[archKey]) || S.ARCHETYPES.kachok;
      const lvl = Math.max(0, Number(hero.lvl) || 0);
      const pRank = this.getPlayerRankByLvl(lvl);

      const isInfNoWeap = (hero.asInfected || hero.isInfected) && !hero.isKvaz && lvl < 20 && !(hero.gifts && hero.gifts.vaishnavism);
      const slotKey = isInfNoWeap ? null : (hero.slots.main ? 'main' : (hero.slots.side ? 'side' : (hero.slots.melee ? 'melee' : null)));
      const wObj = slotKey ? hero.slots[slotKey] : null;
      const isGun = Boolean(wObj && (slotKey === 'main' || slotKey === 'side' || wObj.cal));
      const modAdd = (isGun && hero.slots.mod) ? Number(hero.slots.mod.a || hero.slots.mod.rank || 2) : 0;
      const weap = wObj
        ? { name: wObj.n || wObj.name, cls: S.resolveItemRank(wObj), dmg: (Number(wObj.a || wObj.dmg || 4) + modAdd), isGun, sound: isGun ? 'Тра-та-та!' : 'Хрясь!', sfx: isGun ? 'gun' : 'melee' }
        : { name: isInfNoWeap ? 'Когти Улья' : 'Кулаки', cls: isInfNoWeap ? Math.max(1, Math.min(4, 1 + Math.floor(lvl / 15))) : 1, dmg: isInfNoWeap ? (6 + Math.floor(lvl * 1.2)) : 4, isGun: false, sound: isInfNoWeap ? 'РРР-ЦАП!' : 'Дыщ!', sfx: 'melee' };

      const armObj = hero.slots.armor, cloObj = hero.slots.clothes;
      const stoneLvl = (hero.gifts && hero.gifts.stone_skin) ? Number(hero.gifts.stone_skin.lvl || 1) : 0;
      const armFlat = (armObj ? Number(armObj.d || armObj.def || 5) : 0) + (cloObj ? Number(cloObj.d || cloObj.def || 2) : 0) + (stoneLvl > 0 ? Math.round((1 + (stoneLvl - 1) * 0.1) * 5) : 0);
      const armCls = armObj ? S.resolveItemRank(armObj) : 0;

      const learned = [];
      Object.keys(hero.gifts || {}).forEach(gid => {
        const gSt = hero.gifts[gid], gMeta = S.DARS && S.DARS[gid];
        if (!gSt || !gMeta) return;
        const gl = Number(gSt.lvl || 1), maxC = gMeta.type === 'passive' ? 0 : this.calcMaxCharges(gl);
        learned.push({ darKey: gid, branchId: '', lvl: gl, charges: maxC, maxCharges: maxC, usedRound: false });
        Object.keys(gSt.branches || {}).forEach(bk => {
          const bSt = gSt.branches[bk], bMeta = (gMeta.branches || []).find(b => b.id === bk);
          if (!bSt || !bMeta) return;
          const bl = Number(bSt.lvl || 1), bMaxC = bMeta.type === 'passive' ? 0 : this.calcMaxCharges(bl);
          learned.push({ darKey: gid, branchId: bk, lvl: bl, charges: bMaxC, maxCharges: bMaxC, usedRound: false });
        });
      });

      const enemies = (enemiesRaw || []).map((en, idx) => {
        const rNum = Math.max(0, Math.min(9, Number(en.rank) || 0));
        const zInfo = this.Z_RANKS[rNum] || this.Z_RANKS.at(0);
        const dist = weap.isGun ? Math.max(0, 2 + (pRank - rNum)) : 0;
        return { id: 'en_' + idx, name: en.name || zInfo.name, rank: rNum, lvl: en.lvl || zInfo.minLvl, dist, maxDist: Math.max(1, dist), hp: en.hp || zInfo.hp, maxHp: en.maxHp || zInfo.hp, dmg: en.dmg || zInfo.dmg, sound: zInfo.sound, sfx: zInfo.sfx, stun: 0, debuff: 0, dead: false, isHuman: Boolean(en.isHuman) };
      });

      this.state = {
        mode: 'game', zId, round: 1, busy: false, finished: false, activeId: '',
        player: { heroRef: hero, name: hero.name, archKey, ico: arch.ico || '✨', lvl, rank: pRank, img: S.resolvePortrait(hero), hp: hero.hp, maxHp: hero.maxHp, mana: hero.mana, maxMana: hero.maxMana, stats: hero.stats, weap, armCls, armFlat, skill: arch.skill, skillType: arch.skillType || 'active', skillUsed: false, phrase: arch.phrase, learned, shieldHits: 0 },
        enemies
      };
      return this.state;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 25 (БОЕВОЙ РЕНДЕР BSIM_UI)
// ============================================================================
(function(global) {
  'use strict';

  function ensureCombatCss() {
    if (document.getElementById('stiks-bsim-css')) return;
    const st = document.createElement('style');
    st.id = 'stiks-bsim-css';
    st.textContent = '#combat-stage{position:relative;width:100%;height:220px;border:1px solid #8f2d2d;border-radius:6px;overflow:hidden;background:#090b0a;margin-bottom:8px;}' +
      '.dist-pill{position:absolute;top:5px;left:50%;transform:translateX(-50%);z-index:4;background:rgba(10,12,11,0.9);border:1px solid #6e2626;color:#e6c86e;padding:2px 8px;border-radius:10px;font-size:10px;white-space:nowrap;}' +
      '.col-fighters{position:absolute;top:26px;bottom:6px;z-index:2;display:flex;flex-direction:column;justify-content:center;gap:4px;pointer-events:none;}' +
      '.enemy-lane{position:relative;height:29px;width:100%;}.enemy-lane .mini-unit{position:absolute;transition:right 0.55s ease,transform 0.25s ease;}' +
      '.mini-unit{position:relative;display:flex;align-items:center;gap:4px;background:rgba(10,13,12,0.88);border:1px solid #5c2828;border-radius:4px;padding:2px 4px;}' +
      '.mini-unit.ally{border-color:#2e7d4f;}.mini-unit.enemy{flex-direction:row-reverse;}.mini-unit.dead{opacity:0.32;filter:grayscale(1);}' +
      '.mini-unit.active-turn{transform:scale(1.06);box-shadow:0 0 8px #ff9e9e;border-color:#ff9e9e;z-index:4;}' +
      '.mini-pic{width:20px;height:23px;border-radius:3px;overflow:hidden;background:#140e0e;}.mini-pic img{width:100%;height:100%;object-fit:cover;}' +
      '.mini-lbl{font-size:9px;color:#eef7f1;max-width:74px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '.mini-bar{width:54px;height:3px;background:#241212;border-radius:2px;overflow:hidden;margin-top:2px;}.mini-fill{height:100%;background:#e53935;}.mini-fill.ally{background:#4caf50;}' +
      '.float-layer{position:absolute;inset:0;z-index:5;pointer-events:none;}.float-pop{position:absolute;font-weight:bold;font-size:10px;padding:1px 4px;border-radius:3px;background:rgba(0,0,0,0.75);color:#fff;}' +
      '.skill-banner{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:80%;background:rgba(18,12,28,0.95);border:2px solid #a855f7;border-radius:8px;padding:8px;text-align:center;z-index:8;color:#f3e8ff;}';
    document.head.appendChild(st);
  }

  global.BSIM_UI = {
    wait(ms) { return new Promise(res => setTimeout(res, ms)); },

    log(html) {
      const feed = document.getElementById('sim-feed');
      if (!feed) return;
      const d = document.createElement('div');
      d.style.cssText = 'padding:2px 0;border-bottom:1px dashed #1f1212;';
      d.innerHTML = html;
      feed.appendChild(d);
      feed.scrollTop = feed.scrollHeight;
    },

    showSkillBanner(ico, title, shout) {
      const layer = document.getElementById('stage-floats');
      if (!layer) return;
      const el = document.createElement('div');
      el.className = 'skill-banner';
      el.innerHTML = `<div style="font-size:22px;">${ico}</div><div style="font-weight:bold;font-size:12px;">${title}</div><div style="font-size:10px;color:#d8b4fe;">«${shout}»</div>`;
      layer.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.remove(); }, 1500);
    },

    popBack(unitDomId, isLeft, txt) {
      const layer = document.getElementById('stage-floats'), unit = document.getElementById(unitDomId), stage = document.getElementById('combat-stage');
      if (!layer || !unit || !stage) return;
      const uR = unit.getBoundingClientRect(), sR = stage.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = 'float-pop';
      el.textContent = txt;
      el.style.top = Math.max(20, Math.round(uR.top - sR.top - 4)) + 'px';
      if (isLeft) el.style.left = '12px'; else el.style.right = '12px';
      layer.appendChild(el);
      setTimeout(() => { if (el.parentNode) el.remove(); }, 1300);
    },

    renderStage() {
      ensureCombatCss();
      const st = global.STIKS_COMBAT_CORE.state;
      const vp = document.getElementById('game-viewport');
      if (!st || !vp) return;
      const p = st.player, S = global.STIKS;
      const skillOpened = p.heroRef ? S.isRealSkillUnlocked(p.heroRef) : true;
      const skillTitle = skillOpened ? p.skill : '🤪 Что-то учудить';
      const pPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));

      let h = '<div style="background:#111613;border:1px solid #8f2d2d;border-radius:6px;padding:8px;font-size:11px;">';
      h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;"><b style="color:#ff9e9e;">⚔️ БОЙ • РАУНД ' + st.round + '</b><button id="btn-bsim-bgm" class="btn" style="width:auto;padding:2px 6px;font-size:10px;" onclick="BSIM_AUDIO.toggleBgm()">🎵 1/6: ' + (global.BSIM_AUDIO.bgmOn ? 'ВКЛ' : 'ВЫКЛ') + '</button></div>';
      h += '<div id="combat-stage"><div class="dist-pill">' + (st.finished ? (p.hp > 0 ? '🏆 ПОБЕДА' : '💀 ПОРАЖЕНИЕ') : ('Раунд ' + st.round)) + '</div>';
      h += `<div class="col-fighters" style="left:4%;"><div id="u-player" class="mini-unit ally ${st.activeId === 'u-player' ? 'active-turn' : ''} ${p.hp <= 0 ? 'dead' : ''}"><div class="mini-pic"><img src="${p.img}"></div><div><div class="mini-lbl">${p.name}</div><div class="mini-bar"><div class="mini-fill ally" style="width:${pPct}%;"></div></div></div></div></div>`;
      h += '<div class="col-fighters" style="right:2%;width:64%;">';
      st.enemies.forEach(en => {
        const rPct = en.dist <= 0 ? 52 : Math.round(2 + (1 - en.dist / Math.max(1, en.maxDist)) * 44);
        const ePct = Math.max(0, Math.min(100, Math.round((en.hp / Math.max(1, en.maxHp)) * 100)));
        const tag = en.dead ? '💀' : (en.stun > 0 ? '💫СТАН' : (en.debuff > 0 ? '⬇️-25%' : (en.dist > 0 ? `[${en.dist}х]` : '[УПОР]')));
        h += `<div class="enemy-lane"><div id="u-${en.id}" class="mini-unit enemy ${st.activeId === 'u-' + en.id ? 'active-turn' : ''} ${en.dead ? 'dead' : ''}" style="right:${rPct}%;"><div><div class="mini-lbl">${en.name} ${tag}</div><div class="mini-bar"><div class="mini-fill" style="width:${ePct}%;"></div></div></div></div></div>`;
      });
      h += '</div><div id="stage-floats" class="float-layer"></div></div>';
      h += `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#140e0e;padding:5px;border-radius:4px;margin-bottom:6px;font-size:10px;"><div>❤️ ОЗ: <b>${p.hp}/${p.maxHp}</b></div><div>🔮 Мана: <b>${p.mana}/${p.maxMana}</b></div><div>🛡 Броня: <b>${p.armFlat}</b></div></div>`;

      if (st.finished) {
        h += '<button class="btn btn-primary" style="width:100%;padding:8px;font-weight:bold;margin-bottom:6px;" onclick="STIKS.closeCombatModal()">Продолжить ▶</button>';
      } else {
        const dis = st.busy ? 'disabled' : '';
        h += `<div style="display:flex;gap:5px;margin-bottom:6px;"><button class="btn btn-primary" ${dis} style="flex:2;" onclick="BSIM_UI.actAttack()">🎲 Атака (2d6)</button><button class="btn btn-danger" ${dis} style="flex:1;" onclick="STIKS.combatFlee()">🏃 Сбежать</button></div>`;
        if (p.skillType !== 'trigger' && p.skillType !== 'passive') {
          h += `<button class="btn" ${(st.busy || p.skillUsed) ? 'disabled' : ''} style="width:100%;margin-bottom:5px;text-align:left;" onclick="BSIM_UI.actSkill()">${p.ico} ${skillTitle}</button>`;
        }
        p.learned.forEach((item, idx) => {
          const dar = S.DARS && S.DARS[item.darKey];
          if (!dar) return;
          const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
          const tp = br ? br.type : dar.type, title = br ? br.name : dar.name;
          if (tp === 'active') {
            const pct = global.STIKS_COMBAT_CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
            const cost = Math.floor(p.maxMana * (pct / 100));
            h += `<button class="btn" ${(st.busy || item.usedRound || (item.maxCharges > 0 && item.charges <= 0)) ? 'disabled' : ''} style="width:100%;margin-bottom:4px;text-align:left;border-color:#6b3fa0;color:#e2caff;" onclick="BSIM_UI.actLearned(${idx})">🧬 ${title} (Ур.${item.lvl}) [${item.charges}/${item.maxCharges}] • ${cost} м.</button>`;
          }
        });
      }
      const prevFeed = document.getElementById('sim-feed');
      const savedHtml = prevFeed ? prevFeed.innerHTML : '';
      h += `<div id="sim-feed" style="background:#080908;border:1px solid #3d1c1c;border-radius:4px;padding:6px;height:120px;overflow-y:auto;font-size:11px;">${savedHtml}</div></div>`;
      vp.innerHTML = h;
      const nf = document.getElementById('sim-feed');
      if (nf) nf.scrollTop = nf.scrollHeight;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 26 (БОЕВАЯ ЛОГИКА BSIM_UI)
// ============================================================================
(function(global) {
  'use strict';
  const UI = global.BSIM_UI;

  Object.assign(UI, {
    getTargetsPool() {
      const st = global.STIKS_COMBAT_CORE.state;
      const alive = (st && st.enemies || []).filter(e => !e.dead);
      if (!alive.length) return [];
      const sorted = alive.slice().sort((a, b) => a.dist - b.dist);
      if (!st.player.weap.isGun) {
        const close = sorted.filter(e => e.dist <= 0);
        return close.length ? close : sorted.slice(0, 1);
      }
      return sorted;
    },

    checkBattleEnd() {
      const st = global.STIKS_COMBAT_CORE.state;
      if (!st || st.finished) return false;
      const alive = st.enemies.filter(e => !e.dead);
      if (!alive.length) {
        st.finished = true; st.busy = false; st.activeId = '';
        this.log('🏆 <b>ПОБЕДА!</b> Все противники уничтожены!');
        this.renderStage();
        if (global.STIKS && typeof global.STIKS._onBsimVictory === 'function') global.STIKS._onBsimVictory(st);
        return true;
      }
      if (st.player.hp <= 0) {
        st.finished = true; st.busy = false; st.activeId = '';
        this.log('💀 <b>ПОРАЖЕНИЕ!</b> ' + st.player.name + ' пал в бою.');
        this.renderStage();
        if (global.STIKS && typeof global.STIKS._onBsimDefeat === 'function') global.STIKS._onBsimDefeat(st);
        return true;
      }
      return false;
    },

    async actAttack() {
      const st = global.STIKS_COMBAT_CORE.state;
      if (!st || st.busy || st.finished) return;
      const p = st.player;
      st.busy = true; st.activeId = 'u-player';
      this.renderStage();

      let reroll = true, combo = 0;
      while (reroll && combo < 5) {
        reroll = false; combo++;
        const pool = this.getTargetsPool();
        if (!pool.length) break;
        const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
        const isDouble = (d1 === d2), isCritLuck = (d1 === 1 && d2 === 1), isCritFail = (d1 === 6 && d2 === 6);
        if (isDouble) { global.STIKS.playDoubleSound(); global.STIKS_COMBAT_CORE.grantCombatXp('spi', 1); }
        if (isCritFail) {
          global.BSIM_AUDIO.playSfx('bite');
          this.popBack('u-player', true, '🎲 [6-6] ОСЕЧКА!');
          this.log('💀 Бросок <b>[6-6]</b>: срыв атаки / осечка!');
          await this.wait(1100);
          break;
        }
        const targets = pool.slice(0, Math.min(d1, pool.length));
        this.log(`🎲 <b>${p.name}</b> бросок <b>[${d1}-${d2}]</b> (целей: ${targets.length})${isCritLuck ? ' [1-1 КРИТ ×2!]' : (isDouble ? ' [ДУБЛЬ → ПЕРЕБРОС!]' : '')}`);
        for (let t = 0; t < targets.length; t++) {
          const trg = targets.at(t);
          if (trg.dead) continue;
          const mult = global.STIKS_COMBAT_CORE.getMult(p.weap.cls, trg.rank);
          const statAdd = Math.round(p.weap.isGun ? (p.stats.agi || 10) * 0.25 : (p.stats.str || 10) * 0.35);
          const kvazFlat = (p.heroRef && p.heroRef.isKvaz && !p.weap.isGun) ? Math.round(p.lvl * 1.5) : 0;
          const dmg = Math.max(1, Math.round((p.weap.dmg + d2 + statAdd + kvazFlat) * mult * (isCritLuck ? 2 : 1)));
          trg.hp = Math.max(0, trg.hp - dmg);
          if (trg.hp <= 0) trg.dead = true;
          global.STIKS_COMBAT_CORE.grantCombatXp(p.weap.isGun ? 'agi' : 'str', 1);
          global.BSIM_AUDIO.playSfx(p.weap.sfx);
          this.popBack('u-' + trg.id, false, '-' + dmg + (trg.dead ? ' 💀' : ''));
          this.log(`↳ ${p.weap.sound} <b>${trg.name}</b>: <b>-${dmg}</b> (ОЗ: ${trg.hp})`);
          this.renderStage();
          if (this.checkBattleEnd()) return;
          if (t < targets.length - 1) await this.wait(250);
        }
        await this.wait(900);
        if (isDouble) reroll = true;
      }
      if (this.checkBattleEnd()) return;
      await this.runEnemiesTurn();
    },

    actSkill() {
      const st = global.STIKS_COMBAT_CORE.state;
      if (!st || st.busy || st.finished || st.player.skillUsed) return;
      const p = st.player, pool = this.getTargetsPool();
      if (!pool.length) return;
      p.skillUsed = true;
      if (p.heroRef) {
        p.heroRef._skillSuccessUsed = p.heroRef.skillUnlocked = p.heroRef.skillRevealed = true;
        global.STIKS.syncHeroProfile(p.heroRef);
      }
      const trg = pool.at(0);
      const dmg = Math.round(p.weap.dmg * 1.2 + (p.stats.spi || 10) * 0.8);
      trg.hp = Math.max(0, trg.hp - dmg);
      if (trg.hp <= 0) trg.dead = true;
      if (!trg.dead) { if (trg.rank > p.rank) trg.debuff = 2; else trg.stun = 1; }
      global.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);
      global.BSIM_AUDIO.playSfx('shout');
      global.STIKS.speakPhrase(p.heroRef, p.phrase);
      this.showSkillBanner(p.ico, p.skill, p.phrase);
      this.log(`🗣️ <b>${p.name}</b>: «<b>${p.phrase}</b>» → <b>[${p.skill}]</b>: <b>-${dmg}</b>!`);
      this.renderStage();
      this.checkBattleEnd();
    },

    async actLearned(idx) {
      const st = global.STIKS_COMBAT_CORE.state, S = global.STIKS;
      if (!st || st.busy || st.finished || !st.player.learned.at(idx)) return;
      const p = st.player, item = p.learned.at(idx), dar = S.DARS[item.darKey];
      if (!dar || item.usedRound || (item.maxCharges > 0 && item.charges <= 0)) return;
      const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
      const title = br ? br.name : dar.name;
      const pct = global.STIKS_COMBAT_CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
      const cost = Math.floor(p.maxMana * (pct / 100));
      if (p.mana < cost) { this.log('❌ Недостаточно маны.'); return; }

      st.busy = true; p.mana -= cost;
      if (p.heroRef) p.heroRef.mana = p.mana;
      item.usedRound = true;
      if (item.maxCharges > 0) item.charges--;
      global.STIKS_COMBAT_CORE.grantCombatXp('spi', 1);
      global.BSIM_AUDIO.playSfx('dar');
      this.showSkillBanner('🧬', title, 'Активация Дара Улья!');
      const alive = st.enemies.filter(e => !e.dead);

      if (item.darKey === 'illusionist' && !item.branchId) {
        const cardDmg = Math.max(2, Math.round(4 + (p.stats.int || 10) * 0.16 + item.lvl * 0.65));
        for (let c = 0; c < 36; c++) {
          const cur = st.enemies.filter(e => !e.dead);
          if (!cur.length) break;
          const en = cur.at(Math.floor(Math.random() * cur.length));
          en.hp = Math.max(0, en.hp - cardDmg);
          if (en.hp <= 0) en.dead = true;
          if (c % 3 === 0) global.BSIM_AUDIO.playSfx('card');
          await this.wait(30);
        }
        this.log(`🃏 <b>[Иллюзионист: 36 карт]</b> (-${cost} м.): веер карт накрыл врагов!`);
      } else {
        const dmg = Math.round((45 + (p.stats.int || 10)) * (1 + item.lvl * 0.08));
        alive.forEach(en => {
          en.hp = Math.max(0, en.hp - dmg);
          if (en.hp <= 0) en.dead = true;
          if (!en.dead) { if (en.rank > p.rank) en.debuff = 2; else en.stun = 1; }
        });
        this.log(`🧬 Дар <b>[${title}]</b> (-${cost} м.): урон <b>-${dmg}</b> по врагам!`);
      }
      st.busy = false;
      this.renderStage();
      this.checkBattleEnd();
    },

    async runEnemiesTurn() {
      const st = global.STIKS_COMBAT_CORE.state, p = st.player;
      for (let i = 0; i < st.enemies.length; i++) {
        const en = st.enemies.at(i);
        if (en.dead) continue;
        st.activeId = 'u-' + en.id;
        this.renderStage();
        if (en.stun > 0) { en.stun--; this.log(`💫 <b>${en.name}</b> оглушён.`); await this.wait(900); continue; }
        if (en.dist > 0) { en.dist--; this.log(`🏃 <b>${en.name}</b> бежит вперёд (дист.: ${en.dist}).`); await this.wait(900); continue; }

        const deb = en.debuff > 0 ? 0.75 : 1;
        if (en.debuff > 0) en.debuff--;
        const raw = Math.max(1, Math.round(en.dmg * deb) - p.armFlat);
        const tankItem = p.learned.find(x => (x.darKey === 'tank' || (x.darKey === 'gigantism' && x.branchId === 'b1')) && x.charges > 0);
        if (tankItem && raw >= Math.ceil(p.maxHp * 0.1) && p.mana >= 3) {
          p.mana -= 3; if (p.heroRef) p.heroRef.mana = p.mana;
          tankItem.charges--;
          this.log(`🛡 Триггер <b>[Танк]</b> поглотил удар <b>${en.name}</b> за 3 маны!`);
        } else {
          p.hp = Math.max(0, p.hp - raw);
          if (p.heroRef) p.heroRef.hp = p.hp;
          global.STIKS_COMBAT_CORE.grantCombatXp('end', 1);
          global.BSIM_AUDIO.playSfx(en.sfx || 'bite');
          this.popBack('u-player', true, '-' + raw);
          this.log(`${en.sound} <b>${en.name}</b> бьёт: <b>-${raw} ОЗ</b> (${p.hp}/${p.maxHp})`);
        }
        this.renderStage();
        if (this.checkBattleEnd()) return;
        await this.wait(1000);
      }
      p.skillUsed = false;
      p.learned.forEach(item => { item.usedRound = false; });
      st.activeId = ''; st.busy = false; st.round++;
      this.renderStage();
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 27 (МОСТ БОЯ И ИТОГИ СРАЖЕНИЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    attackCurrentCell() {
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players.at(s.activeIdx);
      const zHere = (s.zombies || []).find(z => z && z.x === p.x && z.y === p.y);
      if (!zHere) { this.log('👀 На текущей клетке нет противников.'); return; }
      zHere.hidden = false;
      if (zHere.isHuman) zHere.hostile = true;
      this.triggerEncounter(p, zHere);
    },

    triggerEncounter(p, zMarker) {
      const s = this.db.session;
      if (zMarker && zMarker.isHuman && !zMarker.hostile) {
        const aInfo = (this.ARCHETYPES && this.ARCHETYPES[zMarker.arch]) || { name: 'Выживший', img: 'img/kachok.jpeg' };
        s.humanEncounter = { zId: zMarker.id, arch: zMarker.arch || 'kachok', name: aInfo.name, img: aInfo.img || 'img/kachok.jpeg', lvl: Math.max(1, (p.lvl || 0) + 1) };
        this.log(`🧑 Встречен неагрессивный выживший: ${s.humanEncounter.name}.`);
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }

      const dQty = Math.floor(Math.random() * 6) + 1, dRank = Math.floor(Math.random() * 6) + 1;
      if (dQty === dRank) this.playDoubleSound();

      if (dQty === 6 && dRank === 6) {
        this.log('🎁 ДУБЛЬ «6-6»! Враг уже мёртв, на теле трофей!');
        s.zombies = s.zombies.filter(z => z.id !== zMarker.id);
        const bonus = this.genClusterItem('weapon', '762');
        if (this.canPickItem(p, bonus)) { p.inv.push(bonus); p.inv = this.stackInventory(p.inv); this.announceLoot(p, Array.of(bonus)); }
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }

      const isOneOne = (dQty === 1 && dRank === 1);
      const dkNow = String(s.diffKey || 'start').toLowerCase();
      const oneOneRankMap = { start: 4, easy: 5, junkyard: 5, cemetery: 5, norm: 6, mid: 6, far1: 6, hard: 7, far2: 7, nightmare: 8, hell: 9 };
      let finalRank = isOneOne ? (oneOneRankMap[dkNow] || 4) : (dRank + (s.diffMod || 0) + (zMarker.rankMod || 0));
      if (finalRank <= -1) {
        this.log('💀 Встреченный заражённый уже мёртв.');
        s.zombies = s.zombies.filter(z => z.id !== zMarker.id);
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }

      const count = isOneOne ? 1 : dQty;
      const ranks = global.STIKS_COMBAT_CORE.Z_RANKS;
      const enemies = [];
      for (let i = 0; i < count; i++) {
        const rNum = Math.min(9, Math.max(0, i === 0 ? finalRank : Math.max(0, finalRank - 1)));
        const rInfo = ranks.at(rNum) || ranks.at(0);
        let lvl = rNum === 0 ? 0 : (Math.floor(Math.random() * (rInfo.maxLvl - rInfo.minLvl + 1)) + rInfo.minLvl);
        if (isOneOne && rNum === 4) lvl = Math.max(20, lvl);
        enemies.push({ name: rInfo.name + (count > 1 ? ' #' + (i + 1) : ''), rank: rNum, lvl, hp: rInfo.hp, maxHp: rInfo.hp, dmg: rInfo.dmg, isHuman: Boolean(zMarker && zMarker.isHuman) });
      }

      s.combat = { zId: zMarker.id, enemies };
      global.STIKS_COMBAT_CORE.startFromHero(p, enemies, zMarker.id);
      this.log(`⚔️ БОЙ! Противников: ${enemies.length} (Лидер: ${enemies.at(0).name}, Ур.${enemies.at(0).lvl})`);
      this.renderCombat();
    },

    resolveHumanEncounter(action) {
      const s = this.db && this.db.session;
      if (!s || !s.humanEncounter) return;
      const enc = s.humanEncounter, p = s.players.at(s.activeIdx);
      const zMarker = s.zombies.find(z => z.id === enc.zId);
      s.humanEncounter = null;
      if (action === 'pass') {
        this.log(`🚶 Вы мирно разошлись с выжившим (${enc.name}).`);
        if (zMarker) { zMarker.hidden = true; zMarker.tPos = null; }
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }
      if (zMarker) zMarker.hostile = true;
      const enemies = [{ name: enc.name, rank: 1, lvl: enc.lvl || 2, hp: 36 + (enc.lvl || 2) * 8, maxHp: 36 + (enc.lvl || 2) * 8, dmg: 6 + (enc.lvl || 2) * 2, isHuman: true }];
      s.combat = { zId: enc.zId, enemies };
      global.STIKS_COMBAT_CORE.startFromHero(p, enemies, enc.zId);
      this.renderCombat();
    },

    renderCombat() {
      this.ensureStaticLabels();
      if (global.BSIM_UI && typeof global.BSIM_UI.renderStage === 'function') {
        global.BSIM_UI.renderStage();
      }
    },

    combatFlee() {
      const s = this.db && this.db.session;
      const st = global.STIKS_COMBAT_CORE.state;
      if (!s || !st || st.busy || st.finished) return;
      const p = s.players.at(s.activeIdx);
      const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
      if (d1 === d2) this.playDoubleSound();
      if (d1 + d2 + Math.floor((p.stats.spd || 10) / 10) >= 9) {
        this.log(`🏃 Успешный побег [${d1}+${d2}]!`);
        s.combat = null; global.STIKS_COMBAT_CORE.state = null;
        this.saveDB();
        if (this.renderGame) this.renderGame();
      } else {
        global.BSIM_UI.log(`❌ Побег сорвался [${d1}+${d2}]! Враги атакуют!`);
        st.busy = true;
        global.BSIM_UI.runEnemiesTurn();
      }
    },

    closeCombatModal() {
      const s = this.db && this.db.session;
      if (!s) return;
      s.combat = null;
      global.STIKS_COMBAT_CORE.state = null;
      this.saveDB();
      if (this.renderGame) this.renderGame();
    },

    _onBsimVictory(st) {
      const s = this.db && this.db.session;
      const p = st && st.player && st.player.heroRef;
      if (!s || !p) return;
      const enemies = st.enemies || [];
      const killed = enemies.length;
      const lead = enemies.at(0) || { rank: 0, lvl: 0, isHuman: false };

      s.zombies = (s.zombies || []).filter(z => z.id !== st.zId);
      p._raidKills = (Number(p._raidKills) || 0) + killed;
      p.lastKill = { rank: lead.rank || 0, isHuman: Boolean(lead.isHuman) };

      let spDrop = 0;
      enemies.forEach(en => {
        if (!en.isHuman && (Number(en.rank) || 0) >= 3) {
          spDrop += Math.pow(4, (Number(en.rank) || 3) - 3);
        } else if (!en.isHuman && Number(en.rank) === 2) {
          spDrop += 1;
        }
      });
      if (spDrop > 0) s.pendingSpores = (Number(s.pendingSpores) || 0) + spDrop;

      const maxR = Math.max.apply(null, enemies.map(e => Number(e.rank) || 0));
      const maxEnLvl = Math.max.apply(null, enemies.map(e => Number(e.lvl) || 0));
      if (!lead.isHuman) {
        if (maxR >= 9) {
          p.inv.push({ n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 4, w: 0.1, q: 1 });
          this.log('⚪ С поверженного Скреббера добыт Белый жемчуг Улья!');
        } else if (maxR >= 8 && Math.random() < 0.6) {
          p.inv.push({ n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'red', rank: 3, w: 0.1, q: 1 });
          this.log('🔴 В останках Элиты обнаружен Красный жемчуг!');
        } else if ((maxR === 4 || maxR === 7) && Math.random() < 0.5) {
          p.inv.push({ n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'black', rank: 3, w: 0.1, q: 1 });
          this.log('⚫ Найдён Чёрный жемчуг Улья!');
        }
      }

      if ((p.asInfected || p.isInfected) && !p.isKvaz && !p.isImennoi && (maxEnLvl - (p.lvl || 0)) >= 15) {
        if (Math.random() < 0.5) {
          if (Math.random() < 0.5) {
            p.asInfected = p.isInfected = false;
            p.isImennoi = true;
            if (p.origArch && p.origArch !== 'infected') p.arch = p.origArch;
            this.log(`✨ ПРОЗРЕНИЕ УЛЬЯ! ${p.name} победил врага на 15+ ур. старше и вернул человеческий облик!`);
          } else {
            p.isKvaz = true;
            this.log(`👹 ПРОЗРЕНИЕ УЛЬЯ! ${p.name} эволюционировал в разумного Кваза!`);
          }
        }
      }

      p.inv = this.stackInventory(p.inv);
      this.recalcLevel(p);
      this.normalizePlayerStats(p);
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`🏆 Победа! Уничтожено: ${killed}` + (spDrop > 0 ? `. Споранов доступно: ${s.pendingSpores} шт.` : '.'));
    },

    _onBsimDefeat(st) {
      const p = st && st.player && st.player.heroRef;
      if (!p) return;
      if (!p.asInfected && p.arch === 'cashier' && !st.cashierSaved) {
        st.cashierSaved = true;
        st.finished = false;
        p.hp = st.player.hp = Math.max(1, Math.round(p.maxHp * 0.25));
        p._skillSuccessUsed = p.skillUnlocked = p.skillRevealed = true;
        this.log('🧾 Галя, у нас отмена! Кассирша отменила смертельный удар и осталась в строю!');
        global.BSIM_UI.renderStage();
        return;
      }
      p.dead = true;
      p.status = 'dead';
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`💀 ${p.name} пал в бою.`);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 28 (ОТРИСОВКА ЛОББИ RENDERLOBBY)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  STIKS.renderLobby = function() {
    this.ensureStaticLabels();
    this.sanitizeRoster();
    const vp = document.getElementById('game-viewport');
    if (!vp) return;

    const fams = Object.keys(this.db.families || {});
    const archs = this.ARCHETYPES || {};
    let h = '<div style="display:flex;flex-direction:column;gap:10px;">';

    if (this.db.session && Array.isArray(this.db.session.players) && this.db.session.players.length) {
      const sqNames = this.db.session.players.map(pl => `${pl.family} ${pl.name}`).join(', ');
      h += '<div style="border:1px solid #4a7a5c;padding:8px;background:#131f18;">';
      h += `<div style="font-size:12px;color:#98d4ae;font-weight:bold;margin-bottom:4px;">⏸ АКТИВНЫЙ РЕЙД НА ПАУЗЕ (Ход: ${this.db.session.turn || 1})</div>`;
      h += `<div style="font-size:11px;color:#c8d6cc;margin-bottom:6px;">Отряд: ${sqNames}</div>`;
      h += '<div style="display:flex;gap:6px;"><button class="btn btn-primary" style="flex:1;" onclick="STIKS.resumeRaid()">▶ Продолжить</button>';
      h += '<button class="btn btn-danger" style="width:auto;padding:6px 10px;" onclick="STIKS.finishPausedRaid()">🏁 Завершить</button></div></div>';
    }

    h += '<div style="border:1px solid #6e2626;padding:8px;background:#111613;">';
    h += '<div style="font-size:12px;color:#d68a8a;margin-bottom:6px;font-weight:bold;">1. ФАМИЛИЯ (АККАУНТ ВЫЖИВШИХ)</div>';
    h += '<div style="display:flex;gap:6px;"><input id="new-fam" placeholder="Введите фамилию..." style="flex:1;background:#0b0d0c;color:#c8d6cc;border:1px solid #6e2626;padding:6px;font-size:12px;">';
    h += '<button class="btn btn-primary" style="width:auto;" onclick="STIKS.addFamily()">+ Фамилия</button></div>';

    if (fams.length) {
      h += '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">';
      fams.forEach(f => {
        const fEsc = f.replace(/'/g, "\\'");
        h += `<button class="btn ${this.activeFamily === f ? 'btn-primary' : ''}" style="width:auto;font-size:11px;padding:4px 8px;" onclick="STIKS.selectFamily('${fEsc}')">${f}</button>`;
      });
      h += '</div>';
    }
    h += '</div>';

    if (this.activeFamily) {
      h += '<div style="border:1px solid #6e2626;padding:8px;background:#111613;">';
      h += `<div style="font-size:12px;color:#d68a8a;margin-bottom:6px;font-weight:bold;">2. ПЕРСОНАЖ (${this.activeFamily})</div>`;
      h += '<input id="hero-name" placeholder="Имя персонажа..." style="width:100%;box-sizing:border-box;background:#0b0d0c;color:#c8d6cc;border:1px solid #6e2626;padding:6px;font-size:12px;margin-bottom:6px;">';
      h += '<div style="display:flex;gap:6px;"><select id="hero-sex" style="flex:1;background:#0b0d0c;color:#c8d6cc;border:1px solid #6e2626;padding:6px;"><option value="m">Пол: Мужской</option><option value="f">Пол: Женский</option></select>';
      h += '<button class="btn btn-primary" style="width:auto;" onclick="STIKS.addHero()">Создать</button></div>';

      const list = this.db.families[this.activeFamily] || [];
      if (list.length) {
        const famEsc = this.activeFamily.replace(/'/g, "\\'");
        h += '<div style="margin-top:8px;display:flex;flex-direction:column;gap:4px;">';
        list.forEach((hr, idx) => {
          this._cleanSporans(hr);
          const inSq = this.squad.some(s => s.uid === hr.uid), isDead = hr.status === 'dead';
          const roleTxt = isDead ? 'Погиб' : (hr.isKvaz ? 'Кваз' : (((hr.lvl || 0) >= 2 && archs[hr.arch]) ? archs[hr.arch].name : (hr.sex === 'f' ? 'Жен.' : 'Муж.')));
          const canShop = !isDead && (!hr.isInfected || hr.isKvaz);
          h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#0b0d0c;border:1px solid #3d1c1c;padding:5px 6px;font-size:11px;gap:4px;"><div><b>${hr.name}</b> (${roleTxt}) Ур.${hr.lvl || 0} | 💎${hr.spores}</div><div style="display:flex;gap:4px;flex-wrap:wrap;">`;
          if (!isDead) h += `<button class="btn" style="width:auto;padding:3px 6px;font-size:10px;border-color:#6ea882;color:#98e6b3;" onclick="STIKS.openSettlement('${famEsc}',${idx})">🏘️</button>`;
          if (canShop) h += `<button class="btn" style="width:auto;padding:3px 6px;font-size:10px;border-color:#c9a84c;color:#e6c86e;" onclick="STIKS.openShop('${famEsc}',${idx})">🏪</button>`;
          if (!inSq && hr.status === 'ready') h += `<button class="btn btn-primary" style="width:auto;padding:3px 6px;font-size:10px;" onclick="STIKS.toggleSquad('${famEsc}',${idx},false)">В отряд</button>`;
          if (!inSq && isDead) {
            h += `<button class="btn" style="width:auto;padding:3px 6px;font-size:10px;color:#ff9e9e;" onclick="STIKS.toggleSquad('${famEsc}',${idx},true)">☣️ Зараж.</button>`;
            h += `<button class="btn" style="width:auto;padding:3px 6px;font-size:10px;color:#98d4ae;" onclick="STIKS.resetDeadHero('${famEsc}',${idx})">🔄</button>`;
          }
          h += `<button class="btn btn-danger" style="width:auto;padding:3px 6px;font-size:10px;" onclick="STIKS.delHero('${famEsc}',${idx})">✖</button></div></div>`;
        });
        h += '</div>';
      }
      h += '</div>';
    }

    h += '<div style="border:1px solid #6e2626;padding:8px;background:#111613;">';
    h += `<div style="font-size:12px;color:#d68a8a;margin-bottom:6px;font-weight:bold;">3. ОТРЯД В РЕЙД (${this.squad.length})</div>`;
    if (this.squad.length) {
      this.squad.forEach((sq, i) => {
        h += `<div style="display:flex;justify-content:space-between;align-items:center;font-size:11px;padding:3px 0;"><span>${sq.family} ${sq.name}${sq.asInfected ? ' [☣️]' : ''}</span><button class="btn btn-danger" style="width:auto;padding:2px 6px;font-size:10px;" onclick="STIKS.removeSquad(${i})">Убрать</button></div>`;
      });
      h += '<div style="display:flex;gap:6px;margin-top:8px;"><button class="btn btn-primary" style="flex:1;" onclick="STIKS.launchMap(\'start\')">▶ Старт (60x60)</button><button class="btn btn-danger" style="flex:1;" onclick="STIKS.launchMap(\'hell\')">🔥 Пекло (от 30 ур.)</button></div>';
    } else {
      h += '<div style="font-size:11px;color:#8a7272;">Добавьте бойцов (макс. 1 от фамилии).</div>';
    }
    vp.innerHTML = h + '</div></div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 29 (ПАНЕЛЬ СПОРАНОВ, ЛИЧНОЕ ДЕЛО И ИТОГИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    toggleProfile() { this.profileOpen = !this.profileOpen; if (this.profileOpen) this.invOpen = false; if (this.renderGame) this.renderGame(); },
    toggleInv() { this.invOpen = !this.invOpen; if (this.invOpen) this.profileOpen = false; if (this.renderGame) this.renderGame(); },

    useWeirdSkill() {
      const s = this.db && this.db.session;
      if (!s || s.combat) return;
      const p = s.players.at(s.activeIdx);
      if (!p) return;
      if (p.asInfected || p.isInfected) { this.log('☣️ Инстинкты Улья подавляют человеческие привычки.'); return; }
      const aInfo = (this.ARCHETYPES && this.ARCHETYPES[p.arch]) || { skill: 'Особый навык', hint: 'Персонаж прислушивается к себе.' };
      if (this.isRealSkillUnlocked(p)) {
        this.log(`✨ Навык [${aInfo.skill}] раскрыт и готов к применению в бою.`);
        this.speakPhrase(p, aInfo.phrase || aInfo.skill);
      } else {
        this.log(`🤪 ${aInfo.hint} (проявится в бою)`);
        this.speakPhrase(p, aInfo.hint);
      }
      if (this.renderGame) this.renderGame();
    },

    renderGameExtras(p, s, aInfo) {
      let h = '';
      const zCount = (p.inv || []).reduce((acc, it) => (it && (it.isZhivchik || String(it.n || '').toLowerCase().includes('живчик'))) ? acc + (Number(it.q) || 1) : acc, 0);
      const pend = Number(s.pendingSpores) || 0;
      const isInf = Boolean(p.asInfected || p.isInfected);

      if (this.isRealSporeUnlocked(p) || isInf || pend > 0 || zCount > 0 || (p.spores || 0) > 0) {
        h += '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;background:#161111;border:1px solid #6e2626;padding:6px 8px;border-radius:4px;font-size:11px;">';
        h += `<span>💎 Спораны: <b>${p.spores || 0}</b>${!isInf ? ` | 🧪 Живчик: <b>${zCount}</b>` : ''}</span><div style="display:flex;gap:4px;flex-wrap:wrap;">`;
        if (pend > 0 && (this.isRealSporeUnlocked(p) || isInf)) h += `<button class="btn btn-primary" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.collectSpores()">💎 Собрать (${pend})</button>`;
        if (isInf && p.lastKill) h += '<button class="btn btn-danger" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.devourEnemy()">🍖 Пожрать (1 ОХ)</button>';
        if (!isInf && this.isRealSporeUnlocked(p)) {
          h += '<button class="btn" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.craftAndDrinkZhivchik()">🧪 Живчик (1сп+алк)</button>';
          if (zCount > 0) h += `<button class="btn btn-primary" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.drinkZhivchik()">🥤 Выпить (${zCount})</button>`;
        }
        h += '</div></div>';
      }

      if (s.humanEncounter) {
        const enc = s.humanEncounter;
        h += `<div style="position:fixed;inset:0;background:rgba(5,7,6,0.9);z-index:9200;display:flex;align-items:center;justify-content:center;padding:12px;"><div style="width:100%;max-width:350px;border:1px solid #c9a84c;background:#141712;padding:14px;border-radius:6px;text-align:center;">` +
          `<div style="color:#e6c86e;font-weight:bold;margin-bottom:8px;">🧑 ВСТРЕЧА: ${enc.name}</div><img src="${enc.img}" style="width:150px;height:170px;object-fit:cover;border-radius:6px;margin-bottom:8px;">` +
          `<div style="display:flex;gap:8px;"><button class="btn btn-danger" style="flex:1;" onclick="STIKS.resolveHumanEncounter('attack')">⚔️ Напасть</button><button class="btn btn-primary" style="flex:1;" onclick="STIKS.resolveHumanEncounter('pass')">🚶 Пройти мимо</button></div></div></div>`;
      }

      if (this.profileOpen) {
        const imgSrc = this.resolvePortrait(p);
        const stNames = { str: 'Сила', agi: 'Ловкость', spd: 'Скорость', end: 'Выносливость', int: 'Интеллект', spi: 'Дух' };
        let stHtml = '';
        Object.keys(stNames).forEach(sk => {
          const val = (p.stats && p.stats[sk]) || 10;
          stHtml += `<div>• ${stNames[sk]}: <b>${(p.lvl >= 5 || isInf) ? val : '???'}</b></div>`;
        });
        let giftsHtml = '';
        const gKeys = Object.keys(p.gifts || {});
        if (gKeys.length) {
          giftsHtml += '<div style="margin-top:8px;padding:6px;background:#16101a;border:1px solid #6b3d82;border-radius:4px;"><b style="color:#e0b3ff;">🧬 Дары Улья:</b>';
          gKeys.forEach(gid => {
            const gSt = p.gifts[gid], gMeta = this.DARS[gid] || { name: gid, desc: '' };
            giftsHtml += `<div style="margin-top:4px;color:#fbbf24;">★ ${gMeta.name} [Ур.${gSt.lvl || 1}] <span style="color:#cbd5e1;font-size:10px;">${gMeta.desc}</span></div>`;
            Object.keys(gSt.branches || {}).forEach(bk => {
              const bMeta = (gMeta.branches || []).find(b => b.id === bk) || { name: bk };
              giftsHtml += `<div style="margin-left:8px;color:#93c5fd;font-size:10px;">↳ ${bMeta.name} [Ур.${gSt.branches[bk].lvl || 1}]</div>`;
            });
          });
          giftsHtml += '</div>';
        }
        h += `<div style="position:fixed;inset:0;background:rgba(5,7,6,0.9);z-index:9000;display:flex;align-items:center;justify-content:center;padding:12px;"><div style="width:100%;max-width:400px;max-height:90dvh;overflow-y:auto;border:1px solid #6e2626;background:#140e0e;padding:12px;border-radius:6px;">` +
          `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#d48a8a;">ЛИЧНОЕ ДЕЛО: ${p.name} (Ур.${p.lvl || 0})</b><button class="btn btn-danger" style="width:auto;padding:4px 8px;" onclick="STIKS.toggleProfile()">✖</button></div>` +
          `<div style="text-align:center;margin-bottom:8px;"><img src="${imgSrc}" style="max-width:200px;max-height:240px;border-radius:6px;"><div style="color:#d48a8a;margin-top:4px;">${(p.lvl >= 2 || isInf) ? aInfo.name : 'Роль раскроется на 2 уровне.'}</div></div>` +
          `<div>💎 Спораны: <b>${p.spores || 0}</b></div>${stHtml}${giftsHtml}</div></div>`;
      }

      if (this.invOpen) h += this.renderEquipModal(p);
      return h;
    },

    closeRaidSummary(uid) {
      const ov = document.getElementById('stiks-raid-summary-modal');
      if (ov) ov.remove();
      if (uid) this.openShop(uid);
    },

    showRaidSummaryModal(info) {
      const ov = document.createElement('div');
      ov.id = 'stiks-raid-summary-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,6,0.93);z-index:9600;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#d6e5db;';
      ov.innerHTML = `<div style="width:100%;max-width:390px;border:1px solid #8f2d2d;background:#140e0e;padding:14px;border-radius:6px;">` +
        `<div style="color:#ff9e9e;font-weight:bold;text-align:center;margin-bottom:10px;">🚪 ИТОГИ ВЫХОДА С ЛОКАЦИИ</div>` +
        `<div>👤 Выживший: <b>${info.name}</b></div><div>⬆️ Уровень: <b>+${info.lvlGain} (Ур.${info.endLvl})</b></div>` +
        `<div>🧟 Врагов уничтожено: <b>${info.kills}</b></div><div style="margin-bottom:10px;">💎 Споранов: <b>${info.spores} шт.</b></div>` +
        `<div style="display:flex;gap:8px;"><button class="btn btn-primary" style="flex:1;" onclick="STIKS.closeRaidSummary('${info.uid}')">🏪 В Лавку</button><button class="btn" style="width:auto;" onclick="STIKS.closeRaidSummary(null)">В лобби</button></div></div>`;
      document.body.appendChild(ov);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 30 (ИГРОВОЙ ЭКРАН С КАРТОЙ 11x11)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.renderGame = function() {
    this.ensureStaticLabels();
    const vp = document.getElementById('game-viewport');
    const s = this.db && this.db.session;
    if (!vp || !s) return;
    if (s.combat) { this.renderCombat(); return; }

    const p = s.players.at(s.activeIdx);
    if (!p) return;
    this.normalizePlayerStats(p);
    const carry = this.getCarryInfo(p);
    const archKey = p.isKvaz ? 'kvaz' : ((p.asInfected || p.isInfected) ? 'infected' : p.arch);
    const aInfo = (this.ARCHETYPES && this.ARCHETYPES[archKey]) || { name: p.arch, skill: 'Навык' };
    const skillLabel = (p.asInfected || p.isInfected) ? '☣️ Инстинкты Улья' : (this.isRealSkillUnlocked(p) ? `✨ ${aInfo.skill}` : '🤪 Что-то учудить');
    const sporeLabel = this.isRealSporeUnlocked(p) ? '☣️ Споровый баланс:' : '🤒 Загадочный недуг:';
    const bIcons = { 'Скала': '⛰️', 'Водоем': '🌊', 'Руины': '🏚️', 'Обрыв': '🕳️', 'Пожар': '🔥' };
    const lIcons = { weapon: '🔫', armor: '🛡️', supply: '🎒' };

    let h = '<div style="display:flex;flex-direction:column;gap:8px;font-size:11px;">';
    h += `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #6e2626;padding-bottom:4px;"><div><b>${p.family} ${p.name}</b> (Ур.${p.lvl || 0}) [${p.x + 1}:${p.y + 1}]</div><div style="display:flex;align-items:center;gap:6px;"><span>Ход:${s.turn} | ОХ:<b>${p.stepsLeft}/${p.maxAp}</b></span><button class="btn" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.pauseToLobby()">🏕 Лобби</button></div></div>`;

    h += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#140e0e;padding:6px;border:1px solid #6e2626;">';
    h += `<div>❤️ ОЗ: <b>${p.hp}/${p.maxHp}</b></div><div>🍖 Сыт: <b>${p.food}</b></div><div>💧 Жаж: <b>${p.water}</b></div>`;
    h += `<div>⚡ Бодр: <b>${p.stamina}</b></div><div>${sporeLabel} <b>${Math.round(p.spore || 0)}</b></div><div>🔮 Мана: <b>${p.mana}/${p.maxMana}</b></div></div>`;

    h += '<div style="display:grid;grid-template-columns:repeat(11,1fr);gap:2px;background:#080a09;padding:4px;border:1px solid #6e2626;">';
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const gx = p.x + dx, gy = p.y + dy;
        let bg = '#131815', sym = '', col = '#3d4f44', extra = '';
        if (gx < 0 || gx > 59 || gy < 0 || gy > 59) { bg = '#132419'; sym = '🚪'; col = '#6ee794'; extra = 'border:1px dashed #3d8b57;'; }
        else {
          const cell = s.grid[gy][gx];
          const zHere = s.zombies.find(z => z.x === gx && z.y === gy && !z.hidden);
          const pHere = s.players.find(pl => pl.x === gx && pl.y === gy && !pl.dead && !pl.escaped);
          if (pHere) { bg = '#2d4a38'; sym = (pHere.asInfected || pHere.isInfected) ? '☣️' : '🧍'; col = '#e6f5eb'; }
          else if (zHere) { bg = zHere.isHuman ? '#2b2614' : '#3b1818'; sym = zHere.isHuman ? '🧑' : '🧟'; col = zHere.isHuman ? '#e6c86e' : '#ff7a7a'; }
          else if (cell.blocked) { bg = '#1f2421'; sym = bIcons[cell.bType] || '⛰️'; col = '#687a6e'; }
          else if (cell.lootType) { bg = cell.valuable ? '#241c30' : '#18242b'; sym = cell.valuable ? '💎' : (lIcons[cell.lootType] || '📦'); col = cell.valuable ? '#c49eff' : '#7ab8e6'; }
        }
        h += `<div style="aspect-ratio:1;display:flex;align-items:center;justify-content:center;background:${bg};color:${col};font-size:11px;border-radius:2px;${extra}">${sym}</div>`;
      }
    }
    h += '</div>';

    const zOnCell = (s.zombies || []).find(z => z && z.x === p.x && z.y === p.y);
    if (zOnCell) h += `<button class="btn btn-danger" style="width:100%;padding:7px;font-weight:bold;" onclick="STIKS.attackCurrentCell()">⚔️ Напасть на цель на клетке</button>`;

    h += `<div style="display:flex;gap:4px;"><button class="btn ${p.moveMode === 'careful' ? 'btn-primary' : ''}" style="font-size:10px;" onclick="STIKS.setMoveMode('careful')">Внимат. (3)</button><button class="btn ${p.moveMode === 'fast' ? 'btn-primary' : ''}" style="font-size:10px;" onclick="STIKS.setMoveMode('fast')">Быстро (2)</button><button class="btn ${p.moveMode === 'run' ? 'btn-primary' : ''}" style="font-size:10px;" onclick="STIKS.setMoveMode('run')">Бегом (1)</button></div>`;
    h += '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;"><div></div><button class="btn" onclick="STIKS.stepPlayer(0,-1)">⬆</button><div></div><button class="btn" onclick="STIKS.stepPlayer(-1,0)">⬅</button><button class="btn btn-primary" onclick="STIKS.searchCell(false)">🔍 Поиск (3)</button><button class="btn" onclick="STIKS.stepPlayer(1,0)">➡</button><div></div><button class="btn" onclick="STIKS.stepPlayer(0,1)">⬇</button><div></div></div>';
    h += `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;"><button class="btn" onclick="STIKS.toggleInv()">🎒 Вещи (${p.inv.length} • ${carry.rawPct}%)</button><button class="btn" onclick="STIKS.useWeirdSkill()">${skillLabel}</button><button class="btn" onclick="STIKS.toggleProfile()">👤 Параметры</button><button class="btn btn-primary" onclick="STIKS.nextTurn()">⏭ Конец хода</button></div>`;
    h += this.renderGameExtras(p, s, aInfo);
    vp.innerHTML = h + '</div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// S-T-I-K-S // ЯДРО v1.9.0 — ФАЙЛ 31 (ДНЕВНИК, ПРОЛОГ, АВТОРЫ И ЗАПУСК)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;

  Object.assign(STIKS, {
    unlockNextArchiveEntry() {
      let st = { archive: [] };
      try { st = Object.assign(st, JSON.parse(localStorage.getItem('stiks_codex_v186') || '{}')); } catch (e) {}
      if (!Array.isArray(st.archive)) st.archive = [];
      for (let i = 1; i <= 30; i++) {
        const id = 'arch_' + (i < 10 ? '0' : '') + i;
        if (!st.archive.includes(id)) {
          st.archive.push(id);
          try { localStorage.setItem('stiks_codex_v186', JSON.stringify(st)); } catch (e) {}
          return i;
        }
      }
      return null;
    },

    openCodex(tab) {
      const old = document.getElementById('stiks-p26-overlay');
      if (old) old.remove();
      const curTab = tab || 'gifts';
      const ov = document.createElement('div');
      ov.id = 'stiks-p26-overlay';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,12,0.94);z-index:9850;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#e2e8f0;';

      let content = '';
      if (curTab === 'gifts') {
        Object.keys(this.DARS || {}).forEach(gid => {
          const g = this.DARS[gid];
          content += `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:8px;margin-bottom:6px;"><b style="color:#fbbf24;">🧬 ${g.name}</b><div style="font-size:11px;margin:3px 0;">${g.desc}</div>` +
            (g.branches || []).map(b => `<div style="color:#93c5fd;font-size:10px;margin-left:8px;">↳ ${b.name}: ${b.desc}</div>`).join('') + '</div>';
        });
      } else if (curTab === 'creatures') {
        (global.STIKS_COMBAT_CORE.Z_RANKS || []).forEach(z => {
          content += `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:7px;margin-bottom:5px;"><b style="color:#f87171;">Ранг ${z.r}: ${z.name}</b> (Ур.${z.minLvl}–${z.maxLvl}) • ОЗ: ${z.hp}, Урон: ${z.dmg}</div>`;
        });
      } else {
        Object.keys(this.ARCHETYPES || {}).forEach(ak => {
          const a = this.ARCHETYPES[ak];
          content += `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:7px;margin-bottom:5px;"><b style="color:#86efac;">${a.name}</b> — Навык: ${a.skill} | Дар 15 ур.: ${a.dar15}</div>`;
        });
      }

      ov.innerHTML = `<div style="width:100%;max-width:480px;max-height:88dvh;display:flex;flex-direction:column;background:#10131c;border:1px solid #6e2626;border-radius:8px;overflow:hidden;">` +
        `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:#161b26;border-bottom:1px solid #263042;"><div style="display:flex;gap:4px;">` +
        `<button class="btn ${curTab === 'gifts' ? 'btn-primary' : ''}" style="width:auto;padding:4px 7px;font-size:10px;" onclick="STIKS.openCodex('gifts')">Дары (16)</button>` +
        `<button class="btn ${curTab === 'creatures' ? 'btn-primary' : ''}" style="width:auto;padding:4px 7px;font-size:10px;" onclick="STIKS.openCodex('creatures')">Ранги (10)</button>` +
        `<button class="btn ${curTab === 'roles' ? 'btn-primary' : ''}" style="width:auto;padding:4px 7px;font-size:10px;" onclick="STIKS.openCodex('roles')">Роли (15)</button></div>` +
        `<button class="btn btn-danger" style="width:auto;padding:4px 8px;" onclick="document.getElementById('stiks-p26-overlay').remove()">✖</button></div>` +
        `<div style="padding:10px;overflow-y:auto;flex:1;">${content}</div></div>`;
      document.body.appendChild(ov);
    },

    stopIntro() {
      if (Array.isArray(this._introTimers)) this._introTimers.forEach(t => clearTimeout(t));
      this._introTimers = [];
      if ('speechSynthesis' in global) try { global.speechSynthesis.cancel(); } catch (e) {}
      const ov = document.getElementById('stiks-intro-overlay');
      if (ov) ov.remove();
      if (this.renderGame) this.renderGame();
    },

    showIntro(p) {
      this.stopIntro();
      const rawText = `${p.name || 'Выживший'} очнулся на холодном полу под вой сирены СТИКСа. В запертом номере пахло пылью и озоном. Толкнув дверь, он шагнул на пустую улицу мёртвого города.`;
      const frames = ['img/intro1.jpg', 'img/intro2.JPG', 'img/intro3.jpg'];
      const ov = document.createElement('div');
      ov.id = 'stiks-intro-overlay';
      ov.style.cssText = 'position:fixed;inset:0;background:#080a09;z-index:9999;display:flex;flex-direction:column;justify-content:space-between;font-family:monospace;color:#d6e5db;';
      ov.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#0b0d0c;border-bottom:1px solid #6e2626;"><span id="stiks-intro-step" style="color:#d48a8a;">ПРОЛОГ 1/3</span><button class="btn btn-primary" style="width:auto;padding:6px 12px;" onclick="STIKS.stopIntro()">В город ▶</button></div>` +
        `<div id="stiks-intro-bg" style="flex:1;background:url('${frames.at(0)}') center/contain no-repeat;"></div>` +
        `<div style="padding:12px 14px 36px 14px;background:#080a09;border-top:1px solid #4a1c1c;text-align:center;font-size:13px;">${rawText}</div>`;
      document.body.appendChild(ov);
      this._introTimers = [1, 2].map(idx => setTimeout(() => {
        const bg = document.getElementById('stiks-intro-bg'), st = document.getElementById('stiks-intro-step');
        if (bg) bg.style.backgroundImage = `url('${frames[idx]}')`;
        if (st) st.innerText = `ПРОЛОГ ${idx + 1}/3`;
      }, 6000 * idx));
      this.speakPhrase(p, rawText);
    },

    renderAuthorsFooter() {
      return `<div style="margin-top:10px;padding-top:8px;border-top:1px solid #6e2626;text-align:center;font-size:11px;color:#d68a8a;">` +
        `<div style="margin:0 auto 6px auto;width:100%;max-width:330px;height:96px;overflow:hidden;border:1.5px solid #d97706;border-radius:8px;cursor:zoom-in;box-shadow:0 2px 12px rgba(0,0,0,0.85);" title="Нажмите, чтобы открыть полное фото авторов" onclick="STIKS.showCodexZoom('img/Avtors.jpg','👑 Авторы проекта — Владельцы Стаба (Николай, Натали и Мария)')">` +
        `<img src="img/Avtors.jpg" alt="Авторы проекта" style="width:100%;height:100%;object-fit:cover;object-position:50% 6%;display:block;">` +
        `</div>` +
        `<div>Авторы проекта — семейство эльфов</div>` +
        `<div style="font-size:10px;color:#b87474;">по мотивам произведений Артема Каменистого</div></div>`;
    }
  });

  if (typeof STIKS.loadDB === 'function') STIKS.loadDB();
  if (typeof STIKS.renderLobby === 'function') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => STIKS.renderLobby());
    } else {
      STIKS.renderLobby();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ: ПОСЕЛЕНИЕ И ЛАВКА ТОЛЬКО ПОСЛЕ ПРОХОЖДЕНИЯ НАЧАЛЬНОЙ МИССИИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // Вспомогательная проверка: прошёл ли боец начальную миссию
  function isVeteran(hr) {
    if (!hr) return false;
    return (Number(hr.missionsDone) || 0) > 0 || (Number(hr.lvl) || 0) > 0;
  }

  // 1. Убираем общую кнопку «Поселение» из верхней панели
  const origEnsure = STIKS.ensureStaticLabels.bind(STIKS);
  STIKS.ensureStaticLabels = function() {
    origEnsure();
    const topSettBtn = document.getElementById('btn-open-settlement');
    if (topSettBtn) topSettBtn.remove();
  };

  // 2. Блокируем прямой вызов Поселения для новичков
  const origOpenSett = STIKS.openSettlement.bind(STIKS);
  STIKS.openSettlement = function(famOrUid, idx) {
    const hr = (typeof idx === 'number' && this.db.families[famOrUid])
      ? this.db.families[famOrUid][idx]
      : this.findHeroByUid(famOrUid);

    if (hr && !isVeteran(hr)) {
      this.log(`🚫 ${hr.name}: Поселение откроется только после прохождения начальной миссии!`);
      return;
    }
    origOpenSett(famOrUid, idx);
  };

  // 3. Блокируем прямой вызов Лавки для новичков
  const origOpenShop = STIKS.openShop.bind(STIKS);
  STIKS.openShop = function(famOrUid, idx) {
    const hr = (typeof idx === 'number' && this.db.families[famOrUid])
      ? this.db.families[famOrUid][idx]
      : this.findHeroByUid(famOrUid);

    if (hr && !isVeteran(hr)) {
      this.log(`🚫 ${hr.name}: Лавка откроется только после прохождения начальной миссии!`);
      return;
    }
    origOpenShop(famOrUid, idx);
  };

  // 4. Скрываем кнопки 🏘️ и 🏪 в карточке новичка в лобби
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    const famEsc = this.activeFamily.replace(/'/g, "\\'");

    list.forEach((hr, idx) => {
      if (!isVeteran(hr)) {
        const sBtn = document.querySelector(`button[onclick="STIKS.openSettlement('${famEsc}',${idx})"]`);
        const shBtn = document.querySelector(`button[onclick="STIKS.openShop('${famEsc}',${idx})"]`);
        if (sBtn) sBtn.style.display = 'none';
        if (shBtn) shBtn.style.display = 'none';
      }
    });
  };

  if (typeof STIKS.renderLobby === 'function') STIKS.renderLobby();
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ: ЛАВКА УЛЬЯ ДЛЯ ЗАРАЖЁННЫХ (МЯСО, ЕДА, ЖЕМЧУГ + 1 ОРУЖИЕ И 1 БРОНЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function isInfectedTrader(hr) {
    return Boolean(hr && (hr.isInfected || hr.asInfected || hr.arch === 'infected') && !hr.isKvaz);
  }

  function isVeteran(hr) {
    if (!hr) return false;
    return (Number(hr.missionsDone) || 0) > 0 || (Number(hr.lvl) || 0) > 0;
  }

  // 1. Формируем ассортимент для заражённого: мясо/еда, жемчуг + 1 оружие и 1 броня
  const origEnsureStock = STIKS.ensureTraderStock.bind(STIKS);
  STIKS.ensureTraderStock = function(hr) {
    if (!isInfectedTrader(hr)) return origEnsureStock(hr);

    const curLvl = hr.lvl || 0;
    if (Array.isArray(hr.traderStock) && hr.traderStockLvl === curLvl && hr.traderStockInf && hr.traderStock.length > 0) {
      return hr.traderStock;
    }

    const foodPool = [
      { n: '🥩 Свежая вырезка мутанта', cat: 'supply', slot: 'use', rank: 1, food: 45, hp: 15, spore: 15, price: 6, w: 0.8 },
      { n: '🍖 Сухпаёк Улья', cat: 'supply', slot: 'use', rank: 1, food: 35, water: 20, price: 5, w: 0.5 },
      { n: '🩸 Сгусток живой крови', cat: 'supply', slot: 'use', rank: 2, hp: 35, spore: 25, price: 14, w: 0.4 },
      { n: '🧠 Мозги Бегуна (деликатес)', cat: 'supply', slot: 'use', rank: 2, food: 60, spore: 30, price: 18, w: 0.6 },
      { n: '🫀 Сердце Топтуна', cat: 'supply', slot: 'use', rank: 3, hp: 70, food: 80, spore: 40, price: 35, w: 1.2 }
    ];

    const pearls = [
      { n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'black', rank: 3, price: 1000, w: 0.1 },
      { n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'red', rank: 2, price: 3000, w: 0.1 },
      { n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 4, price: 1000000, w: 0.1 }
    ];

    const weapons = [
      { n: '🔪 Тесак мясника', cat: 'melee', slot: 'melee', rank: 1, a: 8, w: 1.3 },
      { n: '🪓 Пожарный топор', cat: 'melee', slot: 'melee', rank: 2, a: 16, w: 2.2 },
      { n: '🔫 Обрез двустволки', cat: 'side', slot: 'side', rank: 2, a: 18, cal: '12g', w: 2.1 },
      { n: '🔫 Автомат АК-74', cat: 'weapon', slot: 'main', rank: 3, a: 28, cal: '545', w: 3.6 }
    ];

    const armors = [
      { n: '🧥 Проклёпанная косуха', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 6, w: 3.5 },
      { n: '👕 Штормовка «Горка-3»', cat: 'clothes', slot: 'clothes', rank: 1, d: 4, w: 1.8 },
      { n: '🛡️ Бронежилет 6Б23-1', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 15, w: 7.2 },
      { n: '🛡️ Штурмовой 6Б43', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 30, w: 11.5 }
    ];

    const pickFood = foodPool.sort(() => Math.random() - 0.5).slice(0, 4);
    const pickWeap = weapons[Math.floor(Math.random() * weapons.length)];
    const pickArm = armors[Math.floor(Math.random() * armors.length)];

    hr.traderStock = [...pickFood, ...pearls, pickWeap, pickArm].map(x => Object.assign({ q: 1 }, x));
    hr.traderStockLvl = curLvl;
    hr.traderStockInf = true;
    return hr.traderStock;
  };

  // 2. Разрешаем заражённым (прошедшим 1-ю миссию) открывать Лавку
  const origOpenShop = STIKS.openShop.bind(STIKS);
  STIKS.openShop = function(famOrUid, idx) {
    const hr = (typeof idx === 'number' && this.db.families[famOrUid])
      ? this.db.families[famOrUid][idx]
      : this.findHeroByUid(famOrUid);
    if (!hr) return;

    if (!isVeteran(hr)) {
      this.log(`🚫 ${hr.name}: Лавка откроется только после прохождения начальной миссии!`);
      return;
    }

    if (isInfectedTrader(hr)) {
      this.syncSporans(hr);
      hr.inv = this.stackInventory(hr.inv || []);
      this.shopHeroUid = hr.uid;
      this.shopBarterSel = [];
      this.renderShopModal();
      return;
    }

    origOpenShop(famOrUid, idx);
  };

  // 3. Добавляем кнопку 🏪 в карточку заражённого в Лобби (если пройдена 1-я миссия)
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    const famEsc = this.activeFamily.replace(/'/g, "\\'");

    list.forEach((hr, idx) => {
      if (!isVeteran(hr)) return;
      if (isInfectedTrader(hr)) {
        const settBtn = document.querySelector(`button[onclick="STIKS.openSettlement('${famEsc}',${idx})"]`);
        const delBtn = document.querySelector(`button[onclick="STIKS.delHero('${famEsc}',${idx})"]`);
        const existingShop = document.querySelector(`button[onclick="STIKS.openShop('${famEsc}',${idx})"]`);
        if (!existingShop && delBtn && delBtn.parentNode) {
          const btn = document.createElement('button');
          btn.className = 'btn';
          btn.style.cssText = 'width:auto;padding:3px 6px;font-size:10px;border-color:#a855f7;color:#e9d5ff;';
          btn.textContent = '🏪';
          btn.title = 'Логово Улья (Лавка заражённых)';
          btn.onclick = () => STIKS.openShop(famEsc, idx);
          delBtn.parentNode.insertBefore(btn, settBtn ? settBtn.nextSibling : delBtn);
        }
      }
    });
  };

  if (typeof STIKS.renderLobby === 'function') STIKS.renderLobby();
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ A (ТЗ v7): РЕБАЛАНС ЦЕН ЛАВКИ (РАНГИ 1–5), ГОРОХ (20 💎) И ПАУТИНА (10:1)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Новая ранговая таблица цен (1–4 ранг: x5, 5 ранг: x2)
  STIKS.calcItemPrice = function(it, hr) {
    if (!it) return 2;
    const nm = String(it.n || it.name || '').toLowerCase();
    const kvazAdd = (hr && hr.isKvaz) ? 2 : 0;

    if (it.isPeas || nm.includes('горох')) return 20 + kvazAdd;
    if (it.pearl === 'black' || nm.includes('чёрный жемчуг') || nm.includes('черный жемчуг')) return 1000 + kvazAdd;
    if (it.pearl === 'red' || nm.includes('красный жемчуг')) return 3000 + kvazAdd;
    if (it.pearl === 'white' || nm.includes('белый жемчуг')) return 1000000;

    const r = Math.max(1, Math.min(5, Number(it.rank || it.cls || it.tier || it.r || 1) || 1));
    const mult = r === 1 ? 1 : (r === 2 ? 5 : (r === 3 ? 25 : (r === 4 ? 125 : 250)));
    const sl = this.detectSlot ? this.detectSlot(it) : '';
    const cat = String(it.cat || it.type || '').toLowerCase();

    let base = 2; // Припасы
    if (['main', 'side', 'melee', 'mod', 'meleeMod'].includes(sl) || ['weapon', 'main', 'side', 'melee'].includes(cat)) {
      base = 10; // Оружие
    } else if (['armor', 'clothes', 'boots', 'bag'].includes(sl) || ['armor', 'clothes', 'gear', 'boots', 'bag'].includes(cat)) {
      base = 5;  // Одежда и броня
    }
    return (base * mult) + kvazAdd;
  };

  // 2. Скупка у игрока за 1/2 цены (округление вверх Math.ceil) + пакетная скупка Паутины 10:1
  STIKS.sellToTrader = function(invIdx) {
    const hr = this.findHeroByUid(this.shopHeroUid);
    const it = hr && hr.inv[invIdx];
    if (!it) return;

    const eq = hr.slots || {};
    if (Object.keys(eq).some(k => eq[k] && (eq[k] === it || (it.uid && eq[k].uid === it.uid)))) {
      this.log('🚫 Нельзя продать надетую вещь!');
      return;
    }

    const nm = String(it.n || it.name || 'Предмет');
    if (it.isWeb || nm.toLowerCase().includes('паутин')) {
      const q = Number(it.q || it.qty || 1);
      if (q < 10) {
        this.log('🕸️ Паутина скупается пакетами по 10 шт. = 1 💎 (сейчас: ' + q + ' шт.).');
        return;
      }
      const packs = Math.floor(q / 10);
      const rem = q % 10;
      if (rem > 0) it.q = it.qty = rem;
      else hr.inv.splice(invIdx, 1);
      hr.spores = hr.sporans = this._cleanSporans(hr) + packs;
      this.saveDB();
      this.log(`🕸️ Сдано ${packs * 10} паутины за ${packs} 💎.`);
      this.renderShopModal();
      return;
    }

    const fullPrice = this.calcItemPrice(it, hr) - ((hr && hr.isKvaz) ? 2 : 0);
    const sellP = Math.max(1, Math.ceil(fullPrice / 2));
    this.consumeInvOne(hr, invIdx);
    hr.spores = hr.sporans = this._cleanSporans(hr) + sellP;
    this.saveDB();
    this.log(`💰 Продано: ${nm} за ${sellP} 💎.`);
    this.renderShopModal();
  };

  // 3. Добавляем «Горох» (20 💎) в ассортимент обеих лавок (людей и заражённых)
  const origEnsureStock = STIKS.ensureTraderStock.bind(STIKS);
  STIKS.ensureTraderStock = function(hr) {
    const stock = origEnsureStock(hr);
    if (Array.isArray(stock) && !stock.some(x => x && (x.isPeas || String(x.n || '').toLowerCase().includes('горох')))) {
      stock.push({ n: '🫛 Горох Улья (субстрат)', cat: 'supply', slot: 'use', rank: 2, isPeas: true, price: 20, w: 0.1, q: 1 });
    }
    return stock;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ B (ТЗ v7): ЛУТ С ЗАРАЖЁННЫХ (ПАУТИНА, СПОРАНЫ x4, ГОРОХ x4, ЖЕМЧУГ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS._onBsimVictory = function(st) {
    const s = this.db && this.db.session;
    const p = st && st.player && st.player.heroRef;
    if (!s || !p) return;
    const enemies = st.enemies || [];
    const killed = enemies.length;
    const lead = enemies.at(0) || { rank: 0, lvl: 0, isHuman: false };

    s.zombies = (s.zombies || []).filter(z => z.id !== st.zId);
    p._raidKills = (Number(p._raidKills) || 0) + killed;
    p.lastKill = { rank: lead.rank || 0, isHuman: Boolean(lead.isHuman) };

    const zRanks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || [];
    let spDrop = 0, webDrop = 0, peasDrop = 0, blackPearls = 0, redPearls = 0;

    enemies.forEach(en => {
      if (en.isHuman) return;
      const r = Math.max(0, Number(en.rank) || 0);
      const rMeta = zRanks[r] || { minLvl: 0 };
      const isHigherLvl = (Number(en.lvl) || 0) > (Number(rMeta.minLvl) || 0);
      const mult = (isHigherLvl && Math.random() < 0.30) ? 1.5 : 1.0;

      if (r < 3) {
        webDrop += Math.ceil((Math.floor(Math.random() * 2) + 1) * mult);
      } else {
        // Спораны: 3->1, 4->4, 5->16, 6->64, 7->128, 8->256, 9->512
        const spTable = Array.of(0, 0, 0, 1, 4, 16, 64, 128, 256, 512);
        spDrop += Math.ceil((spTable.at(r) || 512) * mult);

        // Горох: 4->50% 1шт, 5->2, 6->4, 7->8, 8->12, 9->18
        if (r === 4) {
          if (Math.random() < 0.50) peasDrop += 1;
        } else if (r >= 5) {
          const peasTable = Array.of(0, 0, 0, 0, 0, 2, 4, 8, 12, 18);
          peasDrop += Math.ceil((peasTable.at(r) || 18) * mult);
        }

        // Жемчуг: 7 (Рубер)->1 Чёрная, 8 (Элита)->1 Красная, 9 (Суперэлита/Скреббер)->1 Белая (выдаётся в Патче №13/18b)
        if (r === 7) {
          blackPearls += 1;
        } else if (r === 8) {
          redPearls += 1;
        }
      }
    });

    if (spDrop > 0) s.pendingSpores = (Number(s.pendingSpores) || 0) + spDrop;
    if (webDrop > 0) p.inv.push({ n: '🕸️ Паутина Улья', cat: 'supply', slot: 'use', isWeb: true, rank: 1, w: 0.01, q: webDrop });
    if (peasDrop > 0) p.inv.push({ n: '🫛 Горох Улья (субстрат)', cat: 'supply', slot: 'use', isPeas: true, rank: 2, w: 0.1, q: peasDrop });
    if (blackPearls > 0) p.inv.push({ n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'black', rank: 3, w: 0.1, q: blackPearls });
    if (redPearls > 0) p.inv.push({ n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'red', rank: 2, w: 0.1, q: redPearls });

    const maxEnLvl = Math.max.apply(null, enemies.map(e => Number(e.lvl) || 0));
    if ((p.asInfected || p.isInfected) && !p.isKvaz && !p.isImennoi && (maxEnLvl - (p.lvl || 0)) >= 15 && Math.random() < 0.5) {
      if (Math.random() < 0.5) {
        p.asInfected = p.isInfected = false; p.isImennoi = true;
        if (p.origArch && p.origArch !== 'infected') p.arch = p.origArch;
        this.log(`✨ ПРОЗРЕНИЕ УЛЬЯ! ${p.name} победил врага на 15+ ур. старше и вернул человеческий облик!`);
      } else {
        p.isKvaz = true;
        this.log(`👹 ПРОЗРЕНИЕ УЛЬЯ! ${p.name} эволюционировал в разумного Кваза!`);
      }
    }

    p.inv = this.stackInventory(p.inv);
    this.recalcLevel(p); this.normalizePlayerStats(p); this.syncHeroProfile(p); this.saveDB();

    const parts = [];
    if (spDrop > 0) parts.push(`спораны: ${spDrop} 💎`);
    if (webDrop > 0) parts.push(`паутина: ${webDrop} шт.`);
    if (peasDrop > 0) parts.push(`горох: ${peasDrop} шт.`);
    if (blackPearls > 0) parts.push(`⚫ жемчуг: ${blackPearls} шт.`);
    if (redPearls > 0) parts.push(`🔴 жемчуг: ${redPearls} шт.`);
    this.log(`🏆 Победа! Врагов: ${killed}` + (parts.length ? ` | Трофеи: ${parts.join(', ')}.` : '.'));
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ C (ТЗ v7): УПОТРЕБЛЕНИЕ «ГОРОХА», ПРОВЕРКА ИНТУИЦИИ И МУТАЦИЯ В КВАЗА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function boostRandomOpenedGift(hero, addLvl) {
    const db = STIKS.DARS || {};
    const owned = Object.keys(hero.gifts || {}).filter(id => db[id]);
    if (!owned.length) return null;
    const pickId = owned[Math.floor(Math.random() * owned.length)];
    const meta = db[pickId];
    const cap = meta.cap || 30;
    const prevL = Number(hero.gifts[pickId].lvl || 1);
    const nextL = Math.min(cap, prevL + addLvl);
    hero.gifts[pickId].lvl = hero.gifts[pickId].level = nextL;
    return { name: meta.name, lvl: nextL, add: addLvl };
  }

  function applyPeasEffect(p, idx, riskPct) {
    STIKS.consumeInvOne(p, idx);
    const curLvl = Number(p.lvl || 0);
    if (!p._peasState || p._peasState.lvl !== curLvl) {
      p._peasState = { lvl: curLvl, count: 0 };
    }
    p._peasState.count += 1;

    if (riskPct <= 0) {
      const up = boostRandomOpenedGift(p, 1);
      STIKS.log(up
        ? `🫛 Съедена горошина (${p._peasState.count}/3 на ур.${curLvl}): Дар «${up.name}» повышен до Ур.${up.lvl} (+1)!`
        : `🫛 Съедена горошина (${p._peasState.count}/3 на ур.${curLvl}), но открытых Даров пока нет.`);
    } else {
      const up = boostRandomOpenedGift(p, 2);
      const roll = Math.random() * 100;
      if (roll < riskPct && !p.isKvaz) {
        p.isKvaz = true;
        p.asInfected = p.isInfected = false;
        ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => { p.stats[k] = (p.stats[k] || 10) + 12; });
        STIKS.log(`👹 ПРОВАЛ ИНТУИЦИИ (${riskPct}%): ${p.name} мутировал в КВАЗА!` + (up ? ` Дар «${up.name}» получил +2 (Ур.${up.lvl})!` : ''));
      } else {
        STIKS.log(`🍀 УСПЕХ НА ГРАНИ (риск ${riskPct}%): ${p.name} удержал рассудок!` + (up ? ` Дар «${up.name}» получил +2 (Ур.${up.lvl})!` : ''));
      }
    }

    STIKS.recalcLevel(p);
    STIKS.normalizePlayerStats(p);
    STIKS.syncHeroProfile(p);
    STIKS.saveDB();
    if (STIKS.renderGame) STIKS.renderGame();
  }

  const origEquipFromInv = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (!p || !it) return origEquipFromInv(idx);

    const nm = String(it.n || it.name || '').toLowerCase();
    if (it.isPeas || nm.includes('горох')) {
      const curLvl = Number(p.lvl || 0);
      if (!p._peasState || p._peasState.lvl !== curLvl) {
        p._peasState = { lvl: curLvl, count: 0 };
      }
      const nextCount = p._peasState.count + 1;
      if (nextCount <= 3) {
        applyPeasEffect(p, idx, 0);
        return;
      }

      const riskPct = Math.min(100, (nextCount - 3) * 10);
      const old = document.getElementById('stiks-intuition-modal');
      if (old) old.remove();
      const ov = document.createElement('div');
      ov.id = 'stiks-intuition-modal';
      ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,6,0.93);z-index:9880;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f5e6e6;';
      ov.innerHTML = `<div style="width:100%;max-width:380px;background:#1f1012;border:2px solid #ef4444;border-radius:8px;padding:14px;">` +
        `<div style="color:#f87171;font-weight:bold;font-size:14px;text-align:center;margin-bottom:8px;">⚠️ ПРЕДУПРЕЖДЕНИЕ ИНТУИЦИИ!</div>` +
        `<div style="font-size:11.5px;line-height:1.45;margin-bottom:12px;">Это <b>${nextCount}-я горошина</b> на уровне ${curLvl} (безопасный лимит: 3 шт.).<br><br>` +
        `🎲 Шанс мутации в <b>Кваза</b>: <b style="color:#ff5a5a;">${riskPct}%</b><br>` +
        `✨ Бонус при любом исходе: <b>+2 ур.</b> к случайному Дару.</div>` +
        `<div style="display:flex;gap:8px;"><button id="btn-peas-confirm" class="btn btn-danger" style="flex:1;font-weight:bold;">🫛 Съесть (${riskPct}%)</button>` +
        `<button class="btn btn-primary" style="flex:1;" onclick="document.getElementById('stiks-intuition-modal').remove()">Отмена</button></div></div>`;
      document.body.appendChild(ov);
      document.getElementById('btn-peas-confirm').onclick = function() {
        ov.remove();
        applyPeasEffect(p, idx, riskPct);
      };
      return;
    }

    origEquipFromInv(idx);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ D (ТЗ v7): БОЕВАЯ СЦЕНА (SVG-ФОНЫ, ЗВУКИ АТАКИ, КРИТЫ, РЕЖИМ ТЕСТА)
// ============================================================================
(function(global) {
  'use strict';
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!UI || !CORE) return;

  function getSceneBg(loc) {
    if (loc === 'park') return '<rect width="400" height="220" fill="#0d1b14"/><circle cx="330" cy="36" r="18" fill="#274734"/><path d="M20,180 Q45,110 70,180 Z" fill="#172e21"/><path d="M310,180 Q340,100 370,180 Z" fill="#172e21"/><rect x="0" y="180" width="400" height="40" fill="#131915"/>';
    if (loc === 'ruins') return '<rect width="400" height="220" fill="#1b0e0e"/><polygon points="10,180 10,70 42,55 68,90 85,180" fill="#140d0d" stroke="#3b1d1d"/><polygon points="315,180 335,80 375,65 390,180" fill="#140d0d" stroke="#3b1d1d"/><rect x="0" y="180" width="400" height="40" fill="#120c0c"/>';
    return '<rect width="400" height="220" fill="#0e141d"/><rect x="14" y="55" width="52" height="125" fill="#151d29" stroke="#283445"/><rect x="285" y="65" width="48" height="115" fill="#151d29" stroke="#283445"/><rect x="0" y="180" width="400" height="40" fill="#111317"/>';
  }

  // Расширяем popBack: поддержка красных критов и звукоподражаний атаки
  UI.popBack = function(unitDomId, isLeft, txt, isCrit) {
    const layer = document.getElementById('stage-floats'), unit = document.getElementById(unitDomId), stage = document.getElementById('combat-stage');
    if (!layer || !unit || !stage) return;
    const uR = unit.getBoundingClientRect(), sR = stage.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'float-pop';
    el.textContent = txt;
    el.style.top = Math.max(22, Math.round(uR.top - sR.top - 6)) + 'px';
    if (isCrit) {
      el.style.color = '#ff3b3b';
      el.style.border = '1px solid #ff3b3b';
      el.style.fontSize = '12px';
    }
    if (isLeft) el.style.left = '12px'; else el.style.right = '12px';
    layer.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.remove(); }, 1350);
  };

  UI.cycleLoc = function() {
    const st = CORE.state;
    if (!st) return;
    const locs = ['city', 'ruins', 'park'];
    st.loc = locs[(locs.indexOf(st.loc || 'city') + 1) % locs.length];
    this.renderStage();
  };

  UI.toggleGodSim = function() {
    const st = CORE.state;
    if (!st) return;
    st.simGod = !st.simGod;
    if (st.simGod) {
      st.player.hp = st.player.maxHp = 1000000;
      st.enemies.forEach(e => { if (!e.dead) e.hp = e.maxHp = 1000000; });
      this.log('🧪 Режим симуляции: ОЗ всех участников установлено на 1 000 000+.');
    }
    this.renderStage();
  };

  UI.refillManaSim = function() {
    const st = CORE.state;
    if (!st) return;
    st.player.mana = st.player.maxMana;
    if (st.player.heroRef) st.player.heroRef.mana = st.player.mana;
    this.log(`🔮 Мана полностью восполнена (${st.player.mana}/${st.player.maxMana}).`);
    this.renderStage();
  };

  // Добавляем SVG-фон, селектор локации и кнопки отладки в renderStage
  const origRenderStage = UI.renderStage.bind(UI);
  UI.renderStage = function() {
    origRenderStage();
    const st = CORE.state;
    const stage = document.getElementById('combat-stage');
    if (!st || !stage) return;

    const locNames = { city: '🏙️ Город', ruins: '🏚️ Развалины', park: '🌲 Парк' };
    const curLoc = st.loc || 'city';
    const bgSvg = document.createElementNS('http://w3.org', 'svg');
    bgSvg.setAttribute('viewBox', '0 0 400 220');
    bgSvg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;';
    bgSvg.innerHTML = getSceneBg(curLoc);
    stage.insertBefore(bgSvg, stage.firstChild);

    const topBar = stage.parentElement && stage.parentElement.firstElementChild;
    if (topBar && !document.getElementById('btn-bsim-loc')) {
      const box = document.createElement('div');
      box.style.cssText = 'display:flex;gap:3px;flex-wrap:wrap;';
      box.innerHTML = `<button id="btn-bsim-loc" class="btn" style="width:auto;padding:2px 5px;font-size:9px;" onclick="BSIM_UI.cycleLoc()">${locNames[curLoc]}</button>` +
        `<button class="btn" style="width:auto;padding:2px 5px;font-size:9px;border-color:#38bdf8;color:#bae6fd;" onclick="BSIM_UI.refillManaSim()">🔮 +Мана</button>` +
        `<button class="btn" style="width:auto;padding:2px 5px;font-size:9px;border-color:#a855f7;color:#e9d5ff;" onclick="BSIM_UI.toggleGodSim()">🧪 1M ОЗ</button>`;
      topBar.appendChild(box);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ E: БОНУСЫ ОТ ЕДЫ ЗАРАЖЁННОГО КРАТНО ЦЕНЕ (1: x1, 2: x5, 3: x25, 4: x125)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const origEquip = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (!p || !it) return origEquip(idx);

    const nm = String(it.n || it.name || '').toLowerCase();
    const slot = this.detectSlot(it);
    const isConsumable = (slot === 'consumable_other' || it.cat === 'supply' || it.slot === 'use');
    const isFood = isConsumable && (Number(it.food) > 0 || Number(it.spore) > 0)
      && !it.isZhivchik && !it.pearl && !it.isPeas && !nm.includes('горох');
    const isInf = Boolean(p.asInfected || p.isInfected);
    const rank = this.resolveItemRank(it);

    origEquip(idx);

    if (isFood && isInf) {
      // Множитель кратно цене припасов: 1 ранг = 1, 2 ранг = 5, 3 ранг = 25, 4 ранг = 125
      const priceMult = rank === 1 ? 1 : (rank === 2 ? 5 : (rank === 3 ? 25 : 125));
      const baseGain = 0.25 * priceMult;

      if (p.gifts && p.gifts.vaishnavism) {
        p.food = Math.min(p.maxFood, Math.round((p.food || 0) + (Number(it.food) || 20)));
        const g1 = this.grantActionXp(p, 'int', baseGain);
        const g2 = this.grantActionXp(p, 'spi', baseGain);
        this.log(`🕉️ Вайшнавизм [P${rank}]: двойная сытость, Инт +${g1}, Дух +${g2}.`);
      } else {
        const gEnd = this.grantActionXp(p, 'end', baseGain);
        const gStr = this.grantActionXp(p, 'str', baseGain);
        this.log(`🍖 Питание Улья [P${rank}]: Выносливость +${gEnd}, Сила +${gStr}.`);
      }
      this.syncHeroProfile(p);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ F1: ТРЕКЕР ЗНАНИЙ ДНЕВНИКА (ТУМАН НЕИЗВЕСТНОСТИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.CODEX_KEY = 'stiks_codex_v186';

  STIKS.getCodexState = function() {
    let st = { gifts: [], branches: [], creatures: [], roles: [], archive: [], lore: [] };
    try {
      const raw = JSON.parse(localStorage.getItem(this.CODEX_KEY) || '{}');
      st = Object.assign(st, raw);
    } catch (e) {}
    ['gifts', 'branches', 'creatures', 'roles', 'archive', 'lore'].forEach(k => {
      if (!Array.isArray(st[k])) st[k] = [];
    });
    return st;
  };

  STIKS.saveCodexState = function(st) {
    try { localStorage.setItem(this.CODEX_KEY, JSON.stringify(st)); } catch (e) {}
  };

  STIKS.unlockCodexItem = function(cat, id) {
    if (!cat || id === undefined || id === null) return false;
    const st = this.getCodexState();
    const key = String(id);
    if (!st[cat].includes(key)) {
      st[cat].push(key);
      this.saveCodexState(st);
      return true;
    }
    return false;
  };

  // Синхронизируем уже имеющиеся у героев Дары, роли и рецепты в Дневник
  STIKS.syncCodexFromRoster = function() {
    const st = this.getCodexState();
    let changed = false;
    const add = (cat, val) => {
      const k = String(val);
      if (!st[cat].includes(k)) { st[cat].push(k); changed = true; }
    };

    if (this.db && this.db.families) {
      Object.keys(this.db.families).forEach(fam => {
        (this.db.families[fam] || []).forEach(hr => {
          if (!hr) return;
          if ((hr.lvl || 0) >= 2 && hr.arch) add('roles', hr.arch);
          if (hr.isKvaz) add('roles', 'kvaz');
          if (hr.isInfected || hr.asInfected) add('roles', 'infected');
          if (this.isRealSporeUnlocked(hr)) add('lore', 'spores');
          Object.keys(hr.gifts || {}).forEach(gid => {
            add('gifts', gid);
            Object.keys(hr.gifts[gid].branches || {}).forEach(bk => add('branches', gid + ':' + bk));
          });
          (hr.inv || []).concat(hr.stash || []).forEach(it => {
            if (!it) return;
            const nm = String(it.n || it.name || '').toLowerCase();
            if (it.isPeas || nm.includes('горох')) add('lore', 'peas');
            if (it.pearl || nm.includes('жемчуг')) add('lore', 'pearls');
            if (it.isWeb || nm.includes('паутин')) add('lore', 'web');
          });
        });
      });
    }
    if (changed) this.saveCodexState(st);
    return st;
  };

  // Авто-запись встреченных тварей при старте боя
  if (global.STIKS_COMBAT_CORE && typeof global.STIKS_COMBAT_CORE.startFromHero === 'function') {
    const origStart = global.STIKS_COMBAT_CORE.startFromHero.bind(global.STIKS_COMBAT_CORE);
    global.STIKS_COMBAT_CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const res = origStart(hero, enemiesRaw, zId);
      (enemiesRaw || []).forEach(en => {
        if (!en.isHuman && en.rank !== undefined) STIKS.unlockCodexItem('creatures', Number(en.rank));
      });
      return res;
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ F2: SVG-ЭМБЛЕМЫ ДЛЯ ДАРОВ, СИЛУЭТЫ МУТАНТОВ И 30 ЗАПИСЕЙ АРХИВА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.getGiftSvg = function(gid, unlocked) {
    if (!unlocked) {
      return '<svg viewBox="0 0 48 48" width="42" height="42" style="background:#0d0e12;border:1px solid #2d3442;border-radius:6px;">' +
        '<circle cx="24" cy="24" r="16" fill="none" stroke="#334155" stroke-dasharray="3 3" stroke-width="2"/>' +
        '<text x="24" y="29" text-anchor="middle" fill="#475569" font-size="18" font-family="monospace">?</text></svg>';
    }
    const styles = {
      stone_skin:   ['#64748b', '🛡️'], healer:     ['#22c55e', '🌿'],
      clockstopper: ['#38bdf8', '⏳'], stealth:    ['#818cf8', '👁️'],
      fire_master:  ['#f97316', '🔥'], sonic:      ['#eab308', '🔊'],
      mentalist:    ['#c084fc', '🧠'], nymph:      ['#f472b6', '💋'],
      gigolo_gift:  ['#fb7185', '🌹'], illusionist:['#a855f7', '🃏'],
      tank:         ['#94a3b8', '🚜'], sense:      ['#2dd4bf', '📡'],
      ice_master:   ['#06b6d4', '❄️'], vaishnavism:['#fbbf24', '🕉️'],
      gigantism:    ['#ef4444', '🦍'], hive_child: ['#84cc16', '☣️']
    };
    const [col, ico] = styles[gid] || ['#f59e0b', '🧬'];
    return `<svg viewBox="0 0 48 48" width="42" height="42" style="background:#14161f;border:1px solid ${col};border-radius:6px;">` +
      `<circle cx="24" cy="24" r="18" fill="${col}" fill-opacity="0.16" stroke="${col}" stroke-width="1.5"/>` +
      `<text x="24" y="30" text-anchor="middle" font-size="20">${ico}</text></svg>`;
  };

  STIKS.getCreatureSvg = function(rank, unlocked) {
    if (!unlocked) {
      return '<svg viewBox="0 0 48 48" width="44" height="44" style="background:#0d0e12;border:1px solid #2d3442;border-radius:6px;">' +
        '<text x="24" y="30" text-anchor="middle" fill="#475569" font-size="18" font-family="monospace">?</text></svg>';
    }
    const cols = ['#78716c', '#84cc16', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#d946ef', '#f43f5e', '#ef4444', '#fbbf24'];
    const icons = ['🐛', '🧟', '🦘', '🏃', '🎰', '🐘', '🦈', '🩸', '👹', '👑'];
    const c = cols[rank] || '#ef4444';
    return `<svg viewBox="0 0 48 48" width="44" height="44" style="background:#180f12;border:1px solid ${c};border-radius:6px;">` +
      `<polygon points="24,4 44,16 44,36 24,44 4,36 4,16" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="1.5"/>` +
      `<text x="24" y="30" text-anchor="middle" font-size="20">${icons[rank] || '☣️'}</text></svg>`;
  };

  STIKS.ARCHIVE_ENTRIES = [
    'Запись #01: Перезагрузка кластера всегда начинается с гула сирены и запаха озона. Кто не успел запереть дверь — стал кормом для первых медляков.',
    'Запись #02: Обычная вода из крана в свежем кластере годится только первые сутки. Дальше без спорового баланса организм начинает гнить изнутри.',
    'Запись #03: Никогда не бегай по незнакомому кварталу без «Соника» или «Скрыта» — топот слышен за три улицы.',
    'Запись #04: Ползуны и медляки слабы, но с них удобно собирать паутину — торговцы берут её десятками за один споран.',
    'Запись #05: Споран весит ноль. Это единственная валюта, которая не тянет карман, даже если у тебя их полная фляга.',
    'Запись #06: Рецепт «Живчика» передают шепотом: один споран растворяется в чекушке чистого спирта. Пей только когда баланс упал, на полный желудок — перевод добра.',
    'Запись #07: Если видишь тварь с ухмылкой — это Лотерейщик. С него падают первые серьёзные спораны и редкие горошины.',
    'Запись #08: Горох Улья — не еда. Одна-две горошины в неделю пробуждают спящие клетки Дара. Четвёртая подряд ломает генетический код.',
    'Запись #09: Я видел, как наш пулемётчик съел пятую горошину за рейд. Через минуту кости затрещали, и вместо Серёги на нас смотрел двухметровый Кваз.',
    'Запись #10: Квазы сохраняют разум, но в лавках и поселениях с них дерут двойную плату — слишком много жрут и пугают охрану.',
    'Запись #11: Белый жемчуг — легенда СТИКСа. Говорят, он выпадает со Скребберов и способен вернуть человеку чистую кровь без потери силы.',
    'Запись #12: Две чёрные жемчужины по силе равны одной красной. Внешники платят за них целые состояния.',
    'Запись #13: Особые заражённые не так просты, как тупые кусачи. Если такая тварь завалит врага на пятнадцать уровней старше — Улей может вернуть ей человеческий облик.',
    'Запись #14: Приступ вайшнавизма у заражённого — редкая аномалия. Тварь отказывается от сырой плоти, начинает понимать речь и берет в руки клинок.',
    'Запись #15: Против Рубера с обрезом первого ранга выходить — самоубийство. Дробь отскакивает от его шкуры как горох от стенки.',
    'Запись #16: В Поселении лучше не буянить в баре. Охрана выставит такой счёт в споранах, что придётся месяц горбатиться на лесопилке.',
    'Запись #17: Знахарь в Поселении берёт дорого с каждым новым визитом, но его травы действительно пробуждают скрытые резервы Дара.',
    'Запись #18: Никогда не оставляй особого заражённого в одном отряде с нервным новичком без присмотра — голод возьмёт своё.',
    'Запись #19: Каменная кожа делает из хирурга живой танк, но против кислоты Рубера и пси-ударов Менталиста она бессильна.',
    'Запись #20: Клокстопер успевает нанести серию ударов раньше, чем тварь моргнёт. Главное — следить за запасом маны.',
    'Запись #21: Иллюзионист со своей колодой в тридцать шесть карт способен изрешетить целую стаю бегунов за один веер.',
    'Запись #22: В Пекло ходят только ветераны от тридцатого уровня. Новичку там хватит одного вдоха, чтобы остаться в кластере навсегда.',
    'Запись #23: Сенс видит засады сквозь стены. Если в отряде есть Сенс — медляки в подворотнях перестают быть сюрпризом.',
    'Запись #24: Татань в ярости способна сожрать суточный паёк за один присест, но и бьёт она так, что бетонные плиты крошатся.',
    'Запись #25: Если на тебе висит статус «Вонь», не пытайся прятаться в кустах — твари учуют за четыре квартала.',
    'Запись #26: Тайник в Поселении вмещает двести килограммов. Складывай туда патроны и броню про запас перед выходом в тяжёлые кластеры.',
    'Запись #27: Бартер у торговцев работает строго по рангу: две вещи одного класса меняются на одну нужную того же ранга.',
    'Запись #28: Скреббер — вершина пищевой цепи кластера. Увидел его силуэт впереди — уходи, если нет оружия четвёртого ранга.',
    'Запись #29: Каждый кластер живёт по своим часам. Перезагрузка стирает всё, что не успели вынести за периметр.',
    'Запись #30: Выживает не самый сильный, а тот, кто вовремя проверяет интуицию и не жадничает на обратном пути.'
  ];
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ F3: ИНТЕРФЕЙС ДНЕВНИКА УЛЬЯ (5 ВКЛАДОК, SVG, ПОРТРЕТЫ И ТУМАН ЗНАНИЙ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.openCodex = function(tab) {
    const old = document.getElementById('stiks-p26-overlay');
    if (old) old.remove();

    const st = this.syncCodexFromRoster();
    const curTab = tab || 'gifts';
    const ov = document.createElement('div');
    ov.id = 'stiks-p26-overlay';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,12,0.95);z-index:9850;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#e2e8f0;';

    let content = '';
    if (curTab === 'gifts') {
      const allIds = Object.keys(this.DARS || {});
      content += `<div style="color:#fbbf24;margin-bottom:8px;font-size:11px;">Пробуждено Даров: <b>${st.gifts.length} / ${allIds.length}</b> (открываются при пробуждении у бойцов)</div>`;
      allIds.forEach(gid => {
        const g = this.DARS[gid];
        const unlocked = st.gifts.includes(gid);
        const svg = this.getGiftSvg(gid, unlocked);
        if (!unlocked) {
          content += `<div style="display:flex;gap:10px;align-items:center;background:#0f1118;border:1px dashed #2e3646;border-radius:6px;padding:8px;margin-bottom:6px;opacity:0.7;">${svg}` +
            `<div><b style="color:#64748b;">🔒 [НЕ ПРОБУЖДЕНО]</b><div style="font-size:10px;color:#475569;">Пробудите этот Дар на порогах уровней или жемчугом Улья.</div></div></div>`;
        } else {
          const brHtml = (g.branches || []).map(b => {
            const bOpen = st.branches.includes(gid + ':' + b.id);
            return bOpen
              ? `<div style="color:#93c5fd;font-size:10px;margin-top:2px;">↳ <b>${b.name}</b>: ${b.desc}</div>`
              : `<div style="color:#475569;font-size:10px;margin-top:2px;">↳ 🔒 Ветка не открыта</div>`;
          }).join('');
          content += `<div style="display:flex;gap:10px;align-items:flex-start;background:#161924;border:1px solid #5c3a6e;border-radius:6px;padding:8px;margin-bottom:6px;">${svg}` +
            `<div style="flex:1;"><b style="color:#fbbf24;font-size:12px;">${g.name}</b> <span style="color:#94a3b8;font-size:10px;">[${g.pool === 'infected' ? 'Улей' : 'Человек'}]</span>` +
            `<div style="font-size:11px;color:#e2e8f0;margin:3px 0;">${g.desc}</div>${brHtml}</div></div>`;
        }
      });
    } else if (curTab === 'creatures') {
      const ranks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || [];
      content += `<div style="color:#f87171;margin-bottom:8px;font-size:11px;">Изучено видов мутантов: <b>${st.creatures.length} / ${ranks.length}</b> (открываются при встрече в бою)</div>`;
      ranks.forEach(z => {
        const unlocked = st.creatures.includes(String(z.r));
        const svg = this.getCreatureSvg(z.r, unlocked);
        if (!unlocked) {
          content += `<div style="display:flex;gap:10px;align-items:center;background:#0f1118;border:1px dashed #3b1d1d;border-radius:6px;padding:8px;margin-bottom:6px;opacity:0.7;">${svg}` +
            `<div><b style="color:#7f5252;">🔒 [РАНГ ${z.r}: НЕИЗВЕСТНАЯ ТВАРЬ]</b><div style="font-size:10px;color:#5c3c3c;">Столкнитесь с противником этого ранга в рейде.</div></div></div>`;
        } else {
          const lootTxt = z.r < 3 ? 'Паутина (10 шт. = 1 💎)' : (z.r === 3 ? '1 💎' : (z.r === 4 ? '4 💎, Горох (50%)' : `${Math.pow(4, z.r - 3)} 💎, Горох (${2 * Math.pow(4, z.r - 5)} шт.)${z.r >= 7 ? ', Жемчуг' : ''}`));
          content += `<div style="display:flex;gap:10px;align-items:center;background:#1a1114;border:1px solid #7f2d2d;border-radius:6px;padding:8px;margin-bottom:6px;">${svg}` +
            `<div style="flex:1;"><b style="color:#ff8a8a;font-size:12px;">Ранг ${z.r}: ${z.name}</b> <span style="color:#cbd5e1;font-size:10px;">(Ур.${z.minLvl}–${z.maxLvl})</span>` +
            `<div style="font-size:10.5px;color:#e2e8f0;margin:2px 0;">❤️ ОЗ: <b>${z.hp}</b> | ⚔️ Урон: <b>${z.dmg}</b> | 🤸 Ловк: <b>${z.agi}</b></div>` +
            `<div style="font-size:10px;color:#fbbf24;">💎 Добыча: ${lootTxt}</div></div></div>`;
        }
      });
    } else if (curTab === 'roles') {
      const archKeys = Object.keys(this.ARCHETYPES || {});
      content += `<div style="color:#86efac;margin-bottom:8px;font-size:11px;">Раскрыто архетипов: <b>${st.roles.length} / ${archKeys.length}</b> (открываются со 2-го уровня бойца)</div>`;
      archKeys.forEach(ak => {
        const a = this.ARCHETYPES[ak];
        const unlocked = st.roles.includes(ak);
        if (!unlocked) {
          content += `<div style="display:flex;gap:10px;align-items:center;background:#0f1118;border:1px dashed #2d3646;border-radius:6px;padding:8px;margin-bottom:6px;opacity:0.7;">` +
            `<div style="width:44px;height:50px;background:#141820;border:1px solid #334155;border-radius:4px;display:flex;align-items:center;justify-content:center;color:#475569;font-size:18px;">?</div>` +
            `<div><b style="color:#64748b;">🔒 [ДОСЬЕ ЗАСЕКРЕЧЕНО]</b><div style="font-size:10px;color:#475569;">Прокачайте выжившего до 2 уровня для раскрытия роли.</div></div></div>`;
        } else {
          content += `<div style="display:flex;gap:10px;align-items:center;background:#121a16;border:1px solid #2e6b48;border-radius:6px;padding:8px;margin-bottom:6px;">` +
            `<img src="${a.img}" style="width:44px;height:52px;object-fit:cover;border-radius:4px;border:1px solid #4ade80;">` +
            `<div style="flex:1;"><b style="color:#86efac;font-size:12px;">${a.ico} ${a.name}</b>` +
            `<div style="font-size:10.5px;color:#e2e8f0;margin:2px 0;">✨ Навык: <b>${a.skill}</b></div>` +
            `<div style="font-size:10px;color:#fbbf24;">🧬 Талант 15 ур.: ${a.dar15}</div></div></div>`;
        }
      });
    } else if (curTab === 'archive') {
      const list = this.ARCHIVE_ENTRIES || [];
      content += `<div style="color:#e6c86e;margin-bottom:8px;font-size:11px;">Найдено записей: <b>${st.archive.length} / ${list.length}</b> (открываются в 📚 Библиотеке Поселения)</div>`;
      list.forEach((txt, idx) => {
        const id = 'arch_' + (idx + 1 < 10 ? '0' : '') + (idx + 1);
        const unlocked = st.archive.includes(id);
        content += unlocked
          ? `<div style="background:#171512;border:1px solid #785c2a;border-radius:6px;padding:8px;margin-bottom:6px;font-size:11px;color:#f3e8d2;line-height:1.4;">📜 ${txt}</div>`
          : `<div style="background:#0f1118;border:1px dashed #2e3646;border-radius:6px;padding:7px;margin-bottom:5px;font-size:10.5px;color:#475569;">🔒 Запись #${idx + 1 < 10 ? '0' : ''}${idx + 1} — [Не найдено в архивах]</div>`;
      });
    } else {
      const hasSpores = st.lore.includes('spores');
      const hasPeas = st.lore.includes('peas');
      const hasPearls = st.lore.includes('pearls');
      content += `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:9px;margin-bottom:6px;">` +
        `<b style="color:#38bdf8;">📖 1. Споры и «Живчик»</b><div style="font-size:11px;margin-top:4px;color:${hasSpores ? '#e2e8f0' : '#64748b'};">` +
        (hasSpores ? 'Спораны (0 кг) добываются с тварей 2+ ранга (1 ОХ). Рецепт «Живчика»: 1 споран + 1 алкоголь = 3 порции (+50% спорового баланса, +15% ОЗ/жажды/бодрости; пить можно при балансе ≤95%).' : '🔒 Изучите «Руководство по выживанию в Улье» в рейде.') + `</div></div>`;
      content += `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:9px;margin-bottom:6px;">` +
        `<b style="color:#4ade80;">🫛 2. Горох Улья и Интуиция</b><div style="font-size:11px;margin-top:4px;color:${hasPeas ? '#e2e8f0' : '#64748b'};">` +
        (hasPeas ? '1–3 горошины за уровень безопасно дают +1 ур. случайному открытому Дару. Начиная с 4-й горошины за уровень срабатывает Интуиция: риск мутации в Кваза (+10% за каждую шт.), но награда +2 ур. к Дару.' : '🔒 Найдите в рейде или купите в Лавке «Горох Улья».') + `</div></div>`;
      content += `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:9px;margin-bottom:6px;">` +
        `<b style="color:#f472b6;">🔮 3. Жемчуг Улья</b><div style="font-size:11px;margin-top:4px;color:${hasPearls ? '#e2e8f0' : '#64748b'};">` +
        (hasPearls ? '⚫ Чёрный (+10 ур. к Дару, 25% шанс стать Квазом), 🔴 Красный (+5 ур. к Дару, 8% шанс стать Квазом), ⚪ Белый (очищает от мутации до Именного с сохранением всей силы + Дар 30 ур.).' : '🔒 Добывается с Руберов (ранг 7), Элиты (ранг 8+) или покупается на Чёрном рынке.') + `</div></div>`;
    }

    const tabs = [['gifts', '🧬 Дары'], ['creatures', '🧟 Твари'], ['roles', '🎭 Роли'], ['archive', '📜 Архив'], ['rules', '📖 Правила']];
    const tabsHtml = tabs.map(([id, lbl]) => `<button class="btn ${curTab === id ? 'btn-primary' : ''}" style="width:auto;padding:4px 6px;font-size:10px;" onclick="STIKS.openCodex('${id}')">${lbl}</button>`).join('');

    ov.innerHTML = `<div style="width:100%;max-width:490px;max-height:88dvh;display:flex;flex-direction:column;background:#10131c;border:1px solid #6e2626;border-radius:8px;overflow:hidden;">` +
      `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 8px;background:#161b26;border-bottom:1px solid #263042;gap:4px;"><div style="display:flex;gap:3px;flex-wrap:wrap;">${tabsHtml}</div>` +
      `<button class="btn btn-danger" style="width:auto;padding:4px 8px;" onclick="document.getElementById('stiks-p26-overlay').remove()">✖</button></div>` +
      `<div style="padding:10px;overflow-y:auto;flex:1;">${content}</div></div>`;
    document.body.appendChild(ov);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ G: ВЫВОД ВСЕХ ПОВЫШЕНИЙ ХАРАКТЕРИСТИК В ЛОГ И ПОЧИНКА КНОПКИ «ГОРОД»
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const STAT_NAMES = {
    str: 'Сила',
    agi: 'Ловкость',
    spd: 'Скорость',
    end: 'Выносливость',
    int: 'Интеллект',
    spi: 'Дух'
  };

  // 1. Автоматически пишем в лог любое повышение характеристик
  const origGrantXp = STIKS.grantActionXp.bind(STIKS);
  STIKS.grantActionXp = function(p, statKey, baseDelta) {
    const gained = origGrantXp(p, statKey, baseDelta);
    if (gained > 0 && p) {
      const sName = STAT_NAMES[statKey] || statKey;
      this.log(`📈 ${p.name}: ${sName} +${gained}`);
    }
    return gained;
  };

  // 2. Поиск предметов: даём опыт Интеллекта даже при пустом обыске (если нашли — начисляется внутри searchCell)
  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players[s.activeIdx];
    if (!p || p.stepsLeft < 3) return origSearchCell(onMove);

    const prevCount = (p.inv || []).reduce((acc, it) => acc + (Number(it.q) || 1), 0);
    origSearchCell(onMove);
    const newCount = (p.inv || []).reduce((acc, it) => acc + (Number(it.q) || 1), 0);

    if (newCount <= prevCount) {
      this.grantActionXp(p, 'int', 0.25);
      this.syncHeroProfile(p);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };

  // 3. Жёсткая починка кнопки «Город» (поддержка любых старых вызовов 9x9 и кликов в шапке)
  STIKS.goToCity = function() {
    if (typeof this.stopIntro === 'function') this.stopIntro();
    if (this.db && this.db.session && Array.isArray(this.db.session.players) && this.db.session.players.length) {
      this.lobbyPaused = false;
      this.saveDB();
      if (this.renderGame) this.renderGame();
      return;
    }
    if (Array.isArray(this.squad) && this.squad.length > 0) {
      this.launchMap('start');
      return;
    }
    if (this.activeFamily && this.db && Array.isArray(this.db.families[this.activeFamily])) {
      const idx = this.db.families[this.activeFamily].findIndex(h => h && h.status !== 'dead');
      if (idx !== -1) {
        this.toggleSquad(this.activeFamily, idx, false);
        this.launchMap('start');
        return;
      }
    }
    this.log('🏙️ Сначала создайте персонажа или добавьте бойца в отряд!');
    if (this.renderLobby) this.renderLobby();
  };

  // Перекрываем все возможные старые названия функций города из HTML
  STIKS.openCity = STIKS.enterCity = STIKS.startCity = STIKS.startGame = STIKS.showCity = function() {
    STIKS.goToCity();
  };
  global.openCity = global.enterCity = global.startCity = global.goToCity = function() {
    STIKS.goToCity();
  };

  function bindCityButtons() {
    document.querySelectorAll('button, a').forEach(el => {
      const txt = (el.textContent || '').trim();
      const oc = String(el.getAttribute('onclick') || '');
      if (txt === 'Город' || txt === '🏙️ Город' || txt.includes('Город (9') || oc.includes('City') || oc.includes('9x9') || oc.includes('9х9')) {
        el.removeAttribute('onclick');
        el.onclick = function(e) {
          if (e) e.preventDefault();
          STIKS.goToCity();
        };
      }
    });
  }

  const origEnsure = STIKS.ensureStaticLabels.bind(STIKS);
  STIKS.ensureStaticLabels = function() {
    origEnsure();
    bindCityButtons();
  };

  // Глобальный перехватчик клика в фазе capture на случай динамически перерисованных кнопок
  if (!global._stiksCityCaptureBound) {
    global._stiksCityCaptureBound = true;
    document.addEventListener('click', function(e) {
      const btn = e.target && e.target.closest ? e.target.closest('button, a') : null;
      if (!btn) return;
      const txt = (btn.textContent || '').trim();
      if (txt === 'Город' || txt === '🏙️ Город' || txt.includes('Город (9')) {
        e.preventDefault();
        e.stopPropagation();
        STIKS.goToCity();
      }
    }, true);
  }

  bindCityButtons();
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ H: ПРИНУДИТЕЛЬНОЕ ДОБАВЛЕНИЕ КНОПКИ «🏙️ ГОРОД» В ВЕРХНЮЮ ПАНЕЛЬ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const origEnsure = STIKS.ensureStaticLabels.bind(STIKS);
  STIKS.ensureStaticLabels = function() {
    origEnsure();

    const topBar = document.querySelector('.top-controls');
    if (topBar && !document.getElementById('btn-open-city')) {
      const cBtn = document.createElement('button');
      cBtn.id = 'btn-open-city';
      cBtn.type = 'button';
      cBtn.className = 'btn';
      cBtn.style.cssText = 'border-color:#4ade80;color:#86efac;font-weight:bold;';
      cBtn.innerHTML = '🏙️ Город';
      cBtn.onclick = () => STIKS.goToCity();
      const diaryBtn = document.getElementById('btn-open-diary');
      if (diaryBtn) topBar.insertBefore(cBtn, diaryBtn);
      else topBar.appendChild(cBtn);
    }

    document.querySelectorAll('button, a').forEach(el => {
      if (el.innerText && (el.innerText.includes('9x9') || el.innerText.includes('9х9'))) {
        el.innerText = el.innerText.replace(/9[xх]9/gi, '11x11');
      }
    });
  };

  STIKS.ensureStaticLabels();
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ I: ПОЛНЫЙ ПУЛ ЛУТА (РЮКЗАКИ, ЩИТЫ, ПРИПАСЫ, ВОДА, АЛКОГОЛЬ, МЕДИЦИНА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Расширяем распознавание слотов (рюкзаки, щиты, разгрузки)
  const origDetectSlot = STIKS.detectSlot.bind(STIKS);
  STIKS.detectSlot = function(it) {
    if (!it) return null;
    const name = String(it.n || it.name || '').toLowerCase();
    if (/рюкзак|ранец|баул|вещмешок|разгрузк/.test(name)) return 'bag';
    if (/щит/.test(name) && !/защит/.test(name)) return it.slot || 'side';
    return origDetectSlot(it);
  };

  // 2. Учёт бонуса защиты от щита в слоте side при старте боя
  if (global.STIKS_COMBAT_CORE && typeof global.STIKS_COMBAT_CORE.startFromHero === 'function') {
    const origStart = global.STIKS_COMBAT_CORE.startFromHero.bind(global.STIKS_COMBAT_CORE);
    global.STIKS_COMBAT_CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const st = origStart(hero, enemiesRaw, zId);
      const sideObj = hero && hero.slots && hero.slots.side;
      if (st && st.player && sideObj && (Number(sideObj.d || sideObj.def) > 0)) {
        st.player.armFlat += Number(sideObj.d || sideObj.def || 0);
      }
      return st;
    };
  }

  // 3. Встроенные таблицы лута (Снаряжение, Припасы, Оружие)
  const GEAR_LOOT_POOL = [
    { n: '🎒 Городской рюкзак (+10 кг)', cat: 'bag', slot: 'bag', rank: 1, bag: 10, w: 0.8 },
    { n: '🎒 Походный вещмешок (+12 кг)', cat: 'bag', slot: 'bag', rank: 1, bag: 12, w: 0.9 },
    { n: '🛡️ Самодельный щит из дорожного знака', cat: 'armor', slot: 'side', rank: 1, d: 4, w: 2.8 },
    { n: '🧥 Косуха рейдера', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 5, w: 3.5 },
    { n: '👕 Костюм «Горка-3»', cat: 'clothes', slot: 'clothes', rank: 1, d: 3, w: 1.8 },
    { n: '👢 Армейские берцы', cat: 'boots', slot: 'boots', rank: 1, d: 2, w: 1.2 },
    { n: '🎒 Тактический рюкзак (+18 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 18, w: 1.2 },
    { n: '🛡️ Полицейский щит «Витраж»', cat: 'armor', slot: 'side', rank: 2, d: 10, w: 4.5 },
    { n: '🛡️ Бронежилет 6Б23-1 (2 кл.)', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 15, w: 7.2 },
    { n: '🎒 Рейдовый баул Улья (+28 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 28, w: 1.6 },
    { n: '🛡️ Штурмовой бронещит «Вант-ВМ»', cat: 'armor', slot: 'side', rank: 3, d: 22, w: 8.5 },
    { n: '🛡️ Бронежилет 6Б43 (3 кл.)', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 30, w: 11.5 }
  ];

  const SUPPLY_LOOT_POOL = [
    { n: '💧 Бутылка чистой воды', cat: 'supply', slot: 'use', rank: 1, water: 25, w: 0.5 },
    { n: '💧 Армейская фляга с водой', cat: 'supply', slot: 'use', rank: 1, water: 35, stamina: 10, w: 0.6 },
    { n: '⚡ Энергетик «СТИКС-Драйв»', cat: 'supply', slot: 'use', rank: 1, water: 15, stamina: 30, w: 0.3 },
    { n: '🥫 Тушёнка говяжья', cat: 'supply', slot: 'use', rank: 1, food: 30, w: 0.4 },
    { n: '🍫 Шоколадный батончик', cat: 'supply', slot: 'use', rank: 1, food: 15, stamina: 15, w: 0.1 },
    { n: '🍱 Армейский сухпаёк ИРП', cat: 'supply', slot: 'use', rank: 2, food: 45, water: 20, stamina: 15, w: 1.1 },
    { n: '🍾 Чекушка водки (алкоголь)', cat: 'supply', slot: 'use', rank: 1, alcohol: true, spi: 3, w: 0.35 },
    { n: '🧪 Фляга медицинского спирта (алкоголь)', cat: 'supply', slot: 'use', rank: 2, alcohol: true, hp: 5, w: 0.3 },
    { n: '🥃 Бутылка виски (алкоголь)', cat: 'supply', slot: 'use', rank: 2, alcohol: true, stamina: 15, w: 0.7 },
    { n: '🩹 Бинт стерильный', cat: 'med', rank: 1, heal: 18, w: 0.1 },
    { n: '💊 Походная аптечка', cat: 'med', rank: 1, heal: 35, w: 0.4 },
    { n: '💉 Армейская аптечка АИ-2', cat: 'med', rank: 2, heal: 65, stamina: 20, w: 0.5 },
    { n: '🧬 Стимулятор регенерации', cat: 'med', rank: 3, heal: 120, stamina: 40, w: 0.2 }
  ];

  const WEAPON_LOOT_POOL = [
    { n: '🔪 Охотничий нож', cat: 'melee', slot: 'melee', rank: 1, a: 6, w: 0.5 },
    { n: '🪓 Пожарный топор', cat: 'melee', slot: 'melee', rank: 2, a: 14, w: 2.1 },
    { n: '🔫 Пистолет ПМ', cat: 'side', slot: 'side', rank: 1, a: 7, cal: '9mm', w: 0.8 },
    { n: '🔫 Обрез двустволки', cat: 'side', slot: 'side', rank: 1, a: 9, cal: '12g', w: 2.1 },
    { n: '🔫 Дробовик МР-153', cat: 'weapon', slot: 'main', rank: 2, a: 18, cal: '12g', w: 3.4 },
    { n: '🔫 Автомат АК-74', cat: 'weapon', slot: 'main', rank: 2, a: 20, cal: '545', w: 3.6 },
    { n: '🔫 Снайперская винтовка СВД', cat: 'weapon', slot: 'main', rank: 3, a: 36, cal: '762', w: 4.3 }
  ];

  const origGenClusterItem = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    if (cat === 'armor') {
      const dbGear = (global.STIKS_DB && global.STIKS_DB.CAL_POOL && Array.isArray(global.STIKS_DB.CAL_POOL.gear))
        ? global.STIKS_DB.CAL_POOL.gear : [];
      const merged = [...GEAR_LOOT_POOL, ...dbGear];
      const pick = merged[Math.floor(Math.random() * merged.length)];
      return Object.assign({}, pick, { q: 1 });
    }
    if (cat === 'supply') {
      const pick = SUPPLY_LOOT_POOL[Math.floor(Math.random() * SUPPLY_LOOT_POOL.length)];
      return Object.assign({}, pick, { q: 1 });
    }
    if (cat === 'weapon') {
      const dbWeap = (global.STIKS_DB && global.STIKS_DB.CAL_POOL && Array.isArray(global.STIKS_DB.CAL_POOL.weapon))
        ? global.STIKS_DB.CAL_POOL.weapon : [];
      if (!dbWeap.length) {
        const pick = WEAPON_LOOT_POOL[Math.floor(Math.random() * WEAPON_LOOT_POOL.length)];
        return Object.assign({}, pick, { q: 1 });
      }
    }
    return origGenClusterItem(cat, domCal);
  };

  // 4. Добавляем рюкзаки, щиты, воду, алкоголь и медицину в ассортимент Лавки
  const origEnsureStock = STIKS.ensureTraderStock.bind(STIKS);
  STIKS.ensureTraderStock = function(hr) {
    const stock = origEnsureStock(hr);
    if (!Array.isArray(stock)) return stock;

    if (!stock.some(x => x && (x.slot === 'bag' || /рюкзак|баул/.test(String(x.n || '').toLowerCase())))) {
      const bagPick = GEAR_LOOT_POOL.filter(x => x.slot === 'bag')[Math.floor(Math.random() * 3)];
      if (bagPick) stock.unshift(Object.assign({ q: 1 }, bagPick));
    }
    if (!stock.some(x => x && /щит/.test(String(x.n || '').toLowerCase()))) {
      const shieldPick = GEAR_LOOT_POOL.filter(x => /щит/.test(x.n))[Math.floor(Math.random() * 3)];
      if (shieldPick) stock.unshift(Object.assign({ q: 1 }, shieldPick));
    }
    if (!stock.some(x => x && Number(x.water) > 0)) {
      stock.push({ n: '💧 Армейская фляга с водой', cat: 'supply', slot: 'use', rank: 1, water: 35, stamina: 10, w: 0.6, q: 1 });
    }
    if (!stock.some(x => x && x.alcohol)) {
      stock.push({ n: '🍾 Чекушка водки (алкоголь)', cat: 'supply', slot: 'use', rank: 1, alcohol: true, spi: 3, w: 0.35, q: 1 });
    }
    return stock;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ J1: ОРИГИНАЛЬНЫЕ ПРАВИЛА БОЯ ИЗ BSIM v2.4 (УМЕНИЕ, ДАРЫ, ТАНК)
// ============================================================================
(function(global) {
  'use strict';
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  const AUD = global.BSIM_AUDIO;
  if (!UI || !CORE) return;

  // 1. Бонусное классовое умение (НЕ тратит ход — после него игрок делает Атаку 2d6)
  UI.actSkill = function() {
    const st = CORE.state;
    if (!st || st.busy || st.finished || st.player.skillUsed) return;
    const p = st.player, pool = this.getTargetsPool();
    if (!pool.length) return;

    p.skillUsed = true;
    if (p.heroRef && global.STIKS) {
      p.heroRef._skillSuccessUsed = p.heroRef.skillUnlocked = p.heroRef.skillRevealed = true;
      global.STIKS.syncHeroProfile(p.heroRef);
    }

    const trg = pool.at(0);
    const dmg = Math.max(1, Math.round((p.weap.dmg * 1.2 + (p.stats.spi || 10) * 0.8) * (p.buff || 1)));
    trg.hp = Math.max(0, trg.hp - dmg);
    if (trg.hp <= 0) trg.dead = true;

    const isStronger = trg.rank > p.rank;
    if (!trg.dead) {
      if (isStronger) trg.debuff = Math.max(trg.debuff || 0, 2);
      else trg.stun = Math.max(trg.stun || 0, 1);
    }

    CORE.grantCombatXp('spi', 1);
    if (AUD) AUD.playSfx('shout');
    if (global.STIKS) global.STIKS.speakPhrase(p.heroRef, p.phrase);
    this.showSkillBanner(p.ico, p.skill, p.phrase);
    const ccPop = trg.dead ? ' 💀' : (isStronger ? ' ⬇️ДЕБАФ' : ' 💫СТАН');
    this.popBack('u-' + trg.id, false, '-' + dmg + ccPop, true);
    const ccLog = trg.dead ? 'враг повержен!' : (isStronger ? 'устоял от стана → <b>Дебаф -25%</b>!' : 'оглушён!');
    this.log(`🗣️ <b>${p.name}</b>: «<b>${p.phrase}</b>» → <b>[${p.skill}]</b> (бонус, атака свободна!): <b>${trg.name}</b> (-${dmg}, ${ccLog})`);

    st.busy = false;
    this.renderStage();
    this.checkBattleEnd();
  };

  // 2. Оригинальная механика всех 16 Даров Улья из bsim v2.4 (бонус без траты атаки)
  UI.actLearned = async function(idx) {
    const st = CORE.state, S = global.STIKS;
    if (!st || st.busy || st.finished || !st.player.learned.at(idx)) return;
    const p = st.player, item = p.learned.at(idx), dar = S && S.DARS && S.DARS[item.darKey];
    if (!dar || item.usedRound) return;

    const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
    const title = br ? br.name : dar.name;

    if (item.maxCharges > 0 && item.charges <= 0) { this.log(`❌ Заряды Дара <b>[${title}]</b> исчерпаны!`); return; }
    const pct = CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
    const cost = Math.floor(p.maxMana * (pct / 100));
    if (p.mana < cost) { this.log(`❌ Не хватает маны на <b>[${title}]</b> (нужно ${cost}).`); return; }

    st.busy = true; st.activeId = 'u-player'; p.mana -= cost;
    if (p.heroRef) p.heroRef.mana = p.mana;
    item.usedRound = true;
    if (item.maxCharges > 0) item.charges--;
    CORE.grantCombatXp('spi', 1);
    this.renderStage();

    const alive = st.enemies.filter(e => !e.dead);
    const intMult = 1 + Math.floor((p.stats.int || 10) / 20) * 0.01;
    if (AUD) AUD.playSfx('dar');

    if (item.darKey === 'illusionist' && !item.branchId) {
      this.showSkillBanner('🃏', 'Иллюзионист: 36 Карт!', 'Колода веером по врагам!');
      const suits = ['♠️', '♥️', '♦️', '♣️'];
      const cardDmg = Math.max(2, Math.round((4 + (p.stats.int || 10) * 0.16 + item.lvl * 0.65) * intMult));
      for (let c = 0; c < 36; c++) {
        const cur = st.enemies.filter(e => !e.dead);
        if (!cur.length) break;
        const en = cur.at(Math.floor(Math.random() * cur.length));
        en.hp = Math.max(0, en.hp - cardDmg);
        if (en.hp <= 0) en.dead = true;
        if (c % 2 === 0 && AUD) AUD.playSfx('card');
        if (c % 4 === 0) this.popBack('u-' + en.id, false, suits[c % 4] + ' -' + cardDmg + (en.dead ? ' 💀' : ''));
        await this.wait(32);
      }
      this.log(`🃏 Дар <b>[Иллюзионист: 36 карт]</b> (-${cost} м., атака свободна!): веер карт накрыл врагов!`);
    } else if (item.darKey === 'sonic' && !item.branchId) {
      this.showSkillBanner('🔊', 'Соник: Акустический удар!', 'Ударная волна по врагам!');
      const ratio = (Math.max(1, Math.min(30, item.lvl)) - 1) / 29;
      const baseWave = Math.round((20 + (p.stats.spi || 10) * 0.9) * (1.5 + ratio * 1.5) * intMult);
      alive.forEach(en => {
        const diff = en.rank - p.rank;
        if (diff <= 1) {
          const stunR = diff < 0 ? 3 : (diff === 0 ? 2 : 1);
          const d = Math.max(2, Math.round(baseWave * 0.35));
          en.hp = Math.max(0, en.hp - d);
          if (en.hp <= 0) en.dead = true;
          if (!en.dead) en.stun = Math.max(en.stun || 0, stunR);
          this.popBack('u-' + en.id, false, '-' + d + (en.dead ? ' 💀' : ` 💫СТАН ${stunR}р`), true);
        } else {
          en.hp = Math.max(0, en.hp - baseWave);
          if (en.hp <= 0) en.dead = true;
          if (!en.dead) en.debuff = Math.max(en.debuff || 0, 2);
          this.popBack('u-' + en.id, false, '-' + baseWave + (en.dead ? ' 💀' : ' ⬇️ДЕБАФ'));
        }
      });
      this.log(`🔊 Дар <b>[Соник]</b> (-${cost} м., атака свободна!): акустическая волна накрыла врагов!`);
    } else {
      const isShield = (item.darKey === 'stone_skin' || (item.darKey === 'fire_master' && item.branchId === 'b1') || (item.darKey === 'ice_master' && item.branchId === 'b1'));
      if (isShield) {
        p.shieldHits = (p.shieldHits || 0) + 2;
        this.showSkillBanner('🛡️', title, 'Защитный барьер (+2 удара)!');
        this.popBack('u-player', true, '🛡 Щит +2 уд.');
        this.log(`🛡 Дар <b>[${title}]</b> (-${cost} м., атака свободна!): барьер поглотит 2 удара!`);
      } else {
        this.showSkillBanner('🧬', `${title} (Ур.${item.lvl})`, 'Активация Дара Улья!');
        const dmg = Math.round((55 + (p.stats.int || 10) * 1.1) * (1 + item.lvl * 0.08) * intMult);
        const hasControl = ['ice_master', 'mentalist', 'nymph', 'gigolo_gift', 'hive_child'].includes(item.darKey);
        alive.forEach(en => {
          en.hp = Math.max(0, en.hp - dmg);
          if (en.hp <= 0) en.dead = true;
          let tag = en.dead ? ' 💀' : '!';
          if (!en.dead && hasControl) {
            if (en.rank > p.rank) { en.debuff = Math.max(en.debuff || 0, 2); tag = ' ⬇️ДЕБАФ'; }
            else { en.stun = Math.max(en.stun || 0, 1); tag = ' 💫СТАН'; }
          }
          this.popBack('u-' + en.id, false, '-' + dmg + tag, true);
        });
        this.log(`🧬 Дар <b>[${title}]</b> (-${cost} м., атака свободна!): урон <b>-${dmg}</b> по врагам!`);
      }
    }

    st.activeId = ''; st.busy = false;
    this.renderStage();
    this.checkBattleEnd();
  };

  // 3. Ход врагов с барьером shieldHits и расчётом маны Танка
  UI.runEnemiesTurn = async function() {
    const st = CORE.state, p = st.player, S = global.STIKS;
    for (let i = 0; i < st.enemies.length; i++) {
      const en = st.enemies.at(i);
      if (en.dead) continue;
      st.activeId = 'u-' + en.id;
      this.renderStage();

      if (en.stun > 0) { en.stun--; this.popBack('u-' + en.id, false, '💫 Оглушён'); this.log(`💫 <b>${en.name}</b> оглушён.`); await this.wait(900); continue; }
      if (en.dist > 0) { en.dist--; this.popBack('u-' + en.id, false, en.dist === 0 ? '⚡ В УПОР!' : `🏃 Шаг (${en.dist}х)`); this.log(`🏃 <b>${en.name}</b> бежит вперёд (дист.: ${en.dist}).`); await this.wait(900); continue; }

      const deb = en.debuff > 0 ? 0.75 : 1;
      if (en.debuff > 0) en.debuff--;
      const raw = Math.max(1, Math.round(en.dmg * deb) - p.armFlat);

      if ((p.shieldHits || 0) > 0) {
        p.shieldHits--;
        if (AUD) AUD.playSfx('dar');
        this.popBack('u-player', true, '🛡 Барьер!');
        this.log(`🛡 Барьер Дара поглотил удар <b>${en.name}</b> (осталось: ${p.shieldHits}).`);
      } else {
        const tankItem = p.learned.find(x => (x.darKey === 'tank' || (x.darKey === 'gigantism' && x.branchId === 'b1')) && (x.maxCharges === 0 || x.charges > 0));
        let tankBlocked = false;
        if (tankItem && raw >= Math.ceil(p.maxHp * 0.1)) {
          const dar = S && S.DARS && S.DARS[tankItem.darKey];
          const br = (dar && tankItem.branchId) ? (dar.branches || []).find(b => b.id === tankItem.branchId) : null;
          const pct = CORE.calcMana(br ? br.mana1 : (dar ? dar.mana1 : 25), br ? br.mana30 : (dar ? dar.mana30 : 5), tankItem.lvl);
          const cost = Math.max(1, Math.floor(p.maxMana * (pct / 100)));
          if (p.mana >= cost) {
            p.mana -= cost; if (p.heroRef) p.heroRef.mana = p.mana;
            if (tankItem.maxCharges > 0) tankItem.charges--;
            tankBlocked = true;
            if (AUD) AUD.playSfx('dar');
            this.popBack('u-player', true, `🛡 ТАНК! (${tankItem.charges}/${tankItem.maxCharges})`);
            this.log(`🛡 Триггер <b>[Танк]</b> поглотил удар <b>${en.name}</b> за <b>${cost} маны</b>!`);
          }
        }
        if (!tankBlocked) {
          p.hp = Math.max(0, p.hp - raw);
          if (p.heroRef) p.heroRef.hp = p.hp;
          CORE.grantCombatXp('end', 1);
          if (AUD) AUD.playSfx(en.sfx || 'bite');
          this.popBack('u-player', true, '-' + raw);
          this.log(`${en.sound} <b>${en.name}</b> бьёт: <b>-${raw} ОЗ</b> (${p.hp}/${p.maxHp})`);
        }
      }
      this.renderStage();
      if (this.checkBattleEnd()) return;
      await this.wait(1000);
    }

    p.skillUsed = false;
    p.learned.forEach(item => { item.usedRound = false; });
    st.activeId = ''; st.busy = false; st.round++;
    this.renderStage();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ J2a: ОРИГИНАЛЬНЫЕ ТРЕКИ ИЗ BSIM v2.4 (ЧАСТЬ 1: 1–12)
// ============================================================================
(function(global) {
  'use strict';
  const AUD = global.BSIM_AUDIO;
  if (!AUD) return;

  AUD.TRACKS = [
    { name: 'Пас-дам-бас', ms: 195, notes: [{ f: 110.0, d: 0.16, t: 'triangle', v: 0.045 }, { f: 130.8, d: 0.16, t: 'triangle', v: 0.045 }, { f: 98.0, d: 0.24, t: 'triangle', v: 0.055 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 146.8, d: 0.13, t: 'triangle', v: 0.045 }, { f: 164.8, d: 0.13, t: 'triangle', v: 0.045 }, { f: 130.8, d: 0.22, t: 'triangle', v: 0.055 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 164.8, d: 0.10, t: 'triangle', v: 0.045 }, { f: 174.6, d: 0.10, t: 'triangle', v: 0.045 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.045 }, { f: 164.8, d: 0.11, t: 'triangle', v: 0.045 }, { f: 146.8, d: 0.11, t: 'triangle', v: 0.045 }, { f: 110.0, d: 0.24, t: 'triangle', v: 0.055 }, { f: 0, d: 0.12, t: 'sine', v: 0 }, { f: 329.6, d: 0.09, t: 'sine', v: 0.032 }, { f: 392.0, d: 0.09, t: 'sine', v: 0.032 }, { f: 440.0, d: 0.16, t: 'sine', v: 0.036 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 293.7, d: 0.09, t: 'sine', v: 0.032 }, { f: 349.2, d: 0.09, t: 'sine', v: 0.032 }, { f: 392.0, d: 0.18, t: 'sine', v: 0.036 }, { f: 0, d: 0.16, t: 'sine', v: 0 }] },
    { name: 'Пульс Улья', ms: 215, notes: [{ f: 82.4, d: 0.18, t: 'sawtooth', v: 0.030 }, { f: 82.4, d: 0.12, t: 'sawtooth', v: 0.025 }, { f: 98.0, d: 0.18, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.22, t: 'triangle', v: 0.045 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 82.4, d: 0.18, t: 'sawtooth', v: 0.030 }, { f: 123.5, d: 0.16, t: 'triangle', v: 0.040 }, { f: 116.5, d: 0.24, t: 'triangle', v: 0.048 }, { f: 0, d: 0.12, t: 'sine', v: 0 }, { f: 220.0, d: 0.12, t: 'sine', v: 0.030 }, { f: 246.9, d: 0.12, t: 'sine', v: 0.030 }, { f: 261.6, d: 0.20, t: 'sine', v: 0.034 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Боевой ритм', ms: 175, notes: [{ f: 130.8, d: 0.14, t: 'triangle', v: 0.048 }, { f: 130.8, d: 0.10, t: 'triangle', v: 0.040 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.050 }, { f: 174.6, d: 0.14, t: 'triangle', v: 0.045 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.045 }, { f: 146.8, d: 0.20, t: 'triangle', v: 0.050 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 261.6, d: 0.11, t: 'sine', v: 0.035 }, { f: 329.6, d: 0.11, t: 'sine', v: 0.035 }, { f: 392.0, d: 0.22, t: 'sine', v: 0.038 }, { f: 0, d: 0.12, t: 'sine', v: 0 }] },
    { name: 'Carry On Wayward Son (Supernatural)', ms: 185, notes: [{ f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.20, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.18, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 130.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.24, t: 'triangle', v: 0.052 }, { f: 164.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 110.0, d: 0.28, t: 'triangle', v: 0.054 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Highway to Hell (Supernatural)', ms: 180, notes: [{ f: 110.0, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.20, t: 'sawtooth', v: 0.036 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 92.5, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 92.5, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 98.0, d: 0.20, t: 'sawtooth', v: 0.036 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 92.5, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 98.0, d: 0.14, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.24, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.14, t: 'sine', v: 0 }, { f: 146.8, d: 0.16, t: 'triangle', v: 0.046 }, { f: 130.8, d: 0.16, t: 'triangle', v: 0.046 }, { f: 110.0, d: 0.26, t: 'triangle', v: 0.050 }, { f: 0, d: 0.16, t: 'sine', v: 0 }] },
    { name: 'Back in Black (Supernatural)', ms: 165, notes: [{ f: 164.8, d: 0.22, t: 'sawtooth', v: 0.034 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 146.8, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 146.8, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 146.8, d: 0.20, t: 'sawtooth', v: 0.035 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 110.0, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.12, t: 'sawtooth', v: 0.032 }, { f: 110.0, d: 0.20, t: 'sawtooth', v: 0.035 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 196.0, d: 0.11, t: 'triangle', v: 0.044 }, { f: 164.8, d: 0.11, t: 'triangle', v: 0.044 }, { f: 146.8, d: 0.11, t: 'triangle', v: 0.044 }, { f: 123.5, d: 0.20, t: 'triangle', v: 0.046 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Eye of the Tiger (Supernatural)', ms: 170, notes: [{ f: 130.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.12, t: 'sine', v: 0 }, { f: 130.8, d: 0.11, t: 'triangle', v: 0.046 }, { f: 116.5, d: 0.11, t: 'triangle', v: 0.046 }, { f: 130.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.12, t: 'sine', v: 0 }, { f: 130.8, d: 0.11, t: 'triangle', v: 0.046 }, { f: 116.5, d: 0.11, t: 'triangle', v: 0.046 }, { f: 130.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 130.8, d: 0.11, t: 'triangle', v: 0.046 }, { f: 116.5, d: 0.11, t: 'triangle', v: 0.046 }, { f: 103.8, d: 0.30, t: 'triangle', v: 0.054 }, { f: 0, d: 0.16, t: 'sine', v: 0 }] },
    { name: 'Heat of the Moment (Supernatural)', ms: 185, notes: [{ f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.15, t: 'triangle', v: 0.046 }, { f: 277.2, d: 0.20, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.20, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 185.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Bad Moon Rising (Supernatural)', ms: 165, notes: [{ f: 146.8, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 146.8, d: 0.22, t: 'triangle', v: 0.050 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 110.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 138.6, d: 0.15, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.22, t: 'triangle', v: 0.050 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Калинка-Малинка', ms: 155, notes: [{ f: 246.9, d: 0.22, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 185.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 185.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 196.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 185.0, d: 0.12, t: 'triangle', v: 0.044 }, { f: 164.8, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 329.6, d: 0.10, t: 'sine', v: 0.038 }, { f: 293.7, d: 0.10, t: 'sine', v: 0.038 }, { f: 246.9, d: 0.10, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.10, t: 'sine', v: 0.038 }, { f: 293.7, d: 0.18, t: 'sine', v: 0.040 }, { f: 0, d: 0.12, t: 'sine', v: 0 }] },
    { name: 'К Элизе (Бетховен)', ms: 165, notes: [{ f: 329.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 311.1, d: 0.14, t: 'sine', v: 0.040 }, { f: 329.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 311.1, d: 0.14, t: 'sine', v: 0.040 }, { f: 329.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 246.9, d: 0.14, t: 'sine', v: 0.040 }, { f: 293.7, d: 0.14, t: 'sine', v: 0.040 }, { f: 261.6, d: 0.14, t: 'sine', v: 0.040 }, { f: 220.0, d: 0.26, t: 'triangle', v: 0.048 }, { f: 0, d: 0.10, t: 'sine', v: 0 }, { f: 130.8, d: 0.14, t: 'triangle', v: 0.044 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.14, t: 'triangle', v: 0.044 }, { f: 246.9, d: 0.26, t: 'triangle', v: 0.048 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Турецкий марш (Моцарт)', ms: 135, notes: [{ f: 246.9, d: 0.11, t: 'sine', v: 0.038 }, { f: 220.0, d: 0.11, t: 'sine', v: 0.038 }, { f: 207.6, d: 0.11, t: 'sine', v: 0.038 }, { f: 220.0, d: 0.11, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.22, t: 'sine', v: 0.042 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 293.7, d: 0.11, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.11, t: 'sine', v: 0.038 }, { f: 246.9, d: 0.11, t: 'sine', v: 0.038 }, { f: 261.6, d: 0.11, t: 'sine', v: 0.038 }, { f: 329.6, d: 0.22, t: 'sine', v: 0.042 }, { f: 0, d: 0.12, t: 'sine', v: 0 }] }
  ];
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ J2b: ОРИГИНАЛЬНЫЕ ТРЕКИ ИЗ BSIM v2.4 (ЧАСТЬ 2: 13–23) И КНОПКА ⏭ ТРЕК
// ============================================================================
(function(global) {
  'use strict';
  const AUD = global.BSIM_AUDIO;
  const UI = global.BSIM_UI;
  if (!AUD) return;

  AUD.TRACKS.push(
    { name: 'В пещере горного короля (Григ)', ms: 160, notes: [{ f: 146.8, d: 0.14, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.046 }, { f: 174.6, d: 0.14, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.14, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.14, t: 'triangle', v: 0.050 }, { f: 174.6, d: 0.14, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 207.6, d: 0.14, t: 'triangle', v: 0.046 }, { f: 164.8, d: 0.14, t: 'triangle', v: 0.046 }, { f: 207.6, d: 0.24, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Полёт валькирий (Вагнер)', ms: 165, notes: [{ f: 146.8, d: 0.15, t: 'sawtooth', v: 0.032 }, { f: 196.0, d: 0.11, t: 'sawtooth', v: 0.032 }, { f: 146.8, d: 0.11, t: 'sawtooth', v: 0.032 }, { f: 196.0, d: 0.15, t: 'sawtooth', v: 0.035 }, { f: 246.9, d: 0.26, t: 'triangle', v: 0.050 }, { f: 196.0, d: 0.24, t: 'triangle', v: 0.048 }, { f: 246.9, d: 0.15, t: 'sawtooth', v: 0.035 }, { f: 293.7, d: 0.28, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Smoke on the Water (Deep Purple)', ms: 215, notes: [{ f: 146.8, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 174.6, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.28, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.08, t: 'sine', v: 0 }, { f: 146.8, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 174.6, d: 0.20, t: 'sawtooth', v: 0.034 }, { f: 207.6, d: 0.15, t: 'sawtooth', v: 0.036 }, { f: 196.0, d: 0.28, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Seven Nation Army (White Stripes)', ms: 210, notes: [{ f: 164.8, d: 0.26, t: 'triangle', v: 0.054 }, { f: 164.8, d: 0.13, t: 'triangle', v: 0.048 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.18, t: 'triangle', v: 0.050 }, { f: 146.8, d: 0.18, t: 'triangle', v: 0.050 }, { f: 130.8, d: 0.28, t: 'triangle', v: 0.054 }, { f: 123.5, d: 0.28, t: 'triangle', v: 0.054 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Группа крови (Кино)', ms: 205, notes: [{ f: 220.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.15, t: 'triangle', v: 0.046 }, { f: 261.6, d: 0.24, t: 'triangle', v: 0.050 }, { f: 246.9, d: 0.17, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.17, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.24, t: 'triangle', v: 0.050 }, { f: 164.8, d: 0.26, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Звезда по имени Солнце (Кино)', ms: 215, notes: [{ f: 220.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 261.6, d: 0.18, t: 'triangle', v: 0.048 }, { f: 246.9, d: 0.18, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.24, t: 'triangle', v: 0.050 }, { f: 196.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.20, t: 'triangle', v: 0.048 }, { f: 164.8, d: 0.28, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Пачка сигарет (Кино)', ms: 195, notes: [{ f: 164.8, d: 0.18, t: 'triangle', v: 0.046 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.046 }, { f: 220.0, d: 0.22, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.15, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.18, t: 'triangle', v: 0.048 }, { f: 220.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 196.0, d: 0.18, t: 'triangle', v: 0.048 }, { f: 164.8, d: 0.26, t: 'triangle', v: 0.050 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Комбат (Любэ)', ms: 185, notes: [{ f: 220.0, d: 0.15, t: 'triangle', v: 0.048 }, { f: 261.6, d: 0.15, t: 'triangle', v: 0.048 }, { f: 329.6, d: 0.22, t: 'triangle', v: 0.052 }, { f: 329.6, d: 0.15, t: 'triangle', v: 0.048 }, { f: 293.7, d: 0.17, t: 'triangle', v: 0.048 }, { f: 261.6, d: 0.17, t: 'triangle', v: 0.048 }, { f: 246.9, d: 0.24, t: 'triangle', v: 0.050 }, { f: 220.0, d: 0.26, t: 'triangle', v: 0.052 }, { f: 0, d: 0.14, t: 'sine', v: 0 }] },
    { name: 'Конь (Любэ)', ms: 260, notes: [{ f: 164.8, d: 0.26, t: 'sine', v: 0.044 }, { f: 220.0, d: 0.24, t: 'sine', v: 0.044 }, { f: 246.9, d: 0.24, t: 'sine', v: 0.044 }, { f: 261.6, d: 0.30, t: 'sine', v: 0.048 }, { f: 246.9, d: 0.24, t: 'sine', v: 0.044 }, { f: 220.0, d: 0.24, t: 'sine', v: 0.044 }, { f: 196.0, d: 0.26, t: 'sine', v: 0.044 }, { f: 220.0, d: 0.32, t: 'sine', v: 0.048 }, { f: 0, d: 0.18, t: 'sine', v: 0 }] },
    { name: 'Имперский марш (Star Wars)', ms: 230, notes: [{ f: 196.0, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.034 }, { f: 155.6, d: 0.18, t: 'sawtooth', v: 0.034 }, { f: 233.1, d: 0.10, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.24, t: 'sawtooth', v: 0.036 }, { f: 155.6, d: 0.18, t: 'sawtooth', v: 0.034 }, { f: 233.1, d: 0.10, t: 'sawtooth', v: 0.034 }, { f: 196.0, d: 0.32, t: 'sawtooth', v: 0.038 }, { f: 0, d: 0.16, t: 'sine', v: 0 }] },
    { name: 'Коробейники (Тетрис)', ms: 165, notes: [{ f: 329.6, d: 0.18, t: 'triangle', v: 0.046 }, { f: 246.9, d: 0.11, t: 'triangle', v: 0.044 }, { f: 261.6, d: 0.11, t: 'triangle', v: 0.044 }, { f: 293.7, d: 0.18, t: 'triangle', v: 0.046 }, { f: 261.6, d: 0.11, t: 'triangle', v: 0.044 }, { f: 246.9, d: 0.11, t: 'triangle', v: 0.044 }, { f: 220.0, d: 0.22, t: 'triangle', v: 0.050 }, { f: 0, d: 0.12, t: 'sine', v: 0 }] }
  );

  AUD.nextTrack = function() {
    this.trackIdx = (this.trackIdx + 1) % this.TRACKS.length;
    this.stepIdx = 0;
    if (this.bgmOn) this.startLoop();
    const tr = this.TRACKS[this.trackIdx];
    const btn = document.getElementById('btn-bsim-bgm');
    if (btn) btn.textContent = `🎵 ${this.trackIdx + 1}/${this.TRACKS.length}: ${this.bgmOn ? 'ВКЛ' : 'ВЫКЛ'}`;
    if (UI && typeof UI.log === 'function' && tr) UI.log(`🎶 Трек ${this.trackIdx + 1}/${this.TRACKS.length}: <b>${tr.name}</b>`);
  };

  if (UI && typeof UI.renderStage === 'function') {
    const origRenderStage = UI.renderStage.bind(UI);
    UI.renderStage = function() {
      origRenderStage();
      const btn = document.getElementById('btn-bsim-bgm');
      if (btn && btn.parentNode) {
        btn.textContent = `🎵 ${AUD.trackIdx + 1}/${AUD.TRACKS.length}: ${AUD.bgmOn ? 'ВКЛ' : 'ВЫКЛ'}`;
        if (!document.getElementById('btn-bsim-next-trk')) {
          const nxt = document.createElement('button');
          nxt.id = 'btn-bsim-next-trk';
          nxt.type = 'button';
          nxt.className = 'btn';
          nxt.style.cssText = 'width:auto !important;padding:2px 6px;font-size:10px;border-color:#eab308;color:#fde047;';
          nxt.textContent = '⏭ Трек';
          nxt.onclick = function() { AUD.nextTrack(); };
          btn.parentNode.insertBefore(nxt, btn.nextSibling);
        }
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ K: СТРОГИЙ ЗАПРЕТ СНАРЯЖЕНИЯ ЗАРАЖЁННЫХ (СНЯТИЕ ТОЛЬКО ДАРАМИ ИЛИ КВАЗОМ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const RESTRICTED_SLOTS = ['main', 'side', 'melee', 'armor', 'clothes', 'boots', 'bag', 'mag', 'mod', 'meleeMod'];

  function isRestrictedInfected(hero) {
    if (!hero) return false;
    const isInf = Boolean(hero.isInfected || hero.asInfected || hero.arch === 'infected');
    if (!isInf) return false;
    if (hero.isKvaz) return false;
    return true;
  }

  // 1. Запрет снимается ТОЛЬКО Дарами Улья (уровень запрет не снимает!)
  STIKS.canInfectedEquipItem = function(hero, item) {
    if (!hero || !item) return false;
    if (!isRestrictedInfected(hero)) return true;

    const sl = this.detectSlot ? this.detectSlot(item) : (item.slot || null);
    if (!sl || sl.startsWith('consumable_')) return true;

    const g = hero.gifts || {};
    const name = String(item.n || item.name || '').toLowerCase();
    const isShield = /щит/.test(name);

    if (sl === 'melee' && g.vaishnavism) return true;
    if ((sl === 'main' || sl === 'side' || sl === 'mag') && !isShield && g.vaishnavism && Number(g.vaishnavism.lvl || 1) >= 15) return true;
    if ((sl === 'armor' || isShield) && g.gigantism) return true;
    if ((sl === 'clothes' || sl === 'boots') && g.hive_child) return true;

    return false;
  };

  // 2. Блокировка кнопки «Надеть» у заражённого без нужного Дара
  const origEquipFromInv = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (p && it) {
      const sl = this.detectSlot(it);
      if (sl && RESTRICTED_SLOTS.includes(sl) && !this.canInfectedEquipItem(p, it)) {
        this.log('☣️ Заражённый не может использовать снаряжение людей без соответствующего Дара Улья!');
        return;
      }
    }
    origEquipFromInv(idx);
  };

  // 3. Авто-снятие запрещённых вещей при пересчёте статов и перед боем
  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    if (p && p.slots && isRestrictedInfected(p)) {
      RESTRICTED_SLOTS.forEach(sk => {
        const eq = p.slots[sk];
        if (eq && !this.canInfectedEquipItem(p, eq)) {
          p.slots[sk] = null;
          p.inv = Array.isArray(p.inv) ? p.inv : [];
          p.inv.push(eq);
        }
      });
    }
    origNormalize(p);
  };

  if (global.STIKS_COMBAT_CORE && typeof global.STIKS_COMBAT_CORE.startFromHero === 'function') {
    const origStart = global.STIKS_COMBAT_CORE.startFromHero.bind(global.STIKS_COMBAT_CORE);
    global.STIKS_COMBAT_CORE.startFromHero = function(hero, enemiesRaw, zId) {
      if (hero) STIKS.normalizePlayerStats(hero);
      return origStart(hero, enemiesRaw, zId);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ФИНАЛЬНЫЙ ПАТЧ 3-В-1: БОЙ + 23 ТРЕКА, ЖИВЧИК (КНИГА/ВЗВОД/ВЫХОД) И ЗАПРЕТ ШМОТА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  const AUD = global.BSIM_AUDIO;

  // --- 1. ЗАРАЖЁННЫЙ: СНЯТИЕ ШМОТА ИЗ СТАРЫХ СЕЙВОВ И ЗАПРЕТ НАДЕВАНИЯ ---
  const ALL_EQUIP_SLOTS = ['main', 'side', 'melee', 'armor', 'clothes', 'boots', 'bag', 'mag', 'mod', 'meleeMod', 'talisman'];

  function isInfectedBlocked(hero) {
    if (!hero || hero.isKvaz) return false;
    return Boolean(hero.isInfected || hero.asInfected || hero.arch === 'infected');
  }

  function stripForbiddenGear(hero) {
    if (!hero || !hero.slots || !isInfectedBlocked(hero)) return false;
    let stripped = false;
    ALL_EQUIP_SLOTS.forEach(sk => {
      const eq = hero.slots[sk];
      if (eq && !STIKS.canInfectedEquipItem(hero, eq)) {
        hero.slots[sk] = null;
        hero.inv = Array.isArray(hero.inv) ? hero.inv : [];
        hero.inv.push(eq);
        stripped = true;
      }
    });
    if (stripped && typeof STIKS.stackInventory === 'function') {
      hero.inv = STIKS.stackInventory(hero.inv);
    }
    return stripped;
  }

  if (STIKS) {
    // Раздеваем всех заражённых в базе, отряде и рейде
    let anyStripped = false;
    if (STIKS.db && STIKS.db.families) {
      Object.keys(STIKS.db.families).forEach(f => (STIKS.db.families[f] || []).forEach(h => { if (stripForbiddenGear(h)) anyStripped = true; }));
    }
    if (Array.isArray(STIKS.squad)) STIKS.squad.forEach(h => { if (stripForbiddenGear(h)) anyStripped = true; });
    if (STIKS.db && STIKS.db.session && Array.isArray(STIKS.db.session.players)) {
      STIKS.db.session.players.forEach(h => { if (stripForbiddenGear(h)) anyStripped = true; });
    }
    if (anyStripped && typeof STIKS.saveDB === 'function') STIKS.saveDB();

    const origEquip = STIKS.equipFromInv.bind(STIKS);
    STIKS.equipFromInv = function(idx) {
      const s = this.db && this.db.session;
      const p = s && s.players && s.players[s.activeIdx];
      const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
      if (p && it && isInfectedBlocked(p)) {
        stripForbiddenGear(p);
        const sl = this.detectSlot(it);
        const isConsumable = sl && sl.startsWith('consumable_');
        const isSupplyUse = (it.cat === 'supply' || it.cat === 'med' || it.slot === 'use' || it.pearl || it.isPeas || it.isZhivchik || it.isWeb || it.isGuide);
        if (!isConsumable && !isSupplyUse && !this.canInfectedEquipItem(p, it)) {
          this.log('☣️ Запрет Улья: заражённый не может надеть это снаряжение без нужного Дара!');
          if (this.renderGame) this.renderGame();
          return;
        }
      }
      origEquip(idx);
      if (p && isInfectedBlocked(p) && stripForbiddenGear(p)) {
        this.saveDB();
        if (this.renderGame) this.renderGame();
      }
    };

    const origRenderEquip = STIKS.renderEquipModal.bind(STIKS);
    STIKS.renderEquipModal = function(p) {
      if (p && isInfectedBlocked(p)) stripForbiddenGear(p);
      let html = origRenderEquip(p);
      if (!p || !isInfectedBlocked(p) || !Array.isArray(p.inv)) return html;
      p.inv.forEach((it, idx) => {
        const sl = this.detectSlot(it);
        const isConsumable = sl && sl.startsWith('consumable_');
        const isSupplyUse = (it.cat === 'supply' || it.cat === 'med' || it.slot === 'use' || it.pearl || it.isPeas || it.isZhivchik || it.isWeb || it.isGuide);
        if (!isConsumable && !isSupplyUse && !this.canInfectedEquipItem(p, it)) {
          html = html.replace(
            `onclick="STIKS.equipFromInv(${idx})">Надеть</button>`,
            `disabled style="width:auto !important;padding:3px 6px;font-size:9px;opacity:0.5;color:#ff8a8a;">🔒 Запрет</button>`
          );
        }
      });
      return html;
    };

    // --- 2. ЖИВЧИК И СПОРАНЫ: ОТКРЫВАЮТСЯ ТОЛЬКО ЧЕРЕЗ КНИГУ, ВЫХОД С ЛОКАЦИИ ИЛИ ВЗВОД ---
    const origIsSporeUnlocked = STIKS.isRealSporeUnlocked.bind(STIKS);
    STIKS.isRealSporeUnlocked = function(p) {
      if (!p) return false;
      if (origIsSporeUnlocked(p)) return true;

      // 1) Выход с локации (после завершения хотя бы 1 миссии знания передаются на базе)
      if ((Number(p.missionsDone) || 0) > 0) {
        p._manualBookRead = p.knowsSpores = p.sporeKnown = p.knowsRecipe = true;
        return true;
      }

      // 2) Взвод: если в текущем отряде есть живой боец, который уже знает рецепт
      const s = this.db && this.db.session;
      if (s && Array.isArray(s.players) && s.players.length > 1) {
        const mentor = s.players.find(pl => pl && pl.uid !== p.uid && !pl.dead && !pl.asInfected && !pl.isInfected && origIsSporeUnlocked(pl));
        if (mentor) {
          p._manualBookRead = p.knowsSpores = p.sporeKnown = p.knowsRecipe = true;
          return true;
        }
      }
      return false;
    };

    // При выходе с локации явно фиксируем открытие споранов и рецепта Живчика
    const origStepPlayer = STIKS.stepPlayer.bind(STIKS);
    STIKS.stepPlayer = function(dx, dy) {
      const s = this.db && this.db.session;
      const p = s && s.players && s.players[s.activeIdx];
      const willExit = p && (p.x + dx < 0 || p.x + dx > 59 || p.y + dy < 0 || p.y + dy > 59);
      if (willExit && p && !p.asInfected && !p.isInfected && !origIsSporeUnlocked(p)) {
        p._manualBookRead = p.knowsSpores = p.sporeKnown = p.knowsRecipe = true;
        this.log(`📖 После выхода с локации ${p.name} освоил сбор споранов и рецепт «Живчика»!`);
      }
      origStepPlayer(dx, dy);
    };
  }

  // --- 3. БОЙ БЕЗ ЗАВИСАНИЙ + КНОПКА СМЕНЫ ТРЕКА (23 ПЕСНИ) ---
  if (UI && CORE) {
    const origActAttack = UI.actAttack.bind(UI);
    UI.actAttack = async function() {
      try {
        await origActAttack();
      } catch (e) {
        if (CORE.state) { CORE.state.busy = false; CORE.state.activeId = ''; }
      } finally {
        if (CORE.state && !CORE.state.finished) {
          CORE.state.busy = false;
          this.renderStage();
        }
      }
    };

    const origRenderStage = UI.renderStage.bind(UI);
    UI.renderStage = function() {
      origRenderStage();
      const st = CORE.state;
      const btn = document.getElementById('btn-bsim-bgm');
      if (btn && AUD) {
        btn.textContent = `🎵 ${AUD.trackIdx + 1}/${AUD.TRACKS.length}: ${AUD.bgmOn ? 'ВКЛ' : 'ВЫКЛ'}`;
        if (btn.parentNode && !document.getElementById('btn-bsim-next-trk')) {
          const nxt = document.createElement('button');
          nxt.id = 'btn-bsim-next-trk';
          nxt.type = 'button';
          nxt.className = 'btn';
          nxt.style.cssText = 'width:auto !important;padding:2px 6px;font-size:10px;border-color:#eab308;color:#fde047;';
          nxt.textContent = '⏭ Трек';
          nxt.onclick = function() { AUD.nextTrack(); };
          btn.parentNode.insertBefore(nxt, btn.nextSibling);
        }
      }
      const feed = document.getElementById('sim-feed');
      if (st && !st.finished && st.busy && feed && feed.parentNode && !document.getElementById('btn-bsim-unstick')) {
        const uBtn = document.createElement('button');
        uBtn.id = 'btn-bsim-unstick';
        uBtn.className = 'btn';
        uBtn.style.cssText = 'width:100%;margin-bottom:5px;border-color:#f59e0b;color:#fde047;font-size:10px;';
        uBtn.textContent = '🔄 Продолжить ход (если анимация замерла)';
        uBtn.onclick = function() { st.busy = false; st.activeId = ''; UI.renderStage(); };
        feed.parentNode.insertBefore(uBtn, feed);
      }
    };
  }

  if (AUD) {
    AUD.toggleBgm = function() {
      this.bgmOn = !this.bgmOn;
      const btn = document.getElementById('btn-bsim-bgm');
      if (btn) btn.textContent = `🎵 ${this.trackIdx + 1}/${this.TRACKS.length}: ${this.bgmOn ? 'ВКЛ' : 'ВЫКЛ'}`;
      if (this.bgmOn) {
        this.ensureCtx();
        this.stepIdx = 0;
        this.startLoop();
        const tr = this.TRACKS[this.trackIdx];
        if (UI && typeof UI.log === 'function' && tr) UI.log(`🎶 Играет (${this.trackIdx + 1}/${this.TRACKS.length}): <b>${tr.name}</b>`);
      } else if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ЧИСТЫЙ МОСТ ВЫЗОВА ОРИГИНАЛЬНОГО СИМУЛЯТОРА BSIM v2.4 (БЕЗ ИЗМЕНЕНИЯ ЕГО ЛОГИКИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS || !CORE || !UI) return;

  // Передаём входные параметры в оригинальный симулятор и возвращаем итог в рейд
  STIKS.renderCombat = function() {
    this.ensureStaticLabels();
    if (UI && typeof UI.renderStage === 'function') {
      UI.renderStage();
    }
  };

  // Гарантируем, что кнопка «Продолжить ▶» после победы/поражения всегда закрывает бой и возвращает на карту
  const origClose = STIKS.closeCombatModal.bind(STIKS);
  STIKS.closeCombatModal = function() {
    const st = CORE.state;
    if (st && st.player && st.player.heroRef) {
      const h = st.player.heroRef;
      h.hp = Math.max(0, Number(st.player.hp) || 0);
      h.mana = Math.max(0, Number(st.player.mana) || 0);
      this.syncHeroProfile(h);
    }
    origClose();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПОЛНАЯ ИНТЕГРАЦИЯ ОРИГИНАЛЬНОГО BSIM v2.4 — ЧАСТЬ 1 (СТИЛИ И КАРКАС ОКНА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS._injectBsim24Styles = function() {
    if (document.getElementById('stiks-bsim24-style')) return;
    const st = document.createElement('style');
    st.id = 'stiks-bsim24-style';
    st.textContent = '#stiks-bsim24-wrap{background:#0b0d0c;color:#d6e5db;font-family:monospace;font-size:12px;}' +
      '#stiks-bsim24-wrap .box{background:#111613;border:1px solid #6e2626;border-radius:6px;padding:8px;margin-bottom:8px;}' +
      '#stiks-bsim24-wrap .hdr{display:flex;justify-content:space-between;align-items:center;gap:6px;}' +
      '#stiks-bsim24-wrap .btn-ok{background:#153322;border-color:#2e7d4f;color:#b6f5cf;font-weight:bold;}' +
      '#stiks-bsim24-wrap .btn-dar{background:#221633;border-color:#6b3fa0;color:#e2caff;font-weight:bold;text-align:left;}' +
      '#stiks-bsim24-wrap .btn-sm{padding:3px 6px;font-size:10px;width:auto !important;}' +
      '#stiks-bsim24-wrap #combat-stage{position:relative;width:100%;height:240px;border:1px solid #8f2d2d;border-radius:6px;overflow:hidden;background:#090b0a;margin-bottom:8px;}' +
      '#stiks-bsim24-wrap .dist-pill{position:absolute;top:5px;left:50%;transform:translateX(-50%);z-index:4;background:rgba(10,12,11,0.9);border:1px solid #6e2626;color:#e6c86e;padding:2px 8px;border-radius:10px;font-size:10px;white-space:nowrap;}' +
      '#stiks-bsim24-wrap .col-fighters{position:absolute;top:26px;bottom:6px;z-index:2;display:flex;flex-direction:column;justify-content:center;gap:4px;pointer-events:none;}' +
      '#stiks-bsim24-wrap .enemy-lane{position:relative;height:31px;width:100%;}' +
      '#stiks-bsim24-wrap .enemy-lane .mini-unit{position:absolute;transition:right 0.55s ease,transform 0.25s ease;}' +
      '#stiks-bsim24-wrap .mini-unit{position:relative;display:flex;align-items:center;gap:4px;background:rgba(10,13,12,0.88);border:1px solid #5c2828;border-radius:4px;padding:2px 4px;}' +
      '#stiks-bsim24-wrap .mini-unit.ally{border-color:#2e7d4f;}' +
      '#stiks-bsim24-wrap .mini-unit.enemy{flex-direction:row-reverse;}' +
      '#stiks-bsim24-wrap .mini-unit.dead{opacity:0.32;filter:grayscale(1);}' +
      '#stiks-bsim24-wrap .mini-unit.active-turn{transform:scale(1.08);box-shadow:0 0 8px #ff9e9e;border-color:#ff9e9e;z-index:4;}' +
      '#stiks-bsim24-wrap .stun-tag{position:absolute;top:-9px;left:50%;transform:translateX(-50%);background:#3b2f08;border:1px solid #facc15;color:#ffe66d;font-size:8px;padding:0 4px;border-radius:3px;}' +
      '#stiks-bsim24-wrap .debuff-tag{position:absolute;top:-9px;left:50%;transform:translateX(-50%);background:#0c2a3d;border:1px solid #38bdf8;color:#bae6fd;font-size:8px;padding:0 4px;border-radius:3px;}' +
      '#stiks-bsim24-wrap .mini-pic{width:22px;height:25px;border-radius:3px;overflow:hidden;background:#140e0e;}' +
      '#stiks-bsim24-wrap .mini-pic img{width:100%;height:100%;object-fit:cover;}' +
      '#stiks-bsim24-wrap .mini-lbl{font-size:9px;color:#eef7f1;max-width:74px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      '#stiks-bsim24-wrap .mini-bar{width:56px;height:3px;background:#241212;border-radius:2px;overflow:hidden;margin-top:2px;}' +
      '#stiks-bsim24-wrap .mini-fill{height:100%;background:#e53935;}.mini-fill.ally{background:#4caf50;}' +
      '#stiks-bsim24-wrap .float-layer{position:absolute;inset:0;z-index:5;pointer-events:none;}' +
      '#stiks-bsim24-wrap .float-pop{position:absolute;font-weight:bold;font-size:10px;padding:1px 4px;border-radius:3px;background:rgba(0,0,0,0.75);color:#fff;}' +
      '#stiks-bsim24-wrap .skill-banner{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:78%;background:rgba(18,12,28,0.94);border:2px solid #a855f7;border-radius:8px;padding:10px;text-align:center;z-index:8;}' +
      '#stiks-bsim24-wrap .stat-strip{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#140e0e;border:1px solid #4a1c1c;padding:5px;border-radius:4px;margin-bottom:6px;font-size:10px;}' +
      '#stiks-bsim24-wrap .xp-strip{background:#101614;border:1px solid #2e523f;color:#9be6b8;padding:4px 6px;border-radius:4px;margin-bottom:8px;font-size:10px;}' +
      '#stiks-bsim24-wrap .abilities-grid{display:flex;flex-direction:column;gap:5px;margin-bottom:8px;}' +
      '#stiks-bsim24-wrap .feed{background:#080908;border:1px solid #3d1c1c;border-radius:4px;padding:6px;height:145px;overflow-y:auto;font-size:11px;}';
    document.head.appendChild(st);
  };

  STIKS._ensureBsim24Shell = function(vp) {
    if (document.getElementById('stiks-bsim24-wrap')) return;
    const AUD = global.BSIM_AUDIO;
    const tot = (AUD && AUD.TRACKS) ? AUD.TRACKS.length : 23;
    const cur = AUD ? (AUD.trackIdx + 1) : 1;
    const onTxt = (AUD && AUD.bgmOn) ? 'ВКЛ' : 'ВЫКЛ';
    vp.innerHTML = `<div id="stiks-bsim24-wrap"><div class="box" style="padding:6px 8px;"><div class="hdr"><b style="color:#ff9e9e;">⚔️ S-T-I-K-S // БОЙ</b><div style="display:flex;gap:4px;"><button id="btn-bgm" class="btn btn-sm" onclick="BSIM_AUDIO.toggleBgm()">🎵 ${cur}/${tot}: ${onTxt}</button><button class="btn btn-sm" onclick="BSIM_AUDIO.nextTrack(true)">⏭️</button><button class="btn btn-sm" style="border-color:#ef4444;color:#ff9e9e;" onclick="STIKS.combatFlee()">🏃 Сбежать</button></div></div></div><div id="combat-stage"><svg viewBox="0 0 400 240" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%;z-index:1;"><rect width="400" height="240" fill="#0e141d"/><rect x="15" y="60" width="55" height="135" fill="#151d29" stroke="#283445"/><rect x="280" y="70" width="50" height="125" fill="#151d29" stroke="#283445"/><rect x="0" y="190" width="400" height="50" fill="#111317"/></svg><div id="stage-dist" class="dist-pill">Раунд 1</div><div id="col-allies" class="col-fighters" style="left:4%;"></div><div id="col-enemies" class="col-fighters" style="right:2%;width:64%;"></div><div id="stage-floats" class="float-layer"></div></div><div class="box"><div id="sim-bars" class="stat-strip"></div><div id="sim-xp-strip" class="xp-strip"></div><div id="bsim-ctrl-row" style="margin-bottom:8px;"></div><div id="battle-abilities" class="abilities-grid"></div><div id="sim-feed" class="feed"></div></div></div>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПОЛНАЯ ИНТЕГРАЦИЯ ОРИГИНАЛЬНОГО BSIM v2.4 — ЧАСТЬ 2 (ОБНОВЛЕНИЕ СЦЕНЫ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.renderCombat = function() {
    this._injectBsim24Styles();
    const vp = document.getElementById('game-viewport');
    const st = global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.state;
    const UI = global.BSIM_UI;
    const AUD = global.BSIM_AUDIO;
    if (!vp || !st || !UI) return;

    this._ensureBsim24Shell(vp);

    UI.renderStage = UI.renderBattle = function() {
      const s = global.STIKS_COMBAT_CORE.state;
      if (!s) return;
      const p = s.player;
      const pPct = Math.max(0, Math.min(100, Math.round((p.hp / Math.max(1, p.maxHp)) * 100)));
      const colA = document.getElementById('col-allies');
      const colE = document.getElementById('col-enemies');

      if (colA) {
        colA.innerHTML = `<div id="u-player" class="mini-unit ally ${s.activeId === 'u-player' ? 'active-turn' : ''} ${p.hp <= 0 ? 'dead' : ''}"><div class="mini-pic"><img src="${p.img}"></div><div><div class="mini-lbl">${p.name}</div><div class="mini-bar"><div class="mini-fill ally" style="width:${pPct}%;"></div></div></div></div>`;
      }
      if (colE) {
        colE.innerHTML = s.enemies.map(en => {
          const ratio = en.maxDist > 0 ? Math.max(0, Math.min(1, en.dist / en.maxDist)) : 0;
          const rPct = en.dist <= 0 ? 52 : Math.round(2 + (1 - ratio) * 44);
          const ePct = Math.max(0, Math.min(100, Math.round((en.hp / Math.max(1, en.maxHp)) * 100)));
          const tag = en.dead ? ' [💀]' : (en.dist > 0 ? ` [${en.dist}х]` : ' [УПОР]');
          const badge = (!en.dead && en.stun > 0) ? `<div class="stun-tag">💫 СТАН (${en.stun})</div>` : ((!en.dead && en.debuff > 0) ? `<div class="debuff-tag">⬇️ -25% (${en.debuff})</div>` : '');
          return `<div class="enemy-lane"><div id="u-${en.id}" class="mini-unit enemy ${s.activeId === 'u-' + en.id ? 'active-turn' : ''} ${en.dead ? 'dead' : ''}" style="right:${rPct}%;">${badge}<div><div class="mini-lbl">${en.name}<span class="dist-mini">${tag}</span></div><div class="mini-bar"><div class="mini-fill" style="width:${ePct}%;"></div></div></div></div></div>`;
        }).join('');
      }

      const distEl = document.getElementById('stage-dist');
      if (distEl) {
        const aliveCnt = s.enemies.filter(e => !e.dead).length;
        distEl.textContent = s.finished ? (p.hp > 0 ? '🏆 ПОБЕДА!' : '💀 ПОРАЖЕНИЕ!') : `Раунд ${s.round} • Врагов: ${aliveCnt}`;
      }

      const bars = document.getElementById('sim-bars');
      if (bars) bars.innerHTML = `<div>❤️ ОЗ: <b>${p.hp}/${p.maxHp}</b></div><div>🔮 Мана: <b>${p.mana}/${p.maxMana}</b></div><div>🛡 Броня: <b>${p.armFlat}</b></div>`;

      const xpStrip = document.getElementById('sim-xp-strip');
      if (xpStrip && p.stats) xpStrip.innerHTML = `<span>📊 Сил:${p.stats.str} • Ловк:${p.stats.agi} • Скор:${p.stats.spd} • Вын:${p.stats.end} • Инт:${p.stats.int} • Дух:${p.stats.spi}</span>`;

      const ctrl = document.getElementById('bsim-ctrl-row');
      if (ctrl) {
        ctrl.innerHTML = s.finished
          ? `<button class="btn btn-ok" style="width:100%;padding:9px;font-size:12px;" onclick="STIKS.closeCombatModal()">▶ Вернуться на карту</button>`
          : `<button id="btn-act-atk" class="btn btn-primary" ${s.busy ? 'disabled' : ''} style="width:100%;padding:8px;" onclick="BSIM_UI.actAttack()">🎲 Атака (2d6)</button>`;
      }

      const abBox = document.getElementById('battle-abilities');
      if (abBox) {
        if (s.finished) { abBox.innerHTML = ''; return; }
        const skillOpened = p.heroRef ? STIKS.isRealSkillUnlocked(p.heroRef) : true;
        const skillTitle = skillOpened ? p.skill : '🤪 Что-то учудить';
        let abHtml = '';
        if (p.skillType !== 'trigger' && p.skillType !== 'passive') {
          abHtml += `<button class="btn" ${(s.busy || p.skillUsed) ? 'disabled' : ''} style="text-align:left;" onclick="BSIM_UI.actSkill()">${p.ico} [Навык] ${skillTitle} ${p.skillUsed ? '(Использовано)' : '(Бонус)'}</button>`;
        }
        p.learned.forEach((item, idx) => {
          const dar = STIKS.DARS && STIKS.DARS[item.darKey];
          if (!dar) return;
          const br = item.branchId ? (dar.branches || []).find(b => b.id === item.branchId) : null;
          const tp = br ? br.type : dar.type, title = br ? br.name : dar.name;
          if (tp === 'active') {
            const pct = global.STIKS_COMBAT_CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
            const cost = Math.floor(p.maxMana * (pct / 100));
            abHtml += `<button class="btn btn-dar" ${(s.busy || item.usedRound || (item.maxCharges > 0 && item.charges <= 0)) ? 'disabled' : ''} onclick="BSIM_UI.actLearned(${idx})">🧬 ${title} (Ур.${item.lvl}) [${item.charges}/${item.maxCharges}] • ${cost} м.</button>`;
          }
        });
        abBox.innerHTML = abHtml;
      }
    };

    if (AUD) {
      AUD.updateBtnLabel = function() {
        const btn = document.getElementById('btn-bgm');
        if (btn) btn.textContent = `🎵 ${this.trackIdx + 1}/${this.TRACKS.length}: ${this.bgmOn ? 'ВКЛ' : 'ВЫКЛ'}`;
      };
      AUD.updateBtnLabel();
    }

    UI.renderBattle();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p1: РЕГЕНЕРАЦИЯ ОЗ И МАНЫ ВНЕ БОЯ, БАЛАНС ШКАЛ И ГОЛОД/ЖАЖДА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.applyOutOfCombatTurnTick = function(p) {
    if (!p || p.escaped || p.dead) return;
    this.normalizePlayerStats(p);

    const isTatan = (p.arch === 'tatan' && !p.asInfected && !p.isKvaz);
    const tMult = isTatan ? 2 : 1;

    const endVal = Number((p.stats && p.stats.end) || 10);
    const spiVal = Number((p.stats && p.stats.spi) || 10);

    const maxSp = Math.max(1, Number(p.maxSpore) || 50);
    const spPct = ((Number(p.spore) || 0) / maxSp) * 100;

    const maxW = Math.max(1, Number(p.maxWater) || 50);
    const wPct = ((Number(p.water) || 0) / maxW) * 100;

    const maxHp = Math.max(1, Number(p.maxHp) || 10);
    const hpPct = ((Number(p.hp) || 0) / maxHp) * 100;

    // 1. Расход шкал за ход с учётом взаимных модификаторов из ТЗ
    const spDrainBase = (p.hp < maxHp * 0.5) ? 2 : 1;
    const spDrain = (wPct > 50) ? (spDrainBase * 0.5) : spDrainBase;

    const foodDrain = ((hpPct < 30) ? 2 : 1) * tMult;
    const waterDrain = ((spPct < 30) ? 2 : 1) * tMult;

    p.spore = this._round100(Math.max(0, (Number(p.spore) || 0) - spDrain));
    p.food = this._round100(Math.max(0, (Number(p.food) || 0) - foodDrain));
    p.water = this._round100(Math.max(0, (Number(p.water) || 0) - waterDrain));

    // 2. Множитель скорости восстановления от Спорового баланса (>75% -> x2, <25% -> x0.5)
    let regenMult = 1;
    if (spPct > 75) regenMult = 2;
    else if (spPct < 25) regenMult = 0.5;

    // 3. Регенерация Маны вне боя: +1 за каждые 10 очков Духа * множитель спорового баланса
    const baseManaRegen = Math.floor(spiVal / 10);
    if (baseManaRegen > 0 && p.mana < p.maxMana) {
      const mGain = Math.max(1, Math.round(baseManaRegen * regenMult));
      const prevM = p.mana;
      p.mana = Math.min(p.maxMana, p.mana + mGain);
      if (p.mana > prevM) {
        this.log(`🔮 ${p.name}: регенерация маны +${p.mana - prevM} (${p.mana}/${p.maxMana}).`);
      }
    }

    // 4. Регенерация или урон ОЗ вне боя
    const lvl = Math.max(0, Number(p.lvl) || 0);
    if (p.food <= 0 || p.water <= 0) {
      const starveDmg = Math.max(1, Math.round((1 + 0.5 * lvl) * 10) / 10);
      p.hp = Math.max(0, this._round100(p.hp - starveDmg));
      this.log(`⚠️ ${p.name} истощён (сытость/жажда на нуле): -${starveDmg} ОЗ (${p.hp}/${p.maxHp}).`);
      if (p.hp <= 0) {
        p.dead = true;
        p.status = 'dead';
        this.log(`💀 ${p.name} погиб от истощения в Улье!`);
      }
    } else if (p.food < 5 || p.water < 5) {
      if (p.hp < p.maxHp) {
        this.log(`⏸️ ${p.name}: регенерация ОЗ остановлена (сытость или жажда ниже 5).`);
      }
    } else if (p.hp < p.maxHp) {
      const baseHpRegen = 1 + Math.floor(endVal / 10);
      const lowHpMult = (hpPct < 30) ? 2 : 1;
      const hpGain = Math.max(1, Math.round(baseHpRegen * lowHpMult * regenMult));
      const prevHp = p.hp;
      p.hp = Math.min(p.maxHp, p.hp + hpGain);
      if (p.hp > prevHp) {
        this.log(`💚 ${p.name}: регенерация ОЗ +${p.hp - prevHp} (${p.hp}/${p.maxHp}).`);
      }
    }
  };

  STIKS.nextTurn = function() {
    const s = this.db && this.db.session;
    if (!s) return;
    const p = s.players[s.activeIdx];
    if (p && !p.escaped && !p.dead) {
      this.applyOutOfCombatTurnTick(p);
      if (!p.dead) {
        if (p.stinkTurns > 0) p.stinkTurns--;
        this.checkZhopakusOnTurnEnd(p, s);
      }
      this.syncHeroProfile(p);
    }
    s.activeIdx++;
    if (s.activeIdx >= s.players.length) {
      s.activeIdx = 0;
      s.turn++;
      const dirs = Array.of([0, -1], [0, 1], [-1, 0], [1, 0]);
      (s.zombies || []).forEach(z => {
        if (z.type === 'ambush' && z.hidden && !z.tPos) return;
        let tx = z.x, ty = z.y;
        if (z.tPos) {
          tx += Math.sign(z.tPos.x - z.x);
          ty += Math.sign(z.tPos.y - z.y);
          if (tx === z.tPos.x && ty === z.tPos.y) z.tPos = null;
        } else {
          const d = dirs[Math.floor(Math.random() * 4)];
          tx += d[0];
          ty += d[1];
        }
        if (tx >= 0 && tx <= 59 && ty >= 0 && ty <= 59 && !s.grid[ty][tx].blocked) {
          z.x = tx;
          z.y = ty;
        }
      });
      this.log(`--- ХОД ${s.turn} ---`);
    }
    const np = s.players[s.activeIdx];
    if (np.escaped || np.dead) {
      if (s.players.every(pl => pl.escaped || pl.dead)) {
        this.db.session = null;
        this.lobbyPaused = false;
        this.squad = [];
        this.sanitizeRoster();
        this.saveDB();
        if (this.renderLobby) this.renderLobby();
        return;
      }
      this.nextTurn();
      return;
    }
    this.normalizePlayerStats(np);
    np.stepsLeft = np.maxAp;
    np.movedThisTurn = false;
    this.saveDB();
    if (this.renderGame) this.renderGame();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p2: ПОРТРЕТЫ ЗАРАЖЁННЫХ (Z_01..Z_10), ЖОПАКУСЬ, ЧИСТКА И ОЗВУЧКА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  const Z_IMGS = [
    'img/Z_01.png', 'img/Z_02.png', 'img/Z_03.png', 'img/Z_04.png', 'img/Z_05.png',
    'img/Z_06.png', 'img/Z_07.png', 'img/Z_08.png', 'img/Z_09.png', 'img/Z_10.png'
  ];

  // 1. Привязываем Z_01.png .. Z_10.png к рангам 0..9 в боевом ядре
  if (CORE && Array.isArray(CORE.Z_RANKS)) {
    CORE.Z_RANKS.forEach((z, idx) => {
      if (z && Z_IMGS[idx]) z.img = Z_IMGS[idx];
    });
  }

  STIKS.getZombieRankImg = function(rank) {
    const idx = Math.max(0, Math.min(9, Number(rank) || 0));
    return Z_IMGS[idx];
  };

  // 2. Портреты Особого заражённого, Легендарного Заражённого и Легендарных Квазов
  const origResolvePortrait = STIKS.resolvePortrait.bind(STIKS);
  STIKS.resolvePortrait = function(p) {
    if (!p) return 'img/kachok.jpeg';
    const isF = this.isFem(p);
    const isInf = Boolean(p.asInfected || p.isInfected || p.arch === 'infected' || p.arch === 'legend_z');
    if (p.arch === 'legend_z' || (p.isLegendary && isInf && !p.isKvaz)) {
      return 'img/Legen_Z.jpg';
    }
    if (p.isKvaz || p.form === 'kvaz' || p.arch === 'legend_kvaz_m' || p.arch === 'legend_kvaz_f') {
      if (p.isLegendary || p.arch === 'legend_kvaz_m' || p.arch === 'legend_kvaz_f') {
        return isF ? 'img/Legen_kvazF.jpg' : 'img/Legen_kvazM.jpg';
      }
      return isF ? 'img/Kvazf.jpg' : 'img/Kvazm.jpg';
    }
    if (isInf) {
      return 'img/infected.jpg';
    }
    return origResolvePortrait(p);
  };

  // 3. Картинки Zopakus1.png / Zopakus2.png для события Жопакусь (дубль 6-6)
  STIKS.renderZhopakusSVG = function(infName, humName, dmg) {
    const pic = Math.random() < 0.5 ? 'img/Zopakus1.png' : 'img/Zopakus2.png';
    return '<div style="background:#140e0e;border:1px solid #8f2d2d;border-radius:6px;margin:6px 0;padding:8px;text-align:center;font-family:monospace;">' +
      '<div style="color:#ff5a5a;font-size:13px;font-weight:bold;margin-bottom:6px;">🦷 ЖОПАКУСЬ! (-' + dmg + ' ОЗ)</div>' +
      '<img src="' + pic + '" style="width:100%;max-width:260px;max-height:190px;object-fit:contain;border-radius:6px;background:#1a1212;border:1px solid #5c2828;margin-bottom:6px;">' +
      '<div style="color:#f0e6e6;font-size:11px;">' + infName + ' вцепился в ' + humName + '!</div>' +
      '<div style="color:#d48a8a;font-size:10px;margin-top:2px;">Урон прошёл мимо брони прямо по филейной части!</div>' +
      '</div>';
  };

  // 4. Озвучка повышения уровня («Получен уровень»)
  const origRecalcLevel = STIKS.recalcLevel.bind(STIKS);
  STIKS.recalcLevel = function(p) {
    const leveledUp = origRecalcLevel(p);
    if (leveledUp && p) {
      this.speakPhrase(p, 'Получен уровень.');
    }
    return leveledUp;
  };

  // 5. Вычищаем выдуманный статус «Именной» из Белого жемчуга и эволюции
  STIKS.usePearl = function(p, color) {
    if (!p) return;
    this.bindHeroCompat(p);
    const c = String(color || '').toLowerCase();
    if (c === 'white' || c === 'белый') {
      p.isKvaz = false;
      p.isInfected = false;
      p.asInfected = false;
      delete p.isImennoi;
      if (p.origArch && p.origArch !== 'infected' && p.origArch !== 'kvaz') {
        p.arch = p.origArch;
      }
      this.log('⚪ Белый жемчуг очистил кровь! Возвращён облик человека с сохранением всей силы!');
      this.rollHiveRoulette(p, 'white', 30);
      this.recalcLevel(p);
      this.normalizePlayerStats(p);
      return;
    }
    const isBlack = (c === 'black' || c === 'черный' || c === 'чёрный');
    const r = Math.random() * 100;
    const kvazChance = isBlack ? 25 : 8;
    const infChance = isBlack ? 5 : 2;
    if (!p.isKvaz && r < kvazChance) {
      p.isKvaz = true;
      p.isInfected = p.asInfected = false;
      ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => { p.stats[k] = (p.stats[k] || 10) + 12; });
      this.log('☣️ МУТАЦИЯ: ' + p.name + ' стал КВАЗОМ!');
    } else if (!p.isInfected && !p.isKvaz && r < kvazChance + infChance) {
      p.asInfected = p.isInfected = true;
      p.arch = 'infected';
      this.log('🧟 ОБРАЩЕНИЕ: ' + p.name + ' стал ОСОБЫМ ЗАРАЖЁННЫМ!');
    }
    this.rollHiveRoulette(p, isBlack ? 'black' : 'red', isBlack ? 10 : 5);
    this.recalcLevel(p);
    this.normalizePlayerStats(p);
  };

  STIKS.syncHeroProfile = function(pl) {
    if (!pl || !this.db || !this.db.families) return null;
    this._cleanSporans(pl);
    pl.inv = this.stackInventory ? this.stackInventory(pl.inv || []) : (pl.inv || []);
    const target = (this.db.families[pl.family] || []).find(h => h.uid === pl.uid);
    if (target) {
      target.lvl = Math.max(Number(target.lvl) || 0, Number(pl.lvl) || 0);
      if (pl.stats) target.stats = Object.assign({}, target.stats || {}, pl.stats);
      target.inv = JSON.parse(JSON.stringify(pl.inv));
      if (pl.slots) target.slots = JSON.parse(JSON.stringify(pl.slots));
      if (pl.gifts) target.gifts = JSON.parse(JSON.stringify(pl.gifts));
      target.spores = target.sporans = pl.spores;
      target.missionsDone = Math.max(Number(target.missionsDone) || 0, Number(pl.missionsDone) || 0);
      if (this.isRealSporeUnlocked(pl)) target.knowsSpores = target.sporeKnown = target.knowsRecipe = target._manualBookRead = true;
      if (this.isRealSkillUnlocked(pl)) target._skillSuccessUsed = target.skillUnlocked = target.skillRevealed = true;
      target.isKvaz = Boolean(pl.isKvaz);
      delete target.isImennoi;
      target.hp = pl.hp; target.maxHp = pl.maxHp;
      target.status = pl.dead ? 'dead' : (pl.escaped ? 'ready' : target.status);
    }
    return target;
  };

  // 6. Дневник: реальные фото Z_01..Z_10 во вкладке «Твари» и чистый текст правил
  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const ov = document.getElementById('stiks-p26-overlay');
    if (!ov) return;
    const curTab = tab || 'gifts';
    const st = this.syncCodexFromRoster();

    if (curTab === 'creatures') {
      const ranks = (CORE && CORE.Z_RANKS) || [];
      const body = ov.children[0] && ov.children[0].children[1];
      if (!body) return;
      let content = `<div style="color:#f87171;margin-bottom:8px;font-size:11px;">Изучено видов мутантов: <b>${st.creatures.length} / ${ranks.length}</b> (открываются при встрече в бою)</div>`;
      ranks.forEach(z => {
        const unlocked = st.creatures.includes(String(z.r));
        const pic = this.getZombieRankImg(z.r);
        if (!unlocked) {
          content += `<div style="display:flex;gap:10px;align-items:center;background:#0f1118;border:1px dashed #3b1d1d;border-radius:6px;padding:8px;margin-bottom:6px;opacity:0.7;">` +
            `<div style="width:46px;height:52px;background:#140e0e;border:1px solid #3b1d1d;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#7f5252;font-size:18px;">?</div>` +
            `<div><b style="color:#7f5252;">🔒 [РАНГ ${z.r}: НЕИЗВЕСТНАЯ ТВАРЬ]</b><div style="font-size:10px;color:#5c3c3c;">Столкнитесь с противником этого ранга в рейде.</div></div></div>`;
        } else {
          const lootTxt = z.r < 3 ? 'Паутина (10 шт. = 1 💎)' : (z.r === 3 ? '1 💎' : (z.r === 4 ? '4 💎, Горох (50%)' : `${Math.pow(4, z.r - 3)} 💎, Горох (${2 * Math.pow(4, z.r - 5)} шт.)${z.r >= 7 ? ', Жемчуг' : ''}`));
          content += `<div style="display:flex;gap:10px;align-items:center;background:#1a1114;border:1px solid #7f2d2d;border-radius:6px;padding:8px;margin-bottom:6px;">` +
            `<img src="${pic}" style="width:46px;height:52px;object-fit:contain;background:#1f1618;border:1px solid #7f2d2d;border-radius:6px;">` +
            `<div style="flex:1;"><b style="color:#ff8a8a;font-size:12px;">Ранг ${z.r}: ${z.name}</b> <span style="color:#cbd5e1;font-size:10px;">(Ур.${z.minLvl}–${z.maxLvl})</span>` +
            `<div style="font-size:10.5px;color:#e2e8f0;margin:2px 0;">❤️ ОЗ: <b>${z.hp}</b> | ⚔️ Урон: <b>${z.dmg}</b> | 🤸 Ловк: <b>${z.agi}</b></div>` +
            `<div style="font-size:10px;color:#fbbf24;">💎 Добыча: ${lootTxt}</div></div></div>`;
        }
      });
      body.innerHTML = content;
    } else if (curTab === 'rules') {
      const body = ov.children[0] && ov.children[0].children[1];
      if (body && body.innerHTML.includes('Именного')) {
        body.innerHTML = body.innerHTML.replace(
          '⚪ Белый (очищает от мутации до Именного с сохранением всей силы + Дар 30 ур.).',
          '⚪ Белый (очищает от мутации обратно в человека с сохранением всей силы + Дар 30 ур.).'
        );
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p3 (BSIM): ПОРТРЕТЫ ЗАРАЖЁННЫХ (Z_01..Z_10) В КАРТОЧКАХ БОЯ
// ============================================================================
(function(global) {
  'use strict';

  const Z_IMGS = [
    'img/Z_01.png', 'img/Z_02.png', 'img/Z_03.png', 'img/Z_04.png', 'img/Z_05.png',
    'img/Z_06.png', 'img/Z_07.png', 'img/Z_08.png', 'img/Z_09.png', 'img/Z_10.png'
  ];

  // 1. Привязываем пути к рангам 0..9 в BSIM_DATA и STIKS_COMBAT_CORE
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

  // Подкладываем единую тёмную подложку под вырезанные PNG-спрайты врагов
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

  // 2. Оборачиваем рендеры боя в BSIM_UI и STIKS.renderCombat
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

  if (global.STIKS && typeof global.STIKS.renderCombat === 'function') {
    const origRenderCombat = global.STIKS.renderCombat.bind(global.STIKS);
    global.STIKS.renderCombat = function() {
      origRenderCombat();
      if (global.BSIM_UI && typeof global.BSIM_UI.renderBattle === 'function') {
        const prev = global.BSIM_UI.renderBattle.bind(global.BSIM_UI);
        global.BSIM_UI.renderBattle = function() {
          prev();
          injectEnemyPortraits();
        };
      }
      injectEnemyPortraits();
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p4 [ФИКС 1]: ЛАВКА (СКРОЛЛ + ПРОДАЖА ПАЧКОЙ) И ДУБЛЬ 6-6
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Сохранение скролла в окне Лавки, удаление бартера и кнопка «Продать пачкой»
  const origRenderShop = STIKS.renderShopModal.bind(STIKS);
  STIKS.renderShopModal = function() {
    const oldModal = document.getElementById('stiks-shop-modal');
    const oldBox = oldModal && oldModal.firstElementChild;
    const savedScroll = oldBox ? oldBox.scrollTop : 0;

    origRenderShop();

    const modal = document.getElementById('stiks-shop-modal');
    const box = modal && modal.firstElementChild;
    if (!box) return;

    // Убираем упоминания бартера в заголовках
    box.innerHTML = box.innerHTML
      .replace(/\s*\|\s*бартер 2→1/gi, '')
      .replace(/\s*\(выбрано для бартера: \d+\/2\)/gi, '');

    // Удаляем все кнопки бартера и чекбоксы выбора
    box.querySelectorAll('button').forEach(btn => {
      const oc = String(btn.getAttribute('onclick') || '');
      if (oc.includes('execBarter') || oc.includes('toggleBarter')) {
        btn.remove();
      }
    });

    // Добавляем кнопку «Пачкой» для стаков (q > 1) в рюкзаке
    const hr = this.findHeroByUid(this.shopHeroUid);
    if (hr && Array.isArray(hr.inv)) {
      hr.inv.forEach((it, idx) => {
        const q = Number(it.q !== undefined ? it.q : (it.qty || 1));
        if (q <= 1) return;
        const sellBtn = box.querySelector(`button[onclick="STIKS.sellToTrader(${idx})"]`);
        if (!sellBtn || !sellBtn.parentNode) return;

        const nm = String(it.n || it.name || '').toLowerCase();
        const isWeb = Boolean(it.isWeb || nm.includes('паутин'));
        if (isWeb && q < 10) return;

        const packGain = isWeb
          ? Math.floor(q / 10)
          : (Math.max(1, Math.ceil((this.calcItemPrice(it, hr) - (hr.isKvaz ? 2 : 0)) / 2)) * q);

        const pBtn = document.createElement('button');
        pBtn.className = 'btn';
        pBtn.style.cssText = 'width:auto !important;padding:2px 5px;font-size:10px;border-color:#eab308;color:#fde047;';
        pBtn.textContent = `Пачкой (+${packGain}💎)`;
        pBtn.onclick = () => STIKS.sellStackToTrader(idx);
        sellBtn.parentNode.insertBefore(pBtn, sellBtn.nextSibling);
      });
    }

    if (savedScroll > 0) box.scrollTop = savedScroll;
  };

  // Продажа всей пачки стакающегося предмета
  STIKS.sellStackToTrader = function(invIdx) {
    const hr = this.findHeroByUid(this.shopHeroUid);
    const it = hr && hr.inv[invIdx];
    if (!it) return;

    const eq = hr.slots || {};
    if (Object.keys(eq).some(k => eq[k] && (eq[k] === it || (it.uid && eq[k].uid === it.uid)))) {
      this.log('🚫 Нельзя продать надетую вещь!');
      return;
    }

    const q = Math.max(1, Number(it.q !== undefined ? it.q : (it.qty || 1)));
    const nm = String(it.n || it.name || 'Предмет');

    if (it.isWeb || nm.toLowerCase().includes('паутин')) {
      const packs = Math.floor(q / 10);
      if (packs <= 0) {
        this.log('🕸️ Паутина скупается пакетами по 10 шт. = 1 💎.');
        return;
      }
      const rem = q % 10;
      if (rem > 0) it.q = it.qty = rem;
      else hr.inv.splice(invIdx, 1);
      hr.spores = hr.sporans = this._cleanSporans(hr) + packs;
      this.saveDB();
      this.log(`🕸️ Сдано пачкой ${packs * 10} паутины за ${packs} 💎.`);
      this.renderShopModal();
      return;
    }

    const fullPrice = this.calcItemPrice(it, hr) - ((hr && hr.isKvaz) ? 2 : 0);
    const unitSell = Math.max(1, Math.ceil(fullPrice / 2));
    const totalSell = unitSell * q;
    hr.inv.splice(invIdx, 1);
    hr.spores = hr.sporans = this._cleanSporans(hr) + totalSell;
    this.saveDB();
    this.log(`💰 Продана пачка: ${nm} x${q} за ${totalSell} 💎.`);
    this.renderShopModal();
  };

  // 2. Дубль 6-6 при проверке встречи: труп старшего заражённого текущей локации
  const origTriggerEncounter = STIKS.triggerEncounter.bind(STIKS);
  STIKS.triggerEncounter = function(p, zMarker) {
    const s = this.db && this.db.session;
    if (!s || (zMarker && zMarker.isHuman && !zMarker.hostile)) {
      return origTriggerEncounter(p, zMarker);
    }

    const origRandom = Math.random;
    let rollIdx = 0;
    let firstTwo = [];

    Math.random = function() {
      const val = origRandom.apply(this, arguments);
      if (rollIdx < 2) firstTwo.push(Math.floor(val * 6) + 1);
      rollIdx++;
      return val;
    };

    try {
      // Перехватываем 6-6 до генерации случайного оружия
      const dQty = Math.floor(origRandom() * 6) + 1;
      const dRank = Math.floor(origRandom() * 6) + 1;

      if (dQty === 6 && dRank === 6) {
        Math.random = origRandom;
        this.playDoubleSound();
        s.zombies = (s.zombies || []).filter(z => z.id !== zMarker.id);

        const dk = String(s.diffKey || 'start').toLowerCase();
        let topRank = 4; // start -> Лотерейщик
        if (dk === 'easy') topRank = 5;       // Топтун
        else if (dk === 'norm' || dk === 'mid') topRank = 6; // Кусач
        else if (dk === 'hard') topRank = 7;  // Рубер
        else if (dk === 'hell') topRank = (origRandom() < 0.70) ? 8 : 9; // 70% Суперэлита / 30% Скреббер

        const zRanks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || [];
        const rName = (zRanks[topRank] && zRanks[topRank].name) || ('Ранг ' + topRank);

        const spGain = Math.pow(4, Math.max(0, topRank - 3));
        const peasGain = topRank === 4 ? 1 : (2 * Math.pow(4, Math.max(0, topRank - 5)));

        s.pendingSpores = (Number(s.pendingSpores) || 0) + spGain;
        p.inv.push({ n: '🫛 Горох Улья (субстрат)', cat: 'supply', slot: 'use', isPeas: true, rank: 2, w: 0.1, q: peasGain });

        const parts = [`спораны на теле: ${spGain} 💎`, `горох: ${peasGain} шт.`];
        if (topRank === 7) {
          p.inv.push({ n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'black', rank: 3, w: 0.1, q: 1 });
          parts.push('⚫ Чёрный жемчуг: 1 шт.');
        } else if (topRank === 8) {
          p.inv.push({ n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'red', rank: 2, w: 0.1, q: 1 });
          parts.push('🔴 Красный жемчуг: 1 шт.');
        } else if (topRank >= 9) {
          p.inv.push({ n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 4, w: 0.1, q: 1 });
          parts.push('⚪ Белый жемчуг: 1 шт.');
        }

        p.inv = this.stackInventory(p.inv);
        this.syncHeroProfile(p);
        this.saveDB();
        this.log(`🎁 ДУБЛЬ «6-6»! Найден мёртвый старший заражённый локации (<b>${rName}</b>)! Трофеи: ${parts.join(', ')}.`);
        if (this.renderGame) this.renderGame();
        return;
      }

      // Если не 6-6, возвращаем выпавшие кубики в origTriggerEncounter
      let step = 0;
      const savedRolls = [(dQty - 1) / 6, (dRank - 1) / 6];
      Math.random = function() {
        if (step < 2) return savedRolls[step++];
        return origRandom.apply(this, arguments);
      };
      origTriggerEncounter(p, zMarker);
    } finally {
      Math.random = origRandom;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p4 [ФИКС 2]: ЭКОНОМИКА ПОСЕЛЕНИЯ, РАБОТЫ И ПЬЯНЫЕ РАЗБОРКИ В БАРЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.settlement) return;

  // 1. Индивидуальная цена заведений (×2 за каждое посещение, НЕ сбрасывается с уровнем)
  STIKS.settlement.ensureState = function(hero) {
    if (!hero) return null;
    STIKS.bindHeroCompat(hero);
    const curLv = Number(hero.lvl || 0);
    const prev = hero.settlementState || {};
    const visited = (prev.level === curLv && prev.visited) ? prev.visited : {};
    const counts = Object.assign({ shaman: 0, library: 0, range: 0, gym: 0, bar: 0 }, prev.counts || {});
    hero.settlementState = {
      level: curLv,
      visited,
      counts,
      healerRitualUsed: (prev.level === curLv) ? Boolean(prev.healerRitualUsed) : false
    };
    hero.settlementFine = Number(hero.settlementFine || 0);
    return hero.settlementState;
  };

  STIKS.settlement.getPlaceCost = function(hero, placeId) {
    const st = this.ensureState(hero);
    if (!st) return 1;
    const n = Math.max(0, Math.floor(Number(st.counts[placeId]) || 0));
    const kvazAdd = (hero && hero.isKvaz) ? 2 : 0;
    return Math.pow(2, n) + kvazAdd;
  };

  // 2. Посещение заведений + Бар (50% пьяные разборки: +2 физ. статы, штраф ×5 и блок заведений)
  STIKS.settlement.visit = function(hero, placeId) {
    const st = this.ensureState(hero);
    if (Number(hero.settlementFine || 0) > 0) {
      return { ok: false, msg: `Вход закрыт охраной! Погасите штраф (${hero.settlementFine} 💎). Доступна только Лавка.` };
    }
    const place = this.PLACES[placeId];
    if (!place) return { ok: false, msg: 'Неизвестное заведение.' };
    if (st.visited[placeId]) {
      return { ok: false, msg: `Вы уже посещали «${place.title}» на уровне ${st.level} (1 раз за уровень).` };
    }

    const cost = this.getPlaceCost(hero, placeId);
    if (STIKS._cleanSporans(hero) < cost) {
      return { ok: false, msg: `Недостаточно споранов (нужно ${cost} 💎).` };
    }

    hero.spores = hero.sporans = hero.spores - cost;
    st.visited[placeId] = true;
    st.counts[placeId] = Number(st.counts[placeId] || 0) + 1;
    const baseGain = Math.max(1, cost - (hero.isKvaz ? 2 : 0));

    let report = '';
    if (placeId === 'shaman') {
      hero.stats.spi = STIKS._round100((hero.stats.spi || 10) + baseGain);
      report = `🔮 Знахарь окурил травами Улья: Дух +${baseGain}.`;
      const gKeys = Object.keys(hero.gifts || {});
      if (gKeys.length) {
        const pick = gKeys[Math.floor(Math.random() * gKeys.length)];
        const nl = Math.min(30, Number(hero.gifts[pick].lvl || 1) + 1);
        hero.gifts[pick].lvl = hero.gifts[pick].level = nl;
        report += ` Дар «${(STIKS.DARS[pick] && STIKS.DARS[pick].name) || pick}» усилен до Ур.${nl}!`;
      }
    } else if (placeId === 'library') {
      hero.stats.int = STIKS._round100((hero.stats.int || 10) + baseGain);
      report = `📚 Изучены архивы рейдеров: Интеллект +${baseGain}.`;
      if (typeof STIKS.unlockNextArchiveEntry === 'function') {
        const arc = STIKS.unlockNextArchiveEntry();
        if (arc) report += ` Открыта запись Архива #${arc}!`;
      }
    } else if (placeId === 'range') {
      const half = Math.floor(baseGain / 2), rem = baseGain - half;
      hero.stats.agi = STIKS._round100((hero.stats.agi || 10) + half);
      hero.stats.spd = STIKS._round100((hero.stats.spd || 10) + rem);
      report = `🎯 Стрельбы и полоса: Ловкость +${half}, Скорость +${rem}.`;
    } else if (placeId === 'gym') {
      hero.stats.str = STIKS._round100((hero.stats.str || 10) + baseGain);
      report = `🏋️ Тренировка с железом: Сила +${baseGain}.`;
    } else if (placeId === 'bar') {
      if (Math.random() < 0.50) {
        ['str', 'agi', 'spd', 'end'].forEach(k => {
          hero.stats[k] = STIKS._round100((hero.stats[k] || 10) + 2);
        });
        hero.settlementFine = cost * 5;
        report = `🍺 ПЬЯНЫЕ РАЗБОРКИ В БАРЕ! ${hero.name} перевернул столы и подрался с вышибалами: Сила +2, Ловкость +2, Скорость +2, Выносливость +2! Охрана выписала штраф <b>${hero.settlementFine} 💎</b> — все заведения Поселения заблокированы до оплаты (открыта только Лавка).`;
      } else {
        hero.stats.end = STIKS._round100((hero.stats.end || 10) + baseGain);
        report = `🍺 Спокойный вечер в Баре: Выносливость +${baseGain}.`;
      }
    }

    STIKS.recalcLevel(hero);
    STIKS.normalizePlayerStats(hero);
    STIKS.saveDB();
    return { ok: true, report: report + ` Следующий вход сюда: ${this.getPlaceCost(hero, placeId)} 💎.` };
  };

  // 3. Работы (3 смены = +6 💎, расход 34% сытости и бодрости за смену -> еда -2 💎 и сон -2 💎 = +2 💎 чистыми)
  STIKS.settlement.runBuildingTask = function(bId) {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    const b = this.BUILDINGS[bId];
    if (!hr || !b) return;
    STIKS.normalizePlayerStats(hr);

    if (Number(hr.settlementFine || 0) > 0) {
      STIKS.renderSettlementModal(`🚨 Охрана не пускает в «${b.title}»! Сначала оплатите штраф (${hr.settlementFine} 💎).`);
      return;
    }

    const kvazAdd = hr.isKvaz ? 2 : 0;
    const realCost = b.cost > 0 ? (b.cost + kvazAdd) : 0;
    if (realCost > 0 && STIKS._cleanSporans(hr) < realCost) {
      STIKS.renderSettlementModal(`⚠️ Недостаточно споранов для «${b.title}» (нужно ${realCost} 💎).`);
      return;
    }

    if (b.gain > 0) {
      const foodCost = Math.ceil(hr.maxFood * 0.34);
      const stamCost = Math.ceil(hr.maxStamina * 0.34);
      if ((hr.food || 0) < foodCost || (hr.stamina || 0) < stamCost) {
        STIKS.renderSettlementModal(`⚠️ Слишком голоден или вымотан для смены! Нужно минимум ${foodCost} Сытости и ${stamCost} Бодрости (поешьте в Столовой или поспите в Гостинице).`);
        return;
      }
    }

    if (typeof STIKS.playWorkSound === 'function') STIKS.playWorkSound(b.sfx);
    this.showClaimCard(hr, b, realCost);
  };

  const origShowClaim = STIKS.settlement.showClaimCard.bind(STIKS.settlement);
  STIKS.settlement.showClaimCard = function(hr, b, realCost) {
    origShowClaim(hr, b, realCost);
    const btn = document.getElementById('btn-claim-confirm');
    if (!btn) return;
    const prevClick = btn.onclick;
    btn.onclick = function() {
      if (b.gain > 0) {
        hr.food = Math.max(0, (hr.food || 0) - Math.ceil(hr.maxFood * 0.34));
        hr.stamina = Math.max(0, (hr.stamina || 0) - Math.ceil(hr.maxStamina * 0.34));
      }
      if (prevClick) prevClick();
    };
  };

  // 4. Отображение шкал Сытости, Бодрости, ОЗ и быстрой кнопки Лавки в Поселении
  const origRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    origRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const hr = STIKS.findHeroByUid(this._settlementActiveUid);
    if (!modal || !hr) return;
    this.normalizePlayerStats(hr);

    const barsDiv = document.createElement('div');
    barsDiv.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#141a17;border:1px solid #3d5245;padding:5px 7px;margin-bottom:8px;border-radius:4px;font-size:10.5px;';
    barsDiv.innerHTML = `<div>❤️ ОЗ: <b>${hr.hp}/${hr.maxHp}</b></div><div>🍖 Сыт: <b>${hr.food}/${hr.maxFood}</b></div><div>⚡ Бодр: <b>${hr.stamina}/${hr.maxStamina}</b></div>`;

    const box = modal.firstElementChild;
    if (box && box.children.length >= 3) {
      box.insertBefore(barsDiv, box.children[3]);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p4 [ФИКС 3A]: ИНТЕРАКТИВНАЯ SVG-КАРТА ПОСЕЛЕНИЯ И КАРТОЧКИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.settlement) return;

  STIKS.settlement.renderInteractiveMapSVG = function(hr) {
    const kvazAdd = (hr && hr.isKvaz) ? 2 : 0;
    const b = this.BUILDINGS;
    const st = this.ensureState(hr);
    const fine = Number(hr.settlementFine || 0);
    const c = (id) => this.getPlaceCost(hr, id);
    const vis = (id) => Boolean(st && st.visited && st.visited[id]);

    const places = [
      ['shaman', '🔮', 'Знахарь', 6, '#c084fc'],
      ['library', '📚', 'Библиот.', 77, '#38bdf8'],
      ['range', '🎯', 'Полигон', 148, '#4ade80'],
      ['gym', '🏋️', 'Качалка', 219, '#fb923c'],
      ['bar', '🍺', 'Бар', 290, '#f43f5e']
    ].map(([id, ico, lbl, x, col]) => {
      const done = vis(id) || fine > 0;
      const pTxt = fine > 0 ? '🔒ШТРАФ' : (vis(id) ? '✓ БЫЛ' : (c(id) + '💎'));
      return `<g style="cursor:pointer;opacity:${done ? '0.62' : '1'}" onclick="STIKS.settlement.openPlaceCard('${id}')">` +
        `<rect x="${x}" y="110" width="64" height="72" rx="4" fill="#141816" stroke="${col}"/>` +
        `<text x="${x + 32}" y="137" text-anchor="middle" font-size="18">${ico}</text>` +
        `<text x="${x + 32}" y="153" text-anchor="middle" fill="#e6f5eb" font-size="8" font-family="monospace">${lbl}</text>` +
        `<text x="${x + 32}" y="167" text-anchor="middle" fill="${done ? '#94a3b8' : '#fbbf24'}" font-size="8" font-family="monospace">${pTxt}</text></g>`;
    }).join('');

    return '<svg viewBox="0 0 360 195" width="100%" style="background:#0b0d0c;border:1px solid #6e2626;border-radius:6px;display:block;">' +
      '<rect width="360" height="195" fill="#101512"/>' +
      '<line x1="0" y1="92" x2="360" y2="92" stroke="#3d2424" stroke-width="1.5"/>' +
      '<line x1="0" y1="184" x2="360" y2="184" stroke="#6e2626" stroke-width="1.5"/>' +
      '<text x="8" y="12" fill="#9aa89e" font-size="8" font-family="monospace">УСЛУГИ И РАБОТА (нажмите на здание):</text>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.openBuildingCard(\'hotel\')"><rect x="6" y="18" width="53" height="72" rx="3" fill="#18222e" stroke="#38bdf8"/><text x="32" y="44" text-anchor="middle" font-size="16">🏨</text><text x="32" y="59" text-anchor="middle" fill="#bae6fd" font-size="7.5" font-family="monospace">Отель</text><text x="32" y="72" text-anchor="middle" fill="#f87171" font-size="7.5" font-family="monospace">-' + (b.hotel.cost + kvazAdd) + '💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.openBuildingCard(\'grocery\')"><rect x="65" y="24" width="53" height="66" rx="3" fill="#1b291e" stroke="#4ade80"/><text x="91" y="48" text-anchor="middle" font-size="16">🥖</text><text x="91" y="62" text-anchor="middle" fill="#bbf7d0" font-size="7.5" font-family="monospace">Продлавка</text><text x="91" y="74" text-anchor="middle" fill="#f87171" font-size="7.5" font-family="monospace">-' + (b.grocery.cost + kvazAdd) + '💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.openBuildingCard(\'canteen\')"><rect x="124" y="20" width="53" height="70" rx="3" fill="#291d14" stroke="#fb923c"/><text x="150" y="45" text-anchor="middle" font-size="16">🍲</text><text x="150" y="60" text-anchor="middle" fill="#fed7aa" font-size="7.5" font-family="monospace">Столовая</text><text x="150" y="73" text-anchor="middle" fill="#f87171" font-size="7.5" font-family="monospace">-' + (b.canteen.cost + kvazAdd) + '💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.openBuildingCard(\'sawmill\')"><rect x="183" y="22" width="53" height="68" rx="3" fill="#241c13" stroke="#eab308"/><text x="209" y="46" text-anchor="middle" font-size="16">🪚</text><text x="209" y="61" text-anchor="middle" fill="#fef08a" font-size="7.5" font-family="monospace">Лесопилка</text><text x="209" y="74" text-anchor="middle" fill="#4ade80" font-size="7.5" font-family="monospace">+2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.openBuildingCard(\'smithy\')"><rect x="242" y="18" width="53" height="72" rx="3" fill="#291313" stroke="#f43f5e"/><text x="268" y="44" text-anchor="middle" font-size="16">⚒️</text><text x="268" y="59" text-anchor="middle" fill="#fecdd3" font-size="7.5" font-family="monospace">Кузница</text><text x="268" y="72" text-anchor="middle" fill="#4ade80" font-size="7.5" font-family="monospace">+2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.settlement.openBuildingCard(\'mine\')"><polygon points="301,90 327,20 354,90" fill="#1c1824" stroke="#a855f7"/><text x="327" y="54" text-anchor="middle" font-size="15">⛏️</text><text x="327" y="69" text-anchor="middle" fill="#e9d5ff" font-size="7.5" font-family="monospace">Шахта</text><text x="327" y="81" text-anchor="middle" fill="#4ade80" font-size="7.5" font-family="monospace">+2💎</text></g>' +
      '<text x="8" y="104" fill="#e6c86e" font-size="8" font-family="monospace">ТРЕНИРОВКИ И ЗАВЕДЕНИЯ (1 раз за уровень):</text>' + places + '</svg>';
  };

  STIKS.settlement.openBuildingCard = function(bId) {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    const b = this.BUILDINGS[bId];
    if (!hr || !b) return;
    const realCost = b.cost > 0 ? (b.cost + (hr.isKvaz ? 2 : 0)) : 0;
    const actTxt = realCost > 0 ? `Войти (-${realCost} 💎)` : `Выйти на смену (+${b.gain} 💎)`;
    this.showCompactCard(b.title, b.desc, actTxt, () => this.runBuildingTask(bId));
  };

  STIKS.settlement.openPlaceCard = function(placeId) {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    const pl = this.PLACES[placeId];
    if (!hr || !pl) return;
    const st = this.ensureState(hr);
    const fine = Number(hr.settlementFine || 0);
    const cost = this.getPlaceCost(hr, placeId);
    const extra = placeId === 'bar' ? '<br><span style="color:#ff8a8a;">⚠️ 50% шанс пьяных разборок (+2 физ. статы, но штраф ×5)!</span>' : '';
    const disabled = fine > 0 || (st && st.visited && st.visited[placeId]);
    const actTxt = fine > 0 ? `🔒 Закрыто (штраф ${fine} 💎)` : (disabled ? '✓ Уже посещено на этом уровне' : `Войти (${cost} 💎)`);
    this.showCompactCard(`${pl.ico} ${pl.title}`, pl.desc + extra, actTxt, disabled ? null : () => STIKS.settlementAction('visit', placeId));
  };

  STIKS.settlement.showCompactCard = function(title, descHtml, btnLabel, onConfirm) {
    const old = document.getElementById('stiks-sett-compact-card');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-sett-compact-card';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.85);z-index:9720;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#e6f5eb;';
    ov.innerHTML = `<div style="width:100%;max-width:350px;background:#141a17;border:1px solid #c9a84c;border-radius:8px;padding:14px;">` +
      `<div style="font-size:14px;font-weight:bold;color:#fde047;margin-bottom:8px;">${title}</div>` +
      `<div style="font-size:11.5px;line-height:1.45;color:#d6e5db;margin-bottom:12px;">${descHtml}</div>` +
      `<div style="display:flex;gap:8px;"><button id="btn-sett-card-go" class="btn ${onConfirm ? 'btn-primary' : ''}" ${onConfirm ? '' : 'disabled'} style="flex:2;">${btnLabel}</button>` +
      `<button class="btn btn-danger" style="flex:1;" onclick="document.getElementById('stiks-sett-compact-card').remove()">Отмена</button></div></div>`;
    document.body.appendChild(ov);
    if (onConfirm) {
      document.getElementById('btn-sett-card-go').onclick = function() { ov.remove(); onConfirm(); };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p4 [ФИКС 3B]: СНАРЯЖЕНИЕ В ПОСЕЛЕНИИ И ПОДКЛЮЧЕНИЕ SVG-КАРТЫ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.settlement) return;

  STIKS.openSettlementEquip = function() {
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!hr) return;
    this.normalizePlayerStats(hr);
    const old = document.getElementById('stiks-sett-equip-modal');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'stiks-sett-equip-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,6,0.94);z-index:9700;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#d6e5db;';
    ov.innerHTML = this.renderEquipModal(hr)
      .replace('onclick="STIKS.toggleInv()"', 'onclick="document.getElementById(\'stiks-sett-equip-modal\').remove()"')
      .replace(/STIKS\.equipFromInv\(/g, 'STIKS.settEquipFromInv(')
      .replace(/STIKS\.unequipSlot\(/g, 'STIKS.settUnequipSlot(')
      .replace(/STIKS\.dropItem\(/g, 'STIKS.settDropItem(');
    document.body.appendChild(ov);
  };

  STIKS.settEquipFromInv = function(idx) {
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!hr || !hr.inv || !hr.inv[idx]) return;
    const it = hr.inv[idx], slot = this.detectSlot(it), nm = String(it.n || it.name || 'Предмет');
    if (slot && Object.prototype.hasOwnProperty.call(hr.slots, slot)) {
      if ((hr.asInfected || hr.isInfected) && !hr.isKvaz && !this.canInfectedEquipItem(hr, it)) {
        this.log('☣️ Запрет Улья: заражённый не может надеть это без нужного Дара!');
        return;
      }
      const old = hr.slots[slot];
      const single = Object.assign({}, it, { q: 1, qty: 1 });
      this.consumeInvOne(hr, idx);
      if (old) hr.inv.push(old);
      hr.slots[slot] = single;
      hr.inv = this.stackInventory(hr.inv);
      this.normalizePlayerStats(hr);
      this.saveDB();
      this.log(`🛡️ Экипировано в Поселении: ${nm}`);
      this.openSettlementEquip();
    }
  };

  STIKS.settUnequipSlot = function(sk) {
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!hr || !hr.slots || !hr.slots[sk]) return;
    hr.inv.push(hr.slots[sk]);
    hr.slots[sk] = null;
    hr.inv = this.stackInventory(hr.inv);
    this.normalizePlayerStats(hr);
    this.saveDB();
    this.openSettlementEquip();
  };

  STIKS.settDropItem = function(idx) {
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!hr || !hr.inv || !hr.inv[idx]) return;
    hr.inv.splice(idx, 1);
    this.normalizePlayerStats(hr);
    this.saveDB();
    this.openSettlementEquip();
  };

  const prevRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    prevRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!modal || !hr) return;

    const box = modal.firstElementChild;
    if (!box) return;

    const oldSvg = box.querySelector('svg');
    if (oldSvg && oldSvg.parentNode) {
      oldSvg.parentNode.innerHTML = this.settlement.renderInteractiveMapSVG(hr);
    }
    box.querySelectorAll('button[onclick*="STIKS.settlementAction(\'visit\'"]').forEach(btn => {
      if (btn.parentNode) btn.parentNode.remove();
    });

    const navBar = document.createElement('div');
    navBar.style.cssText = 'display:flex;gap:6px;margin-bottom:8px;';
    navBar.innerHTML = `<button class="btn" style="flex:1;border-color:#60a5fa;color:#bfdbfe;" onclick="STIKS.openSettlementEquip()">🎒 Снаряжение</button>` +
      `<button class="btn" style="flex:1;border-color:#eab308;color:#fde047;" onclick="STIKS.closeSettlement();STIKS.openShop('${hr.uid}')">🏪 В Лавку</button>`;
    const hdr = box.firstElementChild;
    if (hdr && hdr.nextSibling) box.insertBefore(navBar, hdr.nextSibling);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p4 [ФИКС 4]: СПУТНИК-ПИТОМЕЦ ИИ (ОБЫСК, БОЙ И 1/3 ОТ ДОБЫЧИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  function calcNpcReward(npc) {
    if (!npc || !Array.isArray(npc.loot) || !npc.loot.length) return 0;
    let totalVal = 0;
    npc.loot.forEach(it => {
      const q = Math.max(1, Number(it.q || 1));
      totalVal += STIKS.calcItemPrice(it, null) * q;
    });
    return Math.max(1, Math.ceil(totalVal / 3));
  }

  // 1. Кнопка «🤝 Взять в спутники» при встрече + индикатор спутника и его добычи на экране
  const origRenderExtras = STIKS.renderGameExtras.bind(STIKS);
  STIKS.renderGameExtras = function(p, s, aInfo) {
    let html = origRenderExtras(p, s, aInfo);
    if (s && s.humanEncounter && !p.asInfected && !p.isInfected) {
      const targetBtn = `onclick="STIKS.resolveHumanEncounter('pass')">🚶 Пройти мимо</button>`;
      const escortBtn = `onclick="STIKS.resolveHumanEncounter('escort')" style="flex:1;border-color:#4ade80;color:#86efac;">🤝 В спутники</button>` +
        `<button class="btn btn-primary" style="flex:1;" ` + targetBtn;
      html = html.replace(`style="flex:1;" ` + targetBtn, escortBtn);
    }
    if (p && p.escortNpc) {
      const npc = p.escortNpc;
      const itemsCnt = (npc.loot || []).reduce((acc, it) => acc + (Number(it.q) || 1), 0);
      const estReward = calcNpcReward(npc);
      const bar = `<div style="display:flex;justify-content:space-between;align-items:center;background:#132118;border:1px solid #4ade80;padding:5px 8px;border-radius:4px;font-size:11px;color:#bbf7d0;">` +
        `<span>🐕 Спутник: <b>${npc.name}</b> (Ур.${npc.lvl} • ОЗ:${npc.hp}/${npc.maxHp})</span>` +
        `<span style="color:#fde047;">Мешок: ${itemsCnt} шт. (~${estReward} 💎)</span></div>`;
      html = bar + html;
    }
    return html;
  };

  // 2. Присоединение ИИ в роли питомца
  const origResolveHuman = STIKS.resolveHumanEncounter.bind(STIKS);
  STIKS.resolveHumanEncounter = function(action) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const enc = s && s.humanEncounter;

    if (action === 'escort' && p && enc) {
      if (p.escortNpc) {
        this.log('⚠️ У вас уже есть спутник! Сначала выведите его с локации.');
        return;
      }
      s.humanEncounter = null;
      s.zombies = (s.zombies || []).filter(z => z.id !== enc.zId);
      const npcLvl = Math.max(1, Number(enc.lvl) || 1);
      const maxHp = 25 + npcLvl * 6;
      p.escortNpc = {
        name: enc.name,
        arch: enc.arch,
        lvl: npcLvl,
        hp: maxHp,
        maxHp: maxHp,
        dmg: 5 + Math.floor(npcLvl * 1.5),
        loot: []
      };
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`🐕 ${enc.name} (Ур.${npcLvl}) присоединился как спутник! Он будет дообыскивать нычки после вас и помогать в боях.`);
      if (this.renderGame) this.renderGame();
      return;
    }
    origResolveHuman(action);
  };

  // 3. Обыск нычки СПУТНИКОМ ПОСЛЕ ГЕРОЯ
  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const hadAp = p ? p.stepsLeft : 0;

    origSearchCell(onMove);

    // Если игрок потратил ОХ на поиск и у него есть живой спутник — спутник дообыскивает клетку следом
    if (p && p.escortNpc && hadAp >= 3 && p.stepsLeft < hadAp) {
      const npc = p.escortNpc;
      const cell = s.grid[p.y][p.x];
      const roll = Math.floor(Math.random() * 6) + 1;
      if (roll >= 3) {
        const cats = ['weapon', 'armor', 'supply'];
        const found = this.genClusterItem(cell.lootType || cats[Math.floor(Math.random() * 3)], cell.domCal || '12g');
        if (found) {
          npc.loot = this.stackInventory([...(npc.loot || []), found]);
          this.log(`🐕 Спутник <b>${npc.name}</b> порылся следом и убрал в свой мешок: ${found.n} (оценка награды: ${calcNpcReward(npc)} 💎).`);
          this.saveDB();
          if (this.renderGame) this.renderGame();
        }
      }
    }
  };

  // 4. Участие спутника в бою (удар по врагу после атаки героя)
  if (UI && CORE) {
    const origActAttack = UI.actAttack.bind(UI);
    UI.actAttack = async function() {
      await origActAttack();
      const st = CORE.state;
      const p = st && st.player && st.player.heroRef;
      if (!st || st.finished || !p || !p.escortNpc) return;

      const npc = p.escortNpc;
      const alive = (st.enemies || []).filter(e => !e.dead);
      if (!alive.length) return;

      const trg = alive[0];
      const d = Math.max(1, npc.dmg + Math.floor(Math.random() * 4));
      trg.hp = Math.max(0, trg.hp - d);
      if (trg.hp <= 0) trg.dead = true;
      this.log(`🐕 Спутник <b>${npc.name}</b> атакует <b>${trg.name}</b>: <b>-${d}</b> (ОЗ: ${trg.hp})${trg.dead ? ' 💀' : ''}`);
      this.renderStage();
      this.checkBattleEnd();
    };
  }

  // 5. Выход с локации: расчёт награды = 1/3 от стоимости всего собранного спутником
  const origStepPlayer = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const willExit = p && (p.x + dx < 0 || p.x + dx > 59 || p.y + dy < 0 || p.y + dy > 59);

    if (willExit && p && p.escortNpc) {
      const npc = p.escortNpc;
      delete p.escortNpc;
      const reward = calcNpcReward(npc);
      const itemsCnt = (npc.loot || []).reduce((acc, it) => acc + (Number(it.q) || 1), 0);
      if (reward > 0) {
        p.spores = p.sporans = this._cleanSporans(p) + reward;
        this.log(`🎉 Спутник <b>${npc.name}</b> выведен! За ${itemsCnt} шт. собранного им лута выплачена ваша доля (1/3 стоимости): <b>+${reward} 💎</b>!`);
      } else {
        this.log(`🚶 Спутник <b>${npc.name}</b> выведен с локации, но его мешок оказался пуст (0 💎).`);
      }
    }
    origStepPlayer(dx, dy);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p4 [ФИКС 5]: ФОНОВАЯ МУЗЫКА ПОСЕЛЕНИЯ И РЕЙДА (СТОП В БОЮ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.ambientAudio = {
    on: true,
    timer: null,
    mode: null,
    step: 0,

    // Спокойные длинные темы для Поселения (3 мелодии)
    SETTLEMENT_TRACKS: [
      { name: 'Вечер у костра', ms: 340, notes: [
        { f: 196.0, d: 0.32, t: 'sine', v: 0.032 }, { f: 246.9, d: 0.32, t: 'sine', v: 0.030 }, { f: 293.7, d: 0.38, t: 'sine', v: 0.034 }, { f: 246.9, d: 0.32, t: 'sine', v: 0.030 },
        { f: 220.0, d: 0.35, t: 'sine', v: 0.032 }, { f: 261.6, d: 0.35, t: 'sine', v: 0.030 }, { f: 329.6, d: 0.42, t: 'sine', v: 0.034 }, { f: 0, d: 0.25, t: 'sine', v: 0 },
        { f: 174.6, d: 0.34, t: 'sine', v: 0.030 }, { f: 220.0, d: 0.34, t: 'sine', v: 0.030 }, { f: 261.6, d: 0.40, t: 'sine', v: 0.032 }, { f: 196.0, d: 0.45, t: 'sine', v: 0.034 }, { f: 0, d: 0.30, t: 'sine', v: 0 }
      ]},
      { name: 'Тихий периметр', ms: 360, notes: [
        { f: 164.8, d: 0.36, t: 'triangle', v: 0.025 }, { f: 196.0, d: 0.36, t: 'triangle', v: 0.025 }, { f: 246.9, d: 0.42, t: 'triangle', v: 0.028 }, { f: 220.0, d: 0.38, t: 'triangle', v: 0.026 },
        { f: 196.0, d: 0.36, t: 'triangle', v: 0.025 }, { f: 164.8, d: 0.45, t: 'triangle', v: 0.028 }, { f: 0, d: 0.30, t: 'sine', v: 0 }
      ]}
    ],

    // Мрачные/напряжённые темы для Рейда (2 мелодии)
    RAID_TRACKS: [
      { name: 'Туман кластера', ms: 310, notes: [
        { f: 110.0, d: 0.28, t: 'triangle', v: 0.028 }, { f: 130.8, d: 0.28, t: 'triangle', v: 0.026 }, { f: 123.5, d: 0.32, t: 'triangle', v: 0.028 }, { f: 98.0, d: 0.36, t: 'triangle', v: 0.030 },
        { f: 0, d: 0.22, t: 'sine', v: 0 }, { f: 146.8, d: 0.28, t: 'sine', v: 0.024 }, { f: 138.6, d: 0.30, t: 'sine', v: 0.024 }, { f: 110.0, d: 0.38, t: 'triangle', v: 0.030 }, { f: 0, d: 0.26, t: 'sine', v: 0 }
      ]},
      { name: 'Пульс руин', ms: 280, notes: [
        { f: 82.4, d: 0.24, t: 'sawtooth', v: 0.016 }, { f: 98.0, d: 0.24, t: 'triangle', v: 0.026 }, { f: 110.0, d: 0.28, t: 'triangle', v: 0.028 }, { f: 82.4, d: 0.32, t: 'sawtooth', v: 0.016 },
        { f: 0, d: 0.20, t: 'sine', v: 0 }, { f: 164.8, d: 0.24, t: 'sine', v: 0.022 }, { f: 155.6, d: 0.28, t: 'sine', v: 0.022 }, { f: 130.8, d: 0.34, t: 'triangle', v: 0.028 }, { f: 0, d: 0.24, t: 'sine', v: 0 }
      ]}
    ],

    stop() {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }
      this.mode = null;
    },

    playMode(newMode) {
      // В бою фоновая музыка Поселения/Рейда строго выключается
      if (STIKS.db && STIKS.db.session && STIKS.db.session.combat) {
        this.stop();
        return;
      }
      if (!this.on) {
        this.stop();
        return;
      }
      if (this.mode === newMode && this.timer) return;

      this.stop();
      this.mode = newMode;
      this.step = 0;

      const list = newMode === 'settlement' ? this.SETTLEMENT_TRACKS : this.RAID_TRACKS;
      const tr = list[Math.floor(Math.random() * list.length)];
      if (!tr) return;

      this.timer = setInterval(() => {
        if (!this.on || (STIKS.db && STIKS.db.session && STIKS.db.session.combat)) {
          this.stop();
          return;
        }
        const ctx = STIKS._getAudioCtx();
        if (!ctx) return;
        const note = tr.notes[this.step % tr.notes.length];
        this.step++;
        if (note && note.f > 0) {
          const now = ctx.currentTime;
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = note.t;
          o.frequency.setValueAtTime(note.f, now);
          g.gain.setValueAtTime(note.v, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + note.d);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(now);
          o.stop(now + note.d + 0.01);
        }
      }, tr.ms);
    },

    toggle() {
      this.on = !this.on;
      const btn = document.getElementById('btn-ambient-bgm');
      if (btn) btn.textContent = this.on ? '🎶 Фон: ВКЛ' : '🔇 Фон: ВЫКЛ';
      if (!this.on) {
        this.stop();
      } else if (document.getElementById('stiks-settlement-modal')) {
        this.playMode('settlement');
      } else if (STIKS.db && STIKS.db.session && !STIKS.db.session.combat && !STIKS.lobbyPaused) {
        this.playMode('raid');
      }
    }
  };

  // 1. Кнопка «🎶 Фон: ВКЛ/ВЫКЛ» в верхней панели
  const origEnsure = STIKS.ensureStaticLabels.bind(STIKS);
  STIKS.ensureStaticLabels = function() {
    origEnsure();
    const topBar = document.querySelector('.top-controls');
    if (topBar && !document.getElementById('btn-ambient-bgm')) {
      const b = document.createElement('button');
      b.id = 'btn-ambient-bgm';
      b.type = 'button';
      b.className = 'btn';
      b.style.cssText = 'border-color:#64748b;color:#cbd5e1;';
      b.textContent = STIKS.ambientAudio.on ? '🎶 Фон: ВКЛ' : '🔇 Фон: ВЫКЛ';
      b.onclick = () => STIKS.ambientAudio.toggle();
      topBar.appendChild(b);
    }
  };

  // 2. Автозапуск спокойной темы при открытии Поселения и остановка при выходе
  const origRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    origRenderSett(lastMsg);
    this.ambientAudio.playMode('settlement');
  };

  const origCloseSett = STIKS.closeSettlement.bind(STIKS);
  STIKS.closeSettlement = function() {
    this.ambientAudio.stop();
    origCloseSett();
  };

  // 3. Автозапуск мрачной темы в Рейде и принудительная остановка при входе в бой и паузе
  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origRenderGame();
    const s = this.db && this.db.session;
    if (s && s.combat) this.ambientAudio.stop();
    else if (s && !this.lobbyPaused) this.ambientAudio.playMode('raid');
  };

  const origRenderCombat = STIKS.renderCombat.bind(STIKS);
  STIKS.renderCombat = function() {
    this.ambientAudio.stop();
    origRenderCombat();
  };

  const origPause = STIKS.pauseToLobby.bind(STIKS);
  STIKS.pauseToLobby = function() {
    this.ambientAudio.stop();
    origPause();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ: СКРЕББЕР (СУПЕРЭЛИТА x1.5) СТРОГО НА ДУБЛЕ 1-1 В «ПЕКЛЕ»
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS || !CORE) return;

  // 1. В «Пекле» ставим модификатор +2, чтобы 9-й ранг в обычных пачках был Суперэлитой
  const origLaunch = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunch(dKey);
    if (dKey === 'hell' && this.db && this.db.session) {
      this.db.session.diffMod = 2;
      this.saveDB();
    }
  };

  // 2. Перехватываем дубль 1-1 в «Пекле» для спавна Скреббера (Суперэлита x1.5)
  const origStart = CORE.startFromHero.bind(CORE);
  CORE.startFromHero = function(hero, enemiesRaw, zId) {
    const s = STIKS.db && STIKS.db.session;
    const isHellOneOne = Boolean(
      s && s.diffKey === 'hell' &&
      Array.isArray(enemiesRaw) && enemiesRaw.length === 1 &&
      enemiesRaw[0] && Number(enemiesRaw[0].rank) === 9 && !enemiesRaw[0].isHuman
    );

    if (isHellOneOne) {
      const superElite = this.Z_RANKS[9] || { hp: 600, agi: 2563, dmg: 554, maxLvl: 70 };
      enemiesRaw[0] = Object.assign({}, enemiesRaw[0], {
        name: '👑 Скреббер',
        rank: 9,
        isScrubber: true,
        lvl: Math.round((superElite.maxLvl || 70) * 1.5),
        hp: Math.round((superElite.hp || 600) * 1.5),
        maxHp: Math.round((superElite.hp || 600) * 1.5),
        dmg: Math.round((superElite.dmg || 554) * 1.5),
        agi: Math.round((superElite.agi || 2563) * 1.5)
      });
    }

    const st = origStart(hero, enemiesRaw, zId);
    if (isHellOneOne && st && st.enemies && st.enemies[0]) {
      st.enemies[0].isScrubber = true;
      st.enemies[0].agi = enemiesRaw[0].agi;
      STIKS.log('👑 КОШМАР УЛЬЯ! Выпал дубль [1-1] — перед вами СКРЕББЕР (ОЗ: ' + st.enemies[0].hp + ', Урон: ' + st.enemies[0].dmg + ')!');
    }
    return st;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p5: КАРТОЧКА СКРЕББЕРА В ДНЕВНИКЕ И ПРОСМОТР КАРТИНОК ПО КЛИКУ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  // 1. Всплывающее окно крупного просмотра портретов в Дневнике
  STIKS.showCodexZoom = function(src, title) {
    if (!src) return;
    const old = document.getElementById('stiks-codex-zoom-modal');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'stiks-codex-zoom-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(3,5,8,0.95);z-index:9980;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;font-family:monospace;color:#f1f5f9;cursor:pointer;';
    ov.onclick = function() { ov.remove(); };
    ov.innerHTML = `<div style="max-width:92vw;max-height:86dvh;background:#140e12;border:2px solid #f59e0b;border-radius:10px;padding:12px;text-align:center;box-shadow:0 0 24px rgba(0,0,0,0.9);">` +
      `<div style="color:#fbbf24;font-weight:bold;font-size:13px;margin-bottom:8px;">${title || 'Просмотр'}</div>` +
      `<img src="${src}" style="max-width:85vw;max-height:68dvh;object-fit:contain;border-radius:6px;background:#1c1417;border:1px solid #5c2828;display:block;margin:0 auto;">` +
      `<div style="color:#94a3b8;font-size:10.5px;margin-top:8px;">Нажмите в любое место, чтобы закрыть</div></div>`;
    document.body.appendChild(ov);
  };

  // 2. Авто-открытие карточки Скреббера (scrubber) при встрече в бою или находке по 6-6
  if (CORE && typeof CORE.startFromHero === 'function') {
    const origStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const st = origStart(hero, enemiesRaw, zId);
      if (Array.isArray(enemiesRaw) && enemiesRaw.some(e => e && (e.isScrubber || String(e.name || '').includes('Скреббер')))) {
        STIKS.unlockCodexItem('creatures', 'scrubber');
      }
      return st;
    };
  }

  const origLog = STIKS.log.bind(STIKS);
  STIKS.log = function(m) {
    if (typeof m === 'string' && m.includes('Скреббер') && m.includes('ДУБЛЬ')) {
      this.unlockCodexItem('creatures', 'scrubber');
    }
    origLog(m);
  };

  // 3. Добавляем карточку Скреббера в «Твари» и вешаем клик для увеличения на все картинки Дневника
  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const ov = document.getElementById('stiks-p26-overlay');
    if (!ov) return;

    const curTab = tab || 'gifts';
    const st = this.syncCodexFromRoster();
    const body = ov.children[0] && ov.children[0].children[1];
    if (!body) return;

    if (curTab === 'creatures') {
      const scrubOpen = st.creatures.includes('scrubber');
      const se = (CORE && CORE.Z_RANKS && CORE.Z_RANKS[9]) || { hp: 600, agi: 2563, dmg: 554, maxLvl: 70 };
      const sHp = Math.round(se.hp * 1.5), sDmg = Math.round(se.dmg * 1.5), sAgi = Math.round(se.agi * 1.5), sLvl = Math.round(se.maxLvl * 1.5);
      const pic = this.getZombieRankImg(9);

      if (!scrubOpen) {
        body.innerHTML += `<div style="display:flex;gap:10px;align-items:center;background:#0f1118;border:1px dashed #eab308;border-radius:6px;padding:8px;margin-bottom:6px;opacity:0.75;">` +
          `<div style="width:46px;height:52px;background:#140e0e;border:1px solid #eab308;border-radius:6px;display:flex;align-items:center;justify-content:center;color:#eab308;font-size:18px;">👑</div>` +
          `<div><b style="color:#eab308;">🔒 [БОСС ПЕКЛА (ДУБЛЬ 1-1): НЕИЗВЕСТНО]</b><div style="font-size:10px;color:#94a3b8;">Выбросите дубль 1-1 в режиме «Пекло».</div></div></div>`;
      } else {
        body.innerHTML += `<div style="display:flex;gap:10px;align-items:center;background:#221318;border:1px solid #eab308;border-radius:6px;padding:8px;margin-bottom:6px;">` +
          `<img src="${pic}" style="width:46px;height:52px;object-fit:contain;background:#1f1618;border:1px solid #eab308;border-radius:6px;">` +
          `<div style="flex:1;"><b style="color:#fde047;font-size:12px;">👑 Босс Пекла: Скреббер</b> <span style="color:#cbd5e1;font-size:10px;">(Ур.${sLvl} • Дубль 1-1)</span>` +
          `<div style="font-size:10.5px;color:#e2e8f0;margin:2px 0;">❤️ ОЗ: <b>${sHp}</b> | ⚔️ Урон: <b>${sDmg}</b> | 🤸 Ловк: <b>${sAgi}</b></div>` +
          `<div style="font-size:10px;color:#fbbf24;">💎 Добыча: 4096+ 💎, Горох (512+ шт.), ⚪ Белый жемчуг</div></div></div>`;
      }
    }

    // Делаем все открытые изображения в Дневнике кликабельными для увеличения
    body.querySelectorAll('img').forEach(img => {
      img.style.cursor = 'zoom-in';
      img.title = 'Нажмите, чтобы увеличить';
      img.onclick = function(e) {
        if (e) e.stopPropagation();
        const card = img.parentElement;
        const bTag = card && card.querySelector('b');
        const label = bTag ? bTag.textContent : 'Изображение';
        STIKS.showCodexZoom(img.getAttribute('src'), label);
      };
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p7: СВИТА ИИ, ЖОПАКУСЬ ДЛЯ СПУТНИКОВ, ОПИСАНИЕ ЖЕМЧУГА И РАНГ ЛУТА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  function getEscorts(p) {
    if (!p) return [];
    if (p.escortNpc && !Array.isArray(p.escortSquad)) {
      p.escortSquad = [p.escortNpc];
      delete p.escortNpc;
    }
    if (!Array.isArray(p.escortSquad)) p.escortSquad = [];
    return p.escortSquad;
  }

  function calcSquadReward(squad) {
    let totalVal = 0;
    (squad || []).forEach(npc => {
      (npc.loot || []).forEach(it => {
        totalVal += STIKS.calcItemPrice(it, null) * Math.max(1, Number(it.q || 1));
      });
    });
    return totalVal > 0 ? Math.max(1, Math.ceil(totalVal / 3)) : 0;
  }

  // 1. Свита ИИ-спутников (до 5 чел., доступно и живым, и заражённым)
  const origRenderExtras = STIKS.renderGameExtras.bind(STIKS);
  STIKS.renderGameExtras = function(p, s, aInfo) {
    let html = origRenderExtras(p, s, aInfo);
    if (s && s.humanEncounter) {
      const targetBtn = `onclick="STIKS.resolveHumanEncounter('pass')">🚶 Пройти мимо</button>`;
      const escortBtn = `onclick="STIKS.resolveHumanEncounter('escort')" style="flex:1;border-color:#4ade80;color:#86efac;">🤝 В свиту</button>` +
        `<button class="btn btn-primary" style="flex:1;" ` + targetBtn;
      html = html.replace(`style="flex:1;" ` + targetBtn, escortBtn);
    }
    const sq = getEscorts(p);
    if (sq.length) {
      const itemsCnt = sq.reduce((sum, n) => sum + (n.loot || []).reduce((a, it) => a + (Number(it.q) || 1), 0), 0);
      const estReward = calcSquadReward(sq);
      const names = sq.map(n => `${n.name}(Ур.${n.lvl})`).join(', ');
      const bar = `<div style="background:#132118;border:1px solid #4ade80;padding:5px 8px;border-radius:4px;font-size:10.5px;color:#bbf7d0;">` +
        `<div style="display:flex;justify-content:space-between;"><b>🐕 Свита (${sq.length}/5)</b><span style="color:#fde047;">Добыча: ${itemsCnt} шт. (~${estReward} 💎)</span></div>` +
        `<div style="color:#86efac;margin-top:2px;">${names}</div></div>`;
      html = bar + html;
    }
    return html;
  };

  const origResolveHuman = STIKS.resolveHumanEncounter.bind(STIKS);
  STIKS.resolveHumanEncounter = function(action) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const enc = s && s.humanEncounter;

    if (action === 'escort' && p && enc) {
      const sq = getEscorts(p);
      if (sq.length >= 5) {
        this.log('⚠️ Свита заполнена (максимум 5 спутников)! Выведите отряд с локации.');
        return;
      }
      s.humanEncounter = null;
      s.zombies = (s.zombies || []).filter(z => z.id !== enc.zId);
      const npcLvl = Math.max(1, Number(enc.lvl) || 1);
      const maxHp = 25 + npcLvl * 6;
      sq.push({ name: enc.name, arch: enc.arch, lvl: npcLvl, hp: maxHp, maxHp, dmg: 5 + Math.floor(npcLvl * 1.5), loot: [] });
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`🐕 ${enc.name} (Ур.${npcLvl}) принят в свиту (${sq.length}/5)!`);
      if (this.renderGame) this.renderGame();
      return;
    }
    origResolveHuman(action);
  };

  // 2. Обыск нычки всей свитой ПОСЛЕ героя + расчёт награды 1/3 при выходе
  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const hadAp = p ? p.stepsLeft : 0;
    origSearchCell(onMove);

    const sq = getEscorts(p);
    if (p && sq.length && hadAp >= 3 && p.stepsLeft < hadAp) {
      const cell = s.grid[p.y][p.x];
      const cats = ['weapon', 'armor', 'supply'];
      sq.forEach(npc => {
        if (Math.floor(Math.random() * 6) + 1 >= 3) {
          const found = this.genClusterItem(cell.lootType || cats[Math.floor(Math.random() * 3)], cell.domCal || '12g');
          if (found) {
            npc.loot = this.stackInventory([...(npc.loot || []), found]);
            this.log(`🐕 Спутник <b>${npc.name}</b> дообыскал клетку: ${found.n}.`);
          }
        }
      });
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };

  // Удар всей свиты в бою
  if (UI && CORE) {
    const origActAttack = UI.actAttack.bind(UI);
    UI.actAttack = async function() {
      await origActAttack();
      const st = CORE.state;
      const p = st && st.player && st.player.heroRef;
      const sq = getEscorts(p);
      if (!st || st.finished || !sq.length) return;

      for (let i = 0; i < sq.length; i++) {
        const alive = (st.enemies || []).filter(e => !e.dead);
        if (!alive.length) break;
        const npc = sq[i];
        const trg = alive[0];
        const d = Math.max(1, npc.dmg + Math.floor(Math.random() * 4));
        trg.hp = Math.max(0, trg.hp - d);
        if (trg.hp <= 0) trg.dead = true;
        this.log(`🐕 Спутник <b>${npc.name}</b> бьёт <b>${trg.name}</b>: <b>-${d}</b>${trg.dead ? ' 💀' : ''}`);
      }
      this.renderStage();
      this.checkBattleEnd();
    };
  }

  // 3. Проверка ЖОПАКУСЯ между заражённым героем и спутниками-людьми в свите + выход с локации
  const origZhopakus = STIKS.checkZhopakusOnTurnEnd.bind(STIKS);
  STIKS.checkZhopakusOnTurnEnd = function(p, s) {
    origZhopakus(p, s);
    const isInf = Boolean(p && (p.asInfected || p.isInfected) && !p.isKvaz);
    const sq = getEscorts(p);
    if (!isInf || !sq.length) return;

    const d1 = Math.floor(Math.random() * 6) + 1, d2 = Math.floor(Math.random() * 6) + 1;
    if (d1 === d2) this.playDoubleSound();
    if (d1 === 1 && d2 === 1) {
      const sk = Math.random() < 0.5 ? 'spi' : 'int';
      this.grantActionXp(p, sk, 3);
      this.log(`🧊 [1-1] Выдержка рядом со свитой людей! ${p.name}: +3 к ${sk === 'spi' ? 'Духу' : 'Интеллекту'}.`);
    } else if (d1 === 6 && d2 === 6) {
      const trg = sq[0];
      const dmg = Math.max(3, Math.round(3 + (Number(p.stats.str) || 10) * 0.3));
      trg.hp = Math.max(0, trg.hp - dmg);
      this.log(`🦷 [6-6] ЖОПАКУСЬ СПУТНИКА! ${p.name} вцепился в ${trg.name} на -${dmg} ОЗ!` + this.renderZhopakusSVG(p.name, trg.name, dmg));
      if (trg.hp <= 0) {
        sq.shift();
        this.log(`💀 Спутник ${trg.name} не пережил укус и погиб!`);
      }
    }
  };

  const origStepPlayer = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const willExit = p && (p.x + dx < 0 || p.x + dx > 59 || p.y + dy < 0 || p.y + dy > 59);
    const sq = getEscorts(p);
    if (willExit && p && sq.length) {
      const reward = calcSquadReward(sq);
      const cnt = sq.length;
      p.escortSquad = [];
      if (reward > 0) {
        p.spores = p.sporans = this._cleanSporans(p) + reward;
        this.log(`🎉 Свита (${cnt} чел.) выведена! Ваша доля 1/3 от собранного ими лута: <b>+${reward} 💎</b>!`);
      }
    }
    origStepPlayer(dx, dy);
  };

  // 4. Масштабирование ранга лута на карте по сложности локации
  const origGenCluster = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    const item = origGenCluster(cat, domCal);
    const s = this.db && this.db.session;
    if (!item || !s) return item;
    const dk = String(s.diffKey || 'start').toLowerCase();
    const minRank = dk === 'hell' ? 4 : (dk === 'hard' ? 3 : (dk === 'norm' || dk === 'easy' ? 2 : 1));
    const curRank = Math.max(1, Number(item.rank || 1));
    if (curRank < minRank) {
      const scale = Math.pow(1.6, minRank - curRank);
      item.rank = minRank;
      if (item.cls) item.cls = minRank;
      if (item.a) item.a = Math.round(item.a * scale);
      if (item.dmg) item.dmg = Math.round(item.dmg * scale);
      if (item.d) item.d = Math.round(item.d * scale);
      if (item.def) item.def = Math.round(item.def * scale);
      if (item.heal) item.heal = Math.round(item.heal * scale);
      if (item.bag) item.bag = Math.round(item.bag * scale);
      item.n = `${item.n} [Ур.локации P${minRank}]`;
    }
    return item;
  };

  // 5. Уточняем шансы обращения в описании жемчуга в Дневнике
  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const ov = document.getElementById('stiks-p26-overlay');
    if (ov && (tab === 'rules')) {
      const body = ov.children[0] && ov.children[0].children[1];
      if (body) {
        body.innerHTML = body.innerHTML.replace(
          '⚫ Чёрный (+10 ур. к Дару, 25% шанс стать Квазом), 🔴 Красный (+5 ур. к Дару, 8% шанс стать Квазом)',
          '⚫ Чёрный (+10 ур. к Дару, риск мутации: 25% Кваз / 5% Заражённый), 🔴 Красный (+5 ур. к Дару, риск мутации: 8% Кваз / 2% Заражённый)'
        );
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p8: ПЕРЕЛИВ ПРИ МАКСИМАЛЬНОМ УРОВНЕ ДАРА (50% СТАТЫ / 50% НОВЫЙ ДАР)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // Единая функция перелива при попытке поднять уже максимальный Дар/ветку
  STIKS.handleGiftCapOverflow = function(hero, gainLvl) {
    if (!hero) return '';
    this.bindHeroCompat(hero);
    hero.gifts = hero.gifts || {};
    const db = this.DARS || {};
    const addAmt = Math.max(1, Number(gainLvl) || 1);

    // 50% шанс: +20 к Духу и +20 к Интеллекту
    if (Math.random() < 0.50) {
      hero.stats.int = this._round100((hero.stats.int || 10) + 20);
      hero.stats.spi = this._round100((hero.stats.spi || 10) + 20);
      const msg = `✨ ПЕРЕЛИВ СИЛЫ УЛЬЯ (кап Дара): Интеллект +20, Дух +20!`;
      this.log(msg);
      return msg;
    }

    // 50% шанс: открытие нового Дара или новой ветки уровня = gainLvl
    const candidates = [];
    const newGift = this._pickWeightedRootGift(hero);
    if (newGift) candidates.push({ kind: 'new_gift', meta: newGift });

    Object.keys(hero.gifts).forEach(gid => {
      const gMeta = db[gid];
      if (!gMeta) return;
      const ownedBrs = hero.gifts[gid].branches || {};
      (gMeta.branches || []).forEach(b => {
        if (!ownedBrs[b.id]) candidates.push({ kind: 'new_branch', gid, gMeta, bMeta: b });
      });
    });

    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick.kind === 'new_gift') {
        const cap = pick.meta.cap || 30;
        const startL = Math.min(cap, addAmt);
        const anchor = this.calcAnchorMana(hero, pick.meta.mana1 || 0);
        hero.gifts[pick.meta.id] = { lvl: startL, level: startL, manaAnchor: anchor, branches: {} };
        const msg = `🧬 ПЕРЕЛИВ СИЛЫ УЛЬЯ (кап Дара): пробуждён новый Дар «${pick.meta.name}» (${startL} ур.)!`;
        this.log(msg);
        return msg;
      } else {
        const startL = Math.min(30, addAmt);
        const anchor = this.calcAnchorMana(hero, pick.bMeta.mana1 || 0);
        hero.gifts[pick.gid].branches = hero.gifts[pick.gid].branches || {};
        hero.gifts[pick.gid].branches[pick.bMeta.id] = { lvl: startL, level: startL, manaAnchor: anchor };
        const msg = `🧬 ПЕРЕЛИВ СИЛЫ УЛЬЯ (кап Дара): открыта ветка «${pick.bMeta.name}» (${pick.gMeta.name}, ${startL} ур.)!`;
        this.log(msg);
        return msg;
      }
    }

    // Если открыты абсолютно все Дары и ветви — отдаём в +20 Инт/Дух
    hero.stats.int = this._round100((hero.stats.int || 10) + 20);
    hero.stats.spi = this._round100((hero.stats.spi || 10) + 20);
    const msg = `✨ ПЕРЕЛИВ СИЛЫ УЛЬЯ (все Дары на максимуме): Интеллект +20, Дух +20!`;
    this.log(msg);
    return msg;
  };

  // 1. Перехватываем рулетку пробуждения (жемчуг, пороги уровней)
  const origRollRoulette = STIKS.rollHiveRoulette.bind(STIKS);
  STIKS.rollHiveRoulette = function(hero, source, baseStartLvl) {
    if (!hero) return origRollRoulette(hero, source, baseStartLvl);
    const db = this.DARS || {};
    const rootIds = Object.keys(hero.gifts || {}).filter(id => db[id]);
    const isThreshold = (source === 'threshold');
    const gainLvl = isThreshold ? 1 : (source === 'white' ? 30 : (source === 'black' ? 10 : (source === 'red' ? 5 : 7)));

    // Если у героя есть Дары и все выбранные/существующие уже упёрлись в кап
    const allMaxed = rootIds.length > 0 && rootIds.every(gid => {
      const gMeta = db[gid];
      const cap = (gMeta && gMeta.cap) || 30;
      const rootMax = Number(hero.gifts[gid].lvl || 1) >= cap;
      const brs = Object.keys(hero.gifts[gid].branches || {});
      const brsMax = brs.every(bk => Number(hero.gifts[gid].branches[bk].lvl || 1) >= 30);
      return rootMax && brsMax;
    });

    if (allMaxed && !this._pickWeightedRootGift(hero)) {
      const msg = this.handleGiftCapOverflow(hero, gainLvl);
      this.recalcLevel(hero);
      this.normalizePlayerStats(hero);
      return { type: 'overflow', msg };
    }

    const beforeLvls = {};
    rootIds.forEach(gid => {
      beforeLvls[gid] = Number(hero.gifts[gid].lvl || 1);
      Object.keys(hero.gifts[gid].branches || {}).forEach(bk => {
        beforeLvls[gid + ':' + bk] = Number(hero.gifts[gid].branches[bk].lvl || 1);
      });
    });

    const res = origRollRoulette(hero, source, baseStartLvl);
    if (res && res.type === 'grow' && res.giftId) {
      const key = res.branchKey ? (res.giftId + ':' + res.branchKey) : res.giftId;
      const gMeta = db[res.giftId];
      const cap = res.branchKey ? 30 : ((gMeta && gMeta.cap) || 30);
      if ((beforeLvls[key] || 1) >= cap) {
        res.msg = this.handleGiftCapOverflow(hero, gainLvl);
        this.recalcLevel(hero);
        this.normalizePlayerStats(hero);
      }
    }
    return res;
  };

  // 2. Перехватываем Знахаря в Поселении при попытке поднять уже максимальный Дар
  if (STIKS.settlement && typeof STIKS.settlement.visit === 'function') {
    const origVisit = STIKS.settlement.visit.bind(STIKS.settlement);
    STIKS.settlement.visit = function(hero, placeId) {
      if (placeId === 'shaman' && hero && hero.gifts) {
        const db = STIKS.DARS || {};
        const gKeys = Object.keys(hero.gifts).filter(id => db[id]);
        if (gKeys.length > 0 && gKeys.every(id => Number(hero.gifts[id].lvl || 1) >= ((db[id] && db[id].cap) || 30))) {
          const res = origVisit(hero, placeId);
          if (res && res.ok) {
            const ovMsg = STIKS.handleGiftCapOverflow(hero, 1);
            STIKS.recalcLevel(hero);
            STIKS.normalizePlayerStats(hero);
            STIKS.saveDB();
            res.report += ' ' + ovMsg;
          }
          return res;
        }
      }
      return origVisit(hero, placeId);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p8: ПЕРЕЛИВ ПРИ МАКСИМАЛЬНОМ УРОВНЕ ДАРА (ЖЕМЧУГ, ЗНАХАРЬ, ГОРОХ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // Единая механика перелива при попадании повышения на максимальный Дар/ветку
  STIKS.handleGiftCapOverflow = function(hero, gainLvl) {
    if (!hero) return '';
    this.bindHeroCompat(hero);
    hero.gifts = hero.gifts || {};
    const db = this.DARS || {};
    const addAmt = Math.max(1, Number(gainLvl) || 1);

    // 50% шанс: +20 к Интеллекту и +20 к Духу
    if (Math.random() < 0.50) {
      hero.stats.int = this._round100((hero.stats.int || 10) + 20);
      hero.stats.spi = this._round100((hero.stats.spi || 10) + 20);
      const msg = `✨ ПЕРЕЛИВ СИЛЫ УЛЬЯ (Дар на максимуме): Интеллект +20, Дух +20!`;
      this.log(msg);
      return msg;
    }

    // 50% шанс: открытие нового Дара или новой ветки уровня = gainLvl
    const candidates = [];
    const newGift = this._pickWeightedRootGift(hero);
    if (newGift) candidates.push({ kind: 'new_gift', meta: newGift });

    Object.keys(hero.gifts).forEach(gid => {
      const gMeta = db[gid];
      if (!gMeta) return;
      const ownedBrs = hero.gifts[gid].branches || {};
      (gMeta.branches || []).forEach(b => {
        if (!ownedBrs[b.id]) candidates.push({ kind: 'new_branch', gid, gMeta, bMeta: b });
      });
    });

    if (candidates.length > 0) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      if (pick.kind === 'new_gift') {
        const cap = pick.meta.cap || 30;
        const startL = Math.min(cap, addAmt);
        const anchor = this.calcAnchorMana(hero, pick.meta.mana1 || 0);
        hero.gifts[pick.meta.id] = { lvl: startL, level: startL, manaAnchor: anchor, branches: {} };
        const msg = `🧬 ПЕРЕЛИВ СИЛЫ УЛЬЯ (Дар на максимуме): пробуждён новый Дар «${pick.meta.name}» (${startL} ур.)!`;
        this.log(msg);
        return msg;
      } else {
        const startL = Math.min(30, addAmt);
        const anchor = this.calcAnchorMana(hero, pick.bMeta.mana1 || 0);
        hero.gifts[pick.gid].branches = hero.gifts[pick.gid].branches || {};
        hero.gifts[pick.gid].branches[pick.bMeta.id] = { lvl: startL, level: startL, manaAnchor: anchor };
        const msg = `🧬 ПЕРЕЛИВ СИЛЫ УЛЬЯ (Дар на максимуме): открыта ветка «${pick.bMeta.name}» (${pick.gMeta.name}, ${startL} ур.)!`;
        this.log(msg);
        return msg;
      }
    }

    hero.stats.int = this._round100((hero.stats.int || 10) + 20);
    hero.stats.spi = this._round100((hero.stats.spi || 10) + 20);
    const msg = `✨ ПЕРЕЛИВ СИЛЫ УЛЬЯ (все Дары на максимуме): Интеллект +20, Дух +20!`;
    this.log(msg);
    return msg;
  };

  // 1. Перехват рулетки пробуждения (жемчуг, пороги уровней)
  const origRollRoulette = STIKS.rollHiveRoulette.bind(STIKS);
  STIKS.rollHiveRoulette = function(hero, source, baseStartLvl) {
    if (!hero) return origRollRoulette(hero, source, baseStartLvl);
    const db = this.DARS || {};
    const rootIds = Object.keys(hero.gifts || {}).filter(id => db[id]);
    const isThreshold = (source === 'threshold');
    const gainLvl = isThreshold ? 1 : (source === 'white' ? 30 : (source === 'black' ? 10 : (source === 'red' ? 5 : 7)));

    const beforeLvls = {};
    rootIds.forEach(gid => {
      beforeLvls[gid] = Number(hero.gifts[gid].lvl || 1);
      Object.keys(hero.gifts[gid].branches || {}).forEach(bk => {
        beforeLvls[gid + ':' + bk] = Number(hero.gifts[gid].branches[bk].lvl || 1);
      });
    });

    const res = origRollRoulette(hero, source, baseStartLvl);
    if (res && res.type === 'grow' && res.giftId) {
      const key = res.branchKey ? (res.giftId + ':' + res.branchKey) : res.giftId;
      const gMeta = db[res.giftId];
      const cap = res.branchKey ? 30 : ((gMeta && gMeta.cap) || 30);
      if ((beforeLvls[key] || 1) >= cap) {
        res.msg = this.handleGiftCapOverflow(hero, gainLvl);
        this.recalcLevel(hero);
        this.normalizePlayerStats(hero);
      }
    }
    return res;
  };

  // 2. Перехват Знахаря в Поселении при попадании на максимальный Дар
  if (STIKS.settlement && typeof STIKS.settlement.visit === 'function') {
    const origVisit = STIKS.settlement.visit.bind(STIKS.settlement);
    STIKS.settlement.visit = function(hero, placeId) {
      const db = STIKS.DARS || {};
      const before = {};
      if (placeId === 'shaman' && hero && hero.gifts) {
        Object.keys(hero.gifts).forEach(id => { before[id] = Number(hero.gifts[id].lvl || 1); });
      }
      const res = origVisit(hero, placeId);
      if (placeId === 'shaman' && res && res.ok && hero && hero.gifts) {
        const hitMax = Object.keys(before).some(id => {
          const cap = (db[id] && db[id].cap) || 30;
          return before[id] >= cap && Number(hero.gifts[id].lvl || 1) >= cap && !Object.keys(before).some(k => Number(hero.gifts[k].lvl || 1) > before[k]);
        });
        if (hitMax) {
          const ovMsg = STIKS.handleGiftCapOverflow(hero, 1);
          STIKS.recalcLevel(hero);
          STIKS.normalizePlayerStats(hero);
          STIKS.saveDB();
          res.report += ' ' + ovMsg;
        }
      }
      return res;
    };
  }

  // 3. Перехват поедания «Гороха» при попадании повышения на максимальный Дар
  const origEquipFromInv = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    const nm = it ? String(it.n || it.name || '').toLowerCase() : '';
    const isPeas = Boolean(it && (it.isPeas || nm.includes('горох')));

    if (!isPeas || !p || !p.gifts) return origEquipFromInv(idx);

    const db = this.DARS || {};
    const curLvl = Number(p.lvl || 0);
    const prevCount = (p._peasState && p._peasState.lvl === curLvl) ? p._peasState.count : 0;
    const addLvl = (prevCount + 1 <= 3) ? 1 : 2;
    const before = {};
    Object.keys(p.gifts).forEach(id => { before[id] = Number(p.gifts[id].lvl || 1); });

    origEquipFromInv(idx);

    // Если горошина съелась (не нажали Отмену) и ни один Дар не вырос (попало в максимальный)
    const afterCount = (p._peasState && p._peasState.lvl === curLvl) ? p._peasState.count : 0;
    if (afterCount > prevCount) {
      const anyGrew = Object.keys(before).some(id => Number(p.gifts[id].lvl || 1) > before[id]);
      const hasMaxed = Object.keys(before).some(id => before[id] >= ((db[id] && db[id].cap) || 30));
      if (!anyGrew && hasMaxed) {
        this.handleGiftCapOverflow(p, addLvl);
        this.recalcLevel(p);
        this.normalizePlayerStats(p);
        this.syncHeroProfile(p);
        this.saveDB();
        if (this.renderGame) this.renderGame();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p9a: КАРТОЧКИ ПОЗОРА, ВЫСОКИЕ РАНГИ (P3–P5) И ПОЧИНКА АПТЕЧЕК
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Расширенный пул карточек Позора (слот talisman / амулет позора)
  STIKS.SHAME_CARDS = [
    { n: '🤡 Дуршлаг «Защита от 5G»', cat: 'talisman', slot: 'talisman', shame: true, rank: 1, d: 1, spi: -1, w: 0.4, desc: 'Дырявый алюминиевый дуршлаг на ремешке. Позор на весь кластер (-1 Дух, +1 защита).' },
    { n: '🩲 Кружевные труселя СТИКСа', cat: 'talisman', slot: 'talisman', shame: true, rank: 1, agi: 1, spi: -2, w: 0.1, desc: 'Трофей из забытого чемодана. Стыдно, но не жмёт (+1 Ловкость, -2 Дух).' },
    { n: '🐰 Ободок с розовыми ушками', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spd: 2, spi: -2, w: 0.2, desc: 'Плюшевые ушки зайчика. Хочется бежать быстрее, чтобы никто не увидел (+2 Скорость, -2 Дух).' },
    { n: '🦆 Надувной круг «Уточка»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, d: 4, agi: -1, w: 0.6, desc: 'Ярко-жёлтый детский круг на поясе. Смягчает удары (+4 защита, -1 Ловкость).' },
    { n: '🍼 Слюнявчик «Мамин пирожок»', cat: 'talisman', slot: 'talisman', shame: true, rank: 3, end: 3, spi: -3, w: 0.2, desc: 'Клеёнчатый нагрудник с мишкой. Напоминает о доме (+3 Выносливость, -3 Дух).' },
    { n: '🔔 Ошейник с бубенчиком', cat: 'talisman', slot: 'talisman', shame: true, rank: 3, str: 4, spi: -3, w: 0.3, desc: 'Звенит при каждом шаге, бесит хозяина до ярости (+4 Сила, -3 Дух).' },
    { n: '👑 Корона из фольги «Царь Пекла»', cat: 'talisman', slot: 'talisman', shame: true, rank: 4, str: 5, end: 5, spi: -5, w: 0.3, desc: 'Мятая фольга на голове. Вызывает истерический хохот врагов (+5 Сила, +5 Вын, -5 Дух).' }
  ];

  // 2. Расширенный каталог карточек высоких рангов (P3–P5) и исправной медицины
  STIKS.EXTENDED_CARDS = [
    // Медицина (гарантированное лечение)
    { n: '🩹 Индивидуальный перевязочный пакет', cat: 'med', rank: 1, heal: 22, w: 0.15, desc: 'Останавливает кровотечение и лечит +22 ОЗ.' },
    { n: '💊 Аптечка автомобильная ФЭСТ', cat: 'med', rank: 1, heal: 40, w: 0.5, desc: 'Базовый набор медикаментов: восстанавливает +40 ОЗ.' },
    { n: '💉 Тактическая аптечка IFAK', cat: 'med', rank: 2, heal: 75, stamina: 15, w: 0.6, desc: 'Полевой комплект рейдеров: +75 ОЗ и +15 Бодрости.' },
    { n: '🧬 Инъектор «Регенератор-М»', cat: 'med', rank: 3, heal: 140, stamina: 30, w: 0.25, desc: 'Стимулятор на базе спорового экстракта: +140 ОЗ и +30 Бодрости.' },
    { n: '🧪 Эликсир «Живая кровь Улья»', cat: 'med', rank: 4, heal: 260, stamina: 50, mana: 25, w: 0.3, desc: 'Редчайший состав Внешников: +260 ОЗ, +50 Бодрости, +25 Маны.' },
    { n: '💎 Ампула «Феникс-5»', cat: 'med', rank: 5, heal: 500, stamina: 100, mana: 50, w: 0.2, desc: 'Мгновенная регенерация тканей: +500 ОЗ, +100 Бодрости, +50 Маны.' },

    // Высокоранговое оружие (P3–P5)
    { n: '🪓 Титановый топор лесоруба', cat: 'melee', slot: 'melee', rank: 3, a: 28, w: 1.9, desc: 'Лёгкий и смертоносный клинок 3-го ранга (+28 урон).' },
    { n: '⚔️ Мачете из кости Рубера', cat: 'melee', slot: 'melee', rank: 4, a: 55, w: 2.4, desc: 'Выточено из хитина Рубера 4-го ранга (+55 урон).' },
    { n: '🗡️ Клинок Скреббера', cat: 'melee', slot: 'melee', rank: 5, a: 110, w: 2.8, desc: 'Абсолютное холодное оружие 5-го ранга (+110 урон).' },
    { n: '🔫 Пулемёт ПКМ «Печенег»', cat: 'weapon', slot: 'main', rank: 3, a: 42, cal: '762', w: 8.2, desc: 'Тяжёлый пулемёт подавления 3-го ранга (+42 урон).' },
    { n: '🔫 Автомат АШ-12 (12.7 мм)', cat: 'weapon', slot: 'main', rank: 4, a: 78, cal: '12g', w: 5.5, desc: 'Крупнокалиберный штурмовой комплекс 4-го ранга (+78 урон).' },
    { n: '⚡ Импульсная винтовка Внешников', cat: 'weapon', slot: 'main', rank: 5, a: 150, cal: '762', w: 4.8, desc: 'Оружие зачистки Пекла 5-го ранга (+150 урон).' },

    // Высокоранговая броня, щиты и рюкзаки (P3–P5)
    { n: '🛡️ Тяжёлый бронекостюм «Алтын-М»', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 34, w: 12.0, desc: 'Штурмовая броня 3-го класса (+34 защита).' },
    { n: '🛡️ Экзоскелет «Монолит-4»', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 65, bag: 20, w: 14.5, desc: 'Силовой каркас 4-го ранга (+65 защита, +20 кг груза).' },
    { n: '🛡️ Броня Внешников «Эгида-5»', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 120, w: 11.0, desc: 'Композитная броня высшего тира (+120 защита).' },
    { n: '🛡️ Баллистический щит «Крепость»', cat: 'armor', slot: 'side', rank: 4, d: 45, w: 9.5, desc: 'Тяжёлый штурмовой щит 4-го ранга (+45 защита в левую руку).' },
    { n: '🎒 Экспедиционный баул Внешников (+45 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 45, w: 1.8, desc: 'Огромный армейский баул (+45 кг к грузоподъёмности).' },
    { n: '🎒 Грави-ранец Улья (+70 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 70, w: 1.5, desc: 'Аномальный контейнер 5-го ранга (+70 кг к грузоподъёмности).' }
  ];

  // 3. Единый генератор подробного описания любой карточки
  STIKS.describeItem = function(it) {
    if (!it) return '';
    const r = this.resolveItemRank(it);
    const parts = [`Ранг P${r}`];
    const atk = Number(it.a || it.dmg || 0);
    const def = Number(it.d || it.def || 0);
    const heal = Number(it.heal || it.hp || it.val || it.restore || 0);
    const food = Number(it.food || 0);
    const water = Number(it.water || 0);
    const stam = Number(it.stamina || 0);
    const bag = Number(it.bag || it.cap || 0);
    const w = Number(it.w !== undefined ? it.w : (it.weight || 0));

    if (atk > 0) parts.push(`⚔️ Урон +${atk}`);
    if (def > 0) parts.push(`🛡️ Защита +${def}`);
    if (heal > 0) parts.push(`❤️ Лечение +${heal} ОЗ`);
    if (food > 0) parts.push(`🍖 Сытость +${food}`);
    if (water > 0) parts.push(`💧 Жажда +${water}`);
    if (stam > 0) parts.push(`⚡ Бодрость +${stam}`);
    if (bag > 0) parts.push(`🎒 Груз +${bag} кг`);
    if (it.alcohol) parts.push('🍾 Алкоголь (для Живчика)');
    if (it.shame) parts.push('🤡 Карточка Позора');
    ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(sk => {
      const names = { str: 'Сил', agi: 'Ловк', spd: 'Скор', end: 'Вын', int: 'Инт', spi: 'Дух' };
      if (Number(it[sk])) parts.push(`${names[sk]} ${it[sk] > 0 ? '+' : ''}${it[sk]}`);
    });
    parts.push(`⚖️ ${w} кг`);
    return (it.desc ? it.desc + ' • ' : '') + parts.join(' | ');
  };

  // 4. Починка использования ВСЕХ видов аптечек и стимуляторов (любые поля heal/hp/val/restore)
  const origEquipFromInv = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (!p || !it) return origEquipFromInv(idx);

    const nm = String(it.n || it.name || '').toLowerCase();
    const isMedLike = (it.cat === 'med' || it.cat === 'heal' || it.type === 'med' || /аптеч|бинт|стимулятор|таблет|ипп|эликсир|инъектор|ампул|феникс|ифак/.test(nm));
    if (isMedLike) {
      this.normalizePlayerStats(p);
      if (p.hp >= p.maxHp && !it.stamina && !it.mana) {
        this.log(`❤️ Здоровье уже полное (${p.hp}/${p.maxHp}).`);
        return;
      }
      const rawHeal = Number(it.heal || it.hp || it.val || it.restore || it.recover || 0);
      const r = this.resolveItemRank(it);
      const healAmt = rawHeal > 0 ? rawHeal : (r === 1 ? 35 : (r === 2 ? 75 : (r === 3 ? 140 : 250)));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      if (it.stamina) p.stamina = Math.min(p.maxStamina, p.stamina + Number(it.stamina));
      if (it.mana) p.mana = Math.min(p.maxMana, p.mana + Number(it.mana));
      this.consumeInvOne(p, idx);
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`💊 Использовано [${it.n || it.name}]: ОЗ +${healAmt} (${p.hp}/${p.maxHp}).`);
      if (this.renderGame) this.renderGame();
      return;
    }

    origEquipFromInv(idx);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p9b: ПРИВЯЗКА ПОЗОРА И P3–P5 В ЛУТ/ЛАВКУ + ПОДРОБНЫЙ ИНТЕРФЕЙС
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Учёт статов и защиты от надетой карточки Позора / талисмана (talisman)
  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    if (p && p.slots && p._lastTalismanUid !== (p.slots.talisman && p.slots.talisman.n)) {
      if (p._appliedTalBonus && p.stats) {
        Object.keys(p._appliedTalBonus).forEach(k => { p.stats[k] = this._round100((p.stats[k] || 10) - p._appliedTalBonus[k]); });
      }
      p._appliedTalBonus = {};
      const tal = p.slots.talisman;
      if (tal && p.stats) {
        ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => {
          if (Number(tal[k])) {
            p.stats[k] = this._round100((p.stats[k] || 10) + Number(tal[k]));
            p._appliedTalBonus[k] = Number(tal[k]);
          }
        });
      }
      p._lastTalismanUid = tal ? tal.n : null;
    }
    origNormalize(p);
  };

  if (global.STIKS_COMBAT_CORE && typeof global.STIKS_COMBAT_CORE.startFromHero === 'function') {
    const origStart = global.STIKS_COMBAT_CORE.startFromHero.bind(global.STIKS_COMBAT_CORE);
    global.STIKS_COMBAT_CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const st = origStart(hero, enemiesRaw, zId);
      const tal = hero && hero.slots && hero.slots.talisman;
      if (st && st.player && tal && Number(tal.d || tal.def)) {
        st.player.armFlat += Number(tal.d || tal.def || 0);
      }
      return st;
    };
  }

  // 2. Включаем карточки Позора и высокие ранги (P3–P5) в лут на карте
  const origGenCluster = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    const s = this.db && this.db.session;
    const dk = String((s && s.diffKey) || 'start').toLowerCase();
    const minRank = dk === 'hell' ? 4 : (dk === 'hard' ? 3 : (dk === 'norm' || dk === 'easy' ? 2 : 1));

    // 14% шанс найти карточку Позора в нычке
    if (Array.isArray(this.SHAME_CARDS) && Math.random() < 0.14) {
      const pool = this.SHAME_CARDS.filter(x => x.rank <= Math.max(2, minRank));
      const pick = (pool.length ? pool : this.SHAME_CARDS)[Math.floor(Math.random() * (pool.length || this.SHAME_CARDS.length))];
      return Object.assign({}, pick, { q: 1 });
    }

    // Расширенный каталог карточек (включая высокие P3–P5 и исправленные аптечки)
    if (Array.isArray(this.EXTENDED_CARDS) && Math.random() < 0.55) {
      const targetSlot = cat === 'weapon' ? ['main', 'side', 'melee'] : (cat === 'armor' ? ['armor', 'bag', 'side'] : []);
      const filtered = this.EXTENDED_CARDS.filter(x => {
        const matchCat = cat === 'supply' ? x.cat === 'med' : targetSlot.includes(x.slot);
        return matchCat && x.rank >= minRank;
      });
      if (filtered.length) {
        const pick = filtered[Math.floor(Math.random() * filtered.length)];
        return Object.assign({}, pick, { q: 1 });
      }
    }

    return origGenCluster(cat, domCal);
  };

  // 3. Добавляем высокие карточки (P3–P5) и карточки Позора в Лавку
  const origEnsureStock = STIKS.ensureTraderStock.bind(STIKS);
  STIKS.ensureTraderStock = function(hr) {
    const stock = origEnsureStock(hr);
    if (!Array.isArray(stock)) return stock;
    const lvl = Number((hr && hr.lvl) || 0);
    const desiredRank = lvl >= 40 ? 5 : (lvl >= 25 ? 4 : (lvl >= 12 ? 3 : 2));

    if (Array.isArray(this.EXTENDED_CARDS) && !stock.some(x => x && Number(x.rank) >= desiredRank)) {
      const high = this.EXTENDED_CARDS.filter(x => Number(x.rank) >= desiredRank);
      if (high.length) {
        const p1 = high[Math.floor(Math.random() * high.length)];
        stock.unshift(Object.assign({ q: 1 }, p1));
      }
    }
    if (Array.isArray(this.SHAME_CARDS) && !stock.some(x => x && x.shame)) {
      const sh = this.SHAME_CARDS[Math.floor(Math.random() * this.SHAME_CARDS.length)];
      if (sh) stock.push(Object.assign({ q: 1 }, sh));
    }
    return stock;
  };

  // 4. Подробное описание каждой карточки в Рюкзаке и Лавке
  const origRenderEquip = STIKS.renderEquipModal.bind(STIKS);
  STIKS.renderEquipModal = function(p) {
    let html = origRenderEquip(p);
    if (!p || !Array.isArray(p.inv)) return html;
    p.inv.forEach((it, idx) => {
      const desc = this.describeItem(it);
      const needle = `onclick="STIKS.equipFromInv(${idx})"`;
      const pos = html.indexOf(needle);
      if (pos !== -1) {
        const rowStart = html.lastIndexOf('<div style="display:flex;', pos);
        if (rowStart !== -1) {
          const badge = `<div style="font-size:9.5px;color:#94a3b8;padding-bottom:3px;border-bottom:1px solid #2b1515;">${desc}</div>`;
          html = html.slice(0, rowStart) + html.slice(rowStart).replace('</div></div>', '</div></div>' + badge);
        }
      }
    });
    return html;
  };

  const origRenderShop = STIKS.renderShopModal.bind(STIKS);
  STIKS.renderShopModal = function() {
    origRenderShop();
    const modal = document.getElementById('stiks-shop-modal');
    const hr = this.findHeroByUid(this.shopHeroUid);
    if (!modal || !hr) return;

    const stock = this.ensureTraderStock(hr);
    stock.forEach((it, idx) => {
      const btn = modal.querySelector(`button[onclick="STIKS.buyTraderItem(${idx})"]`);
      const row = btn && btn.parentNode && btn.parentNode.parentNode;
      if (row) {
        const info = document.createElement('div');
        info.style.cssText = 'font-size:9.5px;color:#94a3b8;padding:2px 0 4px 0;';
        info.textContent = this.describeItem(it);
        row.parentNode.insertBefore(info, row.nextSibling);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

// [Очищено: логика ОХ перенесена в Патч №1]

// ============================================================================
// ПАТЧ v1.9.0-p11: ПАМЯТКА ОБ ОБЫСКЕ И СБОРЕ СПОРАНОВ ВО ВКЛАДКЕ «ПРАВИЛА»
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const ov = document.getElementById('stiks-p26-overlay');
    if (!ov) return;

    const curTab = tab || 'gifts';
    if (curTab === 'rules') {
      const body = ov.children[0] && ov.children[0].children[1];
      if (!body) return;

      const hintCard = `<div style="background:#161822;border:1px solid #475569;border-radius:6px;padding:9px;margin-bottom:6px;">` +
        `<b style="color:#fbbf24;">🔍 4. Обыск нычек и сбор споранов</b>` +
        `<div style="font-size:11px;margin-top:4px;color:#e2e8f0;line-height:1.45;">` +
        `• <b>Обыск клетки (3 ОХ):</b> нажимайте «🔍 Поиск (3)» на клетках с лутом (🔫, 🛡️, 🎒, 💎) или в руинах. Обыск повышает <b>Интеллект</b>, даже если нычка пуста. Если с вами идёт <b>свита спутников</b>, они дообыскивают клетку следом за вами.<br>` +
        `• <b>Сбор споранов (1 ОХ):</b> после победы над заражёнными 2-го ранга и выше спораны падают на текущую клетку. Нажмите <b>«💎 Собрать»</b> (1 ОХ) <b>до того, как уйдёте с клетки</b> — при шаге в сторону несобранные спораны теряются! В рюкзаке спораны весят <b>0 кг</b>.` +
        `</div></div>`;

      body.innerHTML += hintCard;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p12: АБСОЛЮТНО СТАБИЛЬНЫЕ ЦЕНЫ В БЛОКЕ РАБОТ И ОТДЫХА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.settlement) return;

  const origRun = STIKS.settlement.runBuildingTask.bind(STIKS.settlement);
  STIKS.settlement.runBuildingTask = function(bId) {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    const b = this.BUILDINGS[bId];
    if (!hr || !b) return origRun(bId);
    STIKS.normalizePlayerStats(hr);

    if (Number(hr.settlementFine || 0) > 0) {
      STIKS.renderSettlementModal(`🚨 Охрана не пускает в «${b.title}»! Сначала оплатите штраф (${hr.settlementFine} 💎).`);
      return;
    }

    const realCost = b.cost > 0 ? b.cost : 0;
    if (realCost > 0 && STIKS._cleanSporans(hr) < realCost) {
      STIKS.renderSettlementModal(`⚠️ Недостаточно споранов для «${b.title}» (нужно ${realCost} 💎).`);
      return;
    }

    if (b.gain > 0) {
      const foodCost = Math.ceil(hr.maxFood * 0.34);
      const stamCost = Math.ceil(hr.maxStamina * 0.34);
      if ((hr.food || 0) < foodCost || (hr.stamina || 0) < stamCost) {
        STIKS.renderSettlementModal(`⚠️ Слишком голоден или вымотан для смены! Нужно минимум ${foodCost} Сытости и ${stamCost} Бодрости.`);
        return;
      }
    }

    if (typeof STIKS.playWorkSound === 'function') STIKS.playWorkSound(b.sfx);
    this.showClaimCard(hr, b, realCost);
  };

  STIKS.settlement.openBuildingCard = function(bId) {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    const b = this.BUILDINGS[bId];
    if (!hr || !b) return;
    const actTxt = b.cost > 0 ? `Войти (-${b.cost} 💎)` : `Выйти на смену (+${b.gain} 💎)`;
    this.showCompactCard(b.title, b.desc, actTxt, () => this.runBuildingTask(bId));
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p13: ГАРАНТИРОВАННЫЙ БЕЛЫЙ ЖЕМЧУГ С СКРЕББЕРА В ПЕКЛЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const origOnBsimVictory = STIKS._onBsimVictory.bind(STIKS);
  STIKS._onBsimVictory = function(st) {
    origOnBsimVictory(st);

    const p = st && st.player && st.player.heroRef;
    const enemies = (st && st.enemies) || [];
    if (!p || !enemies.length) return;

    let whiteCount = 0;
    enemies.forEach(en => {
      if (en && !en.isHuman && (en.isScrubber || String(en.name || '').includes('Скреббер'))) {
        whiteCount++;
      }
    });

    if (whiteCount > 0) {
      p.inv.push({
        n: '⚪ Белый жемчуг Улья',
        cat: 'supply',
        slot: 'use',
        pearl: 'white',
        rank: 4,
        w: 0.1,
        q: whiteCount
      });
      p.inv = this.stackInventory(p.inv);
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`⚪ С поверженного Скреббера добыт Белый жемчуг Улья (${whiteCount} шт.)!`);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p14: ЭВОЛЮЦИЯ ЧЕРЕЗ 3 СТУПЕНИ, «ЛЕГЕНДАРНЫЙ» И УЖАС УЛЬЯ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  function showLegendModal(title, borderCol, textHtml) {
    if (typeof document === 'undefined' || !document.body) return;
    const old = document.getElementById('stiks-legend-event-modal');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-legend-event-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,5,8,0.94);z-index:9970;display:flex;align-items:center;justify-content:center;padding:14px;font-family:monospace;color:#f1f5f9;';
    ov.innerHTML = `<div style="width:100%;max-width:400px;background:#140e14;border:2px solid ${borderCol};border-radius:10px;padding:14px;">` +
      `<div style="text-align:center;font-weight:bold;font-size:14px;color:${borderCol};margin-bottom:8px;">${title}</div>` +
      `<div style="font-size:11.5px;line-height:1.45;margin-bottom:12px;">${textHtml}</div>` +
      `<button class="btn btn-primary" style="width:100%;padding:8px;" onclick="document.getElementById('stiks-legend-event-modal').remove()">Принять судьбу Улья ▶</button></div>`;
    document.body.appendChild(ov);
  }

  // 1. Отслеживание 3 ступеней и присвоение титула «Легендарный(ая)»
  STIKS.updateEvolutionStages = function(p) {
    if (!p) return;
    if (p.asInfected || p.isInfected) p.wasInfected = true;
    if (p.isKvaz) p.wasKvaz = true;
    if (!p.isInfected && !p.asInfected && !p.isKvaz && p.wasInfected && p.wasKvaz && !p.isLegendary) {
      p.isLegendary = true;
      const fem = this.isFem(p);
      this.unlockCodexItem('roles', fem ? 'legend_f' : 'legend_m');
      showLegendModal(
        fem ? '👑 ЛЕГЕНДАРНАЯ ВОИТЕЛЬНИЦА УЛЬЯ!' : '👑 ЛЕГЕНДАРНЫЙ ВОИН УЛЬЯ!',
        '#38bdf8',
        `${p.name} прошёл все три круга мутации Улья и вернул человеческий облик!<br><br><i>«Вот он — реальный ужас Улья!»</i>`
      );
    }
  };

  // Сохранение повышенных коэффициентов заражённого после поднятия в Кваза/Легендарного
  const origGrantXp = STIKS.grantActionXp.bind(STIKS);
  STIKS.grantActionXp = function(p, statKey, baseDelta) {
    if (p && p.keepInfectedMult && !p.isInfected && !p.asInfected) {
      const infMult = (this.ARCHETYPES && this.ARCHETYPES.infected && this.ARCHETYPES.infected.mult[statKey]) || 1;
      const curKey = p.isKvaz ? 'kvaz' : p.arch;
      const curMult = (this.ARCHETYPES && this.ARCHETYPES[curKey] && this.ARCHETYPES[curKey].mult[statKey]) || 1;
      if (infMult > curMult) baseDelta = baseDelta * (infMult / Math.max(0.2, curMult));
    }
    return origGrantXp(p, statKey, baseDelta);
  };

  // 2. Портреты Легендарных в Личном деле и в Бою
  const origResolvePortrait = STIKS.resolvePortrait.bind(STIKS);
  STIKS.resolvePortrait = function(p) {
    if (p && p.isLegendary && !p.isKvaz && !p.isInfected && !p.asInfected) {
      return this.isFem(p) ? 'img/Legen_girl.jpg' : 'img/Legen_man.jpg';
    }
    return origResolvePortrait(p);
  };

  if (CORE && typeof CORE.startFromHero === 'function') {
    const origStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const st = origStart(hero, enemiesRaw, zId);
      if (hero && hero.isLegendary && !hero.isKvaz && !hero.isInfected && !hero.asInfected && st && st.player) {
        st.player.img = STIKS.isFem(hero) ? 'img/LG_battle.png' : 'img/LM_battle.png';
      }
      return st;
    };
  }

  // 3. Новая логика Жемчуга: Заражённый -> Кваз -> Человек + проверка Духа 50/50 для Легендарного
  STIKS.usePearl = function(p, color) {
    if (!p) return;
    this.bindHeroCompat(p);
    const c = String(color || '').toLowerCase();
    const fem = this.isFem(p);

    if (c === 'white' || c === 'белый') {
      if (p.asInfected || p.isInfected) {
        p.wasInfected = p.wasKvaz = p.keepInfectedMult = true;
        p.isInfected = p.asInfected = false;
        p.isKvaz = true;
        if (p.origArch && p.origArch !== 'infected') p.arch = p.origArch;
        this.log(`⚪ Первая Белая жемчужина подняла ${p.name} до разумного Кваза! Коэффициенты роста сохранены, доступ к вещам и Лавке открыт.`);
        this.rollHiveRoulette(p, 'white', 30);
      } else if (p.isKvaz) {
        p.wasKvaz = true;
        p.isKvaz = false;
        if (p.origArch && p.origArch !== 'infected' && p.origArch !== 'kvaz') p.arch = p.origArch;
        this.log(`⚪ Вторая Белая жемчужина полностью очистила кровь ${p.name}, вернув облик человека!`);
        this.updateEvolutionStages(p);
        this.rollHiveRoulette(p, 'white', 30);
      } else {
        this.log(`⚪ Белый жемчуг пробудил в ${p.name} высшую силу Улья!`);
        this.rollHiveRoulette(p, 'white', 30);
      }
      this.recalcLevel(p); this.normalizePlayerStats(p);
      return;
    }

    const isBlack = (c === 'black' || c === 'черный' || c === 'чёрный');
    // Заражённый НЕ может стать Квазом от Чёрного/Красного жемчуга
    if (p.asInfected || p.isInfected) {
      p.wasInfected = true;
      this.rollHiveRoulette(p, isBlack ? 'black' : 'red', isBlack ? 10 : 5);
      this.recalcLevel(p); this.normalizePlayerStats(p);
      return;
    }

    const r = Math.random() * 100;
    const kvazChance = isBlack ? 25 : 8;
    const infChance = isBlack ? 5 : 2;
    const triggered = !p.isKvaz && (r < kvazChance + infChance);

    if (triggered && p.isLegendary) {
      if (Math.random() < 0.50) {
        p.stats.int = this._round100((p.stats.int || 10) + 50);
        p.stats.spi = this._round100((p.stats.spi || 10) + 50);
        showLegendModal(
          '⚡ ТРИУМФ ВОЛИ ЛЕГЕНДЫ!',
          '#38bdf8',
          `Чёрная кровь Улья попыталась разорвать разум ${p.name}, но закалённый дух укротил мутацию! Облик сохранён: <b>Интеллект +50, Дух +50</b>!`
        );
      } else {
        const toKvaz = r < kvazChance;
        ['str', 'agi', 'spd', 'end'].forEach(k => { p.stats[k] = (p.stats[k] || 10) + 100; });
        if (toKvaz) { p.isKvaz = p.wasKvaz = true; }
        else { p.asInfected = p.isInfected = p.wasInfected = true; p.arch = 'infected'; }
        const formName = toKvaz ? (fem ? 'Легендарная Кваз' : 'Легендарный Кваз') : (fem ? 'Легендарная Заражённая' : 'Легендарный Заражённый');
        showLegendModal(
          '🩸 ЗВЕРЬ ВЗЯЛ ВЕРХ!',
          '#ef4444',
          `Зов Улья оказался сильнее... Внутренний зверь разорвал оковы разума! ${p.name} обратился в форму <b>«${formName}»</b> (+100 ко всем физическим параметрам) и вынужден заново пройти долгий путь очищения!`
        );
      }
    } else if (!p.isKvaz && r < kvazChance) {
      p.isKvaz = p.wasKvaz = true;
      ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => { p.stats[k] = (p.stats[k] || 10) + 12; });
      this.log('☣️ МУТАЦИЯ: ' + p.name + ' стал КВАЗОМ!');
    } else if (!p.isKvaz && r < kvazChance + infChance) {
      p.asInfected = p.isInfected = p.wasInfected = true;
      p.arch = 'infected';
      this.log('🧟 ОБРАЩЕНИЕ: ' + p.name + ' стал ОСОБЫМ ЗАРАЖЁННЫМ!');
    }

    this.rollHiveRoulette(p, isBlack ? 'black' : 'red', isBlack ? 10 : 5);
    this.recalcLevel(p); this.normalizePlayerStats(p);
  };

  // 4. Синхронизация флагов эволюции и вывод звания «Легендарный(ая)» в Лобби, Профиле и Дневнике
  const origSync = STIKS.syncHeroProfile.bind(STIKS);
  STIKS.syncHeroProfile = function(pl) {
    const t = origSync(pl);
    if (pl && t) {
      ['wasInfected', 'wasKvaz', 'isLegendary', 'keepInfectedMult'].forEach(k => {
        if (pl[k]) t[k] = true;
      });
    }
    return t;
  };

  const origPull = STIKS.pullProfileToPlayer.bind(STIKS);
  STIKS.pullProfileToPlayer = function(pl) {
    origPull(pl);
    const t = pl && this.findHeroByUid(pl.uid);
    if (pl && t) {
      ['wasInfected', 'wasKvaz', 'isLegendary', 'keepInfectedMult'].forEach(k => {
        if (t[k]) pl[k] = true;
      });
    }
  };

  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const ov = document.getElementById('stiks-p26-overlay');
    if (!ov || (tab && tab !== 'roles')) return;
    const body = ov.children[0] && ov.children[0].children[1];
    if (!body) return;
    const st = this.syncCodexFromRoster();
    const legCards = [
      ['legend_m', 'img/Legen_man.jpg', '👑 Легендарный Выживший (Муж.)', 'Прошёл все 3 ступени Улья (Человек — Заражённый — Кваз — Человек). Вот он — реальный ужас Улья!'],
      ['legend_f', 'img/Legen_girl.jpg', '👑 Легендарная Выжившая (Жен.)', 'Прошла все 3 ступени Улья (Человек — Заражённая — Кваз — Человек). Вот он — реальный ужас Улья!']
    ];
    legCards.forEach(([id, src, title, desc]) => {
      if (st.roles.includes(id)) {
        body.innerHTML += `<div style="display:flex;gap:10px;align-items:center;background:#191426;border:1px solid #38bdf8;border-radius:6px;padding:8px;margin-bottom:6px;">` +
          `<img src="${src}" style="width:44px;height:52px;object-fit:cover;border-radius:4px;border:1px solid #38bdf8;cursor:zoom-in;" onclick="STIKS.showCodexZoom('${src}','${title}')">` +
          `<div style="flex:1;"><b style="color:#7dd3fc;font-size:12px;">${title}</b><div style="font-size:10.5px;color:#e2e8f0;margin-top:2px;">${desc}</div></div></div>`;
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p15: ОТОБРАЖЕНИЕ ПРИСТАВКИ «ЛЕГЕНДАРНЫЙ(АЯ)» В ЛОББИ, ПРОФИЛЕ И БОЮ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  STIKS.getHeroRoleTitle = function(hr) {
    if (!hr) return 'Выживший';
    if (hr.status === 'dead') return 'Погиб';
    const fem = this.isFem(hr);
    const pref = hr.isLegendary ? (fem ? 'Легендарная ' : 'Легендарный ') : '';

    if (hr.isKvaz) return pref + 'Кваз';
    if (hr.asInfected || hr.isInfected || hr.arch === 'infected') {
      return pref + (fem ? 'Особая заражённая' : 'Особый заражённый');
    }
    const archs = this.ARCHETYPES || {};
    if ((hr.lvl || 0) >= 2 && archs[hr.arch]) {
      return pref + archs[hr.arch].name;
    }
    return pref ? (pref + (fem ? 'Выжившая' : 'Выживший')) : (fem ? 'Жен.' : 'Муж.');
  };

  // 1. Отображение в списке бойцов в Лобби
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    const vp = document.getElementById('game-viewport');
    if (!vp) return;

    list.forEach(hr => {
      if (!hr || !hr.isLegendary || hr.status === 'dead') return;
      const roleTitle = this.getHeroRoleTitle(hr);
      vp.querySelectorAll('div').forEach(row => {
        if (row.children.length === 2 && row.firstElementChild && row.firstElementChild.innerHTML.includes(`<b>${hr.name}</b>`)) {
          row.firstElementChild.innerHTML = row.firstElementChild.innerHTML.replace(
            /\([^)]+\)/,
            `(<span style="color:#38bdf8;font-weight:bold;">${roleTitle}</span>)`
          );
        }
      });
    });
  };

  // 2. Отображение в Личном деле (в рейде)
  const origRenderExtras = STIKS.renderGameExtras.bind(STIKS);
  STIKS.renderGameExtras = function(p, s, aInfo) {
    let html = origRenderExtras(p, s, aInfo);
    if (this.profileOpen && p && p.isLegendary) {
      const roleTitle = this.getHeroRoleTitle(p);
      html = html.replace(
        /<div style="color:#d48a8a;margin-top:4px;">[^<]*<\/div>/,
        `<div style="color:#38bdf8;font-weight:bold;margin-top:4px;">👑 ${roleTitle}</div>`
      );
    }
    return html;
  };

  // 3. Отображение звания в боевой сцене
  if (CORE && typeof CORE.startFromHero === 'function') {
    const origStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const st = origStart(hero, enemiesRaw, zId);
      if (hero && hero.isLegendary && st && st.player) {
        st.player.name = '👑 ' + hero.name;
      }
      return st;
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p16a: БАЗА 17 АМУЛЕТОВ ПОЗОРА И ПРОВЕРКА АРХЕТИПА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.ARCH_SHAME_AMULETS = [
    { id: 'am_surgeon', req: 'surgeon', n: '🤡 Игрушечный стетоскоп «Доктор Плюшева»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.2, trig: 'atk', desc: 'Розовый пластиковый стетоскоп с мигающим сердечком.', log: 'Хирург с ледяным лицом прикладывает розовый пластиковый стетоскоп к груди мутанта и ставит диагноз «воспаление хитрости». Тварь впадает в ступор!' },
    { id: 'am_asiat', req: 'asiat', n: '👞 Связанные шнурками клоунские ботинки 59-го размера', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.9, trig: 'start', desc: 'Два огромных красно-жёлтых башмака на крепком шнурке.', log: 'Азиат с боевым кличем раскручивает гигантские башмаки как нунчаки, но один с громким писком прилетает ему же по лбу. Мутанты складываются пополам от дикого ржача!' },
    { id: 'am_schoolgirl', req: 'schoolgirl', n: '🍼 Рюкзачок с говорящим хомяком-повторюшкой', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.3, trig: 'hit', desc: 'Плюшевый грызун на лямке, записывающий любой рык.', log: 'Хомяк пискляво передразнивает рык мутанта. Тварь замирает и начинает неуверенно ощупывать собственную пасть!' },
    { id: 'am_nanny', req: 'nanny', n: '📣 Свисток физрука на радужном шнурке', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.1, trig: 'start', desc: 'Оглушительный пластиковый свисток кислотного цвета.', log: 'Воспитательница оглушительно свистит и грозит пальцем: «А ну марш в угол!». Даже элитник Улья вжимает голову в плечи!' },
    { id: 'am_alkash', req: 'alkash', n: '🪣 Пластиковое ведро-шапка «Король похмелья»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, d: 2, spi: -1, w: 0.4, trig: 'atk', desc: 'Синее строительное ведро с прорезями для глаз.', log: 'Алкаш бьёт себя кулаком по ведру на голове — гулкий звон резонирует с перегаром, пробуждая древнюю ярость берсерка!' },
    { id: 'am_cashier', req: 'cashier', n: '🏷️ Бейдж «Стажёр — Пятый год без отпуска»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.1, trig: 'hit', desc: 'Засаленный пластиковый бейджик с выцветшей лентой.', log: 'Кассирша медленно поднимает пустой, мёртвый взгляд из-под бейджа. У мутанта стынет кровь в жилах от такой безысходности!' },
    { id: 'am_gigolo', req: 'gigolo', n: '🩲 Леопардовые стринги с хоботком «Аполлон»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -2, w: 0.1, trig: 'start', desc: 'Эксклюзивное бельё с встроенной пищалкой.', log: 'Жиголо эффектно распахивает полы плаща, демонстрируя трофейный леопард с пищащим хоботком. Мутанты замирают с отвисшими челюстями!' },
    { id: 'am_tatan', req: 'tatan', n: '👡 Резиновый тапок «Прощай, молодость» на верёвочке', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.3, trig: 'hit', desc: 'Ортопедический тапок на резинке от трусов.', log: 'Удар сбивает с Татани любимый тапок! С диким рыком «ТЫ МНЕ ЕГО ТОЛЬКО ПОРВИ!» она обрушивает на врага всю мощь разъярённой фурии!' },
    { id: 'am_prof', req: 'prof', n: '🎓 Шапочка из фольги «Академик Улья»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, int: 1, spi: -2, w: 0.1, trig: 'atk', desc: 'Многослойная конструкция из пищевой фольги с антенной.', log: 'Профессор поправляет антенну на фольге и зачитывает мутанту лекцию о квантовой природе спорового распада. Мозг твари уходит в перезагрузку!' },
    { id: 'am_psih', req: 'psih', n: '🧸 Плюшевый мишка с оторванным ухом «Доктор Фрейд»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, spi: -1, w: 0.3, trig: 'start', desc: 'Потрёпанный медведь для следственных экспериментов.', log: 'Психолог протягивает мутанту потрёпанного медведя и ледяным тоном спрашивает: «Расскажи, где тётя трогала?». Тварь в ужасе пятится!' },
    { id: 'am_strip', req: 'strip', n: '🪠 Вантуз со стразами «Шест на выезд»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, agi: 1, spi: -2, w: 0.5, trig: 'atk', desc: 'Сантехнический вантуз, щедро уклеенный стразами.', log: 'Стриптизёрша с чпоком приклеивает блестящий вантуз к асфальту и исполняет вокруг него зажигательный пируэт. Мутант забывает, зачем нападал!' },
    { id: 'am_vet', req: 'vet', n: '🐕 Елизаветинский воротник «Конус стыда»', cat: 'talisman', slot: 'talisman', shame: true, rank: 2, d: 2, spi: -2, w: 0.4, trig: 'hit', desc: 'Прозрачный ветеринарный раструб на завязках.', log: 'Ветеринар застревает конусом в дверном проёме, озверевает от собственного позора и бросается в яростную контратаку!' },
    { id: 'am_kachok', req: 'kachok', n: '🦄 Гигантский «ЭТОТ САМЫЙ» на присоске (на лоб)', cat: 'talisman', slot: 'talisman', shame: true, rank: 3, str: 2, spi: -3, w: 0.6, trig: 'hit', desc: 'Упругий силиконовый таран на мощной вакуумной присоске.', log: 'Приклеенный ко лбу качка гигантский «ЭТОТ САМЫЙ» на присоске при замахе врага пружинит и бьёт атакующего прямо в глаз! Враг ослеплён и оглушён!' },
    { id: 'am_infected', req: 'infected', n: '🚽 Ободок от унитаза на шее (трофей Улья)', cat: 'talisman', slot: 'talisman', shame: true, rank: 3, d: 3, spi: -2, w: 1.2, trig: 'start', desc: 'Фаянсовое сиденье с крышкой, намертво севшее на плечи.', log: 'Заражённый грозно клацает челюстями сквозь фаянсовый ободок на шее. Вид «коронованного» мутанта вызывает у противников нервный тик!' },
    { id: 'am_kvaz', req: 'kvaz', n: '🍾 Тройной одеколон «Эликсир 1982»', cat: 'talisman', slot: 'talisman', shame: true, rank: 3, end: 2, spi: -2, w: 0.4, trig: 'atk', desc: 'Гранёный флакон выдержанного парфюма эпохи застоя.', log: 'Кваз случайно разбивает пузырёк на своей могучей груди — выдержанное облако спирта и хвои накрывает арену. Враг лупит вслепую, утирая едкие слёзы!' },
    { id: 'am_leg_m', req: 'legend_m', n: '🏋️ Легендарный эспандер Кегеля «Стальной хват»', cat: 'talisman', slot: 'talisman', shame: true, rank: 4, str: 4, spi: -3, w: 0.7, trig: 'start', desc: 'Титановый тренажёр с тугой пружиной от танка.', log: 'Легендарный воин с суровым лицом сжимает титановый тренажёр с лязгом капкана. Самый матёрый враг понимает, что с этим психом лучше не связываться!' },
    { id: 'am_leg_f', req: 'legend_f', n: '👑 Легендарный страпон «Власть матриарха»', cat: 'talisman', slot: 'talisman', shame: true, rank: 4, str: 4, spi: -3, w: 0.8, trig: 'start', desc: 'Армированный кожаный трофей с заклёпками из титана.', log: 'Легендарная воительница с суровым видом поправляет ремни и угрожающе потрясает «трофеем» старого мира. Самый матёрый враг мгновенно теряет боевой дух!' }
  ];

  STIKS.SHAME_CARDS = STIKS.ARCH_SHAME_AMULETS;

  STIKS.canWearArchAmulet = function(hero, it) {
    if (!it || !it.req) return true;
    if (!hero) return false;
    const isInf = Boolean((hero.asInfected || hero.isInfected || hero.arch === 'infected') && !hero.isKvaz);
    const isKvaz = Boolean(hero.isKvaz);
    const isLeg = Boolean(hero.isLegendary && !isInf && !isKvaz);
    const fem = this.isFem(hero);

    if (it.req === 'infected') return isInf;
    if (it.req === 'kvaz') return isKvaz;
    if (it.req === 'legend_m') return isLeg && !fem;
    if (it.req === 'legend_f') return isLeg && fem;
    if (isInf || isKvaz) return false;
    return hero.arch === it.req;
  };

  const origEquip = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (p && it && it.req && !this.canWearArchAmulet(p, it)) {
      this.log(`🚫 ${p.name} вертит в руках «${it.n}» и брезгливо откладывает: «Не мой фасончик, эта дичь не для меня!»`);
      return;
    }
    origEquip(idx);
  };

  if (typeof STIKS.settEquipFromInv === 'function') {
    const origSettEq = STIKS.settEquipFromInv.bind(STIKS);
    STIKS.settEquipFromInv = function(idx) {
      const hr = this.findHeroByUid(this._settlementActiveUid);
      const it = hr && hr.inv && hr.inv[idx];
      if (hr && it && it.req && !this.canWearArchAmulet(hr, it)) {
        this.log(`🚫 ${hr.name} отказывается надевать «${it.n}» — амулет подходит только своему архетипу!`);
        return;
      }
      origSettEq(idx);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p16b: БОЕВЫЕ ТРИГГЕРЫ 17 АМУЛЕТОВ ПОЗОРА (ШАНС 25%)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!STIKS || !CORE || !UI) return;

  function fireShameAmulet(st, phase) {
    if (!st || st.finished || !st.player || !st.player.heroRef) return;
    const hero = st.player.heroRef;
    const tal = hero.slots && hero.slots.talisman;
    if (!tal || !tal.req || tal.trig !== phase) return;
    if (!STIKS.canWearArchAmulet(hero, tal)) return;
    if (Math.random() >= 0.25) return;

    const alive = (st.enemies || []).filter(e => !e.dead);
    if (!alive.length) return;
    const p = st.player;

    if (AUD) AUD.playSfx('shout');
    UI.showSkillBanner('🧿', tal.n, 'Амулет позора сработал!');

    if (tal.id === 'am_surgeon' || tal.id === 'am_prof') {
      const trg = alive[0];
      trg.debuff = Math.max(trg.debuff || 0, 2);
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '💫 УДИВЛЕНИЕ (-25%)', true);
    } else if (tal.id === 'am_asiat' || tal.id === 'am_gigolo') {
      alive.slice(0, 2).forEach(e => {
        e.stun = Math.max(e.stun || 0, 1);
        UI.popBack('u-' + e.id, false, '😂 СТУПОР (1х)', true);
      });
    } else if (tal.id === 'am_schoolgirl' || tal.id === 'am_strip' || tal.id === 'am_kachok') {
      const trg = alive[0];
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '💫 ОГЛУШЁН (1х)', true);
    } else if (tal.id === 'am_nanny' || tal.id === 'am_psih' || tal.id === 'am_leg_m' || tal.id === 'am_leg_f') {
      const top = alive.slice().sort((a, b) => b.rank - a.rank)[0];
      top.debuff = Math.max(top.debuff || 0, 2);
      UI.popBack('u-' + top.id, false, '😱 СТРАХ (-25%)', true);
    } else if (tal.id === 'am_alkash') {
      p.buff = Math.max(p.buff || 1, 1.5);
      const heal = Math.max(1, Math.round(p.maxHp * 0.10));
      p.hp = hero.hp = Math.min(p.maxHp, p.hp + heal);
      UI.popBack('u-player', true, `🔥 КУРАЖ (+${heal} ОЗ)`, true);
    } else if (tal.id === 'am_cashier') {
      const trg = alive[0];
      trg.dist = (trg.dist || 0) + 1;
      trg.debuff = Math.max(trg.debuff || 0, 2);
      UI.popBack('u-' + trg.id, false, '😱 ОТСТУПИЛ (-25%)', true);
    } else if (tal.id === 'am_tatan' || tal.id === 'am_vet') {
      p.buff = Math.max(p.buff || 1, tal.id === 'am_tatan' ? 1.45 : 1.35);
      UI.popBack('u-player', true, '😡 ЯРОСТЬ (+УРОН)', true);
    } else if (tal.id === 'am_infected') {
      alive.forEach(e => {
        if (e.rank < p.rank) { e.stun = Math.max(e.stun || 0, 1); UI.popBack('u-' + e.id, false, '😱 УЖАС (1х)', true); }
        else { e.debuff = Math.max(e.debuff || 0, 2); UI.popBack('u-' + e.id, false, '😂 ХОХОТ (-25%)', true); }
      });
    } else if (tal.id === 'am_kvaz') {
      const trg = alive[0];
      trg.stun = Math.max(trg.stun || 0, 1);
      UI.popBack('u-' + trg.id, false, '🤢 СЛЁЗЫ (ПРОМАХ)', true);
    }

    UI.log(`🧿 <b>[${tal.n}]</b>: ${tal.log}`);
  }

  const origStart = CORE.startFromHero.bind(CORE);
  CORE.startFromHero = function(hero, enemiesRaw, zId) {
    const st = origStart(hero, enemiesRaw, zId);
    setTimeout(() => fireShameAmulet(CORE.state, 'start'), 150);
    return st;
  };

  const origActAttack = UI.actAttack.bind(UI);
  UI.actAttack = async function() {
    fireShameAmulet(CORE.state, 'atk');
    await origActAttack();
    if (CORE.state && CORE.state.player) CORE.state.player.buff = 1;
  };

  const origRunEnemies = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    const hpBefore = st && st.player ? st.player.hp : 0;
    await origRunEnemies();
    if (CORE.state && !CORE.state.finished) {
      if (CORE.state.player.hp < hpBefore) fireShameAmulet(CORE.state, 'hit');
      fireShameAmulet(CORE.state, 'start');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p17a: ПАСХАЛКА «ЯИЧНИЦА» В ЦЕНТРЕ ПЕКЛА И «ОМЛЕТ ОТ АЗАМАТА»
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Генерация особой нычки «Яичница» (🍳) в центре «Пекла» (30:30 ± 2 кл.)
  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || dKey !== 'hell' || !Array.isArray(s.grid)) return;

    const firstHell = !localStorage.getItem('stiks_azamat_hell_seen');
    const spawnChance = firstHell ? 1.0 : 0.5;
    if (Math.random() >= spawnChance) return;

    localStorage.setItem('stiks_azamat_hell_seen', '1');
    for (let r = 0; r <= 3; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const cx = 30 + dx, cy = 30 + dy;
          if (s.grid[cy] && s.grid[cy][cx] && !s.grid[cy][cx].blocked) {
            s.grid[cy][cx].isAzamatEaster = true;
            s.grid[cy][cx].lootType = 'azamat';
            s.grid[cy][cx].valuable = true;
            s.grid[cy][cx].exhaust = 0;
            this.saveDB();
            return;
          }
        }
      }
    }
  };

  // 2. Отрисовка значка 🍳 в центре карты
  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origRenderGame();
    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat) return;
    const p = s.players.at(s.activeIdx);
    if (!p) return;

    const mapGrid = vp.querySelector('div[style*="repeat(11,1fr)"]');
    if (!mapGrid) return;
    let idx = 0;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const gx = p.x + dx, gy = p.y + dy;
        const cellDiv = mapGrid.children[idx++];
        if (cellDiv && s.grid[gy] && s.grid[gy][gx] && s.grid[gy][gx].isAzamatEaster) {
          if (!(p.x === gx && p.y === gy)) {
            cellDiv.style.background = '#2b2110';
            cellDiv.style.border = '1px solid #f59e0b';
            cellDiv.textContent = '🍳';
          }
        }
      }
    }
  };

  // 3. Применение «Омлета от Азамата»: +1 ур. к случайному Дару без риска мутации
  const origEquip = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (!p || !it || !it.isAzamatOmelet) return origEquip(idx);

    this.consumeInvOne(p, idx);
    this.normalizePlayerStats(p);
    p.food = p.maxFood;
    p.hp = Math.min(p.maxHp, p.hp + 50);

    const db = this.DARS || {};
    p.gifts = p.gifts || {};
    const owned = Object.keys(p.gifts).filter(id => db[id]);
    const allPool = Object.keys(db).filter(id => {
      const isInf = Boolean((p.isInfected || p.asInfected) && !p.isKvaz);
      return p.isKvaz ? true : (isInf ? db[id].pool === 'infected' : db[id].pool === 'human');
    });

    if (owned.length > 0 && (Math.random() < 0.65 || owned.length >= allPool.length)) {
      const pickId = owned[Math.floor(Math.random() * owned.length)];
      const meta = db[pickId];
      const cap = meta.cap || 30;
      const curL = Number(p.gifts[pickId].lvl || 1);
      if (curL >= cap) {
        this.handleGiftCapOverflow(p, 1);
      } else {
        p.gifts[pickId].lvl = p.gifts[pickId].level = curL + 1;
        this.log(`🍳 Омлет от Азамата усвоен! Дар «${meta.name}» безопасно усилен до Ур.${curL + 1}!`);
      }
    } else if (allPool.length > 0) {
      const closed = allPool.filter(id => !p.gifts[id]);
      const newId = (closed.length ? closed : allPool)[Math.floor(Math.random() * (closed.length || allPool.length))];
      const meta = db[newId];
      p.gifts[newId] = { lvl: 1, level: 1, manaAnchor: this.calcAnchorMana(p, meta.mana1 || 0), branches: {} };
      this.log(`🍳 Омлет от Азамата пробудил новый Дар: «${meta.name}» (Ур.1) без всякого риска мутации!`);
    }

    this.recalcLevel(p); this.normalizePlayerStats(p); this.syncHeroProfile(p); this.saveDB();
    if (this.renderGame) this.renderGame();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p17b: ПОРТРЕТ ПОВАРА АЗАМАТА, ФЕСТИВАЛИ БЛЮД И НАГРАДА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function getAzamatSvg() {
    return '<svg viewBox="0 0 220 150" width="100%" style="max-width:220px;background:#1a120d;border:1px solid #f59e0b;border-radius:8px;display:block;margin:0 auto 8px auto;">' +
      '<rect width="220" height="150" fill="#1c130e"/>' +
      '<path d="M72 36 C64 20, 92 14, 110 22 C128 14, 156 20, 148 36 L142 52 L78 52 Z" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>' +
      '<rect x="78" y="46" width="64" height="10" rx="3" fill="#e2e8f0"/>' +
      '<ellipse cx="110" cy="78" rx="28" ry="30" fill="#e8b896"/>' +
      '<circle cx="99" cy="73" r="3.5" fill="#1e293b"/><circle cx="121" cy="73" r="3.5" fill="#1e293b"/>' +
      '<path d="M93 66 Q99 63 105 66 M115 66 Q121 63 127 66" stroke="#1e293b" stroke-width="2.5" fill="none"/>' +
      '<path d="M94 86 Q110 80 126 86 Q118 93 110 88 Q102 93 94 86 Z" fill="#1e293b"/>' +
      '<path d="M101 94 Q110 101 119 94" stroke="#7c2d12" stroke-width="2.5" fill="none"/>' +
      '<path d="M58 150 C64 114, 156 114, 162 150 Z" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2"/>' +
      '<ellipse cx="168" cy="118" rx="28" ry="8" fill="#334155" stroke="#94a3b8" stroke-width="2"/>' +
      '<line x1="125" y1="124" x2="142" y2="120" stroke="#475569" stroke-width="5" stroke-linecap="round"/>' +
      '<ellipse cx="168" cy="116" rx="18" ry="4" fill="#fef08a"/><circle cx="168" cy="115" r="5" fill="#f59e0b"/>' +
      '</svg>';
  }

  STIKS.showAzamatModal = function(p) {
    if (!p || typeof document === 'undefined' || !document.body) return;
    const old = document.getElementById('stiks-azamat-modal');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'stiks-azamat-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,4,3,0.94);z-index:9985;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#fef3c7;';
    ov.innerHTML = `<div style="width:100%;max-width:410px;background:#1c1410;border:2px solid #f59e0b;border-radius:10px;padding:14px;">` +
      `<div style="text-align:center;color:#fbbf24;font-weight:bold;font-size:14px;margin-bottom:8px;">🍳 ПОЛЕВАЯ КУХНЯ В ЦЕНТРЕ ПЕКЛА!</div>` +
      getAzamatSvg() +
      `<div style="background:#140e0b;border:1px solid #78350f;border-radius:6px;padding:9px;font-size:11.5px;line-height:1.45;color:#fde68a;margin-bottom:10px;">` +
      `Посреди дымящихся руин Пекла у походной плиты орудует легендарный шеф-повар <b>Азамат</b>.<br><br>` +
      `«О, живой клиент! Не обращай внимания на Скребберов — у меня тут вдохновение! Мы запускаем <b>новые авторские блюда</b>, а до конца недели я проведу целых <b>5 фестивалей рандомных блюд</b> прямо на передовой Улья! Держи фирменный заказ за счёт заведения!»` +
      `</div>` +
      `<div style="background:#132419;border:1px solid #4ade80;border-radius:6px;padding:7px;font-size:11px;color:#bbf7d0;margin-bottom:10px;">` +
      `🎁 Награда за дегустацию: <b>+20 Выносливость</b>, <b>+2</b> ко всем остальным параметрам и <b>[🍳 Омлет от Азамата]</b> (безопасный аналог жемчуга на +1 к Дару без мутации).` +
      `</div>` +
      `<button id="btn-azamat-claim" class="btn btn-primary" style="width:100%;padding:8px;font-weight:bold;">🍽️ Отведать и забрать Омлет ▶</button></div>`;
    document.body.appendChild(ov);

    document.getElementById('btn-azamat-claim').onclick = function() {
      ov.remove();
      STIKS.bindHeroCompat(p);
      p.stats.end = STIKS._round100((p.stats.end || 10) + 20);
      ['str', 'agi', 'spd', 'int', 'spi'].forEach(k => {
        p.stats[k] = STIKS._round100((p.stats[k] || 10) + 2);
      });
      p.inv = Array.isArray(p.inv) ? p.inv : [];
      p.inv.push({
        n: '🍳 Омлет от Азамата',
        cat: 'supply',
        slot: 'use',
        isAzamatOmelet: true,
        rank: 4,
        w: 0.2,
        q: 1,
        desc: 'Фирменное блюдо шефа Азамата: +1 к случайному Дару без риска мутации.'
      });
      p.inv = STIKS.stackInventory(p.inv);
      STIKS.recalcLevel(p);
      STIKS.normalizePlayerStats(p);
      STIKS.syncHeroProfile(p);
      STIKS.saveDB();
      STIKS.log(`🍳 Шеф Азамат угостил ${p.name}: Выносливость +20, остальные статы +2, получен [Омлет от Азамата]!`);
      if (STIKS.renderGame) STIKS.renderGame();
    };
  };

  // Перехват обыска на клетке с пасхалкой Азамата
  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players[s.activeIdx];
    const cell = p && s.grid && s.grid[p.y] && s.grid[p.y][p.x];

    if (cell && cell.isAzamatEaster) {
      if (p.stepsLeft < 3) { this.log('❌ Для обыска нужно минимум 3 ОХ!'); return; }
      p.stepsLeft -= 3;
      cell.isAzamatEaster = false;
      cell.lootType = null;
      cell.valuable = false;
      this.playRustleSound();
      this.saveDB();
      if (this.renderGame) this.renderGame();
      this.showAzamatModal(p);
      return;
    }

    origSearchCell(onMove);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p18a: НЕВЕСОМОСТЬ ГОРОХА/ПАУТИНЫ, ВЕС ЗАРАЖЁННЫХ x1.5 И ОХ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function isWeightlessItem(it) {
    if (!it) return true;
    const nm = String(it.n || it.name || '').toLowerCase();
    return Boolean(
      it.isSporan || it.type === 'sporan' ||
      it.isPeas || nm.includes('горох') ||
      it.isWeb || nm.includes('паутин')
    );
  }

  STIKS.getInvWeight = function(p) {
    if (!p) return 0;
    let cur = 0;
    (p.inv || []).forEach(it => {
      if (isWeightlessItem(it)) return;
      const w = Number(it.w !== undefined ? it.w : (it.weight !== undefined ? it.weight : 0)) || 0;
      const q = Number(it.q !== undefined ? it.q : (it.qty !== undefined ? it.qty : 1)) || 1;
      cur += w * q;
    });
    return Math.round(cur * 10) / 10;
  };

  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    origNormalize(p);
    if (!p) return;

    const strVal = Number((p.stats && p.stats.str) || 10);
    const spdVal = Number((p.stats && p.stats.spd) || 10);
    const isKachok = (p.arch === 'kachok' && !p.asInfected && !p.isKvaz);
    const isInf = Boolean((p.asInfected || p.isInfected || p.arch === 'infected') && !p.isKvaz);
    const carryMult = isKachok ? 3 : (p.isKvaz ? 2 : (isInf ? 1.5 : 1));
    const bagBonus = p.slots && p.slots.bag
      ? (Number(p.slots.bag.bag || p.slots.bag.cap || p.slots.bag.bonus || 15) || 15) : 0;
    p.maxWeight = Math.round(((10 + strVal * 0.1) * carryMult + bagBonus) * 10) / 10;

    const prevMaxAp = Number(p._prevMaxAp || 6);
    const newMaxAp = 6 + Math.floor(spdVal / 50);
    p.maxAp = newMaxAp;
    if (newMaxAp > prevMaxAp) {
      p.stepsLeft = Math.min(newMaxAp, (Number(p.stepsLeft) || 0) + (newMaxAp - prevMaxAp));
    }
    p._prevMaxAp = newMaxAp;
    if (typeof p.stepsLeft !== 'number' || p.stepsLeft > p.maxAp) {
      p.stepsLeft = p.maxAp;
    }
  };

  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    if (p && Array.isArray(p.inv)) {
      p.inv.forEach(it => { if (isWeightlessItem(it)) it.w = it.weight = 0; });
    }
    origRenderGame();

    const vp = document.getElementById('game-viewport');
    if (!vp || !p || (s && s.combat)) return;
    const stepCost = this.getStepCost(p.moveMode || 'careful');
    const hdr = vp.querySelector('div[style*="border-bottom:1px solid #6e2626"]');
    if (hdr && hdr.children && hdr.children[1]) {
      const span = hdr.children[1].querySelector('span');
      if (span) {
        span.innerHTML = `Ход:${s.turn} | ОХ:<b>${p.stepsLeft}/${p.maxAp}</b> <span style="color:#fbbf24;">(шаг:${stepCost})</span>`;
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p18b: БЕЛЫЙ ЖЕМЧУГ СУПЕРЭЛИТЫ, ХОД ИИ (ЛЮФТ 0.5) И ОТКАЗ АМУЛЕТА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Гарантированный Белый жемчуг со Скреббера (100%) + 15% с Суперэлиты (ранг 9)
  const origVictory = STIKS._onBsimVictory.bind(STIKS);
  STIKS._onBsimVictory = function(st) {
    origVictory(st);
    const p = st && st.player && st.player.heroRef;
    const enemies = (st && st.enemies) || [];
    if (!p || !enemies.length) return;

    let extraWhite = 0;
    enemies.forEach(en => {
      if (!en || en.isHuman) return;
      const isScrub = Boolean(en.isScrubber || String(en.name || '').includes('Скреббер'));
      if (!isScrub && Number(en.rank) >= 9 && Math.random() < 0.15) {
        extraWhite++;
      }
    });

    if (extraWhite > 0) {
      p.inv.push({ n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 4, w: 0.1, q: extraWhite });
      p.inv = this.stackInventory(p.inv);
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`⚪ С поверженной Суперэлиты добыт Белый жемчуг Улья (${extraWhite} шт.)!`);
    }
  };

  // 2. Ход всех ИИ на карте с люфтом 0.5 от сложности локации
  const origNextTurn = STIKS.nextTurn.bind(STIKS);
  STIKS.nextTurn = function() {
    const s = this.db && this.db.session;
    const wasLastPlayer = Boolean(s && Array.isArray(s.players) && (s.activeIdx + 1 >= s.players.length));
    const prevCoords = (wasLastPlayer && Array.isArray(s.zombies))
      ? s.zombies.map(z => ({ id: z.id, x: z.x, y: z.y })) : [];

    origNextTurn();

    const curS = this.db && this.db.session;
    if (!wasLastPlayer || !curS || !Array.isArray(curS.zombies)) return;

    const dk = String(curS.diffKey || 'start').toLowerCase();
    const speedMap = { start: 1.0, easy: 1.5, norm: 2.0, mid: 2.0, hard: 2.5, hell: 3.0 };
    const totalSpeed = speedMap[dk] !== undefined ? speedMap[dk] : 1.0;
    const extraBase = Math.max(0, totalSpeed - 1.0);
    const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];

    curS.zombies.forEach(z => {
      const old = prevCoords.find(o => o.id === z.id);
      if (!old || (old.x === z.x && old.y === z.y)) return;
      const whole = Math.floor(extraBase);
      const frac = extraBase - whole;
      const bonusSteps = whole + (Math.random() < frac ? 1 : 0);

      for (let step = 0; step < bonusSteps; step++) {
        let tx = z.x, ty = z.y;
        if (z.tPos) {
          tx += Math.sign(z.tPos.x - z.x);
          ty += Math.sign(z.tPos.y - z.y);
          if (tx === z.tPos.x && ty === z.tPos.y) z.tPos = null;
        } else {
          const d = dirs[Math.floor(Math.random() * 4)];
          tx += d[0]; ty += d[1];
        }
        if (tx >= 0 && tx <= 59 && ty >= 0 && ty <= 59 && !curS.grid[ty][tx].blocked) {
          z.x = tx; z.y = ty;
        }
      }
    });
    this.saveDB();
    if (this.renderGame) this.renderGame();
  };

  // 3. Наглядный отказ с плашкой поверх окна рюкзака и озвучкой при попытке надеть чужой талисман
  function showAmuletRejectAlert(hero, it) {
    const phrase = 'Не мой фасончик! Эта дичь для другого бойца!';
    STIKS.log(`🚫 ${hero.name} откладывает «${it.n || it.name}»: ${phrase}`);
    if (typeof STIKS.speakPhrase === 'function') STIKS.speakPhrase(hero, phrase);

    const old = document.getElementById('stiks-amulet-reject-toast');
    if (old) old.remove();
    const toast = document.createElement('div');
    toast.id = 'stiks-amulet-reject-toast';
    toast.style.cssText = 'position:fixed;top:16px;left:50%;transform:translateX(-50%);width:90%;max-width:380px;background:#2b1111;border:2px solid #ef4444;color:#fecaca;padding:10px 12px;border-radius:8px;z-index:9998;font-family:monospace;font-size:11.5px;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,0.85);';
    toast.innerHTML = `🚫 <b>АМУЛЕТ НЕ ПОДХОДИТ!</b><br>«${phrase}»`;
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 2800);
  }

  function resolveAmuletMeta(it) {
    if (!it) return null;
    if (it.req) return it;
    const list = STIKS.ARCH_SHAME_AMULETS || [];
    const nm = String(it.n || it.name || '').trim();
    return list.find(a => (it.id && a.id === it.id) || a.n === nm) || null;
  }

  const origEquip = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    const meta = resolveAmuletMeta(it);
    if (p && meta && !this.canWearArchAmulet(p, meta)) {
      showAmuletRejectAlert(p, it);
      return;
    }
    origEquip(idx);
  };

  if (typeof STIKS.settEquipFromInv === 'function') {
    const origSettEq = STIKS.settEquipFromInv.bind(STIKS);
    STIKS.settEquipFromInv = function(idx) {
      const hr = this.findHeroByUid(this._settlementActiveUid);
      const it = hr && hr.inv && hr.inv[idx];
      const meta = resolveAmuletMeta(it);
      if (hr && meta && !this.canWearArchAmulet(hr, meta)) {
        showAmuletRejectAlert(hr, it);
        return;
      }
      origSettEq(idx);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p19a: КВЕСТ ЗНАХАРЯ (30 ПАУТИНЫ) И ОТКРЫТИЕ АВТОСВАЛКИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.settlement) return;

  function countWebItems(hr) {
    if (!hr || !Array.isArray(hr.inv)) return 0;
    return hr.inv.reduce((sum, it) => {
      if (!it) return sum;
      const nm = String(it.n || it.name || '').toLowerCase();
      return (it.isWeb || nm.includes('паутин')) ? sum + Math.max(1, Number(it.q || it.qty || 1)) : sum;
    }, 0);
  }

  function consumeWebItems(hr, needed) {
    let left = needed;
    for (let i = hr.inv.length - 1; i >= 0 && left > 0; i--) {
      const it = hr.inv[i];
      if (!it) continue;
      const nm = String(it.n || it.name || '').toLowerCase();
      if (it.isWeb || nm.includes('паутин')) {
        const q = Math.max(1, Number(it.q || it.qty || 1));
        if (q <= left) {
          left -= q;
          hr.inv.splice(i, 1);
        } else {
          it.q = it.qty = q - left;
          left = 0;
        }
      }
    }
  }

  STIKS.settlement.handleShamanQuest = function() {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    if (!hr) return;
    hr.shamanQuest = hr.shamanQuest || { step: 0 };

    if (hr.shamanQuest.step === 0) {
      hr.shamanQuest.step = 1;
      STIKS.saveDB();
      STIKS.renderSettlementModal('🔮 Знахарь: «Принеси мне <b>30 мотков Паутины Улья</b> (🕸️) с мелких тварей — и я открою тебе тайную тропу на <b>Автосвалку</b>!»');
      return;
    }

    if (hr.shamanQuest.step === 1) {
      const have = countWebItems(hr);
      if (have < 30) {
        STIKS.renderSettlementModal(`🔮 Знахарь: «Маловато паутины, путник! Принесено <b>${have} / 30 🕸️</b>. Собери с Ползунов, Медляков и Джамперов.»`);
        return;
      }
      consumeWebItems(hr, 30);
      hr.shamanQuest.step = 2;
      hr.junkyardUnlocked = true;
      STIKS.grantActionXp(hr, 'spi', 2);
      STIKS.saveDB();
      STIKS.log(`🔮 ${hr.name} выполнил квест Знахаря (30 🕸️) и открыл локацию «🚗 Автосвалка»!`);
      STIKS.renderSettlementModal('🎉 <b>КВЕСТ ВЫПОЛНЕН!</b> Знахарь принял 30 паутины и отметил на карте <b>«🚗 Автосвалку»</b>! Теперь туда можно выйти из Лобби (в блоке Отряда) и найти свой первый автомобиль!');
    }
  };

  // Добавляем плашку квеста Знахаря в окно Поселения
  const origRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    origRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const hr = STIKS.findHeroByUid(this._settlementActiveUid);
    if (!modal || !hr) return;

    const box = modal.firstElementChild;
    if (!box) return;

    const qStep = (hr.shamanQuest && hr.shamanQuest.step) || 0;
    const webCnt = countWebItems(hr);
    let qHtml = '';

    if (qStep === 0) {
      qHtml = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1a1326;border:1px solid #a855f7;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
        `<span style="color:#e9d5ff;">🔮 У Знахаря есть <b>задание</b> (награда: путь на Автосвалку)</span>` +
        `<button class="btn btn-primary" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.settlement.handleShamanQuest()">Взять квест</button></div>`;
    } else if (qStep === 1) {
      qHtml = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1a1326;border:1px solid #eab308;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
        `<span style="color:#fef08a;">🕸️ Квест Знахаря: Паутина <b>${webCnt} / 30 шт.</b></span>` +
        `<button class="btn ${webCnt >= 30 ? 'btn-primary' : ''}" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.settlement.handleShamanQuest()">${webCnt >= 30 ? '✅ Сдать (30 🕸️)' : 'Проверить'}</button></div>`;
    } else if (hr.junkyardUnlocked && !hr.hasCar) {
      qHtml = `<div style="background:#132419;border:1px solid #4ade80;padding:5px 8px;margin-bottom:8px;border-radius:4px;color:#bbf7d0;font-size:10.5px;">` +
        `🚗 Доступ на <b>Автосвалку</b> открыт! Выберите отряд в Лобби и нажмите <b>«🚗 Автосвалка»</b>, чтобы найти и эвакуировать машину.</div>`;
    }

    if (qHtml) {
      const wrap = document.createElement('div');
      wrap.innerHTML = qHtml;
      if (box.children.length >= 2) box.insertBefore(wrap.firstChild, box.children[2]);
      else box.appendChild(wrap.firstChild);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p19b: АВТОСВАЛКА (x1.5 ВРАГОВ), ВЫБОР АВТО И ЭВАКУАЦИЯ (+15 СТАТ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const CAR_MODELS = [
    { key: 'prius',  name: '🚗 Toyota Prius (Легковушка)', ico: '🚗', towPen: 1, trunk: 500,  maxHp: 90,  maxFuel: 60 },
    { key: 'tundra', name: '🚙 Toyota Tundra (Джип)',       ico: '🚙', towPen: 2, trunk: 1000, maxHp: 140, maxFuel: 100 },
    { key: 'ural',   name: '🚛 Военный Урал (Грузовик)',    ico: '🚛', towPen: 3, trunk: 3000, maxHp: 220, maxFuel: 180 }
  ];

  // 1. Кнопка выхода на «Автосвалку» в Лобби (при выполненном квесте Знахаря)
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    const vp = document.getElementById('game-viewport');
    if (!vp || !Array.isArray(this.squad) || !this.squad.length) return;

    const hasAccess = this.squad.some(sq => {
      const real = this.findHeroByUid(sq.uid);
      return Boolean((sq && sq.junkyardUnlocked) || (real && real.junkyardUnlocked));
    });
    if (!hasAccess) return;

    const hellBtn = vp.querySelector('button[onclick="STIKS.launchMap(\'hell\')"]');
    if (hellBtn && hellBtn.parentNode && !document.getElementById('btn-launch-junkyard')) {
      const jBtn = document.createElement('button');
      jBtn.id = 'btn-launch-junkyard';
      jBtn.className = 'btn';
      jBtn.style.cssText = 'flex:1;border-color:#f59e0b;color:#fde047;font-weight:bold;';
      jBtn.textContent = '🚗 Автосвалка';
      jBtn.onclick = () => STIKS.launchMap('junkyard');
      hellBtn.parentNode.appendChild(jBtn);
    }
  };

  // 2. Генерация «Автосвалки» (norm +0, врагов x1.5, мало обычных нычек, 4 нычки с авто)
  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || dKey !== 'junkyard' || !Array.isArray(s.grid)) return;

    s.diffMod = 0;
    let keptLoot = 0;
    for (let y = 0; y < 60; y++) {
      for (let x = 0; x < 60; x++) {
        if (s.grid[y][x].lootType) {
          keptLoot++;
          if (keptLoot > 15) {
            s.grid[y][x].lootType = null;
            s.grid[y][x].valuable = false;
            s.grid[y][x].exhaust = -2;
          }
        }
      }
    }

    let carSpots = 0, tries = 0;
    while (carSpots < 4 && tries < 2000) {
      tries++;
      const cx = Math.floor(Math.random() * 44) + 8;
      const cy = Math.floor(Math.random() * 44) + 8;
      const cell = s.grid[cy] && s.grid[cy][cx];
      if (!cell || cell.blocked || cell.carCache) continue;
      cell.carCache = true;
      cell.lootType = 'supply';
      cell.valuable = true;
      cell.exhaust = 0;
      carSpots++;
    }

    const targetZ = Math.round((s.zombies.length || 48) * 1.5);
    let zTries = 0;
    while (s.zombies.length < targetZ && zTries < 3000) {
      zTries++;
      const zx = Math.floor(Math.random() * 58) + 1;
      const zy = Math.floor(Math.random() * 58) + 1;
      if (s.grid[zy][zx].blocked || s.players.some(pl => Math.abs(pl.x - zx) <= 2 && Math.abs(pl.y - zy) <= 2)) continue;
      const isAmbush = (s.zombies.length % 3 === 0);
      s.zombies.push({ id: 'z_jk_' + s.zombies.length, x: zx, y: zy, type: isAmbush ? 'ambush' : 'roam', hidden: isAmbush, rankMod: isAmbush ? -1 : 0, tPos: null, isHuman: false, arch: 'infected' });
    }

    this.saveDB();
    this.log(`🚗 Локация «Автосвалка» (60×60): врагов ×1.5 (${s.zombies.length}), найдено ${carSpots} автомобильных нычек (💎).`);
    if (this.renderGame) this.renderGame();
  };

  // 3. Обыск автомобильной нычки (по 33.3% Prius / Tundra / Урал) + выбор «Берём / Искать дальше»
  function showCarChoiceModal(p, carTpl) {
    const old = document.getElementById('stiks-car-choice-modal');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-car-choice-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,6,5,0.93);z-index:9960;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f1f5f9;';
    ov.innerHTML = `<div style="width:100%;max-width:380px;background:#181410;border:2px solid #f59e0b;border-radius:10px;padding:14px;">` +
      `<div style="text-align:center;color:#fbbf24;font-weight:bold;font-size:14px;margin-bottom:8px;">🔍 НАЙДЕН УЦЕЛЕВШИЙ ТРАНСПОРТ!</div>` +
      `<div style="background:#110e0b;border:1px solid #78350f;padding:10px;border-radius:6px;font-size:12px;margin-bottom:10px;line-height:1.45;">` +
      `Модель: <b style="color:#fde047;">${carTpl.name}</b><br>` +
      `📦 Вместимость багажника: <b>${carTpl.trunk} кг</b><br>` +
      `⚠️ Штраф при буксировке: <b>-${carTpl.towPen} ОХ</b>, шум на <b>4 клетки</b>.</div>` +
      `<div style="display:flex;gap:8px;"><button id="btn-car-take" class="btn btn-primary" style="flex:1;font-weight:bold;">✅ Берём</button>` +
      `<button id="btn-car-skip" class="btn btn-danger" style="flex:1;">🔍 Искать в другом месте</button></div></div>`;
    document.body.appendChild(ov);

    document.getElementById('btn-car-take').onclick = function() {
      ov.remove();
      p.towingCar = Object.assign({ hp: Math.round(carTpl.maxHp * 0.35), fuel: 0, armorLvl: 0, weapon: null, loot: [] }, carTpl);
      STIKS.normalizePlayerStats(p);
      STIKS.saveDB();
      STIKS.log(`⛓️ ${p.name} взял на буксир: <b>${carTpl.name}</b> (-${carTpl.towPen} ОХ, шум 4 кл.). Выводите машину за край карты!`);
      if (STIKS.renderGame) STIKS.renderGame();
    };
    document.getElementById('btn-car-skip').onclick = function() {
      ov.remove();
      STIKS.log(`🚶 ${p.name} решил не брать ${carTpl.name} и продолжил поиски на Свалке.`);
      if (STIKS.renderGame) STIKS.renderGame();
    };
  }

  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players.at(s.activeIdx);
    const cell = p && s.grid[p.y] && s.grid[p.y][p.x];

    if (cell && cell.carCache) {
      if (p.stepsLeft < 3) { this.log('❌ Для обыска нычки нужно минимум 3 ОХ!'); return; }
      if (p.towingCar) { this.log('⚠️ Вы уже тащите машину на буксире!'); return; }
      p.stepsLeft -= 3;
      cell.carCache = false;
      cell.lootType = null;
      cell.valuable = false;
      this.playRustleSound();
      this.saveDB();
      if (this.renderGame) this.renderGame();

      const pick = CAR_MODELS[Math.floor(Math.random() * CAR_MODELS.length)];
      showCarChoiceModal(p, pick);
      return;
    }

    origSearchCell(onMove);
  };

  // 4. Штраф к ОХ (-1/-2/-3), смена иконки игрока на транспорт и шум на 4 клетки
  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    origNormalize(p);
    if (!p || !p.towingCar) return;
    const pen = Number(p.towingCar.towPen) || 1;
    p.maxAp = Math.max(2, (Number(p.maxAp) || 6) - pen);
    if (typeof p.stepsLeft === 'number' && p.stepsLeft > p.maxAp) p.stepsLeft = p.maxAp;
  };

  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origRenderGame();
    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat) return;
    const p = s.players.at(s.activeIdx);
    if (!p || !p.towingCar) return;

    const mapGrid = vp.querySelector('div[style*="repeat(11,1fr)"]');
    if (mapGrid && mapGrid.children[60]) {
      mapGrid.children[60].textContent = p.towingCar.ico || '🚗';
      mapGrid.children[60].style.background = '#3b2610';
      mapGrid.children[60].style.border = '1px solid #f59e0b';
    }
  };

  const origStepPlayer = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const nx = p ? p.x + dx : 0, ny = p ? p.y + dy : 0;
    const willExit = p && (nx < 0 || nx > 59 || ny < 0 || ny > 59);

    if (willExit && p && p.towingCar) {
      const car = p.towingCar;
      delete p.towingCar;
      p.hasCar = true;
      p.car = car;
      p.transportQuest = Object.assign({ stage: 2, escortsOut: 0, mineShifts: 0, hotelSleeps: 0 }, p.transportQuest || {}, { stage: 2 });
      ['str', 'agi', 'spd', 'end'].forEach(k => {
        p.stats[k] = this._round100((p.stats[k] || 10) + 15);
      });
      this.recalcLevel(p);
      this.normalizePlayerStats(p);
      this.log(`🎉 АВТОМОБИЛЬ ЭВАКУИРОВАН! ${p.name} вывел «${car.name}» в гараж! Награда: Сила +15, Ловкость +15, Скорость +15, Выносливость +15! Открыт 2-й этап у Знахаря.`);
    }

    origStepPlayer(dx, dy);

    const curS = this.db && this.db.session;
    const curP = curS && curS.players && curS.players[curS.activeIdx];
    if (curS && !curS.combat && curP && curP.towingCar && curP.movedThisTurn) {
      (curS.zombies || []).forEach(z => {
        if (Math.abs(z.x - curP.x) <= 4 && Math.abs(z.y - curP.y) <= 4) {
          z.hidden = false;
          z.tPos = { x: curP.x, y: curP.y };
        }
      });
    }
  };

  const origSync = STIKS.syncHeroProfile.bind(STIKS);
  STIKS.syncHeroProfile = function(pl) {
    const t = origSync(pl);
    if (pl && t) {
      ['junkyardUnlocked', 'hasCar'].forEach(k => { if (pl[k]) t[k] = true; });
      if (pl.shamanQuest) t.shamanQuest = JSON.parse(JSON.stringify(pl.shamanQuest));
      if (pl.transportQuest) t.transportQuest = JSON.parse(JSON.stringify(pl.transportQuest));
      if (pl.car) t.car = JSON.parse(JSON.stringify(pl.car));
    }
    return t;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p20a: СЧЁТЧИКИ ЦЕПОЧКИ РЕМОНТА (5 ИИ -> 10 ШАХТ -> 3 ОТЕЛЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function ensureTq(hr) {
    if (!hr) return null;
    hr.transportQuest = Object.assign(
      { stage: 0, escortsOut: 0, mineShifts: 0, hotelSleeps: 0 },
      hr.transportQuest || {}
    );
    if (hr.hasCar && hr.transportQuest.stage < 2) {
      hr.transportQuest.stage = 2;
    }
    return hr.transportQuest;
  }

  // 1. Учёт выведенных ИИ-спутников при выходе с локации (Этап 2: нужно 5 ИИ)
  const origStepPlayer = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const nx = p ? p.x + dx : 0, ny = p ? p.y + dy : 0;
    const willExit = p && (nx < 0 || nx > 59 || ny < 0 || ny > 59);

    if (willExit && p) {
      const sqCount = Array.isArray(p.escortSquad) ? p.escortSquad.length : (p.escortNpc ? 1 : 0);
      const tq = ensureTq(p);
      if (sqCount > 0 && tq && tq.stage === 2) {
        tq.escortsOut = Math.min(5, (Number(tq.escortsOut) || 0) + sqCount);
        this.log(`🔮 Квест Знахаря (Этап 2): выведено ИИ-спутников +${sqCount} (прогресс: ${tq.escortsOut}/5).`);
      }
    }

    origStepPlayer(dx, dy);
  };

  // 2. Учёт смен в Шахте (Этап 3: 10 раз) и ночёвок в Отеле (Этап 4: 3 раза)
  if (STIKS.settlement && typeof STIKS.settlement.showClaimCard === 'function') {
    const origShowClaim = STIKS.settlement.showClaimCard.bind(STIKS.settlement);
    STIKS.settlement.showClaimCard = function(hr, b, realCost) {
      origShowClaim(hr, b, realCost);
      const btn = document.getElementById('btn-claim-confirm');
      if (!btn || !hr || !b) return;
      const prevClick = btn.onclick;
      btn.onclick = function() {
        const tq = ensureTq(hr);
        if (b.id === 'mine' && tq && tq.stage === 3) {
          tq.mineShifts = Math.min(10, (Number(tq.mineShifts) || 0) + 1);
          STIKS.log(`⛏️ Квест Знахаря (Этап 3): смена в Шахте засчитана (${tq.mineShifts}/10).`);
        } else if (b.id === 'hotel' && tq && tq.stage === 4) {
          tq.hotelSleeps = Math.min(3, (Number(tq.hotelSleeps) || 0) + 1);
          STIKS.log(`🏨 Квест Знахаря (Этап 4): отдых в Гостинице засчитан (${tq.hotelSleeps}/3).`);
        }
        if (prevClick) prevClick();
      };
    };
  }

  // 3. Синхронизация прогресса цепочки ремонта и ключа от авто
  const origSync = STIKS.syncHeroProfile.bind(STIKS);
  STIKS.syncHeroProfile = function(pl) {
    const t = origSync(pl);
    if (pl && t) {
      if (pl.hasCarKey) t.hasCarKey = true;
      if (pl.transportQuest) t.transportQuest = JSON.parse(JSON.stringify(pl.transportQuest));
    }
    return t;
  };

  const origPull = STIKS.pullProfileToPlayer.bind(STIKS);
  STIKS.pullProfileToPlayer = function(pl) {
    origPull(pl);
    const t = pl && this.findHeroByUid(pl.uid);
    if (pl && t) {
      if (t.hasCarKey) pl.hasCarKey = true;
      if (t.hasCar) pl.hasCar = true;
      if (t.car) pl.car = JSON.parse(JSON.stringify(t.car));
      if (t.transportQuest) pl.transportQuest = JSON.parse(JSON.stringify(t.transportQuest));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p20b: СДАЧА ЭТАПОВ 2–4 У ЗНАХАРЯ, КЛЮЧ ОТ АВТО И ПРОБУЖДЕНИЕ ДАРА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.settlement) return;

  function unlockNewDarOrOverflow(hr) {
    STIKS.bindHeroCompat(hr);
    hr.gifts = hr.gifts || {};
    const newGift = STIKS._pickWeightedRootGift(hr);
    if (newGift) {
      const anchor = STIKS.calcAnchorMana(hr, newGift.mana1 || 0);
      hr.gifts[newGift.id] = { lvl: 1, level: 1, manaAnchor: anchor, branches: {} };
      const msg = `🧬 Знахарь пробудил новый Дар Улья: «${newGift.name}» (1 ур.)!`;
      STIKS.log(msg);
      if (typeof STIKS.showGiftAwakenedModal === 'function') {
        STIKS.showGiftAwakenedModal(hr, { type: 'new', giftId: newGift.id, lvl: 1, msg });
      }
      return msg;
    }
    hr.stats.int = STIKS._round100((hr.stats.int || 10) + 20);
    hr.stats.spi = STIKS._round100((hr.stats.spi || 10) + 20);
    const ovMsg = '✨ Все Дары уже открыты! Перелив силы Знахаря: Интеллект +20, Дух +20!';
    STIKS.log(ovMsg);
    return ovMsg;
  }

  STIKS.settlement.advanceTransportQuest = function() {
    const hr = STIKS.findHeroByUid(STIKS._settlementActiveUid);
    if (!hr) return;
    hr.transportQuest = Object.assign(
      { stage: 0, escortsOut: 0, mineShifts: 0, hotelSleeps: 0 },
      hr.transportQuest || {}
    );
    if (hr.hasCar && hr.transportQuest.stage < 2) hr.transportQuest.stage = 2;
    const tq = hr.transportQuest;

    if (tq.stage === 2) {
      if ((tq.escortsOut || 0) < 5) {
        STIKS.renderSettlementModal(`🔮 Знахарь (Этап 2): «Выведи из рейдов ещё выживших! Прогресс: <b>${tq.escortsOut || 0} / 5</b> ИИ-спутников.»`);
        return;
      }
      hr.stats.int = STIKS._round100((hr.stats.int || 10) + 20);
      hr.stats.spi = STIKS._round100((hr.stats.spi || 10) + 20);
      tq.stage = 3;
      STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
      STIKS.log(`🔮 ${hr.name} сдал Этап 2 Знахарю: Интеллект +20, Дух +20! Открыт Этап 3 (10 смен в Шахте).`);
      STIKS.renderSettlementModal('✅ <b>Этап 2 сдан!</b> Награда: <b>Интеллект +20, Дух +20</b>.<br>🔮 <b>Этап 3:</b> «Нужен металл на кузов — отработай <b>10 смен в Шахте</b>!»');
      return;
    }

    if (tq.stage === 3) {
      if ((tq.mineShifts || 0) < 10) {
        STIKS.renderSettlementModal(`🔮 Знахарь (Этап 3): «Металла пока маловато. Отработано в Шахте: <b>${tq.mineShifts || 0} / 10</b> смен.»`);
        return;
      }
      hr.stats.end = STIKS._round100((hr.stats.end || 10) + 10);
      tq.stage = 4;
      STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
      STIKS.log(`🔮 ${hr.name} сдал Этап 3 Знахарю: Выносливость +10! Открыт Этап 4 (3 сна в Отеле).`);
      STIKS.renderSettlementModal('✅ <b>Этап 3 сдан!</b> Награда: <b>Выносливость +10</b>.<br>🔮 <b>Этап 4 (финал):</b> «Почти готово! Отдохни и выспись <b>3 раза в Гостинице</b>, пока я закончу сборку.»');
      return;
    }

    if (tq.stage === 4) {
      if ((tq.hotelSleeps || 0) < 3) {
        STIKS.renderSettlementModal(`🔮 Знахарь (Этап 4): «Тебе нужно набраться сил перед дорогой. Ночёвок в Отеле: <b>${tq.hotelSleeps || 0} / 3</b>.»`);
        return;
      }
      tq.stage = 5;
      hr.hasCarKey = true;
      if (hr.car) hr.car.hp = hr.car.maxHp || 100;
      const darReport = unlockNewDarOrOverflow(hr);
      STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
      STIKS.log(`🔑 ${hr.name} завершил цепочку ремонта у Знахаря и получил Ключ от автомобиля!`);
      STIKS.renderSettlementModal(`🎉 <b>ТРАНСПОРТ ГОТОВ!</b> Знахарь вручил <b>🔑 Ключ от автомобиля</b>!<br>${darReport}`);
    }
  };

  // Отображаем плашку прогресса Этапов 2–4 в окне Поселения
  const origRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    origRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const hr = STIKS.findHeroByUid(this._settlementActiveUid);
    if (!modal || !hr || hr.asInfected || hr.isInfected) return;

    const box = modal.firstElementChild;
    if (!box) return;
    if (hr.hasCar && (!hr.transportQuest || hr.transportQuest.stage < 2)) {
      hr.transportQuest = { stage: 2, escortsOut: 0, mineShifts: 0, hotelSleeps: 0 };
    }
    const tq = hr.transportQuest || { stage: 0 };
    let barHtml = '';

    if (tq.stage === 2) {
      const c = tq.escortsOut || 0;
      barHtml = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1a1326;border:1px solid #a855f7;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
        `<span style="color:#e9d5ff;">🔮 Ремонт (Этап 2): Вывести ИИ <b>${c}/5</b></span>` +
        `<button class="btn ${c >= 5 ? 'btn-primary' : ''}" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.settlement.advanceTransportQuest()">${c >= 5 ? '✅ Сдать' : 'Инфо'}</button></div>`;
    } else if (tq.stage === 3) {
      const c = tq.mineShifts || 0;
      barHtml = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1a1326;border:1px solid #38bdf8;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
        `<span style="color:#bae6fd;">⛏️ Ремонт (Этап 3): Смены в Шахте <b>${c}/10</b></span>` +
        `<button class="btn ${c >= 10 ? 'btn-primary' : ''}" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.settlement.advanceTransportQuest()">${c >= 10 ? '✅ Сдать' : 'Инфо'}</button></div>`;
    } else if (tq.stage === 4) {
      const c = tq.hotelSleeps || 0;
      barHtml = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1a1326;border:1px solid #eab308;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
        `<span style="color:#fef08a;">🏨 Ремонт (Этап 4): Сон в Отеле <b>${c}/3</b></span>` +
        `<button class="btn ${c >= 3 ? 'btn-primary' : ''}" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.settlement.advanceTransportQuest()">${c >= 3 ? '✅ Забрать Ключ' : 'Инфо'}</button></div>`;
    }

    if (barHtml) {
      const wrap = document.createElement('div');
      wrap.innerHTML = barHtml;
      if (box.children.length >= 2) box.insertBefore(wrap.firstChild, box.children);
      else box.appendChild(wrap.firstChild);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p21a: ГАРАЖ В ПОСЕЛЕНИИ (ЗАПРАВКА, ТАРАН И ВООРУЖЕНИЕ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const ARMOR_TIERS = [
    { lvl: 0, maxRank: 0, title: 'Заводской кузов', desc: 'Обычный кузов без усиления (сбивает только Ползунов [0]).' },
    { lvl: 1, maxRank: 2, title: 'Усиленный кенгурятник', desc: 'Стальной отвал спереди (давит в пути до Джампера [2]).' },
    { lvl: 2, maxRank: 4, title: 'Шипованный таран', desc: 'Армированный таран с шипами (давит в пути до Лотерейщика [4]).' },
    { lvl: 3, maxRank: 6, title: 'Тяжёлый бульдозерный щит', desc: 'Рельсовый таран (давит в пути до Кусача [6]).' },
    { lvl: 4, maxRank: 7, title: 'Бронекапсула Улья (МАКС)', desc: 'Максимальная броня (давит в пути до Рубера; Элиту+ бить вручную).' }
  ];

  STIKS.getCarArmorMeta = function(car) {
    const lvl = Math.max(0, Math.min(4, Number((car && car.armorLvl) || 0)));
    return ARMOR_TIERS[lvl] || ARMOR_TIERS[0];
  };

  STIKS.openGarageModal = function(lastMsg) {
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!hr || !hr.hasCar || !hr.car) return;
    if (!hr.hasCarKey) {
      this.log('🔑 Сначала завершите цепочку ремонта у Знахаря и получите Ключ от авто!');
      return;
    }

    const old = document.getElementById('stiks-garage-modal');
    if (old) old.remove();

    this._cleanSporans(hr);
    const car = hr.car;
    car.armorLvl = Number(car.armorLvl || 0);
    car.fuel = Number(car.fuel || 0);
    car.maxFuel = Number(car.maxFuel || 100);
    const arm = this.getCarArmorMeta(car);
    const fuelPct = Math.round((car.fuel / Math.max(1, car.maxFuel)) * 100);
    const isJeep = car.key === 'tundra';
    const isTruck = car.key === 'ural';

    const ov = document.createElement('div');
    ov.id = 'stiks-garage-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,6,5,0.95);z-index:9760;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#e6f5eb;';

    let h = '<div style="width:100%;max-width:430px;max-height:92dvh;overflow-y:auto;background:#121614;border:2px solid #f59e0b;border-radius:8px;padding:12px;font-size:11px;">';
    h += `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #78350f;padding-bottom:6px;margin-bottom:8px;">` +
      `<b style="color:#fbbf24;font-size:13px;">🚘 ГАРАЖ: ${car.name}</b>` +
      `<button class="btn btn-danger" style="width:auto;padding:3px 8px;" onclick="document.getElementById('stiks-garage-modal').remove()">✖</button></div>`;

    h += `<div style="background:#1c1510;border:1px solid #78350f;padding:8px;border-radius:5px;margin-bottom:8px;line-height:1.45;">` +
      `<div>💎 Спораны: <b>${hr.spores}</b> | ⛽ Бак: <b>${car.fuel}/${car.maxFuel} л (${fuelPct}%)</b></div>` +
      `<div>🛡️ Таран: <b style="color:#fde047;">${arm.title} (Ур.${car.armorLvl}/4)</b></div>` +
      `<div style="color:#cbd5e1;font-size:10px;">${arm.desc}</div>` +
      `<div>🔫 Вооружение: <b style="color:#ff8a8a;">${car.weapon ? car.weapon.name : 'Не установлено'}</b></div></div>`;

    if (lastMsg) {
      h += `<div style="background:#132419;border:1px solid #4ade80;color:#bbf7d0;padding:6px;border-radius:4px;margin-bottom:8px;">${lastMsg}</div>`;
    }

    // 1. Заправка 50 💎
    h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#0d110f;border:1px solid #2b3830;padding:7px;margin-bottom:6px;border-radius:4px;">` +
      `<div><b>⛽ Заправить бак на 100%</b><div style="color:#9aa89e;font-size:10px;">Позволяет выезжать в рейды на транспорте.</div></div>` +
      `<button class="btn btn-primary" ${fuelPct >= 100 ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.garageAction('refuel')">${fuelPct >= 100 ? 'Полный' : '50 💎'}</button></div>`;

    // 2. Укрепление авто 1000 💎
    const canArm = car.armorLvl < 4;
    h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#0d110f;border:1px solid #2b3830;padding:7px;margin-bottom:6px;border-radius:4px;">` +
      `<div><b>🛡️ Укрепить таран (+2 ранга)</b><div style="color:#9aa89e;font-size:10px;">Давит тварей в дороге (потолок — Рубер [7]).</div></div>` +
      `<button class="btn btn-primary" ${!canArm ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.garageAction('armor')">${canArm ? '1000 💎' : 'МАКС'}</button></div>`;

    // 3. Вооружение для Джипа («Корд») и Грузовика («Ракетный комплекс») за 10 000 💎
    if (isJeep || isTruck) {
      const wName = isJeep ? 'Пулемёт «Корд»' : 'Ракетный комплекс';
      const wDesc = isJeep
        ? '50% убить Элиту [8] и ниже / 50% снять 30% ОЗ всем. Анимация 10 сек.'
        : '50% убить Скреббера [9] и ниже / 50% снять 30% ОЗ + стан 2х. Анимация 15 сек.';
      h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#1a1014;border:1px solid #7f2d2d;padding:7px;margin-bottom:6px;border-radius:4px;">` +
        `<div><b style="color:#ff9e9e;">🚀 ${wName}</b><div style="color:#cbd5e1;font-size:10px;">${wDesc}</div></div>` +
        `<button class="btn btn-danger" ${car.weapon ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.garageAction('weapon')">${car.weapon ? 'Установлено' : '10 000 💎'}</button></div>`;
    }

    h += '</div>';
    ov.innerHTML = h;
    document.body.appendChild(ov);
  };

  STIKS.garageAction = function(act) {
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!hr || !hr.car) return;
    const car = hr.car;

    if (act === 'refuel') {
      if (this._cleanSporans(hr) < 50) { this.openGarageModal('❌ Недостаточно споранов (нужно 50 💎).'); return; }
      hr.spores = hr.sporans = hr.spores - 50;
      car.fuel = car.maxFuel;
      this.saveDB();
      this.log(`⛽ ${hr.name} заправил «${car.name}» на 100% за 50 💎.`);
      this.openGarageModal('✅ Бак заправлен на 100%!');
    } else if (act === 'armor') {
      if ((car.armorLvl || 0) >= 4) return;
      if (this._cleanSporans(hr) < 1000) { this.openGarageModal('❌ Недостаточно споранов (нужно 1000 💎).'); return; }
      hr.spores = hr.sporans = hr.spores - 1000;
      car.armorLvl = (car.armorLvl || 0) + 1;
      const arm = this.getCarArmorMeta(car);
      this.saveDB();
      this.log(`🛡️ ${hr.name} укрепил «${car.name}» до уровня ${car.armorLvl}: ${arm.title}!`);
      this.openGarageModal(`✅ Установлено: <b>${arm.title}</b>!`);
    } else if (act === 'weapon') {
      if (car.weapon) return;
      if (this._cleanSporans(hr) < 10000) { this.openGarageModal('❌ Недостаточно споранов (нужно 10 000 💎).'); return; }
      hr.spores = hr.sporans = hr.spores - 10000;
      const isJeep = car.key === 'tundra';
      car.weapon = isJeep
        ? { id: 'kord', name: 'Пулемёт «Корд»', maxRank: 8, durSec: 10, stunTurns: 0 }
        : { id: 'rockets', name: 'Ракетный комплекс', maxRank: 9, durSec: 15, stunTurns: 2 };
      this.saveDB();
      this.log(`🚀 На «${car.name}» установлено тяжёлое вооружение: <b>${car.weapon.name}</b>!`);
      this.openGarageModal(`✅ Установлено: <b>${car.weapon.name}</b>!`);
    }
  };

  // Добавляем кнопку «🚘 Гараж» в верхнюю панель Поселения (если есть авто и ключ)
  const origRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    origRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const hr = STIKS.findHeroByUid(this._settlementActiveUid);
    if (!modal || !hr || !hr.hasCar) return;

    const navBtn = modal.querySelector('button[onclick="STIKS.openSettlementEquip()"]');
    if (navBtn && navBtn.parentNode && !document.getElementById('btn-open-garage')) {
      const gBtn = document.createElement('button');
      gBtn.id = 'btn-open-garage';
      gBtn.className = 'btn';
      gBtn.style.cssText = 'flex:1;border-color:#f59e0b;color:#fde047;font-weight:bold;';
      gBtn.textContent = hr.hasCarKey ? '🚘 Гараж' : '🔒 Гараж';
      gBtn.onclick = () => STIKS.openGarageModal();
      navBtn.parentNode.appendChild(gBtn);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p21b: ТАРАН В ПУТИ И АНИМАЦИЯ «КОРДА» (10с) / «РАКЕТ» (15с)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Проверка тарана авто в дороге (сбивает врагов <= ранга тарана, потолок Рубер = 7)
  STIKS.checkCarRoadRam = function(car, enemyRank) {
    if (!car) return false;
    const arm = this.getCarArmorMeta(car);
    const maxRamRank = Math.min(7, Number(arm.maxRank || 0));
    return Number(enemyRank || 0) <= maxRamRank;
  };

  function playBlastSound(isRocket) {
    const ctx = STIKS._getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = isRocket ? 0.38 : 0.14;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (isRocket ? 0.14 : 0.04)));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(isRocket ? 0.24 : 0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  // 2. Длинная анимация расстрела («Корд» 10с / «Ракетный комплекс» 15с + 50%/50% урон)
  STIKS.playCarWeaponStrike = function(car, enemies, onComplete) {
    if (!car || !car.weapon || !Array.isArray(enemies) || !enemies.length) {
      if (onComplete) onComplete({ killed: 0, damaged: 0 });
      return;
    }

    const w = car.weapon;
    const isRocket = (w.id === 'rockets');
    const totalMs = (w.durSec || (isRocket ? 15 : 10)) * 1000;
    const stepMs = isRocket ? 750 : 320;
    const totalTicks = Math.max(4, Math.floor(totalMs / stepMs));

    const old = document.getElementById('stiks-car-weapon-fx');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'stiks-car-weapon-fx';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(6,4,4,0.95);z-index:9990;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#fef2f2;';
    ov.innerHTML = `<div style="width:100%;max-width:410px;background:#1a0f10;border:2px solid #ef4444;border-radius:10px;padding:14px;text-align:center;">` +
      `<div style="color:#f87171;font-weight:bold;font-size:14px;margin-bottom:6px;">${isRocket ? '🚀 ЗАЛП РАКЕТНОГО КОМПЛЕКСА!' : '🔫 ОГОНЬ ИЗ ПУЛЕМЁТА «КОРД»!'}</div>` +
      `<svg id="car-fx-svg" viewBox="0 0 320 120" width="100%" style="background:#0d090a;border:1px solid #7f1d1d;border-radius:6px;margin-bottom:8px;">` +
      `<rect x="10" y="72" width="76" height="28" rx="4" fill="#334155" stroke="#94a3b8"/>` +
      `<text x="48" y="90" text-anchor="middle" font-size="16">${car.ico || '🚛'}</text>` +
      `<g id="car-fx-bursts"></g>` +
      `<text x="268" y="88" text-anchor="middle" font-size="22">🧟🧟</text></svg>` +
      `<div id="car-fx-status" style="font-size:11.5px;color:#fde047;margin-bottom:8px;">Прицеливание и открытие огня...</div>` +
      `<div style="width:100%;height:8px;background:#291515;border-radius:4px;overflow:hidden;"><div id="car-fx-bar" style="width:0%;height:100%;background:#ef4444;transition:width 0.25s;"></div></div></div>`;
    document.body.appendChild(ov);

    let tick = 0;
    const timer = setInterval(() => {
      tick++;
      const pct = Math.min(100, Math.round((tick / totalTicks) * 100));
      const bar = document.getElementById('car-fx-bar');
      const bursts = document.getElementById('car-fx-bursts');
      const stTxt = document.getElementById('car-fx-status');
      if (bar) bar.style.width = pct + '%';

      playBlastSound(isRocket);
      if (bursts) {
        const bx = 110 + Math.floor(Math.random() * 175);
        const by = 35 + Math.floor(Math.random() * 55);
        bursts.innerHTML = isRocket
          ? `<circle cx="${bx}" cy="${by}" r="18" fill="#f97316" fill-opacity="0.85"/><circle cx="${bx}" cy="${by}" r="9" fill="#fef08a"/>`
          : `<line x1="88" y1="76" x2="${bx}" y2="${by}" stroke="#fde047" stroke-width="2" stroke-dasharray="6 4"/><circle cx="${bx}" cy="${by}" r="6" fill="#ef4444"/>`;
      }
      if (stTxt) {
        stTxt.textContent = isRocket
          ? `💥 Залп #${tick}/${totalTicks}: огневой вал накрывает сектор...`
          : `🔥 Очередь #${tick}/${totalTicks}: крупнокалиберный свинец косит цели...`;
      }

      if (tick >= totalTicks) {
        clearInterval(timer);
        let killed = 0, damaged = 0;
        const alive = enemies.filter(e => !e.dead && Number(e.rank || 0) <= w.maxRank);

        if (alive.length > 0) {
          if (Math.random() < 0.50) {
            // 50% шанс: мгновенно убить 1 цель допустимого ранга (Элита/Скреббер и ниже)
            const trg = alive.slice().sort((a, b) => Number(b.rank || 0) - Number(a.rank || 0));
            trg.hp = 0;
            trg.dead = true;
            killed = 1;
          } else {
            // 50% шанс: отнять 30% ОЗ у всех врагов допустимого ранга
            alive.forEach(en => {
              const cut = Math.max(1, Math.round((en.maxHp || en.hp || 50) * 0.30));
              en.hp = Math.max(1, (en.hp || 10) - cut);
              damaged++;
            });
          }
        }

        // Ракетный комплекс дополнительно оглушает всех выживших врагов на 2 хода
        if (isRocket) {
          enemies.filter(e => !e.dead).forEach(en => {
            en.stun = Math.max(en.stun || 0, 2);
          });
        }

        setTimeout(() => {
          if (ov.parentNode) ov.remove();
          if (onComplete) onComplete({ killed, damaged, stunned: isRocket ? 2 : 0 });
        }, 450);
      }
    }, stepMs);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p22a: БЛИЖНИЙ РЕЙД НА АВТО (-50% БАКА), ДОРОГА И БАГАЖНИК (6 ОХ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function findSquadCarOwner(squad) {
    if (!Array.isArray(squad)) return null;
    for (const sq of squad) {
      const real = STIKS.findHeroByUid(sq.uid) || sq;
      if (real && real.hasCar && real.hasCarKey && real.car) {
        const need = Math.ceil((real.car.maxFuel || 100) * 0.50);
        if ((real.car.fuel || 0) >= need) return real;
      }
    }
    return null;
  }

  // 1. Кнопка выезда в ближний рейд на машине в Лобби
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    const vp = document.getElementById('game-viewport');
    if (!vp || !Array.isArray(this.squad) || !this.squad.length) return;
    const owner = findSquadCarOwner(this.squad);
    if (!owner) return;

    const startBtn = vp.querySelector('button[onclick="STIKS.launchMap(\'start\')"]');
    if (startBtn && startBtn.parentNode && !document.getElementById('btn-raid-by-car')) {
      const cBtn = document.createElement('button');
      cBtn.id = 'btn-raid-by-car';
      cBtn.className = 'btn';
      cBtn.style.cssText = 'flex:1;border-color:#38bdf8;color:#bae6fd;font-weight:bold;';
      cBtn.textContent = `${owner.car.ico || '🚙'} Авто-рейд (-50% бака)`;
      cBtn.onclick = () => STIKS.launchCarRaid('start', owner.uid);
      startBtn.parentNode.insertBefore(cBtn, startBtn.nextSibling);
    }
  };

  // 2. Старт ближнего рейда на машине (-50% бака + 1 проверка встречи до Кусача)
  STIKS.launchCarRaid = function(dKey, ownerUid) {
    const owner = this.findHeroByUid(ownerUid);
    if (!owner || !owner.car) return;
    const costFuel = Math.ceil((owner.car.maxFuel || 100) * 0.50);
    if ((owner.car.fuel || 0) < costFuel) {
      this.log('⛽ Недостаточно топлива (нужно минимум 50% бака)!');
      return;
    }

    owner.car.fuel -= costFuel;
    this.saveDB();
    this.launchMap(dKey || 'start');

    const s = this.db && this.db.session;
    if (!s || !Array.isArray(s.players)) return;
    s.activeCarOwnerUid = owner.uid;
    s.players.forEach(pl => {
      pl.carTrunk = Array.isArray(pl.carTrunk) ? pl.carTrunk : [];
      pl.carTrunkCap = Number(owner.car.trunk || 500);
    });

    // 1 дорожная встреча привлечённых монстров (ранги 0..6 до Кусача)
    const r = Math.min(6, Math.floor(Math.random() * 6) + 1);
    const cnt = Math.floor(Math.random() * 3) + 1;
    const zRanks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || [];
    const rInfo = zRanks[r] || { name: 'Заражённый', hp: 50, dmg: 10, minLvl: 1 };
    const leadPl = s.players.at(0);

    if (this.checkCarRoadRam(owner.car, r)) {
      const spAuto = r >= 3 ? Math.pow(4, r - 3) * cnt : 0;
      const webAuto = r < 3 ? cnt * 2 : 0;
      if (spAuto > 0) leadPl.spores = leadPl.sporans = this._cleanSporans(leadPl) + spAuto;
      if (webAuto > 0) leadPl.inv.push({ n: '🕸️ Паутина Улья', cat: 'supply', slot: 'use', isWeb: true, rank: 1, w: 0, q: webAuto });
      leadPl.inv = this.stackInventory(leadPl.inv);
      this.syncHeroProfile(leadPl);
      this.log(`💥 ДОРОЖНЫЙ ТАРАН! ${owner.car.name} сбил стаю (${rInfo.name} ×${cnt})! Трофеи собраны с капота: ${spAuto > 0 ? spAuto + ' 💎' : webAuto + ' 🕸️'}.`);
    } else {
      const enemies = Array.from({ length: cnt }, (_, i) => ({
        name: rInfo.name + ' #' + (i + 1), rank: r, lvl: rInfo.minLvl || 1, hp: rInfo.hp, maxHp: rInfo.hp, dmg: rInfo.dmg, isHuman: false
      }));
      s.combat = { zId: 'road_enc', enemies };
      global.STIKS_COMBAT_CORE.startFromHero(leadPl, enemies, 'road_enc');
      this.log(`🚨 ДОРОЖНАЯ ЗАСАДА! Броня авто не пробила ${rInfo.name} — отбивайтесь в пути!`);
      this.renderCombat();
      return;
    }

    this.saveDB();
    if (this.renderGame) this.renderGame();
  };

  // 3. Выгрузка вещей из рюкзака в багажник машины (6 ОХ)
  STIKS.getTrunkWeight = function(p) {
    return Math.round(((p && p.carTrunk) || []).reduce((acc, it) => acc + (Number(it.w || 0) * Math.max(1, Number(it.q || 1))), 0) * 10) / 10;
  };

  STIKS.openCarTrunkModal = function() {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    if (!p || !s.activeCarOwnerUid) return;

    const old = document.getElementById('stiks-car-trunk-modal');
    if (old) old.remove();
    const curW = this.getTrunkWeight(p), capW = p.carTrunkCap || 500;

    const ov = document.createElement('div');
    ov.id = 'stiks-car-trunk-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,6,5,0.94);z-index:9650;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#e6f5eb;';
    let h = `<div style="width:100%;max-width:410px;max-height:88dvh;overflow-y:auto;background:#121614;border:2px solid #38bdf8;border-radius:8px;padding:12px;font-size:11px;">` +
      `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b style="color:#7dd3fc;">📦 БАГАЖНИК (${curW} / ${capW} кг)</b><button class="btn btn-danger" style="width:auto;padding:3px 8px;" onclick="document.getElementById('stiks-car-trunk-modal').remove()">✖</button></div>` +
      `<div style="color:#fde047;font-size:10px;margin-bottom:8px;">Перенос всей добычи в багажник стоит 6 ОХ (текущие ОХ: ${p.stepsLeft}).</div>`;
    (p.inv || []).forEach(it => {
      h += `<div style="padding:3px 0;border-bottom:1px solid #1e293b;">• ${it.n} x${it.q || 1} (${Math.round((it.w || 0) * (it.q || 1) * 10) / 10} кг)</div>`;
    });
    h += `<button id="btn-confirm-trunk-load" class="btn btn-primary" ${(!p.inv.length || p.stepsLeft < 6) ? 'disabled' : ''} style="width:100%;margin-top:10px;padding:8px;">📦 Выгрузить всё в машину (6 ОХ)</button></div>`;
    ov.innerHTML = h;
    document.body.appendChild(ov);

    const btn = document.getElementById('btn-confirm-trunk-load');
    if (btn) btn.onclick = function() {
      if (p.stepsLeft < 6) return;
      const invW = STIKS.getInvWeight(p);
      if (STIKS.getTrunkWeight(p) + invW > capW) { STIKS.log('❌ В багажнике не хватает места!'); return; }
      p.stepsLeft -= 6;
      p.carTrunk = STIKS.stackInventory([...(p.carTrunk || []), ...p.inv]);
      p.inv = [];
      STIKS.normalizePlayerStats(p); STIKS.syncHeroProfile(p); STIKS.saveDB();
      ov.remove();
      STIKS.log(`📦 ${p.name} перегрузил добычу в багажник (${STIKS.getTrunkWeight(p)}/${capW} кг).`);
      if (STIKS.renderGame) STIKS.renderGame();
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p22b: ВЫГРУЗКА С БОРТА В ПОСЕЛЕНИИ И «ОГНЕВАЯ ПОДДЕРЖКА» В БОЮ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  // 1. Кнопка выгрузки в багажник в рейде и синхронизация багажника в профиль героя
  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origRenderGame();
    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat || !s.activeCarOwnerUid) return;
    const p = s.players.at(s.activeIdx);
    if (!p) return;

    const rootCol = vp.firstElementChild;
    if (rootCol && !document.getElementById('btn-open-car-trunk')) {
      const tBtn = document.createElement('button');
      tBtn.id = 'btn-open-car-trunk';
      tBtn.className = 'btn';
      tBtn.style.cssText = 'width:100%;padding:6px;border-color:#38bdf8;color:#bae6fd;font-weight:bold;';
      tBtn.textContent = `📦 Выгрузить в машину (${this.getTrunkWeight(p)}/${p.carTrunkCap || 500} кг • 6 ОХ)`;
      tBtn.onclick = () => STIKS.openCarTrunkModal();
      rootCol.insertBefore(tBtn, rootCol.lastElementChild);
    }
  };

  const origSync = STIKS.syncHeroProfile.bind(STIKS);
  STIKS.syncHeroProfile = function(pl) {
    const t = origSync(pl);
    if (pl && t && Array.isArray(pl.carTrunk)) {
      t.carTrunk = JSON.parse(JSON.stringify(pl.carTrunk));
    }
    return t;
  };

  // 2. Разгрузка «с борта» в Поселении и Лавке (без проверки перегруза для быстрой продажи/тайника)
  STIKS.unloadCarTrunkAll = function(uid) {
    const hr = this.findHeroByUid(uid);
    if (!hr || !Array.isArray(hr.carTrunk) || !hr.carTrunk.length) return;
    hr.inv = this.stackInventory([...(hr.inv || []), ...hr.carTrunk]);
    hr.carTrunk = [];
    this.saveDB();
    this.log(`📦 ${hr.name} разгрузил весь багажник «с борта» (без учёта перегруза для продажи/тайника).`);
  };

  const origRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    origRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const hr = this.findHeroByUid(this._settlementActiveUid);
    if (!modal || !hr || !Array.isArray(hr.carTrunk) || !hr.carTrunk.length) return;

    const box = modal.firstElementChild;
    if (!box || document.getElementById('btn-sett-unload-trunk')) return;
    const cnt = hr.carTrunk.reduce((a, it) => a + Math.max(1, Number(it.q || 1)), 0);
    const bar = document.createElement('div');
    bar.id = 'btn-sett-unload-trunk';
    bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:#102230;border:1px solid #38bdf8;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;';
    bar.innerHTML = `<span style="color:#bae6fd;">🚙 В багажнике: <b>${cnt} шт.</b></span>` +
      `<button class="btn btn-primary" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.unloadCarTrunkAll('${hr.uid}');STIKS.renderSettlementModal('✅ Весь груз из багажника забран «с борта»!')">📦 Забрать всё</button>`;
    if (box.children.length >= 2) box.insertBefore(bar, box.children[2]);
  };

  const origRenderShop = STIKS.renderShopModal.bind(STIKS);
  STIKS.renderShopModal = function() {
    origRenderShop();
    const modal = document.getElementById('stiks-shop-modal');
    const hr = this.findHeroByUid(this.shopHeroUid);
    if (!modal || !hr || !Array.isArray(hr.carTrunk) || !hr.carTrunk.length) return;

    const box = modal.firstElementChild;
    if (!box || document.getElementById('btn-shop-unload-trunk')) return;
    const cnt = hr.carTrunk.reduce((a, it) => a + Math.max(1, Number(it.q || 1)), 0);
    const bar = document.createElement('div');
    bar.id = 'btn-shop-unload-trunk';
    bar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;background:#102230;border:1px solid #38bdf8;padding:6px 8px;margin-bottom:8px;border-radius:4px;';
    bar.innerHTML = `<span style="color:#bae6fd;">🚙 Груз в багажнике: <b>${cnt} шт.</b></span>` +
      `<button class="btn btn-primary" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.unloadCarTrunkAll('${hr.uid}');STIKS.renderShopModal()">📦 Выгрузить с борта</button>`;
    if (box.children.length >= 2) box.insertBefore(bar, box.children[2]);
  };

  // 3. Способность «📡 Огневая поддержка» в бою (пропуск текущей атаки -> удар оружия авто перед следующей атакой)
  function getActiveRaidCar() {
    const s = STIKS.db && STIKS.db.session;
    if (!s || !s.activeCarOwnerUid) return null;
    const owner = STIKS.findHeroByUid(s.activeCarOwnerUid);
    return (owner && owner.car && owner.car.weapon) ? owner.car : null;
  }

  if (UI && CORE) {
    UI.callCarFireSupport = async function() {
      const st = CORE.state;
      const car = getActiveRaidCar();
      if (!st || st.busy || st.finished || !car || st.fireSupportUsed) return;
      st.fireSupportUsed = true;
      st.fireSupportQueued = true;
      st.busy = true;
      this.log(`📡 <b>${st.player.name}</b> зажал тангенту пульта: вызов огня с <b>${car.name} (${car.weapon.name})</b>! Удар накроет врагов перед следующей атакой.`);
      this.renderStage();
      await this.runEnemiesTurn();
    };

    const origActAttack = UI.actAttack.bind(UI);
    UI.actAttack = async function() {
      const st = CORE.state;
      const car = getActiveRaidCar();
      if (st && st.fireSupportQueued && car && !st.finished) {
        st.fireSupportQueued = false;
        st.busy = true;
        this.renderStage();
        await new Promise(res => {
          STIKS.playCarWeaponStrike(car, st.enemies, (info) => {
            this.log(`🚀 <b>[Огневая поддержка: ${car.weapon.name}]</b>: убито ${info.killed}, ранено (-30% ОЗ) ${info.damaged}${info.stunned ? ', оглушение на 2 хода!' : '!'}`);
            res();
          });
        });
        st.busy = false;
        this.renderStage();
        if (this.checkBattleEnd()) return;
      }
      await origActAttack();
    };

    const origRenderStage = UI.renderStage.bind(UI);
    UI.renderStage = function() {
      origRenderStage();
      const st = CORE.state;
      const car = getActiveRaidCar();
      const abBox = document.getElementById('battle-abilities');
      if (!st || st.finished || !car || !abBox || document.getElementById('btn-car-fire-supp')) return;

      const btn = document.createElement('button');
      btn.id = 'btn-car-fire-supp';
      btn.className = 'btn btn-danger';
      btn.disabled = Boolean(st.busy || st.fireSupportUsed);
      btn.style.cssText = 'text-align:left;font-weight:bold;';
      btn.textContent = st.fireSupportUsed
        ? `📡 Огневая поддержка (${car.weapon.name}) — Использовано`
        : `📡 Огневая поддержка: ${car.weapon.name} (пропуск атаки → залп перед след. ходом)`;
      btn.onclick = () => UI.callCarFireSupport();
      abBox.appendChild(btn);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p23a: ДАЛЬНИЙ РЕЙД (-100% БАКА) И 3 КРУГА ВСТРЕЧ ДО ЭЛИТЫ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function findFullTankCarOwner(squad) {
    if (!Array.isArray(squad)) return null;
    for (const sq of squad) {
      const real = STIKS.findHeroByUid(sq.uid) || sq;
      if (real && real.hasCar && real.hasCarKey && real.car) {
        if ((real.car.fuel || 0) >= (real.car.maxFuel || 100)) return real;
      }
    }
    return null;
  }

  // 1. Кнопка «🛣️ Дальний рейд (-100% бака)» в Лобби
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    const vp = document.getElementById('game-viewport');
    if (!vp || !Array.isArray(this.squad) || !this.squad.length) return;
    const owner = findFullTankCarOwner(this.squad);
    if (!owner) return;

    const carBtn = document.getElementById('btn-raid-by-car');
    if (carBtn && carBtn.parentNode && !document.getElementById('btn-far-car-raid')) {
      const fBtn = document.createElement('button');
      fBtn.id = 'btn-far-car-raid';
      fBtn.className = 'btn btn-danger';
      fBtn.style.cssText = 'flex:1;font-weight:bold;';
      fBtn.textContent = '🛣️ Дальний рейд (-100%)';
      fBtn.onclick = () => STIKS.launchFarCarRaid(owner.uid);
      carBtn.parentNode.appendChild(fBtn);
    }
  };

  // 2. Дальний рейд: -100% бака + 3 круга проверок встречи в пути (ранги до Элиты = 8)
  STIKS.launchFarCarRaid = function(ownerUid) {
    const owner = this.findHeroByUid(ownerUid);
    if (!owner || !owner.car) return;
    const maxF = owner.car.maxFuel || 100;
    if ((owner.car.fuel || 0) < maxF) {
      this.log('⛽ Для Дальнего рейда нужен полный бак (100%)!');
      return;
    }

    owner.car.fuel = 0;
    const leadSq = this.squad;
    const lead = (leadSq && this.findHeroByUid(leadSq.uid)) || owner;
    const zRanks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || [];
    const roadLog = [];
    const ambushEnemies = [];

    for (let leg = 1; leg <= 3; leg++) {
      const r = Math.min(8, Math.floor(Math.random() * 8) + 1); // до Элиты (8)
      const cnt = Math.floor(Math.random() * 2) + 1;
      const rInfo = zRanks[r] || { name: 'Заражённый', hp: 100, dmg: 25, minLvl: 10 };

      if (this.checkCarRoadRam(owner.car, r)) {
        const spAuto = r >= 3 ? Math.pow(4, r - 3) * cnt : 0;
        const webAuto = r < 3 ? cnt * 2 : 0;
        if (spAuto > 0) lead.spores = lead.sporans = this._cleanSporans(lead) + spAuto;
        if (webAuto > 0) lead.inv.push({ n: '🕸️ Паутина Улья', cat: 'supply', slot: 'use', isWeb: true, rank: 1, w: 0, q: webAuto });
        roadLog.push(`Круг ${leg}/3: 💥 Таран сбил ${rInfo.name} ×${cnt} (+${spAuto > 0 ? spAuto + '💎' : webAuto + '🕸️'})`);
      } else {
        roadLog.push(`Круг ${leg}/3: 🚨 Прорыв не удался! На пути ${rInfo.name} ×${cnt}`);
        for (let i = 0; i < cnt; i++) {
          ambushEnemies.push({
            name: `${rInfo.name} (Трасса ${leg})`, rank: r, lvl: rInfo.minLvl || 20,
            hp: rInfo.hp, maxHp: rInfo.hp, dmg: rInfo.dmg, isHuman: false
          });
        }
      }
    }

    lead.inv = this.stackInventory(lead.inv || []);
    roadLog.forEach(line => this.log('🛣️ ' + line));

    const arriveAtFarSettlement = () => {
      this.squad.forEach(sq => {
        const h = this.findHeroByUid(sq.uid);
        if (h) h.inFarSettlement = true;
      });
      owner.inFarSettlement = true;
      this.saveDB();
      this.log(`🏙️ Отряд прорвался через трассу и прибыл в ДАЛЬНЕЕ ПОСЕЛЕНИЕ!`);
      if (typeof this.openFarSettlement === 'function') this.openFarSettlement(owner.uid);
    };

    if (!ambushEnemies.length) {
      arriveAtFarSettlement();
      return;
    }

    // Если в дороге попалась Элита или не хватило тарана — авто-залп оружия машины или дорожный бой
    const startRoadBattle = () => {
      const alive = ambushEnemies.filter(e => !e.dead);
      if (!alive.length) { arriveAtFarSettlement(); return; }
      this.db.session = {
        turn: 1, activeIdx: 0, diffKey: 'hard', diffMod: 1, grid: [],
        players: [JSON.parse(JSON.stringify(lead))], zombies: [], pendingSpores: 0,
        activeCarOwnerUid: owner.uid, isFarRoadBattle: true
      };
      this.pullProfileToPlayer(this.db.session.players);
      this.normalizePlayerStats(this.db.session.players);
      this.db.session.combat = { zId: 'far_road', enemies: alive };
      global.STIKS_COMBAT_CORE.startFromHero(this.db.session.players, alive, 'far_road');
      this.renderCombat();
    };

    if (owner.car.weapon) {
      this.playCarWeaponStrike(owner.car, ambushEnemies, () => startRoadBattle());
    } else {
      startRoadBattle();
    }
  };

  // Завершение дорожного боя -> переход в Дальнее Поселение
  const origCloseCombat = STIKS.closeCombatModal.bind(STIKS);
  STIKS.closeCombatModal = function() {
    const s = this.db && this.db.session;
    const wasFarRoad = Boolean(s && s.isFarRoadBattle);
    const ownerUid = s && s.activeCarOwnerUid;
    origCloseCombat();
    if (wasFarRoad) {
      this.db.session = null;
      this.squad.forEach(sq => {
        const h = this.findHeroByUid(sq.uid);
        if (h && h.status !== 'dead') h.inFarSettlement = true;
      });
      this.saveDB();
      if (typeof this.openFarSettlement === 'function') this.openFarSettlement(ownerUid);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p23b: ДАЛЬНЕЕ ПОСЕЛЕНИЕ, ЧЁРНЫЙ РЫНОК (4+) И СЕКТОРА +1 / +2 (x2)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Чёрный рынок Дальнего Поселения (редкие товары 4+ рангов и жемчуг)
  STIKS.openFarBlackMarket = function(uid) {
    const hr = this.findHeroByUid(uid);
    if (!hr) return;
    const highCards = (this.EXTENDED_CARDS || []).filter(x => Number(x.rank || 1) >= 4);
    const rarePearls = [
      { n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'black', rank: 4, price: 1000, w: 0.1, q: 1 },
      { n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'red', rank: 4, price: 3000, w: 0.1, q: 1 },
      { n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 5, price: 1000000, w: 0.1, q: 1 }
    ];
    hr.traderStock = [...highCards, ...rarePearls].sort(() => Math.random() - 0.5).slice(0, 8).map(x => Object.assign({ q: 1 }, x));
    hr.traderStockLvl = hr.lvl || 0;
    this.openShop(hr.uid);
  };

  // 2. Выход из Дальнего Поселения на локации сложности +1 и +2 со спавном врагов x2
  STIKS.launchFarSector = function(uid, tierPlus) {
    const hr = this.findHeroByUid(uid);
    if (!hr) return;
    if (!this.squad.some(s => s.uid === hr.uid)) {
      this.squad = [JSON.parse(JSON.stringify(hr))];
    }
    const modeKey = tierPlus >= 2 ? 'far2' : 'far1';
    this.launchMap(modeKey);
  };

  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || (dKey !== 'far1' && dKey !== 'far2') || !Array.isArray(s.grid)) return;

    const plus = dKey === 'far2' ? 2 : 1;
    s.diffMod = plus; // сложность +1 / +2 по врагам и луту

    // Повышенный шанс спавна врагов x2 (удваиваем количество угроз на карте)
    const targetZ = (s.zombies.length || 48) * 2;
    let tries = 0;
    while (s.zombies.length < targetZ && tries < 4000) {
      tries++;
      const zx = Math.floor(Math.random() * 58) + 1;
      const zy = Math.floor(Math.random() * 58) + 1;
      if (s.grid[zy][zx].blocked || s.players.some(pl => Math.abs(pl.x - zx) <= 2 && Math.abs(pl.y - zy) <= 2)) continue;
      const isAmbush = (s.zombies.length % 3 === 0);
      s.zombies.push({ id: 'z_far_' + s.zombies.length, x: zx, y: zy, type: isAmbush ? 'ambush' : 'roam', hidden: isAmbush, rankMod: plus, tPos: null, isHuman: false, arch: 'infected' });
    }
    this.saveDB();
    this.log(`☣️ ДАЛЬНИЙ СЕКТОР (+${plus}): сложность врагов и лута +${plus}, плотность угроз ×2 (${s.zombies.length} шт.)!`);
    if (this.renderGame) this.renderGame();
  };

  // Масштабирование лута в Дальних секторах (+1 -> ранг 3+, +2 -> ранг 4+)
  const origGenCluster = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    const it = origGenCluster(cat, domCal);
    const s = this.db && this.db.session;
    if (!it || !s || (s.diffKey !== 'far1' && s.diffKey !== 'far2')) return it;
    const minR = s.diffKey === 'far2' ? 4 : 3;
    if (Number(it.rank || 1) < minR) {
      const mult = Math.pow(1.6, minR - Number(it.rank || 1));
      it.rank = minR;
      if (it.cls) it.cls = minR;
      if (it.a) it.a = Math.round(it.a * mult);
      if (it.d) it.d = Math.round(it.d * mult);
      if (it.heal) it.heal = Math.round(it.heal * mult);
      it.n = `${it.n} [Дальний P${minR}]`;
    }
    return it;
  };

  // 3. Интерфейс Дальнего Поселения (отдельный откат заведений + Чёрный рынок + Сектора +1/+2)
  STIKS.openFarSettlement = function(uid, lastMsg) {
    const hr = this.findHeroByUid(uid);
    if (!hr) return;
    this._farSettUid = hr.uid;
    const curLv = Number(hr.lvl || 0);
    const prev = hr.farSettlementState || {};
    hr.farSettlementState = {
      level: curLv,
      visited: (prev.level === curLv && prev.visited) ? prev.visited : {},
      counts: Object.assign({ shaman: 0, library: 0, range: 0, gym: 0, bar: 0 }, prev.counts || {})
    };

    const old = document.getElementById('stiks-far-sett-modal');
    if (old) old.remove();

    const ov = document.createElement('div');
    ov.id = 'stiks-far-sett-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,5,8,0.95);z-index:9680;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#e2e8f0;';

    let h = '<div style="width:100%;max-width:440px;max-height:92dvh;overflow-y:auto;background:#12131c;border:2px solid #a855f7;border-radius:8px;padding:12px;font-size:11px;">';
    h += `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #581c87;padding-bottom:6px;margin-bottom:8px;"><b style="color:#e9d5ff;font-size:13px;">🌌 ДАЛЬНЕЕ ПОСЕЛЕНИЕ: ${hr.name}</b><button class="btn btn-danger" style="width:auto;padding:3px 8px;" onclick="document.getElementById('stiks-far-sett-modal').remove();STIKS.renderLobby()">✖</button></div>`;
    h += `<div style="background:#1c162b;border:1px solid #6b21a8;padding:6px 8px;border-radius:4px;margin-bottom:8px;display:flex;justify-content:space-between;"><span>💎 Спораны: <b>${this._cleanSporans(hr)}</b></span><span>⛽ Бак авто: <b>${hr.car ? hr.car.fuel + '/' + hr.car.maxFuel : 'Нет'}</b></span></div>`;
    if (lastMsg) h += `<div style="background:#132419;border:1px solid #4ade80;color:#bbf7d0;padding:6px;border-radius:4px;margin-bottom:8px;">${lastMsg}</div>`;

    h += `<div style="display:flex;gap:5px;margin-bottom:8px;"><button class="btn" style="flex:1;border-color:#f59e0b;color:#fde047;" onclick="STIKS.openFarBlackMarket('${hr.uid}')">🏴‍☠️ Чёрный рынок (4+)</button>` +
      `<button class="btn" style="flex:1;border-color:#38bdf8;color:#bae6fd;" onclick="STIKS.farRefuelAndReturn('${hr.uid}')">🏠 Домой (50💎)</button></div>`;

    h += `<div style="display:flex;gap:5px;margin-bottom:8px;"><button class="btn btn-primary" style="flex:1;" onclick="document.getElementById('stiks-far-sett-modal').remove();STIKS.launchFarSector('${hr.uid}',1)">⚔️ Сектор +1 (враги ×2)</button>` +
      `<button class="btn btn-danger" style="flex:1;" onclick="document.getElementById('stiks-far-sett-modal').remove();STIKS.launchFarSector('${hr.uid}',2)">🔥 Сектор +2 (враги ×2)</button></div>`;

    Object.keys(this.settlement.PLACES).forEach(pk => {
      const pl = this.settlement.PLACES[pk];
      const vis = Boolean(hr.farSettlementState.visited[pk]);
      const cost = Math.pow(2, Number(hr.farSettlementState.counts[pk] || 0)) + (hr.isKvaz ? 2 : 0);
      h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#0e1017;border:1px solid #2e3447;padding:5px 7px;margin-bottom:4px;border-radius:4px;">` +
        `<span><b>${pl.ico} ${pl.title}</b> (отдельный откат)</span>` +
        `<button class="btn ${vis ? '' : 'btn-primary'}" ${vis ? 'disabled' : ''} style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.visitFarPlace('${hr.uid}','${pk}')">${vis ? '✓ Был' : cost + ' 💎'}</button></div>`;
    });

    ov.innerHTML = h + '</div>';
    document.body.appendChild(ov);
  };

  STIKS.visitFarPlace = function(uid, pk) {
    const hr = this.findHeroByUid(uid);
    if (!hr || !hr.farSettlementState) return;
    const savedState = hr.settlementState;
    hr.settlementState = hr.farSettlementState;
    const res = this.settlement.visit(hr, pk);
    hr.farSettlementState = hr.settlementState;
    hr.settlementState = savedState;
    this.saveDB();
    this.openFarSettlement(uid, res.ok ? res.report : ('⚠️ ' + res.msg));
  };

  STIKS.farRefuelAndReturn = function(uid) {
    const hr = this.findHeroByUid(uid);
    if (!hr) return;
    if (this._cleanSporans(hr) < 50) { this.openFarSettlement(uid, '❌ Нужно 50 💎 на заправку для обратной дороги!'); return; }
    hr.spores = hr.sporans = hr.spores - 50;
    hr.inFarSettlement = false;
    if (hr.car) hr.car.fuel = 0;
    this.saveDB();
    const ov = document.getElementById('stiks-far-sett-modal');
    if (ov) ov.remove();
    this.log(`🏠 ${hr.name} заправился за 50 💎 и вернулся в Домашнее Поселение!`);
    if (this.renderLobby) this.renderLobby();
  };

  // Кнопка «🌌 Дальнее» в Лобби для бойцов, находящихся в Дальнем Поселении
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    list.forEach(hr => {
      if (!hr || !hr.inFarSettlement || hr.status === 'dead') return;
      const vp = document.getElementById('game-viewport');
      if (!vp) return;
      vp.querySelectorAll('div').forEach(row => {
        if (row.children.length === 2 && row.firstElementChild && row.firstElementChild.innerHTML.includes(`<b>${hr.name}</b>`)) {
          const btnBox = row.children;
          if (btnBox && !btnBox.querySelector('.btn-far-sett')) {
            const b = document.createElement('button');
            b.className = 'btn btn-far-sett';
            b.style.cssText = 'width:auto;padding:3px 6px;font-size:10px;border-color:#a855f7;color:#e9d5ff;';
            b.textContent = '🌌';
            b.title = 'Дальнее Поселение';
            b.onclick = () => STIKS.openFarSettlement(hr.uid);
            btnBox.insertBefore(b, btnBox.firstChild);
          }
        }
      });
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p24a: БАЗА ЗАРАЖЁННЫХ «ГНЕЗДО» — РАБОТЫ, ЧАН И 5 ЗАВЕДЕНИЙ УЛЬЯ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.nest = {
    TASKS: {
      slime_pit: { id: 'slime_pit', title: '🫠 Слизевая яма',      cost: 2, gain: 0, sfx: 'snore',   desc: 'Сон в тёплой слизи Улья: полные ОЗ и бодрость (-2 💎).' },
      guts_stash:{ id: 'guts_stash',title: '🫀 Схрон с потрохами', cost: 1, gain: 0, sfx: 'chomp',   desc: 'Быстрый перекус требухой: полная сытость и жажда (-1 💎).' },
      feast_vat: { id: 'feast_vat', title: '🍲 Пиршественный чан', cost: 2, gain: 0, sfx: 'chomp',   desc: 'Плотный пир из чана: полная сытость и +1 Выносливость (-2 💎).' },
      unload_meat:{id: 'unload_meat',title:'🥩 Разгружать мясо',   cost: 0, gain: 2, sfx: 'saw',     desc: 'Таскать туши в холодильник Улья: +2 💎 и +1 Сила.' },
      clean_lat: { id: 'clean_lat', title: '💩 Чистить отхожий угол', cost: 0, gain: 2, sfx: 'pickaxe', desc: 'Разгребать завалы Гнезда: +2 💎 и +1 Выносливость.' },
      crush_bone:{ id: 'crush_bone',title: '🦴 Дробить кости',     cost: 0, gain: 2, sfx: 'anvil',   desc: 'Колоть кости на костный мозг: +2 💎 и +1 Сила.' }
    },

    PLACES: {
      broodmother:{ id: 'broodmother',ico: '🕷️', title: 'Матка Улья',      desc: '+Цена к Духу и +1 ур. к случайному Дару Улья' },
      spore_pool: { id: 'spore_pool', ico: '🍄', title: 'Споровый омут',   desc: '+Цена к Интеллекту и новая запись в Архив' },
      hunt_pit:   { id: 'hunt_pit',   ico: '🩸', title: 'Охотничья яма',   desc: '+Цена/2 к Ловкости и +Цена/2 к Скорости' },
      bone_yard:  { id: 'bone_yard',  ico: '🦴', title: 'Костяной двор',   desc: '+Цена к Силе' },
      ferment_pit:{ id: 'ferment_pit',ico: '🧪', title: 'Бродильная яма',  desc: '+Цена к Выносливости (50% риск «Бешеного гона»!)' }
    },

    ensureState(hr) {
      if (!hr) return null;
      STIKS.bindHeroCompat(hr);
      const curLv = Number(hr.lvl || 0);
      const prev = hr.nestState || {};
      hr.nestState = {
        level: curLv,
        visited: (prev.level === curLv && prev.visited) ? prev.visited : {},
        counts: Object.assign({ broodmother: 0, spore_pool: 0, hunt_pit: 0, bone_yard: 0, ferment_pit: 0 }, prev.counts || {}),
        ritualUsed: (prev.level === curLv) ? Boolean(prev.ritualUsed) : false
      };
      hr.nestFine = Number(hr.nestFine || 0);
      return hr.nestState;
    },

    getPlaceCost(hr, pk) {
      const st = this.ensureState(hr);
      const n = st ? Math.max(0, Math.floor(Number(st.counts[pk]) || 0)) : 0;
      return Math.pow(2, n);
    },

    runTask(hr, tId) {
      const t = this.TASKS[tId];
      if (!hr || !t) return { ok: false, msg: 'Ошибка задачи.' };
      STIKS.normalizePlayerStats(hr);
      if (Number(hr.nestFine || 0) > 0) {
        return { ok: false, msg: `🚨 Надсмотрщики Улья не пускают в «${t.title}»! Оплатите штраф (${hr.nestFine} 💎).` };
      }
      if (t.cost > 0 && STIKS._cleanSporans(hr) < t.cost) {
        return { ok: false, msg: `⚠️ Не хватает споранов для «${t.title}» (нужно ${t.cost} 💎).` };
      }
      if (t.gain > 0) {
        const fCost = Math.ceil(hr.maxFood * 0.34);
        const sCost = Math.ceil(hr.maxStamina * 0.34);
        if ((hr.food || 0) < fCost || (hr.stamina || 0) < sCost) {
          return { ok: false, msg: `⚠️ Слишком голоден или вымотан! Нужно минимум ${fCost} Сытости и ${sCost} Бодрости.` };
        }
        hr.food = Math.max(0, (hr.food || 0) - fCost);
        hr.stamina = Math.max(0, (hr.stamina || 0) - sCost);
        hr.spores = hr.sporans = STIKS._cleanSporans(hr) + t.gain;
        if (t.id === 'clean_lat') hr.stats.end = STIKS._round100((hr.stats.end || 10) + 1);
        else hr.stats.str = STIKS._round100((hr.stats.str || 10) + 1);
      } else {
        hr.spores = hr.sporans = STIKS._cleanSporans(hr) - t.cost;
        if (t.id === 'slime_pit') { hr.hp = hr.maxHp; hr.stamina = hr.maxStamina; }
        else if (t.id === 'guts_stash') { hr.food = hr.maxFood; hr.water = hr.maxWater; }
        else if (t.id === 'feast_vat') { hr.food = hr.maxFood; hr.water = hr.maxWater; hr.stats.end = STIKS._round100((hr.stats.end || 10) + 1); }
      }
      if (typeof STIKS.playWorkSound === 'function') STIKS.playWorkSound(t.sfx);
      STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
      return { ok: true, msg: `✅ ${t.title}: выполнено!` };
    },

    visit(hr, pk) {
      const st = this.ensureState(hr);
      if (Number(hr.nestFine || 0) > 0) return { ok: false, msg: `Вход закрыт охраной Гнезда! Штраф: ${hr.nestFine} 💎.` };
      const pl = this.PLACES[pk];
      if (!pl) return { ok: false, msg: 'Неизвестное место.' };
      if (st.visited[pk]) return { ok: false, msg: `Вы уже были в «${pl.title}» на уровне ${st.level}.` };

      const cost = this.getPlaceCost(hr, pk);
      if (STIKS._cleanSporans(hr) < cost) return { ok: false, msg: `Недостаточно споранов (нужно ${cost} 💎).` };

      hr.spores = hr.sporans = hr.spores - cost;
      st.visited[pk] = true;
      st.counts[pk] = Number(st.counts[pk] || 0) + 1;

      let rep = '';
      if (pk === 'broodmother') {
        hr.stats.spi = STIKS._round100((hr.stats.spi || 10) + cost);
        rep = `🕷️ Матка Улья одарила силой: Дух +${cost}.`;
        const gKeys = Object.keys(hr.gifts || {});
        if (gKeys.length) {
          const pick = gKeys[Math.floor(Math.random() * gKeys.length)];
          const nl = Math.min(30, Number(hr.gifts[pick].lvl || 1) + 1);
          hr.gifts[pick].lvl = hr.gifts[pick].level = nl;
          rep += ` Дар «${(STIKS.DARS[pick] && STIKS.DARS[pick].name) || pick}» усилен до Ур.${nl}!`;
        }
      } else if (pk === 'spore_pool') {
        hr.stats.int = STIKS._round100((hr.stats.int || 10) + cost);
        rep = `🍄 Погружение в Споровый омут: Интеллект +${cost}.`;
        if (typeof STIKS.unlockNextArchiveEntry === 'function') {
          const arc = STIKS.unlockNextArchiveEntry();
          if (arc) rep += ` Открыта запись Архива #${arc}!`;
        }
      } else if (pk === 'hunt_pit') {
        const half = Math.floor(cost / 2), rem = cost - half;
        hr.stats.agi = STIKS._round100((hr.stats.agi || 10) + half);
        hr.stats.spd = STIKS._round100((hr.stats.spd || 10) + rem);
        rep = `🩸 Тренировка в Охотничьей яме: Ловкость +${half}, Скорость +${rem}.`;
      } else if (pk === 'bone_yard') {
        hr.stats.str = STIKS._round100((hr.stats.str || 10) + cost);
        rep = `🦴 Разминка на Костяном дворе: Сила +${cost}.`;
      } else if (pk === 'ferment_pit') {
        if (Math.random() < 0.50) {
          ['str', 'agi', 'spd', 'end'].forEach(k => { hr.stats[k] = STIKS._round100((hr.stats[k] || 10) + 2); });
          hr.nestFine = cost * 5;
          rep = `🧪 БЕШЕНЫЙ ГОН В БРОДИЛЬНОЙ ЯМЕ! ${hr.name} разнёс кладку и перекусал охрану: Сил/Ловк/Скор/Вын +2! Штраф Гнезда: <b>${hr.nestFine} 💎</b> (заведения заблокированы до оплаты).`;
        } else {
          hr.stats.end = STIKS._round100((hr.stats.end || 10) + cost);
          rep = `🧪 Бродильная яма: Выносливость +${cost}.`;
        }
      }

      STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
      return { ok: true, msg: rep + ` Следующий вход: ${this.getPlaceCost(hr, pk)} 💎.` };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p24b-1: SVG-КАРТА «ГНЕЗДА» И ДЕЙСТВИЯ УЛЬЯ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.nest) return;

  STIKS.nest.renderMapSVG = function(hr) {
    const st = this.ensureState(hr);
    const fine = Number(hr.nestFine || 0);
    const c = (pk) => this.getPlaceCost(hr, pk);
    const vis = (pk) => Boolean(st && st.visited && st.visited[pk]);

    const places = [
      ['broodmother', '🕷️', 'Матка', 6, '#c084fc'],
      ['spore_pool', '🍄', 'Омут', 77, '#38bdf8'],
      ['hunt_pit', '🩸', 'Охота', 148, '#4ade80'],
      ['bone_yard', '🦴', 'Кости', 219, '#fb923c'],
      ['ferment_pit', '🧪', 'Бродильня', 290, '#f43f5e']
    ].map(([id, ico, lbl, x, col]) => {
      const done = vis(id) || fine > 0;
      const pTxt = fine > 0 ? '🔒ШТРАФ' : (vis(id) ? '✓ БЫЛ' : (c(id) + '💎'));
      return `<g style="cursor:pointer;opacity:${done ? '0.62' : '1'}" onclick="STIKS.nestAction('visit','${id}')">` +
        `<rect x="${x}" y="110" width="64" height="72" rx="4" fill="#181014" stroke="${col}"/>` +
        `<text x="${x + 32}" y="137" text-anchor="middle" font-size="18">${ico}</text>` +
        `<text x="${x + 32}" y="153" text-anchor="middle" fill="#f3e8ff" font-size="8" font-family="monospace">${lbl}</text>` +
        `<text x="${x + 32}" y="167" text-anchor="middle" fill="${done ? '#94a3b8' : '#fbbf24'}" font-size="8" font-family="monospace">${pTxt}</text></g>`;
    }).join('');

    return '<svg viewBox="0 0 360 195" width="100%" style="background:#0c090b;border:1px solid #8f2d2d;border-radius:6px;display:block;">' +
      '<rect width="360" height="195" fill="#140d10"/><line x1="0" y1="92" x2="360" y2="92" stroke="#4a1c24" stroke-width="1.5"/>' +
      '<g style="cursor:pointer" onclick="STIKS.nestAction(\'task\',\'slime_pit\')"><rect x="6" y="18" width="53" height="72" rx="3" fill="#1b2430" stroke="#38bdf8"/><text x="32" y="48" text-anchor="middle" font-size="16">🫠</text><text x="32" y="64" text-anchor="middle" fill="#bae6fd" font-size="7.5" font-family="monospace">Слизь -2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.nestAction(\'task\',\'guts_stash\')"><rect x="65" y="24" width="53" height="66" rx="3" fill="#1b291e" stroke="#4ade80"/><text x="91" y="50" text-anchor="middle" font-size="16">🫀</text><text x="91" y="66" text-anchor="middle" fill="#bbf7d0" font-size="7.5" font-family="monospace">Схрон -1💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.nestAction(\'task\',\'feast_vat\')"><rect x="124" y="20" width="53" height="70" rx="3" fill="#291d14" stroke="#fb923c"/><text x="150" y="48" text-anchor="middle" font-size="16">🍲</text><text x="150" y="64" text-anchor="middle" fill="#fed7aa" font-size="7.5" font-family="monospace">Чан -2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.nestAction(\'task\',\'unload_meat\')"><rect x="183" y="22" width="53" height="68" rx="3" fill="#291418" stroke="#eab308"/><text x="209" y="48" text-anchor="middle" font-size="16">🥩</text><text x="209" y="64" text-anchor="middle" fill="#fef08a" font-size="7.5" font-family="monospace">Мясо +2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.nestAction(\'task\',\'clean_lat\')"><rect x="242" y="18" width="53" height="72" rx="3" fill="#241c13" stroke="#f43f5e"/><text x="268" y="48" text-anchor="middle" font-size="16">💩</text><text x="268" y="64" text-anchor="middle" fill="#fecdd3" font-size="7.5" font-family="monospace">Угол +2💎</text></g>' +
      '<g style="cursor:pointer" onclick="STIKS.nestAction(\'task\',\'crush_bone\')"><polygon points="301,90 327,20 354,90" fill="#1c1824" stroke="#a855f7"/><text x="327" y="56" text-anchor="middle" font-size="15">🦴</text><text x="327" y="72" text-anchor="middle" fill="#e9d5ff" font-size="7.5" font-family="monospace">Кости +2💎</text></g>' +
      places + '</svg>';
  };

  STIKS.openNest = function(famOrUid, idx) {
    const hr = (typeof idx === 'number' && this.db.families[famOrUid])
      ? this.db.families[famOrUid][idx] : this.findHeroByUid(famOrUid);
    if (!hr) return;
    if ((Number(hr.missionsDone) || 0) <= 0 && (Number(hr.lvl) || 0) <= 0) {
      this.log(`🚫 ${hr.name}: Гнездо откроется после прохождения начальной миссии!`);
      return;
    }
    this._nestActiveUid = hr.uid;
    this._settlementActiveUid = hr.uid;
    this.renderNestModal();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p24b-2: ОКНО «ГНЕЗДА» И ПОДМЕНА КНОПКИ В ЛОББИ ДЛЯ ЗАРАЖЁННЫХ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.nest) return;

  STIKS.nestAction = function(act, arg) {
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!hr) return;
    let res = { ok: false, msg: '' };
    if (act === 'task') res = this.nest.runTask(hr, arg);
    else if (act === 'visit') res = this.nest.visit(hr, arg);
    else if (act === 'payFine') {
      const fine = Number(hr.nestFine || 0);
      if (this._cleanSporans(hr) < fine) res.msg = `⚠️ Нужно ${fine} 💎 для погашения штрафа Гнезда.`;
      else { hr.spores = hr.sporans = hr.spores - fine; hr.nestFine = 0; this.saveDB(); res = { ok: true, msg: `✅ Штраф ${fine} 💎 погашен!` }; }
    } else if (act === 'ritual') {
      const st = this.nest.ensureState(hr);
      if (st.ritualUsed) res.msg = '⚠️ Зов Матки уже использован на этом уровне.';
      else {
        st.ritualUsed = true;
        ['food', 'water', 'stamina', 'spore', 'mana'].forEach(k => {
          const maxK = 'max' + k.charAt(0).toUpperCase() + k.slice(1);
          if (hr[maxK]) hr[k] = Math.min(hr[maxK], Math.round((hr[k] || 0) + hr[maxK] * 0.5));
        });
        this.saveDB();
        res = { ok: true, msg: '🕷️ Зов Матки восполнил все шкалы Улья на +50%!' };
      }
    }
    if (res.msg) this.log(res.msg.replace(/<[^>]+>/g, ''));
    this.renderNestModal(res.msg);
  };

  STIKS.renderNestModal = function(lastMsg) {
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!hr) return;
    this.normalizePlayerStats(hr);
    const old = document.getElementById('stiks-nest-modal');
    if (old) old.remove();

    const st = this.nest.ensureState(hr);
    const fine = Number(hr.nestFine || 0);
    const ov = document.createElement('div');
    ov.id = 'stiks-nest-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,4,6,0.95);z-index:9560;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#f3e8ff;';

    let h = '<div style="width:100%;max-width:450px;max-height:92dvh;overflow-y:auto;border:2px solid #9333ea;background:#130e17;padding:12px;border-radius:6px;font-size:11px;">';
    h += `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #581c87;padding-bottom:6px;margin-bottom:8px;"><b style="color:#e9d5ff;font-size:13px;">🕳️ ГНЕЗДО УЛЬЯ: ${hr.name} (Ур.${hr.lvl || 0})</b><button class="btn btn-danger" style="width:auto;padding:4px 8px;" onclick="document.getElementById('stiks-nest-modal').remove();STIKS.renderLobby()">✖ Выйти</button></div>`;
    h += `<div style="display:flex;gap:6px;margin-bottom:8px;"><button class="btn" style="flex:1;border-color:#60a5fa;color:#bfdbfe;" onclick="STIKS.openSettlementEquip()">🎒 Снаряжение</button><button class="btn" style="flex:1;border-color:#eab308;color:#fde047;" onclick="document.getElementById('stiks-nest-modal').remove();STIKS.openShop('${hr.uid}')">🏪 В Логово</button></div>`;
    h += '<div style="margin-bottom:8px;">' + this.nest.renderMapSVG(hr) + '</div>';
    h += `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#1a121f;border:1px solid #581c87;padding:5px 7px;margin-bottom:8px;border-radius:4px;font-size:10.5px;"><div>❤️ ОЗ: <b>${hr.hp}/${hr.maxHp}</b></div><div>🍖 Сыт: <b>${hr.food}/${hr.maxFood}</b></div><div>⚡ Бодр: <b>${hr.stamina}/${hr.maxStamina}</b></div></div>`;
    h += `<div style="background:#1c1221;border:1px solid #6b21a8;padding:6px 8px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;"><span>💎 Спораны: <b>${this._cleanSporans(hr)}</b></span><button class="btn" ${st.ritualUsed ? 'disabled' : ''} style="width:auto;padding:3px 7px;font-size:10px;border-color:#c084fc;color:#e9d5ff;" onclick="STIKS.nestAction('ritual')">${st.ritualUsed ? '✓ Зов проведён' : '🕷️ Зов Матки (+50%)'}</button></div>`;
    if (lastMsg) h += `<div style="background:#1b1326;border:1px solid #a855f7;color:#f3e8ff;padding:7px;margin-bottom:8px;border-radius:4px;">${lastMsg}</div>`;
    if (fine > 0) h += `<div style="background:#2b1111;border:1px solid #b83232;padding:8px;margin-bottom:8px;"><div style="color:#ff8a8a;margin-bottom:5px;">🚨 Штраф за Бешеный гон: ${fine} 💎</div><button class="btn btn-primary" style="width:100%;" onclick="STIKS.nestAction('payFine')">💰 Откупиться споранами</button></div>`;
    ov.innerHTML = h + '</div>';
    document.body.appendChild(ov);
  };

  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    const famEsc = this.activeFamily.replace(/'/g, "\\'");
    list.forEach((hr, idx) => {
      if (hr && (hr.isInfected || hr.asInfected || hr.arch === 'infected') && !hr.isKvaz) {
        const sBtn = document.querySelector(`button[onclick="STIKS.openSettlement('${famEsc}',${idx})"]`);
        if (sBtn) {
          sBtn.textContent = '🕳️';
          sBtn.title = 'Гнездо Улья';
          sBtn.style.borderColor = '#a855f7';
          sBtn.style.color = '#e9d5ff';
          sBtn.setAttribute('onclick', `STIKS.openNest('${famEsc}',${idx})`);
        }
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p25a: КВЕСТ ГНЕЗДА «КОРОНА ИЗБРАННОГО» И КНОПКА «КЛАДБИЩЕ»
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.HIVE_CROWNS = [
    { key: 'hound', name: '👑 Корона Гончей',      ico: '👑', towPen: 1, trunk: 500,  maxHp: 90,  maxFuel: 60 },
    { key: 'fierce',name: '👑 Корона Лютого',      ico: '👑', towPen: 2, trunk: 1000, maxHp: 140, maxFuel: 100 },
    { key: 'titan', name: '👑 Корона Альфа-Титана',ico: '👑', towPen: 3, trunk: 3000, maxHp: 220, maxFuel: 180 }
  ];

  STIKS.acceptCrownQuest = function() {
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!hr) return;
    hr.crownQuest = hr.crownQuest || { stage: 0, eatenHumans: 0, pitShifts: 0, slimeSleeps: 0 };
    if (hr.crownQuest.stage === 0) {
      hr.crownQuest.stage = 1;
      hr.cemeteryUnlocked = true;
      this.saveDB();
      this.log(`🕷️ Матка Улья открыла для ${hr.name} путь на «🪦 Кладбище»!`);
      this.renderNestModal('🕷️ Матка: «В древних склепах <b>Кладбища</b> спрятаны <b>Короны Избранного</b>. Вынеси одну за периметр — и ты возглавишь Стаю Улья!» (Кнопка <b>«🪦 Кладбище»</b> открыта в Лобби).');
    }
  };

  const origRenderNest = STIKS.renderNestModal.bind(STIKS);
  STIKS.renderNestModal = function(lastMsg) {
    origRenderNest(lastMsg);
    const modal = document.getElementById('stiks-nest-modal');
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!modal || !hr) return;
    const box = modal.firstElementChild;
    if (!box) return;

    const cq = hr.crownQuest || { stage: 0 };
    let qHtml = '';
    if (cq.stage === 0 && !hr.hasPack) {
      qHtml = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1f1124;border:1px solid #c084fc;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
        `<span style="color:#f3e8ff;">🕷️ Матка Улья: <b>Квест: Корона Избранного</b></span>` +
        `<button class="btn btn-primary" style="width:auto;padding:3px 8px;font-size:10px;" onclick="STIKS.acceptCrownQuest()">Принять</button></div>`;
    } else if (cq.stage === 1 && !hr.hasPack) {
      qHtml = `<div style="background:#1c1326;border:1px solid #a855f7;padding:6px 8px;margin-bottom:8px;border-radius:4px;color:#e9d5ff;font-size:10.5px;">` +
        `🪦 <b>Этап 1:</b> «Кладбище» открыто! Обыщите склепы (💎) в Лобби и вынесите Корону Избранного за край карты.</div>`;
    }
    if (qHtml) {
      const div = document.createElement('div');
      div.innerHTML = qHtml;
      if (box.children.length >= 2) box.insertBefore(div.firstChild, box.children);
    }
  };

  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    const vp = document.getElementById('game-viewport');
    if (!vp || !Array.isArray(this.squad) || !this.squad.length) return;
    const canCem = this.squad.some(sq => {
      const real = this.findHeroByUid(sq.uid);
      return Boolean((sq && sq.cemeteryUnlocked) || (real && real.cemeteryUnlocked));
    });
    if (!canCem) return;

    const hellBtn = vp.querySelector('button[onclick="STIKS.launchMap(\'hell\')"]');
    if (hellBtn && hellBtn.parentNode && !document.getElementById('btn-launch-cemetery')) {
      const cBtn = document.createElement('button');
      cBtn.id = 'btn-launch-cemetery';
      cBtn.className = 'btn';
      cBtn.style.cssText = 'flex:1;border-color:#c084fc;color:#f3e8ff;font-weight:bold;';
      cBtn.textContent = '🪦 Кладбище';
      cBtn.onclick = () => STIKS.launchMap('cemetery');
      hellBtn.parentNode.appendChild(cBtn);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p25b: «КЛАДБИЩЕ» (x1.5 ВРАГОВ), СКЛЕПЫ С КОРОНАМИ И ВЫВОД (+15)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || dKey !== 'cemetery' || !Array.isArray(s.grid)) return;
    s.diffMod = 0;

    let kept = 0, crypts = 0, tries = 0;
    for (let y = 0; y < 60; y++) {
      for (let x = 0; x < 60; x++) {
        if (s.grid[y][x].lootType && ++kept > 15) {
          s.grid[y][x].lootType = null; s.grid[y][x].valuable = false; s.grid[y][x].exhaust = -2;
        }
      }
    }
    while (crypts < 4 && tries < 2000) {
      tries++;
      const cx = Math.floor(Math.random() * 44) + 8, cy = Math.floor(Math.random() * 44) + 8;
      const cell = s.grid[cy] && s.grid[cy][cx];
      if (!cell || cell.blocked || cell.cryptCache) continue;
      cell.cryptCache = true; cell.lootType = 'supply'; cell.valuable = true; cell.exhaust = 0;
      crypts++;
    }
    const targetZ = Math.round((s.zombies.length || 48) * 1.5);
    let zTries = 0;
    while (s.zombies.length < targetZ && zTries < 3000) {
      zTries++;
      const zx = Math.floor(Math.random() * 58) + 1, zy = Math.floor(Math.random() * 58) + 1;
      if (s.grid[zy][zx].blocked || s.players.some(pl => Math.abs(pl.x - zx) <= 2 && Math.abs(pl.y - zy) <= 2)) continue;
      const isAmb = (s.zombies.length % 3 === 0);
      s.zombies.push({ id: 'z_cm_' + s.zombies.length, x: zx, y: zy, type: isAmb ? 'ambush' : 'roam', hidden: isAmb, rankMod: isAmb ? -1 : 0, tPos: null, isHuman: false, arch: 'infected' });
    }
    this.saveDB();
    this.log(`🪦 «Кладбище» (60×60): врагов ×1.5 (${s.zombies.length}), найдено ${crypts} древних склепа (💎).`);
    if (this.renderGame) this.renderGame();
  };

  function showCrownModal(p, tpl) {
    const old = document.getElementById('stiks-crown-modal');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-crown-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,4,6,0.94);z-index:9960;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f3e8ff;';
    ov.innerHTML = `<div style="width:100%;max-width:380px;background:#1a1020;border:2px solid #c084fc;border-radius:10px;padding:14px;">` +
      `<div style="text-align:center;color:#e9d5ff;font-weight:bold;font-size:14px;margin-bottom:8px;">👑 НАЙДЕНА КОРОНА ИЗБРАННОГО!</div>` +
      `<div style="background:#120b17;border:1px solid #6b21a8;padding:10px;border-radius:6px;font-size:12px;margin-bottom:10px;line-height:1.45;">` +
      `Реликвия: <b style="color:#fde047;">${tpl.name}</b><br>🥩 Груз носильщиков: <b>${tpl.trunk} кг</b><br>⚠️ Штраф: <b>-${tpl.towPen} ОХ</b>, гул приманивает врагов на <b>4 клетки</b>.</div>` +
      `<div style="display:flex;gap:8px;"><button id="btn-crown-take" class="btn btn-primary" style="flex:1;font-weight:bold;">✅ Надеть</button>` +
      `<button id="btn-crown-skip" class="btn btn-danger" style="flex:1;">🔍 Искать в другом склепе</button></div></div>`;
    document.body.appendChild(ov);
    document.getElementById('btn-crown-take').onclick = function() {
      ov.remove();
      p.carryingCrown = Object.assign({ hp: tpl.maxHp, fuel: 0, armorLvl: 0, weapon: null }, tpl);
      STIKS.normalizePlayerStats(p); STIKS.saveDB();
      STIKS.log(`👑 ${p.name} возложил на себя «${tpl.name}» (-${tpl.towPen} ОХ, гул 4 кл.). Вынесите её за край карты!`);
      if (STIKS.renderGame) STIKS.renderGame();
    };
    document.getElementById('btn-crown-skip').onclick = function() { ov.remove(); if (STIKS.renderGame) STIKS.renderGame(); };
  }

  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const cell = p && s.grid[p.y] && s.grid[p.y][p.x];
    if (!s || s.combat || !cell || !cell.cryptCache) return origSearchCell(onMove);
    if (p.stepsLeft < 3) { this.log('❌ Нужно 3 ОХ!'); return; }
    if (p.carryingCrown) { this.log('⚠️ Вы уже несёте Корону Избранного!'); return; }
    p.stepsLeft -= 3; cell.cryptCache = false; cell.lootType = null; cell.valuable = false;
    this.playRustleSound(); this.saveDB(); if (this.renderGame) this.renderGame();
    const list = STIKS.HIVE_CROWNS || [];
    showCrownModal(p, list[Math.floor(Math.random() * list.length)]);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p25c: ГУЛ КОРОНЫ, НАГРАДА +15 СТАТ И ИСПЫТАНИЯ СТАИ ГНЕЗДА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    origNormalize(p);
    if (!p || !p.carryingCrown) return;
    p.maxAp = Math.max(2, (Number(p.maxAp) || 6) - (Number(p.carryingCrown.towPen) || 1));
    if (typeof p.stepsLeft === 'number' && p.stepsLeft > p.maxAp) p.stepsLeft = p.maxAp;
  };

  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origRenderGame();
    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    const p = s && s.players && s.players[s.activeIdx];
    if (!s || !vp || s.combat || !p || !p.carryingCrown) return;
    const grid = vp.querySelector('div[style*="repeat(11,1fr)"]');
    if (grid && grid.children[60]) {
      grid.children[60].textContent = '👑';
      grid.children[60].style.background = '#2b1236';
      grid.children[60].style.border = '1px solid #c084fc';
    }
  };

  const origDevour = STIKS.devourEnemy.bind(STIKS);
  STIKS.devourEnemy = function() {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const hadKill = Boolean(p && p.lastKill && p.stepsLeft >= 1);
    origDevour();
    if (hadKill && p && !p.lastKill && p.crownQuest && p.crownQuest.stage === 2) {
      p.crownQuest.eatenHumans = Math.min(5, (Number(p.crownQuest.eatenHumans) || 0) + 1);
      this.log(`👑 Испытание Стаи (Этап 2): поглощено тел ${p.crownQuest.eatenHumans}/5.`);
      this.syncHeroProfile(p); this.saveDB();
    }
  };

  const origStep = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const nx = p ? p.x + dx : 0, ny = p ? p.y + dy : 0;
    if (p && p.carryingCrown && (nx < 0 || nx > 59 || ny < 0 || ny > 59)) {
      const cr = p.carryingCrown; delete p.carryingCrown;
      p.pack = cr;
      p.crownQuest = { stage: 2, eatenHumans: 0, pitShifts: 0, slimeSleeps: 0 };
      ['str', 'agi', 'spd', 'end'].forEach(k => { p.stats[k] = this._round100((p.stats[k] || 10) + 15); });
      this.recalcLevel(p); this.normalizePlayerStats(p);
      this.log(`👑 КОРОНА ВЫНЕСЕНА! ${p.name}: +15 ко всем физ. статам! Открыты испытания Стаи в Гнезде.`);
    }
    origStep(dx, dy);
    const curS = this.db && this.db.session;
    const curP = curS && curS.players && curS.players[curS.activeIdx];
    if (curS && !curS.combat && curP && curP.carryingCrown && curP.movedThisTurn) {
      (curS.zombies || []).forEach(z => {
        if (Math.abs(z.x - curP.x) <= 4 && Math.abs(z.y - curP.y) <= 4) { z.hidden = false; z.tPos = { x: curP.x, y: curP.y }; }
      });
    }
  };

  if (STIKS.nest) {
    const origTask = STIKS.nest.runTask.bind(STIKS.nest);
    STIKS.nest.runTask = function(hr, tId) {
      const res = origTask(hr, tId);
      if (res && res.ok && hr && hr.crownQuest) {
        if (['unload_meat', 'clean_lat', 'crush_bone'].includes(tId) && hr.crownQuest.stage === 3) {
          hr.crownQuest.pitShifts = Math.min(10, (hr.crownQuest.pitShifts || 0) + 1);
          STIKS.saveDB();
        } else if (tId === 'slime_pit' && hr.crownQuest.stage === 4) {
          hr.crownQuest.slimeSleeps = Math.min(3, (hr.crownQuest.slimeSleeps || 0) + 1);
          STIKS.saveDB();
        }
      }
      return res;
    };

    STIKS.advanceCrownQuest = function() {
      const hr = this.findHeroByUid(this._nestActiveUid);
      const cq = hr && hr.crownQuest;
      if (!cq) return;
      if (cq.stage === 2 && (cq.eatenHumans || 0) >= 5) {
        hr.stats.int += 20; hr.stats.spi += 20; cq.stage = 3;
        this.recalcLevel(hr); this.normalizePlayerStats(hr); this.saveDB();
        this.renderNestModal('✅ <b>Этап 2 сдан!</b> +20 Инт/Дух. <b>Этап 3:</b> отработай 10 смен в Гнезде.');
      } else if (cq.stage === 3 && (cq.pitShifts || 0) >= 10) {
        hr.stats.end += 10; cq.stage = 4;
        this.recalcLevel(hr); this.normalizePlayerStats(hr); this.saveDB();
        this.renderNestModal('✅ <b>Этап 3 сдан!</b> +10 Выносливость. <b>Этап 4:</b> отдохни 3 раза в Слизевой яме.');
      } else if (cq.stage === 4 && (cq.slimeSleeps || 0) >= 3) {
        cq.stage = 5; hr.hasPack = hr.hasPackKey = true;
        this.rollHiveRoulette(hr, 'threshold', 1);
        this.recalcLevel(hr); this.normalizePlayerStats(hr); this.saveDB();
        this.renderNestModal('🎉 <b>ИТОГОВАЯ СТАЯ УЛЬЯ СФОРМИРОВАНА!</b> Пробуждён новый Дар, носильщики мяса готовы к походам!');
      }
    };

    const origRenderNest = STIKS.renderNestModal.bind(STIKS);
    STIKS.renderNestModal = function(lastMsg) {
      origRenderNest(lastMsg);
      const modal = document.getElementById('stiks-nest-modal');
      const hr = this.findHeroByUid(this._nestActiveUid);
      const cq = hr && hr.crownQuest;
      if (!modal || !cq || cq.stage < 2 || cq.stage > 4) return;
      const box = modal.firstElementChild;
      const labels = {
        2: [`🩸 Испытание 2: Пожрать тел (${cq.eatenHumans || 0}/5)`, (cq.eatenHumans || 0) >= 5],
        3: [`🥩 Испытание 3: Смены в Гнезде (${cq.pitShifts || 0}/10)`, (cq.pitShifts || 0) >= 10],
        4: [`🫠 Испытание 4: Сон в слизи (${cq.slimeSleeps || 0}/3)`, (cq.slimeSleeps || 0) >= 3]
      };
      const [txt, ready] = labels[cq.stage];
      const div = document.createElement('div');
      div.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1f1124;border:1px solid #c084fc;padding:6px 8px;margin-bottom:8px;border-radius:4px;">` +
        `<span>${txt}</span><button class="btn ${ready ? 'btn-primary' : ''}" ${ready ? '' : 'disabled'} style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.advanceCrownQuest()">Сдать</button></div>`;
      if (box && box.children.length >= 2) box.insertBefore(div.firstChild, box.children[2]);
    };
  }

  const origSync = STIKS.syncHeroProfile.bind(STIKS);
  STIKS.syncHeroProfile = function(pl) {
    const t = origSync(pl);
    if (pl && t) {
      ['cemeteryUnlocked', 'hasPack', 'hasPackKey'].forEach(k => { if (pl[k]) t[k] = true; });
      if (pl.crownQuest) t.crownQuest = JSON.parse(JSON.stringify(pl.crownQuest));
      if (pl.pack) t.pack = JSON.parse(JSON.stringify(pl.pack));
    }
    return t;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p26a: СТАЙНЫЙ ЗАГОН В ГНЕЗДЕ (МЯСО 50💎, УСИЛЕНИЕ 1000💎, ВОЖАКИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.openPackModal = function(lastMsg) {
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!hr || !hr.hasPack || !hr.pack) return;
    const old = document.getElementById('stiks-pack-modal');
    if (old) old.remove();

    this._cleanSporans(hr);
    const pk = hr.pack;
    pk.armorLvl = Number(pk.armorLvl || 0);
    pk.fuel = Number(pk.fuel || 0);
    pk.maxFuel = Number(pk.maxFuel || 100);
    const arm = this.getCarArmorMeta(pk);
    const meatPct = Math.round((pk.fuel / Math.max(1, pk.maxFuel)) * 100);
    const isFierce = pk.key === 'fierce';
    const isTitan = pk.key === 'titan';

    const ov = document.createElement('div');
    ov.id = 'stiks-pack-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,3,6,0.95);z-index:9760;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#f3e8ff;';

    let h = '<div style="width:100%;max-width:430px;max-height:92dvh;overflow-y:auto;background:#150f1a;border:2px solid #c084fc;border-radius:8px;padding:12px;font-size:11px;">';
    h += `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #6b21a8;padding-bottom:6px;margin-bottom:8px;"><b style="color:#e9d5ff;font-size:13px;">🐾 СТАЯ: ${pk.name}</b><button class="btn btn-danger" style="width:auto;padding:3px 8px;" onclick="document.getElementById('stiks-pack-modal').remove()">✖</button></div>`;
    h += `<div style="background:#1e1326;border:1px solid #6b21a8;padding:8px;border-radius:5px;margin-bottom:8px;line-height:1.45;">` +
      `<div>💎 Спораны: <b>${hr.spores}</b> | 🥩 Запас мяса: <b>${pk.fuel}/${pk.maxFuel} (${meatPct}%)</b></div>` +
      `<div>🦷 Хитин стаи: <b style="color:#fde047;">Ур.${pk.armorLvl}/4</b> (${arm.desc.replace('давит в пути', 'рвёт в пути')})</div>` +
      `<div>👹 Вожак атаки: <b style="color:#ff8a8a;">${pk.weapon ? pk.weapon.name : 'Не призван'}</b></div></div>`;

    if (lastMsg) h += `<div style="background:#132419;border:1px solid #4ade80;color:#bbf7d0;padding:6px;border-radius:4px;margin-bottom:8px;">${lastMsg}</div>`;

    h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#100c14;border:1px solid #3b244d;padding:7px;margin-bottom:6px;border-radius:4px;">` +
      `<div><b>🥩 Загрузить носильщиков мясом</b><div style="color:#c4b5fd;font-size:10px;">Накормить стаю на 100% для похода.</div></div>` +
      `<button class="btn btn-primary" ${meatPct >= 100 ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.packAction('feed')">${meatPct >= 100 ? 'Сыты' : '50 💎'}</button></div>`;

    h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#100c14;border:1px solid #3b244d;padding:7px;margin-bottom:6px;border-radius:4px;">` +
      `<div><b>🦷 Усилить стаю (+2 ранга)</b><div style="color:#c4b5fd;font-size:10px;">Рвёт врагов в дороге (потолок — Рубер).</div></div>` +
      `<button class="btn btn-primary" ${pk.armorLvl >= 4 ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.packAction('grow')">${pk.armorLvl >= 4 ? 'МАКС' : '1000 💎'}</button></div>`;

    if (isFierce || isTitan) {
      const wName = isFierce ? 'Свора Бешеных Лютых' : 'Альфа-Титан Улья';
      const wDesc = isFierce ? '50% разорвать Элиту и ниже / 50% снять 30% ОЗ всем (10 сек).' : '50% разорвать Скреббера и ниже / 50% снять 30% ОЗ + стан 2х (15 сек).';
      h += `<div style="display:flex;justify-content:space-between;align-items:center;background:#221018;border:1px solid #9f1239;padding:7px;margin-bottom:6px;border-radius:4px;">` +
        `<div><b style="color:#fda4af;">👹 ${wName}</b><div style="color:#fecdd3;font-size:10px;">${wDesc}</div></div>` +
        `<button class="btn btn-danger" ${pk.weapon ? 'disabled' : ''} style="width:auto;padding:5px 8px;font-size:10px;" onclick="STIKS.packAction('alpha')">${pk.weapon ? 'В стае' : '10 000 💎'}</button></div>`;
    }

    ov.innerHTML = h + '</div>';
    document.body.appendChild(ov);
  };

  STIKS.packAction = function(act) {
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!hr || !hr.pack) return;
    const pk = hr.pack;
    if (act === 'feed') {
      if (this._cleanSporans(hr) < 50) { this.openPackModal('❌ Нужно 50 💎 на мясо!'); return; }
      hr.spores = hr.sporans = hr.spores - 50; pk.fuel = pk.maxFuel; this.saveDB();
      this.openPackModal('✅ Носильщики накормлены мясом на 100%!');
    } else if (act === 'grow' && (pk.armorLvl || 0) < 4) {
      if (this._cleanSporans(hr) < 1000) { this.openPackModal('❌ Нужно 1000 💎!'); return; }
      hr.spores = hr.sporans = hr.spores - 1000; pk.armorLvl = (pk.armorLvl || 0) + 1; this.saveDB();
      this.openPackModal(`✅ Стая усилена до Ур.${pk.armorLvl}!`);
    } else if (act === 'alpha' && !pk.weapon) {
      if (this._cleanSporans(hr) < 10000) { this.openPackModal('❌ Нужно 10 000 💎!'); return; }
      hr.spores = hr.sporans = hr.spores - 10000;
      pk.weapon = pk.key === 'fierce'
        ? { id: 'fierce_pack', name: 'Свора Бешеных Лютых', maxRank: 8, durSec: 10, stunTurns: 0 }
        : { id: 'alpha_titan', name: 'Альфа-Титан Улья', maxRank: 9, durSec: 15, stunTurns: 2 };
      this.saveDB();
      this.openPackModal(`✅ Призван: <b>${pk.weapon.name}</b>!`);
    }
  };

  const origRenderNest = STIKS.renderNestModal.bind(STIKS);
  STIKS.renderNestModal = function(lastMsg) {
    origRenderNest(lastMsg);
    const modal = document.getElementById('stiks-nest-modal');
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!modal || !hr || !hr.hasPack) return;
    const navBtn = modal.querySelector('button[onclick="STIKS.openSettlementEquip()"]');
    if (navBtn && navBtn.parentNode && !document.getElementById('btn-open-pack')) {
      const b = document.createElement('button');
      b.id = 'btn-open-pack'; b.className = 'btn';
      b.style.cssText = 'flex:1;border-color:#c084fc;color:#e9d5ff;font-weight:bold;';
      b.textContent = '🐾 Стая'; b.onclick = () => STIKS.openPackModal();
      navBtn.parentNode.appendChild(b);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p26b: ЗВУКИ СТАИ (ШМЯК, ПЛЮХ, МЯУ), ПОХОД И «НАТРАВИТЬ СТАЮ»
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  STIKS.playPackFunnySfx = function() {
    const ctx = this._getAudioCtx();
    const kinds = ['🐱 МЯУ-РРР!', '💦 ШМЯК!', '🫧 ПЛЮХ!', '🤪 КОСЯК!'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    if (!ctx) return kind;
    const now = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (kind.includes('МЯУ')) {
      o.type = 'triangle';
      o.frequency.setValueAtTime(340, now);
      o.frequency.linearRampToValueAtTime(620, now + 0.14);
      o.frequency.exponentialRampToValueAtTime(260, now + 0.34);
    } else if (kind.includes('ШМЯК') || kind.includes('ПЛЮХ')) {
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(190, now);
      o.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    } else {
      o.type = 'square';
      o.frequency.setValueAtTime(480, now);
      o.frequency.setValueAtTime(140, now + 0.08);
      o.frequency.setValueAtTime(520, now + 0.16);
    }
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    o.connect(g); g.connect(ctx.destination);
    o.start(now); o.stop(now + 0.36);
    return kind;
  };

  STIKS.playPackAttackAnim = function(pk, enemies, onDone) {
    if (!pk || !pk.weapon || !Array.isArray(enemies) || !enemies.length) {
      if (onDone) onDone({ killed: 0, damaged: 0, stunned: 0 });
      return;
    }
    const w = pk.weapon, isTitan = (w.id === 'alpha_titan');
    const totalMs = (w.durSec || (isTitan ? 15 : 10)) * 1000;
    const stepMs = 650, ticks = Math.max(4, Math.floor(totalMs / stepMs));
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(8,4,10,0.95);z-index:9990;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f3e8ff;';
    ov.innerHTML = `<div style="width:100%;max-width:400px;background:#190f22;border:2px solid #c084fc;border-radius:10px;padding:14px;text-align:center;">` +
      `<div style="color:#e9d5ff;font-weight:bold;font-size:14px;margin-bottom:8px;">🐾 НАТРАВИТЬ СТАЮ: ${w.name}!</div>` +
      `<div id="pack-fx-shout" style="font-size:20px;color:#fde047;margin:14px 0;font-weight:bold;">🐱 МЯУ-РРР!</div>` +
      `<div id="pack-fx-sub" style="font-size:11px;color:#d8b4fe;margin-bottom:10px;">Стая рвёт врагов с косяками, шмяками и плюхами...</div>` +
      `<div style="width:100%;height:8px;background:#291538;border-radius:4px;overflow:hidden;"><div id="pack-fx-bar" style="width:0%;height:100%;background:#c084fc;"></div></div></div>`;
    document.body.appendChild(ov);

    let t = 0;
    const tm = setInterval(() => {
      t++;
      const shout = STIKS.playPackFunnySfx();
      const sEl = document.getElementById('pack-fx-shout'), bEl = document.getElementById('pack-fx-bar');
      if (sEl) sEl.textContent = shout;
      if (bEl) bEl.style.width = Math.min(100, Math.round((t / ticks) * 100)) + '%';
      if (t >= ticks) {
        clearInterval(tm);
        let killed = 0, damaged = 0;
        const alive = enemies.filter(e => !e.dead && Number(e.rank || 0) <= w.maxRank);
        if (alive.length > 0) {
          if (Math.random() < 0.50) {
            const top = alive.slice().sort((a, b) => Number(b.rank || 0) - Number(a.rank || 0));
            top.hp = 0; top.dead = true; killed = 1;
          } else {
            alive.forEach(en => { en.hp = Math.max(1, (en.hp || 10) - Math.max(1, Math.round((en.maxHp || en.hp || 50) * 0.30))); damaged++; });
          }
        }
        if (isTitan) enemies.filter(e => !e.dead).forEach(en => { en.stun = Math.max(en.stun || 0, 2); });
        setTimeout(() => { if (ov.parentNode) ov.remove(); if (onDone) onDone({ killed, damaged, stunned: isTitan ? 2 : 0 }); }, 400);
      }
    }, stepMs);
  };

  // Ближний поход со стаей (-50% мяса + дорожная встреча со звуками стаи)
  STIKS.launchPackRaid = function(dKey, ownerUid) {
    const owner = this.findHeroByUid(ownerUid);
    if (!owner || !owner.pack) return;
    const need = Math.ceil((owner.pack.maxFuel || 100) * 0.50);
    if ((owner.pack.fuel || 0) < need) { this.log('🥩 Накормите носильщиков в Гнезде (нужно 50% мяса)!'); return; }
    owner.pack.fuel -= need; this.saveDB();
    this.launchMap(dKey || 'start');

    const s = this.db && this.db.session;
    if (!s) return;
    s.activePackOwnerUid = owner.uid;
    s.players.forEach(pl => { pl.carTrunk = pl.carTrunk || []; pl.carTrunkCap = Number(owner.pack.trunk || 500); });

    const r = Math.min(6, Math.floor(Math.random() * 6) + 1);
    const cnt = Math.floor(Math.random() * 3) + 1;
    const zRanks = (CORE && CORE.Z_RANKS) || [];
    const rInfo = zRanks[r] || { name: 'Заражённый', hp: 50, dmg: 10, minLvl: 1 };
    const leadPl = s.players.at(0);
    const sfxTag = this.playPackFunnySfx();

    if (this.checkCarRoadRam(owner.pack, r)) {
      const spAuto = r >= 3 ? Math.pow(4, r - 3) * cnt : 0;
      const webAuto = r < 3 ? cnt * 2 : 0;
      if (spAuto > 0) leadPl.spores = leadPl.sporans = this._cleanSporans(leadPl) + spAuto;
      if (webAuto > 0) leadPl.inv.push({ n: '🕸️ Паутина Улья', cat: 'supply', slot: 'use', isWeb: true, rank: 1, w: 0, q: webAuto });
      leadPl.inv = this.stackInventory(leadPl.inv);
      this.syncHeroProfile(leadPl);
      this.log(`🐾 [${sfxTag}] Стая сопровождения растерзала стаю (${rInfo.name} ×${cnt}) в пути! Трофеи: ${spAuto > 0 ? spAuto + ' 💎' : webAuto + ' 🕸️'}.`);
    } else {
      const enemies = Array.from({ length: cnt }, (_, i) => ({ name: rInfo.name + ' #' + (i + 1), rank: r, lvl: rInfo.minLvl || 1, hp: rInfo.hp, maxHp: rInfo.hp, dmg: rInfo.dmg, isHuman: false }));
      s.combat = { zId: 'pack_road', enemies };
      CORE.startFromHero(leadPl, enemies, 'pack_road');
      this.log(`🚨 [${sfxTag}] На тропе засада (${rInfo.name}) — хитин стаи не пробил шкуру!`);
      this.renderCombat();
      return;
    }
    this.saveDB(); if (this.renderGame) this.renderGame();
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p26c: НОСИЛЬЩИКИ, «НАТРАВИТЬ СТАЮ» И ДАЛЬНИЕ ГНЁЗДА (+1/+2 x2)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const UI = global.BSIM_UI;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  function findPackOwner(sq) {
    for (const s of (sq || [])) {
      const r = STIKS.findHeroByUid(s.uid) || s;
      if (r && r.hasPack && r.pack && (r.pack.fuel || 0) >= Math.ceil((r.pack.maxFuel || 100) * 0.5)) return r;
    }
    return null;
  }

  const origLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origLobby();
    const vp = document.getElementById('game-viewport');
    const owner = vp && findPackOwner(this.squad);
    if (!owner) return;
    const stBtn = vp.querySelector('button[onclick="STIKS.launchMap(\'start\')"]');
    if (stBtn && stBtn.parentNode && !document.getElementById('btn-pack-raid')) {
      const b1 = document.createElement('button');
      b1.id = 'btn-pack-raid'; b1.className = 'btn';
      b1.style.cssText = 'flex:1;border-color:#c084fc;color:#f3e8ff;font-weight:bold;';
      b1.textContent = '🐾 Со стаей (-50%)';
      b1.onclick = () => STIKS.launchPackRaid('start', owner.uid);
      stBtn.parentNode.insertBefore(b1, stBtn.nextSibling);

      if ((owner.pack.fuel || 0) >= (owner.pack.maxFuel || 100)) {
        const b2 = document.createElement('button');
        b2.className = 'btn btn-danger'; b2.style.cssText = 'flex:1;font-weight:bold;';
        b2.textContent = '🌑 Дальнее Гнездо (-100%)';
        b2.onclick = () => STIKS.launchFarPackRaid(owner.uid);
        b1.parentNode.insertBefore(b2, b1.nextSibling);
      }
    }
  };

  // Дальний поход со стаей (-100% мяса, 3 круга проверок до Элиты со смешными звуками)
  STIKS.launchFarPackRaid = function(ownerUid) {
    const owner = this.findHeroByUid(ownerUid);
    if (!owner || !owner.pack || (owner.pack.fuel || 0) < (owner.pack.maxFuel || 100)) return;
    owner.pack.fuel = 0;
    const lead = (this.squad && this.findHeroByUid(this.squad.uid)) || owner;
    const zRanks = (CORE && CORE.Z_RANKS) || [];
    const ambush = [];

    for (let leg = 1; leg <= 3; leg++) {
      const r = Math.min(8, Math.floor(Math.random() * 8) + 1);
      const cnt = Math.floor(Math.random() * 2) + 1;
      const rInfo = zRanks[r] || { name: 'Заражённый', hp: 100, dmg: 25, minLvl: 10 };
      const sfx = this.playPackFunnySfx();
      if (this.checkCarRoadRam(owner.pack, r)) {
        const sp = r >= 3 ? Math.pow(4, r - 3) * cnt : 0;
        if (sp > 0) lead.spores = lead.sporans = this._cleanSporans(lead) + sp;
        this.log(`🐾 Круг ${leg}/3 [${sfx}]: стая смяла ${rInfo.name} ×${cnt} (+${sp} 💎)!`);
      } else {
        this.log(`🚨 Круг ${leg}/3 [${sfx}]: на тропе ${rInfo.name} ×${cnt}!`);
        for (let i = 0; i < cnt; i++) ambush.push({ name: `${rInfo.name} (Тропа ${leg})`, rank: r, lvl: rInfo.minLvl || 20, hp: rInfo.hp, maxHp: rInfo.hp, dmg: rInfo.dmg, isHuman: false });
      }
    }
    const arrive = () => { owner.inFarNest = true; this.saveDB(); this.openFarNest(owner.uid); };
    if (!ambush.length) return arrive();
    const goFight = () => {
      const al = ambush.filter(e => !e.dead);
      if (!al.length) return arrive();
      this.db.session = { turn: 1, activeIdx: 0, diffKey: 'hard', diffMod: 1, grid: [], players: [JSON.parse(JSON.stringify(lead))], zombies: [], pendingSpores: 0, activePackOwnerUid: owner.uid, isFarNestRoad: true };
      this.pullProfileToPlayer(this.db.session.players); this.normalizePlayerStats(this.db.session.players);
      this.db.session.combat = { zId: 'pack_far', enemies: al };
      CORE.startFromHero(this.db.session.players, al, 'pack_far');
      this.renderCombat();
    };
    if (owner.pack.weapon) this.playPackAttackAnim(owner.pack, ambush, () => goFight());
    else goFight();
  };

  STIKS.openFarNest = function(uid, msg) {
    const hr = this.findHeroByUid(uid);
    if (!hr) return;
    const old = document.getElementById('stiks-far-nest-modal');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-far-nest-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,3,8,0.95);z-index:9680;display:flex;align-items:center;justify-content:center;padding:10px;font-family:monospace;color:#f3e8ff;';
    ov.innerHTML = `<div style="width:100%;max-width:420px;background:#160e1f;border:2px solid #c084fc;border-radius:8px;padding:12px;font-size:11px;">` +
      `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;"><b>🌑 ДАЛЬНЕЕ ГНЕЗДО: ${hr.name}</b><button class="btn btn-danger" style="width:auto;padding:3px 8px;" onclick="document.getElementById('stiks-far-nest-modal').remove();STIKS.renderLobby()">✖</button></div>` +
      `<div style="margin-bottom:8px;">💎 Спораны: <b>${this._cleanSporans(hr)}</b> | 🥩 Запас стаи: <b>${hr.pack ? hr.pack.fuel + '/' + hr.pack.maxFuel : 0}</b></div>` +
      (msg ? `<div style="background:#132419;border:1px solid #4ade80;padding:6px;margin-bottom:8px;border-radius:4px;">${msg}</div>` : '') +
      `<div style="display:flex;gap:5px;margin-bottom:6px;"><button class="btn" style="flex:1;border-color:#f59e0b;color:#fde047;" onclick="STIKS.openFarBlackMarket('${hr.uid}')">🏴‍☠️ Чёрный схрон (4+)</button>` +
      `<button class="btn" style="flex:1;border-color:#38bdf8;color:#bae6fd;" onclick="if(STIKS._cleanSporans(STIKS.findHeroByUid('${hr.uid}'))>=50){const h=STIKS.findHeroByUid('${hr.uid}');h.spores=h.sporans-=50;h.inFarNest=false;STIKS.saveDB();document.getElementById('stiks-far-nest-modal').remove();STIKS.renderLobby();}">🏠 Домой (50💎)</button></div>` +
      `<div style="display:flex;gap:5px;"><button class="btn btn-primary" style="flex:1;" onclick="document.getElementById('stiks-far-nest-modal').remove();STIKS.launchFarSector('${hr.uid}',1)">⚔️ Сектор +1 (×2)</button>` +
      `<button class="btn btn-danger" style="flex:1;" onclick="document.getElementById('stiks-far-nest-modal').remove();STIKS.launchFarSector('${hr.uid}',2)">🔥 Сектор +2 (×2)</button></div></div>`;
    document.body.appendChild(ov);
  };

  // Кнопка выгрузки на носильщиков в рейде + «Натравить стаю» в бою
  const origGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origGame();
    const s = this.db && this.db.session, vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat || !s.activePackOwnerUid) return;
    const p = s.players.at(s.activeIdx), col = vp.firstElementChild;
    if (p && col && !document.getElementById('btn-pack-trunk')) {
      const b = document.createElement('button');
      b.id = 'btn-pack-trunk'; b.className = 'btn';
      b.style.cssText = 'width:100%;padding:6px;border-color:#c084fc;color:#e9d5ff;font-weight:bold;';
      b.textContent = `🐾 Нагрузить носильщиков (${this.getTrunkWeight(p)}/${p.carTrunkCap || 500} кг • 6 ОХ)`;
      b.onclick = () => STIKS.openCarTrunkModal();
      col.insertBefore(b, col.lastElementChild);
    }
  };

  if (UI && CORE) {
    const origStage = UI.renderStage.bind(UI);
    UI.renderStage = function() {
      origStage();
      const s = STIKS.db && STIKS.db.session, st = CORE.state, ab = document.getElementById('battle-abilities');
      const ow = s && s.activePackOwnerUid && STIKS.findHeroByUid(s.activePackOwnerUid);
      if (!st || st.finished || !ow || !ow.pack || !ow.pack.weapon || !ab || document.getElementById('btn-pack-sic')) return;
      const b = document.createElement('button');
      b.id = 'btn-pack-sic'; b.className = 'btn btn-danger';
      b.disabled = Boolean(st.busy || st.packSicUsed);
      b.textContent = st.packSicUsed ? '🐾 Натравить стаю — Использовано' : `🐾 Натравить стаю: ${ow.pack.weapon.name} (пропуск атаки → удар)`;
      b.onclick = async () => {
        st.packSicUsed = true; st.busy = true; UI.renderStage();
        await new Promise(r => STIKS.playPackAttackAnim(ow.pack, st.enemies, () => r()));
        st.busy = false; UI.renderStage(); UI.checkBattleEnd();
      };
      ab.appendChild(b);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p27a: ТРЕКЕР ПОВТОРЯЮЩЕГОСЯ КВЕСТА «ДАР ПРЕДКОВ» (3 / 10 ИИ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.ensureAncestorsQuest = function(hr) {
    if (!hr) return null;
    hr.ancestorsQuest = Object.assign({ active: false, saved: 0, eaten: 0, doneCount: 0 }, hr.ancestorsQuest || {});
    return hr.ancestorsQuest;
  };

  // 1. Учёт пожирания ИИ-иммунного в рейде (нужно 10 шт.)
  const origDevour = STIKS.devourEnemy.bind(STIKS);
  STIKS.devourEnemy = function() {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const wasHumKill = Boolean(p && p.lastKill && p.lastKill.isHuman && p.stepsLeft >= 1);
    origDevour();
    if (wasHumKill && p && !p.lastKill) {
      const aq = this.ensureAncestorsQuest(p);
      if (aq && aq.active) {
        aq.eaten = Math.min(10, (Number(aq.eaten) || 0) + 1);
        this.log(`🩸 Дар Предков: поглощён иммунный (${aq.eaten}/10).`);
        this.syncHeroProfile(p); this.saveDB();
      }
    }
  };

  // 2. Учёт вывода ИИ-иммунных при наличии ветки «Харе Кришна, чувак!» (нужно 3 шт.)
  const origStep = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[s.activeIdx];
    const nx = p ? p.x + dx : 0, ny = p ? p.y + dy : 0;
    const willExit = p && (nx < 0 || nx > 59 || ny < 0 || ny > 59);
    const isInf = Boolean(p && (p.isInfected || p.asInfected) && !p.isKvaz);
    const hasHareKrishna = Boolean(p && p.gifts && p.gifts.vaishnavism && p.gifts.vaishnavism.branches && p.gifts.vaishnavism.branches.b1);

    if (willExit && isInf && hasHareKrishna) {
      const sqCount = Array.isArray(p.escortSquad) ? p.escortSquad.length : (p.escortNpc ? 1 : 0);
      const aq = this.ensureAncestorsQuest(p);
      if (sqCount > 0 && aq && aq.active) {
        aq.saved = Math.min(3, (Number(aq.saved) || 0) + sqCount);
        this.log(`🕉️ Дар Предков («Харе Кришна»): выведено иммунных +${sqCount} (${aq.saved}/3).`);
      }
    }
    origStep(dx, dy);
  };

  const origSync = STIKS.syncHeroProfile.bind(STIKS);
  STIKS.syncHeroProfile = function(pl) {
    const t = origSync(pl);
    if (pl && t && pl.ancestorsQuest) t.ancestorsQuest = JSON.parse(JSON.stringify(pl.ancestorsQuest));
    return t;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p27b: ЦЕРЕМОНИЯ «ДАР ПРЕДКОВ» И НАГРАДА (3 ЖЕМЧУЖИНЫ УЛЬЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function showAncestorsCeremonyModal(hr, pearlsWon, cycleNum) {
    const old = document.getElementById('stiks-ancestors-modal');
    if (old) old.remove();
    const ov = document.createElement('div');
    ov.id = 'stiks-ancestors-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,2,6,0.96);z-index:9980;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f3e8ff;';
    ov.innerHTML = `<div style="width:100%;max-width:410px;background:#160b1c;border:2px solid #d946ef;border-radius:10px;padding:14px;">` +
      `<div style="text-align:center;color:#f0abfc;font-weight:bold;font-size:14px;margin-bottom:8px;">🧬 ЦЕРЕМОНИЯ «ДАР ПРЕДКОВ» (Цикл #${cycleNum})</div>` +
      `<div style="background:#0f0714;border:1px solid #701a75;border-radius:6px;padding:9px;font-size:11.5px;line-height:1.45;color:#fae8ff;margin-bottom:10px;">` +
      `Своды Гнезда содрогаются от низкого утробного гула тысяч глоток. Древние Прародители Улья принимают жертву <b>${hr.name}</b>. ` +
      `Из пульсирующих коконов под алтарём выкатываются три драгоценные жемчужины чистой споровой эссенции...</div>` +
      `<div style="background:#1c1226;border:1px solid #c084fc;border-radius:6px;padding:8px;font-size:11.5px;color:#fde047;margin-bottom:10px;">` +
      `🎁 Добыча ритуала: <b>${pearlsWon.join(', ')}</b></div>` +
      `<button class="btn btn-primary" style="width:100%;padding:8px;font-weight:bold;" onclick="document.getElementById('stiks-ancestors-modal').remove();STIKS.renderNestModal()">Принять благословение Улья ▶</button></div>`;
    document.body.appendChild(ov);
  }

  STIKS.handleAncestorsQuest = function() {
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!hr) return;
    const aq = this.ensureAncestorsQuest(hr);
    if (!aq.active) {
      aq.active = true; aq.saved = 0; aq.eaten = 0;
      this.saveDB();
      this.renderNestModal('🧬 <b>Квест «Дар Предков» принят!</b> Выведи <b>3 иммунных</b> (с веткой «Харе Кришна») ИЛИ сожри <b>10 иммунных</b> в рейдах.');
      return;
    }

    const hasHK = Boolean(hr.gifts && hr.gifts.vaishnavism && hr.gifts.vaishnavism.branches && hr.gifts.vaishnavism.branches.b1);
    const ready = (hasHK && (aq.saved || 0) >= 3) || ((aq.eaten || 0) >= 10);
    if (!ready) {
      this.renderNestModal(`🧬 <b>Дар Предков:</b> пожрано <b>${aq.eaten || 0}/10</b> иммунных` + (hasHK ? ` | спасено <b>${aq.saved || 0}/3</b>.` : '.'));
      return;
    }

    aq.doneCount = (Number(aq.doneCount) || 0) + 1;
    aq.active = false; aq.saved = 0; aq.eaten = 0;
    hr.inv = Array.isArray(hr.inv) ? hr.inv : [];
    const wonNames = [];

    for (let i = 0; i < 3; i++) {
      const r = Math.random();
      if (r < 0.10) {
        hr.inv.push({ n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 4, w: 0.1, q: 1 });
        wonNames.push('⚪ Белый жемчуг');
      } else if (r < 0.55) {
        hr.inv.push({ n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'red', rank: 3, w: 0.1, q: 1 });
        wonNames.push('🔴 Красный жемчуг');
      } else {
        hr.inv.push({ n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'black', rank: 3, w: 0.1, q: 1 });
        wonNames.push('⚫ Чёрный жемчуг');
      }
    }

    hr.inv = this.stackInventory(hr.inv);
    this.saveDB();
    this.log(`🧬 ${hr.name} завершил ритуал «Дар Предков» (#${aq.doneCount}) и получил 3 жемчужины: ${wonNames.join(', ')}!`);
    showAncestorsCeremonyModal(hr, wonNames, aq.doneCount);
  };

  const origRenderNest = STIKS.renderNestModal.bind(STIKS);
  STIKS.renderNestModal = function(lastMsg) {
    origRenderNest(lastMsg);
    const modal = document.getElementById('stiks-nest-modal');
    const hr = this.findHeroByUid(this._nestActiveUid);
    if (!modal || !hr) return;
    const box = modal.firstElementChild;
    const aq = this.ensureAncestorsQuest(hr);
    const hasHK = Boolean(hr.gifts && hr.gifts.vaishnavism && hr.gifts.vaishnavism.branches && hr.gifts.vaishnavism.branches.b1);
    const ready = aq.active && ((hasHK && (aq.saved || 0) >= 3) || ((aq.eaten || 0) >= 10));

    const label = !aq.active
      ? `🧬 <b>Дар Предков</b> (выполнено: ${aq.doneCount || 0}) — награда: 3 жемчужины`
      : `🧬 <b>Дар Предков:</b> пожрано ${aq.eaten || 0}/10` + (hasHK ? ` | выведено ${aq.saved || 0}/3` : '');
    const btnTxt = !aq.active ? 'Взять' : (ready ? '🎁 Забрать 3 жемчужины' : 'Прогресс');

    const div = document.createElement('div');
    div.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;background:#1f0f26;border:1px solid #d946ef;padding:6px 8px;margin-bottom:8px;border-radius:4px;gap:6px;">` +
      `<span style="color:#f5d0fe;">${label}</span>` +
      `<button class="btn ${(!aq.active || ready) ? 'btn-primary' : ''}" style="width:auto;padding:3px 7px;font-size:10px;" onclick="STIKS.handleAncestorsQuest()">${btnTxt}</button></div>`;
    if (box && box.children.length >= 2) box.insertBefore(div.firstChild, box.children);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p28: ПРОКАЧКА СТАТОВ (x2) И ЛОГ НА РАБОТАХ И В ЧАНЕ ГНЕЗДА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.nest) return;

  STIKS.nest.runTask = function(hr, tId) {
    const t = this.TASKS[tId];
    if (!hr || !t) return { ok: false, msg: 'Ошибка задачи.' };
    STIKS.normalizePlayerStats(hr);

    if (Number(hr.nestFine || 0) > 0) {
      return { ok: false, msg: `🚨 Надсмотрщики Улья не пускают в «${t.title}»! Оплатите штраф (${hr.nestFine} 💎).` };
    }
    if (t.cost > 0 && STIKS._cleanSporans(hr) < t.cost) {
      return { ok: false, msg: `⚠️ Не хватает споранов для «${t.title}» (нужно ${t.cost} 💎).` };
    }

    let gainTxt = '';
    if (t.gain > 0) {
      const fCost = Math.ceil(hr.maxFood * 0.34);
      const sCost = Math.ceil(hr.maxStamina * 0.34);
      if ((hr.food || 0) < fCost || (hr.stamina || 0) < sCost) {
        return { ok: false, msg: `⚠️ Слишком голоден или вымотан! Нужно минимум ${fCost} Сытости и ${sCost} Бодрости.` };
      }
      hr.food = Math.max(0, (hr.food || 0) - fCost);
      hr.stamina = Math.max(0, (hr.stamina || 0) - sCost);
      hr.spores = hr.sporans = STIKS._cleanSporans(hr) + t.gain;

      const sk = (t.id === 'clean_lat') ? 'end' : 'str';
      const skName = (sk === 'end') ? 'Выносливость' : 'Сила';
      const xp = STIKS.grantActionXp(hr, sk, 1);
      gainTxt = ` Заработок: <b>+${t.gain} 💎</b> | 📈 <b>${skName} +${xp}</b> (коэф. Улья)!`;
    } else {
      hr.spores = hr.sporans = STIKS._cleanSporans(hr) - t.cost;
      if (t.id === 'slime_pit') {
        hr.hp = hr.maxHp; hr.stamina = hr.maxStamina;
        gainTxt = ' 💚 ОЗ и Бодрость восстановлены на 100%!';
      } else if (t.id === 'guts_stash') {
        hr.food = hr.maxFood; hr.water = hr.maxWater;
        gainTxt = ' 🍖 Сытость и Жажда восполнены на 100%!';
      } else if (t.id === 'feast_vat') {
        hr.food = hr.maxFood; hr.water = hr.maxWater;
        const xp = STIKS.grantActionXp(hr, 'end', 1);
        gainTxt = ` 🍖 Сытость 100% | 📈 <b>Выносливость +${xp}</b> (коэф. Улья)!`;
      }
    }

    if (typeof STIKS.playWorkSound === 'function') STIKS.playWorkSound(t.sfx);
    STIKS.recalcLevel(hr); STIKS.normalizePlayerStats(hr); STIKS.saveDB();
    return { ok: true, msg: `✅ <b>${t.title}</b>:${gainTxt}` };
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ФИКС: ГАРАНТИРОВАННОЕ СРАБАТЫВАНИЕ «ОМЛЕТА ОТ АЗАМАТА» В РЕЙДЕ И ПОСЕЛЕНИИ
// ============================================================================
(function(global) {
  'use strict';
  const S = global.STIKS;
  if (!S) return;

  function triggerOmelet(hero, idx) {
    S.consumeInvOne(hero, idx);
    S.normalizePlayerStats(hero);
    hero.food = hero.maxFood;
    hero.hp = Math.min(hero.maxHp, hero.hp + 50);
    hero.gifts = hero.gifts || {};
    const db = S.DARS || {};
    const owned = Object.keys(hero.gifts).filter(id => db[id]);
    const isInf = Boolean((hero.isInfected || hero.asInfected || hero.arch === 'infected') && !hero.isKvaz);
    const pool = Object.keys(db).filter(id => hero.isKvaz ? true : (isInf ? db[id].pool === 'infected' : db[id].pool === 'human'));

    if (owned.length > 0 && (Math.random() < 0.65 || owned.length >= pool.length)) {
      const pid = owned[Math.floor(Math.random() * owned.length)];
      const curL = Number(hero.gifts[pid].lvl || 1);
      if (curL >= (db[pid].cap || 30) && typeof S.handleGiftCapOverflow === 'function') S.handleGiftCapOverflow(hero, 1);
      else { hero.gifts[pid].lvl = hero.gifts[pid].level = curL + 1; S.log(`🍳 Омлет усвоен! Дар «${db[pid].name}» усилен до Ур.${curL + 1}!`); }
    } else if (pool.length > 0) {
      const closed = pool.filter(id => !hero.gifts[id]);
      const nid = (closed.length ? closed : pool)[Math.floor(Math.random() * (closed.length || pool.length))];
      hero.gifts[nid] = { lvl: 1, level: 1, manaAnchor: S.calcAnchorMana(hero, db[nid].mana1 || 0), branches: {} };
      const msg = `🍳 Омлет от Азамата пробудил новый Дар: «${db[nid].name}» (1 ур.)!`;
      S.log(`🧬 ${msg}`);
      if (typeof S.showGiftAwakenedModal === 'function') S.showGiftAwakenedModal(hero, { type: 'new', giftId: nid, lvl: 1, msg });
    }
    S.recalcLevel(hero); S.normalizePlayerStats(hero); S.syncHeroProfile(hero); S.saveDB();
  }

  const origEq = S.equipFromInv.bind(S);
  S.equipFromInv = function(idx) {
    const s = this.db && this.db.session, p = s && s.players && s.players[s.activeIdx], it = p && p.inv && p.inv[idx];
    if (p && it && (it.isAzamatOmelet || String(it.n || it.name || '').toLowerCase().includes('омлет от азамата'))) {
      triggerOmelet(p, idx); if (this.renderGame) this.renderGame(); return;
    }
    origEq(idx);
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p29 (HOTFIX): ИНДЕКСЫ В БОЮ/РЕЙДАХ, DOM-ВСТАВКА И ОМЛЕТ НА БАЗЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  if (!STIKS) return;

  // 1. Исправление выбора цели [0] при залпе вооружения авто и атаке стаи (50% ваншот)
  function patchWeaponStrike(fnName) {
    if (typeof STIKS[fnName] !== 'function') return;
    const orig = STIKS[fnName].bind(STIKS);
    STIKS[fnName] = function(unitObj, enemies, onDone) {
      const hpBefore = (enemies || []).map(e => ({ ref: e, hp: e.hp, dead: e.dead }));
      orig(unitObj, enemies, function(res) {
        if (res && res.killed > 0 && Array.isArray(enemies)) {
          const w = unitObj && unitObj.weapon;
          const maxR = (w && w.maxRank) || 9;
          const actuallyKilled = hpBefore.some(x => !x.dead && x.ref.dead);
          if (!actuallyKilled) {
            const alive = enemies.filter(e => !e.dead && Number(e.rank || 0) <= maxR);
            if (alive.length > 0) {
              const trg = alive.slice().sort((a, b) => Number(b.rank || 0) - Number(a.rank || 0))[0];
              if (trg) {
                trg.hp = 0;
                trg.dead = true;
              }
            }
          }
        }
        if (typeof onDone === 'function') onDone(res);
      });
    };
  }
  patchWeaponStrike('playCarWeaponStrike');
  patchWeaponStrike('playPackAttackAnim');

  // 2. Исправление передачи массива players вместо players[0] в дальних дорожных боях
  if (CORE && typeof CORE.startFromHero === 'function') {
    const origStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const realHero = Array.isArray(hero) ? hero[0] : hero;
      if (realHero) {
        STIKS.pullProfileToPlayer(realHero);
        STIKS.normalizePlayerStats(realHero);
      }
      return origStart(realHero, enemiesRaw, zId);
    };
  }

  function fixFarRoadLead(fnName) {
    if (typeof STIKS[fnName] !== 'function') return;
    const orig = STIKS[fnName].bind(STIKS);
    STIKS[fnName] = function(ownerUid) {
      const origRandom = Math.random;
      // Перехватываем случай, когда orig() запускает дорожный бой с массивом players
      const res = orig(ownerUid);
      const s = this.db && this.db.session;
      if (s && (s.isFarRoadBattle || s.isFarNestRoad) && Array.isArray(s.players) && s.players[0]) {
        const lead = s.players[0];
        this.pullProfileToPlayer(lead);
        this.normalizePlayerStats(lead);
        if (CORE && CORE.state && CORE.state.player && !CORE.state.player.heroRef) {
          CORE.startFromHero(lead, s.combat ? s.combat.enemies : [], s.combat ? s.combat.zId : 'far_road');
          this.renderCombat();
        }
      }
      Math.random = origRandom;
      return res;
    };
  }
  fixFarRoadLead('launchFarCarRaid');
  fixFarRoadLead('launchFarPackRaid');

  // 3. Безопасная обёртка insertBefore (защита от передачи HTMLCollection вместо Node)
  if (typeof Element !== 'undefined' && Element.prototype && Element.prototype.insertBefore) {
    const origInsertBefore = Element.prototype.insertBefore;
    Element.prototype.insertBefore = function(newNode, refNode) {
      if (refNode && typeof refNode.length === 'number' && !refNode.nodeType) {
        refNode = refNode[2] || refNode[1] || refNode[0] || null;
      }
      return origInsertBefore.call(this, newNode, refNode);
    };
  }

  // Кнопка Дальнего Поселения в Лобби (исправленный доступ к row.children[1])
  const origRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    origRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    const vp = document.getElementById('game-viewport');
    if (!vp) return;
    list.forEach(hr => {
      if (!hr || (!hr.inFarSettlement && !hr.inFarNest) || hr.status === 'dead') return;
      vp.querySelectorAll('div').forEach(row => {
        if (row.children.length === 2 && row.firstElementChild && row.firstElementChild.innerHTML.includes(`<b>${hr.name}</b>`)) {
          const btnBox = row.children[1];
          if (btnBox && !btnBox.querySelector('.btn-far-loc')) {
            const b = document.createElement('button');
            b.className = 'btn btn-far-loc';
            b.style.cssText = 'width:auto;padding:3px 6px;font-size:10px;border-color:#a855f7;color:#e9d5ff;';
            b.textContent = hr.inFarNest ? '🌑' : '🌌';
            b.title = hr.inFarNest ? 'Дальнее Гнездо' : 'Дальнее Поселение';
            b.onclick = () => hr.inFarNest ? STIKS.openFarNest(hr.uid) : STIKS.openFarSettlement(hr.uid);
            btnBox.insertBefore(b, btnBox.firstChild);
          }
        }
      });
    });
  };

  // 4. Поддержка «Омлета от Азамата» в Поселении и Гнезде (settEquipFromInv)
  if (typeof STIKS.settEquipFromInv === 'function') {
    const origSettEq = STIKS.settEquipFromInv.bind(STIKS);
    STIKS.settEquipFromInv = function(idx) {
      const hr = this.findHeroByUid(this._settlementActiveUid);
      const it = hr && hr.inv && hr.inv[idx];
      if (hr && it && (it.isAzamatOmelet || String(it.n || it.name || '').toLowerCase().includes('омлет от азамата'))) {
        this.consumeInvOne(hr, idx);
        this.normalizePlayerStats(hr);
        hr.food = hr.maxFood;
        hr.hp = Math.min(hr.maxHp, hr.hp + 50);
        hr.gifts = hr.gifts || {};
        const db = this.DARS || {};
        const owned = Object.keys(hr.gifts).filter(id => db[id]);
        const isInf = Boolean((hr.isInfected || hr.asInfected || hr.arch === 'infected') && !hr.isKvaz);
        const pool = Object.keys(db).filter(id => hr.isKvaz ? true : (isInf ? db[id].pool === 'infected' : db[id].pool === 'human'));

        if (owned.length > 0 && (Math.random() < 0.65 || owned.length >= pool.length)) {
          const pid = owned[Math.floor(Math.random() * owned.length)];
          const curL = Number(hr.gifts[pid].lvl || 1);
          if (curL >= (db[pid].cap || 30) && typeof this.handleGiftCapOverflow === 'function') {
            this.handleGiftCapOverflow(hr, 1);
          } else {
            hr.gifts[pid].lvl = hr.gifts[pid].level = curL + 1;
            this.log(`🍳 Омлет усвоен! Дар «${db[pid].name}» усилен до Ур.${curL + 1}!`);
          }
        } else if (pool.length > 0) {
          const closed = pool.filter(id => !hr.gifts[id]);
          const nid = (closed.length ? closed : pool)[Math.floor(Math.random() * (closed.length || pool.length))];
          hr.gifts[nid] = { lvl: 1, level: 1, manaAnchor: this.calcAnchorMana(hr, db[nid].mana1 || 0), branches: {} };
          const msg = `🍳 Омлет от Азамата пробудил новый Дар: «${db[nid].name}» (1 ур.)!`;
          this.log(`🧬 ${msg}`);
          if (typeof this.showGiftAwakenedModal === 'function') {
            this.showGiftAwakenedModal(hr, { type: 'new', giftId: nid, lvl: 1, msg });
          }
        }
        this.recalcLevel(hr);
        this.normalizePlayerStats(hr);
        this.saveDB();
        this.openSettlementEquip();
        return;
      }
      origSettEq(idx);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p30: НОВЫЕ ФАКТЫ ДНЕВНИКА (#33 И #69) С МАСШТАБИРУЕМЫМИ ФОТО
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // Точные имена файлов из папки img/ репозитория (с учётом регистра)
  const EXTRA_ARCHIVE_FACTS = {
    33: {
      num: 33,
      title: 'Факт #33',
      text: 'Нимфа — всего лишь один из даров. Однако мало кто скажет, что встреча с её обладательницей может закончиться чем-то хорошим.',
      imgs: ['img/Fact_33.jpg', 'img/Fact_33-2.jpg']
    },
    69: {
      num: 69,
      title: 'Факт #69',
      text: 'Считается, что квазы теряют гендерные отличия. Это происходит не всегда, однако это совсем не означает, что у них высокий шанс на успешную личную жизнь. Ну вы понимаете...',
      imgs: ['img/Fact_69.jpg']
    }
  };

  const MAX_ARCHIVE_NUM = 69;

  function formatArchId(n) {
    return 'arch_' + (n < 10 ? '0' : '') + n;
  }

  // 1. Открытие записей в Библиотеке до #69 (с шансом на редкие факты #33 и #69)
  STIKS.unlockNextArchiveEntry = function() {
    const st = this.getCodexState();
    const pool = [];
    for (let i = 1; i <= MAX_ARCHIVE_NUM; i++) {
      const id = formatArchId(i);
      if (!st.archive.includes(id)) pool.push(i);
    }
    if (!pool.length) return null;

    const specialAvail = [33, 69].filter(n => pool.includes(n));
    let pickNum = pool[0];
    if (specialAvail.length && (pool[0] > 30 || Math.random() < 0.25)) {
      pickNum = specialAvail[Math.floor(Math.random() * specialAvail.length)];
    }

    st.archive.push(formatArchId(pickNum));
    this.saveCodexState(st);
    return pickNum;
  };

  // 2. Вкладка «📜 Архив» в Дневнике с иллюстрациями и зумом по клику
  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const curTab = tab || 'gifts';
    if (curTab !== 'archive') return;

    const ov = document.getElementById('stiks-p26-overlay');
    const body = ov && ov.children[0] && ov.children[0].children[1];
    if (!body) return;

    const st = this.syncCodexFromRoster();
    const baseEntries = this.ARCHIVE_ENTRIES || [];

    const displayNums = [];
    for (let i = 1; i <= MAX_ARCHIVE_NUM; i++) {
      if (i <= baseEntries.length || EXTRA_ARCHIVE_FACTS[i] || st.archive.includes(formatArchId(i))) {
        displayNums.push(i);
      }
    }

    let html = `<div style="color:#e6c86e;margin-bottom:8px;font-size:11px;">Найдено записей: <b>${st.archive.length} / ${displayNums.length}</b> (открываются в 📚 Библиотеке Поселения • фото увеличиваются по клику)</div>`;

    displayNums.forEach(num => {
      const id = formatArchId(num);
      const unlocked = st.archive.includes(id);
      const extra = EXTRA_ARCHIVE_FACTS[num];

      if (!unlocked) {
        const tag = extra ? ' [Особый факт с фото]' : '';
        html += `<div style="background:#0f1118;border:1px dashed #2e3646;border-radius:6px;padding:7px;margin-bottom:5px;font-size:10.5px;color:#475569;">🔒 Запись #${num < 10 ? '0' : ''}${num}${tag} — [Не найдено в архивах]</div>`;
        return;
      }

      if (extra) {
        const imgsHtml = (extra.imgs || []).map((src, i) => {
          const zoomTitle = `${extra.title}${extra.imgs.length > 1 ? ' (Фото ' + (i + 1) + '/' + extra.imgs.length + ')' : ''}`;
          return `<img src="${src}" title="Нажмите, чтобы увеличить" onclick="STIKS.showCodexZoom('${src}','${zoomTitle}')" style="width:${extra.imgs.length > 1 ? '48%' : '100%'};max-height:175px;object-fit:cover;border-radius:6px;border:1px solid #d97706;cursor:zoom-in;background:#0d0e12;">`;
        }).join('');

        html += `<div style="background:#1c1712;border:1px solid #d97706;border-radius:6px;padding:9px;margin-bottom:7px;">` +
          `<div style="color:#fbbf24;font-weight:bold;font-size:11.5px;margin-bottom:5px;">📜 ${extra.title}</div>` +
          `<div style="font-size:11px;color:#fef3c7;line-height:1.45;margin-bottom:7px;">${extra.text}</div>` +
          `<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">${imgsHtml}</div></div>`;
      } else {
        const txt = baseEntries[num - 1] || `Запись #${num}: Данные архива Улья.`;
        html += `<div style="background:#171512;border:1px solid #785c2a;border-radius:6px;padding:8px;margin-bottom:6px;font-size:11px;color:#f3e8d2;line-height:1.4;">📜 ${txt}</div>`;
      }
    });

    body.innerHTML = html;
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ v1.9.0-p31: ЗАГРУЗОЧНЫЕ ЛОГО (12 СЕК.) ДЛЯ АВТОСВАЛКИ И КЛАДБИЩА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const QUEST_LOGOS = {
    junkyard: {
      img: 'img/Junk_logo.jpg',
      title: '🚗 АВТОСВАЛКА УЛЬЯ',
      subtitle: '«Вчера машины — сегодня история...» Поиск уцелевшего транспорта среди ржавых остовов.',
      border: '#f59e0b',
      accent: '#fde047'
    },
    cemetery: {
      img: 'img/Grave_logo.jpg',
      title: '🪦 ДРЕВНЕЕ КЛАДБИЩЕ',
      subtitle: 'Туманные склепы хранят Короны Избранного. Осторожно: плотность тварей повышена.',
      border: '#c084fc',
      accent: '#e9d5ff'
    }
  };

  STIKS.stopQuestLogoSplash = function() {
    if (this._questSplashTimer) {
      clearInterval(this._questSplashTimer);
      this._questSplashTimer = null;
    }
    const ov = document.getElementById('stiks-quest-splash');
    if (ov) ov.remove();
    if (typeof this.renderGame === 'function') {
      this.renderGame();
    }
  };

  STIKS.showQuestLogoSplash = function(dKey) {
    const cfg = QUEST_LOGOS[dKey];
    if (!cfg || typeof document === 'undefined' || !document.body) return;

    this.stopQuestLogoSplash();

    const durationSec = 12; // 12 секунд (в диапазоне 10-15 сек.)
    const stepMs = 100;
    const totalTicks = (durationSec * 1000) / stepMs;
    let tick = 0;

    const ov = document.createElement('div');
    ov.id = 'stiks-quest-splash';
    ov.style.cssText = 'position:fixed;inset:0;background:#07080a;z-index:9995;display:flex;flex-direction:column;justify-content:space-between;font-family:monospace;color:#f1f5f9;';

    ov.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#0b0d10;border-bottom:1px solid ${cfg.border};">` +
        `<span style="color:${cfg.accent};font-weight:bold;font-size:13px;">${cfg.title}</span>` +
        `<button class="btn btn-primary" style="width:auto;padding:5px 10px;font-size:11px;" onclick="STIKS.stopQuestLogoSplash()">Войти сейчас ▶</button>` +
      `</div>` +
      `<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:12px;overflow:hidden;">` +
        `<img src="${cfg.img}" alt="${cfg.title}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;border:2px solid ${cfg.border};box-shadow:0 0 28px rgba(0,0,0,0.9);">` +
      `</div>` +
      `<div style="padding:12px 16px 28px 16px;background:#0b0d10;border-top:1px solid ${cfg.border};">` +
        `<div style="font-size:11.5px;color:#e2e8f0;text-align:center;margin-bottom:8px;">${cfg.subtitle}</div>` +
        `<div style="width:100%;height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:5px;">` +
          `<div id="stiks-quest-splash-bar" style="width:0%;height:100%;background:${cfg.border};transition:width 0.1s linear;"></div>` +
        `</div>` +
        `<div id="stiks-quest-splash-timer" style="text-align:center;font-size:10.5px;color:${cfg.accent};">Загрузка сектора... ${durationSec} сек.</div>` +
      `</div>`;

    document.body.appendChild(ov);

    this._questSplashTimer = setInterval(() => {
      tick++;
      const pct = Math.min(100, Math.round((tick / totalTicks) * 100));
      const leftSec = Math.max(0, Math.ceil((totalTicks - tick) * (stepMs / 1000)));
      const bar = document.getElementById('stiks-quest-splash-bar');
      const tmTxt = document.getElementById('stiks-quest-splash-timer');
      if (bar) bar.style.width = pct + '%';
      if (tmTxt) tmTxt.textContent = leftSec > 0 ? `Загрузка сектора... ${leftSec} сек.` : 'Сектор готов!';

      if (tick >= totalTicks) {
        STIKS.stopQuestLogoSplash();
      }
    }, stepMs);
  };

  // Показываем логотип при старте «Автосвалки» или «Кладбища»
  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    if (QUEST_LOGOS[dKey]) {
      this.showQuestLogoSplash(dKey);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

// ============================================================================
// ПАТЧ №1 (Блок А): ЯДРО СТАТОВ, ОХ И ЗАЩИТА ДВИЖЕНИЯ (v2+v3 -> v1)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Защита от зависаний: нормализация stepsLeft и автосброс пустых флагов боя/встреч
  STIKS.sanitizeSessionFlags = function() {
    const s = this.db && this.db.session;
    if (!s) return;

    if (s.combat && (!Array.isArray(s.combat.enemies) || s.combat.enemies.length === 0)) {
      s.combat = null;
      if (global.STIKS_COMBAT_CORE) global.STIKS_COMBAT_CORE.state = null;
    }
    if (s.humanEncounter && !s.humanEncounter.zId && !s.humanEncounter.name) {
      s.humanEncounter = null;
    }
    if (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.state && !s.combat) {
      global.STIKS_COMBAT_CORE.state = null;
    }

    const idx = Number(s.activeIdx) || 0;
    const p = Array.isArray(s.players) ? s.players[idx] : null;
    if (p) {
      p.x = Number(p.x) || 0;
      p.y = Number(p.y) || 0;
      const maxAp = Math.max(1, Number(p.maxAp) || 6);
      if (typeof p.stepsLeft !== 'number' || isNaN(p.stepsLeft)) {
        p.stepsLeft = maxAp;
      } else if (!p.movedThisTurn && p.stepsLeft < maxAp) {
        p.stepsLeft = maxAp;
      } else if (p.stepsLeft > maxAp) {
        p.stepsLeft = maxAp;
      }
    }
  };

  // 2. Единая формула ОЗ (14 + Вын * 1.35) и ОХ (6 + floor(Скор / 50) - штраф буксира/Короны)
  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    origNormalize(p);
    if (!p || !p.stats) return;

    const B = (global.STIKS_CONTENT && global.STIKS_CONTENT.BALANCE) || {};
    const baseHp = Number(B.baseHp || 14);
    const hpPerEnd = Number(B.hpPerEnd || 1.35);
    const kvazMult = Number(B.kvazHpMult || 1.5);

    const endVal = Number(p.stats.end) || 10;
    const spdVal = Number(p.stats.spd) || 10;
    const isKvaz = Boolean(p.isKvaz);

    p.maxHp = Math.max(12, Math.round((baseHp + endVal * hpPerEnd) * (isKvaz ? kvazMult : 1)));
    if (!p._hpInit || typeof p.hp !== 'number' || isNaN(p.hp) || p.hp > p.maxHp) {
      p.hp = p.maxHp;
      p._hpInit = true;
    }
    p.hp = Math.max(0, Math.min(p.maxHp, p.hp));

    const towPen = (p.towingCar ? (Number(p.towingCar.towPen) || 1) : 0) +
                   (p.carryingCrown ? (Number(p.carryingCrown.towPen) || 1) : 0);
    const newMaxAp = Math.max(1, 6 + Math.floor(spdVal / 50) - towPen);
    const prevMaxAp = Number(p._trackedMaxAp || newMaxAp);

    p.maxAp = newMaxAp;
    if (newMaxAp > prevMaxAp && typeof p.stepsLeft === 'number' && !isNaN(p.stepsLeft) && !p.movedThisTurn) {
      p.stepsLeft = Math.min(newMaxAp, p.stepsLeft + (newMaxAp - prevMaxAp));
    }
    p._trackedMaxAp = newMaxAp;

    if (typeof p.stepsLeft !== 'number' || isNaN(p.stepsLeft)) {
      p.stepsLeft = p.maxAp;
    } else if (p.stepsLeft > p.maxAp) {
      p.stepsLeft = p.maxAp;
    }
  };

  // 3. Режимы движения 3 / 2 / 1 ОХ (множитель только от реального перегруза >80%)
  STIKS.getStepCost = function(m) {
    const base = m === 'careful' ? 3 : (m === 'fast' ? 2 : 1);
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    if (!p) return base;
    const ci = this.getCarryInfo(p);
    if (ci.blocked) return 999;
    return ci.mult > 1 ? Math.ceil(base * ci.mult) : base;
  };

  // 4. Защита старта карты, шага и смены хода
  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || !Array.isArray(s.players)) return;
    s.combat = null;
    s.humanEncounter = null;
    s.players.forEach(pl => {
      this.normalizePlayerStats(pl);
      pl.stepsLeft = pl.maxAp;
      pl.movedThisTurn = false;
    });
    this.saveDB();
  };

  const origStepPlayer = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    this.sanitizeSessionFlags();
    origStepPlayer(dx, dy);
  };

  const BASE_13_HUMANS = ['surgeon', 'asiat', 'schoolgirl', 'nanny', 'alkash', 'cashier', 'gigolo', 'tatan', 'prof', 'psih', 'strip', 'vet', 'kachok'];

  const origNextTurn = STIKS.nextTurn.bind(STIKS);
  STIKS.nextTurn = function() {
    this.sanitizeSessionFlags();
    origNextTurn();
    const s = this.db && this.db.session;
    if (!s || !Array.isArray(s.players)) return;
    if (Array.isArray(s.zombies)) {
      s.zombies.forEach(z => {
        if (z && z.isHuman && !BASE_13_HUMANS.includes(z.arch)) {
          z.arch = BASE_13_HUMANS[Math.floor(Math.random() * BASE_13_HUMANS.length)];
        }
      });
    }
    const np = s.players[Number(s.activeIdx) || 0];
    if (np && !np.dead && !np.escaped) {
      this.normalizePlayerStats(np);
      np.stepsLeft = np.maxAp;
      np.movedThisTurn = false;
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };

  const origLaunchFix = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchFix(dKey);
    const s = this.db && this.db.session;
    if (s && Array.isArray(s.zombies)) {
      s.zombies.forEach(z => {
        if (z && z.isHuman && !BASE_13_HUMANS.includes(z.arch)) {
          z.arch = BASE_13_HUMANS[Math.floor(Math.random() * BASE_13_HUMANS.length)];
        }
      });
      this.saveDB();
    }
  };

  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    this.sanitizeSessionFlags();
    origRenderGame();
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №2 (ЧАСТЬ 2А): ОРУЖИЕ 0.5/0.65, ДВУРУЧНОЕ, ОПТИКА И СМЕНА ЗА 0 ОХ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  STIKS.isTwoHandedWeapon = function(it) {
    if (!it) return false;
    if (it.twoHanded === true || it.hands === 2) return true;
    if (it.twoHanded === false || it.hands === 1) return false;
    const sl = this.detectSlot ? this.detectSlot(it) : (it.slot || '');
    if (sl !== 'main') return false;
    const nm = String(it.n || it.name || '').toLowerCase();
    if (/пистолет|револьвер|обрез|пм|тт|глок|glock|узи|uzi|кедр|кипарис/.test(nm)) return false;
    return true;
  };

  STIKS.hasFirearmEquipped = function(hero) {
    if (!hero || !hero.slots) return false;
    const isGunObj = (w) => {
      if (!w) return false;
      const nm = String(w.n || w.name || '').toLowerCase();
      if (/щит/.test(nm)) return false;
      return Boolean(w.cal || w.isGun || ['main', 'side'].includes(w.slot) || ['weapon', 'main', 'side'].includes(w.cat));
    };
    return isGunObj(hero.slots.main) || isGunObj(hero.slots.side);
  };

  STIKS.resolveItemRank = function(it) {
    if (!it) return 1;
    const raw = Number(it.rank || it.cls || it.tier || it.r || 0);
    if (raw >= 1 && raw <= 5) return Math.round(raw);
    const atk = Number(it.a || it.dmg || 0), def = Number(it.d || it.def || 0), heal = Number(it.heal || it.hp || 0);
    if (atk >= 110 || def >= 100 || heal >= 350) return 5;
    if (atk >= 55 || def >= 55 || heal >= 200) return 4;
    if (atk >= 25 || def >= 25 || heal >= 100) return 3;
    if (atk >= 12 || def >= 12 || heal >= 45) return 2;
    return 1;
  };

  function buildCombatWeapon(wObj, slotKey, hero) {
    if (!wObj) return null;
    const isGun = Boolean(slotKey === 'main' || slotKey === 'side' || wObj.cal);
    const modAdd = (isGun && hero && hero.slots && hero.slots.mod) ? Number(hero.slots.mod.a || hero.slots.mod.rank || 2) : 0;
    const poiAdd = (!isGun && hero && hero.slots && hero.slots.meleeMod) ? Number(hero.slots.meleeMod.poison || hero.slots.meleeMod.a || 3) : 0;
    const mult = isGun ? 0.5 : 0.65;
    return {
      name: wObj.n || wObj.name,
      cls: STIKS.resolveItemRank(wObj),
      dmg: Math.max(2, Math.round((Number(wObj.a || wObj.dmg || 4) + modAdd + poiAdd) * mult)),
      isGun,
      sound: isGun ? 'Тра-та-та!' : 'Хрясь!',
      sfx: isGun ? 'gun' : 'melee'
    };
  }

  if (CORE) {
    CORE.getMult = function(wCls, eRank) {
      const rMap = { 1: 1, 2: 2, 3: 3, 4: 3.5, 5: 4 };
      const ew = rMap[Math.max(1, Math.min(5, Math.round(wCls || 1)))] || 1;
      const ee = Math.min(4, 1 + Math.floor((Number(eRank) || 0) / 2));
      const d = ew - ee;
      if (ew <= 1) return 1;
      if (d > 0) return Number((1.5 + d * 0.45).toFixed(2));
      return d === 0 ? Number((1.25 + (ew - 1) * 0.15).toFixed(2)) : Math.max(0.75, Number((1 + d * 0.15).toFixed(2)));
    };

    const origStartFromHero = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const realHero = Array.isArray(hero) ? hero : hero;
      const st = origStartFromHero(realHero, enemiesRaw, zId);
      if (!st || !st.player || !realHero || !realHero.slots) return st;

      const gunSlot = realHero.slots.main ? 'main'
        : (realHero.slots.side && !/щит/.test(String(realHero.slots.side.n || '').toLowerCase()) ? 'side' : null);
      const gunW = gunSlot ? buildCombatWeapon(realHero.slots[gunSlot], gunSlot, realHero) : null;
      const melW = realHero.slots.melee ? buildCombatWeapon(realHero.slots.melee, 'melee', realHero) : null;

      if (gunW && melW) { st.player.weap = gunW; st.player.altWeap = melW; }
      else if (melW) { st.player.weap = melW; st.player.altWeap = null; }
      else if (gunW) { st.player.weap = gunW; st.player.altWeap = null; }
      return st;
    };
  }

  if (UI && CORE) {
    UI.switchWeapon = function() {
      const st = CORE.state, p = st && st.player;
      if (!st || !p || st.busy || st.finished || !p.altWeap) return;
      const tmp = p.weap; p.weap = p.altWeap; p.altWeap = tmp;
      this.log(`🔄 Смена оружия (0 ОХ): в руках <b>${p.weap.name}</b>!`);
      if (this.renderBattle) this.renderBattle();
    };

    const origRB = UI.renderBattle ? UI.renderBattle.bind(UI) : null;
    if (origRB) {
      UI.renderBattle = function() {
        origRB();
        const st = CORE.state, p = st && st.player;
        const abBox = document.getElementById('battle-abilities');
        if (!st || st.finished || !p || !p.altWeap || !abBox || document.getElementById('btn-switch-weap')) return;
        const btn = document.createElement('button');
        btn.id = 'btn-switch-weap'; btn.type = 'button'; btn.className = 'btn';
        btn.disabled = Boolean(st.busy);
        btn.style.cssText = 'text-align:left;border-color:#38bdf8;color:#bae6fd;font-weight:bold;';
        btn.textContent = `🔄 Сменить оружие (0 ОХ): ${p.weap.name} → ${p.altWeap.name}`;
        btn.onclick = () => UI.switchWeapon();
        abBox.insertBefore(btn, abBox.firstChild);
      };
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №2 (ЧАСТЬ 2Б): СЛОТЫ (2H/ОПТИКА), КАП ЛУТА P1 И ЗАПРЕТЫ ЗАРАЖЁННЫХ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const ALL_GEAR_SLOTS = ['main', 'side', 'melee', 'armor', 'clothes', 'boots', 'bag', 'mag', 'mod', 'meleeMod'];

  function isRestrictedInfected(hero) {
    if (!hero || hero.isKvaz) return false;
    return Boolean(hero.isInfected || hero.asInfected || hero.arch === 'infected' || hero.arch === 'legend_z');
  }

  STIKS.canInfectedEquipItem = function(hero, item) {
    if (!hero || !item) return false;
    if (!isRestrictedInfected(hero)) return true;

    const sl = this.detectSlot ? this.detectSlot(item) : (item.slot || '');
    if (!sl || sl.startsWith('consumable_')) return true;

    const g = hero.gifts || {};
    const nm = String(item.n || item.name || '').toLowerCase();
    const isShield = /щит/.test(nm);

    if (sl === 'melee' && g.vaishnavism) return true;
    if ((sl === 'main' || sl === 'side' || sl === 'mag' || sl === 'mod') && !isShield && g.vaishnavism && Number(g.vaishnavism.lvl || 1) >= 15) return true;
    if ((sl === 'armor' || isShield) && g.gigantism) return true;
    if ((sl === 'clothes' || sl === 'boots') && g.hive_child) return true;

    return false;
  };

  STIKS.enforceSlotRules = function(hero) {
    if (!hero || !hero.slots) return false;
    let changed = false;
    hero.inv = Array.isArray(hero.inv) ? hero.inv : [];

    if (isRestrictedInfected(hero)) {
      ALL_GEAR_SLOTS.forEach(sk => {
        const eq = hero.slots[sk];
        if (eq && !this.canInfectedEquipItem(hero, eq)) {
          hero.slots[sk] = null;
          hero.inv.push(eq);
          changed = true;
        }
      });
    }

    if (hero.slots.main && this.isTwoHandedWeapon && this.isTwoHandedWeapon(hero.slots.main) && hero.slots.side) {
      hero.inv.push(hero.slots.side);
      hero.slots.side = null;
      changed = true;
    }

    if (hero.slots.mod && this.hasFirearmEquipped && !this.hasFirearmEquipped(hero)) {
      hero.inv.push(hero.slots.mod);
      hero.slots.mod = null;
      changed = true;
    }

    if (changed && typeof this.stackInventory === 'function') {
      hero.inv = this.stackInventory(hero.inv);
    }
    return changed;
  };

  const origEquipFromInv = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (!p || !it) return origEquipFromInv(idx);

    const slot = this.detectSlot(it);
    if (slot && ALL_GEAR_SLOTS.includes(slot)) {
      if (!this.canInfectedEquipItem(p, it)) {
        this.log('☣️ Запрет Улья: заражённый не может надеть это снаряжение без профильного Дара!');
        return;
      }
      if (slot === 'side' && p.slots && p.slots.main && this.isTwoHandedWeapon && this.isTwoHandedWeapon(p.slots.main)) {
        this.log('🚫 Двуручное основное оружие блокирует дополнительный слот / щит!');
        return;
      }
      if (slot === 'mod' && this.hasFirearmEquipped && !this.hasFirearmEquipped(p)) {
        this.log('🔭 Оптические прицелы и обвесы устанавливаются только на огнестрел!');
        return;
      }
    }

    origEquipFromInv(idx);

    if (p && this.enforceSlotRules(p)) {
      this.normalizePlayerStats(p);
      this.syncHeroProfile(p);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };

  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    if (p) this.enforceSlotRules(p);
    origNormalize(p);
  };

  const origRenderEquip = STIKS.renderEquipModal.bind(STIKS);
  STIKS.renderEquipModal = function(p) {
    if (p) this.enforceSlotRules(p);
    let html = origRenderEquip(p);
    if (!p || !Array.isArray(p.inv)) return html;

    const twoH = Boolean(p.slots && p.slots.main && this.isTwoHandedWeapon && this.isTwoHandedWeapon(p.slots.main));
    const hasGun = this.hasFirearmEquipped ? this.hasFirearmEquipped(p) : true;

    p.inv.forEach((it, idx) => {
      const sl = this.detectSlot(it);
      if (!sl || !ALL_GEAR_SLOTS.includes(sl)) return;
      let lock = '';
      if (!this.canInfectedEquipItem(p, it)) lock = '🔒 Нет Дара';
      else if (sl === 'side' && twoH) lock = '🔒 2H занято';
      else if (sl === 'mod' && !hasGun) lock = '🔒 Нужен ствол';

      if (lock) {
        html = html.replace(
          `onclick="STIKS.equipFromInv(${idx})">Надеть</button>`,
          `disabled style="width:auto !important;padding:3px 6px;font-size:9px;opacity:0.55;color:#ff8a8a;">${lock}</button>`
        );
      }
    });
    return html;
  };

  function capItemToP1(it) {
    if (!it || typeof it !== 'object') return it;
    const nm = String(it.n || it.name || '').toLowerCase();
    if (it.isSporan || it.isPeas || it.isWeb || it.pearl || /споран|горох|паутин|жемчуг/.test(nm)) return it;
    const curR = STIKS.resolveItemRank(it);
    if (curR <= 1) { it.rank = it.cls = 1; return it; }
    const scale = 1 / Math.pow(1.6, curR - 1);
    it.rank = it.cls = 1;
    if (it.a) it.a = Math.max(4, Math.round(it.a * scale));
    if (it.dmg) it.dmg = Math.max(4, Math.round(it.dmg * scale));
    if (it.d) it.d = Math.max(2, Math.round(it.d * scale));
    if (it.def) it.def = Math.max(2, Math.round(it.def * scale));
    if (it.heal) it.heal = Math.max(15, Math.round(it.heal * scale));
    if (it.bag) it.bag = Math.min(12, Math.max(8, Math.round(it.bag * scale)));
    it.n = String(it.n || 'Снаряжение').replace(/\[.*?\]/g, '').trim() + ' [P1]';
    return it;
  }

  const origGenCluster = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    let item = origGenCluster(cat, domCal);
    const s = this.db && this.db.session;
    const dk = String((s && s.diffKey) || 'start').toLowerCase();
    if (dk === 'start' && item) {
      let guard = 0;
      while (this.resolveItemRank(item) > 1 && guard < 12) { guard++; item = origGenCluster(cat, domCal); }
      item = capItemToP1(item);
    }
    return item;
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №3 (ЧАСТЬ 3А): ПОРОГИ ДАРОВ, ЯКОРЬ МАНЫ, +1% ЗА 20 ИНТ И ЛИМИТ 1+1/РАУНД
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  // 1. Раздельные пороги пробуждения Даров: люди (15,30,45,60), заражённые (20,21,31,37,41,50,61)
  STIKS.checkThresholdAwakening = function(hero) {
    if (!hero) return null;
    if (typeof this.bindHeroCompat === 'function') this.bindHeroCompat(hero);
    const lvl = Number(hero.lvl || 0);
    const isInf = Boolean((hero.isInfected || hero.asInfected || hero.arch === 'infected' || hero.arch === 'legend_z') && !hero.isKvaz);
    const schedule = isInf
      ? Array.of(20, 21, 31, 37, 41, 50, 61)
      : Array.of(15, 30, 45, 60);

    hero.awakenedThresholds = hero.awakenedThresholds || {};
    const pending = schedule.filter(th => lvl >= th && !hero.awakenedThresholds[String(th)]);
    if (!pending.length) return null;

    let last = null;
    pending.forEach(th => {
      hero.awakenedThresholds[String(th)] = true;
      last = this.rollHiveRoulette(hero, 'threshold', 1);
    });
    return last;
  };

  // 2. Якорь маны (manaAnchor): фиксация стоимости маны в момент пробуждения Дара/ветки
  STIKS.calcAnchorMana = function(hero, pct) {
    if (!pct || pct <= 0) return 0;
    const maxM = (hero && hero.maxMana) ? Number(hero.maxMana) : 20;
    return Math.max(1, Math.round(maxM * (pct / 100)));
  };

  STIKS.ensureGiftsManaAnchors = function(hero) {
    if (!hero || !hero.gifts) return;
    const db = this.DARS || (global.STIKS_CONTENT && global.STIKS_CONTENT.DARS) || {};
    Object.keys(hero.gifts).forEach(gid => {
      const gSt = hero.gifts[gid];
      const gMeta = db[gid];
      if (!gSt || !gMeta) return;
      if ((gMeta.mana1 || 0) > 0 && !(Number(gSt.manaAnchor) > 0)) {
        gSt.manaAnchor = this.calcAnchorMana(hero, gMeta.mana1);
      }
      if (gSt.branches && Array.isArray(gMeta.branches)) {
        Object.keys(gSt.branches).forEach(bk => {
          const bSt = gSt.branches[bk];
          const bMeta = gMeta.branches.find(b => b.id === bk);
          if (bSt && bMeta && (bMeta.mana1 || 0) > 0 && !(Number(bSt.manaAnchor) > 0)) {
            bSt.manaAnchor = this.calcAnchorMana(hero, bMeta.mana1);
          }
        });
      }
    });
  };

  const origRoll = STIKS.rollHiveRoulette.bind(STIKS);
  STIKS.rollHiveRoulette = function(hero, source, baseStartLvl) {
    const res = origRoll(hero, source, baseStartLvl);
    if (hero) this.ensureGiftsManaAnchors(hero);
    return res;
  };

  // 3. Классификация Даров на атакующие ('atk') и защитные ('def') — макс. 1+1 за раунд
  STIKS.getDarSlotKind = function(darKey, branchId) {
    const b = branchId || '';
    if (darKey === 'stone_skin') return 'def';
    if (darKey === 'healer' && b === 'b2') return 'def';
    if (darKey === 'stealth' && b === 'b2') return 'def';
    if (darKey === 'fire_master' && b === 'b1') return 'def';
    if (darKey === 'ice_master' && b === 'b1') return 'def';
    if (darKey === 'mentalist' && b === 'b2') return 'def';
    if (darKey === 'illusionist' && (b === 'b2' || b === 'b3')) return 'def';
    if (darKey === 'sense' && (b === 'b2' || b === 'b3')) return 'def';
    if (darKey === 'vaishnavism' && b === 'b3') return 'def';
    if (darKey === 'gigantism' && b === 'b3') return 'def';
    return 'atk';
  };

  if (CORE && typeof CORE.startFromHero === 'function') {
    const origStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const realHero = Array.isArray(hero) ? hero.at(0) : hero;
      if (realHero) STIKS.ensureGiftsManaAnchors(realHero);
      const st = origStart(realHero, enemiesRaw, zId);
      if (st && st.player) {
        st.player._roundDarSlots = { atk: false, def: false };
        if (Array.isArray(st.player.learned) && realHero && realHero.gifts) {
          st.player.learned.forEach(item => {
            const gSt = realHero.gifts[item.darKey];
            if (!gSt) return;
            if (item.branchId && gSt.branches && gSt.branches[item.branchId]) {
              item.manaAnchor = Number(gSt.branches[item.branchId].manaAnchor) || item.manaAnchor || 0;
            } else if (!item.branchId) {
              item.manaAnchor = Number(gSt.manaAnchor) || item.manaAnchor || 0;
            }
          });
        }
      }
      return st;
    };
  }

  if (UI && CORE) {
    const origActLearned = UI.actLearned.bind(UI);
    UI.actLearned = async function(idx) {
      const st = CORE.state, p = st && st.player;
      const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
      if (!st || !p || !item || st.busy || st.finished) return;

      p._roundDarSlots = p._roundDarSlots || { atk: false, def: false };
      const kind = STIKS.getDarSlotKind(item.darKey, item.branchId);
      if (p._roundDarSlots[kind]) {
        const lbl = kind === 'def' ? '🛡 защитный' : '⚔️ атакующий';
        this.log(`⛔ В этом раунде уже использован 1 <b>${lbl}</b> Дар! Ждите следующего хода.`);
        return;
      }

      const intStat = Number((p.stats && p.stats.int) || 10);
      const intBonusMult = 1 + Math.floor(intStat / 20) * 0.01;
      const origCalcMana = CORE.calcMana;
      if (Number(item.manaAnchor) > 0) {
        CORE.calcMana = () => (item.manaAnchor / Math.max(1, p.maxMana)) * 100;
      }

      const manaBefore = p.mana;
      try {
        await origActLearned(idx);
      } finally {
        CORE.calcMana = origCalcMana;
      }

      if (p.mana < manaBefore) {
        p._roundDarSlots[kind] = true;
        if (intBonusMult > 1) {
          this.log(`🧠 Бонус Интеллекта (${intStat}): усиление Дара <b>+${Math.round((intBonusMult - 1) * 100)}%</b>.`);
        }
        if (this.renderBattle) this.renderBattle();
      }
    };

    const origRunEnemies = UI.runEnemiesTurn.bind(UI);
    UI.runEnemiesTurn = async function() {
      await origRunEnemies();
      const p = CORE.state && CORE.state.player;
      if (p) p._roundDarSlots = { atk: false, def: false };
      if (this.renderBattle) this.renderBattle();
    };

    const origRB = UI.renderBattle ? UI.renderBattle.bind(UI) : null;
    if (origRB) {
      UI.renderBattle = function() {
        origRB();
        const st = CORE.state, p = st && st.player;
        if (!p || !Array.isArray(p.learned)) return;
        const slots = p._roundDarSlots || { atk: false, def: false };
        document.querySelectorAll('#battle-abilities button').forEach(btn => {
          const oc = String(btn.getAttribute('onclick') || '');
          const m = oc.match(/actLearned\((\d+)\)/);
          if (!m) return;
          const it = p.learned.at(Number(m.at(1)));
          if (!it) return;
          const kind = STIKS.getDarSlotKind(it.darKey, it.branchId);
          const tag = kind === 'def' ? '[🛡 Защита] ' : '[⚔️ Атака] ';
          if (!btn.textContent.includes('[🛡') && !btn.textContent.includes('[⚔️')) {
            btn.textContent = btn.textContent.replace('🧬 ', '🧬 ' + tag);
          }
          if (slots[kind]) btn.disabled = true;
        });
      };
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №3 (ЧАСТЬ 3Б): ДАРЫ И НАВЫКИ АРХЕТИПОВ ИЗ v2, НИМФА/ЖИГОЛО И КАССИРША
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  // 1. Синхронизация актуальных таблиц DARS, ARCHETYPES и Z_RANKS из STIKS_CONTENT (v2)
  function syncContentTables() {
    const C = global.STIKS_CONTENT;
    if (!C) return;
    if (C.DARS) STIKS.DARS = Object.assign(STIKS.DARS || {}, C.DARS);
    if (C.ARCHETYPES) STIKS.ARCHETYPES = Object.assign(STIKS.ARCHETYPES || {}, C.ARCHETYPES);
    if (CORE && Array.isArray(C.Z_RANKS) && C.Z_RANKS.length) CORE.Z_RANKS = C.Z_RANKS;
  }
  syncContentTables();

  // 2. Взаимный иммунитет к чарам у Нимфы и Жиголо
  STIKS.hasCharmImmunity = function(targetUnit, attackerUnit) {
    if (!targetUnit || !attackerUnit) return false;
    const tArch = targetUnit.arch || targetUnit.archKey || '';
    const aArch = attackerUnit.arch || attackerUnit.archKey || '';
    const tGifts = (targetUnit.heroRef && targetUnit.heroRef.gifts) || targetUnit.gifts || {};
    const aGifts = (attackerUnit.heroRef && attackerUnit.heroRef.gifts) || attackerUnit.gifts || {};

    const targetIsNymphOrGig = (tArch === 'tatan' || tArch === 'gigolo' || Boolean(tGifts.nymph || tGifts.gigolo_gift));
    const attackerIsNymphOrGig = (aArch === 'tatan' || aArch === 'gigolo' || Boolean(aGifts.nymph || aGifts.gigolo_gift));
    return targetIsNymphOrGig && attackerIsNymphOrGig;
  };

  // 3. Маршрутизатор актуальных навыков архетипов (отвязка от ранга винтовки) + триггеры Алкаша/Кассирши
  if (UI && CORE) {
    const origActSkill = UI.actSkill.bind(UI);
    UI.actSkill = function() {
      syncContentTables();
      const st = CORE.state, p = st && st.player;
      if (!st || !p || st.busy || st.finished || p.skillUsed) return;

      const C = global.STIKS_CONTENT;
      const archKey = p.arch || p.archKey || 'kachok';
      p.arch = p.archKey = archKey;

      if (archKey === 'alkash' || archKey === 'cashier') {
        this.log(`⚡ Навык <b>[${p.skill}]</b> — автоматический триггер (срабатывает 1 раз за бой при ударе врага)!`);
        return;
      }

      const alive = (st.enemies || []).filter(e => !e.dead);
      if (!alive.length) return;

      if (C && C.ARCH_SKILLS && typeof C.ARCH_SKILLS[archKey] === 'function') {
        p.skillUsed = true;
        if (p.heroRef) {
          p.heroRef._skillSuccessUsed = p.heroRef.skillUnlocked = p.heroRef.skillRevealed = true;
          STIKS.syncHeroProfile(p.heroRef);
        }
        CORE.grantCombatXp('spi', 1);
        if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('shout');
        STIKS.speakPhrase(p.heroRef, p.phrase);
        this.showSkillBanner(p.ico, p.skill, p.phrase);

        const strongest = alive.slice().sort((a, b) => (b.rank - a.rank) || (b.hp - a.hp)).at(0);
        const flatAtk = ((p.stats.str || 10) * 0.7 + (p.stats.agi || 10) * 0.5 + (p.stats.int || 10) * 0.4 + (p.stats.spi || 10) * 0.4) * (p.buff || 1);

        C.ARCH_SKILLS[archKey]({
          p, st, alive, strongest, flatAtk,
          popPlayer: (t) => this.popBack('u-player', true, t, true),
          popEnemy: (e, t) => {
            if (STIKS.hasCharmImmunity(e, p) && (archKey === 'gigolo' || archKey === 'tatan')) return;
            this.popBack('u-' + e.id, false, t, true);
          },
          dealDamage: (en, raw, txt) => {
            if (STIKS.hasCharmImmunity(en, p) && (archKey === 'gigolo' || archKey === 'tatan')) {
              this.log(`🛡️ <b>${en.name}</b> обладает взаимным иммунитетом к чарам!`);
              return;
            }
            const d = Math.max(1, Math.round(raw));
            en.hp = Math.max(0, en.hp - d);
            if (en.hp <= 0) en.dead = true;
            if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), true);
          },
          log: this.log.bind(this)
        });

        this.renderBattle ? this.renderBattle() : this.renderStage();
        this.checkBattleEnd();
        return;
      }

      origActSkill();
    };

    // Триггер Кассирши («Галя, у нас отмена!») при тяжёлом или смертельном ударе + триггер Алкаша
    const origRunEnemies = UI.runEnemiesTurn.bind(UI);
    UI.runEnemiesTurn = async function() {
      const st = CORE.state, p = st && st.player;
      const hpBefore = p ? p.hp : 0;
      await origRunEnemies();
      if (!p || p.hp >= hpBefore) return;

      const lost = hpBefore - p.hp;
      const archKey = p.arch || p.archKey || '';
      if (archKey === 'cashier' && !p._cashierTriggerUsed && (p.hp <= 0 || lost >= Math.ceil(p.maxHp * 0.25))) {
        p._cashierTriggerUsed = p.skillUsed = true;
        p.hp = Math.max(1, hpBefore);
        if (p.heroRef) {
          p.heroRef.hp = p.hp;
          p.heroRef._skillSuccessUsed = p.heroRef.skillUnlocked = p.heroRef.skillRevealed = true;
          STIKS.syncHeroProfile(p.heroRef);
        }
        if (st) st.finished = false;
        this.showSkillBanner('🧾', 'Галя, у нас отмена!', 'ГАЛЯ, У НАС ОТМЕНА!');
        this.popBack('u-player', true, '🧾 ОТМЕНА УДАРА!', true);
        this.log('🧾 <b>[Триггер: Галя, у нас отмена!]</b>: Кассирша аннулировала удар врага!');
        this.renderBattle ? this.renderBattle() : this.renderStage();
      } else if (archKey === 'alkash' && !p._alkashTriggerUsed) {
        p._alkashTriggerUsed = p.skillUsed = true;
        p.hp = hpBefore;
        if (p.heroRef) p.heroRef.hp = p.hp;
        this.showSkillBanner('🍾', 'Пьяный кулак', 'ИК! МИМО!');
        this.popBack('u-player', true, '🍾 УКЛОНЕНИЕ!', true);
        this.log('🍾 <b>[Триггер: Пьяный кулак]</b>: Алкаш пошатнулся и избежал удара!');
        this.renderBattle ? this.renderBattle() : this.renderStage();
      }
    };
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('load', syncContentTables);
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №4 (ЧАСТЬ 4А): 13 ПРОФЕССИЙ И ПРАВИЛО ФАМИЛИЙ (МАКС. 5 БОЙЦОВ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const BASE_HUMAN_ARCHS = Array.of(
    'surgeon', 'asiat', 'schoolgirl', 'nanny', 'alkash',
    'cashier', 'gigolo', 'tatan', 'prof', 'psih', 'strip', 'vet', 'kachok'
  );

  // 1. Создание персонажа: строго 13 базовых человеческих профессий с учётом пола
  STIKS.addHero = function() {
    if (!this.activeFamily) return;
    const inp = document.getElementById('hero-name');
    const sexEl = document.getElementById('hero-sex');
    const name = inp ? inp.value.trim() : '';
    if (!name) { this.log('Введите имя персонажа.'); return; }
    const sex = sexEl ? sexEl.value : 'm';

    const archs = this.ARCHETYPES || (global.STIKS_CONTENT && global.STIKS_CONTENT.ARCHETYPES) || {};
    const pool = BASE_HUMAN_ARCHS.filter(k => {
      const a = archs[k];
      return !a || a.sex === 'both' || a.sex === sex;
    });
    const chosen = pool.at(Math.floor(Math.random() * pool.length)) || (sex === 'f' ? 'tatan' : 'kachok');
    const aObj = archs[chosen] || { stats: { str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 } };
    const st = Object.assign({ str: 10, agi: 10, spd: 10, end: 10, int: 10, spi: 10 }, aObj.stats || {});

    const hero = {
      uid: 'h_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      family: this.activeFamily, name, sex, arch: chosen, origArch: chosen,
      lvl: 0, status: 'ready', isInfected: false, asInfected: false, isKvaz: false,
      stats: st, actionsCount: 0, skillUnlocked: false, darUnlocked: false,
      knowsSpores: false, sporeKnown: false, knowsRecipe: false, missionsDone: 0,
      spores: 0, sporans: 0, inv: Array.of(), stash: Array.of(),
      slots: this.defaultSlots(), gifts: {}
    };

    this.normalizePlayerStats(hero);
    this.db.families[this.activeFamily].push(hero);
    if (inp) inp.value = '';
    this.saveDB();
    this.log(`Создан персонаж: ${this.activeFamily} ${name} (${sex === 'f' ? 'Жен.' : 'Муж.'}).`);
    if (this.renderLobby) this.renderLobby();
  };

  // 2. Правило фамилий: максимум 1 боец от одной фамилии и не более 5 человек в отряде
  const origToggleSquad = STIKS.toggleSquad.bind(STIKS);
  STIKS.toggleSquad = function(fam, idx, forceInfected) {
    if (Array.isArray(this.squad) && this.squad.length >= 5) {
      this.log('🚫 Отряд укомплектован: максимум 5 бойцов в рейде!');
      return;
    }
    const normFam = String(fam || '').trim().toLowerCase();
    if (Array.isArray(this.squad) && this.squad.some(s => String(s.family || '').trim().toLowerCase() === normFam)) {
      this.log('🚫 Правило Фамилий: в рейд может выйти только 1 персонаж от одной фамилии!');
      return;
    }
    origToggleSquad(fam, idx, forceInfected);
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №4 (ЧАСТЬ 4Б): ПОСЕЛЕНИЕ И ГНЕЗДО (2^n, ШТРАФ x5) И ФИНАЛ СБОРКИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Поселение: рост цены 2^n, 1 раз/ур., 50% Пьяные разборки в Баре -> штраф x5 и блок 5 мест
  if (STIKS.settlement) {
    STIKS.settlement.getPlaceCost = function(hero, placeId) {
      const st = this.ensureState(hero);
      if (!st) return 1;
      const n = Math.max(0, Math.floor(Number(st.counts[placeId]) || 0));
      const kvazAdd = (hero && hero.isKvaz) ? 2 : 0;
      return Math.pow(2, n) + kvazAdd;
    };

    STIKS.settlement.visit = function(hero, placeId) {
      const st = this.ensureState(hero);
      if (!st) return { ok: false, msg: 'Боец не выбран.' };
      if (Number(hero.settlementFine || 0) > 0) {
        return { ok: false, msg: `🚨 Вход закрыт охраной! Все 5 заведений заблокированы до погашения штрафа (${hero.settlementFine} 💎).` };
      }
      const place = this.PLACES[placeId];
      if (!place) return { ok: false, msg: 'Неизвестное заведение.' };
      if (st.visited[placeId]) {
        return { ok: false, msg: `⚠️ Вы уже посещали «${place.title}» на уровне ${st.level} (1 раз за уровень).` };
      }

      const cost = this.getPlaceCost(hero, placeId);
      if (STIKS._cleanSporans(hero) < cost) {
        return { ok: false, msg: `⚠️ Недостаточно споранов (нужно ${cost} 💎).` };
      }

      hero.spores = hero.sporans = hero.spores - cost;
      st.visited[placeId] = true;
      st.counts[placeId] = Number(st.counts[placeId] || 0) + 1;
      const baseGain = Math.max(1, cost - (hero.isKvaz ? 2 : 0));

      let report = '';
      if (placeId === 'shaman') {
        hero.stats.spi = STIKS._round100((hero.stats.spi || 10) + baseGain);
        report = `🔮 Знахарь: Дух +${baseGain}.`;
        const gKeys = Object.keys(hero.gifts || {});
        if (gKeys.length) {
          const pick = gKeys.at(Math.floor(Math.random() * gKeys.length));
          const nl = Math.min(30, Number(hero.gifts[pick].lvl || 1) + 1);
          hero.gifts[pick].lvl = hero.gifts[pick].level = nl;
          report += ` Дар «${(STIKS.DARS[pick] && STIKS.DARS[pick].name) || pick}» усилен до Ур.${nl}!`;
        }
      } else if (placeId === 'library') {
        hero.stats.int = STIKS._round100((hero.stats.int || 10) + baseGain);
        report = `📚 Библиотека: Интеллект +${baseGain}.`;
        if (typeof STIKS.unlockNextArchiveEntry === 'function') {
          const arc = STIKS.unlockNextArchiveEntry();
          if (arc) report += ` Открыта запись Архива #${arc}!`;
        }
      } else if (placeId === 'range') {
        const half = Math.floor(baseGain / 2), rem = baseGain - half;
        hero.stats.agi = STIKS._round100((hero.stats.agi || 10) + half);
        hero.stats.spd = STIKS._round100((hero.stats.spd || 10) + rem);
        report = `🎯 Полигон: Ловкость +${half}, Скорость +${rem}.`;
      } else if (placeId === 'gym') {
        hero.stats.str = STIKS._round100((hero.stats.str || 10) + baseGain);
        report = `🏋️ Тренажёрка: Сила +${baseGain}.`;
      } else if (placeId === 'bar') {
        if (Math.random() < 0.50) {
          Array.of('str', 'agi', 'spd', 'end').forEach(k => {
            hero.stats[k] = STIKS._round100((hero.stats[k] || 10) + 2);
          });
          hero.settlementFine = cost * 5;
          report = `🍺 ПЬЯНЫЕ РАЗБОРКИ В БАРЕ! Сила +2, Ловкость +2, Скорость +2, Выносливость +2! Штраф охраны <b>${hero.settlementFine} 💎</b> — все 5 заведений Поселения заблокированы до оплаты.`;
        } else {
          hero.stats.end = STIKS._round100((hero.stats.end || 10) + baseGain);
          report = `🍺 Бар: Выносливость +${baseGain}.`;
        }
      }

      STIKS.recalcLevel(hero);
      STIKS.normalizePlayerStats(hero);
      STIKS.saveDB();
      return { ok: true, report: report + ` Следующий вход: ${this.getPlaceCost(hero, placeId)} 💎.` };
    };
  }

  // 2. Гнездо Улья: рост цены 2^n, 1 раз/ур., 50% Бешеный гон в Бродильной яме -> штраф x5 и блок 5 мест
  if (STIKS.nest) {
    STIKS.nest.getPlaceCost = function(hr, pk) {
      const st = this.ensureState(hr);
      const n = st ? Math.max(0, Math.floor(Number(st.counts[pk]) || 0)) : 0;
      return Math.pow(2, n);
    };

    STIKS.nest.visit = function(hr, pk) {
      const st = this.ensureState(hr);
      if (!st) return { ok: false, msg: 'Боец не выбран.' };
      if (Number(hr.nestFine || 0) > 0) {
        return { ok: false, msg: `🚨 Вход закрыт охраной Гнезда! Все 5 заведений заблокированы до погашения штрафа (${hr.nestFine} 💎).` };
      }
      const pl = this.PLACES[pk];
      if (!pl) return { ok: false, msg: 'Неизвестное место.' };
      if (st.visited[pk]) {
        return { ok: false, msg: `⚠️ Вы уже были в «${pl.title}» на уровне ${st.level} (1 раз за уровень).` };
      }

      const cost = this.getPlaceCost(hr, pk);
      if (STIKS._cleanSporans(hr) < cost) {
        return { ok: false, msg: `⚠️ Недостаточно споранов (нужно ${cost} 💎).` };
      }

      hr.spores = hr.sporans = hr.spores - cost;
      st.visited[pk] = true;
      st.counts[pk] = Number(st.counts[pk] || 0) + 1;

      let rep = '';
      if (pk === 'broodmother') {
        hr.stats.spi = STIKS._round100((hr.stats.spi || 10) + cost);
        rep = `🕷️ Матка Улья: Дух +${cost}.`;
        const gKeys = Object.keys(hr.gifts || {});
        if (gKeys.length) {
          const pick = gKeys.at(Math.floor(Math.random() * gKeys.length));
          const nl = Math.min(30, Number(hr.gifts[pick].lvl || 1) + 1);
          hr.gifts[pick].lvl = hr.gifts[pick].level = nl;
          rep += ` Дар «${(STIKS.DARS[pick] && STIKS.DARS[pick].name) || pick}» усилен до Ур.${nl}!`;
        }
      } else if (pk === 'spore_pool') {
        hr.stats.int = STIKS._round100((hr.stats.int || 10) + cost);
        rep = `🍄 Споровый омут: Интеллект +${cost}.`;
        if (typeof STIKS.unlockNextArchiveEntry === 'function') {
          const arc = STIKS.unlockNextArchiveEntry();
          if (arc) rep += ` Открыта запись Архива #${arc}!`;
        }
      } else if (pk === 'hunt_pit') {
        const half = Math.floor(cost / 2), rem = cost - half;
        hr.stats.agi = STIKS._round100((hr.stats.agi || 10) + half);
        hr.stats.spd = STIKS._round100((hr.stats.spd || 10) + rem);
        rep = `🩸 Охотничья яма: Ловкость +${half}, Скорость +${rem}.`;
      } else if (pk === 'bone_yard') {
        hr.stats.str = STIKS._round100((hr.stats.str || 10) + cost);
        rep = `🦴 Костяной двор: Сила +${cost}.`;
      } else if (pk === 'ferment_pit') {
        if (Math.random() < 0.50) {
          Array.of('str', 'agi', 'spd', 'end').forEach(k => {
            hr.stats[k] = STIKS._round100((hr.stats[k] || 10) + 2);
          });
          hr.nestFine = cost * 5;
          rep = `🧪 БЕШЕНЫЙ ГОН В БРОДИЛЬНОЙ ЯМЕ! Сила +2, Ловкость +2, Скорость +2, Выносливость +2! Штраф Гнезда: <b>${hr.nestFine} 💎</b> (все 5 заведений заблокированы до оплаты).`;
        } else {
          hr.stats.end = STIKS._round100((hr.stats.end || 10) + cost);
          rep = `🧪 Бродильная яма: Выносливость +${cost}.`;
        }
      }

      STIKS.recalcLevel(hr);
      STIKS.normalizePlayerStats(hr);
      STIKS.saveDB();
      return { ok: true, msg: rep + ` Следующий вход: ${this.getPlaceCost(hr, pk)} 💎.` };
    };
  }

  STIKS.version = 'v1.9.5-merged';
  const badge = document.getElementById('patch-status');
  if (badge) badge.innerText = 'Ядро: ' + STIKS.version;

  const STAB_OWNERS = {
    nickolay: {
      exactName: 'Nickolay',
      sex: 'm',
      archKey: 'stab_nickolay',
      title: '👑 Владелец Стаба (Глава)',
      fullImg: 'img/Nickolay.jpg',
      cutoutImg: 'img/Nickolay_1.png',
      giftId: 'tank',
      stats: { str: 18, agi: 8, spd: 6, end: 16, int: 6, spi: 6 },
      mult: { str: 3.0, agi: 1.0, spd: 0.8, end: 2.8, int: 0.8, spi: 1.2 },
      amulet: {
        id: 'am_nickolay', req: 'stab_nickolay', n: '⛓️ Ошейник-стальная цепь',
        cat: 'talisman', slot: 'talisman', rank: 4, str: 2, end: 2, w: 0.8,
        desc: 'Именной амулет Николая: 30% шанс оглушить любую цель при атаке или получении урона.'
      }
    },
    nataly: {
      exactName: 'Nataly',
      sex: 'f',
      archKey: 'stab_nataly',
      title: '👑 Владелица Стаба (Хозяйка)',
      fullImg: 'img/Nataly.jpg',
      cutoutImg: 'img/Nataly_1.png',
      giftId: 'nymph',
      stats: { str: 5, agi: 17, spd: 8, end: 7, int: 16, spi: 7 },
      mult: { str: 0.6, agi: 2.8, spd: 1.4, end: 1.0, int: 2.8, spi: 1.4 },
      amulet: {
        id: 'am_nataly', req: 'stab_nataly', n: '📖 Книга Гарри Поттера',
        cat: 'talisman', slot: 'talisman', rank: 4, agi: 2, int: 2, w: 0.5,
        desc: 'Именной амулет Натали: 30% шанс избежать урона при любой атаке +10% к урону Даров Улья.'
      }
    },
    mary: {
      exactName: 'Mary',
      sex: 'f',
      archKey: 'stab_mary',
      title: '👑 Наследница Стаба (Дочь)',
      fullImg: 'img/Mary.jpg',
      cutoutImg: 'img/Mary_1.png',
      giftId: 'clockstopper',
      stats: { str: 5, agi: 18, spd: 18, end: 7, int: 7, spi: 5 },
      mult: { str: 0.6, agi: 3.0, spd: 3.0, end: 1.0, int: 1.2, spi: 1.0 },
      amulet: {
        id: 'am_mary', req: 'stab_mary', n: '📱 Сотовый телефон',
        cat: 'talisman', slot: 'talisman', rank: 4, agi: 2, spd: 2, w: 0.2,
        desc: 'Именной амулет Мэри: 40% шанс ослепить (-100% меткости) любого врага в начале хода.'
      }
    }
  };
  STIKS.STAB_OWNERS = STAB_OWNERS;

  STIKS.ARCHETYPES = Object.assign(STIKS.ARCHETYPES || {}, {
    stab_nickolay: { name: 'Владелец Стаба', sex: 'm', img: 'img/Nickolay.jpg', battleImg: 'img/Nickolay_1.png', ico: '🔨', skill: 'Чугунный аргумент', skillType: 'active', phrase: 'Ни шагу назад — Стаб за спиной!', affinity: 'tank', dar15: 'Танк', stats: STAB_OWNERS.nickolay.stats, mult: STAB_OWNERS.nickolay.mult, hint: 'Спокойно взвешивает на ладони тяжёлый чугунный аргумент.' },
    stab_nataly:   { name: 'Владелица Стаба', sex: 'f', img: 'img/Nataly.jpg', battleImg: 'img/Nataly_1.png', ico: '👁️', skill: 'Взгляд Хозяйки Стаба', skillType: 'active', phrase: 'Стоять! Куда собрался?!', affinity: 'nymph', dar15: 'Нимфа', stats: STAB_OWNERS.nataly.stats, mult: STAB_OWNERS.nataly.mult, hint: 'Окидывает руины ледяным, властным взглядом.' },
    stab_mary:     { name: 'Наследница Стаба', sex: 'f', img: 'img/Mary.jpg', battleImg: 'img/Mary_1.png', ico: '⚡', skill: 'Раньше, чем моргнёшь', skillType: 'active', phrase: 'Даже ствол поднять не успеете!', affinity: 'clockstopper', dar15: 'Клокстопер', stats: STAB_OWNERS.mary.stats, mult: STAB_OWNERS.mary.mult, hint: 'Пружинит на носках — быстрее ветра кластера.' }
  });

  const prevResolvePortrait = STIKS.resolvePortrait.bind(STIKS);
  STIKS.resolvePortrait = function(p, preferCutout) {
    if (p && !p.isKvaz && !p.asInfected && !p.isInfected) {
      const cfg = Object.values(STAB_OWNERS).find(o => o.archKey === p.arch || String(p.name || '').trim().toLowerCase() === o.exactName.toLowerCase());
      if (cfg) return preferCutout ? cfg.cutoutImg : cfg.fullImg;
    }
    return prevResolvePortrait(p);
  };

  const prevAddHero = STIKS.addHero.bind(STIKS);
  STIKS.addHero = function() {
    if (!this.activeFamily) return;
    const inp = document.getElementById('hero-name');
    const sexEl = document.getElementById('hero-sex');
    const rawName = inp ? inp.value.trim() : '';
    const cfg = STAB_OWNERS[rawName.toLowerCase()];

    if (!cfg) { prevAddHero(); return; }

    const sex = sexEl ? sexEl.value : cfg.sex;
    if (sex !== cfg.sex) {
      this.log(`⚠️ Секретный персонаж <b>${cfg.exactName}</b> требует указать ${cfg.sex === 'm' ? 'Мужской' : 'Женский'} пол!`);
      return;
    }

    const hero = {
      uid: 'h_stab_' + cfg.exactName.toLowerCase() + '_' + Date.now(),
      family: this.activeFamily, name: cfg.exactName, sex: cfg.sex,
      arch: cfg.archKey, origArch: cfg.archKey, isStabOwner: true,
      lvl: 0, status: 'ready', isInfected: false, asInfected: false, isKvaz: false,
      stats: Object.assign({}, cfg.stats), actionsCount: 0,
      skillUnlocked: true, skillRevealed: true, _skillSuccessUsed: true,
      darUnlocked: true, knowsSpores: true, sporeKnown: true, knowsRecipe: true, _manualBookRead: true,
      missionsDone: 0, spores: 0, sporans: 0,
      inv: [{ n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', pearl: 'white', rank: 4, w: 0.1, q: 1, desc: 'Дар Основателей Стаба: очищает кровь от мутации с сохранением всей силы + Дар 30 ур.' }],
      stash: [], slots: this.defaultSlots(), gifts: {}
    };

    this.normalizePlayerStats(hero);
    const gMeta = (this.DARS && this.DARS[cfg.giftId]) || { mana1: 40 };
    hero.gifts[cfg.giftId] = { lvl: 1, level: 1, manaAnchor: this.calcAnchorMana(hero, gMeta.mana1 || 40), branches: {} };
    this.normalizePlayerStats(hero);

    this.db.families[this.activeFamily].push(hero);
    if (inp) inp.value = '';
    this.saveDB();
    this.log(`👑 ПРОБУЖДЁН СЕКРЕТНЫЙ ГЕРОЙ: <b>${this.activeFamily} ${cfg.exactName}</b> (${cfg.title})! Открыт Дар 1 ур., в кармане ⚪ Белый жемчуг!`);
    if (this.renderLobby) this.renderLobby();
  };

  STIKS.ARCH_SHAME_AMULETS = Array.isArray(STIKS.ARCH_SHAME_AMULETS) ? STIKS.ARCH_SHAME_AMULETS : [];
  Object.values(STAB_OWNERS).forEach(o => {
    if (!STIKS.ARCH_SHAME_AMULETS.some(x => x && x.id === o.amulet.id)) {
      STIKS.ARCH_SHAME_AMULETS.push(o.amulet);
    }
  });
  STIKS.SHAME_CARDS = STIKS.ARCH_SHAME_AMULETS;

  const prevCanWear = STIKS.canWearArchAmulet.bind(STIKS);
  STIKS.canWearArchAmulet = function(hero, it) {
    if (it && it.req && it.req.startsWith('stab_')) {
      return Boolean(hero && hero.arch === it.req && !hero.isKvaz && !hero.isInfected && !hero.asInfected);
    }
    return prevCanWear(hero, it);
  };

  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (CORE && UI) {
    const prevStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const realHero = Array.isArray(hero) ? hero.at(0) : hero;
      const st = prevStart(realHero, enemiesRaw, zId);
      if (st && st.player && realHero) {
        const cfg = Object.values(STAB_OWNERS).find(o => o.archKey === realHero.arch);
        if (cfg && !realHero.isKvaz && !realHero.isInfected && !realHero.asInfected) st.player.img = cfg.cutoutImg;
      }
      setTimeout(() => {
        const curSt = CORE.state, p = curSt && curSt.player;
        const tal = p && p.heroRef && p.heroRef.slots && p.heroRef.slots.talisman;
        if (curSt && !curSt.finished && tal && tal.id === 'am_mary' && STIKS.canWearArchAmulet(p.heroRef, tal)) {
          const alive = (curSt.enemies || []).filter(e => !e.dead);
          if (alive.length && Math.random() < 0.40) {
            const trg = alive[Math.floor(Math.random() * alive.length)];
            trg.blindedRound = true;
            trg.debuff = Math.max(trg.debuff || 0, 1);
            UI.popBack('u-' + trg.id, false, '📱 ВСПЫШКА: СЛЕПОТА (-100%)', true);
            UI.log(`📱 <b>[Сотовый телефон Мэри]</b>: вспышка экрана ослепила <b>${trg.name}</b> (-100% меткости на этот ход)!`);
          }
        }
      }, 220);
      return st;
    };

    const prevActLearned = UI.actLearned.bind(UI);
    UI.actLearned = async function(idx) {
      const st = CORE.state, p = st && st.player;
      const tal = p && p.heroRef && p.heroRef.slots && p.heroRef.slots.talisman;
      const hasBook = Boolean(tal && tal.id === 'am_nataly' && STIKS.canWearArchAmulet(p.heroRef, tal));
      const beforeHps = (st && st.enemies || []).map(e => e.hp);
      await prevActLearned(idx);
      if (hasBook && st && Array.isArray(st.enemies)) {
        st.enemies.forEach((en, i) => {
          const lost = (beforeHps[i] || 0) - en.hp;
          if (lost > 0 && !en.dead) {
            const extra = Math.max(1, Math.round(lost * 0.10));
            en.hp = Math.max(0, en.hp - extra);
            if (en.hp <= 0) en.dead = true;
            UI.popBack('u-' + en.id, false, `📖 +${extra}`, true);
          }
        });
        this.renderBattle ? this.renderBattle() : this.renderStage();
        this.checkBattleEnd();
      }
    };

    const prevActAttack = UI.actAttack.bind(UI);
    UI.actAttack = async function() {
      const st = CORE.state, p = st && st.player;
      const tal = p && p.heroRef && p.heroRef.slots && p.heroRef.slots.talisman;
      const hasChain = Boolean(tal && tal.id === 'am_nickolay' && STIKS.canWearArchAmulet(p.heroRef, tal));
      const beforeHps = (st && st.enemies || []).map(e => e.hp);
      await prevActAttack();
      if (hasChain && st && Array.isArray(st.enemies)) {
        st.enemies.forEach((en, i) => {
          if ((beforeHps[i] || 0) > en.hp && !en.dead && Math.random() < 0.30) {
            en.stun = Math.max(en.stun || 0, 1);
            UI.popBack('u-' + en.id, false, '⛓️ ОГЛУШЁН ЦЕПЬЮ!', true);
            UI.log(`⛓️ <b>[Ошейник-стальная цепь]</b>: удар Николая оглушил <b>${en.name}</b> на 1 раунд!`);
          }
        });
      }
    };

    const prevRunEn = UI.runEnemiesTurn.bind(UI);
    UI.runEnemiesTurn = async function() {
      const st = CORE.state, p = st && st.player;
      const tal = p && p.heroRef && p.heroRef.slots && p.heroRef.slots.talisman;
      const validTal = tal && STIKS.canWearArchAmulet(p.heroRef, tal) ? tal : null;
      const hpBefore = p ? p.hp : 0;

      const blindedList = (st && st.enemies || []).filter(e => !e.dead && e.blindedRound);
      blindedList.forEach(e => { e.blindedRound = false; e.stun = Math.max(e.stun || 0, 1); });

      await prevRunEn();

      if (p && p.hp < hpBefore && validTal) {
        const lost = hpBefore - p.hp;
        if (validTal.id === 'am_nataly' && Math.random() < 0.30) {
          p.hp = hpBefore;
          if (p.heroRef) p.heroRef.hp = p.hp;
          UI.popBack('u-player', true, '📖 МАГИЯ КНИГИ: МИМО!', true);
          UI.log(`📖 <b>[Книга Гарри Поттера]</b>: Натали полностью избежала урона (-${lost})!`);
        } else if (validTal.id === 'am_nickolay' && Math.random() < 0.30) {
          const attacker = (st.enemies || []).find(e => !e.dead && e.dist <= 0) || (st.enemies || []).find(e => !e.dead);
          if (attacker) {
            attacker.stun = Math.max(attacker.stun || 0, 1);
            UI.popBack('u-' + attacker.id, false, '⛓️ КОНТР-СТАН ЦЕПЬЮ!', true);
            UI.log(`⛓️ <b>[Ошейник-стальная цепь]</b>: удар отскочил от цепи, оглушив <b>${attacker.name}</b>!`);
          }
        }
      }

      const curSt = CORE.state, curP = curSt && curSt.player;
      const curTal = curP && curP.heroRef && curP.heroRef.slots && curP.heroRef.slots.talisman;
      if (curSt && !curSt.finished && curTal && curTal.id === 'am_mary' && STIKS.canWearArchAmulet(curP.heroRef, curTal)) {
        const alive = (curSt.enemies || []).filter(e => !e.dead);
        if (alive.length && Math.random() < 0.40) {
          const trg = alive[Math.floor(Math.random() * alive.length)];
          trg.blindedRound = true;
          trg.debuff = Math.max(trg.debuff || 0, 1);
          UI.popBack('u-' + trg.id, false, '📱 ВСПЫШКА: СЛЕПОТА (-100%)', true);
          UI.log(`📱 <b>[Сотовый телефон Мэри]</b>: вспышка экрана ослепила <b>${trg.name}</b> (-100% меткости на этот раунд)!`);
        }
      }
    };
  }

  // Вырезанные портреты (_1.png) для иконок на карте и передача в bsim.html
  if (STIKS._v3Assets && typeof STIKS._v3Assets.getImg === 'function') {
    const origGetImg = STIKS._v3Assets.getImg.bind(STIKS._v3Assets);
    STIKS._v3Assets.getImg = function(src) {
      if (src === 'img/Nickolay.jpg') src = 'img/Nickolay_1.png';
      else if (src === 'img/Nataly.jpg') src = 'img/Nataly_1.png';
      else if (src === 'img/Mary.jpg') src = 'img/Mary_1.png';
      return origGetImg(src);
    };
  }

  // Вкладка «👑 Владельцы Стаба» в Дневнике Улья (эпическая биография мужа, жены и дочери)
  const prevOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    prevOpenCodex(tab);
    const ov = document.getElementById('stiks-p26-overlay');
    if (!ov) return;
    const hdrRow = ov.children && ov.children[0] && ov.children[0].children && ov.children[0].children[0];
    const tabsBox = hdrRow && hdrRow.children && hdrRow.children[0];
    const body = ov.children && ov.children[0] && ov.children[0].children && ov.children[0].children[1];
    if (!tabsBox || !body) return;

    if (!document.getElementById('btn-codex-stab')) {
      const b = document.createElement('button');
      b.id = 'btn-codex-stab';
      b.className = 'btn ' + (tab === 'stab_owners' ? 'btn-primary' : '');
      b.style.cssText = 'width:auto;padding:4px 6px;font-size:10px;border-color:#f59e0b;color:#fde047;';
      b.textContent = '👑 Владельцы Стаба';
      b.onclick = () => STIKS.openCodex('stab_owners');
      tabsBox.appendChild(b);
    }

    if (tab === 'stab_owners') {
      let html = `<div style="background:#1c1510;border:1px solid #d97706;border-radius:8px;padding:10px;margin-bottom:10px;">` +
        `<div style="color:#fbbf24;font-weight:bold;font-size:13px;margin-bottom:5px;">🏰 ЛЕГЕНДА О ВЛАДЕЛЬЦАХ СТАБА</div>` +
        `<div style="font-size:11px;line-height:1.48;color:#fef3c7;">` +
        `Когда очередной кластер СТИКСа содрогнулся от аномальной Перезагрузки, на стыке границ выбросило целый укреплённый особняк — <b>Стаб</b>, ставший неприступным бастионом для рейдеров и тварей. ` +
        `Его хозяева — <b>Николай, Натали и их дочь Мэри</b> — не бежали от спорового шторма, а приняли вызов Улья. С первых минут в кластере в каждом из них пробудился собственный Дар, а в карманах вспыхнули три Белые жемчужины Первоисточника. ` +
        `Встретить их в руинах как случайных бродяг невозможно — они выходят в рейд только по зову истинного имени!</div></div>`;

      const loreCards = [
        {
          o: STAB_OWNERS.nickolay,
          ruName: 'Николай',
          role: 'Глава Стаба • Муж и защитник',
          bio: 'Легенда кластера, чьё имя произносят с уважением даже матёрые вожаки рейдеров. В первые же сутки после Перезагрузки, когда в пролом стены ворвался разъярённый <b>Рубер</b>, Николай не отступил ни на шаг — он прикрыл собой жену и дочь и забил чудовище тяжёлым чугунным утюгом. После той ночи он собрал уцелевших соседей, укрепил периметр и организовал систему поддержки и спасения выживших вокруг Стаба.'
        },
        {
          o: STAB_OWNERS.nataly,
          ruName: 'Натали',
          role: 'Хозяйка Стаба • Жена и хранительница',
          bio: 'Душа и твёрдая рука Стаба. Когда из тумана к воротам Поселения вышел первый <b>Элитник</b> и уже занёс лапу, чтобы снести укрепления вместе с защитниками, Натали вышла ему навстречу без единого выстрела. Одним ледяным взглядом и властным словом она усмирила высшего хищника Улья и заставила его отступить обратно в руины. Говорят, перед её волей пасуют даже самые жестокие кланы.'
        },
        {
          o: STAB_OWNERS.mary,
          ruName: 'Мария',
          role: 'Наследница Стаба • Дочь',
          bio: 'Неуловимая тень периметра, о скорости которой среди рейдеров ходят байки. Во время ночной засады банды вооружённых <b>муров</b> на подступах к Стабу Мария за пару ударов сердца перебила целый десяток налётчиков раньше, чем первый из них успел вскинуть ствол и нажать на спуск. Когда она выходит на тропу, враги понимают это слишком поздно.'
        }
      ];

      loreCards.forEach(c => {
        html += `<div style="display:flex;gap:10px;align-items:flex-start;background:#141218;border:1px solid #f59e0b;border-radius:8px;padding:9px;margin-bottom:8px;">` +
          `<img src="${c.o.fullImg}" title="Нажмите, чтобы увеличить" onclick="STIKS.showCodexZoom('${c.o.fullImg}','${c.ruName} — ${c.role}')" style="width:66px;height:82px;object-fit:cover;border-radius:6px;border:1.5px solid #fbbf24;cursor:zoom-in;flex-shrink:0;">` +
          `<div style="flex:1;"><div style="color:#fde047;font-weight:bold;font-size:12.5px;">${c.ruName} <span style="color:#94a3b8;font-size:10px;">(${c.role})</span></div>` +
          `<div style="font-size:10.5px;color:#e2e8f0;line-height:1.45;margin-top:4px;">${c.bio}</div></div></div>`;
      });

      body.innerHTML = html;
    }
  };

  // Уникальная манера речи для Мэри («в натуре», «типа», «кароче») и настройка тембров голосов семьи Стаба
  const origFormatSpeech = STIKS.formatSpeech.bind(STIKS);
  STIKS.formatSpeech = function(role, txt) {
    if (role === 'stab_mary') {
      const slang = ['в натуре, ', 'типа, ', 'кароче, '];
      const prefix = slang[Math.floor(Math.random() * slang.length)];
      let t = String(txt || '').replace(/,\s*/g, () => ', ' + slang[Math.floor(Math.random() * slang.length)]);
      return prefix.charAt(0).toUpperCase() + prefix.slice(1) + t.charAt(0).toLowerCase() + t.slice(1);
    }
    return origFormatSpeech(role, txt);
  };

  const origSayAs = STIKS.sayAs.bind(STIKS);
  STIKS.sayAs = function(role, txt, onDone) {
    if (role === 'stab_nickolay' || role === 'stab_nataly' || role === 'stab_mary') {
      const voiceBtn = document.getElementById('btn-voice');
      const isMuted = (voiceBtn && voiceBtn.innerText.includes('ВЫКЛ')) || !this.voiceOn;
      if (isMuted || !('speechSynthesis' in global)) { if (onDone) onDone(); return; }

      global.speechSynthesis.cancel();
      const spoken = this.formatSpeech(role, txt);
      const ru = (global.speechSynthesis.getVoices() || []).filter(v => String(v.lang || '').toLowerCase().includes('ru'));
      const maleV = ru.find(v => /dmitry|pavel|mikhail|yuri|maxim/i.test(v.name)) || ru[0];
      const femV = ru.find(v => /svetlana|dariya|irina|elena|milena|katya/i.test(v.name)) || ru[0];

      if (role === 'stab_nickolay') this.playGrowl(Math.min(5, spoken.length * 0.06));
      const u = new SpeechSynthesisUtterance(spoken);
      u.lang = 'ru-RU';
      if (role === 'stab_nickolay') {
        if (maleV) u.voice = maleV;
        u.pitch = 0.64; // низкий бас, почти как у заражённого
        u.rate = 0.89;
      } else if (role === 'stab_nataly') {
        if (femV) u.voice = femV;
        u.pitch = 1.03; // уверенный женский голос
        u.rate = 0.98;
      } else {
        if (femV) u.voice = femV;
        u.pitch = 1.32; // тонкий девичий голос Мэри
        u.rate = 1.12;
      }
      u.onend = () => { if (onDone) setTimeout(onDone, 250); };
      u.onerror = () => { if (onDone) setTimeout(onDone, 250); };
      global.speechSynthesis.speak(u);
      return;
    }
    origSayAs(role, txt, onDone);
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №5 (ЧАСТЬ 5А-1): АВТОНОМНЫЕ 20 АРХЕТИПОВ И ФОРМ ВНУТРИ STIKS_ENGINE.JS
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.ARCHETYPES = Object.assign(STIKS.ARCHETYPES || {}, {
    surgeon:    { name: 'Хирург', sex: 'm', img: 'img/surgeon.jpg', ico: '🔪', skill: 'Точный разрез', skillType: 'active', phrase: 'Скальпель, зажим... готово!', affinity: 'stone_skin', dar15: 'Каменная кожа', stats: { str: 8, agi: 14, spd: 9, end: 9, int: 14, spi: 6 }, mult: { str: 0.5, agi: 2, spd: 1, end: 1, int: 2.5, spi: 1 }, hint: 'Осматривает ладони, проверяя стерильность.' },
    asiat:      { name: 'Подозрительно знакомый азиат', sex: 'm', img: 'img/asiat.jpeg', ico: '🥋', skill: 'Акробатический уход', skillType: 'active', phrase: 'Йа сейчас кое-что учужу!', affinity: 'healer', dar15: 'Знахарь', stats: { str: 8, agi: 18, spd: 12, end: 10, int: 6, spi: 6 }, mult: { str: 1, agi: 3, spd: 1, end: 1, int: 0.5, spi: 0.5 }, hint: 'Пружинит на носках, оценивая высоту препятствий.' },
    schoolgirl: { name: 'Школьница', sex: 'f', img: 'img/scoolgerl.jpg', ico: '📢', skill: 'Крик ультразвука', skillType: 'active', phrase: 'АААААА! НЕ ПОДХОДИ!', affinity: 'clockstopper', dar15: 'Клокстопер', stats: { str: 6, agi: 14, spd: 15, end: 7, int: 10, spi: 8 }, mult: { str: 0.5, agi: 2, spd: 2.5, end: 0.5, int: 1.5, spi: 1.5 }, hint: 'Нервно поправляет лямку рюкзака.' },
    nanny:      { name: 'Воспитательница', sex: 'f', img: 'img/vospit.jpg', ico: '☝️', skill: 'Строгий выговор', skillType: 'active', phrase: 'А НУ-КА ПРЕКРАТИЛИ БЕЗОБРАЗИЕ!', affinity: 'stealth', dar15: 'Скрыт', stats: { str: 7, agi: 10, spd: 10, end: 11, int: 11, spi: 11 }, mult: { str: 0.5, agi: 1, spd: 1, end: 1.5, int: 1.5, spi: 2.5 }, hint: 'Окидывает окрестности строгим взглядом.' },
    alkash:     { name: 'Алкаш', sex: 'm', img: 'img/alkash.jpg', ico: '🍾', skill: 'Пьяный кулак', skillType: 'trigger', phrase: 'ИК! СЕЙЧАС ПОКАЖУ МАСТЕР-КЛАСС!', affinity: 'fire_master', dar15: 'Мастер огня', stats: { str: 10, agi: 7, spd: 8, end: 16, int: 5, spi: 14 }, mult: { str: 1.5, agi: 0.5, spd: 0.5, end: 2.5, int: 0.5, spi: 1.5 }, hint: 'Принюхивается к воздуху и хлопает по карманам.' },
    cashier:    { name: 'Кассирша', sex: 'f', img: 'img/cashier.jpg', ico: '🧾', skill: 'Галя, у нас отмена!', skillType: 'trigger', phrase: 'ГАЛЯ, У НАС ОТМЕНА!', affinity: 'sonic', dar15: 'Соник', stats: { str: 8, agi: 11, spd: 11, end: 11, int: 10, spi: 9 }, mult: { str: 0.5, agi: 1.5, spd: 1.5, end: 1.5, int: 1.5, spi: 1.5 }, hint: 'С ледяным спокойствием смотрит в пустоту.' },
    gigolo:     { name: 'Жиголо', sex: 'm', img: 'img/gigalo.jpg', ico: '🌹', skill: 'Обезоруживающий шарм', skillType: 'active', phrase: 'Не стоит так нервничать, крошка!', affinity: 'mentalist', dar15: 'Менталист', stats: { str: 9, agi: 12, spd: 12, end: 9, int: 9, spi: 9 }, mult: { str: 1, agi: 2, spd: 2, end: 1, int: 1.5, spi: 2 }, hint: 'Поправляет воротник и криво усмехается.' },
    tatan:      { name: 'Татань', sex: 'f', img: 'img/tatan.jpg', ico: '🫰', skill: 'По щелчку в три пятнадцать', skillType: 'active', phrase: 'ПО ЩЕЛЧКУ В ТРИ ПЯТНАДЦАТЬ! ВСЕМ СТОЯТЬ!', affinity: 'nymph', dar15: 'Нимфа', stats: { str: 15, agi: 6, spd: 7, end: 14, int: 10, spi: 8 }, mult: { str: 3, agi: 0.5, spd: 0.5, end: 2, int: 1, spi: 1 }, hint: 'Дергает себя за волосы и рычит от злости.' },
    prof:       { name: 'Профессор', sex: 'm', img: 'img/prof.jpg', ico: '🪄', skill: 'Магнификус мэджик', skillType: 'active', phrase: 'looks like magnificus magic', affinity: 'gigolo_gift', dar15: 'Жиголо', stats: { str: 6, agi: 8, spd: 8, end: 6, int: 20, spi: 12 }, mult: { str: 0.5, agi: 0.5, spd: 0.5, end: 0.5, int: 3, spi: 2 }, hint: 'Протирает несуществующие очки и бормочет формулы.' },
    psih:       { name: 'Военный психолог', sex: 'both', img: 'img/Psihm.jpg', imgM: 'img/Psihm.jpg', imgF: 'img/Psihf.jpeg', ico: '🧠', skill: 'Холодный анализ', skillType: 'active', phrase: 'Психологический профиль цели вскрыт!', affinity: 'illusionist', dar15: 'Иллюзионист', stats: { str: 8, agi: 10, spd: 10, end: 10, int: 11, spi: 11 }, mult: { str: 0.8, agi: 1.2, spd: 1.2, end: 1.2, int: 2, spi: 2.5 }, hint: 'Выравнивает дыхание и сканирует сектор.' },
    strip:      { name: 'Стриптизёрша', sex: 'f', img: 'img/strip.jpg', ico: '💃', skill: 'Ослепляющий пируэт', skillType: 'active', phrase: 'СМОТРИ СЮДА, КРАСАВЧИК!', affinity: 'tank', dar15: 'Танк', stats: { str: 7, agi: 19, spd: 16, end: 8, int: 5, spi: 5 }, mult: { str: 0.5, agi: 2.5, spd: 2.5, end: 1, int: 1, spi: 1 }, hint: 'Делает плавную растяжку и хищно прищуривается.' },
    vet:        { name: 'Ветеринар', sex: 'f', img: 'img/vetgirl.jpg', ico: '💉', skill: 'Успокаивающий укол', skillType: 'active', phrase: 'А ну-ка дай лапу!', affinity: 'sense', dar15: 'Сенс', stats: { str: 7, agi: 11, spd: 11, end: 10, int: 12, spi: 9 }, mult: { str: 0.5, agi: 1.5, spd: 1.5, end: 1.5, int: 2.5, spi: 1.5 }, hint: 'Прислушивается к рыку тварей Улья.' },
    kachok:     { name: 'Качок', sex: 'm', img: 'img/kachok.jpeg', ico: '💪', skill: 'Прямиком в ад', skillType: 'active', phrase: 'ПРЯМИКОМ В АД! ННАХХ!!!', affinity: 'ice_master', dar15: 'Мастер льда', stats: { str: 22, agi: 9, spd: 5, end: 18, int: 1, spi: 5 }, mult: { str: 3, agi: 1, spd: 0.5, end: 3, int: 0.2, spi: 1 }, hint: 'Сжимает кулаки и хрустит костяшками.' },
    infected:   { name: 'Особый заражённый', sex: 'm', img: 'img/infected.jpg', ico: '☣️', skill: 'Подчинение', skillType: 'active', phrase: 'КРРРРОВЬ И ПЛОТЬ!', affinity: 'vaishnavism', dar15: 'Дары Улья', stats: { str: 14, agi: 14, spd: 14, end: 14, int: 2, spi: 2 }, mult: { str: 2, agi: 2, spd: 2, end: 2, int: 0.5, spi: 1 }, hint: 'С глухим рыком чует живую плоть.' },
    kvaz:       { name: 'Кваз (мутант Улья)', sex: 'both', img: 'img/Kvazm.jpg', imgM: 'img/Kvazm.jpg', imgF: 'img/Kvazf.jpg', ico: '👹', skill: 'Рёв Кваза', skillType: 'active', phrase: 'РРРРААААГХ! РАЗОРВУ!', stats: { str: 26, agi: 22, spd: 20, end: 26, int: 12, spi: 14 }, mult: { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 1.5, spi: 1.5 }, hint: 'Тяжело дышит и сжимает мускулистые лапы.' },
    legend_m:   { name: '👑 Легендарный Воин Улья', sex: 'm', img: 'img/LM_battle.png', ico: '⚡', skill: 'Ужас Улья', skillType: 'active', phrase: 'Вот он — реальный ужас Улья!', stats: { str: 65, agi: 60, spd: 55, end: 65, int: 50, spi: 55 }, mult: { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 2.0, spi: 2.0 } },
    legend_f:   { name: '👑 Легендарная Воительница Улья', sex: 'f', img: 'img/LG_battle.png', ico: '🔥', skill: 'Ужас Улья', skillType: 'active', phrase: 'Вот он — реальный ужас Улья!', stats: { str: 58, agi: 68, spd: 62, end: 58, int: 55, spi: 60 }, mult: { str: 2.5, agi: 2.5, spd: 2.5, end: 2.5, int: 2.0, spi: 2.0 } },
    legend_kvaz_m: { name: '👑 Легендарный Кваз', sex: 'm', img: 'img/Legen_kvazM.jpg', ico: '👹', skill: 'Рёв Легендарного Кваза', skillType: 'active', phrase: 'ЭТО МОЙ ТРОФЕЙНЫЙ РАЗМЕРЧИК! РРРАААГХ!', stats: { str: 68, agi: 56, spd: 52, end: 68, int: 42, spi: 48 }, mult: { str: 2.8, agi: 2.2, spd: 2.2, end: 2.8, int: 1.5, spi: 1.5 } },
    legend_kvaz_f: { name: '👑 Легендарная Квазиха', sex: 'f', img: 'img/Legen_kvazF.jpg', ico: '🔥', skill: 'Коготь Матриарха Квазов', skillType: 'active', phrase: 'СМОТРИ, ЧТО Я НАШЛА НА ПРОШЛОМ РЕЙДЕ!', stats: { str: 62, agi: 64, spd: 60, end: 62, int: 48, spi: 52 }, mult: { str: 2.5, agi: 2.6, spd: 2.5, end: 2.5, int: 1.8, spi: 1.8 } },
    legend_z:   { name: '☣️ Легендарный Заражённый', sex: 'm', img: 'img/Legen_Z.jpg', ico: '🐉', skill: 'Взгляд Вершины Улья', skillType: 'active', phrase: 'Я И ЕСТЬ САМ УЛЕЙ!', stats: { str: 64, agi: 66, spd: 64, end: 64, int: 54, spi: 60 }, mult: { str: 2.6, agi: 2.6, spd: 2.6, end: 2.6, int: 2.2, spi: 2.4 } }
  });
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №5 (ЧАСТЬ 5А-2а): УНИКАЛЬНЫЕ НАВЫКИ АРХЕТИПОВ 1-7 (АВТОНОМНО)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.ARCH_SKILLS = Object.assign(STIKS.ARCH_SKILLS || {}, {
    surgeon(ctx) {
      const trg = ctx.alive.at(0); if (!trg) return;
      const dmg = Math.max(8, Math.round(ctx.flatAtk * 3.0));
      ctx.dealDamage(trg, dmg, `🔪 РАЗРЕЗ -${dmg}`);
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      const ch = diff <= 0 ? 1.0 : Math.max(0, 1.0 - diff * 0.25);
      if (!trg.dead && Math.random() < ch) {
        trg.dmg = Math.max(1, Math.round((trg.dmg || 4) * 0.10));
        trg.debuff = 99;
        ctx.popEnemy(trg, '🩸 -90% МЕТК./УРОН');
        ctx.log(`🔪 <b>[Точный разрез]</b>: -${dmg} по <b>${trg.name}</b>! Сухожилия перерезаны (-90% меткости и урона)!`);
      } else ctx.log(`🔪 <b>[Точный разрез]</b>: 300% удар (-${dmg}) по <b>${trg.name}</b>!`);
    },
    asiat(ctx) {
      const curses = Array.of('Чжао-мао-пинь!', 'Тай-хуа-чунь!', 'Лао-вай-бань!', 'Сяо-лун-бао-на!', 'Фу-юань-шань!');
      ctx.alive.forEach((en, i) => {
        en.dist = (en.dist || 0) + 2;
        const dmg = Math.max(2, Math.round(ctx.flatAtk * 0.50));
        ctx.dealDamage(en, dmg, `🥋 ${curses.at(i % curses.length)} -${dmg}`);
      });
      ctx.log(`🥋 <b>[Акробатический уход]</b>: отскок (+2 дист.) и залп предметами (50%) по всем врагам!`);
    },
    schoolgirl(ctx) {
      ctx.alive.forEach(en => {
        if ((en.rank || 0) <= (ctx.p.rank || 0)) { en.stun = Math.max(en.stun || 0, 2); ctx.popEnemy(en, '📢 СТАН (2р)'); }
        else { en.debuff = Math.max(en.debuff || 0, 2); ctx.popEnemy(en, '📢 КОНТУЗИЯ (-50%)'); }
      });
      ctx.log('📢 <b>[Крик ультразвука]</b>: «АААААА! НЕ ПОДХОДИ!» — враги оглушены или контужены!');
    },
    nanny(ctx) {
      const trg = ctx.strongest; if (!trg) return;
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      const ch = diff <= 1 ? 1.0 : Math.max(0, 1.0 - (diff - 1) * 0.25);
      if (Math.random() < ch) { trg.stun = Math.max(trg.stun || 0, 2); ctx.popEnemy(trg, '☝️ В УГЛУ (2р)'); ctx.log(`☝️ <b>[Строгий выговор]</b>: <b>${trg.name}</b> отправлен в угол на 2 хода!`); }
      else { ctx.popEnemy(trg, '😒 Не послушался'); ctx.log(`☝️ <b>[Строгий выговор]</b>: <b>${trg.name}</b> не послушался!`); }
    },
    gigolo(ctx) {
      const trg = ctx.alive.at(0); if (!trg) return;
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      const ch = diff <= 1 ? 1.0 : Math.max(0, 1.0 - (diff - 1) * 0.25);
      if (Math.random() < ch) {
        for (let k = 0; k < 2; k++) {
          const other = ctx.alive.find(e => !e.dead && e.id !== trg.id) || trg;
          const hit = Math.max(3, Math.round(trg.dmg || 8));
          ctx.dealDamage(other, hit, `🌹 Удар по своим -${hit}`);
        }
        ctx.log(`🌹 <b>[Обезоруживающий шарм]</b>: <b>${trg.name}</b> дважды атаковал своих!`);
      } else { trg.debuff = Math.max(trg.debuff || 0, 2); ctx.popEnemy(trg, '🌹 ДЕБАФ -30%'); ctx.log(`🌹 <b>[Обезоруживающий шарм]</b>: <b>${trg.name}</b> получил дебаф!`); }
    },
    tatan(ctx) {
      const trg = ctx.alive.at(0); if (!trg) return;
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      if (diff <= 0) {
        ctx.dealDamage(trg, Math.max(trg.hp || 10, 9999999), '🫰 ПОЩЁЧИНА НАПОВАЛ!');
        ctx.log(`🫰 <b>[По щелчку в три пятнадцать]</b>: пощёчина убила <b>${trg.name}</b> наповал!`);
      } else {
        const cut = diff === 1 ? 0.75 : (diff === 2 ? 0.50 : 0.25);
        const dmg = Math.max(5, Math.round((trg.maxHp || trg.hp || 20) * cut));
        ctx.dealDamage(trg, dmg, `🫰 -${Math.round(cut * 100)}% ОЗ (-${dmg})`);
        ctx.log(`🫰 <b>[По щелчку в три пятнадцать]</b>: снесено <b>${Math.round(cut * 100)}% ОЗ (-${dmg})</b>!`);
      }
    },
    prof(ctx) {
      ctx.alive.forEach(en => {
        const diff = (en.rank || 0) - (ctx.p.rank || 0);
        if (diff <= 0) { en.stun = Math.max(en.stun || 0, 2); ctx.popEnemy(en, '🪄 ПОЛНАЯ СЛЕПОТА (2р)'); }
        else if (Math.random() < Math.max(0, 1.0 - diff * 0.25)) { en.debuff = Math.max(en.debuff || 0, 2); ctx.popEnemy(en, '🪄 ДЕБАФ МЕТКОСТИ'); }
      });
      ctx.log('🪄 <b>[Магнификус мэджик]</b>: «looks like magnificus magic!» — враги ослеплены!');
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №5 (ЧАСТЬ 5А-2б): НАВЫКИ АРХЕТИПОВ 8-20 И АВТОНОМНЫЙ РОУТЕР UI.actSkill
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  Object.assign(STIKS.ARCH_SKILLS, {
    psih(ctx) {
      const trg = ctx.strongest; if (!trg) return;
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      const ch = diff <= 1 ? 1.0 : Math.max(0, 1.0 - (diff - 1) * 0.25);
      if (Math.random() < ch) { trg.dead = true; ctx.popEnemy(trg, '🏃 СБЕЖАЛ В УЖАСЕ!'); ctx.log(`🧠 <b>[Холодный анализ]</b>: <b>${trg.name}</b> сбежал с поля боя!`); }
      else { trg.stun = Math.max(trg.stun || 0, 2); ctx.popEnemy(trg, '😱 ШОК: СТАН (2р)'); ctx.log(`🧠 <b>[Холодный анализ]</b>: <b>${trg.name}</b> впал в шок на 2 хода!`); }
    },
    strip(ctx) {
      ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 1;
      ctx.p.buff = Math.max(ctx.p.buff || 1, 1.40);
      ctx.alive.forEach(en => { en.debuff = Math.max(en.debuff || 0, 2); });
      ctx.popPlayer('💃 Пируэт (+1 укл. / ×1.4)');
      ctx.log('💃 <b>[Ослепляющий пируэт]</b>: +1 уклонение и усиление атаки!');
    },
    vet(ctx) {
      ctx.alive.forEach(en => {
        const diff = (en.rank || 0) - (ctx.p.rank || 0);
        const turns = Math.max(0, 2 - (diff - 1));
        if (turns > 0) { en.stun = Math.max(en.stun || 0, turns); ctx.popEnemy(en, `💉 ДАЙ ЛАПУ! (${turns}р)`); }
      });
      ctx.log('💉 <b>[Успокаивающий укол]</b>: «А ну-ка дай лапу!»');
    },
    kachok(ctx) {
      const trg = ctx.strongest; if (!trg) return;
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      const ch = Math.max(0, Math.min(1.0, 0.50 - (diff - 1) * 0.25));
      if (!trg.isHuman && Math.random() < ch) {
        ctx.dealDamage(trg, Math.max(trg.hp || 10, 9999999), '💪 ПРЯМИКОМ В АД! 💀');
        ctx.log(`💪 <b>[Прямиком в ад]</b> (${Math.round(ch * 100)}%): <b>${trg.name}</b> уничтожен с одного удара!`);
      } else {
        const dmg = Math.max(6, Math.round(ctx.flatAtk * (trg.isHuman ? 3.0 : 1.5)));
        ctx.dealDamage(trg, dmg, `💪 В АД -${dmg}`);
        ctx.log(`💪 <b>[Прямиком в ад]</b>: сокрушительный удар -${dmg}!`);
      }
    },
    infected(ctx) {
      const trg = ctx.alive.at(0); if (!trg) return;
      if (trg.isHuman) {
        const dmg = Math.max(8, Math.round(ctx.flatAtk * 2.0));
        ctx.dealDamage(trg, dmg, `☣️ РАЗРЫВ -${dmg}`);
        ctx.log(`☣️ <b>[Ярость Улья]</b>: 200% урона (-${dmg})!`);
        return;
      }
      const diff = (trg.rank || 0) - (ctx.p.rank || 0);
      const ch = Math.max(0.05, Math.min(0.95, 0.50 - diff * 0.25));
      if (Math.random() < ch) { trg.stun = Math.max(trg.stun || 0, 99); ctx.popEnemy(trg, '☣️ ПОДЧИНЁН В СТАЮ!'); ctx.log(`☣️ <b>[Подчинение]</b>: <b>${trg.name}</b> подчинён!`); }
      else { ctx.popEnemy(trg, '😒 Сопротивление'); ctx.log(`☣️ <b>[Подчинение]</b>: <b>${trg.name}</b> не подчинился.`); }
    },
    kvaz(ctx) {
      ctx.alive.forEach(en => {
        if ((en.rank || 0) < (ctx.p.rank || 0)) { en.stun = Math.max(en.stun || 0, 2); ctx.popEnemy(en, '👹 УЖАС (2р)'); }
        else { en.debuff = Math.max(en.debuff || 0, 2); ctx.popEnemy(en, '⬇️ -30%'); }
      });
      ctx.log(`👹 <b>[${ctx.p.skill}]</b>: подавляющий рёв парализовал врагов!`);
    }
  });
  STIKS.ARCH_SKILLS.stab_nickolay = function(ctx) {
    const trg = ctx.alive.at(0); if (!trg) return;
    const dmg = Math.max(10, Math.round(((ctx.p.stats.str || 18) * 1.6 + (ctx.p.stats.end || 16) * 1.4) * (ctx.p.buff || 1)));
    ctx.dealDamage(trg, dmg, `🔨 АРГУМЕНТ -${dmg}`);
    const stunTurns = (trg.rank || 0) <= (ctx.p.rank || 0) ? 2 : 1;
    if (!trg.dead) {
      trg.stun = Math.max(trg.stun || 0, stunTurns);
      ctx.popEnemy(trg, `💫 СТАН (${stunTurns}р)`);
    }
    ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 2;
    if (ctx.st && Array.isArray(ctx.st.allies)) {
      ctx.st.allies.forEach(a => { if (a && a.hp > 0 && a !== ctx.p) a.shieldHits = (a.shieldHits || 0) + 1; });
    }
    ctx.popPlayer('🔨 Бастион (+2 уд.)');
    ctx.log(`🔨 <b>[Чугунный аргумент]</b>: удар -${dmg} по <b>${trg.name}</b>, оглушение на <b>${stunTurns} р.</b> (без ограничений!) и прикрытие отряда!`);
  };

  STIKS.ARCH_SKILLS.stab_nataly = function(ctx) {
    const top = ctx.strongest;
    if (top) {
      const diff = (top.rank || 0) - (ctx.p.rank || 0);
      if (diff <= 1) {
        top.charmedAlly = true;
        ctx.popEnemy(top, '👁️ УСМИРЁН (БЬЁТ СВОИХ!)');
        ctx.log(`👁️ <b>[Взгляд Хозяйки Стаба]</b>: <b>${top.name}</b> усмирён взглядом и перешёл на сторону отряда!`);
      } else {
        top.stun = Math.max(top.stun || 0, 2);
        top.debuff = Math.max(top.debuff || 0, 2);
        ctx.popEnemy(top, '👁️ СТУПОР (2р + -25%)');
        ctx.log(`👁️ <b>[Взгляд Хозяйки Стаба]</b>: босс <b>${top.name}</b> застыл в ступоре на 2 раунда!`);
      }
    }
    const list = (ctx.st && Array.isArray(ctx.st.allies) && ctx.st.allies.length) ? ctx.st.allies : Array.of(ctx.p);
    list.forEach(a => {
      if (a && a.hp > 0) a.mana = Math.min(a.maxMana, a.mana + Math.max(6, Math.round(a.maxMana * 0.30)));
    });
    ctx.popPlayer('👁️ +30% маны отряду');
  };

  STIKS.ARCH_SKILLS.stab_mary = function(ctx) {
    const baseHit = Math.max(5, Math.round(((ctx.p.stats.agi || 18) * 0.65 + (ctx.p.stats.spd || 18) * 0.65) * (ctx.p.buff || 1)));
    for (let k = 0; k < 5; k++) {
      const cur = ctx.alive.filter(e => !e.dead);
      if (!cur.length) break;
      const t = cur.at(k % cur.length);
      ctx.dealDamage(t, baseHit, `⚡ -${baseHit}`);
      if (!t.dead) t.stun = Math.max(t.stun || 0, 1);
    }
    ctx.popPlayer('⚡ 5 ударов!');
    ctx.log(`⚡ <b>[Раньше, чем моргнёшь]</b>: Мэри провела 5 молниеносных атак по ${baseHit} урона и ослепила цели (стан 1 р.)!`);
  };

  STIKS.ARCH_SKILLS.legend_m = STIKS.ARCH_SKILLS.legend_f = STIKS.ARCH_SKILLS.legend_kvaz_m = STIKS.ARCH_SKILLS.legend_kvaz_f = STIKS.ARCH_SKILLS.legend_z = STIKS.ARCH_SKILLS.kvaz;

  if (UI && CORE) {
    UI.actSkill = function() {
      const st = CORE.state, p = st && st.player;
      if (!st || !p || st.busy || st.finished || p.skillUsed) return;
      const archKey = p.arch || p.archKey || 'kachok';
      p.arch = p.archKey = archKey;

      if (archKey === 'alkash' || archKey === 'cashier') {
        this.log(`⚡ Навык <b>[${p.skill}]</b> — автоматический триггер (1 раз за бой при ударе врага)!`);
        return;
      }
      const alive = (st.enemies || []).filter(e => !e.dead);
      if (!alive.length) return;

      p.skillUsed = true;
      if (p.heroRef) {
        p.heroRef._skillSuccessUsed = p.heroRef.skillUnlocked = p.heroRef.skillRevealed = true;
        STIKS.syncHeroProfile(p.heroRef);
      }
      CORE.grantCombatXp('spi', 1);
      if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('shout');
      STIKS.speakPhrase(p.heroRef, p.phrase);
      this.showSkillBanner(p.ico, p.skill, p.phrase);

      const strongest = alive.slice().sort((a, b) => (b.rank - a.rank) || (b.hp - a.hp)).at(0);
      const flatAtk = ((p.stats.str || 10) * 0.7 + (p.stats.agi || 10) * 0.5 + (p.stats.int || 10) * 0.4 + (p.stats.spi || 10) * 0.4) * (p.buff || 1);
      const fn = STIKS.ARCH_SKILLS[archKey] || STIKS.ARCH_SKILLS.kvaz;

      fn({
        p, st, alive, strongest, flatAtk,
        popPlayer: (t) => this.popBack('u-player', true, t, true),
        popEnemy: (e, t) => {
          if (STIKS.hasCharmImmunity && STIKS.hasCharmImmunity(e, p) && (archKey === 'gigolo' || archKey === 'tatan')) return;
          this.popBack('u-' + e.id, false, t, true);
        },
        dealDamage: (en, raw, txt) => {
          if (STIKS.hasCharmImmunity && STIKS.hasCharmImmunity(en, p) && (archKey === 'gigolo' || archKey === 'tatan')) {
            this.log(`🛡️ <b>${en.name}</b> обладает взаимным иммунитетом к чарам!`);
            return;
          }
          const d = Math.max(1, Math.round(raw));
          en.hp = Math.max(0, en.hp - d);
          if (en.hp <= 0) en.dead = true;
          if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), true);
        },
        log: this.log.bind(this)
      });

      this.renderBattle ? this.renderBattle() : this.renderStage();
      this.checkBattleEnd();
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №5 (БЛОК 5Б-1): АВТОНОМНЫЕ ДАРЫ 1-6 ВНУТРИ STIKS_ENGINE.JS
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.darScale = function(lvl, v1, v30, cap) {
    const maxL = cap || 30;
    const c = Math.max(1, Math.min(maxL, Number(lvl) || 1));
    if (c === 1) return v1;
    return Number((v1 + (v30 - v1) * ((c - 1) / Math.max(1, maxL - 1))).toFixed(2));
  };

  STIKS.DAR_HANDLERS = {
    // 1. КАМЕННАЯ КОЖА
    stone_skin(ctx) {
      if (ctx.branchId === 'b1') {
        const hits = Math.round(STIKS.darScale(ctx.lvl, 1, 7));
        ctx.p.shieldHits = (ctx.p.shieldHits || 0) + hits;
        ctx.popPlayer(`🛡 Неуязвимость (${hits} уд.)`);
        ctx.log(`🛡 <b>[Временная неуязвимость]</b>: панцирь поглотит <b>${hits}</b> ударов!`);
      } else if (ctx.branchId === 'b2') {
        ctx.p.squadShield = { fixedManaPerHit: ctx.cost, active: true };
        ctx.popPlayer(`🔰 Отрядный щит (${ctx.cost}м/уд)`);
        ctx.log(`🔰 <b>[Отрядный щит]</b>: защита активна (фикс. ${ctx.cost} маны за удар)!`);
      } else if (ctx.branchId === 'b3') {
        const mult = STIKS.darScale(ctx.lvl, 2.0, 3.5);
        ctx.p.thornsWall = { mult, hitsLeft: 3 };
        ctx.popPlayer(`🌵 Шипы (${Math.round(mult * 100)}%)`);
        ctx.log(`🌵 <b>[Колючая стена]</b>: входящий урон 10%, возврат <b>${Math.round(mult * 100)}%</b> (3 удара)!`);
      }
    },

    // 2. ЗНАХАРЬ (в бою: Поддержка и Любимчик)
    healer(ctx) {
      if (ctx.branchId === 'b2') {
        const pct = STIKS.darScale(ctx.lvl, 0.10, 0.50);
        const wasOn = Boolean(ctx.p.supportAura && ctx.p.supportAura.active);
        ctx.p.supportAura = { active: !wasOn, pct, tickMana: ctx.cost };
        ctx.popPlayer(wasOn ? '🌿 Аура выкл.' : `💚 Аура ±${Math.round(pct * 100)}%`);
        ctx.log(wasOn ? '🌿 <b>[Ветка поддержки]</b> отключена.' : `🌿 <b>[Ветка поддержки]</b>: урон/защита ±${Math.round(pct * 100)}% (${ctx.cost} маны/р)!`);
      } else if (ctx.branchId === 'b3') {
        const trg = ctx.alive.at(0); if (!trg) return;
        const plusR = Math.round(STIKS.darScale(ctx.lvl, 1, 3));
        const calmR = Math.round(STIKS.darScale(ctx.lvl, 2, 6));
        if (trg.rank <= (ctx.p.rank || 0) + plusR) {
          trg.stun = Math.max(trg.stun || 0, calmR);
          ctx.popEnemy(trg, `🐾 Укрощён (${calmR}р)`);
          ctx.log(`🐾 <b>[Ветка любимчика]</b>: <b>${trg.name}</b> укрощён на ${calmR} р.!`);
        } else {
          trg.debuff = Math.max(trg.debuff || 0, 2);
          ctx.popEnemy(trg, '⬇️ -25%');
          ctx.log(`🐾 <b>[Ветка любимчика]</b>: <b>${trg.name}</b> ослаблен (-25%)!`);
        }
      } else {
        const pct = STIKS.darScale(ctx.lvl, 0.25, 1.0);
        const heal = Math.max(5, Math.round(ctx.p.maxHp * pct));
        ctx.p.hp = Math.min(ctx.p.maxHp, ctx.p.hp + heal);
        if (ctx.p.heroRef) ctx.p.heroRef.hp = ctx.p.hp;
        ctx.popPlayer(`💚 +${heal} ОЗ`);
        ctx.log(`🌿 <b>[Знахарь]</b>: восстановлено <b>+${heal} ОЗ</b>!`);
      }
    },

    // 3. КЛОКСТОПЕР (кап 20 ур.: 4..15 ударов или Ножи-ракеты)
    async clockstopper(ctx) {
      if (ctx.branchId === 'b1') {
        const cnt = Math.round(STIKS.darScale(ctx.lvl, 2, 8, 20));
        const mult = STIKS.darScale(ctx.lvl, 1.5, 3.5, 20);
        const dmg = Math.max(4, Math.round(((ctx.p.stats.agi || 10) * 0.45 + (ctx.p.stats.str || 10) * 0.25) * mult * ctx.intMult));
        for (let i = 0; i < cnt; i++) {
          const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
          ctx.dealDamage(cur.at(i % cur.length), dmg, `🚀 -${dmg}`);
          if (ctx.wait) await ctx.wait(85);
        }
        ctx.log(`🚀 <b>[Ножи-ракеты]</b>: ${cnt} ножей по ${dmg} урона!`);
        return;
      }
      const hits = Math.round(STIKS.darScale(ctx.lvl, 4, 15, 20));
      const w = ctx.p.weap || { dmg: 6, isGun: false };
      const statAdd = Math.round(w.isGun ? (ctx.p.stats.agi || 10) * 0.25 : (ctx.p.stats.str || 10) * 0.35);
      const perHit = Math.max(3, Math.round((w.dmg + statAdd) * (ctx.p.buff || 1)));
      for (let i = 0; i < hits; i++) {
        const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
        ctx.dealDamage(cur.at(0), perHit, i % 2 === 0 ? `⚡ -${perHit}` : null);
        if (ctx.wait) await ctx.wait(65);
      }
      ctx.log(`⏳ <b>[Клокстопер]</b>: <b>${hits} безответных ударов</b> по ${perHit} урона!`);
    },

    // 4. СКРЫТ (Призрак в бою: 90% уклонения)
    stealth(ctx) {
      const wasOn = Boolean(ctx.p.ghostMode && ctx.p.ghostMode.active);
      ctx.p.ghostMode = { active: !wasOn, tickMana: ctx.cost };
      ctx.popPlayer(wasOn ? '👻 Призрак выкл.' : `👻 Призрак (${ctx.cost}м/р)`);
      ctx.log(wasOn ? '👻 <b>[Призрак]</b> отключён.' : `👻 <b>[Призрак]</b>: 90% уклонения от атак (${ctx.cost} маны/р)!`);
    },

    // 5. МАСТЕР ОГНЯ (залпы 300-500% или Огненный щит)
    fire_master(ctx) {
      if (ctx.branchId === 'b1') {
        const retMult = STIKS.darScale(ctx.lvl, 1.5, 2.5);
        const wasOn = Boolean(ctx.p.fireShield && ctx.p.fireShield.active);
        ctx.p.fireShield = { active: !wasOn, retMult, tickMana: ctx.cost };
        ctx.popPlayer(wasOn ? '🔥 Щит выкл.' : `🔥 Огн. щит (${Math.round(retMult * 100)}%)`);
        ctx.log(wasOn ? '🔥 <b>[Огненный щит]</b> отключён.' : `🔥 <b>[Огненный щит]</b>: -50% урона, ответный ожог ${Math.round(retMult * 100)}%!`);
        return;
      }
      const maxTrg = Math.round(STIKS.darScale(ctx.lvl, 1, 6));
      const mult = STIKS.darScale(ctx.lvl, 3.0, 5.0);
      const dmg = Math.max(8, Math.round((12 + (ctx.p.stats.int || 10) * 0.6 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult));
      ctx.alive.slice(0, maxTrg).forEach(en => ctx.dealDamage(en, dmg, `🔥 -${dmg}`));
      ctx.log(`🔥 <b>[Мастер огня]</b> (${Math.round(mult * 100)}%): огненный залп по ${dmg} урона!`);
    },

    // 6. СОНИК (стан 2-3р без ваншотов или урон/контузия)
    sonic(ctx) {
      const dMult = STIKS.darScale(ctx.lvl, 1.5, 3.0);
      const missPct = STIKS.darScale(ctx.lvl, 0.70, 0.90);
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
// ============================================================================
// ПАТЧ №5 (БЛОК 5Б-2): АВТОНОМНЫЕ ДАРЫ 7-12 ВНУТРИ STIKS_ENGINE.JS
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function runCharmGift(ctx, isGigolo) {
    if (STIKS.hasCharmImmunity && ctx.alive.every(e => STIKS.hasCharmImmunity(e, ctx.p))) {
      ctx.log('🛡️ Цели обладают взаимным иммунитетом к чарам Нимфы/Жиголо!');
      return;
    }
    const isCap = ctx.lvl >= 30;
    const virtRank = (ctx.p.rank || 0) + (isCap ? 1 : 0);
    const capBonus = isCap ? 0.05 : 0;

    if (ctx.branchId === 'b1') {
      let turned = 0;
      ctx.alive.forEach((en, idx) => {
        if (STIKS.hasCharmImmunity && STIKS.hasCharmImmunity(en, ctx.p)) return;
        if (en.charmedAlly || idx % 2 === 1) return;
        const ch = Math.max(0.05, Math.min(0.98, 0.75 - ((en.rank || 0) - virtRank) * 0.25 + capBonus));
        if (Math.random() < ch) {
          en.charmedAlly = true;
          turned++;
          ctx.popEnemy(en, isGigolo ? '🌹 СОБЛАЗНЁН (БЬЁТ СВОИХ!)' : '💋 ПОДЧИНЁН (БЬЁТ СВОИХ!)');
        } else ctx.popEnemy(en, '🛡️ УСТОЯЛ');
      });
      ctx.log(`${isGigolo ? '🌹' : '💋'} <b>[${ctx.title}]</b>: перевербовано целей: <b>${turned}</b>!`);
      return;
    }

    const missPct = STIKS.darScale(ctx.lvl, 0.50, 0.75);
    const dur = ctx.lvl >= 15 ? 3 : 2;
    const half = Math.max(1, Math.ceil(ctx.alive.length / 2));
    ctx.alive.forEach((en, idx) => {
      if (STIKS.hasCharmImmunity && STIKS.hasCharmImmunity(en, ctx.p)) return;
      if (idx < half) {
        en.stun = Math.max(en.stun || 0, 2);
        ctx.popEnemy(en, '💫 СТАН (2р)');
      } else {
        en.concussion = { rounds: dur, missChance: missPct };
        en.debuff = Math.max(en.debuff || 0, dur);
        ctx.popEnemy(en, `👁️ -${Math.round(missPct * 100)}% метк.`);
      }
    });
    ctx.log(`${isGigolo ? '😏' : '😍'} <b>[${ctx.title}]</b>: враги ошеломлены!`);
  }

  Object.assign(STIKS.DAR_HANDLERS, {
    // 7. МЕНТАЛИСТ
    mentalist(ctx) {
      if (ctx.branchId === 'b2') {
        const wasOn = Boolean(ctx.p.jammerAura && ctx.p.jammerAura.active);
        ctx.p.jammerAura = { active: !wasOn, tickMana: ctx.cost };
        ctx.alive.forEach(e => { e.debuff = Math.max(e.debuff || 0, 2); });
        ctx.popPlayer(wasOn ? '📵 Глушилка выкл.' : '📵 Глушилка ВКЛ');
        ctx.log(wasOn ? '📵 <b>[Активная глушилка]</b> выключена.' : '📵 <b>[Активная глушилка]</b> подавляет врагов!');
        return;
      }
      if (ctx.branchId === 'b3') {
        const trg = ctx.alive.at(0); if (!trg) return;
        const diff = (trg.rank || 0) - (ctx.p.rank || 0);
        const ch = diff < 0 ? 1.0 : (diff === 0 ? 0.50 : (diff === 1 ? 0.25 : 0));
        if (Math.random() >= ch) {
          ctx.popEnemy(trg, '😒 Устоял');
          ctx.log(`👻 <b>[Бу!]</b>: <b>${trg.name}</b> не поддался!`);
        } else if (Math.random() < 0.50) {
          trg.dead = true;
          ctx.popEnemy(trg, '🏃 В УЖАСЕ СБЕЖАЛ!');
          ctx.log(`😱 <b>[Бу!]</b>: <b>${trg.name}</b> сбежал с поля боя!`);
        } else {
          trg.charmedAlly = true;
          ctx.popEnemy(trg, '🧠 ПОДЧИНЁН (БЬЁТ СВОИХ!)');
          ctx.log(`🧠 <b>[Бу!]</b>: <b>${trg.name}</b> теперь атакует своих!`);
        }
        return;
      }
      if (ctx.p._mentCd > 0) {
        ctx.p.mana += ctx.cost;
        if (ctx.item) ctx.item.usedRound = false;
        ctx.log(`⏳ <b>[Менталист]</b> на перезарядке (осталось ${ctx.p._mentCd} р.)!`);
        return;
      }
      const trg = ctx.alive.at(0); if (!trg) return;
      ctx.p._mentCd = 3;
      const dur = Math.min(3, 1 + Math.floor((ctx.lvl - 1) / 14));
      trg.stun = Math.max(trg.stun || 0, dur);
      ctx.p.buff = Math.max(ctx.p.buff || 1, 1.35);
      ctx.popEnemy(trg, `🌀 ПОДАВЛЕН (${dur}р)`);
      ctx.log(`🌀 <b>[Менталист]</b>: воля <b>${trg.name}</b> подавлена на ${dur} р.!`);
    },

    // 8–9. НИМФА И ЖИГОЛО
    nymph(ctx) { runCharmGift(ctx, false); },
    gigolo_gift(ctx) { runCharmGift(ctx, true); },

    // 10. ИЛЛЮЗИОНИСТ (36 карт без винтовки, Распили меня, Жонглёр)
    async illusionist(ctx) {
      if (ctx.branchId === 'b2') {
        const healPct = STIKS.darScale(ctx.lvl, 0.10, 0.25);
        const turns = ctx.lvl >= 20 ? 2 : 1;
        ctx.p.sawBox = { rounds: turns, healPct };
        ctx.popPlayer(`🪚 Ящик (${turns}р)`);
        ctx.log(`🪚 <b>[Распили меня полностью]</b>: удар врага вылечит ${Math.round(healPct * 100)}% ОЗ!`);
        return;
      }
      if (ctx.branchId === 'b3') {
        const turns = ctx.lvl >= 20 ? 2 : 1;
        ctx.p.jugglerTrap = { rounds: turns };
        ctx.popPlayer(`🤹 Жонглёр (${turns}р)`);
        ctx.log(`🤹 <b>[Жонглёр]</b>: отражение 100% урона в случайного врага (${turns} р.)!`);
        return;
      }
      const minP = STIKS.darScale(ctx.lvl, 0.005, 0.015);
      const maxP = STIKS.darScale(ctx.lvl, 0.050, 0.150);
      const flatPool = ((ctx.p.stats.int || 10) * 1.5 + (ctx.p.stats.spi || 10) * 1.5) * ctx.intMult;
      const suits = Array.of('♠️', '♥️', '♦️', '♣️');
      let totalDmg = 0;
      for (let i = 0; i < 36; i++) {
        const cur = ctx.enemies.filter(e => !e.dead); if (!cur.length) break;
        const en = cur.at(Math.floor(Math.random() * cur.length));
        const dmg = Math.max(1, Math.round(flatPool * (minP + Math.random() * (maxP - minP))));
        totalDmg += dmg;
        if (global.BSIM_AUDIO && i % 3 === 0) global.BSIM_AUDIO.playSfx('card');
        ctx.dealDamage(en, dmg, i % 4 === 0 ? `${suits.at(i % 4)} -${dmg}` : null);
        if (i % 3 === 0 && ctx.wait) await ctx.wait(28);
      }
      ctx.log(`🃏 <b>[Иллюзионист: 36 карт]</b>: суммарно <b>-${totalDmg}</b> урона!`);
    },

    // 11. ТАНК
    tank(ctx) {
      ctx.p.shieldHits = (ctx.p.shieldHits || 0) + 1;
      ctx.popPlayer('🛡 Окопался (+1 уд.)');
      ctx.log('🚜 <b>[Танк]</b>: боец занял глухую оборону!');
    },

    // 12. СЕНС (Знание сути без урона / Куклы-приманки)
    sense(ctx) {
      if (ctx.branchId === 'b3') {
        const cnt = Math.round(STIKS.darScale(ctx.lvl, 1, 3));
        const rnds = Math.round(STIKS.darScale(ctx.lvl, 1, 5));
        ctx.p.decoys = { count: cnt, rounds: rnds };
        ctx.popPlayer(`🎎 Куклы: ${cnt} шт. (${rnds}р)`);
        ctx.log(`🎎 <b>[Знаток восприятия]</b>: выставлено ${cnt} кукол-приманок на ${rnds} р.!`);
        return;
      }
      const mult = STIKS.darScale(ctx.lvl, 1.50, 3.00);
      const dur = ctx.lvl >= 15 ? 2 : 1;
      ctx.p.buff = Math.max(ctx.p.buff || 1, mult);
      ctx.popPlayer(`🎯 Суть (×${mult})`);
      ctx.log(`📡 <b>[Знание сути]</b>: уязвимость вскрыта — урон <b>×${mult}</b> на ${dur} р.!`);
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №5 (БЛОК 5Б-3а): ДАРЫ 13-16 И АВТОНОМНЫЙ РОУТЕР UI.actLearned
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  Object.assign(STIKS.DAR_HANDLERS, {
    ice_master(ctx) {
      if (ctx.branchId === 'b1') {
        const retMult = STIKS.darScale(ctx.lvl, 1.2, 2.2);
        const wasOn = Boolean(ctx.p.iceShell && ctx.p.iceShell.active);
        ctx.p.iceShell = { active: !wasOn, retMult, tickMana: ctx.cost };
        ctx.popPlayer(wasOn ? '❄️ Панцирь выкл.' : `❄️ Панцирь (${Math.round(retMult * 100)}%)`);
        ctx.log(wasOn ? '❄️ <b>[Ледяной панцирь]</b> отключён.' : `❄️ <b>[Ледяной панцирь]</b>: -50% урона, ответный холод ${Math.round(retMult * 100)}%!`);
        return;
      }
      const maxTrg = Math.round(STIKS.darScale(ctx.lvl, 1, 6));
      const mult = STIKS.darScale(ctx.lvl, 2.2, 4.0);
      const frostCut = STIKS.darScale(ctx.lvl, 0.25, 0.50);
      const freezeCh = STIKS.darScale(ctx.lvl, 0.30, 0.60);
      const dmg = Math.max(8, Math.round((11 + (ctx.p.stats.int || 10) * 0.55 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult));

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
        const baseCh = STIKS.darScale(ctx.lvl, 0.50, 1.0);
        const ch = Math.max(0.05, Math.min(0.98, baseCh - ((trg.rank || 0) - (ctx.p.rank || 0)) * 0.25));
        if (Math.random() < ch) {
          trg.charmedAlly = true;
          ctx.popEnemy(trg, '🕉️ ХАРЕ КРИШНА!');
          ctx.log(`🕉️ <b>[Харе Кришна, чувак!]</b>: <b>${trg.name}</b> просветлел и бьёт врагов!`);
        } else {
          ctx.popEnemy(trg, '😒 Не уверовал');
          ctx.log(`🕉️ <b>[Харе Кришна, чувак!]</b>: <b>${trg.name}</b> не поддался.`);
        }
        return;
      }
      if (ctx.branchId === 'b2') {
        const ch = STIKS.darScale(ctx.lvl, 0.50, 0.90);
        if (Math.random() < ch) {
          const pool = Array.of('fire_master', 'ice_master', 'sonic', 'illusionist');
          const pick = pool.at(Math.floor(Math.random() * pool.length));
          ctx.log(`✨ <b>[Человеческая суть]</b>: пробуждён Дар «<b>${(STIKS.DARS[pick] && STIKS.DARS[pick].name) || pick}</b>»!`);
          await STIKS.DAR_HANDLERS[pick](Object.assign({}, ctx, { branchId: '', intMult: ctx.intMult * ch }));
        } else {
          const fury = STIKS.darScale(ctx.lvl, 1.10, 1.40);
          ctx.p.buff = Math.max(ctx.p.buff || 1, fury);
          ctx.popPlayer(`🐺 Звериная ярость (×${fury})`);
          ctx.log(`🐺 <b>[Звериная ярость]</b>: урон вырос до <b>×${fury}</b>!`);
        }
        return;
      }
      const res = STIKS.darScale(ctx.lvl, 0.40, 0.80);
      const wasOn = Boolean(ctx.p.foresightAura && ctx.p.foresightAura.active);
      ctx.p.foresightAura = { active: !wasOn, res, tickMana: ctx.cost };
      ctx.popPlayer(wasOn ? '🕉️ Аура выкл.' : `🕉️ Анти-контроль ${Math.round(res * 100)}%`);
      ctx.log(wasOn ? '🕉️ <b>[Предусмотрительность]</b> отключена.' : `🕉️ <b>[Нечеловеческая предусмотрительность]</b>: устойчивость ${Math.round(res * 100)}%!`);
    },

    gigantism(ctx) {
      if (ctx.branchId === 'b3') {
        const pct = STIKS.darScale(ctx.lvl, 0.05, 0.25);
        const turns = Math.round(STIKS.darScale(ctx.lvl, 2, 6));
        ctx.p.giantRegen = { pct, rounds: turns };
        ctx.popPlayer(`🧬 Реген ${Math.round(pct * 100)}%/р (${turns}р)`);
        ctx.log(`🦍 <b>[Чудовищная регенерация]</b>: +${Math.round(pct * 100)}% ОЗ/раунд на ${turns} р.!`);
        return;
      }
      const trg = ctx.alive.at(0); if (!trg) return;
      const mult = STIKS.darScale(ctx.lvl, 1.5, 3.0);
      const flatBase = ((ctx.p.stats.str || 14) + (ctx.p.stats.end || 14) * 0.5) * (ctx.p.buff || 1);
      const dmg = Math.max(8, Math.round(flatBase * mult));
      ctx.dealDamage(trg, dmg, `🦷 ГОЛОД -${dmg}`);
      if (trg.dead) {
        const healPct = STIKS.darScale(ctx.lvl, 0.10, 0.50);
        const heal = Math.max(5, Math.round(ctx.p.maxHp * healPct));
        ctx.p.hp = Math.min(ctx.p.maxHp, ctx.p.hp + heal);
        if (ctx.p.heroRef) ctx.p.heroRef.hp = ctx.p.hp;
        ctx.popPlayer(`🥩 Съел! +${heal} ОЗ`);
      }
      ctx.log(`🦍 <b>[Голод гиганта]</b> (${Math.round(mult * 100)}%): укус на -${dmg}!`);
    },

    hive_child(ctx) {
      if (ctx.branchId === 'b3') {
        const ch = STIKS.darScale(ctx.lvl, 0.20, 0.50);
        let cnt = 0;
        ctx.alive.forEach(en => {
          if (Math.random() < ch) {
            en.stun = Math.max(en.stun || 0, 1);
            cnt++;
            ctx.popEnemy(en, '😱 ТРАНС УЛЬЯ (БЕЗ ОТВЕТА)');
          }
        });
        ctx.log(`☣️ <b>[Аура ужаса]</b>: в трансе без ответа: <b>${cnt}</b> врагов!`);
        return;
      }
      ctx.p.shieldHits = (ctx.p.shieldHits || 0) + (ctx.branchId === 'b2' ? 2 : 1);
      if (ctx.branchId !== 'b2') ctx.p.buff = Math.max(ctx.p.buff || 1, 2.0);
      ctx.popPlayer('☣️ Тень Улья');
      ctx.log('☣️ <b>[Дитя Улья]</b>: маскировка активирована!');
    }
  });

  if (UI && CORE) {
    UI.actLearned = async function(idx) {
      const st = CORE.state, p = st && st.player;
      const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
      if (!st || !p || !item || st.busy || st.finished || item.usedRound) return;

      const dar = STIKS.DARS && STIKS.DARS[item.darKey];
      const handler = STIKS.DAR_HANDLERS && STIKS.DAR_HANDLERS[item.darKey];
      if (!dar || typeof handler !== 'function') return;

      p._roundDarSlots = p._roundDarSlots || { atk: false, def: false };
      const kind = STIKS.getDarSlotKind ? STIKS.getDarSlotKind(item.darKey, item.branchId) : 'atk';
      if (p._roundDarSlots[kind]) {
        const lbl = kind === 'def' ? '🛡 защитный' : '⚔️ атакующий';
        this.log(`⛔ В этом раунде уже использован 1 <b>${lbl}</b> Дар! Ждите следующего хода.`);
        return;
      }

      const br = item.branchId ? (dar.branches || Array.of()).find(b => b.id === item.branchId) : null;
      const title = br ? br.name : dar.name;
      const pct = CORE.calcMana(br ? br.mana1 : dar.mana1, br ? br.mana30 : dar.mana30, item.lvl);
      const cost = Number(item.manaAnchor) > 0 ? Number(item.manaAnchor) : Math.floor(p.maxMana * (pct / 100));

      if (p.mana < cost) {
        this.log(`❌ Не хватает маны на <b>[${title}]</b> (нужно ${cost}).`);
        return;
      }

      st.busy = true;
      st.activeId = 'u-player';
      p.mana -= cost;
      if (p.heroRef) p.heroRef.mana = p.mana;
      item.usedRound = true;
      p._roundDarSlots[kind] = true;
      CORE.grantCombatXp('spi', 1);
      if (global.BSIM_AUDIO) global.BSIM_AUDIO.playSfx('dar');
      this.showSkillBanner('🧬', `${title} (Ур.${item.lvl})`, 'Активация Дара Улья!');

      const intBonus = 1 + Math.floor((Number((p.stats && p.stats.int) || 10)) / 20) * 0.01;
      await handler({
        p, st, dar, br, item, title, lvl: item.lvl, branchId: item.branchId || '', cost,
        enemies: st.enemies, alive: st.enemies.filter(e => !e.dead), intMult: intBonus,
        wait: this.wait.bind(this),
        log: this.log.bind(this),
        popPlayer: (t) => this.popBack('u-player', true, t, true),
        popEnemy: (en, t) => this.popBack('u-' + en.id, false, t, true),
        dealDamage: (en, raw, txt) => {
          const d = Math.max(1, Math.round(raw));
          en.hp = Math.max(0, en.hp - d);
          if (en.hp <= 0) en.dead = true;
          if (txt) this.popBack('u-' + en.id, false, txt + (en.dead ? ' 💀' : ''), true);
        }
      });

      st.activeId = '';
      st.busy = false;
      this.renderBattle ? this.renderBattle() : this.renderStage();
      this.checkBattleEnd();
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №5 (БЛОК 5Б-3б): ЗАЩИТНЫЕ/ОТВЕТНЫЕ ЭФФЕКТЫ ДАРОВ И ТИКИ АУР В БОЮ
// ============================================================================
(function(global) {
  'use strict';
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!CORE || !UI) return;

  const origRunEn = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state, p = st && st.player;
    const hpBefore = p ? p.hp : 0;

    // 1. Подчинённые враги (Бу! / Нимфа / Жиголо / Харе Кришна) бьют своих
    const charmed = (st && st.enemies || Array.of()).filter(e => !e.dead && e.charmedAlly);
    for (let i = 0; i < charmed.length; i++) {
      const allyEn = charmed.at(i);
      const foe = (st.enemies || Array.of()).find(e => !e.dead && !e.charmedAlly && e.id !== allyEn.id);
      if (foe) {
        const dmg = Math.max(2, Math.round(allyEn.dmg || 8));
        foe.hp = Math.max(0, foe.hp - dmg);
        if (foe.hp <= 0) foe.dead = true;
        this.popBack('u-' + foe.id, false, `🧠 Свой удар -${dmg}${foe.dead ? ' 💀' : ''}`, true);
        this.log(`🧠 <b>${allyEn.name}</b> под контролем бьёт своего (<b>${foe.name}</b>): <b>-${dmg}</b>!`);
        this.renderBattle ? this.renderBattle() : this.renderStage();
        if (this.checkBattleEnd()) return;
        await this.wait(650);
      }
      allyEn._savedStun = allyEn.stun || 0;
      allyEn.stun = 1;
    }

    await origRunEn();

    charmed.forEach(a => { a.stun = a._savedStun || 0; delete a._savedStun; });
    const freeFoes = (st && st.enemies || Array.of()).filter(e => !e.dead && !e.charmedAlly);
    if (charmed.length > 0 && freeFoes.length === 0) {
      charmed.forEach(a => { a.dead = true; });
      this.log('🏃 Подчинённые враги выполнили приказ и покинули поле боя!');
      this.renderBattle ? this.renderBattle() : this.renderStage();
      this.checkBattleEnd();
      return;
    }

    if (!p) return;

    // 2. Пост-обработка защитных/ответных Даров при получении урона
    if (p.hp < hpBefore) {
      const lost = hpBefore - p.hp;
      const attacker = (st.enemies || Array.of()).find(e => !e.dead && e.dist <= 0) || (st.enemies || Array.of()).find(e => !e.dead);

      if (p.decoys && p.decoys.rounds > 0 && Math.random() < 0.50) {
        p.hp = hpBefore;
        this.popBack('u-player', true, '🎎 КУКЛА ОТВЛЕКЛА!', true);
        this.log('🎎 <b>[Кукла-приманка]</b> приняла удар на себя!');
      } else if (p.ghostMode && p.ghostMode.active && Math.random() < 0.90) {
        p.hp = hpBefore;
        this.popBack('u-player', true, '👻 ПРИЗРАК: МИМО!', true);
        this.log('👻 <b>[Призрак]</b>: удар прошёл сквозь фантом!');
      } else if (p.jugglerTrap && p.jugglerTrap.rounds > 0 && attacker) {
        p.hp = hpBefore;
        attacker.hp = Math.max(0, attacker.hp - lost);
        if (attacker.hp <= 0) attacker.dead = true;
        this.popBack('u-' + attacker.id, false, `🤹 -${lost}`, true);
        this.log(`🤹 <b>[Жонглёр]</b> отразил -${lost} урона обратно в <b>${attacker.name}</b>!`);
      } else if (p.sawBox && p.sawBox.rounds > 0) {
        const heal = Math.max(4, Math.round(p.maxHp * p.sawBox.healPct));
        p.hp = Math.min(p.maxHp, hpBefore + heal);
        this.popBack('u-player', true, `🪚 +${heal} ОЗ!`, true);
        this.log(`🪚 <b>[Распили меня полностью]</b>: удар превращён в <b>+${heal} ОЗ</b>!`);
      } else if (p.thornsWall && p.thornsWall.hitsLeft > 0) {
        p.thornsWall.hitsLeft--;
        const keep = Math.max(1, Math.round(lost * 0.10));
        p.hp = Math.min(p.maxHp, hpBefore - keep);
        if (attacker) {
          const ret = Math.max(1, Math.round(lost * p.thornsWall.mult));
          attacker.hp = Math.max(0, attacker.hp - ret);
          if (attacker.hp <= 0) attacker.dead = true;
          this.popBack('u-' + attacker.id, false, `🌵 -${ret}`, true);
          this.log(`🌵 <b>[Колючая стена]</b>: получено ${keep}, возвращено <b>-${ret}</b> по <b>${attacker.name}</b>!`);
        }
      } else if (p.fireShield && p.fireShield.active) {
        p.hp = Math.min(p.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.5)));
        if (attacker) {
          const burn = Math.max(1, Math.round(lost * p.fireShield.retMult));
          attacker.hp = Math.max(0, attacker.hp - burn);
          if (attacker.hp <= 0) attacker.dead = true;
          this.popBack('u-' + attacker.id, false, `🔥 -${burn}`, true);
          this.log(`🔥 <b>[Огненный щит]</b>: урон -50%, ответный ожог <b>-${burn}</b>!`);
        }
      } else if (p.iceShell && p.iceShell.active) {
        p.hp = Math.min(p.maxHp, hpBefore - Math.max(1, Math.round(lost * 0.5)));
        if (attacker) {
          const cryo = Math.max(1, Math.round(lost * p.iceShell.retMult));
          attacker.hp = Math.max(0, attacker.hp - cryo);
          if (attacker.hp <= 0) attacker.dead = true;
          this.popBack('u-' + attacker.id, false, `❄️ -${cryo}`, true);
          this.log(`❄️ <b>[Ледяной панцирь]</b>: урон -50%, ответный холод <b>-${cryo}</b>!`);
        }
      } else if (p.supportAura && p.supportAura.active) {
        p.hp = Math.min(p.maxHp, hpBefore - Math.max(1, Math.round(lost * (1 - p.supportAura.pct))));
      }

      if (p.heroRef) p.heroRef.hp = p.hp;
      this.renderBattle ? this.renderBattle() : this.renderStage();
      this.checkBattleEnd();
    }

    // 3. Тик регенерации Гиганта, аур и длительностей
    if (p.giantRegen && p.giantRegen.rounds > 0) {
      p.giantRegen.rounds--;
      const rHeal = Math.max(3, Math.round(p.maxHp * p.giantRegen.pct));
      p.hp = Math.min(p.maxHp, p.hp + rHeal);
      if (p.heroRef) p.heroRef.hp = p.hp;
      this.log(`🦍 <b>[Чудовищная регенерация]</b>: +${rHeal} ОЗ.`);
    }
    Array.of('supportAura', 'ghostMode', 'fireShield', 'iceShell', 'jammerAura', 'foresightAura').forEach(ak => {
      if (p[ak] && p[ak].active) {
        const mCost = p[ak].tickMana || 2;
        if (p.mana >= mCost) { p.mana -= mCost; if (p.heroRef) p.heroRef.mana = p.mana; }
        else { p[ak].active = false; this.log(`🔮 Мана иссякла — аура [${ak}] отключена.`); }
      }
    });
    if (p._mentCd > 0) p._mentCd--;
    if (p.sawBox && p.sawBox.rounds > 0) p.sawBox.rounds--;
    if (p.jugglerTrap && p.jugglerTrap.rounds > 0) p.jugglerTrap.rounds--;
    if (p.decoys && p.decoys.rounds > 0) p.decoys.rounds--;
    this.renderBattle ? this.renderBattle() : this.renderStage();
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №6: ФИНАЛЬНАЯ СИНХРОНИЗАЦИЯ (ЛИМИТ 1+1 ДАР/РАУНД И ОРУЖИЕ 0.5/0.65)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS || !CORE || !UI) return;

  // 1. Гарантируем множители 0.5 / 0.65 и запасное оружие (0 ОХ) поверх всех обёрток startFromHero
  const prevStart = CORE.startFromHero.bind(CORE);
  CORE.startFromHero = function(hero, enemiesRaw, zId) {
    const realHero = Array.isArray(hero) ? hero.at(0) : hero;
    if (realHero) {
      if (typeof STIKS.enforceSlotRules === 'function') STIKS.enforceSlotRules(realHero);
      if (typeof STIKS.ensureGiftsManaAnchors === 'function') STIKS.ensureGiftsManaAnchors(realHero);
    }
    const st = prevStart(realHero, enemiesRaw, zId);
    if (!st || !st.player || !realHero || !realHero.slots) return st;

    st.player._roundDarSlots = { atk: false, def: false };

    const makeW = (wObj, sl) => {
      if (!wObj) return null;
      const isGun = Boolean(sl === 'main' || sl === 'side' || wObj.cal);
      const modAdd = (isGun && realHero.slots.mod) ? Number(realHero.slots.mod.a || realHero.slots.mod.rank || 2) : 0;
      const poiAdd = (!isGun && realHero.slots.meleeMod) ? Number(realHero.slots.meleeMod.poison || realHero.slots.meleeMod.a || 3) : 0;
      return {
        name: wObj.n || wObj.name,
        cls: STIKS.resolveItemRank(wObj),
        dmg: Math.max(2, Math.round((Number(wObj.a || wObj.dmg || 4) + modAdd + poiAdd) * (isGun ? 0.5 : 0.65))),
        isGun,
        sound: isGun ? 'Тра-та-та!' : 'Хрясь!',
        sfx: isGun ? 'gun' : 'melee'
      };
    };

    const gunSl = realHero.slots.main ? 'main'
      : (realHero.slots.side && !/щит/.test(String(realHero.slots.side.n || '').toLowerCase()) ? 'side' : null);
    const gunW = gunSl ? makeW(realHero.slots[gunSl], gunSl) : null;
    const melW = realHero.slots.melee ? makeW(realHero.slots.melee, 'melee') : null;

    if (gunW && melW) { st.player.weap = gunW; st.player.altWeap = melW; }
    else if (melW) { st.player.weap = melW; st.player.altWeap = null; }
    else if (gunW) { st.player.weap = gunW; st.player.altWeap = null; }

    return st;
  };

  // 2. Возвращаем лимит 1 атакующий + 1 защитный Дар за раунд поверх автономного UI.actLearned (5Б-3а)
  const prevActLearned = UI.actLearned.bind(UI);
  UI.actLearned = async function(idx) {
    const st = CORE.state, p = st && st.player;
    const item = p && Array.isArray(p.learned) ? p.learned.at(idx) : null;
    if (!st || !p || !item || st.busy || st.finished) return;

    p._roundDarSlots = p._roundDarSlots || { atk: false, def: false };
    const kind = STIKS.getDarSlotKind ? STIKS.getDarSlotKind(item.darKey, item.branchId) : 'atk';
    if (p._roundDarSlots[kind]) {
      const lbl = kind === 'def' ? '🛡 защитный' : '⚔️ атакующий';
      this.log(`⛔ В этом раунде уже использован 1 <b>${lbl}</b> Дар! Ждите следующего хода.`);
      return;
    }

    await prevActLearned(idx);

    if (item.usedRound) {
      p._roundDarSlots[kind] = true;
      if (this.renderBattle) this.renderBattle();
    }
  };

  // 3. Гарантируем сброс слотов Даров (atk/def) в конце хода врагов и метки [⚔️ Атака]/[🛡 Защита] на кнопках
  const prevRunEn = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    await prevRunEn();
    const p = CORE.state && CORE.state.player;
    if (p) p._roundDarSlots = { atk: false, def: false };
    if (this.renderBattle) this.renderBattle();
  };

  const prevRenderBattle = UI.renderBattle ? UI.renderBattle.bind(UI) : null;
  if (prevRenderBattle) {
    UI.renderBattle = function() {
      prevRenderBattle();
      const st = CORE.state, p = st && st.player;
      if (!p || !Array.isArray(p.learned)) return;
      const slots = p._roundDarSlots || { atk: false, def: false };
      document.querySelectorAll('#battle-abilities button').forEach(btn => {
        const oc = String(btn.getAttribute('onclick') || '');
        const m = oc.match(/actLearned\((\d+)\)/);
        if (!m) return;
        const it = p.learned.at(Number(m.at(1)));
        if (!it) return;
        const kind = STIKS.getDarSlotKind ? STIKS.getDarSlotKind(it.darKey, it.branchId) : 'atk';
        const tag = kind === 'def' ? '[🛡 Защита] ' : '[⚔️ Атака] ';
        if (!btn.textContent.includes('[🛡') && !btn.textContent.includes('[⚔️')) {
          btn.textContent = btn.textContent.replace('🧬 ', '🧬 ' + tag);
        }
        if (slots[kind]) btn.disabled = true;
      });
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №7 (ЧАСТЬ 7А): ВСЕ 6 ОСОБЫХ ФАКТОВ (#31-#35 И #69) В ДНЕВНИКЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const EXTRA_ARCHIVE_FACTS = {
    31: {
      num: 31,
      title: 'Факт #31',
      text: 'Порой даже самый несуразный противник может переломить итог схватки неожиданным умением. Будь на чеку — это СТИКС, детка!',
      imgs: Array.of('img/Fact_31.jpg')
    },
    32: {
      num: 32,
      title: 'Факт #32',
      text: 'Компаньон-зараженный поможет вам прогнать мелочь, свалит сильного противника и найти засаду. Но вот поворачиваться к ним спиной не стоит! "Жопакусь не дремлет!"',
      imgs: Array.of('img/Fact_32.jpg')
    },
    33: {
      num: 33,
      title: 'Факт #33',
      text: 'Нимфа — всего лишь один из даров. Однако мало кто скажет, что встреча с её обладательницей может закончиться чем-то хорошим.',
      imgs: Array.of('img/Fact_33.jpg', 'img/Fact_33-2.jpg')
    },
    34: {
      num: 34,
      title: 'Факт #34',
      text: 'Особая группа находок — "бесполезные вещи" — вот только смекалка и нестандартный подход порой позволяет найти самое неожиданное применение такому хламу. Думайте нестандартно и вы будете вознаграждены... однажды.... возможно...',
      imgs: Array.of('img/Fact_34.jpg')
    },
    35: {
      num: 35,
      title: 'Факт #35',
      text: 'Зараженные стали весьма важной частью успешного взаимодействия. Они здорово упростят прохождение. Однако — "приглашение на ужин" может означать для вас и для него разное значение.',
      imgs: Array.of('img/Fact_35.jpg')
    },
    36: {
      num: 36,
      title: 'Факт #36',
      text: 'Человек — существо оседлое. Рано или поздно любому захочется обустроить своё гнездо. Если вы решите организовать свой дом, помните — сильный заражённый куда эффективнее в охране, чем любые собаки!',
      imgs: Array.of('img/Fact_36.jpg')
    },
    37: {
      num: 37,
      title: 'Факт #37',
      text: 'Сытость и выносливость — не первичные характеристики, на первый взгляд. Однако, забыв о снабжении, можно дойти до состояния, когда готов жизнь отдать за кусок еды.',
      imgs: Array.of('img/Fact_37.jpg')
    },
    38: {
      num: 38,
      title: 'Факт #38',
      text: 'Горох из заражённых — на первый взгляд, самый безопасный способ усилиться! Однако не забывайте, что перебор с горохом приближает вас к возможности стать своим среди хищных монстров!',
      imgs: Array.of('img/Fact_38.jpg')
    },
    39: {
      num: 39,
      title: 'Факт #39',
      text: 'Легендарный зараженный это истинная мощь улья! Однако - это не означает, что он неуязвим полностью. Неназываемый может оказаться серьезным испытанием даже для них!',
      imgs: Array.of('img/Fact_39.jpg')
    },
    40: {
      num: 40,
      title: 'Факт #40',
      text: 'Уникальный зараженный такой же полноценный класс, как и многие человеческие. Допустим - собрав достаточный отряд носильщиков - можно, вместо охоты за мясом, примерить на себя роль караванщика - мирно зарабатывая свой "хлеб"!',
      imgs: Array.of('img/Fact_40.jpg')
    },
    41: {
      num: 41,
      title: 'Факт #41',
      text: 'Когда вы наконец обзавелись транспортом, ваши эффективность и комфорт перемещений становятся выше на порядок. Однако - перемещения на шумном транспорте могут принести куда больше сюрпризов, чем вы ожидаете. Никогда не расслабляйтесь в пути и не забывайте улучшать обороноспособность транспорта!',
      imgs: Array.of('img/Fact_41-1.jpg', 'img/Fact_41-2.jpg')
    },
    42: {
      num: 42,
      title: 'Факт #42',
      text: 'СТИКС - это не просто мир ужаса и страданий. Это мир со своими правилами и моралью. Порой, можно столкнуться с тем, что не укладывается в голове цивилизованного человека - но это новый мир, у него свои правила. Это СТИКС - у него свои нормы и правила. будьте лояльнее к любым странностям вашего окружения!',
      imgs: Array.of('img/Fact_42.jpg')
    },
    43: {
      num: 43,
      title: 'Факт #43',
      text: 'Для квазов поход по магазинам - не самое приятное занятие. Но в сравнении с зараженным - он просто счастливчик. Ведь не важно, насколько развитым и сообразительным он стал - торговцы наотрез отказываются его обслуживать.',
      imgs: Array.of('img/Fact_43.jpg')
    },
    44: {
      num: 44,
      title: 'Факт #44',
      text: 'СТИКС, это опасное место даже для опытных рейдеров. Если вы хотите прожить как можно дольше - вам стоит озаботиться поиском опытного напарника для рейда.',
      imgs: Array.of('img/Fact_44.jpg')
    },
    45: {
      num: 45,
      title: 'Факт #45',
      text: 'Если кровавые реки и погоня за добычей наскучит зараженному - он может разнообразить свою жизнь, выручая свежих попаданцев. Ведь для большинства из них - такая помощь это единственный шанс выжить.',
      imgs: Array.of('img/Fact_45.jpg')
    },
    46: {
      num: 46,
      title: 'Факт #46',
      text: 'Легендарный зараженный фантастически развит не только физически. Порой он даже опережает людей, как в интеллекте, так и в эмоциональном развитии.',
      imgs: Array.of('img/Fact_46.jpg')
    },
    47: {
      num: 47,
      title: 'Факт #47',
      text: 'Споровый баланс — основа жизни и благополучия иммунного — не забывай заготавливать запас при первой возможности. Когда он будет необходим — возможность может не предоставиться.',
      imgs: Array.of('img/Fact_47.jpg')
    },
    48: {
      num: 48,
      title: 'Факт #48',
      text: 'Рейд на любой из локаций — это целиком дело случая. Вы можете встретить слабого одиночку, а можете наткнуться на огромную группу. Держите магазины полными.',
      imgs: Array.of('img/Fact_48.jpg')
    },
    49: {
      num: 49,
      title: 'Факт #49',
      text: 'В стабе всегда есть огромное изобилие угощений и развлечений. Однако всё это не появляется из воздуха — стаб будет вам весьма признателен за каждую принесённую порцию припасов.',
      imgs: Array.of('img/Fact_49.jpg')
    },
    50: {
      num: 50,
      title: 'Факт #50',
      text: 'А вы не думали, что спасённые вами люди, возможно, захотят остаться под вашим началом, расширив поселение стаба? Ведь такие поселенцы смогут принести большую пользу как вам, так и поселению.',
      imgs: Array.of('img/Fact_50.jpg')
    },
    51: {
      num: 51,
      title: 'Факт #51',
      text: 'Рейд за снаряжением — это всегда опасное мероприятие. Убедитесь, что с вами достойная команда. А на время обыска обязательно оставляйте охрану, чтобы не позволить вас подловить «со спущенными штанами».',
      imgs: Array.of('img/Fact_51.jpg')
    },
    52: {
      num: 52,
      title: 'Факт #52',
      text: 'Самый неочевидный и при этом столь же важный элемент снаряжения. Ведь от того, сколько вы сможете унести, напрямую зависит ваш заработок за рейд.',
      imgs: Array.of('img/Fact_52.jpg')
    },
    53: {
      num: 53,
      title: 'Факт #53',
      text: 'Получив достойный Улья транспорт, не останавливайтесь — его почти наверняка можно доработать: защита никогда не бывает лишней!',
      imgs: Array.of('img/Fact_53.jpg')
    },
    69: {
      num: 69,
      title: 'Факт #69',
      text: 'Считается, что квазы теряют гендерные отличия. Это происходит не всегда, однако это совсем не означает, что у них высокий шанс на успешную личную жизнь. Ну вы понимаете...',
      imgs: Array.of('img/Fact_69.jpg')
    }
  };

  const SPECIAL_NUMS = Array.of(31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 69);
  const MAX_ARCHIVE_NUM = 69;

  function formatArchId(n) {
    return 'arch_' + (n < 10 ? '0' : '') + n;
  }

  STIKS.unlockNextArchiveEntry = function() {
    const st = this.getCodexState();
    const pool = Array.of();
    for (let i = 1; i <= MAX_ARCHIVE_NUM; i++) {
      const id = formatArchId(i);
      if (!st.archive.includes(id)) pool.push(i);
    }
    if (!pool.length) return null;

    const specialAvail = SPECIAL_NUMS.filter(n => pool.includes(n));
    let pickNum = pool.at(0);
    if (specialAvail.length && (pool.at(0) > 30 || Math.random() < 0.35)) {
      pickNum = specialAvail.at(Math.floor(Math.random() * specialAvail.length));
    }

    st.archive.push(formatArchId(pickNum));
    this.saveCodexState(st);
    return pickNum;
  };

  const origOpenCodex = STIKS.openCodex.bind(STIKS);
  STIKS.openCodex = function(tab) {
    origOpenCodex(tab);
    const curTab = tab || 'gifts';
    if (curTab !== 'archive') return;

    const ov = document.getElementById('stiks-p26-overlay');
    const body = ov && ov.children.item(0) && ov.children.item(0).children.item(1);
    if (!body) return;

    const st = this.syncCodexFromRoster();
    const baseEntries = this.ARCHIVE_ENTRIES || Array.of();

    const displayNums = Array.of();
    for (let i = 1; i <= MAX_ARCHIVE_NUM; i++) {
      if (i <= baseEntries.length || EXTRA_ARCHIVE_FACTS[i] || st.archive.includes(formatArchId(i))) {
        displayNums.push(i);
      }
    }

    let html = `<div style="color:#e6c86e;margin-bottom:8px;font-size:11px;">Найдено записей: <b>${st.archive.length} / ${displayNums.length}</b> (открываются в 📚 Библиотеке / 🍄 Споровом омуте • фото увеличиваются по клику)</div>`;

    displayNums.forEach(num => {
      const id = formatArchId(num);
      const unlocked = st.archive.includes(id);
      const extra = EXTRA_ARCHIVE_FACTS[num];

      if (!unlocked) {
        const tag = extra ? ' [Особый факт с фото]' : '';
        html += `<div style="background:#0f1118;border:1px dashed #2e3646;border-radius:6px;padding:7px;margin-bottom:5px;font-size:10.5px;color:#475569;">🔒 Запись #${num < 10 ? '0' : ''}${num}${tag} — [Не найдено в архивах]</div>`;
        return;
      }

      if (extra) {
        const imgsHtml = (extra.imgs || Array.of()).map((src, i) => {
          const zoomTitle = `${extra.title}${extra.imgs.length > 1 ? ' (Фото ' + (i + 1) + '/' + extra.imgs.length + ')' : ''}`;
          return `<img src="${src}" title="Нажмите, чтобы увеличить" onclick="STIKS.showCodexZoom('${src}','${zoomTitle}')" style="width:${extra.imgs.length > 1 ? '48%' : '100%'};max-height:175px;object-fit:cover;border-radius:6px;border:1px solid #d97706;cursor:zoom-in;background:#0d0e12;">`;
        }).join('');

        html += `<div style="background:#1c1712;border:1px solid #d97706;border-radius:6px;padding:9px;margin-bottom:7px;">` +
          `<div style="color:#fbbf24;font-weight:bold;font-size:11.5px;margin-bottom:5px;">📜 ${extra.title}</div>` +
          `<div style="font-size:11px;color:#fef3c7;line-height:1.45;margin-bottom:7px;">${extra.text}</div>` +
          `<div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">${imgsHtml}</div></div>`;
      } else {
        const txt = baseEntries.at(num - 1) || `Запись #${num}: Данные архива Улья.`;
        html += `<div style="background:#171512;border:1px solid #785c2a;border-radius:6px;padding:8px;margin-bottom:6px;font-size:11px;color:#f3e8d2;line-height:1.4;">📜 ${txt}</div>`;
      }
    });

    body.innerHTML = html;
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №7 (ЧАСТЬ 7Б): ЗАГРУЗОЧНЫЕ ЛОГОТИПЫ BASE_LOGO.JPG И HELL_LOGO.JPG
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const ALL_LOGOS = {
    start: {
      img: 'img/Base_logo.jpg',
      title: '🏙️ ПЕРИМЕТР КЛАСТЕРА',
      subtitle: 'Свежий кластер СТИКСа ждёт рейдеров. Держите ухо востро и следите за споровым балансом.',
      border: '#38bdf8',
      accent: '#bae6fd'
    },
    hell: {
      img: 'img/Hell_logo.jpg',
      title: '🔥 ПЕКЛО УЛЬЯ',
      subtitle: 'Зона высшего риска (от 30 ур.). Здесь обитают Элита, Суперэлита и легендарный Скреббер.',
      border: '#ef4444',
      accent: '#fca5a5'
    },
    junkyard: {
      img: 'img/Junk_logo.jpg',
      title: '🚗 АВТОСВАЛКА УЛЬЯ',
      subtitle: '«Вчера машины — сегодня история...» Поиск уцелевшего транспорта среди ржавых остовов.',
      border: '#f59e0b',
      accent: '#fde047'
    },
    cemetery: {
      img: 'img/Grave_logo.jpg',
      title: '🪦 ДРЕВНЕЕ КЛАДБИЩЕ',
      subtitle: 'Туманные склепы хранят Короны Избранного. Осторожно: плотность тварей повышена.',
      border: '#c084fc',
      accent: '#e9d5ff'
    }
  };

  const prevShowSplash = STIKS.showQuestLogoSplash ? STIKS.showQuestLogoSplash.bind(STIKS) : null;
  STIKS.showQuestLogoSplash = function(dKey) {
    const cfg = ALL_LOGOS[dKey];
    if (!cfg) {
      if (prevShowSplash) prevShowSplash(dKey);
      return;
    }
    if (typeof document === 'undefined' || !document.body) return;

    this.stopQuestLogoSplash();

    const durationSec = 12;
    const stepMs = 100;
    const totalTicks = (durationSec * 1000) / stepMs;
    let tick = 0;

    const ov = document.createElement('div');
    ov.id = 'stiks-quest-splash';
    ov.style.cssText = 'position:fixed;inset:0;background:#07080a;z-index:9995;display:flex;flex-direction:column;justify-content:space-between;font-family:monospace;color:#f1f5f9;';

    ov.innerHTML =
      `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#0b0d10;border-bottom:1px solid ${cfg.border};">` +
        `<span style="color:${cfg.accent};font-weight:bold;font-size:13px;">${cfg.title}</span>` +
        `<button class="btn btn-primary" style="width:auto;padding:5px 10px;font-size:11px;" onclick="STIKS.stopQuestLogoSplash()">Войти сейчас ▶</button>` +
      `</div>` +
      `<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:12px;overflow:hidden;">` +
        `<img src="${cfg.img}" alt="${cfg.title}" style="max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;border:2px solid ${cfg.border};box-shadow:0 0 28px rgba(0,0,0,0.9);">` +
      `</div>` +
      `<div style="padding:12px 16px 28px 16px;background:#0b0d10;border-top:1px solid ${cfg.border};">` +
        `<div style="font-size:11.5px;color:#e2e8f0;text-align:center;margin-bottom:8px;">${cfg.subtitle}</div>` +
        `<div style="width:100%;height:8px;background:#1e293b;border-radius:4px;overflow:hidden;margin-bottom:5px;">` +
          `<div id="stiks-quest-splash-bar" style="width:0%;height:100%;background:${cfg.border};transition:width 0.1s linear;"></div>` +
        `</div>` +
        `<div id="stiks-quest-splash-timer" style="text-align:center;font-size:10.5px;color:${cfg.accent};">Загрузка сектора... ${durationSec} сек.</div>` +
      `</div>`;

    document.body.appendChild(ov);

    this._questSplashTimer = setInterval(() => {
      tick++;
      const pct = Math.min(100, Math.round((tick / totalTicks) * 100));
      const leftSec = Math.max(0, Math.ceil((totalTicks - tick) * (stepMs / 1000)));
      const bar = document.getElementById('stiks-quest-splash-bar');
      const tmTxt = document.getElementById('stiks-quest-splash-timer');
      if (bar) bar.style.width = pct + '%';
      if (tmTxt) tmTxt.textContent = leftSec > 0 ? `Загрузка сектора... ${leftSec} сек.` : 'Сектор готов!';

      if (tick >= totalTicks) {
        STIKS.stopQuestLogoSplash();
      }
    }, stepMs);
  };

  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    const firstPl = s && Array.isArray(s.players) ? s.players.at(0) : null;
    if (dKey === 'start') {
      if (firstPl && (Number(firstPl.lvl) || 0) > 0) {
        this.showQuestLogoSplash('start');
      }
    } else if (dKey === 'hell') {
      this.showQuestLogoSplash('hell');
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №9: ЗАЩИТА «ЖОРА» (devourEnemy) ПОСЛЕ ОБРАЩЕНИЯ В ЗАРАЖЁННОГО
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. При обращении через Жемчуг сбрасываем зависшие маркеры прошлых трупов
  const origUsePearl = STIKS.usePearl.bind(STIKS);
  STIKS.usePearl = function(p, color) {
    const wasInf = Boolean(p && (p.asInfected || p.isInfected));
    origUsePearl(p, color);
    if (p && !wasInf && (p.asInfected || p.isInfected)) {
      p.lastKill = null;
      p.isKvaz = false;
      this.normalizePlayerStats(p);
    }
  };

  // 2. Безопасное пожирание без риска зависания кнопки/интерфейса
  STIKS.devourEnemy = function() {
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players && s.players[Number(s.activeIdx) || 0];
    if (!p || (!p.asInfected && !p.isInfected)) return;

    if (!p.lastKill || typeof p.lastKill !== 'object') {
      p.lastKill = null;
      this.log('🍖 Рядом нет свежего тела для пожирания.');
      if (this.renderGame) this.renderGame();
      return;
    }
    if ((Number(p.stepsLeft) || 0) < 1) {
      this.log('❌ Нужно минимум 1 ОХ для пожирания.');
      return;
    }

    const killInfo = Object.assign({}, p.lastKill);
    p.lastKill = null;
    p.stepsLeft = Math.max(0, (Number(p.stepsLeft) || 0) - 1);

    try {
      this.normalizePlayerStats(p);
      const isHum = Boolean(killInfo.isHuman);
      const rankAdd = (Number(killInfo.rank) || 0) * 8;
      const spGain = Math.round((Number(p.maxSpore) || 50) * (isHum ? 0.65 : 0.45)) + rankAdd;

      p.spore = Math.min(p.maxSpore || 50, Math.round((Number(p.spore) || 0) + spGain));
      p.food = Math.min(p.maxFood || 50, Math.round((Number(p.food) || 0) + (Number(p.maxFood) || 50) * 0.50));
      p.water = Math.min(p.maxWater || 50, Math.round((Number(p.water) || 0) + (Number(p.maxWater) || 50) * 0.25));
      p.hp = Math.min(p.maxHp || 20, Math.round((Number(p.hp) || 0) + (Number(p.maxHp) || 20) * 0.25));

      if (typeof this.grantActionXp === 'function') this.grantActionXp(p, 'end', 0.5);
      if (typeof this.playWorkSound === 'function') this.playWorkSound('chomp');
      if (typeof this.syncHeroProfile === 'function') this.syncHeroProfile(p);
      this.log(`🍖 Пожирание завершено: Споровый баланс → ${p.spore}/${p.maxSpore}, Сытость +50%, ОЗ/Жажда +25%.`);
    } finally {
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №10: АВТО-РАЗБЛОКИРОВКА ЗВУКА И ОЗВУЧКИ НА ПК (DESKTOP AUTOPLAY FIX)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const AUD = global.BSIM_AUDIO;
  if (!STIKS) return;

  function getSharedAudioCtx() {
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    if (!global._stiksSharedAudioCtx) {
      global._stiksSharedAudioCtx = new AC();
    }
    if (AUD) AUD.ctx = global._stiksSharedAudioCtx;
    STIKS._ctx = global._stiksSharedAudioCtx;
    return global._stiksSharedAudioCtx;
  }

  function unlockDesktopAudio() {
    try {
      const ctx = getSharedAudioCtx();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().then(() => {
          // Короткий неслышимый буфер для официальной активации аудиовыхода в Chrome/Edge на ПК
          const buf = ctx.createBuffer(1, 1, 22050);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          src.start(0);
        }).catch(() => {});
      }
    } catch (e) {}

    if ('speechSynthesis' in global) {
      try {
        global.speechSynthesis.getVoices();
        if (global.speechSynthesis.paused) global.speechSynthesis.resume();
      } catch (e) {}
    }
  }

  // Объединяем оба движка на один общий AudioContext
  STIKS._getAudioCtx = function() {
    const ctx = getSharedAudioCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  };

  if (AUD) {
    AUD.ensureCtx = function() {
      const ctx = getSharedAudioCtx();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    };
  }

  // Прогрев голосов для Windows/Linux (асинхронная загрузка SAPI5 / системных голосов)
  if ('speechSynthesis' in global) {
    try {
      global.speechSynthesis.getVoices();
      global.speechSynthesis.onvoiceschanged = function() {
        try { global.speechSynthesis.getVoices(); } catch (e) {}
      };
    } catch (e) {}
  }

  // Глобальная разблокировка звука при первом клике мыши или нажатии клавиши на ПК
  if (typeof document !== 'undefined' && !global._stiksDesktopAudioUnlockBound) {
    global._stiksDesktopAudioUnlockBound = true;
    ['pointerdown', 'mousedown', 'click', 'keydown', 'touchstart'].forEach(evName => {
      document.addEventListener(evName, unlockDesktopAudio, { capture: true, passive: true });
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №11: ПЕРЕГРУЗ СТРОГО +1 ОХ И ВЕС ЗАРАЖЁННЫХ x3 ОТ БАЗОВОГО
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Расчёт перегруза: до 100% без штрафа, >100%..150% строго +1 ОХ, >150% блок
  STIKS.getCarryInfo = function(p) {
    if (!p) return { cur: 0, max: 11, pct: 0, rawPct: 0, col: '#4caf50', mult: 1, apPen: 0, blocked: false };
    const max = this.getMaxWeight(p);
    const cur = this.getInvWeight(p);
    const rawPct = max > 0 ? Math.round((cur / max) * 100) : 0;

    let apPen = 0;
    let blocked = false;
    if (rawPct > 150) {
      blocked = true;
      apPen = 999;
    } else if (rawPct > 100) {
      apPen = 1;
    }

    const col = rawPct > 100 ? '#e53935' : (rawPct > 80 ? '#ffb300' : '#4caf50');
    return { cur, max, pct: Math.min(100, rawPct), rawPct, col, mult: 1, apPen, blocked };
  };

  STIKS.getStepCost = function(m) {
    const base = m === 'careful' ? 3 : (m === 'fast' ? 2 : 1);
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    if (!p) return base;
    const ci = this.getCarryInfo(p);
    if (ci.blocked) return 999;
    return base + (Number(ci.apPen) || 0);
  };

  // 2. Переносимый вес Заражённых: x3 от базового (как у Качка)
  const origNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    origNormalize(p);
    if (!p) return;

    const strVal = Number((p.stats && p.stats.str) || 10);
    const isKachok = (p.arch === 'kachok' && !p.asInfected && !p.isKvaz);
    const isInf = Boolean((p.asInfected || p.isInfected || p.arch === 'infected') && !p.isKvaz);
    const carryMult = (isKachok || isInf) ? 3 : (p.isKvaz ? 2 : 1);
    const bagBonus = p.slots && p.slots.bag
      ? (Number(p.slots.bag.bag || p.slots.bag.cap || p.slots.bag.bonus || 15) || 15) : 0;

    p.maxWeight = Math.round(((10 + strVal * 0.1) * carryMult + bagBonus) * 10) / 10;
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №12: 3 ПАСХАЛЬНЫЕ ТОЧКИ В «ПЕКЛЕ» (1 ГОРОШИНА + ОКНО «ПОШЛЯК»)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function getShortsEmojiSvg(sizePx) {
    const sz = sizePx || 18;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${sz}" height="${sz}" style="vertical-align:middle;display:inline-block;">` +
      `<ellipse cx="32" cy="59" rx="16" ry="3.5" fill="#000" fill-opacity="0.35"/>` +
      `<path d="M17 44 L19 57 C19 58.5 28 58.5 29 57 L31 46 Z" fill="#f6c3a5" stroke="#1e1b24" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M47 44 L45 57 C45 58.5 36 58.5 35 57 L33 46 Z" fill="#f6c3a5" stroke="#1e1b24" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M22 7 L42 7 L44 21 L20 21 Z" fill="#f6c3a5" stroke="#1e1b24" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<path d="M19 20 L45 20 C49 27 50 38 48 46 L34 47 L32 41 L30 47 L16 46 C14 38 15 27 19 20 Z" fill="#3b82f6" stroke="#1e1b24" stroke-width="2.6" stroke-linejoin="round"/>` +
      `<path d="M18.8 24.5 L45.2 24.5" stroke="#1d4ed8" stroke-width="2.5"/>` +
      `<path d="M32 25 L32 41" stroke="#1e3a8a" stroke-width="2" stroke-linecap="round"/>` +
      `<path d="M19 29 L28.5 29 L28 38.5 L23.5 41.5 L19.2 38.5 Z" fill="#2563eb" stroke="#1e1b24" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<path d="M35.5 29 L45 29 L44.8 38.5 L40.5 41.5 L36 38.5 Z" fill="#2563eb" stroke="#1e1b24" stroke-width="1.8" stroke-linejoin="round"/>` +
      `<path d="M40.5 38.2 C40.5 38.2 37.3 35.8 37.3 33.8 C37.3 32.6 38.3 31.8 39.3 31.8 C39.9 31.8 40.3 32.1 40.5 32.5 C40.7 32.1 41.1 31.8 41.7 31.8 C42.7 31.8 43.7 32.6 43.7 33.8 C43.7 35.8 40.5 38.2 40.5 38.2 Z" fill="#ff3b6b" stroke="#1e1b24" stroke-width="1.2" stroke-linejoin="round"/>` +
      `</svg>`;
  }

  STIKS.showHellShortsModal = function(p) {
    if (!p || typeof document === 'undefined' || !document.body) return;
    const old = document.getElementById('stiks-hell-shorts-modal');
    if (old) old.remove();

    const phrase = 'А что ты собственно ожидал тут увидеть, пошляк!?';
    if (typeof this.speakPhrase === 'function') this.speakPhrase(p, phrase);

    const ov = document.createElement('div');
    ov.id = 'stiks-hell-shorts-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(6,4,8,0.94);z-index:9988;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#fce7f3;';
    ov.innerHTML =
      `<div style="width:100%;max-width:370px;background:#1d111a;border:2px solid #f43f5e;border-radius:10px;padding:15px;text-align:center;">` +
        `<div style="margin-bottom:8px;">${getShortsEmojiSvg(76)}</div>` +
        `<div style="color:#fda4af;font-weight:bold;font-size:14px;margin-bottom:8px;">«${phrase}»</div>` +
        `<div style="background:#130b11;border:1px solid #881337;border-radius:6px;padding:8px;font-size:11.5px;color:#bbf7d0;margin-bottom:12px;">` +
          `🎁 Найдено в кармашке: <b>🫛 Горох Улья (1 шт.)</b>` +
        `</div>` +
        `<button class="btn btn-primary" style="width:100%;padding:8px;font-weight:bold;" onclick="document.getElementById('stiks-hell-shorts-modal').remove()">Смущённо забрать горошину ▶</button>` +
      `</div>`;
    document.body.appendChild(ov);
  };

  // 1. Размещаем 3 точки в «Пекле» (hell)
  const origLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    origLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || dKey !== 'hell' || !Array.isArray(s.grid)) return;

    const placed = Array.of();
    let tries = 0;
    while (placed.length < 3 && tries < 3000) {
      tries++;
      const x = Math.floor(Math.random() * 52) + 4;
      const y = Math.floor(Math.random() * 52) + 4;
      const cell = s.grid[y] && s.grid[y][x];
      if (!cell || cell.blocked || cell.isAzamatEaster || cell.isHellShortsSpot) continue;
      if (s.players.some(pl => Math.abs(pl.x - x) <= 3 && Math.abs(pl.y - y) <= 3)) continue;
      if (placed.some(pt => Math.abs(pt.x - x) < 8 && Math.abs(pt.y - y) < 8)) continue;

      cell.isHellShortsSpot = true;
      cell.lootType = 'supply';
      cell.valuable = true;
      cell.exhaust = 0;
      placed.push({ x, y });
    }
    this.saveDB();
  };

  // 2. Отрисовка кастомного эмодзи на клетках карты 11x11
  const origRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    origRenderGame();
    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat) return;
    const p = s.players.at(s.activeIdx);
    if (!p) return;

    const mapGrid = vp.querySelector('div[style*="repeat(11,1fr)"]');
    if (!mapGrid) return;
    let idx = 0;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const gx = p.x + dx, gy = p.y + dy;
        const cellDiv = mapGrid.children.item(idx++);
        if (cellDiv && s.grid[gy] && s.grid[gy][gx] && s.grid[gy][gx].isHellShortsSpot) {
          if (!(p.x === gx && p.y === gy)) {
            cellDiv.style.background = '#2a1220';
            cellDiv.style.border = '1px solid #f43f5e';
            cellDiv.innerHTML = getShortsEmojiSvg(18);
          }
        }
      }
    }
  };

  // 3. Обыск точки: выдача 1 горошины и модального окна
  const origSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players.at(s.activeIdx);
    const cell = p && s.grid && s.grid[p.y] && s.grid[p.y][p.x];

    if (cell && cell.isHellShortsSpot) {
      if (p.stepsLeft < 3) { this.log('❌ Для обыска нужно минимум 3 ОХ!'); return; }
      p.stepsLeft -= 3;
      cell.isHellShortsSpot = false;
      cell.lootType = null;
      cell.valuable = false;
      this.playRustleSound();

      p.inv = Array.isArray(p.inv) ? p.inv : Array.of();
      p.inv.push({ n: '🫛 Горох Улья (субстрат)', cat: 'supply', slot: 'use', isPeas: true, rank: 2, w: 0, q: 1 });
      p.inv = this.stackInventory(p.inv);
      this.syncHeroProfile(p);
      this.saveDB();
      this.log(`🍑 ${p.name} обыскал подозрительную находку в Пекле: получена 1 горошина! «А что ты собственно ожидал тут увидеть, пошляк!?»`);
      if (this.renderGame) this.renderGame();
      this.showHellShortsModal(p);
      return;
    }

    origSearchCell(onMove);
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №13 (ЧАСТЬ 13А): КООПЕРАТИВНЫЕ БОИ ОТРЯДА (РАДИУС 3 КЛ., ХОДЫ И РЕНДЕР)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS || !CORE || !UI) return;

  function buildAllyCombatUnit(hero, idx) {
    STIKS.pullProfileToPlayer(hero);
    STIKS.normalizePlayerStats(hero);
    const archKey = hero.isKvaz ? 'kvaz' : (hero.asInfected ? 'infected' : (hero.arch || 'kachok'));
    const arch = (STIKS.ARCHETYPES && STIKS.ARCHETYPES[archKey]) || STIKS.ARCHETYPES.kachok;
    const lvl = Math.max(0, Number(hero.lvl) || 0);
    const pRank = CORE.getPlayerRankByLvl(lvl);

    const makeW = (wObj, sl) => {
      if (!wObj) return null;
      const isGun = Boolean(sl === 'main' || sl === 'side' || wObj.cal);
      const modAdd = (isGun && hero.slots.mod) ? Number(hero.slots.mod.a || hero.slots.mod.rank || 2) : 0;
      const poiAdd = (!isGun && hero.slots.meleeMod) ? Number(hero.slots.meleeMod.poison || hero.slots.meleeMod.a || 3) : 0;
      return {
        name: wObj.n || wObj.name,
        cls: STIKS.resolveItemRank(wObj),
        dmg: Math.max(2, Math.round((Number(wObj.a || wObj.dmg || 4) + modAdd + poiAdd) * (isGun ? 0.5 : 0.65))),
        isGun,
        sound: isGun ? 'Тра-та-та!' : 'Хрясь!',
        sfx: isGun ? 'gun' : 'melee'
      };
    };

    const isInfNoWeap = (hero.asInfected || hero.isInfected) && !hero.isKvaz && !(hero.gifts && hero.gifts.vaishnavism);
    const gunSl = isInfNoWeap ? null : (hero.slots.main ? 'main' : (hero.slots.side && !/щит/.test(String(hero.slots.side.n || '').toLowerCase()) ? 'side' : null));
    const gunW = gunSl ? makeW(hero.slots[gunSl], gunSl) : null;
    const melW = isInfNoWeap ? null : (hero.slots.melee ? makeW(hero.slots.melee, 'melee') : null);

    let weap = { name: isInfNoWeap ? 'Когти Улья' : 'Кулаки', cls: isInfNoWeap ? Math.max(1, Math.min(5, 1 + Math.floor(lvl / 15))) : 1, dmg: isInfNoWeap ? (6 + Math.floor(lvl * 1.2)) : 4, isGun: false, sound: isInfNoWeap ? 'РРР-ЦАП!' : 'Дыщ!', sfx: 'melee' };
    let altWeap = null;
    if (gunW && melW) { weap = gunW; altWeap = melW; }
    else if (melW) { weap = melW; }
    else if (gunW) { weap = gunW; }

    const armObj = hero.slots.armor, cloObj = hero.slots.clothes, sideObj = hero.slots.side, talObj = hero.slots.talisman;
    const stoneLvl = (hero.gifts && hero.gifts.stone_skin) ? Number(hero.gifts.stone_skin.lvl || 1) : 0;
    const armFlat = (armObj ? Number(armObj.d || armObj.def || 5) : 0) +
                    (cloObj ? Number(cloObj.d || cloObj.def || 2) : 0) +
                    (sideObj && Number(sideObj.d || sideObj.def) > 0 ? Number(sideObj.d || sideObj.def) : 0) +
                    (talObj && Number(talObj.d || talObj.def) > 0 ? Number(talObj.d || talObj.def) : 0) +
                    (stoneLvl > 0 ? Math.round((1 + (stoneLvl - 1) * 0.1) * 5) : 0);

    const learned = Array.of();
    Object.keys(hero.gifts || {}).forEach(gid => {
      const gSt = hero.gifts[gid], gMeta = STIKS.DARS && STIKS.DARS[gid];
      if (!gSt || !gMeta) return;
      const gl = Number(gSt.lvl || 1), maxC = gMeta.type === 'passive' ? 0 : CORE.calcMaxCharges(gl);
      learned.push({ darKey: gid, branchId: '', lvl: gl, manaAnchor: Number(gSt.manaAnchor) || 0, charges: maxC, maxCharges: maxC, usedRound: false });
      Object.keys(gSt.branches || {}).forEach(bk => {
        const bSt = gSt.branches[bk], bMeta = (gMeta.branches || Array.of()).find(b => b.id === bk);
        if (!bSt || !bMeta) return;
        const bl = Number(bSt.lvl || 1), bMaxC = bMeta.type === 'passive' ? 0 : CORE.calcMaxCharges(bl);
        learned.push({ darKey: gid, branchId: bk, lvl: bl, manaAnchor: Number(bSt.manaAnchor) || 0, charges: bMaxC, maxCharges: bMaxC, usedRound: false });
      });
    });

    return {
      domId: idx === 0 ? 'u-player' : ('u-ally-' + idx),
      heroRef: hero,
      name: (hero.isLegendary ? '👑 ' : '') + hero.name,
      arch: archKey,
      archKey,
      ico: arch.ico || '✨',
      lvl,
      rank: pRank,
      img: STIKS.resolvePortrait(hero),
      hp: hero.hp,
      maxHp: hero.maxHp,
      mana: hero.mana,
      maxMana: hero.maxMana,
      stats: hero.stats,
      weap,
      altWeap,
      armCls: armObj ? STIKS.resolveItemRank(armObj) : 0,
      armFlat,
      skill: arch.skill,
      skillType: arch.skillType || 'active',
      skillUsed: false,
      phrase: arch.phrase,
      learned,
      shieldHits: 0,
      _roundDarSlots: { atk: false, def: false }
    };
  }

  // 1. Сбор всех живых союзников в радиусе <= 3 клеток от инициатора боя
  const origStart = CORE.startFromHero.bind(CORE);
  CORE.startFromHero = function(hero, enemiesRaw, zId) {
    const leadHero = Array.isArray(hero) ? hero.at(0) : hero;
    const st = origStart(leadHero, enemiesRaw, zId);
    if (!st || !leadHero) return st;

    const s = STIKS.db && STIKS.db.session;
    let squadHeroes = Array.of(leadHero);
    if (s && Array.isArray(s.players) && s.players.length > 1) {
      const nearby = s.players.filter(pl =>
        pl && pl.uid !== leadHero.uid && !pl.dead && !pl.escaped &&
        Math.abs((Number(pl.x) || 0) - (Number(leadHero.x) || 0)) <= 3 &&
        Math.abs((Number(pl.y) || 0) - (Number(leadHero.y) || 0)) <= 3
      );
      squadHeroes = squadHeroes.concat(nearby).slice(0, 5);
    }

    st.allies = squadHeroes.map((h, i) => buildAllyCombatUnit(h, i));
    st.allyIdx = 0;
    st.player = st.allies.at(0);
    st.activeId = st.player.domId;

    if (st.allies.length > 1) {
      const names = st.allies.map(a => a.name).join(', ');
      setTimeout(() => {
        if (UI && typeof UI.log === 'function') {
          UI.log(`🤝 <b>СОВМЕСТНЫЙ БОЙ!</b> Союзники в радиусе 3 клеток вступили в схватку: <b>${names}</b>!`);
        }
      }, 60);
    }
    return st;
  };

  // 2. Отрисовка всех участников отряда слева (#col-allies) и подсветка активного бойца
  const origRenderBattle = UI.renderBattle ? UI.renderBattle.bind(UI) : null;
  if (origRenderBattle) {
    UI.renderBattle = function() {
      origRenderBattle();
      const st = CORE.state;
      if (!st || !Array.isArray(st.allies) || st.allies.length <= 1) return;

      const colA = document.getElementById('col-allies');
      if (colA) {
        colA.innerHTML = st.allies.map((al, i) => {
          const pct = Math.max(0, Math.min(100, Math.round((al.hp / Math.max(1, al.maxHp)) * 100)));
          const isCur = (!st.finished && i === st.allyIdx && al.hp > 0);
          return `<div id="${al.domId}" class="mini-unit ally ${isCur ? 'active-turn' : ''} ${al.hp <= 0 ? 'dead' : ''}">` +
            `<div class="mini-pic"><img src="${al.img}"></div>` +
            `<div><div class="mini-lbl">${isCur ? '▶ ' : ''}${al.name}</div>` +
            `<div class="mini-bar"><div class="mini-fill ally" style="width:${pct}%;"></div></div></div></div>`;
        }).join('');
      }

      const distEl = document.getElementById('stage-dist');
      if (distEl && !st.finished && st.player) {
        const aliveEn = st.enemies.filter(e => !e.dead).length;
        distEl.textContent = `Раунд ${st.round} • Ход: ${st.player.name} (${st.allyIdx + 1}/${st.allies.length}) • Врагов: ${aliveEn}`;
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №13 (ЧАСТЬ 13Б): ОЧЕРЕДЬ ХОДОВ СОЮЗНИКОВ И СИНХРОНИЗАЦИЯ ИТОГОВ БОЯ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS || !CORE || !UI) return;

  function syncAllyToHero(al) {
    if (!al || !al.heroRef) return;
    al.heroRef.hp = Math.max(0, Math.round(al.hp));
    al.heroRef.mana = Math.max(0, Math.round(al.mana));
    if (al.heroRef.hp <= 0) {
      al.heroRef.dead = true;
      al.heroRef.status = 'dead';
    }
    STIKS.syncHeroProfile(al.heroRef);
  }

  // 1. В конце раунда сбрасываем использованные умения/Дары у ВСЕХ союзников и возвращаем ход 1-му живому
  const origRunEnemies = UI.runEnemiesTurn.bind(UI);
  UI.runEnemiesTurn = async function() {
    const st = CORE.state;
    if (st && Array.isArray(st.allies) && st.allies.length > 1) {
      const aliveAllies = st.allies.filter(a => a && a.hp > 0);
      if (aliveAllies.length > 0) {
        // Перед атакой врагов выбираем случайного живого бойца из отряда в качестве текущей цели
        const targetAlly = aliveAllies.at(Math.floor(Math.random() * aliveAllies.length));
        st.player = targetAlly;
        // Общий Отрядный щит любого живого союзника прикрывает отряд
        const shieldHolder = aliveAllies.find(a => a.squadShield && a.squadShield.active && a.mana >= (a.squadShield.fixedManaPerHit || 2));
        if (shieldHolder && shieldHolder !== targetAlly) {
          const mCost = shieldHolder.squadShield.fixedManaPerHit || 2;
          shieldHolder.mana = Math.max(0, shieldHolder.mana - mCost);
          targetAlly.shieldHits = (targetAlly.shieldHits || 0) + 1;
          syncAllyToHero(shieldHolder);
          this.log(`🔰 <b>[Отрядный щит]</b>: ${shieldHolder.name} прикрыл ${targetAlly.name} (-${mCost} маны)!`);
        }
      }
    }

    await origRunEnemies();

    const curSt = CORE.state;
    if (!curSt || curSt.finished) return;

    if (Array.isArray(curSt.allies) && curSt.allies.length > 1) {
      curSt.allies.forEach(al => {
        if (!al) return;
        al.skillUsed = false;
        al._roundDarSlots = { atk: false, def: false };
        if (Array.isArray(al.learned)) al.learned.forEach(it => { it.usedRound = false; });
        syncAllyToHero(al);
      });
      const firstAlive = curSt.allies.findIndex(a => a && a.hp > 0);
      if (firstAlive !== -1) {
        curSt.allyIdx = firstAlive;
        curSt.player = curSt.allies.at(firstAlive);
        curSt.activeId = curSt.player.domId;
        if (this.renderBattle) this.renderBattle();
      }
    }
  };

  // 2. Передача хода следующему живому союзнику после атаки текущего бойца
  const origActAttack = UI.actAttack.bind(UI);
  UI.actAttack = async function() {
    const st = CORE.state;
    if (!st || !Array.isArray(st.allies) || st.allies.length <= 1) {
      return origActAttack();
    }

    // Временно подменяем runEnemiesTurn на переход хода к следующему живому игроку отряда
    const savedRunEn = UI.runEnemiesTurn;
    let passedToAlly = false;

    UI.runEnemiesTurn = async function() {
      const sNow = CORE.state;
      if (!sNow || sNow.finished) return;

      syncAllyToHero(sNow.player);
      let nextIdx = -1;
      for (let i = sNow.allyIdx + 1; i < sNow.allies.length; i++) {
        if (sNow.allies.at(i) && sNow.allies.at(i).hp > 0) {
          nextIdx = i;
          break;
        }
      }

      if (nextIdx !== -1) {
        passedToAlly = true;
        sNow.allyIdx = nextIdx;
        sNow.player = sNow.allies.at(nextIdx);
        sNow.activeId = sNow.player.domId;
        sNow.busy = false;
        UI.log(`👉 Ход переходит к союзнику: <b>${sNow.player.name}</b>!`);
        if (UI.renderBattle) UI.renderBattle();
      } else {
        UI.runEnemiesTurn = savedRunEn;
        await savedRunEn.call(UI);
      }
    };

    try {
      await origActAttack();
    } finally {
      UI.runEnemiesTurn = savedRunEn;
      if (passedToAlly && CORE.state && !CORE.state.finished) {
        CORE.state.busy = false;
        if (this.renderBattle) this.renderBattle();
      }
    }
  };

  // 3. Проверка конца боя: поражение наступает только когда пали ВСЕ участники совместного боя
  const origCheckEnd = UI.checkBattleEnd.bind(UI);
  UI.checkBattleEnd = function() {
    const st = CORE.state;
    if (!st || st.finished) return false;

    if (Array.isArray(st.allies) && st.allies.length > 1) {
      st.allies.forEach(syncAllyToHero);
      const anyAliveAlly = st.allies.some(a => a && a.hp > 0);
      const anyAliveEnemy = (st.enemies || Array.of()).some(e => e && !e.dead);

      if (!anyAliveEnemy) {
        st.finished = true;
        st.busy = false;
        st.activeId = '';
        this.log('🏆 <b>СОВМЕСТНАЯ ПОБЕДА!</b> Все противники уничтожены отрядом!');
        if (this.renderBattle) this.renderBattle();
        if (typeof STIKS._onBsimVictory === 'function') STIKS._onBsimVictory(st);
        return true;
      }

      if (!anyAliveAlly) {
        st.finished = true;
        st.busy = false;
        st.activeId = '';
        this.log('💀 <b>ОТРЯД ПОГИБ!</b> Все участники совместного боя пали.');
        if (this.renderBattle) this.renderBattle();
        if (typeof STIKS._onBsimDefeat === 'function') STIKS._onBsimDefeat(st);
        return true;
      }

      // Если текущий боец упал, но другие союзники ещё живы — передаём управление живому союзнику
      if (st.player && st.player.hp <= 0) {
        const nextAlive = st.allies.findIndex(a => a && a.hp > 0);
        if (nextAlive !== -1) {
          st.allyIdx = nextAlive;
          st.player = st.allies.at(nextAlive);
          st.activeId = st.player.domId;
          st.busy = false;
          this.log(`⚠️ Боец пал, управление переходит к <b>${st.player.name}</b>!`);
          if (this.renderBattle) this.renderBattle();
        }
      }
      return false;
    }

    return origCheckEnd();
  };

  // 4. Финальная синхронизация всех союзников при закрытии окна боя
  const origCloseCombat = STIKS.closeCombatModal.bind(STIKS);
  STIKS.closeCombatModal = function() {
    const st = CORE.state;
    if (st && Array.isArray(st.allies)) {
      st.allies.forEach(syncAllyToHero);
    }
    origCloseCombat();
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ B-2: МОСТ ВЫЗОВА ВНЕШНЕГО BSIM.HTML ДЛЯ СОВМЕСТНЫХ БОЁВ (ДО 5 ИГРОКОВ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const BRIDGE_KEY = 'stiks_bsim_raid_bridge_v1';

  function packHeroForBsim(hero) {
    STIKS.pullProfileToPlayer(hero);
    STIKS.normalizePlayerStats(hero);
    const archKey = hero.isKvaz ? 'kvaz' : (hero.asInfected ? 'infected' : (hero.arch || 'kachok'));
    const arch = (STIKS.ARCHETYPES && STIKS.ARCHETYPES[archKey]) || STIKS.ARCHETYPES.kachok;
    const lvl = Math.max(0, Number(hero.lvl) || 0);

    const makeW = (wObj, sl) => {
      if (!wObj) return null;
      const isGun = Boolean(sl === 'main' || sl === 'side' || wObj.cal);
      const modAdd = (isGun && hero.slots && hero.slots.mod) ? Number(hero.slots.mod.a || hero.slots.mod.rank || 2) : 0;
      const poiAdd = (!isGun && hero.slots && hero.slots.meleeMod) ? Number(hero.slots.meleeMod.poison || hero.slots.meleeMod.a || 3) : 0;
      return {
        name: wObj.n || wObj.name,
        cls: STIKS.resolveItemRank(wObj),
        dmg: Math.max(2, Math.round((Number(wObj.a || wObj.dmg || 4) + modAdd + poiAdd) * (isGun ? 0.5 : 0.65))),
        isGun,
        sound: isGun ? 'Тра-та-та!' : 'Хрясь!',
        sfx: isGun ? 'gun' : 'melee'
      };
    };

    const isInfNoWeap = (hero.asInfected || hero.isInfected) && !hero.isKvaz && !(hero.gifts && hero.gifts.vaishnavism);
    const gunSl = isInfNoWeap ? null : (hero.slots && hero.slots.main ? 'main' : (hero.slots && hero.slots.side && !/щит/.test(String(hero.slots.side.n || '').toLowerCase()) ? 'side' : null));
    const gunW = gunSl ? makeW(hero.slots[gunSl], gunSl) : null;
    const melW = isInfNoWeap ? null : (hero.slots && hero.slots.melee ? makeW(hero.slots.melee, 'melee') : null);

    let weap = { name: isInfNoWeap ? 'Когти Улья' : 'Кулаки', cls: isInfNoWeap ? Math.max(1, Math.min(5, 1 + Math.floor(lvl / 15))) : 1, dmg: isInfNoWeap ? (6 + Math.floor(lvl * 1.2)) : 4, isGun: false, sound: isInfNoWeap ? 'РРР-ЦАП!' : 'Дыщ!', sfx: 'melee' };
    let altWeap = null;
    if (gunW && melW) { weap = gunW; altWeap = melW; }
    else if (melW) { weap = melW; }
    else if (gunW) { weap = gunW; }

    const slots = hero.slots || {};
    const armObj = slots.armor, cloObj = slots.clothes, sideObj = slots.side, talObj = slots.talisman;
    const stoneLvl = (hero.gifts && hero.gifts.stone_skin) ? Number(hero.gifts.stone_skin.lvl || 1) : 0;
    const armFlat = (armObj ? Number(armObj.d || armObj.def || 5) : 0) +
                    (cloObj ? Number(cloObj.d || cloObj.def || 2) : 0) +
                    (sideObj && Number(sideObj.d || sideObj.def) > 0 ? Number(sideObj.d || sideObj.def) : 0) +
                    (talObj && Number(talObj.d || talObj.def) > 0 ? Number(talObj.d || talObj.def) : 0) +
                    (stoneLvl > 0 ? Math.round((1 + (stoneLvl - 1) * 0.1) * 5) : 0);

    const learned = Array.of();
    Object.keys(hero.gifts || {}).forEach(gid => {
      const gSt = hero.gifts[gid], gMeta = STIKS.DARS && STIKS.DARS[gid];
      if (!gSt || !gMeta) return;
      learned.push({ darKey: gid, branchId: '', lvl: Number(gSt.lvl || 1), manaAnchor: Number(gSt.manaAnchor) || 0 });
      Object.keys(gSt.branches || {}).forEach(bk => {
        const bSt = gSt.branches[bk];
        if (bSt) learned.push({ darKey: gid, branchId: bk, lvl: Number(bSt.lvl || 1), manaAnchor: Number(bSt.manaAnchor) || 0 });
      });
    });

    return {
      uid: hero.uid,
      name: (hero.isLegendary ? '👑 ' : '') + hero.name,
      arch: archKey,
      archKey,
      ico: arch.ico || '✨',
      lvl,
      img: STIKS.resolvePortrait(hero),
      hp: hero.hp,
      maxHp: hero.maxHp,
      mana: hero.mana,
      maxMana: hero.maxMana,
      stats: Object.assign({}, hero.stats || {}),
      weap,
      altWeap,
      armCls: armObj ? STIKS.resolveItemRank(armObj) : 0,
      armFlat,
      skill: arch.skill,
      skillType: arch.skillType || 'active',
      phrase: arch.phrase,
      hasTalisman: Boolean(slots.talisman && slots.talisman.req),
      learned
    };
  }

  // 1. Открытие внешнего боевого модуля bsim.html?raid=1 вместо встроенной заглушки
  STIKS.renderCombat = function() {
    this.ensureStaticLabels();
    if (this.ambientAudio && typeof this.ambientAudio.stop === 'function') this.ambientAudio.stop();

    const s = this.db && this.db.session;
    if (!s || !s.combat) return;
    if (document.getElementById('stiks-ext-bsim-overlay')) return;

    const lead = s.players.at(Number(s.activeIdx) || 0) || s.players.at(0);
    if (!lead) return;

    let allies = Array.of(lead);
    if (Array.isArray(s.players) && s.players.length > 1) {
      const near = s.players.filter(pl =>
        pl && pl.uid !== lead.uid && !pl.dead && !pl.escaped &&
        Math.abs((Number(pl.x) || 0) - (Number(lead.x) || 0)) <= 3 &&
        Math.abs((Number(pl.y) || 0) - (Number(lead.y) || 0)) <= 3
      );
      allies = allies.concat(near).slice(0, 5);
    }

    const payload = {
      zId: s.combat.zId || '',
      loc: 'city',
      player: packHeroForBsim(lead),
      allies: allies.map(packHeroForBsim),
      enemies: s.combat.enemies || Array.of()
    };

    try {
      localStorage.removeItem(BRIDGE_KEY + '_res');
      localStorage.setItem(BRIDGE_KEY + '_req', JSON.stringify(payload));
    } catch (e) {}

    const ov = document.createElement('div');
    ov.id = 'stiks-ext-bsim-overlay';
    ov.style.cssText = 'position:fixed;inset:0;background:#07080a;z-index:9996;display:flex;flex-direction:column;';
    ov.innerHTML = `<iframe id="stiks-ext-bsim-frame" src="bsim.html?raid=1&t=${Date.now()}" style="width:100%;height:100%;border:none;flex:1;"></iframe>`;
    document.body.appendChild(ov);
  };

  // 2. Приём итогов сражения из внешнего bsim.html и возврат на карту
  STIKS._applyExternalBsimResult = function(res) {
    const ov = document.getElementById('stiks-ext-bsim-overlay');
    if (ov) ov.remove();

    const s = this.db && this.db.session;
    if (!s) return;

    const lead = s.players.at(Number(s.activeIdx) || 0) || s.players.at(0);
    if (res && Array.isArray(res.allies)) {
      res.allies.forEach(aRes => {
        const pl = s.players.find(x => x && x.uid === aRes.uid);
        if (!pl) return;
        pl.hp = Math.max(0, Number(aRes.hp) || 0);
        pl.mana = Math.max(0, Number(aRes.mana) || 0);
        if (aRes.stats) pl.stats = Object.assign({}, pl.stats || {}, aRes.stats);
        if (pl.hp <= 0) {
          pl.dead = true;
          pl.status = 'dead';
        }
        this.recalcLevel(pl);
        this.normalizePlayerStats(pl);
        this.syncHeroProfile(pl);
      });
    }

    const fakeState = {
      zId: (res && res.zId) || (s.combat && s.combat.zId) || '',
      enemies: (res && res.enemies) || (s.combat && s.combat.enemies) || Array.of(),
      player: { heroRef: lead, hp: lead ? lead.hp : 0, mana: lead ? lead.mana : 0 }
    };

    if (res && res.victory) {
      if (typeof this._onBsimVictory === 'function') this._onBsimVictory(fakeState);
    } else if (lead && lead.hp <= 0) {
      if (typeof this._onBsimDefeat === 'function') this._onBsimDefeat(fakeState);
    }

    s.combat = null;
    if (global.STIKS_COMBAT_CORE) global.STIKS_COMBAT_CORE.state = null;
    this.saveDB();
    if (this.renderGame) this.renderGame();
  };

  if (!global._stiksBsimMsgBound) {
    global._stiksBsimMsgBound = true;
    global.addEventListener('message', function(ev) {
      const data = ev && ev.data;
      if (data && data.type === 'STIKS_BSIM_DONE' && data.payload) {
        STIKS._applyExternalBsimResult(data.payload);
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №14 (ЧАСТЬ 14А): UI ЛОББИ (ПОСЕЛЕНИЕ/ЛАВКА/УДАЛЕНИЕ) И АГРО ИИ В ДОГОНКЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Укрупняем кнопки Поселения/Гнезда и Лавки, убираем кнопку удаления (✖) в отдельный отступ
  const prevRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    prevRenderLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || Array.of();
    const famEsc = this.activeFamily.replace(/'/g, "\\'");

    list.forEach((hr, idx) => {
      if (!hr) return;
      const isVet = (Number(hr.missionsDone) || 0) > 0 || (Number(hr.lvl) || 0) > 0;
      const isInf = Boolean((hr.isInfected || hr.asInfected || hr.arch === 'infected') && !hr.isKvaz);
      const delBtn = document.querySelector(`button[onclick="STIKS.delHero('${famEsc}',${idx})"]`);
      if (!delBtn || !delBtn.parentNode) return;

      const btnGroup = delBtn.parentNode;
      btnGroup.style.cssText = 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:4px;';

      const baseBtn = btnGroup.querySelector(`button[onclick*="openSettlement"], button[onclick*="openNest"]`);
      const shopBtn = btnGroup.querySelector(`button[onclick*="openShop"]`);

      if (baseBtn && isVet) {
        baseBtn.style.cssText = 'width:auto;padding:6px 10px;font-size:11px;font-weight:bold;border-color:' +
          (isInf ? '#a855f7;color:#e9d5ff;' : '#4ade80;color:#bbf7d0;');
        baseBtn.textContent = isInf ? '🕳️ Гнездо' : '🏘️ Поселение';
      }
      if (shopBtn && isVet) {
        shopBtn.style.cssText = 'width:auto;padding:6px 10px;font-size:11px;font-weight:bold;border-color:#f59e0b;color:#fde047;';
        shopBtn.textContent = isInf ? '🏪 Логово' : '🏪 Лавка';
      }

      // Отодвигаем удаление в отдельный изолированный блок с подтверждением
      delBtn.style.cssText = 'width:auto;padding:3px 6px;font-size:9px;margin-left:14px;opacity:0.65;border-color:#7f1d1d;color:#fca5a5;';
      delBtn.textContent = '🗑 Удалить';
      btnGroup.appendChild(delBtn);
    });
  };

  // 2. Агро ИИ: если преследующий или бродячий враг догнал игрока (встал на его клетку) — немедленный бой
  STIKS.checkZombieCatchPlayer = function() {
    const s = this.db && this.db.session;
    if (!s || s.combat || s.humanEncounter || !Array.isArray(s.zombies) || !Array.isArray(s.players)) return false;

    for (let i = 0; i < s.players.length; i++) {
      const pl = s.players.at(i);
      if (!pl || pl.dead || pl.escaped) continue;
      const catcher = s.zombies.find(z => z && z.x === pl.x && z.y === pl.y);
      if (catcher) {
        catcher.hidden = false;
        if (catcher.isHuman) catcher.hostile = true;
        s.activeIdx = i;
        this.log(`🚨 <b>ЗАСАДА / ПОГОНЯ!</b> Противник настиг <b>${pl.name}</b> на клетке [${pl.x + 1}:${pl.y + 1}]!`);
        this.triggerEncounter(pl, catcher);
        return true;
      }
    }
    return false;
  };

  // Высаживаем весь отряд единым строем рядом с лидером
  const _origCoopLaunch = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    _origCoopLaunch(dKey);
    const s = this.db && this.db.session;
    if (!s || !Array.isArray(s.players) || s.players.length <= 1 || !Array.isArray(s.grid)) return;
    const lead = s.players.at(0);
    const oxList = Array.of(1, -1, 0, 0, 1, -1, 1, -1, 2, -2, 0, 0);
    const oyList = Array.of(0, 0, 1, -1, 1, 1, -1, -1, 0, 0, 2, -2);
    let offIdx = 0;
    for (let i = 1; i < s.players.length; i++) {
      const pl = s.players.at(i);
      if (!pl) continue;
      while (offIdx < oxList.length) {
        const nx = lead.x + oxList.at(offIdx);
        const ny = lead.y + oyList.at(offIdx);
        offIdx++;
        if (nx >= 0 && nx <= 59 && ny >= 0 && ny <= 59 && s.grid.at(ny) && s.grid.at(ny).at(nx) && !s.grid.at(ny).at(nx).blocked) {
          pl.x = nx;
          pl.y = ny;
          break;
        }
      }
    }
    this.saveDB();
    if (this.renderGame) this.renderGame();
  };

  // Компас-пеленг на товарищей по отряду
  const _origExtrasRadar = STIKS.renderGameExtras.bind(STIKS);
  STIKS.renderGameExtras = function(p, s, aInfo) {
    let html = _origExtrasRadar(p, s, aInfo);
    if (s && Array.isArray(s.players) && s.players.length > 1 && p) {
      const mates = s.players.filter(pl => pl && pl.uid !== p.uid && !pl.dead && !pl.escaped);
      if (mates.length) {
        const dirs = mates.map(m => {
          const dx = m.x - p.x, dy = m.y - p.y;
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          let arrow = '📍';
          if (dx === 0 && dy < 0) arrow = '⬆️';
          else if (dx > 0 && dy < 0) arrow = '↗️';
          else if (dx > 0 && dy === 0) arrow = '➡️';
          else if (dx > 0 && dy > 0) arrow = '↘️';
          else if (dx === 0 && dy > 0) arrow = '⬇️';
          else if (dx < 0 && dy > 0) arrow = '↙️';
          else if (dx < 0 && dy === 0) arrow = '⬅️';
          else if (dx < 0 && dy < 0) arrow = '↖️';
          const inRange = dist <= 3 ? ' <span style="color:#4ade80;">[в бою]</span>' : '';
          return `<b>${m.name}</b> [${m.x + 1}:${m.y + 1}] (${dist} кл. ${arrow})${inRange}`;
        }).join(' • ');
        html = `<div style="background:#101c24;border:1px solid #38bdf8;padding:5px 8px;border-radius:4px;font-size:10.5px;color:#bae6fd;">🧭 <b>Отряд:</b> ${dirs}</div>` + html;
      }
    }
    return html;
  };

  const prevNextTurn = STIKS.nextTurn.bind(STIKS);
  STIKS.nextTurn = function() {
    prevNextTurn();
    const s = this.db && this.db.session;
    const np = s && Array.isArray(s.players) ? s.players.at(Number(s.activeIdx) || 0) : null;
    if (np && !np.dead && !np.escaped) {
      this.normalizePlayerStats(np);
      np.stepsLeft = np.maxAp;
      np.movedThisTurn = false;
      this.saveDB();
      this.log(`▶️ <b>Ход игрока: ${np.family} ${np.name}</b> (ОХ: ${np.stepsLeft}/${np.maxAp})!`);
      if (typeof this.speakPhrase === 'function') {
        this.speakPhrase(np, `Ход: ${np.name}!`);
      }
      if (this.renderGame) this.renderGame();
    }
    this.checkZombieCatchPlayer();
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №14 (ЧАСТЬ 14Б): ПАТРОНЫ ПО КАЛИБРУ И СТРЕЛЬБА С ДВУХ ОДНОРУЧНЫХ СТВОЛОВ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  const CAL_NAMES = { '9mm': '9×19 мм', '12g': '12 калибр', '545': '5.45×39 мм', '762': '7.62×54 мм', '50bmg': '.50 BMG' };

  STIKS.hasAmmoForCaliber = function(hero, cal) {
    if (!cal) return true;
    if (!hero) return false;
    const mag = hero.slots && hero.slots.mag;
    if (mag && mag.cal === cal && (Number(mag.q || mag.a || 1) > 0)) return true;
    return (hero.inv || Array.of()).some(it => it && (it.cat === 'mag' || it.cat === 'ammo' || it.slot === 'mag') && it.cal === cal && (Number(it.q || 1) > 0));
  };

  STIKS.consumeOneAmmo = function(hero, cal) {
    if (!cal || !hero) return true;
    const mag = hero.slots && hero.slots.mag;
    if (mag && mag.cal === cal) {
      const q = Number(mag.q || 1);
      if (q > 1) { mag.q = mag.qty = q - 1; } else { hero.slots.mag = null; }
      return true;
    }
    const idx = (hero.inv || Array.of()).findIndex(it => it && (it.cat === 'mag' || it.cat === 'ammo' || it.slot === 'mag') && it.cal === cal && (Number(it.q || 1) > 0));
    if (idx !== -1) {
      this.consumeInvOne(hero, idx);
      return true;
    }
    return false;
  };

  // Пересборка боевого оружия с поддержкой 2 одноручных стволов (main + side) и калибра
  if (CORE) {
    const prevStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const realHero = Array.isArray(hero) ? hero.at(0) : hero;
      const st = prevStart(realHero, enemiesRaw, zId);
      if (!st || !st.player || !realHero || !realHero.slots) return st;

      const s = realHero.slots;
      const isGun = (w) => Boolean(w && !/щит/.test(String(w.n || '').toLowerCase()) && (w.cal || w.isGun || ['main', 'side'].includes(w.slot)));
      const mainGun = isGun(s.main) ? s.main : null;
      const sideGun = isGun(s.side) ? s.side : null;
      const modAdd = s.mod ? Number(s.mod.a || s.mod.rank || 2) : 0;

      if (mainGun && sideGun && !STIKS.isTwoHandedWeapon(mainGun)) {
        const d1 = Math.max(2, Math.round((Number(mainGun.a || 6) + modAdd) * 0.5));
        const d2 = Math.max(2, Math.round(Number(sideGun.a || 6) * 0.5));
        st.player.weap = {
          name: `${mainGun.n} + ${sideGun.n} (с 2 рук)`,
          cls: Math.max(STIKS.resolveItemRank(mainGun), STIKS.resolveItemRank(sideGun)),
          dmg: d1 + d2,
          isGun: true,
          dualWield: true,
          cal: mainGun.cal || '9mm',
          cal2: sideGun.cal || mainGun.cal || '9mm',
          sound: 'БАХ-БАХ!',
          sfx: 'gun'
        };
      } else if (mainGun || sideGun) {
        const g = mainGun || sideGun;
        st.player.weap.cal = g.cal || '9mm';
        st.player.weap.dualWield = false;
      }
      return st;
    };
  }

  // Проверка наличия патронов перед выстрелом (если патронов нет — предупреждение и блок выстрела)
  if (UI && CORE) {
    const prevActAttack = UI.actAttack.bind(UI);
    UI.actAttack = async function() {
      const st = CORE.state, p = st && st.player;
      if (st && !st.busy && !st.finished && p && p.weap && p.weap.isGun && p.heroRef) {
        const cal1 = p.weap.cal;
        if (cal1 && !STIKS.hasAmmoForCaliber(p.heroRef, cal1)) {
          this.log(`🪫 <b>ЩЕЛЧОК ЗАТВОРА!</b> Нет патронов калибра <b>${CAL_NAMES[cal1] || cal1}</b> для <b>${p.weap.name}</b>! Смените оружие (0 ОХ) или зарядите обойму.`);
          return;
        }
        STIKS.consumeOneAmmo(p.heroRef, cal1);
        if (p.weap.dualWield && p.weap.cal2) {
          if (STIKS.hasAmmoForCaliber(p.heroRef, p.weap.cal2)) {
            STIKS.consumeOneAmmo(p.heroRef, p.weap.cal2);
          } else {
            this.log(`⚠️ Второй ствол промолчал — закончились патроны <b>${CAL_NAMES[p.weap.cal2] || p.weap.cal2}</b>!`);
          }
        }
        STIKS.syncHeroProfile(p.heroRef);
      }
      await prevActAttack();
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №15 (БЛОК 15А): КАНОНИЧЕСКИЙ ПУЛ СНАРЯЖЕНИЯ РАНГА P1 (СТАРТОВЫЙ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_GEAR = STIKS.RANKED_GEAR || { 1: [], 2: [], 3: [], 4: [], 5: [] };

  STIKS.RANKED_GEAR[1] = [
    // Огнестрел P1 (одноручный 1H и двуручный 2H) + патроны под каждый калибр
    { n: '🔫 Пистолет Макарова ПМ (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 1, a: 7, cal: '9mm', w: 0.8, desc: 'Одноручный пистолет (можно взять пару в обе руки).' },
    { n: '🔫 Револьвер Наган М1895 (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 1, a: 8, cal: '9mm', w: 0.9, desc: 'Надёжный одноручный револьвер под 9мм.' },
    { n: '🔫 Обрез БМ-16 (12к)', cat: 'side', slot: 'side', twoHanded: false, rank: 1, a: 10, cal: '12g', w: 1.9, desc: 'Короткий одноручный обрез 12 калибра для ближнего боя.' },
    { n: '🔫 Двустволка ИЖ-43 (12к)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 1, a: 12, cal: '12g', w: 3.3, desc: 'Двуручное охотничье ружьё 12 калибра.' },
    { n: '🔫 Карабин ТОЗ-106 (5.45)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 1, a: 11, cal: '545', w: 2.6, desc: 'Двуручный промысловый карабин с продольным затвором.' },
    { n: '📦 Патроны 9×19 мм (пачка)', cat: 'mag', slot: 'mag', rank: 1, cal: '9mm', w: 0.2, q: 12, desc: 'Боеприпасы 9мм для пистолетов и ПП.' },
    { n: '📦 Дробь 12 калибра (пачка)', cat: 'mag', slot: 'mag', rank: 1, cal: '12g', w: 0.4, q: 8, desc: 'Охотничьи патроны 12к для обрезов и ружей.' },
    { n: '📦 Патроны 5.45×39 мм (пачка)', cat: 'mag', slot: 'mag', rank: 1, cal: '545', w: 0.3, q: 10, desc: 'Патроны для лёгких карабинов и автоматов.' },

    // Холодное оружие P1 (7 шт.)
    { n: '🔪 Кухонный тесак', cat: 'melee', slot: 'melee', rank: 1, a: 5, w: 0.4, desc: 'Тяжёлый широкий нож из старой столовой.' },
    { n: '🪛 Заточенная отвёртка', cat: 'melee', slot: 'melee', rank: 1, a: 4, w: 0.2, desc: 'Крестовая отвёртка с обмотанной изолентой ручкой.' },
    { n: '🏏 Деревянная бита', cat: 'melee', slot: 'melee', rank: 1, a: 7, w: 1.1, desc: 'Классическая бейсбольная бита с гвоздями.' },
    { n: '🔧 Разводной ключ №3', cat: 'melee', slot: 'melee', rank: 1, a: 8, w: 1.6, desc: 'Тяжёлый сантехнический ключ для пролома черепов.' },
    { n: '🪓 Туристический топорик', cat: 'melee', slot: 'melee', rank: 1, a: 8, w: 0.9, desc: 'Компактный топор с прорезиненным топорищем.' },
    { n: '🪚 Садовый секатор-клинок', cat: 'melee', slot: 'melee', rank: 1, a: 6, w: 0.6, desc: 'Заточенная половина стальных ножниц по металлу.' },
    { n: '🏏 Монтировка строительная', cat: 'melee', slot: 'melee', rank: 1, a: 9, w: 1.8, desc: 'Стальной гвоздодёр — верный друг рейдера.' },

    // Броня P1 (7 шт.) и Щиты P1 (2 шт. под одноручное оружие)
    { n: '🦺 Строительный жилет с пластинами', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 3, w: 2.2, desc: 'Светоотражающий жилет со вставленными листами жести.' },
    { n: '🧥 Кожаная косуха с заклёпками', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 4, w: 3.1, desc: 'Плотная байкерская кожа, спасает от когтей медляков.' },
    { n: '🦺 Разгрузка охранника ЧОП', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 4, w: 2.5, desc: 'Лёгкий тканевый жилет с карманами под магазины.' },
    { n: '🦺 Бронежилет скрытого ношения 1 кл.', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 5, w: 2.8, desc: 'Тонкий кевларовый пакет против пистолетных пуль.' },
    { n: '🦺 Мотоциклетная черепаха', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 5, w: 2.4, desc: 'Пластиковые щитки на груди, спине и плечах.' },
    { n: '🦺 Самодельный нагрудник из покрышки', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 6, w: 4.0, desc: 'Грубая защита из армированной резины.' },
    { n: '🦺 Полицейский жилет ППС', cat: 'armor', slot: 'armor', rank: 1, cls: 1, d: 6, w: 3.4, desc: 'Поношенный бронежилет патрульной службы.' },
    { n: '🛡️ Щит из крышки мусорного бака', cat: 'armor', slot: 'side', rank: 1, d: 3, w: 2.1, desc: 'Лёгкий щит в левую руку (совместим с одноручным оружием).' },
    { n: '🛡️ Фанерный щит с обивкой', cat: 'armor', slot: 'side', rank: 1, d: 4, w: 2.9, desc: 'Самодельный щит для прикрытия от укусов.' },

    // Одежда P1 (7 шт.), Обувь P1 (7 шт.), Рюкзаки P1 (7 шт.)
    { n: '👕 Спортивный костюм «Абибас»', cat: 'clothes', slot: 'clothes', rank: 1, d: 1, w: 0.9, desc: 'Классика спальных районов, не сковывает движения.' },
    { n: '🧥 Старый ватник фуфайка', cat: 'clothes', slot: 'clothes', rank: 1, d: 2, w: 2.1, desc: 'Тёплая стёганая куртка с запахом махорки.' },
    { n: '🧥 Дождевик прорезиненный', cat: 'clothes', slot: 'clothes', rank: 1, d: 1, w: 0.8, desc: 'Защищает от кислотной мороси кластера.' },
    { n: '👕 Камуфляжная форма «Берёзка»', cat: 'clothes', slot: 'clothes', rank: 1, d: 2, w: 1.4, desc: 'Выцветший хлопковый комплект лесника.' },
    { n: '🧥 Джинсовая куртка с мехом', cat: 'clothes', slot: 'clothes', rank: 1, d: 2, w: 1.6, desc: 'Плотный деним, выдерживающий царапины.' },
    { n: '👕 Рабочий комбинезон слесаря', cat: 'clothes', slot: 'clothes', rank: 1, d: 2, w: 1.5, desc: 'Прочная брезентовая роба с наколенниками.' },
    { n: '🧥 Ветровка туриста', cat: 'clothes', slot: 'clothes', rank: 1, d: 1, w: 0.7, desc: 'Лёгкая синтетическая куртка.' },
    { n: '👟 Кеды тканевые поношенные', cat: 'boots', slot: 'boots', rank: 1, d: 1, w: 0.6, desc: 'Тихая, но тонкая обувь для бега по асфальту.' },
    { n: '👞 Ботинки рабочие с железным носом', cat: 'boots', slot: 'boots', rank: 1, d: 2, w: 1.4, desc: 'Тяжёлые ботинки строителя.' },
    { n: '👢 Резиновые сапоги рыбака', cat: 'boots', slot: 'boots', rank: 1, d: 1, w: 1.3, desc: 'Не промокают в лужах и канавах.' },
    { n: '👟 Кроссовки беговые старые', cat: 'boots', slot: 'boots', rank: 1, d: 1, w: 0.7, desc: 'Удобная подошва для марафонов от медляков.' },
    { n: '👢 Кирзовые сапоги', cat: 'boots', slot: 'boots', rank: 1, d: 2, w: 1.6, desc: 'Грубые армейские сапоги.' },
    { n: '👞 Туфли офисные потёртые', cat: 'boots', slot: 'boots', rank: 1, d: 1, w: 0.8, desc: 'Не лучший выбор для руин, но лучше, чем босиком.' },
    { n: '👢 Полуботинки треккинговые', cat: 'boots', slot: 'boots', rank: 1, d: 2, w: 1.1, desc: 'Походные ботинки с цепким протектором.' },
    { n: '🎒 Школьный ранец с единорогом', cat: 'bag', slot: 'bag', rank: 1, bag: 8, w: 0.5, desc: 'Небольшой рюкзачок (+8 кг грузоподъёмности).' },
    { n: '🎒 Холщовый вещмешок «Сидор»', cat: 'bag', slot: 'bag', rank: 1, bag: 10, w: 0.6, desc: 'Простой армейский мешок на завязках (+10 кг).' },
    { n: '🎒 Спортивная сумка через плечо', cat: 'bag', slot: 'bag', rank: 1, bag: 9, w: 0.7, desc: 'Вместительная сумка из кожзама (+9 кг).' },
    { n: '🎒 Городской рюкзак для ноутбука', cat: 'bag', slot: 'bag', rank: 1, bag: 11, w: 0.8, desc: 'Удобные лямки и несколько отделений (+11 кг).' },
    { n: '🎒 Почтальонская сумка брезентовая', cat: 'bag', slot: 'bag', rank: 1, bag: 10, w: 0.7, desc: 'Плотный брезент через плечо (+10 кг).' },
    { n: '🎒 Рюкзак рыбака «Егерь-15»', cat: 'bag', slot: 'bag', rank: 1, bag: 12, w: 0.9, desc: 'Бюджетный рюкзак с боковыми карманами (+12 кг).' },
    { n: '🎒 Клетчатый баул челнока', cat: 'bag', slot: 'bag', rank: 1, bag: 13, w: 0.6, desc: 'Шуршит на всю улицу, зато влезает много (+13 кг).' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №15 (БЛОК 15Б): КАНОНИЧЕСКИЙ ПУЛ СНАРЯЖЕНИЯ РАНГА P2 (РЕЙДЕРСКИЙ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_GEAR = STIKS.RANKED_GEAR || {};
  STIKS.RANKED_GEAR[2] = [
    // Огнестрел P2 (1H и 2H) + патроны
    { n: '🔫 Пистолет Glock-17 (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 2, a: 14, cal: '9mm', w: 0.7, desc: 'Одноручный австрийский пистолет с отличной точностью.' },
    { n: '🔫 Пистолет-пулемёт «Кедр» (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 2, a: 16, cal: '9mm', w: 1.5, desc: 'Компактный одноручный ПП для шквального огня в упор.' },
    { n: '🔫 Дробовик МР-153 (12к)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 2, a: 22, cal: '12g', w: 3.5, desc: 'Двуручный самозарядный дробовик 12 калибра.' },
    { n: '🔫 Автомат АКС-74У (5.45)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 2, a: 20, cal: '545', w: 2.7, desc: 'Двуручный укороченный автомат для боя в зданиях.' },
    { n: '🔫 Карабин СКС (7.62)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 2, a: 24, cal: '762', w: 3.8, desc: 'Двуручный самозарядный карабин Симонова.' },
    { n: '📦 Усиленные патроны 9×19 +P', cat: 'mag', slot: 'mag', rank: 2, cal: '9mm', w: 0.25, q: 15, desc: 'Патроны повышенной мощности 9мм.' },
    { n: '📦 Картечь 12 калибра (пачка)', cat: 'mag', slot: 'mag', rank: 2, cal: '12g', w: 0.45, q: 10, desc: 'Крупная картечь для дробовиков 12к.' },
    { n: '📦 Патроны 5.45 ПС (пачка)', cat: 'mag', slot: 'mag', rank: 2, cal: '545', w: 0.35, q: 15, desc: 'Армейский боеприпас 5.45×39 мм.' },
    { n: '📦 Патроны 7.62×39 мм (пачка)', cat: 'mag', slot: 'mag', rank: 2, cal: '762', w: 0.4, q: 12, desc: 'Мощные промежуточные патроны 7.62.' },

    // Холодное оружие P2 (7 шт.)
    { n: '🔪 Охотничий нож «Кизляр»', cat: 'melee', slot: 'melee', rank: 2, a: 13, w: 0.4, desc: 'Закалённый клинок из рессорной стали.' },
    { n: '🪓 Пожарный топор', cat: 'melee', slot: 'melee', rank: 2, a: 16, w: 2.1, desc: 'Тяжёлый топор с киркой на обухе.' },
    { n: '🗡️ Мачете «Трамонтина»', cat: 'melee', slot: 'melee', rank: 2, a: 15, w: 0.8, desc: 'Широкий рубящий клинок для зарослей и плоти.' },
    { n: '🏏 Армированная дубинка ПР-73', cat: 'melee', slot: 'melee', rank: 2, a: 14, w: 0.9, desc: 'Утяжелённая полицейская дубинка со стальным сердечником.' },
    { n: '⛏️ Сапёрная лопатка МПЛ-50', cat: 'melee', slot: 'melee', rank: 2, a: 15, w: 1.0, desc: 'Заточенная по трём граням пехотная лопатка.' },
    { n: '🗡️ Армейский штык-нож 6Х5', cat: 'melee', slot: 'melee', rank: 2, a: 14, w: 0.45, desc: 'Штатный штык-нож к автомату Калашникова.' },
    { n: '🔨 Кувалда слесарная 3 кг', cat: 'melee', slot: 'melee', rank: 2, a: 18, w: 3.1, desc: 'Сокрушительный дробящий инструмент.' },

    // Броня P2 (7 шт.) и Щиты P2 (2 шт.)
    { n: '🛡️ Бронежилет 6Б23-1 (2 кл.)', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 14, w: 6.8, desc: 'Общевойсковой бронежилет со стальными панелями.' },
    { n: '🛡️ Бронежилет «Кора-Кулон»', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 13, w: 5.9, desc: 'Жилет спецподразделений МВД.' },
    { n: '🛡️ Разгрузка-плитник «Тарзан»', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 12, w: 4.8, desc: 'Лёгкий разгрузочный жилет с кевларом.' },
    { n: '🛡️ Бронежилет инкассатора «Визит-2М»', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 15, w: 7.4, desc: 'Усиленная защита торса от дроби и укусов.' },
    { n: '🛡️ Тактический жилет «Вызов»', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 13, w: 5.5, desc: 'Удобный жилет рейдера со встроенными пластинами.' },
    { n: '🛡️ Кожаный доспех из шкуры Джампера', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 16, w: 5.2, desc: 'Продубленная шкура мутанта, отлично держит удар.' },
    { n: '🛡️ Бронежилет «Кираса-3»', cat: 'armor', slot: 'armor', rank: 2, cls: 2, d: 14, w: 6.2, desc: 'Надёжный армейский жилет.' },
    { n: '🛡️ Полицейский щит «Витраж»', cat: 'armor', slot: 'side', rank: 2, d: 10, w: 4.2, desc: 'Прозрачный противоударный щит в левую руку.' },
    { n: '🛡️ Облегчённый щит из капота', cat: 'armor', slot: 'side', rank: 2, d: 11, w: 4.8, desc: 'Выгнутый металлический щит с ремнями.' },

    // Одежда P2 (7 шт.), Обувь P2 (7 шт.), Рюкзаки P2 (7 шт.)
    { n: '🧥 Костюм «Горка-3»', cat: 'clothes', slot: 'clothes', rank: 2, d: 4, w: 1.8, desc: 'Легендарный штормовой костюм разведчиков.' },
    { n: '🧥 Охотничий костюм «Леший»', cat: 'clothes', slot: 'clothes', rank: 2, d: 4, w: 1.6, desc: 'Бесшумная ткань с маскировочным рисунком.' },
    { n: '👕 Тактическая форма «Мультикам»', cat: 'clothes', slot: 'clothes', rank: 2, d: 5, w: 1.5, desc: 'Износостойкий рип-стоп с усилением на локтях.' },
    { n: '🧥 Костюм сварщика брезентовый', cat: 'clothes', slot: 'clothes', rank: 2, d: 6, w: 2.6, desc: 'Огнеупорный плотный брезент.' },
    { n: '🧥 Куртка рейдера с кевларовой нитью', cat: 'clothes', slot: 'clothes', rank: 2, d: 5, w: 1.9, desc: 'Прошита защитной стропой по рукавам.' },
    { n: '👕 Комбинезон МЧС «Спасатель»', cat: 'clothes', slot: 'clothes', rank: 2, d: 5, w: 1.7, desc: 'Прочный костюм со светоотражающими вставками.' },
    { n: '🧥 Анорак полярника', cat: 'clothes', slot: 'clothes', rank: 2, d: 4, w: 1.5, desc: 'Плотная ветрозащитная куртка.' },
    { n: '👢 Армейские берцы «Фарадей»', cat: 'boots', slot: 'boots', rank: 2, d: 4, w: 1.3, desc: 'Высокие кожаные берцы с жёстким задником.' },
    { n: '👢 Тактические ботинки Lowa', cat: 'boots', slot: 'boots', rank: 2, d: 4, w: 1.1, desc: 'Лёгкие треккинговые ботинки спецназа.' },
    { n: '👢 Сапоги болотные неопреновые', cat: 'boots', slot: 'boots', rank: 2, d: 3, w: 1.5, desc: 'Защищают голень от укусов ползунов.' },
    { n: '👢 Берцы облегчённые «Кобра»', cat: 'boots', slot: 'boots', rank: 2, d: 3, w: 1.0, desc: 'Идеальны для быстрого бега по городу.' },
    { n: '👢 Ботинки лесоруба с защитой голени', cat: 'boots', slot: 'boots', rank: 2, d: 5, w: 1.7, desc: 'Усилены кевларовыми вставками от порезов.' },
    { n: '👢 Десантные ботинки с пряжками', cat: 'boots', slot: 'boots', rank: 2, d: 4, w: 1.4, desc: 'Фиксируют голеностоп при прыжках.' },
    { n: '👢 Утеплённые ботинки «Буран»', cat: 'boots', slot: 'boots', rank: 2, d: 4, w: 1.3, desc: 'Толстая полиуретановая подошва.' },
    { n: '🎒 Тактический рюкзак «Беркут-30» (+16 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 16, w: 1.1, desc: 'Штурмовой ранец с системой MOLLE (+16 кг).' },
    { n: '🎒 Армейский вещмешок РД-54 (+15 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 15, w: 1.0, desc: 'Рюкзак десантника с подсумками (+15 кг).' },
    { n: '🎒 Туристический рюкзак «Тайга-45» (+18 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 18, w: 1.3, desc: 'Рюкзак с поясным разгрузочным ремнём (+18 кг).' },
    { n: '🎒 Медицинский ранец санитара (+16 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 16, w: 1.1, desc: 'Удобная укладка с быстрым доступом (+16 кг).' },
    { n: '🎒 Охотничий станковый рюкзак (+19 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 19, w: 1.5, desc: 'Алюминиевая рама распределяет вес (+19 кг).' },
    { n: '🎒 Рейдовый баул «Сталкер» (+20 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 20, w: 1.4, desc: 'Прочная кордура с водоотталкивающей пропиткой (+20 кг).' },
    { n: '🎒 Патрульный ранец 3-Day (+17 кг)', cat: 'bag', slot: 'bag', rank: 2, bag: 17, w: 1.2, desc: 'Сбалансированный рюкзак для трёхдневных вылазок (+17 кг).' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №15 (БЛОК 15В): КАНОНИЧЕСКИЙ ПУЛ СНАРЯЖЕНИЯ РАНГА P3 (ВЕТЕРАНСКИЙ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_GEAR = STIKS.RANKED_GEAR || {};
  STIKS.RANKED_GEAR[3] = [
    // Огнестрел P3 (1H и 2H) + патроны
    { n: '🔫 Автоматический пистолет Стечкина АПС (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 3, a: 26, cal: '9mm', w: 1.1, desc: 'Одноручный пистолет с режимом очереди — идеален для стрельбы с двух рук.' },
    { n: '🔫 ПП «Витязь-СН» (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 3, a: 28, cal: '9mm', w: 2.3, desc: 'Компактный одноручный пистолет-пулемёт спецназа.' },
    { n: '🔫 Помповый дробовик «Сайга-12К» (12к)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 3, a: 36, cal: '12g', w: 3.6, desc: 'Двуручный тактический дробовик с коробчатым магазином.' },
    { n: '🔫 Автомат АК-74М с обвесом (5.45)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 3, a: 34, cal: '545', w: 3.5, desc: 'Двуручный модернизированный автомат Калашникова.' },
    { n: '🔫 Снайперская винтовка СВД (7.62)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 3, a: 42, cal: '762', w: 4.3, desc: 'Двуручная армейская снайперская винтовка.' },
    { n: '📦 Бронебойные патроны 9×19 7Н21', cat: 'mag', slot: 'mag', rank: 3, cal: '9mm', w: 0.3, q: 18, desc: 'Патроны со стальным термоупрочнённым сердечником.' },
    { n: '📦 Пулевые патроны 12к «Бреннеке»', cat: 'mag', slot: 'mag', rank: 3, cal: '12g', w: 0.5, q: 12, desc: 'Тяжёлые свинцовые пули 12 калибра.' },
    { n: '📦 Бронебойные 5.45 7Н22 (пачка)', cat: 'mag', slot: 'mag', rank: 3, cal: '545', w: 0.4, q: 20, desc: 'Армейские бронебойные патроны 5.45.' },
    { n: '📦 Снайперские 7.62×54 7Н1 (пачка)', cat: 'mag', slot: 'mag', rank: 3, cal: '762', w: 0.45, q: 15, desc: 'Высокоточные патроны для СВД и пулемётов.' },

    // Холодное оружие P3 (7 шт.)
    { n: '🗡️ Боевой нож «Каратель» ФСБ', cat: 'melee', slot: 'melee', rank: 3, a: 26, w: 0.5, desc: 'Тяжёлый клинок спецназа из стали 95Х18.' },
    { n: '🪓 Титановый топор лесоруба', cat: 'melee', slot: 'melee', rank: 3, a: 29, w: 1.8, desc: 'Невероятно прочный и лёгкий топор 3-го ранга.' },
    { n: '⚔️ Тактический кукри «Гуркх»', cat: 'melee', slot: 'melee', rank: 3, a: 28, w: 0.9, desc: 'Изогнутый клинок с центром тяжести у острия.' },
    { n: '🗡️ Короткий гладиус рейдеров', cat: 'melee', slot: 'melee', rank: 3, a: 30, w: 1.2, desc: 'Выкован из рессоры грузовика, идеален для колющих ударов.' },
    { n: '🔨 Боевой клевец из арматуры', cat: 'melee', slot: 'melee', rank: 3, a: 31, w: 1.7, desc: 'Пробивает хитин Бегунов и Лотерейщиков.' },
    { n: '🗡️ Мачете «Тайга-2» с пилой', cat: 'melee', slot: 'melee', rank: 3, a: 27, w: 0.85, desc: 'Многофункциональный тесак выживания.' },
    { n: '🪓 Томагавк штурмовой M48', cat: 'melee', slot: 'melee', rank: 3, a: 28, w: 1.1, desc: 'Сбалансированный боевой томагавк с шипом.' },

    // Броня P3 (7 шт.) и Щиты P3 (2 шт.)
    { n: '🛡️ Штурмовой бронежилет 6Б43 «Ратник»', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 30, w: 10.5, desc: 'Керамико-композитные плиты Гранит 5А класса.' },
    { n: '🛡️ Бронежилет «Багарий» с защитой паха', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 29, w: 9.8, desc: 'Тяжёлый штурмовой жилет с воротником.' },
    { n: '🛡️ Плитник «Панцирь-3» с керамикой', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 28, w: 8.2, desc: 'Современный модульный бронежилет.' },
    { n: '🛡️ Броня из панциря Топтуна', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 32, w: 9.0, desc: 'Сшита мастерами Поселения из костяных пластин.' },
    { n: '🛡️ Бронекостюм «Редут-Т5»', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 31, w: 11.2, desc: 'Круговая защита груди, спины и боков.' },
    { n: '🛡️ Штурмовой жилет «Дефендер-2»', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 30, w: 9.5, desc: 'Легендарный бронежилет групп захвата.' },
    { n: '🛡️ Кираса рейдера «Молот»', cat: 'armor', slot: 'armor', rank: 3, cls: 3, d: 29, w: 8.8, desc: 'Клёпаная титановая нагрудная пластина.' },
    { n: '🛡️ Штурмовой бронещит «Вант-ВМ»', cat: 'armor', slot: 'side', rank: 3, d: 22, w: 8.0, desc: 'Тяжёлый стальной щит в левую руку под пистолет/ПП.' },
    { n: '🛡️ Щит из костяного гребня Топтуна', cat: 'armor', slot: 'side', rank: 3, d: 20, w: 6.4, desc: 'Аномально прочный щит из хитина мутанта.' },

    // Одежда P3 (7 шт.), Обувь P3 (7 шт.), Рюкзаки P3 (7 шт.)
    { n: '🧥 Боевой комплект ВКПО «Ратник»', cat: 'clothes', slot: 'clothes', rank: 3, d: 8, w: 2.0, desc: 'Всесезонный армейский комплект с защитными вставками.' },
    { n: '🧥 Комбинезон «Заря» рейдерский', cat: 'clothes', slot: 'clothes', rank: 3, d: 9, w: 2.4, desc: 'Прорезиненная ткань с кевларовым подбоем.' },
    { n: '🧥 Костюм «Горка-5» с арамидом', cat: 'clothes', slot: 'clothes', rank: 3, d: 8, w: 2.2, desc: 'Усиленная версия штормового костюма.' },
    { n: '🧥 Плащ охотника на мутантов', cat: 'clothes', slot: 'clothes', rank: 3, d: 9, w: 2.5, desc: 'Длинный плащ из дублёной кожи с пропиткой от слизи.' },
    { n: '👕 Боевая рубаха и штаны Crye G3', cat: 'clothes', slot: 'clothes', rank: 3, d: 7, w: 1.6, desc: 'Максимальная подвижность и встроенные наколенники.' },
    { n: '🧥 Костюм химзащиты Л-1 усиленный', cat: 'clothes', slot: 'clothes', rank: 3, d: 8, w: 2.8, desc: 'Защищает от кислотных брызг и спор.' },
    { n: '🧥 Куртка с вшитой кольчугой', cat: 'clothes', slot: 'clothes', rank: 3, d: 10, w: 3.4, desc: 'Кузнечная работа мастеров Поселения.' },
    { n: '👢 Штурмовые ботинки Haix', cat: 'boots', slot: 'boots', rank: 3, d: 7, w: 1.4, desc: 'Мембранные ботинки с антипрокольной стелькой.' },
    { n: '👢 Берцы с титановым подноском', cat: 'boots', slot: 'boots', rank: 3, d: 8, w: 1.6, desc: 'Не прокусываются даже Кусачами.' },
    { n: '👢 Треккинговые ботинки Salomon Quest', cat: 'boots', slot: 'boots', rank: 3, d: 6, w: 1.1, desc: 'Бесшумный шаг и идеальное сцепление.' },
    { n: '👢 Сапоги охотника с кевларом', cat: 'boots', slot: 'boots', rank: 3, d: 7, w: 1.5, desc: 'Высокое голенище защищает до колена.' },
    { n: '👢 Армейские ботинки «Ратник»', cat: 'boots', slot: 'boots', rank: 3, d: 7, w: 1.5, desc: 'Штатная обувь штурмовых групп.' },
    { n: '👢 Мотоботы защитные Sidi', cat: 'boots', slot: 'boots', rank: 3, d: 8, w: 1.8, desc: 'Шарнирная защита голеностопа от вывихов.' },
    { n: '👢 Сапоги из шкуры Бегуна', cat: 'boots', slot: 'boots', rank: 3, d: 7, w: 1.2, desc: 'Лёгкие и эластичные сапоги ручной работы.' },
    { n: '🎒 Рейдовый рюкзак «Атака-5» (+26 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 26, w: 1.6, desc: 'Полноразмерный армейский баул на 60 литров (+26 кг).' },
    { n: '🎒 Рюкзак спецназа «Бобёр-М» (+24 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 24, w: 1.4, desc: 'Компактный, но невероятно вместительный (+24 кг).' },
    { n: '🎒 Экспедиционный рюкзак «Ермак-80» (+28 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 28, w: 1.8, desc: 'Жёсткая титановая рама для дальних походов (+28 кг).' },
    { n: '🎒 Тактический баул 5.11 Rush72 (+25 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 25, w: 1.5, desc: 'Множество отсеков с быстрым сбросом (+25 кг).' },
    { n: '🎒 Грузовой ранец сапёра (+27 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 27, w: 1.7, desc: 'Усиленное дно для перевозки боеприпасов (+27 кг).' },
    { n: '🎒 Сумка-рюкзак пулемётчика (+29 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 29, w: 1.9, desc: 'Рассчитан на тяжёлые короба с патронами (+29 кг).' },
    { n: '🎒 Рюкзак из шкуры мутанта (+26 кг)', cat: 'bag', slot: 'bag', rank: 3, bag: 26, w: 1.3, desc: 'Не рвётся и не промокает (+26 кг).' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №15 (БЛОК 15Г): КАНОНИЧЕСКИЙ ПУЛ СНАРЯЖЕНИЯ РАНГА P4 (ЭЛИТНЫЙ / ПЕКЛО)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_GEAR = STIKS.RANKED_GEAR || {};
  STIKS.RANKED_GEAR[4] = [
    // Огнестрел P4 (1H и 2H) + патроны
    { n: '🔫 Пистолет-пулемёт ПП-2000 (9мм)', cat: 'side', slot: 'side', twoHanded: false, rank: 4, a: 44, cal: '9mm', w: 1.4, desc: 'Сверхлёгкий одноручный ПП бронебойного действия (идеален парой).' },
    { n: '🔫 Штурмовой револьвер РШ-12 (12.7)', cat: 'side', slot: 'side', twoHanded: false, rank: 4, a: 52, cal: '50bmg', w: 2.2, desc: 'Одноручная карманная пушка калибра 12.7 мм.' },
    { n: '🔫 Боевой дробовик «Вепрь-12 Молот» (12к)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 4, a: 62, cal: '12g', w: 4.1, desc: 'Двуручный автоматический дробовик зачистки.' },
    { n: '🔫 Автомат АШ-12 «Выхлоп» (12.7)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 4, a: 74, cal: '50bmg', w: 5.2, desc: 'Двуручный крупнокалиберный штурмовой комплекс.' },
    { n: '🔫 Пулемёт ПКП «Печенег» (7.62)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 4, a: 68, cal: '762', w: 8.2, desc: 'Двуручный единый пулемёт с принудительным охлаждением.' },
    { n: '📦 Экспериментальные 9×19 7Н31 (пачка)', cat: 'mag', slot: 'mag', rank: 4, cal: '9mm', w: 0.3, q: 24, desc: 'Сверхскоростные бронебойные патроны 9мм.' },
    { n: '📦 Разрывные пули 12к «Тандем» (пачка)', cat: 'mag', slot: 'mag', rank: 4, cal: '12g', w: 0.5, q: 16, desc: 'Стальные тандемные пули 12 калибра.' },
    { n: '📦 Бронебойно-зажигательные 7.62 Б-32', cat: 'mag', slot: 'mag', rank: 4, cal: '762', w: 0.5, q: 25, desc: 'Пробивают хитин Руберов и Элиты.' },
    { n: '📦 Крупнокалиберные 12.7×55 СЦ-130 (пачка)', cat: 'mag', slot: 'mag', rank: 4, cal: '50bmg', w: 0.8, q: 15, desc: 'Тяжёлые снайперско-штурмовые патроны 12.7 мм.' },

    // Холодное оружие P4 (7 шт.)
    { n: '⚔️ Мачете из кости Рубера', cat: 'melee', slot: 'melee', rank: 4, a: 52, w: 2.2, desc: 'Выточено из сверхплотной кости Рубера.' },
    { n: '🗡️ Вибронож Внешников «Зуб»', cat: 'melee', slot: 'melee', rank: 4, a: 56, w: 0.9, desc: 'Высокочастотный клинок режет любую плоть как масло.' },
    { n: '🪓 Боевая секира «Берсерк Пекла»', cat: 'melee', slot: 'melee', rank: 4, a: 60, w: 2.8, desc: 'Двусторонняя титановая секира.' },
    { n: '🗡️ Катана из рессоры «Сёгун Улья»', cat: 'melee', slot: 'melee', rank: 4, a: 54, w: 1.3, desc: 'Длинный бритвенно-острый клинок.' },
    { n: '🔨 Молот кузнеца-мутанта', cat: 'melee', slot: 'melee', rank: 4, a: 64, w: 3.6, desc: 'Сотрясает землю при каждом ударе.' },
    { n: '🗡️ Парные когти из хитина Кусача', cat: 'melee', slot: 'melee', rank: 4, a: 55, w: 1.4, desc: 'Наручи с лезвиями для молниеносных выпадов.' },
    { n: '⚔️ Кинжал-пробойник «Жало Элиты»', cat: 'melee', slot: 'melee', rank: 4, a: 53, w: 0.8, desc: 'Идеален для пробития стыков панциря.' },

    // Броня P4 (7 шт.) и Щиты P4 (2 шт.)
    { n: '🛡️ Экзоскелет «Монолит-4»', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 62, bag: 15, w: 13.5, desc: 'Силовой каркас 4-го ранга (+62 защита, +15 кг груза).' },
    { n: '🛡️ Тяжёлый бронекостюм «Алтын-М»', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 60, w: 12.2, desc: 'Штурмовой комплекс с титановым забралом.' },
    { n: '🛡️ Панцирь из хитина Рубера', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 65, w: 10.8, desc: 'Органическая броня, регенерирующая царапины.' },
    { n: '🛡️ Бронежилет Внешников «Центурион»', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 64, w: 9.6, desc: 'Лёгкий композитный доспех корпораций.' },
    { n: '🛡️ Скафандр штурмовой ССП-99М', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 58, w: 10.0, desc: 'Герметичная защита от спор, кислоты и когтей.' },
    { n: '🛡️ Тяжёлый плитник «Джаггернаут»', cat: 'armor', slot: 4, rank: 4, cls: 4, d: 68, w: 15.0, desc: 'Максимальная масса и непробиваемость в ближнем бою.' },
    { n: '🛡️ Кираса «Валькирия-4»', cat: 'armor', slot: 'armor', rank: 4, cls: 4, d: 59, w: 8.5, desc: 'Облегчённая композитная кираса высокой подвижности.' },
    { n: '🛡️ Баллистический щит «Крепость-4»', cat: 'armor', slot: 'side', rank: 4, d: 42, w: 9.0, desc: 'Тяжёлый штурмовой щит 4-го ранга в левую руку.' },
    { n: '🛡️ Щит из черепа Рубера', cat: 'armor', slot: 'side', rank: 4, d: 45, w: 7.5, desc: 'Непробиваемый костяной щит.' },

    // Одежда P4 (7 шт.), Обувь P4 (7 шт.), Рюкзаки P4 (7 шт.)
    { n: '🧥 Комбинезон «СЕВА-Пекло»', cat: 'clothes', slot: 'clothes', rank: 4, d: 16, w: 2.6, desc: 'Замкнутый цикл дыхания и усиленный арамид.' },
    { n: '🧥 Плащ из шкуры Рубера', cat: 'clothes', slot: 'clothes', rank: 4, d: 18, w: 2.9, desc: 'Непробиваем для мелких тварей.' },
    { n: '🧥 Тактический костюм Внешников', cat: 'clothes', slot: 'clothes', rank: 4, d: 17, w: 2.1, desc: 'Умная ткань, гасящая кинетический удар.' },
    { n: '🧥 Штурмовой комбинезон «Булат»', cat: 'clothes', slot: 'clothes', rank: 4, d: 19, w: 3.2, desc: 'Поддевается под тяжёлую броню.' },
    { n: '🧥 Костюм-невидимка «Хамелеон»', cat: 'clothes', slot: 'clothes', rank: 4, d: 15, w: 1.8, desc: 'Искажает силуэт в руинах.' },
    { n: '🧥 Термокостюм «Саламандра»', cat: 'clothes', slot: 'clothes', rank: 4, d: 17, w: 2.4, desc: 'Держит жар пожаров Пекла.' },
    { n: '🧥 Мундир ветерана СТИКСа', cat: 'clothes', slot: 'clothes', rank: 4, d: 16, w: 2.2, desc: 'Прошит пластинами карбида бора.' },
    { n: '👢 Экзо-ботинки «Прыгун-4»', cat: 'boots', slot: 'boots', rank: 4, d: 14, w: 1.7, desc: 'Сервоприводы разгружают ноги при беге.' },
    { n: '👢 Сапоги из хитина Рубера', cat: 'boots', slot: 'boots', rank: 4, d: 15, w: 1.5, desc: 'Абсолютная защита голени.' },
    { n: '👢 Штурмовые ботинки Внешников', cat: 'boots', slot: 'boots', rank: 4, d: 14, w: 1.3, desc: 'Магнитные подошвы и кевларовый чулок.' },
    { n: '👢 Берцы «Титан-Пекло»', cat: 'boots', slot: 'boots', rank: 4, d: 16, w: 1.9, desc: 'Неубиваемые тяжёлые ботинки.' },
    { n: '👢 Бесшумные сапоги Скрыта', cat: 'boots', slot: 'boots', rank: 4, d: 13, w: 1.0, desc: 'Поглощают звук шагов.' },
    { n: '👢 Ботинки химзащиты БХ-4', cat: 'boots', slot: 'boots', rank: 4, d: 14, w: 1.6, desc: 'Не разъедаются кислотой Улья.' },
    { n: '👢 Сапоги охотника на Элиту', cat: 'boots', slot: 'boots', rank: 4, d: 15, w: 1.4, desc: 'Сшиты из сухожилий мутантов.' },
    { n: '🎒 Экспедиционный баул Внешников (+40 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 40, w: 1.8, desc: 'Огромный армейский контейнер (+40 кг).' },
    { n: '🎒 Силовой ранец-экзоскелет (+45 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 45, w: 2.2, desc: 'Компенсирует вес груза сервоприводами (+45 кг).' },
    { n: '🎒 Десантный контейнер «Атлант» (+42 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 42, w: 2.0, desc: 'Усиленный титановый каркас (+42 кг).' },
    { n: '🎒 Трофейный мешок из шкуры Рубера (+38 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 38, w: 1.4, desc: 'Лёгкий и бездонный баул (+38 кг).' },
    { n: '🎒 Штурмовой ранец боепитания (+44 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 44, w: 2.1, desc: 'Создан для пулемётчиков Пекла (+44 кг).' },
    { n: '🎒 Гермобаул разведчика Внешников (+39 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 39, w: 1.6, desc: 'Сохраняет припасы в любой среде (+39 кг).' },
    { n: '🎒 Рюкзак «Титан-90» (+46 кг)', cat: 'bag', slot: 'bag', rank: 4, bag: 46, w: 2.3, desc: 'Максимальная вместимость 4-го ранга (+46 кг).' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №15 (БЛОК 15Д): КАНОНИЧЕСКИЙ ПУЛ СНАРЯЖЕНИЯ РАНГА P5 (АБСОЛЮТ УЛЬЯ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_GEAR = STIKS.RANKED_GEAR || {};
  STIKS.RANKED_GEAR[5] = [
    // Огнестрел P5 (1H и 2H) + патроны
    { n: '⚡ Импульсный пистолет Внешников «Искра-5»', cat: 'side', slot: 'side', twoHanded: false, rank: 5, a: 78, cal: '9mm', w: 1.1, desc: 'Одноручный плазменно-кинетический пистолет корпораций (идеален для стрельбы с двух рук).' },
    { n: '🔫 Карманный рельсотрон «Гром-12»', cat: 'side', slot: 'side', twoHanded: false, rank: 5, a: 88, cal: '50bmg', w: 2.0, desc: 'Одноручный магнитный ускоритель тяжёлых сердечников.' },
    { n: '🔫 Автоматический дробовик «Ураган-5» (12к)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 5, a: 105, cal: '12g', w: 4.3, desc: 'Двуручный штурмовой дробовик с барабаном на кумулятивную картечь.' },
    { n: '⚡ Гаусс-винтовка Внешников «Копьё»', cat: 'weapon', slot: 'main', twoHanded: true, rank: 5, a: 125, cal: '762', w: 4.9, desc: 'Двуручная электромагнитная винтовка пробития панциря Скреббера.' },
    { n: '🔫 Крупнокалиберный пулемёт «Корд-М» (12.7)', cat: 'weapon', slot: 'main', twoHanded: true, rank: 5, a: 135, cal: '50bmg', w: 9.5, desc: 'Двуручный ручной пулемёт высшего тира для зачистки Пекла.' },
    { n: '📦 Магнитные сердечники 9мм «Вектор-5»', cat: 'mag', slot: 'mag', rank: 5, cal: '9mm', w: 0.3, q: 30, desc: 'Вольфрамовые иглы 9мм для оружия 5-го ранга.' },
    { n: '📦 Кумулятивная картечь 12к «Аннигилятор»', cat: 'mag', slot: 'mag', rank: 5, cal: '12g', w: 0.5, q: 20, desc: 'Прожигающие заряды 12 калибра.' },
    { n: '📦 Снаряды 7.62 Гаусс-контур (пачка)', cat: 'mag', slot: 'mag', rank: 5, cal: '762', w: 0.5, q: 30, desc: 'Гиперзвуковые сердечники 7.62 мм.' },
    { n: '📦 Бронебойно-разрывные 12.7×108 «Абсолют»', cat: 'mag', slot: 'mag', rank: 5, cal: '50bmg', w: 0.9, q: 20, desc: 'Тяжёлые боеприпасы против Элиты и Скребберов.' },

    // Холодное оружие P5 (7 шт.)
    { n: '🗡️ Клинок из когтя Скреббера', cat: 'melee', slot: 'melee', rank: 5, a: 105, w: 2.1, desc: 'Выточен из главного когтя хозяина Пекла — режет любую броню.' },
    { n: '⚡ Плазменный резак Внешников', cat: 'melee', slot: 'melee', rank: 5, a: 112, w: 1.8, desc: 'Высокотемпературная дуга прожигает хитин за доли секунды.' },
    { n: '🪓 Секира «Погибель Улья»', cat: 'melee', slot: 'melee', rank: 5, a: 118, w: 3.2, desc: 'Двуручный по размаху топор из метеоритного сплава.' },
    { n: '🗡️ Мономолекулярная катана «Зеро»', cat: 'melee', slot: 'melee', rank: 5, a: 110, w: 1.2, desc: 'Лезвие толщиной в один атом.' },
    { n: '🔨 Грави-молот «Сотрясатель»', cat: 'melee', slot: 'melee', rank: 5, a: 124, w: 4.0, desc: 'В момент удара генерирует гравитационный импульс.' },
    { n: '⚔️ Парные клинки Альфа-Элиты', cat: 'melee', slot: 'melee', rank: 5, a: 108, w: 1.6, desc: 'Скованы из реберных лезвий высших мутантов.' },
    { n: '🗡️ Кинжал-аннигилятор «Последний довод»', cat: 'melee', slot: 'melee', rank: 5, a: 106, w: 0.9, desc: 'Сверхлёгкий клинок с резонансным сердечником.' },

    // Броня P5 (7 шт.) и Щиты P5 (2 шт.)
    { n: '🛡️ Броня Внешников «Эгида-5»', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 115, w: 10.5, desc: 'Композитная броня высшего тира с энергопоглощением.' },
    { n: '🛡️ Экзоброня «Титан-Омега»', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 125, bag: 25, w: 14.0, desc: 'Тяжёлый силовой доспех (+125 защита, +25 кг груза).' },
    { n: '🛡️ Панцирь из хитина Скреббера', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 130, w: 11.2, desc: 'Непробиваемая органика высшего хищника Улья.' },
    { n: '🛡️ Нано-кираса «Призрак-5»', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 110, w: 7.5, desc: 'Сверхлёгкая самовосстанавливающаяся броня.' },
    { n: '🛡️ Штурмовой скафандр «Абсолют»', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 120, w: 11.8, desc: 'Полная изоляция от любых угроз кластера.' },
    { n: '🛡️ Доспех Джаггернаута Пекла', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 135, w: 16.0, desc: 'Несокрушимая крепость на ногах.' },
    { n: '🛡️ Боевой корсет «Валькирия-Омега»', cat: 'armor', slot: 'armor', rank: 5, cls: 5, d: 112, w: 8.0, desc: 'Элитный лёгкий доспех для скоростного боя.' },
    { n: '🛡️ Энерго-щит Внешников «Бастион-5»', cat: 'armor', slot: 'side', rank: 5, d: 85, w: 6.5, desc: 'Силовой щит 5-го ранга в левую руку.' },
    { n: '🛡️ Щит из лобной кости Скреббера', cat: 'armor', slot: 'side', rank: 5, d: 90, w: 8.2, desc: 'Абсолютная защита от когтей и пуль в ближнем бою.' },

    // Одежда P5 (7 шт.), Обувь P5 (7 шт.), Рюкзаки P5 (7 шт.)
    { n: '🧥 Нано-комбинезон Внешников «Сфера-5»', cat: 'clothes', slot: 'clothes', rank: 5, d: 32, w: 2.0, desc: 'Адаптивная ткань высшего ранга.' },
    { n: '🧥 Мантия из шкуры Скреббера', cat: 'clothes', slot: 'clothes', rank: 5, d: 35, w: 2.8, desc: 'Не рвётся, не горит и отпугивает мелких тварей.' },
    { n: '🧥 Термо-костюм «Феникс-5»', cat: 'clothes', slot: 'clothes', rank: 5, d: 30, w: 2.2, desc: 'Поддерживает идеальный микроклимат в Пекле.' },
    { n: '🧥 Штурмовой поддоспешник «Омега»', cat: 'clothes', slot: 'clothes', rank: 5, d: 34, w: 2.9, desc: 'Карбоновая сетка с гелевой амортизацией.' },
    { n: '🧥 Костюм стелс-разведки «Фантом»', cat: 'clothes', slot: 'clothes', rank: 5, d: 28, w: 1.5, desc: 'Почти невесомый тактический костюм.' },
    { n: '🧥 Плащ Повелителя Кластера', cat: 'clothes', slot: 'clothes', rank: 5, d: 33, w: 2.5, desc: 'Символ абсолютного выжившего СТИКСа.' },
    { n: '🧥 Био-костюм симбионта Улья', cat: 'clothes', slot: 'clothes', rank: 5, d: 36, w: 2.4, desc: 'Живая ткань, срастающаяся с владельцем.' },
    { n: '👢 Грави-ботинки Внешников «Вихрь-5»', cat: 'boots', slot: 'boots', rank: 5, d: 28, w: 1.4, desc: 'Гасят инерцию и ускоряют шаг.' },
    { n: '👢 Сапоги из хитина Скреббера', cat: 'boots', slot: 'boots', rank: 5, d: 30, w: 1.6, desc: 'Абсолютная защита ног.' },
    { n: '👢 Нано-берцы «Абсолют»', cat: 'boots', slot: 'boots', rank: 5, d: 27, w: 1.2, desc: 'Сверхпрочные и бесшумные ботинки.' },
    { n: '👢 Штурмовые боты «Титан-5»', cat: 'boots', slot: 'boots', rank: 5, d: 32, w: 2.0, desc: 'Утяжелённые ботинки для таранного боя.' },
    { n: '👢 Сапоги-скороходы Пекла', cat: 'boots', slot: 'boots', rank: 5, d: 26, w: 1.0, desc: 'Минимальный вес и максимальное сцепление.' },
    { n: '👢 Био-сапоги симбионта', cat: 'boots', slot: 'boots', rank: 5, d: 29, w: 1.3, desc: 'Адаптируются под любой рельеф.' },
    { n: '👢 Ботинки элитного рейдера «Зенит»', cat: 'boots', slot: 'boots', rank: 5, d: 28, w: 1.4, desc: 'Вершина обувного инженерного искусства.' },
    { n: '🎒 Грави-ранец Внешников (+65 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 65, w: 1.4, desc: 'Снижает вес содержимого гравитационным полем (+65 кг).' },
    { n: '🎒 Пространственный контейнер «Омега» (+75 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 75, w: 1.8, desc: 'Аномальный ранец высшего ранга (+75 кг).' },
    { n: '🎒 Экспедиционный баул Пекла (+60 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 60, w: 1.6, desc: 'Неубиваемый контейнер для трофеев (+60 кг).' },
    { n: '🎒 Силовой рюкзак «Атлант-5» (+70 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 70, w: 2.0, desc: 'Сервоприводы берут нагрузку на себя (+70 кг).' },
    { n: '🎒 Трофейный кокон Скреббера (+68 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 68, w: 1.5, desc: 'Бездонный органический мешок (+68 кг).' },
    { n: '🎒 Тактический ранец «Абсолют» (+62 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 62, w: 1.5, desc: 'Идеальный баланс объёма и эргономики (+62 кг).' },
    { n: '🎒 Грузовой модуль корпорации (+80 кг)', cat: 'bag', slot: 'bag', rank: 5, bag: 80, w: 2.2, desc: 'Максимальная вместимость во вселенной СТИКСа (+80 кг).' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №16 (БЛОК 16А): ПРОВИЗИЯ И РАСХОДНИКИ РАНГОВ P1–P3 (60% ПУЛА ЛУТА)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_SUPPLIES = STIKS.RANKED_SUPPLIES || { 1: [], 2: [], 3: [], 4: [], 5: [] };

  STIKS.RANKED_SUPPLIES[1] = [
    { n: '🍜 Лапша «Доширак» (говядина)', cat: 'supply', slot: 'use', rank: 1, food: 18, water: -3, w: 0.12, desc: 'Сухой брикет лапши со специями. Можно хрустеть всухомятку (+18 Сытость, -3 Жажда).' },
    { n: '🥪 Бутерброд с варёной колбасой', cat: 'supply', slot: 'use', rank: 1, food: 22, w: 0.18, desc: 'Чуть подсохший сэндвич из рюкзака жителя кластера (+22 Сытость).' },
    { n: '🥔 Чипсы «Московский картофель» (краб)', cat: 'supply', slot: 'use', rank: 1, food: 14, water: -4, w: 0.15, desc: 'Хрустящие солёные чипсы из разграбленного ларька (+14 Сытость, -4 Жажда).' },
    { n: '🍪 Галеты армейские «Поход»', cat: 'supply', slot: 'use', rank: 1, food: 16, w: 0.12, desc: 'Твёрдое пресное печенье, не портится месяцами (+16 Сытость).' },
    { n: '🍫 Батончик «Степ» с арахисом', cat: 'supply', slot: 'use', rank: 1, food: 15, stamina: 12, w: 0.08, desc: 'Сладкая нуга и орехи для быстрого рывка (+15 Сытость, +12 Бодрость).' },
    { n: '🥫 Килька в томатном соусе', cat: 'supply', slot: 'use', rank: 1, food: 24, water: 4, w: 0.28, desc: 'Классическая жестянка из продмага (+24 Сытость, +4 Жажда).' },
    { n: '🥫 Тушёнка говяжья ГОСТ', cat: 'supply', slot: 'use', rank: 1, food: 32, w: 0.38, desc: 'Настоящее мясо с жирком — мечта новичка (+32 Сытость).' },
    { n: '🌭 Сосиска в тесте из буфета', cat: 'supply', slot: 'use', rank: 1, food: 20, w: 0.16, desc: 'Свежая выпечка, затянутая в кластер при перезагрузке (+20 Сытость).' },
    { n: '💧 Бутылка воды «Святой Источник» 0.5л', cat: 'supply', slot: 'use', rank: 1, water: 28, w: 0.52, desc: 'Чистая питьевая вода без примеси спор (+28 Жажда).' },
    { n: '🧃 Сок «Добрый» яблочный 0.33л', cat: 'supply', slot: 'use', rank: 1, water: 22, stamina: 8, w: 0.36, desc: 'Сладкий пакетированный сок (+22 Жажда, +8 Бодрость).' },
    { n: '🥤 Лимонад «Буратино» в стекле', cat: 'supply', slot: 'use', rank: 1, water: 24, stamina: 6, w: 0.65, desc: 'Газировка с резким вкусом детства (+24 Жажда, +6 Бодрость).' },
    { n: '⚡ Энергетик «Flash Up» 0.45л', cat: 'supply', slot: 'use', rank: 1, water: 16, stamina: 26, w: 0.48, desc: 'Таурин и кофеин против сонливости (+16 Жажда, +26 Бодрость).' },
    { n: '🍾 Чекушка водки «Беленькая» (алкоголь)', cat: 'supply', slot: 'use', rank: 1, alcohol: true, spi: 2, water: -5, w: 0.35, desc: 'Чистый 40% алкоголь — подходит для варки «Живчика» (+2 Дух).' },
    { n: '🍺 Банка светлого пива «Балтика-3» (алкоголь)', cat: 'supply', slot: 'use', rank: 1, alcohol: true, water: 12, stamina: -4, w: 0.52, desc: 'Слабый алкоголь для снятия мандража (+12 Жажда).' },
    { n: '🩹 Бинт марлевый стерильный', cat: 'med', rank: 1, heal: 18, w: 0.08, desc: 'Простая перевязка царапин и укусов (+18 ОЗ).' },
    { n: '💊 Аптечка автомобильная ФЭСТ', cat: 'med', rank: 1, heal: 34, w: 0.45, desc: 'Базовый набор перевязочных средств и антисептиков (+34 ОЗ).' },
    { n: '💊 Таблетки «Цитрамон-П»', cat: 'med', rank: 1, heal: 14, stamina: 14, w: 0.05, desc: 'Снимает головную боль от гула сирены (+14 ОЗ, +14 Бодрость).' }
  ];

  STIKS.RANKED_SUPPLIES[2] = [
    { n: '🍜 Лапша «Чан Рамён» острая', cat: 'supply', slot: 'use', rank: 2, food: 36, stamina: 12, w: 0.16, desc: 'Сытная корейская лапша с острым бульоном (+36 Сытость, +12 Бодрость).' },
    { n: '🥪 Клубный сэндвич с курицей и беконом', cat: 'supply', slot: 'use', rank: 2, food: 42, water: 5, w: 0.25, desc: 'Трёхслойный бутерброд в герметичной упаковке (+42 Сытость, +5 Жажда).' },
    { n: '🥔 Чипсы Pringles «Сметана и лук»', cat: 'supply', slot: 'use', rank: 2, food: 28, stamina: 10, w: 0.22, desc: 'Тубус с целыми ломтиками картофеля (+28 Сытость, +10 Бодрость).' },
    { n: '🍱 Армейский сухпаёк ИРП-П', cat: 'supply', slot: 'use', rank: 2, food: 55, water: 20, stamina: 18, w: 1.2, desc: 'Индивидуальный рацион питания на сутки (+55 Сытость, +20 Жажда, +18 Бодрость).' },
    { n: '🥫 Свинина тушёная «Главпродукт Экстра»', cat: 'supply', slot: 'use', rank: 2, food: 48, w: 0.42, desc: 'Крупные куски мяса без жира (+48 Сытость).' },
    { n: '🍫 Протеиновый батончик «Геркулес»', cat: 'supply', slot: 'use', rank: 2, food: 26, stamina: 24, w: 0.10, desc: 'Концентрат белка и углеводов для рейдеров (+26 Сытость, +24 Бодрость).' },
    { n: '🧀 Плавленый сыр «Дружба» и багет', cat: 'supply', slot: 'use', rank: 2, food: 34, w: 0.26, desc: 'Сытный перекус в укрытии (+34 Сытость).' },
    { n: '💧 Армейская фляга с фильтрованной водой', cat: 'supply', slot: 'use', rank: 2, water: 45, stamina: 12, w: 0.65, desc: 'Очищенная вода с минералами (+45 Жажда, +12 Бодрость).' },
    { n: '⚡ Энергетик «Red Bull» 0.35л', cat: 'supply', slot: 'use', rank: 2, water: 24, stamina: 42, w: 0.38, desc: 'Мощный заряд бодрости перед рывком (+24 Жажда, +42 Бодрость).' },
    { n: '☕ Термос с крепким сладким чаем', cat: 'supply', slot: 'use', rank: 2, water: 38, stamina: 22, w: 0.75, desc: 'Согревает и восстанавливает силы (+38 Жажда, +22 Бодрость).' },
    { n: '🧪 Фляга медицинского спирта 96% (алкоголь)', cat: 'supply', slot: 'use', rank: 2, alcohol: true, hp: 8, spi: 3, w: 0.3, desc: 'Чистейший спирт для дезинфекции и варки «Живчика» (+8 ОЗ, +3 Дух).' },
    { n: '🥃 Бутылка виски «Jack Daniels» (алкоголь)', cat: 'supply', slot: 'use', rank: 2, alcohol: true, stamina: 20, spi: 4, w: 0.75, desc: 'Благородный напиток старого мира (+20 Бодрость, +4 Дух).' },
    { n: '💉 Армейская аптечка АИ-2', cat: 'med', rank: 2, heal: 65, stamina: 20, w: 0.35, desc: 'Оранжевый пенал с обезболивающим и радиопротектором (+65 ОЗ, +20 Бодрость).' },
    { n: '🩹 Гемостатическая губка «Целокс»', cat: 'med', rank: 2, heal: 52, w: 0.12, desc: 'Мгновенно сворачивает кровь при глубоких ранах (+52 ОЗ).' },
    { n: '💊 Стимулятор «Адреналин-Лайт»', cat: 'med', rank: 2, heal: 40, stamina: 35, w: 0.1, desc: 'Шприц-тюбик для экстренного выхода из боя (+40 ОЗ, +35 Бодрость).' }
  ];

  STIKS.RANKED_SUPPLIES[3] = [
    { n: '🍜 Рамен-бокс «Императорский» с мясом', cat: 'supply', slot: 'use', rank: 3, food: 68, water: 15, stamina: 20, w: 0.35, desc: 'Саморазогревающийся контейнер с лапшой и говядиной (+68 Сытость, +15 Жажда, +20 Бодрость).' },
    { n: '🥪 Вакуумный пай-сэндвич спецназа', cat: 'supply', slot: 'use', rank: 3, food: 62, stamina: 25, w: 0.3, desc: 'Высококалорийный сэндвич длительного хранения (+62 Сытость, +25 Бодрость).' },
    { n: '🥔 Картофельные снеки с трюфелем «Элит»', cat: 'supply', slot: 'use', rank: 3, food: 48, spi: 3, w: 0.25, desc: 'Редкий деликатес для ценителей старого мира (+48 Сытость, +3 Дух).' },
    { n: '🍱 Усиленный рацион ВДВ (ИРП-Б)', cat: 'supply', slot: 'use', rank: 3, food: 85, water: 40, stamina: 35, w: 1.4, desc: 'Полный боевой рацион с шоколадом и изотоником (+85 Сытость, +40 Жажда, +35 Бодрость).' },
    { n: '🥩 Вяленое мясо Джампера со специями', cat: 'supply', slot: 'use', rank: 3, food: 75, hp: 15, w: 0.45, desc: 'Питательная вяленая вырезка, богатая белком Улья (+75 Сытость, +15 ОЗ).' },
    { n: '💧 Изотоник «Гидра-3» с электролитами', cat: 'supply', slot: 'use', rank: 3, water: 70, stamina: 35, w: 0.55, desc: 'Мгновенно восстанавливает водно-солевой баланс (+70 Жажда, +35 Бодрость).' },
    { n: '⚡ Боевой стимулятор «Берсерк-3»', cat: 'supply', slot: 'use', rank: 3, water: 30, stamina: 65, w: 0.25, desc: 'Концентрат гуараны и ноотропов (+30 Жажда, +65 Бодрость).' },
    { n: '🍷 Коньяк «Арарат 15 лет» (алкоголь)', cat: 'supply', slot: 'use', rank: 3, alcohol: true, spi: 6, stamina: 25, w: 0.7, desc: 'Выдержанный коньяк — идеален для элитного «Живчика» (+6 Дух, +25 Бодрость).' },
    { n: '💉 Тактическая аптечка IFAK-Pro', cat: 'med', rank: 3, heal: 130, stamina: 35, w: 0.5, desc: 'Профессиональный травматологический набор (+130 ОЗ, +35 Бодрость).' },
    { n: '🧬 Инъектор «Регенератор-М»', cat: 'med', rank: 3, heal: 155, stamina: 40, mana: 15, w: 0.2, desc: 'Сыворотка на споровом экстракте (+155 ОЗ, +40 Бодрость, +15 Маны).' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №16 (БЛОК 16Б): ПРОВИЗИЯ P4–P5 И ЕДИНЫЙ ГЕНЕРАТОР ЛУТА ПО РАНГАМ P1–P5
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_SUPPLIES = STIKS.RANKED_SUPPLIES || { 1: [], 2: [], 3: [], 4: [], 5: [] };

  STIKS.RANKED_SUPPLIES[4] = [
    { n: '🍱 Экспедиционный рацион Внешников (МРЕ-4)', cat: 'supply', slot: 'use', rank: 4, food: 120, water: 65, stamina: 55, w: 0.9, desc: 'Высококалорийный рацион корпораций с саморазогревом (+120 Сытость, +65 Жажда, +55 Бодрость).' },
    { n: '🍜 Нано-лапша «Синтез-4» с экстрактом Улья', cat: 'supply', slot: 'use', rank: 4, food: 105, hp: 35, stamina: 40, w: 0.25, desc: 'Мгновенно восстанавливает силы и затягивает раны (+105 Сытость, +35 ОЗ, +40 Бодрость).' },
    { n: '🥪 Концентрат-сэндвич «Омега-Бургер»', cat: 'supply', slot: 'use', rank: 4, food: 110, stamina: 45, w: 0.3, desc: 'Питательный брикет с аминокислотами (+110 Сытость, +45 Бодрость).' },
    { n: '🥔 Кристалл-чипсы из спорового клубня', cat: 'supply', slot: 'use', rank: 4, food: 85, mana: 20, w: 0.2, desc: 'Хрустящие ломтики редкого корнеплода Улья (+85 Сытость, +20 Маны).' },
    { n: '🥩 Стейк из филе Рубера горячего копчения', cat: 'supply', slot: 'use', rank: 4, food: 130, hp: 45, w: 0.6, desc: 'Деликатес высшего уровня, дающий звериную сытость (+130 Сытость, +45 ОЗ).' },
    { n: '💧 Крио-фляга «Роса Кластера»', cat: 'supply', slot: 'use', rank: 4, water: 110, stamina: 50, mana: 15, w: 0.5, desc: 'Чистейшая конденсатная вода с электролитами (+110 Жажда, +50 Бодрость, +15 Маны).' },
    { n: '⚡ Инъектор «Гипер-Драйв 4»', cat: 'supply', slot: 'use', rank: 4, water: 50, stamina: 100, w: 0.2, desc: 'Полностью снимает усталость в Пекле (+50 Жажда, +100 Бодрость).' },
    { n: '🥃 Абсент Внешников «Зелёная Фея» 75% (алкоголь)', cat: 'supply', slot: 'use', rank: 4, alcohol: true, spi: 10, mana: 25, w: 0.5, desc: 'Сверхчистый спиртовой дистиллят для лучшего «Живчика» (+10 Дух, +25 Маны).' },
    { n: '🧪 Эликсир «Живая кровь Улья»', cat: 'med', rank: 4, heal: 260, stamina: 60, mana: 30, w: 0.3, desc: 'Редчайший состав Внешников (+260 ОЗ, +60 Бодрость, +30 Маны).' },
    { n: '💉 Нано-медкит «Спасатель-4»', cat: 'med', rank: 4, heal: 220, stamina: 45, w: 0.4, desc: 'Автоматический инъектор регенерации тканей (+220 ОЗ, +45 Бодрость).' }
  ];

  STIKS.RANKED_SUPPLIES[5] = [
    { n: '🍱 Амброзия Внешников (рацион P5)', cat: 'supply', slot: 'use', rank: 5, food: 220, water: 120, stamina: 100, hp: 80, w: 0.6, desc: 'Абсолютный рацион корпораций: насыщает и лечит (+220 Сытость, +120 Жажда, +100 Бодрость, +80 ОЗ).' },
    { n: '🍜 Золотой Рамен Скреббера', cat: 'supply', slot: 'use', rank: 5, food: 200, mana: 50, stamina: 80, w: 0.3, desc: 'Легендарное блюдо мастеров Пекла (+200 Сытость, +80 Бодрость, +50 Маны).' },
    { n: '🥪 Сэндвич «Сердце Кластера»', cat: 'supply', slot: 'use', rank: 5, food: 190, hp: 90, w: 0.35, desc: 'Концентрат чистой энергии жизни (+190 Сытость, +90 ОЗ).' },
    { n: '🥔 Золотые чипсы «Пекло-Кранч»', cat: 'supply', slot: 'use', rank: 5, food: 160, spi: 12, mana: 40, w: 0.2, desc: 'Хрустящий деликатес с пыльцой редких спор (+160 Сытость, +12 Дух, +40 Маны).' },
    { n: '💧 Эссенция Первоисточника Улья', cat: 'supply', slot: 'use', rank: 5, water: 200, stamina: 100, mana: 60, w: 0.4, desc: 'Живая вода аномалии (+200 Жажда, +100 Бодрость, +60 Маны).' },
    { n: '🍾 Нектар Внешников «Абсолют-99» (алкоголь)', cat: 'supply', slot: 'use', rank: 5, alcohol: true, spi: 15, mana: 50, w: 0.4, desc: 'Высший спиртовой концентрат для варки «Живчика» (+15 Дух, +50 Маны).' },
    { n: '💎 Ампула «Феникс-5»', cat: 'med', rank: 5, heal: 500, stamina: 100, mana: 60, w: 0.2, desc: 'Мгновенная регенерация тканей высшего ранга (+500 ОЗ, +100 Бодрость, +60 Маны).' },
    { n: '🧬 Реаниматор корпораций «Омега-Мед»', cat: 'med', rank: 5, heal: 450, stamina: 100, w: 0.3, desc: 'Полевой комплекс полного восстановления (+450 ОЗ, +100 Бодрость).' }
  ];

  // 1. Определение целевого ранга локации (start -> строго P1)
  STIKS.getSessionLootRank = function() {
    const s = this.db && this.db.session;
    const dk = String((s && s.diffKey) || 'start').toLowerCase();
    if (dk === 'start') return 1;
    if (dk === 'easy' || dk === 'junkyard' || dk === 'cemetery') return 2;
    if (dk === 'norm' || dk === 'mid' || dk === 'far1') return 3;
    if (dk === 'hard' || dk === 'far2') return 4;
    if (dk === 'hell') return Math.random() < 0.80 ? 4 : 5;
    return 1;
  };

  // 2. Генератор лута из зафиксированных каталогов P1–P5 (60% провизия/расходники, 40% оружие/броня/патроны)
  STIKS.genClusterItem = function(cat, domCal) {
    const targetRank = this.getSessionLootRank();
    const gearPool = (this.RANKED_GEAR && this.RANKED_GEAR[targetRank]) || (this.RANKED_GEAR && this.RANKED_GEAR[1]) || [];
    const supPool = (this.RANKED_SUPPLIES && this.RANKED_SUPPLIES[targetRank]) || (this.RANKED_SUPPLIES && this.RANKED_SUPPLIES[1]) || [];

    // 10% шанс на архетипный амулет позора (на стартовой локации только P1-P2)
    if (Array.isArray(this.ARCH_SHAME_AMULETS) && Math.random() < 0.10) {
      const shPool = this.ARCH_SHAME_AMULETS.filter(x => (x.rank || 1) <= Math.max(2, targetRank));
      if (shPool.length) {
        const sh = shPool[Math.floor(Math.random() * shPool.length)];
        return Object.assign({}, sh, { q: 1 });
      }
    }

    // 60% шанс выпадения еды, напитков, алкоголя или медицины выбранного ранга
    if (cat === 'supply' || Math.random() < 0.60) {
      if (supPool.length) {
        const pick = supPool[Math.floor(Math.random() * supPool.length)];
        return Object.assign({}, pick, { q: pick.q || 1 });
      }
    }

    // Оружие + патроны нужного калибра
    if (cat === 'weapon') {
      const weapons = gearPool.filter(x => ['main', 'side', 'melee'].includes(x.slot) && !/щит/.test(String(x.n || '').toLowerCase()));
      const ammos = gearPool.filter(x => x.slot === 'mag');
      if (ammos.length && Math.random() < 0.45) {
        const aPick = ammos[Math.floor(Math.random() * ammos.length)];
        return Object.assign({}, aPick, { q: aPick.q || 10 });
      }
      if (weapons.length) {
        const wPick = weapons[Math.floor(Math.random() * weapons.length)];
        return Object.assign({}, wPick, { q: 1 });
      }
    }

    // Броня, щиты, одежда, обувь, рюкзаки
    const armors = gearPool.filter(x => ['armor', 'clothes', 'boots', 'bag'].includes(x.slot) || /щит/.test(String(x.n || '').toLowerCase()));
    if (armors.length) {
      const gPick = armors[Math.floor(Math.random() * armors.length)];
      return Object.assign({}, gPick, { q: 1 });
    }

    return supPool.length ? Object.assign({}, supPool[0], { q: 1 }) : { n: '🍜 Лапша «Доширак»', cat: 'supply', slot: 'use', rank: 1, food: 18, w: 0.12, q: 1 };
  };

  // 3. Обновление ассортимента Лавки из зафиксированных каталогов P1–P5 по уровню бойца
  const prevEnsureStock = STIKS.ensureTraderStock.bind(STIKS);
  STIKS.ensureTraderStock = function(hr) {
    const stock = prevEnsureStock(hr);
    if (!hr || !Array.isArray(stock)) return stock;

    const lvl = Number(hr.lvl || 0);
    const maxR = lvl >= 45 ? 5 : (lvl >= 30 ? 4 : (lvl >= 15 ? 3 : (lvl >= 5 ? 2 : 1)));
    const minR = Math.max(1, maxR - 1);

    if (hr._rankedStockLvl === lvl && hr._rankedStockBuilt && stock.length >= 8) {
      return stock;
    }

    const gearCandidates = [];
    const supCandidates = [];
    for (let r = minR; r <= maxR; r++) {
      (this.RANKED_GEAR[r] || []).forEach(x => gearCandidates.push(x));
      (this.RANKED_SUPPLIES[r] || []).forEach(x => supCandidates.push(x));
    }

    const newStock = [];
    const shuffledGear = gearCandidates.sort(() => Math.random() - 0.5).slice(0, 6);
    const shuffledSup = supCandidates.sort(() => Math.random() - 0.5).slice(0, 6);
    shuffledGear.forEach(x => newStock.push(Object.assign({ q: x.q || 1 }, x)));
    shuffledSup.forEach(x => newStock.push(Object.assign({ q: x.q || 1 }, x)));

    // Добавляем Горох и редкий Жемчуг
    newStock.push({ n: '🫛 Горох Улья (субстрат)', cat: 'supply', slot: 'use', rank: 2, isPeas: true, price: 20, w: 0, q: 1, desc: 'Безопасно усиливает случайный Дар (+1 ур. до 3 шт./ур.).' });
    if (Math.random() < (hr.isKvaz ? 0.18 : 0.10)) {
      newStock.push({ n: '⚫ Чёрный жемчуг Улья', cat: 'supply', slot: 'use', rank: 3, pearl: 'black', price: 1000, w: 0.1, q: 1, desc: 'Пробуждает или усиливает Дар на +10 ур. (риск мутации).' });
    }
    if (Math.random() < (hr.isKvaz ? 0.10 : 0.05)) {
      newStock.push({ n: '🔴 Красный жемчуг Улья', cat: 'supply', slot: 'use', rank: 3, pearl: 'red', price: 3000, w: 0.1, q: 1, desc: 'Усиливает Дар на +5 ур. (низкий риск мутации).' });
    }
    if (hr.isKvaz) {
      newStock.push({ n: '⚪ Белый жемчуг Улья', cat: 'supply', slot: 'use', rank: 5, pearl: 'white', price: 1000000, w: 0.1, q: 1, desc: 'Очищает кровь от мутации с сохранением всей силы + Дар 30 ур.' });
    }

    hr.traderStock = newStock;
    hr.traderStockLvl = lvl;
    hr._rankedStockLvl = lvl;
    hr._rankedStockBuilt = true;
    return hr.traderStock;
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №18: ЗАЧИСТКА ОБЩИХ АМУЛЕТОВ ПОЗОРА И ПОЛНЫЙ НАБОР ПОД ВСЕ 20 ВАРИАНТОВ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  const AUD = global.BSIM_AUDIO;
  if (!STIKS) return;

  STIKS.ARCH_SHAME_AMULETS = Array.isArray(STIKS.ARCH_SHAME_AMULETS) ? STIKS.ARCH_SHAME_AMULETS : [];

  // Добавляем 3 уникальных амулета для Легендарных Квазов (М/Ж) и Легендарного Заражённого (итого ровно 20)
  const EXTRA_LEGEND_AMULETS = [
    {
      id: 'am_leg_kvaz_m',
      req: 'legend_kvaz_m',
      n: '🩲 Легендарные кружевные стринги XXXL «Гроза Пекла»',
      cat: 'talisman', slot: 'talisman', shame: true, rank: 5, str: 6, end: 4, spi: -3, w: 0.2, trig: 'start',
      desc: 'Ажурные стринги гигантского размера, натянутые поверх мускулистых бёдер.',
      log: 'Легендарный Кваз с победным рёвом поправляет ажурные стринги XXXL и бьёт себя в грудь. Самый матёрый враг впадает в ступор от абсурда!'
    },
    {
      id: 'am_leg_kvaz_f',
      req: 'legend_kvaz_f',
      n: '👙 Легендарный пуш-ап от Версаче со стразами',
      cat: 'talisman', slot: 'talisman', shame: true, rank: 5, str: 5, agi: 5, spi: -3, w: 0.3, trig: 'start',
      desc: 'Гламурный лифчик из старого бутика, с трудом натянутый поверх мощного панциря Квазихи.',
      log: 'Легендарная Квазиха гордо расправляет плечи, демонстрируя гламурный пуш-ап от Версаче со стразами. Самый матёрый враг застывает в шоке и теряет боевой дух!'
    },
    {
      id: 'am_leg_z',
      req: 'legend_z',
      n: '🎀 Огромный атласный бант «Зайка Апокалипсиса»',
      cat: 'talisman', slot: 'talisman', shame: true, rank: 5, agi: 6, spd: 4, spi: -3, w: 0.2, trig: 'hit',
      desc: 'Нежно-розовый бант на хитиновом гребне вершины пищевой цепи.',
      log: 'Удар задевает нежно-розовый бант на голове Легендарного Заражённого! В приступе лютой ярости вершина Улья обрушивает на обидчика шквал когтей!'
    }
  ];

  EXTRA_LEGEND_AMULETS.forEach(am => {
    const idx = STIKS.ARCH_SHAME_AMULETS.findIndex(x => x && x.id === am.id);
    if (idx !== -1) STIKS.ARCH_SHAME_AMULETS[idx] = am;
    else STIKS.ARCH_SHAME_AMULETS.push(am);
  });

  // Полностью заменяем старые общие SHAME_CARDS только на 20 архетипных амулетов
  STIKS.SHAME_CARDS = STIKS.ARCH_SHAME_AMULETS;

  // Проверка совместимости амулета для всех 20 вариантов
  STIKS.canWearArchAmulet = function(hero, it) {
    if (!it || !it.req) return true;
    if (!hero) return false;
    const fem = this.isFem(hero);
    const isLegZ = Boolean(hero.arch === 'legend_z' || (hero.isLegendary && (hero.asInfected || hero.isInfected) && !hero.isKvaz));
    const isInf = Boolean((hero.asInfected || hero.isInfected || hero.arch === 'infected') && !hero.isKvaz && !isLegZ);
    const isKvaz = Boolean(hero.isKvaz || hero.arch === 'legend_kvaz_m' || hero.arch === 'legend_kvaz_f');
    const isLegKvaz = Boolean(isKvaz && (hero.isLegendary || hero.arch === 'legend_kvaz_m' || hero.arch === 'legend_kvaz_f'));
    const isLegHum = Boolean(hero.isLegendary && !isInf && !isKvaz && !isLegZ);

    if (it.req === 'legend_z') return isLegZ;
    if (it.req === 'infected') return isInf;
    if (it.req === 'legend_kvaz_m') return isLegKvaz && !fem;
    if (it.req === 'legend_kvaz_f') return isLegKvaz && fem;
    if (it.req === 'kvaz') return isKvaz && !isLegKvaz;
    if (it.req === 'legend_m') return isLegHum && !fem;
    if (it.req === 'legend_f') return isLegHum && fem;
    if (isInf || isKvaz || isLegZ) return false;
    return hero.arch === it.req;
  };

  // Вычищаем старые общие амулеты без req из инвентарей, тайников и Лавки
  const FORBIDDEN_COMMON_NAMES = ['дуршлаг', 'кружевные труселя', 'ободок с розовыми', 'надувной круг', 'слюнявчик', 'ошейник с бубенчиком', 'корона из фольги'];
  function isOldCommonShame(it) {
    if (!it) return false;
    if (it.shame && !it.req) return true;
    const nm = String(it.n || it.name || '').toLowerCase();
    return FORBIDDEN_COMMON_NAMES.some(bad => nm.includes(bad));
  }

  if (STIKS.db && STIKS.db.families) {
    Object.keys(STIKS.db.families).forEach(fam => {
      (STIKS.db.families[fam] || []).forEach(hr => {
        if (!hr) return;
        if (Array.isArray(hr.inv)) hr.inv = hr.inv.filter(it => !isOldCommonShame(it));
        if (Array.isArray(hr.stash)) hr.stash = hr.stash.filter(it => !isOldCommonShame(it));
        if (Array.isArray(hr.traderStock)) hr.traderStock = hr.traderStock.filter(it => !isOldCommonShame(it));
        if (hr.slots && hr.slots.talisman && isOldCommonShame(hr.slots.talisman)) hr.slots.talisman = null;
      });
    });
  }

  // Генератор лута (только из 20 именных амулетов позора + каталоги P1–P5)
  STIKS.genClusterItem = function(cat, domCal) {
    const targetRank = this.getSessionLootRank ? this.getSessionLootRank() : 1;
    const gearPool = (this.RANKED_GEAR && this.RANKED_GEAR[targetRank]) || (this.RANKED_GEAR && this.RANKED_GEAR[1]) || [];
    const supPool = (this.RANKED_SUPPLIES && this.RANKED_SUPPLIES[targetRank]) || (this.RANKED_SUPPLIES && this.RANKED_SUPPLIES[1]) || [];

    if (Array.isArray(this.ARCH_SHAME_AMULETS) && Math.random() < 0.10) {
      const shPool = this.ARCH_SHAME_AMULETS.filter(x => x && x.req && (x.rank || 1) <= Math.max(2, targetRank));
      if (shPool.length) {
        const sh = shPool[Math.floor(Math.random() * shPool.length)];
        return Object.assign({}, sh, { q: 1 });
      }
    }

    if (cat === 'supply' || Math.random() < 0.60) {
      if (supPool.length) {
        const pick = supPool[Math.floor(Math.random() * supPool.length)];
        return Object.assign({}, pick, { q: pick.q || 1 });
      }
    }

    if (cat === 'weapon') {
      const weapons = gearPool.filter(x => ['main', 'side', 'melee'].includes(x.slot) && !/щит/.test(String(x.n || '').toLowerCase()));
      const ammos = gearPool.filter(x => x.slot === 'mag');
      if (ammos.length && Math.random() < 0.45) {
        const aPick = ammos[Math.floor(Math.random() * ammos.length)];
        return Object.assign({}, aPick, { q: aPick.q || 10 });
      }
      if (weapons.length) {
        const wPick = weapons[Math.floor(Math.random() * weapons.length)];
        return Object.assign({}, wPick, { q: 1 });
      }
    }

    const armors = gearPool.filter(x => ['armor', 'clothes', 'boots', 'bag'].includes(x.slot) || /щит/.test(String(x.n || '').toLowerCase()));
    if (armors.length) {
      const gPick = armors[Math.floor(Math.random() * armors.length)];
      return Object.assign({}, gPick, { q: 1 });
    }

    return supPool.length ? Object.assign({}, supPool[0], { q: 1 }) : { n: '🍜 Лапша «Доширак»', cat: 'supply', slot: 'use', rank: 1, food: 18, w: 0.12, q: 1 };
  };

  // Боевые триггеры для 3 новых легендарных амулетов
  if (CORE && UI) {
    const fireNewLegendAmulet = (st, phase) => {
      if (!st || st.finished || !st.player || !st.player.heroRef) return;
      const hero = st.player.heroRef;
      const tal = hero.slots && hero.slots.talisman;
      if (!tal || !['am_leg_kvaz_m', 'am_leg_kvaz_f', 'am_leg_z'].includes(tal.id) || tal.trig !== phase) return;
      if (!STIKS.canWearArchAmulet(hero, tal) || Math.random() >= 0.25) return;

      const alive = (st.enemies || []).filter(e => !e.dead);
      if (!alive.length) return;
      if (AUD) AUD.playSfx('shout');
      UI.showSkillBanner('🧿', tal.n, 'Легендарный амулет сработал!');

      if (tal.id === 'am_leg_kvaz_m' || tal.id === 'am_leg_kvaz_f') {
        const top = alive.slice().sort((a, b) => b.rank - a.rank)[0];
        top.debuff = Math.max(top.debuff || 0, 2);
        UI.popBack('u-' + top.id, false, '😱 СТРАХ (-25%)', true);
      } else if (tal.id === 'am_leg_z') {
        st.player.buff = Math.max(st.player.buff || 1, 1.5);
        UI.popBack('u-player', true, '🐉 ЯРОСТЬ УЛЬЯ (+УРОН)', true);
      }
      UI.log(`🧿 <b>[${tal.n}]</b>: ${tal.log}`);
    };

    const prevStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      const st = prevStart(hero, enemiesRaw, zId);
      setTimeout(() => fireNewLegendAmulet(CORE.state, 'start'), 180);
      return st;
    };

    const prevRunEn = UI.runEnemiesTurn.bind(UI);
    UI.runEnemiesTurn = async function() {
      const st = CORE.state;
      const hpBefore = st && st.player ? st.player.hp : 0;
      await prevRunEn();
      if (CORE.state && !CORE.state.finished) {
        if (CORE.state.player.hp < hpBefore) fireNewLegendAmulet(CORE.state, 'hit');
        fireNewLegendAmulet(CORE.state, 'start');
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №19: СПУТНИКИ В БОЮ, ПРИВЯЗКА НЫЧЕК, СМЕРТЬ ПРИ 0 ОЗ И ЛУТ P2 НА 2-М ЗАХОДЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. Ранг лута локации: на start для новичка (0 ур., 0 миссий) = P1, на 2-м заходе = P2
  STIKS.getSessionLootRank = function() {
    const s = this.db && this.db.session;
    const dk = String((s && s.diffKey) || 'start').toLowerCase();
    if (dk === 'start') {
      const hasVet = s && Array.isArray(s.players) && s.players.some(pl => (Number(pl.lvl) || 0) > 0 || (Number(pl.missionsDone) || 0) > 0);
      return hasVet ? 2 : 1;
    }
    if (dk === 'easy' || dk === 'junkyard' || dk === 'cemetery') return 2;
    if (dk === 'norm' || dk === 'mid' || dk === 'far1') return 3;
    if (dk === 'hard' || dk === 'far2') return 4;
    if (dk === 'hell') return Math.random() < 0.80 ? 4 : 5;
    return 1;
  };

  // На повторном заходе в start: лут P2, а обычные враги не выше Бегуна (ранг 3)
  const prevLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    prevLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s || dKey !== 'start' || !Array.isArray(s.players)) return;
    const hasVet = s.players.some(pl => (Number(pl.lvl) || 0) > 0 || (Number(pl.missionsDone) || 0) > 0);
    if (hasVet) {
      s.diffMod = -2; // макс. бросок 6 - 2 = 4 -> ограничиваем ниже до 3 (Бегун)
      this.saveDB();
    }
  };

  const prevTriggerEnc = STIKS.triggerEncounter.bind(STIKS);
  STIKS.triggerEncounter = function(p, zMarker) {
    prevTriggerEnc(p, zMarker);
    const s = this.db && this.db.session;
    if (s && s.diffKey === 'start' && s.combat && Array.isArray(s.combat.enemies)) {
      const hasVet = s.players.some(pl => (Number(pl.lvl) || 0) > 0 || (Number(pl.missionsDone) || 0) > 0);
      const zRanks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || [];
      const maxAllowed = hasVet ? 3 : 2;
      s.combat.enemies.forEach(en => {
        if (en && !en.isHuman && en.rank > maxAllowed && s.combat.enemies.length > 1) {
          en.rank = maxAllowed;
          const ri = zRanks[maxAllowed] || en;
          en.name = ri.name; en.hp = en.maxHp = ri.hp; en.dmg = ri.dmg;
        }
      });
    }
  };

  // 2. Строгая привязка типа лута к значку нычки на карте:
  // 🔫 weapon -> только оружие/патроны | 🛡️ armor -> только броня/одежда/обувь/рюкзаки/щиты | 🎒 supply -> только еда/вода/медицина
  STIKS.genClusterItem = function(cat, domCal) {
    const targetRank = this.getSessionLootRank();
    const gearPool = (this.RANKED_GEAR && this.RANKED_GEAR[targetRank]) || (this.RANKED_GEAR && this.RANKED_GEAR[1]) || [];
    const supPool = (this.RANKED_SUPPLIES && this.RANKED_SUPPLIES[targetRank]) || (this.RANKED_SUPPLIES && this.RANKED_SUPPLIES[1]) || [];
    const c = String(cat || 'supply').toLowerCase();

    if (c === 'weapon') {
      const weapons = gearPool.filter(x => ['main', 'side', 'melee'].includes(x.slot) && !/щит/.test(String(x.n || '').toLowerCase()));
      const ammos = gearPool.filter(x => x.slot === 'mag');
      if (ammos.length && Math.random() < 0.45) {
        const aPick = ammos[Math.floor(Math.random() * ammos.length)];
        return Object.assign({}, aPick, { q: aPick.q || 10 });
      }
      if (weapons.length) {
        const wPick = weapons[Math.floor(Math.random() * weapons.length)];
        return Object.assign({}, wPick, { q: 1 });
      }
    }

    if (c === 'armor') {
      if (Array.isArray(this.ARCH_SHAME_AMULETS) && Math.random() < 0.12) {
        const shPool = this.ARCH_SHAME_AMULETS.filter(x => x && x.req && (x.rank || 1) <= Math.max(2, targetRank));
        if (shPool.length) {
          const sh = shPool[Math.floor(Math.random() * shPool.length)];
          return Object.assign({}, sh, { q: 1 });
        }
      }
      const armors = gearPool.filter(x => ['armor', 'clothes', 'boots', 'bag'].includes(x.slot) || /щит/.test(String(x.n || '').toLowerCase()));
      if (armors.length) {
        const gPick = armors[Math.floor(Math.random() * armors.length)];
        return Object.assign({}, gPick, { q: 1 });
      }
    }

    // c === 'supply' (рюкзачок припасов 🎒): строго провизия, вода, алкоголь, медицина
    if (supPool.length) {
      const pick = supPool[Math.floor(Math.random() * supPool.length)];
      return Object.assign({}, pick, { q: pick.q || 1 });
    }
    return { n: '🍜 Лапша «Доширак» (говядина)', cat: 'supply', slot: 'use', rank: 1, food: 18, water: -3, w: 0.12, q: 1 };
  };

  // 3. Жёсткая проверка слота талисмана (чтобы амулет не срабатывал, если надет другой предмет)
  const prevNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    if (p && p.slots && p.slots.talisman) {
      const tal = p.slots.talisman;
      const sl = this.detectSlot ? this.detectSlot(tal) : tal.slot;
      if (sl !== 'talisman' || (tal.req && !this.canWearArchAmulet(p, tal))) {
        p.inv = Array.isArray(p.inv) ? p.inv : [];
        p.inv.push(tal);
        p.slots.talisman = null;
      }
    }
    prevNormalize(p);
  };

  // 4. Передача ИИ-спутников (escortSquad) во внешний бой bsim.html + корректная смерть при 0 ОЗ
  const BRIDGE_KEY = 'stiks_bsim_raid_bridge_v1';
  const prevRenderCombat = STIKS.renderCombat.bind(STIKS);
  STIKS.renderCombat = function() {
    prevRenderCombat();
    const s = this.db && this.db.session;
    const lead = s && s.players && s.players[Number(s.activeIdx) || 0];
    if (!lead || !Array.isArray(lead.escortSquad) || !lead.escortSquad.length) return;

    try {
      const raw = localStorage.getItem(BRIDGE_KEY + '_req');
      if (!raw) return;
      const payload = JSON.parse(raw);
      payload.allies = Array.isArray(payload.allies) ? payload.allies : [];

      lead.escortSquad.forEach((npc, i) => {
        if (!npc || npc.hp <= 0 || payload.allies.length >= 5) return;
        const arch = (this.ARCHETYPES && this.ARCHETYPES[npc.arch]) || { ico: '🐕', img: 'img/kachok.jpeg', skill: 'Поддержка', phrase: 'Прикрою!' };
        payload.allies.push({
          uid: 'escort_' + i,
          isEscort: true,
          escortIdx: i,
          name: '🐕 ' + npc.name,
          arch: npc.arch || 'kachok',
          archKey: npc.arch || 'kachok',
          ico: arch.ico || '🐕',
          lvl: Number(npc.lvl) || 1,
          img: arch.img || 'img/kachok.jpeg',
          hp: Number(npc.hp) || 30,
          maxHp: Number(npc.maxHp) || 30,
          mana: 10,
          maxMana: 10,
          stats: { str: 10 + (npc.lvl || 1), agi: 10 + (npc.lvl || 1), spd: 10, end: 10, int: 10, spi: 10 },
          weap: { name: 'Оружие спутника', cls: 1, dmg: Math.max(4, Number(npc.dmg) || 6), isGun: false, sound: 'Бац!', sfx: 'melee' },
          altWeap: null,
          armCls: 1,
          armFlat: Math.floor((npc.lvl || 1) * 1.5),
          skill: arch.skill || 'Удар',
          skillType: 'active',
          phrase: arch.phrase || 'В атаку!',
          learned: []
        });
      });

      localStorage.setItem(BRIDGE_KEY + '_req', JSON.stringify(payload));
      const frame = document.getElementById('stiks-ext-bsim-frame');
      if (frame) frame.src = `bsim.html?raid=1&t=${Date.now()}`;
    } catch (e) {}
  };

  const prevApplyResult = STIKS._applyExternalBsimResult.bind(STIKS);
  STIKS._applyExternalBsimResult = function(res) {
    const s = this.db && this.db.session;
    const lead = s && s.players && s.players[Number(s.activeIdx) || 0];

    // Обновляем ОЗ спутников после боя и удаляем погибших
    if (lead && Array.isArray(lead.escortSquad) && res && Array.isArray(res.allies)) {
      const deadEscorts = [];
      res.allies.forEach(aRes => {
        if (aRes && String(aRes.uid || '').startsWith('escort_')) {
          const idx = Number(String(aRes.uid).replace('escort_', ''));
          if (lead.escortSquad[idx]) {
            lead.escortSquad[idx].hp = Math.max(0, Number(aRes.hp) || 0);
            if (lead.escortSquad[idx].hp <= 0) deadEscorts.push(idx);
          }
        }
      });
      deadEscorts.sort((a, b) => b - a).forEach(idx => {
        const fallen = lead.escortSquad.splice(idx, 1)[0];
        if (fallen) this.log(`💀 Спутник <b>${fallen.name}</b> погиб в бою!`);
      });
    }

    prevApplyResult(res);

    // Жёсткая проверка смерти бойца при 0 ОЗ или поражении
    if (s && Array.isArray(s.players)) {
      s.players.forEach(pl => {
        if (!pl) return;
        if (pl.hp <= 0 || (res && res.defeat && pl.uid === (lead && lead.uid))) {
          pl.hp = 0;
          pl.dead = true;
          pl.status = 'dead';
          this.syncHeroProfile(pl);
          this.log(`💀 <b>${pl.name}</b> погиб в бою (0 ОЗ)!`);
        }
      });

      if (s.players.every(pl => pl.dead || pl.escaped)) {
        this.db.session = null;
        this.lobbyPaused = false;
        this.squad = [];
        this.sanitizeRoster();
        this.saveDB();
        if (this.renderLobby) this.renderLobby();
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №20: ВЫБОР СЛОЖНОСТИ ЛОКАЦИИ (P1–P5) В ЛОББИ И ГАРАНТИЯ ЛУТА P2
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function isExperiencedHero(pl) {
    if (!pl) return false;
    if ((Number(pl.lvl) || 0) > 0 || (Number(pl.missionsDone) || 0) > 0) return true;
    const real = STIKS.findHeroByUid ? STIKS.findHeroByUid(pl.uid) : null;
    if (real && ((Number(real.lvl) || 0) > 0 || (Number(real.missionsDone) || 0) > 0)) return true;
    if ((Number(pl.spores) || 0) > 0 || (real && (Number(real.spores) || 0) > 0)) return true;
    return false;
  }

  // 1. Гарантируем ранг P2 на лёгком уровне и при повторном выходе ветерана
  STIKS.getSessionLootRank = function() {
    const s = this.db && this.db.session;
    const dk = String((s && s.diffKey) || 'start').toLowerCase();
    if (dk === 'start') {
      const hasVet = s && Array.isArray(s.players) && s.players.some(isExperiencedHero);
      return hasVet ? 2 : 1;
    }
    if (dk === 'easy' || dk === 'junkyard' || dk === 'cemetery') return 2;
    if (dk === 'norm' || dk === 'mid' || dk === 'far1') return 3;
    if (dk === 'hard' || dk === 'far2') return 4;
    if (dk === 'hell') return Math.random() < 0.80 ? 4 : 5;
    return 1;
  };

  // Настройка модификаторов врагов под выбранную сложность
  const prevLaunchMap = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    prevLaunchMap(dKey);
    const s = this.db && this.db.session;
    if (!s) return;

    if (dKey === 'easy') s.diffMod = -1;
    else if (dKey === 'norm') s.diffMod = 0;
    else if (dKey === 'hard') s.diffMod = 1;
    else if (dKey === 'hell') s.diffMod = 2;
    else if (dKey === 'start') {
      const hasVet = Array.isArray(s.players) && s.players.some(isExperiencedHero);
      s.diffMod = hasVet ? -1 : -2;
    }
    this.saveDB();
  };

  // 2. Добавляем кнопки выбора уровня локации (Лёгкий P2 / Средний P3 / Сложный P4) в блок Отряда в Лобби
  const prevRenderLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    prevRenderLobby();
    const vp = document.getElementById('game-viewport');
    if (!vp || !Array.isArray(this.squad) || !this.squad.length) return;

    const startBtn = vp.querySelector('button[onclick="STIKS.launchMap(\'start\')"]');
    if (!startBtn || !startBtn.parentNode) return;

    const hasVet = this.squad.some(isExperiencedHero);
    if (hasVet) {
      startBtn.textContent = '🟢 Лёгкий (P2)';
      startBtn.setAttribute('onclick', "STIKS.launchMap('easy')");
    } else {
      startBtn.textContent = '🌱 Начальный (P1)';
    }

    const row = startBtn.parentNode;
    row.style.flexWrap = 'wrap';

    if (hasVet && !document.getElementById('btn-launch-norm')) {
      const nBtn = document.createElement('button');
      nBtn.id = 'btn-launch-norm';
      nBtn.className = 'btn';
      nBtn.style.cssText = 'flex:1;border-color:#38bdf8;color:#bae6fd;font-weight:bold;';
      nBtn.textContent = '🔵 Средний (P3)';
      nBtn.onclick = () => STIKS.launchMap('norm');
      row.insertBefore(nBtn, startBtn.nextSibling);

      const hBtn = document.createElement('button');
      hBtn.id = 'btn-launch-hard';
      hBtn.className = 'btn';
      hBtn.style.cssText = 'flex:1;border-color:#a855f7;color:#e9d5ff;font-weight:bold;';
      hBtn.textContent = '🟣 Сложный (P4)';
      hBtn.onclick = () => STIKS.launchMap('hard');
      nBtn.parentNode.insertBefore(hBtn, nBtn.nextSibling);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №21: АВТО-ОБНОВЛЕНИЕ РАНГА АКТИВНОЙ СЕССИИ ДО P2 И ЛИМИТ ЛУТА ЗА ОБЫСК
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function checkVetProfile(pl) {
    if (!pl) return false;
    if ((Number(pl.lvl) || 0) > 0 || (Number(pl.missionsDone) || 0) > 0 || (Number(pl.spores) || 0) > 0) return true;
    const real = STIKS.findHeroByUid ? STIKS.findHeroByUid(pl.uid) : null;
    if (real && ((Number(real.lvl) || 0) > 0 || (Number(real.missionsDone) || 0) > 0 || (Number(real.spores) || 0) > 0)) return true;
    return false;
  }

  // 1. Строгий ранг лута по выбранной локации: start = строго P1, easy = строго P2
  STIKS.getSessionLootRank = function() {
    const s = this.db && this.db.session;
    if (!s) return 1;
    const dk = String(s.diffKey || 'start').toLowerCase();
    if (dk === 'start') return 1;
    if (dk === 'easy' || dk === 'junkyard' || dk === 'cemetery') return 2;
    if (dk === 'norm' || dk === 'mid' || dk === 'far1') return 3;
    if (dk === 'hard' || dk === 'far2') return 4;
    if (dk === 'hell') return Math.random() < 0.80 ? 4 : 5;
    return 1;
  };

  // Фикс потолка врагов: на start обычные враги <= Медляк(1), дубль 1-1 = Бегун(3); на easy <= Бегун(3), дубль 1-1 = Лотерейщик(4)
  const _origTriggerCap = STIKS.triggerEncounter.bind(STIKS);
  STIKS.triggerEncounter = function(p, zMarker) {
    _origTriggerCap(p, zMarker);
    const s = this.db && this.db.session;
    if (!s || !s.combat || !Array.isArray(s.combat.enemies)) return;
    const dk = String(s.diffKey || 'start').toLowerCase();
    const zRanks = (global.STIKS_COMBAT_CORE && global.STIKS_COMBAT_CORE.Z_RANKS) || Array.of();
    if ((dk === 'start' || dk === 'easy') && s.combat.enemies.length > 1) {
      const capRank = dk === 'start' ? 1 : 3;
      s.combat.enemies.forEach(en => {
        if (en && !en.isHuman && Number(en.rank || 0) > capRank) {
          en.rank = capRank;
          const ri = zRanks.at(capRank) || en;
          en.name = ri.name;
          en.lvl = ri.minLvl || 1;
          en.hp = en.maxHp = this.calcEnemyExpHp ? this.calcEnemyExpHp(capRank, en.lvl, false) : ri.hp;
          en.dmg = ri.dmg;
        }
      });
    }
  };

  // 2. Жёстко ограничиваем количество находок за 1 обыск клетки (максимум 6 предметов)
  const prevSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    const beforeLen = (p && Array.isArray(p.inv)) ? p.inv.length : 0;

    prevSearchCell(onMove);

    // Если за один клик упало больше 6 новых стаков — обрезаем лишнее
    if (p && Array.isArray(p.inv) && p.inv.length > beforeLen + 6) {
      p.inv.length = beforeLen + 6;
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №22: ПАРНАЯ ЭКИПИРОВКА ОДНОРУЧНОГО ОГНЕСТРЕЛА (MAIN + SIDE)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function isOneHandedFirearm(it) {
    if (!it) return false;
    const nm = String(it.n || it.name || '').toLowerCase();
    if (/щит/.test(nm)) return false;
    const sl = STIKS.detectSlot ? STIKS.detectSlot(it) : (it.slot || '');
    if (sl !== 'side' && sl !== 'main') return false;
    return !STIKS.isTwoHandedWeapon(it);
  }

  function equipSmartOneHanded(holder, idx) {
    const it = holder && holder.inv && holder.inv[idx];
    if (!it || !isOneHandedFirearm(it)) return false;

    holder.slots = Object.assign(STIKS.defaultSlots(), holder.slots || {});
    let targetSlot = 'main';

    if (!holder.slots.main) {
      targetSlot = 'main';
    } else if (!STIKS.isTwoHandedWeapon(holder.slots.main) && !holder.slots.side) {
      targetSlot = 'side';
    } else if (!STIKS.isTwoHandedWeapon(holder.slots.main) && holder.slots.side) {
      targetSlot = 'side';
    } else {
      // В main стоит двуручное оружие -> заменяем main на одноручное
      targetSlot = 'main';
    }

    const old = holder.slots[targetSlot];
    if (old && old.noDrop) {
      STIKS.log('🔒 Слот занят неснимаемым предметом!');
      return true;
    }

    const single = JSON.parse(JSON.stringify(it));
    single.q = single.qty = 1;
    STIKS.consumeInvOne(holder, idx);
    if (old) holder.inv.push(old);
    holder.slots[targetSlot] = single;
    holder.inv = STIKS.stackInventory(holder.inv);
    STIKS.normalizePlayerStats(holder);
    STIKS.saveDB();

    const handName = targetSlot === 'main' ? 'правую руку (Основное)' : 'левую руку (Доп. оружие)';
    STIKS.log(`🔫 Экипировано в ${handName}: <b>${single.n || single.name}</b>` +
      (holder.slots.main && holder.slots.side && isOneHandedFirearm(holder.slots.main) && isOneHandedFirearm(holder.slots.side)
        ? ' — активирована стрельба с двух рук!' : '.'));
    return true;
  }

  // 1. В рейде (рюкзак)
  const prevEquip = STIKS.equipFromInv.bind(STIKS);
  STIKS.equipFromInv = function(idx) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    const it = p && Array.isArray(p.inv) ? p.inv[idx] : null;
    if (p && it && isOneHandedFirearm(it)) {
      if (!this.canInfectedEquipItem(p, it)) {
        this.log('☣️ Запрет Улья: заражённый не может надеть это оружие без Дара!');
        return;
      }
      if (equipSmartOneHanded(p, idx)) {
        this.syncHeroProfile(p);
        this.saveDB();
        if (this.renderGame) this.renderGame();
        return;
      }
    }
    prevEquip(idx);
  };

  // 2. В Поселении / Гнезде (окно снаряжения)
  if (typeof STIKS.settEquipFromInv === 'function') {
    const prevSettEq = STIKS.settEquipFromInv.bind(STIKS);
    STIKS.settEquipFromInv = function(idx) {
      const hr = this.findHeroByUid(this._settlementActiveUid);
      const it = hr && hr.inv && hr.inv[idx];
      if (hr && it && isOneHandedFirearm(it)) {
        if (!this.canInfectedEquipItem(hr, it)) {
          this.log('☣️ Запрет Улья: заражённый не может надеть это оружие без Дара!');
          return;
        }
        if (equipSmartOneHanded(hr, idx)) {
          this.openSettlementEquip();
          return;
        }
      }
      prevSettEq(idx);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №23: НАВЫК 1 РАЗ ЗА БОЙ, ДАРЫ КАЖДЫЙ РАУНД (1+1) И ТРИГГЕР АЛКАША
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  // 1. Встроенный бой: Навык = строго 1 раз за бой (НЕ сбрасывается каждый раунд!),
  // а Дары Улья (usedRound и _roundDarSlots) сбрасываются КАЖДЫЙ РАУНД!
  if (UI && CORE) {
    const prevRunEn = UI.runEnemiesTurn.bind(UI);
    UI.runEnemiesTurn = async function() {
      const st = CORE.state;
      const savedSkillFlags = [];
      if (st) {
        if (st.player) savedSkillFlags.push({ ref: st.player, used: Boolean(st.player.skillUsed) });
        if (Array.isArray(st.allies)) {
          st.allies.forEach(al => {
            if (al) savedSkillFlags.push({ ref: al, used: Boolean(al.skillUsed) });
          });
        }
      }

      await prevRunEn();

      const curSt = CORE.state;
      if (!curSt) return;

      // Восстанавливаем skillUsed (навык остаётся использованным до конца боя!)
      savedSkillFlags.forEach(item => {
        if (item.ref) item.ref.skillUsed = item.used;
      });

      // Сбрасываем использованные за раунд Дары Улья у всех союзников (лимит 1 атака + 1 защита на новый раунд)
      const allUnits = Array.isArray(curSt.allies) && curSt.allies.length ? curSt.allies : (curSt.player ? [curSt.player] : []);
      allUnits.forEach(u => {
        if (!u) return;
        u._roundDarSlots = { atk: false, def: false };
        if (Array.isArray(u.learned)) {
          u.learned.forEach(it => {
            it.usedRound = false;
            if (it.maxCharges > 0) it.charges = it.maxCharges;
          });
        }
      });

      if (this.renderBattle) this.renderBattle();
    };
  }

  // 2. Внешний bsim.html: передаём для Даров неограниченные раундовые заряды (99),
  // чтобы bsim не блокировал Дары на 2-м раунде боя, а навык оставался 1 раз за бой
  const BRIDGE_KEY = 'stiks_bsim_raid_bridge_v1';
  const prevRenderCombat = STIKS.renderCombat.bind(STIKS);
  STIKS.renderCombat = function() {
    prevRenderCombat();
    try {
      const raw = localStorage.getItem(BRIDGE_KEY + '_req');
      if (!raw) return;
      const payload = JSON.parse(raw);
      const patchUnit = (u) => {
        if (!u || !Array.isArray(u.learned)) return;
        u.learned.forEach(it => {
          it.charges = 99;
          it.maxCharges = 99;
          it.usedRound = false;
        });
      };
      patchUnit(payload.player);
      if (Array.isArray(payload.allies)) payload.allies.forEach(patchUnit);
      localStorage.setItem(BRIDGE_KEY + '_req', JSON.stringify(payload));
      const frame = document.getElementById('stiks-ext-bsim-frame');
      if (frame) frame.src = `bsim.html?raid=1&t=${Date.now()}`;
    } catch (e) {}
  };

  // 3. Раскрытие пассивного/триггерного навыка Алкаша и Кассирши после боя
  const prevApplyResult = STIKS._applyExternalBsimResult.bind(STIKS);
  STIKS._applyExternalBsimResult = function(res) {
    const s = this.db && this.db.session;
    if (s && Array.isArray(s.players) && res && Array.isArray(res.allies)) {
      res.allies.forEach(aRes => {
        const pl = s.players.find(x => x && x.uid === aRes.uid);
        if (!pl) return;
        const arch = pl.arch || '';
        // Если у Алкаша или Кассирши в бою потратилось ОЗ или сработал триггер — раскрываем навык в рейде
        if (aRes.skillUsed || (arch === 'alkash' || arch === 'cashier')) {
          pl._skillSuccessUsed = pl.skillUnlocked = pl.skillRevealed = true;
          this.syncHeroProfile(pl);
        }
      });
    }
    prevApplyResult(res);
  };

  // 4. Также разрешаем Алкашу и Кассирше раскрыть свой триггерный навык при нажатии «🤪 Что-то учудить» в рейде
  const prevWeird = STIKS.useWeirdSkill.bind(STIKS);
  STIKS.useWeirdSkill = function() {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    if (p && !p.asInfected && !p.isInfected && (p.arch === 'alkash' || p.arch === 'cashier') && !this.isRealSkillUnlocked(p)) {
      p._skillSuccessUsed = p.skillUnlocked = p.skillRevealed = true;
      this.syncHeroProfile(p);
      this.saveDB();
      const aInfo = (this.ARCHETYPES && this.ARCHETYPES[p.arch]) || { skill: 'Триггер', phrase: 'ИК!' };
      this.log(`✨ Интуиция сработала! Навык <b>[${aInfo.skill}]</b> раскрыт (срабатывает автоматически в бою при ударе врага)!`);
      this.speakPhrase(p, aInfo.phrase || aInfo.skill);
      if (this.renderGame) this.renderGame();
      return;
    }
    prevWeird();
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №24: ФИКС ПРОГРЕССИИ ЦЕН (2^n) В ПОСЕЛЕНИИ, ГНЕЗДЕ И ДАЛЬНЕМ ПОСЕЛЕНИИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const SETT_IDS = ['shaman', 'library', 'range', 'gym', 'bar'];
  const NEST_IDS = ['broodmother', 'spore_pool', 'hunt_pit', 'bone_yard', 'ferment_pit'];

  function syncCountsWithVisited(stateObj, ids) {
    if (!stateObj) return;
    stateObj.visited = stateObj.visited || {};
    stateObj.counts = stateObj.counts || {};
    ids.forEach(id => {
      const c = Math.max(0, Math.floor(Number(stateObj.counts[id]) || 0));
      stateObj.counts[id] = (stateObj.visited[id] && c < 1) ? 1 : c;
    });
  }

  // 1. Поселение: строгая фиксация счётчика посещений и прогрессия 2^n
  if (STIKS.settlement) {
    const prevEnsure = STIKS.settlement.ensureState.bind(STIKS.settlement);
    STIKS.settlement.ensureState = function(hero) {
      const st = prevEnsure(hero);
      syncCountsWithVisited(st, SETT_IDS);
      return st;
    };

    STIKS.settlement.getPlaceCost = function(hero, placeId) {
      const st = this.ensureState(hero);
      if (!st) return 1;
      const n = Math.max(0, Math.floor(Number(st.counts[placeId]) || 0));
      const kvazAdd = (hero && hero.isKvaz) ? 2 : 0;
      return Math.pow(2, n) + kvazAdd;
    };

    // Обновляем подписи цен на SVG-карте Поселения (показываем и галочку, и следующую цену 2^n)
    const prevSvg = STIKS.settlement.renderInteractiveMapSVG.bind(STIKS.settlement);
    STIKS.settlement.renderInteractiveMapSVG = function(hr) {
      const st = this.ensureState(hr);
      let svg = prevSvg(hr);
      const fine = Number((hr && hr.settlementFine) || 0);
      if (fine <= 0 && st) {
        SETT_IDS.forEach(id => {
          if (st.visited && st.visited[id]) {
            const nextCost = this.getPlaceCost(hr, id);
            svg = svg.replace('>✓ БЫЛ<', `>✓ (${nextCost}💎)<`);
          }
        });
      }
      return svg;
    };
  }

  // 2. Гнездо Улья: строгая фиксация счётчика посещений и прогрессия 2^n
  if (STIKS.nest) {
    const prevNestEnsure = STIKS.nest.ensureState.bind(STIKS.nest);
    STIKS.nest.ensureState = function(hr) {
      const st = prevNestEnsure(hr);
      syncCountsWithVisited(st, NEST_IDS);
      return st;
    };

    STIKS.nest.getPlaceCost = function(hr, pk) {
      const st = this.ensureState(hr);
      const n = st ? Math.max(0, Math.floor(Number(st.counts[pk]) || 0)) : 0;
      return Math.pow(2, n);
    };

    const prevNestSvg = STIKS.nest.renderMapSVG.bind(STIKS.nest);
    STIKS.nest.renderMapSVG = function(hr) {
      const st = this.ensureState(hr);
      let svg = prevNestSvg(hr);
      const fine = Number((hr && hr.nestFine) || 0);
      if (fine <= 0 && st) {
        NEST_IDS.forEach(pk => {
          if (st.visited && st.visited[pk]) {
            const nextCost = this.getPlaceCost(hr, pk);
            svg = svg.replace('>✓ БЫЛ<', `>✓ (${nextCost}💎)<`);
          }
        });
      }
      return svg;
    };
  }

  // 3. Дальнее Поселение: строгая прогрессия 2^n без затирания
  STIKS.visitFarPlace = function(uid, pk) {
    const hr = this.findHeroByUid(uid);
    if (!hr) return;
    const curLv = Number(hr.lvl || 0);
    const prev = hr.farSettlementState || {};
    hr.farSettlementState = {
      level: curLv,
      visited: (prev.level === curLv && prev.visited) ? prev.visited : {},
      counts: Object.assign({ shaman: 0, library: 0, range: 0, gym: 0, bar: 0 }, prev.counts || {})
    };
    syncCountsWithVisited(hr.farSettlementState, SETT_IDS);

    const savedState = hr.settlementState;
    hr.settlementState = hr.farSettlementState;
    const res = this.settlement.visit(hr, pk);
    hr.farSettlementState = hr.settlementState;
    hr.settlementState = savedState;
    this.saveDB();
    this.openFarSettlement(uid, res.ok ? res.report : ('⚠️ ' + res.msg));
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №25: УПОТРЕБЛЕНИЕ ГОРОХА (ЛИМИТ 3/УР. + ИНТУИЦИЯ) И ЖЕМЧУГА НА БАЗЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function boostOpenedGiftOnBase(hero, addLvl) {
    const db = STIKS.DARS || {};
    const owned = Object.keys(hero.gifts || {}).filter(id => db[id]);
    if (!owned.length) return null;
    const pickId = owned[Math.floor(Math.random() * owned.length)];
    const meta = db[pickId];
    const cap = meta.cap || 30;
    const prevL = Number(hero.gifts[pickId].lvl || 1);
    if (prevL >= cap && typeof STIKS.handleGiftCapOverflow === 'function') {
      STIKS.handleGiftCapOverflow(hero, addLvl);
      return { name: meta.name, lvl: cap, overflow: true };
    }
    const nextL = Math.min(cap, prevL + addLvl);
    hero.gifts[pickId].lvl = hero.gifts[pickId].level = nextL;
    return { name: meta.name, lvl: nextL, overflow: false };
  }

  function applyPeasOnBase(hr, idx, riskPct) {
    STIKS.consumeInvOne(hr, idx);
    const curLvl = Number(hr.lvl || 0);
    if (!hr._peasState || hr._peasState.lvl !== curLvl) {
      hr._peasState = { lvl: curLvl, count: 0 };
    }
    hr._peasState.count += 1;

    if (riskPct <= 0) {
      const up = boostOpenedGiftOnBase(hr, 1);
      STIKS.log(up
        ? (up.overflow
            ? `🫛 Горошина (${hr._peasState.count}/3 на ур.${curLvl}): Дар «${up.name}» на максимуме — сработал перелив силы Улья!`
            : `🫛 Съедена горошина (${hr._peasState.count}/3 на ур.${curLvl}): Дар «${up.name}» повышен до Ур.${up.lvl} (+1)!`)
        : `🫛 Съедена горошина (${hr._peasState.count}/3 на ур.${curLvl}), но открытых Даров пока нет.`);
    } else {
      const up = boostOpenedGiftOnBase(hr, 2);
      const roll = Math.random() * 100;
      if (roll < riskPct && !hr.isKvaz) {
        hr.isKvaz = true;
        hr.asInfected = hr.isInfected = false;
        ['str', 'agi', 'spd', 'end', 'int', 'spi'].forEach(k => { hr.stats[k] = (hr.stats[k] || 10) + 12; });
        STIKS.log(`👹 ПРОВАЛ ИНТУИЦИИ (${riskPct}%): ${hr.name} мутировал в КВАЗА!` + (up && !up.overflow ? ` Дар «${up.name}» получил +2 (Ур.${up.lvl})!` : ''));
      } else {
        STIKS.log(`🍀 УСПЕХ НА ГРАНИ (риск ${riskPct}%): ${hr.name} удержал рассудок!` + (up && !up.overflow ? ` Дар «${up.name}» получил +2 (Ур.${up.lvl})!` : ''));
      }
    }

    STIKS.recalcLevel(hr);
    STIKS.normalizePlayerStats(hr);
    STIKS.saveDB();
    if (typeof STIKS.openSettlementEquip === 'function') STIKS.openSettlementEquip();
  }

  if (typeof STIKS.settEquipFromInv === 'function') {
    const prevSettEq = STIKS.settEquipFromInv.bind(STIKS);
    STIKS.settEquipFromInv = function(idx) {
      const hr = this.findHeroByUid(this._settlementActiveUid);
      const it = hr && hr.inv && hr.inv[idx];
      if (!hr || !it) return prevSettEq(idx);

      const nm = String(it.n || it.name || '').toLowerCase();

      // 1. Горох Улья в Поселении/Гнезде (с учётом лимита 3 шт./ур. и окна Интуиции)
      if (it.isPeas || nm.includes('горох')) {
        const curLvl = Number(hr.lvl || 0);
        if (!hr._peasState || hr._peasState.lvl !== curLvl) {
          hr._peasState = { lvl: curLvl, count: 0 };
        }
        const nextCount = hr._peasState.count + 1;
        if (nextCount <= 3) {
          applyPeasOnBase(hr, idx, 0);
          return;
        }

        const riskPct = Math.min(100, (nextCount - 3) * 10);
        const old = document.getElementById('stiks-intuition-modal');
        if (old) old.remove();
        const ov = document.createElement('div');
        ov.id = 'stiks-intuition-modal';
        ov.style.cssText = 'position:fixed;inset:0;background:rgba(5,7,6,0.94);z-index:9880;display:flex;align-items:center;justify-content:center;padding:12px;font-family:monospace;color:#f5e6e6;';
        ov.innerHTML = `<div style="width:100%;max-width:380px;background:#1f1012;border:2px solid #ef4444;border-radius:8px;padding:14px;">` +
          `<div style="color:#f87171;font-weight:bold;font-size:14px;text-align:center;margin-bottom:8px;">⚠️ ПРЕДУПРЕЖДЕНИЕ ИНТУИЦИИ!</div>` +
          `<div style="font-size:11.5px;line-height:1.45;margin-bottom:12px;">Это <b>${nextCount}-я горошина</b> на уровне ${curLvl} (безопасный лимит: 3 шт.).<br><br>` +
          `🎲 Шанс мутации в <b>Кваза</b>: <b style="color:#ff5a5a;">${riskPct}%</b><br>` +
          `✨ Бонус при любом исходе: <b>+2 ур.</b> к случайному Дару.</div>` +
          `<div style="display:flex;gap:8px;"><button id="btn-base-peas-confirm" class="btn btn-danger" style="flex:1;font-weight:bold;">🫛 Съесть (${riskPct}%)</button>` +
          `<button class="btn btn-primary" style="flex:1;" onclick="document.getElementById('stiks-intuition-modal').remove()">Отмена</button></div></div>`;
        document.body.appendChild(ov);
        document.getElementById('btn-base-peas-confirm').onclick = function() {
          ov.remove();
          applyPeasOnBase(hr, idx, riskPct);
        };
        return;
      }

      // 2. Жемчуг Улья в Поселении/Гнезде
      if (it.pearl || nm.includes('жемчуг')) {
        const pCol = it.pearl || (nm.includes('бел') ? 'white' : (nm.includes('красн') ? 'red' : 'black'));
        this.usePearl(hr, pCol);
        this.consumeInvOne(hr, idx);
        this.saveDB();
        this.openSettlementEquip();
        return;
      }

      prevSettEq(idx);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №26: МОДИФИКАТОРЫ ОГНЕСТРЕЛА (MOD) И ХОЛОДНОГО ОРУЖИЯ (MELEEMOD) P1–P5
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  STIKS.RANKED_GEAR = STIKS.RANKED_GEAR || { 1: [], 2: [], 3: [], 4: [], 5: [] };

  const MODS_BY_RANK = {
    1: [
      { n: '🔭 Самодельная мушка со светонакопителем', cat: 'mod', slot: 'mod', rank: 1, a: 2, w: 0.1, desc: 'Упрощает прицеливание в сумерках (+2 урон огнестрела).' },
      { n: '🔭 Самодельный глушитель из масляного фильтра', cat: 'mod', slot: 'mod', rank: 1, a: 2, w: 0.35, desc: 'Снижает звук выстрела и стабилизирует ствол (+2 урон огнестрела).' },
      { n: '🔭 Резиновый тыльник и рукоять из изоленты', cat: 'mod', slot: 'mod', rank: 1, a: 1, w: 0.15, desc: 'Гасит отдачу старых ружей и пистолетов (+1 урон огнестрела).' },
      { n: '🧪 Крысиный яд на лезвие', cat: 'meleeMod', slot: 'meleeMod', rank: 1, poison: 2, a: 2, w: 0.1, desc: 'Дешёвая отрава из хозмага для клинков (+2 ядовитый урон).' },
      { n: '🧪 Намотка из колючей проволоки', cat: 'meleeMod', slot: 'meleeMod', rank: 1, poison: 2, a: 2, w: 0.25, desc: 'Рвёт плоть при каждом ударе дубинкой или битой (+2 урон).' },
      { n: '🧪 Смазка из машинного масла и перца', cat: 'meleeMod', slot: 'meleeMod', rank: 1, poison: 1, a: 1, w: 0.1, desc: 'Разъедает раны и слепит врага при замахе (+1 урон).' }
    ],
    2: [
      { n: '🔭 Коллиматорный прицел «Кобра»', cat: 'mod', slot: 'mod', rank: 2, a: 4, w: 0.3, desc: 'Открытый коллиматор для быстрой стрельбы навскидку (+4 урон огнестрела).' },
      { n: '🔭 Тактический дульный тормоз ДТК-2', cat: 'mod', slot: 'mod', rank: 2, a: 5, w: 0.2, desc: 'Убирает увод ствола при очереди (+5 урон огнестрела).' },
      { n: '🔭 Подствольный фонарь с ЛЦУ «Зенит»', cat: 'mod', slot: 'mod', rank: 2, a: 4, w: 0.25, desc: 'Лазерный целеуказатель для точной стрельбы в упор (+4 урон огнестрела).' },
      { n: '🧪 Яд гадюки «Гюрза-Лайт»', cat: 'meleeMod', slot: 'meleeMod', rank: 2, poison: 5, a: 5, w: 0.15, desc: 'Концентрат змеиного яда для ножей и топоров (+5 урон).' },
      { n: '🧪 Серная кислота в ампуле на обухе', cat: 'meleeMod', slot: 'meleeMod', rank: 2, poison: 6, a: 6, w: 0.2, desc: 'Прожигает хитин при ударе (+6 урон).' },
      { n: '🧪 Вольфрамовый утяжелитель клинка', cat: 'meleeMod', slot: 'meleeMod', rank: 2, poison: 5, a: 5, w: 0.4, desc: 'Увеличивает силу рубящего удара (+5 урон).' }
    ],
    3: [
      { n: '🔭 Оптический прицел ПСО-1М2 (4×)', cat: 'mod', slot: 'mod', rank: 3, a: 9, w: 0.6, desc: 'Армейская оптика для поражения уязвимых точек (+9 урон огнестрела).' },
      { n: '🔭 Тактический глушитель ПБС-4', cat: 'mod', slot: 'mod', rank: 3, a: 8, w: 0.5, desc: 'Бесшумная стрельба с повышенной кучностью (+8 урон огнестрела).' },
      { n: '🔭 Голографический прицел EOTech', cat: 'mod', slot: 'mod', rank: 3, a: 10, w: 0.35, desc: 'Мгновенный захват цели в динамичном бою (+10 урон огнестрела).' },
      { n: '🧪 Токсин из желез Кусача', cat: 'meleeMod', slot: 'meleeMod', rank: 3, poison: 10, a: 10, w: 0.15, desc: 'Вытяжка из ядовитых желёз мутанта (+10 урон).' },
      { n: '🧪 Пиро-накладка «Огниво» на лезвие', cat: 'meleeMod', slot: 'meleeMod', rank: 3, poison: 11, a: 11, w: 0.3, desc: 'Воспламеняется при ударе, прижигая плоть (+11 урон).' },
      { n: '🧪 Алмазная заточка и балансир', cat: 'meleeMod', slot: 'meleeMod', rank: 3, poison: 9, a: 9, w: 0.2, desc: 'Идеальная геометрия режущей кромки (+9 урон).' }
    ],
    4: [
      { n: '🔭 Тепловизионный прицел «Шахин-4»', cat: 'mod', slot: 'mod', rank: 4, a: 18, w: 0.8, desc: 'Подсвечивает нервные узлы мутантов сквозь дым и броню (+18 урон огнестрела).' },
      { n: '🔭 Баллистический вычислитель Внешников', cat: 'mod', slot: 'mod', rank: 4, a: 20, w: 0.4, desc: 'Автоматически корректирует точку попадания (+20 урон огнестрела).' },
      { n: '🔭 Магнитный ускоритель дульного среза', cat: 'mod', slot: 'mod', rank: 4, a: 22, w: 0.6, desc: 'Разгоняет пулю на выходе из ствола (+22 урон огнестрела).' },
      { n: '🧪 Нейротоксин Рубера «Паралич-4»', cat: 'meleeMod', slot: 'meleeMod', rank: 4, poison: 20, a: 20, w: 0.2, desc: 'Разрушает ткани мутанта при малейшем порезе (+20 урон).' },
      { n: '🧪 Ультразвуковой генератор на рукоять', cat: 'meleeMod', slot: 'meleeMod', rank: 4, poison: 22, a: 22, w: 0.35, desc: 'Превращает любой клинок в вибролезвие (+22 урон).' },
      { n: '🧪 Кислотный картридж из желудка Рубера', cat: 'meleeMod', slot: 'meleeMod', rank: 4, poison: 19, a: 19, w: 0.25, desc: 'Разъедает даже хитин Элиты (+19 урон).' }
    ],
    5: [
      { n: '🔭 Квантовый целеуказатель «Омега-5»', cat: 'mod', slot: 'mod', rank: 5, a: 38, w: 0.5, desc: 'Наводит выстрел прямо в уязвимые стыки Скреббера (+38 урон огнестрела).' },
      { n: '🔭 Плазменный конвертер ствола Внешников', cat: 'mod', slot: 'mod', rank: 5, a: 42, w: 0.7, desc: 'Окутывает каждый снаряд плазменным коконом (+42 урон огнестрела).' },
      { n: '🔭 ИИ-модуль автонаведения «Хищник-5»', cat: 'mod', slot: 'mod', rank: 5, a: 40, w: 0.4, desc: 'Абсолютная точность корпораций (+40 урон огнестрела).' },
      { n: '🧪 Споровый деструктор Скреббера', cat: 'meleeMod', slot: 'meleeMod', rank: 5, poison: 40, a: 40, w: 0.2, desc: 'Абсолютный мутагенный яд высшего тира (+40 урон).' },
      { n: '🧪 Термоплазменная обмотка лезвия', cat: 'meleeMod', slot: 'meleeMod', rank: 5, poison: 44, a: 44, w: 0.3, desc: 'Раскаляет клинок до температуры плазмы (+44 урон).' },
      { n: '🧪 Резонансный кристалл Первоисточника', cat: 'meleeMod', slot: 'meleeMod', rank: 5, poison: 38, a: 38, w: 0.25, desc: 'Дробит хитин на молекулярном уровне (+38 урон).' }
    ]
  };

  [1, 2, 3, 4, 5].forEach(r => {
    STIKS.RANKED_GEAR[r] = STIKS.RANKED_GEAR[r] || [];
    (MODS_BY_RANK[r] || []).forEach(m => {
      if (!STIKS.RANKED_GEAR[r].some(x => x && x.n === m.n)) {
        STIKS.RANKED_GEAR[r].push(m);
      }
    });
  });

  // Подключаем выпадение модификаторов в оружейных нычках (🔫)
  const prevGenCluster = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    const c = String(cat || 'supply').toLowerCase();
    if (c === 'weapon' && Math.random() < 0.22) {
      const targetRank = this.getSessionLootRank ? this.getSessionLootRank() : 1;
      const mods = (this.RANKED_GEAR[targetRank] || []).filter(x => x.slot === 'mod' || x.slot === 'meleeMod');
      if (mods.length) {
        const pick = mods[Math.floor(Math.random() * mods.length)];
        return Object.assign({}, pick, { q: 1 });
      }
    }
    return prevGenCluster(cat, domCal);
  };

  // Гарантируем наличие модификаторов огнестрела и холодного в Лавке
  const prevEnsureStock = STIKS.ensureTraderStock.bind(STIKS);
  STIKS.ensureTraderStock = function(hr) {
    const stock = prevEnsureStock(hr);
    if (!hr || !Array.isArray(stock)) return stock;
    const lvl = Number(hr.lvl || 0);
    const maxR = lvl >= 45 ? 5 : (lvl >= 30 ? 4 : (lvl >= 15 ? 3 : (lvl >= 5 ? 2 : 1)));
    const pool = this.RANKED_GEAR[maxR] || [];

    if (!stock.some(x => x && x.slot === 'mod')) {
      const gunMods = pool.filter(x => x.slot === 'mod');
      if (gunMods.length) stock.splice(2, 0, Object.assign({ q: 1 }, gunMods[Math.floor(Math.random() * gunMods.length)]));
    }
    if (!stock.some(x => x && x.slot === 'meleeMod')) {
      const melMods = pool.filter(x => x.slot === 'meleeMod');
      if (melMods.length) stock.splice(3, 0, Object.assign({ q: 1 }, melMods[Math.floor(Math.random() * melMods.length)]));
    }
    return stock;
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №27: ФИКС КОЛИЧЕСТВА ЛУТА ЗА ОБЫСК (1–5 ШТ.) И ПАЧЕК ПАТРОНОВ В НЫЧКАХ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  // 1. В нычках на карте патроны падают небольшими обоймами (3–8 шт.), чтобы не раздувать счётчик до 28+
  const prevGenCluster = STIKS.genClusterItem.bind(STIKS);
  STIKS.genClusterItem = function(cat, domCal) {
    const it = prevGenCluster(cat, domCal);
    if (it && (it.slot === 'mag' || it.cat === 'mag' || it.cat === 'ammo')) {
      it.q = it.qty = Math.floor(Math.random() * 6) + 3; // 3..8 патронов в нычке
    }
    return it;
  };

  // 2. Жёсткий контроль находок за 1 клик «Поиск (3)»: максимум 5 находок (без раздувания)
  const prevSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    if (!p || !Array.isArray(p.inv)) return prevSearchCell(onMove);

    const beforeSnapshot = JSON.parse(JSON.stringify(p.inv));
    const beforeTotalQ = beforeSnapshot.reduce((acc, x) => acc + (Number(x.q) || 1), 0);

    prevSearchCell(onMove);

    const afterTotalQ = p.inv.reduce((acc, x) => acc + (Number(x.q) || 1), 0);
    // Если за 1 обыск суммарно упало больше 12 единиц (с учётом россыпи патронов) — оставляем максимум 5 слотов находок
    if (afterTotalQ - beforeTotalQ > 12) {
      const keep = beforeSnapshot.slice();
      const added = p.inv.slice(beforeSnapshot.length).slice(0, 3);
      added.forEach(x => {
        if (x && (x.slot === 'mag' || x.cat === 'mag')) x.q = x.qty = Math.min(6, Number(x.q) || 4);
        else if (x) x.q = x.qty = Math.min(2, Number(x.q) || 1);
      });
      p.inv = this.stackInventory(keep.concat(added));
      this.syncHeroProfile(p);
      this.saveDB();
      if (this.renderGame) this.renderGame();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №28: ДЕГРАДАЦИЯ И ПОЛНОЕ ИСТОЩЕНИЕ НЫЧЕК ПРИ ОБЫСКЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const prevSearchCell = STIKS.searchCell.bind(STIKS);
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players && s.players[Number(s.activeIdx) || 0];
    const cell = p && s.grid && s.grid[p.y] && s.grid[p.y][p.x];
    if (!p || !cell) return;

    // Если клетка уже вычищена до нуля — блокируем бесконечный фарм без списания ОХ
    if (cell.depleted) {
      this.log(`📭 Точка [${p.x + 1}:${p.y + 1}] полностью вычищена — здесь больше нечего искать.`);
      if (this.renderGame) this.renderGame();
      return;
    }

    if ((Number(p.stepsLeft) || 0) < 3) {
      this.log('❌ Для поиска нужно минимум 3 ОХ!');
      return;
    }

    const hadLootIcon = Boolean(cell.lootType || cell.valuable);
    cell.searchCount = (Number(cell.searchCount) || 0) + 1;

    prevSearchCell(onMove);

    // Усиленная деградация клетки после каждого обыска
    cell.exhaust = (Number(cell.exhaust) || 0) - 1;

    // Ценная нычка выдерживает максимум 2 обыска, обычная — 1-2 обыска, после чего исчезает с карты
    const maxSearches = cell.valuable ? 2 : 1;
    if (cell.searchCount >= maxSearches || cell.exhaust <= -2) {
      cell.lootType = null;
      cell.valuable = false;
      cell.depleted = true;
      if (hadLootIcon) {
        this.log(`📭 Нычка на [${p.x + 1}:${p.y + 1}] полностью опустошена и закрыта.`);
      }
    } else if (hadLootIcon) {
      this.log(`📉 Нычка заметно оскудела (остался последний шанс обыска).`);
    }

    this.saveDB();
    if (this.renderGame) this.renderGame();
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №29: РЕБАЛАНС МАСТЕРА ОГНЯ И МАСТЕРА ЛЬДА В ПОЛОВИНУ (×0.5)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.DAR_HANDLERS) return;

  // 1. Мастер огня: ровно половина (×0.5) от исходного урона
  STIKS.DAR_HANDLERS.fire_master = function(ctx) {
    if (ctx.branchId === 'b1') {
      const retMult = STIKS.darScale(ctx.lvl, 1.5, 2.5);
      const wasOn = Boolean(ctx.p.fireShield && ctx.p.fireShield.active);
      ctx.p.fireShield = { active: !wasOn, retMult, tickMana: ctx.cost };
      ctx.popPlayer(wasOn ? '🔥 Щит выкл.' : `🔥 Огн. щит (${Math.round(retMult * 100)}%)`);
      ctx.log(wasOn ? '🔥 <b>[Огненный щит]</b> отключён.' : `🔥 <b>[Огненный щит]</b>: -50% урона, ответный ожог ${Math.round(retMult * 100)}%!`);
      return;
    }

    const maxTrg = Math.round(STIKS.darScale(ctx.lvl, 1, 6));
    const mult = STIKS.darScale(ctx.lvl, 3.0, 5.0);
    const origDmg = (12 + (ctx.p.stats.int || 10) * 0.6 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult;
    const dmg = Math.max(6, Math.round(origDmg * 0.5));

    ctx.alive.slice(0, maxTrg).forEach(en => ctx.dealDamage(en, dmg, `🔥 -${dmg}`));
    ctx.log(`🔥 <b>[Мастер огня]</b> (${Math.round(mult * 100)}%): огненный залп по ${dmg} урона!`);
  };

  // 2. Мастер льда: ровно половина (×0.5) от исходного урона
  STIKS.DAR_HANDLERS.ice_master = function(ctx) {
    if (ctx.branchId === 'b1') {
      const retMult = STIKS.darScale(ctx.lvl, 1.2, 2.2);
      const wasOn = Boolean(ctx.p.iceShell && ctx.p.iceShell.active);
      ctx.p.iceShell = { active: !wasOn, retMult, tickMana: ctx.cost };
      ctx.popPlayer(wasOn ? '❄️ Панцирь выкл.' : `❄️ Панцирь (${Math.round(retMult * 100)}%)`);
      ctx.log(wasOn ? '❄️ <b>[Ледяной панцирь]</b> отключён.' : `❄️ <b>[Ледяной панцирь]</b>: -50% урона, ответный холод ${Math.round(retMult * 100)}%!`);
      return;
    }

    const maxTrg = Math.round(STIKS.darScale(ctx.lvl, 1, 6));
    const mult = STIKS.darScale(ctx.lvl, 2.2, 4.0);
    const frostCut = STIKS.darScale(ctx.lvl, 0.25, 0.50);
    const freezeCh = STIKS.darScale(ctx.lvl, 0.30, 0.60);
    const origDmg = (11 + (ctx.p.stats.int || 10) * 0.55 + (ctx.p.stats.spi || 10) * 0.4) * mult * ctx.intMult;
    const dmg = Math.max(6, Math.round(origDmg * 0.5));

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
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ВИЗУАЛЬНЫЙ ПАТЧ V1: ШРИФТЫ, ОБЪЁМНЫЕ ПАНЕЛИ И ЖИВЫЕ ШКАЛЫ (ОТКАТЫВАЕМЫЙ МОДУЛЬ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function injectVisualCoreCss() {
    if (!document.getElementById('stiks-visual-v1-fonts')) {
      const l = document.createElement('link');
      l.id = 'stiks-visual-v1-fonts';
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600;700&family=Oswald:wght@500;700&display=swap';
      document.head.appendChild(l);
    }

    if (document.getElementById('stiks-visual-v1-css')) return;
    const st = document.createElement('style');
    st.id = 'stiks-visual-v1-css';
    st.textContent = `
      :root {
        --v1-font-mono: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace;
        --v1-font-head: 'Oswald', Impact, sans-serif;
      }
      body, .wrapper, #game-viewport, #sys-log {
        font-family: var(--v1-font-mono) !important;
        letter-spacing: -0.01em;
      }
      body {
        background: radial-gradient(circle at 50% 0%, #1c1012 0%, #090a0b 65%, #050607 100%) !important;
      }
      .wrapper {
        box-shadow: 0 0 36px rgba(0, 0, 0, 0.9), inset 0 0 24px rgba(110, 38, 38, 0.14) !important;
        background: linear-gradient(180deg, rgba(20, 14, 15, 0.96) 0%, rgba(11, 13, 12, 0.98) 100%) !important;
        border-radius: 10px !important;
      }
      .header, .header h1, .header h2, .v1-title {
        font-family: var(--v1-font-head) !important;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        text-shadow: 0 2px 8px rgba(220, 38, 38, 0.45);
      }
      .btn {
        font-family: var(--v1-font-mono) !important;
        background: linear-gradient(180deg, #1e2421 0%, #121614 100%) !important;
        border: 1px solid #5c2828 !important;
        border-radius: 6px !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.06) !important;
        transition: transform 0.08s ease, box-shadow 0.15s ease, filter 0.15s ease !important;
      }
      .btn:hover:not(:disabled) {
        filter: brightness(1.14);
        box-shadow: 0 0 10px rgba(212, 138, 138, 0.25), inset 0 1px 0 rgba(255, 255, 255, 0.12) !important;
      }
      .btn:active:not(:disabled) {
        transform: translateY(1px) scale(0.985);
      }
      .btn-primary {
        background: linear-gradient(180deg, #521b1b 0%, #2e0f0f 100%) !important;
        border-color: #a83838 !important;
        color: #ffe4e4 !important;
        box-shadow: 0 2px 8px rgba(185, 28, 28, 0.35), inset 0 1px 0 rgba(255, 180, 180, 0.18) !important;
      }
      .btn-danger {
        background: linear-gradient(180deg, #451216 0%, #24090b 100%) !important;
        border-color: #dc2626 !important;
        color: #fecaca !important;
      }
      #sys-log {
        background: linear-gradient(180deg, #070809 0%, #0d0a0b 100%) !important;
        border: 1px solid #4a1c1c !important;
        border-radius: 6px !important;
        box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.85) !important;
        line-height: 1.45 !important;
      }
      .v1-hud-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 5px;
        background: linear-gradient(180deg, #171011 0%, #0e0b0c 100%);
        border: 1px solid #6e2626;
        border-radius: 7px;
        padding: 6px;
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05), 0 3px 10px rgba(0, 0, 0, 0.5);
      }
      .v1-stat-pill {
        background: rgba(8, 10, 9, 0.85);
        border: 1px solid #381919;
        border-radius: 5px;
        padding: 4px 5px;
      }
      .v1-stat-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 9.5px;
        margin-bottom: 3px;
        color: #e6d5d5;
      }
      .v1-bar-track {
        width: 100%;
        height: 5px;
        background: #1f1213;
        border-radius: 3px;
        overflow: hidden;
        box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.8);
      }
      .v1-bar-fill {
        height: 100%;
        border-radius: 3px;
        transition: width 0.25s ease;
        background-image: linear-gradient(90deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 50%, rgba(0,0,0,0.2) 100%);
      }
    `;
    document.head.appendChild(st);
  }

  function makeBarPill(ico, label, cur, max, colorHex) {
    const c = Math.max(0, Math.round(Number(cur) || 0));
    const m = Math.max(1, Math.round(Number(max) || 1));
    const pct = Math.max(0, Math.min(100, Math.round((c / m) * 100)));
    return `<div class="v1-stat-pill">` +
      `<div class="v1-stat-top"><span>${ico} ${label}</span><b>${c}/${m}</b></div>` +
      `<div class="v1-bar-track"><div class="v1-bar-fill" style="width:${pct}%;background-color:${colorHex};"></div></div>` +
      `</div>`;
  }

  const prevEnsure = STIKS.ensureStaticLabels.bind(STIKS);
  STIKS.ensureStaticLabels = function() {
    injectVisualCoreCss();
    prevEnsure();
  };

  // Заменяем плоскую 6-ячеечную плашку характеристик в рейде на объёмную HUD-панель с прогресс-барами
  const prevRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    injectVisualCoreCss();
    prevRenderGame();

    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat) return;
    const p = s.players && s.players[Number(s.activeIdx) || 0];
    if (!p) return;

    const rootCol = vp.firstElementChild;
    const oldGrid = rootCol && rootCol.children && rootCol.children;
    if (oldGrid && oldGrid.style && oldGrid.style.gridTemplateColumns === 'repeat(3, 1fr)') {
      const spTitle = this.isRealSporeUnlocked(p) ? 'Споры' : 'Недуг';
      const hud = document.createElement('div');
      hud.className = 'v1-hud-grid';
      hud.innerHTML =
        makeBarPill('❤️', 'ОЗ', p.hp, p.maxHp, '#ef4444') +
        makeBarPill('🍖', 'Сыт', p.food, p.maxFood, '#f59e0b') +
        makeBarPill('💧', 'Жаж', p.water, p.maxWater, '#38bdf8') +
        makeBarPill('⚡', 'Бодр', p.stamina, p.maxStamina, '#22c55e') +
        makeBarPill('☣️', spTitle, p.spore, p.maxSpore, '#a855f7') +
        makeBarPill('🔮', 'Мана', p.mana, p.maxMana, '#6366f1');
      rootCol.replaceChild(hud, oldGrid);
    }
  };

  injectVisualCoreCss();
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ВИЗУАЛЬНЫЙ ПАТЧ V2: ПРОЦЕДУРНЫЕ HD-ТЕКСТУРЫ КАРТЫ 11x11 (ОТКАТЫВАЕМЫЙ МОДУЛЬ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function injectMapTexturesCss() {
    if (document.getElementById('stiks-visual-v2-map-css')) return;
    const st = document.createElement('style');
    st.id = 'stiks-visual-v2-map-css';
    st.textContent = `
      @keyframes v2PulseDanger {
        0%, 100% { box-shadow: inset 0 0 6px rgba(239,68,68,0.55), 0 0 4px rgba(239,68,68,0.35); }
        50% { box-shadow: inset 0 0 11px rgba(248,113,113,0.9), 0 0 8px rgba(239,68,68,0.65); }
      }
      @keyframes v2PulseLoot {
        0%, 100% { filter: drop-shadow(0 0 2px rgba(250,204,21,0.45)); }
        50% { filter: drop-shadow(0 0 6px rgba(250,204,21,0.95)); }
      }
      .v2-map-frame {
        position: relative;
        display: grid !important;
        grid-template-columns: repeat(11, 1fr) !important;
        gap: 2px !important;
        padding: 5px !important;
        background: radial-gradient(circle at center, #141817 0%, #070908 100%) !important;
        border: 2px solid #7c2d2d !important;
        border-radius: 8px !important;
        box-shadow: inset 0 0 22px rgba(0,0,0,0.95), 0 4px 14px rgba(0,0,0,0.75) !important;
      }
      .v2-tile {
        position: relative;
        aspect-ratio: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 3px;
        font-size: 13px;
        overflow: hidden;
        user-select: none;
        transition: transform 0.12s ease;
      }
      .v2-tile-road {
        background-color: #161a19;
        background-image:
          radial-gradient(circle at 25% 30%, rgba(255,255,255,0.04) 1px, transparent 1px),
          radial-gradient(circle at 75% 70%, rgba(0,0,0,0.35) 1px, transparent 1px),
          linear-gradient(135deg, rgba(255,255,255,0.02) 0%, rgba(0,0,0,0.18) 100%);
        background-size: 8px 8px, 6px 6px, 100% 100%;
        border: 1px solid #222926;
      }
      .v2-tile-crack::after {
        content: '';
        position: absolute;
        inset: 2px;
        border-top: 1px dashed rgba(148,163,184,0.14);
        transform: rotate(-28deg);
        pointer-events: none;
      }
      .v2-tile-water {
        background: radial-gradient(circle at 35% 35%, #16384d 0%, #0b1d29 80%);
        border: 1px solid #1e4e68;
      }
      .v2-tile-rock {
        background: linear-gradient(145deg, #2d3130 0%, #171a19 100%);
        border: 1px solid #474d4b;
      }
      .v2-tile-ruins {
        background: repeating-linear-gradient(45deg, #211a18, #211a18 3px, #161110 3px, #161110 6px);
        border: 1px solid #4a3531;
      }
      .v2-tile-fire {
        background: radial-gradient(circle, #5c1d0c 0%, #240b06 85%);
        border: 1px solid #ea580c;
      }
      .v2-tile-exit {
        background: radial-gradient(circle, #143d24 0%, #0a2113 85%);
        border: 1px dashed #4ade80 !important;
      }
      .v2-tile-loot {
        background: radial-gradient(circle, #242138 0%, #131121 85%);
        border: 1px solid #6366f1;
      }
      .v2-tile-loot span { animation: v2PulseLoot 2.2s infinite ease-in-out; }
      .v2-tile-enemy {
        background: radial-gradient(circle, #4c1414 0%, #240909 85%);
        border: 1px solid #ef4444;
        animation: v2PulseDanger 1.6s infinite ease-in-out;
      }
      .v2-tile-ally {
        background: radial-gradient(circle, #1d4d31 0%, #0f291a 85%);
        border: 1.5px solid #4ade80;
        box-shadow: 0 0 8px rgba(74,222,128,0.45);
      }
      .v2-fog-edge { opacity: 0.72; }
    `;
    document.head.appendChild(st);
  }

  const prevRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    injectMapTexturesCss();
    prevRenderGame();

    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    if (!s || !vp || s.combat) return;
    const p = s.players && s.players[Number(s.activeIdx) || 0];
    if (!p) return;

    // Исправляем замену верхней панели шкал V1 (children[1])
    const rootCol = vp.firstElementChild;
    const oldGrid = rootCol && rootCol.children && rootCol.children[1];
    if (oldGrid && oldGrid.style && oldGrid.style.gridTemplateColumns === 'repeat(3, 1fr)') {
      const spTitle = this.isRealSporeUnlocked(p) ? 'Споровый баланс' : 'Загадочный недуг';
      const pill = (ico, lbl, cur, max, col) => {
        const c = Math.max(0, Math.round(Number(cur) || 0));
        const m = Math.max(1, Math.round(Number(max) || 1));
        const pct = Math.max(0, Math.min(100, Math.round((c / m) * 100)));
        return `<div class="v1-stat-pill"><div class="v1-stat-top"><span>${ico} ${lbl}</span><b>${c}/${m}</b></div>` +
          `<div class="v1-bar-track"><div class="v1-bar-fill" style="width:${pct}%;background-color:${col};"></div></div></div>`;
      };
      const hud = document.createElement('div');
      hud.className = 'v1-hud-grid';
      hud.innerHTML =
        pill('❤️', 'ОЗ', p.hp, p.maxHp, '#ef4444') +
        pill('🍖', 'Сыт', p.food, p.maxFood, '#f59e0b') +
        pill('💧', 'Жаж', p.water, p.maxWater, '#38bdf8') +
        pill('⚡', 'Бодр', p.stamina, p.maxStamina, '#22c55e') +
        pill('☣️', spTitle, p.spore, p.maxSpore, '#a855f7') +
        pill('🔮', 'Мана', p.mana, p.maxMana, '#6366f1');
      rootCol.replaceChild(hud, oldGrid);
    }

    // Применяем процедурные HD-текстуры ко всем 121 клетке карты 11x11
    const mapGrid = vp.querySelector('div[style*="repeat(11,1fr)"]');
    if (!mapGrid) return;
    mapGrid.classList.add('v2-map-frame');

    let idx = 0;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const cellDiv = mapGrid.children[idx++];
        if (!cellDiv) continue;
        const gx = p.x + dx, gy = p.y + dy;
        const isEdge = Math.abs(dx) === 5 || Math.abs(dy) === 5;
        const rawSym = cellDiv.innerHTML;

        cellDiv.className = 'v2-tile' + (isEdge ? ' v2-fog-edge' : '');
        cellDiv.removeAttribute('style');

        if (gx < 0 || gx > 59 || gy < 0 || gy > 59) {
          cellDiv.classList.add('v2-tile-exit');
        } else {
          const cell = s.grid && s.grid[gy] && s.grid[gy][gx];
          const zHere = (s.zombies || []).find(z => z && z.x === gx && z.y === gy && !z.hidden);
          const pHere = (s.players || []).find(pl => pl && pl.x === gx && pl.y === gy && !pl.dead && !pl.escaped);

          if (pHere) cellDiv.classList.add('v2-tile-ally');
          else if (zHere) cellDiv.classList.add('v2-tile-enemy');
          else if (cell && cell.blocked) {
            if (cell.bType === 'Водоем') cellDiv.classList.add('v2-tile-water');
            else if (cell.bType === 'Пожар') cellDiv.classList.add('v2-tile-fire');
            else if (cell.bType === 'Руины') cellDiv.classList.add('v2-tile-ruins');
            else cellDiv.classList.add('v2-tile-rock');
          } else if (cell && cell.lootType) {
            cellDiv.classList.add('v2-tile-loot');
          } else {
            cellDiv.classList.add('v2-tile-road');
            if ((gx * 7 + gy * 13) % 5 === 0) cellDiv.classList.add('v2-tile-crack');
          }
        }
        cellDiv.innerHTML = rawSym ? `<span>${rawSym}</span>` : '';
      }
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ГРАФИЧЕСКИЙ ДВИЖОК V3 (ЧАСТЬ 1/2): ТЕКСТУРЫ И ЧАСТИЦЫ ДЛЯ HD CANVAS 2D
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const portraitCache = {};
  let asphaltPattern = null;

  STIKS._v3Assets = {
    getImg(src) {
      if (!src) return null;
      if (portraitCache[src]) return portraitCache[src];
      const img = new Image();
      img.onload = () => { img._ready = true; };
      img.onerror = () => { img._failed = true; };
      img.src = src;
      if (img.complete && img.naturalWidth > 0) img._ready = true;
      portraitCache[src] = img;
      return img;
    },

    getAsphalt(ctx) {
      if (asphaltPattern) return asphaltPattern;
      const off = document.createElement('canvas');
      off.width = off.height = 128;
      const octx = off.getContext('2d');
      octx.fillStyle = '#151918';
      octx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 400; i++) {
        const x = (i * 73) % 128, y = (i * 41) % 128;
        octx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.28)';
        octx.fillRect(x, y, 2, 2);
      }
      octx.strokeStyle = 'rgba(148,163,184,0.07)';
      octx.beginPath();
      octx.moveTo(12, 20); octx.lineTo(44, 52); octx.lineTo(68, 46);
      octx.moveTo(85, 90); octx.lineTo(118, 112);
      octx.stroke();
      asphaltPattern = ctx.createPattern(off, 'repeat');
      return asphaltPattern;
    },

    roundRect(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    },

    spores: Array.from({ length: 26 }, (_, i) => ({
      x: (i * 97) % 660, y: (i * 53) % 660, r: 1.3 + (i % 3) * 0.6,
      vx: 0.18 + (i % 4) * 0.06, vy: -0.14 - (i % 3) * 0.05, phase: i * 0.7
    }))
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ГРАФИЧЕСКИЙ ДВИЖОК V3 (ЧАСТЬ 2/2): ЖИВОЙ РЕНДЕР HD-КАРТЫ 660x660
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS._v3Assets) return;
  const A = STIKS._v3Assets;
  let rafId = null;

  function drawHdMap(canvas) {
    const s = STIKS.db && STIKS.db.session;
    if (!s || s.combat || !canvas || !document.body.contains(canvas)) return;
    const p = s.players && s.players[Number(s.activeIdx) || 0];
    if (!p || !Array.isArray(s.grid)) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 660, H = 660, T = 60, now = performance.now() * 0.001;
    ctx.fillStyle = A.getAsphalt(ctx) || '#141817';
    ctx.fillRect(0, 0, W, H);

    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const sx = (dx + 5) * T, sy = (dy + 5) * T, gx = p.x + dx, gy = p.y + dy;
        if (gx < 0 || gx > 59 || gy < 0 || gy > 59) {
          ctx.fillStyle = `rgba(22,101,52,${0.22 + Math.sin(now * 3 + dx + dy) * 0.08})`;
          ctx.fillRect(sx + 1, sy + 1, T - 2, T - 2);
          ctx.strokeStyle = 'rgba(74,222,128,0.55)';
          ctx.strokeRect(sx + 3, sy + 3, T - 6, T - 6);
          ctx.fillStyle = '#86efac'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
          ctx.fillText('ВЫХОД', sx + 30, sy + 34);
          continue;
        }
        const cell = s.grid[gy] && s.grid[gy][gx];
        ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.strokeRect(sx + 0.5, sy + 0.5, T - 1, T - 1);
        if (gx % 6 === 0 && cell && !cell.blocked) {
          ctx.fillStyle = 'rgba(234,179,8,0.14)'; ctx.fillRect(sx + 28, sy + 8, 4, 44);
        }
        if (cell && cell.blocked) {
          ctx.fillStyle = 'rgba(0,0,0,0.45)'; A.roundRect(ctx, sx + 7, sy + 9, 52, 52, 7); ctx.fill();
          ctx.fillStyle = cell.bType === 'Водоем' ? '#0f2e47' : (cell.bType === 'Пожар' ? '#7c2d12' : (cell.bType === 'Руины' ? '#261f1e' : '#2d3331'));
          A.roundRect(ctx, sx + 4, sy + 4, 52, 52, 7); ctx.fill();
          ctx.strokeStyle = cell.bType === 'Водоем' ? '#38bdf8' : (cell.bType === 'Пожар' ? '#f97316' : '#57534e');
          ctx.stroke();
          ctx.font = '22px sans-serif'; ctx.textAlign = 'center';
          const bi = { 'Скала': '⛰️', 'Водоем': '🌊', 'Руины': '🏚️', 'Обрыв': '🕳️', 'Пожар': '🔥' };
          ctx.fillText(bi[cell.bType] || '⛰️', sx + 30, sy + 38);
        } else if (cell && (cell.lootType || cell.isAzamatEaster || cell.isHellShortsSpot)) {
          const glow = cell.valuable ? '168,85,247' : '56,189,248';
          ctx.fillStyle = `rgba(${glow},${0.22 + Math.sin(now * 3 + gx) * 0.1})`;
          ctx.beginPath(); ctx.arc(sx + 30, sy + 30, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#141722'; A.roundRect(ctx, sx + 12, sy + 14, 36, 32, 6); ctx.fill();
          ctx.strokeStyle = `rgba(${glow},0.9)`; ctx.stroke();
          const ico = cell.isAzamatEaster ? '🍳' : (cell.isHellShortsSpot ? '🍑' : (cell.valuable ? '💎' : (cell.lootType === 'weapon' ? '🔫' : (cell.lootType === 'armor' ? '🛡️' : '🎒'))));
          ctx.font = '18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ico, sx + 30, sy + 36);
        }
        const zHere = (s.zombies || []).find(z => z && z.x === gx && z.y === gy && !z.hidden);
        if (zHere) {
          ctx.strokeStyle = zHere.isHuman ? 'rgba(250,204,21,0.75)' : 'rgba(239,68,68,0.85)';
          ctx.beginPath(); ctx.arc(sx + 30, sy + 30, 20 + Math.sin(now * 4 + gx) * 4, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = zHere.isHuman ? '#422006' : '#450a0a';
          ctx.beginPath(); ctx.arc(sx + 30, sy + 30, 17, 0, Math.PI * 2); ctx.fill();
          ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(zHere.isHuman ? '🧑' : '🧟', sx + 30, sy + 37);
        }
        const pHere = (s.players || []).find(pl => pl && pl.x === gx && pl.y === gy && !pl.dead && !pl.escaped);
        if (pHere) {
          const cx = sx + 30, cy = sy + 30, r = pHere.uid === p.uid ? 22 : 18;
          ctx.save();
          ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
          const specialIco = pHere.towingCar ? (pHere.towingCar.ico || '🚗') : (pHere.carryingCrown ? '👑' : null);
          const img = !specialIco ? A.getImg(STIKS.resolvePortrait(pHere)) : null;
          if (img && (img._ready || (img.complete && img.naturalWidth > 0))) {
            ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
          } else {
            ctx.fillStyle = (pHere.asInfected || pHere.isInfected) ? '#3b1526' : '#183324';
            ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
            ctx.font = '20px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(specialIco || ((pHere.asInfected || pHere.isInfected) ? '☣️' : '🧍'), cx, cy + 7);
          }
          ctx.restore();
          ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(cx, cy, r + 1.5, 0, Math.PI * 2); ctx.stroke();
          const hpR = Math.max(0.05, Math.min(1, (pHere.hp || 1) / Math.max(1, pHere.maxHp || 1)));
          ctx.strokeStyle = hpR > 0.5 ? '#4ade80' : (hpR > 0.25 ? '#facc15' : '#ef4444');
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(cx, cy, r + 1.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpR); ctx.stroke();
        }
      }
    }
    const fog = ctx.createRadialGradient(330, 330, 130, 330, 330, 430);
    fog.addColorStop(0, 'rgba(255,240,210,0.04)'); fog.addColorStop(1, 'rgba(4,5,7,0.68)');
    ctx.fillStyle = fog; ctx.fillRect(0, 0, W, H);
    A.spores.forEach(sp => {
      sp.x = (sp.x + sp.vx + W) % W; sp.y = (sp.y + sp.vy + H) % H;
      ctx.fillStyle = `rgba(192,132,252,${0.22 + Math.sin(now * 2 + sp.phase) * 0.15})`;
      ctx.beginPath(); ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2); ctx.fill();
    });
  }

  const prevRenderGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    prevRenderGame();
    const s = this.db && this.db.session, vp = document.getElementById('game-viewport');
    const oldGrid = vp && (vp.querySelector('.v2-map-frame') || vp.querySelector('div[style*="repeat(11,1fr)"]'));
    if (!s || s.combat || !oldGrid || !oldGrid.parentNode) return;
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;width:100%;aspect-ratio:1;border:2px solid #7c2d2d;border-radius:8px;overflow:hidden;background:#090b0a;';
    const canvas = document.createElement('canvas');
    canvas.width = 660; canvas.height = 660;
    canvas.style.cssText = 'width:100%;height:100%;display:block;cursor:pointer;';
    canvas.onclick = (ev) => {
      const r = canvas.getBoundingClientRect();
      const dx = Math.floor(((ev.clientX - r.left) / r.width) * 11) - 5;
      const dy = Math.floor(((ev.clientY - r.top) / r.height) * 11) - 5;
      if (dx === 0 && dy === 0) STIKS.searchCell(false);
      else if (Math.abs(dx) >= Math.abs(dy)) STIKS.stepPlayer(Math.sign(dx), 0);
      else STIKS.stepPlayer(0, Math.sign(dy));
    };
    wrap.appendChild(canvas); oldGrid.parentNode.replaceChild(wrap, oldGrid);
    drawHdMap(canvas);
    if (rafId) cancelAnimationFrame(rafId);
    const loop = () => { if (document.body.contains(canvas)) { drawHdMap(canvas); rafId = requestAnimationFrame(loop); } };
    rafId = requestAnimationFrame(loop);
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ГРАФИЧЕСКИЙ ДВИЖОК V4 (ЧАСТЬ 1/2): ВЕКТОРНЫЕ ИКОНКИ ПРЕДМЕТОВ И РАНГИ P1–P5
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const RANK_STYLES = {
    1: { col: '#9ca3af', bg: '#181b1a', glow: 'rgba(156,163,175,0.2)' },
    2: { col: '#38bdf8', bg: '#101d29', glow: 'rgba(56,189,248,0.28)' },
    3: { col: '#c084fc', bg: '#1e142b', glow: 'rgba(192,132,252,0.32)' },
    4: { col: '#f87171', bg: '#291215', glow: 'rgba(248,113,113,0.38)' },
    5: { col: '#fbbf24', bg: '#291f0e', glow: 'rgba(251,191,36,0.45)' }
  };

  STIKS.getItemVisualMeta = function(it) {
    const r = this.resolveItemRank ? this.resolveItemRank(it) : Math.max(1, Math.min(5, Number((it && it.rank) || 1)));
    const st = RANK_STYLES[r] || RANK_STYLES[1];
    const nm = String((it && (it.n || it.name)) || '').toLowerCase();
    const sl = (it && this.detectSlot) ? this.detectSlot(it) : ((it && it.slot) || '');
    const cat = String((it && (it.cat || it.type)) || '').toLowerCase();

    let svgBody = '';
    if (it && it.shame) {
      svgBody = `<circle cx="20" cy="20" r="12" fill="none" stroke="#f43f5e" stroke-width="2" stroke-dasharray="3 2"/><text x="20" y="25" text-anchor="middle" font-size="16">🤡</text>`;
    } else if (it && (it.pearl || nm.includes('жемчуг'))) {
      const pCol = nm.includes('бел') ? '#f8fafc' : (nm.includes('красн') ? '#ef4444' : '#334155');
      svgBody = `<circle cx="20" cy="20" r="11" fill="${pCol}" stroke="${st.col}" stroke-width="2"/><circle cx="16" cy="16" r="3" fill="#fff" fill-opacity="0.7"/>`;
    } else if (it && (it.isPeas || nm.includes('горох'))) {
      svgBody = `<path d="M10 26 Q20 10 30 14 Q26 28 10 26 Z" fill="#16a34a" stroke="#86efac" stroke-width="1.5"/><circle cx="16" cy="21" r="2.5" fill="#bbf7d0"/><circle cx="22" cy="18" r="2.5" fill="#bbf7d0"/>`;
    } else if (/щит/.test(nm)) {
      svgBody = `<path d="M20 7 L31 12 V21 C31 28 20 34 20 34 C20 34 9 28 9 21 V12 Z" fill="${st.col}" fill-opacity="0.25" stroke="${st.col}" stroke-width="2"/>`;
    } else if (sl === 'main') {
      svgBody = `<path d="M6 22 H26 L34 18 V22 H28 L25 28 H21 L23 23 H13 L11 29 H7 Z" fill="${st.col}"/><line x1="26" y1="19" x2="35" y2="19" stroke="#fff" stroke-width="1.5"/>`;
    } else if (sl === 'side') {
      svgBody = `<path d="M11 15 H28 V20 H21 L19 28 H14 L16 20 H11 Z" fill="${st.col}"/>`;
    } else if (sl === 'melee') {
      svgBody = `<path d="M10 30 L27 11 L31 13 L14 31 Z" fill="#e2e8f0" stroke="${st.col}" stroke-width="1.2"/><line x1="9" y1="27" x2="15" y2="32" stroke="#f59e0b" stroke-width="2.5"/>`;
    } else if (sl === 'mag' || cat === 'ammo') {
      svgBody = `<rect x="13" y="13" width="4" height="15" rx="1" fill="#fbbf24"/><rect x="19" y="11" width="4" height="17" rx="1" fill="#fbbf24"/><rect x="25" y="13" width="4" height="15" rx="1" fill="#fbbf24"/>`;
    } else if (sl === 'mod' || sl === 'meleeMod') {
      svgBody = `<circle cx="20" cy="20" r="10" fill="none" stroke="${st.col}" stroke-width="2"/><line x1="20" y1="7" x2="20" y2="33" stroke="${st.col}" stroke-width="1.2"/><line x1="7" y1="20" x2="33" y2="20" stroke="${st.col}" stroke-width="1.2"/>`;
    } else if (sl === 'armor') {
      svgBody = `<path d="M12 10 L16 10 L20 14 L24 10 L28 10 L31 18 L28 31 H12 L9 18 Z" fill="${st.col}" fill-opacity="0.3" stroke="${st.col}" stroke-width="1.8"/>`;
    } else if (sl === 'clothes') {
      svgBody = `<path d="M13 10 H27 L32 20 L27 22 V31 H13 V22 L8 20 Z" fill="#334155" stroke="${st.col}" stroke-width="1.6"/>`;
    } else if (sl === 'boots') {
      svgBody = `<path d="M14 10 H21 V22 L29 25 V30 H13 V10 Z" fill="#475569" stroke="${st.col}" stroke-width="1.6"/>`;
    } else if (sl === 'bag') {
      svgBody = `<rect x="11" y="12" width="18" height="20" rx="5" fill="#3f3f46" stroke="${st.col}" stroke-width="1.8"/><rect x="14" y="19" width="12" height="9" rx="2" fill="none" stroke="${st.col}" stroke-width="1.2"/>`;
    } else if (cat === 'med' || /аптеч|бинт|стимулятор|ампул|инъектор|таблет/.test(nm)) {
      svgBody = `<rect x="10" y="11" width="20" height="18" rx="4" fill="#450a0a" stroke="#ef4444" stroke-width="1.6"/><path d="M20 15 V25 M15 20 H25" stroke="#fca5a5" stroke-width="2.6"/>`;
    } else if (it && (it.alcohol || /водк|спирт|виски|коньяк|пиво|абсент|нектар/.test(nm))) {
      svgBody = `<path d="M17 8 H23 V13 L26 17 V31 H14 V17 L17 13 Z" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1.5"/>`;
    } else if (it && Number(it.water) > 0 && !(Number(it.food) > 0)) {
      svgBody = `<path d="M20 9 C20 9 28 19 28 24 C28 28.5 24.5 32 20 32 C15.5 32 12 28.5 12 24 C12 19 20 9 20 9 Z" fill="#0284c7" stroke="#7dd3fc" stroke-width="1.5"/>`;
    } else {
      svgBody = `<rect x="10" y="14" width="20" height="14" rx="4" fill="#78350f" stroke="#fbbf24" stroke-width="1.6"/><line x1="12" y1="19" x2="28" y2="19" stroke="#fde047" stroke-width="1.5"/>`;
    }

    const svg = `<svg viewBox="0 0 40 40" width="38" height="38" style="flex-shrink:0;background:${st.bg};border:1.5px solid ${st.col};border-radius:7px;box-shadow:0 0 8px ${st.glow};">${svgBody}</svg>`;
    return { rank: r, style: st, svg };
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ГРАФИЧЕСКИЙ ДВИЖОК V4 (ЧАСТЬ 2/2): ИЛЛЮСТРИРОВАННЫЕ КАРТОЧКИ В РЮКЗАКЕ И ЛАВКЕ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || !STIKS.getItemVisualMeta) return;

  // 1. Красивая кукла экипировки и карточки рюкзака (работает и в рейде, и на базе)
  STIKS.renderEquipModal = function(p) {
    if (p && this.enforceSlotRules) this.enforceSlotRules(p);
    const carry = this.getCarryInfo(p);
    const slotDefs = [
      ['main', '🔫 Основное'], ['side', '🔫 Доп. / Щит'],
      ['melee', '🔪 Холодное'], ['mag', '📦 Обойма'],
      ['mod', '🔭 Обвес'], ['meleeMod', '🧪 Яд клинка'],
      ['armor', '🛡️ Броня'], ['clothes', '🧥 Одежда'],
      ['boots', '👢 Обувь'], ['bag', '🎒 Рюкзак'],
      ['talisman', '🧿 Амулет']
    ];

    let h = '<div style="position:fixed;inset:0;background:rgba(5,7,6,0.94);z-index:9100;display:flex;align-items:center;justify-content:center;padding:10px;">';
    h += '<div style="width:100%;max-width:450px;max-height:92dvh;overflow-y:auto;border:1px solid #8f2d2d;background:#120d0e;padding:12px;border-radius:8px;box-shadow:0 0 28px rgba(0,0,0,0.9);">';
    h += `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;border-bottom:1px solid #5c2828;padding-bottom:6px;">` +
      `<b style="color:#ff9e9e;font-size:13px;">🎒 СНАРЯЖЕНИЕ (${carry.cur}/${carry.max} кг • ${carry.rawPct}%)</b>` +
      `<button class="btn btn-danger" style="width:auto !important;padding:4px 8px;font-size:11px;" onclick="STIKS.toggleInv()">✖</button></div>`;

    h += '<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:5px;margin-bottom:10px;">';
    slotDefs.forEach(([sk, lbl]) => {
      const eq = p.slots && p.slots[sk];
      if (!eq) {
        h += `<div style="display:flex;align-items:center;gap:6px;background:#0b0909;border:1px dashed #3d1c1c;padding:5px;border-radius:6px;font-size:10px;opacity:0.75;">` +
          `<div style="width:34px;height:34px;border-radius:6px;background:#141010;border:1px solid #2b1515;display:flex;align-items:center;justify-content:center;color:#5c3d3d;">+</div>` +
          `<div><div style="color:#a87f7f;font-size:9px;">${lbl}</div><div style="color:#5c4545;">пусто</div></div></div>`;
      } else {
        const vm = this.getItemVisualMeta(eq);
        h += `<div style="display:flex;align-items:center;gap:6px;background:${vm.style.bg};border:1px solid ${vm.style.col};padding:5px;border-radius:6px;font-size:10px;">${vm.svg}` +
          `<div style="flex:1;min-width:0;"><div style="color:#cbd5e1;font-size:8.5px;">${lbl} <b style="color:${vm.style.col};">[P${vm.rank}]</b></div>` +
          `<div style="color:#fff;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${eq.n || eq.name}</div>` +
          `<button class="btn" style="width:auto !important;padding:1px 6px;font-size:9px;margin-top:3px;" onclick="STIKS.unequipSlot('${sk}')">Снять</button></div></div>`;
      }
    });
    h += '</div>';

    h += `<div style="font-size:11.5px;color:#fbbf24;font-weight:bold;margin-bottom:6px;">📦 В РЮКЗАКЕ (${(p.inv || []).length}):</div>`;
    if (!p.inv || !p.inv.length) {
      h += '<div style="color:#7a6060;font-size:11px;text-align:center;padding:10px 0;">Рюкзак пуст.</div>';
    } else {
      const twoH = Boolean(p.slots && p.slots.main && this.isTwoHandedWeapon && this.isTwoHandedWeapon(p.slots.main));
      const hasGun = this.hasFirearmEquipped ? this.hasFirearmEquipped(p) : true;
      p.inv.forEach((it, idx) => {
        const vm = this.getItemVisualMeta(it);
        const sl = this.detectSlot(it);
        const isEquip = sl && !sl.startsWith('consumable_');
        let lockTxt = '';
        if (isEquip && this.canInfectedEquipItem && !this.canInfectedEquipItem(p, it)) lockTxt = '🔒 Нет Дара';
        else if (sl === 'side' && twoH) lockTxt = '🔒 2H';
        else if (sl === 'mod' && !hasGun) lockTxt = '🔒 Ствол';

        const actBtn = lockTxt
          ? `<button class="btn" disabled style="width:auto !important;padding:3px 6px;font-size:9px;opacity:0.55;color:#ff8a8a;">${lockTxt}</button>`
          : `<button class="btn btn-primary" style="width:auto !important;padding:3px 7px;font-size:10px;" onclick="STIKS.equipFromInv(${idx})">${isEquip ? 'Надеть' : 'Исп.'}</button>`;

        h += `<div style="display:flex;gap:8px;align-items:center;background:#141112;border:1px solid #381c1c;border-left:3px solid ${vm.style.col};padding:6px;margin-bottom:5px;border-radius:6px;">${vm.svg}` +
          `<div style="flex:1;min-width:0;"><div style="font-size:11px;color:#f8fafc;"><b>${it.n || it.name}</b>${(it.q || 1) > 1 ? ` <span style="color:#fde047;">x${it.q}</span>` : ''} <span style="color:${vm.style.col};font-weight:bold;">[P${vm.rank}]</span></div>` +
          `<div style="font-size:9.5px;color:#94a3b8;margin-top:2px;">${this.describeItem ? this.describeItem(it) : ''}</div></div>` +
          `<div style="display:flex;flex-direction:column;gap:3px;">${actBtn}<button class="btn btn-danger" style="width:auto !important;padding:2px 6px;font-size:9px;" onclick="STIKS.dropItem(${idx})">✖</button></div></div>`;
      });
    }
    return h + '</div></div>';
  };

  // 2. Иллюстрированные карточки товаров в Лавке и Логове
  const prevRenderShop = STIKS.renderShopModal.bind(STIKS);
  STIKS.renderShopModal = function() {
    prevRenderShop();
    const modal = document.getElementById('stiks-shop-modal');
    const hr = this.findHeroByUid(this.shopHeroUid);
    if (!modal || !hr) return;

    const stock = this.ensureTraderStock(hr);
    stock.forEach((it, idx) => {
      const btn = modal.querySelector(`button[onclick="STIKS.buyTraderItem(${idx})"]`);
      const row = btn && btn.parentNode && btn.parentNode.parentNode;
      if (row && !row.querySelector('svg')) {
        const vm = this.getItemVisualMeta(it);
        row.style.cssText = `display:flex;justify-content:space-between;align-items:center;padding:6px;margin-bottom:4px;background:${vm.style.bg};border:1px solid ${vm.style.col};border-radius:6px;gap:6px;`;
        row.insertAdjacentHTML('afterbegin', vm.svg);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ГРАФИЧЕСКИЙ ДВИЖОК V5: ЖИВЫЕ ПАНОРАМЫ ПОСЕЛЕНИЯ И ГНЕЗДА (ОТКАТЫВАЕМЫЙ МОДУЛЬ)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function injectBaseV5Css() {
    if (document.getElementById('stiks-visual-v5-css')) return;
    const st = document.createElement('style');
    st.id = 'stiks-visual-v5-css';
    st.textContent = `
      @keyframes v5SmokeRise {
        0% { transform: translateY(0) scale(0.8); opacity: 0.55; }
        100% { transform: translateY(-22px) scale(1.6); opacity: 0; }
      }
      @keyframes v5SporePulse {
        0%, 100% { opacity: 0.35; transform: scale(0.95); }
        50% { opacity: 0.95; transform: scale(1.12); }
      }
      @keyframes v5LanternGlow {
        0%, 100% { filter: drop-shadow(0 0 3px rgba(251,191,36,0.45)); }
        50% { filter: drop-shadow(0 0 9px rgba(251,191,36,0.9)); }
      }
      .v5-svg-scene g[onclick] {
        transition: transform 0.14s ease, filter 0.14s ease;
        transform-box: fill-box;
        transform-origin: center bottom;
      }
      .v5-svg-scene g[onclick]:hover {
        transform: translateY(-2px) scale(1.03);
        filter: brightness(1.22) drop-shadow(0 4px 8px rgba(250,204,21,0.35));
      }
      .v5-smoke { animation: v5SmokeRise 3.2s infinite ease-out; transform-box: fill-box; transform-origin: center; }
      .v5-spore { animation: v5SporePulse 2.6s infinite ease-in-out; transform-box: fill-box; transform-origin: center; }
      .v5-glow { animation: v5LanternGlow 2.4s infinite ease-in-out; }
    `;
    document.head.appendChild(st);
  }

  function enhanceSceneSvg(svgEl, isNest) {
    if (!svgEl || svgEl.dataset.v5Done) return;
    svgEl.dataset.v5Done = '1';
    svgEl.classList.add('v5-svg-scene');

    const ns = 'http://www.w3.org/2000/svg';
    const defs = document.createElementNS(ns, 'defs');
    defs.innerHTML = isNest
      ? `<radialGradient id="v5NestSky" cx="50%" cy="20%" r="80%"><stop offset="0%" stop-color="#2e1038"/><stop offset="100%" stop-color="#09060c"/></radialGradient>`
      : `<radialGradient id="v5SettSky" cx="50%" cy="15%" r="85%"><stop offset="0%" stop-color="#261c1a"/><stop offset="100%" stop-color="#090c0b"/></radialGradient>`;
    svgEl.insertBefore(defs, svgEl.firstChild);

    const bgRect = svgEl.querySelector('rect[width="360"]');
    if (bgRect) bgRect.setAttribute('fill', isNest ? 'url(#v5NestSky)' : 'url(#v5SettSky)');

    // Добавляем парящие частицы (пепел/фонари в Поселении или споры/коконы в Гнезде)
    const fxLayer = document.createElementNS(ns, 'g');
    fxLayer.setAttribute('pointer-events', 'none');
    let fxHtml = '';
    for (let i = 0; i < 14; i++) {
      const cx = 18 + ((i * 53) % 325);
      const cy = 16 + ((i * 29) % 160);
      const col = isNest ? (i % 2 === 0 ? '#d946ef' : '#a855f7') : (i % 2 === 0 ? '#fbbf24' : '#f97316');
      fxHtml += `<circle class="v5-spore" cx="${cx}" cy="${cy}" r="${1.2 + (i % 2) * 0.7}" fill="${col}" style="animation-delay:${(i * 0.3).toFixed(1)}s;"/>`;
    }
    if (!isNest) {
      fxHtml += `<circle class="v5-smoke" cx="268" cy="16" r="4" fill="#94a3b8"/>` +
                `<circle class="v5-smoke" cx="272" cy="14" r="3" fill="#cbd5e1" style="animation-delay:1.4s;"/>` +
                `<circle class="v5-glow" cx="32" cy="30" r="3" fill="#fde047"/>`;
    }
    fxLayer.innerHTML = fxHtml;
    svgEl.appendChild(fxLayer);
  }

  const prevRenderSett = STIKS.renderSettlementModal.bind(STIKS);
  STIKS.renderSettlementModal = function(lastMsg) {
    injectBaseV5Css();
    prevRenderSett(lastMsg);
    const modal = document.getElementById('stiks-settlement-modal');
    const svg = modal && modal.querySelector('svg');
    if (svg) enhanceSceneSvg(svg, false);
  };

  if (typeof STIKS.renderNestModal === 'function') {
    const prevRenderNest = STIKS.renderNestModal.bind(STIKS);
    STIKS.renderNestModal = function(lastMsg) {
      injectBaseV5Css();
      prevRenderNest(lastMsg);
      const modal = document.getElementById('stiks-nest-modal');
      const svg = modal && modal.querySelector('svg');
      if (svg) enhanceSceneSvg(svg, true);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПК-РЕЖИМ V6 (ЧАСТЬ 1/2): ШИРОКОФОРМАТНАЯ СЕТКА, ХОТКЕИ И ПК-ЗВУК
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function injectDesktopV6Css() {
    if (document.getElementById('stiks-desktop-v6-css')) return;
    const st = document.createElement('style');
    st.id = 'stiks-desktop-v6-css';
    st.textContent = `
      @media (min-width: 960px) {
        .wrapper {
          max-width: 1420px !important;
          width: 96vw !important;
          margin: 10px auto !important;
          padding: 12px 16px !important;
        }
        .v6-desktop-shell {
          display: grid;
          grid-template-columns: 280px minmax(480px, 640px) minmax(300px, 1fr);
          gap: 14px;
          align-items: start;
        }
        .v6-left-card, .v6-right-log {
          background: linear-gradient(180deg, #151011 0%, #0d0f0e 100%);
          border: 1px solid #6e2626;
          border-radius: 8px;
          padding: 10px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.65);
        }
        .v6-right-log #sys-log {
          height: 620px !important;
          max-height: 76dvh !important;
          font-size: 12px !important;
        }
        .v6-kbd-hint {
          display: flex;
          flex-wrap: wrap;
          gap: 4px;
          margin-top: 8px;
          font-size: 10px;
          color: #94a3b8;
        }
        .v6-kbd-hint span {
          background: #1a1516;
          border: 1px solid #4a1c1c;
          padding: 2px 5px;
          border-radius: 4px;
          color: #e2e8f0;
        }
      }
      @media (max-width: 959px) {
        .v6-left-card, .v6-kbd-hint { display: none !important; }
      }
    `;
    document.head.appendChild(st);
  }

  // Клавиатурное управление на ПК (WASD / Стрелки / F / 1-3 / I / P / Enter)
  if (typeof document !== 'undefined' && !global._stiksDesktopKeysBound) {
    global._stiksDesktopKeysBound = true;
    document.addEventListener('keydown', function(ev) {
      const tag = (ev.target && ev.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('div[id^="stiks-"][id$="-modal"], #stiks-p26-overlay, #stiks-ext-bsim-overlay, #stiks-intro-overlay, #stiks-quest-splash')) return;

      const s = STIKS.db && STIKS.db.session;
      if (!s || s.combat || s.humanEncounter || STIKS.lobbyPaused) return;

      const code = ev.code;
      if (code === 'ArrowUp' || code === 'KeyW') { ev.preventDefault(); STIKS.stepPlayer(0, -1); }
      else if (code === 'ArrowDown' || code === 'KeyS') { ev.preventDefault(); STIKS.stepPlayer(0, 1); }
      else if (code === 'ArrowLeft' || code === 'KeyA') { ev.preventDefault(); STIKS.stepPlayer(-1, 0); }
      else if (code === 'ArrowRight' || code === 'KeyD') { ev.preventDefault(); STIKS.stepPlayer(1, 0); }
      else if (code === 'KeyF' || code === 'KeyE') { ev.preventDefault(); STIKS.searchCell(false); }
      else if (code === 'Digit1') { ev.preventDefault(); STIKS.setMoveMode('careful'); }
      else if (code === 'Digit2') { ev.preventDefault(); STIKS.setMoveMode('fast'); }
      else if (code === 'Digit3') { ev.preventDefault(); STIKS.setMoveMode('run'); }
      else if (code === 'KeyI') { ev.preventDefault(); STIKS.toggleInv(); }
      else if (code === 'KeyP') { ev.preventDefault(); STIKS.toggleProfile(); }
      else if (code === 'Enter' || code === 'Space') { ev.preventDefault(); STIKS.nextTurn(); }
    });
  }

  // Кнопка проверки и разблокировки ПК-звука/голоса в верхней панели
  const prevEnsure = STIKS.ensureStaticLabels.bind(STIKS);
  STIKS.ensureStaticLabels = function() {
    injectDesktopV6Css();
    prevEnsure();
    const topBar = document.querySelector('.top-controls');
    if (topBar && !document.getElementById('btn-pc-audio-test')) {
      const b = document.createElement('button');
      b.id = 'btn-pc-audio-test';
      b.type = 'button';
      b.className = 'btn';
      b.style.cssText = 'border-color:#38bdf8;color:#bae6fd;';
      b.textContent = '🔊 ПК-Звук';
      b.title = 'Разблокировать и проверить звук и озвучку на ПК';
      b.onclick = function() {
        const ctx = STIKS._getAudioCtx();
        if (ctx && ctx.state === 'suspended') ctx.resume();
        STIKS.playDoubleSound();
        STIKS.sayAs('kachok', 'Аудиосистема СТИКСа на ПК активирована!');
        STIKS.log('🔊 ПК-звук и синтезатор речи проверены и готовы к работе.');
      };
      topBar.appendChild(b);
    }
  };

  injectDesktopV6Css();
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПК-РЕЖИМ V6 (ЧАСТЬ 2/2): ТАКТИЧЕСКАЯ КАРТОЧКА БОЙЦА И ПРАВЫЙ ТЕРМИНАЛ ЛОГА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  function restoreSysLogHome() {
    const logEl = document.getElementById('sys-log');
    const wrap = document.querySelector('.wrapper');
    const footer = document.getElementById('authors-footer');
    if (logEl && wrap && logEl.parentNode !== wrap) {
      if (footer && footer.parentNode === wrap) wrap.insertBefore(logEl, footer);
      else wrap.appendChild(logEl);
    }
  }

  function buildLeftHeroPanel(p, s) {
    const isInf = Boolean(p.asInfected || p.isInfected);
    const roleTxt = (STIKS.getHeroRoleTitle && ((p.lvl || 0) >= 2 || isInf || p.isKvaz || p.isLegendary)) ? STIKS.getHeroRoleTitle(p) : 'Выживший';
    const imgSrc = STIKS.resolvePortrait ? STIKS.resolvePortrait(p) : 'img/kachok.jpeg';
    const showStats = (Number(p.lvl) || 0) >= 5 || isInf;
    const st = p.stats || {};
    const statRow = (lbl, val) => `<div style="display:flex;justify-content:space-between;padding:2px 5px;background:#0a0c0b;border:1px solid #2b1515;border-radius:4px;font-size:10.5px;"><span>${lbl}</span><b>${showStats ? val : '???'}</b></div>`;

    const sl = p.slots || {};
    const eqLine = (ico, title, item) => `<div style="font-size:10px;padding:3px 5px;background:#0d0b0c;border-left:2px solid ${item ? '#4ade80' : '#475569'};margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">` +
      `${ico} <span style="color:#94a3b8;">${title}:</span> <b>${item ? (item.n || item.name) : '—'}</b></div>`;

    const carry = STIKS.getCarryInfo ? STIKS.getCarryInfo(p) : { cur: 0, max: 11, rawPct: 0 };
    const sqCount = Array.isArray(p.escortSquad) ? p.escortSquad.length : 0;

    return `<div class="v6-left-card">` +
      `<div style="display:flex;gap:8px;align-items:center;border-bottom:1px solid #4a1c1c;padding-bottom:8px;margin-bottom:8px;">` +
      `<img src="${imgSrc}" style="width:68px;height:80px;object-fit:cover;border-radius:6px;border:1.5px solid #8f2d2d;background:#140e0e;">` +
      `<div style="min-width:0;flex:1;"><div style="font-weight:bold;font-size:13px;color:#ffe4e4;">${p.family} ${p.name}</div>` +
      `<div style="color:#38bdf8;font-size:11px;margin-top:2px;">${roleTxt}</div>` +
      `<div style="color:#fbbf24;font-size:11px;margin-top:3px;">Ур.${p.lvl || 0} • 💎 ${p.spores || 0} сп.</div>` +
      `<div style="color:#94a3b8;font-size:10px;margin-top:2px;">🎒 Вес: ${carry.cur}/${carry.max} кг (${carry.rawPct}%)</div></div></div>` +

      `<div style="font-size:10.5px;color:#d48a8a;font-weight:bold;margin-bottom:4px;">📊 ХАРАКТЕРИСТИКИ:</div>` +
      `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:4px;margin-bottom:8px;">` +
      statRow('💪 Сила', st.str || 10) + statRow('🤸 Ловк', st.agi || 10) +
      statRow('⚡ Скор', st.spd || 10) + statRow('🛡️ Вын', st.end || 10) +
      statRow('🧠 Инт', st.int || 10) + statRow('🔮 Дух', st.spi || 10) + `</div>` +

      `<div style="font-size:10.5px;color:#d48a8a;font-weight:bold;margin-bottom:4px;">⚔️ В РУКАХ И НА ТЕЛЕ:</div>` +
      eqLine('🔫', 'Осн.', sl.main) +
      eqLine('🔫', 'Доп.', sl.side) +
      eqLine('🔪', 'Хол.', sl.melee) +
      eqLine('📦', 'Патр.', sl.mag) +
      eqLine('🛡️', 'Броня', sl.armor) +
      eqLine('🧿', 'Амулет', sl.talisman) +
      (sqCount > 0 ? `<div style="margin-top:6px;padding:4px 6px;background:#132118;border:1px solid #2e7d4f;border-radius:4px;font-size:10.5px;color:#86efac;">🐕 Свита в строю: <b>${sqCount}/5</b></div>` : '') +
      `</div>`;
  }

  const prevLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    restoreSysLogHome();
    prevLobby();
  };

  const prevGame = STIKS.renderGame.bind(STIKS);
  STIKS.renderGame = function() {
    restoreSysLogHome();
    prevGame();

    const s = this.db && this.db.session;
    const vp = document.getElementById('game-viewport');
    const logEl = document.getElementById('sys-log');
    if (!s || !vp || s.combat || !logEl) return;
    if (typeof window !== 'undefined' && window.innerWidth < 960) return;

    const p = s.players && s.players[Number(s.activeIdx) || 0];
    const centerCol = vp.firstElementChild;
    if (!p || !centerCol) return;

    const shell = document.createElement('div');
    shell.className = 'v6-desktop-shell';
    shell.innerHTML = buildLeftHeroPanel(p, s);

    const rightCol = document.createElement('div');
    rightCol.className = 'v6-right-log';
    rightCol.innerHTML = `<div style="font-size:11px;color:#ff9e9e;font-weight:bold;margin-bottom:6px;border-bottom:1px solid #4a1c1c;padding-bottom:4px;">📟 БОРТОВОЙ ТЕРМИНАЛ УЛЬЯ</div>`;
    rightCol.appendChild(logEl);

    const kbd = document.createElement('div');
    kbd.className = 'v6-kbd-hint';
    kbd.innerHTML = `<span>WASD / ⬆⬇⬅➡ Шаг</span><span>F Поиск</span><span>1/2/3 Скорость</span><span>I Вещи</span><span>P Дела</span><span>Space Конец хода</span>`;
    rightCol.appendChild(kbd);

    shell.appendChild(centerCol);
    shell.appendChild(rightCol);
    vp.innerHTML = '';
    vp.appendChild(shell);
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ХРОНИКА ВЫЖИВШЕГО V7 (ЧАСТЬ 1/2): ЛИТЕРАТУРНЫЙ ГЕНЕРАТОР И СЖАТИЕ ШАГОВ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const WALK_TALES = [
    '{name} долго блуждал по пустым, затянутым белёсой дымкой улицам мёртвого квартала, прислушиваясь к ветру в пустых глазницах окон, пока ',
    '{name} осторожно петлял между ржавыми остовами машин и завалами бетона, экономя силы и вглядываясь в тени подворотен, пока ',
    'Тяжёлая тишина кластера давила на виски: {name} шаг за шагом прочёсывал заброшенный проспект, пока ',
    '{name} молча мерил шагами потрескавшийся асфальт, обходя подозрительные лужи и осыпающиеся стены, пока '
  ];

  const INF_WALK_TALES = [
    '{name} крался по пустым руинам, втягивая ноздрями густой запах озона и чужой плоти, пока ',
    'Звериный инстинкт гнал вперёд: {name} бесшумно скользил вдоль обрушенных стен мёртвого города, пока '
  ];

  STIKS.addChronicleEvent = function(heroOrPl, kind, detail) {
    if (!heroOrPl) return;
    const real = this.findHeroByUid ? (this.findHeroByUid(heroOrPl.uid) || heroOrPl) : heroOrPl;
    if (!real) return;
    real.chronicle = Array.isArray(real.chronicle) ? real.chronicle : [];
    real._chronIdleSteps = Number(real._chronIdleSteps || 0);

    const nm = real.name || 'Выживший';
    const isInf = Boolean((real.isInfected || real.asInfected || real.arch === 'infected') && !real.isKvaz);

    if (kind === 'step') {
      real._chronIdleSteps += 1;
      if (real._chronIdleSteps >= 10) {
        const pool = isInf ? INF_WALK_TALES : WALK_TALES;
        const tpl = pool[Math.floor(Math.random() * pool.length)].replace(/\{name\}/g, nm);
        real._chronPendingWalk = tpl + 'не вышел на новый перекрёсток.';
        real.chronicle.push({ t: Date.now(), tag: 'Путь', text: real._chronPendingWalk });
        real._chronPendingWalk = '';
        real._chronIdleSteps = 0;
      }
      return;
    }

    let prefix = '';
    if (real._chronIdleSteps >= 3) {
      const pool = isInf ? INF_WALK_TALES : WALK_TALES;
      prefix = pool[Math.floor(Math.random() * pool.length)].replace(/\{name\}/g, nm);
    }
    real._chronIdleSteps = 0;

    let body = '';
    if (kind === 'raid_start') body = `${nm} шагнул за периметр в кластер (${detail}).`;
    else if (kind === 'loot') body = prefix ? `не наткнулся на тайник: ${detail}.` : `В руинах ${nm} обнаружил добычу: ${detail}.`;
    else if (kind === 'combat_win') body = prefix ? `из тени не рванули враги! В жестокой схватке ${nm} выстоял (${detail}).` : `Стычка закончилась победой: ${nm} уцелел (${detail}).`;
    else if (kind === 'gift') body = `Кровь Улья отозвалась внутри: ${detail}`;
    else if (kind === 'base') body = `На базе: ${detail}`;
    else if (kind === 'exit') body = `${nm} благополучно выбрался за периметр кластера (${detail}).`;
    else if (kind === 'death') body = `💀 ПОСЛЕДНЯЯ ЗАПИСЬ: ${detail} На этом путь ${nm} в СТИКСе оборвался...`;
    else body = prefix ? `не произошло неожиданное: ${detail}` : detail;

    real.chronicle.push({ t: Date.now(), tag: kind, text: prefix + body, fatal: kind === 'death' });
    if (real.chronicle.length > 120) {
      real.chronicle.splice(1, real.chronicle.length - 120);
    }
    if (heroOrPl !== real) {
      heroOrPl.chronicle = real.chronicle;
      heroOrPl._chronIdleSteps = real._chronIdleSteps;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ХРОНИКА ВЫЖИВШЕГО V7 (ЧАСТЬ 2/2): АВТО-ЗАПИСЬ СОБЫТИЙ И КНИГА В ЛОББИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS || typeof STIKS.addChronicleEvent !== 'function') return;

  // 1. Окно чтения личного дневника (хроники) персонажа
  STIKS.openHeroChronicle = function(fam, idx) {
    const hr = this.db && this.db.families && this.db.families[fam] && this.db.families[fam][idx];
    if (!hr) return;
    const old = document.getElementById('stiks-chronicle-modal');
    if (old) old.remove();

    const entries = Array.isArray(hr.chronicle) ? hr.chronicle : [];
    const isDead = hr.status === 'dead';
    const ov = document.createElement('div');
    ov.id = 'stiks-chronicle-modal';
    ov.style.cssText = 'position:fixed;inset:0;background:rgba(4,5,7,0.95);z-index:9890;display:flex;align-items:center;justify-content:center;padding:12px;font-family:Georgia,serif;';

    let bodyHtml = '';
    if (!entries.length) {
      bodyHtml = `<div style="color:#94a3b8;font-style:italic;text-align:center;padding:24px 8px;">Страницы этого дневника пока чисты. Отправьте бойца в рейд, чтобы началась его история...</div>`;
    } else {
      bodyHtml = entries.map((e, i) => {
        const dt = e.t ? new Date(e.t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' }) : '';
        const st = e.fatal
          ? 'background:#2b1114;border:1px solid #ef4444;color:#fecaca;font-weight:bold;'
          : 'background:rgba(28,22,18,0.85);border-left:3px solid #d97706;color:#f3e8d2;';
        return `<div style="${st}padding:8px 10px;border-radius:5px;margin-bottom:7px;font-size:12.5px;line-height:1.5;">` +
          `<div style="font-family:monospace;font-size:9.5px;color:#b45309;margin-bottom:2px;">Глава ${i + 1}${dt ? ' • ' + dt : ''}</div>` +
          `<div>${e.text}</div></div>`;
      }).join('');
    }

    ov.innerHTML = `<div style="width:100%;max-width:480px;max-height:88dvh;display:flex;flex-direction:column;background:linear-gradient(180deg,#1c1612 0%,#120e0b 100%);border:2px solid #b45309;border-radius:10px;overflow:hidden;box-shadow:0 0 32px rgba(0,0,0,0.95);">` +
      `<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#241b15;border-bottom:1px solid #78350f;">` +
      `<div><b style="color:#fbbf24;font-size:14px;">📜 ХРОНИКА: ${hr.family} ${hr.name}</b>` +
      `<div style="font-family:monospace;font-size:10px;color:${isDead ? '#f87171' : '#86efac'};">${isDead ? '💀 Посмертные записи (Ур.' + (hr.lvl || 0) + ')' : '🟢 Жив • Ур.' + (hr.lvl || 0)}</div></div>` +
      `<button class="btn btn-danger" style="width:auto;padding:4px 9px;" onclick="document.getElementById('stiks-chronicle-modal').remove()">✖</button></div>` +
      `<div style="padding:12px;overflow-y:auto;flex:1;">${bodyHtml}</div></div>`;
    document.body.appendChild(ov);
  };

  // 2. Перехват ключевых событий для автоматической записи в хронику
  const prevLaunch = STIKS.launchMap.bind(STIKS);
  STIKS.launchMap = function(dKey = 'start') {
    prevLaunch(dKey);
    const s = this.db && this.db.session;
    const locNames = { start: 'Периметр кластера', easy: 'Лёгкий сектор', norm: 'Средний сектор', hard: 'Сложный сектор', hell: 'Пекло Улья', junkyard: 'Автосвалка', cemetery: 'Древнее Кладбище' };
    if (s && Array.isArray(s.players)) {
      s.players.forEach(pl => this.addChronicleEvent(pl, 'raid_start', locNames[dKey] || dKey));
      this.saveDB();
    }
  };

  const prevStep = STIKS.stepPlayer.bind(STIKS);
  STIKS.stepPlayer = function(dx, dy) {
    const s = this.db && this.db.session;
    const p = s && s.players && s.players[Number(s.activeIdx) || 0];
    const ox = p ? p.x : 0, oy = p ? p.y : 0;
    const willExit = p && (ox + dx < 0 || ox + dx > 59 || oy + dy < 0 || oy + dy > 59);
    prevStep(dx, dy);
    if (!p) return;
    if (willExit && p.escaped) {
      this.addChronicleEvent(p, 'exit', `Ур.${p.lvl || 0}, 💎 ${p.spores || 0} сп.`);
      this.saveDB();
    } else if (p.x !== ox || p.y !== oy) {
      this.addChronicleEvent(p, 'step', '');
    }
  };

  const prevAnnounce = STIKS.announceLoot.bind(STIKS);
  STIKS.announceLoot = function(p, foundItems) {
    prevAnnounce(p, foundItems);
    if (p && Array.isArray(foundItems) && foundItems.length) {
      const names = foundItems.slice(0, 3).map(x => x.n || x.name).join(', ');
      this.addChronicleEvent(p, 'loot', names);
      this.saveDB();
    }
  };

  const prevVic = STIKS._onBsimVictory.bind(STIKS);
  STIKS._onBsimVictory = function(st) {
    prevVic(st);
    const p = st && st.player && st.player.heroRef;
    const ens = (st && st.enemies) || [];
    if (p && ens.length) {
      const lead = ens[0].name || 'врагами';
      this.addChronicleEvent(p, 'combat_win', `повержены ${lead} (${ens.length} шт.)`);
      this.saveDB();
    }
  };

  const prevDef = STIKS._onBsimDefeat.bind(STIKS);
  STIKS._onBsimDefeat = function(st) {
    prevDef(st);
    const p = st && st.player && st.player.heroRef;
    const ens = (st && st.enemies) || [];
    if (p && p.dead) {
      const killer = (ens[0] && ens[0].name) || 'тварей Улья';
      this.addChronicleEvent(p, 'death', `Боец пал в неравной схватке против ${killer}.`);
      this.saveDB();
    }
  };

  // 3. Кнопка «📜 Хроника» в карточке каждого бойца (живого и погибшего) в Лобби
  const prevLobby = STIKS.renderLobby.bind(STIKS);
  STIKS.renderLobby = function() {
    prevLobby();
    if (!this.activeFamily) return;
    const list = this.db.families[this.activeFamily] || [];
    const famEsc = this.activeFamily.replace(/'/g, "\\'");
    list.forEach((hr, idx) => {
      if (!hr) return;
      const delBtn = document.querySelector(`button[onclick="STIKS.delHero('${famEsc}',${idx})"]`);
      if (delBtn && delBtn.parentNode && !delBtn.parentNode.querySelector('.btn-hero-chronicle')) {
        const b = document.createElement('button');
        b.className = 'btn btn-hero-chronicle';
        b.style.cssText = 'width:auto;padding:4px 7px;font-size:10px;border-color:#d97706;color:#fde68a;';
        b.textContent = '📜 Хроника';
        b.title = 'Читать путевой дневник персонажа (включая посмертные записи)';
        b.onclick = () => STIKS.openHeroChronicle(famEsc, idx);
        delBtn.parentNode.insertBefore(b, delBtn);
      }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №35: МНОЖИТЕЛЬ ЗДОРОВЬЯ ИГРОКА ×3.5
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const prevNormalize = STIKS.normalizePlayerStats.bind(STIKS);
  STIKS.normalizePlayerStats = function(p) {
    prevNormalize(p);
    if (!p || !p.stats) return;
    const endVal = Number(p.stats.end) || 10;
    const isKvaz = Boolean(p.isKvaz);
    const prevMax = Number(p.maxHp) || 49;
    const nextMax = Math.max(42, Math.round((14 + endVal * 1.35) * 3.5 * (isKvaz ? 1.5 : 1)));
    p.maxHp = nextMax;
    if (!p._hp35Init || p.hp > p.maxHp) {
      p.hp = p.maxHp;
      p._hp35Init = true;
    } else if (nextMax > prevMax && p.hp > 0) {
      p.hp = Math.min(p.maxHp, p.hp + (nextMax - prevMax));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// ПАТЧ №36: ЭКСПОНЕНТА ОЗ ВРАГОВ (+10%/УР.), ПОРЕЗКА -3%/Р И -4%/Р И ×0.9 АТАКА
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const CORE = global.STIKS_COMBAT_CORE;
  const UI = global.BSIM_UI;
  if (!STIKS) return;

  const EXP_RANK_HP = Array.of(12, 36, 85, 190, 440, 980, 1850, 3100, 6800, 15500);
  const BASE_RANK_DMG = Array.of(2, 5, 12, 24, 40, 70, 116, 184, 355, 554);

  if (CORE && Array.isArray(CORE.Z_RANKS)) {
    CORE.Z_RANKS.forEach((z, idx) => {
      if (!z) return;
      if (EXP_RANK_HP.at(idx)) z.hp = EXP_RANK_HP.at(idx);
      if (BASE_RANK_DMG.at(idx)) z.dmg = Math.max(1, Math.round(BASE_RANK_DMG.at(idx) * 0.9));
    });
  }

  STIKS.calcEnemyExpHp = function(rank, lvl, isScrubber) {
    const r = Math.max(0, Math.min(9, Number(rank) || 0));
    const zInfo = (CORE && CORE.Z_RANKS && CORE.Z_RANKS.at(r)) || { minLvl: 0 };
    const baseHp = EXP_RANK_HP.at(r) || 12;
    const extraLvls = Math.max(0, (Number(lvl) || zInfo.minLvl || 0) - (Number(zInfo.minLvl) || 0));
    let hp = Math.round(baseHp * Math.pow(1.10, extraLvls));
    if (isScrubber) hp = Math.round(hp * 1.5);
    return Math.max(10, hp);
  };

  const prevTriggerEnc = STIKS.triggerEncounter.bind(STIKS);
  STIKS.triggerEncounter = function(p, zMarker) {
    prevTriggerEnc(p, zMarker);
    const s = this.db && this.db.session;
    if (s && s.combat && Array.isArray(s.combat.enemies)) {
      s.combat.enemies.forEach(en => {
        if (!en || en.isHuman) return;
        const r = Math.max(0, Math.min(9, Number(en.rank) || 0));
        en.hp = en.maxHp = this.calcEnemyExpHp(r, en.lvl, en.isScrubber);
        const baseD = BASE_RANK_DMG.at(r) || en.dmg || 2;
        en.dmg = Math.max(1, Math.round(baseD * 0.9 * (en.isScrubber ? 1.5 : 1)));
      });
    }
  };

  if (CORE && typeof CORE.startFromHero === 'function') {
    const prevStart = CORE.startFromHero.bind(CORE);
    CORE.startFromHero = function(hero, enemiesRaw, zId) {
      if (Array.isArray(enemiesRaw)) {
        enemiesRaw.forEach(en => {
          if (en && !en.isHuman) {
            const r = Math.max(0, Math.min(9, Number(en.rank) || 0));
            en.hp = en.maxHp = STIKS.calcEnemyExpHp(r, en.lvl, en.isScrubber);
            const baseD = BASE_RANK_DMG.at(r) || en.dmg || 2;
            en.dmg = Math.max(1, Math.round(baseD * 0.9 * (en.isScrubber ? 1.5 : 1)));
          }
        });
      }
      return prevStart(hero, enemiesRaw, zId);
    };
  }

  if (UI && CORE) {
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
        if (this.renderBattle) this.renderBattle();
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
          if (curP.heroRef) curP.heroRef.hp = curP.hp;
          if (this.renderBattle) this.renderBattle();
        }
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// АПГРЕЙД АУДИО V8-ENGINE: МНОГОКАНАЛЬНЫЙ MIDI-СИНТЕЗАТОР И ПОЛНЫЕ ПЕСНИ
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  const AUD = global.BSIM_AUDIO;
  if (!AUD) return;

  function ensureMidiBus(c) {
    if (c._midiMaster) return c._midiMaster;
    const master = c.createGain();
    master.gain.value = 0.85;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 4;
    const delay = c.createDelay(0.5);
    delay.delayTime.value = 0.22;
    const fb = c.createGain(); fb.gain.value = 0.24;
    const wet = c.createGain(); wet.gain.value = 0.28;
    delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(comp);
    master.connect(comp); master.connect(delay); comp.connect(c.destination);
    c._midiMaster = master;
    return master;
  }

  function playDrumHit(c, bus, kind, now) {
    if (kind === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(115, now); o.frequency.exponentialRampToValueAtTime(36, now + 0.14);
      g.gain.setValueAtTime(0.16, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      o.connect(g); g.connect(bus); o.start(now); o.stop(now + 0.17);
    } else if (kind === 'snare') {
      const len = Math.floor(c.sampleRate * 0.11);
      const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.04));
      const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; flt.type = 'bandpass'; flt.frequency.value = 1800;
      g.gain.setValueAtTime(0.09, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(flt); flt.connect(g); g.connect(bus); src.start(now);
    } else if (kind === 'hat') {
      const len = Math.floor(c.sampleRate * 0.045);
      const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource(), flt = c.createBiquadFilter(), g = c.createGain();
      src.buffer = buf; flt.type = 'highpass'; flt.frequency.value = 6500;
      g.gain.setValueAtTime(0.04, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      src.connect(flt); flt.connect(g); g.connect(bus); src.start(now);
    }
  }

  function playMidiNote(c, bus, note, step, withDrums) {
    const now = c.currentTime;
    const dur = Math.max(0.14, (note.d || 0.18) * 1.45);
    const freq = note.f;
    const vol = Math.min(0.09, (note.v || 0.04) * 1.35);

    const o1 = c.createOscillator(), o2 = c.createOscillator();
    const flt = c.createBiquadFilter(), g = c.createGain();
    o1.type = note.t === 'sawtooth' ? 'sawtooth' : 'triangle';
    o2.type = 'sine';
    o1.frequency.setValueAtTime(freq, now);
    o2.frequency.setValueAtTime(freq * 1.0035, now);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(freq * 4.5, now);
    flt.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.7), now + dur);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, now + dur);

    o1.connect(flt); o2.connect(flt); flt.connect(g); g.connect(bus);
    o1.start(now); o2.start(now);
    o1.stop(now + dur + 0.02); o2.stop(now + dur + 0.02);

    if (step % 2 === 0) {
      const bOsc = c.createOscillator(), bGain = c.createGain();
      bOsc.type = 'triangle'; bOsc.frequency.setValueAtTime(freq * 0.5, now);
      bGain.gain.setValueAtTime(0.001, now);
      bGain.gain.linearRampToValueAtTime(vol * 0.85, now + 0.02);
      bGain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 1.3);
      bOsc.connect(bGain); bGain.connect(bus);
      bOsc.start(now); bOsc.stop(now + dur * 1.35);
    }
    if (step % 4 === 0) {
      [1, 1.5].forEach(ratio => {
        const pOsc = c.createOscillator(), pGain = c.createGain();
        pOsc.type = 'sine'; pOsc.frequency.setValueAtTime(freq * ratio, now);
        pGain.gain.setValueAtTime(0.001, now);
        pGain.gain.linearRampToValueAtTime(vol * 0.34, now + 0.08);
        pGain.gain.exponentialRampToValueAtTime(0.0008, now + dur * 2.2);
        pOsc.connect(pGain); pGain.connect(bus);
        pOsc.start(now); pOsc.stop(now + dur * 2.25);
      });
    }
    if (withDrums) {
      if (step % 4 === 0) playDrumHit(c, bus, 'kick', now);
      else if (step % 4 === 2) playDrumHit(c, bus, 'snare', now);
      else playDrumHit(c, bus, 'hat', now);
    }
  }

  // Расширяем треки до развёрнутых композиций (добавляем вариации на октаву и бриджи к каждому треку)
  (AUD.TRACKS || []).forEach(tr => {
    if (!tr || !Array.isArray(tr.notes) || tr._expandedFull) return;
    tr._expandedFull = true;
    const base = tr.notes.slice();
    const verse2 = base.map(n => n.f > 0 ? Object.assign({}, n, { f: Math.round(n.f * 1.122 * 10) / 10 }) : n);
    const chorus = base.map(n => n.f > 0 ? Object.assign({}, n, { f: Math.round(n.f * 1.498 * 10) / 10, t: 'sawtooth' }) : n);
    tr.notes = base.concat(base, verse2, chorus, base);
  });

  AUD.startLoop = function() {
    if (this.bgmTimer) clearInterval(this.bgmTimer);
    const tr = this.TRACKS.at(this.trackIdx) || this.TRACKS.at(0);
    const stepMs = (tr && tr.ms) ? tr.ms : 190;
    this.bgmTimer = setInterval(() => {
      if (!this.bgmOn) return;
      const c = this.ensureCtx();
      if (!c) return;
      const bus = ensureMidiBus(c);
      const curTr = this.TRACKS.at(this.trackIdx) || this.TRACKS.at(0);
      const seq = curTr.notes || [];
      const note = seq.at(this.stepIdx % seq.length);
      const curStep = this.stepIdx++;
      if (note && note.f > 0) playMidiNote(c, bus, note, curStep, true);
      else if (curStep % 2 === 0) playDrumHit(c, bus, curStep % 4 === 0 ? 'kick' : 'snare', c.currentTime);
    }, stepMs);
  };

  // Прокачиваем также фоновую музыку Поселения и Рейда до мягкого MIDI-звучания с пэдами
  if (STIKS && STIKS.ambientAudio) {
    STIKS.ambientAudio.playMode = function(newMode) {
      if (STIKS.db && STIKS.db.session && STIKS.db.session.combat) { this.stop(); return; }
      if (!this.on) { this.stop(); return; }
      if (this.mode === newMode && this.timer) return;
      this.stop(); this.mode = newMode; this.step = 0;
      const list = newMode === 'settlement' ? this.SETTLEMENT_TRACKS : this.RAID_TRACKS;
      const tr = list[Math.floor(Math.random() * list.length)];
      if (!tr) return;
      this.timer = setInterval(() => {
        if (!this.on || (STIKS.db && STIKS.db.session && STIKS.db.session.combat)) { this.stop(); return; }
        const c = STIKS._getAudioCtx();
        if (!c) return;
        const bus = ensureMidiBus(c);
        const note = tr.notes[this.step % tr.notes.length];
        const sIdx = this.step++;
        if (note && note.f > 0) playMidiNote(c, bus, note, sIdx, false);
      }, tr.ms);
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
// ============================================================================
// АПГРЕЙД ГОЛОСА V9: НЕЙРОСЕТЕВЫЕ ГОЛОСА АУДИОКНИГИ (DMITRY / SVETLANA NATURAL)
// ============================================================================
(function(global) {
  'use strict';
  const STIKS = global.STIKS;
  if (!STIKS) return;

  const FEM_ROLES = ['tatan', 'strip', 'nanny', 'cashier', 'schoolgirl', 'vet', 'legend_f', 'legend_kvaz_f'];

  function pickBestVoices() {
    if (!('speechSynthesis' in global)) return { male: null, female: null, narrator: null };
    const all = global.speechSynthesis.getVoices() || [];
    const ru = all.filter(v => String(v.lang || '').toLowerCase().includes('ru'));
    if (!ru.length) return { male: null, female: null, narrator: null };

    // Приоритет: нейросетевые Natural / Online голоса (уровень аудиокниг)
    const maleNat = ru.find(v => /dmitry.*natural|dmitry.*online|pavel.*natural/i.test(v.name))
      || ru.find(v => /dmitry|pavel|mikhail|yuri|maxim|google русский/i.test(v.name));

    const femNat = ru.find(v => /svetlana.*natural|svetlana.*online|dariya.*natural|irina.*natural/i.test(v.name))
      || ru.find(v => /svetlana|dariya|irina|elena|milena|katya|google русский/i.test(v.name));

    return {
      male: maleNat || ru[0],
      female: femNat || ru[0],
      narrator: maleNat || femNat || ru[0]
    };
  }

  const _stabSayAs = STIKS.sayAs.bind(STIKS);
  STIKS.sayAs = function(role, txt, onDone) {
    if (role === 'stab_nickolay' || role === 'stab_nataly' || role === 'stab_mary') {
      return _stabSayAs(role, txt, onDone);
    }
    const voiceBtn = document.getElementById('btn-voice');
    const isMuted = (voiceBtn && voiceBtn.innerText.includes('ВЫКЛ')) || !this.voiceOn;
    if (isMuted || !('speechSynthesis' in global)) {
      if (onDone) onDone();
      return;
    }

    global.speechSynthesis.cancel();
    const isNarrator = (role === 'narrator');
    const styledTxt = isNarrator ? txt : this.formatSpeech(role, txt);
    const dbVoice = (global.STIKS_DB && global.STIKS_DB.VOICE_CFG && global.STIKS_DB.VOICE_CFG[role]) || null;
    const isFemRole = FEM_ROLES.includes(role);

    let cfg = dbVoice || {
      p: isNarrator ? 0.94 : (isFemRole ? 1.08 : (role === 'kvaz' ? 0.62 : 0.92)),
      r: isNarrator ? 0.96 : (role === 'kvaz' ? 0.86 : 1.02),
      pause: isNarrator ? 260 : 170
    };

    const s = this.db && this.db.session;
    if (s && s.players && s.players[s.activeIdx] && role === 'tatan' && (s.players[s.activeIdx].lvl || 0) >= 15 && cfg.p15) {
      cfg = Object.assign({}, cfg, { p: cfg.p15 });
    }

    const voices = pickBestVoices();
    const chosenVoice = isNarrator ? voices.narrator : (isFemRole ? voices.female : voices.male);
    const isNatural = Boolean(chosenVoice && /natural|online|google/i.test(chosenVoice.name));

    // Для нейросетевых голосов выравниваем pitch ближе к 1.0, чтобы не искажать бархатный тембр диктора
    const basePitch = isNatural
      ? (role === 'kvaz' ? 0.72 : (isFemRole ? 1.03 : 0.96))
      : cfg.p;

    const queue = [];
    styledTxt.split('|HIC|').forEach((seg, idx, arr) => {
      seg.split('|KPAUSE|').forEach((sub, sIdx, sArr) => {
        sub.split(/([.!?]+|,)/).reduce((acc, cur) => {
          const t = cur.trim();
          if (!t) return acc;
          if (/^[.!?]+$|,$/.test(t)) {
            if (acc.length) acc[acc.length - 1] += t;
          } else acc.push(t);
          return acc;
        }, []).forEach((c, cIdx, cArr) => {
          const isLastK = (sIdx < sArr.length - 1 && cIdx === cArr.length - 1);
          const hasPunct = /[.!?,]+$/.test(c);
          queue.push({ t: c, hic: false, kp: isLastK, pp: hasPunct });
        });
      });
      if (idx < arr.length - 1) queue.push({ t: 'иИииК!', hic: true, kp: false, pp: false });
    });

    if (cfg.growl) this.playGrowl(Math.min(7, styledTxt.length * 0.07));

    const speakNext = () => {
      const item = queue.shift();
      if (!item) {
        if (onDone) setTimeout(onDone, 320);
        return;
      }
      const u = new SpeechSynthesisUtterance(item.t);
      u.lang = /^[a-zA-Z\s.,!?']+$/.test(item.t) ? 'en-US' : 'ru-RU';
      if (chosenVoice && u.lang === 'ru-RU') u.voice = chosenVoice;
      u.pitch = item.hic ? 1.55 : basePitch;
      u.rate = item.hic ? 2.40 : cfg.r;
      let pause = cfg.pause || 180;
      if (item.hic) pause = 90;
      else if (item.kp) pause = Math.round(pause * 1.2);
      else if (item.pp) pause = isNarrator ? 280 : (cfg.punctPause || 190);
      u.onend = () => setTimeout(speakNext, pause);
      u.onerror = () => setTimeout(speakNext, pause);
      global.speechSynthesis.speak(u);
    };
    speakNext();
  };

  // Пролог читается бархатным голосом диктора аудиокниги ('narrator')
  const prevShowIntro = STIKS.showIntro.bind(STIKS);
  STIKS.showIntro = function(p) {
    prevShowIntro(p);
    const rawText = `${(p && p.name) || 'Выживший'} очнулся на холодном полу под вой сирены СТИКСа. В запертом номере пахло пылью и озоном. Толкнув дверь, он шагнул на пустую улицу мёртвого города.`;
    this.sayAs('narrator', rawText);
  };

  // Каноничный обыск нычки по 2d6 поверх всех старых патчей:
  // - обычный бросок: 1..6 вещей текущего ранга локации
  // - дубль 2-2..6-6: d1 + d2 вещей максимального ранга локации
  // - дубль 1-1: ровно 1 вещь рангом выше текущей локации
  STIKS.searchCell = function(onMove) {
    if (onMove) return;
    const s = this.db && this.db.session;
    if (!s || s.combat) return;
    const p = s.players && s.players.at(Number(s.activeIdx) || 0);
    const cell = p && s.grid && s.grid.at(p.y) && s.grid.at(p.y).at(p.x);
    if (!p || !cell) return;

    if (cell.isAzamatEaster) {
      if ((Number(p.stepsLeft) || 0) < 3) { this.log('❌ Для обыска нужно минимум 3 ОХ!'); return; }
      p.stepsLeft -= 3; cell.isAzamatEaster = false; cell.lootType = null; cell.valuable = false;
      this.playRustleSound(); this.saveDB(); if (this.renderGame) this.renderGame();
      if (typeof this.showAzamatModal === 'function') this.showAzamatModal(p);
      return;
    }
    if (cell.isHellShortsSpot) {
      if ((Number(p.stepsLeft) || 0) < 3) { this.log('❌ Для обыска нужно минимум 3 ОХ!'); return; }
      p.stepsLeft -= 3; cell.isHellShortsSpot = false; cell.lootType = null; cell.valuable = false;
      this.playRustleSound();
      p.inv = Array.isArray(p.inv) ? p.inv : Array.of();
      p.inv.push({ n: '🫛 Горох Улья (субстрат)', cat: 'supply', slot: 'use', isPeas: true, rank: 2, w: 0, q: 1 });
      p.inv = this.stackInventory(p.inv);
      this.syncHeroProfile(p); this.saveDB();
      if (this.renderGame) this.renderGame();
      if (typeof this.showHellShortsModal === 'function') this.showHellShortsModal(p);
      return;
    }
    if (cell.carCache) {
      if ((Number(p.stepsLeft) || 0) < 3) { this.log('❌ Для обыска нужно минимум 3 ОХ!'); return; }
      if (p.towingCar) { this.log('⚠️ Вы уже тащите машину на буксире!'); return; }
      p.stepsLeft -= 3; cell.carCache = false; cell.lootType = null; cell.valuable = false;
      this.playRustleSound(); this.saveDB(); if (this.renderGame) this.renderGame();
      const models = Array.of(
        { key: 'prius',  name: '🚗 Toyota Prius (Легковушка)', ico: '🚗', towPen: 1, trunk: 500,  maxHp: 90,  maxFuel: 60 },
        { key: 'tundra', name: '🚙 Toyota Tundra (Джип)',       ico: '🚙', towPen: 2, trunk: 1000, maxHp: 140, maxFuel: 100 },
        { key: 'ural',   name: '🚛 Военный Урал (Грузовик)',    ico: '🚛', towPen: 3, trunk: 3000, maxHp: 220, maxFuel: 180 }
      );
      const pick = models.at(Math.floor(Math.random() * models.length));
      p.towingCar = Object.assign({ hp: Math.round(pick.maxHp * 0.35), fuel: 0, armorLvl: 0, weapon: null, loot: Array.of() }, pick);
      this.normalizePlayerStats(p); this.saveDB();
      this.log(`⛓️ ${p.name} нашёл и взял на буксир: <b>${pick.name}</b> (-${pick.towPen} ОХ)!`);
      if (this.renderGame) this.renderGame();
      return;
    }

    if (cell.depleted) {
      this.log(`📭 Точка [${p.x + 1}:${p.y + 1}] полностью вычищена — здесь больше нечего искать.`);
      if (this.renderGame) this.renderGame();
      return;
    }
    if ((Number(p.stepsLeft) || 0) < 3) {
      this.log('❌ Для поиска нужно минимум 3 ОХ!');
      return;
    }

    p.stepsLeft -= 3;
    this.playRustleSound();

    const d1 = Math.floor(Math.random() * 6) + 1;
    const d2 = Math.floor(Math.random() * 6) + 1;
    const isDouble = (d1 === d2);
    const isOneOne = (d1 === 1 && d2 === 1);

    if (isDouble) {
      this.playDoubleSound();
      this.grantActionXp(p, 'spi', 1);
    }

    const baseRank = this.getSessionLootRank ? this.getSessionLootRank() : 1;
    const cats = Array.of('weapon', 'armor', 'supply');
    const foundItems = Array.of();

    if (isOneOne) {
      const higherRank = Math.min(5, baseRank + 1);
      const savedGetRank = this.getSessionLootRank;
      this.getSessionLootRank = () => higherRank;
      try {
        const bonusItem = this.genClusterItem(cell.lootType || cats.at(Math.floor(Math.random() * 3)), cell.domCal || '12g');
        if (bonusItem && this.canPickItem(p, bonusItem)) {
          p.inv.push(bonusItem);
          foundItems.push(bonusItem);
        }
      } finally {
        this.getSessionLootRank = savedGetRank;
      }
      this.log(`🎲✨ <b>ДУБЛЬ [1-1]!</b> Найдена редкая вещь на ранг выше локации (<b>P${higherRank}</b>)!`);
    } else {
      const qty = isDouble ? (d1 + d2) : d1;
      if (isDouble) {
        this.log(`🎲🔥 <b>ДУБЛЬ [${d1}-${d2}]!</b> Богатая нычка — выпало <b>${qty}</b> предметов максимального ранга локации (<b>P${baseRank}</b>)!`);
      }
      for (let i = 0; i < qty; i++) {
        const item = this.genClusterItem(cell.lootType || cats.at(Math.floor(Math.random() * 3)), cell.domCal || '12g');
        if (item && this.canPickItem(p, item)) {
          p.inv.push(item);
          foundItems.push(item);
        }
      }
    }

    if (!this.isRealSporeUnlocked(p) && !p.asInfected && Math.random() < 0.02) {
      const guide = { n: '📘 Руководство по выживанию в Улье', cat: 'supply', slot: 'use', isGuide: true, w: 0.2, q: 1, rank: 2 };
      p.inv.push(guide);
      foundItems.push(guide);
    }

    cell.searchCount = (Number(cell.searchCount) || 0) + 1;
    cell.exhaust = (Number(cell.exhaust) || 0) - 1;
    const maxSearches = cell.valuable ? 2 : 1;
    if (cell.searchCount >= maxSearches || cell.exhaust <= -2) {
      cell.lootType = null;
      cell.valuable = false;
      cell.depleted = true;
    }

    if (foundItems.length) {
      p.inv = this.stackInventory(p.inv);
      this.grantActionXp(p, 'int', 0.25 * Math.min(6, foundItems.length));
      this.log(`🔍 Поиск [${d1}-${d2}] (${foundItems.length} шт.): ${foundItems.map(x => x.n).join(', ')}.`);
      this.announceLoot(p, foundItems);
    } else {
      this.grantActionXp(p, 'int', 0.25);
      this.log(`🔍 Поиск [${p.x + 1}:${p.y + 1}]: пусто.`);
    }

    if (typeof this.addChronicleEvent === 'function' && foundItems.length) {
      this.addChronicleEvent(p, 'loot', foundItems.slice(0, 3).map(x => x.n || x.name).join(', '));
    }

    this.syncHeroProfile(p);
    this.saveDB();
    if (this.renderGame) this.renderGame();
  };

  // Добавляем кнопку «🔊 Прочесть вслух» в окно Хроники выжившего
  if (typeof STIKS.openHeroChronicle === 'function') {
    const prevChron = STIKS.openHeroChronicle.bind(STIKS);
    STIKS.openHeroChronicle = function(fam, idx) {
      prevChron(fam, idx);
      const modal = document.getElementById('stiks-chronicle-modal');
      const hr = this.db && this.db.families && this.db.families[fam] && this.db.families[fam][idx];
      if (!modal || !hr || !Array.isArray(hr.chronicle) || !hr.chronicle.length) return;

      const hdr = modal.firstElementChild && modal.firstElementChild.firstElementChild;
      if (hdr && !document.getElementById('btn-chronicle-read')) {
        const b = document.createElement('button');
        b.id = 'btn-chronicle-read';
        b.className = 'btn btn-primary';
        b.style.cssText = 'width:auto;padding:4px 8px;font-size:10px;margin-right:4px;';
        b.textContent = '🎧 Слушать';
        b.onclick = () => {
          const fullStory = hr.chronicle.slice(-8).map(e => e.text).join(' ');
          STIKS.sayAs('narrator', fullStory);
        };
        hdr.insertBefore(b, hdr.lastElementChild);
      }
    };
  }
})(typeof window !== 'undefined' ? window : globalThis);
