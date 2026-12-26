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
    ["b-kweichowmoutaizodiacyearofthehorse", 1899, 1830], ["b-kweichowmoutaizodiacyearofthesnake", 2499, 2000], ["b-kweichowmoutaizodiacyearofthedragon", 2499, 2020],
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
})();
