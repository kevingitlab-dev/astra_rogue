import { icon } from './icons';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 玩法說明彈窗：三張精簡卡片講懂核心規則與紫微術語白話解釋。 */
export function openHelpModal(): void {
  const overlay = el('div', 'help-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '玩法說明');

  const modal = el('div', 'help-modal');
  const head = el('div', 'help-head');
  head.appendChild(el('h2', undefined, '玩法說明・三句話懂紫微'));
  const close = el('button', 'drawer-close');
  close.type = 'button';
  close.setAttribute('aria-label', '關閉');
  close.appendChild(icon('close', 22));
  head.appendChild(close);
  modal.appendChild(head);

  const cards = el('div', 'help-cards');
  const cardData: Array<[string, string, string[]]> = [
    ['①', '10 年・20 個抉擇', [
      '從你選定的副本起，每年 2 件大事，共 10 年 20 件。',
      '每件大事有 3＋1 個選項：穩健、豪賭、巧思、人情、硬剛、秘策。',
      '撐過十年，依資金・健康・心智・聲望與遺物，進入 16 種結局之一。'
    ]],
    ['②', '五維檢定・四段結果', [
      '每個選項標示檢定屬性（決斷/財經/社交/意志/氣運）與難度。',
      '選項直接顯示預估勝率；擲骰後分為 大成功 → 成功 → 勉強達成 → 翻車。',
      '氣運越高，大成功機率越高；敗率拆解可點選項旁的勝率查看。'
    ]],
    ['③', '流年四化・第 5 年化忌', [
      '每年流年天干帶四化（祿・權・科・忌）落入你命盤的宮位，自動修正五維。',
      '第 5–8 年必遇「生年化忌試煉」：挺過去即覺醒，逆命翻盤並獲覺醒遺物。',
      '健康歸零、心智歸零或資金連兩年低於 -100，旅程提前落幕。'
    ]]
  ];
  for (const [num, title, lines] of cardData) {
    const card = el('div', 'help-card');
    card.appendChild(el('div', 'help-card-num', num));
    card.appendChild(el('h3', 'help-card-title', title));
    const ul = document.createElement('ul');
    ul.className = 'help-card-list';
    for (const line of lines) {
      const li = document.createElement('li');
      li.textContent = line;
      ul.appendChild(li);
    }
    card.appendChild(ul);
    cards.appendChild(card);
  }
  modal.appendChild(cards);

  const terms = el('div', 'help-terms');
  terms.appendChild(el('h3', 'help-terms-title', '紫微小詞典（點一下懂）'));
  const termGrid = el('div', 'help-term-grid');
  const termData: Array<[string, string]> = [
    ['早子時／晚子時', '23:00 後出生算「晚子時」、00:00 後算「早子時」，日柱不同，命盤會差一格。'],
    ['四化（祿權科忌）', '祿=進財運勢、權=掌權執行、科=名聲考試、忌=執念與損耗。每年由流年天干決定。'],
    ['大限', '每 10 年一宮的十年大運，跨入新大限代表運勢賽道切換（第 8 年前後可感受到）。'],
    ['虛歲', '出生即 1 歲、過農曆年 +1，與實足年齡差 1–2 歲，本遊戲流年天象以虛歲計。'],
    ['空宮借星', '命宮無主星稱為空宮，向對宮遷移宮借星而論，亮度打八折，但逆境求生能力奇強。'],
    ['化忌覺醒', '挺過生年化忌試煉後命盤正式覺醒，獲得金色專屬遺物，逆命而行。']
  ];
  for (const [term, def] of termData) {
    const item = el('details', 'help-term');
    const summary = document.createElement('summary');
    summary.textContent = term;
    const p = document.createElement('p');
    p.textContent = def;
    item.append(summary, p);
    termGrid.appendChild(item);
  }
  terms.appendChild(termGrid);
  modal.appendChild(terms);

  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => overlay.classList.add('visible'));

  const closeModal = () => {
    overlay.classList.remove('visible');
    document.body.classList.remove('no-scroll');
    document.removeEventListener('keydown', onKey);
    window.setTimeout(() => overlay.remove(), 220);
  };
  function onKey(e: KeyboardEvent): void {
    if (e.key === 'Escape') closeModal();
  }
  document.addEventListener('keydown', onKey);
  close.addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
  close.focus();
}
