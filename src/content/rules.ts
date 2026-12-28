// Regeln sind Daten: Satz, Begründung, Quelle, Gültigkeit. Vor jeder Änderung am Gesetzestext prüfen.
export interface Rule {
  id: string; satz: string; warum: string[]; quelle: string; link: string;
  giltAb: string; giltBis?: string; geprueft: string;
}

export const RULES: Rule[] = [{
  id: 'rechtsabbieger',
  satz: 'Wenn ein Auto abbiegen könnte, fahr erst, wenn es dich durchlässt.',
  warum: [
    'Wer abbiegt, muss Räder geradeaus durchlassen. Auch auf dem Radweg daneben.',
    'Dafür muss man dich aber sehen. Blinker und langsamer werden heißt nur: Das Auto biegt ab.',
  ],
  quelle: '§ 9 Abs. 3 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__9.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'autotuer',
  satz: 'Wenn jemand im parkenden Auto sitzt, rechne mit der Tür.',
  warum: [
    'Wer aussteigt, darf niemanden gefährden. Schauen muss also, wer die Tür aufmacht.',
    'Rücklichter an oder ein Kopf hinter der Scheibe heißt: Da sitzt jemand.',
    'Halte zu parkenden Autos eine Türbreite Abstand. Geht das nicht, fahr langsamer.',
  ],
  quelle: '§ 14 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__14.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'einfahrt',
  satz: 'Wenn du an einem Tor vorbeikommst, rechne mit einem Auto.',
  warum: [
    'Wer aus einer Einfahrt kommt oder rückwärts fährt, darf niemanden gefährden.',
    'Wer dabei nichts sieht, muss sich einweisen lassen.',
    'Weißes Licht hinten heißt: Der Rückwärtsgang ist drin.',
  ],
  quelle: '§ 9 Abs. 5 und § 10 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__10.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'sichtluecke',
  satz: 'Wenn du nichts siehst, sieht dich auch keiner.',
  warum: [
    'Wer zu Fuß über die Fahrbahn will, muss auf die Autos achten.',
    'Zwischen parkenden Autos: bis zur Kante vor, stehen bleiben, nach links und rechts schauen.',
    'Besser noch: ein Stück weitergehen, wo nichts parkt.',
  ],
  quelle: '§ 25 Abs. 3 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__25.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'scootergehweg',
  satz: 'Wenn der Radweg dicht ist, steig ab und schieb vorbei.',
  warum: [
    'Scooter fahren ist auf dem Gehweg verboten, auch für ein paar Meter. Das kostet 15 €.',
    'Wer aus einer Tür kommt, rechnet dort mit niemandem, der 20 fährt.',
    'Der Lieferwagen steht falsch. Dem Mann hilft das nicht.',
    'Fahren darfst du einen Scooter ab 14.',
  ],
  quelle: '§ 10 Abs. 1 eKFV',
  link: 'https://www.gesetze-im-internet.de/ekfv/__10.html',
  giltAb: '2019-06-15',
  giltBis: '2027-02-28',
  geprueft: '2026-12-28',
}, {
  id: 'scootergehweg',
  satz: 'Wenn der Radweg dicht ist, steig ab und schieb vorbei.',
  warum: [
    'Scooter fahren ist auf dem Gehweg verboten, auch für ein paar Meter. Das kostet 25 €.',
    'Wer aus einer Tür kommt, rechnet dort mit niemandem, der 20 fährt.',
    'Der Lieferwagen steht falsch. Dem Mann hilft das nicht.',
    'Fahren darfst du einen Scooter ab 14.',
  ],
  quelle: '§ 2 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__2.html',
  giltAb: '2027-03-01',
  geprueft: '2026-12-28',
}, {
  id: 'rechtsvorlinks',
  satz: 'Wenn kein Schild da ist, schau nach rechts.',
  warum: [
    'Ohne Schild und Ampel hat Vorfahrt, wer von rechts kommt.',
    'Das gilt auch für dich auf dem Rad: Wer von links kommt, muss dich durchlassen.',
    'Werde früh langsamer. Dann sehen die anderen, dass du wartest.',
  ],
  quelle: '§ 8 Abs. 1 und 2 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__8.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'zuzweit',
  satz: 'Wenn ihr zu zweit seid, lauft oder nehmt zwei.',
  warum: [
    'Auf dem Scooter darf nur eine Person stehen.',
    'Hinten gibt es keinen Griff. Beim Bremsen halten sich beide an dir fest.',
  ],
  quelle: '§ 8 eKFV',
  link: 'https://www.gesetze-im-internet.de/ekfv/__8.html',
  giltAb: '2019-06-15',
  giltBis: '2027-02-28',
  geprueft: '2026-12-28',
}, {
  id: 'zuzweit',
  satz: 'Wenn ihr zu zweit seid, lauft oder nehmt zwei.',
  warum: [
    'Auf dem Scooter darf nur eine Person stehen. Zu zweit kostet es 25 €.',
    'Hinten gibt es keinen Griff. Beim Bremsen halten sich beide an dir fest.',
  ],
  quelle: '§ 21 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__21.html',
  giltAb: '2027-03-01',
  geprueft: '2026-12-28',
}, {
  id: 'linksabbiegen',
  satz: 'Wenn es dir zu voll ist, bieg in zwei Schritten ab.',
  warum: [
    'Vor dem Einordnen nach hinten schauen, und noch einmal vor dem Abbiegen.',
    'Zeig es rechtzeitig an.',
    'Mit dem Rad darfst du auch erst geradeaus rüber und dann vom rechten Rand queren.',
  ],
  quelle: '§ 9 Abs. 1 und 2 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__9.html',
  giltAb: '2013-04-01',
  giltBis: '2027-02-28',
  geprueft: '2026-12-28',
}, {
  id: 'linksabbiegen',
  satz: 'Wenn es dir zu voll ist, bieg in zwei Schritten ab.',
  warum: [
    'Vor dem Einordnen nach hinten schauen, und noch einmal vor dem Abbiegen.',
    'Zeig es rechtzeitig an.',
    'Du darfst auch erst geradeaus rüber und dann vom rechten Rand queren. Seit März auch mit dem Scooter.',
  ],
  quelle: '§ 9 Abs. 1 und 2 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__9.html',
  giltAb: '2027-03-01',
  geprueft: '2026-12-28',
}, {
  id: 'lkw',
  satz: 'Wenn ein Lkw vor dir steht, bleib dahinter.',
  warum: [
    'Rechts an wartenden Autos vorbeifahren darfst du, wenn genug Platz ist. Gesehen wirst du dabei nicht unbedingt.',
    'Beim Abbiegen kommt das Heck dem Bordstein näher als die Kabine.',
    'Der Blinker geht oft erst an, wenn es grün ist.',
  ],
  quelle: '§ 5 Abs. 8 und § 9 Abs. 3 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__9.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'zebra',
  satz: 'Wenn du am Zebrastreifen Vorrang willst, steig ab.',
  warum: [
    'Vorrang haben dort Menschen zu Fuß und im Rollstuhl.',
    'Wer fährt, hat ihn nicht. Wer schiebt, geht zu Fuß.',
  ],
  quelle: '§ 26 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__26.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'bus',
  satz: 'Wenn du rennst, schau zuerst.',
  warum: [
    'An einem haltenden Bus dürfen Autos nur vorsichtig vorbei, auch im Gegenverkehr.',
    'Blinkt der Bus mit Warnblinker, gilt Schrittgeschwindigkeit. Dieser hat nicht geblinkt, sie durfte fahren.',
  ],
  quelle: '§ 20 Abs. 1 und § 25 Abs. 3 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__20.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'falscheseite',
  satz: 'Wenn du auf der falschen Seite fährst, sucht dich dort niemand.',
  warum: [
    'Linke Radwege darfst du nur nutzen, wenn ein Schild das erlaubt.',
    'Er hätte trotzdem in beide Richtungen schauen müssen.',
  ],
  quelle: '§ 2 Abs. 4 und § 10 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__2.html',
  giltAb: '2013-04-01',
  giltBis: '2027-02-28',
  geprueft: '2026-12-28',
}, {
  id: 'falscheseite',
  satz: 'Wenn du auf der falschen Seite fährst, sucht dich dort niemand.',
  warum: [
    'Linke Radwege darfst du nur nutzen, wenn ein Schild das erlaubt. Sonst kostet es 25 €.',
    'Er hätte trotzdem in beide Richtungen schauen müssen.',
  ],
  quelle: '§ 2 Abs. 4 und § 10 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__2.html',
  giltAb: '2027-03-01',
  geprueft: '2026-12-28',
}, {
  id: 'handy',
  satz: 'Wenn es wichtig ist, halt an.',
  warum: [
    'Das Handy in der Hand ist auch auf dem Rad verboten. Das kostet 55 €.',
    'Im Stehen darfst du lesen.',
  ],
  quelle: '§ 23 Abs. 1a und 1b StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__23.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'gruppe',
  satz: 'Wenn die anderen durch sind, gilt das nicht für dich.',
  warum: [
    'Rot gilt für jeden einzeln, auch in der Gruppe. Das kostet 60 €.',
    'Als geschlossener Verband zählt eine Gruppe erst ab 16 Rädern.',
  ],
  quelle: '§ 37 Abs. 2 und § 27 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__37.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'licht',
  satz: 'Wenn das Licht nicht geht, schieb.',
  warum: [
    'Bei Dämmerung, Dunkelheit und schlechter Sicht muss das Licht an sein. Ohne kostet es 20 €.',
    'Nicht damit du siehst, sondern damit man dich sieht.',
    'Stecklichter sind erlaubt, wenn sie dran sind.',
  ],
  quelle: '§ 17 Abs. 1 StVO und § 67 StVZO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__17.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'alkohol',
  satz: 'Wenn du getrunken hast, lass ihn stehen.',
  warum: [
    'Ein Scooter zählt rechtlich als Kraftfahrzeug. Unter 21 gilt darauf: kein Alkohol, kein THC.',
    'Das gilt auch für den kurzen Heimweg.',
    'Wer nicht mehr sicher fahren kann, macht sich strafbar. Auch auf dem Rad.',
  ],
  quelle: '§ 24c StVG und § 316 StGB',
  link: 'https://www.gesetze-im-internet.de/stvg/__24c.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'bahn',
  satz: 'Wenn Schienen kommen, kommt der Kopf hoch.',
  warum: [
    'Autos müssen dich am Zebrastreifen vorlassen, Straßenbahnen nicht.',
    'Hinter einer Bahn kann die nächste kommen, auch aus der anderen Richtung.',
    'Musik ist zu Fuß erlaubt. Nur hörst du dann nichts.',
  ],
  quelle: '§ 25 Abs. 3 und § 26 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__26.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'helfen',
  satz: 'Wenn jemand verletzt ist, ruf 112 und bleib da.',
  warum: [
    'Wer beteiligt ist, muss anhalten, helfen und seinen Namen nennen. Einfach wegfahren ist strafbar.',
    'Helfen heißt auch: anrufen und dableiben.',
  ],
  quelle: '§ 34 StVO, § 142 und § 323c StGB',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__34.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'kreisel',
  satz: 'Vorfahrt hilft nur, wenn der andere dich sieht.',
  warum: [
    'Wer im Kreis fährt, hat bei diesen Schildern Vorfahrt. Fährt trotzdem jemand los, hilft nur Bremsen.',
    'Vor dem Hineinfahren schaust du nach links. Wer schon im Kreis ist, darf zuerst.',
    'Beim Hineinfahren gibst du kein Zeichen, beim Hinausfahren schon.',
  ],
  quelle: '§ 1 Abs. 1, § 8 Abs. 1a und § 9 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__8.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'tuning',
  satz: 'Wenn er schneller als 20 läuft, fahr ihn nicht.',
  warum: [
    'Als E-Scooter gelten nur Geräte bis 20 km/h.',
    'Dran ist, wer fährt, nicht nur, wem er gehört.',
  ],
  quelle: '§ 1 eKFV',
  link: 'https://www.gesetze-im-internet.de/ekfv/__1.html',
  giltAb: '2019-06-15',
  geprueft: '2026-12-28',
}, {
  id: 'vorfahrtschild',
  satz: 'Erst das Schild, dann die Kreuzung.',
  warum: [
    'Ohne Schild gilt rechts vor links.',
    'Mit Schild gilt, was darauf steht.',
    'Dreieck auf der Spitze: Du wartest.',
  ],
  quelle: '§ 8 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__8.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'stoppschild',
  satz: 'Am Stoppschild stehst du. Auch wenn nichts kommt.',
  warum: [
    'Langsam rollen reicht nicht.',
    'Erst an der Linie siehst du, wer kommt.',
  ],
  quelle: '§ 41 StVO, Zeichen 206',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/anlage_2.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'blaulicht',
  satz: 'Sirene und Blaulicht: Mach Platz, auch bei Grün.',
  warum: [
    'Alle müssen dann sofort freie Bahn schaffen.',
    'Du hörst sie, bevor du sie siehst.',
  ],
  quelle: '§ 38 Abs. 1 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__38.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}, {
  id: 'gruenpfeil',
  satz: 'Grüner Pfeil: erst stehen, dann rechts.',
  warum: [
    'Du hast weiter Rot. Der Pfeil ist nur eine Ausnahme.',
    'Wer zu Fuß quert, hat Grün und geht zuerst.',
  ],
  quelle: '§ 37 Abs. 2 StVO',
  link: 'https://www.gesetze-im-internet.de/stvo_2013/__37.html',
  giltAb: '2013-04-01',
  geprueft: '2026-12-28',
}];

/** iso: Kalendertag, zum Beispiel 2027-03-01. */
export function rule(id: string, iso: string): Rule {
  const r = RULES.find((k) => k.id === id && k.giltAb <= iso && (!k.giltBis || iso <= k.giltBis));
  if (!r) throw new Error(`Keine gültige Regel: ${id}`);
  return r;
}
