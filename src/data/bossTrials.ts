import type { EventCard, ScenarioId } from '../types/game';

/** 依副本與生年化忌宮位動態生成雙 Boss 試煉階段卡（小限 2 階段／終局三連劫 3 階段）。 */

export function buildMidBossEvents(scenarioId: ScenarioId): EventCard[] {
  if (scenarioId === 'ming-merchant') {
    return [
      {
        id: 'boss-mid-mm-1',
        scenarioId,
        title: '小限試煉・漕鹽對簿',
        category: 'KARMA_TRIAL',
        palaceAffinity: ['官祿宮', '財帛宮'],
        isBossStage: true,
        once: true,
        body: '第四年歲末，轉運司突然封帳查核兩淮鹽引與漕糧盈虧，對家乘勢舉報沈記帳目有出入。堂上燈火如晝，若不能先穩住商號站位，來年便再無立足之地。',
        choices: [
          {
            id: 'boss-mid-mm-1-a',
            label: '攤開總帳逐筆核對',
            styleTag: '穩健',
            choiceKind: 'CHECK',
            checkStat: 'FIN',
            difficulty: 66,
            outcomes: {
              CRIT: { text: '帳目分毫不差，轉運使當堂嘉許，反令對家領罪受罰。', resourceDelta: { CASH: 50, REP: 14 }, statDelta: { FIN: 2 } },
              SUCCESS: { text: '你憑真帳壓住風波，官府撤銷封鎖，商號安然過關。', resourceDelta: { CASH: 25, REP: 8 } },
              FAIL: { text: '倉促間漏了一張水單，被罰補銀並損了幾分清譽。', resourceDelta: { CASH: -45, REP: -6, SAN: -6 } }
            }
          },
          {
            id: 'boss-mid-mm-1-b',
            label: '押注行會擔保反告',
            styleTag: '豪賭',
            choiceKind: 'CHECK',
            checkStat: 'SOC',
            difficulty: 72,
            outcomes: {
              CRIT: { text: '眾掌櫃齊聲保你，轉運司順勢反查對家，你大獲全勝。', resourceDelta: { CASH: 65, REP: 18 }, statDelta: { SOC: 3 } },
              SUCCESS: { text: '行會出面穩住局面，對家不敢再逼，此關平安渡過。', resourceDelta: { CASH: 30, REP: 10 } },
              FAIL: { text: '眾掌櫃觀望不前，你孤軍應戰遭堂官訓斥。', resourceDelta: { CASH: -55, REP: -10, SAN: -8 } }
            }
          },
          {
            id: 'boss-mid-mm-1-c',
            label: '繳納保證金換緩查',
            styleTag: '人情',
            choiceKind: 'GATED',
            requiredMinCash: 80,
            costDelta: { CASH: -45 },
            outcomes: {
              SUCCESS: { text: '你豪擲銀兩辦妥官府保釋與復核，雖損現銀卻穩穩保位。', resourceDelta: { REP: 10, SAN: 4 } },
              FAIL: { text: '保銀花出後仍有小吏刁難，所幸大局無礙。', resourceDelta: { REP: 2, SAN: -4 } }
            }
          }
        ]
      },
      {
        id: 'boss-mid-mm-2',
        scenarioId,
        title: '小限試煉・夜火搶貨',
        category: 'BLACK_SWAN',
        palaceAffinity: ['疾厄宮', '遷移宮'],
        isBossStage: true,
        once: true,
        body: '查帳風波未平，碼頭倉庫子夜突燃大火，風勢直撲內庫絲綢與藥材。夥計驚呼四起，火場濃煙滾滾，你必須立刻決斷如何保全核心根基。',
        choices: [
          {
            id: 'boss-mid-mm-2-a',
            label: '親帶護院衝火搶帳',
            styleTag: '硬剛',
            choiceKind: 'CHECK',
            checkStat: 'WIL',
            difficulty: 68,
            outcomes: {
              CRIT: { text: '你衝入火場搶出總契與大半名貨，眾夥計自此死心塌地。', resourceDelta: { CASH: 45, REP: 16, HP: -4 }, statDelta: { WIL: 3 } },
              SUCCESS: { text: '帳契與核心貨物安然救出，只燒損幾捆外倉粗布。', resourceDelta: { CASH: 15, REP: 8, HP: -6 } },
              FAIL: { text: '濃煙嗆身且搶救不及，損失沉重，氣血亦大傷。', resourceDelta: { CASH: -50, HP: -14, SAN: -8 } }
            }
          },
          {
            id: 'boss-mid-mm-2-b',
            label: '拆毀連廊果斷隔離',
            styleTag: '巧思',
            choiceKind: 'CHECK',
            checkStat: 'DEC',
            difficulty: 64,
            outcomes: {
              CRIT: { text: '你當機立斷切斷火路，鄰鋪亦感念恩情送上重禮。', resourceDelta: { CASH: 40, REP: 15 }, statDelta: { DEC: 2 } },
              SUCCESS: { text: '火勢被牢牢鎖在外倉，沈記主力基業紋絲未動。', resourceDelta: { CASH: 20, REP: 6 } },
              FAIL: { text: '風向驟變，火星躍過連廊，內倉仍損毀半數。', resourceDelta: { CASH: -55, SAN: -10 } }
            }
          },
          {
            id: 'boss-mid-mm-2-c',
            label: '重賞鄉勇徹夜救火',
            styleTag: '穩健',
            choiceKind: 'DETERMINISTIC',
            costDelta: { CASH: -35 },
            outcomes: {
              SUCCESS: { text: '數十名鄉勇聞賞奮力撲救，黎明前大火熄滅，根基盡保。', resourceDelta: { REP: 10, HP: -4 } },
              FAIL: { text: '火勢雖滅，仍損耗不少現銀與體力。', resourceDelta: { HP: -8 } }
            }
          }
        ]
      }
    ];
  }

  if (scenarioId === 'cyber-2099') {
    return [
      {
        id: 'boss-mid-cy-1',
        scenarioId,
        title: '小限試煉・數據清算夜',
        category: 'KARMA_TRIAL',
        palaceAffinity: ['官祿宮', '財帛宮'],
        isBossStage: true,
        once: true,
        body: '第四年年底，九龍聯合稽查署鎖定你的地下算力叢集，要求二十四小時內交出所有客戶命盤密鑰，否則凍結帳戶並撤銷生存權限。霓虹雨幕下，這是站穩腳跟的第一關。',
        choices: [
          {
            id: 'boss-mid-cy-1-a',
            label: '架設假節點誘敵驗證',
            styleTag: '巧思',
            choiceKind: 'CHECK',
            checkStat: 'DEC',
            difficulty: 66,
            outcomes: {
              CRIT: { text: '稽查系統反遭你的蜜罐困住，你不僅無罪還套出對方漏洞賣了高價。', resourceDelta: { CASH: 55, REP: 14 }, statDelta: { DEC: 2 } },
              SUCCESS: { text: '假數據漂亮瞞過自動審核，密鑰完整保存，危機暫解。', resourceDelta: { CASH: 25, REP: 8 } },
              FAIL: { text: '追蹤演算法抓出異常封包，帳戶被劃扣罰款。', resourceDelta: { CASH: -45, SAN: -8, REP: -6 } }
            }
          },
          {
            id: 'boss-mid-cy-1-b',
            label: '高調直播反控濫權',
            styleTag: '豪賭',
            choiceKind: 'CHECK',
            checkStat: 'SOC',
            difficulty: 72,
            outcomes: {
              CRIT: { text: '百萬市民湧入直播間聲援，稽查署被迫連夜撤令並賠償損失。', resourceDelta: { CASH: 65, REP: 18 }, statDelta: { SOC: 3 } },
              SUCCESS: { text: '輿論逼使上層暫緩封查，你成功站穩地下命理第一線。', resourceDelta: { CASH: 20, REP: 12 } },
              FAIL: { text: '直播訊號遭切斷，反而被加控散播謠言罪名。', resourceDelta: { CASH: -50, REP: -10, SAN: -10 } }
            }
          },
          {
            id: 'boss-mid-cy-1-c',
            label: '購買巨企合規保護傘',
            styleTag: '人情',
            choiceKind: 'GATED',
            requiredMinCash: 80,
            costDelta: { CASH: -45 },
            outcomes: {
              SUCCESS: { text: '巨企法務一通加密通訊直接結案，你的伺服器獲得半年豁免。', resourceDelta: { REP: 10, SAN: 4 } },
              FAIL: { text: '保護傘生效慢了一步，仍損失少量手續費。', resourceDelta: { SAN: -4 } }
            }
          }
        ]
      },
      {
        id: 'boss-mid-cy-2',
        scenarioId,
        title: '小限試煉・神經突波風暴',
        category: 'BLACK_SWAN',
        palaceAffinity: ['疾厄宮', '遷移宮'],
        isBossStage: true,
        once: true,
        body: '稽查剛過，全城義體頻段突遭電磁脈衝襲擊，你的腦機陣列溫度飆紅。若此刻強行斷網會遺失整年客戶星圖；若硬扛下去則可能燒毀神經迴路。',
        choices: [
          {
            id: 'boss-mid-cy-2-a',
            label: '硬扛高燒手動導流',
            styleTag: '硬剛',
            choiceKind: 'CHECK',
            checkStat: 'WIL',
            difficulty: 68,
            outcomes: {
              CRIT: { text: '你在極限疼痛中完成無損導流，演算法還藉突波進化一階。', resourceDelta: { CASH: 45, REP: 14, HP: -4 }, statDelta: { WIL: 3 } },
              SUCCESS: { text: '主機驚險降溫，全部客戶數據保住，你只需躺兩日緩神。', resourceDelta: { CASH: 20, REP: 8, HP: -6 } },
              FAIL: { text: '突波逆衝腦神經，你昏迷半日並燒毀數顆關鍵模組。', resourceDelta: { CASH: -50, HP: -14, SAN: -10 } }
            }
          },
          {
            id: 'boss-mid-cy-2-b',
            label: '切入冷卻池重新路由',
            styleTag: '巧思',
            choiceKind: 'CHECK',
            checkStat: 'FIN',
            difficulty: 64,
            outcomes: {
              CRIT: { text: '低溫路由零損耗過關，順便租出備援算力大賺一筆。', resourceDelta: { CASH: 50, REP: 12 }, statDelta: { FIN: 2 } },
              SUCCESS: { text: '備援路線撐住核心系統，損失壓到最小。', resourceDelta: { CASH: 20, REP: 6 } },
              FAIL: { text: '路由延遲導致部分訂單違約，需賠償客戶損失。', resourceDelta: { CASH: -55, SAN: -8 } }
            }
          },
          {
            id: 'boss-mid-cy-2-c',
            label: '砸信用點租用離線艙',
            styleTag: '穩健',
            choiceKind: 'DETERMINISTIC',
            costDelta: { CASH: -35 },
            outcomes: {
              SUCCESS: { text: '高防禦離線艙隔絕所有雜訊，你與主機同時平安渡劫。', resourceDelta: { REP: 6, SAN: 4 } },
              FAIL: { text: '租金不菲，但核心並無大礙。', resourceDelta: { SAN: -4 } }
            }
          }
        ]
      }
    ];
  }

  return [
    {
      id: 'boss-mid-tw-1',
      scenarioId,
      title: '小限試煉・年度績效清算',
      category: 'KARMA_TRIAL',
      palaceAffinity: ['官祿宮', '財帛宮'],
      isBossStage: true,
      once: true,
      body: '第四年年末，董事會啟動無預警組織整併與預算審計。你的團隊與副業現金流同時被擺上檯面檢視，只要一個決策失誤就會被邊緣化。你打算如何守住站位？',
      choices: [
        {
          id: 'boss-mid-tw-1-a',
          label: '拿數據與損益表談判',
          styleTag: '穩健',
          choiceKind: 'CHECK',
          checkStat: 'FIN',
          difficulty: 66,
          outcomes: {
            CRIT: { text: '你的投報模型直接折服董事會，預算反增且獲得關鍵股權承諾。', resourceDelta: { CASH: 55, REP: 14 }, statDelta: { FIN: 2 } },
            SUCCESS: { text: '精準損益表穩住高層信心，團隊原封不動保留下來。', resourceDelta: { CASH: 25, REP: 8 } },
            FAIL: { text: '財務長挑出幾個假設漏洞，你的資源遭大幅削減。', resourceDelta: { CASH: -45, SAN: -8, REP: -6 } }
          }
        },
        {
          id: 'boss-mid-tw-1-b',
          label: '主動接下高難轉型案',
          styleTag: '豪賭',
          choiceKind: 'CHECK',
          checkStat: 'DEC',
          difficulty: 72,
          outcomes: {
            CRIT: { text: '你當場拍板新路線並在兩週內拿到大客戶，直接成為核心戰將。', resourceDelta: { CASH: 65, REP: 18 }, statDelta: { DEC: 3 } },
            SUCCESS: { text: '高層賞識你的魄力，順利替自己與團隊搶到關鍵位置。', resourceDelta: { CASH: 30, REP: 10 } },
            FAIL: { text: '承諾太大卻遇到阻力，整季都在替團隊擦屁股。', resourceDelta: { CASH: -50, REP: -10, SAN: -8 } }
          }
        },
        {
          id: 'boss-mid-tw-1-c',
          label: '自掏顧問費補齊缺口',
          styleTag: '人情',
          choiceKind: 'GATED',
          requiredMinCash: 80,
          costDelta: { CASH: -45 },
          outcomes: {
            SUCCESS: { text: '你請外部資深顧問迅速補好架構漏洞，審計一次通過且人脈升級。', resourceDelta: { REP: 10, SAN: 4 } },
            FAIL: { text: '費用花出去後仍有些許小摩擦，所幸職位保住。', resourceDelta: { SAN: -4 } }
          }
        }
      ]
    },
    {
      id: 'boss-mid-tw-2',
      scenarioId,
      title: '小限試煉・連鎖危機應變',
      category: 'BLACK_SWAN',
      palaceAffinity: ['疾厄宮', '遷移宮'],
      isBossStage: true,
      once: true,
      body: '審計風波尚未落幕，主系統深夜當機加上大客戶揚言違約求償同時爆發。群組訊息瞬間炸鍋，你只有一夜時間把場面穩住。',
      choices: [
        {
          id: 'boss-mid-tw-2-a',
          label: '通宵帶隊親上火線',
          styleTag: '硬剛',
          choiceKind: 'CHECK',
          checkStat: 'WIL',
          difficulty: 68,
          outcomes: {
            CRIT: { text: '黎明前系統滿血復活並順手抓出陳年病灶，全公司為你起立鼓掌。', resourceDelta: { CASH: 45, REP: 16, HP: -4 }, statDelta: { WIL: 3 } },
            SUCCESS: { text: '熬過驚險一夜後危機解除，客戶撤回求償通知。', resourceDelta: { CASH: 15, REP: 8, HP: -6 } },
            FAIL: { text: '疲勞導致誤刪設定，補救時間加倍，身體也拉響警報。', resourceDelta: { CASH: -50, HP: -14, SAN: -10 } }
          }
        },
        {
          id: 'boss-mid-tw-2-b',
          label: '協調備援與分批致歉',
          styleTag: '巧思',
          choiceKind: 'CHECK',
          checkStat: 'SOC',
          difficulty: 64,
          outcomes: {
            CRIT: { text: '坦誠又專業的溝通把危機變成信任秀，客戶反而簽下續約。', resourceDelta: { CASH: 45, REP: 15 }, statDelta: { SOC: 2 } },
            SUCCESS: { text: '備援路線成功上線，客戶接受折讓方案平息風波。', resourceDelta: { CASH: 15, REP: 8 } },
            FAIL: { text: '協調出現資訊落差，大客戶轉頭取消季度訂單。', resourceDelta: { CASH: -55, SAN: -8 } }
          }
        },
        {
          id: 'boss-mid-tw-2-c',
          label: '直接啟用外包急救約',
          styleTag: '穩健',
          choiceKind: 'DETERMINISTIC',
          costDelta: { CASH: -35 },
          outcomes: {
            SUCCESS: { text: '緊急團隊迅速接管並修復當機節點，你安然保住體力與招牌。', resourceDelta: { REP: 6, SAN: 4 } },
            FAIL: { text: '支出略高，但問題如期解決。', resourceDelta: { SAN: -4 } }
          }
        }
      ]
    }
  ];
}

