import {
  toggleParticipant,
  incrementTransgression,
  getElapsedMs,
  getSessionTotalMs,
  formatMs,
} from './timer.js';
import {
  loadPrefs,
  savePrefs,
  saveSession,
  loadSession,
  createFreshSession,
  syncSessionFromPrefs,
  getParticipantEmoji,
} from './storage.js';
import {
  t,
  LANGUAGES,
  initLanguage,
  applyLanguageChange,
  updateDocumentLanguage,
  defaultPlayerName,
} from './i18n.js';
import { getPieStats, buildPieGradient, formatPercent, getParticipantSlot, getOopsSide, getOverTalkerIds } from './stats.js';
import {
  getTransgressionSymbol,
  getTransgressionCount,
} from './transgressions.js';

const SCREENS = { setup: 'setup', main: 'main' };

let prefs = loadPrefs();
initLanguage(prefs.language || 'en');
updateDocumentLanguage();

if (!prefs.configured && localStorage.getItem('talktrack-session')) {
  prefs.configured = true;
  savePrefs(prefs);
}

let session = prefs.configured ? loadSession(prefs) : null;
if (prefs.configured && !session) {
  session = createFreshSession(prefs);
  saveSession(session);
}

let screen = prefs.configured ? SCREENS.main : SCREENS.setup;
let showSettings = false;
let rafId = null;
let wakeLock = null;

const app = document.getElementById('app');

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function persistSession() {
  if (session) saveSession(session);
}

async function requestWakeLock() {
  if (!('wakeLock' in navigator)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; });
  } catch { /* unsupported */ }
}

async function releaseWakeLock() {
  if (wakeLock) {
    await wakeLock.release();
    wakeLock = null;
  }
}

function finishSetup() {
  prefs.configured = true;
  savePrefs(prefs);
  session = createFreshSession(prefs);
  saveSession(session);
  screen = SCREENS.main;
  requestWakeLock();
  render();
  startClockLoop();
}

function startClockLoop() {
  stopClockLoop();
  const tick = () => {
    if (screen === SCREENS.main && session) {
      updateLiveDisplay();
      rafId = requestAnimationFrame(tick);
    }
  };
  rafId = requestAnimationFrame(tick);
}

function stopClockLoop() {
  if (rafId != null) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
}

function updateLiveDisplay() {
  if (!session) return;
  const now = Date.now();
  const overTalkers = getOverTalkerIds(session.participants, (p) => getElapsedMs(p, now));

  document.querySelectorAll('.participant-row').forEach((row) => {
    const btn = row.querySelector('.participant-btn');
    if (!btn) return;
    const id = Number(btn.dataset.participantId);
    const p = session.participants.find((x) => x.id === id);
    if (!p) return;

    const timeEl = btn.querySelector('.participant-time');
    if (timeEl) timeEl.textContent = formatMs(getElapsedMs(p, now));
    btn.classList.toggle('active', session.activeId === id);
    row.classList.toggle('overtalk', overTalkers.has(id));
  });

  const totalEl = document.getElementById('total-talk-time');
  if (totalEl) totalEl.textContent = formatMs(getSessionTotalMs(session, now));

  updateStatsDisplay(now);
}

function updateStatsDisplay(now = Date.now()) {
  if (!session) return;

  const stats = getPieStats(session.participants, (p) => getElapsedMs(p, now));

  const pie = document.getElementById('talk-pie');
  if (pie) pie.style.background = buildPieGradient(stats);

  const legend = document.getElementById('pie-legend');
  if (legend) {
    legend.innerHTML = stats.map((s) => `
      <span class="pie-legend-item">
        <span class="pie-swatch" style="background: ${s.color}"></span>
        ${escapeHtml(s.name)} ${formatPercent(s.percent)}
      </span>
    `).join('');
  }
}

function render() {
  app.innerHTML = '';
  if (screen === SCREENS.setup) renderSetup();
  else renderMain();
}

function renderLanguagePicker(container, onChange) {
  const lang = prefs.language || 'en';
  const picker = document.createElement('div');
  picker.className = 'lang-picker';
  picker.setAttribute('role', 'group');
  picker.setAttribute('aria-label', t('language'));

  LANGUAGES.forEach(({ code, labelKey }) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `lang-btn${lang === code ? ' selected' : ''}`;
    btn.textContent = t(labelKey);
    btn.addEventListener('click', () => {
      prefs = applyLanguageChange(prefs, code);
      updateDocumentLanguage(code);
      savePrefs(prefs);
      if (onChange) onChange();
      else render();
    });
    picker.appendChild(btn);
  });

  container.appendChild(picker);
}

