// 오늘술상 회귀 테스트 (브라우저).  실행: node tests/regress.js
// 필요: Playwright(전역 설치 시 NODE_PATH=$(npm root -g)), 파이썬3 (테스트용 로컬 서버를 스스로 띄움).
// 결과: 항목마다 ok / FAIL 을 찍고, 하나라도 실패하면 종료 코드 1.
// 외부 사이트(환율·폰트·구글)는 막혀 있어도 되도록 짜여 있다 — 앱 자체 오류(pageerror)만 실패로 본다.
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { chromium, devices } = require("playwright");

const ROOT = path.join(__dirname, "..");
const PORT = 8800 + Math.floor(Math.random() * 100);
const BASE = `http://localhost:${PORT}/index.html`;
const AGE = () => localStorage.setItem("sulsajeon.age19", JSON.stringify({ ok: true, t: 1 }));
const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok: !!ok, detail }); console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? " — " + detail : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fresh(browser, opt = {}) {
  const ctx = await browser.newContext({ serviceWorkers: "block", ...opt.ctx });
  if (opt.age !== false) await ctx.addInitScript(AGE);
  if (opt.init) await ctx.addInitScript(opt.init);
  // 바깥 사이트는 바로 끊어서 기다리지 않게 (구글 렌즈는 따로 가로챔)
  await ctx.route(/^https?:\/\/(?!localhost)/, (r) => (opt.allow?.(r.request().url()) ? r.fallback() : r.abort()));
  const page = await ctx.newPage();
  const errs = []; page.on("pageerror", (e) => errs.push(e.message));
  return { ctx, page, errs };
}

