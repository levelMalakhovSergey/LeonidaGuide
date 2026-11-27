"""Curated "finds": secrets, rare cars, unique loot, robberies, meteorites — researched from public sources.

Rules (see CLAUDE.md):
- Facts only, cross-checked where possible; descriptions are written by us, never copied.
- Every find lists its sources. Positions are approximate unless confirmed: `r` is the uncertainty radius in meters,
  derived from named places in gtadb landmarks (CC BY 4.0) or real-world analogues when gtadb has no such name.
- status: "confirmed" (2+ independent sources or clearly shown), "reported" (one source / unclear trigger).

Run: python3 scripts/finds/build_finds.py  ->  apps/web/lib/finds.json
"""
import json, os
from shapely.geometry import Point, Polygon

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "apps/web/lib/finds.json")
REGIONS = json.load(open(os.path.join(ROOT, "apps/web/lib/regions-geo.json")))
POLYS = {s: [Polygon(p) for p in r["polygons"]] for s, r in REGIONS.items()}

S = {  # sources
    "redbull": "https://www.redbull.com/int-en/gta-6-easter-eggs",
    "game8": "https://game8.co/games/GTA-6/archives/638651",
    "gmtreks": "https://gmtreks.com/gta6/page/01M7VYV9B4MK0MZNV5A9XQVE3S",
    "showgamer": "https://showgamer.com/en/guides/8037-vse-sekretnye-mesta-v-gta-6-gde-nayti-nlo-tayniki-i-pashalki",
    "gtaside": "https://gtaside.com/tips/gta6/easter-eggs/",
    "thegta6map": "https://thegta6map.com/articles/gta-6-easter-eggs-secrets",
    "clutchbase": "https://clutchbase.app/gta6/guides/gta-6-secrets-easter-eggs",
    "aoeah": "https://www.aoeah.com/news/4948--top-30-gta-6-best-easter-eggs--secrets-location--loot",
    "egw": "https://egw.news/gaming/news/38689/how-to-find-every-easter-egg-and-secret-in-gta-6-yd5GkFzZU",
    "wikigames": "https://wikigames.net/grand-theft-auto-vi-easter-eggs/",
    "showgamer_cars": "https://showgamer.com/en/guides/8036-samye-redkie-mashiny-v-gta-6-gde-nayti-i-kak-poluchit-unikalnye-avto",
    "macetes": "https://macetesgta6.com.br/en/tip/gta-6-rare-car-locations-randy/",
    "gamesgg_cars": "https://games.gg/grand-theft-auto-vi/guides/rare-car-locations-grand-theft-auto-6-three-finds/",
    "gtaculture": "https://gtaculture.com/guides/gta-6-rare-cars-locations",
    "gtascoop": "https://gtascoop.com/guides/gta-6-rare-car-locations/",
    "gtabay": "https://gtabay.com/en/guides/gta-6-rare-cars-locations",
    "leonidaplayers": "https://leonidaplayers.com/guides/gta-6-standout-vehicles-rare-car-locations-list",
    "ggwtb": "https://ggwtb.com/blog/gta-6-rare-cars-guide-free-locations--registration-costs-pro-routes",
    "gamesgg_banks": "https://games.gg/grand-theft-auto-vi/guides/all-bank-locations-gta-6/",
    "metaforge_banks": "https://metaforge.app/gta-6/gta-6-bank-robbery-locations-every-bank-job-and-vault",
    "powerpyx_banks": "https://www.powerpyx.com/gta-6-all-bank-jobs-locations-bank-vaults/",
}

def f(id, type, x, y, r, status, src, title, text):
    return dict(id=id, type=type, x=x, y=y, r=r, status=status, sources=[S[s] for s in src], title=title, text=text)

T = lambda ru, en, pl: {"ru": ru, "en": en, "pl": pl}

