// „Geht das?“, drei Stapel: Scooter, Rad und Schilder. Erst tippen, dann auflösen. Danach kann das Handy weitergegeben werden.
import { tafel, zu as schliesse } from './tafel';
import { type Bild, type Karte, GEPRUEFT, KARTEN, QUELLE, neu as gilt, tageBis, worte } from './content/maerz';
import { type Regelkarte, type Stapelbild, RAD, SCHILDER } from './content/karten';

const fig = (x: number, mit = false) => `<g transform="translate(${x} 0)"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <path stroke-width="5" d="M18 100h50l-9-52h-9"/><g stroke-width="10"><path d="M36 42v28l-4 26M37 70l8 26"/></g><path stroke-width="7" d="M37 44l16 9"/>${mit ? '<g stroke-width="10"><path d="M12 46v26l8 24"/></g><path stroke-width="7" d="M13 48l20 8"/>' : ''}</g>
  <g fill="currentColor"><circle cx="37" cy="22" r="10"/>${mit ? '<circle cx="12" cy="27" r="10"/>' : ''}<circle cx="16" cy="107" r="7"/><circle cx="70" cy="107" r="7"/></g></g>`;
/** Von vorn gesehen, damit nebeneinander auch so aussieht. */
const vorn = (x: number) => `<g transform="translate(${x} 0)" fill="none" stroke="currentColor" stroke-linecap="round"><circle cy="18" r="11" fill="currentColor" stroke="none"/><path stroke-width="22" d="M0 47v18"/><path stroke-width="8" d="M-15 42l-7 17M15 42l7 17"/><path stroke-width="5" d="M-27 61h54"/><path stroke-width="9" d="M-6 74v24M6 74v24"/><path stroke="#1e2124" stroke-width="11" d="M0 66v44"/><path stroke-width="5" d="M0 61v36"/><path stroke-width="8" d="M0 97v14"/></g>`;
const rad = (x: number, y: number, k: number, c = '#16181a') => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="24" r="10"/><circle cx="50" cy="24" r="10"/><path d="M12 24 22 8h20l8 16M22 8l9 16 11-16M12 24h19M18 4h8M42 8l-2-6h7"/></g>`;
const frei = (x: number, y: number) => `<g transform="translate(${x} ${y})"><rect width="84" height="46" rx="4" fill="#f2efe8"/><rect x="2.5" y="2.5" width="79" height="41" rx="2.5" fill="none" stroke="#16181a" stroke-width="1.6"/>${rad(8, 10, 0.62)}<text x="50" y="30" font-size="17" font-weight="700" fill="#16181a">frei</text></g>`;
const fuss = (cx: number, cy: number, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0a58a6" stroke="#f2efe8" stroke-width="2.5"/><g transform="translate(${cx} ${cy}) scale(${r / 34})" stroke="#f2efe8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cy="-19" r="3.5" fill="#f2efe8" stroke-width="3"/><path stroke-width="8" d="M0-8V6"/><path stroke-width="5.5" d="M0 6l-8 17M0 6l8 17M0-8l-10 11M0-8l10 11"/></g>`;
/** Auf dem Rad, von der Seite. arm: wohin die Hand geht, dazu: was noch zu sehen ist. */
const radler = (x: number, dazu = '', arm = 'M59 44l12 12 12-3') => `<g transform="translate(${x} 0)" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><g stroke-width="4.5"><circle cx="24" cy="92" r="19"/><circle cx="86" cy="92" r="19"/><path d="M24 92 40 62h36l10 30M40 62l14 30 22-30M24 92h30M34 58h13M76 62l-3-10h10"/></g><path stroke-width="11" d="M43 52l14-14"/><path stroke-width="8" d="M43 54l18 10-7 26h7"/><path stroke-width="6.5" d="${arm}"/><circle cx="62" cy="21" r="10" fill="currentColor" stroke="none"/>${dazu}</g>`;
const radvorn = (x: number) => `<g transform="translate(${x} 0)" fill="none" stroke="currentColor" stroke-linecap="round"><circle cy="18" r="11" fill="currentColor" stroke="none"/><path stroke-width="22" d="M0 46v14"/><path stroke-width="8" d="M-15 42l-8 18M15 42l8 18"/><path stroke-width="5" d="M-27 62h54"/><path stroke-width="8" d="M-9 72l-3 16M9 72l3 22"/><path stroke="#1e2124" stroke-width="12" d="M0 68v44"/><path stroke-width="6" d="M0 66v48"/></g>`;
const strassenrad = (x: number, y: number) => `<g transform="translate(${x} ${y})"><circle cy="-19" r="4" fill="#ffc20e"/><circle cy="19" r="4" fill="#ffc20e"/><path d="M0-19v38M-8-14H8" stroke="#ffc20e" stroke-width="4" stroke-linecap="round"/><circle cy="3" r="7" fill="#f2efe8"/></g>`;
const ring = (innen: string, cy = 60, r = 48) => `<circle cx="100" cy="${cy}" r="${r}" fill="#f2efe8"/><circle cx="100" cy="${cy}" r="${r * 0.87}" fill="none" stroke="#c1121c" stroke-width="${r * 0.2}"/>${innen}`;
const blau = (innen: string, cy: number, r: number) => `<circle cx="100" cy="${cy}" r="${r}" fill="#0a58a6" stroke="#f2efe8" stroke-width="2.5"/>${innen}`;
const BILD: Record<Bild | Stapelbild, string> = {
  radneben: radvorn(62) + radvorn(138), radpack: radler(46, '<path stroke-width="10" d="M17 40v22"/><path stroke-width="7" d="M17 62l14 8-3 16M18 42l18 6"/><circle cx="17" cy="23" r="9.5" fill="currentColor" stroke="none"/><path stroke-width="4" d="M8 69h26"/>'),
  radhandy: radler(8, '<rect x="80" y="30" width="13" height="22" rx="3" fill="#ffc20e" stroke="none" transform="rotate(18 86 41)"/>', 'M59 44l10 10 14-8') + '<rect x="134" y="14" width="50" height="92" rx="9" fill="#0c0d0f" stroke="currentColor" stroke-width="4"/><rect x="142" y="30" width="34" height="14" rx="4" fill="#ffc20e"/><rect x="142" y="50" width="25" height="14" rx="4" fill="#f2efe855"/>',
  radohr: radler(20, '<path d="M51 22a11 12 0 0 1 21-4" stroke="#ffc20e" stroke-width="4"/><circle cx="58" cy="23" r="5" fill="#ffc20e" stroke="none"/>') + '<g fill="#ffc20e"><path d="M146 26l24-6v7l-19 5v22h-5z"/><path d="M165 26h5v22h-5z"/><circle cx="143" cy="54" r="7"/><circle cx="163" cy="49" r="7"/></g>',
  radstrasse: `<path d="M100 0h26v120h-26z" fill="#8c3a32"/><path d="M6 0h88v120H6z" fill="#34383c"/><path d="M50 6v20m0 22v20m0 22v20" stroke="#f2efe8" stroke-width="4"/><path d="M130 0h64v120h-64z" fill="#777a78"/>${strassenrad(72, 60)}`,
  radgehweg: radler(4) + '<text x="116" y="92" font-size="92" font-weight="700" fill="currentColor">12</text>',
  radstau: `<path d="M20 0h160v120H20z" fill="#34383c"/><path d="M44 0v120" stroke="#f2efe8" stroke-width="3" stroke-dasharray="14 12"/><g fill="#8b959b"><rect x="66" y="-26" width="38" height="66" rx="9"/><rect x="66" y="50" width="38" height="66" rx="9"/></g><g fill="#1e2124"><rect x="71" y="64" width="28" height="13" rx="3"/><rect x="71" y="100" width="28" height="8" rx="3"/><rect x="71" y="24" width="28" height="8" rx="3"/></g><g fill="#ff3b2f"><rect x="69" y="36" width="9" height="4"/><rect x="92" y="36" width="9" height="4"/><rect x="69" y="112" width="9" height="4"/><rect x="92" y="112" width="9" height="4"/></g><path d="M172 0h8v120h-8z" fill="#777a78"/>${strassenrad(140, 74)}<path d="M140 40V14m-8 9 8-9 8 9" fill="none" stroke="#ffc20e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  radlinks: `<path d="M60 0h80v120H60z" fill="#34383c"/><path d="M100 6v20m0 22v20m0 22v20" stroke="#f2efe8" stroke-width="4"/><path d="M30 0h26v120H30zM144 0h26v120h-26z" fill="#8c3a32"/><path d="M0 0h26v120H0zM174 0h26v120h-26z" fill="#777a78"/>${strassenrad(43, 74)}<path d="M43 40V14m-8 9 8-9 8 9" fill="none" stroke="#ffc20e" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  radlicht: radler(8) + '<g transform="translate(156 44)"><circle r="17" fill="#ffc20e"/><path d="M0-27v-9M0 27v9M-27 0h-9M27 0h9M-19-19l-6-6M19 19l6 6M19-19l6-6M-19 19l-6 6" stroke="#ffc20e" stroke-width="5" stroke-linecap="round"/></g>',
  radfrei: radler(46, '', 'M57 40l-20 4-13-12M57 40l19 6 14-10'),
  z260: ring(`<g fill="#16181a"><path d="M76 82l5-13q1-3 5-3h28q4 0 5 3l5 13v13h-7v-5H83v5h-7z"/></g><path d="M84 79l3-8h26l3 8z" fill="#f2efe8"/><g fill="none" stroke="#16181a" stroke-linecap="round" stroke-linejoin="round"><circle cx="82" cy="50" r="7.5" stroke-width="4"/><circle cx="119" cy="50" r="7.5" stroke-width="4"/><path stroke-width="6" d="M84 48l12-7h12l10 9M96 47h12"/><path stroke-width="6" d="M95 38l7-10 9 8"/></g><circle cx="103" cy="22.500" r="4.500" fill="#16181a"/>`),
  z267: '<circle cx="100" cy="60" r="48" fill="#c1121c" stroke="#f2efe8" stroke-width="3"/><rect x="66" y="51" width="68" height="18" fill="#f2efe8"/>', z267frei: `<circle cx="100" cy="36" r="33" fill="#c1121c" stroke="#f2efe8" stroke-width="2.5"/><rect x="77" y="30" width="46" height="12" fill="#f2efe8"/>${frei(58, 73)}`,
  z239: fuss(100, 60, 48), z239frei: fuss(100, 36, 33) + frei(58, 73),
  z240: blau(`<path d="M53 62h94" stroke="#f2efe8" stroke-width="3"/><g transform="translate(100 37) scale(.62)" stroke="#f2efe8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cy="-21" r="5" fill="#f2efe8" stroke-width="2"/><path stroke-width="9" d="M0-8V6"/><path stroke-width="6" d="M0 6l-9 19M0 6l9 19M0-8l-11 12M0-8l11 12"/></g>${rad(76, 70, 0.78, '#f2efe8')}`, 60, 48),
  z242: `<rect x="52" y="2" width="96" height="116" rx="4" fill="#f2efe8"/>${fuss(100, 46, 38).replace('stroke="#f2efe8" stroke-width="2.5"', '')}<text x="100" y="111" font-size="25" font-weight="700" text-anchor="middle" fill="#16181a" textLength="70">ZONE</text>`,
  z244: `<rect x="44" y="4" width="112" height="112" rx="4" fill="#f2efe8"/>${blau(rad(65, 27, 1.13, '#f2efe8'), 48, 39)}<text x="100" y="109" font-size="19" font-weight="700" text-anchor="middle" fill="#16181a" textLength="98" lengthAdjust="spacingAndGlyphs">Fahrradstraße</text>`,
  z250: ring(''), z254: ring(rad(72, 44, 0.9)),
  neben: vorn(62) + vorn(138), zuzweit: fig(64, true),
  einbahn: `<circle cx="100" cy="36" r="33" fill="#c1121c" stroke="#f2efe8" stroke-width="2.5"/><rect x="77" y="30" width="46" height="12" fill="#f2efe8"/>${frei(58, 73)}`,
  gehweg: fig(14) + fuss(148, 58, 34), gehwegfrei: fuss(100, 36, 33) + frei(58, 73),
  pfeil: `<rect x="40" y="4" width="42" height="112" rx="8" fill="#0c0d0f" stroke="#f2efe855" stroke-width="2"/><circle cx="61" cy="25" r="13" fill="#ff3b2f"/><circle cx="61" cy="60" r="13" fill="#2c2f33"/><circle cx="61" cy="95" r="13" fill="#2c2f33"/><rect x="92" y="4" width="62" height="62" rx="4" fill="#0c0d0f" stroke="#f2efe8" stroke-width="2"/><path d="M103 24h26m-9-11 12 11-12 11" fill="none" stroke="#25b45a" stroke-width="7"/>${rad(105, 42, 0.58, '#f2efe8')}`,
  dreizehn: fig(16) + '<text x="108" y="92" font-size="92" font-weight="700" fill="currentColor">13</text>',
  strasse: `<path d="M100 0h26v120h-26z" fill="#8c3a32"/><path d="M6 0h88v120H6z" fill="#34383c"/><path d="M50 6v20m0 22v20m0 22v20" stroke="#f2efe8" stroke-width="4"/><path d="M130 0h64v120h-64z" fill="#777a78"/><g transform="translate(72 60)"><circle cy="-19" r="4" fill="#ffc20e"/><circle cy="19" r="4" fill="#ffc20e"/><path d="M0-19v38M-8-14H8" stroke="#ffc20e" stroke-width="5" stroke-linecap="round"/><circle cy="3" r="7" fill="#f2efe8"/></g>`,
  handy: fig(16) + '<rect x="122" y="14" width="52" height="94" rx="9" fill="#0c0d0f" stroke="currentColor" stroke-width="4"/><rect x="130" y="30" width="36" height="14" rx="4" fill="#ffc20e"/><rect x="130" y="50" width="26" height="14" rx="4" fill="#f2efe855"/>',
  bier: fig(16) + '<path d="M140 8h14v24c0 9 10 12 10 25v48a6 6 0 0 1-6 6h-22a6 6 0 0 1-6-6V57c0-13 10-16 10-25z" fill="#6b4a1f" stroke="currentColor" stroke-width="3"/><rect x="131.5" y="64" width="31" height="26" fill="#f2efe8"/>',
};
interface Stapel { kopf: string; frage: string; ja: string; nein: string; rest: string; karten: (Karte | Regelkarte)[]; spalten: [string, string]; quelle: string }
const stapelVon = (heute: string): Record<'scooter' | 'rad' | 'schilder', Stapel> => {
  const w = worte(heute), stvo = (t: string) => `${t} Nachgelesen am ${GEPRUEFT} in der <a href="https://www.gesetze-im-internet.de/stvo_2013/" target="_blank" rel="noopener">Straßenverkehrs-Ordnung</a>. Ersetzt keine Rechtsberatung.`, k = { ja: 'Geht', nein: 'Geht nicht', rest: '', spalten: ['', ''] as [string, string] };
  return {
    scooter: { ...k, kopf: `E-Scooter. ${w.wann}.`, frage: w.frage, rest: w.rest, karten: KARTEN, spalten: [w.links, w.rechts], quelle: `<a href="${QUELLE}" target="_blank" rel="noopener">Bundesgesetzblatt 2026 I Nr. 32</a>, nachgelesen am ${GEPRUEFT}. Beträge sind Regelsätze. Ersetzt keine Rechtsberatung.` },
    rad: { ...k, kopf: 'Rad', frage: 'Geht das?', karten: RAD, quelle: stvo('') },
    schilder: { ...k, kopf: 'Schilder', frage: 'Du bist mit dem Rad da. Fährst du hier rein?', ja: 'Rein', nein: 'Nicht rein', karten: SCHILDER, quelle: stvo('Die Zeichen sind nachgezeichnet.') },
  };
};
const bild = (b: Bild | Stapelbild) => `<svg class="bildchen" viewBox="0 0 200 120" aria-hidden="true">${BILD[b]}</svg>`;

