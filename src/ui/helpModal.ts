import { icon } from './icons';
import { focusExistingModal, mountLockedModal } from './modalFocus';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** 玩法說明彈窗：v2.0 核心循環、策略博弈與紫微術語白話解釋。 */
export function openHelpModal(): void {
  if (focusExistingModal('.help-overlay')) return;

  const overlay = el('div', 'help-overlay');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', '玩法說明');

  const modal = el('div', 'help-modal');
  const head = el('div', 'help-head');
  head.appendChild(el('h2', undefined, '玩法說明・星命紀元 v2.0'));
  const close = el('button', 'drawer-close');
  close.type = 'button';
  close.setAttribute('aria-label', '關閉');
  close.appendChild(icon('close', 22));
  head.appendChild(close);
  modal.appendChild(head);

  const cards = el('div', 'help-cards');
  const cardData: Array<[string, string, string[]]> = [
    ['①', '星盤選宮・雙行抉擇', [
      '每年流年四化會生成 5 個宮位節點（祿・權・科・忌・休整），任選 2 個踏入。',
      '化祿衝資金或逛星市、化權永久升屬性、化科賺聲望心智、化忌疊業力拿覺醒神物。',
      '事件選項分為確定交換、五維檢定、資源門檻破局與兩年後清算的因果債。'
    ]],
    ['②', '天機介入・本命星術', [
      '每次事件可啟用 1 項「天機介入」：破財消災、燃命博弈或動用人脈，勝率即時變動。',
      '開局即贈對應流派的本命信物與專屬「本命星術」主動技（冷卻 3 年）。',
      '第 2、5、8 年末開啟流年星市：購信物、修煉屬性、買重抽或半價變賣騰出 5 格槽位。'
    ]],
    ['③', '三幕節奏・雙劫試煉', [
      '第一幕第 4 年末迎戰 2 階段「小限試煉」，全勝獎稀有信物與資金 +40。',
      '第二幕（5–8 年）大限變局難度上升，湊齊 2/3 件同流派信物啟動強大羈絆。',
      '第 10 年末迎戰 3 階段「終極化忌三連劫」，全勝加冕「逆天改命」印章！'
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
    ['四大信物流派', '殺破狼（低血爆擊）、機月同梁（複利與確定收益）、紫府武相（資金降難度與星市折扣）、巨門貪狼（重抽操盤）。'],
    ['雙星會照', '當流年四化中有兩顆以上落入同一宮位，該節點收益倍率額外提高，但檢定難度也會 +4。'],
    ['業力覺醒進度', '踏入化忌宮且未翻車可累積業力值 +35，滿 100 立即覺醒並免費獲得一件不佔 5 格槽位的覺醒神物。'],
    ['天劫層級（0–5）', '以目前最高已解鎖層級完成任意非早逝結局後，即可解鎖下一層天劫挑戰。'],
    ['早子時／晚子時', '23:00 後出生算「晚子時」、00:00 後算「早子時」，日柱不同，命盤會差一格。'],
    ['空宮借星', '命宮無主星稱為空宮，向對宮遷移宮借星而論，開局獲得「空宮借星鏡」信物。']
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

  let closed = false;
  const lock = mountLockedModal(overlay, {
    activeClass: 'visible',
    initialFocus: close,
    onEscape: closeModal
  });

  function closeModal(): void {
    if (closed) return;
    closed = true;
    overlay.classList.remove('visible');
    lock.release();
    window.setTimeout(() => overlay.remove(), 220);
  }
  close.addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });
}
