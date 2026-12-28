# Prüfkatalog für jede Szene

Jede Szene wird vor dem Hochladen hieran geprüft. Die Punkte stammen aus den Rückmeldungen und aus eigenen Funden. Neue Funde kommen dazu, gestrichen wird nichts.

- **Auto:** prüft `npm test` für jede Fahrt (`tests/katalog.ts`). Eine neue Fahrt braucht eine Datei `tests/katalog-<art>.test.ts`, sonst schlagen die Tests fehl.
- **Blick:** im Browser ansehen, bei 390 × 760 und 800 × 380.

## 1. Bedienung

| Punkt | Prüfung |
|---|---|
| Ohne Erklärung klar, höchstens zwei Tasten, Halten und Ziehen nie gemischt | Blick |
| Tasten heißen so, wie man sich bewegt: „Bremsen“ auf dem Rad, „Warten“ zu Fuß | Blick |
| „Umschauen“ dreht zur Seite, nicht nach hinten | Blick |
| Zu Antworten ist immer auch die Frage zu sehen, auch wenn Mika nicht im Bild ist oder man sich gerade umschaut | Blick, im Hoch- und Querformat |
| „Umschauen“ zeigt das Auto, solange man noch reagieren kann, und nicht nur Blech | Auto |

## 2. Gefahr und Lösung

| Punkt | Prüfung |
|---|---|
| Wer nichts tut, landet im Stopp | Auto |
| Kurzes Anhalten ohne Anlass löst nichts | Auto |
| Zufällig durchgekommen heißt „Glück gehabt.“, nie „Sauber.“ | Blick |
| Fair: Nach dem Erkennen bleibt genug Zeit zum Reagieren | Auto |
| Von Weitem verrät kein Licht die Gefahr. Vom ersten Zeichen bis zum Stopp sind es höchstens etwa zwei Sekunden | Auto bei Einfahrt und Haustür, sonst Blick |
| Nach dem Zurückdrehen kommt dieselbe Gefahr wieder und ist lösbar | Auto beim Rad, Blick zu Fuß |

## 3. Nichts verrät, was kommt

| Punkt | Prüfung |
|---|---|
| Gleicher Anfang wie eine Fahrt, in der nichts passiert | Auto |
| Es gibt zu jeder Art der Fortbewegung eine ruhige Fahrt, und die geht immer gut aus | Auto |
| Fragen, die eine Entscheidung enthalten, verschwinden, sobald sie gefallen ist | Blick |
| Mika fragt an denselben Stellen, Hinweise gibt es auch in ruhigen Fahrten | Blick |
| „Bremsen“, „Warten“ und „Umschauen“ bleiben klein und ruhig | Blick |

## 4. Blickwechsel

| Punkt | Prüfung |
|---|---|
| Blendet ein und läuft von vorn, ohne Kameraflug und ohne Zurückspulen | Blick |
| Lang genug, um die Lage zu verstehen (etwa 5 bis 8 Sekunden) | Blick |
| Was sie sagt, stimmt mit der berechneten Sicht überein | Auto |
| Auf den ersten Blick ist klar, wo man sitzt oder steht (Lenkrad, Gang, Tür, Hände) | Blick |
| Was die Sicht versperrt, ist erst fest zu sehen und wird dann durchsichtig | Blick |
| Spiegel zeigen ein echtes Bild. Was beweglich ist, hängt am richtigen Teil | Blick |

## 5. Menschen und Autos

| Punkt | Prüfung |
|---|---|
| Kein Auto und keine Tür trifft jemanden im Bild | Auto |
| Niemand steckt in jemand anderem | Auto |
| Niemand ist eingefroren oder steht mitten im Schritt | Blick |
| Nichts sticht durch oder franst aus (Rucksack, Schultern, Lichter) | Blick, aus der Nähe |

## 6. Ergebnis und Texte

| Punkt | Prüfung |
|---|---|
| Das Ergebnis kommt, sobald die Gefahr vorbei ist. Danach bewegt man sich nicht weiter | Auto und Blick |
| Man steht am Ende nicht auf der Fahrbahn | Auto zu Fuß, Blick |
| Jede Zeile ist ohne Vorwissen verständlich, Mika kommt nicht vor | Auto und Blick |
| Texte passen dazu, ob eine Frau oder ein Mann im Auto sitzt | Auto |
| Keine Ausrufezeichen, keine Jugendsprache, Fragen höchstens acht Wörter | Auto |
| Regel am Gesetzestext gelesen, mit Paragraf, Link und Prüfdatum | Auto und Lesen |
| Zahlen im Text sind nachgerechnet | Auto |

