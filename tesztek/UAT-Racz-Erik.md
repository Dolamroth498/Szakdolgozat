# Felhasználói átvételi teszt (UAT) – Svindli

## Cél és végrehajtás

Az alábbi hat végigjátszási forgatókönyv a regisztrációtól a helyi játékbeli
jutalmazáson és a ranglista ellenőrzésén át vizsgálja a fő felhasználói
folyamatokat. A UAT kézi, felhasználói szintű ellenőrzés, nem helyettesíti az
egységteszteket vagy a Firestore-szabályok tesztjeit.

A teszteket elkülönített tesztkörnyezetben, új tesztfiókkal végezd. Az UAT
vásárlást, statisztika- és ranglista-módosítást végezhet. A tesztjegyzőkönyvbe
jelszót és PIN-kódot ne írj. A tesztelő csak a lépések tényleges végrehajtása
után jelölje az esetet **Megfelelt**, **Nem felelt meg** vagy **Nem
végrehajtott** értékkel.

A teszt végigjátszható önállóan egy ellenőrző személy által: válassz háromfős
helyi, közös eszközön játszott módot, és a három játékos külön PIN-kódját
használd a körök és a kihívási válaszok feloldásához. A tesztelő vezérelje a
három játékost, és a saját kezükben lévő lapok alapján állítsa elő a kívánt
igaz vagy hamis bemondást. Kihívás csak az első lerakott lap után lehetséges.
Ne módosíts közvetlenül adatbázist vagy mentett játékállapotot.

## Tesztadatok

| Adat | Kitöltendő |
|---|---|
| Tesztelő neve | Rácz Erik |
| Teszt dátuma | 2026.12.09 |
| Alkalmazás verziója / commit | f333162 |
| Böngésző és verzió | Safari |
| Tesztkörnyezet | macOS, Safari, https://svindli-25ccf.web.app |
| Tesztfiók azonosítója (jelszó nélkül) | eriktb426@example.com |
| Megjegyzés |  |

## Forgatókönyvek

### UAT-01 – Regisztráció és profil létrejötte

**Előfeltétel:** A tesztelő nincs bejelentkezve, egy még nem
használt e-mail-cím.

**Lépések:**
1. Nyisd meg a regisztrációt, és adj meg nevet, egyedi e-mail-címet és a
   felület által elfogadott jelszót.
2. Küldd el a regisztrációt, majd nyisd meg a Profil oldalt.

**Elvárt eredmény:**
- A regisztráció sikeres, a felhasználó bejelentkezett állapotba kerül.
- A Profil oldalon a megadott név és e-mail-cím látszik, a statisztikák és
  az érmeegyenleg megjelennek.
- Sikertelen regisztráció esetén a felület érthető hibát jelez, és nem mutat
  sikeres regisztrációt.

**Tényleges eredmény / megjegyzés:** Sikerült regisztrálnom és belépnem. A profilomban helyes volt a név és az e-mail-cím, minden érték 0-ról indult. Megpróbáltam újra regisztrálni ugyanazzal az e-mail-címmel, de a játék kiírta, hogy már használatban van.

**Állapot:** Megfelelt

### UAT-02 – Helyi győzelem, jutalom és statisztika

**Előfeltétel:** UAT-01-ben regisztrált, bejelentkezett tesztfiók; háromfős
helyi parti indítására alkalmas tesztkörnyezet.

**Lépések:**
1. Nyisd meg a Profil oldalt, és jegyezd fel a tesztfiók parti előtti
   érmeegyenlegét, pontszámát, győzelmeinek és döntetlenjeinek számát,
   lejátszott partijainak számát, valamint a kijelzett győzelmi arányt.
2. Indíts háromfős helyi, közös eszközön játszott partit. Jegyezd fel, hogy a
   program melyik játékost választotta osztónak és melyik játékos kezdett.
3. Játszd végig a partit úgy, hogy a bejelentkezett felhasználó legyen a
   győztes. A partit csak az eredményablakban megjelenő végleges eredmény
   után tekintsd befejezettnek.
4. Nyisd meg ismét a Profil oldalt (ha már nyitva van, frissítsd az oldalt),
   és jegyezd fel ugyanazokat az adatokat.
