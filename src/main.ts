import './style.css';
import { SCENE as S } from './sim/scene';
import { type State, DT, carPose, eye, istRoller, lookShows, over, reacting, sTurnStart, start, step, tooLate, zuFuss } from './sim/world';
import { SIM } from './sim/szenen';
import { inAuto, sichtVon, verdeckt as verborgen } from './sicht';
import { BAUPLAENE } from './orte';
import { type Frage, antworte, istOrt, melde, misch, szenario, zeigtAn } from './orte/motor';
import { KALENDER } from './orte/hilfe';
import { DANACH, DAVOR, TIPPT, verlauf } from './content/jonas';
import { bearing, clamp, lerp, smooth } from './sim/geom';
import { type Runde, WEG, fahre, geschafft, neueRunde, zuSpaet } from './sim/seite';
import { type Lauf, type Versuch, TEMPO, fertig, lage, neuerLauf, rechne, schritt } from './sim/crash';
import { FRAGEN_FUSS, FRAGEN_ROLLER, type Line, STELLEN, STELLEN_FUSS, fragenFuer } from './content/gespraech';
import { type Fahrt, ALLE } from './content/fahrten';
import { type Weg, type WegId, SPULEN, SZENEN, WEGE, ablauf, duell, duellPaar, uhr } from './content/wege';
import { type Stand, anzahl, lies, trageEin } from './stand';
import { hole, lege } from './speicher';
import { type Result, PUNKTE, sek, texte as texteZu, werte } from './wertung';
import { type Blatt, ankunft, duellEnde, farben, galerie, stadtplan, uebergabe } from './menue';
import { tafel, verdeckt, zu } from './tafel';
import { outfit } from './view/bike';
import { rule } from './content/rules';
import { HAARE, HAARFARBEN, HAUT, farbwerte } from './content/farben';
import { Stage } from './view/stage';
import { type Mix, Sound } from './audio';
import { UI } from './ui';
import { neu, tag, tageBis } from './content/maerz';
import { geht, maerz } from './maerz';
import { GRUND, type Kreuzung, type Lage, fertig as kreuzFertig, heisst, neueKreuzung, neueLage, schicke, stand as gefahren, wartende, weiter as kreuzWeiter } from './sim/kreuzung';

declare const __BUILD__: string;
type Mode = 'title' | 'ride' | 'freeze' | 'pov' | 'peek' | 'verdict' | 'rewind' | 'result' | 'weiter' | 'plan' | 'farben' | 'steuer' | 'stopp' | 'crash' | 'kreuz' | 'jonas';
// Der Aufbau der Szene blockiert alles andere. Erst das Ladebild zeichnen lassen. Im Hintergrund gibt es kein Bild, dann reicht die Uhr.
await new Promise<void>((r) => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 200); });
const canvas = document.getElementById('bild') as HTMLCanvasElement, glare = document.getElementById('glare')!, veil = document.getElementById('veil')!;
const stage = new Stage(canvas), sound = new Sound();
let calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const keysToo = matchMedia('(pointer: fine)').matches;
const ui = new UI(`Mo ${S.when}`, () => { sound.toggle(); return sound.on; }, sound.on, keysToo);

let mode: Mode = 'title', since = 0, clock = 0, acc = 0, ramp = 1;
let log: State[] = [start()], at = 0, tail: State | null = null;  // Verlauf, Stelle darin, Weiterrollen hinter dem Ergebnis
let sawHer = false, opens = 0, who = 0, afterHer: 'verdict' | 'result' | 'ende' | 'jonas' = 'verdict', lesen = 0, thread: { n: number; html: string }[] = [];
let brake = false, looking = false, lookMin = 0, look = 0, lift = 0;
let reacted = false, looked = false, glanced = false, braked = false;  // looked: beim Umschauen war das Auto zu sehen
let dragX = 0, dragAt = 0, autoFrom = 0, autoTo = -1;
// Der Spielstand liegt nur auf dem Gerät.
const stand: Stand = lies(hole('knapp.stand'), hole('knapp.fahrten'));
const merke = () => { if (!wahl.has('alles')) lege('knapp.stand', JSON.stringify(stand)); };
const wahl = new URLSearchParams(location.search);
if (stand.haar < 0 || stand.haarfarbe < 0 || stand.haut < 0) { const irgendeine = (v: number, n: number) => (v < 0 ? Math.floor(Math.random() * n) : v); stand.haar = irgendeine(stand.haar, HAARE.length); stand.haarfarbe = irgendeine(stand.haarfarbe, HAARFARBEN.length); stand.haut = irgendeine(stand.haut, HAUT.length); merke(); }  // beim ersten Start wählt der Zufall
/** Der heutige Tag. Zum Ansehen der späteren Fassung: ?datum=2027-03-01 */
const heute = /^\d{4}-\d\d-\d\d$/.test(wahl.get('datum') ?? '') ? wahl.get('datum')! : tag();
KALENDER.neu = neu(heute); melde(BAUPLAENE);
if (wahl.has('alles')) { stand.erlebt = [...ALLE]; for (const w of WEGE) stand.ziele[w.id] = [true, true, true]; }  // zum Testen, wird nicht gespeichert
const scooter = (danach: () => void) => maerz(heute, danach);
const neues = () => { const d = tageBis(heute); return neu(heute) ? { gross: '', text: 'Seit 1. März gilt Neues für Scooter', klein: 'Zehn Karten. Was geht, was nicht?' } : { gross: String(d), text: `${d === 1 ? 'Tag' : 'Tage'}, dann gilt Neues für Scooter`, klein: 'Zehn Karten. Was geht ab 1. März?' }; };
let fahrt: Fahrt = { kind: 'tuer', spot: 1 }, paar: Fahrt['kind'][] = [];
/** Was gerade gespielt wird: ein ganzer Weg, eine einzelne Stelle aus der Galerie oder ein Duell. */
type Spiel = { art: 'weg'; weg: Weg; strecken: Fahrt[]; i: number; spulen: number; stopps: number; blaetter: Blatt[] } | { art: 'einzel' } | { art: 'duell'; strecken: Fahrt[]; i: number; wer: 0 | 1; punkte: [number, number] };
let spiel: Spiel = { art: 'einzel' };
/** n und f: Nummer und Angaben der Frage in einer Szene an den neuen Orten. */
type Zeile = Line & { y: number; n?: number; f?: Frage };
const ort = () => (istOrt(fahrt.kind) ? szenario(fahrt) : null);
const finale = () => spiel.art === 'weg' && spiel.weg.id === 'finale';
let round = 0, lines: Zeile[] = [], talk: { line: Zeile | null; t: number } = { line: null, t: 0 };  // Gespräch mit Mika
let cut: { fn: () => void; t: number; out: number; in: number; hart?: boolean } | null = null;

