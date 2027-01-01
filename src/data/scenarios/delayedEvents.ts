import type { EventCard } from '../../types/game';

/** 專屬延遲因果事件池（18 張：每副本 4 張債務清算＋2 張長線收成），不進入一般隨機池。 */
export const DELAYED_OUTCOME_EVENTS: EventCard[] = [
  // ───────── 台北 2027（6 張）─────────
  {
    id: 'tw-delay-01',
    scenarioId: 'taipei-2027',
    title: '宿命迴響・信用擴張帳單',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前那筆看似輕鬆的週轉金與分期條款，如今在升息循環下連本帶利寄到信箱。銀行專員態度客氣卻強硬，這筆當年種下的因果債，今天得徹底算清。',
    choices: [
      {
        id: 'tw-delay-01-a',
        label: '一次清償免生後患',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -55 },
        outcomes: {
          SUCCESS: { text: '你咬牙結清所有餘額與違約息，心頭一塊大石終於落地。', resourceDelta: { SAN: 8, REP: 6 } },
          FAIL: { text: '帳戶瞬間瘦身，但信用記錄得以保全。', resourceDelta: { SAN: -4 } }
        }
      },
      {
        id: 'tw-delay-01-b',
        label: '重新協商拉長展期',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你拿出完整收入證明壓低利率，成功化整為零化解現金壓力。', resourceDelta: { CASH: -20, REP: 4 } },
          FAIL: { text: '展期條件嚴苛，還被多收一筆手續費與滯納金。', resourceDelta: { CASH: -75, SAN: -8 } }
        }
      },
      {
        id: 'tw-delay-01-c',
        label: '託老同學銀行疏通',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '同學替你核准專案優惠息，還多爭取了半年緩衝期。', resourceDelta: { CASH: -15, REP: -4 } },
          FAIL: { text: '同學幫不上忙，反讓你的財務狀況在同窗圈傳開。', resourceDelta: { CASH: -60, REP: -8 } }
        }
      }
    ]
  },
  {
    id: 'tw-delay-02',
    scenarioId: 'taipei-2027',
    title: '宿命迴響・違約條款追償',
    category: 'CAREER',
    palaceAffinity: ['官祿宮'],
    isDelayedOutcome: true,
    once: true,
    body: '當年為了快錢簽下的競業與保密附約，在你準備大步往前的節骨眼突然發難。前東家法務發來存證信函，要求賠償並立即交代往來客戶清單。',
    choices: [
      {
        id: 'tw-delay-02-a',
        label: '聘請專科律師正面答辯',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '律師抓住條款過度限制的致命漏洞，法院駁回請求並還你清白。', resourceDelta: { REP: 14, SAN: 8 }, statDelta: { DEC: 2 } },
          SUCCESS: { text: '雙方達成和解，僅以小額顧問費了結舊案。', resourceDelta: { CASH: -25, REP: 6 } },
          FAIL: { text: '攻防失利被迫賠償，近半年獎金瞬間蒸發。', resourceDelta: { CASH: -75, SAN: -10 } }
        }
      },
      {
        id: 'tw-delay-02-b',
        label: '花錢和解買斷紀錄',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -50 },
        outcomes: {
          SUCCESS: { text: '一紙保密和解書替你關上舊門，從此再無官司糾纏。', resourceDelta: { SAN: 6, REP: 4 } },
          FAIL: { text: '荷包失血，幸好未影響現職。', resourceDelta: { SAN: -2 } }
        }
      },
      {
        id: 'tw-delay-02-c',
        label: '發長文搶占輿論制高點',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 70,
        outcomes: {
          SUCCESS: { text: '社群力挺引發大公司公關壓力，對方火速撤回信函。', resourceDelta: { REP: 16, SAN: 6 } },
          FAIL: { text: '風向反轉被批不守契約精神，口碑與心境雙傷。', resourceDelta: { REP: -12, SAN: -12 } }
        }
      }
    ]
  },
  {
    id: 'tw-delay-03',
    scenarioId: 'taipei-2027',
    title: '宿命迴響・技術債全面爆發',
    category: 'CAREER',
    palaceAffinity: ['官祿宮', '疾厄宮'],
    isDelayedOutcome: true,
    once: true,
    body: '當年趕工跳過的測試與硬寫架構，經過兩年資料暴增終於崩盤。尖峰時段訂單全數卡死，整個技術群組亮滿紅燈，所有人都看向當初拍板的你。',
    choices: [
      {
        id: 'tw-delay-03-a',
        label: '熬夜親手重構核心',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 65,
        outcomes: {
          SUCCESS: { text: '你扛住高壓完成止血與重構，效能還比舊版快兩倍。', resourceDelta: { REP: 12, HP: -10 } },
          FAIL: { text: '補東牆漏西牆，連續加班讓你差點掛急診。', resourceDelta: { HP: -16, SAN: -10, REP: -6 } }
        }
      },
      {
        id: 'tw-delay-03-b',
        label: '外包救火隊連夜搶修',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '外部資深團隊在清晨前徹底除雷，身體與位置一併保住。', resourceDelta: { REP: 4, HP: 2 } },
          FAIL: { text: '雖然破財，總算結束惡夢。', resourceDelta: { SAN: -4 } }
        }
      },
      {
        id: 'tw-delay-03-c',
        label: '設法將問題拆期排解',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '你推出分階段降級計畫，贏得團隊信任並化解危機。', resourceDelta: { REP: 8, SAN: 4 } },
          FAIL: { text: '業務端不買單，會議上遭輪番質疑。', resourceDelta: { REP: -8, SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'tw-delay-04',
    scenarioId: 'taipei-2027',
    title: '宿命迴響・人情欠款催討',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前那筆答應過卻沒即時了結的人情債，今天以更尷尬的形式上門了。昔日幫過你的前輩正遭遇難關，點名要你兌現承諾、出面背書扛一攤爛帳。',
    choices: [
      {
        id: 'tw-delay-04-a',
        label: '慷慨回報一筆救急款',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -40 },
        outcomes: {
          SUCCESS: { text: '前輩紅了眼眶道謝，從此圈內都讚你重情重義。', resourceDelta: { REP: 14, SAN: 6 } },
          FAIL: { text: '銀彈略減，至少兩不相欠。', resourceDelta: { SAN: 2 } }
        }
      },
      {
        id: 'tw-delay-04-b',
        label: '婉拒擔保改介紹資源',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你精準牽線給更合適的投資方，既保住自己又解了對方急難。', resourceDelta: { REP: 10, CASH: 15 } },
          FAIL: { text: '前輩覺得你敷衍推託，兩人關係瞬間降到冰點。', resourceDelta: { REP: -12, SAN: -6 } }
        }
      },
      {
        id: 'tw-delay-04-c',
        label: '硬著頭皮切斷往來',
        styleTag: '硬剛',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -12 },
        outcomes: {
          SUCCESS: { text: '你保住了所有現金與安全邊界，代價是背後多了不少議論。', resourceDelta: { CASH: 10, SAN: -4 } },
          FAIL: { text: '人情徹底決裂。', resourceDelta: { SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'tw-delay-05',
    scenarioId: 'taipei-2027',
    title: '宿命迴響・種子輪意外收割',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮', '遷移宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前你隨手種下的長線佈局終於開花結果！當初默默押注的開源案與小團隊被大廠看中收購，一封久違的股權回購通知靜靜躺在你的收件匣裡。',
    choices: [
      {
        id: 'tw-delay-05-a',
        label: '落袋為安兌現大部分',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你穩穩領走一大筆現金紅利，當年耐心終獲厚報。', resourceDelta: { CASH: 95, SAN: 10, REP: 8 } },
          FAIL: { text: '報酬比預期少一截，仍是意外之喜。', resourceDelta: { CASH: 45 } }
        }
      },
      {
        id: 'tw-delay-05-b',
        label: '轉抱母公司股票續賭',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '母公司連飆數月，當年那筆小投資翻出驚人倍數！', resourceDelta: { CASH: 160, REP: 14 }, statDelta: { FIN: 2 } },
          SUCCESS: { text: '股價穩步上揚，你的收益再往上墊了一大截。', resourceDelta: { CASH: 120, REP: 8 } },
          FAIL: { text: '併購後整合失利，紙上富貴縮水大半。', resourceDelta: { CASH: 35, SAN: -6 } }
        }
      },
      {
        id: 'tw-delay-05-c',
        label: '提撥一半成立合作基金',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你分享果實提攜後輩，業界聲望瞬間暴漲。', resourceDelta: { CASH: 60, REP: 20, SAN: 8 } },
          FAIL: { text: '合作推進緩慢，名聲依舊不錯。', resourceDelta: { CASH: 30, REP: 8 } }
        }
      }
    ]
  },
  {
    id: 'tw-delay-06',
    scenarioId: 'taipei-2027',
    title: '宿命迴響・舊日善緣回報',
    category: 'RELATIONSHIP',
    palaceAffinity: ['福德宮', '僕役宮'],
    isDelayedOutcome: true,
    once: true,
    body: '曾被你默默提攜的年輕工程師如今已掌管海外重點專案，他專程飛回台北設宴致謝，並帶來一份不對外公開的高含金量合作邀約。',
    choices: [
      {
        id: 'tw-delay-06-a',
        label: '欣然入夥分潤顧問費',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '這份善緣替你開啟穩健長久的海外收入來源。', resourceDelta: { CASH: 70, REP: 12, SAN: 8 } },
          FAIL: { text: '合作進度稍慢，仍賺到不少安心感。', resourceDelta: { CASH: 35 } }
        }
      },
      {
        id: 'tw-delay-06-b',
        label: '主動提案擴大合作盤',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 58,
        outcomes: {
          SUCCESS: { text: '你的企劃直擊核心痛點，兩人聯手吃下整區訂單。', resourceDelta: { CASH: 105, REP: 16 }, statDelta: { SOC: 2 } },
          FAIL: { text: '規模拉太快略有磨合，收穫仍算豐厚。', resourceDelta: { CASH: 50, REP: 6 } }
        }
      },
      {
        id: 'tw-delay-06-c',
        label: '只收謝禮順便休養調息',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你婉拒重擔改領心意紅包與長假邀請，身心徹底充電。', resourceDelta: { CASH: 35, HP: 14, SAN: 14 } },
          FAIL: { text: '輕鬆吃了一頓好飯。', resourceDelta: { HP: 8, SAN: 8 } }
        }
      }
    ]
  },

  // ───────── 大明商海（6 張）─────────
  {
    id: 'mm-delay-01',
    scenarioId: 'ming-merchant',
    title: '宿命迴響・舊債連本催收',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前那筆急週轉的票據到期，徽州大掌櫃帶着紅印借契登門催收，利息滾得比當初盤算高出三成。若今日不理，明日碼頭上便沒人再認沈記銀票。',
    choices: [
      {
        id: 'mm-delay-01-a',
        label: '開庫付清保住字號',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -55 },
        outcomes: {
          SUCCESS: { text: '你當場點足現銀還清舊契，徽商佩服你的豪氣並拱手離去。', resourceDelta: { REP: 10, SAN: 6 } },
          FAIL: { text: '庫銀大減，字號猶存。', resourceDelta: { SAN: -4 } }
        }
      },
      {
        id: 'mm-delay-01-b',
        label: '以貨物折抵重議息率',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你以緊俏蘇州絲綢作價折抵，硬生生砍掉半數利息。', resourceDelta: { CASH: -20, REP: 6 } },
          FAIL: { text: '對方嫌貨色不合，壓價甚狠，反虧了一大筆銀子。', resourceDelta: { CASH: -75, SAN: -8 } }
        }
      },
      {
        id: 'mm-delay-01-c',
        label: '請行首作保寬限半年',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '行首一句話壓下催逼，順利替你騰出周轉空間。', resourceDelta: { CASH: -15, REP: -5 } },
          FAIL: { text: '行首不願趟渾水，流言反而飛滿江南茶樓。', resourceDelta: { CASH: -60, REP: -10 } }
        }
      }
    ]
  },
  {
    id: 'mm-delay-02',
    scenarioId: 'ming-merchant',
    title: '宿命迴響・官衙翻舊帳冊',
    category: 'CAREER',
    palaceAffinity: ['官祿宮'],
    isDelayedOutcome: true,
    once: true,
    body: '當年走私漏報或通融關稅留下的一筆暗帳，竟在巡鹽御史新上任時被掀了出來。衙役捧著抄本停在沈記門前，這筆舊帳今天躲不過去。',
    choices: [
      {
        id: 'mm-delay-02-a',
        label: '補稅罰銀平息風波',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -50 },
        outcomes: {
          SUCCESS: { text: '補齊稅款後御史未再深究，沈記順利度過風浪。', resourceDelta: { SAN: 6, REP: 4 } },
          FAIL: { text: '雖失銀兩，幸免牢獄。', resourceDelta: { SAN: -4 } }
        }
      },
      {
        id: 'mm-delay-02-b',
        label: '呈上對帳反揭前任',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '你證據確鑿揭發前任書吏敲詐，御史當堂免你罰銀並嘉許沈記。', resourceDelta: { REP: 16, SAN: 8 }, statDelta: { DEC: 2 } },
          SUCCESS: { text: '官府減半罰銀，暗帳風波就此揭過。', resourceDelta: { CASH: -25, REP: 6 } },
          FAIL: { text: '反咬不成反被加重罰款，臉面掃地。', resourceDelta: { CASH: -80, REP: -10, SAN: -8 } }
        }
      },
      {
        id: 'mm-delay-02-c',
        label: '設宴疏通幕僚壓案',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '幾席美酒換來公文「查無實據」，沈記全身而退。', resourceDelta: { CASH: -25, REP: 4 } },
          FAIL: { text: '幕僚收禮卻辦砸差事，罰銀照樣沒少。', resourceDelta: { CASH: -70, SAN: -10 } }
        }
      }
    ]
  },
  {
    id: 'mm-delay-03',
    scenarioId: 'ming-merchant',
    title: '宿命迴響・沉貨賠款上門',
    category: 'WEALTH',
    palaceAffinity: ['遷移宮', '財帛宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前冒風強行發出的商船殘貨糾紛未了，合夥客商集體聯名來討當初許下的保價賠償，賬房算盤打得飛響，額頭冷汗直冒。',
    choices: [
      {
        id: 'mm-delay-03-a',
        label: '認賠履約立穩商譽',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '眾商見你一諾千金，日後更願將大單交予沈記。', resourceDelta: { REP: 12, SAN: 4 } },
          FAIL: { text: '雖損銀錢，信用未失。', resourceDelta: { REP: 4 } }
        }
      },
      {
        id: 'mm-delay-03-b',
        label: '據海圖爭論天災分攤',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '眾商認可當年確遇暗流奇災，願各擔一半虧損。', resourceDelta: { CASH: -20, REP: 4 } },
          FAIL: { text: '客商不服，反倒聯合壓低來年進貨價格。', resourceDelta: { CASH: -65, REP: -8 } }
        }
      },
      {
        id: 'mm-delay-03-c',
        label: '押下船票以新利償舊債',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 68,
        outcomes: {
          SUCCESS: { text: '新一趟運程大賺，正好連舊債一併沖銷還有餘利。', resourceDelta: { CASH: 40, REP: 8 } },
          FAIL: { text: '新航線再遇逆風，賠款疊加血本大傷。', resourceDelta: { CASH: -85, SAN: -10 } }
        }
      }
    ]
  },
  {
    id: 'mm-delay-04',
    scenarioId: 'ming-merchant',
    title: '宿命迴響・宗親索要舊諾',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮', '兄弟宮'],
    isDelayedOutcome: true,
    once: true,
    body: '昔日借用宗族銀兩救急時許下「他日發達必為族中修祠分利」，如今族老帶著賬本與家法上門催辦，滿院親戚都等著你表態。',
    choices: [
      {
        id: 'mm-delay-04-a',
        label: '撥銀修祠完滿舊諾',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -40 },
        outcomes: {
          SUCCESS: { text: '祠堂重光、族譽大振，鄉里無不稱頌沈家仁義。', resourceDelta: { REP: 14, SAN: 8 } },
          FAIL: { text: '銀兩流出，換得耳根清淨。', resourceDelta: { REP: 4 } }
        }
      },
      {
        id: 'mm-delay-04-b',
        label: '改立義學分期提撥',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '族老讚你目光長遠，准以義學分年支應並減輕當下壓力。', resourceDelta: { CASH: -15, REP: 12 } },
          FAIL: { text: '長輩嫌你花樣多，當場拍桌訓話。', resourceDelta: { REP: -10, SAN: -8 } }
        }
      },
      {
        id: 'mm-delay-04-c',
        label: '拂袖拒付護住庫銀',
        styleTag: '硬剛',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -12 },
        outcomes: {
          SUCCESS: { text: '沈記銀兩毫髮無傷，代價是家門再無人情可講。', resourceDelta: { CASH: 10, SAN: -4 } },
          FAIL: { text: '族中從此與你形同陌路。', resourceDelta: { SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-delay-05',
    scenarioId: 'ming-merchant',
    title: '宿命迴響・海外絲貨豐收',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮', '遷移宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前你暗中囤下的生絲與瓷器搭上南洋商隊，竟碰上罕見高價行情。白花花的番銀裝了三大箱送入後院，這正是長線眼光換來的甘美果實。',
    choices: [
      {
        id: 'mm-delay-05-a',
        label: '悉數兌現收入金庫',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '三大箱番銀穩穩入庫，帳房老先生笑得合不攏嘴。', resourceDelta: { CASH: 95, SAN: 10, REP: 8 } },
          FAIL: { text: '雖折少許火耗，仍是厚利。', resourceDelta: { CASH: 50 } }
        }
      },
      {
        id: 'mm-delay-05-b',
        label: '轉購香料再賺回程',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '番邦香料運回京師瞬間搶空，這趟利潤直接翻上數倍！', resourceDelta: { CASH: 155, REP: 14 }, statDelta: { FIN: 2 } },
          SUCCESS: { text: '香料價漲，沈記賺得盆滿缽滿。', resourceDelta: { CASH: 115, REP: 8 } },
          FAIL: { text: '半路遇潮損耗，只剩微薄利頭。', resourceDelta: { CASH: 30, SAN: -6 } }
        }
      },
      {
        id: 'mm-delay-05-c',
        label: '分紅夥計凝聚人心',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '全號上下歡聲雷動，沈記忠心與聲望雙雙飆升。', resourceDelta: { CASH: 60, REP: 20, SAN: 8 } },
          FAIL: { text: '人心穩定。', resourceDelta: { CASH: 30, REP: 10 } }
        }
      }
    ]
  },
  {
    id: 'mm-delay-06',
    scenarioId: 'ming-merchant',
    title: '宿命迴響・故人舉薦御商',
    category: 'RELATIONSHIP',
    palaceAffinity: ['官祿宮', '福德宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前你救濟過的一位落第書生，如今竟已高中進士並任職戶部。他感念當年雪中送炭，專函舉薦沈記承辦京城一筆官需採購。',
    choices: [
      {
        id: 'mm-delay-06-a',
        label: '穩接正單賺足名利',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '官需採購銀兩穩妥、招牌大亮，江南無人不知沈記。', resourceDelta: { CASH: 75, REP: 14, SAN: 8 } },
          FAIL: { text: '利潤尚可，聲勢大漲。', resourceDelta: { CASH: 40, REP: 8 } }
        }
      },
      {
        id: 'mm-delay-06-b',
        label: '聯手同行擴大承攬',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 58,
        outcomes: {
          SUCCESS: { text: '你居中協調數大商號，既賺利潤又收服整個行會人心。', resourceDelta: { CASH: 105, REP: 18 }, statDelta: { SOC: 2 } },
          FAIL: { text: '同行略有摩擦，最終仍順利交差。', resourceDelta: { CASH: 45, REP: 6 } }
        }
      },
      {
        id: 'mm-delay-06-c',
        label: '謝絕繁務改求休養',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '故人敬你淡泊，厚贈靈藥禮金助你調養氣血。', resourceDelta: { CASH: 35, HP: 14, SAN: 14 } },
          FAIL: { text: '收下心意調養數日。', resourceDelta: { HP: 8, SAN: 8 } }
        }
      }
    ]
  },

  // ───────── 霓虹九龍 2099（6 張）─────────
  {
    id: 'cy-delay-01',
    scenarioId: 'cyber-2099',
    title: '宿命迴響・黑市貸款自動扣帳',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前在暗網簽下的算力貸款合約自動觸發清算，利息如滾雪球般疊加。你的義眼視野不斷閃爍催繳警告，若不處理，明早信用評等將直接清零。',
    choices: [
      {
        id: 'cy-delay-01-a',
        label: '一次匯款終止智能合約',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -55 },
        outcomes: {
          SUCCESS: { text: '合約代碼自動銷毀，警示紅框瞬間清空，終於喘了口氣。', resourceDelta: { SAN: 8, REP: 6 } },
          FAIL: { text: '戶頭縮水，帳戶安全守住。', resourceDelta: { SAN: -4 } }
        }
      },
      {
        id: 'cy-delay-01-b',
        label: '審計漏洞重談攤還率',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你找出重算手續費的演算法漏洞，強勢砍掉半數利息。', resourceDelta: { CASH: -20, REP: 4 } },
          FAIL: { text: '談判觸發罰金條款，帳戶反而被多劃走一截。', resourceDelta: { CASH: -75, SAN: -8 } }
        }
      },
      {
        id: 'cy-delay-01-c',
        label: '找地下保人壓下違約',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '中間人賣你薄面，把合約凍結展延一年。', resourceDelta: { CASH: -15, REP: -5 } },
          FAIL: { text: '中間人袖手旁觀，你被黑市列入風險名單。', resourceDelta: { CASH: -60, REP: -10 } }
        }
      }
    ]
  },
  {
    id: 'cy-delay-02',
    scenarioId: 'cyber-2099',
    title: '宿命迴響・義體固件後門啟動',
    category: 'HEALTH',
    palaceAffinity: ['疾厄宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前貪快裝下的廉價改裝晶片，今日突然觸發遠端後門鎖死。視野雪花雜訊狂跳，腦後接口持續升溫，你必須立刻處置這筆身體債務。',
    choices: [
      {
        id: 'cy-delay-02-a',
        label: '進正規診所全面汰換',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '醫師拔除後門並換裝乾淨模組，身體總算恢復清明。', resourceDelta: { HP: 8, SAN: 6 } },
          FAIL: { text: '支出不菲，至少不再受控。', resourceDelta: { HP: 2 } }
        }
      },
      {
        id: 'cy-delay-02-b',
        label: '親寫指令硬刷隔離層',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '你不僅刷掉後門還反奪遠端控制金鑰，硬體性能反向升級！', resourceDelta: { CASH: 40, HP: 4, REP: 10 }, statDelta: { WIL: 2 } },
          SUCCESS: { text: '成功封死惡意通道，保住晶片也保住腦神經。', resourceDelta: { HP: -4, REP: 6 } },
          FAIL: { text: '刷機失敗燒毀半個視網膜模組，痛得冷汗直流。', resourceDelta: { HP: -15, SAN: -10, CASH: -30 } }
        }
      },
      {
        id: 'cy-delay-02-c',
        label: '找黑市駭客拆解贖回',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '駭客用舊指令繞過後門，只收一點手工費便徹底除患。', resourceDelta: { CASH: -20, SAN: 4 } },
          FAIL: { text: '駭客順手拷貝了你的私密快取，後患無窮。', resourceDelta: { CASH: -50, SAN: -10, REP: -6 } }
        }
      }
    ]
  },
  {
    id: 'cy-delay-03',
    scenarioId: 'cyber-2099',
    title: '宿命迴響・洩露數據反撲',
    category: 'CAREER',
    palaceAffinity: ['官祿宮'],
    isDelayedOutcome: true,
    once: true,
    body: '當年私賣情報或略過脫敏的資料包在地下論壇外流，數名舊客戶順著指紋找上門來，揚言向執法隊舉報並毀掉你在九龍的招牌。',
    choices: [
      {
        id: 'cy-delay-03-a',
        label: '買斷刪檔並賠付封口',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -50 },
        outcomes: {
          SUCCESS: { text: '暗網節點全數清空，舊客戶接受補償不再追究。', resourceDelta: { SAN: 6, REP: 4 } },
          FAIL: { text: '花錢平事，暗暗警醒。', resourceDelta: { SAN: -4 } }
        }
      },
      {
        id: 'cy-delay-03-b',
        label: '反追蹤揪出真正內鬼',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 66,
        outcomes: {
          SUCCESS: { text: '你甩出追蹤日誌證明外流源頭另有他人，順利反殺洗白。', resourceDelta: { REP: 14, SAN: 6 } },
          FAIL: { text: '追丟線索反被認定狡辯，客戶集體退單。', resourceDelta: { CASH: -65, REP: -12 } }
        }
      },
      {
        id: 'cy-delay-03-c',
        label: '公開認錯主動升級加密',
        styleTag: '硬剛',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -12 },
        outcomes: {
          SUCCESS: { text: '雖然口碑暫時滑落，但透明度穩住了鐵粉客戶。', resourceDelta: { SAN: 6 } },
          FAIL: { text: '聲譽受創。', resourceDelta: { SAN: -4 } }
        }
      }
    ]
  },
  {
    id: 'cy-delay-04',
    scenarioId: 'cyber-2099',
    title: '宿命迴響・黑蓮會催繳保護費',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前在碼頭暗巷答應黑蓮會的抽成約定，今天堂主親率四名義體打手坐在你的茶桌對面，笑吟吟敲著桌面要你把這筆舊帳連本帶利補齊。',
    choices: [
      {
        id: 'cy-delay-04-a',
        label: '依約奉上信用點買平安',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '堂主爽快收下並拍拍你肩膀，說這街區今後仍罩著你。', resourceDelta: { REP: 8, SAN: 4 } },
          FAIL: { text: '失了點錢，保住安寧。', resourceDelta: { SAN: -2 } }
        }
      },
      {
        id: 'cy-delay-04-b',
        label: '改獻一場關鍵流年卦象',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '你精準算出他下月危機，堂主驚服之餘竟免了大半舊債。', resourceDelta: { CASH: -10, REP: 12 } },
          FAIL: { text: '堂主只當你裝神弄鬼，拍桌把保護費又加兩成。', resourceDelta: { CASH: -70, SAN: -10 } }
        }
      },
      {
        id: 'cy-delay-04-c',
        label: '硬頂到底啟動防禦網',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 70,
        outcomes: {
          SUCCESS: { text: '高壓電弧震退打手，堂主忌憚你的底牌暫且撤離。', resourceDelta: { REP: 12, HP: -6 } },
          FAIL: { text: '防禦網遭破，你掛彩破財狼狽收場。', resourceDelta: { CASH: -55, HP: -14, SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'cy-delay-05',
    scenarioId: 'cyber-2099',
    title: '宿命迴響・匿名算力分潤爆發',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮', '遷移宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前你悄然部署在邊緣節點的預測模型成為地下交易圈爆款，加密錢包今早突然跳出一長串分潤轉帳——當年埋下的種子終於結出黃金果實。',
    choices: [
      {
        id: 'cy-delay-05-a',
        label: '即時兌現轉入冷錢包',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '厚實信用點穩穩鎖入離線錢包，你總算能睡場安穩覺。', resourceDelta: { CASH: 95, SAN: 10, REP: 8 } },
          FAIL: { text: '手續費吃掉一截，收穫依舊甜美。', resourceDelta: { CASH: 50 } }
        }
      },
      {
        id: 'cy-delay-05-b',
        label: '追加升級衝刺市場獨占',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '新版本瞬間壟斷九龍預測盤口，收益翻上數倍！', resourceDelta: { CASH: 160, REP: 14 }, statDelta: { FIN: 2 } },
          SUCCESS: { text: '訂閱暴衝，你的暗網資產節節攀升。', resourceDelta: { CASH: 120, REP: 8 } },
          FAIL: { text: '升級撞上同業仿冒，獲利大幅縮水。', resourceDelta: { CASH: 35, SAN: -6 } }
        }
      },
      {
        id: 'cy-delay-05-c',
        label: '開放核心回饋開源社群',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '九龍所有駭客奉你為祖師爺，聲望飆升至全新高度。', resourceDelta: { CASH: 60, REP: 20, SAN: 8 } },
          FAIL: { text: '社區熱情高漲，現金小賺。', resourceDelta: { CASH: 30, REP: 10 } }
        }
      }
    ]
  },
  {
    id: 'cy-delay-06',
    scenarioId: 'cyber-2099',
    title: '宿命迴響・救過的人送來密鑰',
    category: 'RELATIONSHIP',
    palaceAffinity: ['福德宮', '僕役宮'],
    isDelayedOutcome: true,
    once: true,
    body: '兩年前你免費幫一位貧民窟少女解除腦機債務鎖，如今她已成為巨企內部的核心維護員，深夜悄悄傳來一枚高權限通行密鑰與豐厚謝禮。',
    choices: [
      {
        id: 'cy-delay-06-a',
        label: '收下謝禮兌換硬通貨',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '當年一念善意化為實打實的回報，內心格外踏實。', resourceDelta: { CASH: 75, REP: 12, SAN: 8 } },
          FAIL: { text: '小有進帳。', resourceDelta: { CASH: 40 } }
        }
      },
      {
        id: 'cy-delay-06-b',
        label: '運用密鑰接下高階顧問單',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 58,
        outcomes: {
          SUCCESS: { text: '你憑內部權限精準解決高管痛點，賺翻了顧問費與信任。', resourceDelta: { CASH: 105, REP: 16 }, statDelta: { SOC: 2 } },
          FAIL: { text: '審核稍嚴未能盡興，仍賺得不錯口碑。', resourceDelta: { CASH: 50, REP: 6 } }
        }
      },
      {
        id: 'cy-delay-06-c',
        label: '託她替自己徹底淨化神經',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '巨企頂規療程讓你身心煥然一新，所有暗傷一掃而空。', resourceDelta: { CASH: 35, HP: 14, SAN: 14 } },
          FAIL: { text: '狀態明顯好轉。', resourceDelta: { HP: 8, SAN: 8 } }
        }
      }
    ]
  }
];