5. Hasonlítsd össze a két állapotot. A győzelmi arány ellenőrzéséhez számítsd
   ki külön a győzelmek és a lejátszott partik hányadosát mindkét állapotban;
   a profil ezt százalékban, egy tizedesjegyig jeleníti meg. Ha a parti előtt
   nem volt lejátszott parti, az előzetes győzelmi arány 0%.

**Elvárt eredmény:**
- A győztes neve megjelenik az eredményablakban.
- A bejelentkezett játékos helyi győzelme után 15 érme és 15 pont jár; az
  érmeegyenlege és a pontszáma a parti előtti értékhez képest 15-tel nő.
- A Profilban a győzelmek száma eggyel, a lejátszott partik száma eggyel nő.
  A döntetlenek száma nem változik.
- A győzelmi arány az új győzelem és lejátszott parti figyelembevételével
  frissül: az új érték `(parti előtti győzelmek + 1) /
  (parti előtti lejátszott partik + 1) × 100%`, egy tizedesjegyre kerekítve.
- A név, az e-mail-cím, valamint a feloldott háttérképek és kártyahátlapok
  listája ettől a játékeredménytől nem változik.
- A profil frissített értékei a mentés után megjelennek; oldalfrissítés után
  is megmaradnak.

**Tényleges eredmény / előtte → utána:** Beni osztott, én kezdtem a tök VII-essel, utána János jött. Megnyertem a partit, a játék 4 megkezdett kört írt ki. Kaptam 15 érmét és 15 pontot. A profilomban is frissültek az adatok, és az oldal újratöltése után is megmaradtak. A győzelmi arányom 100% lett (1/1 × 100 = 100,0%).
Érme: 0 → 15 Pont: 0 → 15 Győzelem: 0 → 1 Döntetlen: 0 → 0

Lejátszott parti: 0 → 1 Győzelmi arány: 0% → 100% Név/e-mail és gyűjtemény változatlan: Igen (a zöld háttér és a piros hátlap is megmaradt).
**Állapot:** Megfelelt

### UAT-03 – Sikeres „Svindli!” kihívás

**Előfeltétel:** Bejelentkezett tesztfiók; háromfős helyi, közös eszközön
játszott parti, amelyben a játékosok PIN-kódjai rendelkezésre állnak. A teszt
az UAT-02-ben indított partiban is elvégezhető: ilyenkor a kihívásvizsgálatot
a parti befejezése előtt végezd el, majd folytasd a játékot az UAT-02
teljesítéséhez. Külön partit csak akkor kell indítani, ha az UAT-02
jegyzőkönyvezése már lezárult.

**Lépések:**
1. Az UAT-02-ben indított háromfős helyi partiban (vagy külön indított
   háromfős helyi partiban) játssz el egy szándékosan hamis bemondást.
   Minden megjelenő játékosazonosító-kérésnél az adott játékos saját PIN-jét
   használd.
2. Figyeld meg, hogy a „Kihívás vagy tovább?” kérdés csak a lapot le nem
   rakó játékosoknál jelenik meg; a lapot lerakó játékos ne kapjon ilyen
   kérdést.
3. Az első megkérdezett játékos válassza PIN-nel igazolva a „Tovább”
   lehetőséget, majd a következő megkérdezett játékos válassza a PIN-nel
   igazolt „Kihívás” lehetőséget.
4. Figyeld meg, hogy a kihívás után a rendszer felfordítja a lapot, és nem
   jelenít meg további kihívási kérdést. Jegyezd fel az eredményt, a
   dobóhalom sorsát és a következő játékost.
5. Játssz el egy újabb hamis bemondást. Az első megkérdezett játékos ezúttal
   rögtön válassza a „Kihívás” lehetőséget, majd ellenőrizd, hogy a másik
   játékos kérdése nem jelenik meg.

**Elvárt eredmény:**
- A kihívás sikeresnek minősül, mert a lerakott lap értéke eltér a bemondástól.
- A lapot lerakó játékos veszi fel a dobóhalmot.
- A „Tovább” választ követő kihívásnál a kihívási folyamat a kihívás után
  azonnal lezárul; nem jelenik meg újabb válaszadói kérdés.
- Ha az első megkérdezett játékos rögtön kihív, a másik játékos kérdése nem
  jelenik meg.
- A kihívás eredményüzenete egyértelműen jelzi a sikeres kihívást és a
  dobóhalom felvételére kötelezett játékost. A következő játékos a szabályok
  szerint lép tovább.