const end = () => log.length - 1;
const between = (i: number): State => {
  const a = log[Math.floor(i)], b = log[Math.min(Math.floor(i) + 1, end())], k = i - Math.floor(i);
  if (a.o && b.o) return { ...a, o: misch(a.o, b.o, k), t: lerp(a.t, b.t, k), ry: lerp(a.ry, b.ry, k), w: lerp(a.w, b.w, k) };
  return a.n !== b.n || a.going !== b.going ? a : { ...a, cs: lerp(a.cs, b.cs, k), my: lerp(a.my, b.my, k), px: lerp(a.px, b.px, k), py: lerp(a.py, b.py, k), mw: lerp(a.mw, b.mw, k), w: lerp(a.w, b.w, k), da: lerp(a.da, b.da, k), tr: lerp(a.tr, b.tr, k), ry: lerp(a.ry, b.ry, k), t: lerp(a.t, b.t, k), ey: lerp(a.ey, b.ey, k) };
};
const to = (m: Mode) => { mode = m; since = 0; document.body.dataset.mode = m; document.body.classList.toggle('kalt', m === 'freeze'); };
/** Harte Ortswechsel gehen kurz über Schwarz. */
const fade = (fn: () => void, out = 0.22, into = 0.4) => { if (!cut) cut = { fn, t: 0, out, in: into }; };
const letGo = () => { brake = looking = false; lookMin = 0; };

function begin() {
  fahrt.mann ??= Math.random() < 0.5; stage.amSteuer(fahrt.mann);
  log = [start(fahrt.kind, fahrt.spot)]; stage.tageszeit(lichtVon()); ui.tasten = {}; lesen = 0; thread = []; ui.handy('');
  if (ort()) { beginOrt(); return; }
  const foot = ui.foot = zuFuss(fahrt.kind); who = 0;
  const rolle = istRoller(fahrt.kind);
  if (round && !foot) while (log[end()].ry < (rolle ? S.roller.again : S.again)) log.push(step(log[end()], false));
  const fragen = fragenFuer(spiel.art === 'weg' ? spiel.weg.id : 'schule');
  if (foot) { const q = stand.frage++; lines = STELLEN_FUSS.map((y, i) => ({ y, ...FRAGEN_FUSS[i][q % FRAGEN_FUSS[i].length] })); }
  else lines = STELLEN.filter((y) => y > log[end()].ry && !(rolle && y > -90)).map((y) => ({ y, ...fragen[stand.frage++ % fragen.length] })); talk = { line: null, t: 0 };
  if (rolle) lines.push({ y: S.roller.frage, ...FRAGEN_ROLLER[stand.frage % FRAGEN_ROLLER.length] });
  at = end(); acc = 0; ramp = 1; tail = null; look = 0; letGo(); reacted = looked = glanced = braked = false;
  sawHer = false; round++; kopf(); ride(false);
}
/** Regen und Nacht bringt die Szene mit, sonst gilt auf einem Weg dessen Tageszeit. */
function lichtVon(): Weg['licht'] { const l = ort()?.licht; return l === 'regen' || l === 'nacht' ? l : spiel.art === 'weg' ? spiel.weg.licht : l ?? 'morgen'; }
function beginOrt() {
  const sz = ort()!, vorrat = fragenFuer(spiel.art === 'weg' ? spiel.weg.id : 'schule'); ui.foot = sz.unterwegs === 'fuss'; ui.tasten = { links: zeigtAn(log[0]) ? sz.links : undefined, rechts: sz.rechts }; who = 0;
  lines = (sz.fragen ?? []).map((f, n) => ({ ...(f.linien ? f.linien[stand.frage % f.linien.length] : vorrat[(stand.frage + n) % vorrat.length]), y: f.s, n, f })); stand.frage++; talk = { line: null, t: 0 };
  at = 0; acc = 0; ramp = 1; tail = null; look = 0; letGo(); reacted = looked = glanced = braked = false; sawHer = false; round++; kopf(); ride(false);
}
/** Kopfzeile: Uhrzeit, Strecken und was an Rückspulern noch da ist. */
function kopf() {
  const s = spiel;
  if (s.art === 'einzel') { ui.day(SZENEN[fahrt.kind].name); ui.lauf(null, menue); }
  else if (s.art === 'weg') { ui.day(uhr(s.weg, s.i)); ui.lauf({ i: s.i, n: s.strecken.length, spulen: finale() ? undefined : s.spulen }, menue); }
  else { ui.day(`${s.punkte[s.wer]} Punkte`); ui.lauf({ i: s.i, n: s.strecken.length }, menue); }
}
function losWeg(w: Weg) {
  spiel = { art: 'weg', weg: w, strecken: ablauf(w.id, w.id === 'schule' && !stand.wege), i: 0, spulen: SPULEN, stopps: 0, blaetter: [] };
  fahrt = spiel.strecken[0]; hinaus(w.licht); begin();
}
function losEinzel(kind: Fahrt['kind']) { if (kind === 'jonas') { zeigChat(); return; } spiel = { art: 'einzel' }; fahrt = { kind, spot: Math.floor(Math.random() * 3) }; hinaus(lichtVon()); begin(); }
/** Vom Menü zurück auf die Straße. */
function hinaus(licht: Weg['licht']) { sound.unlock(); zu(); ui.zuruf(''); stage.aufraeumen(); stage.tageszeit(licht); }
function erlebt(k: Fahrt['kind']) { if (!stand.erlebt.includes(k)) { stand.erlebt.push(k); merke(); } }

/** Zurück zum Stadtplan, von überall her. */
function menue(naechster?: WegId) {
  cut = null; clearTimeout(chatUhr); letGo(); ui.leer(); ui.handy(''); ui.lauf(null); ui.zuruf(''); ui.day(''); to('plan');
  stadtplan(stand, heute, sound.on, { chat: zeigChat, weg: losWeg, scooter: () => geht(heute, () => menue()), ton: () => { sound.toggle(); ui.ton(sound.on); return sound.on; }, spiel: (s) => ({ galerie: zeigGalerie, duell: losDuell, crash: losCrash, seite: losSeite, kreuzung: losKreuzung, farben: zeigFarben })[s]() }, naechster);
}

