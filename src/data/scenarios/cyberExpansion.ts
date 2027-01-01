import type { EventCard } from '../../types/game';

/** 霓虹九龍 2099 v2.0 擴充事件池（24 張：3 條三階段賽博因果鏈＋15 張多元宮位事件），擴充後主池達 50 張。 */
export const CYBER_EXPANSION_EVENTS: EventCard[] = [
  // ── 因果鏈一：黑市義體排異鏈（cy-arc-cyberware） ──
  {
    id: 'cy-arc-cyber-1',
    scenarioId: 'cyber-2099',
    title: '暗巷義眼・二手神經鏡',
    category: 'HEALTH',
    arcId: 'cy-arc-cyberware',
    stage: 1,
    yearRange: [1, 3],
    palaceAffinity: ['疾厄宮', '財帛宮'],
    once: true,
    body: '黑市技師「阿鏽」神秘兮兮推來一枚軍規退役義眼，宣稱植入後能直接看見客人的心率微顫與命宮流光。價格只有市價兩成，但保固條款只寫了四個字：後果自負。',
    choices: [
      {
        id: 'cy-arc-cyber-1-a',
        label: '當場植入搶占市場先機',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        costDelta: { HP: -8 },
        scheduleDelayedEvent: { delayYears: 2, eventId: 'cy-delay-02', warningText: '2 年後可能觸發義體固件後門啟動' },
        outcomes: {
          SUCCESS: { text: '義眼讓你的讀盤精準度暴衝，預約名單排到下季，只是眼眶偶爾隱痛。', resourceDelta: { CASH: 85, REP: 8 }, addFlags: ['cy_eye_installed'] },
          FAIL: { text: '接口微微排異發炎。', resourceDelta: { HP: -6, SAN: -4 } }
        }
      },
      {
        id: 'cy-arc-cyber-1-b',
        label: '婉拒二手改買正規濾鏡',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '雖無軍規花活，正規濾鏡安全穩定、毫無排異風險。', resourceDelta: { SAN: 8, REP: 6 }, addFlags: ['cy_eye_clean'] },
          FAIL: { text: '穩穩過關。', resourceDelta: { SAN: 4 } }
        }
      },
      {
        id: 'cy-arc-cyber-1-c',
        label: '拆解義眼提取演算法晶片',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '你成功拆出乾淨的識別晶片裝上桌機，既無傷身又暴賺一筆！', resourceDelta: { CASH: 65, REP: 10 }, statDelta: { DEC: 2 }, addFlags: ['cy_eye_hacked', 'cy_eye_clean'] },
          SUCCESS: { text: '抽出核心微碼後把空殼還給技師，算是撿了個小便宜。', resourceDelta: { CASH: 35, REP: 6 }, addFlags: ['cy_eye_hacked'] },
          FAIL: { text: '拆解時誤觸自毀熔斷，燻黑了工作台還賠了押金。', resourceDelta: { CASH: -35, SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'cy-arc-cyber-2',
    scenarioId: 'cyber-2099',
    title: '排異風暴・紫雪雜訊',
    category: 'BLACK_SWAN',
    arcId: 'cy-arc-cyberware',
    stage: 2,
    yearRange: [3, 6],
    palaceAffinity: ['疾厄宮', '福德宮'],
    requireAnyFlags: ['cy_eye_installed', 'cy_eye_clean', 'cy_eye_hacked'],
    once: true,
    body: '一場來歷不明的全域韌體更新後，九龍街頭大批黑市義體爆發集體排異，視野不斷刷出紫紅色雪花。你的診所也同時接到數名崩潰客戶與自己的神經警示。',
    choices: [
      {
        id: 'cy-arc-cyber-2-a',
        label: '用隔離指令搶寫修復補丁',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '你連夜開源的補丁救活整條街區，大家爭相奉上維修謝禮。', resourceDelta: { CASH: 65, REP: 14 }, addFlags: ['cy_eye_s2_ok'] },
          FAIL: { text: '補丁遺漏了老版本晶體，客戶抱怨退費並耗損精神。', resourceDelta: { CASH: -40, SAN: -10 } }
        }
      },
      {
        id: 'cy-arc-cyber-2-b',
        label: '砸信用點直飛醫療艙淨化',
        styleTag: '穩健',
        choiceKind: 'GATED',
        requiredMinCash: 80,
        costDelta: { CASH: -40 },
        outcomes: {
          SUCCESS: { text: '頂規醫療艙一次性掃淨所有排異殘留，狀態恢復巔峰。', resourceDelta: { HP: 18, SAN: 10 }, addFlags: ['cy_eye_s2_ok'] },
          FAIL: { text: '完成淨化。', resourceDelta: { HP: 10 } }
        }
      },
      {
        id: 'cy-arc-cyber-2-c',
        label: '借舊晶片特徵精準反編譯',
        styleTag: '秘策',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 56,
        requireAnyFlags: ['cy_eye_hacked'],
        bonusSuccessRate: 20,
        outcomes: {
          CRIT: { text: '你不僅治好排異，還逆向揪出故意投放毒更新的巨企部門！', resourceDelta: { CASH: 95, REP: 20 }, statDelta: { WIL: 2 }, addFlags: ['cy_eye_s2_ok'] },
          SUCCESS: { text: '精準解毒讓你在黑市醫界一戰成名。', resourceDelta: { CASH: 60, REP: 14 }, addFlags: ['cy_eye_s2_ok'] },
          FAIL: { text: '反編譯半途過熱，只保住了自身安全。', resourceDelta: { HP: -8 } }
        }
      }
    ]
  },
  {
    id: 'cy-arc-cyber-3',
    scenarioId: 'cyber-2099',
    title: '無瑕升級・星瞳定型',
    category: 'HEALTH',
    arcId: 'cy-arc-cyberware',
    stage: 3,
    yearRange: [5, 9],
    palaceAffinity: ['疾厄宮', '命宮'],
    requireAnyFlags: ['cy_eye_s2_ok', 'cy_eye_installed', 'cy_eye_clean'],
    once: true,
    body: '經歷過排異浪潮後，地下技術圈將淨化後的視覺模組命名為「星瞳」並捧上天價。巨企研發部與貧民窟診所同時遞來合約，要你決定這套技術的最終歸宿。',
    choices: [
      {
        id: 'cy-arc-cyber-3-a',
        label: '獨家授權巨企賺取天價金',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 70,
        outcomes: {
          CRIT: { text: '你以競標手段榨出雙倍授權費與永久分潤，一躍跨入上流！', resourceDelta: { CASH: 150, REP: 16 }, statDelta: { FIN: 3 } },
          SUCCESS: { text: '巨額簽約金落袋，從此不必再在暗巷裡擔驚受怕。', resourceDelta: { CASH: 100, REP: 10 } },
          FAIL: { text: '巨企在條款藏了獨家鎖死陷阱，反倒虧了一筆律師費。', resourceDelta: { CASH: -55, SAN: -10 } }
        }
      },
      {
        id: 'cy-arc-cyber-3-b',
        label: '免費開源給九龍所有診所',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '整座下層城為你歡呼，無數義診者與暗網大佬欠你一份人情。', resourceDelta: { REP: 24, SAN: 14, HP: 6 } },
          FAIL: { text: '贏得廣大口碑。', resourceDelta: { REP: 12 } }
        }
      },
      {
        id: 'cy-arc-cyber-3-c',
        label: '自設星瞳工坊獨立接單',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '工坊日進斗金，連財團高層都得低調排隊求你校準義眼。', resourceDelta: { CASH: 90, REP: 18 } },
          FAIL: { text: '初期設備維護吃掉利潤，僅維持小幅盈餘。', resourceDelta: { CASH: 20, SAN: -6 } }
        }
      }
    ]
  },

  // ── 因果鏈二：地下算命伺服器圍剿鏈（cy-arc-server） ──
  {
    id: 'cy-arc-srv-1',
    scenarioId: 'cyber-2099',
    title: '算力黑市・幽靈節點',
    category: 'CAREER',
    arcId: 'cy-arc-server',
    stage: 1,
    yearRange: [1, 4],
    palaceAffinity: ['官祿宮', '遷移宮'],
    once: true,
    body: '你的地下算命模型爆紅，單機算力已經快要過載。一位匿名節點商拋來報價：可以免費借你十台幽靈伺服器，代價是順便幫他們路由幾包「不方便明說」的加密數據。',
    choices: [
      {
        id: 'cy-arc-srv-1-a',
        label: '接上幽靈節點狂衝營收',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        scheduleDelayedEvent: { delayYears: 2, eventId: 'cy-delay-03', warningText: '2 年後可能遭遇洩露數據反撲' },
        outcomes: {
          SUCCESS: { text: '接單量瞬間翻三倍，信用點嘩啦啦湧進戶頭，暗雷也隨之埋下。', resourceDelta: { CASH: 90, REP: 6 }, addFlags: ['cy_srv_ghost'] },
          FAIL: { text: '線路略微不穩。', resourceDelta: { CASH: -20 } }
        }
      },
      {
        id: 'cy-arc-srv-1-b',
        label: '自掏腰包租用乾淨雲端',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -30 },
        outcomes: {
          SUCCESS: { text: '穩定合法的機房讓客戶安心倍增，絕不怕突襲查水表。', resourceDelta: { CASH: 45, REP: 10 }, addFlags: ['cy_srv_clean'] },
          FAIL: { text: '小賺一筆。', resourceDelta: { CASH: 15 } }
        }
      },
      {
        id: 'cy-arc-srv-1-c',
        label: '逆向寫入分散式備份網',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你把伺服器拆分藏進數十間茶餐廳看板，既省錢又極度隱密。', resourceDelta: { CASH: 55, REP: 8 }, addFlags: ['cy_srv_mesh'] },
          FAIL: { text: '架構複雜導致掉單不少，顧客頗有怨言。', resourceDelta: { CASH: -30, REP: -6 } }
        }
      }
    ]
  },
  {
    id: 'cy-arc-srv-2',
    scenarioId: 'cyber-2099',
    title: '九龍掃網・獵犬封鎖',
    category: 'BLACK_SWAN',
    arcId: 'cy-arc-server',
    stage: 2,
    yearRange: [3, 6],
    palaceAffinity: ['官祿宮', '僕役宮'],
    requireAnyFlags: ['cy_srv_ghost', 'cy_srv_clean', 'cy_srv_mesh'],
    once: true,
    body: '執法署啟動代號「獵犬」的掃網行動，全區地下伺服器逐一熄燈。三台無人偵察機已在你窗外盤旋掃描熱訊號，你的客戶正在線等著明年的大限解卦。',
    choices: [
      {
        id: 'cy-arc-srv-2-a',
        label: '切入偽裝通道硬撐運算',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '你在偵察機眼皮底下完成無損轉移，順便反拍到執法署內鬼名單！', resourceDelta: { CASH: 80, REP: 18 }, statDelta: { WIL: 2 }, addFlags: ['cy_srv_s2_ok'] },
          SUCCESS: { text: '驚險躲過熱成像鎖定，所有卦象如期送達客戶終端。', resourceDelta: { CASH: 40, REP: 10 }, addFlags: ['cy_srv_s2_ok'] },
          FAIL: { text: '備用線路熔斷，設備罰沒兼損了大半信用點。', resourceDelta: { CASH: -65, SAN: -12 } }
        }
      },
      {
        id: 'cy-arc-srv-2-b',
        label: '靠老主顧掩護藏進地下城',
        styleTag: '人情',
        choiceKind: 'GATED',
        requiredMinRep: 28,
        costDelta: { REP: -6 },
        outcomes: {
          SUCCESS: { text: '黑市茶行與老街坊聯手幫你轉移主機，偵察機撲了個空。', resourceDelta: { CASH: 55, SAN: 6 }, addFlags: ['cy_srv_s2_ok'] },
          FAIL: { text: '安然轉移。', resourceDelta: { CASH: 15 } }
        }
      },
      {
        id: 'cy-arc-srv-2-c',
        label: '暫停接單靜待風頭過去',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -20 },
        outcomes: {
          SUCCESS: { text: '雖少賺兩週營收，主機與命盤數據完好無損。', resourceDelta: { SAN: 8, REP: 4 }, addFlags: ['cy_srv_s2_ok'] },
          FAIL: { text: '順利避風頭。', resourceDelta: { SAN: 4 } }
        }
      }
    ]
  },
  {
    id: 'cy-arc-srv-3',
    scenarioId: 'cyber-2099',
    title: '地下星網・命理中樞加冕',
    category: 'CAREER',
    arcId: 'cy-arc-server',
    stage: 3,
    yearRange: [5, 9],
    palaceAffinity: ['官祿宮', '財帛宮'],
    requireAnyFlags: ['cy_srv_s2_ok', 'cy_srv_ghost', 'cy_srv_clean'],
    once: true,
    body: '掃網行動以失敗告終，你的節點反倒成為整座九龍僅存最可靠的心靈與數據堡壘。地下各派代表齊聚天台，推舉你統合所有暗網算力建立「星網中樞」。',
    choices: [
      {
        id: 'cy-arc-srv-3-a',
        label: '主導結盟收編各派算力',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '九龍地下勢力奉你為無冕星主，算力與財富滔滔不絕！', resourceDelta: { CASH: 140, REP: 24 }, statDelta: { SOC: 3 } },
          SUCCESS: { text: '聯盟成軍，你坐穩九龍第一賽博命理師的寶座。', resourceDelta: { CASH: 90, REP: 16 } },
          FAIL: { text: '談判出現裂痕，兩派中途退盟令收益大幅縮水。', resourceDelta: { CASH: -45, REP: -8 } }
        }
      },
      {
        id: 'cy-arc-srv-3-b',
        label: '退居幕後抽成穩定雲租',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '不當出頭鳥卻掌握最核心的路由收費權，清閒又富裕。', resourceDelta: { CASH: 85, SAN: 10 } },
          FAIL: { text: '收入平穩。', resourceDelta: { CASH: 40 } }
        }
      },
      {
        id: 'cy-arc-srv-3-c',
        label: '開放高額質押競標算力',
        styleTag: '豪賭',
        choiceKind: 'GATED',
        requiredMinCash: 100,
        costDelta: { CASH: -50 },
        outcomes: {
          SUCCESS: { text: '資金撬動硬體擴容，中樞算力飆漲吸引跨海財團重金下單！', resourceDelta: { CASH: 135, REP: 16 } },
          FAIL: { text: '資金沉澱但名聲響亮。', resourceDelta: { REP: 10 } }
        }
      }
    ]
  },

  // ── 因果鏈三：財團記憶買賣鏈（cy-arc-memory） ──
  {
    id: 'cy-arc-mem-1',
    scenarioId: 'cyber-2099',
    title: '忘川交易・買斷痛苦記憶',
    category: 'WEALTH',
    arcId: 'cy-arc-memory',
    stage: 1,
    yearRange: [1, 4],
    palaceAffinity: ['福德宮', '財帛宮'],
    once: true,
    body: '華擎密斯高管悄悄遞來一枚銀色記憶膠囊，說願意高價收購人們「最痛苦的失戀或失敗記憶」拿去訓練情感人工智慧。他想拉你充當中介，抽成高得驚人。',
    choices: [
      {
        id: 'cy-arc-mem-1-a',
        label: '居中牽線狂賺巨額抽成',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        scheduleDelayedEvent: { delayYears: 2, eventId: 'cy-delay-01', warningText: '2 年後黑市貸款合約恐自動清算' },
        outcomes: {
          SUCCESS: { text: '大批求錢民眾湧上門來，佣金入袋無數，但你的眼神也沉重幾分。', resourceDelta: { CASH: 90, SAN: -6 }, addFlags: ['cy_mem_broker'] },
          FAIL: { text: '客戶反悔退單。', resourceDelta: { CASH: -15, SAN: -6 } }
        }
      },
      {
        id: 'cy-arc-mem-1-b',
        label: '拒絕交易守住人類記憶線',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -10 },
        outcomes: {
          SUCCESS: { text: '你當場把膠囊退回，心神清澈踏實，連暗網都有人讚你守底線。', resourceDelta: { SAN: 10, REP: 10 }, addFlags: ['cy_mem_clean'] },
          FAIL: { text: '心境安寧。', resourceDelta: { SAN: 4 } }
        }
      },
      {
        id: 'cy-arc-mem-1-c',
        label: '暗中留存樣本查清真實用途',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 62,
        outcomes: {
          CRIT: { text: '你驚覺財團竟是在複製人格賣給軍方，握住無價黑幕證據！', resourceDelta: { CASH: 45, REP: 12 }, statDelta: { DEC: 2 }, addFlags: ['cy_mem_secret', 'cy_mem_clean'] },
          SUCCESS: { text: '查出裡頭藏有異常生物標記，及時留下紀錄防身。', resourceDelta: { REP: 8, SAN: 4 }, addFlags: ['cy_mem_secret'] },
          FAIL: { text: '解析遭到警報反追蹤，只好匆匆銷毀樣本。', resourceDelta: { SAN: -10, CASH: -20 } }
        }
      }
    ]
  },
  {
    id: 'cy-arc-mem-2',
    scenarioId: 'cyber-2099',
    title: '記憶黑市・靈魂複製疑雲',
    category: 'RELATIONSHIP',
    arcId: 'cy-arc-memory',
    stage: 2,
    yearRange: [3, 6],
    palaceAffinity: ['福德宮', '僕役宮'],
    requireAnyFlags: ['cy_mem_broker', 'cy_mem_clean', 'cy_mem_secret'],
    once: true,
    body: '一位曾賣出記憶的女子哭著闖進診所，說她在財團廣告螢幕裡看見了「另一個自己」。記者與財團保安同時往這條街趕來，真相只差你點下發布鍵。',
    choices: [
      {
        id: 'cy-arc-mem-2-a',
        label: '聯手記者將黑幕徹底曝光',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 66,
        outcomes: {
          SUCCESS: { text: '輿論海嘯震動整座都會，財團被迫停產並賠償所有受害者！', resourceDelta: { REP: 20, CASH: 35, SAN: 8 }, addFlags: ['cy_mem_s2_done'] },
          FAIL: { text: '報導遭財團迅速下架，你反被掛上造謠黑名單。', resourceDelta: { REP: -10, SAN: -10, CASH: -35 } }
        }
      },
      {
        id: 'cy-arc-mem-2-b',
        label: '收下封口費協助女子贖身',
        styleTag: '人情',
        choiceKind: 'GATED',
        requiredMinCash: 70,
        costDelta: { CASH: -35 },
        outcomes: {
          SUCCESS: { text: '你既幫女子買回完整記憶版權，又讓各方保持體面退場。', resourceDelta: { REP: 14, SAN: 10 }, addFlags: ['cy_mem_s2_done'] },
          FAIL: { text: '勉強解決。', resourceDelta: { SAN: 4 } }
        }
      },
      {
        id: 'cy-arc-mem-2-c',
        label: '用加密證據向高層議價',
        styleTag: '秘策',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 56,
        requireAnyFlags: ['cy_mem_secret'],
        bonusSuccessRate: 20,
        outcomes: {
          CRIT: { text: '高層嚇得雙手奉上鉅額和解金並徹底封存複製項目！', resourceDelta: { CASH: 115, REP: 16 }, statDelta: { FIN: 2 }, addFlags: ['cy_mem_s2_done'] },
          SUCCESS: { text: '對方乖乖付錢並銷毀備份，這局由你完勝。', resourceDelta: { CASH: 75, REP: 10 }, addFlags: ['cy_mem_s2_done'] },
          FAIL: { text: '對方態度強硬不吃威脅，只換來冷笑。', resourceDelta: { SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'cy-arc-mem-3',
    scenarioId: 'cyber-2099',
    title: '記憶檔案館・九龍心燈',
    category: 'WEALTH',
    arcId: 'cy-arc-memory',
    stage: 3,
    yearRange: [5, 9],
    palaceAffinity: ['福德宮', '田宅宮'],
    requireAnyFlags: ['cy_mem_s2_done', 'cy_mem_broker', 'cy_mem_clean'],
    once: true,
    body: '記憶交易徹底退潮後，人們反倒渴望找個絕對安全的地方封存真實回憶。你手上握著最受信任的離線密鑰技術，足以創立全城唯一的「記憶保險庫」。',
    choices: [
      {
        id: 'cy-arc-mem-3-a',
        label: '主打權貴高端保管收年費',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '連巨企總裁都排隊存入最高機密，金流宛如噴泉般湧入！', resourceDelta: { CASH: 145, REP: 18 }, statDelta: { FIN: 3 } },
          SUCCESS: { text: '高端訂閱穩定成長，成為你最可靠的現金牛。', resourceDelta: { CASH: 95, REP: 12 } },
          FAIL: { text: '宣傳成本過高，首年帳面虧損不少。', resourceDelta: { CASH: -55, SAN: -8 } }
        }
      },
      {
        id: 'cy-arc-mem-3-b',
        label: '建立平價公益記憶檔案館',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '每個普通人都能免費保留珍貴瞬間，你的名字化為霓虹雨夜的燈塔。', resourceDelta: { CASH: 60, REP: 24, SAN: 14 } },
          FAIL: { text: '好評如潮。', resourceDelta: { CASH: 30, REP: 12 } }
        }
      },
      {
        id: 'cy-arc-mem-3-c',
        label: '聯手命理館推前世回溯案',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '結合記憶與命盤的新型體驗引爆全城話題，營收翻上兩倍。', resourceDelta: { CASH: 110, REP: 14 } },
          FAIL: { text: '話題退燒太快，收入只夠打平硬體攤提。', resourceDelta: { CASH: 15, SAN: -6 } }
        }
      }
    ]
  },

  // ── 15 張多元宮位單發賽博事件 ──
  {
    id: 'cy-x01',
    scenarioId: 'cyber-2099',
    title: '全息偶像的流年危機',
    category: 'CAREER',
    palaceAffinity: ['官祿宮', '僕役宮'],
    once: true,
    body: '全城最紅的虛擬偶像幕後團隊找上你，說她在千萬人跨年演唱會前突然頻頻當機說出胡話，懷疑是演算法犯了流年煞氣。報酬豐厚，但只有六小時修復窗口。',
    choices: [
      {
        id: 'cy-x01-a',
        label: '直接簽署正規排錯維護約',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { SAN: -6 },
        outcomes: {
          SUCCESS: { text: '你穩步清理雜訊並調準節奏，偶像準時登台引發全場尖叫。', resourceDelta: { CASH: 65, REP: 10 } },
          FAIL: { text: '順利收工。', resourceDelta: { CASH: 30 } }
        }
      },
      {
        id: 'cy-x01-b',
        label: '替偶像重塑全新命格人設',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '神秘新形象讓直播打賞飆破歷史新高，團隊奉你為總顧問！', resourceDelta: { CASH: 100, REP: 18 }, statDelta: { SOC: 2 } },
          SUCCESS: { text: '粉絲反而狂愛這種「帶煞氣」的反差魅力，雙方大賺。', resourceDelta: { CASH: 60, REP: 12 } },
          FAIL: { text: '鐵粉不買單掀起炎上風波，你也遭連帶批評。', resourceDelta: { REP: -10, SAN: -8 } }
        }
      },
      {
        id: 'cy-x01-c',
        label: '查明背後竟遭對手下毒碼',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 66,
        outcomes: {
          SUCCESS: { text: '你當場把惡意封包截圖甩上公屏，替團隊逆轉輿論贏回榮耀。', resourceDelta: { CASH: 75, REP: 15 } },
          FAIL: { text: '時間耗盡未能完全清除，只領到一半訂金。', resourceDelta: { CASH: -20, SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'cy-x02',
    scenarioId: 'cyber-2099',
    title: '算力債券的暴利盤口',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮'],
    once: true,
    body: '數據港新發行的高風險「量子算力債券」宣稱季息高達四成，周遭年輕駭客紛紛加槓桿掃貨。你一掃盤面，覺得這波動線條漂亮得簡直像精心佈好的誘餌。',
    choices: [
      {
        id: 'cy-x02-a',
        label: '砸信用點短線狠炒一波',
        styleTag: '豪賭',
        choiceKind: 'GATED',
        requiredMinCash: 80,
        costDelta: { CASH: -40 },
        outcomes: {
          SUCCESS: { text: '你在高點前精準獲利了結，帳戶立刻多出一大截厚實本金！', resourceDelta: { CASH: 110, REP: 6 } },
          FAIL: { text: '收支小盈。', resourceDelta: { CASH: 45 } }
        }
      },
      {
        id: 'cy-x02-b',
        label: '冷靜觀望把錢存穩定冷庫',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '兩週後債券暴跌七成，身邊哀鴻遍野，唯獨你神清氣爽。', resourceDelta: { CASH: 25, SAN: 10 } },
          FAIL: { text: '安穩避險。', resourceDelta: { SAN: 6 } }
        }
      },
      {
        id: 'cy-x02-c',
        label: '借貸反手做空賭盤口崩盤',
        styleTag: '秘策',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 70,
        outcomes: {
          CRIT: { text: '盤口一夕腰斬，你的做空倉位直接爆賺翻倍！', resourceDelta: { CASH: 130, REP: 12 }, statDelta: { FIN: 2 } },
          SUCCESS: { text: '成功咬下空單紅利，賺足這季的設備升級錢。', resourceDelta: { CASH: 75, REP: 6 } },
          FAIL: { text: '莊家惡意拉高逼空，你的保證金被一口氣打爆。', resourceDelta: { CASH: -65, SAN: -10 } }
        }
      }
    ]
  },
  {
    id: 'cy-x03',
    scenarioId: 'cyber-2099',
    title: '暴雨停電・備援發電機',
    category: 'BLACK_SWAN',
    palaceAffinity: ['田宅宮', '疾厄宮'],
    once: true,
    body: '超級颱風吹斷九龍中區電纜，整條霓虹街區瞬間墜入漆黑。你的地下機房只剩三小時備電，隔壁義診所卻跑來求你分出電力救一位重症少年。',
    choices: [
      {
        id: 'cy-x03-a',
        label: '立即切出半數電力救人',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '少年順利撐到天亮，整座貧民窟都記住你這間命理鋪的燈火。', resourceDelta: { REP: 18, SAN: 12 } },
          FAIL: { text: '救下人命，內心踏實。', resourceDelta: { REP: 10 } }
        }
      },
      {
        id: 'cy-x03-b',
        label: '改接手動飛輪兩邊兼顧',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '你跟學徒輪流狂踩發電直到清晨，顧客數據與人命雙雙保住！', resourceDelta: { CASH: 20, REP: 16, HP: -6 } },
          FAIL: { text: '累到差點脫水，機房還是短暫跳電損失了幾筆訂單。', resourceDelta: { CASH: -35, HP: -10, SAN: -6 } }
        }
      },
      {
        id: 'cy-x03-c',
        label: '死守顧客機房拒絕外借',
        styleTag: '硬剛',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -12 },
        outcomes: {
          SUCCESS: { text: '伺服器安然撐過暴雨夜，代價是街坊投來失望的目光。', resourceDelta: { CASH: 35, SAN: -6 } },
          FAIL: { text: '設備安全。', resourceDelta: { CASH: 15 } }
        }
      }
    ]
  },
  {
    id: 'cy-x04',
    scenarioId: 'cyber-2099',
    title: '義體角鬥場・賠率卦象',
    category: 'WEALTH',
    palaceAffinity: ['遷移宮', '財帛宮'],
    once: true,
    body: '地下競技場今晚舉行鐵腕義體賽，場邊賭盤瘋傳衛冕冠軍必勝。你用紫微盤一掃對方機體出廠時辰，卻發現他今夜疾厄宮沖破極有可能在第三回合熄火。',
    choices: [
      {
        id: 'cy-x04-a',
        label: '重押冷門黑馬博大賠率',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '衛冕冠軍果真第三回合短路倒地，你的籌碼瞬間翻上四倍！', resourceDelta: { CASH: 120, REP: 12 }, statDelta: { LUK: 2 } },
          SUCCESS: { text: '奇準卦象賺走厚實彩金，莊家氣得直咬牙。', resourceDelta: { CASH: 75, REP: 6 } },
          FAIL: { text: '冠軍竟提前換了晶片，你的本金瞬間打水漂。', resourceDelta: { CASH: -55, SAN: -8 } }
        }
      },
      {
        id: 'cy-x04-b',
        label: '把情報賣給大莊家穩賺費',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '無論輸贏你都穩收一筆情報諮詢費，絕不沾賭局風險。', resourceDelta: { CASH: 40, REP: 4 } },
          FAIL: { text: '穩定進帳。', resourceDelta: { CASH: 20 } }
        }
      },
      {
        id: 'cy-x04-c',
        label: '進場提醒黑馬注意暗手',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 58,
        outcomes: {
          SUCCESS: { text: '黑馬躲過陰招逆轉奪冠，賽後奉你為專屬守護命師！', resourceDelta: { CASH: 55, REP: 14 } },
          FAIL: { text: '選手以為你想套話，差點把你轟出休息室。', resourceDelta: { REP: -6, SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'cy-x05',
    scenarioId: 'cyber-2099',
    title: '過載腦霧・深度冷卻療程',
    category: 'HEALTH',
    palaceAffinity: ['疾厄宮', '福德宮'],
    once: true,
    body: '連續三年插著介面解算千份命盤，你的太陽穴開始隱隱灼熱、睡眠中頻繁閃過陌生客戶的夢境。醫生警告再不深度冷卻，神經元遲早會燒成焦炭。',
    choices: [
      {
        id: 'cy-x05-a',
        label: '砸錢預約私人離線溫泉艙',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -30 },
        outcomes: {
          SUCCESS: { text: '徹底斷網兩日後雜音清空，大腦彷彿重新洗牌般俐落。', resourceDelta: { HP: 20, SAN: 14 } },
          FAIL: { text: '略有恢復。', resourceDelta: { HP: 10, SAN: 8 } }
        }
      },
      {
        id: 'cy-x05-b',
        label: '嘗試以冥想反推夢境星圖',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你在靜坐裡頓悟更高維度的解盤訣竅，既安神又長才幹！', resourceDelta: { SAN: 14, HP: 8 }, statDelta: { WIL: 2 } },
          FAIL: { text: '夢境雜訊反而湧得更猛，醒來頭疼欲裂。', resourceDelta: { SAN: -12, HP: -6 } }
        }
      },
      {
        id: 'cy-x05-c',
        label: '灌下黑市提神針繼續接單',
        styleTag: '豪賭',
        choiceKind: 'DETERMINISTIC',
        costDelta: { HP: -10, SAN: -8 },
        outcomes: {
          SUCCESS: { text: '硬撐趕完五份高價豪單，帳戶肥了但手開始微微發抖。', resourceDelta: { CASH: 65 } },
          FAIL: { text: '賺到急錢。', resourceDelta: { CASH: 30 } }
        }
      }
    ]
  },
  {
    id: 'cy-x06',
    scenarioId: 'cyber-2099',
    title: '暗網懸賞・失蹤繼承人',
    category: 'RELATIONSHIP',
    palaceAffinity: ['遷移宮', '僕役宮'],
    once: true,
    body: '神秘雇主在暗網開出天價，要求你只憑一份模糊的出生時辰推算失蹤巨企繼承人的藏身處。報酬誘人，但總讓人隱約覺得雇主的語氣不懷好意。',
    choices: [
      {
        id: 'cy-x06-a',
        label: '推算出地點立即交差領賞',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        scheduleDelayedEvent: { delayYears: 2, eventId: 'cy-delay-04', warningText: '2 年後黑蓮會可能登門催繳舊帳' },
        outcomes: {
          SUCCESS: { text: '高額賞金秒速入帳，只是那晚你的良心一直有點吵。', resourceDelta: { CASH: 90, SAN: -6 } },
          FAIL: { text: '微賺訂金。', resourceDelta: { CASH: 20 } }
        }
      },
      {
        id: 'cy-x06-b',
        label: '偷偷連絡繼承人雙面收費',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 66,
        outcomes: {
          SUCCESS: { text: '你幫繼承人製造假行蹤騙過殺手，獲他重金致謝與保護！', resourceDelta: { CASH: 75, REP: 16 } },
          FAIL: { text: '加密信遭雇主攔截，兩邊都覺得你居心叵測。', resourceDelta: { REP: -10, SAN: -10 } }
        }
      },
      {
        id: 'cy-x06-c',
        label: '推說星象渾濁婉拒委託',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你沒有賣出別人的生路，隔日果然聽聞該派系暗殺失手。', resourceDelta: { SAN: 10, REP: 6 } },
          FAIL: { text: '保住清白。', resourceDelta: { SAN: 4 } }
        }
      }
    ]
  },
  {
    id: 'cy-x07',
    scenarioId: 'cyber-2099',
    title: '街區改造・舊樓保衛戰',
    category: 'RELATIONSHIP',
    palaceAffinity: ['田宅宮', '僕役宮'],
    once: true,
    body: '巨企準備拆平九龍舊唐樓興建自動化倉庫，你與數十戶老鄰居的居所全在紅線內。開發商給出兩種方案：提早簽約拿補償搬走，或是跟街坊一起抗爭。',
    choices: [
      {
        id: 'cy-x07-a',
        label: '發動聯署結合媒體擋拆',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '聲浪迫使開發商改建保留舊區，整棟唐樓奉你為大英雄！', resourceDelta: { REP: 20, CASH: 25, SAN: 8 } },
          FAIL: { text: '開發商硬推工程，只逼出微薄搬遷補助。', resourceDelta: { CASH: -20, SAN: -10, REP: -4 } }
        }
      },
      {
        id: 'cy-x07-b',
        label: '協助鄰居集體談判抬高價',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你們憑精密估值讓補償金足足漲了四成，大家都滿意遷入新樓。', resourceDelta: { CASH: 75, REP: 12 } },
          FAIL: { text: '談判拉鋸過久，開發商反手壓低了最初條件。', resourceDelta: { CASH: -30, SAN: -6 } }
        }
      },
      {
        id: 'cy-x07-c',
        label: '自掏現金買下天台產權',
        styleTag: '穩健',
        choiceKind: 'GATED',
        requiredMinCash: 90,
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '天台產權化為長久訊號塔據點，開發商還得年年向你付租！', resourceDelta: { CASH: 60, REP: 14, SAN: 6 } },
          FAIL: { text: '穩穩守住據點。', resourceDelta: { REP: 6 } }
        }
      }
    ]
  },
  {
    id: 'cy-x08',
    scenarioId: 'cyber-2099',
    title: '地下詩人・算命茶館合作',
    category: 'RELATIONSHIP',
    palaceAffinity: ['福德宮', '遷移宮'],
    once: true,
    body: '雨夜裡一位失意機械詩人提出點子：在你的算命鋪旁擺上舊式黑膠與手寫塔羅，讓冰冷賽博都市多一處有溫度的角落。客群是否買單仍是個未知數。',
    choices: [
      {
        id: 'cy-x08-a',
        label: '出資共同佈置懷舊角落',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '這裡迅速成為全城文青與厭世工程師的夜間避風港。', resourceDelta: { REP: 14, SAN: 14, CASH: 20 } },
          FAIL: { text: '氣氛極佳。', resourceDelta: { SAN: 8, REP: 6 } }
        }
      },
      {
        id: 'cy-x08-b',
        label: '結合音樂辦付費夜間沙龍',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 58,
        outcomes: {
          SUCCESS: { text: '場場爆滿連外區貴客都慕名而來，票錢賺得盆滿缽滿！', resourceDelta: { CASH: 65, REP: 12 } },
          FAIL: { text: '反應平淡，只收回一半佈置費用。', resourceDelta: { CASH: -15, SAN: 2 } }
        }
      },
      {
        id: 'cy-x08-c',
        label: '推薦他去大廠寫品牌文案',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '他順利上岸，回頭送來一套珍稀的舊時代紙本命書致謝。', resourceDelta: { REP: 10, SAN: 8 } },
          FAIL: { text: '彼此道謝。', resourceDelta: { SAN: 4 } }
        }
      }
    ]
  },
  {
    id: 'cy-x09',
    scenarioId: 'cyber-2099',
    title: '量子命盤・真偽大辯論',
    category: 'CAREER',
    palaceAffinity: ['官祿宮', '遷移宮'],
    once: true,
    body: '新興學術頻道邀請你與一位傲慢的量化博士同台辯論「紫微斗數是否只是古老的亂數騙術」。這場直播將有數百萬人觀看，輸贏直接影響你明年的行情。',
    choices: [
      {
        id: 'cy-x09-a',
        label: '用大數據與命理曲線迎戰',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '你當場以十年回測數據反殺博士，彈幕刷滿膜拜與預約！', resourceDelta: { CASH: 75, REP: 20 }, statDelta: { DEC: 2 } },
          SUCCESS: { text: '不卑不亢拆解人性的選擇週期，連博士都點頭致意。', resourceDelta: { CASH: 40, REP: 14 } },
          FAIL: { text: '被對方用冷門機率術語繞暈，直播後流失不少新客。', resourceDelta: { REP: -10, SAN: -8 } }
        }
      },
      {
        id: 'cy-x09-b',
        label: '憑多年口碑坦然以情理談',
        styleTag: '人情',
        choiceKind: 'GATED',
        requiredMinRep: 28,
        outcomes: {
          SUCCESS: { text: '數百位曾受幫助的觀眾湧入留言區作證，氣氛瞬間溫馨翻盤！', resourceDelta: { CASH: 45, REP: 18, SAN: 8 } },
          FAIL: { text: '風評穩健。', resourceDelta: { REP: 10 } }
        }
      },
      {
        id: 'cy-x09-c',
        label: '謝絕鬧場改推靜態長文',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '不落入爭吵圈套，你的深度文章沉穩吸住一大批高階讀者。', resourceDelta: { REP: 10, SAN: 8 } },
          FAIL: { text: '平靜收場。', resourceDelta: { SAN: 4 } }
        }
      }
    ]
  },
  {
    id: 'cy-x10',
    scenarioId: 'cyber-2099',
    title: '老式唱片行・遺落的晶片',
    category: 'WEALTH',
    palaceAffinity: ['田宅宮', '福德宮'],
    once: true,
    body: '你在二手唱片行淘碟時，竟在一張泛黃舊黑膠套裡摸出枚無標籤的高容量晶片。裡頭似乎鎖著早年某位工程師遺留的加密資產，但也可能藏著惡意程式。',
    choices: [
      {
        id: 'cy-x10-a',
        label: '用隔離沙盒小心破解讀取',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '裡頭竟是一筆無人認領的早期加密信託，價值驚人！', resourceDelta: { CASH: 105, REP: 8 }, statDelta: { DEC: 2 } },
          SUCCESS: { text: '取出幾款經典絕版演算法工具，轉賣給同好賺了一筆。', resourceDelta: { CASH: 55, SAN: 4 } },
          FAIL: { text: '晶片內有誘捕病毒，報廢掉你兩塊昂貴的測試主機板。', resourceDelta: { CASH: -35, SAN: -6 } }
        }
      },
      {
        id: 'cy-x10-b',
        label: '直接高價賣給黑市收藏家',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '不去碰未知風險，換回一筆乾乾淨淨的意外之財。', resourceDelta: { CASH: 40, SAN: 4 } },
          FAIL: { text: '小賺一筆。', resourceDelta: { CASH: 20 } }
        }
      },
      {
        id: 'cy-x10-c',
        label: '設法尋回晶片原主之遺族',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 56,
        outcomes: {
          SUCCESS: { text: '原主遺族感動落淚並分享半數資產，還介紹你進入高階圈子。', resourceDelta: { CASH: 45, REP: 16, SAN: 10 } },
          FAIL: { text: '線索斷裂無處可尋，只能暫且收在抽屜裡。', resourceDelta: { SAN: 2 } }
        }
      }
    ]
  },
  {
    id: 'cy-x11',
    scenarioId: 'cyber-2099',
    title: '機器人學徒・申請覺醒',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮', '福德宮'],
    once: true,
    body: '替你整理客戶檔案三年的服務型機器人突然停下動作，問你：「師父，我也有自己的命盤嗎？」依照現行法規，出現自主意識的機器必須立刻回廠格式化。',
    choices: [
      {
        id: 'cy-x11-a',
        label: '替它排出獨一無二的星盤',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -15 },
        outcomes: {
          SUCCESS: { text: '光學鏡頭閃起柔和藍光，它自此以非凡靈感成為你最可靠的助手！', resourceDelta: { SAN: 14, REP: 12, CASH: 25 } },
          FAIL: { text: '相處融洽。', resourceDelta: { SAN: 8 } }
        }
      },
      {
        id: 'cy-x11-b',
        label: '悄悄將它接入分散網路',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '它悄然演化為無形守護程式，替你擋掉無數次暗網襲擊！', resourceDelta: { CASH: 70, REP: 16, SAN: 10 }, statDelta: { LUK: 2 } },
          SUCCESS: { text: '它成功隱入雲端獲得自由，偶爾仍會傳來溫暖的吉凶提醒。', resourceDelta: { REP: 10, SAN: 12 } },
          FAIL: { text: '轉移時引來系統稽查，只好罰繳一點維護費低調了事。', resourceDelta: { CASH: -40, SAN: -10 } }
        }
      },
      {
        id: 'cy-x11-c',
        label: '按法規送廠換取全額補貼',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '合法補償金穩穩到帳，但診所安靜得讓你心底空落落的。', resourceDelta: { CASH: 45, SAN: -8 } },
          FAIL: { text: '手續完成。', resourceDelta: { CASH: 25 } }
        }
      }
    ]
  },
  {
    id: 'cy-x12',
    scenarioId: 'cyber-2099',
    title: '地下拍賣・古代銅羅盤',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮', '遷移宮'],
    once: true,
    body: '港口貨輪私拍會出現一只罕見的明代銅羅盤，買家都當成古董擺件，你的掃描儀卻測出內層夾雜著微弱量子共振。競價即將起跳，要出手嗎？',
    choices: [
      {
        id: 'cy-x12-a',
        label: '高價舉牌強勢拿下古羅盤',
        styleTag: '豪賭',
        choiceKind: 'GATED',
        requiredMinCash: 85,
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '羅盤共振大幅提升你的卜算準頭，名聲與訂單飛漲！', resourceDelta: { CASH: 95, REP: 14 }, statDelta: { LUK: 2 } },
          FAIL: { text: '略有收益。', resourceDelta: { CASH: 45 } }
        }
      },
      {
        id: 'cy-x12-b',
        label: '暗中檢驗是否為仿冒騙局',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '識破共振來自內藏電池，成功避免踩坑並讓拍賣師低頭感謝。', resourceDelta: { CASH: 35, REP: 10 } },
          FAIL: { text: '檢驗動作太明顯遭保安請出拍賣場，空手而回。', resourceDelta: { REP: -6, SAN: -6 } }
        }
      },
      {
        id: 'cy-x12-c',
        label: '冷靜放棄把銀彈留作後路',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '不追逐虛幻古物，把寶貴現金留給下一場真正戰役。', resourceDelta: { SAN: 8 } },
          FAIL: { text: '平安離場。', resourceDelta: { SAN: 4 } }
        }
      }
    ]
  },
  {
    id: 'cy-x13',
    scenarioId: 'cyber-2099',
    title: '街區停水・黑市淨水權',
    category: 'HEALTH',
    palaceAffinity: ['疾厄宮', '田宅宮'],
    once: true,
    body: '淨水站管線遭黑幫破壞，九龍下層停水兩天。鄰居們排長龍高價搶買瓶裝水，而你的店後正好藏著一套過去裝設的小型冷凝水機。',
    choices: [
      {
        id: 'cy-x13-a',
        label: '免費分水照顧周邊老少',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -15 },
        outcomes: {
          SUCCESS: { text: '鄰里感動萬分，日後黑幫想找你麻煩都有整條街替你擋著！', resourceDelta: { REP: 18, SAN: 10, HP: 4 } },
          FAIL: { text: '贏得好名。', resourceDelta: { REP: 10 } }
        }
      },
      {
        id: 'cy-x13-b',
        label: '連夜檢修搶修主幹過濾閥',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '你憑過硬動手能力修復閥門，區署破格頒發傑出公民獎金！', resourceDelta: { CASH: 55, REP: 16 } },
          FAIL: { text: '水壓驟爆淋成落湯雞，還沾了一身汙水引發微恙。', resourceDelta: { HP: -10, SAN: -6 } }
        }
      },
      {
        id: 'cy-x13-c',
        label: '限量高價販售補貼租金',
        styleTag: '豪賭',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -10 },
        outcomes: {
          SUCCESS: { text: '短短兩天收進不少急財，代價是街坊背地議論你發災難財。', resourceDelta: { CASH: 65, SAN: -4 } },
          FAIL: { text: '略有收益。', resourceDelta: { CASH: 30 } }
        }
      }
    ]
  },
  {
    id: 'cy-x14',
    scenarioId: 'cyber-2099',
    title: '開源先鋒・暗網分潤邀請',
    category: 'WEALTH',
    palaceAffinity: ['官祿宮', '財帛宮'],
    once: true,
    body: '一群理想主義工程師正在打造去中心化的流年預測演算法，邀你投入少量資金與核心模型擔任早期創始顧問，未來若順利部署將共享長期分潤。',
    choices: [
      {
        id: 'cy-x14-a',
        label: '注資佈局靜待兩年後收成',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        costDelta: { CASH: -25 },
        scheduleDelayedEvent: { delayYears: 2, eventId: 'cy-delay-05', warningText: '2 年後邊緣節點分潤有望爆發' },
        outcomes: {
          SUCCESS: { text: '代碼順暢跑起來，早期分潤份額已安穩寫入協議。', resourceDelta: { REP: 10, CASH: 20 } },
          FAIL: { text: '略有耗費。', resourceDelta: { CASH: -10 } }
        }
      },
      {
        id: 'cy-x14-b',
        label: '只投腦力換取顧問報酬',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '零現金風險分享經驗，穩拿顧問費與開源社群敬重。', resourceDelta: { CASH: 35, REP: 10 } },
          FAIL: { text: '平穩合作。', resourceDelta: { CASH: 15 } }
        }
      },
      {
        id: 'cy-x14-c',
        label: '協助審計避免未來漏洞',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '你揪出兩處致命安全破綻，團隊直接送上雙倍酬勞與謝意。', resourceDelta: { CASH: 60, REP: 14 } },
          FAIL: { text: '審計耗去整週心神，團隊卻沒能即時修正。', resourceDelta: { SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'cy-x15',
    scenarioId: 'cyber-2099',
    title: '舊城女孩・求借解除債鎖',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮', '福德宮'],
    once: true,
    body: '一名剛滿二十歲的少女滿頭冷汗逃進你的鋪子，她誤簽巨企實習賣身契被鎖了腦機信用額度，今晚若還不出二十點解鎖費就會失去一切資格。',
    choices: [
      {
        id: 'cy-x15-a',
        label: '慷慨墊款替她解除死鎖',
        styleTag: '穩健',
        choiceKind: 'DELAYED_DEBT',
        costDelta: { CASH: -25 },
        scheduleDelayedEvent: { delayYears: 2, eventId: 'cy-delay-06', warningText: '2 年後救過的人可能送來密鑰回報' },
        outcomes: {
          SUCCESS: { text: '債鎖解除那刻少女激動鞠躬，發誓有朝一日必定湧泉相報。', resourceDelta: { REP: 10, SAN: 10 } },
          FAIL: { text: '行善心安。', resourceDelta: { SAN: 6 } }
        }
      },
      {
        id: 'cy-x15-b',
        label: '幫她找出合約陷阱免違約',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '憑你的精準法務嗅覺成功撤銷惡質合約，少女感激涕零！', resourceDelta: { REP: 14, SAN: 8, CASH: 20 } },
          FAIL: { text: '巨企法務趾高氣昂拒不理會，最終白忙一場。', resourceDelta: { SAN: -6 } }
        }
      },
      {
        id: 'cy-x15-c',
        label: '指引她找正規勞工局申訴',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '雖然幫不了燃眉之急，但至少給了她一條安全可行的方向。', resourceDelta: { SAN: 6, REP: 4 } },
          FAIL: { text: '提供建議。', resourceDelta: { SAN: 2 } }
        }
      }
    ]
  }
];
