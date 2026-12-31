// Jim's fare trip — 擴充功能模組
// 1. 多國常用旅遊句子大字卡 + 即時翻譯（支援泰文、日文、韓文、越南文、英文，隨城市自動切換）
// 2. 各地熱門必買／社群推薦（隨目的地自動切換，無泰國文案殘留）
// 3. 叫車估價對照工具（Grab / Bolt / inDrive，依即時匯率換算台幣）

(function () {
  "use strict";

  const REGION_TO_LANG = {
    thailand: "th",
    japan: "ja",
    korea: "ko",
    sea: "vi",
    china: "en",
    taiwan: "en",
    longhaul: "en"
  };

  function getLangForDest(dest) {
    if (!dest) return "th";
    if (dest.country === "越南") return "vi";
    if (dest.country === "泰國") return "th";
    if (dest.country === "日本") return "ja";
    if (dest.country === "韓國") return "ko";
    return REGION_TO_LANG[dest.region] || "en";
  }

  const LANG_META = {
    th: { label: "泰文 ภาษาไทย", shortLabel: "泰文", speech: "th-TH", pairTo: "th", flag: "🇹🇭" },
    ja: { label: "日文 日本語", shortLabel: "日文", speech: "ja-JP", pairTo: "ja", flag: "🇯🇵" },
    ko: { label: "韓文 한국어", shortLabel: "韓文", speech: "ko-KR", pairTo: "ko", flag: "🇰🇷" },
    vi: { label: "越南文 Tiếng Việt", shortLabel: "越南文", speech: "vi-VN", pairTo: "vi", flag: "🇻🇳" },
    en: { label: "英文 English", shortLabel: "英文", speech: "en-US", pairTo: "en", flag: "🌐" }
  };

  const PHRASES = {
    th: [
      { zh: "這個多少錢？", local: "อันนี้ราคาเท่าไหร่ครับ/ค่ะ", pron: "An-ni ra-kha thao-rai" },
      { zh: "可以便宜一點嗎？", local: "ลดหน่อยได้ไหมครับ/ค่ะ", pron: "Lot noi dai mai" },
      { zh: "不要辣", local: "ไม่เผ็ด", pron: "Mai phet" },
      { zh: "微辣就好", local: "เผ็ดน้อย", pron: "Phet noi" },
      { zh: "不要香菜", local: "ไม่ใส่ผักชี", pron: "Mai sai phak chi" },
      { zh: "廁所在哪裡？", local: "ห้องน้ำอยู่ที่ไหนครับ/ค่ะ", pron: "Hong-nam yu thi-nai" },
      { zh: "買單（結帳）", local: "เช็คบิลด้วยครับ/ค่ะ", pron: "Check bin duai" },
      { zh: "請開跳錶", local: "กดมิเตอร์ด้วยครับ/ค่ะ", pron: "Kot mi-toe duai" },
      { zh: "請載我到這個地址", local: "ช่วยไปส่งที่อยู่นี้หน่อย", pron: "Chuai pai song thi-yu ni noi" },
      { zh: "謝謝", local: "ขอบคุณครับ/ค่ะ", pron: "Khop khun" }
    ],
    ja: [
      { zh: "這個多少錢？", local: "これはいくらですか？", pron: "Kore wa ikura desu ka?" },
      { zh: "不要辣", local: "辛くないようにしてください", pron: "Karakunai you ni shite kudasai" },
      { zh: "不要香菜／蔥", local: "パクチー／ネギ抜きでお願いします", pron: "Pakuchi / negi nuki de onegaishimasu" },
      { zh: "廁所在哪裡？", local: "トイレはどこですか？", pron: "Toire wa doko desu ka?" },
      { zh: "可以刷卡嗎？", local: "クレジットカードは使えますか？", pron: "Kurejitto kaado wa tsukaemasu ka?" },
      { zh: "請給我結帳", local: "お会計をお願いします", pron: "Okaikei o onegaishimasu" },
      { zh: "可以免稅嗎？", local: "免税できますか？", pron: "Menzei dekimasu ka?" },
      { zh: "請載我到這個地址", local: "この住所までお願いします", pron: "Kono juusho made onegaishimasu" },
      { zh: "謝謝", local: "ありがとうございます", pron: "Arigatou gozaimasu" }
    ],
    ko: [
      { zh: "這個多少錢？", local: "이거 얼마예요?", pron: "Igeo eolmayeyo?" },
      { zh: "可以便宜一點嗎？", local: "조금 깎아주세요", pron: "Jogeum kkakka juseyo" },
      { zh: "不要辣", local: "안 맵게 해주세요", pron: "An maepge haejuseyo" },
      { zh: "不要香菜／蔥", local: "고수/파 빼주세요", pron: "Gosu/pa ppaejuseyo" },
      { zh: "廁所在哪裡？", local: "화장실이 어디예요?", pron: "Hwajangsiri eodiyeyo?" },
      { zh: "請給我結帳", local: "계산해 주세요", pron: "Gyesanhae juseyo" },
      { zh: "可以刷卡嗎？", local: "카드 돼요?", pron: "Kadeu dwaeyo?" },
      { zh: "請載我到這個地址", local: "이 주소로 가주세요", pron: "I jusoro gajuseyo" },
      { zh: "謝謝", local: "감사합니다", pron: "Gamsahamnida" }
    ],
    vi: [
      { zh: "這個多少錢？", local: "Cái này bao nhiêu tiền?", pron: "Gai nay bao nyieu tien?" },
      { zh: "可以便宜一點嗎？", local: "Bớt chút được không?", pron: "Bot chut duoc khong?" },
      { zh: "不要辣", local: "Không cay", pron: "Khong cai" },
      { zh: "不要香菜", local: "Không rau mùi / ngò", pron: "Khong rau mui" },
      { zh: "廁所在哪裡？", local: "Nhà vệ sinh ở đâu?", pron: "Nya ve sinh o dau?" },
      { zh: "請結帳", local: "Tính tiền giúp tôi", pron: "Tinh tien giup toi" },
      { zh: "請開跳錶", local: "Vui lòng bật đồng hồ tính tiền", pron: "Vui long bat dong ho" },
      { zh: "請載我到這個地址", local: "Cho tôi đến địa chỉ này", pron: "Cho toi den dia chi nay" },
      { zh: "謝謝", local: "Cảm ơn", pron: "Cam on" }
    ],
    en: [
      { zh: "這個多少錢？", local: "How much is this?", pron: "" },
      { zh: "可以便宜一點嗎？", local: "Could you give me a better price?", pron: "" },
      { zh: "不要辣", local: "No spicy, please.", pron: "" },
      { zh: "不要香菜", local: "No cilantro / coriander, please.", pron: "" },
      { zh: "廁所在哪裡？", local: "Where is the restroom?", pron: "" },
      { zh: "請幫我結帳", local: "Check, please.", pron: "" },
      { zh: "可以刷卡嗎？", local: "Do you accept credit cards?", pron: "" },
      { zh: "請載我到這個地址", local: "Please take me to this address.", pron: "" },
      { zh: "謝謝", local: "Thank you very much.", pron: "" }
    ]
  };

  // 各地熱門必買／社群激推清單
  const TRENDING_BUY = {
    BKK: [
      { name: "即食燕窩飲", tag: "7-11 必掃", note: "超商冰櫃人氣王，CP 值高，送長輩或自己喝都適合。" },
      { name: "西瓜涼糖 / 薄荷糖", tag: "脆熱門", note: "酸甜涼感口味，輕巧好塞行李箱，適合分送同事。" },
      { name: "杜拜巧克力", tag: "話題甜點", note: "近期社群超夯開心果脆皮巧克力，百貨與超市常缺貨。" },
      { name: "手標泰式奶茶粉", tag: "經典必買", note: "紅色鐵罐經典原味，回家也能煮出正宗泰奶。" },
      { name: "皇家蜂蜜條", tag: "國民伴手禮", note: "擠壓軟管包裝不沾手，價格親民好攜帶。" },
      { name: "小老闆海苔 / 大哥花生豆", tag: "零食囤貨", note: "口味齊全，Big C 大包裝最划算。" }
    ],
    CNX: [
      { name: "手標泰奶與泰北咖啡豆", tag: "清邁必買", note: "清邁烘焙咖啡豆香氣厚實，價格超親民。" },
      { name: "果乾（芒果乾／榴槤乾）", tag: "伴手禮", note: "瓦洛洛市場試吃後再買最安心。" },
      { name: "草本鼻通／青草藥膏", tag: "隨身小物", note: "醒腦又適合送禮，藥局與夜市價格透明。" },
      { name: "燕窩飲 & 西瓜涼糖", tag: "7-11 必掃", note: "超商隨時買得到，行李空間好分配。" }
    ],
    HKT: [
      { name: "椰子脆片 & 芒果乾", tag: "海島零食", note: "機場與 Big C 都有大包裝組合。" },
      { name: "皇家蜂蜜條", tag: "國民必買", note: "方便攜帶不漏液。" },
      { name: "防曬乳 & 蘆薈膠", tag: "當地現買", note: "泰國超商小包裝超方便。" }
    ],
    NRT: [
      { name: "NewYork Perfect Cheese", tag: "脆熱門", note: "東京站排隊名店，起司奶油脆餅送禮超有面子。" },
      { name: "Sugar Butter Tree", tag: "經典甜點", note: "季節限定口味多，機場免稅區很好買。" },
      { name: "藥妝熱銷（EVE／大正／合利他命）", tag: "藥妝必囤", note: "記得比較免稅門檻與優惠券。" },
      { name: "Tokyo Banana 聯名款", tag: "親子人氣", note: "寶可夢／迪士尼聯名包裝超討喜。" }
    ],
    KIX: [
      { name: "551 蓬萊肉包", tag: "關西必吃", note: "當地人氣王，可現場熱吃或帶冷藏禮盒。" },
      { name: "Rikuro 老爺爺起司蛋糕", tag: "排隊名物", note: "出爐搖鈴超療癒，口感蓬鬆。" },
      { name: "抹茶甜點（宇治／祇園辻利）", tag: "伴手禮", note: "抹茶捲與餅乾非常受歡迎。" },
      { name: "呼吸巧克力", tag: "大阪限定", note: "提拉米蘇與抹茶杏仁口味超涮嘴。" }
    ],
    OKA: [
      { name: "紅芋塔（御菓子御殿）", tag: "沖繩經典", note: "紫薯香氣濃郁，烤過更好吃。" },
      { name: "雪鹽金楚糕 / 雪鹽夾心餅", tag: "鹹甜必買", note: "國際通與機場免稅都能輕鬆掃貨。" },
      { name: "黑糖與泡盛辣油", tag: "在地風味", note: "適合料理或當辦公室伴手禮。" },
      { name: " Orion 啤酒周邊 T 恤", tag: "話題必買", note: "親子裝與限量款超受歡迎。" }
    ],
    ICN: [
      { name: "Olive Young 保養面膜／棉片", tag: "脆熱門", note: "韓國藥妝一哥，常有 1+1 優惠組合。" },
      { name: "HBAF 調味杏仁果", tag: "零食必囤", note: "蜂蜜奶油、芥末、玉米口味最熱銷。" },
      { name: "廣藏市場棉被／在地香氛", tag: "質感戰利品", note: "真空壓縮後就能塞進行李箱。" },
      { name: "Binch / 烏龜餅乾", tag: "超商人氣", note: "玉米濃湯與巧克力口味大人小孩都愛。" }
    ],
    PUS: [
      { name: "魚餅禮盒（古來思）", tag: "釜山代表", note: "真空包裝款方便帶回台灣。" },
      { name: "釜山甘川洞文創明信片", tag: "紀念品", note: "很有在地特色的可愛插畫。" },
      { name: "Olive Young 彩妝保養", tag: "必逛必買", note: "西面與南浦洞店面品項齊全。" }
    ],
    CJU: [
      { name: "濟州柑橘巧克力／果汁", tag: "海島經典", note: "東門市場與免稅店都能試吃選購。" },
      { name: "濟州限定石頭爺爺餅乾", tag: "可愛伴手禮", note: "造型討喜適合親子旅遊紀念。" },
      { name: "Osulloc 綠茶抹醬與茶包", tag: "人氣王", note: "綠茶牛奶醬非常搶手。" }
    ],
    SGN: [
      { name: "帶皮鹹烤腰果", tag: "越南必買", note: "安東市場或超市購買，酥脆香濃。" },
      { name: "Marou 手工黑巧克力", tag: "質感甜點", note: "越南產可可獲獎無數，包裝超美。" },
      { name: "G7 / 中原滴漏咖啡", tag: "經典囤貨", note: "價格實惠，送人自用兩相宜。" },
      { name: "法國麵包脆餅 / 越南河粉包", tag: "超市必掃", note: "還原度高，行李重量輕。" }
    ],
    HAN: [
      { name: "蓮子茶與綠豆糕", tag: "北越經典", note: "配茶剛剛好，古街老店選擇多。" },
      { name: "帶皮腰果 & 咖啡豆", tag: "必買伴手禮", note: "可搭配蛋咖啡體驗。" },
      { name: "藤編包與刺繡小物", tag: "手作風", note: "還劍湖周邊小店超好逛。" }
    ],
    DAD: [
      { name: "腰果與芒果乾", tag: "漢市場必買", note: "記得比價與確認封口完整。" },
      { name: "Marou / Alluvia 巧克力", tag: "質感禮盒", note: "水果風味巧克力很有特色。" },
      { name: "會安燈籠小物", tag: "紀念品", note: "摺疊式設計好攜帶。" }
    ],
    PVG: [
      { name: "國際飯店蝴蝶酥", tag: "上海經典", note: "奶香酥脆，老字號排隊必買。" },
      { name: "大白兔奶糖聯名款", tag: "懷舊話題", note: "多種新口味禮盒很好送人。" },
      { name: "上海迪士尼限定周邊", tag: "親子必搶", note: "玲娜貝兒與達菲家族超受歡迎。" }
    ],
    PEK: [
      { name: "稻香村京八件糕點", tag: "北京老字號", note: "記得認明「三禾」標誌門市。" },
      { name: "故宮文創小物", tag: "質感紀念", note: "書籤、膠帶與日曆設計極美。" },
      { name: "北京御食園果脯", tag: "在地零食", note: "酸甜開胃，機場與超市方便買。" }
    ],
    HKG: [
      { name: "珍妮曲奇小熊餅乾", tag: "香港必排", note: "牛油香味超濃郁，上環／尖沙咀分店購買。" },
      { name: "檸檬王甘草檸檬", tag: "老字號", note: "開胃生津，是內行人最愛。" },
      { name: "德成號 / 奇華蛋捲", tag: "送禮首選", note: "經典鐵盒裝不易碎。" }
    ],
    SIN: [
      { name: "TWG / Bacha 精品茶與咖啡", tag: "質感首選", note: "機場免稅店品項齊全，送禮超體面。" },
      { name: "咸蛋魚皮（Irvins）", tag: "脆熱門", note: "鹹香涮嘴，一直是人氣王。" },
      { name: "班蘭戚風蛋糕", tag: "必吃必帶", note: "Bengawan Solo 綠色斑蘭蛋糕香氣迷人。" }
    ],
    KUL: [
      { name: "OldTown / 益昌白咖啡", tag: "經典必買", note: "香濃順口，超商價格超甜。" },
      { name: "Beryl's 提拉米蘇巧克力", tag: "在地名產", note: "杏仁與提拉米蘇口味最熱銷。" },
      { name: "肉骨茶藥材包（A1）", tag: "煮夫煮婦最愛", note: "回家也能簡單燉出南洋風味。" }
    ]
  };

  // 叫車估價資料（單位：當地貨幣，含區間 [min, max]）
  const RIDE_DATA = {
    BKK: {
      currency: "THB",
      routes: [
        { from: "素凡納布機場 (BKK)", to: "Asok / Sukhumvit 市區", km: "28 km", grab: [320, 480], bolt: [230, 360], indrive: [210, 330], tip: "機場排隊計程車另收 50 泰銖機場費與過路費（約 75 泰銖）。" },
        { from: "廊曼機場 (DMK)", to: "Siam / 水門商圈", km: "24 km", grab: [280, 420], bolt: [200, 320], indrive: [185, 290], tip: "尖峰時段建議走高架收費道避開塞車。" },
        { from: "Siam 商圈", to: "鄭王廟 / 大皇宮", km: "6 km", grab: [110, 170], bolt: [80, 130], indrive: [75, 120], tip: "也可搭 BTS 轉昭披耶河渡輪，尖峰時段更準時。" },
        { from: "Asok 商圈", to: "恰圖恰週末市集", km: "9 km", grab: [150, 230], bolt: [110, 170], indrive: [100, 160], tip: "傍晚離場人潮多，Bolt／inDrive 偶爾需加價較易叫到車。" },
        { from: "Siam 商圈", to: "ICONSIAM 暹羅天地", km: "7 km", grab: [130, 200], bolt: [95, 150], indrive: [90, 140], tip: "去回可搭免費或付費接駁船體驗河景。" }
      ]
    },
    CNX: {
      currency: "THB",
      routes: [
        { from: "清邁機場 (CNX)", to: "古城區 / 塔佩門", km: "5 km", grab: [120, 180], bolt: [80, 120], indrive: [75, 115], tip: "清邁機場離市區非常近，15 分鐘內可抵達。" },
        { from: "清邁機場 (CNX)", to: "尼曼區 Nimman", km: "6 km", grab: [130, 190], bolt: [85, 130], indrive: [80, 120], tip: "Bolt 通常最便宜，尖峰時間兩款 App 可同時比價。" },
        { from: "古城區", to: "雙龍寺（素帖山）", km: "16 km", grab: [280, 420], bolt: [200, 320], indrive: [180, 280], tip: "上山路況彎多，回程建議先和司機確認等待或搭雙條車。" }
      ]
    },
    SGN: {
      currency: "VND",
      routes: [
        { from: "新山一機場 (SGN)", to: "第一郡 / 濱城市場", km: "8 km", grab: [110000, 170000], bolt: [95000, 145000], indrive: [85000, 135000], tip: "請直接於 Grab App 內選取官方接機點，切勿理會航廈外攬客司機。" },
        { from: "第一郡", to: "第二郡草田（Thao Dien）", km: "7 km", grab: [90000, 140000], bolt: [80000, 125000], indrive: [75000, 115000], tip: "下班時間易塞車，建議提早出發。" },
        { from: "濱城市場", to: "粉紅教堂（新定教堂）", km: "3 km", grab: [45000, 75000], bolt: [38000, 65000], indrive: [35000, 60000], tip: "短程也可試試 GrabBike（單人）。" }
      ]
    },
    HAN: {
      currency: "VND",
      routes: [
        { from: "內排機場 (HAN)", to: "還劍湖 / 三十六古街", km: "28 km", grab: [280000, 380000], bolt: [240000, 330000], indrive: [220000, 310000], tip: "建議選擇含過路費的固定價方案。" },
        { from: "還劍湖", to: "西湖區（鎮國寺）", km: "5 km", grab: [65000, 100000], bolt: [55000, 85000], indrive: [50000, 80000], tip: "尖峰時段機車與汽車都較壅塞。" }
      ]
    },
    DAD: {
      currency: "VND",
      routes: [
        { from: "峴港機場 (DAD)", to: "美溪沙灘飯店區", km: "6 km", grab: [75000, 120000], bolt: [65000, 105000], indrive: [60000, 95000], tip: "峴港機場離海邊僅約 15 分鐘，非常方便。" },
        { from: "峴港市區", to: "會安古鎮", km: "28 km", grab: [320000, 440000], bolt: [270000, 380000], indrive: [250000, 350000], tip: "多人同行包車來回通常更划算。" },
        { from: "美溪沙灘", to: "巴拿山纜車站", km: "38 km", grab: [380000, 520000], bolt: [330000, 450000], indrive: [300000, 420000], tip: "回程訊號或車較少，建議直接談好來回包車。" }
      ]
    },
    KUL: {
      currency: "MYR",
      routes: [
        { from: "吉隆坡機場 (KLIA)", to: "KLCC 雙子星 / 武吉免登", km: "58 km", grab: [65, 95], bolt: [58, 85], indrive: [55, 80], tip: "另需留意過路費，單人也可比較 KLIA Ekspres 機場快線。" },
        { from: "武吉免登", to: "黑風洞", km: "14 km", grab: [22, 35], bolt: [18, 30], indrive: [16, 28], tip: "建議上午前往避開烈日與午後雷陣雨。" }
      ]
    },
    DPS: {
      currency: "IDR",
      routes: [
        { from: "峇里島機場 (DPS)", to: "水明漾 / 倉古", km: "12 km", grab: [120000, 200000], bolt: [110000, 180000], indrive: [100000, 165000], tip: "機場外較塞車，建議預留 45–60 分鐘。" },
        { from: "峇里島機場 (DPS)", to: "烏布市區", km: "36 km", grab: [320000, 460000], bolt: [280000, 410000], indrive: [260000, 380000], tip: "長程移動建議事先預約包車司機。" }
      ]
    },
    MNL: {
      currency: "PHP",
      routes: [
        { from: "馬尼拉機場 (MNL)", to: "BGC 博尼法西奧", km: "10 km", grab: [280, 450], bolt: [240, 390], indrive: [220, 360], tip: "強烈建議僅使用 Grab App 叫車，避開路邊無錶喊價。" },
        { from: "馬尼拉機場 (MNL)", to: "馬卡蒂 Makati", km: "9 km", grab: [260, 420], bolt: [220, 360], indrive: [200, 330], tip: "塞車時段車資與車程都會大幅拉長。" }
      ]
    }
  };

  const NON_GRAB_TIPS = {
    japan: "日本主流叫車 App 為 **GO Taxi** 與 **Uber**；一般建議優先使用地鐵／JR，機場往返可搭配 Skyliner、Haruka 或利木津巴士更省錢。",
    korea: "韓國建議使用 **Kakao T**（支援外國信用卡）或 **Uber (UT)**；地鐵與機場快線 AREX 準時且便宜，搭配 Naver Map 查路線最準。",
    china: "中國大陸主流叫車為 **滴滴出行**（可於支付寶／微信內直接使用）與 **高德打車**，費用透明，建議避開無牌黑車。",
    taiwan: "台灣可使用 **Uber**、**LINE GO**、**55688 台灣大車隊** 或直接搭乘捷運與高鐵。",
    longhaul: "歐美紐澳與中東建議使用 **Uber** 或當地計程車 App（如倫敦 FreeNow、杜拜 Careem），並留意機場夜間加成與小費規範。"
  };

  let currentLang = "th";
  let lastDestCode = "BKK";
  let currentRateFn = () => 1;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtLocal(val, cur) {
    return `${Math.round(val).toLocaleString("zh-Hant-TW")} ${cur}`;
  }

  function fmtTwd(val) {
    return `NT$${Math.round(val).toLocaleString("zh-Hant-TW")}`;
  }

  // ---- 渲染「熱門必買」 ----
  function renderTrending(dest) {
    const titleEl = document.getElementById("trendingTitle");
    const subEl = document.getElementById("trendingSubtitle");
    const gridEl = document.getElementById("trendingGrid");
    if (!gridEl) return;

    const items = TRENDING_BUY[dest.code] || [
      { name: `${dest.name}經典在地零食`, tag: "伴手禮", note: `前往 ${dest.name} 大型超市或機場免稅店即可輕鬆挑選。` },
      { name: `${dest.country}人氣美妝與藥妝`, tag: "熱銷品", note: "建議出發前查好免稅門檻並留存退稅單。" },
      { name: `${dest.name}限定星巴克／文創小物`, tag: "紀念品", note: "城市杯、明信片與在地聯名款很有收藏價值。" }
    ];

    titleEl.textContent = `🔥 ${dest.flag} ${dest.name}脆熱門＆必買清單`;
    subEl.textContent = `已隨所選城市自動切換為 ${dest.name}（${dest.country}）人氣必買推薦，不用自己爬文。`;
    gridEl.innerHTML = items.map((it) => `
      <div class="tool-card trending-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <strong style="font-size:1.02rem;">${escapeHtml(it.name)}</strong>
          <span class="pill pill-orange">${escapeHtml(it.tag)}</span>
        </div>
        <p style="margin-top:8px;">${escapeHtml(it.note)}</p>
      </div>`).join("");
  }

  // ---- 渲染「叫車估價對照」 ----
  function renderRideEstimate(dest) {
    const titleEl = document.getElementById("rideTitle");
    const bodyEl = document.getElementById("rideBody");
    if (!bodyEl) return;

    const data = RIDE_DATA[dest.code];
    if (!data) {
      titleEl.textContent = `🚕 ${dest.flag} ${dest.name}叫車與交通建議`;
      const msg = (NON_GRAB_TIPS[dest.region] || NON_GRAB_TIPS.longhaul).replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
      bodyEl.innerHTML = `
        <div class="ride-fallback">
          <p style="margin:0;">${msg}</p>
          <p style="margin:8px 0 0; font-size:0.84rem; color:var(--text-soft);">提示：切換至曼谷、清邁、胡志明市、河內、峴港、吉隆坡、峇里島或馬尼拉，即可使用 <strong>Grab / Bolt / inDrive</strong> 區間比價表。</p>
        </div>`;
      return;
    }

    titleEl.textContent = `🚕 ${dest.flag} ${dest.name}叫車估價（Grab / Bolt / inDrive）`;
    const rate = currentRateFn(dest) || dest.rateToTwd || 1;

    bodyEl.innerHTML = `
      <div class="field" style="margin-bottom:12px;">
        <label for="rideRouteSelect">選擇上車地 → 目的地</label>
        <select id="rideRouteSelect">
          ${data.routes.map((r, i) => `<option value="${i}">${escapeHtml(r.from)} → ${escapeHtml(r.to)}（約 ${r.km}）</option>`).join("")}
        </select>
      </div>
      <div id="rideCompareResult"></div>`;

    const sel = document.getElementById("rideRouteSelect");
    const resultEl = document.getElementById("rideCompareResult");

    function updateRoute() {
      const r = data.routes[Number(sel.value) || 0];
      const cell = (range) => {
        const [lo, hi] = range;
        const twdLo = lo * rate;
        const twdHi = hi * rate;
        return `
          <div class="ride-app-price">${fmtLocal(lo, data.currency)} – ${fmtLocal(hi, data.currency)}</div>
          <div class="ride-app-twd">約 ${fmtTwd(twdLo)} – ${fmtTwd(twdHi)}</div>`;
      };
      resultEl.innerHTML = `
        <div class="ride-grid">
          <div class="ride-box ride-grab">
            <div class="ride-app-name">Grab</div>
            ${cell(r.grab)}
            <div class="ride-app-note">車多、定位準、可刷卡</div>
          </div>
          <div class="ride-box ride-bolt">
            <div class="ride-app-name">Bolt</div>
            ${cell(r.bolt)}
            <div class="ride-app-note">價格通常較便宜</div>
          </div>
          <div class="ride-box ride-indrive">
            <div class="ride-app-name">inDrive</div>
            ${cell(r.indrive)}
            <div class="ride-app-note">可自行出價議價</div>
          </div>
        </div>
        <p style="margin:10px 0 0; font-size:0.83rem; color:var(--text-soft);">💡 ${escapeHtml(r.tip)}（以上為非尖峰時段一般行情區間，已依即時匯率換算台幣）</p>`;
    }

    sel.addEventListener("change", updateRoute);
    updateRoute();
  }

  // ---- 多國翻譯小幫手（浮動按鈕 + Modal + 全螢幕大字卡 + 即時互譯） ----
  function renderPhrases() {
    const listEl = document.getElementById("transPhrasesList");
    const langSel = document.getElementById("transLangSelect");
    if (!listEl || !langSel) return;
    currentLang = langSel.value;
    const phrases = PHRASES[currentLang] || PHRASES.en;
    listEl.innerHTML = phrases.map((p, idx) => `
      <button type="button" class="phrase-card" data-phrase-idx="${idx}">
        <span class="phrase-zh">${escapeHtml(p.zh)}</span>
        <span class="phrase-local">${escapeHtml(p.local)}</span>
        ${p.pron ? `<span class="phrase-pron">${escapeHtml(p.pron)}</span>` : ""}
      </button>`).join("");

    listEl.querySelectorAll("[data-phrase-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = phrases[Number(btn.dataset.phraseIdx)];
        showBigCard(p.zh, p.local, p.pron, LANG_META[currentLang]?.speech || "en-US");
      });
    });
  }

  function showBigCard(zh, local, pron, speechLang) {
    const overlay = document.getElementById("bigCardOverlay");
    if (!overlay) return;
    document.getElementById("bigCardZh").textContent = zh;
    document.getElementById("bigCardLocal").textContent = local;
    document.getElementById("bigCardPron").textContent = pron || "";
    overlay.hidden = false;

    const speakBtn = document.getElementById("bigCardSpeak");
    speakBtn.onclick = () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(local);
        u.lang = speechLang;
        u.rate = 0.85;
        window.speechSynthesis.speak(u);
      }
    };
  }

  async function doLiveTranslate() {
    const input = document.getElementById("transInput").value.trim();
    const dir = document.getElementById("transDirection").value; // "toLocal" | "toZh"
    const outEl = document.getElementById("transOutput");
    const bigBtn = document.getElementById("transShowBig");
    const gLink = document.getElementById("transGoogleLink");
    if (!input) {
      outEl.textContent = "請先輸入要翻譯的句子。";
      bigBtn.hidden = true;
      return;
    }

    const meta = LANG_META[currentLang] || LANG_META.th;
    const fromLang = dir === "toLocal" ? "zh-TW" : meta.pairTo;
    const toLang = dir === "toLocal" ? meta.pairTo : "zh-TW";
    gLink.href = `https://translate.google.com/?sl=${fromLang}&tl=${toLang}&text=${encodeURIComponent(input)}&op=translate`;

    outEl.textContent = "翻譯中…";
    bigBtn.hidden = true;

    try {
      const apiUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(input)}&langpair=${encodeURIComponent(fromLang + "|" + toLang)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const translated = data && data.responseData ? data.responseData.translatedText : "";
      if (!translated) throw new Error("Empty translation");
      outEl.textContent = translated;
      bigBtn.hidden = false;
      bigBtn.onclick = () => {
        showBigCard(
          dir === "toLocal" ? input : translated,
          dir === "toLocal" ? translated : input,
          "",
          meta.speech
        );
      };
    } catch (_) {
      outEl.textContent = "暫時無法連線免費翻譯服務，請點下方「用 Google 翻譯開啟」。";
    }
  }

  function bindTranslatorUI() {
    const fab = document.getElementById("transFab");
    const modal = document.getElementById("transModal");
    const closeBtn = document.getElementById("btnCloseTrans");
    const langSel = document.getElementById("transLangSelect");
    const goBtn = document.getElementById("btnDoTranslate");
    const openSectionBtn = document.getElementById("btnOpenTransFromSection");
    const bigClose = document.getElementById("bigCardClose");
    const bigOverlay = document.getElementById("bigCardOverlay");

    if (langSel) {
      langSel.innerHTML = Object.entries(LANG_META)
        .map(([code, m]) => `<option value="${code}">${m.flag} ${m.label}</option>`)
        .join("");
      langSel.addEventListener("change", renderPhrases);
    }

    const open = () => {
      if (!modal) return;
      modal.hidden = false;
      renderPhrases();
    };
    if (fab) fab.addEventListener("click", open);
    if (openSectionBtn) openSectionBtn.addEventListener("click", open);
    if (closeBtn) closeBtn.addEventListener("click", () => { modal.hidden = true; });
    if (modal) modal.addEventListener("click", (e) => { if (e.target === modal) modal.hidden = true; });
    if (goBtn) goBtn.addEventListener("click", doLiveTranslate);
    if (bigClose) bigClose.addEventListener("click", () => { bigOverlay.hidden = true; });
    if (bigOverlay) bigOverlay.addEventListener("click", (e) => { if (e.target === bigOverlay) bigOverlay.hidden = true; });
  }

  // 對外暴露給 app.js，每次切換城市時自動同步
  window.JimExtras = {
    syncCity: function (dest, getRateFn) {
      if (!dest) return;
      lastDestCode = dest.code;
      if (typeof getRateFn === "function") currentRateFn = getRateFn;

      const langSel = document.getElementById("transLangSelect");
      const fab = document.getElementById("transFab");
      const newLang = getLangForDest(dest);
      currentLang = newLang;
      if (langSel) langSel.value = newLang;
      if (fab) fab.textContent = `🗣️ 翻譯小幫手（${LANG_META[newLang].shortLabel}）`;

      renderTrending(dest);
      renderRideEstimate(dest);
      renderPhrases();
    }
  };

  document.addEventListener("DOMContentLoaded", bindTranslatorUI);
})();