let bilder: Partial<Record<Fahrt['kind'], string>> = {};
/** Ein typischer Moment jeder Stelle als Vorschaubild. */
function bildVon(k: Fahrt['kind']) {
  if (istOrt(k)) return bildOrt(k);
  stage.tageszeit('morgen');
  const l = [start(k, 1)]; while (l.length < 4000 && !tooLate(l[l.length - 1], false) && !over(l[l.length - 1])) l.push(step(l[l.length - 1], false));
  const e = l.length - 1, i = k === 'ruhig' ? l.findIndex((s) => s.going && s.turn && s.cv < 0.5) - 20 : k === 'frei' ? l.findIndex((s) => s.w > 14) : k === 'tuer' ? e : k === 'luecke' ? e - 40 : k === 'roller' ? l.findIndex((s) => s.ry > -54) : k === 'gehweg' ? e - 6 : e - 14;
  return stage.foto(l[Math.max(0, i)], { push: k === 'tuer' ? 0.7 : 0 });
}
function bildOrt(k: Fahrt['kind']) {
  const sz = szenario({ kind: k, spot: 1 }), l = [start(k, 1)], gefragt = new Set<number>();
  while (l.length < 4000 && !tooLate(l[l.length - 1], false) && !over(l[l.length - 1])) { let s = l[l.length - 1]; sz.fragen?.forEach((f, n) => { if (!gefragt.has(n) && s.o!.s >= f.s && (f.wahl || sz.wach)) { gefragt.add(n); s = antworte(s, n, 0); } }); l.push(step(s, false)); }
  const e = l.length - 1; stage.tageszeit(sz.licht ?? 'morgen'); return stage.foto(l[Math.max(0, sz.filmt ? e - 60 : sz.gefahr === undefined ? Math.round(e * 0.62) : e - (k === 'jonas' ? 70 : 16))], { push: sz.gefahr === undefined ? 0 : 0.4 });
}
// ---------- Gruppenchat und der Tag, an dem Jonas nicht ankommt
let chatUhr = 0;
function zeigChat() {
  const zuPlan: [string, () => void] = ['Stadtplan', () => menue()]; ui.leer(); ui.lauf(null); ui.day(''); to('plan'); sound.unlock();
  tafel({ kopf: 'Gruppenchat', rechts: zuPlan, html: '<div class="karte"><h2>Gleich geht es um einen Unfall.</h2><p class="regel">Niemand stirbt. Du kannst weiterspringen.</p></div><div class="gleich"><button class="knopf" data-a="an">Ansehen</button><button class="knopf" data-a="weg">Überspringen</button></div>', taten: { an: () => chatVor(0), weg: () => chatNach() } });
}
function chatVor(i: number) {
  clearTimeout(chatUhr); const da = DAVOR.slice(0, i + 1).flat(), letzte = i === DAVOR.length - 1;
  tafel({ kopf: 'Gruppenchat', klasse: 'chat', rechts: ['Überspringen', () => { clearTimeout(chatUhr); chatNach(); }], html: `<div class="verlauf">${verlauf(da)}</div><div class="fuss"><button class="knopf breit" data-a="los">Weiter</button></div>`, taten: { los: () => (letzte ? losJonas() : chatVor(i + 1)) } });
}
function chatNach() {
  erlebt('jonas'); to('plan'); ui.leer(); ui.handy('');
  tafel({ kopf: 'Gruppenchat', klasse: 'chat', html: `<div class="verlauf">${verlauf(DANACH)}</div><div class="fuss"><button class="knopf breit" data-a="zu">Zum Stadtplan</button></div>`, taten: { zu: () => menue() } });
}
/** Seine Fahrt. Keine Tasten, kein Zurückdrehen. Kurz vor dem Aufprall wird es schwarz und still. */
function losJonas() { spiel = { art: 'einzel' }; fahrt = { kind: 'jonas', spot: 1 }; hinaus('mittag'); log = [start('jonas', 1)]; at = 0; acc = 0; look = 0; lesen = 0; tail = null; sawHer = false; letGo(); ui.leer(); ui.day('Do 13:06'); ui.lauf(null, menue); to('jonas'); }
function zeigGalerie() {
  stage.aufraeumen(); stage.tageszeit('morgen');

  galerie(stand, bilder, { spiel: losEinzel, zu: () => menue() });
  // Ein Vorschaubild nach dem anderen, damit die Galerie sofort da ist
  const box = document.querySelector('.bilder'), naechstes = () => {
    if (!box?.isConnected) return; const k = stand.erlebt.find((q) => !bilder[q]); if (!k) { stage.tageszeit('morgen'); return; }
    bilder[k] = bildVon(k); const img = box.querySelector<HTMLImageElement>(`[data-a="${k}"] img`); if (img) img.src = bilder[k]!; setTimeout(naechstes, 16);
  };
  setTimeout(naechstes, 60);
}
function zeigFarben() {
  stage.aufraeumen(); stage.tageszeit('nachmittag'); ui.leer(); to('farben');
  farben(stand, { waehl: () => { stage.zieheAn(outfit(farbwerte(stand.wahl), stand.haar, HAARFARBEN[stand.haarfarbe][1], HAUT[stand.haut][1])); bilder = {}; merke(); }, zu: () => menue() });
}

/** Eine Strecke ist geschafft. Einzeln gibt es das Ergebnisblatt, unterwegs nur einen Zuruf, dann geht es weiter. */
function streckeFertig() {
  ui.handy(''); lesen = 0;
  if (ort()?.filmt && !sawHer) { letGo(); erlebt(fahrt.kind); herView('ende'); return; }
  tail = log[end()]; letGo(); erlebt(fahrt.kind);
  if (spiel.art === 'einzel') { showResult(); return; }
  const r = auswertung(), w = r.werte[1];
  if (spiel.art === 'weg') { spiel.blaetter.push({ fahrt, result: r, stopps: spiel.stopps }); spiel.stopps = 0; } else spiel.punkte[spiel.wer] += PUNKTE[r.note];
  ui.zuruf(r.note === 'ruhig' ? '' : `${r.urteil}<small>${spiel.art === 'duell' ? `+${PUNKTE[r.note]}` : r.note === 'sauber' && fahrt.kind !== 'luecke' && !ort() ? `${w[0]}: ${w[1]}` : r.wie}</small>`, r.note);
  spiel.i++; if (spiel.i < spiel.strecken.length || spiel.art === 'duell') kopf();
  ui.leer(); to('weiter');
}
/** Nächste Strecke, oder das Ende. */
function naechsteStrecke() {
  if (spiel.art === 'einzel') return;
  if (spiel.i < spiel.strecken.length) { fahrt = spiel.strecken[spiel.i]; begin(); return; }
  if (spiel.art === 'weg') { wegEnde(true); return; }
  if (spiel.wer === 0) uebergeben(false); else {
    const [a, b] = spiel.punkte; ui.leer(); ui.lauf(null); to('plan'); duellEnde(a, b, { nochmal: losDuell, zu: () => menue() });
  }
}
function wegEnde(da: boolean) {
  if (spiel.art !== 'weg') return;
  const { weg, blaetter } = spiel, ziele = [da, da && blaetter.every((b) => !b.stopps), da && blaetter.every((b) => b.result.note === 'sauber' || b.result.note === 'ruhig')];
  const neuDa = trageEin(stand, weg.id, ziele); stand.wege++; merke();
  ui.leer(); ui.lauf(null); ui.zuruf(''); ui.day(''); to('plan');
  ankunft(weg, blaetter, ziele, neuDa, { plan: () => menue(WEGE.find((w) => neuDa.includes(w.name))?.id), nochmal: () => losWeg(weg) }, da ? undefined : { name: SZENEN[fahrt.kind].name, regel: rule(texte().regel, heute).satz });
}
function losDuell() { paar = duellPaar(); spiel = { art: 'duell', strecken: duell(paar), i: 0, wer: 0, punkte: [0, 0] }; uebergeben(true); }
function uebergeben(erste: boolean) {
  if (spiel.art !== 'duell') return;
  const s = spiel; ui.leer(); ui.lauf(null); to('plan');
  uebergabe(erste, s.punkte[0], { los: () => { if (!erste) { s.wer = 1; s.strecken = duell(paar); s.i = 0; } fahrt = s.strecken[0]; hinaus('morgen'); begin(); }, zu: () => menue() });
}