**Tényleges eredmény / megjegyzés:** Kipróbáltam mindkét esetet. Először János VIII-ra piros alsót rakott, én továbbengedtem, Beni pedig kihívta. János felvette a 2 lapot (10-ről 12-re nőtt a lapjainak száma), utána Beni jött VIII-cal. Másodszor Beni VIII-ra makk alsót rakott, János rögtön kihívta. Beni visszakapta a lapot, így 10 lapja lett, utána én jöttem VIII-cal. Mindkétszer sikeres volt a kihívás, a lap felfordult és a halom kiürült. Aki lerakta a lapot, nem kapott kérdést, és a kihívás után sem kérdezett meg mást a játék.
**Állapot:** Megfelelt

### UAT-04 – Téves „Svindli!” kihívás

**Előfeltétel:** Bejelentkezett tesztfiók; háromfős helyi, közös eszközön
játszott parti, amelyben a játékosok PIN-kódjai rendelkezésre állnak. A teszt
az UAT-02-ben indított partiban is elvégezhető: ilyenkor a kihívásvizsgálatot
a parti befejezése előtt végezd el, majd folytasd a játékot az UAT-02
teljesítéséhez. Külön partit csak akkor kell indítani, ha az UAT-02
jegyzőkönyvezése már lezárult.

**Lépések:**
1. Az UAT-02-ben indított háromfős helyi partiban (vagy külön indított
   háromfős helyi partiban) játssz el egy igaz bemondást: a lerakott lap
   értéke egyezzen a bemondással. Minden megjelenő játékosazonosító-kérésnél
   az adott játékos saját PIN-jét használd.
2. Figyeld meg, hogy a „Kihívás vagy tovább?” kérdés csak a lapot le nem
   rakó játékosoknál jelenik meg; a lapot lerakó játékos ne kapjon ilyen
   kérdést.
3. Az első megkérdezett játékos válassza PIN-nel igazolva a „Tovább”
   lehetőséget, majd a következő megkérdezett játékos válassza a PIN-nel
   igazolt „Kihívás” lehetőséget.
4. Figyeld meg, hogy a kihívás után a rendszer felfordítja a lapot, és nem
   jelenít meg további kihívási kérdést. Jegyezd fel az eredményt, a
   dobóhalom sorsát és a következő játékost.
5. Játssz el egy újabb igaz bemondást. Az első megkérdezett játékos ezúttal
   rögtön válassza a „Kihívás” lehetőséget, majd ellenőrizd, hogy a másik
   játékos kérdése nem jelenik meg.

**Elvárt eredmény:**
- A kihívás tévesnek minősül, mert a lap értéke egyezik a bemondással.
- A kihívó veszi fel a dobóhalmot.
- A „Tovább” választ követő kihívásnál a kihívási folyamat a kihívás után
  azonnal lezárul; nem jelenik meg újabb válaszadói kérdés.
- Ha az első megkérdezett játékos rögtön kihív, a másik játékos kérdése nem
  jelenik meg.
- Ha a parti nem ér véget az utolsó lapra vonatkozó szabály miatt, a
  kihívótól jobbra ülő játékos következik. Utolsó lap esetén téves
  kihívásnál a lapot lerakó játékos nyeri meg a játékot.
- Az eredményüzenet egyértelműen jelzi a téves kihívást, a dobóhalom
  felvételére kötelezett játékost és a következő lépést.

**Tényleges eredmény / megjegyzés:** Először VIII-ra tök VIII-ast raktam, Beni továbbengedett, János kihívott. János kapta a lapot (12 helyett 13 lapja lett), utána Beni jött IX-cel. Másodszor Beni IX-re piros IX-est rakott, János rögtön kihívta, és megint ő kapta a lapot (14 lapja lett). Utána Beni jött X-zel. Mindkétszer téves kihívást írt ki a játék, a lap felfordult és a halom kiürült. A lerakó nem kapott kérdést, és a kihívás után sem kérdezett meg mást a játék. Ezt parti közben néztem meg.
**Állapot:** Megfelelt

### UAT-05 – Bolti vásárlás és kártyahátlapcsere

**Előfeltétel:** Bejelentkezett tesztfiók legalább 10 érmével, és a
`back-green` kártyahátlap még nincs feloldva.

**Lépések:**
1. Jegyezd fel az aktuális érmeegyenleget, majd nyisd meg a Boltot.
2. Válaszd a „Kártyahátlapok” kategóriát, és vásárold meg a „Zöld
   geometrikus” hátlapot.
