/* ══════════════════════════════════════════════
   LEVELUP LIFE — app.js
   All app logic: Auth, Player State, Quests,
   Meals, Workout, TDEE, Dashboard
══════════════════════════════════════════════ */

'use strict';

/* ── CONSTANTS ── */
const HOST_USER = 'NamoINWZA';
const HOST_PASS = '18112552';

const EXP_PER_LEVEL = 100;   // base EXP needed per level (scales)
const LEVEL_TITLES  = [
  'Beginner', 'Apprentice', 'Explorer', 'Fighter', 'Warrior',
  'Knight', 'Hero', 'Champion', 'Legend', 'Mythic', 'GOD'
];
const CHAR_AVATARS  = ['🧙','⚔️','🛡️','🏹','🔮','👑','🦅','🌟','💎','🔥','⚡'];
const WORKOUT_ICONS = { วิ่ง:'🏃', เวท:'🏋️', ว่ายน้ำ:'🏊', ปั่นจักรยาน:'🚴', โยคะ:'🧘', ชก:'🥊', เดิน:'🚶' };

/* ══════════════════════════════════════
   LOCAL STORAGE HELPERS
══════════════════════════════════════ */
const Store = {
  get: (k, def = null) => {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
  },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

/* ══════════════════════════════════════
   PLAYER STATE
══════════════════════════════════════ */
const Player = {
  _defaults() {
    return { level:1, exp:0, money:0, streak:0, lastDate:'', questsDone:[], workouts:[], tdee:null };
  },
  load()  { return Store.get('player', this._defaults()); },
  save(p) { Store.set('player', p); },
  get()   { return this.load(); },

  addExp(amount) {
    const p = this.load();
    p.exp += amount;
    let leveled = false;
    while (p.exp >= this.expNeeded(p.level)) {
      p.exp -= this.expNeeded(p.level);
      p.level++;
      leveled = true;
    }
    this.save(p);
    return leveled ? p.level : false;
  },

  addMoney(amount) {
    const p = this.load();
    p.money += amount;
    this.save(p);
  },

  completeQuest(questId) {
    const p = this.load();
    if (!p.questsDone.includes(questId)) {
      p.questsDone.push(questId);
      this.save(p);
      return true;
    }
    return false;
  },

  isDone(questId) {
    return this.load().questsDone.includes(questId);
  },

  expNeeded(level) {
    return Math.floor(EXP_PER_LEVEL * Math.pow(1.4, level - 1));
  },

  getTitle(level) {
    return LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];
  },

  getAvatar(level) {
    return CHAR_AVATARS[Math.min(level - 1, CHAR_AVATARS.length - 1)];
  },

  checkStreak() {
    const p = this.load();
    const today = new Date().toDateString();
    if (p.lastDate === today) return;
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    p.streak = (p.lastDate === yesterday) ? (p.streak + 1) : 1;
    p.lastDate = today;
    this.save(p);
  },

  addWorkout(wo) {
    const p = this.load();
    p.workouts = p.workouts || [];
    p.workouts.unshift({ ...wo, id: Date.now(), time: new Date().toLocaleString('th-TH') });
    if (p.workouts.length > 50) p.workouts.pop();
    this.save(p);
  }
};