async function main() {
  const srv = spawn("python3", ["-m", "http.server", String(PORT)], { cwd: ROOT, stdio: "ignore" });
  try {
    for (let i = 0; i < 40; i++) { try { const r = await fetch(BASE); if (r.ok) break; } catch {} await sleep(150); }
    const browser = await chromium.launch();

    /* 1. 버전 번호 짝 맞춤 (sw.js 캐시 이름 ↔ app.js APP_VERSION) */
    {
      const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), app = fs.readFileSync(path.join(ROOT, "app.js"), "utf8");
      const a = sw.match(/sulsang-v(\d+)/)?.[1], b = app.match(/APP_VERSION = "[^"]*-v(\d+)"/)?.[1];
      check("버전 번호 짝 (sw.js ↔ app.js)", a && a === b, `sw v${a} / app v${b}`);
      const shell = JSON.parse(sw.match(/const SHELL = (\[[^\]]*\])/)[1]);
      const missing = shell.filter((f) => f !== "./" && !fs.existsSync(path.join(ROOT, f)));
      check("SHELL 목록 파일이 모두 있음", !missing.length, missing.join(", "));
      const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
      const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((s) => !/^https?:/.test(s));
      const notCached = scripts.filter((s) => !shell.includes(s));
      check("index.html 스크립트가 모두 SHELL(오프라인)에 있음", !notCached.length, notCached.join(", "));
    }

    // 서로 상관없는 묶음은 동시에 돌린다 (각자 다른 브라우저 컨텍스트)
    const jobs = [];
    /* 2. 나이 확인 */
    jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser, { age: false });
      await page.goto(BASE); await page.waitForSelector("#ageGate", { timeout: 8000 }).catch(() => {});
      const shown = await page.$("#ageGate");
      if (shown) await page.click("#agYes");
      await sleep(400);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("sulsajeon.age19") || "null")?.ok);
      await page.reload(); await sleep(1200);
      const again = await page.$("#ageGate");
      check("나이 확인: 처음엔 뜨고, '네' 후 다시 안 뜸", shown && saved && !again);
      check("나이 확인: 앱 오류 없음", !errs.length, errs.join(" | "));
      await ctx.close();
    });

    /* v392: 사케 일본 정가·시세 */
    jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser);
      await page.goto(BASE + "#/item/b-aramasano6xtype/price"); await page.waitForSelector(".mk-price");
      const jp = (await page.$eval(".mk-price", (x) => x.innerText)).replace(/\s+/g, " ");
      await page.goto(BASE + "#/item/b-juyondaijunmaidaiginjo/price"); await page.waitForSelector(".price-card");
      const no = await page.$eval(".price-card", (x) => x.innerText);
      check("가격: 사케 일본 정가·시세 표시, 확인 못 한 등급 고정값은 숨김", jp.includes("¥3,280") && jp.includes("¥28,800~34,600") && no.includes("아래 링크") && !no.includes("현지에서는"), jp + " | " + no.replace(/\s+/g, " "));
      await page.goto(BASE + "#/item/b-pappyvanwinklesfamilyreserve20year/price"); await page.waitForSelector(".mk-price");
      const pv = (await page.$eval("#view", (x) => x.innerText)).replace(/\s+/g, " ");
      check("가격: 시세가 국내 추정가보다 비싸면 현지 시세가 대표 가격", pv.includes("미국 현지에서 살 때") && pv.includes("$1,643~2,200") && !pv.includes("국내에서 살 때"), pv.slice(0, 300));
      await page.goto(BASE + "#/item/drc/price"); await page.waitForSelector(".mk-price");
      const dr = (await page.$eval("#view", (x) => x.innerText)).replace(/\s+/g, " ");
      check("가격: 와인은 해외 시세를 대표 가격으로", dr.includes("해외 평균 판매가") && dr.includes("$22,933~23,761") && !dr.includes("국내에서 살 때"), dr.slice(0, 300));
      await page.goto(BASE + "#/item/moutai-feitian/price"); await page.waitForSelector(".mk-price");
      const mt = (await page.$eval("#view", (x) => x.innerText)).replace(/\s+/g, " ");
      check("가격: 국내 판매가가 있으면 대표 가격, 현지 시세는 함께 표시", mt.includes("국내에서 살 때 · 500ml") && mt.includes("880,000원") && mt.includes("CN¥1,753") && mt.includes("현지 시세"), mt.slice(0, 300));
      await page.goto(BASE + "#/pair"); await page.waitForSelector(".safety");
      const sf = (await page.$eval(".safety", (x) => x.innerText)).replace(/\s+/g, " ");
      check("음식 먼저: 음주 주의 안내", sf.includes("지나친 음주") && sf.includes("119") && sf.includes("개인정보처리방침"), sf);
      await page.goto(BASE + "#/settings"); await page.waitForSelector(".setnote");
      await page.click("#goBackup"); await page.waitForSelector(".set-tip #bkSave", { timeout: 3000 }).catch(() => {});
      const st = await page.evaluate(() => ({ bk: !!document.querySelector(".set-tip #bkSave"), share: !!document.querySelector('.set-row[data-sp="친구에게 알리기"]'), note: document.querySelector(".setnote").innerText }));
      check("설정: 내 기록 안내의 백업하기, 친구에게 알리기 없음", st.bk && !st.share && st.note.includes("이 휴대폰에만"), JSON.stringify(st));
      const n = await page.evaluate(() => window.LIQUORS.filter((x) => x.price?.mk).length);
      check("가격: 확인가의 술 번호가 모두 있음", n === 156 && !errs.length, n + " " + errs.join());
      await ctx.close();
    });

    /* 2-2. 음식 → 실제 병 추천 · 가격 표시 · 공유 카드 · 공유 링크 */
    jobs.push(async () => {
      const init = `navigator.canShare = () => true; navigator.share = (d) => { window.__shared = { files: (d.files || []).map((f) => [f.type, f.size]), url: d.url }; return Promise.resolve(); };`;
      const { ctx, page, errs } = await fresh(browser, { init });
      await page.goto(BASE + "#/pair?f=" + encodeURIComponent("삼겹살")); await page.waitForSelector(".pk-main");
      const first = await page.$eval(".pk-main", (x) => ({ id: x.dataset.id, txt: x.innerText }));
      check("추천: 병 이름·가격·점수가 나옴", first.id && /[만천] ?원/.test(first.txt) && first.txt.includes("점"), first.txt.split("\n").join(" "));
      check("추천: 가격대별 병이 2개 이상", (await page.$$(".pk-row")).length >= 2);
      await page.click("[data-next]");
      const second = await page.$eval(".pk-main", (x) => x.dataset.id);
      check("추천: '다른 병 보기'로 바뀜", second !== first.id);
      // v390: 1위→10위를 한 병씩, 다시 1위부터. 뒤로 와서 병이 고정된 상태에서도 다음 순위로
      const cyc = await page.evaluate(() => {
        const P = window.Pairing, rows = P.engine.pair("삼겹살").results, sid = () => P.styleOf(window.LIQUORS.find((x) => x.id === document.querySelector(".pk-main").dataset.id));
        const has = rows.filter((r) => r.beverage.id !== "sake_koshu" && P.pickBottles([r]).main).slice(0, 10).map((r) => r.beverage.id), seen = [];
        for (let i = 1; i < 21; i++) { seen.push(sid()); document.querySelector("[data-next]").click(); }
        return { ok: has.length === 10 && seen.every((x, i) => x === has[(i + 1) % 10]), last: sid() === has[1], third: has[3], seen };
      });
      check("추천: '다른 병 보기'가 스타일 1위→10위를 한 병씩 돌고 다시 1위", cyc.ok && cyc.last, JSON.stringify(cyc));
      await page.click("[data-next]"); await page.reload(); await page.waitForSelector(".pk-main"); await page.click("[data-next]");
      const cont = await page.evaluate(() => window.Pairing.styleOf(window.LIQUORS.find((x) => x.id === document.querySelector(".pk-main").dataset.id)));
      check("추천: 새로 고친 뒤에도 '다른 병 보기'는 보던 병의 다음 순위", cont === cyc.third, cont);
      const shown = await page.$eval(".pk-main", (x) => x.dataset.id);
      await page.click("[data-share]"); await page.waitForSelector("#shareSheet .sc-prev img");
      const sh = await page.evaluate(() => ({ img: !!document.querySelector("#shareSheet [data-img]"), w: document.querySelector("#shareSheet .sc-prev img").naturalWidth, btns: document.querySelectorAll("#shareSheet button").length }));
      check("공유: 카드 미리보기와 링크 보내기 버튼 하나", !sh.img && sh.w > 0 && sh.btns === 2, JSON.stringify(sh));
      await page.click("#shareSheet [data-link]");
      const url = await page.evaluate(() => window.__shared.url);
      await page.goto(url); await page.reload(); await page.waitForSelector(".pk-main");
      check("공유: 링크를 열면 같은 병이 나옴", (await page.$eval(".pk-main", (x) => x.dataset.id)) === shown);
      // 가격대 목록에서 다른 병을 골라도 음식과 함께 공유되고, 뒤로 오면 고르던 병이 그대로
      const row = await page.$eval(".pk-row", (x) => x.dataset.id);
      const rowsBefore = await page.$$eval(".pk-row", (L) => L.map((x) => x.dataset.id).join());
      await page.click(".pk-row"); await sleep(600);
      const st = await page.evaluate(() => ({ hash: location.hash, main: document.querySelector(".pk-main")?.dataset.id, rows: [...document.querySelectorAll(".pk-row")].map((x) => x.dataset.id).join(), on: document.querySelector(".pk-row[aria-current]")?.dataset.id, top: document.querySelector(".pk")?.getBoundingClientRect().top }));
      check("추천: 가격대에서 고르면 같은 화면의 카드가 바뀜", st.hash.startsWith("#/pair") && st.main === row && st.on === row && st.rows === rowsBefore && st.top >= 0 && st.top < 400, JSON.stringify(st));
      await page.click(".pk-main"); await page.waitForSelector("[data-share-it]");
      check("상세: 음식을 고르고 온 술이면 '추천' 탭 유지", await page.$eval('#tabbar [data-tab="pair"]', (x) => x.classList.contains("active")));
      await page.click('#dtabs [data-t="pairing"]'); await page.waitForSelector(".p-foods");
      check("상세: 페어링 탭에 음식 먼저로 가는 버튼이 없음", await page.evaluate(() => !!document.querySelector(".p-foods") && !document.querySelector('#view a[href="#/pair"]')));
      await page.click('#dtabs [data-t="price"]'); await page.click("[data-share-it]"); await page.waitForSelector("#shareSheet .sc-prev img");
      await page.click("#shareSheet [data-link]"); const url2 = await page.evaluate(() => window.__shared.url);
      check("공유: 가격대에서 고른 병도 음식과 함께 공유", url2.includes("/pair?f=") && url2.endsWith("&b=" + encodeURIComponent(row)), decodeURIComponent(url2.split("#")[1]));
      await page.click("#shareSheet [data-close]"); await sleep(400); await page.goBack(); await page.waitForSelector(".pk-main");
      check("추천: 상세에서 뒤로 오면 고르던 병이 그대로", (await page.$eval(".pk-main", (x) => x.dataset.id)) === row);
      // 음식을 두 번 검색한 뒤에도 상세에서 '뒤로'는 방금 음식·방금 병으로
      await page.fill("#pf", "광어회"); await page.press("#pf", "Enter"); await page.waitForFunction(() => decodeURIComponent(location.hash).includes("광어회") && document.querySelector(".pk-row")); await sleep(400);
      const row2 = await page.$eval(".pk-row", (x) => x.dataset.id);
      await page.click(".pk-row"); await sleep(600); await page.click(".pk-main"); await page.waitForSelector("[data-share-it]"); await page.goBack(); await page.waitForSelector(".pk-main");
      const bk = await page.evaluate(() => ({ h: decodeURIComponent(location.hash), id: document.querySelector(".pk-main").dataset.id }));
      check("추천: 음식을 두 번 찾아도 '뒤로'는 방금 음식", bk.h.includes("광어회") && bk.id === row2, JSON.stringify(bk));
      await page.goto(BASE + "#/item/opus-one/overview"); await page.waitForSelector("#shareIt"); await page.click("#shareIt"); await page.waitForSelector("#shareSheet .sc-prev img");
      await page.click("#shareSheet [data-link]");
      check("공유: 음식 없이 술만도 공유", (await page.evaluate(() => window.__shared.url)).endsWith("#/item/opus-one/overview"));
      await page.click("#shareSheet [data-close]"); await sleep(300);
      const none = await page.evaluate(() => { const P = window.Pairing; return P.data.foods.filter((f) => !P.pickBottles(P.engine.pair(f.name_ko).results).main).length; });
      check("추천: 모든 음식에 병이 하나 이상", none === 0, `없는 음식 ${none}`);
      check("추천·공유: 앱 오류 없음", !errs.length, errs.join(" | "));
      await ctx.close();
    });

    /* 2-3. 탭 3개 · 마신 기록(셀러에 없는 술) · 랭킹에서 뒤로 */
    jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser);
      await page.goto(BASE + "#/pair"); await page.waitForSelector("#pform");
      check("탭: 음식 먼저·술 먼저·내 셀러 3개", (await page.$$eval("#tabbar button", (L) => L.map((x) => x.innerText.trim()).join())) === "음식 먼저,술 먼저,내 셀러");
      await page.click('#tabbar [data-tab="cellar"]'); await page.waitForSelector("#logAdd");
      await page.click("#logAdd"); await page.fill('[name="nm"]', "오퍼스"); await page.click("#dSug button");
      await page.fill('[name="food"]', "채끝 스테이크"); await page.fill('[name="score"]', "94"); await page.click("#editSheet [type=submit]");
      await page.waitForSelector("#logList .item"); await sleep(500);
      const log = await page.evaluate(() => { const c = JSON.parse(localStorage.getItem("sulsajeon.cellar")); return { log: c.log, n: c.bottles.length, txt: document.querySelector("#logList").innerText }; });
      check("마신 기록: 셀러에 없는 술도 남음", log.log.length === 1 && log.log[0].itemId && !log.log[0].bottleId && log.n === 0 && log.txt.includes("94"), log.txt.split("\n").join(" "));
      await page.click("#logList .item"); await page.waitForSelector("#dDel"); await page.fill('[name="score"]', "95"); await page.click("#editSheet [type=submit]"); await sleep(400);
      check("마신 기록: 고치면 바뀜", (await page.$eval("#logList", (x) => x.innerText)).includes("95"));
      await page.click('#tabbar [data-tab="search"]'); await page.waitForSelector('a[href="#/ranking/wine"]');
      await page.click('a[href="#/ranking/wine"]'); await page.waitForSelector("#rChips", { state: "attached" }); await page.goBack(); await sleep(500);
      check("랭킹: 검색에서 열고 뒤로 가면 검색", (await page.evaluate(() => location.hash)) === "#/search");
      check("탭·기록: 앱 오류 없음", !errs.length, errs.join(" | "));
      await ctx.close();
    });

    /* 2-4. '뒤로'는 언제나 직전 화면 · 돌아온 자리 · 음식을 고른 화면은 모두 같은 카드 */
    jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser);
      const hash = () => page.evaluate(() => decodeURIComponent(location.hash) || "#/pair");
      const tap = async (s, n = 0) => { await page.locator(s).nth(n).waitFor({ state: "attached" }); await page.locator(s).nth(n).evaluate((x) => x.click()); await sleep(450); };
      let nth = 0;
      const walk = async (name, steps) => {      // 단계마다 주소를 적어 두고, 뒤로를 눌러 거꾸로 같은 주소가 나오는지
        await page.goto(BASE + "?w=" + ++nth + "#/pair"); await page.waitForSelector("#pform"); await sleep(300);   // 새 문서로 열어 기록을 새로 시작
        const seen = [await hash()], got = [];
        for (const s of steps) { await s(); seen.push(await hash()); }
        for (let i = seen.length - 2, n = 0; i >= 0 && n < 3; i--, n++) { await page.goBack(); await sleep(450); got.push(await hash()); }   // 네 번째 '뒤로'는 앱 종료 (아래 검사)
        const want = seen.slice(0, -1).reverse().slice(0, 3); check(`뒤로: ${name}`, got.join() === want.join(), got.join() === want.join() ? "" : `기대 ${want.join(" ← ")} / 실제 ${got.join(" ← ")}`);
      };
      const tab = (k) => () => tap(`#tabbar [data-tab="${k}"]`), find = (q) => async () => { await page.click("#q"); await page.fill("#q", q); await sleep(500); };
      const food = (f) => async () => { await page.fill("#pf", f); await page.press("#pf", "Enter"); await sleep(500); };
      const open = (h) => async () => { await page.evaluate((h) => (location.hash = h), h); await sleep(450); };
      await walk("검색 결과 → 상세 → 스타일", [tab("search"), find("오퍼스"), () => tap("#results .item[data-id]"), open("#/style/cabernet_sauvignon")]);
      await walk("검색 → 랭킹 → 설정 → 사용법", [tab("search"), () => tap('a[href="#/ranking/wine"]'), () => tap("#setBtn"), open("#/howto")]);
      await walk("탭 옮기기", [tab("search"), tab("cellar"), tab("pair")]);
      await walk("추천 결과 → 내 술 탭", [food("삼겹살"), tab("cellar")]);
      await walk("음식 두 번", [food("삼겹살"), food("광어회"), () => tap("#ppick .pk-main")]);
      // v374: 이어서 네 번 누르면 앱 밖으로 (기록 맨 앞의 빈 문서로 나감)
      const start = async () => { const p = await ctx.newPage(); await p.goto(BASE + "#/pair"); await p.waitForSelector("#pform"); await p.waitForTimeout(300);
        for (const h of ["#/search", "#/ranking/wine", "#/item/opus-one/overview", "#/style/nebbiolo", "#/howto", "#/settings", "#/item/sassicaia/overview"]) { await p.evaluate((h) => { const a = document.createElement("a"); a.href = h; document.body.append(a); a.click(); a.remove(); }, h); await p.waitForTimeout(250); } return p; };
      const back = async (p) => { await p.goBack().catch(() => {}); await p.waitForTimeout(450); return p.url() === "about:blank" ? "종료" : p.evaluate(() => location.hash); };
      const tipOn = (p) => p.evaluate(() => { const t = document.querySelector("#toast"); return !t.classList.contains("hidden") && t.textContent.includes("한 번 더 누르면 앱이 종료돼요"); }), tips = [];
      const p1 = await start(), b1 = []; for (let i = 0; i < 4; i++) { b1.push(await back(p1)); if (i === 2) b1.push(await p1.evaluate(() => (document.querySelector("#view").innerText.trim().length > 50 ? "그려짐" : "빈 화면"))); if (i === 1 || i === 2) tips.push(await tipOn(p1)); }
      check("뒤로: 네 번 누르면 앱이 꺼짐", b1.join() === "#/settings,#/howto,#/style/nebbiolo,그려짐,종료", b1.join(" → ")); await p1.close();
      const p2 = await start(), b2 = [await back(p2), await back(p2)]; await p2.evaluate(() => document.body.click()); b2.push(await back(p2), await back(p2), await back(p2), await back(p2));
      check("뒤로: 중간에 화면을 누르면 다시 셈", b2.join() === "#/settings,#/howto,#/style/nebbiolo,#/item/opus-one/overview,#/ranking/wine,종료", b2.join(" → ")); await p2.close();
      const p3 = await start(), b3 = []; for (let i = 0; i < 3; i++) b3.push(await back(p3)); await p3.evaluate(() => { const a = document.createElement("a"); a.href = "#/ranking/wine"; document.body.append(a); a.click(); a.remove(); }); await p3.waitForTimeout(300);
      b3.push(await p3.evaluate(() => location.hash), await back(p3), await p3.evaluate(() => !!document.querySelector("#rChips")), await back(p3));
      check("뒤로: 세 번 뒤에 다른 화면을 열어도 정상", b3.join() === "#/settings,#/howto,#/style/nebbiolo,#/ranking/wine,#/style/nebbiolo,false,종료", b3.join(" → ")); await p3.close();
      const p4 = await ctx.newPage(); await p4.goto(BASE + "#/pair"); await p4.waitForSelector("#pform"); await p4.waitForTimeout(300);   // 세 화면만 열었을 때: 세 번째가 곧 첫 화면
      for (const h of ["#/ranking/wine", "#/howto", "#/settings"]) { await p4.evaluate((h) => { const a = document.createElement("a"); a.href = h; document.body.append(a); a.click(); a.remove(); }, h); await p4.waitForTimeout(250); }
      await back(p4); await back(p4); tips.push(await tipOn(p4)); await back(p4); tips.push(await tipOn(p4)); const last = await back(p4); await p4.close();
      check("뒤로: 세 번째에만 종료 안내 팝업", tips.join() === "false,true,false,true" && last === "종료", tips.join() + " " + last);
      // 돌아온 자리
      await page.goto(BASE + "#/browse/wine"); await page.waitForSelector("#view .list .item"); await page.evaluate(() => scrollTo(0, 2400)); await sleep(300);
      await tap("#view .list .item[data-id]", 30); await page.goBack(); await sleep(800);
      const y = await page.evaluate(() => scrollY); check("뒤로: 목록에서 보던 자리로", Math.abs(y - 2400) < 30, `2400 → ${y}`);
      // 같은 카드
      const card = {};
      await page.goto(BASE + "#/style/nebbiolo?f=" + encodeURIComponent("삼겹살")); await page.waitForSelector("#scard .pk-main"); await tap("#sprod .item[data-id]", 4);
      card.스타일 = await page.evaluate(() => location.hash.startsWith("#/style/") && document.querySelector("#scard .pk-main").dataset.id === document.querySelector("#sprod [aria-current]")?.dataset.id);
      for (const [k, h] of [["상세", "#/item/sassicaia/overview?f="], ["추천", "#/pair?f="]]) { await page.goto(BASE + h + encodeURIComponent("스테이크")); await page.waitForSelector(".pk-main"); await sleep(300); card[k] = await page.evaluate(() => !!document.querySelector(".pk .pk-main .p-score") && !!document.querySelector(".pk .pk-why") && !!document.querySelector(".pk [data-share], .pk [data-share-it]") && !document.querySelector(".hero2:not(.only-stats) h2")?.offsetParent); }
      check("카드: 음식을 고른 술은 화면마다 같은 카드", Object.values(card).every(Boolean), JSON.stringify(card));
      check("뒤로·카드: 앱 오류 없음", !errs.length, errs.join(" | "));
      await ctx.close();
    });

    /* 3. 주요 화면 — 6개 언어 모두 오류 없이 그려짐 */
    for (const lang of ["ko", "ja", "en", "fr", "it", "zh"]) jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser, { init: `localStorage.setItem("sulsajeon.lang", ${JSON.stringify(JSON.stringify(lang))})` });
      const empty = [];
      for (const h of ["#/pair", "#/search", "#/cellar", "#/ranking", "#/guide", "#/settings", "#/howto", "#/browse/wine", "#/cellar/dash"]) {
        await page.goto(BASE + h); await sleep(700);
        const len = await page.evaluate(() => document.querySelector("#view")?.innerText.trim().length || 0);
        if (len < 20) empty.push(h);
      }
      check(`주요 화면 9곳 (${lang})`, !errs.length && !empty.length, [...errs, ...empty.map((h) => "빈 화면 " + h)].join(" | "));
      await ctx.close();
    });

    /* 4~11 은 같은 화면·저장소를 이어서 쓰므로 한 묶음 */
    jobs.push(async () => {
    const { ctx, page, errs } = await fresh(browser, { allow: (u) => u.startsWith("https://lens.google.com/") });

    /* 4. 술 검색 → 상세 */
    {
      await page.goto(BASE + "#/search"); await sleep(1200);
      await page.fill("#q", "오퍼스 원"); await sleep(900);
      const n = await page.$$eval("#results .item", (L) => L.length);
      const href = await page.$eval("#results a[href*='#/item/'], #results [data-id]", (a) => a.getAttribute("href") || a.dataset.id).catch(() => null);
      check("술 검색: '오퍼스 원' 결과", n > 0, `${n}건`);
      if (href) { await page.goto(BASE + (href.startsWith("#") ? href : `#/item/${encodeURIComponent(href)}/overview`)); await sleep(1200); }
      const title = await page.evaluate(() => document.querySelector("#view")?.innerText.slice(0, 200) || "");
      check("술 상세 화면 열림", /오퍼스|Opus/i.test(title));
    }

    /* 5. 최근 추가한 술이 검색됨 (데이터 파일 등록 확인) */
    {
      const want = { "반 폴크센": "Scharzhofberger", "골든 블랑": "Five Star", "아이씬주로": "正黄旗", "리버스 마리": "Summa", "켄달 잭슨": "Camelot", "타임세터": "Timesetter" };
      const miss = [];
      await page.goto(BASE + "#/search"); await sleep(800);
      for (const [q, k] of Object.entries(want)) {
        await page.fill("#q", q); await sleep(700);
        const txt = await page.$$eval("#results .item", (L) => L.map((x) => x.innerText).join("\n"));
        if (!txt.includes(k)) miss.push(q);
      }
      check("최근 추가한 술 6묶음이 검색됨", !miss.length, miss.join(", "));
    }

    /* 6. 음식 먼저 — 음식 찾기·페어링 엔진 */
    {
      await page.goto(BASE + "#/pair"); await sleep(1200);
      const r = await page.evaluate(() => {
        const E = window.PairingEngine.createEngine(window.PAIRING_DATA);
        const f = E.findFood("등뼈찜"); const res = f ? E.pair(f.name_ko || f.food?.name_ko) : null; const list = Array.isArray(res) ? res : (res?.results || res?.top || res?.ranked || []);
        return { food: f?.name_ko || f?.food?.name_ko || null, n: window.PAIRING_DATA.foods.length, ids: new Set(window.PAIRING_DATA.foods.map((x) => x.id)).size, top: list.length };
      }).catch((e) => ({ err: e.message }));
      check("페어링: '등뼈찜' 음식 찾기 + 추천 술", r.food && r.food.includes("등뼈찜") && r.top > 0, JSON.stringify(r));
      check("페어링: 음식 id 중복 없음", r.n && r.n === r.ids, `${r.n}종 / 고유 ${r.ids}`);
    }

    /* 7. 셀러 — 서둘러 마실 술 필터·음영 */
    {
      await page.evaluate(() => {
        localStorage.setItem("sulsajeon.cellar", JSON.stringify({ bottles: [
          { id: "old", itemId: "", name: "오래된 와인", vintage: "1990", size: 750, qty: 2, buyDate: "2020-01-01", winFrom: "1995", winTo: "2005" },
          { id: "young", itemId: "", name: "어린 와인", vintage: "2024", size: 750, qty: 1, buyDate: "2025-01-01", winFrom: "2030", winTo: "2040" } ], log: [] }));
      });
      await page.goto(BASE + "#/cellar/soon"); await sleep(1400);
      const s = await page.evaluate(() => ({ chip: document.querySelector("#cf .chip.active")?.textContent, rows: [...document.querySelectorAll(".cbtl")].map((x) => x.innerText.split("\n")[0]), hurry: document.querySelectorAll(".cbtl.hurry").length }));
      check("셀러: 알림 주소(#/cellar/soon) → '서둘러 마실 술' 필터", s.chip === "서둘러 마실 술" && s.rows.length === 1 && /오래된/.test(s.rows[0]), JSON.stringify(s));
      check("셀러: 서둘러 마실 병에 음영", s.hurry === 1);
    }

    /* 8. 백업 → 비우기 → 복원 */
    {
      await page.goto(BASE + "#/settings"); await sleep(900);
      await page.click('.set-row[data-sp="데이터"]'); await sleep(600);   // 설정은 줄을 눌러야 칸이 열린다
      const [dl] = await Promise.all([page.waitForEvent("download"), page.evaluate(() => document.querySelector("#bkSave").click())]);
      const file = path.join(os.tmpdir(), `sulsang-bk-${PORT}.json`); await dl.saveAs(file);
      const bk = JSON.parse(fs.readFileSync(file, "utf8"));
      check("백업 파일 저장 (셀러 포함)", bk.kind === "full-backup" && bk.data?.cellar?.bottles?.length === 2);
      await page.evaluate(() => localStorage.removeItem("sulsajeon.cellar"));
      page.once("dialog", (d) => d.accept());
      await page.setInputFiles("#bkFile", file); await sleep(2200);
      const n = await page.evaluate(() => JSON.parse(localStorage.getItem("sulsajeon.cellar") || "{}").bottles?.length || 0);
      check("백업 복원 → 셀러 2병 돌아옴", n === 2, `${n}병`);
      fs.rmSync(file, { force: true });
    }

    /* 9. 아이콘 꾹 누르기 바로가기 — 최근 본 음식/술 */
    {
      await page.evaluate(() => { localStorage.setItem("sulsajeon.pairRecent", JSON.stringify(["삼겹살"])); localStorage.setItem("sulsajeon.recent", JSON.stringify(["b-chateaubatailley"])); });
      const got = {};
      for (const [h, k] of [["#/pair?recent=1", "food"], ["#/search?recent=1", "drink"]]) {
        await page.goto(BASE + "#/settings"); await sleep(400);
        await page.evaluate((x) => (location.hash = x), h); await sleep(2200);
        got[k] = await page.evaluate(() => document.querySelector(".gtip-h")?.textContent || (document.querySelector("#pRecBox:not(.hidden), [data-pane=recent]:not(.hidden)") ? "열림" : ""));
      }
      check("바로가기: 최근 본 음식 목록이 펼쳐짐", !!got.food, got.food);
      check("바로가기: 최근 본 술 목록이 펼쳐짐", !!got.drink, got.drink);
    }

    /* 10. 공유로 들어온 이름 → 바로 검색 */
    {
      await page.goto(`http://localhost:${PORT}/index.html?title=&text=${encodeURIComponent("Opus One 2019\nhttps://example.com")}&url=`); await sleep(1800);
      const s = await page.evaluate(() => ({ h: location.hash, search: location.search, q: document.querySelector("#q")?.value, n: document.querySelectorAll("#results .item").length }));
      check("공유 받기: 'Opus One 2019' → 검색", s.q === "Opus One 2019" && s.n > 0 && !s.search, JSON.stringify(s));
    }

    /* 11. 사진 검색 → 라벨 글자 먼저 읽기 → 버튼을 누르면 구글 렌즈 */
    {
      let hit = null;
      await ctx.route("https://lens.google.com/**", async (r) => { const q = r.request(); hit = { m: q.method(), f: /name="encoded_image"; filename=/.test((q.postDataBuffer() || Buffer.alloc(0)).toString("latin1")) }; await r.fulfill({ status: 200, contentType: "text/html", body: "<h1>lens</h1>" }); });
      await page.goto(BASE + "#/search"); await sleep(1000);
      const shot = path.join(os.tmpdir(), `sulsang-shot-${PORT}.jpg`);
      const lab = await ctx.newPage(); await lab.setViewportSize({ width: 900, height: 1000 });
      await lab.setContent(`<body style="margin:0;background:#f4efe2;text-align:center;font-family:serif;color:#222;padding-top:160px"><div style="font-size:96px">CLOUDY BAY</div><div style="font-size:52px;margin:50px">SAUVIGNON BLANC</div><div style="font-size:40px">MARLBOROUGH NEW ZEALAND</div><div style="font-size:40px;margin:40px">2023</div></body>`);
      await lab.screenshot({ path: shot, type: "jpeg" }); await lab.close();
      await page.setInputFiles("#camInput", shot);
      const first = await page.waitForSelector("#lensSheet .ocr-list .item .name, #lensSheet .ocr-list .item", { timeout: 60000 }).then((x) => x.innerText()).catch(() => "");
      check("사진 검색: 라벨 글자를 읽어 후보를 보여 줌", /클라우디 베이 소비뇽 블랑/.test(first), first.replace(/\n+/g, " ").slice(0, 60));
      check("사진 검색: Gemini 키 안내가 안 보임", !/Gemini/i.test(await page.innerText("#lensSheet")));
      check("사진 검색: 렌즈로 저절로 넘어가지 않음", !hit && !!(await page.$("#lensSheet")));
      await page.evaluate(() => { window.__shared = null; navigator.canShare = () => true; navigator.share = async (d) => { window.__shared = { n: d.files?.length, type: d.files?.[0]?.type }; }; });
      await page.click('#lensSheet [data-a="lens"]'); await sleep(2000);
      const shared = await page.evaluate(() => window.__shared);
      check("사진 검색: 구글 렌즈 열기 → 사진을 공유 창으로 (렌즈 직접 업로드 없음 — 403)", shared?.n === 1 && /^image\//.test(shared.type) && !hit, JSON.stringify({ shared, hit }));
      // 못 읽는 사진 → 엉뚱한 목록 대신 렌즈 안내
      const blur = await ctx.newPage(); await blur.setViewportSize({ width: 700, height: 700 });
      await blur.setContent(`<body style="margin:0;height:700px;background:repeating-linear-gradient(45deg,#777 0 40px,#eee 40px 80px)">`);
      await blur.screenshot({ path: shot, type: "jpeg" }); await blur.close();
      await page.evaluate(() => { document.querySelector("#lensSheet")?.remove(); document.querySelector("#camInput").value = ""; });   // 앱의 openCamera 처럼 비우고
      await page.setInputFiles("#camInput", shot);
      const miss = await page.waitForSelector("#lensSheet .ocr-box .ocr-h", { timeout: 30000 }).then((x) => x.innerText()).catch(async (e) => "X " + e.message.split("\n")[0] + " / " + (await page.evaluate(() => (document.querySelector("#lensSheet")?.innerText || "시트 없음") + location.hash).catch(() => "")).replace(/\n+/g, " ").slice(0, 150));
      check("사진 검색: 못 읽으면 후보 목록 없이 구글 렌즈로", /찾지 못했어요/.test(miss) && !(await page.$("#lensSheet .ocr-list")), miss);
      await page.evaluate(() => document.querySelector("#lensSheet")?.remove());
      // v378: 랭킹에서 종류를 고르면 말풍선이 닫힌 뒤에도 그 종류로 남아야 함 (전에는 와인으로 되돌아갔음)
      await page.goto(BASE + "?rk=1#/ranking/wine"); await sleep(900);
      const rk = [];
      for (const k of ["sake", "beer", "wine"]) { await page.click('.bsel[data-bsel="rChips"]'); await sleep(250); await page.click(`.gtip #rChips [data-c="${k}"]`); await sleep(600); rk.push(await page.evaluate(() => location.hash.split("/")[2] + ":" + document.querySelector("#rChips .active")?.dataset.c)); }
      check("랭킹: 종류 버튼을 누르면 그 종류로 바뀜", rk.join() === "sake:sake,beer:beer,wine:wine", rk.join());
      // v377: 사진 검색 AI(Gemini)는 삭제 — 메뉴가 없고, 전에 저장한 키도 지워짐
      await page.evaluate(() => { localStorage.setItem("sulsajeon.gemini", '"x"'); localStorage.setItem("sulsajeon.aiMenu", "true"); });
      await page.goto(BASE + "?r=1#/settings"); await sleep(800);
      const ai = await page.evaluate(() => ({ row: !!document.querySelector('.set-row[data-sp^="사진 검색 AI"]'), txt: /gemini/i.test(document.body.innerText), key: localStorage.getItem("sulsajeon.gemini"), menu: localStorage.getItem("sulsajeon.aiMenu"), rows: document.querySelectorAll(".set-row").length }));
      check("설정: 사진 검색 AI 없음, 저장된 키 지워짐", ai.rows >= 5 && !ai.row && !ai.txt && ai.key === null && ai.menu === null, JSON.stringify(ai));
      const num = await page.evaluate(() => window.LIQUORS.filter((x) => (x.ratings || []).some((r) => /근사|통상/.test(r.note || "") || /^(Vivino|Robert Parker|Wine Spectator|James Suckling)/.test(r.src) && /\d/.test(r.score || ""))).length);
      check("평가: 매체 점수(근사치)를 싣지 않음", num === 0, String(num));
      fs.rmSync(shot, { force: true });
    }

    check("기능 검사 중 앱 오류 없음", !errs.length, errs.join(" | "));
    await ctx.close();
    });

    /* 12. 앱 설정 파일(manifest) — 크롬 검사 + 공유 받기·바로가기 */
    jobs.push(async () => {
      const c2 = await browser.newContext(); await c2.addInitScript(AGE); const p2 = await c2.newPage();
      await p2.goto(BASE); await sleep(1500);
      const s = await c2.newCDPSession(p2); const r = await s.send("Page.getAppManifest");
      const crit = (r.errors || []).filter((e) => e.critical); const warn = (r.errors || []).filter((e) => !e.critical);
      check("manifest: 크롬 검사 오류·경고 없음", !crit.length && !warn.length, [...crit, ...warn].map((e) => e.message).join(" | "));
      const bad = [];
      for (const f of fs.readdirSync(ROOT).filter((x) => /^manifest.*\.webmanifest$/.test(x))) {
        const m = JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
        if (m.share_target?.method !== "GET" || m.share_target?.params?.text !== "text") bad.push(f + " share_target");
        if ((m.shortcuts || []).length > 3) bad.push(f + " 바로가기 4개 이상");
      }
      check("manifest 6개 언어: 공유 받기 설정", !bad.length, bad.join(", "));
      await c2.close();
    });

    /* v382: 셀러에 새로 추가 · 종류별 용량 · 대표 술 점수 · 한국 대표 조합 */
    jobs.push(async () => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(AGE);
      await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
      const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      await p.goto(BASE + "#/cellar"); await p.getByText("＋ 셀러에 추가").first().click();
      await p.fill("#bq", "샤또 딸보"); await p.click('#bRes [data-pid="talbot"]'); await p.click('#editSheet button[type="submit"]'); await sleep(600);
      const at = await p.evaluate(() => location.hash); await p.evaluate(() => history.back()); await sleep(600);
      const v = await p.evaluate(() => document.querySelector("#view").innerText);
      check("셀러: 새 병을 추가하면 바로 보임", /^#\/cellar\/.+/.test(at) && v.includes("1병") && !v.includes("비어 있어요") && !errs.length, at + " " + errs.join());
      const size = {};
      for (const [k, id] of [["소주", "b-chamisuloriginal"], ["맥주", "b-cassfresh"], ["막걸리", "b-jipyeongsaengssalmakgeolli"], ["와인", "talbot"]]) {
        await p.goto(BASE + "#/item/" + id); await p.waitForSelector("#toCellar"); await p.click("#toCellar"); size[k] = await p.$eval('#editSheet [name="size"]', (x) => x.value); await p.click("#editSheet [data-close]"); }
      check("셀러: 술 종류에 맞는 기본 용량", JSON.stringify(size) === JSON.stringify({ 소주: "360", 맥주: "500", 막걸리: "750", 와인: "750" }), JSON.stringify(size));
      const r = await p.evaluate(() => { const P = window.Pairing, top = (n) => P.engine.pair(n).results[0].beverage.id; let bad = [];
        for (const f of P.data.foods) { const all = P.engine.pair(f.name_ko).results; for (const t of ["all", "wine", "sake", "korean", "beer"]) { const x = P.pickBottles(t === "all" ? all : all.filter((r) => r.beverage.type === t)); if (x.main && x.bands.some((b) => b.r.score > x.main.r.score)) bad.push(f.name_ko + "/" + t); } }
        return { bad, 삼겹살: top("삼겹살"), 치킨: top("후라이드 치킨"), 해물파전: top("해물파전"), 스테이크: top("스테이크") }; });
      check("추천: 대표 술보다 점수가 높은 술이 목록에 없음", !r.bad.length, r.bad.slice(0, 5).join());
      check("추천: 삼겹살 소주 · 파전 막걸리 · 치킨 맥주", r.삼겹살 === "soju_diluted" && r.치킨 === "beer_lager" && r.해물파전 === "makgeolli" && r.스테이크 === "cabernet_sauvignon", JSON.stringify(r));
      const q = await p.evaluate(() => { const { engine: E, data: D } = window.Pairing, out = { name: [], real: [], order: [], red: [], sweet: [], neb: [], sushi: [] };
        for (const f of D.foods) { if (E.findFood(f.name_ko).name_ko !== f.name_ko) out.name.push(f.name_ko);
          const x = E.pair(f.name_ko).results, t = x[0], b = t.beverage, dessert = f.protein === "dessert" || f.tags.includes("dessert") || f.cuisine === "안주·디저트";
          if (E.scorePairing(b, f).score !== t.score) out.real.push(f.name_ko);
          if (x.some((r, i) => i && r.score > x[i - 1].score)) out.order.push(f.name_ko);
          if (((f.cuisine === "일식" && f.tags.some((g) => g === "sushi" || g === "raw_fish")) || /^광어회/.test(f.name_ko)) && b.type !== "sake") out.sushi.push(f.name_ko);
          if (b.category === "레드" && f.tags.includes("raw_fish")) out.red.push(f.name_ko);
          if (b.profile.sweetness >= 3.5 && !dessert && !f.tags.some((g) => /_cheese|foie/.test(g))) out.sweet.push(f.name_ko);
          if (b.id === "nebbiolo" && (["중식", "아시아"].includes(f.cuisine) || /버거|피자|카레|커리|샌드위치|함박/.test(f.name_ko))) out.neb.push(f.name_ko); }
        return out; });
      const aw = await p.evaluate(() => { const { engine: E, data: D } = window.Pairing, top = (n) => E.pair(n).results[0].beverage.id;
        return { bad: D.foods.filter((f) => (["중식", "일식", "아시아"].includes(f.cuisine) && /^(soju_|makgeolli)/.test(top(f.name_ko))) || (!["한식", "일식"].includes(f.cuisine) && top(f.name_ko) === "sake_kimoto")).map((f) => f.name_ko),
          tops: ["콰트로 포르마지 피자", "간짜장", "뼈해장국", "막창구이", "양곱창구이", "삼겹살 구이", "타코야키"].map(top).join() }; });
      check("추천(v387): 중식·일식·아시아에 소주·막걸리, 한식·일식 밖에 기모토가 1등이 아님", !aw.bad.length && aw.tops === "beer_lager,baijiu_light,soju_diluted,soju_diluted,soju_diluted,soju_diluted,beer_lager", JSON.stringify(aw));
      check("추천: 이름이 똑같은 음식을 먼저 찾음", !q.name.length, q.name.slice(0, 5).join());
      check("추천: 1등 점수가 실제 점수이고 점수 순서대로 보임", !q.real.length && !q.order.length, [...q.real, ...q.order].slice(0, 5).join());
      check("추천: 초밥·회는 사케가 1등", !q.sushi.length, q.sushi.join());
      check("추천: 날생선에 레드 · 식사 요리에 단술 · 일상 음식에 네비올로가 1등이 아님", !q.red.length && !q.sweet.length && !q.neb.length, JSON.stringify(q));
      await c.close();
    });

    /* v382: 한국 새벽 날짜 · 직접 적은 소주 · 셀러 밖 기록 · 저장한 술 지우기 · 외국어 입력창 */
    jobs.push(async () => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: "Asia/Seoul" }); await c.addInitScript(AGE);
      await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
      const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("dialog", (d) => d.accept());
      await p.clock.setFixedTime(new Date("2026-12-26T01:30:00+09:00"));
      const cel = () => p.evaluate(() => JSON.parse(localStorage.getItem("sulsajeon.cellar")));
      await p.goto(BASE + "#/cellar"); await p.click("#cAdd"); await p.fill("#bq", "집에 있던 소주 zz");
      const hid = await p.evaluate(() => ["#bVint", "#bWsLink"].every((x) => document.querySelector(x).classList.contains("hidden")));
      await p.click('#editSheet [type="submit"]'); await sleep(500); const b = (await cel()).bottles[0];
      check("셀러: 직접 적은 소주는 360ml · 빈티지 없음 · 한국 날짜", hid && +b.size === 360 && b.buyDate === "2026-12-26" && b.cat === "makgeolli", JSON.stringify([hid, b.size, b.buyDate, b.cat]));
      await p.goto(BASE + "?l#/cellar"); await p.click("[data-k=log]"); await p.click("#logAdd"); await p.fill("[name=nm]", "테스트 술"); await p.click('#editSheet [type="submit"]'); await sleep(400);
      const msg = await p.$eval("#toast", (e) => e.textContent), lg = (await cel()).log[0];
      check("셀러 밖에서 마신 술 기록 알림", /마신 기록에 남겼어요/.test(msg) && lg.date === "2026-12-26", msg + " " + lg.date);
      await p.evaluate(() => { localStorage.setItem("sulsajeon.useritems", JSON.stringify({ "u-t": { id: "u-t", user: true, cat: "whisky", ko: "내 위스키", en: "My W", pairing: {} } })); const d = JSON.parse(localStorage.getItem("sulsajeon.cellar")); d.bottles.push({ id: "zz", itemId: "u-t", name: "", vintage: "", size: 700, qty: 1 }); localStorage.setItem("sulsajeon.cellar", JSON.stringify(d)); });
      await p.goto(BASE + "?u#/item/u-t/overview"); await p.click("#editBtn"); await p.click("#resetEdit"); await sleep(1000);
      const z = (await cel()).bottles.find((x) => x.id === "zz");
      check("저장한 술을 지워도 셀러 병의 이름이 남음", z?.name === "내 위스키" && z?.cat === "whisky", JSON.stringify(z));
      const left = {};
      for (const l of ["en", "ja", "fr", "it", "zh"]) { await p.evaluate((l) => localStorage.setItem("sulsajeon.lang", JSON.stringify(l)), l); await p.goto(BASE + "?" + l + "#/cellar"); await p.click("#cAdd"); await sleep(150);
        const k = await p.evaluate(() => [...document.querySelectorAll("#editSheet label,#editSheet button,#editSheet option,#editSheet .notice")].map((e) => e.innerText).filter((t) => /[가-힣]/.test(t))); if (k.length) left[l] = k.slice(0, 3); }
      check("외국어: 셀러 입력창에 한국어가 남지 않음", !Object.keys(left).length && !errs.length, JSON.stringify(left) + errs.join());
      const sums = [];
      for (const [size, ws] of [[750, 0], [1500, 0], [750, 1000]]) { await p.evaluate(([size, ws]) => { localStorage.setItem("sulsajeon.lang", '"ko"'); localStorage.setItem("sulsajeon.cellar", JSON.stringify({ bottles: [{ id: "m", itemId: "talbot", name: "", vintage: "2016", size, qty: 1, ...(ws ? { ws: { usd: ws, at: "2026-12-26" } } : {}) }], log: [] })); }, [size, ws]);
        const one = []; for (const h of ["#/cellar", "#/cellar/dash"]) { await p.goto(BASE + "?m" + size + ws + "#/"); await p.goto(BASE + "?m" + size + ws + h); await sleep(300); one.push(await p.evaluate(() => document.querySelector("#view").innerText.match(/[\d,.]+[만천]? ?원대?/)?.[0] || "")); } sums.push(one); }
      check("셀러: 매그넘·불러온 시세가 합계에 반영", sums.every((x) => x[0] && x[0] === x[1]) && new Set(sums.map((x) => x[0])).size === 3, JSON.stringify(sums));
      const w = await p.evaluate(() => ["치맥", "삼쏘", "피맥"].map((x) => window.Pairing.engine.findFood(x)?.name_ko));
      check("음식: 치맥·삼쏘·피맥을 알아들음", w.join() === "후라이드 치킨,삼겹살 구이,마르게리타 피자", w.join());
      await c.close();
    });

    /* v389: 최근 목록에서 하나씩 지우기 */
    jobs.push(async () => {
      const c = await browser.newContext({ viewport: { width: 390, height: 844 } }); await c.addInitScript(AGE);
      await c.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
      const p = await c.newPage(); const errs = []; p.on("pageerror", (e) => errs.push(e.message));
      const get = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem("sulsajeon." + k)), k);
      await p.goto(BASE + "#/pair"); await p.evaluate(() => { const now = Date.now(); localStorage.setItem("sulsajeon.pairRecent", JSON.stringify(["육포", "어향가지"])); localStorage.setItem("sulsajeon.pairRecentAt", JSON.stringify({ 육포: now, 어향가지: now - 864e5 })); localStorage.setItem("sulsajeon.recent", JSON.stringify(["talbot"])); localStorage.setItem("sulsajeon.rq", JSON.stringify(["샤또", "발베니"])); });
      await p.reload(); await p.click("#pRecRow"); await p.click('[data-hdel="food"][data-v="육포"]');
      const f = await p.evaluate(() => [document.querySelectorAll(".gtip .hist-row").length, document.querySelectorAll(".gtip .hist-day").length, document.querySelector("#pRecRow .d2-n").textContent, location.hash]);
      check("최근 음식 하나 지우기", JSON.stringify(await get("pairRecent")) === '["어향가지"]' && f[0] === 1 && f[1] === 1 && f[2] === "1" && f[3] === "#/pair", JSON.stringify(f));
      await p.click('[data-hdel="food"]'); await sleep(500);
      check("최근 음식을 다 지우면 칸이 사라짐", !(await p.$("#pRecRow")) && !(await p.$(".gtip")) && !errs.length, errs.join());
      await p.goto(BASE + "#/search"); await p.waitForSelector("[data-rq]"); await p.click('[data-hdel="rq"][data-v="샤또"]');
      check("최근 검색어 하나 지우기", JSON.stringify(await get("rq")) === '["발베니"]' && (await p.$$("[data-rq]")).length === 1);
      await p.click("#recRow"); await p.click('[data-hdel="item"]'); await sleep(500);
      check("최근 본 술 하나 지우기", JSON.stringify(await get("recent")) === "[]" && !(await p.$("#recRow")) && !errs.length, errs.join());
      await c.close();
    });

    /* 13. 서비스 워커 — 설치 후 오프라인으로 열림 */
    jobs.push(async () => {
      const c3 = await browser.newContext(); await c3.addInitScript(AGE);
      await c3.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
      const p3 = await c3.newPage(); const e3 = []; p3.on("pageerror", (e) => e3.push(e.message));
      // v380: 같은 주소의 다른 앱(오늘밥상, 옛 주소의 오늘술상) 캐시는 남기고, 이 앱의 옛 캐시만 지운다
      await p3.goto(BASE.replace("index.html", "privacy.html"));
      await p3.evaluate(async () => { for (const k of ["sulsang-v1", "sulsajeon-v379", "oneul-siktak-v1"]) await (await caches.open(k)).put("x", new Response("1")); });
      await p3.goto(BASE + "#/search");
      await p3.evaluate(() => navigator.serviceWorker.ready.then(() => true)); await sleep(4000);
      const cached = await p3.evaluate(async () => { const k = await caches.keys(); const c = await caches.open(k.find((x) => /^sulsang-v/.test(x))); return (await c.keys()).length; });
      const left = await p3.evaluate(() => caches.keys());
      check("서비스 워커: 다른 앱 캐시는 두고 옛 캐시만 지움", left.includes("oneul-siktak-v1") && left.includes("sulsajeon-v379") && !left.includes("sulsang-v1"), left.join());
      await c3.setOffline(true);
      await p3.reload(); await sleep(2000);
      const ok = await p3.evaluate(() => (document.querySelector("#view")?.innerText || "").length > 20);
      check("서비스 워커: 캐시 저장 후 오프라인에서도 열림", cached > 50 && ok, `캐시 ${cached}개`);
      check("서비스 워커: 앱 오류 없음", !e3.length, e3.join(" | "));
      await c3.close();
    });

    // v368: 상세 개요 — 품종·종류의 일반적인 맛, 마시는 법, 비슷한 술
    jobs.push(async () => {
      const { ctx, page: p, errs } = await fresh(browser);
      await p.goto(BASE + "#/item/b-casillerodeldiablomerlot/overview"); await p.waitForSelector("#pane .tt");
      const r = await p.evaluate(() => { const T = window.Taste, L = window.LIQUORS, by = (t) => L.find((x) => x.ko === t), k = (t) => T.keyOf(by(t)); const cov = L.filter((x) => T.keyOf(x)).length / L.length;
        const sim = [...document.querySelectorAll("#simList .item")].map((e) => e.dataset.id), it = L.find((x) => x.id === "b-casillerodeldiablomerlot");
        return { n: L.length, cov, id: document.querySelector("#pane .tt").dataset.taste, bars: document.querySelectorAll("#pane .tt .p-bar").length, note: document.querySelector(".tt-n").textContent, serve: !!document.querySelector("#pane .serve"), sim, self: sim.includes(it.id), same: sim.every((i) => T.keyOf(L.find((x) => x.id === i)) === "merlot"),
          bad: L.filter((x) => x.cat === "sake" && T.keyOf(x) === "mugi" && !/보리/.test(x.style)).length + L.filter((x) => /마르텔/.test(x.ko) && x.cat === "cognac" && /VSOP|XO/.test(x.style) && !T.keyOf(x)).length + L.filter((x) => x.cat === "wine" && /화이트/.test(x.style) && T.of(x)?.k === "r").length + L.filter((x) => x.cat === "wine" && /레드/.test(x.style) && /chardonnay|sauvblanc|pinotgris|riesling/.test(T.keyOf(x) || "")).length,
          dup: Object.values(T.guides).filter((g) => g.a.some((a) => T.words[a]?.length !== 6)).length, noted: k("오퍼스 원") }; });
      // v410: 중복 154건을 합쳐 16379 → 16225, 확인 시세 164 → 156 (지운 ID로 저장한 기록은 dedupe.js가 옮김)
      check("수록된 술의 수가 줄지 않음", r.n >= 16225, `${r.n}종`);
      check("상세 개요: 품종의 맛 설명과 막대", r.id === "merlot" && r.bars === 5 && /일반적인 맛/.test(r.note) && r.serve, JSON.stringify([r.id, r.bars, r.serve]));
      check("맛 설명이 붙는 술 95% 이상, 잘못 붙은 술 없음", r.cov > 0.95 && !r.bad && !r.dup, `${(r.cov * 100).toFixed(1)}% · 오류 ${r.bad}`);
      check("비슷한 술: 같은 품종 4종, 자기 자신 제외", r.sim.length === 4 && r.same && !r.self, r.sim.join(","));
      await p.click("#simList .item"); await p.waitForFunction((i) => location.hash.includes(i), r.sim[0]);
      await p.goBack(); await p.waitForFunction(() => location.hash.includes("casillerodeldiablomerlot"));
      check("비슷한 술 → 뒤로 가면 원래 술", true);
      await p.goto(BASE + "#/item/opus-one/overview"); await p.waitForSelector("#pane .tasting");
      check("테이스팅 노트가 있는 술에는 일반 설명을 겹쳐 쓰지 않음", await p.evaluate(() => !document.querySelector("#pane .tt")));
      // v371: 인기 술 설명 — 설명과 출처 링크가 함께 나오는지
      await p.goto(BASE + "#/item/" + await p.evaluate(() => window.LIQUORS.find((x) => x.en === "Glenfiddich 30 Year Old").id) + "/overview"); await p.waitForFunction(() => /사슴 골짜기/.test(document.querySelector("#pane .lede")?.textContent || ""));
      const n3 = await p.evaluate(() => { const L = window.LIQUORS.filter((x) => (x.sources || []).some((s) => /wikipedia\.org/.test(s.url))); return { n: L.length, bad: L.filter((x) => !x.desc).length, link: document.querySelector("#pane .src-line a")?.href || "" }; });
      check("인기 술 설명과 출처 링크", n3.n >= 300 && !n3.bad && n3.link === "https://en.wikipedia.org/wiki/Glenfiddich", JSON.stringify(n3));
      check("상세 개요: 앱 오류 없음", !errs.length, errs.join(" | ")); await ctx.close();
    });

    // v369: 외국어 화면의 페어링 문구에 한국어가 남지 않는지 (모든 술)
    for (const lang of ["ja", "en", "fr", "it", "zh"]) jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser, { init: `localStorage.setItem("sulsajeon.lang", JSON.stringify("${lang}"))`, ctx: { viewport: { width: 393, height: 851 } } });
      await page.goto(BASE + "#/item/opus-one/pairing"); await page.waitForSelector("#pane .pair-card");
      await page.waitForFunction(() => !/[가-힣]/.test(document.querySelector("#pane").innerText), null, { timeout: 4000 }).catch(() => {});
      const r = await page.evaluate(async () => { const s = new Set(); for (const x of window.LIQUORS) { const p = x.pairing || {}; for (const v of [...(p.good || []), ...(p.avoid || []), p.caution, p.temp, p.glass, p.decant]) if (v) s.add(v); }
        const pane = document.querySelector("#pane"), hangul = () => pane.innerText.match(/.*[가-힣].*/g) || [], before = hangul(), wide = [...pane.querySelectorAll(".pair-card, .serve > div")].some((e) => e.getBoundingClientRect().right > pane.getBoundingClientRect().right);
        const d = document.createElement("div"); d.innerHTML = [...s].map(() => "<p></p>").join(""); [...s].forEach((v, i) => (d.children[i].textContent = v)); pane.append(d);   // 실제 화면 번역기를 거치게
        for (let i = 0; i < 20 && hangul().length; i++) await new Promise((r) => setTimeout(r, 100));
        return { n: s.size, left: hangul(), pane: before, wide }; });
      check(`페어링 탭 번역 (${lang}): 한국어 남지 않음`, r.n > 300 && !r.left.length && !r.pane.length && !r.wide && !errs.length, [...r.left, ...r.pane].slice(0, 5).join(" / ") || `문구 ${r.n}개`);
      await ctx.close();
    });

    // v373: 외국어 화면의 자동 설명에 한국어가 남지 않는지 (자동 설명이 나오는 모든 술)
    for (const lang of ["ko", "ja", "en", "fr", "it", "zh"]) jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser, { init: `localStorage.setItem("sulsajeon.lang", JSON.stringify("${lang}"))` });
      await page.goto(BASE + "#/item/opus-one/overview"); await page.waitForSelector("#pane .lede");
      const r = await page.evaluate(() => { const L = window.LIQUORS.filter((x) => x.bulk && !x.desc), C = window.CATEGORIES, bad = []; let n = 0;
        if (window.AutoDesc) for (const x of L) { const s = window.AutoDesc(x, C[x.cat]?.ko); n++; if (!s || /[가-힣]|undefined|null/.test(s) || s.length > 200) bad.push(x.ko + " → " + s); }
        return { n, bad, all: L.length, has: !!window.AutoDesc, id: L.find((x) => /리베라 델 두에로/.test(x.region) && x.producer && x.abv)?.id }; });
      await page.goto(BASE + "#/item/" + r.id + "/overview"); await page.waitForFunction(() => /Ribera|リベラ|리베라/.test(document.querySelector("#pane .lede")?.textContent || ""), null, { timeout: 5000 }).catch(() => {});
      const lede = await page.evaluate(() => document.querySelector("#pane .lede")?.textContent || "");
      check(`자동 설명 번역 (${lang})`, r.all > 15000 && !errs.length && (lang === "ko" ? !r.has && /의 스페인 .*리베라 델 두에로산 .+\.$/.test(lede) : r.n === r.all && !r.bad.length && /Ribera del Duero|リベラ・デル・ドゥエロ/.test(lede) && !/[가-힣]/.test(lede)), r.bad.slice(0, 3).join(" / ") || lede);
      await ctx.close();
    });

    // v374: 기본 정보 칸과 직접 쓴 설명에 한국어가 남지 않는지 (모든 술). 뜻이 확실하지 않아 원문을 그대로 두는 값만 예외
    for (const lang of ["ko", "ja", "en", "fr", "it", "zh"]) jobs.push(async () => {
      const KEEP = [];
      const { ctx, page, errs } = await fresh(browser, { init: `localStorage.setItem("sulsajeon.lang", JSON.stringify("${lang}"))` });
      await page.goto(BASE + "#/item/opus-one/overview"); await page.waitForSelector("#pane .kv");
      const r = await page.evaluate(async (KEEP) => { const seen = new Set(), d = document.createElement("div"), box = document.createElement("div"); let rows = 0, same = 0;
        for (const x of window.LIQUORS) { d.innerHTML = window.SulApp.kvRows(x); rows += d.querySelectorAll("dd").length; if (!x.producer || d.textContent.includes(x.producer)) same++;
          d.querySelectorAll("dt,dd").forEach((e) => seen.add(e.textContent.trim())); if (x.desc) seen.add(x.desc); }
        for (const t of seen) if (/[가-힣]/.test(t)) { const e = document.createElement("p"); e.textContent = t; box.append(e); } document.querySelector("#pane").append(box);
        const left = () => [...box.children].map((e) => e.textContent).filter((t) => /[가-힣]/.test(KEEP.reduce((s, k) => s.replace(k, ""), t)));
        if (window.AutoInfo) for (let i = 0; i < 30 && left().length; i++) await new Promise((r) => setTimeout(r, 100));
        return { rows, same, all: window.LIQUORS.length, left: left(), has: !!window.AutoInfo, year: window.AutoInfo?.({ inception: 2015 }).year }; }, KEEP);
      check(`기본 정보·설명 번역 (${lang})`, r.rows > 60000 && !errs.length && (lang === "ko" ? !r.has && r.same === r.all : !r.left.length && /^2015年?$/.test(r.year)), lang === "ko" ? "" : r.left.slice(0, 5).join(" / ") || `칸 ${r.rows}개`);
      await ctx.close();
    });

    // v384: 최근 본 술·최근 검색한 음식 모두 지우기 (취소하면 그대로, 다른 기록은 남음)
    for (const lang of ["ko", "en"]) jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser, { init: `if (!sessionStorage.getItem("seed")) { sessionStorage.setItem("seed", "1"); localStorage.setItem("sulsajeon.lang", JSON.stringify("${lang}")); localStorage.setItem("sulsajeon.recent", JSON.stringify(["talbot"])); localStorage.setItem("sulsajeon.pairRecent", JSON.stringify(["삼겹살 구이"])); }` });
      const get = (k) => page.evaluate((k) => localStorage.getItem("sulsajeon." + k), k), asked = [];
      let ok = false; page.on("dialog", (d) => { asked.push(d.message()); ok ? d.accept() : d.dismiss(); });
      for (const [hash, row, key, other] of [["#/search", "#recRow", "recent", "pairRecent"], ["#/pair", "#pRecRow", "pairRecent", ""]]) {
        await page.goto(BASE + hash); ok = false; await page.click(row); await page.click(".gtip [data-clear]"); await sleep(300);
        const kept = await get(key), open = await page.$(".gtip");
        ok = true; await page.click(".gtip [data-clear]"); await sleep(700);
        const gone = await get(key), left = await page.$(row), still = other ? await get(other) : "x", at = await page.evaluate(() => location.hash);
        check(`최근 목록 모두 지우기 (${lang} ${hash})`, !!kept && !!open && !gone && !left && !!still && at === hash && !errs.length && (lang === "ko" || !/[가-힣]/.test(asked.join(""))), JSON.stringify([kept, gone, at, asked.at(-1), errs[0]]));
      }
      await ctx.close();
    });

    // v370: 외국어 화면의 품종·평가 탭에 한국어가 남지 않는지 (모든 술)
    for (const lang of ["ja", "en", "fr", "it", "zh"]) jobs.push(async () => {
      const { ctx, page, errs } = await fresh(browser, { init: `localStorage.setItem("sulsajeon.lang", JSON.stringify("${lang}"))` });
      await page.goto(BASE + "#/item/opus-one/ratings"); await page.waitForSelector("#pane .rating");
      const r = await page.evaluate(async () => { const S = window.SulApp, seen = new Set(), d = document.createElement("div"), box = document.createElement("div");
        for (const x of window.LIQUORS) for (const fn of [S.paneIngredients, S.paneRatings]) { d.innerHTML = fn(x); const w = document.createTreeWalker(d, 4); while (w.nextNode()) { const t = w.currentNode.textContent.trim(); if (/[가-힣]/.test(t)) seen.add(t); } }
        for (const t of seen) { const e = document.createElement("p"); e.textContent = t; box.append(e); } document.querySelector("#pane").append(box);
        const left = () => (box.innerText.match(/.*[가-힣].*/g) || []);
        for (let i = 0; i < 30 && left().length; i++) await new Promise((r) => setTimeout(r, 100));
        return { n: seen.size, left: left() }; });
      check(`품종·평가 탭 번역 (${lang}): 한국어 남지 않음`, r.n > 500 && !r.left.length && !errs.length, r.left.slice(0, 5).join(" / ") || `문구 ${r.n}개`);
      await ctx.close();
    });

    // 컴퓨터가 버벅이면 결과가 흔들리므로 CPU 수만큼만 (최대 4) 동시에. 한 묶음이 터져도 나머지는 끝까지 돈다
    const order = [jobs[7], ...jobs.filter((_, i) => i !== 7)];   // 가장 긴 기능 묶음부터
    const work = async () => { for (let j; (j = order.shift()); ) try { await j(); } catch (e) { check("검사 중단", false, String(e.message).split("\n")[0]); } };
    await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, work));

    await browser.close();
  } finally { srv.kill(); }
  const fail = results.filter((r) => !r.ok);
  console.log(`\n${results.length - fail.length}/${results.length} 통과${fail.length ? " — 실패: " + fail.map((f) => f.name).join(", ") : ""}`);
  process.exit(fail.length ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