// ---------- Seitenwechsel: Du sitzt am Steuer
let runde: Runde = neueRunde(0), sicher = 0, blick = 0;
function losSeite() {
  tafel({ kopf: 'Seitenwechsel', rechts: ['Stadtplan', () => menue()], html: `<div class="karte"><h2>Jetzt sitzt du am Steuer.</h2><p class="regel">Du willst rechts ab. Das Auto fährt und lenkt von selbst.</p><p class="regel">Umschauen zeigt erst den Spiegel, kurz vor dem Abbiegen die Schulter. Räder haben Vorrang.</p>${stand.seite ? `<p class="wie">Dein Bestwert: ${stand.seite}</p>` : ''}</div><div class="fuss"><button class="knopf breit" data-a="los">Losfahren</button></div>`, taten: { los: () => { hinaus('morgen'); stage.weg = WEG; sicher = 0; naechsteRunde(); } } });
}
function naechsteRunde() {
  runde = neueRunde(sicher); acc = 0; blick = 0; ramp = 1; ui.foot = false; ui.lauf(null, menue); ui.day(`Sicher abgebogen: ${sicher}`); ride(false); to('steuer');
}
function seiteEnde() {
  const neu = sicher > stand.seite; if (neu) { stand.seite = sicher; merke(); }
  ui.leer(); ui.lauf(null); ui.day(''); to('plan');
  tafel({ kopf: 'Seitenwechsel', html: `<div class="karte"><p class="gross zahl">${sicher}</p><h2>${sicher === 0 ? 'Diesmal nicht.' : `${sicher === 1 ? 'Einmal' : `${sicher}-mal`} sicher abgebogen.`}</h2><p class="regel">${neu ? 'Dein neuer Bestwert. ' : stand.seite ? `Dein Bestwert: ${stand.seite}. ` : ''}Das Rad neben dir war da. Zu sehen war es nur mit einem Blick nach rechts.</p></div><div class="fuss"><button class="knopf breit" data-a="nochmal">Nochmal</button><button class="knopf breit still" data-a="plan">Zum Stadtplan</button></div>`, taten: { nochmal: () => { hinaus('morgen'); stage.weg = WEG; sicher = 0; naechsteRunde(); }, plan: () => menue() } });
}
const amSteuer = (t: number): State => ({ ...start('abbieger'), t, going: true, turn: true, cs: runde.cs, cv: runde.cv, n: sicher, ry: -400, my: -400 });

// ---------- Ampel aus: Wer fährt zuerst?
let kreuzung: Kreuzung = neueKreuzung(0), verkehr: Lage = neueLage(kreuzung), geloest = 0, spulen = SPULEN, steht = false;
const ANSAGE: Record<number, string> = { 0: 'Kein Schild, keine Ampel. Wer fährt zuerst?', 2: 'Einer will links ab. Wer zuerst?', 3: 'Jetzt stehen da Schilder.', 4: 'Diesmal mit Rad.', 6: 'Hörst du das?' };
function losKreuzung() {
  tafel({ kopf: 'Ampel aus', rechts: ['Stadtplan', () => menue()], html: `<div class="karte"><h2>Die Ampel ist ausgefallen.</h2><p class="regel">Alle warten auf dich. Tippe an, wer als Nächstes fährt. Die Pfeile zeigen, wohin sie wollen.</p><p class="regel">Ohne Schild gilt rechts vor links. Dreimal kannst du zurückdrehen.</p>${stand.kreuzung ? `<p class="wie">Dein Bestwert: ${stand.kreuzung}</p>` : ''}</div><div class="fuss"><button class="knopf breit" data-a="los">Los</button></div>`, taten: { los: kreuzStart } });
}
function kreuzStart() { hinaus('nachmittag'); geloest = 0; spulen = SPULEN; kreuzRunde(neueKreuzung(0)); }
function kreuzRunde(k: Kreuzung) {
  kreuzung = k; verkehr = neueLage(k); steht = false; acc = 0; ui.day(`Kreuzung ${geloest + 1}`); ui.lauf({ i: 0, n: 0, spulen }, menue); to('kreuz');
  ui.kreuzung(k.teile.map(heisst), ANSAGE[geloest] ?? 'Wer fährt zuerst?', (i) => { if (mode === 'kreuz' && !cut) schicke(verkehr, i); });
}
function kreuzEnde() {
  const neu = geloest > stand.kreuzung; if (neu) { stand.kreuzung = geloest; merke(); }
  ui.leer(); ui.lauf(null); ui.day(''); to('plan');
  tafel({ kopf: 'Ampel aus', html: `<div class="karte"><p class="gross zahl">${geloest}</p><h2>${geloest === 1 ? 'Eine Kreuzung' : `${geloest} Kreuzungen`} ohne Stau.</h2><p class="regel">${neu ? 'Dein neuer Bestwert. ' : stand.kreuzung ? `Dein Bestwert: ${stand.kreuzung}. ` : ''}Erst Blaulicht, dann Schilder, sonst rechts vor links.</p><p class="wie"><a href="https://www.gesetze-im-internet.de/stvo_2013/__8.html" target="_blank" rel="noopener">§ 8 StVO</a> und <a href="https://www.gesetze-im-internet.de/stvo_2013/__9.html" target="_blank" rel="noopener">§ 9 StVO</a></p></div><div class="fuss"><button class="knopf breit" data-a="nochmal">Nochmal</button><button class="knopf breit still" data-a="plan">Zum Stadtplan</button></div>`, taten: { nochmal: kreuzStart, plan: () => menue() } });
}
function kreuzen(dt: number) {
  for (acc += Math.min(dt, 0.1); acc >= DT && !steht; acc -= DT) if (kreuzWeiter(verkehr, DT)) {
    steht = true; if ((navigator as any).userActivation?.hasBeenActive) navigator.vibrate?.(70);
    ui.kreuzStopp(GRUND[verkehr.stopp!.grund], spulen ? 'Zurückdrehen' : 'Weiter', () => { if (cut) return; if (spulen) { spulen--; fade(() => kreuzRunde(kreuzung), 0.2, 0.3); } else fade(kreuzEnde); });
  }
  if (kreuzFertig(verkehr) && !cut) { geloest++; fade(() => kreuzRunde(neueKreuzung(geloest)), 0.25, 0.35); }
  const da = wartende(verkehr), T = kreuzung.teile, p = stage.kreuzung(verkehr, clock, steht ? verkehr.stopp!.j : -1); ui.fahrzeuge(p, T.map((_, i) => !verkehr.stopp && da.includes(i))); glare.style.opacity = '0';
  const blau = T.findIndex((t) => t.art === 'rettung'), rollen = T.filter((_, i) => verkehr.start[i] >= 0 && gefahren(verkehr, i) > 0.1 && gefahren(verkehr, i) < 40).length;
  sound.kreuzung(steht ? 0 : rollen, blau < 0 || steht ? 0 : 0.16 / (1 + gefahren(verkehr, blau) / 14));
}

