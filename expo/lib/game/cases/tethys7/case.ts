// CASE FILE: "Halál a 4-es zsilipben". The single source of truth for this investigation, solution included.
// Only the engine may import this file. Screens read the player view the engine derives from it.
// When a backend is added, this file moves server-side unchanged and the engine runs there.
import type { CaseFile } from "../../engine/types";

const D = (day: number, hh: number, mm = 0) => (day - 1) * 1440 + hh * 60 + mm;
const H = (hh: number, mm = 0) => hh * 60 + mm;
const has = (id: string) => ({ has: id });
const shown = (npc: string, ...ids: string[]) => ({ any: ids.map((id) => has(`shown.${npc}.${id}`)) });

export const tethys7: CaseFile = {
  id: "tethys7-zsilip4",
  title: "Halál a 4-es zsilipben",
  subtitle: "Első ügy",
  place: "Tethys-7 orbitális kikötő",
  dateLabel: "B. É. 228",
  startMinute: D(1, 8),
  startLocation: "ship",
  deadlineMinute: D(3, 18),
  intro: [
    "Tethys-7 orbitális kikötő, a külső gyűrűk felől. A hajód dokkolt; a zsilip még sziszeg mögötted, amikor a halántékmodul betölti az aktát.",
    "Dorian Kess vámellenőrt tegnap este holtan találták a 4-es rakodózsilipben. Az állomásbiztonság műszaki hibát állapított meg: baleset. Téged azért küldtek, hogy ezt papíron lezárd.",
    "Okafor főnök a harmadik nap 18:00-kor aláírja a jelentést, veled vagy nélküled. Addig az ügy a tiéd.",
  ],
  locations: [
    {
      id: "ship",
      name: "A hajód, 1-es dokk",
      keywords: ["hajo", "hajom", "1-es dokk", "kabin"],
      motif: "ship",
      description:
        "Szűk, rendes kabin. Az asztalon a papírfüzeted, a fiókban apád műszaknaplója. Itt csend van, és ez az egyetlen hely az állomáson, ahol aludni tudsz.",
      travelMinutes: 15,
      actions: [
        {
          id: "sleep",
          label: "Alvás a hajón",
          keywords: ["alsz", "alv", "lefeksz", "pihen", "alud"],
          minutes: 450,
          sleep: true,
          outcomes: [{ text: "Lefekszel. A hajó halkan zúg körülötted. Hét és fél óra múlva kitisztult fejjel ébredsz." }],
        },
      ],
    },
    {
      id: "security",
      name: "Állomásbiztonsági iroda",
      keywords: ["biztonsag", "iroda", "okafor"],
      motif: "office",
      description:
        "Üvegfalú iroda a főfolyosó fölött. A falon műszakbeosztás, az asztalon egy aláírásra váró jelentés: „Kess, D. – üzemi baleset”.",
      travelMinutes: 10,
      actions: [
        {
          id: "report",
          label: "A balesetei jelentés átolvasása",
          keywords: ["jelentes", "akta", "papir", "atolvas", "olvas"],
          minutes: 10,
          outcomes: [
            {
              text: "A jelentés másfél oldal. Halál oka: dekompresszió. Ok: „a biztonsági retesz szenzorának meghibásodása”. Bejelentő: Solberg M. dokkmérnök, 22:10. Telemetria-elemzés nincs csatolva.",
              notes: ["report"],
              setFlags: ["read_report"],
            },
          ],
        },
      ],
    },
    {
      id: "airlock4",
      name: "4-es rakodózsilip",
      keywords: ["zsilip", "4-es", "negyes", "rakodozsilip"],
      motif: "airlock",
      description:
        "Hideg, visszhangos kamra. A külső ajtó zárva, a peremén még ott a biztonságiak sárga szalagja. A fal mellett konténerek várnak átrakodásra.",
      travelMinutes: 10,
      actions: [
        {
          id: "telemetry",
          label: "A zsilip rendszereinek vizsgálata",
          keywords: ["rendszer", "telemetria", "naplo", "elemez", "elemzes", "nyomas", "retesz", "panel", "ajto", "vizsgal"],
          minutes: 30,
          outcomes: [
            { when: has("N1"), text: "A nyomásnapló ugyanazt mutatja, mint korábban. Nincs benne több." },
            {
              text: "A halántékmodul lekéri a zsilip nyomásnaplóját, és a látómeződbe vetíti a görbét. Nem szivárgás. Nem szenzorhiba. Valaki parancsot adott.",
              grantClues: ["N1"],
            },
          ],
        },
        {
          id: "container",
          label: "A C-118-as konténer átvizsgálása",
          keywords: ["kontener", "c-118", "c118", "rakomany", "lada"],
          minutes: 30,
          outcomes: [
            { when: has("N8"), text: "A konténert lefoglaltad. A hamis fal mögötti rekesz üres, a tartalma nálad van." },
            {
              when: has("event.container_gone"),
              text: "A C-118-as helyén üres rögzítősín. A dokknapló szerint a konténert hajnalban elszállították.",
            },
            {
              text: "Kess ezt a konténert ellenőrizte, amikor meghalt. A manifeszt gépalkatrészt ír. A belső méret viszont egy arasszal rövidebb a külsőnél. A hátfal enged.",
              grantClues: ["N8"],
            },
          ],
        },
      ],
    },
    {
      id: "terminal_m2",
      name: "M-2 karbantartó terminál",
      keywords: ["m-2", "m2", "terminal", "karbantarto"],
      motif: "terminal",
      description:
        "Szervizfolyosó a 4-es zsilip mögött. Egyetlen konzol a falban, fölötte kopott felirat: M-2. Innen látni a zsilip belső ajtaját.",
      travelMinutes: 10,
      available: has("N1"),
      actions: [
        {
          id: "buffer",
          label: "A terminál vizsgálata",
          keywords: ["terminal", "naplo", "puffer", "konzol", "vizsgal", "elemez", "belepes"],
          minutes: 30,
          outcomes: [
            { when: has("N2"), text: "A puffer tartalmát lementetted. A konzol nem mond többet." },
            {
              when: has("event.buffer_wiped"),
              text: "A napló üres, és a puffer is. Valaki tegnap este teljes törlést futtatott. Ami itt volt, az nincs többé.",
            },
            {
              text: "A naplót törölték, tisztán, szakértelemmel. A terminál puffere azonban külön tárol, és azt senki sem szokta kiüríteni. Lemented, mielőtt bárki meggondolná magát.",
              grantClues: ["N2"],
            },
          ],
        },
      ],
    },
    {
      id: "kess_quarters",
      name: "Kess szállása",
      keywords: ["szallas", "kess szoba", "lakas", "kess szallasa"],
      motif: "quarters",
      description:
        "Egyszemélyes szolgálati szállás. Bevetett ágy, két egyenruha, egy fénykép nélküli fal. Olyan ember szobája, aki nem tervezett sokáig maradni.",
      travelMinutes: 10,
      actions: [
        {
          id: "search",
          label: "A szállás átkutatása",
          keywords: ["atkutat", "kutat", "keres", "matrac", "fiok", "szekreny", "vizsgal", "megnez"],
          minutes: 30,
          outcomes: [
            { when: has("N3"), text: "Még egyszer végigmész a szobán. A füzeten kívül nincs itt semmi, ami beszélne." },
            {
              text: "A fiókok üresek, a szekrény rendes. A matrac alatt viszont van valami, amit a biztonságiak nem kerestek: egy papírfüzet. Kess is kézzel jegyzetelt.",
              grantClues: ["N3"],
            },
          ],
        },
      ],
    },
    {
      id: "workshop",
      name: "Dokkmérnöki műhely",
      keywords: ["muhely", "gephaz", "mernoki", "oltozo", "mara"],
      motif: "dock",
      description:
        "Szerszámfalak, félig szétszedett szelepek, olaj és ózon szaga. Hátul az öltöző: számozott szekrények, narancs overallok a fogason.",
      travelMinutes: 10,
      actions: [
        {
          id: "locker",
          label: "Solberg öltözőszekrényének átkutatása",
          keywords: ["szekreny", "oltozo", "atkutat", "kutat", "kesztyu"],
          minutes: 30,
          outcomes: [
            { when: has("N7"), text: "A szekrényben már nincs más: váltóruha, egy bögre, egy szerszámlista." },
            {
              when: { not: has("warrant_locker") },
              text: "Személyes szekrény, zárva. Felfeszíthetnéd, de amit engedély nélkül találsz benne, az a tárgyaláson semmit sem ér. Ehhez Okafor aláírása kell.",
            },
            {
              text: "Okafor engedélyével a zár enged. Váltóruha, bögre, és a polc hátuljában egy pár vákuumkesztyű, amit valaki sietve gyűrt be.",
              grantClues: ["N7"],
            },
          ],
        },
      ],
    },
    {
      id: "pier",
      name: "2-es dokk, Reyhe teherhajója",
      keywords: ["2-es dokk", "kettes dokk", "teherhajo", "reyhe hajo", "rakodoperon"],
      motif: "dock",
      description:
        "Öreg, sokat javított teherhajó a rakodóperon mellett. A rámpán ládák, a levegőben hűtőfolyadék szaga. Valaki odabent hangosan szitkozódik egy kéziszámítógéppel.",
      travelMinutes: 10,
      actions: [],
    },
    {
      id: "bar",
      name: "Fekete Horgony bár",
      keywords: ["bar", "fekete horgony", "horgony", "kocsma", "csapos", "vik"],
      motif: "bar",
      description:
        "Alacsony mennyezet, tompa lámpák, a pult fölött egy valódi, rozsdás horgony. Vik, a csapos, úgy töröl egy poharat, mint aki mindent látott, és semmit sem mond ingyen.",
      travelMinutes: 15,
      open: { from: H(18), to: H(4) },
      closedText: "A Fekete Horgony rácsa le van húzva. A tábla szerint 18:00-kor nyit.",
      actions: [
        {
          id: "bartender",
          label: "Vik csapos kikérdezése",
          keywords: ["csapos", "vik", "kikerdez", "kerdez", "szamla", "alibi", "reyhe"],
          minutes: 20,
          outcomes: [
            { when: has("N4"), text: "Vik megvonja a vállát. – A számla nálad van, hadnagy. Annál többet én sem tudok." },
            {
              text: "– Reyhe? Itt ült, azon a széken. Fél tízkor jött, dühös volt, mint a vákuum. Négy kör, aztán húsz perccel tíz után ment el. – Vik kinyomtatja a számlát, és eléd tolja. – A kamera is látta, ha nekem nem hinnél.",
              grantClues: ["N4"],
            },
          ],
        },
      ],
    },
    {
      id: "drone_bay",
      name: "Takarítódrón-állomás",
      keywords: ["dron", "takarito", "juno"],
      motif: "bay",
      description:
        "Töltőállványok sora, rajtuk lapos, kopott takarítódrónok. A sarokban kezelőpult, mellette egy összehajtott takaró, amit valaki nem elég gondosan rejtett el.",
      travelMinutes: 10,
      actions: [],
    },
    {
      id: "finance",
      name: "Pénzügyi nyilvántartás",
      keywords: ["penzugy", "nyilvantartas", "atutalas", "szamla", "konyveles"],
      motif: "records",
      description:
        "Ablaktalan iroda két terminállal. Az ügyeletes a jelvényedre néz, aztán Okafor engedélyére, és szó nélkül odébb gurul a székével.",
      travelMinutes: 10,
      available: has("finance_auth"),
      open: { from: H(8), to: H(18) },
      closedText: "A pénzügyi nyilvántartás zárva. Ügyfélfogadás 08:00 és 18:00 között.",
      actions: [
        {
          id: "transfers",
          label: "Kess számlamozgásainak lekérdezése",
          keywords: ["lekerdez", "atutalas", "szamla", "kess", "penz", "vizsgal", "keres"],
          minutes: 30,
          outcomes: [
            { when: has("N6"), text: "A lekérdezés ugyanazt adja. Három átutalás, aztán semmi." },
            {
              text: "Kess fizetése pontosan érkezett, minden hónapban. Az utóbbi hetekben azonban más is érkezett, és az nem a vámhivataltól jött.",
              grantClues: ["N6"],
            },
          ],
        },
      ],
    },
  ],
  clues: [
    {
      id: "N1",
      title: "Zsilip-telemetria",
      kind: "adat",
      keywords: ["telemetria", "nyomasnaplo", "n1", "zsilipnaplo"],
      description:
        "A 4-es zsilip nyomásnaplója. A külső ajtó 21:55-kor nyílt. A görbe nem szivárgást és nem szenzorhibát mutat: a biztonsági reteszt kézi paranccsal oldották, az ajtó szabályos vezérlőjelre nyílt. A parancs a karbantartó hálózatról érkezett.",
    },
    {
      id: "N2",
      title: "Terminálpuffer",
      kind: "adat",
      keywords: ["puffer", "terminal", "belepes", "kod", "n2"],
      description:
        "Az M-2 karbantartó terminál naplóját 21:58-kor törölték. A puffer megőrizte az utolsó munkamenetet: belépés 21:52-kor, mérnöki kóddal. A kód tulajdonosa: Solberg M., dokkmérnök.",
    },
    {
      id: "N3",
      title: "Kess jegyzetei",
      kind: "tárgy",
      keywords: ["jegyzet", "fuzet", "kess fuzete", "n3"],
      description:
        "Kess kézírásos füzete a matraca alól. „M. S. – implantok, C-118. 1. részlet: rendben. 2. részlet: rendben. 3. részlet: rendben. 4. részlet: késik.” Mellette dátumok, hetente egy.",
    },
    {
      id: "N4",
      title: "Bárszámla",
      kind: "irat",
      keywords: ["barszamla", "szamla", "alibi", "n4"],
      description:
        "A Fekete Horgony számlája. Tomas Reyhe 21:30-kor nyitotta és 22:20-kor zárta. Négy tétel; a pult kamerája a teljes időt lefedi.",
    },
    {
      id: "N5",
      title: "Juno Abara vallomása",
      kind: "vallomás",
      keywords: ["vallomas", "juno vallomasa", "overall", "n5"],
      description:
        "Juno Abara, éjszakai drónkezelő: 21:50 körül egy alak állt az M-2 terminálnál. Narancs mérnöki overallt viselt. Az arcát nem látta.",
    },
    {
      id: "N6",
      title: "Átutalások",
      kind: "irat",
      keywords: ["atutalas", "penzugy", "kifizetes", "n6"],
      description:
        "Az állomás pénzügyi nyilvántartása: Mara Solberg számlájáról három egyforma összeg ment Dorian Kess számlájára, hetente egy. A negyedik héten nincs átutalás.",
    },
    {
      id: "N7",
      title: "Fagyott kesztyű",
      kind: "tárgy",
      keywords: ["kesztyu", "n7"],
      description:
        "Vákuumkesztyű Mara Solberg öltözőszekrényéből. A tenyerén friss fagyásnyom: a viselője a kérdéses estén vákuumközelben dolgozott. A műszaknapló szerint Solbergnek aznap nem volt ilyen munkája.",
    },
    {
      id: "N8",
      title: "Rejtett rakomány",
      kind: "tárgy",
      keywords: ["rakomany", "implant", "kontener tartalma", "n8"],
      description:
        "A C-118-as konténer hamis fala mögül: lezárt tálcákon orvosi implantátumok, hamisított gyártói jelöléssel. Mellettük korábbi átvételi lapok; az átvevő aláírása mindegyiken M. Solberg.",
    },
  ],
  notes: {
    report: "A baleseti jelentés szerint szenzorhiba történt. A hibát Solberg dokkmérnök jelentette 22:10-kor. Telemetria-elemzés nem készült.",
    argument: "Okafor szerint Reyhe kapitány 20:15-kor hangosan összeveszett Kess-szel a vámpultnál egy bírság miatt. Többen látták.",
    sealed_report: "Okafor: Kess a halála előtti napon lezárt jelentést adott le a provinciai vámhivatalnak. A tartalmát senki sem ismeri.",
    finance_auth: "Okafor engedélyt adott Kess számlamozgásainak lekérdezésére a pénzügyi nyilvántartásban.",
    warrant_locker: "Okafor átkutatási engedélyt adott Solberg öltözőszekrényére a dokkmérnöki műhelyben.",
    override: "Solberg szerint a zsilip reteszét csak karbantartó terminálról lehet kiiktatni, mérnöki kóddal. Négy ilyen kód van az állomáson.",
    mara_alibi: "Solberg állítása: 21:50-kor a gépházban volt, a hármas kompresszort hangolta. Egyedül.",
    mara_changed: "Solberg módosította a vallomását: lement az M-2-höz, „rutinellenőrzésre”. A reteszhez állítása szerint nem nyúlt.",
    mara_login: "Solberg elismerte: a saját kódjával lépett be az M-2-n, és ő törölte a naplót. Azt mondja, pánikból.",
    mara_paid: "Solberg elismerte, hogy ismerte Kesst, és fizetett neki. Azt mondja, kölcsön volt.",
    mara_blackmail: "Solberg kimondta: Kess zsarolta. Három részletet kifizetett, a negyediket nem tudta.",
    reyhe_denies: "Reyhe állítása: aznap nem is látta Kesst.",
    reyhe_argument: "Reyhe elismerte a veszekedést: bírságot kapott egy hibás manifeszt miatt. Azt mondja, utána a Fekete Horgonyba ment.",
    reyhe_c118: "Reyhe: a C-118 az ő konténere, de a rejtett rekeszről nem tudott. A konténert a dokkon pakolják át, nem a legénysége.",
    juno_early: "Juno Abara aznap a szokottnál korábban, 21:00 körül jött be. A műszakja elején elaludt a drónállomáson, és fél, hogy ez kiderül.",
    okafor_pressure: "Okafor elismerte: a kikötőigazgatóság gyors lezárást kért tőle. Ezért nem készült telemetria-elemzés.",
    juno_schedule: "Juno Abara éjszakás: 22:00 és 06:00 között találod a takarítódrón-állomáson.",
  },
  npcs: [
    {
      id: "mara",
      name: "Mara Solberg",
      role: "dokkmérnök",
      initials: "MS",
      keywords: ["mara", "solberg", "mernok"],
      style: "udvarias, szakmai, kerüli a konkrét időpontokat",
      patience: 6,
      trust: 1,
      schedule: [{ from: H(8), to: H(16), location: "workshop" }],
      greeting: "– Hadnagy. – Leteszi a nyomatékkulcsot, és megtörli a kezét. – Gondoltam, hogy benéz. Miben segíthetek?",
      farewell: "– Ha bármi műszaki kérdése van, itt talál. Négyig.",
      repeatLine: "– Erre már válaszoltam, hadnagy. A válaszom nem változott.",
      pressureLine:
        "– Megértem, hogy ez a munkája. – A hangja udvarias marad, de egy fokkal hűvösebb. – Kérem, ezt a hangot mellőzzük.",
      outOfPatienceLine:
        "– Azt hiszem, ennyi volt. – Leveszi a kesztyűjét. – Ha további kérdése van, azt az ügyvédem jelenlétében tegye fel.",
      refusesLine: "– Az ügyvédem azt tanácsolta, ne beszéljek önnel, hadnagy. Elnézést.",
      lawyerLine: "Solberg ügyvédet hívott. Nem áll többé szóba veled.",
      empathyDefault: "– Kedves öntől. – Udvarias mosoly, semmi több. – De jól vagyok, köszönöm.",
      alreadyShownLine: "– Ezt már láttam, hadnagy. Nincs mit hozzátennem.",
      presentDefault: "Megnézi, alaposan, ahogy egy mérnök néz meg egy alkatrészt. – Nem tudom, ezzel mit kezdjek.",
      topics: [
        {
          id: "este",
          label: "Hol volt aznap este?",
          keywords: ["hol volt", "este", "21:50", "21:52", "gephaz", "alibi", "aznap", "tiz elott", "merre"],
          stress: "Pulzus megugrott a 21:50-es időpontnál.",
          responses: [
            {
              when: has("mara_login"),
              text: "– Elmondtam. Beléptem, és töröltem a naplót. Ennél többet nem fogok mondani.",
              expression: "closed",
            },
            {
              when: { any: [shown("mara", "N2"), shown("mara", "N5")] },
              text: "– Rendben. Lementem az M-2-höz. Rutinellenőrzés volt, pár perc. – Nem néz a szemedbe. – A reteszhez nem nyúltam.",
              expression: "tense",
              notes: ["mara_changed"],
              setFlags: ["mara_changed"],
            },
            {
              text: "– 21:50-kor a gépházban voltam. A hármas kompresszort hangoltam, az ilyenkor szokott rakoncátlankodni. Egyedül, sajnos.",
              expression: "guarded",
              notes: ["mara_alibi"],
            },
          ],
          oneMore: {
            evidenceAny: ["N2"],
            text: "Már az ajtóban állsz, amikor visszafordulsz, és felmutatod a puffer kivonatát. Solberg sokáig nézi. – A saját kódommal léptem be – mondja végül, halkan. – Ezt úgysem tudom letagadni. A naplót is én töröltem. Pánikból. – Felnéz. – Többet nem mondok.",
            expression: "shaken",
            setFlags: ["mara_login", "mara_changed"],
            notes: ["mara_login"],
          },
        },
        {
          id: "kess",
          label: "Ismerte Kesst?",
          keywords: ["kess", "ismer", "vamellenor", "vamos", "aldozat", "dorian", "fizet", "penz"],
          stress: "Légzés felgyorsult Kess nevénél.",
          responses: [
            { when: has("mara_blackmail"), text: "– Elmondtam, amit elmondtam. Zsarolt. A többit bizonyítsa be.", expression: "closed" },
            {
              when: { any: [shown("mara", "N3"), shown("mara", "N6")] },
              text: "– Ismertem. Futólag. – Szünet. – Fizettem neki, igen. Kölcsön volt, magánügy. Nem látom, mi köze ennek a zsiliphez.",
              expression: "tense",
              notes: ["mara_paid"],
              setFlags: ["mara_paid"],
            },
            {
              text: "– A vámellenőr? Láttam a dokkon, ahogy mindenkit. Köszöntünk egymásnak. Ennyi.",
              expression: "guarded",
            },
          ],
          oneMore: {
            evidenceAny: ["N3", "N6"],
            text: "– Még valami, mérnöknő. – Leteszed elé a papírt. – Három részlet. A negyedik késett. – Solberg válla megereszkedik. – Zsarolt – mondja. – Három részletet kifizettem. A negyediket nem tudtam. Azt mondta, akkor leadja a jelentését. – Összeszorítja a száját. – Ennyi.",
            expression: "shaken",
            setFlags: ["mara_blackmail", "mara_paid"],
            notes: ["mara_blackmail"],
          },
        },
        {
          id: "hiba",
          label: "A bejelentett műszaki hiba",
          keywords: ["hiba", "bejelent", "22:10", "szenzor", "muszaki", "baleset", "jelentes"],
          responses: [
            {
              when: shown("mara", "N1"),
              text: "– Amit akkor láttam, az szenzorhibának tűnt. Ha a telemetria mást mond, akkor tévedtem. Előfordul.",
              expression: "guarded",
            },
            {
              text: "– 22:10-kor jelentettem. A retesz szenzora régóta rakoncátlankodik, háromszor kértem a cseréjét. Sajnálom, hogy így derült ki, mennyire.",
              expression: "neutral",
            },
          ],
        },
        {
          id: "retesz",
          label: "Hogyan lehet kiiktatni a reteszt?",
          keywords: ["retesz", "kiiktat", "m-2", "m2", "terminal", "kezi", "felulir", "hogyan"],
          available: has("N1"),
          stress: "Rövid szünet a válasz előtt az M-2 említésénél.",
          responses: [
            {
              text: "– Szakmailag? Karbantartó terminálról, mérnöki kóddal. A 4-es zsiliphez az M-2 tartozik. – Egyenletesen beszél, mint aki kézikönyvet idéz. – Négy ilyen kód van az állomáson.",
              expression: "guarded",
              notes: ["override"],
            },
          ],
        },
        {
          id: "implant",
          label: "Az implantok a C-118-ban",
          keywords: ["implant", "c-118", "c118", "kontener", "csempesz", "rakomany", "alairas"],
          available: { any: [has("N8"), has("N3")] },
          stress: "Pupillatágulás az implantok említésénél.",
          responses: [
            {
              when: shown("mara", "N8"),
              text: "– Az aláírásom több száz átvételi lapon ott van. Azt írom alá, ami a manifeszten áll. A konténerek falát nem szoktam megkopogtatni.",
              expression: "tense",
            },
            { text: "– Implantok? Nem tudom, miről beszél, hadnagy. Én szelepekkel foglalkozom.", expression: "guarded" },
          ],
        },
        {
          id: "reyhe",
          label: "Reyhe kapitányról",
          keywords: ["reyhe", "kapitany", "veszeked", "teherhajo"],
          responses: [
            {
              text: "– Reyhe kapitány hangos ember. Aznap este összeveszett Kess-szel, az egész dokk hallotta. – Apró vállrándítás. – Nem mondom, hogy ez jelent valamit.",
              expression: "neutral",
              notes: ["argument"],
              setFlags: ["knows_argument"],
            },
          ],
        },
      ],
      present: {
        N1: [{ text: "Végigfut a görbén. Gyorsabban, mint aki először látja. – Kézi nyitás. Akkor valaki hibázott a vezérlésnél. Sajnálatos.", expression: "guarded" }],
        N2: [
          {
            text: "A puffer kivonatát nézi, és egy pillanatra elfelejt levegőt venni. – A puffer. – Lassan bólint. – Azt senki sem szokta kiüríteni.",
            expression: "shaken",
          },
        ],
        N3: [{ text: "– „M. S.” – Leteszi a füzetet. – Ez sokféle ember lehet, hadnagy. – A keze azonban még rajta marad a borítón.", expression: "tense" }],
        N4: [{ text: "– Akkor Reyhe kapitány nem lehetett. – Udvarias érdeklődés. – Ez bizonyára megkönnyíti a munkáját.", expression: "neutral" }],
        N5: [
          {
            text: "– Narancs overall? Tizenketten hordunk ilyet az állomáson. – De a hangja már nem olyan egyenletes, mint eddig.",
            expression: "tense",
          },
        ],
        N6: [{ text: "Az átutalásokat nézi, hosszan. – Ez magánügy – mondja végül. – A számlámhoz semmi köze a zsilipnek.", expression: "tense" }],
        N7: [
          {
            text: "– A kesztyűm. Külső szerelésnél használom. – Kis szünet. – Hogy aznap volt-e rajtam, arra nem emlékszem.",
            expression: "tense",
          },
        ],
        N8: [{ text: "A tálcákra néz, aztán az átvételi lapokra, a saját aláírására. Nem szól. Az állkapcsa megfeszül.", expression: "shaken" }],
      },
    },
    {
      id: "reyhe",
      name: "Tomas Reyhe",
      role: "teherhajó-kapitány",
      initials: "TR",
      keywords: ["reyhe", "tomas", "kapitany"],
      style: "ingerült, védekező, gyorsan felkapja a vizet",
      patience: 6,
      trust: 0,
      schedule: [
        { from: H(6), to: H(18), location: "pier" },
        { from: H(18), to: H(24), location: "bar" },
      ],
      greeting: "– Még egy egyenruhás. – Rád néz, a kabátodra, a kalapodra. – Vagy mi. Mit akar? Rakodnom kell.",
      farewell: "– Végeztünk? Remek.",
      repeatLine: "– Ezt már megkérdezte! Süket, vagy csak húzza az időmet?",
      pressureLine: "– Ne fenyegessen engem a saját rámpámon! – Az arca elvörösödik. – Harminc éve hajózom, láttam már magánál nagyobb jelvényt is.",
      outOfPatienceLine: "– Elég. Egy szót sem többet. Ha vádol, vádoljon, ha nem, takarodjon a rámpámról.",
      refusesLine: "– Magával nem beszélek. Tűnjön el.",
      lawyerLine: "Reyhe ügyvédet fogadott, és panaszt tett ellened a provinciai hivatalnál. Nem áll többé szóba veled.",
      empathyDefault: "– Ne sajnáljon. – De egy pillanatra kevésbé hangos. – Azt a bírságot sajnálja inkább.",
      alreadyShownLine: "– Ezt már az orrom alá dugta egyszer.",
      presentDefault: "Odapillant, és legyint. – És? Ennek hozzám mi köze?",
      topics: [
        {
          id: "kess",
          label: "Találkozott Kess-szel aznap?",
          keywords: ["kess", "vamellenor", "vamos", "talalkoz", "latta", "aldozat"],
          stress: "Hangmagasság emelkedett Kess nevénél.",
          responses: [
            {
              when: has("knows_argument"),
              text: "– Jó. Jó! Összevesztünk. Bírságot vágott rám egy elírt manifeszt miatt, egy negyedévnyi hasznom volt. Ordítottam vele, igen. – Széttárja a karját. – Aztán elmentem inni. Az ember nem öl meg valakit egy bírságért, hadnagy. Fellebbez.",
              expression: "irritated",
              notes: ["reyhe_argument"],
              setFlags: ["reyhe_admits"],
            },
            { text: "– Kess? Aznap nem is láttam. Egész nap a rakománnyal voltam elfoglalva.", expression: "guarded", notes: ["reyhe_denies"] },
          ],
        },
        {
          id: "este",
          label: "Hol volt 21:30 után?",
          keywords: ["hol volt", "este", "21:30", "21:50", "alibi", "bar", "horgony", "merre", "aznap"],
          responses: [
            {
              text: "– A Fekete Horgonyban. Fél tíztől, és jó sokáig. Kérdezze Viket, a csapost, ő nem felejt el senkit, aki négy kört fizet.",
              expression: "irritated",
            },
          ],
        },
        {
          id: "rakomany",
          label: "A rakománypapírjai",
          keywords: ["rakomany", "manifeszt", "papir", "birsag", "kontener"],
          stress: "Pulzus megugrott a rakománypapírok említésénél.",
          responses: [
            {
              when: shown("reyhe", "N8"),
              text: "– A C-118 az enyém, igen. De arról a rekeszről nem tudtam, esküszöm az anyám sírjára. A konténereket a dokkon pakolják át, nem az én embereim. Én csak viszem, amit rám raknak.",
              expression: "shaken",
              notes: ["reyhe_c118"],
              setFlags: ["reyhe_c118"],
            },
            {
              text: "– A papírjaim rendben vannak. – Túl gyorsan mondja. – Egy tételt írtak el, egyetlenegyet, és azért is megbüntettek. Mit akar még?",
              expression: "guarded",
            },
          ],
        },
        {
          id: "mara",
          label: "Solberg mérnökről",
          keywords: ["mara", "solberg", "mernok"],
          responses: [
            {
              text: "– A mérnöknő? Ő írja alá az átvételeimet. Pontos, udvarias, sosem akad fenn semmin. Bárcsak a vámosok is ilyenek lennének.",
              expression: "neutral",
            },
          ],
        },
      ],
      present: {
        N1: [{ text: "– Kézi nyitás? – Először a szája marad nyitva, aztán gyorsan becsukja. – Akkor ez gyilkosság. Én a bárban ültem, ezt jegyezze fel.", expression: "tense" }],
        N4: [{ text: "– Na ugye! – A számlára bök. – Megmondtam. Négy kör, Vik mindet felírta.", expression: "relieved", trust: 1 }],
        N8: [
          {
            text: "A tálcákra mered. A düh egyszerre kimegy belőle. – Ez... ez az én konténeremben volt? – Leül egy ládára. – Kérdezzen, hadnagy.",
            expression: "shaken",
          },
        ],
      },
    },
    {
      id: "juno",
      name: "Juno Abara",
      role: "éjszakai takarítódrón-kezelő",
      initials: "JA",
      keywords: ["juno", "abara", "takarito", "dronkezelo"],
      style: "ideges, kapkodó, fél a bajtól",
      patience: 6,
      trust: 1,
      schedule: [{ from: H(22), to: H(6), location: "drone_bay" }],
      greeting: "– Jaj. – Felugrik a pult mellől, és a takarót a lábával a szék alá tolja. – Hadnagy úr. Én... én csak a drónokat felügyelem.",
      farewell: "– Jó éjszakát, hadnagy úr. – Hallhatóan megkönnyebbül.",
      repeatLine: "– De hát ezt már... már mondtam. Kérem.",
      pressureLine: "– Én nem csináltam semmit! – A hangja elvékonyodik, a keze a pult szélét markolja. – Kérem, ne kiabáljon velem.",
      outOfPatienceLine: "– Nekem... nekem mennem kell. A hármas folyosón elakadt egy drón. – Már az ajtóban van, mire befejezi a mondatot.",
      refusesLine: "Juno meglát, és eltűnik az egyik töltőállvány mögött. Ma éjjel nem fog beszélni veled.",
      lawyerLine: "Juno Abara beteget jelentett, és nem jön be többet a műszakjára.",
      empathy: {
        when: has("juno_early"),
        flag: "juno_promise",
        label: "Megnyugtatod: az alvást nem jelented",
        text: "Megmondod neki, hogy téged egy halott vámellenőr érdekel, nem az, ki hol szundított. Juno hosszan kifújja a levegőt. – Tényleg nem jelenti? – Először néz a szemedbe. – Köszönöm, hadnagy úr.",
        expression: "relieved",
        trust: 1,
      },
      empathyDefault: "– Köszönöm. – Bizonytalan mosoly. A keze még mindig remeg egy kicsit.",
      alreadyShownLine: "– Ezt már láttam, hadnagy úr.",
      presentDefault: "Ránéz, aztán gyorsan rád. – Én ehhez nem értek, hadnagy úr.",
      topics: [
        {
          id: "latott",
          label: "Látott valamit aznap este?",
          keywords: ["latott", "lat", "21:50", "aznap", "este", "valami", "valaki", "alak", "zsilip", "m-2", "m2"],
          stress: "Kézremegés a 21:50 körüli időszak említésénél.",
          responses: [
            { when: has("N5"), text: "– Elmondtam mindent. Narancs overall, az M-2-nél. Az arcát nem láttam, tényleg nem.", expression: "neutral" },
            {
              when: { any: [{ trust: { npc: "juno", atLeast: 2 } }, shown("juno", "N2")] },
              text: "– Volt ott valaki. – Suttogva mondja. – Az M-2-nél, úgy 21:50 körül. A drónok kameráján láttam, a szervizfolyosón. Narancs mérnöki overall volt rajta. Az arcát nem láttam, háttal állt. Aztán elment a zsilip felé. – Nyel egyet. – Nem mertem szólni.",
              expression: "shaken",
              grantClues: ["N5"],
            },
            { text: "– Nem láttam semmit. – Túl gyorsan vágja rá. – Semmit, hadnagy úr. A drónokat néztem.", expression: "tense" },
          ],
          oneMore: {
            evidenceAny: ["N2"],
            text: "– Csak még egyet, Juno. – Megmutatod a puffer időbélyegét. – 21:52. Valaki ott állt. – Juno szeme megtelik könnyel. – Narancs overall volt rajta – suttogja. – Mérnöki. Az M-2-nél, a drónkamerán láttam. Az arcát nem, háttal volt.",
            expression: "shaken",
            grantClues: ["N5"],
          },
        },
        {
          id: "muszak",
          label: "Mikor kezdte a műszakot?",
          keywords: ["muszak", "mikor", "kezd", "bejott", "alv", "alud", "takaro", "dolgoz"],
          stress: "Tekintet elfordult a műszakkezdés említésénél.",
          responses: [
            {
              text: "– Tíztől hatig vagyok. Aznap... aznap korábban bejöttem, kilenc körül. – A cipőjét nézi. – Előző nap dupla műszakom volt. Lehet, hogy egy kicsit... elbóbiskoltam az elején. Ha a műszakvezető megtudja, kirúg.",
              expression: "tense",
              notes: ["juno_early"],
              setFlags: ["juno_early"],
            },
          ],
        },
        {
          id: "kess",
          label: "Kessről",
          keywords: ["kess", "vamellenor", "vamos", "aldozat"],
          responses: [{ text: "– A vámos úr? Mindig köszönt. – Halkan mondja. – Kevesen köszönnek a takarítóknak.", expression: "neutral" }],
        },
        {
          id: "mara",
          label: "Solberg mérnökről",
          keywords: ["mara", "solberg", "mernok", "overall", "narancs"],
          responses: [
            {
              text: "– A mérnöknő rendes. Egyszer megjavította a kettes drónomat, pedig nem az ő dolga. – Összerezzen. – Miért kérdezi?",
              expression: "tense",
            },
          ],
        },
      ],
      present: {
        N2: [
          {
            text: "Az időbélyeget nézi: 21:52. Elsápad. – Akkor... akkor maga már tudja, hogy volt ott valaki.",
            expression: "shaken",
          },
        ],
        N7: [{ text: "– Ilyet a mérnökök hordanak, kinti munkához. – Elhúzódik tőle, mintha harapna.", expression: "tense" }],
      },
    },
    {
      id: "okafor",
      name: "Okafor főnök",
      role: "állomásbiztonsági vezető",
      initials: "OK",
      keywords: ["okafor", "fonok", "biztonsagi"],
      style: "fáradt, hivatalos, le akarja zárni az ügyet",
      patience: 6,
      trust: 1,
      schedule: [{ from: H(7), to: H(19), location: "security" }],
      greeting: "– Hadnagy. – Nem áll fel. Eléd tol egy tollat és a jelentést. – Itt írja alá, és ebédre már a saját hajóján lehet.",
      farewell: "– Harmadik nap, 18:00. Ne feledje.",
      repeatLine: "– Ezt már megbeszéltük, hadnagy. Nekem is van dolgom.",
      pressureLine: "– Ez az én állomásom. – Halkan mondja, és ettől súlyosabb. – A jelvénye rangot ad magának, nem modort.",
      outOfPatienceLine: "– Dolgom van, hadnagy. – Visszafordul a képernyőjéhez. – Ha talál valamit, hozza. Ha nem, 18:00-kor lezárom.",
      refusesLine: "– Nem érek rá, hadnagy. Bizonyítékot hozzon, ne kérdéseket.",
      lawyerLine: "Okafor hivatalos panaszt tett a Belügyi Magisztériumnál. Nem áll többé szóba veled.",
      empathyDefault: "– Nem kell a megértése, hadnagy. Az aláírása kell. – De a hangja nem ellenséges.",
      alreadyShownLine: "– Ezt már láttam. Hozzon újat.",
      presentDefault: "Megnézi, és visszatolja. – Ez önmagában semmit sem bizonyít, hadnagy.",
      topics: [
        {
          id: "baleset",
          label: "Miért biztos benne, hogy baleset?",
          keywords: ["baleset", "biztos", "miert", "lezar", "szenzor", "hiba", "jelentes", "akta"],
          stress: "Állkapocs megfeszült a jelentés lezárásának említésénél.",
          responses: [
            {
              when: shown("okafor", "N1"),
              text: "– Nem vagyok benne biztos. Már nem. – Megdörzsöli a szemét. – De a határidő marad. Hozzon nevet, hadnagy, és olyat, ami megáll.",
              expression: "tense",
            },
            {
              text: "– Egyértelmű baleset. Szenzorhiba; a mérnök háromszor kérte a cserét, megvan papíron. Láttam már ilyet, és fogok is még.",
              expression: "guarded",
            },
          ],
          oneMore: {
            evidenceAny: ["N1"],
            text: "– Még egy apróság, főnök. – Visszafordulsz az ajtóból. – Miért nem kért senki telemetria-elemzést? – Okafor sokáig hallgat. – Mert a kikötőigazgatóság gyors lezárást kért – mondja végül. – Egy halott vámos rossz a forgalomnak. Egy meggyilkolt vámos még rosszabb.",
            expression: "shaken",
            notes: ["okafor_pressure"],
            setFlags: ["okafor_pressure"],
          },
        },
        {
          id: "haragos",
          label: "Volt Kessnek haragosa?",
          keywords: ["haragos", "ellenseg", "veszeked", "reyhe", "gyanus", "kapitany", "osszevesz"],
          responses: [
            {
              text: "– Vámellenőr volt, hadnagy. Mindenki a haragosa. – Megvonja a vállát. – De ha nevet akar: Reyhe kapitány 20:15-kor ordítva veszekedett vele a vámpultnál egy bírság miatt. Fél dokk látta. A hajója a 2-esen áll.",
              expression: "neutral",
              notes: ["argument"],
              setFlags: ["knows_argument"],
            },
          ],
        },
        {
          id: "kess",
          label: "Milyen ember volt Kess?",
          keywords: ["kess", "vamellenor", "aldozat", "milyen", "ember", "lezart"],
          responses: [
            {
              when: shown("okafor", "N1"),
              text: "– Pontos. Zárkózott. – Elgondolkodik. – A halála előtti napon lezárt jelentést adott le a provinciai vámhivatalnak. Nem bonthatom fel, és maga sem. De ha a pénze érdekli: megkapja az engedélyt a számlamozgásaihoz.",
              expression: "neutral",
              notes: ["sealed_report", "finance_auth"],
              setFlags: ["finance_auth", "sealed_report"],
            },
            { text: "– Pontos ember volt. Zárkózott. Fél éve szolgált itt, panasz nem volt rá. Ennyit tudok.", expression: "neutral" },
          ],
        },
        {
          id: "tanuk",
          label: "Ki dolgozott aznap éjjel a zsilip körül?",
          keywords: ["tanu", "ki volt", "ejjel", "ejszaka", "dolgozott", "juno", "takarito", "kamera"],
          responses: [
            {
              text: "– A rakodók 21:00-kor végeztek. Utána csak az éjszakás takarító van azon a szinten, Juno Abara. Tíztől hatig találja a drónállomáson. – Legyint. – Azt mondta, nem látott semmit.",
              expression: "neutral",
              notes: ["juno_schedule"],
            },
          ],
        },
        {
          id: "mara",
          label: "Solberg mérnökről",
          keywords: ["mara", "solberg", "mernok", "bejelento"],
          responses: [
            {
              text: "– Solberg a legjobb mérnököm. Ő jelentette a hibát 22:10-kor, ő zárta le a zsilipet. Nyolctól négyig a műhelyben találja.",
              expression: "neutral",
            },
          ],
        },
      ],
      present: {
        N1: [
          {
            text: "Sokáig nézi a görbét. A toll megáll a kezében. – Kézi nyitás. – Halkan elkáromkodja magát. – A fenébe. – Felnéz. – Kess a halála előtti napon lezárt jelentést adott le a provinciai vámhivatalnak. És tessék: engedély a számlamozgásaihoz. Pénzügyi nyilvántartás, nyolctól hatig.",
            expression: "shaken",
            setFlags: ["finance_auth", "sealed_report"],
            notes: ["sealed_report", "finance_auth"],
          },
        ],
        N2: [
          {
            text: "– Solberg kódja. – Lassan leteszi a kivonatot. – A legjobb mérnököm. – Aláír egy űrlapot, és eléd tolja. – Átkutatási engedély a szekrényére. Csinálja rendesen, hadnagy.",
            expression: "tense",
            setFlags: ["warrant_locker"],
            notes: ["warrant_locker"],
          },
        ],
        N5: [
          {
            text: "– Abara mégis látott valamit. – Összeszorítja a száját. – Narancs overall: az a mérnökök színe. – Aláír egy űrlapot. – Átkutatási engedély Solberg szekrényére. Vigye.",
            expression: "tense",
            setFlags: ["warrant_locker"],
            notes: ["warrant_locker"],
          },
        ],
        N4: [{ text: "– Akkor Reyhe kiesett. – Áthúz egy nevet a jegyzettömbjén. – Kár. Vele egyszerű lett volna.", expression: "neutral" }],
        N6: [{ text: "– Solberg fizetett Kessnek? – Hátradől. – Ez indíték, hadnagy. De még nem tett.", expression: "tense" }],
        N8: [{ text: "– Hamis implantok az én kikötőmben. – Az arca megkeményedik. – Lefoglalom a konténert. Ezt a szálat nem fogják eltussolni.", expression: "tense" }],
      },
    },
  ],
  crosscheck: [
    {
      id: "C1",
      clues: ["N1", "N2"],
      deduction: {
        id: "K1",
        text: "A reteszt az M-2 terminálról oldották, Solberg kódjával, három perccel az ajtó nyílása előtt.",
        thought:
          "A telemetria szerint a parancs a karbantartó hálózatról jött. A puffer szerint 21:52-kor valaki belépett az M-2-n. Az ajtó 21:55-kor nyílt. Három perc. A két adat nem egymás mellett áll, hanem egymásra fekszik.",
      },
    },
    {
      id: "C2",
      clues: ["N2", "N5"],
      deduction: {
        id: "K2",
        text: "Solberg 21:50 körül az M-2 terminálnál állt, nem a gépházban.",
        thought:
          "Egy kód és egy narancs overall. Külön egyik sem ember. Együtt viszont ugyanarra a két percre, ugyanarra a folyosóra mutatnak, és egyikük sem a gépház.",
      },
    },
    {
      id: "C3",
      clues: ["N3", "N6"],
      deduction: {
        id: "K3",
        text: "Kess zsarolta Solberget: az átutalások pontosan a füzet részleteit követik, a negyedik elmaradt.",
        thought:
          "Három részlet a füzetben, három átutalás a számlán. Ugyanazok a hetek. A negyedik sor mellett az áll: késik. A negyedik héten nincs utalás. Ez nem kölcsön. A kölcsönt nem vezetik így.",
      },
    },
    {
      id: "C4",
      clues: ["N3", "N8"],
      deduction: {
        id: "K4",
        text: "Az „M. S.” a C-118 rejtett rakományának átvevője: Solberg benne van az implantcsempészetben.",
        thought:
          "„M. S. – implantok, C-118.” És a hamis fal mögött az átvételi lapok, mind ugyanazzal az aláírással. Kess nem találgatott. Tudta, kit keres.",
      },
    },
    {
      id: "C5",
      clues: ["N1", "N4"],
      deduction: {
        id: "K5",
        text: "Amikor a zsilip ajtaja nyílt, Reyhe a Fekete Horgonyban ült. Nem ő nyúlt a reteszhez.",
        thought:
          "Az ajtó 21:55-kor nyílt, parancsra. Reyhe számlája 21:30-tól 22:20-ig fut, kamera előtt. Hangos ember, jó indítékkal, és rossz helyen ahhoz, hogy gyilkos legyen.",
      },
    },
    {
      id: "C6",
      clues: ["N5", "N7"],
      deduction: {
        id: "K6",
        text: "A narancs overallos alak vákuumközeli munkára készült: a fagyott kesztyű Solberg szekrényéből való.",
        thought:
          "Juno egy mérnöki overallt látott a zsilip felé menni. A kesztyűn friss fagyás, a műszaknaplóban nincs külső munka. Valaki aznap este közel ment a hideghez, és nem írta be.",
      },
    },
  ],
  crosscheckTexts: {
    near: "Valami itt van. Érzed, ahogy két részlet egymás felé fordul. De az egyik szál nem ide tartozik, és amíg ott van, nem áll össze a kép.",
    none: "Egymás mellé teszed őket a fejedben, és vársz. Nem történik semmi. Ezek most nem beszélnek egymással.",
    noAttempts: "Fáradt a fejed ehhez. A részletek összefolynak. Aludnod kell, vagy hagynod, hogy leülepedjen.",
  },
  worldEvents: [
    {
      id: "container_gone",
      atMinute: D(2, 6),
      losesClues: ["N8"],
      setFlags: ["event.container_gone"],
      text: "A dokknapló frissül a halántékmodulon: a C-118-as konténert 06:00-kor elszállították a 4-es zsilipből.",
    },
    {
      id: "buffer_wiped",
      atMinute: D(2, 20),
      losesClues: ["N2"],
      setFlags: ["event.buffer_wiped"],
      text: "",
      silent: true,
    },
  ],
  accusation: {
    who: [
      { id: "mara", label: "Mara Solberg, dokkmérnök" },
      { id: "reyhe", label: "Tomas Reyhe, teherhajó-kapitány" },
      { id: "juno", label: "Juno Abara, drónkezelő" },
      { id: "okafor", label: "Okafor főnök, állomásbiztonság" },
    ],
    how: [
      { id: "retesz_kiiktatas_m2", label: "Kézi reteszkiiktatás az M-2 karbantartó terminálról", available: has("N1") },
      { id: "belso_panel", label: "A külső ajtót a zsilip belső paneljéről nyitották" },
      { id: "tavvezerles", label: "Távvezérlés egy dokkolt hajó hídjáról" },
      { id: "szenzorhiba", label: "Szándékosan megrongált reteszszenzor" },
    ],
    why: [
      { id: "zsarolas_csempeszet", label: "Kess megzsarolta a csempészet miatt", available: { any: [has("N3"), has("N6"), has("N8")] } },
      { id: "birsag", label: "Bosszú a kiszabott bírságért" },
      { id: "szemtanu", label: "Kess meglátott valamit, amit nem kellett volna" },
      { id: "eltussolas", label: "Kess jelentése az állomás vezetését fenyegette" },
    ],
    rules: {
      who: { answer: "mara", evidenceAny: ["N2", "N5"] },
      how: { answer: "retesz_kiiktatas_m2", evidenceAll: ["N1"], evidenceAny: ["N2", "N5"] },
      why: { answer: "zsarolas_csempeszet", evidenceAny: ["N3", "N6"] },
    },
    maxAttempts: 2,
    fits: "Minden stimmel.",
    doesNotFit: "Valami nem áll össze.",
  },
  endings: {
    solved: {
      title: "Az ügy lezárva",
      text: [
        "Okafor végigolvassa a vádiratot. Kétszer. Aztán szó nélkül kettétépi a baleseti jelentést.",
        "Mara Solberg nem tiltakozik, amikor érte mennek. Leteszi a nyomatékkulcsot, megtörli a kezét, és csak annyit kérdez: – A puffer volt, ugye?",
        "A hamis implantok szála nem ér véget a Tethys-7-en. Valaki gyártotta őket, valaki megrendelte. Felírod a füzetbe, egy új oldal tetejére.",
        "A hajód zsilipje sziszegve záródik mögötted. A sötéten át a kikötőig.",
      ],
    },
    failed: {
      title: "Az ügyet elvették tőled",
      text: [
        "A második vád is összeomlik. Okafor nem kiabál; az rosszabb. – Végeztünk, hadnagy.",
        "A jelentés estére lezárva: Kess, D. – üzemi baleset. A panasz, amit ellened tettek, előbb ér a Ceresre, mint te.",
        "A hajódon kinyitod a füzetet. A válasz ott volt valahol a lapok között. Csak nem azt a két sort tetted egymás mellé.",
      ],
    },
    timeout: {
      title: "Lezárva: üzemi baleset",
      text: [
        "Harmadik nap, 18:00. Okafor aláírja a jelentést, és a halántékmodulod halk hanggal jelzi, hogy az akta archiválva.",
        "Kess, D. – üzemi baleset. Szenzorhiba. A 4-es zsilip reggel újra üzemel.",
        "Valaki ezen az állomáson ma este nyugodtabban alszik. Te nem.",
      ],
    },
  },
};