## 7. Technik

| Punkt | Prüfung |
|---|---|
| Höchstens etwa 270.000 Dreiecke unterwegs und 350.000 in der Innensicht (`?tempo`) | Blick |
| Hoch- und Querformat, nichts überdeckt Tasten oder Text | Blick |
| Stopp, Zurückdrehen, „Nochmal“ und „Weiter“ funktionieren | Blick |
| Keine neuen Fehler in der Konsole | Blick |

## 8. Neue Szene am bekannten Ort

| Punkt | Prüfung |
|---|---|
| Was zur Gefahr wird, steht auch in den anderen Fahrten im Bild und bleibt dort harmlos | Auto |
| Fußgänger kreuzen den Weg eines Autos nie, auch nicht, wenn man lange trödelt | Auto |
| Untertitel nennen nur, was im Bild wirklich zu sehen ist | Blick |
| Im Blickwechsel verdecken Sitze und Säulen nicht das, worauf es ankommt | Blick, im Hoch- und Querformat |
| Keine zusätzlichen Lichtquellen, leuchtende Flächen reichen | Lesen |

## 9. Spielrahmen

| Punkt | Prüfung |
|---|---|
| Neue Szene steht in der Mischung der Wege, in der Galerie (Name, Vorschaubild) und in `SZENEN` | Auto und Blick |
| Weg: Zurückdrehen kostet genau einen Rückspuler, der vierte Stopp beendet ihn | Blick |
| Unterwegs kein Ergebnisblatt und kein Stehenbleiben, nur Zuruf und Blende | Blick |
| Jeder Weg enthält mindestens zwei Gefahren und nie dreimal dasselbe | Auto |
| Fragen passen zum Weg (keine Schulfragen auf dem Weg ins Kino) | Blick |
| Seitenwechsel: Ein Rad, das gefährlich wird, ist beim Umschauen rechtzeitig zu sehen | Auto |
| Crashtest: Bewegung und angezeigte Zahlen stimmen mit der Rechnung überein | Auto |
| Aus jedem Spiel führt ein Weg zurück zum Stadtplan, ohne schwarzes Bild | Blick |

## Funde beim Bau der übrigen Szenen (28.12.2026)

| Punkt | Prüfung |
|---|---|
| Im Stopp-Bild steht nichts vor der Kamera (Schild, Mast, Hecke) | Blick |
| Jede Innenansicht zeigt etwas vom Fahrzeug: Lenkrad, Pult oder Tür | Blick |
| Heißt es „Spiegel“, ist der Spiegel auch im Bild | Blick |
| Der Blickwechsel beginnt nicht in einer Wand oder hinter einem Tor | Blick |
| Mit eigenen Augen ist der eigene Kopf nicht im Bild | Blick |
| Zwei Blenden dürfen sich nicht überlagern, sonst bleibt die Szene hängen | Blick, ganzer Ablauf bis zum Ergebnis |
| Was man hören muss, steht auch als Text da | Blick |

## Schilder, Blaulicht und „Ampel aus“ (28.12.2026)

| Punkt | Prüfung |
|---|---|
| Das Schild ist zu sehen, bevor die Gefahr zu sehen ist, und passt zur Regel im Ergebnis | Auto und Blick |
| Schilder haben eine graue Rückseite in ihrer Form, nie ein gespiegeltes Bild | Blick |
| Wo Anhalten Pflicht ist (Stoppschild, grüner Pfeil), reicht Rollen nicht für „Sauber.“ | Auto |
| Auch in der ruhigen Variante sagt das Ergebnis, dass man dort stehen muss | Auto |
| Sirene: mindestens drei Sekunden hörbar und als Text da, bevor man den Wagen sieht. Fern und nah beginnen gleich | Auto |
| Im Nachblick verdeckt kein Türholm die Person auf dem Rad | Blick |
| „Ampel aus“: Jede Runde ist eindeutig und lösbar, am Anfang ist mindestens ein Tipp falsch | Auto |
| „Ampel aus“: Richtig getippt berührt sich nie jemand, falsch getippt kommt immer der Stopp mit dem wichtigsten Grund | Auto |
| „Ampel aus“: Von oben sind Rad, Pfeile und Schilder im Hoch- und Querformat zu erkennen | Blick |
| Karten: gleich oft Ja und Nein, Quelle dabei, die Schilderfrage verrät die Bedeutung nicht | Auto |