function bindSetupForm(section, onDone) {
  renderLanguagePicker(section.querySelector('#lang-picker-wrap'));

  const countPicker = section.querySelector('#count-picker');
  for (let i = 1; i <= 8; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `count-btn${prefs.participantCount === i ? ' selected' : ''}`;
    btn.textContent = i;
    btn.addEventListener('click', () => {
      prefs.participantCount = i;
      const lang = prefs.language || 'en';
      while (prefs.names.length < i) {
        prefs.names.push(defaultPlayerName(prefs.names.length, lang));
      }
      onDone();
    });
    countPicker.appendChild(btn);
  }

  const lang = prefs.language || 'en';
  const nameList = section.querySelector('#name-list');
  for (let i = 0; i < prefs.participantCount; i++) {
    const row = document.createElement('label');
    row.className = 'name-row';
    row.innerHTML = `
      <span class="name-emoji">${escapeHtml(getParticipantEmoji(i))}</span>
      <input type="text" class="name-input" data-index="${i}" value="${escapeHtml(prefs.names[i] || defaultPlayerName(i, lang))}" maxlength="20" />
    `;
    nameList.appendChild(row);
  }

  nameList.querySelectorAll('.name-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      prefs.names[Number(e.target.dataset.index)] = e.target.value;
    });
  });

  const transgressionList = section.querySelector('#transgression-list');
  prefs.transgressions.forEach((label, index) => {
    const li = document.createElement('li');
    li.className = 'transgression-edit-item';
    li.innerHTML = `
      <span class="rule-symbol" aria-hidden="true">${getTransgressionSymbol(index)}</span>
      <input type="text" class="transgression-input" data-index="${index}" value="${escapeHtml(label)}" maxlength="40" />
      <button type="button" class="btn-icon remove-transgression" data-index="${index}" aria-label="${escapeHtml(t('removeRule'))}">✕</button>
    `;
    transgressionList.appendChild(li);
  });

  transgressionList.querySelectorAll('.transgression-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      prefs.transgressions[Number(e.target.dataset.index)] = e.target.value;
    });
  });

  transgressionList.querySelectorAll('.remove-transgression').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (prefs.transgressions.length <= 1) return;
      prefs.transgressions.splice(Number(btn.dataset.index), 1);
      onDone();
    });
  });

  section.querySelector('#add-transgression').addEventListener('click', () => {
    prefs.transgressions.push(t('newRule'));
    onDone();
  });
}

function renderSetup() {
  releaseWakeLock();
  stopClockLoop();

  const section = document.createElement('section');
  section.className = 'screen setup-screen';
  section.innerHTML = `
    <header class="screen-header">
      <h1 class="title">${escapeHtml(t('appTitle'))}</h1>
      <p class="subtitle">${escapeHtml(t('setupSubtitle'))}</p>
    </header>
    <div class="card">
      <h2 class="card-title">${escapeHtml(t('language'))}</h2>
      <div id="lang-picker-wrap"></div>
    </div>
    <div class="card">
      <h2 class="card-title">${escapeHtml(t('howManyPlayers'))}</h2>
      <div class="count-picker" id="count-picker"></div>
    </div>
    <div class="card">
      <h2 class="card-title">${escapeHtml(t('nameYourPlayers'))}</h2>
      <div class="name-list" id="name-list"></div>
    </div>
    <div class="card">
      <h2 class="card-title">${escapeHtml(t('oopsButtons'))}</h2>
      <p class="hint">${escapeHtml(t('oopsHintSetup'))}</p>
      <ul class="transgression-edit-list" id="transgression-list"></ul>
      <button type="button" class="btn btn-secondary btn-small" id="add-transgression">${escapeHtml(t('addRule'))}</button>
    </div>
    <button type="button" class="btn btn-primary btn-large" id="finish-setup">${escapeHtml(t('startTalking'))}</button>
  `;

  app.appendChild(section);
  bindSetupForm(section, () => renderSetup());
  section.querySelector('#finish-setup').addEventListener('click', finishSetup);
}