/* ══════════════════════════════════════
   DATA STORE (Meals & Quests — host managed)
══════════════════════════════════════ */
const Data = {
  getMeals()   { return Store.get('meals',  []); },
  getQuests()  { return Store.get('quests', []); },
  setMeals(v)  { Store.set('meals', v); },
  setQuests(v) { Store.set('quests', v); },

  addMeal(meal)   { const m = this.getMeals(); m.push(meal); this.setMeals(m); },
  addQuest(quest) { const q = this.getQuests(); q.push(quest); this.setQuests(q); },

  deleteMeal(id) {
    this.setMeals(this.getMeals().filter(m => m.id !== id));
  },
  deleteQuest(id) {
    this.setQuests(this.getQuests().filter(q => q.id !== id));
  },

  seedDefaults() {
    if (this.getMeals().length === 0) {
      const defaultMeals = [
        { id: 1, name: 'ข้าวผัดกุ้ง', cal: 520, cat: 'อาหารหลัก', note: 'โปรตีนสูง', img: '' },
        { id: 2, name: 'ส้มตำไก่ย่าง', cal: 420, cat: 'อาหารหลัก', note: 'คลีน', img: '' },
        { id: 3, name: 'โจ๊กหมู', cal: 280, cat: 'อาหารเช้า', note: 'ย่อยง่าย', img: '' },
        { id: 4, name: 'สลัดผัก', cal: 150, cat: 'ของว่าง', note: 'แคลต่ำ', img: '' },
        { id: 5, name: 'นมโปรตีน', cal: 200, cat: 'เครื่องดื่ม', note: 'หลังออกกำลังกาย', img: '' },
      ];
      this.setMeals(defaultMeals);
    }
    if (this.getQuests().length === 0) {
      const defaultQuests = [
        { id: 10, name: 'วิ่ง 5 กม.', desc: 'วิ่งให้ครบ 5 กิโลเมตร', exp: 80, money: 30, cat: 'ออกกำลังกาย', diff: 'medium', img: '' },
        { id: 11, name: 'กินผักทุกมื้อ', desc: 'กินผักทุกมื้ออาหารใน 1 วัน', exp: 50, money: 20, cat: 'อาหาร', diff: 'easy', img: '' },
        { id: 12, name: 'ออกกำลังกาย 1 ชั่วโมง', desc: 'ออกกำลังกายต่อเนื่อง 60 นาที', exp: 150, money: 60, cat: 'ออกกำลังกาย', diff: 'hard', img: '' },
        { id: 13, name: 'ดื่มน้ำ 8 แก้ว', desc: 'ดื่มน้ำให้ครบ 8 แก้วต่อวัน', exp: 30, money: 10, cat: 'ไลฟ์สไตล์', diff: 'easy', img: '' },
      ];
      this.setQuests(defaultQuests);
    }
  }
};

/* ══════════════════════════════════════
   UI HELPERS
══════════════════════════════════════ */
let _toastTimer;
function toast(msg, type = 'default', duration = 3000) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = 'toast' + (type !== 'default' ? ` ${type}` : '');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
}

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(`screen-${id}`).classList.add('active');
}

function showModal(id) { document.getElementById(id).classList.remove('hidden'); }
function hideModal(id) { document.getElementById(id).classList.add('hidden'); }

function qs(sel) { return document.querySelector(sel); }
function qid(id) { return document.getElementById(id); }

function setHTML(id, html) { const el = qid(id); if (el) el.innerHTML = html; }