// ---------- Crashtest
let versuch: Versuch = { kmh: 50, handy: false, nass: false }, lauf: Lauf = neuerLauf(versuch), laeuft = false, gekracht = false;
const LAGEN = [[false, false], [false, true], [true, false], [true, true]].map(([handy, nass]) => lage({ kmh: 0, handy, nass }));
const gefunden = (k: string) => { const g = stand.crash[k]; return !!g && g.steht > 0 && g.trifft === g.steht + TEMPO.schritt; };
function losCrash() { hinaus('morgen'); lauf = neuerLauf(versuch); laeuft = false; ui.leer(); to('crash'); pult(); }
function pult(ergebnis = '') {
  ui.day(''); ui.lauf(null);
  const k = lage(versuch), n = LAGEN.filter(gefunden).length, schalter = (t: string, an: boolean, a: string) => `<button class="schalter ${an ? 'an' : ''}" data-a="${a}" aria-pressed="${an}">${t}</button>`;
  const box = tafel({
    kopf: 'Crashtest', ganz: false, klasse: 'pult', rechts: ['Stadtplan', () => menue()],
    html: `${ergebnis || '<h2>Wie schnell geht es gerade noch gut?</h2>'}
      <label class="regler"><span>Tempo</span><input type="range" min="${TEMPO.von}" max="${TEMPO.bis}" step="${TEMPO.schritt}" value="${versuch.kmh}"><b>${versuch.kmh} km/h</b></label>
      <div class="wahl">${schalter('Handy am Steuer', versuch.handy, 'handy')}${schalter('Nasse Straße', versuch.nass, 'nass')}</div>
      <button class="knopf breit" data-a="los">Anfahren</button>
      <p class="wie">${gefunden(k) ? `Grenze gefunden: ${stand.crash[k].steht} km/h. ` : ''}${n} von 4 Grenzen gefunden. Bremsweg gerechnet, Flug übertrieben.</p>`,
    taten: { handy: () => { versuch = { ...versuch, handy: !versuch.handy }; neuStellen(); }, nass: () => { versuch = { ...versuch, nass: !versuch.nass }; neuStellen(); }, los: () => { zu(); ui.day(`${versuch.kmh} km/h`); ui.lauf(null, menue); lauf = neuerLauf(versuch); laeuft = true; gekracht = false; ui.zuruf(''); } },
  });
  box.querySelector('input')!.addEventListener('input', (e) => { versuch = { ...versuch, kmh: Number((e.target as HTMLInputElement).value) }; box.querySelector('.regler b')!.textContent = `${versuch.kmh} km/h`; if (lauf.t > 0) lauf = neuerLauf(versuch); });
}
const neuStellen = () => { lauf = neuerLauf(versuch); pult(); };
function crashFertig() {
  const r = rechne(versuch), k = lage(versuch), alt = gefunden(k), g = stand.crash[k] ?? { steht: 0, trifft: TEMPO.bis + TEMPO.schritt };
  if (r.steht) g.steht = Math.max(g.steht, versuch.kmh); else g.trifft = Math.min(g.trifft, versuch.kmh);
  stand.crash[k] = g; merke(); laeuft = false;
  pult(`<div><h2>${r.steht ? 'Er steht noch.' : `Aufprall mit ${Math.round(r.aufprall)} km/h.`}</h2><p class="regel">${gefunden(k) && !alt ? `Das ist die Grenze: ${g.steht} km/h gehen gut, ${g.trifft} nicht mehr.` : r.steht ? `${sek(r.rest)} m waren noch Platz.` : r.aufprall > versuch.kmh - 1 ? 'Zum Bremsen kam es gar nicht mehr.' : 'Gebremst, aber zu spät zum Stehen.'}</p></div>`);
}
const texte = () => texteZu(fahrt);
function ride(again: boolean) {
  ui.ride({ brake: (v) => { brake = v; }, look: (v) => { looking = v; if (v) lookMin = 0.8; } }, again); to('ride'); canvas.focus({ preventScroll: true });
}
/** Antwort oder Schweigen: Mika reagiert, dann ist kurz Ruhe. */
function answer(i: number) {
  const l = talk.line; if (!l) return; if (l.n !== undefined) { log[end()] = antworte(log[end()], l.n, i); if (l.f!.nachricht && i === 0) thread.push({ n: l.n, html: `<p><b>${l.f!.nachricht}</b>${l.frage}</p>` }); }
  if (l.schieb === i) log[end()] = { ...log[end()], will: true }; const r = l.reaktion[i]; talk = { line: null, t: r ? 2.4 : 0 }; ui.say(r, [], undefined, name(l));
}
/** Wer an den neuen Orten spricht, sonst immer Mika. */
const name = (l: Zeile) => (l.f?.nachricht ?? (l.f?.wer !== undefined ? ort()!.akteure[l.f.wer].name : 'Mika'));
function chatOrt(dt: number) {
  const o = log[end()].o!, sz = ort()!, l = talk.line;
  if (talk.t > 0 && (talk.t -= dt) <= 0) { if (l?.f?.stumm !== undefined) answer(l.f.stumm); else { ui.say(''); talk.line = null; } }
  else if (l?.f?.bis !== undefined && o.s > l.f.bis) { if (l.f.stumm !== undefined) answer(l.f.stumm); else { ui.say(''); talk = { line: null, t: 0 }; } }
  const n = lines[0]; if (!n || o.s < n.y || talk.line?.f?.wahl || talk.line?.f?.warte || (talk.t > 0 && n.f!.warte)) return;
  lines.shift(); if (n.f!.nur && !n.f!.nur(o)) return;
  const mika = sz.akteure.findIndex((a) => a.name === 'Mika'); stage.orte.sprecher = n.f!.wer ?? mika;
  talk = { line: n, t: n.f!.warte && n.f!.stumm === undefined ? Infinity : n.f!.warte ? 12 : n.f!.wahl ? 9 : 6 }; ui.say(n.frage, n.antworten, answer, name(n), !!n.f!.nachricht);
}
function chat(dt: number, y: number) {
  if (ort()) { chatOrt(dt); const p = stage.mikaAt(true); ui.place(p.x, p.y, p.side); return; }
  if (talk.t > 0 && (talk.t -= dt) <= 0) { ui.say(''); talk.line = null; }
  // Am Lieferwagen vorbei ist die Entscheidung gefallen, dann steht auch die Frage nicht mehr da.
  if (talk.line?.schieb !== undefined && y > S.roller.tuer.y - 7) { ui.say(''); talk = { line: null, t: 0 }; }
  if (lines.length && y > lines[0].y) { const l = lines.shift()!; talk = { line: l, t: 6 }; ui.say(l.frage, l.antworten, answer); }
  const p = stage.mikaAt(); ui.place(p.x, p.y, p.side);
}

