/* v410: 같은 술이 두 번 들어간 항목을 하나로 합친다 (원본 데이터 파일은 그대로).
 * 지운 ID로 저장된 셀러·시음 기록·최근 기록·내 수정은 남는 ID로 옮긴다. { 지우는 ID: 남기는 ID } */
(() => {
  const M = {
    "b-qinghuafenjiu20": "b-fenjiuqinghua20",
    "b-qinghuafenjiu30": "fenjiu",
    "b-piscobarsolquebranta": "b-barsolpiscoquebranta",
    "b-araratakhtamar10year": "b-araratakhtamar10years",
    "b-peremagloirevsopcalvados": "b-peremagloirecalvadosvsop",
    "b-peremagloirefinecalvados": "b-peremagloirecalvadosfine",
    "b-noninoamaroquintessentia": "b-amarononinoquintessentia",
    "b-plantationpineapplestigginsfancy": "b-plantationstigginsfancypineapple",
    "b-dekuyperpeachtree": "b-peachtree",
    "b-kamotsurugolddaiginjo": "b-kamotsurudaiginjogold",
    "b-nabeshimajunmaiginjoomachi": "b-nabeshimaomachijunmaiginjo",
    "b-daishichijunmaikimoto": "daishichi",
    "b-dassaisparkling45": "b-dassai45sparkling",
    "b-banreijunmaiginjo": "b-manreijunmaiginjo",
    "b-miyoshigikujunmaiginjo": "b-miyoshikikujunmaiginjo",
    "b-orokujunmai": "b-ourokujunmai",
    "b-orokujunmaiginjo": "b-ourokujunmaiginjo",
    "b-zakuhonotomojunmai": "b-zakuhonotomo",
    "b-jozenmizunogotoshi": "jozen-mizunogotoshi",
    "b-kubotasenju": "kubota-senju",
    "b-houraisenjunmaiginjo": "b-horaisenjunmaiginjo",
    "b-houraisenjunmaidaiginjo": "b-horaisenjunmaidaiginjo",
    "b-hohaijunmai": "b-houhaijunmai",
    "b-hohaijunmaiginjo": "b-houhaijunmaiginjo",
    "b-hohaijunmaidaiginjo": "b-houhaijunmaidaiginjo",
    "b-glendronach15yearoldrevival": "b-theglendronach15yearoldrevival",
    "b-glendronach18yearoldallardice": "b-theglendronach18yearoldallardice",
    "b-glendronach21yearoldparliament": "b-theglendronach21yearoldparliament",
    "b-glenrothes12yearold": "b-theglenrothes12yearold",
    "b-glenmorangienectardor12yearold": "b-glenmorangiethenectardor12",
    "b-themacallan12yearolddoublecask": "macallan-12-dc",
    "b-thebalvenie14yearoldcaribbeancask": "balvenie-14-cc",
    "b-bruichladdichclassicladdie": "b-bruichladdichtheclassicladdie",
    "b-scotchblue17year": "b-scotchblue17",
    "b-scotchblue21year": "b-scotchblue21",
    "b-yamazaki18yearold": "b-theyamazaki18yearold",
    "b-windsor12year": "b-windsor12",
    "b-windsor17year": "b-windsor17",
    "b-windsor21year": "b-windsor21",
    "b-imperial12year": "b-imperial12",
    "b-imperial17year": "b-imperial17",
    "b-portcharlotte10yearold": "b-portcharlotte10",
    "b-hakushu18yearold": "b-thehakushu18yearold",
    "b-antinoriguadoaltasso": "b-guadoaltassoantinori",
    "b-tenutasanguidoguidalberto": "b-guidalbertotenutasanguido",
    "b-gracewinegracekoshu": "b-gracekoshu",
    "b-gracewinegracekoshukayagatake": "b-gracekayagatakekoshu",
    "b-gracewinegracekayagatakekoshu": "b-gracekayagatakekoshu",
    "b-damilanobarololecinquevigne": "b-damilanolecinquevignebarolo",
    "b-drloosendrlriesling": "dr-loosen-riesling",
    "b-romanodalfornovalpolicellasuperiore": "b-dalfornoromanovalpolicellasuperiore",
    "b-romanodalfornoamaronedellavalpolicella": "b-dalfornoromanoamaronedellavalpolicella",
    "b-domainedelaromaneecontigrandsechezeauxgrandcru": "b-domainedelaromaneecontigrandsechezeaux",
    "b-domainedelaromaneecontiechezeauxgrandcru": "b-domainedelaromaneecontiechezeaux",
    "b-domainedelaromaneeconticortongrandcru": "b-domainedelaromaneeconticorton",
    "b-vincentdauvissatchablis": "b-domainevincentdauvissatchablis",
    "b-domainesantaducgigondasleshautesgarrigues": "b-domainesantaducgigondashautesgarrigues",
    "b-domainearmandrousseauchambertingrandcru": "b-domainearmandrousseauchambertin",
    "b-alaingraillotcrozeshermitage": "b-domainealaingraillotcrozeshermitage",
    "b-etiennesauzetpulignymontrachet": "b-domaineetiennesauzetpulignymontrachet",
    "b-augusteclapecornas": "b-domaineaugusteclapecornas",
    "b-jeanpaulthevenetmorgonvieillesvignes": "b-domainejeanpaulthevenetmorgonvieillesvignes",
    "b-domainetissotcremantdujurabbf": "b-domaineandreetmireilletissotcremantdujurabbf",
    "b-dominusestatedominus": "b-dominusestate",
    "b-ruinartdomruinartblancdeblancs": "b-domruinartblancdeblancs",
    "b-chateaulamondotte": "b-lamondotte",
    "b-ladoucettepouillyfume": "b-deladoucettepouillyfume",
    "b-tenutasanguidoledifese": "b-ledifesetenutasanguido",
    "b-lemacchiolebolgheribolgherirosso": "b-lemacchiolebolgherirosso",
    "b-pagodesdecos": "b-lespagodesdecos",
    "b-reservedelacomtessedelalande": "b-reservedelacomtesse",
    "b-chateaurocdecambes": "b-rocdecambes",
    "b-lopezdeherediavinabosconiareserva": "b-rlopezdeherediavinabosconiareserva",
    "b-rombauerzinfandel": "b-rombauervineyardszinfandel",
    "b-louislatourcortongranceygrandcru": "b-louislatourchateaucortongrancey",
    "b-louislatourcortoncharlemagnegrandcru": "b-louislatourcortoncharlemagne",
    "b-rutiniwinesmalbec": "b-rutinimalbec",
    "b-ruinartrderuinartbrut": "b-rderuinartbrut",
    "b-domainerenerostaingcoterotiecoteblonde": "b-renerostaingcoterotiecoteblonde",
    "b-ridgevineyardsgeyserville": "b-ridgegeyserville",
    "b-ridgevineyardsmontebello": "b-ridgemontebello",
    "b-bodegasmauromauro": "b-bodegasmauro",
    "b-mazzeifonterutolichianticlassicofonterutoli": "b-mazzeifonterutolichianticlassico",
    "b-mugareserva": "b-bodegasmugareserva",
    "b-mugarosado": "b-bodegasmugarosado",
    "b-chateauminuty281rose": "b-minuty281rose",
    "b-michelechiarlobarberadastileorme": "b-michelechiarloleormebarberadasti",
    "b-casaferreirinhabarcavelha": "b-barcavelha",
    "b-domainebernardbaudrychinonlesgrezeaux": "b-bernardbaudrychinonlesgrezeaux",
    "b-bodegagarzonreservaalbarino": "b-bodegagarzonalbarinoreserva",
    "b-bodegagarzonreservatannat": "b-bodegagarzontannatreserva",
    "b-braidabarberadastibriccodelluccellone": "b-braidabriccodelluccellonebarberadasti",
    "b-vinaapaltaguagranreservareservacabernetsauvignon": "b-vinaapaltaguagranreservacabernetsauvignon",
    "b-vinaterranoblegranreservareservacarmenere": "b-vinaterranoblegranreservacarmenere",
    "b-domaineduvieuxtelegraphechateauneufdupapeblanc": "b-vieuxtelegraphechateauneufdupapeblanc",
    "b-antinorivillaantinorirosso": "b-villaantinorirosso",
    "b-sanfelicechianticlassicoriservailgrigio": "b-sanfeliceilgrigiochianticlassicoriserva",
    "b-salvionibrunellodimontalcino": "b-salvionilacerbaiolabrunellodimontalcino",
    "b-chateaudelariviere": "b-chateaudelarivierefronsac",
    "b-chateaulesormesdepezchateaulesormesdepez": "b-chateauormesdepez",
    "b-chateaudesjacquesmoulinaventchateaudesjacques": "b-chateaudesjacquesmoulinavent",
    "b-chateaumusarchateaumusarblanc": "b-chateaumusarblanc",
    "b-mchapoutierlabernardinechateauneufdupape": "b-mchapoutierchateauneufdupapelabernardine",
    "b-shafervineyardsonepointfivecabernetsauvignon": "b-shaferonepointfivecabernetsauvignon",
    "b-domainesigalassantoriniassyrtiko": "b-sigalassantoriniassyrtiko",
    "b-codorniuannadecodorniublancdeblancs": "b-annadecodorniublancdeblancs",
    "b-aldoconternolanghenebbiolo": "b-poderialdoconternolanghenebbiolo",
    "b-almavivaepu": "b-epualmaviva",
    "b-eglyourietgrandcrubruttradition": "b-eglyourietbruttraditiongrandcru",
    "b-wynnsmichaelshiraz": "b-wynnscoonawarraestatemichaelshiraz",
    "b-domainewilliamfevrechablis1ercrumonteedetonnerre": "b-williamfevrechablis1ercrumonteedetonnerre",
    "b-eguigalchateaudampuiscoterotie": "b-eguigalcoterotiechateaudampuis",
    "b-jeanmarcbrocardchablisdomainesainteclaire": "b-jeanmarcbrocardchablissainteclaire",
    "b-domainegeorgesroumierchambollemusigny": "b-georgesroumierchambollemusigny",
    "b-josephdrouhinlaforetbourgognepinotnoir": "b-josephdrouhinbourgognepinotnoirlaforet",
    "b-giuseppemascarellobarolomonprivato": "b-giuseppemascarelloefigliobarolomonprivato",
    "b-mascarellogiuseppebarolomonprivato": "b-giuseppemascarelloefigliobarolomonprivato",
    "b-cerettolanghearneisblange": "b-cerettoblangelanghearneis",
    "b-casanovadineritenutanuovabrunellodimontalcino": "b-casanovadineribrunellodimontalcinotenutanuova",
    "b-castellodiamachianticlassicoama": "b-castellodiamachianticlassico",
    "b-cayusevineyardscaillouxvineyardsyrah": "b-cayusecaillouxvineyardsyrah",
    "b-catenazapatacatenamalbec": "catena-malbec",
    "b-cantinaterlanopinotbiancovorbergriserva": "b-cantinaterlanovorbergpinotbiancoriserva",
    "b-weingutkellerrieslingvonderfels": "b-kellerrieslingvonderfels",
    "b-domainecomtegeorgesdevoguemusignyvieillesvignes": "b-comtegeorgesdevoguemusignyvieillesvignes",
    "b-domainecomtegeorgesdevoguechambollemusigny": "b-comtegeorgesdevoguechambollemusigny",
    "b-quintessaquintessa": "b-quintessa",
    "b-kleinconstantiasauvignonblanc": "b-kleinconstantiaestatesauvignonblanc",
    "b-closduvalcabernetsauvignonnapavalley": "b-closduvalnapavalleycabernetsauvignon",
    "b-chateauclosfourtet": "b-closfourtet",
    "b-clositerrassescloserasmus": "b-closerasmus",
    "b-kistlervineyardssonomacoastpinotnoir": "b-kistlersonomacoastpinotnoir",
    "b-quintadocrastooldvinesreserva": "b-quintadocrastoreservaoldvines",
    "b-quintadocrastocrastodourotinto": "b-quintadocrastodourotinto",
    "b-turleyjuvenilezinfandel": "b-turleyzinfandeljuvenile",
    "b-tenutaditrinorotenutaditrinoro": "b-tenutaditrinoro",
    "b-mugatorremuga": "b-torremuga",
    "b-triventogoldenreservegoldenreservecabernet": "b-triventogoldenreservereservecabernet",
    "b-trimbachrieslingclossaintehune": "b-trimbachclossaintehuneriesling",
    "b-tyrrellswinesvat1huntersemillon": "b-tyrrellsvat1huntersemillon",
    "b-thymiopoulosuranosnaoussa": "b-thymiopoulosnaoussauranos",
    "b-perrinreservecotesdurhonerouge": "b-perrincotesdurhonereserverouge",
    "b-feudidisangregoriofalanghinadelsannio": "b-feudidisangregoriofalanghinasannio",
    "b-fontodivignadelsorbochianticlassicogranselezione": "b-fontodichianticlassicogranselezionevignadelsorbo",
    "b-prunottofiulotbarberadastifiulot": "b-prunottobarberadastifiulot",
    "b-pieropansoaveclassicocalvarino": "b-pieropancalvarinosoaveclassico",
    "b-dominiodepinguspingus": "b-dominiodepingus",
    "b-harlanestateharlanestate": "b-harlanestate",
    "b-hahncabernetsauvignon": "b-hahnfamilywinescabernetsauvignon",
    "b-hahnmerlot": "b-hahnfamilywinesmerlot",
    "b-hahnchardonnay": "b-hahnfamilywineschardonnay",
    "b-hahnpinotnoir": "b-hahnfamilywinespinotnoir",
    "b-hamiltonrussellchardonnay": "b-hamiltonrussellvineyardschardonnay",
    "b-hamiltonrussellpinotnoir": "b-hamiltonrussellvineyardspinotnoir"
  };
  const L = window.LIQUORS, by = new Map(L.map((i) => [i.id, i])), gone = new Set();
  const empty = (v) => v == null || v === "" || (Array.isArray(v) && !v.length);
  for (const [d, k] of Object.entries(M)) {
    const a = by.get(d), b = by.get(k);
    if (!a || !b) continue;
    for (const [key, v] of Object.entries(a)) if (key !== "id" && empty(b[key]) && !empty(v)) b[key] = v;
    if (!b.price?.krw && !b.price?.usd && !b.price?.mk && a.price) b.price = a.price;
    b.aliases = [...new Set([...(b.aliases || []), a.ko, a.en, ...(a.aliases || [])].filter(Boolean))];
    gone.add(a);
  }
  for (let i = L.length - 1; i >= 0; i--) if (gone.has(L[i])) L.splice(i, 1);
  window.ID_ALIAS = M;

  const P = "sulsajeon.";
  const move = (key, fn) => {
    try {
      const raw = localStorage.getItem(P + key);
      if (!raw) return;
      const next = JSON.stringify(fn(JSON.parse(raw)));
      if (next !== raw) localStorage.setItem(P + key, next);
    } catch {}
  };
  const to = (id) => (Object.hasOwn(M, id) ? M[id] : id);
  const keys = (o) => { for (const [d, v] of Object.entries(o)) if (Object.hasOwn(M, d)) { const k = M[d]; o[k] = typeof v === "object" ? { ...v, ...(o[k] || {}) } : o[k] ?? v; delete o[d]; } return o; };
  move("cellar", (c) => { for (const x of [...(c.bottles || []), ...(c.log || [])]) if (x.itemId) x.itemId = to(x.itemId); return c; });
  move("recent", (a) => [...new Set(a.map(to))]);
  move("recentAt", keys);
  move("edits", keys);
})();

/* v411: Harlan 표기를 '할란'으로 — 예전 표기로도 검색되게 */
for (const it of window.LIQUORS) if (/^할란 /.test(it.ko)) it.aliases = [...(it.aliases || []), it.ko.replace(/^할란/, "하를란")];
