import type { PlayerBirthInput, ScenarioId } from '../types/game';
import { PRESET_CHARACTERS, randomBirthInput } from '../data/presets';
import { getLunarMonthDays, TIME_INDEX_LABELS, buildNatalProfile } from '../engine/iztroAdapter';
import { loadAiSettings, saveAiSettings, testOllamaConnection, OLLAMA_CORS_COMMAND, OLLAMA_CORS_COMMAND_STRICT } from '../ai/storyteller';
import { showToast } from './toast';
import { unlockAudio } from '../audio/synthSfx';
import {
  ACTIVE_SKILL_DEFS,
  ASCENSION_INFO,
  STARTER_RELIC_BY_TRAIT,
  STAT_LABEL
} from '../engine/gameEngine';
import { getRelic } from '../data/relics';
import { loadCodex } from '../engine/storage';
import { withIcon, icon } from './icons';
import { SCENARIO_ART } from './scenarioArt';
import { applyScenarioAttr } from './theme';

export interface SetupCallbacks {
  onStart: (input: PlayerBirthInput, scenarioId: ScenarioId, aiEnabled: boolean, ascensionLevel: number) => void;
  onContinueSave: () => void;
}

const SCENARIOS: Array<{ id: ScenarioId; name: string; tagline: string; unit: string }> = [
  { id: 'taipei-2027', name: '台北 2027：科技圈生存實錄', tagline: 'AI 浪潮、裁員潮與千萬年薪的十年賽局', unit: '萬' },
  { id: 'ming-merchant', name: '大明商海：江南第一掌櫃', tagline: '鹽引、漕運與倭寇之間的權謀商戰', unit: '兩銀' },
  { id: 'cyber-2099', name: '霓虹九龍 2099：賽博命理師', tagline: '腦機介面、黑市義體與地下算命伺服器', unit: '信用點' }
];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function fieldLabel(text: string): HTMLLabelElement {
  return el('label', 'field-label', text);
}