FINDS = [
    # ---------- Secrets & easter eggs (type "easter-eggs" = interesting places) ----------
    f("skunk-ape", "easter-eggs", -3480, -4950, 500, "confirmed", ["redbull", "game8", "showgamer", "clutchbase"],
      T("Скунсовая обезьяна (Бигфут)", "Skunk Ape (Bigfoot)", "Skunk Ape (Wielka Stopa)"),
      T("Болота к югу от Cottonmouth Lake в Grassrivers. Найдите существо у туши оленя, идите за ним к фигуре из веток — это запускает цепочку заданий Кирка.",
        "Swamps south of Cottonmouth Lake in Grassrivers. Find it at a deer carcass and follow it to the branch figure — this starts Kirk's quest line.",
        "Bagna na południe od Cottonmouth Lake w Grassrivers. Znajdź stwora przy truchle jelenia i idź za nim do figury z gałęzi — to rozpoczyna zadania Kirka.")),
    f("ufo", "easter-eggs", -5450, 3600, 400, "confirmed", ["gtaside", "showgamer", "gmtreks", "thegta6map"],
      T("Похищение НЛО", "UFO abduction", "Porwanie przez UFO"),
      T("Лес у мотеля Starlet к востоку от Port Gellhorn. Приезжайте один около 2:00 ночи после 1–2 главы и идите на свет. Награда — трофей «The Truth Is Out There».",
        "Woods by the Starlet Motel east of Port Gellhorn. Come alone around 2 AM after chapter 1–2 and follow the light. Unlocks “The Truth Is Out There”.",
        "Las przy motelu Starlet na wschód od Port Gellhorn. Przyjdź sam około 2:00 po 1–2 rozdziale i idź za światłem. Trofeum „The Truth Is Out There”.")),
    f("egg-nest", "easter-eggs", -1900, -3000, 900, "confirmed", ["game8", "gmtreks", "showgamer", "gtaside"],
      T("Гнездо с пасхальными яйцами", "Literal Easter egg nest", "Gniazdo z pisankami"),
      T("На вершине самой высокой радиовышки на юге Vice-Dale County. Подъём занимает около шести минут; брошенное вниз яйцо запускает скрытую сценку. Точное место вышки уточняется.",
        "At the top of the tallest radio tower in southern Vice-Dale County. About six minutes of climbing; throwing an egg off triggers a hidden cutscene. Exact tower spot to be confirmed.",
        "Na szczycie najwyższej wieży radiowej na południu Vice-Dale County. Wspinaczka trwa ok. 6 minut; rzucone jajko uruchamia ukrytą scenkę. Dokładne miejsce do potwierdzenia.")),
    f("dexter", "easter-eggs", 1450, 2150, 500, "confirmed", ["gtaside", "clutchbase", "showgamer", "aoeah"],
      T("Квартира Декстера", "Dexter's apartment", "Mieszkanie Dextera"),
      T("Trinity Apartments, Washington Island (Bay Harbor). Внутрь не попасть, но на крыше лежит «набор» Декстера, а у причала стоит его лодка.",
        "Trinity Apartments, Washington Island (Bay Harbor). You can't go in, but Dexter's kit is on the roof and his boat is at the dock.",
        "Trinity Apartments, Washington Island (Bay Harbor). Nie wejdziesz do środka, ale na dachu leży zestaw Dextera, a przy pomoście stoi jego łódź.")),
    f("vault-radio", "easter-eggs", -774, 462, 80, "confirmed", ["redbull"],
      T("Секретная радиостанция The Vault", "Secret radio station: The Vault", "Tajna stacja radiowa The Vault"),
      T("Ночной клуб The Vault в Downtown Vice City. Красный постер сразу у входа открывает скрытую радиостанцию.",
        "The Vault nightclub, Downtown Vice City. A red poster just inside the entrance unlocks a hidden radio station.",
        "Klub The Vault w Downtown Vice City. Czerwony plakat tuż przy wejściu odblokowuje ukrytą stację radiową.")),
    f("scarface-mansion", "easter-eggs", 795, 465, 250, "reported", ["gmtreks"],
      T("Особняк из «Лица со шрамом»", "Scarface mansion", "Rezydencja z „Człowieka z blizną”"),
      T("Starfish Island — отсылка к знаменитому особняку из фильма.", "Starfish Island — a nod to the film's famous mansion.", "Starfish Island — nawiązanie do słynnej rezydencji z filmu.")),
    f("belville-house", "easter-eggs", -1406, 2926, 350, "confirmed", ["gtaside", "showgamer", "thegta6map"],
      T("Таинственный дом в Belville", "Belville mystery house", "Tajemniczy dom w Belville"),
      T("Тот самый дом с фото 2021 года. Светлый одноэтажный дом с белой гаражной дверью: в гараже записки о побеге из Леониды, а в багажнике машины у дома — змея.",
        "The house from the 2021 photo. A pale single-storey house with a white garage door: escape notes in the garage, and a snake in the car trunk outside.",
        "Dom ze zdjęcia z 2021 roku. Jasny parterowy dom z białą bramą garażową: notatki o ucieczce w garażu i wąż w bagażniku auta przed domem.")),
    f("demon-ritual", "easter-eggs", -6508, 540, 300, "reported", ["game8", "gtaside"],
      T("Ритуал в Capri", "Demon ritual in Capri", "Rytuał w Capri"),
      T("Неотмеченный склад на севере Capri у Tortoise Lake. Ночью положите оглушённого прохожего на пентаграмму.",
        "An unmarked warehouse in north Capri by Tortoise Lake. At night, lay a knocked-out passer-by on the pentagram.",
        "Nieoznaczony magazyn na północy Capri przy Tortoise Lake. Nocą połóż ogłuszonego przechodnia na pentagramie.")),
    f("giant-crab", "easter-eggs", -3700, -3350, 400, "confirmed", ["game8", "thegta6map", "gtaside", "clutchbase"],
      T("Гигантский краб", "Giant crab", "Gigantyczny krab"),
      T("Заброшенная исследовательская станция в Pelican Valley (Gullet Marsh). Включите щиток, прочитайте журнал на компьютере — и отойдите.",
        "Abandoned research station in Pelican Valley (Gullet Marsh). Switch on the breaker, read the computer log — then step back.",
        "Opuszczona stacja badawcza w Pelican Valley (Gullet Marsh). Włącz bezpiecznik, przeczytaj dziennik w komputerze — i odsuń się.")),
    f("hell-metalheads", "easter-eggs", -6485, 4500, 600, "reported", ["gtaside"],
      T("Металлисты и «ад»", "Metalheads and Hell", "Metalowcy i „piekło”"),
      T("Дом с открытым гаражом к северу от Port Gellhorn, ночью. Поговорите с металлистами и поезжайте с ними — в награду дробовик, татуировка и прибавка к здоровью.",
        "A house with an open garage north of Port Gellhorn, at night. Talk to the metalheads and ride along — a shotgun, a tattoo and a health boost.",
        "Dom z otwartym garażem na północ od Port Gellhorn, nocą. Porozmawiaj z metalowcami i jedź z nimi — strzelba, tatuaż i bonus do zdrowia.")),
    f("monument", "easter-eggs", -4990, 5127, 300, "reported", ["gtaside", "showgamer"],
      T("Монумент Leonidan Supremacy", "Monument of Leonidan Supremacy", "Pomnik Leonidan Supremacy"),
      T("Manifest Canyon, Kelly County. Загадка пока не решена: игроки сообщают о вибрации геймпада и сигналах, похожих на азбуку Морзе.",
        "Manifest Canyon, Kelly County. Still unsolved: players report controller vibration and Morse-like beeps.",
        "Manifest Canyon, Kelly County. Wciąż nierozwiązane: gracze zgłaszają wibracje pada i sygnały jak alfabet Morse'a.")),
    f("michaels-boat", "easter-eggs", -2438, -5864, 400, "confirmed", ["gtaside", "clutchbase", "egw"],
      T("Лодка Майкла из GTA V", "Michael's boat from GTA V", "Łódź Michaela z GTA V"),
      T("У причала первого убежища Джейсона в Key Lento. Навигатор на борту всё ещё проложен в Лос-Сантос.",
        "At the dock of Jason's first safehouse in Key Lento. Its GPS still points to Los Santos.",
        "Przy pomoście pierwszej kryjówki Jasona w Key Lento. GPS wciąż prowadzi do Los Santos.")),
    f("sos-island", "easter-eggs", -6600, -3400, 900, "reported", ["showgamer", "aoeah"],
      T("Остров SOS", "SOS island", "Wyspa SOS"),
      T("Маленький остров к западу от Watson Bay с надписью SOS. Телефон у первой буквы «S» хранит запись в стиле found footage.",
        "A small island west of Watson Bay with an SOS sign. The phone by the first “S” plays a found-footage recording.",
        "Mała wyspa na zachód od Watson Bay z napisem SOS. Telefon przy pierwszej literze „S” odtwarza nagranie.")),
    f("fire-watch", "easter-eggs", -3350, 6550, 500, "confirmed", ["clutchbase", "showgamer"],
      T("Пожарная вышка на Mount Kalaga", "Mount Kalaga fire-watch tower", "Wieża przeciwpożarowa na Mount Kalaga"),
      T("Код написан наверху вышки (в одном прохождении — 69185), замок — у будки внизу. Внутри журнал и наклейки про НЛО.",
        "The code is written at the top of the tower (69185 in one run); the keypad is on the shed below. Inside: a log and UFO stickers.",
        "Kod jest na szczycie wieży (w jednym przejściu 69185), zamek w budce na dole. W środku dziennik i naklejki z UFO.")),
    f("mile-zero", "easter-eggs", -6956, -6403, 400, "reported", ["gtaside", "clutchbase", "aoeah"],
      T("Военная база Mile Zero", "Mile Zero Air Station", "Baza wojskowa Mile Zero"),
      T("Юго-запад Mariana County. Трамплин у юго-восточного въезда перебрасывает через забор — внутри танки и истребитель (сразу высокий розыск).",
        "Far south-west Mariana County. The ramp at the south-east gate jumps the fence — tanks and a fighter jet inside (instant high wanted level).",
        "Daleki południowy zachód Mariana County. Rampa przy południowo-wschodniej bramie przeskakuje płot — w środku czołgi i myśliwiec (od razu wysoki poziom poszukiwań).")),
    f("rdr-book", "easter-eggs", -1103, 6481, 80, "reported", ["showgamer"],
      T("Книга про Red Dead", "Red Dead book", "Książka o Red Dead"),
      T("Jacob's Tavern в Millport: среди книг — вестерн, связанный с New Austin.", "Jacob's Tavern in Millport: among the books is a western tied to New Austin.", "Jacob's Tavern w Millport: wśród książek jest western związany z New Austin.")),
    f("massacre-warehouse", "easter-eggs", -2681, -2750, 500, "reported", ["clutchbase"],
      T("Склад после бойни", "Massacre warehouse", "Magazyn po masakrze"),
      T("К северу от Hamlet, у границы с югом Vice-Dale. Все внутри уже мертвы; в сейфе около $13 000, оружие и карточка Leroy Rook.",
        "North of Hamlet near south Vice-Dale. Everyone inside is already dead; the safe holds about $13,000, weapons and a Leroy Rook card.",
        "Na północ od Hamlet, przy południu Vice-Dale. Wszyscy w środku nie żyją; w sejfie ok. 13 000 $, broń i karta Leroy Rook.")),
    f("grassrivers-bunker", "easter-eggs", -3078, -4000, 800, "reported", ["clutchbase"],
      T("Бункер посреди болот", "Grassrivers bunker", "Bunkier na bagnach"),
      T("Люк на дальнем краю крыши в центре Grassrivers. Кодовый замок пока никому не поддался.", "A hatch at the far end of the roof in central Grassrivers. Nobody has cracked the keypad yet.", "Właz na końcu dachu w centrum Grassrivers. Nikt jeszcze nie złamał zamka.")),

    # ---------- Unique weapons & stashes (type "weapons") ----------
    f("glider-pistol", "weapons", -7240, -1322, 400, "confirmed", ["showgamer", "clutchbase"],
      T("Пистолет в разбитом планере", "Pistol in the crashed glider", "Pistolet w rozbitym szybowcu"),
      T("Bobcat Bight у западного берега Mariana County. Отстрелите стропы планера на дереве — выпадет уникальный Nipper .38.",
        "Bobcat Bight off the west coast of Mariana County. Shoot the glider's lines in the tree to drop a unique Nipper .38.",
        "Bobcat Bight przy zachodnim wybrzeżu Mariana County. Odstrzel linki szybowca na drzewie — wypadnie unikatowy Nipper .38.")),
    f("speargun", "weapons", -2272, -5257, 120, "confirmed", ["clutchbase"],
      T("Гарпун пьяного Джимми", "Drunk Jimmy's speargun", "Kusza pijanego Jimmy'ego"),
      T("Бар The Rusty Anchor в Leonida Keys, ночью. Заплатите Джимми или вырубите его — гарпун ваш.", "The Rusty Anchor bar in the Keys, at night. Pay Jimmy or knock him out — the speargun is yours.", "Bar The Rusty Anchor na Keys, nocą. Zapłać Jimmy'emu albo go znokautuj — kusza jest twoja.")),
    f("crabshack-smg", "weapons", -2500, -5700, 500, "confirmed", ["clutchbase", "thegta6map"],
      T("Пистолет-пулемёт Crabshack", "Crabshack SMG", "Pistolet maszynowy Crabshack"),
      T("Рядом с первым домом Джейсона в Keys: генератор за хижиной, пароль, сейф. Цепочка связана с гигантским крабом.", "Near Jason's first house in the Keys: generator behind the shack, password, safe. Linked to the giant crab.", "Obok pierwszego domu Jasona na Keys: generator za chatą, hasło, sejf. Powiązane z gigantycznym krabem.")),
    f("torture-house", "weapons", -2681, -3700, 500, "reported", ["clutchbase"],
      T("Дом пыток", "Torture house", "Dom tortur"),
      T("У шоссе на юге Hamlet — идите на крики и кровавый след. Внутри золотой обрез, деньги и ящик с инструментами.", "Off the highway in southern Hamlet — follow the screams and the blood trail. Inside: a gold sawed-off, cash and a toolbox.", "Przy autostradzie na południu Hamlet — idź za krzykami i śladem krwi. W środku złoty obrzyn, gotówka i skrzynka z narzędziami.")),

    # ---------- Meteorites ----------
    f("meteorite-kalaga", "meteorites", -3100, 6300, 500, "confirmed", ["showgamer", "egw", "aoeah", "wikigames"],
      T("Метеорит на Mount Kalaga", "Mount Kalaga meteorite", "Meteoryt na Mount Kalaga"),
      T("Восточный склон Table Rock на Mount Kalaga: розово-фиолетовый камень в кратере у небольшого кемпинга.", "East slope of Table Rock on Mount Kalaga: a pink-purple rock in a crater beside a small campsite.", "Wschodni stok Table Rock na Mount Kalaga: różowo-fioletowy kamień w kraterze obok małego kempingu.")),

    # ---------- Robberies ----------
    f("bank-lombank", "money", -637, -150, 500, "reported", ["metaforge_banks"],
      T("Хранилище Lombank, Downtown", "Lombank vault, Downtown", "Skarbiec Lombank, Downtown"),
      T("По данным гайдов — самое прибыльное банковское хранилище. Хранилища открываются только когда приезжает инкассатор.", "Reported as the best-paying bank vault. Vaults only open when a cash truck arrives.", "Według poradników — najbardziej dochodowy skarbiec. Skarbce otwierają się tylko, gdy przyjeżdża konwój.")),
    f("bank-shorefront", "money", 1731, 740, 700, "confirmed", ["gamesgg_banks", "powerpyx_banks"],
      T("Банк Shorefront, Ocean Beach", "Shorefront bank, Ocean Beach", "Bank Shorefront, Ocean Beach"),
      T("Большой банк с хранилищем: добыча от $95 000 до $140 000, высокий уровень охраны.", "Large bank with a vault: $95,000–$140,000 take, high security.", "Duży bank ze skarbcem: łup 95 000–140 000 $, wysoki poziom ochrony.")),

    # ---------- Rare cars (type "vehicles") ----------
    f("car-vitello", "vehicles", 120, 3661, 400, "confirmed", ["showgamer_cars", "macetes", "gtabay"],
      T("Pegassi Vitello / Vacca", "Pegassi Vitello / Vacca", "Pegassi Vitello / Vacca"),
      T("Гараж виллы на Flamingo Parkway, Waning Sands (к востоку от Belville). Перелезьте через забор.", "Villa garage on Flamingo Parkway, Waning Sands (east of Belville). Hop the fence.", "Garaż willi przy Flamingo Parkway, Waning Sands (na wschód od Belville). Przeskocz płot.")),
    f("car-infernus", "vehicles", -645, 1172, 300, "confirmed", ["macetes", "gtabay"],
      T("Pegassi Infernus", "Pegassi Infernus", "Pegassi Infernus"),
      T("7-й этаж парковки полиции Crosstown (NW 9th St). Проскользните, когда офицер откроет ворота; уходить удобно через трамплин на крыше.", "7th floor of the Crosstown police garage (NW 9th St). Slip in when an officer opens the gate; the rooftop stunt jump is the way out.", "7. piętro parkingu policji Crosstown (NW 9th St). Wejdź, gdy policjant otworzy bramę; uciekaj skocznią na dachu.")),
    f("car-tempesta", "vehicles", -637, -150, 400, "confirmed", ["showgamer_cars", "macetes"],
      T("Pegassi Tempesta", "Pegassi Tempesta", "Pegassi Tempesta"),
      T("NE 3rd Street в Downtown около 13:00 — во время сценки с эвакуатором.", "NE 3rd Street, Downtown, around 1 PM — during the tow-truck encounter.", "NE 3rd Street w Downtown około 13:00 — podczas zdarzenia z lawetą.")),
    f("car-banshee", "vehicles", -6839, 215, 500, "reported", ["macetes"],
      T("Bravado Banshee", "Bravado Banshee", "Bravado Banshee"),
      T("У Sweet Bay Inn на East Buckley Drive в Capri, с 3 до 4 утра.", "Outside the Sweet Bay Inn, East Buckley Drive, Capri, 3–4 AM.", "Przed Sweet Bay Inn, East Buckley Drive, Capri, 3:00–4:00.")),
    f("car-hellfire", "vehicles", -2900, -3376, 300, "reported", ["macetes"],
      T("Bravado Gauntlet Hellfire", "Bravado Gauntlet Hellfire", "Bravado Gauntlet Hellfire"),
      T("Свалка M7 к востоку от Boone Speedway (Galerina St, Hamlet).", "M7 junkyard east of Boone Speedway (Galerina St, Hamlet).", "Złomowisko M7 na wschód od Boone Speedway (Galerina St, Hamlet).")),
    f("car-mamba", "vehicles", 381, 2421, 300, "reported", ["macetes"],
      T("Declasse Mamba GT", "Declasse Mamba GT", "Declasse Mamba GT"),
      T("Особняк в Leaf Links, Vice Beach.", "A mansion in Leaf Links, Vice Beach.", "Rezydencja w Leaf Links, Vice Beach.")),
    f("car-thrax-speedway", "vehicles", -3092, -3376, 200, "reported", ["gtascoop"],
      T("Truffade Thrax (аналог Bugatti)", "Truffade Thrax (Bugatti-style)", "Truffade Thrax (odpowiednik Bugatti)"),
      T("На трейлере у Boone Speedway. Угнать можно, но на машине трекер.", "On a trailer at Boone Speedway. Stealable, but it has a tracker.", "Na lawecie przy Boone Speedway. Można ukraść, ale ma lokalizator.")),
    f("car-thrax-starfish", "vehicles", 795, 330, 250, "reported", ["leonidaplayers"],
      T("Truffade Thrax Эндрю Нода", "Andrew Node's Truffade Thrax", "Truffade Thrax Andrew Node'a"),
      T("Гараж особняка у Sabal Circle на юге Starfish Island. Не заперт.", "Mansion garage off Sabal Circle, south Starfish Island. Unlocked.", "Garaż rezydencji przy Sabal Circle na południu Starfish Island. Otwarty.")),
    f("car-penumbra", "vehicles", 450, 800, 700, "confirmed", ["gamesgg_cars", "gtaside", "wikigames"],
      T("Maibatsu Penumbra FF (машина Пола Уокера)", "Maibatsu Penumbra FF (Paul Walker's car)", "Maibatsu Penumbra FF (auto Paula Walkera)"),
      T("Гараж дома на Vespucci Island — зелёный тюнер. Не заперт, можно угнать рано и зарегистрировать. Место на карте примерное.", "A house garage on Vespucci Island — the green tuner. Unlocked; steal it early and register it. Map position is approximate.", "Garaż domu na Vespucci Island — zielony tuner. Otwarty; można ukraść wcześnie i zarejestrować. Pozycja przybliżona.")),
    f("car-emerus-purple", "vehicles", 750, -150, 600, "confirmed", ["leonidaplayers", "gtascoop"],
      T("Progen Emerus «Purple Drank»", "Progen Purple Drank Emerus", "Progen Emerus „Purple Drank”"),
      T("Контейнер на складе Chatfield Storage & Logistics, Waxman Island. Не заперт, без трекера — лучший ранний суперкар. Место примерное.", "A container at Chatfield Storage & Logistics, Waxman Island. Unlocked, no tracker — the best early supercar. Approximate position.", "Kontener w Chatfield Storage & Logistics, Waxman Island. Otwarty, bez lokalizatora — najlepszy wczesny supersamochód. Pozycja przybliżona.")),
    f("car-emerus-ruby", "vehicles", 450, 800, 700, "confirmed", ["leonidaplayers", "gtascoop"],
      T("Progen Emerus «Royal Ruby»", "Progen Royal Ruby Emerus", "Progen Emerus „Royal Ruby”"),
      T("Небольшой гараж у въезда в Vespucci Mansion (Neptune Circle), Vespucci Island. Место примерное.", "Small garage at the Vespucci Mansion entrance (Neptune Circle), Vespucci Island. Approximate position.", "Mały garaż przy wjeździe do Vespucci Mansion (Neptune Circle), Vespucci Island. Pozycja przybliżona.")),
    f("car-zorrusso", "vehicles", -1202, -1880, 400, "reported", ["leonidaplayers"],
      T("Grotti Tsunami Zorrusso", "Granforma Tsunami Zorrusso", "Granforma Tsunami Zorrusso"),
      T("Гараж особняка на юге Peacock Estates. Нужен клонер ключей (3 глава).", "Mansion garage, south Peacock Estates. Needs the key cloner (chapter 3).", "Garaż rezydencji na południu Peacock Estates. Potrzebny kloner kluczy (rozdział 3).")),
    f("car-gold-tempesta", "vehicles", 1731, 900, 600, "reported", ["gtaculture"],
      T("Золотая Pegassi Tempesta «Gold Rush»", "Gold Rush Pegassi Tempesta", "Złota Pegassi Tempesta „Gold Rush”"),
      T("У ресторана Cirque de Cuisine в Ocean Beach. Клонер ключей, продвинутый трекер.", "Outside Cirque de Cuisine, Ocean Beach. Key cloner, advanced tracker.", "Przed Cirque de Cuisine, Ocean Beach. Kloner kluczy, zaawansowany lokalizator.")),
    f("car-charred-toros", "vehicles", -889, 1516, 300, "reported", ["gtaculture"],
      T("Pegassi Toros «Charred»", "Charred Pegassi Toros", "Pegassi Toros „Charred”"),
      T("Двор бандитского дома в La Perle. Не заперт, без трекера.", "Front yard of a gang house in La Perle. Unlocked, no tracker.", "Podwórko domu gangu w La Perle. Otwarty, bez lokalizatora.")),
    f("car-itali-rsx", "vehicles", 509, 1250, 300, "reported", ["gtascoop"],
      T("Grotti Itali RSX", "Grotti Itali RSX", "Grotti Itali RSX"),
      T("Гараж на Rialto Islands. Сигнализация, нужен клонер ключей.", "A garage on the Rialto Islands. Alarmed; key cloner needed.", "Garaż na Rialto Islands. Alarm; potrzebny kloner kluczy.")),
    f("car-gold-vitello", "vehicles", 1700, 2158, 400, "reported", ["gtascoop"],
      T("Золотая Pegassi Vitello", "Gold Pegassi Vitello", "Złota Pegassi Vitello"),
      T("Под балконом Crimsonpalms Condominiums у пляжа рядом с Washington Island.", "Under a balcony at the Crimsonpalms Condominiums by the beach near Washington Island.", "Pod balkonem Crimsonpalms Condominiums przy plaży obok Washington Island.")),
    f("car-turbo-ruiner", "vehicles", -2150, -5864, 400, "reported", ["ggwtb"],
      T("Imponte Ruiner «Turbo»", "Turbo Ruiner", "Imponte Ruiner „Turbo”"),
      T("Дом к востоку от первого дома в Key Lento, днём. Без сигнализации.", "A house east of the first Key Lento home, in daylight. No alarm.", "Dom na wschód od pierwszego domu w Key Lento, za dnia. Bez alarmu.")),
    f("car-jugular", "vehicles", 1731, 1150, 500, "reported", ["gtabay"],
      T("Ocelot Jugular", "Ocelot Jugular", "Ocelot Jugular"),
      T("Север Ocean Beach, рядом с Easy Electronics и магазином BITE.", "North Ocean Beach, next to Easy Electronics by the BITE store.", "Północ Ocean Beach, obok Easy Electronics i sklepu BITE.")),
]

def region_of(x, y):
    pt = Point(x, y)
    for s, ps in POLYS.items():
        if any(p.contains(pt) for p in ps): return s
    return min(POLYS, key=lambda s: min(p.distance(pt) for p in POLYS[s]))

ids = [x["id"] for x in FINDS]
assert len(ids) == len(set(ids)), "duplicate ids"
for x in FINDS:
    x["region"] = region_of(x["x"], x["y"])
json.dump(FINDS, open(OUT, "w"), ensure_ascii=False, separators=(",", ":"))
from collections import Counter
print(len(FINDS), "finds ->", os.path.relpath(OUT, ROOT), os.path.getsize(OUT) // 1024, "KB")
print(Counter(x["type"] for x in FINDS)); print(Counter(x["region"] for x in FINDS)); print(Counter(x["status"] for x in FINDS))
