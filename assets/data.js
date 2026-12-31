// Jim's fare trip — 航點資料庫、地區旅遊資訊與機票資料層
// 備註：目前預設使用內建示範票價資料，可於下方 FARE_CONFIG.apiEndpoint 串接自有後端 API。

window.FARE_CONFIG = {
  siteName: "Jim's fare trip",
  // 已串接 Travelpayouts / Aviasales Data API（Cloudflare Worker 安全代理）
  apiEndpoint: "https://jims-fare-trip-api.shin7143.workers.dev/",
  currencyUpdated: "2026-12-30（參考匯率）"
};

window.ORIGINS = [
  { code: "TPE", name: "台北桃園", city: "台北", flag: "🇹🇼" },
  { code: "KHH", name: "高雄小港", city: "高雄", flag: "🇹🇼" },
  { code: "RMQ", name: "台中清泉崗", city: "台中", flag: "🇹🇼" },
  { code: "HKG", name: "香港赤鱲角", city: "香港", flag: "🇭🇰" }
];

window.REGION_GROUPS = [
  { id: "all", label: "全部區域", icon: "🌐" },
  { id: "thailand", label: "泰國", icon: "🇹🇭" },
  { id: "japan", label: "日本", icon: "🇯🇵" },
  { id: "korea", label: "韓國", icon: "🇰🇷" },
  { id: "sea", label: "東南亞＆港澳", icon: "🌏" },
  { id: "china", label: "中國大陸", icon: "🇨🇳" },
  { id: "taiwan", label: "台灣", icon: "🇹🇼" },
  { id: "longhaul", label: "歐美紐澳＆中東", icon: "🌍" }
];

