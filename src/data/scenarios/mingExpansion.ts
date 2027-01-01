import type { EventCard } from '../../types/game';

/** 大明商海 v2.0 擴充事件池（24 張：3 條三階段商戰因果鏈＋15 張多元宮位事件），擴充後主池達 50 張。 */
export const MING_EXPANSION_EVENTS: EventCard[] = [
  // ── 因果鏈一：鹽引官商勾結鏈（mm-arc-salt） ──
  {
    id: 'mm-arc-salt-1',
    scenarioId: 'ming-merchant',
    title: '鹽院夜帖・暗盤配額',
    category: 'WEALTH',
    arcId: 'mm-arc-salt',
    stage: 1,
    yearRange: [1, 3],
    palaceAffinity: ['財帛宮', '官祿宮'],
    once: true,
    body: '揚州鹽院書吏趁夜送來一只無款木匣，裡頭藏著兩千張未蓋朱印的鹽引配額。他壓低嗓音道，若沈記肯先墊五百兩疏通費，今秋就能獨吃蘇南三府的官鹽差價，否則配額便轉賣給徽商。',
    choices: [
      {
        id: 'mm-arc-salt-1-a',
        label: '先墊銀兩吃下暗盤配額',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        costDelta: { CASH: -35 },
        scheduleDelayedEvent: { delayYears: 2, eventId: 'mm-delay-02', warningText: '2 年後可能引發官衙翻舊帳冊清算' },
        outcomes: {
          SUCCESS: { text: '暗盤配額悄然入帳，今秋銷路暢旺，只是帳底多了一筆隱患。', resourceDelta: { CASH: 85, REP: 6 }, addFlags: ['mm_salt_deal'] },
          FAIL: { text: '配額卡在關卡遲遲難放。', resourceDelta: { CASH: -20, SAN: -6 } }
        }
      },
      {
        id: 'mm-arc-salt-1-b',
        label: '婉拒暗盤改走平價批發',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -2 },
        outcomes: {
          SUCCESS: { text: '你守住規矩婉拒書吏，雖少賺暴利，卻睡得安穩踏實。', resourceDelta: { CASH: 30, SAN: 8 }, addFlags: ['mm_salt_clean'] },
          FAIL: { text: '小有進帳。', resourceDelta: { CASH: 15 } }
        }
      },
      {
        id: 'mm-arc-salt-1-c',
        label: '設局套取書吏簽押底稿',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '你假意應承套出完整往來底稿，掌握今後談判的絕佳籌碼。', resourceDelta: { CASH: 45, REP: 12 }, statDelta: { DEC: 2 }, addFlags: ['mm_salt_proof', 'mm_salt_clean'] },
          SUCCESS: { text: '你悄然抄下配額去向，心裡已有了應變之策。', resourceDelta: { REP: 8, SAN: 4 }, addFlags: ['mm_salt_proof'] },
          FAIL: { text: '書吏起疑收回木匣，還反咬沈記意圖窺探衙門機密。', resourceDelta: { REP: -8, SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'mm-arc-salt-2',
    scenarioId: 'ming-merchant',
    title: '巡鹽突檢・兩淮風緊',
    category: 'CAREER',
    arcId: 'mm-arc-salt',
    stage: 2,
    yearRange: [3, 6],
    palaceAffinity: ['官祿宮', '遷移宮'],
    requireAnyFlags: ['mm_salt_deal', 'mm_salt_clean', 'mm_salt_proof'],
    once: true,
    body: '朝廷欽差突降兩淮查驗鹽課，沿河稅卡層層封鎖。數家大商號連夜燒帳遷貨，碼頭人心惶惶。沈記庫中尚壓著半數秋鹽，這場官場風暴眼看就要掃過堂前。',
    choices: [
      {
        id: 'mm-arc-salt-2-a',
        label: '主動呈報稅冊力證清白',
        styleTag: '穩健',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '帳冊整齊令欽差連聲稱讚，沈記反成清商表率。', resourceDelta: { CASH: 40, REP: 14 }, addFlags: ['mm_salt_s2_ok'] },
          FAIL: { text: '稅吏故意挑剔耗損比例，迫使你補繳不少銀兩。', resourceDelta: { CASH: -55, SAN: -8 } }
        }
      },
      {
        id: 'mm-arc-salt-2-b',
        label: '砸重金請京官遞條緩查',
        styleTag: '人情',
        choiceKind: 'GATED',
        requiredMinCash: 80,
        costDelta: { CASH: -40 },
        outcomes: {
          SUCCESS: { text: '一封快馬書信自京城馳來，稅卡頓時對沈記網開一面。', resourceDelta: { CASH: 55, REP: 10 }, addFlags: ['mm_salt_s2_ok'] },
          FAIL: { text: '書信延誤一日，仍損失少許銀兩。', resourceDelta: { CASH: -20 } }
        }
      },
      {
        id: 'mm-arc-salt-2-c',
        label: '亮出往日書吏底稿反制',
        styleTag: '秘策',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 56,
        requireAnyFlags: ['mm_salt_proof'],
        bonusSuccessRate: 20,
        outcomes: {
          CRIT: { text: '欽差憑底稿連根拔除貪吏，特賞沈記免抽半年官稅！', resourceDelta: { CASH: 100, REP: 20 }, statDelta: { SOC: 2 }, addFlags: ['mm_salt_s2_ok'] },
          SUCCESS: { text: '底稿震懾住宵小，沈記不但脫身還獲官衙褒獎。', resourceDelta: { CASH: 60, REP: 15 }, addFlags: ['mm_salt_s2_ok'] },
          FAIL: { text: '對方矢口否認，好在欽差並未追究於你。', resourceDelta: { SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-arc-salt-3',
    scenarioId: 'ming-merchant',
    title: '總商易位・江南鹽盟定局',
    category: 'WEALTH',
    arcId: 'mm-arc-salt',
    stage: 3,
    yearRange: [5, 9],
    palaceAffinity: ['財帛宮', '官祿宮'],
    requireAnyFlags: ['mm_salt_s2_ok', 'mm_salt_deal', 'mm_salt_clean'],
    once: true,
    body: '風波過後，兩淮舊總商因案革職，總商空缺引來晉商、徽商與沈記三方角力。掌握總商席位便等於握住江南十年的鹽價定奪權，但失手亦會遭對家反噬吞併。',
    choices: [
      {
        id: 'mm-arc-salt-3-a',
        label: '結盟中小鹽戶競逐大位',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '群商齊聲擁戴沈記執掌鹽盟，銀流與威望齊登絕頂！', resourceDelta: { CASH: 130, REP: 22 }, statDelta: { SOC: 3 } },
          SUCCESS: { text: '你順利摘下總商印信，商道版圖穩穩擴張一倍。', resourceDelta: { CASH: 85, REP: 16 } },
          FAIL: { text: '中小鹽戶臨陣倒戈，競逐落空還折損不少盤纏。', resourceDelta: { CASH: -60, REP: -10 } }
        }
      },
      {
        id: 'mm-arc-salt-3-b',
        label: '讓出虛名換取三成乾股',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -5 },
        outcomes: {
          SUCCESS: { text: '你不扛官場明靶，安然坐收江南鹽市三成穩妥分紅。', resourceDelta: { CASH: 75, SAN: 8 } },
          FAIL: { text: '收穫略減。', resourceDelta: { CASH: 35 } }
        }
      },
      {
        id: 'mm-arc-salt-3-c',
        label: '壓價包銷直接逼退對手',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 72,
        outcomes: {
          CRIT: { text: '對手銀根驟斷無力跟進，你一舉吞下整條兩淮鹽道！', resourceDelta: { CASH: 150, REP: 18 }, statDelta: { FIN: 3 } },
          SUCCESS: { text: '強硬手段嚇退徽商，沈記名列江南首屈一指的大鹽商。', resourceDelta: { CASH: 95, REP: 12 } },
          FAIL: { text: '殺敵一千自損八百，利潤大縮且庫存積壓。', resourceDelta: { CASH: -75, SAN: -10 } }
        }
      }
    ]
  },

  // ── 因果鏈二：海禁走私風險鏈（mm-arc-sea） ──
  {
    id: 'mm-arc-sea-1',
    scenarioId: 'ming-merchant',
    title: '月港夜潮・番船密約',
    category: 'WEALTH',
    arcId: 'mm-arc-sea',
    stage: 1,
    yearRange: [1, 4],
    palaceAffinity: ['遷移宮', '財帛宮'],
    once: true,
    body: '閩南船主冒雨叩門，說外海泊著三艘呂宋番船，願以市價雙倍現金搶購生絲與景德鎮青花。唯海禁未開，一旦被水師撞見便是抄家大罪；不接，白銀便流向他人腰包。',
    choices: [
      {
        id: 'mm-arc-sea-1-a',
        label: '暗夜揚帆直赴外海交易',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        scheduleDelayedEvent: { delayYears: 2, eventId: 'mm-delay-03', warningText: '2 年後可能遭遇沉貨賠款上門' },
        outcomes: {
          SUCCESS: { text: '番銀滿滿入箱，沈記一夜暴富，只是風聲也悄然流出。', resourceDelta: { CASH: 95, REP: 4 }, addFlags: ['mm_sea_smuggle'] },
          FAIL: { text: '風浪打濕幾箱生絲。', resourceDelta: { CASH: -25 } }
        }
      },
      {
        id: 'mm-arc-sea-1-b',
        label: '轉作澳門特許商隊轉運',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '雖繳一筆特許佣金，貨路合法穩妥，賺得踏實舒心。', resourceDelta: { CASH: 55, REP: 8 }, addFlags: ['mm_sea_legal'] },
          FAIL: { text: '微利收場。', resourceDelta: { CASH: 20 } }
        }
      },
      {
        id: 'mm-arc-sea-1-c',
        label: '借漁船探風分批試水',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '三趟小試皆平安返航，順利摸清潮汐與巡哨空檔。', resourceDelta: { CASH: 65, REP: 6 }, addFlags: ['mm_sea_route'] },
          FAIL: { text: '小船被水師追得丟棄貨包，白白耗費本錢。', resourceDelta: { CASH: -45, SAN: -8 } }
        }
      }
    ]
  },
  {
    id: 'mm-arc-sea-2',
    scenarioId: 'ming-merchant',
    title: '舟山遇霧・水師盤查',
    category: 'BLACK_SWAN',
    arcId: 'mm-arc-sea',
    stage: 2,
    yearRange: [3, 6],
    palaceAffinity: ['遷移宮', '疾厄宮'],
    requireAnyFlags: ['mm_sea_smuggle', 'mm_sea_legal', 'mm_sea_route'],
    once: true,
    body: '大霧籠罩舟山群島，三艘巡海戰船忽自霧中切出，銅鑼聲震耳欲聾。你名下商隊正壓著滿艙瓷器緩緩駛過海峽，舵手臉色蒼白，問你要不要拋貨改道。',
    choices: [
      {
        id: 'mm-arc-sea-2-a',
        label: '亮出關防從容受檢',
        styleTag: '穩健',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 63,
        outcomes: {
          SUCCESS: { text: '你鎮定應答、單據齊整，水師哨官揮手放行。', resourceDelta: { CASH: 45, REP: 10 }, addFlags: ['mm_sea_s2_pass'] },
          FAIL: { text: '哨官扣下數箱精瓷作為「查驗稅」，損失不輕。', resourceDelta: { CASH: -55, SAN: -8 } }
        }
      },
      {
        id: 'mm-arc-sea-2-b',
        label: '強衝暗礁水道擺脫追兵',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 70,
        outcomes: {
          CRIT: { text: '你親掌船舵破浪而出，水師望霧興嘆，全船皆服你的膽識！', resourceDelta: { CASH: 80, REP: 16 }, statDelta: { WIL: 2 }, addFlags: ['mm_sea_s2_pass'] },
          SUCCESS: { text: '雖擦損船底，總算成功帶著滿艙貨衝入安全港。', resourceDelta: { CASH: 35, HP: -6 }, addFlags: ['mm_sea_s2_pass'] },
          FAIL: { text: '船身觸礁滲水，貨與人皆傷，驚魂未定。', resourceDelta: { CASH: -70, HP: -12, SAN: -10 } }
        }
      },
      {
        id: 'mm-arc-sea-2-c',
        label: '以名望與茶禮拜見把總',
        styleTag: '人情',
        choiceKind: 'GATED',
        requiredMinRep: 28,
        costDelta: { REP: -6 },
        outcomes: {
          SUCCESS: { text: '把總久仰沈記大名，收下武夷名茶後笑著領隊護航出海。', resourceDelta: { CASH: 55, SAN: 6 }, addFlags: ['mm_sea_s2_pass'] },
          FAIL: { text: '稍有波折，總算放行。', resourceDelta: { CASH: 15 } }
        }
      }
    ]
  },
  {
    id: 'mm-arc-sea-3',
    scenarioId: 'ming-merchant',
    title: '南洋大捷・番銀滿艙',
    category: 'WEALTH',
    arcId: 'mm-arc-sea',
    stage: 3,
    yearRange: [5, 9],
    palaceAffinity: ['遷移宮', '財帛宮'],
    requireAnyFlags: ['mm_sea_s2_pass', 'mm_sea_smuggle', 'mm_sea_legal'],
    once: true,
    body: '三年布局終見回響，你派往南洋的遠洋福船趁東南風滿載歸港。船艙裡不僅有成箱鷹洋，還有一份與呂宋港督簽下的長期互市契書，整個寧波港商賈爭相圍觀。',
    choices: [
      {
        id: 'mm-arc-sea-3-a',
        label: '設埠開行招股共營航線',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '海商爭相認股，沈記海運一夜崛起為東南洋頭號巨擘！', resourceDelta: { CASH: 145, REP: 20 }, statDelta: { FIN: 3 } },
          SUCCESS: { text: '新航線穩健獲利，沈記遠洋生意自此源源不絕。', resourceDelta: { CASH: 95, REP: 14 } },
          FAIL: { text: '招股章程引發紛爭，利潤被攤薄大半。', resourceDelta: { CASH: 15, REP: -6, SAN: -6 } }
        }
      },
      {
        id: 'mm-arc-sea-3-b',
        label: '結清利潤封船轉投田產',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '你見好就收、化險為安，將番銀悉數轉化為江南良田與商鋪。', resourceDelta: { CASH: 85, SAN: 10, HP: 4 } },
          FAIL: { text: '收益減半。', resourceDelta: { CASH: 40 } }
        }
      },
      {
        id: 'mm-arc-sea-3-c',
        label: '重金擴編武裝護航艦隊',
        styleTag: '硬剛',
        choiceKind: 'GATED',
        requiredMinCash: 100,
        costDelta: { CASH: -50 },
        outcomes: {
          SUCCESS: { text: '自建艦隊威震東海，倭寇海盜聞沈記旌旗莫不退避三舍。', resourceDelta: { CASH: 120, REP: 22 } },
          FAIL: { text: '開支龐大，但威名已立。', resourceDelta: { REP: 10 } }
        }
      }
    ]
  },

  // ── 因果鏈三：江南銀莊擠兌鏈（mm-arc-bank） ──
  {
    id: 'mm-arc-bank-1',
    scenarioId: 'ming-merchant',
    title: '通寶票號・暗流初現',
    category: 'WEALTH',
    arcId: 'mm-arc-bank',
    stage: 1,
    yearRange: [1, 4],
    palaceAffinity: ['財帛宮', '田宅宮'],
    once: true,
    body: '江南最大票號「通寶莊」悄悄提高存銀年息，街坊紛紛把現銀存進去換紙票。你的老帳房卻發現通寶近期頻繁拋售蘇州莊田，暗中疑有資金缺口，問你要不要跟進高息存款。',
    choices: [
      {
        id: 'mm-arc-bank-1-a',
        label: '趁高息存入短券撈一筆',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        scheduleDelayedEvent: { delayYears: 2, eventId: 'mm-delay-01', warningText: '2 年後可能引發舊債連本催收' },
        outcomes: {
          SUCCESS: { text: '第一季厚息順利落袋，但帳房仍憂心忡忡盯著票號動向。', resourceDelta: { CASH: 75 }, addFlags: ['mm_bank_in'] },
          FAIL: { text: '帳目微虧。', resourceDelta: { CASH: -15 } }
        }
      },
      {
        id: 'mm-arc-bank-1-b',
        label: '提回現銀鎖入自家地窖',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -10 },
        outcomes: {
          SUCCESS: { text: '你雖花了一點護銀費，卻把所有真金白銀牢牢握在手心。', resourceDelta: { SAN: 8, REP: 4 }, addFlags: ['mm_bank_safe'] },
          FAIL: { text: '一切平穩。', resourceDelta: { SAN: 2 } }
        }
      },
      {
        id: 'mm-arc-bank-1-c',
        label: '暗查通寶與晉商對帳',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          CRIT: { text: '你查實通寶已虧空三成，提早部署作空與備銀良機！', resourceDelta: { CASH: 45, REP: 10 }, statDelta: { FIN: 2 }, addFlags: ['mm_bank_intel', 'mm_bank_safe'] },
          SUCCESS: { text: '果然查出多張空頭匯票，及時抽身避免踩雷。', resourceDelta: { REP: 6, SAN: 6 }, addFlags: ['mm_bank_intel'] },
          FAIL: { text: '被票號耳目察覺，他們故意卡住沈記一張匯票十餘日。', resourceDelta: { CASH: -35, SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-arc-bank-2',
    scenarioId: 'ming-merchant',
    title: '擠兌長龍・滿城風雨',
    category: 'BLACK_SWAN',
    arcId: 'mm-arc-bank',
    stage: 2,
    yearRange: [3, 6],
    palaceAffinity: ['財帛宮', '僕役宮'],
    requireAnyFlags: ['mm_bank_in', 'mm_bank_safe', 'mm_bank_intel'],
    once: true,
    body: '通寶莊終於停兌，數千民眾湧上長街砸門搶銀。恐慌蔓延至整座蘇州府，沈記鋪門前也排滿了急著兌換現銀的老主顧。此時每一句承諾，都攸關商號生死。',
    choices: [
      {
        id: 'mm-arc-bank-2-a',
        label: '貼出告示全額現兌穩心',
        styleTag: '穩健',
        choiceKind: 'GATED',
        requiredMinCash: 90,
        costDelta: { CASH: -40 },
        outcomes: {
          SUCCESS: { text: '白銀當街堆成小山，群眾見狀瞬間散去，沈記信譽更勝往昔！', resourceDelta: { REP: 20, SAN: 8 }, addFlags: ['mm_bank_s2_win'] },
          FAIL: { text: '略微吃力，但風波平息。', resourceDelta: { REP: 10 } }
        }
      },
      {
        id: 'mm-arc-bank-2-b',
        label: '收購折價票據逆勢抄底',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 69,
        outcomes: {
          CRIT: { text: '你精準吃下通寶背後實體莊田抵押權，轉手賺翻天！', resourceDelta: { CASH: 120, REP: 12 }, statDelta: { FIN: 2 }, addFlags: ['mm_bank_s2_win'] },
          SUCCESS: { text: '挑選出最穩妥的幾筆好債，大難之中反賺一筆。', resourceDelta: { CASH: 65, REP: 6 }, addFlags: ['mm_bank_s2_win'] },
          FAIL: { text: '接下一堆廢紙票據，現銀被狠狠套牢。', resourceDelta: { CASH: -75, SAN: -12 } }
        }
      },
      {
        id: 'mm-arc-bank-2-c',
        label: '聯手官府設平準銀局',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '官商共保穩定市面，你因此贏得府尊深深信任。', resourceDelta: { CASH: 20, REP: 16 }, addFlags: ['mm_bank_s2_win'] },
          FAIL: { text: '同行各自打小算盤，協議破局令沈記白忙一場。', resourceDelta: { CASH: -40, REP: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-arc-bank-3',
    scenarioId: 'ming-merchant',
    title: '重鑄信用・江南第一錢莊',
    category: 'WEALTH',
    arcId: 'mm-arc-bank',
    stage: 3,
    yearRange: [5, 9],
    palaceAffinity: ['財帛宮', '田宅宮'],
    requireAnyFlags: ['mm_bank_s2_win', 'mm_bank_intel', 'mm_bank_safe'],
    once: true,
    body: '通寶倒台留下龐大真空，整個江南的匯兌生意等著新主人接手。府衙邀沈記領銜重組江南票號，一旦成功便執金融牛耳；但萬一風控失手，恐重蹈通寶覆轍。',
    choices: [
      {
        id: 'mm-arc-bank-3-a',
        label: '嚴訂準備金成規範新莊',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -30 },
        outcomes: {
          SUCCESS: { text: '你立下十成實銀準備規矩，沈記銀票成為江南最硬通貨。', resourceDelta: { CASH: 85, REP: 18, SAN: 8 } },
          FAIL: { text: '緩步推進。', resourceDelta: { CASH: 40, REP: 8 } }
        }
      },
      {
        id: 'mm-arc-bank-3-b',
        label: '發行通兌銀票吸納天下財',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 72,
        outcomes: {
          CRIT: { text: '南北商賈爭相以沈記票據結算，金流宛如江海匯入庫中！', resourceDelta: { CASH: 155, REP: 20 }, statDelta: { DEC: 3 } },
          SUCCESS: { text: '業務迅速鋪至七省，沈記一躍成為大明頂尖豪商。', resourceDelta: { CASH: 100, REP: 14 } },
          FAIL: { text: '分號擴張過速出現壞帳，被迫收縮止血。', resourceDelta: { CASH: -65, SAN: -10 } }
        }
      },
      {
        id: 'mm-arc-bank-3-c',
        label: '邀各大行會合股分散風險',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '眾商號齊力抬轎，沈記坐穩盟主位子且安若泰山。', resourceDelta: { CASH: 70, REP: 20 } },
          FAIL: { text: '股東意見不合拖慢腳步，只拿到微薄紅利。', resourceDelta: { CASH: 20, REP: 4 } }
        }
      }
    ]
  },

  // ── 15 張多元宮位單發大明商戰事件 ──
  {
    id: 'mm-x01',
    scenarioId: 'ming-merchant',
    title: '蘇州織造的急單',
    category: 'CAREER',
    palaceAffinity: ['官祿宮'],
    once: true,
    body: '宮廷織造太監急需五百匹雲錦趕赴萬壽節，開價比市價高出五成，卻限期二十日交貨。若誤期不僅一分銀子拿不到，還要吃上延誤皇差的罪名。',
    choices: [
      {
        id: 'mm-x01-a',
        label: '包下三座大機房連夜趕工',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -35 },
        outcomes: {
          SUCCESS: { text: '提前兩日如數交貨，宮廷太監笑逐顏開賞下重銀。', resourceDelta: { CASH: 85, REP: 10 } },
          FAIL: { text: '收支相抵。', resourceDelta: { CASH: 30 } }
        }
      },
      {
        id: 'mm-x01-b',
        label: '親自監工硬壓瑕疵率',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '五百匹雲錦匹匹驚艷，皇宮直接將沈記列為御用織商！', resourceDelta: { CASH: 105, REP: 18 }, statDelta: { WIL: 2 } },
          SUCCESS: { text: '熬夜半月總算圓滿交差，利潤與口碑雙收。', resourceDelta: { CASH: 60, REP: 10, HP: -6 } },
          FAIL: { text: '趕工累垮身子且有幾匹退貨，被迫折價貼補。', resourceDelta: { CASH: -30, HP: -10, SAN: -6 } }
        }
      },
      {
        id: 'mm-x01-c',
        label: '高薪挖來巧匠改良織法',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '新式織機法事半功倍，餘下布料還能外賣賺第二筆。', resourceDelta: { CASH: 70, REP: 8 } },
          FAIL: { text: '磨合浪費數日，險些誤了交期。', resourceDelta: { CASH: -25, SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-x02',
    scenarioId: 'ming-merchant',
    title: '茶馬古道的藥材商',
    category: 'WEALTH',
    palaceAffinity: ['遷移宮', '財帛宮'],
    once: true,
    body: '川西客商拉來十車野生川貝與三七，急著低價變現回鄉過冬。藥材品質極佳，唯獨今冬疫病動向未明，若囤著不賣恐怕資金周轉失靈。',
    choices: [
      {
        id: 'mm-x02-a',
        label: '砸重銀全數吃下囤倉',
        styleTag: '豪賭',
        choiceKind: 'GATED',
        requiredMinCash: 75,
        costDelta: { CASH: -45 },
        outcomes: {
          SUCCESS: { text: '入冬藥價飛漲，十車藥材令沈記獲利翻倍！', resourceDelta: { CASH: 115, REP: 6 } },
          FAIL: { text: '藥材平價出售。', resourceDelta: { CASH: 55 } }
        }
      },
      {
        id: 'mm-x02-b',
        label: '轉介給濟世堂抽取佣金',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '零風險撮合交易，穩賺二十五兩牙銀還結下醫館人情。', resourceDelta: { CASH: 35, REP: 6 } },
          FAIL: { text: '微薄佣金。', resourceDelta: { CASH: 15 } }
        }
      },
      {
        id: 'mm-x02-c',
        label: '親試藥性篩選極品炮製',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'FIN',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '揀出上等藥芯精裝出售，城中貴婦爭相高價搶購。', resourceDelta: { CASH: 75, HP: 4 } },
          FAIL: { text: '挑揀失誤混進潮貨，只能虧本打折處理。', resourceDelta: { CASH: -35, SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-x03',
    scenarioId: 'ming-merchant',
    title: '秦淮詩會・名流題匾',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮', '福德宮'],
    once: true,
    body: '秦淮河畔聚集大批名士與東林文人，若能請得泰斗為沈記親筆題匾，來年商譽必定水漲船高。然而文人清高，過於銅臭反倒容易惹人反感。',
    choices: [
      {
        id: 'mm-x03-a',
        label: '備齊古墨名硯謙恭求字',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '泰斗見你風雅有禮，欣然題下「誠信天下」四字金匾。', resourceDelta: { REP: 14, SAN: 8 } },
          FAIL: { text: '只求得普通字幅。', resourceDelta: { REP: 6 } }
        }
      },
      {
        id: 'mm-x03-b',
        label: '登樓聯句與名士談天下',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 62,
        outcomes: {
          CRIT: { text: '你妙語連珠折服滿座文豪，一夜間沈記美名傳遍兩京！', resourceDelta: { REP: 20, SAN: 10 }, statDelta: { SOC: 2 } },
          SUCCESS: { text: '與數位清流結下忘年之交，往後仕途商路皆有照應。', resourceDelta: { REP: 12, SAN: 6 } },
          FAIL: { text: '一時口誤觸動時政忌諱，遭眾文士冷眼相待。', resourceDelta: { REP: -8, SAN: -8 } }
        }
      },
      {
        id: 'mm-x03-c',
        label: '資助落第才子刻印文集',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 56,
        outcomes: {
          SUCCESS: { text: '文集意外風行洛陽紙貴，扉頁上的沈記商印也跟著暴紅。', resourceDelta: { CASH: 40, REP: 14 } },
          FAIL: { text: '書冊無人問津，權當做了一場風雅善事。', resourceDelta: { CASH: -25, SAN: 2 } }
        }
      }
    ]
  },
  {
    id: 'mm-x04',
    scenarioId: 'ming-merchant',
    title: '老掌櫃的退休交棒',
    category: 'RELATIONSHIP',
    palaceAffinity: ['僕役宮', '兄弟宮'],
    once: true,
    body: '服侍沈記三十年的周老掌櫃年邁眼花，遞來辭呈想回鄉含飴弄孫。但總帳的暗語與一半老客戶全靠他維繫，交接稍有不慎便會引發動盪。',
    choices: [
      {
        id: 'mm-x04-a',
        label: '厚贈養老銀買斷體面交接',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -30 },
        outcomes: {
          SUCCESS: { text: '周老掌櫃感動不已，逐筆交清暗帳並親自帶好新掌櫃。', resourceDelta: { REP: 12, SAN: 8 } },
          FAIL: { text: '交接尚可。', resourceDelta: { SAN: 4 } }
        }
      },
      {
        id: 'mm-x04-b',
        label: '從年輕夥計裡破格選拔',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '新銳掌櫃帶來全新算帳法，沈記效率煥然一新。', resourceDelta: { CASH: 45, REP: 8 } },
          FAIL: { text: '年輕人鎮不住老主顧，損失了好幾筆年度大單。', resourceDelta: { CASH: -40, REP: -6 } }
        }
      },
      {
        id: 'mm-x04-c',
        label: '請周老掛名顧問留駐兩年',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 56,
        outcomes: {
          SUCCESS: { text: '老人答應每月坐鎮三日，既穩軍心又省下交接風險。', resourceDelta: { CASH: 20, REP: 10 } },
          FAIL: { text: '老人去意已決，勉強挽留反倒讓彼此不太自在。', resourceDelta: { SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-x05',
    scenarioId: 'ming-merchant',
    title: '景德鎮官窯碎瓷案',
    category: 'CAREER',
    palaceAffinity: ['官祿宮', '財帛宮'],
    once: true,
    body: '你承運的一船景德鎮瓷器開箱竟碎了三十件，押運頭目喊冤說是渡口暗流顛簸，貨主卻指責是沈記貪圖省錢減了稻草。賠償還是追責，考驗掌櫃手腕。',
    choices: [
      {
        id: 'mm-x05-a',
        label: '先行全額照賠穩住大客',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -35 },
        outcomes: {
          SUCCESS: { text: '貨主讚賞沈記大氣，當場再簽下明年三倍運量。', resourceDelta: { REP: 14, CASH: 20 } },
          FAIL: { text: '雖失銀兩，口碑無恙。', resourceDelta: { REP: 6 } }
        }
      },
      {
        id: 'mm-x05-b',
        label: '查驗碎口追究打包疏漏',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你揪出上游窯場偷工減料的破綻，成功追回全數賠款。', resourceDelta: { CASH: 45, REP: 8 } },
          FAIL: { text: '查無實據拖延半月，貨主怒而退單。', resourceDelta: { CASH: -45, REP: -8 } }
        }
      },
      {
        id: 'mm-x05-c',
        label: '請巧匠鋦瓷改賣雅玩奇貨',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 68,
        outcomes: {
          CRIT: { text: '金繕鋦瓷意外引領江南新潮，竟賣得比原器更貴三倍！', resourceDelta: { CASH: 95, REP: 14 }, statDelta: { LUK: 2 } },
          SUCCESS: { text: '巧手修補折回大半損失，還添了一段商界佳話。', resourceDelta: { CASH: 35, REP: 8 } },
          FAIL: { text: '修補粗糙無人問津，白花了工匠銀兩。', resourceDelta: { CASH: -40, SAN: -6 } }
        }
      }
    ]
  },
  {
    id: 'mm-x06',
    scenarioId: 'ming-merchant',
    title: '寒夜染病・名醫問診',
    category: 'HEALTH',
    palaceAffinity: ['疾厄宮'],
    once: true,
    body: '連月奔波於水陸碼頭，入冬一場風寒竟拖成頑疾，咳得夜不能寐。城裡太醫署退休的老名醫開價高昂，藥鋪學徒則推薦一帖便宜卻猛烈的偏方。',
    choices: [
      {
        id: 'mm-x06-a',
        label: '重禮請名醫細心調理',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -30 },
        outcomes: {
          SUCCESS: { text: '幾服溫潤良藥下去氣血漸復，整個人神清氣爽。', resourceDelta: { HP: 20, SAN: 10 } },
          FAIL: { text: '病情緩解。', resourceDelta: { HP: 10 } }
        }
      },
      {
        id: 'mm-x06-b',
        label: '咬牙試猛藥趕緊回堂口',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 64,
        outcomes: {
          SUCCESS: { text: '一帖苦藥大汗淋漓，隔日竟奇蹟般精神抖擻趕上簽契。', resourceDelta: { HP: 10, CASH: 30 } },
          FAIL: { text: '藥性過猛上吐下瀉，躺了五天反誤要事。', resourceDelta: { HP: -14, SAN: -8 } }
        }
      },
      {
        id: 'mm-x06-c',
        label: '閉門靜養三日緩急分明',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -10 },
        outcomes: {
          SUCCESS: { text: '暫時放下算盤多喝熱湯，身子慢慢好轉不少。', resourceDelta: { HP: 12, SAN: 12 } },
          FAIL: { text: '略微好轉。', resourceDelta: { HP: 6 } }
        }
      }
    ]
  },
  {
    id: 'mm-x07',
    scenarioId: 'ming-merchant',
    title: '莊田荒年・佃戶減租',
    category: 'RELATIONSHIP',
    palaceAffinity: ['田宅宮', '福德宮'],
    once: true,
    body: '今秋大旱，沈記名下三百頃水田減產四成。幾名老佃戶跪在祠堂門外求減租一半，帳房則提醒你今年稅糧照收，減租便是削掉自家肉。',
    choices: [
      {
        id: 'mm-x07-a',
        label: '大方減租並贈來年麥種',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -30 },
        outcomes: {
          SUCCESS: { text: '十里八鄉稱頌沈記仁厚，隔年佃戶拼命耕作豐收更勝往年。', resourceDelta: { REP: 18, SAN: 10 } },
          FAIL: { text: '贏得鄉里人心。', resourceDelta: { REP: 8 } }
        }
      },
      {
        id: 'mm-x07-b',
        label: '帶工匠築渠以工代賑',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '引水渠既救了眼前災荒，也讓自家田產身價暴漲。', resourceDelta: { CASH: 45, REP: 14 } },
          FAIL: { text: '工程進度受阻多花了幾兩工錢，效果不如預期。', resourceDelta: { CASH: -30, SAN: -6 } }
        }
      },
      {
        id: 'mm-x07-c',
        label: '照契催租維持現金流',
        styleTag: '硬剛',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -10 },
        outcomes: {
          SUCCESS: { text: '庫銀穩穩入帳，但村裡背地罵聲四起。', resourceDelta: { CASH: 45, SAN: -6 } },
          FAIL: { text: '收租順利。', resourceDelta: { CASH: 20 } }
        }
      }
    ]
  },
  {
    id: 'mm-x08',
    scenarioId: 'ming-merchant',
    title: '山東蝗災・搶購麥麵',
    category: 'WEALTH',
    palaceAffinity: ['財帛宮'],
    once: true,
    body: '北邊傳來蝗災急信，江北糧價一夜抬升三成。夥計勸你趁早把倉裡餘糧運往北地高價脫手，但官府已有平抑糧價的風聲。',
    choices: [
      {
        id: 'mm-x08-a',
        label: '平價撥糧協辦官府義糶',
        styleTag: '人情',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 58,
        outcomes: {
          SUCCESS: { text: '你賺得官府「急公好義」牌匾，來年商稅還獲減免。', resourceDelta: { CASH: 30, REP: 18 } },
          FAIL: { text: '書吏層層剋扣，義名半數落在他人頭上。', resourceDelta: { CASH: -20, SAN: -6 } }
        }
      },
      {
        id: 'mm-x08-b',
        label: '押重本連夜搶運北上',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        scheduleDelayedEvent: { delayYears: 2, eventId: 'mm-delay-04', warningText: '2 年後宗親與鄉里可能索要舊諾' },
        outcomes: {
          SUCCESS: { text: '糧船搶在封卡前高價賣空，賺得滿箱銀錠，卻引來鄉評非議。', resourceDelta: { CASH: 90, REP: -6 } },
          FAIL: { text: '價跌微虧。', resourceDelta: { CASH: -20 } }
        }
      },
      {
        id: 'mm-x08-c',
        label: '半售半囤留出安全餘地',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '一半獲利落袋、一半守護自家倉底，進退皆有餘裕。', resourceDelta: { CASH: 45, SAN: 4 } },
          FAIL: { text: '平穩過關。', resourceDelta: { CASH: 20 } }
        }
      }
    ]
  },
  {
    id: 'mm-x09',
    scenarioId: 'ming-merchant',
    title: '假銀票案・捕快登門',
    category: 'BLACK_SWAN',
    palaceAffinity: ['官祿宮', '財帛宮'],
    once: true,
    body: '市面驟然湧現大量仿冒沈記暗紋的假銀票，數名怒氣沖沖的布商堵住大門，捕快也帶著刑具候在院外。若不即時揪出源頭，數十年金字招牌恐毀於一旦。',
    choices: [
      {
        id: 'mm-x09-a',
        label: '暗查印紙水紋追出窩點',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 66,
        outcomes: {
          CRIT: { text: '你順紙紋一夜抄獲假票作坊，捕快重賞且沈記聲勢暴漲！', resourceDelta: { CASH: 75, REP: 18 }, statDelta: { DEC: 2 } },
          SUCCESS: { text: '真兇落網，沈記當眾驗證暗紋後徹底洗刷嫌疑。', resourceDelta: { CASH: 25, REP: 12 } },
          FAIL: { text: '查緝無果反遭謠言發酵，被迫自掏腰包補償部分商戶。', resourceDelta: { CASH: -65, REP: -10 } }
        }
      },
      {
        id: 'mm-x09-b',
        label: '當場宣布真偽票皆收換',
        styleTag: '豪賭',
        choiceKind: 'GATED',
        requiredMinCash: 100,
        costDelta: { CASH: -55 },
        outcomes: {
          SUCCESS: { text: '全城震撼於你的豪氣，連官府都主動出力替你抓出造假者！', resourceDelta: { REP: 24, SAN: 8 } },
          FAIL: { text: '所耗頗多，聲望大漲。', resourceDelta: { REP: 12 } }
        }
      },
      {
        id: 'mm-x09-c',
        label: '即刻停用舊版改發新票',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '你迅速切換防偽新票止住損失，局面在兩日內恢復秩序。', resourceDelta: { REP: 4, SAN: 4 } },
          FAIL: { text: '小有支出，風波止歇。', resourceDelta: { SAN: -2 } }
        }
      }
    ]
  },
  {
    id: 'mm-x10',
    scenarioId: 'ming-merchant',
    title: '寒窗故友・借銀赴考',
    category: 'RELATIONSHIP',
    palaceAffinity: ['福德宮', '僕役宮'],
    once: true,
    body: '兒時同窗穿著洗得發白的儒衫登門，說今年會試缺四十兩盤纏赴京。他眼神窘迫卻滿懷志氣，而帳房剛好也等著銀子結清一批茶葉款。',
    choices: [
      {
        id: 'mm-x10-a',
        label: '慨然贈銀結下長線善緣',
        styleTag: '穩健',
        choiceKind: 'DELAYED_DEBT',
        costDelta: { CASH: -30 },
        scheduleDelayedEvent: { delayYears: 2, eventId: 'mm-delay-06', warningText: '2 年後可能迎來故人舉薦御商回報' },
        outcomes: {
          SUCCESS: { text: '故友接銀鄭重一拜，此去京城無論得失皆銘記今日之恩。', resourceDelta: { REP: 10, SAN: 8 } },
          FAIL: { text: '花費銀兩，內心安寧。', resourceDelta: { SAN: 4 } }
        }
      },
      {
        id: 'mm-x10-b',
        label: '請他替商號撰帖換取路費',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 56,
        outcomes: {
          SUCCESS: { text: '他的錦繡文章讓沈記帖冊搶購一空，兩邊皆大歡喜！', resourceDelta: { CASH: 35, REP: 12 } },
          FAIL: { text: '帖冊銷路普通，仍算幫了他一把。', resourceDelta: { CASH: -10, REP: 4 } }
        }
      },
      {
        id: 'mm-x10-c',
        label: '婉拒借銀僅贈幾本路引書',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { REP: -4 },
        outcomes: {
          SUCCESS: { text: '你守住了帳上銀兩，故友嘆了口氣獨自踏入雨幕。', resourceDelta: { CASH: 10, SAN: -4 } },
          FAIL: { text: '守住本錢。', resourceDelta: { SAN: -2 } }
        }
      }
    ]
  },
  {
    id: 'mm-x11',
    scenarioId: 'ming-merchant',
    title: '京師炭價・冬日奇貨',
    category: 'WEALTH',
    palaceAffinity: ['田宅宮', '財帛宮'],
    once: true,
    body: '觀星老僕說今冬恐有數十年罕見酷寒，京師木炭與棉布價格必將暴漲。但運炭北上路途遙遠且費用高昂，萬一是個暖冬，這筆貨就得砸手裡。',
    choices: [
      {
        id: 'mm-x11-a',
        label: '大筆囤炭兩年後連帶結利',
        styleTag: '豪賭',
        choiceKind: 'DELAYED_DEBT',
        costDelta: { CASH: -25 },
        scheduleDelayedEvent: { delayYears: 2, eventId: 'mm-delay-05', warningText: '2 年後長線貨源有望迎來豐厚回報' },
        outcomes: {
          SUCCESS: { text: '老僕沒看走眼，首批貨源搶占先機，後續收益指日可待。', resourceDelta: { CASH: 45, REP: 6 } },
          FAIL: { text: '開銷略大。', resourceDelta: { CASH: -10 } }
        }
      },
      {
        id: 'mm-x11-b',
        label: '查驗近年天象後穩步跟進',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 62,
        outcomes: {
          CRIT: { text: '寒潮如期襲來，你的木炭一夜售罄賺翻三倍！', resourceDelta: { CASH: 110, REP: 12 }, statDelta: { LUK: 2 } },
          SUCCESS: { text: '天氣果真偏冷，沈記穩賺一筆過冬財。', resourceDelta: { CASH: 60, REP: 6 } },
          FAIL: { text: '暖冬反常，炭價一路下跌只好折價拋售。', resourceDelta: { CASH: -45, SAN: -6 } }
        }
      },
      {
        id: 'mm-x11-c',
        label: '轉作江南本土炭商保本',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '不去搏遠途風霜，在熟悉的地盤穩穩賺了份安心利潤。', resourceDelta: { CASH: 30, SAN: 4 } },
          FAIL: { text: '小有收穫。', resourceDelta: { CASH: 15 } }
        }
      }
    ]
  },
  {
    id: 'mm-x12',
    scenarioId: 'ming-merchant',
    title: '茶商賭鬥・品茗論道',
    category: 'CAREER',
    palaceAffinity: ['官祿宮', '遷移宮'],
    once: true,
    body: '徽州新貴茶商公開挑戰沈記，要在城隍廟廣場盲品十種名茶，輸家不僅要認輸讓出南市鋪位，還要當眾買下對方全部陳茶。滿街看客已擠得水洩不通。',
    choices: [
      {
        id: 'mm-x12-a',
        label: '應戰盲品靠眼力定輸贏',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'DEC',
        difficulty: 65,
        outcomes: {
          CRIT: { text: '十盞全中連產地採摘時辰都不差，徽商拱手甘拜下風！', resourceDelta: { CASH: 85, REP: 20 }, statDelta: { DEC: 2 } },
          SUCCESS: { text: '你以七勝三壓倒對手，南市黃金鋪位穩穩歸入名下。', resourceDelta: { CASH: 50, REP: 12 } },
          FAIL: { text: '誤把陳年武夷認作新焙，當眾出糗並吞下虧損。', resourceDelta: { CASH: -45, REP: -10 } }
        }
      },
      {
        id: 'mm-x12-b',
        label: '笑談和局改辦聯合茶會',
        styleTag: '人情',
        choiceKind: 'GATED',
        requiredMinRep: 25,
        outcomes: {
          SUCCESS: { text: '憑你的名望順勢化敵為友，聯合茶會讓兩家銷量齊飆！', resourceDelta: { CASH: 60, REP: 14, SAN: 6 } },
          FAIL: { text: '皆大歡喜。', resourceDelta: { CASH: 25, REP: 6 } }
        }
      },
      {
        id: 'mm-x12-c',
        label: '花銀買通評審穩操勝券',
        styleTag: '秘策',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25, REP: -5 },
        outcomes: {
          SUCCESS: { text: '雖贏得不光彩，鋪位與收益終究安穩落入囊中。', resourceDelta: { CASH: 55 } },
          FAIL: { text: '勉強贏下。', resourceDelta: { CASH: 20 } }
        }
      }
    ]
  },
  {
    id: 'mm-x13',
    scenarioId: 'ming-merchant',
    title: '夜泊楓橋・遇劫遇奇',
    category: 'BLACK_SWAN',
    palaceAffinity: ['遷移宮', '疾厄宮'],
    once: true,
    body: '船隊夜泊楓橋外，黑影倏然掠上甲板，竟是一群飢腸轆轆的流民與幾名混入其中的江湖漢。領頭漢子亮出短刀，只喊要借五車糧與幾兩盤纏。',
    choices: [
      {
        id: 'mm-x13-a',
        label: '護院列陣硬拚震懾宵小',
        styleTag: '硬剛',
        choiceKind: 'CHECK',
        checkStat: 'WIL',
        difficulty: 66,
        outcomes: {
          SUCCESS: { text: '護院刀光如雪逼退惡徒，貨物分毫無損，沿途再無人敢犯。', resourceDelta: { REP: 14, HP: -4 } },
          FAIL: { text: '混戰中你手臂掛彩且被搶走兩袋銀子。', resourceDelta: { CASH: -50, HP: -12, SAN: -6 } }
        }
      },
      {
        id: 'mm-x13-b',
        label: '散糧給流民收服好漢',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -25 },
        outcomes: {
          SUCCESS: { text: '漢子見你重義便收刀跪謝，反倒率眾一路護送你平安入城。', resourceDelta: { REP: 14, SAN: 8 } },
          FAIL: { text: '平安離去。', resourceDelta: { REP: 6 } }
        }
      },
      {
        id: 'mm-x13-c',
        label: '虛張聲勢鳴鑼詐稱官船',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 60,
        outcomes: {
          SUCCESS: { text: '幾聲銅鑼配火把讓對方誤認水師突襲，倉皇逃入蘆葦叢。', resourceDelta: { CASH: 15, REP: 8, SAN: 6 } },
          FAIL: { text: '對方看破把戲，怒奪雙倍財物才肯離去。', resourceDelta: { CASH: -60, SAN: -10 } }
        }
      }
    ]
  },
  {
    id: 'mm-x14',
    scenarioId: 'ming-merchant',
    title: '堂妹婚事・聯姻商盟',
    category: 'RELATIONSHIP',
    palaceAffinity: ['夫妻宮', '僕役宮'],
    once: true,
    body: '杭城絲業巨頭託媒人上門提親，想替長子與你家堂妹聯姻。一旦結親，沈記便能打進杭州絲市核心；唯聞那公子性情紈絝，堂妹含淚望著你不敢作聲。',
    choices: [
      {
        id: 'mm-x14-a',
        label: '婉拒親事改談純粹商盟',
        styleTag: '巧思',
        choiceKind: 'CHECK',
        checkStat: 'SOC',
        difficulty: 62,
        outcomes: {
          SUCCESS: { text: '你既護住堂妹終身幸福，又憑口才談成兩家絲貨互銷！', resourceDelta: { CASH: 55, REP: 12, SAN: 10 } },
          FAIL: { text: '對方拂袖拒盟，還斷了原本零星的來往單。', resourceDelta: { CASH: -30, REP: -6, SAN: 4 } }
        }
      },
      {
        id: 'mm-x14-b',
        label: '順從大局成全聯姻厚利',
        styleTag: '豪賭',
        choiceKind: 'DETERMINISTIC',
        costDelta: { SAN: -10, REP: -4 },
        outcomes: {
          SUCCESS: { text: '大筆嫁妝與杭城絲道瞬間敞開，只是家宅內總少了一分笑聲。', resourceDelta: { CASH: 85 } },
          FAIL: { text: '利潤尚可。', resourceDelta: { CASH: 40 } }
        }
      },
      {
        id: 'mm-x14-c',
        label: '堅定拒絕護短自家親人',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '堂妹破涕為笑，全家上下齊心擁護，日子雖平淡卻心安。', resourceDelta: { SAN: 14, HP: 4, REP: 4 } },
          FAIL: { text: '家人安好。', resourceDelta: { SAN: 8 } }
        }
      }
    ]
  },
  {
    id: 'mm-x15',
    scenarioId: 'ming-merchant',
    title: '古宅修繕・牆中暗匣',
    category: 'WEALTH',
    palaceAffinity: ['田宅宮', '福德宮'],
    once: true,
    body: '你花銀買下城西一棟前朝舊宅改作帳房分號，木匠翻修地磚時竟撬出一方生鏽銅匣，上面封著模糊道符。老木匠不敢碰，直說這是前任主人的鎮宅之物。',
    choices: [
      {
        id: 'mm-x15-a',
        label: '果斷開匣清查內藏之物',
        styleTag: '豪賭',
        choiceKind: 'CHECK',
        checkStat: 'LUK',
        difficulty: 64,
        outcomes: {
          CRIT: { text: '匣內竟藏著前朝金錠與珍稀商路輿圖，沈記瞬間添財又添運！', resourceDelta: { CASH: 105, REP: 10 }, statDelta: { LUK: 2 } },
          SUCCESS: { text: '裡頭留有幾錠舊銀與一本精妙帳訣，收穫頗豐。', resourceDelta: { CASH: 55, SAN: 4 } },
          FAIL: { text: '裡頭只剩霉味廢紙，木匠趁機討了雙倍壓驚紅包。', resourceDelta: { CASH: -25, SAN: -6 } }
        }
      },
      {
        id: 'mm-x15-b',
        label: '原樣封回請道士安宅',
        styleTag: '穩健',
        choiceKind: 'DETERMINISTIC',
        costDelta: { CASH: -15 },
        outcomes: {
          SUCCESS: { text: '法事畢後全號上下心安神寧，生意果然順風順水。', resourceDelta: { SAN: 14, HP: 6 } },
          FAIL: { text: '心境平靜。', resourceDelta: { SAN: 8 } }
        }
      },
      {
        id: 'mm-x15-c',
        label: '捐贈官學博得清雅好名',
        styleTag: '人情',
        choiceKind: 'DETERMINISTIC',
        outcomes: {
          SUCCESS: { text: '學政大人欣喜褒揚沈記不貪古物、樂善好施。', resourceDelta: { REP: 14, SAN: 8 } },
          FAIL: { text: '獲得好評。', resourceDelta: { REP: 6 } }
        }
      }
    ]
  }
];
