# UI-validációs ellenőrzőlista – Svindli

## Cél és végrehajtás

Ez az ellenőrzőlista a fejlesztői validációt dokumentálja. Azt vizsgálja, hogy
a szolgáltatásokban elkészült funkciók ténylegesen elérhetők-e a felületről,
a visszajelzések megfelelnek-e a működésnek, és nem maradtak-e fejlesztésközi
maradványok. Kódvizsgálattal és az alkalmazás felületének kipróbálásával
tölthető ki, nem helyettesíti a felhasználói átvételi teszt (UAT)
végigjátszási forgatókönyveit.

A státuszokat csak az ellenőrzés tényleges elvégzése után töltsd ki:
**Megfelelt**, **Nem felelt meg** vagy **Nem végrehajtott**. A felhasználói
folyamatokat elkülönített tesztkörnyezetben ellenőrizd.

## Ellenőrzőlista

| # | Ellenőrzési pont | Ellenőrzés módja / elvárt eredmény | Státusz | Bizonyíték / megjegyzés |
|---|---|---|---|---|
| V-01 | AI-nehézség kiválasztása | A Lobbyban elérhető a könnyű, közepes és nehéz fokozat, a választás látható, az új parti állapotában tárolódik, és az AI döntései megkapják a kiválasztott fokozatot. | Megfelelt | Kipróbáltam mindhárom nehézségi szintet. Látszott, melyiket választottam ki, és mindháromnál elindult a játék és lépett a gép. A beállítás a mentésben is megmaradt, és az AI döntései is ezt használják. |
| V-02 | Bolt – vásárlás | A felhasználó a felületről kezdeményezhet vásárlást, siker esetén frissül az egyenleg és a feloldott tárgyak listája, hiba esetén érthető üzenet jelenik meg. | Megfelelt | Megvettem a zöld hátlapot 10 érméért. 15 érméről 5-re csökkent az egyenlegem, és a hátlap megjelent a profilomban. A sikertelen vásárlásnál hibaüzenet jelent meg, és a 20 érmém megmaradt. |
| V-03 | Bolt – felszerelés | A feloldott tárgy felszerelhető, a kiválasztott háttér vagy kártyahátlap megjelenik az új játékban. | Nem felelt meg | Kiválasztottam a zöld hátlapot, és a boltban azt írta, hogy használatban van. Két új osztásnál is sötétkékek maradtak a többi játékos lapjai. (H-01) |
| V-04 | Profil-jutalmak | A befejezett helyi parti helyi győzelmi jutalma és eredménye megjelenik a Profilban. Győzelem esetén 15 érme és 15 pont jár, a változás frissítés vagy újbóli belépés után is megmarad. | Megfelelt | Megnyertem az első partit, kaptam 15 érmét és 15 pontot. A profilomban 1 győzelem, 1 lejátszott parti és 100%-os győzelmi arány jelent meg. Frissítés után is megmaradt minden. |
| V-05 | Ranglista | A ranglista a mentett ranglistaadatokat jeleníti meg, ellenőrizd a betöltési, üres és hibaállapotot is. A lista rendezése feleljen meg a pontszám szerinti csökkenő sorrendnek. | Megfelelt | Megnéztem a ranglistát, a pontok sorrendje 15, 0, 0 volt. Betöltés közben kiírta, hogy tölt a ranglista. Üres listánál jelezte, hogy nincs adat, hiba esetén pedig újrapróbálást javasolt. |
| V-06 | Szolgáltatás–UI összekötés | A releváns szolgáltatásmetódusokhoz tartozik elérhető felületi művelet vagy megjelenített adat. Az eredménymentési és vásárlási hibák nem tűnnek el csendben. | Megfelelt | A profil, a ranglista, a vásárlás és a felszerelés is elérhető volt. A sikertelen vásárlásnál és a harmadik parti sikertelen mentésénél is láttam hibaüzenetet. A harmadik eredmény nem került be a profilomba. A hátlapnál a V-03-ban leírt hibát találtam. |
| V-07 | Sablon- és fejlesztői szövegek | Keresd át a felhasználónak látható felületeket próbaszövegek, TODO/FIXME jelölések, hibás helyőrzők és már nem aktuális MVP-figyelmeztetések után; ilyen ne jelenjen meg a kész felületen. | Megfelelt | Átnéztem a főoldalt, a belépést, a regisztrációt, a játékot, a boltot, a profilt és a ranglistát. Nem találtam próbaszöveget vagy régi figyelmeztetést. Az űrlapok is érthetőek voltak. A profilban viszont a tárgyak kódjai látszanak a nevük helyett. |
| V-08 | Natív böngészőablakok | Kódkereséssel és a fő felhasználói folyamatok kipróbálásával ellenőrizd, hogy nincs `alert()`, `confirm()` vagy `prompt()`, a tájékoztatás és megerősítés az alkalmazás saját felületén történik. | Megfelelt | Kipróbáltam a játék megállítását, az új parti indítását és a Mégse gombot. A játék saját „Parti elvetése?” ablaka jelent meg, nem a böngészőé. A forráskódban sem volt találat a keresett függvényekre. |
| V-09 | Hibajelzések ellenőrzése | A fontos hibák látható, érthető módon jelennek meg; ellenőrizd a `role="alert"` / `role="status"` jelölést. | Megfelelt | A foglalt e-mail-címnél, a rossz PIN-nél, a sikertelen vásárlásnál, a ranglistahibánál és a sikertelen mentésnél is érthető hibaüzenetet láttam. A hibák `role="alert"`, a sikeres vásárlás, felszerelés és az eredményablak üzenetei `role="status"` jelölést kaptak. |

