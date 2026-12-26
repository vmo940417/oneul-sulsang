/* v392: 고급·인기 사케의 일본 현지 정가·시세 (720ml, 엔). 2026-12-26 웹 검색으로 확인한 값만 싣는다.
 *  [id, 정가, 시세 하한, 시세 상한, 참고정가(1=비공식·과거 연도)] — 확인 못 한 칸은 0. 지어내지 않는다.
 *  출처: dassai.com 가격개정(2026-04), 朝日酒造 온라인숍 가격개정(2026-03), 若松屋·地酒のカクイ(八海山),
 *  黒龍은 판매점·価格.com, 十四代·新政·而今·磯自慢은 판매점·価格.com·낙찰 표시가. 갱신할 때는 다시 확인한 값만 고친다.
 *  data-price.js 다음에 불러와 price.local(외국어 화면의 현지가)도 확인값으로 바꾼다. price.krw(국내가)는 그대로. */
(() => {
  const ROWS = [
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
  const all = window.LIQUORS || [], byId = new Map(all.map((x) => [x.id, x]));
  for (const [id, t, lo = 0, hi = 0, ref = 0] of ROWS) {
    const it = byId.get(id); if (!it?.price) continue;
    it.price.jp = { t, lo, hi, ref };
    it.price.local = lo ? (hi ? Math.round((lo + hi) / 2) : lo) : t;
    it.price.cur = "JPY";
  }
  // 확인 못 한 고급 브랜드의 '등급 고정값'은 브랜드를 반영하지 못하므로 현지가를 보여 주지 않는다
  const BRAND = /juyondai|aramasa|jikon|kokuryu|dassai|kubota|hakkaisan|isojiman/i;
  for (const it of all) if (it.cat === "sake" && it.price && !it.price.jp && /등급 기준/.test(it.price.basis || "") && BRAND.test(it.en)) it.price.noJp = true;
})();
