/* 고급·인기 술의 현지 정가·시세. 2026-12-26 웹 검색으로 확인한 값만 싣는다 (v392 사케, v393 위스키, v394 와인, v395 중국술·코냑).
 *  [id, 정가, 시세 하한, 시세 상한, 참고정가(1=비공식·과거 연도)] (와인은 [id, 하한, 상한]) — 확인 못 한 칸은 0. 지어내지 않는다. 買取(매입가)는 시세로 쓰지 않는다.
 *  사케(엔, 720ml): dassai.com 가격개정(2026-04), 朝日酒造 온라인숍(2026-03), 若松屋·地酒のカクイ(八海山), 그 밖은 판매점·価格.com·낙찰가.
 *  위스키: 산토리·닛카는 2026년 4월 개정 정가(세금 포함)와 판매점·경매가(엔, 700ml), 버번은 bourbonbenchmark·vinovest·thebourbonculture(달러, 750ml),
 *  스카치는 springbank.scot 판매가와 영국 판매점·가격 비교(파운드, 700ml).
 *  data-price.js 다음에 불러와 price.local 을 확인값으로 바꾼다. 확인한 시세가 있으면 국내 추정가(price.krw)를 빼고 시세를 대표 가격으로 쓴다. 와인은 해외 평균 판매가(g). */