/** Auswahl der drei Stapel. */
export function geht(heute: string, zu: () => void) {
  const auf = (s: 'scooter' | 'rad' | 'schilder') => () => maerz(heute, () => geht(heute, zu), s), t = tageBis(heute), zeile = (a: string, b: Bild | Stapelbild, name: string, text: string) => `<button class="stapel" data-a="${a}">${bild(b)}<span><b>${name}</b><small>${text}</small></span></button>`;
  tafel({
    kopf: 'Geht das?', rechts: ['Stadtplan', zu], html: `<div class="liste"><div><h2>Zehn Karten. Geht oder geht nicht?</h2><p class="wie">Danach das Handy weitergeben, zum Beispiel an deine Eltern.</p></div>${zeile('scooter', 'gehwegfrei', 'E-Scooter', gilt(heute) ? 'Seit 1. März gelten neue Regeln' : `In ${t} ${t === 1 ? 'Tag' : 'Tagen'} gelten neue Regeln`)}${zeile('rad', 'radfrei', 'Rad', 'Was viele machen und was erlaubt ist')}${zeile('schilder', 'z250', 'Schilder', 'Rein oder nicht rein?')}</div>`,
    taten: { scooter: auf('scooter'), rad: auf('rad'), schilder: auf('schilder') },
  });
}
/** Öffnet eine Runde. zu(): zurück dahin, wo man herkam. */
export function maerz(heute: string, zu: () => void, welcher: 'scooter' | 'rad' | 'schilder' = 'scooter') {
  const w = stapelVon(heute)[welcher], K = w.karten, n = K.length;
  let stand: (boolean | null)[] = [], erste = -1, i = 0;
  const zeig = (html: string, taten: Record<string, () => void>) => { tafel({ kopf: w.kopf, html, taten, rechts: ['Schließen', () => { schliesse(); zu(); }] }).scrollTop = 0; };
  const strich = () => `<div class="strich" role="img" aria-label="Karte ${i + 1} von ${n}">${K.map((_, k) => `<i class="${stand[k] === true ? 'ja' : stand[k] === false ? 'nein' : k === i ? 'dran' : ''}"></i>`).join('')}</div>`;
  const vergleich = (k: Karte | Regelkarte) => ('antwort' in k) ? `<div class="vergleich eins"><b>${k.antwort}</b></div>` : `<div class="vergleich"><div><span>${w.spalten[0]}</span><b>${k.vorher}</b></div><div class="neu"><span>${w.spalten[1]}</span><b>${k.nachher}</b></div></div>`;
  const los = () => { stand = K.map(() => null); i = 0; frage(); };

  function frage() {
    const k = K[i];
    zeig(`${strich()}<div class="karte">${bild(k.bild)}<h2 tabindex="-1">${k.lage}</h2></div><div class="fuss"><p class="wie">${w.frage}</p><div class="wahl"><button class="antwort" data-a="ja">${w.ja}</button><button class="antwort" data-a="nein">${w.nein}</button></div></div>`,
      { ja: () => loese(true), nein: () => loese(false) });
  }
  function loese(tipp: boolean) {
    const k = K[i], ok = stand[i] = tipp === k.geht;
    zeig(`${strich()}<div class="karte"><p class="lage">${k.lage}</p><h2 tabindex="-1" class="urteil ${k.geht ? 'gut' : 'schlecht'}">${k.geht ? 'Geht.' : 'Geht nicht.'}</h2><p class="tipp">${ok ? 'Hast du gewusst.' : 'Hast du anders getippt.'}</p>${vergleich(k)}<p class="regel">${k.warum}</p></div>
      <div class="fuss"><button class="knopf breit" data-a="weiter">Weiter</button></div>`, { weiter: () => { if (++i < n) frage(); else ende(); } });
  }
  function ende() {
    const p = stand.filter(Boolean).length, zwei = erste >= 0;
    const kopf = zwei ? `<div class="duell"><div><span>Du</span><b>${erste}</b></div><div><span>Gegenüber</span><b>${p}</b></div></div><h2 tabindex="-1">${p === erste ? 'Gleichstand.' : p > erste ? 'Da kennt sich jemand aus.' : 'Den Rest kannst du ja erklären.'}</h2>`
      : `<p class="gross zahl">${p}<small> von ${n}</small></p><h2 tabindex="-1">Und deine Eltern?</h2><p class="regel">Gib das Handy weiter. Gleiche Karten, ohne Vorsagen.</p>`;
    zeig(`<div class="karte">${kopf}${w.rest ? `<p class="hinweis">${w.rest}</p>` : ''}</div><div class="fuss">${zwei ? '<button class="knopf breit" data-a="liste">Alles auf einen Blick</button><button class="knopf breit still" data-a="neu">Neue Runde</button>' : '<button class="knopf breit" data-a="gib">Handy weitergeben</button><button class="knopf breit still" data-a="liste">Alles auf einen Blick</button>'}</div>`,
      { gib: () => { erste = p; los(); }, neu: () => { erste = -1; los(); }, liste: () => liste(ende) });
  }
  function liste(back: () => void) {
    const teil = (t: string, a: (Karte | Regelkarte)[]) => `<h3>${t}</h3>${a.map((k) => `<article>${bild(k.bild)}<div><p>${k.lage}</p>${vergleich(k)}<small>${k.warum}<br>${k.quelle.replace(/ /g, '\u00a0')}</small></div></article>`).join('')}`;
    zeig(`<div class="liste"><h2 tabindex="-1">Alles auf einen Blick</h2>${w.rest ? `<p class="hinweis">${w.rest}</p>` : ''}${teil('Das geht', K.filter((k) => k.geht))}${teil('Das geht nicht', K.filter((k) => !k.geht))}
      <p class="quelle">${w.quelle}</p></div><div class="fuss"><button class="knopf breit" data-a="back">Zurück</button></div>`, { back });
  }
  los();
}