export function buildFinalKarmaBossEvents(scenarioId: ScenarioId, karmaPalace: string, karmaStar: string): EventCard[] {
  const worldFlavor =
    scenarioId === 'ming-merchant'
      ? { s1: '銀票擠兌與官府查封齊至', s2: '暗流敵商與朝中政敵聯手合圍', s3: '百年商道與本心執念的最終審判' }
      : scenarioId === 'cyber-2099'
        ? { s1: '全城信用凍結與算力封鎖啟動', s2: '巨企董事與黑蓮會聯手圍剿伺服器', s3: '人機命盤邊界與本心的最終定錨' }
        : { s1: '資金鏈斷裂與輿論海嘯同時引爆', s2: '資本巨鱷與昔日盟友聯手逼宮', s3: '十年得失與執念的最終定錨' };

  return [
    {
      id: `boss-final-${scenarioId}-1`,
      scenarioId,
      title: `化忌大劫・業力前兆（${karmaPalace}）`,
      category: 'KARMA_TRIAL',
      palaceAffinity: [karmaPalace, '財帛宮'],
      isBossStage: true,
      once: true,
      body: `第十年終局大劫降臨，生年${karmaStar}化忌於${karmaPalace}徹底甦醒。${worldFlavor.s1}，過往累積的資源與人脈此刻化為第一道城牆——你能否穩住陣腳？`,
      choices: [
        {
          id: 'boss-final-1-a',
          label: '砸下重本築起防波堤',
          styleTag: '穩健',
          choiceKind: 'GATED',
          requiredMinCash: 120,
          costDelta: { CASH: -60 },
          outcomes: {
            SUCCESS: { text: '你以深厚現金緩衝硬生生吃下第一波衝擊，連對手都暗自震驚。', resourceDelta: { REP: 12, SAN: 8 } },
            FAIL: { text: '現金消耗略大，但防線仍穩如泰山。', resourceDelta: { SAN: -6 } }
          }
        },
        {
          id: 'boss-final-1-b',
          label: '召聚人脈共同聯防',
          styleTag: '人情',
          choiceKind: 'GATED',
          requiredMinRep: 40,
          costDelta: { REP: -10 },
          outcomes: {
            SUCCESS: { text: '十年累積的聲望化為盾牌，四方貴人齊聲替你穩住局勢。', resourceDelta: { CASH: 20, SAN: 8 } },
            FAIL: { text: '聯防耗去些許顏面，但大劫首浪已被化解。', resourceDelta: { SAN: -6 } }
          }
        },
        {
          id: 'boss-final-1-c',
          label: '精算拆解風險正面接招',
          styleTag: '巧思',
          choiceKind: 'CHECK',
          checkStat: 'FIN',
          difficulty: 72,
          outcomes: {
            CRIT: { text: '你在風暴眼中精準對沖，反而從崩盤中撈到驚人利潤。', resourceDelta: { CASH: 75, REP: 14 }, statDelta: { FIN: 2 } },
            SUCCESS: { text: '你冷靜切斷高風險敞口，安然擋住業力前兆。', resourceDelta: { CASH: 25, REP: 8 } },
            FAIL: { text: '首波衝擊超乎預期，資金與心智同步受創。', resourceDelta: { CASH: -55, SAN: -12 } }
          }
        },
        {
          id: 'boss-final-1-d',
          label: '孤注一擲逆勢抗衡',
          styleTag: '豪賭',
          choiceKind: 'CHECK',
          checkStat: 'LUK',
          difficulty: 76,
          outcomes: {
            CRIT: { text: '奇蹟般的轉折降臨，第一重劫雲當場劈散成金光。', resourceDelta: { CASH: 90, REP: 16 }, statDelta: { LUK: 3 } },
            SUCCESS: { text: '險中求勝，你硬生生從縫隙裡鑽出活路。', resourceDelta: { CASH: 35, REP: 10 } },
            FAIL: { text: '賭運未到，第一劫便重重敲響警鐘。', resourceDelta: { CASH: -65, HP: -10, SAN: -10 } }
          }
        }
      ]
    },
    {
      id: `boss-final-${scenarioId}-2`,
      scenarioId,
      title: `化忌大劫・破局博弈（${karmaPalace}）`,
      category: 'KARMA_TRIAL',
      palaceAffinity: [karmaPalace, '官祿宮'],
      isBossStage: true,
      once: true,
      body: `第一浪未歇，更猛烈的第二劫殺到！${worldFlavor.s2}，所有退路被徹底封死。現在正是動用本命星術、天機介入與流派底牌的生死一戰！`,
      choices: [
        {
          id: 'boss-final-2-a',
          label: '掀桌強破死局正面對決',
          styleTag: '硬剛',
          choiceKind: 'CHECK',
          checkStat: 'DEC',
          difficulty: 76,
          outcomes: {
            CRIT: { text: '你一擊擊穿敵方核心弱點，滿堂震撼，大局瞬間逆轉。', resourceDelta: { CASH: 95, REP: 20 }, statDelta: { DEC: 3 } },
            SUCCESS: { text: '你憑果斷手腕拆穿合圍陷阱，成功撕開第二重劫網。', resourceDelta: { CASH: 40, REP: 12 } },
            FAIL: { text: '反擊被提前識破，代價慘重但你仍站著迎向最終劫。', resourceDelta: { CASH: -60, HP: -12, SAN: -10 } }
          }
        },
        {
          id: 'boss-final-2-b',
          label: '借力打力離間各方',
          styleTag: '巧思',
          choiceKind: 'CHECK',
          checkStat: 'SOC',
          difficulty: 74,
          outcomes: {
            CRIT: { text: '你的三言兩語引爆對手內鬨，敵陣不攻自破且利益盡歸於你。', resourceDelta: { CASH: 85, REP: 22 }, statDelta: { SOC: 3 } },
            SUCCESS: { text: '盟友倒戈、敵營鬆動，你驚險瓦解這場聯手圍剿。', resourceDelta: { CASH: 35, REP: 14 } },
            FAIL: { text: '話術失靈反遭圍攻，聲望與心智皆受重挫。', resourceDelta: { REP: -14, SAN: -14 } }
          }
        },
        {
          id: 'boss-final-2-c',
          label: '壓上全副身家做最終對賭',
          styleTag: '豪賭',
          choiceKind: 'CHECK',
          checkStat: 'FIN',
          difficulty: 78,
          outcomes: {
            CRIT: { text: '你精準反殺對手槓桿，一戰奠定十年傳奇的資本巔峰。', resourceDelta: { CASH: 120, REP: 18 }, statDelta: { FIN: 3 } },
            SUCCESS: { text: '驚心動魄的對賭終究由你勝出，對家黯然退場。', resourceDelta: { CASH: 65, REP: 12 } },
            FAIL: { text: '對賭差了臨門一腳，資產大幅縮水。', resourceDelta: { CASH: -80, SAN: -12 } }
          }
        }
      ]
    },
    {
      id: `boss-final-${scenarioId}-3`,
      scenarioId,
      title: `化忌大劫・命運定錨（${karmaPalace}）`,
      category: 'KARMA_TRIAL',
      palaceAffinity: [karmaPalace, '命宮'],
      isBossStage: true,
      once: true,
      body: `萬籟俱寂，${karmaStar}化忌的虛影直視你的雙眼。${worldFlavor.s3}——不再是錢或頭銜，而是問你這十年究竟有沒有白活。定下心錨，寫出屬於自己的最後一筆！`,
      choices: [
        {
          id: 'boss-final-3-a',
          label: '以不屈意志直面化忌',
          styleTag: '硬剛',
          choiceKind: 'CHECK',
          checkStat: 'WIL',
          difficulty: 74,
          outcomes: {
            CRIT: { text: '化忌長嘯碎裂為漫天星雨，你的命盤徹底超脫束縛，逆天改命！', resourceDelta: { CASH: 60, REP: 20, SAN: 14, HP: 10 }, statDelta: { WIL: 3 } },
            SUCCESS: { text: '你直視所有缺憾而不退縮，化忌低頭退散，命運正式定錨。', resourceDelta: { CASH: 30, REP: 14, SAN: 10 } },
            FAIL: { text: '心緒一度動搖，你雖撐過最終審判卻留下深深餘悸。', resourceDelta: { SAN: -16, HP: -10 } }
          }
        },
        {
          id: 'boss-final-3-b',
          label: '託付氣運與天對弈一子',
          styleTag: '秘策',
          choiceKind: 'CHECK',
          checkStat: 'LUK',
          difficulty: 75,
          outcomes: {
            CRIT: { text: '最後一子竟成絕殺，天象倒轉為你加冕，史書留下逆天之名！', resourceDelta: { CASH: 85, REP: 20, SAN: 12 }, statDelta: { LUK: 3 } },
            SUCCESS: { text: '險勝半目，星盤亮起清輝，你帶着微笑迎向十年終章。', resourceDelta: { CASH: 40, REP: 12, SAN: 8 } },
            FAIL: { text: '氣運差之毫釐，你勉強倖存卻未能奪回全部主導權。', resourceDelta: { CASH: -40, SAN: -14 } }
          }
        },
        {
          id: 'boss-final-3-c',
          label: '斷捨執念順流決斷',
          styleTag: '穩健',
          choiceKind: 'CHECK',
          checkStat: 'DEC',
          difficulty: 70,
          outcomes: {
            CRIT: { text: '放下即擁有，你在極致清明中看穿所有得失，光芒貫穿十年命軌。', resourceDelta: { CASH: 50, REP: 18, SAN: 16 }, statDelta: { DEC: 3 } },
            SUCCESS: { text: '你果斷放下不屬於自己的重擔，心神澄澈地走出大劫陰影。', resourceDelta: { CASH: 20, REP: 12, SAN: 12 } },
            FAIL: { text: '臨門猶豫讓餘波刮傷了元氣，但你終於活過了這十年。', resourceDelta: { SAN: -12, REP: -6 } }
          }
        }
      ]
    }
  ];
}