function freeze() {
  at = end(); if ((navigator as any).userActivation?.hasBeenActive) navigator.vibrate?.(70);
  erlebt(fahrt.kind); ui.zuruf(''); ui.handy(''); lesen = 0;
  if (finale()) { if (spiel.art === 'weg') spiel.stopps++; ui.freeze(S.freeze, texte().zitat); letGo(); to('freeze'); return; }
  ui.freeze(S.freeze, spiel.art === 'duell' ? 'Null Punkte für diese Stelle.' : !sawHer ? 'bis zum Aufprall.' : braked ? `Zu spät ${ui.foot ? 'gewartet' : 'gebremst'}. Geh weiter zurück.` : 'Wieder genau so.');
  letGo(); to('freeze');
}
let povFrom = 0, povTo = 0;
function herView(next: typeof afterHer) {
  afterHer = next; sawHer = true;
  const stopp = next === 'verdict', sicht = sichtVon(fahrt); opens = sicht.los?.(log[end()]) ?? log[end()].oAt; who = ui.foot && !ort() ? inAuto(log, stopp) : 0;
  povTo = sicht.bis(log, stopp); povFrom = sicht.von(log, povTo); if (ort()) opens = log[povTo].t;
  const jump = () => { ui.caption(next === 'ende' ? texte().er! : next === 'jonas' ? '' : `Dieselben Sekunden.<br>${texte().er ?? 'Ihre Augen.'}`); at = povFrom; to('pov'); };
  if (next === 'result' || next === 'jonas') jump(); else fade(jump, 0.4, 0.9);
}
/** So viele Sekunden lassen sich zurückdrehen. */
const weit = () => ort()?.rewind ?? S.rewind;
const minAt = () => Math.max(0, end() - weit() / DT);
/** Unterwegs kostet jedes Zurückdrehen einen Rückspuler. Ist keiner mehr da, endet der Weg. */
const leergespult = () => spiel.art === 'weg' && !finale() && spiel.spulen <= 0;
function rewind() {
  if (leergespult()) { wegEnde(false); return; }
  if (spiel.art === 'weg') { spiel.spulen--; spiel.stopps++; kopf(); }
  at = end(); autoFrom = at; autoTo = Math.max(minAt(), at - 2.4 / DT); ui.rewind(resume); to('rewind');
}
function resume() {
  const known = SIM[fahrt.kind].wieder?.(log[end()]) ?? -1;  // Es passiert wieder zur selben Zeit
  log.length = Math.round(at) + 1; log[end()] = { ...log[end()], free: true, plan: known };
  at = end(); acc = 0; ramp = calm ? 0.6 : 0.25; letGo(); lines = []; talk = { line: null, t: 0 };
  // Entscheidungen stellen sich noch einmal, solange du davor bist.
  const sz = ort(); if (sz) { const o = log[at].o!; thread = thread.filter((m) => o.w[m.n] === 0); lines = (sz.fragen ?? []).map((f, n) => ({ ...(f.linien?.[0] ?? FRAGEN_FUSS[0][0]), y: f.s, n, f })).filter((l) => (l.f.wahl || l.f.warte || sz.wach) && (o.w[l.n] ?? -1) < 0 && !(l.f.bis !== undefined && o.s > l.f.bis) && !(l.f.nachricht && o.s > l.f.s + 3)); }
  // Am Lieferwagen genauso
  if (istRoller(fahrt.kind) && !log[at].will && log[at].ry < S.roller.halt - 5) lines = [{ y: Math.max(S.roller.frage, log[at].ry + 0.5), ...FRAGEN_ROLLER[stand.frage % FRAGEN_ROLLER.length] }];
  reacted = looked = glanced = braked = false; ride(true);
}
const auswertung = (): Result => werte(fahrt, { log, reacted, looked, glanced, sawHer, heute, hidden: ui.foot && !ort() && verborgen(log) > 0 });
function showResult() {
  ui.zuruf('');
  ui.result(auswertung(), { weiter: () => fade(() => { menue(); zeigGalerie(); }), nochmal: () => fade(begin), her: () => fade(() => herView('result')) }, 'Zur Galerie');
  to('result');
}

// ---------- Eingabe: zwei Tasten auf dem Bildschirm oder die Tastatur. Gezogen wird nur beim Zurückdrehen.
canvas.addEventListener('pointerdown', (e) => { if (!e.isPrimary || mode !== 'rewind') return; canvas.setPointerCapture(e.pointerId); dragX = e.clientX; dragAt = at; autoTo = -1; });
canvas.addEventListener('pointermove', (e) => {
  if (mode !== 'rewind' || !e.isPrimary || !canvas.hasPointerCapture(e.pointerId)) return;
  at = clamp(dragAt + (((e.clientX - dragX) / Math.min(window.innerWidth, 700)) * weit() * 1.15) / DT, minAt(), end());
});
addEventListener('contextmenu', (e) => e.preventDefault());
const isBrake = (k: string) => k === ' ' || k === 'ArrowDown', isLook = (k: string) => k === 'Shift' || k === 'Meta' || k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp';  // Wohin der Blick geht, bestimmt die Szene
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || (e.metaKey && e.key !== 'Meta' && !isBrake(e.key))) return;  // Mit Cmd bleiben die Kürzel des Browsers frei, Bremsen geht trotzdem
  const onButton = (e.target as HTMLElement).closest?.('button, a');
  if ((mode === 'ride' || mode === 'steuer') && !(onButton && (e.key === 'Enter' || e.key === 'Tab'))) {
    if (isBrake(e.key) || isLook(e.key)) e.preventDefault();
    if (isBrake(e.key)) { brake = true; ui.pressed('brake', true); }
    if (isLook(e.key) && !e.repeat) { looking = true; lookMin = 0.8; ui.pressed('look', true); }
  }
  // Mit gedrückter Umschalttaste liefert die 1 ein „!“, deshalb zählt auch die Taste selbst.
  const zahl = /^[12]$/.test(e.key) ? e.key : /^(?:Digit|Numpad)([12])$/.exec(e.code)?.[1];
  if (mode === 'ride' && zahl) answer(Number(zahl) - 1);
  if (mode === 'rewind') {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (d) { e.preventDefault(); autoTo = -1; at = clamp(at + d * 9, minAt(), end()); }
  }
});
addEventListener('keyup', (e) => { if (isBrake(e.key)) { brake = false; ui.pressed('brake', false); } if (isLook(e.key)) { looking = false; ui.pressed('look', false); }
  // Der Mac meldet bei gedrücktem Cmd nicht, dass eine andere Taste losgelassen wurde. Wer weiter bremst, löst durch die Tastenwiederholung gleich neu aus.
  if (e.key === 'Meta') { brake = false; ui.pressed('brake', false); } });
addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); sound.sleep(); } else if (mode !== 'title' && mode !== 'plan') sound.unlock(); });