function renderSettingsPanel(container) {
  container.innerHTML = `
    <div class="card settings-panel">
      <h2 class="card-title">${escapeHtml(t('settings'))}</h2>
      <div class="card">
        <h3 class="card-title card-title-sm">${escapeHtml(t('language'))}</h3>
        <div id="settings-lang-wrap"></div>
      </div>
      <div class="card card-nested">
        <h3 class="card-title card-title-sm">${escapeHtml(t('howManyPlayers'))}</h3>
        <div class="count-picker" id="settings-count-picker"></div>
      </div>
      <div class="card card-nested">
        <h3 class="card-title card-title-sm">${escapeHtml(t('nameYourPlayers'))}</h3>
        <div class="name-list" id="settings-name-list"></div>
      </div>
      <div class="card card-nested">
        <h3 class="card-title card-title-sm">${escapeHtml(t('oopsButtons'))}</h3>
        <ul class="transgression-edit-list" id="settings-transgression-list"></ul>
        <button type="button" class="btn btn-secondary btn-small" id="settings-add-transgression">${escapeHtml(t('addRule'))}</button>
      </div>
      <button type="button" class="btn btn-primary btn-large" id="save-settings">${escapeHtml(t('saveSettings'))}</button>
    </div>
  `;

  const refreshSettings = () => {
    container.innerHTML = '';
    renderSettingsPanel(container);
  };

  renderLanguagePicker(container.querySelector('#settings-lang-wrap'), refreshSettings);

  const countPicker = container.querySelector('#settings-count-picker');
  for (let i = 1; i <= 8; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `count-btn${prefs.participantCount === i ? ' selected' : ''}`;
    btn.textContent = i;
    btn.addEventListener('click', () => {
      prefs.participantCount = i;
      const lang = prefs.language || 'en';
      while (prefs.names.length < i) {
        prefs.names.push(defaultPlayerName(prefs.names.length, lang));
      }
      refreshSettings();
    });
    countPicker.appendChild(btn);
  }

  const lang = prefs.language || 'en';
  const nameList = container.querySelector('#settings-name-list');
  for (let i = 0; i < prefs.participantCount; i++) {
    const row = document.createElement('label');
    row.className = 'name-row';
    row.innerHTML = `
      <span class="name-emoji">${escapeHtml(getParticipantEmoji(i))}</span>
      <input type="text" class="name-input" data-index="${i}" value="${escapeHtml(prefs.names[i] || defaultPlayerName(i, lang))}" maxlength="20" />
    `;
    nameList.appendChild(row);
  }

  nameList.querySelectorAll('.name-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      prefs.names[Number(e.target.dataset.index)] = e.target.value;
    });
  });

  const transgressionList = container.querySelector('#settings-transgression-list');
  prefs.transgressions.forEach((label, index) => {
    const li = document.createElement('li');
    li.className = 'transgression-edit-item';
    li.innerHTML = `
      <span class="rule-symbol" aria-hidden="true">${getTransgressionSymbol(index)}</span>
      <input type="text" class="transgression-input" data-index="${index}" value="${escapeHtml(label)}" maxlength="40" />
      <button type="button" class="btn-icon remove-transgression" data-index="${index}" aria-label="${escapeHtml(t('removeRule'))}">✕</button>
    `;
    transgressionList.appendChild(li);
  });

  transgressionList.querySelectorAll('.transgression-input').forEach((input) => {
    input.addEventListener('input', (e) => {
      prefs.transgressions[Number(e.target.dataset.index)] = e.target.value;
    });
  });

  transgressionList.querySelectorAll('.remove-transgression').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (prefs.transgressions.length <= 1) return;
      prefs.transgressions.splice(Number(btn.dataset.index), 1);
      refreshSettings();
    });
  });

  container.querySelector('#settings-add-transgression').addEventListener('click', () => {
    prefs.transgressions.push(t('newRule'));
    refreshSettings();
  });

  container.querySelector('#save-settings').addEventListener('click', () => {
    savePrefs(prefs);
    syncSessionFromPrefs(session, prefs);
    persistSession();
    showSettings = false;
    renderMain();
    startClockLoop();
  });
}