function emptyState(icon, msg) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><div>${msg}</div></div>`;
}

/* ══════════════════════════════════════
   APP — LOGIN & ROUTING
══════════════════════════════════════ */
const App = {
  _role: 'user',

  setRole(role, btn) {
    this._role = role;
    document.querySelectorAll('.role-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
  },

  login() {
    const user = qid('login-user').value.trim();
    const pass = qid('login-pass').value.trim();
    const err  = qid('login-error');
    err.textContent = '';

    if (this._role === 'host') {
      if (user === HOST_USER && pass === HOST_PASS) {
        showScreen('dashboard');
        Dash.init();
      } else {
        err.textContent = '❌ ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
      }
      return;
    }

    // User login — accept any non-empty username
    if (!user) { err.textContent = '❌ กรุณากรอกชื่อผู้ใช้'; return; }
    Store.set('username', user);
    Player.checkStreak();
    Data.seedDefaults();
    showScreen('app');
    this.initApp();
  },

  logout() {
    showScreen('login');
    qid('login-user').value = '';
    qid('login-pass').value = '';
    qid('login-error').textContent = '';
  },

  initApp() {
    this.renderHUD();
    this.showTab('home', qs('.nav-btn'));
    this.renderQuests();
    this.renderMeals();
    this.renderWorkouts();
  },

  /* ── NAV ── */
  showTab(name, btn) {
    document.querySelectorAll('.tab-pane').forEach(t => t.classList.remove('active'));
    const pane = qid(`tab-${name}`);
    if (pane) pane.classList.add('active');

    if (btn) {
      document.querySelectorAll('.topbar-nav .nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }

    if (name === 'home')    this.renderHomeSummary();
    if (name === 'quests')  this.renderQuests();
    if (name === 'meal')    this.renderMeals();
    if (name === 'workout') this.renderWorkouts();
  },

  /* ── HUD ── */
  renderHUD() {
    const p = Player.get();
    qid('hud-level').textContent  = p.level;
    qid('hud-exp').textContent    = p.exp;
    qid('hud-money').textContent  = p.money;
    qid('stat-level').textContent = p.level;
    qid('stat-money').textContent = p.money;
    qid('char-name-display').textContent  = Store.get('username', 'Player');
    qid('char-title-display').textContent = Player.getTitle(p.level);
    qid('char-avatar').textContent        = Player.getAvatar(p.level);

    // EXP bar
    const needed = Player.expNeeded(p.level);
    const pct    = Math.min((p.exp / needed) * 100, 100).toFixed(1);
    qid('exp-bar-fill').style.width = `${pct}%`;
    qid('stat-exp-text').textContent = `${p.exp}/${needed}`;
  },

  /* ── HOME SUMMARY ── */
  renderHomeSummary() {
    const p = Player.get();
    qid('sum-quests').textContent  = p.questsDone.length;
    qid('sum-meals').textContent   = Data.getMeals().length;
    qid('sum-workouts').textContent = (p.workouts || []).length;
    qid('sum-streak').textContent  = p.streak || 0;
  },

  /* ── RANDOM MEAL ── */
  rollMeal() {
    const meals = Data.getMeals();
    if (!meals.length) { toast('ยังไม่มีรายการอาหาร', 'error'); return; }
    const m   = meals[Math.floor(Math.random() * meals.length)];
    const box = qid('today-meal-display');
    const imgTag = m.img
      ? `<img src="${m.img}" style="width:64px;height:64px;object-fit:cover;border-radius:8px;" />`
      : `<div style="width:64px;height:64px;background:var(--panel);border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:28px;">🍱</div>`;
    box.innerHTML = `<div class="rolled-meal">
      ${imgTag}
      <div class="rolled-meal-info">
        <div class="name">${m.name}</div>
        <div class="cal">🔥 ${m.cal} kcal</div>
        <div class="cat">${m.cat}</div>
      </div>
    </div>`;
    toast(`🎲 สุ่มได้: ${m.name}!`);
  },

  /* ── QUESTS ── */
  renderQuests() {
    const quests = Data.getQuests();
    const active = quests.filter(q => !Player.isDone(q.id));
    const done   = quests.filter(q =>  Player.isDone(q.id));

    qid('quest-list').innerHTML = active.length
      ? active.map(q => this._questCard(q, false)).join('')
      : emptyState('⚔️', 'ไม่มีเควสที่รอดำเนินการ');

    qid('quest-done-list').innerHTML = done.length
      ? done.map(q => this._questCard(q, true)).join('')
      : '';
  },

  _questCard(q, done) {
    const imgPart = q.img
      ? `<img class="quest-card-img" src="${q.img}" />`
      : `<div class="quest-card-img-placeholder">${this._catIcon(q.cat)}</div>`;
    const actionPart = done
      ? `<div class="quest-done-badge">✅ เสร็จสิ้น</div>`
      : `<button class="quest-complete-btn" onclick="App.completeQuest(${q.id})">✔ ทำเสร็จแล้ว!</button>`;
    return `<div class="quest-card${done ? ' done' : ''}">
      ${imgPart}
      <div class="quest-card-body">
        <div class="quest-card-header">
          <div class="quest-card-name">${q.name}</div>
          <span class="diff-badge diff-${q.diff || 'easy'}">${this._diffLabel(q.diff)}</span>
        </div>
        <div class="quest-desc">${q.desc || ''}</div>
        <div class="quest-rewards">
          <span class="reward-chip reward-exp">✨ +${q.exp} EXP</span>
          <span class="reward-chip reward-gold">💰 +${q.money}</span>
        </div>
        <div class="quest-cat">📂 ${q.cat}</div>
        ${actionPart}
      </div>
    </div>`;
  },

  _diffLabel(d) {
    return { easy:'⭐ ง่าย', medium:'⭐⭐ ปานกลาง', hard:'⭐⭐⭐ ยาก', legendary:'💎 ตำนาน' }[d] || d;
  },

  _catIcon(cat) {
    return { ออกกำลังกาย:'💪', อาหาร:'🍱', ไลฟ์สไตล์:'🌿', เกม:'🎮', พิเศษ:'⭐' }[cat] || '📋';
  },

  completeQuest(id) {
    const q = Data.getQuests().find(q => q.id === id);
    if (!q) return;
    if (!Player.completeQuest(id)) { toast('ทำเควสนี้ไปแล้ว!', 'error'); return; }

    Player.addMoney(q.money);
    const leveled = Player.addExp(q.exp);

    this.renderHUD();
    this.renderQuests();
    this.renderHomeSummary();

    toast(`⚔️ เควสสำเร็จ! +${q.exp} EXP  💰 +${q.money}`, 'gold', 4000);

    if (leveled) {
      setTimeout(() => this._showLevelUp(leveled), 800);
    }
  },

  _showLevelUp(level) {
    qid('levelup-num').textContent        = level;
    qid('levelup-title-text').textContent = Player.getTitle(level);
    showModal('levelup-modal');
  },

  closeLevelUp() { hideModal('levelup-modal'); },

  /* ── MEALS ── */
  renderMeals() {
    const meals = Data.getMeals();
    const tdee  = Player.get().tdee;
    if (tdee) {
      qid('meal-tdee-bar').textContent = `🎯 เป้าหมายแคลอรี่ของคุณ: ${tdee} kcal/วัน`;
    }
    qid('meal-list').innerHTML = meals.length
      ? meals.map(m => this._mealCard(m)).join('')
      : emptyState('🍱', 'ยังไม่มีรายการอาหาร');
  },

  _mealCard(m) {
    const img = m.img
      ? `<img class="meal-card-img" src="${m.img}" />`
      : `<div class="meal-card-img-ph">🍱</div>`;
    return `<div class="meal-card">
      ${img}
      <div class="meal-card-body">
        <div class="meal-card-name">${m.name}</div>
        <div class="meal-card-cal">🔥 ${m.cal} kcal</div>
        <div class="meal-card-cat">${m.cat}</div>
        ${m.note ? `<div class="meal-card-note">${m.note}</div>` : ''}
      </div>
    </div>`;
  },

  /* ── WORKOUT ── */
  logWorkout() {
    const type      = qid('wo-type').value.trim();
    const duration  = parseInt(qid('wo-duration').value);
    const intensity = qid('wo-intensity').value;
    if (!type || !duration || duration < 1) { toast('กรอกข้อมูลให้ครบด้วยนะ!', 'error'); return; }
    Player.addWorkout({ type, duration, intensity });
    qid('wo-type').value     = '';
    qid('wo-duration').value = '';
    this.renderWorkouts();
    toast(`💪 บันทึกสำเร็จ: ${type} ${duration} นาที`);
  },

  renderWorkouts() {
    const p   = Player.get();
    const wos = (p.workouts || []);
    const el  = qid('workout-history');
    if (!wos.length) { el.innerHTML = emptyState('💪', 'ยังไม่มีประวัติการออกกำลังกาย'); return; }
    el.innerHTML = wos.map(w => {
      const icon = Object.entries(WORKOUT_ICONS).find(([k]) => w.type.includes(k))?.[1] || '🏃';
      const iMap = { light:'เบา', moderate:'ปานกลาง', hard:'หนัก' };
      return `<div class="workout-entry">
        <div class="wo-icon">${icon}</div>
        <div class="wo-info">
          <div class="wo-type">${w.type}</div>
          <div class="wo-meta">⏱ ${w.duration} นาที</div>
        </div>
        <span class="wo-intensity ${w.intensity}">${iMap[w.intensity] || w.intensity}</span>
        <div class="wo-time">${w.time}</div>
      </div>`;
    }).join('');
  },

  /* ── TDEE ── */
  calcTDEE() {
    const sex      = qid('tdee-sex').value;
    const age      = parseFloat(qid('tdee-age').value);
    const height   = parseFloat(qid('tdee-height').value);
    const weight   = parseFloat(qid('tdee-weight').value);
    const activity = parseFloat(qid('tdee-activity').value);

    if (!age || !height || !weight) { toast('กรอกข้อมูลให้ครบก่อนนะ!', 'error'); return; }

    // Mifflin-St Jeor
    let bmr;
    if (sex === 'male') {
      bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
      bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }
    const tdee = Math.round(bmr * activity);
    const bmrR = Math.round(bmr);

    // Save to player
    const p = Player.get(); p.tdee = tdee; Player.save(p);

    qid('tdee-value').textContent   = tdee.toLocaleString();
    qid('tdee-bmr-val').textContent = bmrR.toLocaleString();
    qid('tdee-cut').textContent     = Math.round(tdee * 0.8).toLocaleString();
    qid('tdee-maintain').textContent= tdee.toLocaleString();
    qid('tdee-bulk').textContent    = Math.round(tdee * 1.1).toLocaleString();
    qid('tdee-result').classList.remove('hidden');
    toast(`✅ TDEE ของคุณ: ${tdee.toLocaleString()} kcal/วัน`, 'default', 4000);
  },

  /* ── IMAGE PREVIEW ── */
  previewImg(input, previewId) {
    const file = input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = qid(previewId);
      img.src = e.target.result;
      img.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  }
};

/* ══════════════════════════════════════
   DASHBOARD — HOST
══════════════════════════════════════ */
const Dash = {
  init() {
    this.showTab('meals', qs('.dash-topbar .nav-btn'));
    this.renderMeals();
    this.renderQuests();
    this.renderStats();
  },

  showTab(name, btn) {
    document.querySelectorAll('#screen-dashboard .tab-pane').forEach(t => t.classList.remove('active'));
    const pane = qid(`dash-tab-${name}`);
    if (pane) pane.classList.add('active');
    if (btn) {
      document.querySelectorAll('.dash-topbar .nav-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    if (name === 'stats') this.renderStats();
  },

  /* ── ADD MEAL ── */
  addMeal() {
    const name = qid('d-meal-name').value.trim();
    const cal  = parseInt(qid('d-meal-cal').value) || 0;
    const cat  = qid('d-meal-cat').value;
    const note = qid('d-meal-note').value.trim();
    if (!name) { toast('กรอกชื่ออาหารด้วยนะ!', 'error'); return; }

    const imgUrl  = qid('d-meal-img-url').value.trim();
    const preview = qid('d-meal-preview');
    const imgSrc  = preview.classList.contains('hidden') ? imgUrl : preview.src;

    Data.addMeal({ id: Date.now(), name, cal, cat, note, img: imgSrc });
    this._clearForm(['d-meal-name','d-meal-cal','d-meal-note','d-meal-img-url']);
    preview.classList.add('hidden'); preview.src = '';
    this.renderMeals();
    this.renderStats();
    toast(`🍱 เพิ่มอาหาร "${name}" แล้ว`);
  },

  renderMeals() {
    const meals = Data.getMeals();
    const el    = qid('dash-meal-list');
    el.innerHTML = meals.length
      ? meals.map(m => this._dashMealCard(m)).join('')
      : emptyState('🍱', 'ยังไม่มีรายการอาหาร');
  },

  _dashMealCard(m) {
    const img = m.img
      ? `<img class="dash-item-img" src="${m.img}" />`
      : `<div class="dash-item-img-ph">🍱</div>`;
    return `<div class="dash-item-card">
      ${img}
      <div class="dash-item-body">
        <div class="dash-item-name">${m.name}</div>
        <div class="dash-item-meta">🔥 ${m.cal} kcal · ${m.cat}</div>
        ${m.note ? `<div class="dash-item-meta" style="font-style:italic">${m.note}</div>` : ''}
        <div class="dash-item-actions">
          <button class="btn-sm danger" onclick="Dash.deleteMeal(${m.id})">🗑 ลบ</button>
        </div>
      </div>
    </div>`;
  },

  deleteMeal(id) {
    Data.deleteMeal(id);
    this.renderMeals();
    this.renderStats();
    toast('ลบรายการอาหารแล้ว');
  },

  /* ── ADD QUEST ── */
  addQuest() {
    const name  = qid('d-q-name').value.trim();
    const exp   = parseInt(qid('d-q-exp').value)   || 0;
    const money = parseInt(qid('d-q-money').value) || 0;
    const desc  = qid('d-q-desc').value.trim();
    const cat   = qid('d-q-cat').value;
    const diff  = qid('d-q-diff').value;
    if (!name) { toast('กรอกชื่อเควสด้วยนะ!', 'error'); return; }

    const imgUrl  = qid('d-q-img-url').value.trim();
    const preview = qid('d-quest-preview');
    const imgSrc  = preview.classList.contains('hidden') ? imgUrl : preview.src;

    Data.addQuest({ id: Date.now(), name, exp, money, desc, cat, diff, img: imgSrc });
    this._clearForm(['d-q-name','d-q-exp','d-q-money','d-q-desc','d-q-img-url']);
    preview.classList.add('hidden'); preview.src = '';
    this.renderQuests();
    this.renderStats();
    toast(`⚔️ เพิ่มเควส "${name}" แล้ว`);
  },

  renderQuests() {
    const quests = Data.getQuests();
    const el     = qid('dash-quest-list');
    el.innerHTML = quests.length
      ? quests.map(q => this._dashQuestCard(q)).join('')
      : emptyState('⚔️', 'ยังไม่มีเควส');
  },

  _dashQuestCard(q) {
    const img = q.img
      ? `<img class="dash-item-img" src="${q.img}" />`
      : `<div class="dash-item-img-ph">${App._catIcon(q.cat)}</div>`;
    const diffLabel = { easy:'⭐ ง่าย', medium:'⭐⭐ ปานกลาง', hard:'⭐⭐⭐ ยาก', legendary:'💎 ตำนาน' }[q.diff] || q.diff;
    return `<div class="dash-item-card">
      ${img}
      <div class="dash-item-body">
        <div class="dash-item-name">${q.name}</div>
        <div class="dash-item-meta">${diffLabel} · ${q.cat}</div>
        <div class="dash-item-meta">✨ ${q.exp} EXP · 💰 ${q.money}</div>
        ${q.desc ? `<div class="dash-item-meta" style="font-style:italic;margin-top:2px">${q.desc}</div>` : ''}
        <div class="dash-item-actions">
          <button class="btn-sm danger" onclick="Dash.deleteQuest(${q.id})">🗑 ลบ</button>
        </div>
      </div>
    </div>`;
  },

  deleteQuest(id) {
    Data.deleteQuest(id);
    this.renderQuests();
    this.renderStats();
    toast('ลบเควสแล้ว');
  },

  /* ── STATS ── */
  renderStats() {
    const p = Player.get();
    qid('st-meal-count').textContent  = Data.getMeals().length;
    qid('st-quest-count').textContent = Data.getQuests().length;
    qid('st-done-count').textContent  = (p.questsDone || []).length;
    qid('st-level').textContent       = p.level;
  },

  /* ── HELPERS ── */
  _clearForm(ids) { ids.forEach(id => { const el = qid(id); if (el) el.value = ''; }); },
};

/* ══════════════════════════════════════
   KEYBOARD SHORTCUT: Enter on login
══════════════════════════════════════ */
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && document.getElementById('screen-login').classList.contains('active')) {
    App.login();
  }
});

/* ══════════════════════════════════════
   INIT
══════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  Data.seedDefaults();
});