3. A vásárlás után válaszd a „Használat” műveletet a megvásárolt hátlapnál.
4. Ellenőrizd az érmeegyenleget, majd indíts új háromfős helyi partit.
5. Figyeld meg a rejtett lapok hátlapját.

**Elvárt eredmény:**
- A vásárlás sikeres, a felület visszajelzést ad, és az érmeegyenleg 10-zel
  csökken.
- A megvásárolt hátlap feloldottként és használatban lévőként jelenik meg.
- Az új partiban a rejtett lapok az újonnan kiválasztott hátlappal jelennek meg.

**Tényleges eredmény / előtte → utána:** Megvettem a Zöld geometrikus hátlapot 10 érméért, és beállítottam. A boltban azt írta, hogy használatban van, a profilomban is megjelent. Viszont amikor új partit indítottam, a másik két játékos lapjain és középen is a régi sötétkék hátlapot láttam. Szünet után és újabb osztásnál is ugyanez volt (H-01).
Érme: 15 → 5 Hátlap megjelent: Nem  
**Állapot:** Nem felelt meg

### UAT-06 – Ranglista frissülése a parti után

**Előfeltétel:** UAT-02-ben rögzített, befejezett háromfős helyi parti; a
ranglista elérhető a tesztkörnyezetben.

**Lépések:**
1. A parti befejezése után nyisd meg a Ranglistát, vagy frissítsd az oldalt.
2. Keresd meg a tesztfiókhoz tartozó bejegyzést, és jegyezd fel a parti előtti
   és utáni pontszámot, győzelmek számát és győzelmi arányt.
3. Hasonlítsd össze a pontszámot, a győzelmeket és a győzelmi arányt az
   UAT-02 előtti értékekkel.

**Elvárt eredmény:**
- A ranglista betöltődik, és a tesztfiók bejegyzése megjelenik.
- Helyi győzelem után a felhasználó ranglistán látható pontszáma 15-tel nő,
  a győzelmek száma eggyel nő.
- A ranglistán látható győzelmi arány frissül, mivel a győzelmek és a
  lejátszott partik száma alapján kerül kiszámításra.
- A lejátszott partik száma nem jelenik meg külön oszlopban a ranglistán, de
  a győzelmi arány számításához a háttérben felhasználásra kerül.
- A lista pontszám szerint csökkenő sorrendben jelenik meg.

**Tényleges eredmény / megjegyzés:** Megkerestem magam a ranglistán. A parti előtt mindhármunknak 0 pontja volt, utána 15 ponttal az első helyre kerültem, a többieknek 0 pontjuk maradt. A győzelmek száma és a győzelmi arány is egyezett azzal, amit a profilomban láttam. A lejátszott partik számát külön nem írja ki a ranglista.
Pont: 0 → 15 Győzelem: 0 → 1 Győzelmi arány: 0% → 100% Helyezés: 3. → 1.
**Állapot:** Megfelelt

## Összesítő jegyzőkönyv

| Eset | Állapot | Hibaazonosító / megjegyzés |
|---|---|---|
| UAT-01 – Regisztráció | Megfelelt | Sikerült regisztrálnom, a már használt címet nem fogadta el. |
| UAT-02 – Helyi győzelem és jutalom | Megfelelt | Megkaptam a 15 érmét és 15 pontot, frissítés után is megmaradt. |
| UAT-03 – Sikeres Svindli | Megfelelt | Mindkét esetben a lerakó kapta a halmot. |
| UAT-04 – Téves Svindli | Megfelelt | Mindkét esetben a kihívó kapta a lapot. |
| UAT-05 – Vásárlás és hátlapcsere | Nem felelt meg | H-01: A zöld hátlap helyett a régi sötétkék jelent meg. |
| UAT-06 – Ranglista frissülése | Megfelelt | 15 ponttal az első helyre kerültem. |

**Átvételi döntés:** ☐ Elfogadva ☒ Feltételekkel elfogadva ☐ Elutasítva  

**Nyitott hibák / feltételek:**  

A 6 tesztből 5 rendben volt. Egy hibát találtam: a megvett zöld hátlap nem jelent meg a játékban (H-01). Ezt javítás után újra megnézném. 

Az UAT-02 és UAT-06 esetében az első parti eredményeit írtam be.