window.DESTINATIONS = [
  // 泰國
  { code: "BKK", name: "曼谷", airport: "BKK 蘇凡納布 / DMK 廊曼", country: "泰國", region: "thailand", flag: "🇹🇭", popular: true, lat: 13.7563, lon: 100.5018, currency: "THB", currencyName: "泰銖", rateToTwd: 0.94, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／扁平通用）", visa: "台灣護照享免簽停留 60 天", tempFallback: 31, budgetDaily: 1800, hotels: ["Asok / Sukhumvit（BTS/MRT 交會，交通最便利）", "Siam 商圈（購物美食集中，親子友善）", "Riverside 河濱（度假感強，適合高星飯店）"], tips: ["下載 Grab / Bolt 叫車較透明", "BTS 與 MRT 票券分開，可準備零錢或信用卡感應", "寺廟參觀需穿著過肩過膝衣物"] },
  { code: "CNX", name: "清邁", airport: "CNX 清邁國際機場", country: "泰國", region: "thailand", flag: "🇹🇭", popular: true, lat: 18.7883, lon: 98.9853, currency: "THB", currencyName: "泰銖", rateToTwd: 0.94, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／扁平通用）", visa: "台灣護照享免簽停留 60 天", tempFallback: 26, budgetDaily: 1450, hotels: ["尼曼區 Nimman（咖啡店與文青小店林立）", "古城區 Old City（步行可達夜市與寺廟）", "屏河畔（安靜放鬆，適合度假）"], tips: ["11–2 月早晚微涼，建議帶薄外套", "週末夜市規模龐大，可提早出發避開人潮", "可安排半日大象友善園區或烹飪課程"] },
  { code: "HKT", name: "普吉島", airport: "HKT 普吉國際機場", country: "泰國", region: "thailand", flag: "🇹🇭", popular: false, lat: 7.8804, lon: 98.3923, currency: "THB", currencyName: "泰銖", rateToTwd: 0.94, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／扁平通用）", visa: "台灣護照享免簽停留 60 天", tempFallback: 30, budgetDaily: 2100, hotels: ["芭東海灘（熱鬧便利，餐飲選擇多）", "卡塔 / 卡隆海灘（海況平緩，適合家庭）", "普吉老鎮（色彩建築與在地小吃）"], tips: ["島上叫車建議事先確認價格", "出海行程建議攜帶防曬衣與防水袋", "旺季（11–4 月）建議提早訂海邊住宿"] },

  // 日本
  { code: "NRT", name: "東京", airport: "NRT 成田 / HND 羽田", country: "日本", region: "japan", flag: "🇯🇵", popular: true, lat: 35.6762, lon: 139.6503, currency: "JPY", currencyName: "日圓", rateToTwd: 0.215, tz: "UTC+9（快台灣 1 小時）", voltage: "100V（雙扁平，與台灣相同）", visa: "台灣護照免簽 90 天（可預填 Visit Japan Web）", tempFallback: 11, budgetDaily: 3200, hotels: ["新宿 / 澀谷（交通樞紐，逛街方便）", "上野（直達成田機場 Skyliner，CP 值高）", "東京站 / 銀座（親子與商務皆適合）"], tips: ["Suica / PASMO 可綁定手機感應搭乘", "提前線上完成 Visit Japan Web 可加速通關", "熱門景點與餐廳建議先預約"] },
  { code: "KIX", name: "大阪", airport: "KIX 關西國際機場", country: "日本", region: "japan", flag: "🇯🇵", popular: true, lat: 34.6937, lon: 135.5023, currency: "JPY", currencyName: "日圓", rateToTwd: 0.215, tz: "UTC+9（快台灣 1 小時）", voltage: "100V（雙扁平）", visa: "台灣護照免簽 90 天", tempFallback: 12, budgetDaily: 2950, hotels: ["難波 / 心齋橋（南海電鐵直達機場，美食集中）", "梅田（前往京都、神戶交通順暢）", "天王寺（親子與前往機場皆便利）"], tips: ["環球影城建議提早購入快速通關", "關西空港往返市區可比較 Haruka 與南海特急", "大阪周遊卡適合集中安排景點日"] },
  { code: "OKA", name: "沖繩", airport: "OKA 那霸機場", country: "日本", region: "japan", flag: "🇯🇵", popular: true, lat: 26.2124, lon: 127.6809, currency: "JPY", currencyName: "日圓", rateToTwd: 0.215, tz: "UTC+9（快台灣 1 小時）", voltage: "100V（雙扁平）", visa: "台灣護照免簽 90 天", tempFallback: 20, budgetDaily: 2800, hotels: ["那霸國際通（免開車也能逛街吃美食）", "北谷美國村（海景與親子娛樂兼備）", "恩納村（渡假村集中，適合自駕家庭）"], tips: ["自駕需準備台灣駕照＋日文譯本", "美麗海水族館建議安排平日上午", "冬季海風較強，記得攜帶防風外套"] },
  { code: "FUK", name: "福岡", airport: "FUK 福岡機場", country: "日本", region: "japan", flag: "🇯🇵", popular: true, lat: 33.5902, lon: 130.4017, currency: "JPY", currencyName: "日圓", rateToTwd: 0.215, tz: "UTC+9（快台灣 1 小時）", voltage: "100V（雙扁平）", visa: "台灣護照免簽 90 天", tempFallback: 13, budgetDaily: 2700, hotels: ["博多站周邊（空港線兩站即達，新幹線轉乘方便）", "天神（逛街與屋台夜市集中）", "中洲川端（夜景與美食氣氛佳）"], tips: ["福岡機場離市區非常近，地鐵約 5–11 分鐘", "可搭配由布院、太宰府做一日或兩日小旅行", "屋台多於傍晚 18:00 後開始營業"] },
  { code: "CTS", name: "札幌", airport: "CTS 新千歲機場", country: "日本", region: "japan", flag: "🇯🇵", popular: false, lat: 43.0618, lon: 141.3545, currency: "JPY", currencyName: "日圓", rateToTwd: 0.215, tz: "UTC+9（快台灣 1 小時）", voltage: "100V（雙扁平）", visa: "台灣護照免簽 90 天", tempFallback: 2, budgetDaily: 3000, hotels: ["札幌站（JR 連結機場與小樽最便利）", "大通公園 / 薄野（地下街相通，雪季不怕冷）"], tips: ["冬季需準備防滑鞋套與保暖洋蔥式穿搭", "新千歲機場伴手禮與拉麵道場非常值得留時間", "可順遊小樽運河與定山溪溫泉"] },
  { code: "NGO", name: "名古屋", airport: "NGO 中部國際機場", country: "日本", region: "japan", flag: "🇯🇵", popular: false, lat: 35.1815, lon: 136.9066, currency: "JPY", currencyName: "日圓", rateToTwd: 0.215, tz: "UTC+9（快台灣 1 小時）", voltage: "100V（雙扁平）", visa: "台灣護照免簽 90 天", tempFallback: 11, budgetDaily: 2700, hotels: ["名古屋站（名鐵直達機場，前往合掌村/高山起點）", "榮商圈（百貨與美食集中）"], tips: ["吉卜力公園與樂高樂園皆需留意預約時段", "中部地區適合搭配自駕或昇龍道周遊券"] },

  // 韓國
  { code: "ICN", name: "首爾", airport: "ICN 仁川 / GMP 金浦", country: "韓國", region: "korea", flag: "🇰🇷", popular: true, lat: 37.5665, lon: 126.978, currency: "KRW", currencyName: "韓元", rateToTwd: 0.023, tz: "UTC+9（快台灣 1 小時）", voltage: "220V（雙圓孔，需轉接頭）", visa: "台灣護照免簽（出發前留意 K-ETA／電子入境規定）", tempFallback: 5, budgetDaily: 2400, hotels: ["明洞（換匯、購物、空港巴士便利）", "弘大（機場快線直達，年輕氛圍與美食）", "東大門（夜間逛街便利）"], tips: ["Naver Map / KakaoMap 在韓國比 Google Maps 準確", "準備 T-money 或 WOWPASS 卡搭地鐵超方便", "冬季乾冷，保濕與防風外套必備"] },
  { code: "PUS", name: "釜山", airport: "PUS 金海國際機場", country: "韓國", region: "korea", flag: "🇰🇷", popular: true, lat: 35.1796, lon: 129.0756, currency: "KRW", currencyName: "韓元", rateToTwd: 0.023, tz: "UTC+9（快台灣 1 小時）", voltage: "220V（雙圓孔，需轉接頭）", visa: "台灣護照免簽", tempFallback: 9, budgetDaily: 2100, hotels: ["西面（地鐵 1、2 號線交會，吃逛方便）", "海雲台（海景度假與膠囊列車起點）", "南浦洞（鄰近札嘎其市場與甘川洞）"], tips: ["海岸膠囊列車建議提前線上預訂", "釜山 Pass（Visit Busan Pass）跑多景點很划算", "坡道較多，建議穿好走的鞋子"] },
  { code: "CJU", name: "濟州島", airport: "CJU 濟州國際機場", country: "韓國", region: "korea", flag: "🇰🇷", popular: false, lat: 33.4996, lon: 126.5312, currency: "KRW", currencyName: "韓元", rateToTwd: 0.023, tz: "UTC+9（快台灣 1 小時）", voltage: "220V（雙圓孔，需轉接頭）", visa: "台灣護照免簽", tempFallback: 10, budgetDaily: 2150, hotels: ["濟州市區（蓮洞／寶健路，機場 10 分鐘即達）", "西歸浦 / 中文觀光區（自然景點與度假村集中）"], tips: ["建議自駕或包車遊玩（需國際駕照）", "涯月咖啡街與城山日出峰建議避開尖峰時段", "海風較強，冬季需留意保暖防風"] },

  // 東南亞＆港澳（11 航點，完整可查詢）
  { code: "SGN", name: "胡志明市", airport: "SGN 新山一機場", country: "越南", region: "sea", flag: "🇻🇳", popular: true, lat: 10.8231, lon: 106.6297, currency: "VND", currencyName: "越南盾", rateToTwd: 0.00128, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／雙扁平通用）", visa: "台灣護照需辦理越南電子簽證（e-Visa）", tempFallback: 31, budgetDaily: 1550, hotels: ["第一郡（景點、咖啡廳、美食最集中）", "濱城市場周邊（交通方便，選擇多元）", "第二郡草田（安靜文青區，異國餐廳多）"], tips: ["機場叫車建議使用 Grab App 並確認車牌", "越南盾零較多，付款時務必核對面額", "記得事先申請 e-Visa 並列印備查"] },
  { code: "HAN", name: "河內", airport: "HAN 內排國際機場", country: "越南", region: "sea", flag: "🇻🇳", popular: true, lat: 21.0285, lon: 105.8542, currency: "VND", currencyName: "越南盾", rateToTwd: 0.00128, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／雙扁平）", visa: "台灣護照需辦理越南電子簽證（e-Visa）", tempFallback: 21, budgetDaily: 1450, hotels: ["還劍湖／三十六古街（步行探索老城與小吃）", "西湖區（環境悠閒，咖啡店景觀佳）"], tips: ["可順遊下龍灣過夜郵輪或陸龍灣", "冬季（12–2 月）氣候涼爽偶有細雨", "過馬路保持穩定步伐，注意機車動線"] },
  { code: "DAD", name: "峴港", airport: "DAD 峴港國際機場", country: "越南", region: "sea", flag: "🇻🇳", popular: true, lat: 16.0544, lon: 108.2022, currency: "VND", currencyName: "越南盾", rateToTwd: 0.00128, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／雙扁平）", visa: "台灣護照需辦理越南電子簽證（e-Visa）", tempFallback: 25, budgetDaily: 1650, hotels: ["美溪沙灘（海景飯店 CP 值高，適合親子）", "漢江沿岸（近龍橋與夜市）", "會安古鎮（建議住 1 晚體驗燈籠夜景）"], tips: ["巴拿山佛手橋建議一早出發避開人潮", "機場距離市區僅約 15 分鐘車程", "峴港＋會安 4–5 天行程非常順暢"] },
  { code: "PQC", name: "富國島", airport: "PQC 富國國際機場", country: "越南", region: "sea", flag: "🇻🇳", popular: false, lat: 10.2899, lon: 103.984, currency: "VND", currencyName: "越南盾", rateToTwd: 0.00128, tz: "UTC+7（慢台灣 1 小時）", voltage: "220V（雙圓／雙扁平）", visa: "台灣護照直飛富國島享免簽 30 天", tempFallback: 29, budgetDaily: 1950, hotels: ["中部陽東（夜市與機場距離適中）", "南部日落小鎮（跨海纜車、地中海風格）", "北部珍珠度假區（樂園與動物園，超適合親子）"], tips: ["免簽僅限直飛富國島且不出境至越南本土", "11–4 月為乾季，海水最清澈", "跨海纜車與水舞秀建議提早購票"] },
  { code: "SIN", name: "新加坡", airport: "SIN 樟宜機場", country: "新加坡", region: "sea", flag: "🇸🇬", popular: false, lat: 1.3521, lon: 103.8198, currency: "SGD", currencyName: "新幣", rateToTwd: 24.1, tz: "UTC+8（與台灣零時差）", voltage: "230V（英規三扁孔，需轉接頭）", visa: "台灣護照免簽（需填 SG Arrival Card）", tempFallback: 30, budgetDaily: 3600, hotels: ["濱海灣 / 市政府（地標景點步行可達）", "烏節路（購物與家庭飯店多）", "牛車水 / 武吉士（交通方便、價格較親民）"], tips: ["地鐵可直接刷感應式信用卡或 Apple/Google Pay", "出發前 3 天內記得線上填寫電子入境卡", "星耀樟宜瀑布非常推薦留時間參觀"] },
  { code: "KUL", name: "吉隆坡", airport: "KUL 吉隆坡國際機場", country: "馬來西亞", region: "sea", flag: "🇲🇾", popular: false, lat: 3.139, lon: 101.6869, currency: "MYR", currencyName: "馬幣", rateToTwd: 7.3, tz: "UTC+8（與台灣零時差）", voltage: "240V（英規三扁孔，需轉接頭）", visa: "台灣護照免簽（出發前需填 MDAC 電子入境卡）", tempFallback: 30, budgetDaily: 1850, hotels: ["KLCC 雙子星周邊（高樓泳池飯店選擇多）", "武吉免登 Bukit Bintang（夜市與百貨集中）", "KL Sentral（機場快線直達，交通便利）"], tips: ["五星飯店價格相當親民，適合體驗", "市區塞車時段建議多利用地鐵／捷運", "Grab 叫車方便，建議提前下載綁卡"] },
  { code: "DPS", name: "峇里島", airport: "DPS 伍拉·賴機場", country: "印尼", region: "sea", flag: "🇮🇩", popular: false, lat: -8.4095, lon: 115.1889, currency: "IDR", currencyName: "印尼盾", rateToTwd: 0.00205, tz: "UTC+8（與台灣零時差）", voltage: "230V（雙圓孔，需轉接頭）", visa: "台灣護照可辦電子落地簽（e-VOA）", tempFallback: 29, budgetDaily: 2100, hotels: ["水明漾 / 倉古（咖啡店、海灘俱樂部與設計 Villa）", "烏布（梯田、山林靜謐與 Spa 體驗）", "努沙杜瓦（大型渡假村與平靜沙灘）"], tips: ["出發前可先線上申請 e-VOA 與電子海關申報", "跨區移動建議預留塞車時間或包車", "留意觀光稅（Love Bali）繳納規定"] },
  { code: "MNL", name: "馬尼拉", airport: "MNL 尼諾伊·阿基諾機場", country: "菲律賓", region: "sea", flag: "🇵🇭", popular: false, lat: 14.5995, lon: 120.9842, currency: "PHP", currencyName: "披索", rateToTwd: 0.56, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／雙圓通用）", visa: "台灣護照需辦菲律賓電子簽證或紙本簽證", tempFallback: 30, budgetDaily: 1700, hotels: ["BGC 博尼法西奧（治安佳、街景現代）", "馬卡蒂 Makati（商務中心與餐飲豐富）", "帕賽 Pasay（近機場與 Mall of Asia）"], tips: ["航廈間交通距離較遠，轉機請確認航廈", "使用 Grab 叫車避免路邊議價", "出發前填寫 eTravel QR code"] },
  { code: "CEB", name: "宿霧", airport: "CEB 麥克坦-宿霧機場", country: "菲律賓", region: "sea", flag: "🇵🇭", popular: false, lat: 10.3157, lon: 123.8854, currency: "PHP", currencyName: "披索", rateToTwd: 0.56, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／雙圓通用）", visa: "台灣護照需辦菲律賓簽證", tempFallback: 29, budgetDaily: 1900, hotels: ["麥克坦島（海島度假村集中，離機場近）", "宿霧市區 IT Park / Ayala（生活機能便利）"], tips: ["可搭配薄荷島巧克力山與賞鯨鯊行程", "跳島記得準備珊瑚友善防曬乳", "出發前完成 eTravel 登錄"] },
  { code: "HKG", name: "香港", airport: "HKG 香港國際機場", country: "香港", region: "sea", flag: "🇭🇰", popular: true, lat: 22.3193, lon: 114.1694, currency: "HKD", currencyName: "港幣", rateToTwd: 4.18, tz: "UTC+8（與台灣零時差）", voltage: "220V（英規三扁孔，需轉接頭）", visa: "台灣旅客可使用台胞證或預辦入境登記", tempFallback: 21, budgetDaily: 3100, hotels: ["尖沙咀 / 旺角（美食、交通與維港夜景便利）", "中環 / 銅鑼灣（購物、商務與港島散策）", "東涌 / 迪士尼（親子樂園首選）"], tips: ["可購買八達通或使用手機感應卡", "港鐵站點密集，搭配渡輪體驗維港很超值", "茶餐廳與米其林小吃可留意現金需求"] },
  { code: "MFM", name: "澳門", airport: "MFM 澳門國際機場", country: "澳門", region: "sea", flag: "🇲🇴", popular: false, lat: 22.1987, lon: 113.5439, currency: "MOP", currencyName: "澳門幣", rateToTwd: 4.06, tz: "UTC+8（與台灣零時差）", voltage: "220V（英規三扁孔，需轉接頭）", visa: "台灣護照免簽停留 30 天", tempFallback: 21, budgetDaily: 2900, hotels: ["路氹金光大道（大型綜合度假村與水舞表演）", "澳門半島（議事亭前地、大三巴與在地老店）"], tips: ["善用飯店免費接駁巴士省交通費", "港幣在澳門多數店家可 1:1 使用", "大三巴建議早晨前往拍照人較少"] },

  // 中國大陸（8 航點，完整可查詢）
  { code: "PVG", name: "上海", airport: "PVG 浦東 / SHA 虹橋", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 31.2304, lon: 121.4737, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 9, budgetDaily: 2300, hotels: ["外灘 / 南京東路（經典景觀與地鐵樞紐）", "靜安寺（質感商圈與咖啡餐酒館）", "迪士尼周邊（親子樂園連住首選）"], tips: ["建議出發前綁定支付寶 / 微信支付（台灣手機與信用卡可綁）", "高德地圖與滴滴出行在當地最準確", "網路漫遊或免翻牆 eSIM 建議提前準備"] },
  { code: "PEK", name: "北京", airport: "PEK 首都 / PKX 大興", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 39.9042, lon: 116.4074, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 3, budgetDaily: 2200, hotels: ["王府井 / 東城（近故宮與地鐵）", "國貿 / 三里屯（現代都會區，餐飲選擇多）"], tips: ["故宮、天安門廣場等熱門景點需提前實名預約", "冬季乾冷氣溫低，務必準備保暖羽絨與口罩", "手機支付幾乎涵蓋所有場景"] },
  { code: "TFU", name: "成都", airport: "TFU 天府 / CTU 雙流", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 30.5728, lon: 104.0668, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 12, budgetDaily: 1800, hotels: ["春熙路 / 太古里（地鐵交會，吃逛便利）", "寬窄巷子周邊（巴蜀文化氛圍）"], tips: ["熊貓基地建議開園第一批入園避開人潮", "天府機場距市區較遠，建議預留交通時間", "飲食偏麻辣，可主動告知服務員微辣或不辣"] },
  { code: "SZX", name: "深圳", airport: "SZX 寶安國際機場", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 22.5431, lon: 114.0579, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 20, budgetDaily: 1950, hotels: ["福田中心區（高鐵直通香港西九龍，商務便利）", "南山科技園（大型商場與海岸城）"], tips: ["可透過福田/羅湖口岸輕鬆串聯香港", "地鐵與掃碼點餐幾乎全數位化", "準備好支付寶與高德地圖"] },
  { code: "CAN", name: "廣州", airport: "CAN 白雲國際機場", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 23.1291, lon: 113.2644, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 20, budgetDaily: 1850, hotels: ["珠江新城（小蠻腰夜景與高階飯店）", "北京路 / 越秀區（早茶美食與騎樓街景）"], tips: ["廣式早茶名店建議早上早點取號", "地鐵網絡完善，也可綁定支付寶乘車碼"] },
  { code: "XMN", name: "廈門", airport: "XMN 高崎國際機場", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 24.4798, lon: 118.0894, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 19, budgetDaily: 1650, hotels: ["中山路（老街美食，步行可達鼓浪嶼碼頭）", "環島路 / 曾厝垵（海景慢活）"], tips: ["前往鼓浪嶼船票建議提前線上預約", "閩南語通行度高，飛行時間超短"] },
  { code: "HGH", name: "杭州", airport: "HGH 蕭山國際機場", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 30.2741, lon: 120.1551, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 10, budgetDaily: 2000, hotels: ["西湖湖濱 / 龍翔橋（散步逛西湖最方便）", "武林廣場（商場與地鐵樞紐）"], tips: ["西湖面積大，可租借電瓶車或分段散步", "建議可順遊上海或烏鎮"] },
  { code: "CKG", name: "重慶", airport: "CKG 江北國際機場", country: "中國大陸", region: "china", flag: "🇨🇳", popular: false, lat: 29.563, lon: 106.5516, currency: "CNY", currencyName: "人民幣", rateToTwd: 4.48, tz: "UTC+8（與台灣零時差）", voltage: "220V（雙扁／三斜扁孔）", visa: "需持有效台胞證入境", tempFallback: 13, budgetDaily: 1650, hotels: ["解放碑 / 洪崖洞（夜景核心區）", "觀音橋（在地美食與年輕商圈）"], tips: ["山城地形高低差大，穿好走防滑的鞋子", "洪崖洞夜景開燈後人潮眾多，建議從江對岸欣賞"] },

  // 台灣
  { code: "KHH", name: "高雄", airport: "KHH 高雄國際機場", country: "台灣", region: "taiwan", flag: "🇹🇼", popular: false, lat: 22.6273, lon: 120.3014, currency: "TWD", currencyName: "台幣", rateToTwd: 1, tz: "UTC+8", voltage: "110V", visa: "國內/無需簽證", tempFallback: 24, budgetDaily: 2000, hotels: ["駁二 / 鹽埕區（海港與文創倉庫）", "巨蛋 / 美麗島（捷運方便，夜市美食）"], tips: ["善用捷運與輕軌串聯亞灣與旗津", "適合搭配週末兩天一夜輕旅行"] },
  { code: "TPE", name: "台北", airport: "TPE 桃園 / TSA 松山", country: "台灣", region: "taiwan", flag: "🇹🇼", popular: false, lat: 25.033, lon: 121.5654, currency: "TWD", currencyName: "台幣", rateToTwd: 1, tz: "UTC+8", voltage: "110V", visa: "國內/無需簽證", tempFallback: 21, budgetDaily: 2400, hotels: ["西門町 / 台北車站（空港交通便利）", "信義區（購物與地標夜景）"], tips: ["悠遊卡可搭捷運、公車與超商付款", "冬季多雨，建議隨身攜帶摺疊傘"] },

  // 歐美紐澳＆中東
  { code: "SYD", name: "雪梨", airport: "SYD 金斯福德·史密斯機場", country: "澳洲", region: "longhaul", flag: "🇦🇺", popular: false, lat: -33.8688, lon: 151.2093, currency: "AUD", currencyName: "澳幣", rateToTwd: 21.2, tz: "UTC+11（夏令快台灣 3 小時）", voltage: "230V（八字三扁孔）", visa: "台灣護照需辦 ETA 電子旅遊許可", tempFallback: 23, budgetDaily: 3900, hotels: ["環形碼頭 Circular Quay（歌劇院與大橋景觀）", "達令港（親子與餐廳集中）"], tips: ["南半球季節與台灣相反，12–2 月為夏季", "大眾運輸可直接刷信用卡感應"] },
  { code: "MEL", name: "墨爾本", airport: "MEL 墨爾本機場", country: "澳洲", region: "longhaul", flag: "🇦🇺", popular: false, lat: -37.8136, lon: 144.9631, currency: "AUD", currencyName: "澳幣", rateToTwd: 21.2, tz: "UTC+11（夏令快台灣 3 小時）", voltage: "230V（八字三扁孔）", visa: "台灣護照需辦 ETA 電子旅遊許可", tempFallback: 20, budgetDaily: 3700, hotels: ["CBD 免費電車區（咖啡街與景點步行可達）", "南岸 Southbank（河濱夜景）"], tips: ["市中心有免費電車區（Free Tram Zone）", "天氣多變，建議洋蔥式穿搭"] },
  { code: "LAX", name: "洛杉磯", airport: "LAX 洛杉磯國際機場", country: "美國", region: "longhaul", flag: "🇺🇸", popular: false, lat: 34.0522, lon: -118.2437, currency: "USD", currencyName: "美元", rateToTwd: 32.1, tz: "UTC-8（慢台灣 16 小時）", voltage: "120V（雙扁／三孔，與台灣通用）", visa: "台灣護照適用 ESTA 免簽電子授權", tempFallback: 19, budgetDaily: 4800, hotels: ["聖塔莫尼卡（海景與步行街）", "阿納海姆（迪士尼家庭首選）"], tips: ["城市腹地大，自駕租車最方便", "美國消費需留意小費文化與稅外加"] },
  { code: "SFO", name: "舊金山", airport: "SFO 舊金山國際機場", country: "美國", region: "longhaul", flag: "🇺🇸", popular: false, lat: 37.7749, lon: -122.4194, currency: "USD", currencyName: "美元", rateToTwd: 32.1, tz: "UTC-8（慢台灣 16 小時）", voltage: "120V（雙扁平）", visa: "台灣護照適用 ESTA 免簽電子授權", tempFallback: 14, budgetDaily: 4900, hotels: ["聯合廣場（交通樞紐，購物方便）", "漁人碼頭（觀光氛圍與海景）"], tips: ["即使夏季早晚海風也偏冷，記得帶外套", "租車時切勿將物品留在車內"] },
  { code: "LHR", name: "倫敦", airport: "LHR 希斯洛機場", country: "英國", region: "longhaul", flag: "🇬🇧", popular: false, lat: 51.5072, lon: -0.1276, currency: "GBP", currencyName: "英鎊", rateToTwd: 41.2, tz: "UTC+0（慢台灣 8 小時）", voltage: "230V（英規三扁孔）", visa: "需提前確認並辦理英國 ETA", tempFallback: 8, budgetDaily: 4600, hotels: ["帕丁頓 / 國王十字（空港與鐵路便利）", "南肯辛頓（博物館區，環境優雅）"], tips: ["地鐵與巴士支援信用卡感應", "大多數國家級博物館免費參觀（建議先預約）"] },
  { code: "CDG", name: "巴黎", airport: "CDG 戴高樂機場", country: "法國", region: "longhaul", flag: "🇫🇷", popular: false, lat: 48.8566, lon: 2.3522, currency: "EUR", currencyName: "歐元", rateToTwd: 34.5, tz: "UTC+1（慢台灣 7 小時）", voltage: "230V（雙圓孔）", visa: "台灣護照申根區免簽 90 天", tempFallback: 7, budgetDaily: 4500, hotels: ["羅浮宮 / 歌劇院（交通便利治安相對佳）", "瑪黑區（精品選物與咖啡廳）"], tips: ["羅浮宮與艾菲爾鐵塔務必提前線上購票", "搭乘地鐵與熱門景點時留意隨身背包"] },
  { code: "DXB", name: "杜拜", airport: "DXB 杜拜國際機場", country: "阿聯酋", region: "longhaul", flag: "🇦🇪", popular: false, lat: 25.2048, lon: 55.2708, currency: "AED", currencyName: "迪拉姆", rateToTwd: 8.74, tz: "UTC+4（慢台灣 4 小時）", voltage: "230V（英規三扁孔）", visa: "需事先確認阿聯酋簽證規定", tempFallback: 26, budgetDaily: 3800, hotels: ["Downtown 哈里發塔周邊（購物與水舞）", "Dubai Marina（海灣夜景與高樓景觀）"], tips: ["11–3 月氣候最舒適，適合沙漠行程", "進入宗教場所請遵守服裝禮儀"] }
];

// 航空公司庫
const AIRLINES = {
  thailand: {
    lcc: ["台灣虎航", "泰國亞航", "泰越捷航空", "泰獅航"],
    fsc: ["長榮航空", "中華航空", "星宇航空", "泰國航空"]
  },
  japan: {
    lcc: ["台灣虎航", "酷航", "樂桃航空", "捷星日本"],
    fsc: ["中華航空", "長榮航空", "星宇航空", "日本航空", "全日空"]
  },
  korea: {
    lcc: ["台灣虎航", "德威航空", "濟州航空", "真航空"],
    fsc: ["中華航空", "長榮航空", "大韓航空", "韓亞航空"]
  },
  sea: {
    lcc: ["越捷航空", "亞洲航空", "香港快運", "宿霧太平洋", "酷航"],
    fsc: ["越南航空", "中華航空", "長榮航空", "星宇航空", "新加坡航空", "國泰航空", "香港航空", "菲律賓航空"]
  },
  china: {
    lcc: ["春秋航空", "吉祥航空", "九元航空"],
    fsc: ["中國國際航空", "中國東方航空", "中國南方航空", "中華航空", "長榮航空", "廈門航空", "香港航空"]
  },
  taiwan: {
    lcc: ["台灣虎航"],
    fsc: ["中華航空", "長榮航空", "國泰航空"]
  },
  longhaul: {
    lcc: ["酷航（轉機）", "亞航（轉機）"],
    fsc: ["長榮航空", "中華航空", "星宇航空", "新加坡航空", "阿聯酋航空", "國泰航空"]
  }
};

// 基準價格（TPE 來回 TWD，分為廉航最低基準與傳統最低基準）
const BASE_PRICES = {
  BKK: { lcc: 5200, fsc: 9100 },
  CNX: { lcc: 6400, fsc: 10800 },
  HKT: { lcc: 6900, fsc: 12200 },
  NRT: { lcc: 6500, fsc: 12900 },
  KIX: { lcc: 6200, fsc: 12400 },
  OKA: { lcc: 4600, fsc: 8600 },
  FUK: { lcc: 5800, fsc: 10900 },
  CTS: { lcc: 8900, fsc: 15800 },
  NGO: { lcc: 6100, fsc: 11800 },
  ICN: { lcc: 5100, fsc: 9600 },
  PUS: { lcc: 4800, fsc: 9200 },
  SGN: { lcc: 5600, fsc: 7400 },
  HAN: { lcc: 5900, fsc: 7500 },
  DAD: { lcc: 6800, fsc: 8100 },
  PQC: { lcc: 5200, fsc: 9400 },
  SIN: { lcc: 6700, fsc: 10500 },
  KUL: { lcc: 5900, fsc: 9800 },
  DPS: { lcc: 8200, fsc: 13200 },
  MNL: { lcc: 3400, fsc: 5900 },
  CEB: { lcc: 4600, fsc: 7800 },
  HKG: { lcc: 3900, fsc: 6400 },
  MFM: { lcc: 4100, fsc: 6800 },
  PVG: { lcc: 6900, fsc: 9600 },
  PEK: { lcc: 7400, fsc: 8900 },
  TFU: { lcc: 8200, fsc: 10100 },
  SZX: { lcc: 6800, fsc: 9100 },
  CAN: { lcc: 6900, fsc: 9400 },
  XMN: { lcc: 5400, fsc: 7600 },
  HGH: { lcc: 7100, fsc: 9800 },
  CKG: { lcc: 7900, fsc: 10600 },
  KHH: { lcc: 3600, fsc: 5800 },
  TPE: { lcc: 3500, fsc: 5600 },
  SYD: { lcc: 17500, fsc: 25800 },
  MEL: { lcc: 16900, fsc: 24900 },
  LAX: { lcc: 22900, fsc: 31500 },
  SFO: { lcc: 21800, fsc: 29800 },
  LHR: { lcc: 23500, fsc: 32900 },
  CDG: { lcc: 24200, fsc: 33600 },
  DXB: { lcc: 18500, fsc: 27400 }
};

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function addDays(date, days) {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

function fmtDate(d) {
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const w = ["日", "一", "二", "三", "四", "五", "六"][d.getDay()];
  return `${m}/${day}（${w}）`;
}

function fmtDateISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function countLeaveDays(startDate, totalDays) {
  let leave = 0;
  for (let i = 0; i < totalDays; i++) {
    const dow = addDays(startDate, i).getDay();
    if (dow !== 0 && dow !== 6) leave++;
  }
  // 假設至少扣除 1 天彈性/晚班機情境，控制在 0~4 之間方便篩選體驗
  return Math.max(0, Math.min(leave, totalDays - 2));
}

function isWeekendTrip(startDate, totalDays) {
  const dow = startDate.getDay();
  return (dow === 4 || dow === 5 || dow === 6) && totalDays <= 5;
}

const ORIGIN_FACTOR = {
  TPE: 1.0,
  KHH: 1.06,
  RMQ: 1.1,
  HKG: 0.94
};

// 生成單一航線＋航空類型的示範機票資料
window.generateDealsForRoute = function (originCode, destCode, carrierType) {
  if (originCode === destCode) return [];
  const dest = window.DESTINATIONS.find((d) => d.code === destCode);
  if (!dest) return [];

  const baseObj = BASE_PRICES[destCode] || { lcc: 7000, fsc: 11000 };
  const basePrice = Math.round(baseObj[carrierType] * (ORIGIN_FACTOR[originCode] || 1));
  const avgPrice = Math.round(basePrice * (carrierType === "lcc" ? 1.38 : 1.28));
  const airlinesPool = (AIRLINES[dest.region] && AIRLINES[dest.region][carrierType]) || ["綜合航空"];

  const seed = hashStr(`${originCode}-${destCode}-${carrierType}`);
  const count = carrierType === "lcc"
    ? 4 + (seed % 5)   // 4~8 組
    : 5 + (seed % 6);  // 5~10 組

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const deals = [];
  for (let i = 0; i < count; i++) {
    const s = hashStr(`${originCode}-${destCode}-${carrierType}-${i}`);
    const offsetDays = 14 + (i * 17) + (s % 12); // 分佈在未來 1~6 個月內
    const tripDays = dest.region === "longhaul" ? (7 + (s % 4)) : (3 + (s % 4));
    const departDate = addDays(today, offsetDays);
    const returnDate = addDays(departDate, tripDays - 1);

    const priceStep = (s % 9) * 0.045; // +0% ~ +36%
    const price = Math.round((basePrice * (1 + priceStep)) / 10) * 10;
    const discountPct = Math.max(5, Math.round(((avgPrice - price) / avgPrice) * 100));
    const airline = airlinesPool[s % airlinesPool.length];
    const isDirect = dest.region === "longhaul"
      ? (carrierType === "fsc" && (s % 3 === 0))
      : (originCode === "TPE" || originCode === "HKG" ? (s % 5 !== 0) : (s % 2 === 0));
    const stops = isDirect ? 0 : 1;
    const leaveDays = countLeaveDays(departDate, tripDays);

    deals.push({
      id: `${originCode}-${destCode}-${carrierType}-${i}`,
      origin: originCode,
      destination: destCode,
      destinationName: dest.name,
      country: dest.country,
      region: dest.region,
      flag: dest.flag,
      carrierType,
      airline,
      price,
      avgPrice,
      discountPct,
      departISO: fmtDateISO(departDate),
      returnISO: fmtDateISO(returnDate),
      departLabel: fmtDate(departDate),
      returnLabel: fmtDate(returnDate),
      month: departDate.getMonth() + 1,
      tripDays,
      leaveDays,
      weekend: isWeekendTrip(departDate, tripDays),
      stops,
      stopLabel: stops === 0 ? "直飛" : "轉機 1 次"
    });
  }

  return deals.sort((a, b) => a.price - b.price);
};

// 取得整個區域所有有票航線的示範資料
window.generateDealsForRegion = function (originCode, regionId, carrierType) {
  const targets = window.DESTINATIONS.filter((d) => {
    if (d.code === originCode) return false;
    return regionId === "all" || d.region === regionId;
  });

  let all = [];
  for (const d of targets) {
    all = all.concat(window.generateDealsForRoute(originCode, d.code, carrierType));
  }
  return all.sort((a, b) => a.price - b.price);
};

// 建立查票連結（有真實 Aviasales 連結則優先使用，否則開啟 Google Flights）
window.buildSearchUrl = function (deal) {
  if (deal && deal.link) return deal.link;
  return `https://www.google.com/travel/flights?q=Flights%20from%20${deal.origin}%20to%20${deal.destination}%20on%20${deal.departISO}%20through%20${deal.returnISO}`;
};

const ALIAS_TO_DEST = {
  SHA: "PVG",
  HND: "NRT",
  TYO: "NRT",
  OSA: "KIX",
  GMP: "ICN",
  SEL: "ICN",
  PKX: "PEK",
  BJS: "PEK",
  SIA: "XIY",
  SPK: "CTS",
  DMK: "BKK",
  CTU: "TFU",
  ITM: "KIX",
  KKJ: "FUK",
  TSA: "TPE",
  LON: "LHR",
  PAR: "CDG",
  NYC: "JFK",
  ROM: "FCO",
  MIL: "MXP"
};

window.getDestination = function (code) {
  const upper = String(code || "").toUpperCase();
  const mapped = ALIAS_TO_DEST[upper] || upper;
  return window.DESTINATIONS.find((d) => d.code === mapped) || window.DESTINATIONS[0];
};

window.getOrigin = function (code) {
  return window.ORIGINS.find((o) => o.code === code) || window.ORIGINS[0];
};

// 擴充機場代碼中文名稱對照表（支援 Travelpayouts API 回傳之常見次機場與熱門航點）
window.AIRPORT_META = {
  // 台灣
  TPE: { name: "台北桃園", country: "台灣", region: "taiwan", flag: "🇹🇼" },
  TSA: { name: "台北松山", country: "台灣", region: "taiwan", flag: "🇹🇼" },
  KHH: { name: "高雄小港", country: "台灣", region: "taiwan", flag: "🇹🇼" },
  RMQ: { name: "台中清泉崗", country: "台灣", region: "taiwan", flag: "🇹🇼" },
  TNN: { name: "台南", country: "台灣", region: "taiwan", flag: "🇹🇼" },
  // 港澳
  HKG: { name: "香港", country: "香港", region: "sea", flag: "🇭🇰" },
  MFM: { name: "澳門", country: "澳門", region: "sea", flag: "🇲🇴" },
  // 泰國
  BKK: { name: "曼谷蘇凡納布", country: "泰國", region: "thailand", flag: "🇹🇭" },
  DMK: { name: "曼谷廊曼", country: "泰國", region: "thailand", flag: "🇹🇭" },
  CNX: { name: "清邁", country: "泰國", region: "thailand", flag: "🇹🇭" },
  CEI: { name: "清萊", country: "泰國", region: "thailand", flag: "🇹🇭" },
  HKT: { name: "普吉島", country: "泰國", region: "thailand", flag: "🇹🇭" },
  KBV: { name: "喀比", country: "泰國", region: "thailand", flag: "🇹🇭" },
  USM: { name: "蘇美島", country: "泰國", region: "thailand", flag: "🇹🇭" },
  UTP: { name: "芭達雅（烏塔拋）", country: "泰國", region: "thailand", flag: "🇹🇭" },
  HDY: { name: "合艾", country: "泰國", region: "thailand", flag: "🇹🇭" },
  URT: { name: "素叻他尼", country: "泰國", region: "thailand", flag: "🇹🇭" },
  // 日本
  NRT: { name: "東京成田", country: "日本", region: "japan", flag: "🇯🇵" },
  HND: { name: "東京羽田", country: "日本", region: "japan", flag: "🇯🇵" },
  TYO: { name: "東京", country: "日本", region: "japan", flag: "🇯🇵" },
  KIX: { name: "大阪關西", country: "日本", region: "japan", flag: "🇯🇵" },
  ITM: { name: "大阪伊丹", country: "日本", region: "japan", flag: "🇯🇵" },
  OSA: { name: "大阪", country: "日本", region: "japan", flag: "🇯🇵" },
  OKA: { name: "沖繩那霸", country: "日本", region: "japan", flag: "🇯🇵" },
  ISG: { name: "石垣島", country: "日本", region: "japan", flag: "🇯🇵" },
  MMY: { name: "宮古島", country: "日本", region: "japan", flag: "🇯🇵" },
  FUK: { name: "福岡", country: "日本", region: "japan", flag: "🇯🇵" },
  KKJ: { name: "北九州", country: "日本", region: "japan", flag: "🇯🇵" },
  CTS: { name: "札幌新千歲", country: "日本", region: "japan", flag: "🇯🇵" },
  SPK: { name: "札幌", country: "日本", region: "japan", flag: "🇯🇵" },
  HKD: { name: "函館", country: "日本", region: "japan", flag: "🇯🇵" },
  AKJ: { name: "旭川", country: "日本", region: "japan", flag: "🇯🇵" },
  NGO: { name: "名古屋", country: "日本", region: "japan", flag: "🇯🇵" },
  SDJ: { name: "仙台", country: "日本", region: "japan", flag: "🇯🇵" },
  AOJ: { name: "青森", country: "日本", region: "japan", flag: "🇯🇵" },
  AXT: { name: "秋田", country: "日本", region: "japan", flag: "🇯🇵" },
  HNA: { name: "花卷（岩手）", country: "日本", region: "japan", flag: "🇯🇵" },
  KIJ: { name: "新潟", country: "日本", region: "japan", flag: "🇯🇵" },
  KMQ: { name: "小松（金澤）", country: "日本", region: "japan", flag: "🇯🇵" },
  TOY: { name: "富山", country: "日本", region: "japan", flag: "🇯🇵" },
  FSZ: { name: "靜岡", country: "日本", region: "japan", flag: "🇯🇵" },
  OKJ: { name: "岡山", country: "日本", region: "japan", flag: "🇯🇵" },
  HIJ: { name: "廣島", country: "日本", region: "japan", flag: "🇯🇵" },
  YGJ: { name: "米子", country: "日本", region: "japan", flag: "🇯🇵" },
  TAK: { name: "高松", country: "日本", region: "japan", flag: "🇯🇵" },
  MYJ: { name: "松山（愛媛）", country: "日本", region: "japan", flag: "🇯🇵" },
  KCZ: { name: "高知", country: "日本", region: "japan", flag: "🇯🇵" },
  TKS: { name: "德島", country: "日本", region: "japan", flag: "🇯🇵" },
  KMJ: { name: "熊本", country: "日本", region: "japan", flag: "🇯🇵" },
  KOJ: { name: "鹿兒島", country: "日本", region: "japan", flag: "🇯🇵" },
  OIT: { name: "大分", country: "日本", region: "japan", flag: "🇯🇵" },
  NGS: { name: "長崎", country: "日本", region: "japan", flag: "🇯🇵" },
  KMI: { name: "宮崎", country: "日本", region: "japan", flag: "🇯🇵" },
  HSG: { name: "佐賀", country: "日本", region: "japan", flag: "🇯🇵" },
  // 韓國
  ICN: { name: "首爾仁川", country: "韓國", region: "korea", flag: "🇰🇷" },
  GMP: { name: "首爾金浦", country: "韓國", region: "korea", flag: "🇰🇷" },
  SEL: { name: "首爾", country: "韓國", region: "korea", flag: "🇰🇷" },
  PUS: { name: "釜山", country: "韓國", region: "korea", flag: "🇰🇷" },
  CJU: { name: "濟州島", country: "韓國", region: "korea", flag: "🇰🇷" },
  TAE: { name: "大邱", country: "韓國", region: "korea", flag: "🇰🇷" },
  CJJ: { name: "清州", country: "韓國", region: "korea", flag: "🇰🇷" },
  KWJ: { name: "光州", country: "韓國", region: "korea", flag: "🇰🇷" },
  MWX: { name: "務安", country: "韓國", region: "korea", flag: "🇰🇷" },
  // 東南亞
  SGN: { name: "胡志明市", country: "越南", region: "sea", flag: "🇻🇳" },
  HAN: { name: "河內", country: "越南", region: "sea", flag: "🇻🇳" },
  DAD: { name: "峴港", country: "越南", region: "sea", flag: "🇻🇳" },
  PQC: { name: "富國島", country: "越南", region: "sea", flag: "🇻🇳" },
  CXR: { name: "芽莊", country: "越南", region: "sea", flag: "🇻🇳" },
  DLI: { name: "大叻", country: "越南", region: "sea", flag: "🇻🇳" },
  HPH: { name: "海防", country: "越南", region: "sea", flag: "🇻🇳" },
  HUI: { name: "順化", country: "越南", region: "sea", flag: "🇻🇳" },
  VCA: { name: "芹苴", country: "越南", region: "sea", flag: "🇻🇳" },
  SIN: { name: "新加坡", country: "新加坡", region: "sea", flag: "🇸🇬" },
  KUL: { name: "吉隆坡", country: "馬來西亞", region: "sea", flag: "🇲🇾" },
  BKI: { name: "亞庇（沙巴）", country: "馬來西亞", region: "sea", flag: "🇲🇾" },
  PEN: { name: "檳城", country: "馬來西亞", region: "sea", flag: "🇲🇾" },
  LGK: { name: "蘭卡威", country: "馬來西亞", region: "sea", flag: "🇲🇾" },
  KCH: { name: "古晉", country: "馬來西亞", region: "sea", flag: "🇲🇾" },
  JHB: { name: "新山", country: "馬來西亞", region: "sea", flag: "🇲🇾" },
  DPS: { name: "峇里島", country: "印尼", region: "sea", flag: "🇮🇩" },
  CGK: { name: "雅加達", country: "印尼", region: "sea", flag: "🇮🇩" },
  SUB: { name: "泗水", country: "印尼", region: "sea", flag: "🇮🇩" },
  JOG: { name: "日惹", country: "印尼", region: "sea", flag: "🇮🇩" },
  KNO: { name: "棉蘭", country: "印尼", region: "sea", flag: "🇮🇩" },
  MNL: { name: "馬尼拉", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  CEB: { name: "宿霧", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  CRK: { name: "克拉克", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  TAG: { name: "薄荷島", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  KLO: { name: "卡利博（長灘島）", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  MPH: { name: "卡提克蘭（長灘島）", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  PPS: { name: "巴拉望", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  DVO: { name: "達沃", country: "菲律賓", region: "sea", flag: "🇵🇭" },
  PNH: { name: "金邊", country: "柬埔寨", region: "sea", flag: "🇰🇭" },
  REP: { name: "暹粒（吳哥窟）", country: "柬埔寨", region: "sea", flag: "🇰🇭" },
  SAI: { name: "暹粒吳哥（新機場）", country: "柬埔寨", region: "sea", flag: "🇰🇭" },
  VTE: { name: "永珍", country: "寮國", region: "sea", flag: "🇱🇦" },
  LPQ: { name: "龍坡邦", country: "寮國", region: "sea", flag: "🇱🇦" },
  RGN: { name: "仰光", country: "緬甸", region: "sea", flag: "🇲🇲" },
  BWN: { name: "汶萊", country: "汶萊", region: "sea", flag: "🇧🇳" },
  // 中國大陸
  PVG: { name: "上海浦東", country: "中國大陸", region: "china", flag: "🇨🇳" },
  SHA: { name: "上海虹橋", country: "中國大陸", region: "china", flag: "🇨🇳" },
  PEK: { name: "北京首都", country: "中國大陸", region: "china", flag: "🇨🇳" },
  PKX: { name: "北京大興", country: "中國大陸", region: "china", flag: "🇨🇳" },
  BJS: { name: "北京", country: "中國大陸", region: "china", flag: "🇨🇳" },
  TFU: { name: "成都天府", country: "中國大陸", region: "china", flag: "🇨🇳" },
  CTU: { name: "成都雙流", country: "中國大陸", region: "china", flag: "🇨🇳" },
  SZX: { name: "深圳", country: "中國大陸", region: "china", flag: "🇨🇳" },
  CAN: { name: "廣州", country: "中國大陸", region: "china", flag: "🇨🇳" },
  ZUH: { name: "珠海", country: "中國大陸", region: "china", flag: "🇨🇳" },
  XMN: { name: "廈門", country: "中國大陸", region: "china", flag: "🇨🇳" },
  JJN: { name: "泉州晉江", country: "中國大陸", region: "china", flag: "🇨🇳" },
  SWA: { name: "揭陽潮汕", country: "中國大陸", region: "china", flag: "🇨🇳" },
  HGH: { name: "杭州", country: "中國大陸", region: "china", flag: "🇨🇳" },
  CKG: { name: "重慶", country: "中國大陸", region: "china", flag: "🇨🇳" },
  KWL: { name: "桂林", country: "中國大陸", region: "china", flag: "🇨🇳" },
  SYX: { name: "三亞", country: "中國大陸", region: "china", flag: "🇨🇳" },
  HAK: { name: "海口", country: "中國大陸", region: "china", flag: "🇨🇳" },
  NKG: { name: "南京", country: "中國大陸", region: "china", flag: "🇨🇳" },
  WUH: { name: "武漢", country: "中國大陸", region: "china", flag: "🇨🇳" },
  CSX: { name: "長沙", country: "中國大陸", region: "china", flag: "🇨🇳" },
  CGO: { name: "鄭州", country: "中國大陸", region: "china", flag: "🇨🇳" },
  XIY: { name: "西安", country: "中國大陸", region: "china", flag: "🇨🇳" },
  SIA: { name: "西安", country: "中國大陸", region: "china", flag: "🇨🇳" },
  KMG: { name: "昆明", country: "中國大陸", region: "china", flag: "🇨🇳" },
  LJG: { name: "麗江", country: "中國大陸", region: "china", flag: "🇨🇳" },
  KWE: { name: "貴陽", country: "中國大陸", region: "china", flag: "🇨🇳" },
  NNG: { name: "南寧", country: "中國大陸", region: "china", flag: "🇨🇳" },
  KHN: { name: "南昌", country: "中國大陸", region: "china", flag: "🇨🇳" },
  HFE: { name: "合肥", country: "中國大陸", region: "china", flag: "🇨🇳" },
  TAO: { name: "青島", country: "中國大陸", region: "china", flag: "🇨🇳" },
  TNA: { name: "濟南", country: "中國大陸", region: "china", flag: "🇨🇳" },
  TSN: { name: "天津", country: "中國大陸", region: "china", flag: "🇨🇳" },
  FOC: { name: "福州", country: "中國大陸", region: "china", flag: "🇨🇳" },
  NGB: { name: "寧波", country: "中國大陸", region: "china", flag: "🇨🇳" },
  WNZ: { name: "溫州", country: "中國大陸", region: "china", flag: "🇨🇳" },
  WUX: { name: "無錫", country: "中國大陸", region: "china", flag: "🇨🇳" },
  DLC: { name: "大連", country: "中國大陸", region: "china", flag: "🇨🇳" },
  SHE: { name: "瀋陽", country: "中國大陸", region: "china", flag: "🇨🇳" },
  HRB: { name: "哈爾濱", country: "中國大陸", region: "china", flag: "🇨🇳" },
  CGQ: { name: "長春", country: "中國大陸", region: "china", flag: "🇨🇳" },
  URC: { name: "烏魯木齊", country: "中國大陸", region: "china", flag: "🇨🇳" },
  LHW: { name: "蘭州", country: "中國大陸", region: "china", flag: "🇨🇳" },
  // 歐美紐澳＆中東
  SYD: { name: "雪梨", country: "澳洲", region: "longhaul", flag: "🇦🇺" },
  MEL: { name: "墨爾本", country: "澳洲", region: "longhaul", flag: "🇦🇺" },
  BNE: { name: "布里斯本", country: "澳洲", region: "longhaul", flag: "🇦🇺" },
  PER: { name: "伯斯", country: "澳洲", region: "longhaul", flag: "🇦🇺" },
  AKL: { name: "奧克蘭", country: "紐西蘭", region: "longhaul", flag: "🇳🇿" },
  LAX: { name: "洛杉磯", country: "美國", region: "longhaul", flag: "🇺🇸" },
  SFO: { name: "舊金山", country: "美國", region: "longhaul", flag: "🇺🇸" },
  SEA: { name: "西雅圖", country: "美國", region: "longhaul", flag: "🇺🇸" },
  ONT: { name: "安大略", country: "美國", region: "longhaul", flag: "🇺🇸" },
  JFK: { name: "紐約甘迺迪", country: "美國", region: "longhaul", flag: "🇺🇸" },
  ORD: { name: "芝加哥", country: "美國", region: "longhaul", flag: "🇺🇸" },
  YVR: { name: "溫哥華", country: "加拿大", region: "longhaul", flag: "🇨🇦" },
  YYZ: { name: "多倫多", country: "加拿大", region: "longhaul", flag: "🇨🇦" },
  LHR: { name: "倫敦希斯洛", country: "英國", region: "longhaul", flag: "🇬🇧" },
  CDG: { name: "巴黎戴高樂", country: "法國", region: "longhaul", flag: "🇫🇷" },
  FRA: { name: "法蘭克福", country: "德國", region: "longhaul", flag: "🇩🇪" },
  AMS: { name: "阿姆斯特丹", country: "荷蘭", region: "longhaul", flag: "🇳🇱" },
  MUC: { name: "慕尼黑", country: "德國", region: "longhaul", flag: "🇩🇪" },
  VIE: { name: "維也納", country: "奧地利", region: "longhaul", flag: "🇦🇹" },
  PRG: { name: "布拉格", country: "捷克", region: "longhaul", flag: "🇨🇿" },
  FCO: { name: "羅馬", country: "義大利", region: "longhaul", flag: "🇮🇹" },
  MXP: { name: "米蘭", country: "義大利", region: "longhaul", flag: "🇮🇹" },
  MAD: { name: "馬德里", country: "西班牙", region: "longhaul", flag: "🇪🇸" },
  BCN: { name: "巴塞隆納", country: "西班牙", region: "longhaul", flag: "🇪🇸" },
  ZRH: { name: "蘇黎世", country: "瑞士", region: "longhaul", flag: "🇨🇭" },
  IST: { name: "伊斯坦堡", country: "土耳其", region: "longhaul", flag: "🇹🇷" },
  DXB: { name: "杜拜", country: "阿聯酋", region: "longhaul", flag: "🇦🇪" },
  DOH: { name: "多哈", country: "卡達", region: "longhaul", flag: "🇶🇦" },
  AUH: { name: "阿布達比", country: "阿聯酋", region: "longhaul", flag: "🇦🇪" }
};

window.resolveAirport = function (code) {
  const upper = String(code || "").toUpperCase();
  const meta = window.AIRPORT_META[upper];
  if (meta) return meta;
  const dest = window.DESTINATIONS.find((d) => d.code === upper);
  if (dest) return { name: dest.name, country: dest.country, region: dest.region, flag: dest.flag };
  return { name: upper, country: upper, region: "other", flag: "✈️" };
};