// ---------- Ablauf
function frame(dt: number) {
  since += dt; clock += dt; lookMin -= dt;
  let shade = 0;
  if (cut) {
    // Was in der Mitte passiert, darf die Blende selbst beenden (Rückweg ins Menü).
    const c = cut, was = c.t; c.t += dt; if (was < c.out && c.t >= c.out) c.fn();
    if (cut === c) { shade = c.t < c.out ? (c.hart ? 1 : c.t / c.out) : 1 - (c.t - c.out) / c.in; if (c.t > c.out + c.in) cut = null; }
  }
  const schaut = mode === 'ride' && (looking || lookMin > 0), zeichen = !!ort() && zeigtAn(log[end()]);  // An einer Stelle gibt die linke Taste ein Zeichen
  if (mode === 'ride' && ort()?.links) ui.links(zeichen ? ort()!.links! : 'Umschauen');
  look += ((schaut && !zeichen ? -1 : 0) - look) * (1 - Math.exp(-dt * (calm ? 30 : 9)));
  if (mode === 'steuer' || mode === 'stopp') { steuern(dt); veil.style.opacity = String(clamp(shade, 0, 1)); return; }
  if (mode === 'crash') { crashen(dt); veil.style.opacity = String(clamp(shade, 0, 1)); return; }
  if (mode === 'kreuz') { kreuzen(dt); veil.style.opacity = String(clamp(shade, 0, 1)); return; }
  if (mode === 'farben') { stage.anprobe(clock, deckt()); glare.style.opacity = '0'; veil.style.opacity = String(clamp(shade, 0, 1)); return; }
  let shown = between(at), her = false, peek = 0, glas = 0, probe = 0, mix: Mix = 'still', push = 0;

  if (mode === 'title') mix = 'ride';
  else if (mode === 'jonas') {
    // Man sieht nur sein Handy. Schwarz wird es, bevor etwas passiert.
    mix = 'ride'; acc += dt; while (acc >= DT && !cut) { acc -= DT; log.push(step(log[end()], false)); if (over(log[end()])) { ui.leer(); ui.handy(''); lesen = 0; sound.still(); cut = { fn: () => herView('jonas'), t: 0, out: 1.6, in: 1, hart: true }; } } at = end(); shown = log[at];
    const tippen = TIPPT.slice(0, Math.max(0, Math.round((since - 4.2) * 2.6))); if (lesen > 0.4 && cut === null) ui.handy(`<p><b>Samira</b>Wo bleibt ihr?</p><p><b>Mika</b>Stehen schon am Tor.</p>${tippen ? `<p class="ich">${tippen}</p>` : ''}`);
  } else if (mode === 'ride') {
    mix = 'ride'; ramp = Math.min(1, ramp + dt * 0.7); acc += dt * ramp;
    while (acc >= DT) {
      acc -= DT; let s = log[end()]; if (s.o && s.o.schau !== schaut) s = log[end()] = { ...s, o: { ...s.o, schau: schaut } };
      if (tooLate(s, brake)) { freeze(); break; }
      if (brake) braked = true;
      if (reacting(s, brake)) reacted = true;
      if (look < -0.6) { glanced = true; if (lookShows(s)) looked = true; }
      log.push(step(s, brake)); if (log[end()].ab && !s.ab) ui.zuruf('Abgestiegen.<small>Jetzt wird geschoben.</small>');
      if (over(log[end()]) && !cut) { streckeFertig(); break; }
    }
    at = end(); const k = acc / DT;
    shown = mode === 'ride' && at > 0 ? between(at - 1 + k) : log[at];
    if (mode === 'ride') { chat(dt * ramp, ui.foot ? shown.w : shown.ry); const sz = ort(); if (sz && shown.o) { ui.ohr(sz.hinweis?.(shown.o, shown) ?? ''); ui.handy(lesen > 0.4 && thread.length ? thread.map((m) => m.html).join('') : ''); } }
  } else if (mode === 'freeze') {
    push = smooth(since / 2.4);
    if (finale()) { if (since > 2.6 && !cut) fade(() => { at = Math.max(0, end() - 3.2 / DT); resume(); }); }
    else if (since > (sawHer ? 1.5 : 2.3) && !cut) { if (spiel.art === 'duell') { spiel.i++; kopf(); fade(naechsteStrecke); } else if (sawHer) { if (leergespult()) fade(rewind); else rewind(); } else herView('verdict'); }
  } else if (mode === 'pov') {
    her = true; mix = 'pov';
    const sicht = sichtVon(fahrt), ziel = log[povTo], was = sicht.mass(shown, ziel);
    at = Math.min(povTo, at + (dt / DT) * sicht.tempo(was)); shown = between(at);
    for (const [m, text] of sicht.zeilen(ziel)) if (was < m && sicht.mass(shown, ziel) >= m) ui.caption(text);
    if (at >= povTo) { ui.caption(sicht.mika(ziel) ? texte().zitatMika : texte().zitat); to('peek'); }
  } else if (mode === 'peek') {
    her = true; peek = calm ? (since > 2 ? 1 : 0) : clamp((since - 2.1) / 1.2, 0, 1);
    // Was nach dem Film noch passiert ist, läuft beim Umdrehen ab.
    const B = ort()?.blick; if (B && !ort()!.filmt && at < end() && since > 1.6) at = Math.min(end(), at + (dt / DT) * (B.tempo ?? 0.8)); shown = between(at); if (B?.nach.licht) probe = clamp((since - 3.6) / 1, 0, 1);
    const mauer = sichtVon(fahrt).mauer, wann = mauer ? 4.7 : 2.4;
    glas = clamp((since - 4.4) / 1.3, 0, 1);
    if (since > wann && since - dt <= wann && texte().blick) ui.caption(texte().blick);
    if (since > (mauer ? 8.2 : 6)) {
      if (afterHer === 'verdict') { ui.verdict(texte().satz, texte().recht, () => fade(rewind), leergespult() ? 'Weiter' : 'Zeit zurückdrehen'); to('verdict'); } else if (afterHer === 'jonas') fade(chatNach, 0.8, 0.6); else if (afterHer === 'ende') fade(() => { at = end(); streckeFertig(); }); else fade(() => { at = end(); showResult(); });
      since = -99;
    }
  } else if (mode === 'verdict') { her = true; peek = glas = probe = 1; }
  else if (mode === 'rewind') {
    if (autoTo >= 0) { const k = clamp((since - 0.5) / 1.4, 0, 1); at = lerp(autoFrom, autoTo, smooth(k)); if (k >= 1) autoTo = -1; }
    shown = between(at); ui.time((end() - at) * DT, weit());
  } else if (mode === 'weiter' && tail) {
    // Unterwegs rollst du einfach weiter, bis das Bild zur nächsten Strecke überblendet.
    mix = 'ride'; acc += dt; while (acc >= DT) { acc -= DT; tail = step(tail, false); } shown = tail; if (since > 0.45 && !cut) fade(naechsteStrecke, 0.45, 0.55);
  } else if (mode === 'result' && tail) {
    // Hinter dem Ergebnis bleibst du stehen, nur die Straße läuft weiter.
    mix = 'ride'; acc += dt; while (acc >= DT) { acc -= DT; tail = step(tail, true); } shown = tail;
  }
  if (mode === 'peek' && since < 0) { her = true; peek = glas = probe = 1; }
  const liest = (mode === 'ride' || mode === 'jonas') && !!shown.o && !!ort()?.handy?.(shown.o, shown); lesen += ((liest ? 1 : 0) - lesen) * (1 - Math.exp(-dt * (calm ? 30 : 11)));

  const paused = mode !== 'ride' && mode !== 'jonas' && mode !== 'title' && mode !== 'result' && mode !== 'weiter', t = paused ? shown.t : clock;
  lift += ((mode === 'result' ? ui.covered() * 0.42 : 0) - lift) * (1 - Math.exp(-dt * 5));
  stage.render(shown, t, { her, who, opens, look, peek, glas, licht: probe, handy: her ? 0 : lesen, push, brake: (mode === 'ride' && brake) || mode === 'result', lift });
  glare.style.opacity = String(stage.glare * 0.85); veil.style.opacity = String(clamp(shade, 0, 1));
  sound.update(shown, mix, brake, t, ramp);
}

