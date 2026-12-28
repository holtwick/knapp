# Knapp.

„Kommt gut an.“ Ein Spiel über die Sekunde davor.

## Was drin ist

- **Vier Wege auf dem Stadtplan:** Zur Schule, Zum Training, Ins Kino und zum Schluss der ganze Schulweg. Jeder hat vier bis sechs Strecken und drei Ziele, der nächste Weg öffnet sich mit der Ankunft.
- **25 Gefahren und 17 ruhige Fahrten**, zu Fuß, mit dem Rad und mit dem E-Scooter. Bei Gefahr bleibt die Zeit stehen, der Blick wechselt zur anderen Person, danach lässt sich zurückspulen.
- **Galerie:** erlebte Stellen einzeln wiederholen.
- **Duell:** zu zweit an einem Handy, je drei Stellen, ohne Zurückspulen.
- **Crashtest:** Tempo und Bremsen mit einem Dummy ausprobieren, ab einem Ziel.
- **Seitenwechsel:** selbst am Steuer sitzen, ab zwei Zielen.
- **Ampel aus:** antippen, wer an der Kreuzung zuerst fährt, ab drei Zielen.
- **Geht das?** Karten zu Scooter-Regeln, Rad und Schildern.
- **Gruppenchat:** ab der ersten Handy-Szene, dort beginnt auch die Szene mit Jonas.
- **Farben:** Rad, Helm, Rucksack, Jacke und Haare. Weitere Farben kommen mit den Zielen dazu.

Die Karten zu den neuen Scooter-Regeln stehen in `src/content/maerz.ts` und wechseln am 1. März 2027 von selbst von „ab“ auf „seit“. Direkt öffnen: `?scooter`, spätere Fassung ansehen: `?scooter&datum=2027-03-01`.

Zwei weitere Stapel für „Geht das?“, Rad und Schilder, stehen in `src/content/karten.ts`. Die Auswahl öffnet sich über den Stadtplan.

## Befehle