(() => {
  const SAKE = [
    ["dassai-23", 7150], ["dassai-45", 2475], ["b-dassai39junmaidaiginjo", 3784], ["b-dassaibeyond", 46200], ["b-dassaimigakisonosakie", 46200],
    ["b-dassainigorisparkling45", 0, 2420],
    ["kubota-manju", 4950], ["kubota-senju", 1430], ["b-kubotasenju", 1430], ["b-kubotahekiju", 3091], ["b-kubotasuiju", 3795], ["b-kubotakoju", 1980], ["b-kubotahyakuju", 1210],
    ["hakkaisan", 0, 1452], ["b-hakkaisanjunmaidaiginjo", 0, 2508], ["b-hakkaisandaiginjo", 0, 2200], ["b-hakkaisanseishu", 0, 1098], ["b-hakkaisanyukimurochozo3years", 0, 6050],
    ["b-kokuryuryu", 5500], ["kokuryu-shizuku", 7700, 17000], ["b-kokuryushizuku", 7700, 17000], ["b-kokuryuishidaya", 16500, 45100, 55000], ["b-kokuryunizaemon", 16500, 55000],
    ["b-kokuryuicchorai", 0, 1650], ["b-kokuryudaiginjo", 0, 3300],
    ["b-juyondainakadorijunmaiginjo", 2800, 21300, 27290, 1], ["b-juyondaishichitarenijukkan", 7000, 68000, 70000, 1],
    ["aramasa-no6", 2480, 22000, 0, 1], ["b-aramasano6xtype", 3280, 28800, 34600, 1], ["b-aramasano6rtype", 1980, 16400, 0, 1], ["b-aramasacolorsecru", 1890, 15280, 0, 1],
    ["b-aramasacolorscosmos", 2280, 17800, 0, 1], ["b-aramasaamaneko", 1980, 20800, 23800, 1], ["b-aramasahinotori", 2480, 35800, 0, 1],
    ["jikon", 0, 16800, 20650], ["b-jikonjunmaiginjoomachimurokanama", 0, 17200, 19800], ["b-jikonjunmaiginjoomachinama", 0, 17200, 19800],
    ["b-jikonjunmaiginjohattannishikimurokanama", 0, 16800, 18700], ["b-jikonjunmaiginjosenbonnishikihiire", 0, 18800, 19800], ["b-jikonjunmaiginjoyamadanishikinama", 0, 19800, 20650],
    ["b-jikontokubetsujunmai", 0, 19000, 21500], ["b-jikontokubetsujunmaimurokanama", 0, 19000, 21500],
    ["b-isojimantokubetsuhonjozo", 2134, 4300, 0, 1], ["b-isojimanjunmaidaiginjoaiyama", 0, 6644], ["b-isojimandaiginjo", 0, 5980],
  ];
  const WHISKY = {
    JPY: [
      ["yamazaki-12", 17600, 26000, 27000], ["hakushu-12", 17600, 22500, 35800], ["b-theyamazakidistillersreserve", 8250], ["b-thehakushudistillersreserve", 8250],
      ["b-theyamazaki18yearold", 67100, 120000, 150000], ["b-yamazaki18yearold", 67100, 120000, 150000],
      ["b-thehakushu18yearold", 67100, 80300, 93000], ["b-hakushu18yearold", 67100, 80300, 93000],
      ["b-theyamazaki25yearold", 0, 857000, 1080000], ["b-thehakushu25yearold", 456500, 537000, 770000, 1], ["b-hibiki30yearold", 456500, 599000, 682000, 1],
      ["hibiki-harmony", 8800, 15000], ["hibiki-21", 67100, 88000], ["b-hibiki17yearold", 0, 78000], ["b-hibikiblenderschoice", 0, 19800],
      ["yoichi-sm", 7700, 6650], ["b-nikkamiyagikyosinglemalt", 7700, 6500, 6890], ["b-nikkataketsurupuremalt", 7700, 6448, 6930],
      ["b-yoichi10yearold", 13200, 18000, 33000], ["b-miyagikyo10yearold", 13200, 27745, 44000],
    ],
    USD: [
      ["blantons", 83, 92], ["b-georgetstagg", 155, 637, 700], ["b-williamlarueweller", 155, 965],
      ["b-wlweller12yearold", 50, 100, 140, 1], ["b-wellerfullproof", 50, 91, 125], ["b-wellercypb", 50, 250, 350], ["b-wellersinglebarrel", 50, 150, 200],
      ["b-oldwellerantique107", 50, 80, 110, 1], ["b-wlwellerspecialreserve", 24, 54, 0, 1], ["b-eaglerare10yearold", 45, 59, 0, 1], ["b-ehtaylorjrsinglebarrel", 70, 100, 125],
      ["b-oldripvanwinkle10yearold", 170, 520, 580], ["b-vanwinklespecialreserve12yearlotb", 200, 528, 610], ["b-oldripvanwinklepappyvanwinklesfamilyreserve15yea", 300, 1282, 1450],
      ["b-pappyvanwinklesfamilyreserve20year", 400, 1643, 2200], ["b-pappyvanwinklesfamilyreserve23year", 500, 2600, 3000],
    ],
    GBP: [
      ["macallan-18-sherry", 0, 260, 375], ["b-themacallan18yearsolddoublecask", 0, 295, 325], ["b-themacallan25yearsoldsherryoak", 0, 1725, 2000], ["b-themacallansherryoak30yearold", 0, 3900, 4000],
      ["springbank-10", 55.5, 59], ["b-springbank15yearold", 80], ["b-springbank18yearold", 120, 128], ["b-springbank21yearold", 270, 338],
      ["b-thebalvenie21yearoldportwood", 0, 224, 265], ["jw-blue", 0, 138, 158], ["b-johnniewalkerkinggeorgev", 0, 500, 550],
    ],
  };
  // 와인: 현지가가 아니라 해외 평균 판매가(달러, 750ml, 빈티지 전체). Wine-Searcher 평균·순위 기사와 판매점 검색값. 정가는 없어 시세만 싣는다
  const WINE = [
    ["drc", 22933, 23761], ["b-domainedelaromaneecontilatache", 7254], ["b-domainedelaromaneecontirichebourg", 5086], ["b-domainedelaromaneecontiromaneestvivant", 4055],
    ["b-domainedelaromaneecontigrandsechezeaux", 3879], ["b-domainedelaromaneecontigrandsechezeauxgrandcru", 3879], ["b-domainedelaromaneecontiechezeaux", 3755], ["b-domainedelaromaneecontiechezeauxgrandcru", 3755],
    ["b-domainedelaromaneeconticorton", 3336], ["b-domainedelaromaneeconticortongrandcru", 3336], ["b-domainedelaromaneecontimontrachetgrandcru", 11979],
    ["b-domaineleroyrichebourggrandcru", 11723], ["b-domainecochedurycortoncharlemagnegrandcru", 6466],
    ["petrus", 3634, 4288], ["b-lepin", 3657], ["b-chateauausone", 751], ["cheval-blanc", 735], ["yquem", 461, 488],
    ["lafite", 749, 1023], ["latour", 790, 805], ["chateau-margaux", 742, 764], ["haut-brion", 629, 650], ["mouton", 790, 795], ["b-chateauhautbrionblanc", 898, 949],
    ["b-screamingeaglecabernetsauvignon", 3700], ["b-harlanestate", 1743], ["b-harlanestateharlanestate", 1743], ["opus-one", 490],
    ["sassicaia", 200, 350], ["tignanello", 188, 197], ["b-solaiaantinori", 422], ["b-masseto", 1033], ["b-tenutadellornellaiamasseto", 1033], ["ornellaia", 343],
    ["b-louisroederercristal", 285], ["dom-perignon", 250, 300], ["krug-gc", 283, 296], ["b-salonlemesnilblancdeblancs", 500],
    ["grange", 617], ["vega-sicilia-unico", 627],
  ];
  // 중국술: 중국 현지 소매가(위안, 500ml). 2026년 12월 酒价内参·今日酒价 등, 생초(띠) 마오타이는 12-15 낱병 시세. 정가는 i茅台 판매가
  const BAIJIU = [
    ["moutai-feitian", 1639, 1753], ["b-moutai1935", 738, 679], ["b-kweichowmoutaijingpin", 0, 2384], ["b-moutaiprince", 218, 175, 200],
    /* 말띠는 2014년판인지 2026년판인지 항목에 없어 뺌 */ ["b-kweichowmoutaizodiacyearofthesnake", 2499, 2000], ["b-kweichowmoutaizodiacyearofthedragon", 2499, 2020],
    ["b-kweichowmoutaizodiacyearoftherabbit", 2499, 1800], ["b-kweichowmoutaizodiacyearofthetiger", 2499, 1900],
    ["wuliangye", 0, 778, 785], ["b-wuliangyepuwu8thgeneration500ml", 0, 778, 785], ["guojiao-1573", 0, 864, 871],
    ["b-langjiuqinghualang20", 0, 675], ["b-fenjiuqinghua20", 0, 376], ["b-qinghuafenjiu20", 0, 376], ["b-junpinxijiu", 0, 621],
    ["jiannanchun", 0, 403], ["b-jiannanchuncrystal", 0, 403], ["b-shuijingfangzhenniangno8", 0, 200, 280], ["b-shuijingfangjingtai", 0, 345, 470],
  ];
  // 코냑: 해외 판매가(달러, 700~750ml). Wine-Searcher 평균과 판매점 검색값
  const COGNAC = [
    ["louis-xiii", 3500, 4500], ["b-hennessyrichard", 5000], ["hennessy-paradis", 1499], ["hennessy-xo", 224, 230], ["remy-xo", 258],
    ["martell-xo", 305], ["martell-cordon-bleu", 201], ["hennessy-vsop", 60, 85], ["hennessy-vs", 40, 48], ["remy-vsop", 47, 50],
    ["remy-1738", 57, 60], ["b-martellblueswift", 50, 60], ["b-martellblueswiftvsop", 50, 60],
  ];
  const all = window.LIQUORS || [], byId = new Map(all.map((x) => [x.id, x])), FX = window.FX_REF || {};
  // 같은 술이 두 번 실린 항목은 국내 추정가를 앞 항목에 맞춘다 (셀러 기록이 걸려 있을 수 있어 항목은 지우지 않는다)
  for (const [dup, main] of [["b-yamazaki18yearold", "b-theyamazaki18yearold"], ["b-hakushu18yearold", "b-thehakushu18yearold"]]) {
    const a = byId.get(dup)?.price, b = byId.get(main)?.price; if (a && b) a.krw = b.krw;
  }
  const rowsAll = [["JPY", SAKE], ...Object.entries(WHISKY), ["CNY", BAIJIU], ["USD", [...WINE, ...COGNAC].map(([id, lo, hi = 0]) => [id, 0, lo, hi, 0]), 1]];
  for (const [cur, rows, global = 0] of rowsAll) for (const [id, t, lo = 0, hi = 0, ref = 0] of rows) {
    const p = byId.get(id)?.price; if (!p) continue;
    p.mk = { t, lo, hi, ref, g: global };
    p.local = lo ? (hi ? (lo + hi) / 2 : lo) : t;
    p.cur = cur;
    if (lo && p.krw) { p.krwEst = p.krw; delete p.krw; }
  }
  // 확인 못 한 고급 브랜드의 '등급 고정값'은 브랜드를 반영하지 못하므로 현지가를 보여 주지 않는다
  const BRAND = /juyondai|aramasa|jikon|kokuryu|dassai|kubota|hakkaisan|isojiman/i;
  for (const it of all) if (it.cat === "sake" && it.price && !it.price.mk && /등급 기준/.test(it.price.basis || "") && BRAND.test(it.en)) it.price.noJp = true;
  // v420: 국내 판매점 표시가를 검색해 확인한 와인 [이름, 최저, 최고, 대표값] (원, 750ml, 2026년 12월 검색. 데일리샷·키햐, 지라르댕은 Wine-Searcher 국내가 포함). 대표값이 없으면 가운데 값
  const KRW_SEEN = [
    ["Pierre Girardin Bourgogne Chardonnay Éclat de Calcaire", 95000, 146000, 108000], ["Louis Jadot Bourgogne Pinot Noir", 44900, 55000], ["William Fèvre Chablis", 58000, 74000],
    ["모엣 샹동 임페리얼 브뤼", 61900, 75000], ["뵈브 클리코 옐로 라벨", 69700, 101900], ["페리에 주에 벨 에포크", 235000, 342900, 270000], ["클라우디 베이 소비뇽 블랑", 45000, 52900],
    ["몬테스 알파 카베르네 소비뇽", 27900, 46000, 31000], ["몬테스 알파 엠", 145000, 145000], ["몬테스 퍼플 엔젤", 169000, 169000], ["알마비바", 299000, 399000, 330000], ["돈 멜초", 235000, 279800],
    ["샤또 딸보", 116000, 154000, 127900], ["케이머스 카베르네 소비뇽", 129600, 155000], ["펜폴즈 빈 389", 141000, 150000], ["마시 코스타세라 아마로네", 118000, 122000],
    ["반피 브루넬로 디 몬탈치노", 97900, 97900], ["가야 바르바레스코", 500000, 580000],
  ];
  for (const [n, lo, hi, main] of KRW_SEEN) for (const it of all) if (it.cat === "wine" && (it.ko === n || it.en === n) && it.price) {
    const p = it.price; p.krw = main || Math.round((lo + hi) / 2000) * 1000; p.seen = "2026.12"; p.seenR = lo === hi ? [lo] : [lo, hi];
  }
  // v421: 위스키·코냑·중국술·사케의 국내 판매가 [id, 최저, 최고, 대표값] (원, 2026년 12월 검색. 데일리샷 가격 안내·판매점 표시가). 검색에서 같은 제품·표준 용량으로 확인한 것만 (해외직구 가격만 있는 것은 뺌)
  const KRW_ID = [
    ["glenfiddich-12", 62000, 64000], ["glenfiddich-15", 91000, 106000], ["glenfiddich-18", 157000, 220000], ["balvenie-12-dw", 89900, 98000],
    ["macallan-12-sherry", 118000, 118000], ["macallan-12-dc", 94900, 94900], ["macallan-18-sherry", 449000, 449000], ["b-themacallan18yearsolddoublecask", 399000, 399000],
    ["b-themacallan25yearsoldsherryoak", 3470000, 3850000], ["glenlivet-12", 59000, 69000], ["glenmorangie-10", 68000, 92000, 78000], ["lagavulin-16", 134000, 142000],
    ["talisker-10", 67000, 69900], ["ardbeg-10", 90000, 90000], ["bowmore-12", 69000, 72000, 69000], ["dalmore-12", 99000, 99000],
    ["jw-black", 38900, 59000], ["jw-blue", 245000, 295800, 259000], ["ballantines-17", 93000, 99000], ["ballantines-30", 480000, 480000], ["chivas-12", 39000, 65900],
    ["royal-salute-21", 205000, 220000], ["yamazaki-12", 340000, 399000], ["hibiki-harmony", 148000, 148000], ["hibiki-21", 870000, 870000], ["b-hibiki30yearold", 6200000, 6200000],
    ["kakubin", 27000, 27000], ["jameson", 29000, 34000], ["wild-turkey-101", 40000, 40000], ["woodford-reserve", 75000, 75000],
    ["hennessy-vs", 64000, 68000], ["hennessy-vsop", 73000, 76000], ["hennessy-xo", 290000, 325400, 305000], ["hennessy-paradis", 1879000, 1879000],
    ["remy-vsop", 71000, 77000], ["remy-1738", 114500, 117500, 115000],
    ["moutai-feitian", 880000, 880000], ["b-moutaiprince", 160000, 160000], ["guojiao-1573", 285000, 285000], ["shuijingfang", 295000, 310000],
    ["yantai-guniang", 14900, 16000], ["kongfujia", 14900, 14900], ["dassai-45", 50000, 54000, 53000],
  ];
  for (const [id, lo, hi, main] of KRW_ID) { const p = byId.get(id)?.price; if (p) { p.krw = main || Math.round((lo + hi) / 2000) * 1000; p.seen = "2026.12"; p.seenR = lo === hi ? [lo] : [lo, hi]; } }
  // v420: 국내가 없이 미국 소매가만 있던 수입 와인은 '현지 추정'(미국가 ÷ 1.3)만 보여 국내 가격보다 크게 낮았다 → 국내 추정가를 넣는다.
  // 배수 1.35 = 위 18종의 국내 판매가 ÷ 미국 소매가의 중간값(0.9~1.9배). 20달러 미만 대중 와인은 확인한 값이 없어 그대로 둔다
  for (const it of all) { const p = it.price; if (it.cat !== "wine" || !p?.usd || p.krw || p.mk || it.country === "대한민국") continue;
    const mid = (p.usd[0] + p.usd[1]) / 2; if (mid >= 20) p.krw = Math.round(mid * 1.35 * (FX.KRW || 1400) / 1000) * 1000; }
  // v421: 시세를 따로 확인하지 않은 수입 위스키·코냑도 국내 추정가를 넣는다. 배수 = 위에서 확인한 국내 판매가 ÷ 미국 소매가의 중간값(위스키 0.93, 코냑 1.12).
  // 사케·중국술은 확인한 표본이 적고 0.4~1.8배로 벌어져 추정하지 않는다
  for (const it of all) { const p = it.price, k = { whisky: 0.93, cognac: 1.12 }[it.cat]; if (!k || !p?.usd || p.krw || p.mk || it.country === "대한민국") continue;
    p.krw = Math.round((p.usd[0] + p.usd[1]) / 2 * k * (FX.KRW || 1400) / 1000) * 1000; }
})();