export function renderSetup(container: HTMLElement, callbacks: SetupCallbacks, opts: { hasSave: boolean }): void {
  container.replaceChildren();

  const ai = loadAiSettings();
  const codex = loadCodex();
  const maxAscUnlocked = codex.maxAscensionUnlocked ?? 0;
  let ascensionLevel = 0;
  let aiEnabled = false;
  let scenarioId: ScenarioId = 'taipei-2027';
  let calendarType: 'solar' | 'lunar' = 'solar';
  let gender: 'male' | 'female' = 'male';

  /* ---------- Hero ---------- */
  const hero = el('section', 'hero');
  const kicker = el('div', 'hero-kicker', '紫微斗數 × ROGUELIKE × 人生模擬');
  const title = el('h1', 'hero-title');
  title.append('星命紀元');
  const sub = el('div', 'hero-subtitle', 'ASTRA ROGUE');
  const lede = el('p', 'hero-lede', '輸入真實生辰，讓命盤替你抽出十年流年四化的牌。每個選擇都有取捨，每張牌都是一次檢定——你要寫的不是結局，是劇本。');
  hero.append(kicker, title, sub, lede);
  container.appendChild(hero);

  if (opts.hasSave) {
    const resume = el('button', 'btn btn-ghost resume-btn');
    withIcon(resume, 'reroll', '繼續上次命運旅程');
    resume.type = 'button';
    resume.addEventListener('click', callbacks.onContinueSave);
    container.appendChild(resume);
  }

  /* ---------- 建卡 ---------- */
  const card = el('section', 'panel setup-card');

  // 暱稱
  const nicknameRow = el('div', 'field');
  const nicknameLabel = fieldLabel('暱稱（戰報上不會出現真實生辰）');
  const nickname = document.createElement('input');
  nickname.className = 'text-input';
  nickname.type = 'text';
  nickname.maxLength = 16;
  nickname.placeholder = '旅人';
  nickname.value = '';
  nicknameRow.append(nicknameLabel, nickname);

  // 性別
  const genderRow = el('div', 'field');
  genderRow.appendChild(fieldLabel('性別'));
  const genderSeg = el('div', 'segmented');
  const genderBtns: HTMLButtonElement[] = [];
  for (const [value, label] of [['male', '乾造（男）'], ['female', '坤造（女）']] as const) {
    const b = el('button', 'seg-btn', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      gender = value;
      genderBtns.forEach(x => x.classList.toggle('active', x === b));
      void refreshPreview();
    });
    genderBtns.push(b);
    genderSeg.appendChild(b);
  }
  genderBtns[0].classList.add('active');
  genderRow.appendChild(genderSeg);

  // 曆別
  const calRow = el('div', 'field');
  calRow.appendChild(fieldLabel('曆法'));
  const calSeg = el('div', 'segmented');
  const calBtns: HTMLButtonElement[] = [];
  for (const [value, label] of [['solar', '國曆'], ['lunar', '農曆']] as const) {
    const b = el('button', 'seg-btn', label);
    b.type = 'button';
    b.addEventListener('click', () => {
      calendarType = value;
      calBtns.forEach(x => x.classList.toggle('active', x === b));
      lunarOnly.style.display = calendarType === 'lunar' ? '' : 'none';
      void refreshDays();
      void refreshPreview();
    });
    calBtns.push(b);
    calSeg.appendChild(b);
  }
  calBtns[0].classList.add('active');
  calRow.appendChild(calSeg);

  // 年月日三欄
  const ymdRow = el('div', 'field-grid-3');
  const yearSel = document.createElement('select');
  yearSel.className = 'text-input';
  yearSel.setAttribute('aria-label', '年');
  const currentYear = new Date().getFullYear();
  for (let y = currentYear - 90; y <= currentYear - 12; y++) {
    const o = document.createElement('option');
    o.value = String(y);
    o.textContent = `${y} 年`;
    if (y === 1990) o.selected = true;
    yearSel.appendChild(o);
  }
  const monthSel = document.createElement('select');
  monthSel.className = 'text-input';
  monthSel.setAttribute('aria-label', '月');
  for (let m = 1; m <= 12; m++) {
    const o = document.createElement('option');
    o.value = String(m);
    o.textContent = `${m} 月`;
    monthSel.appendChild(o);
  }
  const daySel = document.createElement('select');
  daySel.className = 'text-input';
  daySel.setAttribute('aria-label', '日');

  const yearField = el('div', 'field'); yearField.append(fieldLabel('年'), yearSel);
  const monthField = el('div', 'field'); monthField.append(fieldLabel('月'), monthSel);
  const dayField = el('div', 'field'); dayField.append(fieldLabel('日'), daySel);
  ymdRow.append(yearField, monthField, dayField);

  const lunarHint = el('div', 'lunar-hint', '');
  lunarHint.setAttribute('aria-live', 'polite');

  const leapRow = el('label', 'checkbox-row lunar-only');
  const leapCheck = document.createElement('input');
  leapCheck.type = 'checkbox';
  leapCheck.className = 'checkbox';
  leapRow.append(leapCheck, el('span', undefined, '閏月（例：閏二月）'));

  const timeRow = el('div', 'field');
  timeRow.appendChild(fieldLabel('時辰（早子／晚子分立）'));
  const timeSel = document.createElement('select');
  timeSel.className = 'text-input';
  TIME_INDEX_LABELS.forEach((label, i) => {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = label;
    if (i === 8) o.selected = true;
    timeSel.appendChild(o);
  });
  timeRow.appendChild(timeSel);

  const lunarOnly = el('div', 'lunar-only');
  lunarOnly.style.display = 'none';
  lunarOnly.append(leapRow, lunarHint);

  async function refreshDays(): Promise<void> {
    const y = Number(yearSel.value), m = Number(monthSel.value);
    const leap = leapCheck.checked;
    let maxDay = 31;
    if (calendarType === 'lunar') {
      maxDay = getLunarMonthDays(y, m, leap);
      lunarHint.textContent = `本農曆月共 ${maxDay} 日（動態大小月試算）`;
    } else {
      // 國曆大小月
      maxDay = new Date(y, m, 0).getDate();
      lunarHint.textContent = '';
    }
    const selected = Number(daySel.value) || 1;
    daySel.replaceChildren();
    for (let d = 1; d <= maxDay; d++) {
      const o = document.createElement('option');
      o.value = String(d);
      o.textContent = `${d} 日`;
      if (d === Math.min(selected, maxDay)) o.selected = true;
      daySel.appendChild(o);
    }
  }

  yearSel.addEventListener('change', () => { void refreshDays(); void refreshPreview(); });
  monthSel.addEventListener('change', () => { void refreshDays(); void refreshPreview(); });
  daySel.addEventListener('change', () => { void refreshPreview(); });
  leapCheck.addEventListener('change', () => { void refreshDays(); void refreshPreview(); });
  timeSel.addEventListener('change', () => { void refreshPreview(); });
  nickname.addEventListener('input', () => { void refreshPreview(); });

  /* ---------- 命盤預覽 ---------- */
  const preview = el('div', 'chart-preview');
  preview.setAttribute('aria-live', 'polite');
  async function refreshPreview(): Promise<void> {
    try {
      const p = buildNatalProfile(readInput());
      preview.replaceChildren();
      const stars = p.lifePalaceStars.length > 0 ? p.lifePalaceStars.join('・') : '（空宮借星）';
      const line1 = el('div', 'preview-line preview-main', `命宮：${stars}　｜　${p.fiveElementsClass}`);
      const line2 = el('div', 'preview-line', `天賦【${p.natalTrait.name}】：${p.natalTrait.description}`);
      const line3 = el('div', 'preview-line preview-karma', p.karmaDebuffText);
      const statLine = el('div', 'preview-stats');
      const labels: Array<[string, number]> = [
        [`${STAT_LABEL.DEC} ${p.baseStats.DEC}`, p.baseStats.DEC],
        [`${STAT_LABEL.FIN} ${p.baseStats.FIN}`, p.baseStats.FIN],
        [`${STAT_LABEL.SOC} ${p.baseStats.SOC}`, p.baseStats.SOC],
        [`${STAT_LABEL.WIL} ${p.baseStats.WIL}`, p.baseStats.WIL],
        [`${STAT_LABEL.LUK} ${p.baseStats.LUK}`, p.baseStats.LUK]
      ];
      for (const [label] of labels) {
        statLine.appendChild(el('span', 'stat-chip', label));
      }
      const starterId = STARTER_RELIC_BY_TRAIT[p.natalTrait.effectKey];
      const starter = starterId ? getRelic(starterId) : undefined;
      const skill = ACTIVE_SKILL_DEFS[p.natalTrait.effectKey];
      const kitBox = el('div', 'preview-kit');
      if (starter) {
        kitBox.appendChild(el('div', 'preview-kit-item', `開局信物：${starter.icon} ${starter.name} — ${starter.description}`));
      }
      if (skill) {
        kitBox.appendChild(el('div', 'preview-kit-item', `本命星術：✦ 【${skill.name}】（冷卻 3 年）— ${skill.description}`));
      }
      preview.append(line1, line2, line3, statLine, kitBox);
    } catch {
      preview.textContent = '命盤試算失敗，請檢查日期是否有效。';
    }
  }

  function readInput(): PlayerBirthInput {
    return {
      nickname: nickname.value.trim() || '旅人',
      gender,
      calendarType,
      year: Number(yearSel.value),
      month: Number(monthSel.value),
      day: Number(daySel.value),
      isLeapMonth: calendarType === 'lunar' && leapCheck.checked,
      timeIndex: Number(timeSel.value)
    };
  }

  /* ---------- 預設角色 / 隨機 ---------- */
  const presetRow = el('div', 'preset-row');
  const presetLabel = fieldLabel('一鍵預設角色');
  presetRow.appendChild(presetLabel);
  const presetWrap = el('div', 'preset-wrap');
  for (const preset of PRESET_CHARACTERS) {
    const b = el('button', 'preset-btn');
    b.type = 'button';
    const name = el('span', 'preset-name', preset.name);
    const epithet = el('span', 'preset-epithet', preset.epithet);
    b.append(name, epithet);
    b.title = preset.description;
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      presetWrap.querySelectorAll('.preset-btn').forEach(x => {
        const on = x === b;
        x.classList.toggle('selected', on);
        x.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      nickname.value = preset.input.nickname;
      gender = preset.input.gender;
      calendarType = preset.input.calendarType;
      yearSel.value = String(preset.input.year);
      monthSel.value = String(preset.input.month);
      leapCheck.checked = preset.input.isLeapMonth;
      timeSel.value = String(preset.input.timeIndex);
      calBtns.forEach((x, i) => x.classList.toggle('active', (i === 0) === (calendarType === 'solar')));
      genderBtns.forEach((x, i) => x.classList.toggle('active', (i === 0) === (gender === 'male')));
      lunarOnly.style.display = calendarType === 'lunar' ? '' : 'none';
      void refreshDays().then(() => {
        daySel.value = String(preset.input.day);
        void refreshPreview();
      });
      showToast(`已載入預設命盤：${preset.name}`, { variant: 'success' });
    });
    presetWrap.appendChild(b);
  }
  const randomBtn = el('button', 'preset-btn preset-random');
  randomBtn.type = 'button';
  randomBtn.setAttribute('aria-pressed', 'false');
  randomBtn.append(el('span', 'preset-name', '隨機命盤'), el('span', 'preset-epithet', '交給天意抽一張'));
  randomBtn.addEventListener('click', () => {
    presetWrap.querySelectorAll('.preset-btn').forEach(x => {
      x.classList.remove('selected');
      x.setAttribute('aria-pressed', 'false');
    });
    const r = randomBirthInput();
    nickname.value = r.nickname;
    gender = r.gender;
    calendarType = 'solar';
    yearSel.value = String(Math.min(Math.max(r.year, Number(yearSel.options[0].value)), Number(yearSel.options[yearSel.options.length - 1].value)));
    monthSel.value = String(r.month);
    timeSel.value = String(r.timeIndex);
    calBtns.forEach((x, i) => x.classList.toggle('active', i === 0));
    genderBtns.forEach((x, i) => x.classList.toggle('active', (i === 0) === (gender === 'male')));
    lunarOnly.style.display = 'none';
    void refreshDays().then(() => { daySel.value = String(Math.min(r.day, Number(daySel.options[daySel.options.length - 1].value))); void refreshPreview(); });
    showToast('已為你抽出一組隨機生辰', { variant: 'info' });
  });
  presetWrap.appendChild(randomBtn);
  presetRow.appendChild(presetWrap);

  /* ---------- 副本選擇 ---------- */
  const scenarioField = el('fieldset', 'scenario-field');
  const legend = el('legend', undefined, '選擇命運副本');
  scenarioField.appendChild(legend);
  const scenarioGrid = el('div', 'scenario-grid');
  const scenarioBtns: HTMLButtonElement[] = [];
  for (const s of SCENARIOS) {
    const b = el('button', 'scenario-card');
    b.type = 'button';
    b.dataset.id = s.id;
    const art = document.createElement('div');
    art.className = 'scenario-art';
    art.setAttribute('aria-hidden', 'true');
    art.innerHTML = SCENARIO_ART[s.id];
    const name = el('div', 'scenario-name', s.name);
    const tagline = el('div', 'scenario-tagline', s.tagline);
    const unit = el('div', 'scenario-unit', `貨幣單位：${s.unit}`);
    b.append(art, name, tagline, unit);
    b.addEventListener('click', () => {
      scenarioId = s.id;
      scenarioBtns.forEach(x => x.classList.toggle('active', x === b));
      const mode = applyScenarioAttr(s.id, { autoTheme: true });
      const themeBtn = document.getElementById('theme-toggle');
      if (themeBtn) themeBtn.replaceChildren(icon(mode === 'dark' ? 'sun' : 'moon', 20));
    });
    scenarioBtns.push(b);
    scenarioGrid.appendChild(b);
  }
  scenarioBtns[0].classList.add('active');
  scenarioField.appendChild(scenarioGrid);

  /* ---------- AI 說書人 ---------- */
  const aiBlock = el('section', 'ai-block');
  const aiToggleRow = el('label', 'checkbox-row ai-toggle');
  const aiToggle = document.createElement('input');
  aiToggle.type = 'checkbox';
  aiToggle.className = 'checkbox';
  aiToggleRow.append(aiToggle, el('span', undefined, '啟用 AI 說書人模式（BYOK，解鎖第 4 格「自由破格行動」）'));
  aiBlock.appendChild(aiToggleRow);

  const aiPanel = el('div', 'ai-panel');
  aiPanel.style.display = 'none';

  const providerRow = el('div', 'provider-row');
  const providerLabel = fieldLabel('供應商');
  const providerSeg = el('div', 'segmented');
  const geminiBtn = el('button', 'seg-btn', 'Google Gemini');
  const ollamaBtn = el('button', 'seg-btn', '本機 Ollama');
  geminiBtn.type = 'button'; ollamaBtn.type = 'button';
  providerSeg.append(geminiBtn, ollamaBtn);
  providerRow.append(providerLabel, providerSeg);

  const geminiBox = el('div', 'provider-box');
  const geminiLabel = fieldLabel('Gemini API Key（預設僅存 sessionStorage，關閉分頁即焚）');
  const geminiKeyInput = document.createElement('input');
  geminiKeyInput.type = 'password';
  geminiKeyInput.className = 'text-input';
  geminiKeyInput.placeholder = 'AIza…';
  geminiKeyInput.autocomplete = 'off';
  geminiKeyInput.value = ai.geminiKey;
  const rememberRow = el('label', 'checkbox-row');
  const rememberCheck = document.createElement('input');
  rememberCheck.type = 'checkbox';
  rememberCheck.className = 'checkbox';
  rememberCheck.checked = ai.rememberKey;
  rememberRow.append(rememberCheck, el('span', 'remember-text', '於此裝置長期記住金鑰（了解 XSS 風險）'));
  geminiBox.append(geminiLabel, geminiKeyInput, rememberRow);

  const ollamaBox = el('div', 'provider-box');
  const ollamaUrlLabel = fieldLabel('Ollama / OpenAI 相容端點');
  const ollamaUrlInput = document.createElement('input');
  ollamaUrlInput.type = 'text';
  ollamaUrlInput.className = 'text-input';
  ollamaUrlInput.value = ai.ollamaUrl;
  const ollamaModelLabel = fieldLabel('模型名稱');
  const ollamaModelInput = document.createElement('input');
  ollamaModelInput.type = 'text';
  ollamaModelInput.className = 'text-input';
  ollamaModelInput.value = ai.ollamaModel;
  const testRow = el('div', 'test-row');
  const testBtn = el('button', 'btn btn-ghost', '測試連線');
  testBtn.type = 'button';
  const copyCorsBtn = el('button', 'btn btn-ghost', '複製 CORS 指令');
  copyCorsBtn.type = 'button';
  const copyStrictBtn = el('button', 'btn btn-ghost btn-small', '複製嚴謹版');
  copyStrictBtn.type = 'button';
  testRow.append(testBtn, copyCorsBtn, copyStrictBtn);
  const ollamaStatus = el('div', 'ollama-status', '');
  ollamaStatus.setAttribute('aria-live', 'polite');
  ollamaBox.append(ollamaUrlLabel, ollamaUrlInput, ollamaModelLabel, ollamaModelInput, testRow, ollamaStatus);

  const aiNote = el('p', 'ai-note', '金鑰只飛往你指定的 API。連線異常時自動無縫降級回本地劇本，絕不卡死遊戲。');

  aiPanel.append(providerRow, geminiBox, ollamaBox, aiNote);

  let provider: 'gemini' | 'ollama' = ai.provider;
  function refreshProvider(): void {
    geminiBtn.classList.toggle('active', provider === 'gemini');
    ollamaBtn.classList.toggle('active', provider === 'ollama');
    geminiBox.style.display = provider === 'gemini' ? '' : 'none';
    ollamaBox.style.display = provider === 'ollama' ? '' : 'none';
  }
  geminiBtn.addEventListener('click', () => { provider = 'gemini'; refreshProvider(); });
  ollamaBtn.addEventListener('click', () => { provider = 'ollama'; refreshProvider(); });
  refreshProvider();

  testBtn.addEventListener('click', async () => {
    ollamaStatus.textContent = '測試連線中…';
    const result = await testOllamaConnection(ollamaUrlInput.value.trim());
    ollamaStatus.textContent = result.message;
    ollamaStatus.className = `ollama-status ${result.ok ? 'ok' : 'fail'}`;
    if (result.corsHint) showToast('疑似 CORS 阻擋：請複製上方 CORS 指令後重啟 Ollama。', { variant: 'warn', durationMs: 6000 });
  });
  const copyText = (text: string) => {
    void navigator.clipboard?.writeText(text).then(
      () => showToast('已複製到剪貼簿', { variant: 'success' }),
      () => showToast('複製失敗，請手動抄寫：' + text, { variant: 'warn', durationMs: 6000 })
    );
  };
  copyCorsBtn.addEventListener('click', () => copyText(OLLAMA_CORS_COMMAND));
  copyStrictBtn.addEventListener('click', () => copyText(OLLAMA_CORS_COMMAND_STRICT));

  aiToggle.addEventListener('change', () => {
    aiEnabled = aiToggle.checked;
    aiPanel.style.display = aiEnabled ? '' : 'none';
  });

  aiBlock.appendChild(aiPanel);

  /* ---------- 天劫難度選擇器（Ascension 0–5） ---------- */
  const ascBlock = el('fieldset', 'ascension-field');
  ascBlock.appendChild(el('legend', undefined, `天劫難度層級（已解鎖：0–${maxAscUnlocked}）`));
  const ascGrid = el('div', 'ascension-grid');
  const ascDesc = el('div', 'ascension-desc', ASCENSION_INFO[0].desc);
  ascDesc.setAttribute('aria-live', 'polite');
  const ascBtns: HTMLButtonElement[] = [];
  for (const info of ASCENSION_INFO) {
    const locked = info.level > maxAscUnlocked;
    const b = el('button', `asc-btn${info.level === 0 ? ' active' : ''}${locked ? ' is-locked' : ''}`);
    b.type = 'button';
    b.disabled = locked;
    b.append(
      el('span', 'asc-level', locked ? `🔒 ${info.level}` : `天劫 ${info.level}`),
      el('span', 'asc-name', info.name)
    );
    b.title = locked ? `以天劫 ${info.level - 1} 完成任意非早逝結局後解鎖` : info.desc;
    b.addEventListener('click', () => {
      ascensionLevel = info.level;
      ascBtns.forEach(x => x.classList.toggle('active', x === b));
      ascDesc.textContent = `【天劫 ${info.level}・${info.name}】${info.desc}`;
    });
    ascBtns.push(b);
    ascGrid.appendChild(b);
  }
  ascBlock.append(ascGrid, ascDesc);

  /* ---------- 開始按鈕 ---------- */
  const startBtn = el('button', 'btn btn-primary btn-start', '開始十年命運旅程 →');
  startBtn.type = 'button';
  startBtn.addEventListener('click', () => {
    unlockAudio();
    saveAiSettings({
      provider,
      geminiKey: geminiKeyInput.value,
      rememberKey: rememberCheck.checked,
      ollamaUrl: ollamaUrlInput.value,
      ollamaModel: ollamaModelInput.value
    });
    if (aiEnabled && provider === 'gemini' && geminiKeyInput.value.trim().length === 0) {
      showToast('請先輸入 Gemini API Key，或關閉 AI 說書人改用本地劇本。', { variant: 'warn', durationMs: 6000 });
      return;
    }
    callbacks.onStart(readInput(), scenarioId, aiEnabled, ascensionLevel);
  });

  card.append(nicknameRow, genderRow, calRow, ymdRow, lunarOnly, timeRow, preview, presetRow, scenarioField, ascBlock, aiBlock, startBtn);
  container.appendChild(card);

  void refreshDays().then(() => refreshPreview());
}