| Befehl | Zweck |
|---|---|
| `npm run dev` | Entwicklungsserver |
| `npm test` | Simulation und Regeldaten prüfen |
| `npm run lint` | Code mit oxlint prüfen |
| `npm run build` | Typen und Code prüfen, Ergebnis in `dist` |
| `npm run upload` | Testen, bauen und nach [knapp.holtwick.de](https://knapp.holtwick.de) hochladen |

Vor dem Hochladen jede neue Szene am [Prüfkatalog](PRUEFKATALOG.md) prüfen.

Einzelne Fahrten zum Ansehen: `?fahrt=abbieger`, `tuer`, `einfahrt`, `ruhig`, `luecke`, `frei`, `gehweg`, `roller`. Mit Verkehrszeichen und Blaulicht: `schild`, `stopp`, `blaulicht`, `pfeil`, dazu ruhig `schildfrei`, `stoppfrei`, `sirenefern`, `pfeilfrei`. Alle Namen stehen in `src/content/fahrten.ts`. `?alles` schaltet alles frei, `?datum=2027-03-01` zeigt die Regeln ab März, `?tempo` die Bilder pro Sekunde.

## Als App

Das Spiel lässt sich als PWA installieren und läuft nach dem ersten Laden ohne Netz. Manifest und Service Worker erzeugt `vite-plugin-pwa` beim Build, eingestellt in `vite.config.ts`, die Symbole liegen in `public`. Eine neue Fassung lädt im Hintergrund und gilt ab dem nächsten Start. Im Entwicklungsserver ist der Service Worker aus, zum Prüfen `npm run build` und `npx vite preview`.

## Hochladen

`npm run upload` überträgt `dist` per rsync nach `cyon:public_html/knapp.holtwick.de`. `cyon` ist ein Host-Eintrag in `~/.ssh/config`. `index.html` und `sw.js` kommen zuletzt, weil sie auf die neuen Dateien verweisen. Alte Dateien bleiben auf dem Server liegen, damit offene Tabs sie noch finden. Die Apache-Einstellungen stehen in `public/.htaccess` und werden bei jedem Upload überschrieben.

## Suchmaschinen und Linkvorschau

`seo.ts` ergänzt beim Build Titel, Beschreibung, Linkvorschau und strukturierte Daten und erzeugt aus `src/content/maerz.ts` die Seite `scooter-regeln.html`, die ohne JavaScript lesbar ist. Bis zur Freigabe steht dort `FREIGABE = false`, und beide Seiten tragen `noindex`. Mit `true` entfällt es, und `robots.txt`, `sitemap.xml` und `llms.txt` kommen dazu. Zieht das Spiel um, ändert sich nur `SEITE`. Das Vorschaubild ist `public/vorschau.jpg`, 1200 x 630 Pixel.

## Eine Szene dazubauen

1. Modul in `src/sim/szenen/` und Eintrag in `index.ts`
2. Texte (`fahrten.ts`), Regel (`rules.ts`), Name und Mischung (`wege.ts`), Wertung (`wertung.ts`), Blickwechsel (`sicht.ts` und `BLICK` in `stage.ts`)
3. `tests/katalog-<art>.test.ts` und eigene Tests, dann den [Prüfkatalog](PRUEFKATALOG.md) durchgehen

## Aufbau

- `src/sim`: Simulation ohne Grafik. `scene.ts` enthält die Szene als Daten, `strecke.ts` die Straße mit Autos, Mika, Passanten und Sichtlinien, `world.ts` einen Zeitschritt samt Stopp, `fuss.ts` die Wege zu Fuß, `roller.ts` den Weg des Scooters um den Lieferwagen. Was die Szenen unterscheidet, steht je Szene in `szenen/`.
- `src/orte`: Szenen an den übrigen Orten (Viertel, Ampel, Markt, Kreisel), je Datei ein Ort. `zeichen.ts` enthält die Kreuzungen, an denen das Schild entscheidet. Schilder, Haltlinien, Sirene und zusätzliche Sichthindernisse stehen je Szene als Daten im `Szenario` (`motor.ts`).
- `src/sim/kreuzung.ts`: „Ampel aus“. Erzeugt Runden, entscheidet über den Vorrang (Blaulicht, Schild, rechts vor links, Gegenverkehr, Rad neben Abbiegern) und rechnet die Fahrten. Runden mit uneindeutigem Vorrang werden verworfen.
- `src/sicht.ts`: der Blickwechsel je Szene, von wo bis wo und mit welchen Untertiteln.
- `src/content/rules.ts`: Regeln mit Paragraf, Link, Gültigkeit und Prüfdatum. Nur nach dem Gesetzestext ändern.
- `src/content/fahrten.ts`: Texte zu jeder Szene. `wege.ts`: die vier Wege, ihre Mischung und Ziele. `farben.ts`: Farben, ab wann es sie gibt, und die Frisuren.
- An der ersten Straße sitzt zufällig eine Frau oder ein Mann im Auto (`mann` in `Fahrt`). Die abweichenden Texte stehen in `MANN` in `fahrten.ts`.
- `src/stand.ts`: Spielstand und Freischaltungen. `src/wertung.ts`: was eine Strecke wert war.
- `src/menue.ts`: Stadtplan, Galerie, Farben, Ankunft, Duell. `src/tafel.ts`: das Blatt über dem Bild.
- `src/sim/seite.ts`: Seitenwechsel. `src/sim/crash.ts`: Crashtest mit Dummy.
- `src/content/gespraech.ts`: Was Mika unterwegs sagt und die Antworten.
- `src/view`: 3D-Bild. Dieselbe Welt, zwei Kameras: hinter dir und in ihren Augen. `paint.ts` zeichnet alle Oberflächen beim Start, es gibt keine Bilddateien.
- `src/main.ts`: Ablauf Fahren, Stopp, Blickwechsel, Zurück, Ergebnis.
- `src/audio.ts`: Klang, im Browser erzeugt.

Die Fahrerin sieht dich nicht, weil Autos und Blickrichtung es so ergeben. Wer Maße oder Zeiten in `scene.ts` ändert, muss die Tests laufen lassen: Sie prüfen genau das.

Im Entwicklungsmodus dreht `knapp.run(sekunden)` in der Konsole die Zeit weiter, `knapp.until(i => i.mode === 'pov')` springt zu einer Stelle.

## Orte

`src/orte` enthält die Szenen an den neuen Orten: `motor.ts` rechnet, `viertel.ts`, `markt.ts`, `ampel.ts`, `kreisel.ts` und `schule.ts` beschreiben je Szene Weg, Beteiligte, Fragen, Blickwechsel, Texte und Wertung. `src/view/orte` baut dazu die Bilder: `welten.ts` die Orte, `fahrzeuge.ts` Bus, Lkw und Bahn, `figuren.ts` die Leute, `buehne.ts` Kameras, Licht und Wetter. Eine neue Szene dort kommt in den Bauplan ihres Ortes, in `src/orte/index.ts`, in `scene.ts` (Kind) und in `wege.ts`.

Im Entwicklungsmodus zeigt `(await import('/src/pruefbogen.ts')).pruefbogen(knapp, ['bus', 'bahn'])` je Szene sechs Augenblicke auf einem Blatt.

Mit `?alles` ist zum Prüfen alles freigeschaltet, gespeichert wird dabei nichts.

Mit `?tempo` hinter der Adresse zeigt das Spiel Bilder pro Sekunde, Bildschärfe und Zeichenaufwand an, auch online. `?fahrt=tuer`, `abbieger`, `einfahrt`, `ruhig`, `luecke` (zu Fuß, mit Auto) und `frei` (zu Fuß, nichts passiert), `gehweg`, `roller`, `rechtsvor`, `viertelruhig`, `zuzweit`, `scooterruhig`, `links`, `licht`, `lichtan`, `party`, `zebra`, `marktruhig`, `bus`, `busruhig`, `bahn`, `einebahn`, `hilfe`, `lkw`, `lkwgerade`, `gruppe`, `gruen`, `falsch`, `handy`, `nachrichten`, `kreisel`, `kreiselruhig` und `samir` legen die Fahrt zum Prüfen fest.

## Lizenz

[MIT](LICENSE), Copyright (c) 2026 Benjamin Behnke