function renderMain() {
  if (!session) {
    screen = SCREENS.setup;
    render();
    return;
  }

  const now = Date.now();
  app.innerHTML = '';

  const section = document.createElement('section');
  section.className = 'screen main-screen';
  section.innerHTML = `
    <header class="main-header">
      <div>
        <h1 class="title-sm">${escapeHtml(t('whosTalking'))}</h1>
        <p class="session-total">${escapeHtml(t('totalTalkTime'))}: <span id="total-talk-time">${formatMs(getSessionTotalMs(session, now))}</span></p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-secondary btn-small" id="btn-settings" aria-expanded="${showSettings}">${escapeHtml(t('settings'))}</button>
      </div>
    </header>

    <div id="settings-wrap"${showSettings ? '' : ' hidden'}></div>

    <div class="main-stage">
      <div class="participant-ring" id="participant-ring"></div>
      <div class="pie-center">
        <div class="talk-pie" id="talk-pie" role="img" aria-label="${escapeHtml(t('pieChart'))}"></div>
        <div class="pie-legend" id="pie-legend"></div>
      </div>
    </div>

    <div class="oops-legend" id="oops-legend"></div>
  `;

  app.appendChild(section);

  if (showSettings) {
    renderSettingsPanel(section.querySelector('#settings-wrap'));
  }

  section.querySelector('#btn-settings').addEventListener('click', () => {
    showSettings = !showSettings;
    renderMain();
    startClockLoop();
  });

  const ring = section.querySelector('#participant-ring');
  const count = session.participants.length;

  function buildOopsCombo(participant) {
    const combo = document.createElement('div');
    combo.className = 'oops-combo';
    combo.setAttribute('role', 'group');
    combo.setAttribute('aria-label', t('oopsZone'));

    prefs.transgressions.forEach((label, ruleIndex) => {
      const sym = getTransgressionSymbol(ruleIndex);
      const oopsCount = getTransgressionCount(session, participant.id, ruleIndex);
      const seg = document.createElement('button');
      seg.type = 'button';
      seg.className = 'oops-segment';
      seg.dataset.participantId = participant.id;
      seg.dataset.ruleIndex = ruleIndex;
      seg.setAttribute('aria-label', `${participant.name}: ${label}`);
      seg.innerHTML = `
        <span class="oops-symbol">${sym}</span>
        <span class="oops-count">${oopsCount || ''}</span>
      `;
      seg.addEventListener('click', (e) => {
        e.stopPropagation();
        incrementTransgression(session, participant.id, ruleIndex);
        persistSession();
        seg.classList.add('bump');
        const cnt = getTransgressionCount(session, participant.id, ruleIndex);
        seg.querySelector('.oops-count').textContent = cnt || '';
        setTimeout(() => seg.classList.remove('bump'), 300);
      });
      combo.appendChild(seg);
    });
    return combo;
  }

  session.participants.forEach((p, index) => {
    const isActive = session.activeId === p.id;
    const slot = getParticipantSlot(index, count);
    const oopsSide = getOopsSide(slot);

    const stack = document.createElement('div');
    stack.className = `participant-stack ${slot}`;

    const row = document.createElement('div');
    row.className = `participant-row oops-on-${oopsSide}`;
    row.style.setProperty('--participant-color', p.color);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `participant-btn${isActive ? ' active' : ''}`;
    btn.dataset.participantId = p.id;
    btn.style.setProperty('--participant-color', p.color);
    btn.innerHTML = `
      <span class="overtalk-badge" aria-hidden="true">⚠️</span>
      <span class="participant-emoji">${escapeHtml(p.emoji)}</span>
      <span class="participant-name">${escapeHtml(p.name)}</span>
      <span class="participant-time">${formatMs(getElapsedMs(p, now))}</span>
    `;
    btn.addEventListener('click', () => {
      toggleParticipant(session, p.id);
      persistSession();
      updateLiveDisplay();
    });

    const oopsCombo = buildOopsCombo(p);

    if (oopsSide === 'left') {
      row.appendChild(oopsCombo);
      row.appendChild(btn);
    } else {
      row.appendChild(btn);
      row.appendChild(oopsCombo);
    }

    stack.appendChild(row);
    ring.appendChild(stack);

    if (getOverTalkerIds(session.participants, (x) => getElapsedMs(x, now)).has(p.id)) {
      row.classList.add('overtalk');
    }
  });

  const legendEl = section.querySelector('#oops-legend');
  legendEl.innerHTML = `
    <span class="oops-legend-title">${escapeHtml(t('oopsLegend'))}</span>
    ${prefs.transgressions.map((label, i) => `
      <span class="oops-legend-item">
        <span class="oops-legend-symbol">${getTransgressionSymbol(i)}</span>
        ${escapeHtml(label)}
      </span>
    `).join('')}
  `;

  updateStatsDisplay(now);
  startClockLoop();
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && screen === SCREENS.main && session) {
    requestWakeLock();
    startClockLoop();
  }
});

if (screen === SCREENS.main) {
  requestWakeLock();
  render();
} else {
  render();
}
