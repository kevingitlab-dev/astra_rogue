import type { EndingDefinition } from '../types/game';

/** 完整 16 種分級結局（依 priority 由高至低匹配，SPEC 第六章第 2 節）。 */
export const ENDINGS: EndingDefinition[] = [
  {
    id: 'early-hp',
    rank: 'C',
    priority: 100,
    title: '過勞 VIP 病房常客',
    subtitle: 'HP 歸零・強制結算',
    narrative: '十年後回頭看，最準時趕到的不是升遷通知，而是心臟科的回診簡訊。你把身體押進每一個 deadline，市場從不為任何人保留席位——除了醫院，它隨時歡迎你回來。',
    snarkyQuote: '年薪再高，點滴也只能打生理食鹽水。',
    condition: { earlyTrigger: 'HP_ZERO' }
  },
  {
    id: 'early-bankrupt',
    rank: 'C',
    priority: 99,
    title: '信用破產・刪檔重練',
    subtitle: 'CASH 連續兩年低於 -100',
    narrative: '槓桿開得比夢想還大，夢想先斷氣了。存款見底、信用破產的那一刻，你才明白複利不只會滾雪球，也會滾債務。倉庫裡的貨賣不掉，銀行的電話倒是特別勤快。',
    snarkyQuote: '槓桿開得比夢想還大，建議下局先存備用金。',
    condition: { earlyTrigger: 'BANKRUPT' }
  },
  {
    id: 'hidden-hualien',
    rank: 'HIDDEN',
    priority: 98,
    title: '看破紅塵・花蓮開咖啡廳',
    subtitle: 'SAN 歸零且 CASH ≥ 150',
    narrative: '你在深夜的計程車上突然笑了出來——原來這十年所有的 KPI，都不如一杯手沖配太平洋的日出。把資產結清、車票買好，隔天就出現在花蓮，開了一間只營業到下午三點的咖啡廳。',
    snarkyQuote: '心態崩得很有底氣，至少海景第一排買得起。',
    condition: { earlyTrigger: 'SAN_ZERO', minCash: 150 }
  },
  {
    id: 'early-burnout',
    rank: 'C',
    priority: 97,
    title: '社畜燃盡・原地躺平',
    subtitle: 'SAN 歸零・心智防護機制啟動',
    narrative: '鬧鐘響了，你卻再也起不來。不是懶，是提線被剪斷了。公司群組的訊息還在跳，你把手機調成靜音，在床上躺成一灘人形麻糬——這是身體最誠實的否決權。',
    snarkyQuote: '這不是擺爛，是系統強制啟動防燒毀保護。',
    condition: { earlyTrigger: 'SAN_ZERO' }
  },
  {
    id: 'hidden-grandmaster',
    rank: 'HIDDEN',
    priority: 90,
    title: '命理大宗師',
    subtitle: '5 件以上遺物且化忌覺醒',
    narrative: '你不再是命盤的乘客，而是命盤的作者。看穿流年四化的人，最後都成了別人的大師——你開宗立派，門下弟子排到了轉角。江湖傳言：你批的盤，連天都得讓三分。',
    snarkyQuote: '別人在演劇本，你直接把劇本改寫了。',
    condition: { minRelics: 5, requireKarmaAwakened: true }
  },
  {
    id: 'sss-capitalist',
    rank: 'SSS',
    priority: 85,
    title: '破局資本家',
    subtitle: '化忌覺醒且財富／聲望雙達標',
    narrative: '流年化忌落在你頭上的那一年，別人恐慌拋售，你默默加槓桿抄底。十年後，你的辦公室在 101 頂樓，窗外的燈火是台北為你亮的。商業模式是你發明的，四化只是你的入場券。',
    snarkyQuote: '流年化忌對你來說，只是逢低加碼的進場訊號。',
    condition: { minCash: 800, minRep: 70, requireKarmaAwakened: true }
  },
  {
    id: 'sss-wavemaker',
    rank: 'SSS',
    priority: 84,
    title: '時代造浪者',
    subtitle: '聲望 85 且財富 450',
    narrative: '你的名字從科技圈走進大眾媒體，又從大眾媒體走進教科書的個案研究。新創一個接一個被你點燃，產業浪向被你扭轉半個身位——你不是在追趕時代，你就是時代。',
    snarkyQuote: '你的履歷已經不需要 PDF，業界自己會傳頌。',
    condition: { minRep: 85, minCash: 450 }
  },
  {
    id: 'sss-balanced',
    rank: 'SSS',
    priority: 83,
    title: '人間清醒大贏家',
    subtitle: '財富／血量／心智／聲望四件套全滿',
    narrative: '你同時擁有存款、時間、頭髮和體檢報告上的綠燈。同桌的同學還在談論誰的股票套牢了，你已經排好明年的旅行計畫——這種贏法最不講道理，因為你樣樣都要，而且真的樣樣都拿到了。',
    snarkyQuote: '有錢有閒有頭髮，你是所有同齡人的公敵。',
    condition: { minCash: 550, minHp: 75, minSan: 75, minRep: 55 }
  },
  {
    id: 's-exec',
    rank: 'S',
    priority: 75,
    title: '外商高管天花板',
    subtitle: '聲望 70 且財富 400',
    narrative: '年會上你用流利的英文簡報，順便糾正了 CFO 一個小數點。recruiter 的私訊從來沒斷過，你只回了四個字：「時候未到。」——當然，package 談完了才有資格說這句話。',
    snarkyQuote: '英文簡報信手拈來，唯一困擾是跨時區會議。',
    condition: { minRep: 70, minCash: 400 }
  },
  {
    id: 's-indie',
    rank: 'S',
    priority: 74,
    title: '獨立開發自由人',
    subtitle: '財富 450 且 SAN ≥ 65',
    narrative: '你辭掉工卡，推上產品，睡醒看 Stripe 後台數字往上爬。沒有老闆、沒有晨會、沒有「再改一下需求」，只有你、鍵盤和全世界付錢給你的寂靜。',
    snarkyQuote: '沒老闆管的日子真香，睡醒先看收款通知。',
    condition: { minCash: 450, minSan: 65 }
  },
  {
    id: 's-landlord',
    rank: 'S',
    priority: 73,
    title: '隱形包租公',
    subtitle: '財富 600',
    narrative: '你穿夾腳拖去吃滷肉飯，老闆還會關切你最近手頭緊不緊。沒人知道你名下三棟透天的月租入帳，加起來比部長的薪水還多——財富最極致的型態，就是安靜。',
    snarkyQuote: '穿夾腳拖去吃滷肉飯，沒人知道你收租收到手軟。',
    condition: { minCash: 600 }
  },
  {
    id: 'a-defender',
    rank: 'A',
    priority: 65,
    title: '中產防禦大師',
    subtitle: '財富 300／HP 60／SAN 60',
    narrative: '黑天鵝飛過好幾隻，從疫情到裁員潮，你的資產配置表紋絲不動。別人談論暴富時你在談論保險、ETF 和備用金——安穩不是妥協，是一種最難被複製的紀律。',
    snarkyQuote: '黑天鵝飛過好幾隻，你的資產配置紋絲不動。',
    condition: { minCash: 300, minHp: 60, minSan: 60 }
  },
  {
    id: 'a-craftsman',
    rank: 'A',
    priority: 64,
    title: '專業職人長青樹',
    subtitle: '聲望 55 且財富 220',
    narrative: '你不是最會包裝的人，但你是最有人敢把刀交給你的人。二十年來你的招牌只有一個字：穩。客戶會換、老闆會換，但找你的單從沒斷過。',
    snarkyQuote: '不靠畫大餅，全靠硬實力把位置坐得像磐石。',
    condition: { minRep: 55, minCash: 220 }
  },
  {
    id: 'a-slash',
    rank: 'A',
    priority: 63,
    title: '斜槓生存專家',
    subtitle: '3 件以上遺物且財富 200',
    narrative: '主業之外你還有側專案、自媒體、顧問案——每個收入來源都是一顆種子，每顆種子都在不同的氣候裡存活。你證明了「Plan B」可以不只是備案，而是一整片森林。',
    snarkyQuote: '副業比主業精彩，每個危機都被你玩成新賽道。',
    condition: { minRelics: 3, minCash: 200 }
  },
  {
    id: 'b-chill',
    rank: 'B',
    priority: 50,
    title: '準時下班和平主義者',
    subtitle: 'SAN ≥ 55 且 HP ≥ 55',
    narrative: '下午六點零一分，你的電腦已經關機。同事加班的監視器光映在走廊玻璃上，你卻在健身房踩飛輪。十年後他們的肝換來一個職銜，你的膝蓋還能陪你爬山——勝負難說。',
    snarkyQuote: '不捲不內耗，活得比那些拚命三郎還長久。',
    condition: { minSan: 55, minHp: 55 }
  },
  {
    id: 'b-survivor',
    rank: 'B',
    priority: 1,
    title: '大風大浪平安落地',
    subtitle: '保底結局・無門檻',
    narrative: '十年過去，你沒有飛黃騰達，也沒有一敗塗地。戶頭還有錢、身體還能動、家人還在、晚上睡得著——這些在平庸年代被低估的成就，放在動盪年代，已經是頂級奢侈品。',
    snarkyQuote: '十年雲霄飛車坐完了，恭喜你人財尚在！',
    condition: {}
  }
];

export const ENDING_MAP: ReadonlyMap<string, EndingDefinition> = new Map(ENDINGS.map(e => [e.id, e]));
export const getEnding = (id: string): EndingDefinition | undefined => ENDING_MAP.get(id);