## Forráskód-ellenőrzés

A projekt gyökeréből futtatható keresés:

```powershell
rg -n "TODO|FIXME|alert\(|confirm\(|prompt\(" src/app
```

A találatokat kézzel kell értékelni: egy hibaüzenetben szereplő „később” szó
például nem feltétlenül sablonmaradvány. A `alert`, `confirm` vagy `prompt`
szövegére nincs találat az elvárt eredmény; a próbaszövegeknél pedig minden,
felhasználó által látható találatot kontextusban kell ellenőrizni.

## Validációs jegyzőkönyv

| Validáció dátuma | Ellenőrző neve | Commit / verzió | Összesítés (megfelelt / nem felelt meg / nem végrehajtott) |
|---|---|---|---|
| 2026. 12. 09. | Rácz Erik | f333162 | 8 / 1 / 0 |

**Nem megfelelő pontok / hibajegyek:**

**H-01 – Nem változik meg a kártyahátlap**

Megvettem a Zöld geometrikus hátlapot, beállítottam, majd indítottam egy háromfős helyi partit. A boltban zöld volt az előnézet, de a játékban továbbra is sötétkékek voltak a lapok. Szüneteltetés és újabb osztás után is ugyanez történt.

A technikai ellenőrzés szerint a zöld hátlaphoz tartozó CSS-osztály megvan, de a böngésző a sötétkék minta háttérpozícióját használja. A középső lapnak külön rögzített hátlapja van.

**Ellenőrzési megjegyzések:**

A ranglista üres és hibás állapotát módosított tesztlekérdezéssel, a sikertelen vásárlást és mentést szimulált HTTP 403 hibával ellenőrizték a kiegészítő technikai tesztekben. Ezek nem változtatták meg a ranglista adatait. A harmadik parti végén Beni nyert, de a mentés nem sikerült, az előző két parti adatai megmaradtak. A forráskód-keresés nem adott találatot, az AI működését a játék és az AI szolgáltatás kódja is alátámasztotta.

**További észrevételek:**

- Szerintem jobb lenne, ha a profilban a tárgyak nevei jelennének meg a kódok helyett.
- Ha nincs elég érmém, az asztaloknál kiírja, hogy mennyi hiányzik, a hátlapoknál viszont csak letiltja a gombot.
- A főoldali szabályok szerint a következő játékos hívhat ki, de játék közben mindkét másik játékosnak van rá lehetősége.