/** Wie viele Pixel ein Blatt unten und (im Querformat) rechts verdeckt. */
const deckt = (): [number, number] => { const b = document.querySelector<HTMLElement>('.tafel.unten'); return !b ? [0, 0] : b.offsetWidth > window.innerWidth * 0.8 ? [b.offsetHeight, 0] : [0, b.offsetWidth]; };
/** Im Stopp schaut sie genau auf das Rad, das sie gleich getroffen hätte. */
const zumRad = () => { const e = eye(runde.cs), r = [...runde.raeder].sort((a, b) => Math.abs(a.y - e.y) - Math.abs(b.y - e.y))[0]; return bearing(e, carPose(runde.cs).h, { x: S.bikeX, y: r.y + 0.1 }); };
function steuern(dt: number) {
  blick += (((mode === 'stopp' || looking || lookMin > 0) ? 1 : 0) - blick) * (1 - Math.exp(-dt * (calm ? 30 : 8)));
  if (mode === 'steuer') {
    acc += dt;
    while (acc >= DT) {
      acc -= DT;
      if (zuSpaet(runde, brake)) { letGo(); if ((navigator as any).userActivation?.hasBeenActive) navigator.vibrate?.(70); to('stopp'); ui.freeze(S.freeze, 'Da ist ein Rad.'); break; }
      runde = fahre(runde, brake);
      if (geschafft(runde)) { if (!cut) { sicher++; ui.day(`Sicher abgebogen: ${sicher}`); fade(naechsteRunde, 0.35, 0.5); } break; }
    }
  } else if (since > 3 && !cut) fade(seiteEnde);
  const st = amSteuer(clock); stage.steuer(st, clock, blick, runde.raeder, brake, mode === 'stopp' ? zumRad() : undefined); glare.style.opacity = String(stage.glare * 0.85);
  sound.update(st, mode === 'stopp' ? 'still' : 'pov', brake, clock);
}
function crashen(dt: number) {
  // Kurz nach dem Aufprall läuft die Zeit langsamer, sonst sieht man den Flug kaum.
  if (laeuft) {
    const zeit = lauf.getroffen >= 0 && lauf.t - lauf.getroffen < 0.9 && !calm ? 0.4 : 1;
    for (acc += dt * zeit; acc >= 1 / 240; acc -= 1 / 240) schritt(lauf);
    if (lauf.getroffen >= 0 && !gekracht) { gekracht = true; sound.bums(clamp(rechne(versuch).aufprall / 50, 0.3, 1.3)); }
    if (fertig(lauf)) crashFertig();
  }
  stage.crash(lauf, clock, dt, deckt()); glare.style.opacity = '0';
  sound.crash(laeuft ? lauf.v : 0, Math.abs(lauf.front), lauf.bremst && lauf.v > 0.5);
}

stage.zieheAn(outfit(farbwerte(stand.wahl), stand.haar, HAARFARBEN[stand.haarfarbe][1], HAUT[stand.haut][1]));
const wish = wahl.get('fahrt') as Fahrt['kind'];
if (ALLE.includes(wish) || (!stand.wege && !stand.erlebt.length)) {
  const einzel = ALLE.includes(wish); if (einzel) fahrt = { kind: wish, spot: 1 };
  if (einzel && istOrt(wish) && wish !== 'jonas') { log = [start(wish, 1)]; stage.tageszeit(lichtVon()); } else log = [start()]; ui.day(einzel ? SZENEN[wish].name : uhr(WEGE[0])); to('title');
  const titel = () => ui.title(() => (einzel ? losEinzel(wish) : losWeg(WEGE[0])), neues(), () => scooter(() => document.querySelector<HTMLElement>('.neues')?.focus()));
  titel();
} else menue();
if (wahl.has('scooter')) scooter(() => { if (mode === 'plan') menue(); });
const meter = new URLSearchParams(location.search).has('tempo') ? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tempo' })) : null;
if (meter) setInterval(() => { meter.textContent = stage.report(); }, 500);
/** Das Ladebild aus index.html geht weg, sobald das erste Bild steht. */
let lader = document.getElementById('lader');
const geladen = () => { if (!lader) return; const l = lader; lader = null; l.classList.add('fertig'); setTimeout(() => l.remove(), 350); };
let last = performance.now();
stage.renderer.setAnimationLoop(() => {
  const t = performance.now(), dt = Math.min((t - last) / 1000, 0.1);
  if (verdeckt()) { geladen(); last = t; if (mode === 'plan') sound.still(); return; }
  stage.measure((t - last) / 1000); last = t; frame(dt); geladen();
});

if (import.meta.env.DEV) {
  // Zum Prüfen ohne Warten: Zeit von Hand weiterdrehen.
  (window as any).knapp = {
    run: (s: number) => { for (let i = 0; i < s * 60; i++) frame(1 / 60); return mode; },
    until: (f: (i: any) => boolean, max = 40) => { for (let i = 0; i < max * 60 && !f((window as any).knapp.info()); i++) frame(1 / 60); return mode; },
    brake: (v: boolean) => { brake = v; }, look: (v: boolean) => { looking = v; },
    spiele: losEinzel, kreuz: (n: number) => { geloest = n; spulen = SPULEN; kreuzRunde(neueKreuzung(n)); }, tipp: (i: number) => schicke(verkehr, i), verkehr: () => ({ verkehr, geloest, spulen, steht }), stop: () => stage.renderer.setAnimationLoop(null), calm: (v: boolean) => { calm = v; }, info: () => ({ spiel, runde, lauf, sicher, stand, ziele: anzahl(stand), mode, at, ...between(at), k: between(at).cs - sTurnStart, reacted, looked }), stage,
  };
}
console.info(`Knapp ${__BUILD__}`);
