// Tipprunde zu den neuen Scooter-Regeln: erst tippen, dann auflösen. Danach kann das Handy weitergegeben werden.
import { tafel, zu as schliesse } from './tafel';
import { type Bild, type Karte, GEPRUEFT, KARTEN, QUELLE, worte } from './content/maerz';

const fig = (x: number, mit = false) => `<g transform="translate(${x} 0)"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
  <path stroke-width="5" d="M18 100h50l-9-52h-9"/><g stroke-width="10"><path d="M36 42v28l-4 26M37 70l8 26"/></g><path stroke-width="7" d="M37 44l16 9"/>${mit ? '<g stroke-width="10"><path d="M12 46v26l8 24"/></g><path stroke-width="7" d="M13 48l20 8"/>' : ''}</g>
  <g fill="currentColor"><circle cx="37" cy="22" r="10"/>${mit ? '<circle cx="12" cy="27" r="10"/>' : ''}<circle cx="16" cy="107" r="7"/><circle cx="70" cy="107" r="7"/></g></g>`;
/** Von vorn gesehen, damit nebeneinander auch so aussieht. */
const vorn = (x: number) => `<g transform="translate(${x} 0)" fill="none" stroke="currentColor" stroke-linecap="round"><circle cy="18" r="11" fill="currentColor" stroke="none"/><path stroke-width="22" d="M0 47v18"/><path stroke-width="8" d="M-15 42l-7 17M15 42l7 17"/><path stroke-width="5" d="M-27 61h54"/><path stroke-width="9" d="M-6 74v24M6 74v24"/><path stroke="#1e2124" stroke-width="11" d="M0 66v44"/><path stroke-width="5" d="M0 61v36"/><path stroke-width="8" d="M0 97v14"/></g>`;
const rad = (x: number, y: number, k: number, c = '#16181a') => `<g transform="translate(${x} ${y}) scale(${k})" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="24" r="10"/><circle cx="50" cy="24" r="10"/><path d="M12 24 22 8h20l8 16M22 8l9 16 11-16M12 24h19M18 4h8M42 8l-2-6h7"/></g>`;
const frei = (x: number, y: number) => `<g transform="translate(${x} ${y})"><rect width="84" height="46" rx="4" fill="#f2efe8"/><rect x="2.5" y="2.5" width="79" height="41" rx="2.5" fill="none" stroke="#16181a" stroke-width="1.6"/>${rad(8, 10, 0.62)}<text x="50" y="30" font-size="17" font-weight="700" fill="#16181a">frei</text></g>`;
const fuss = (cx: number, cy: number, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#0a58a6" stroke="#f2efe8" stroke-width="2.5"/><g transform="translate(${cx} ${cy}) scale(${r / 34})" stroke="#f2efe8" stroke-linecap="round" stroke-linejoin="round" fill="none"><circle cy="-19" r="3.5" fill="#f2efe8" stroke-width="3"/><path stroke-width="8" d="M0-8V6"/><path stroke-width="5.5" d="M0 6l-8 17M0 6l8 17M0-8l-10 11M0-8l10 11"/></g>`;
const BILD: Record<Bild, string> = {
  neben: vorn(62) + vorn(138), zuzweit: fig(64, true),
  einbahn: `<circle cx="100" cy="36" r="33" fill="#c1121c" stroke="#f2efe8" stroke-width="2.5"/><rect x="77" y="30" width="46" height="12" fill="#f2efe8"/>${frei(58, 73)}`,
  gehweg: fig(14) + fuss(148, 58, 34), gehwegfrei: fuss(100, 36, 33) + frei(58, 73),
  pfeil: `<rect x="40" y="4" width="42" height="112" rx="8" fill="#0c0d0f" stroke="#f2efe855" stroke-width="2"/><circle cx="61" cy="25" r="13" fill="#ff3b2f"/><circle cx="61" cy="60" r="13" fill="#2c2f33"/><circle cx="61" cy="95" r="13" fill="#2c2f33"/><rect x="92" y="4" width="62" height="62" rx="4" fill="#0c0d0f" stroke="#f2efe8" stroke-width="2"/><path d="M103 24h26m-9-11 12 11-12 11" fill="none" stroke="#25b45a" stroke-width="7"/>${rad(105, 42, 0.58, '#f2efe8')}`,
  dreizehn: fig(16) + '<text x="108" y="92" font-size="92" font-weight="700" fill="currentColor">13</text>',
  strasse: `<path d="M100 0h26v120h-26z" fill="#8c3a32"/><path d="M6 0h88v120H6z" fill="#34383c"/><path d="M50 6v20m0 22v20m0 22v20" stroke="#f2efe8" stroke-width="4"/><path d="M130 0h64v120h-64z" fill="#777a78"/><g transform="translate(72 60)"><circle cy="-19" r="4" fill="#ffc20e"/><circle cy="19" r="4" fill="#ffc20e"/><path d="M0-19v38M-8-14H8" stroke="#ffc20e" stroke-width="5" stroke-linecap="round"/><circle cy="3" r="7" fill="#f2efe8"/></g>`,
  handy: fig(16) + '<rect x="122" y="14" width="52" height="94" rx="9" fill="#0c0d0f" stroke="currentColor" stroke-width="4"/><rect x="130" y="30" width="36" height="14" rx="4" fill="#ffc20e"/><rect x="130" y="50" width="26" height="14" rx="4" fill="#f2efe855"/>',
  bier: fig(16) + '<path d="M140 8h14v24c0 9 10 12 10 25v48a6 6 0 0 1-6 6h-22a6 6 0 0 1-6-6V57c0-13 10-16 10-25z" fill="#6b4a1f" stroke="currentColor" stroke-width="3"/><rect x="131.5" y="64" width="31" height="26" fill="#f2efe8"/>',
};
const bild = (b: Bild) => `<svg class="bildchen" viewBox="0 0 200 120" aria-hidden="true">${BILD[b]}</svg>`;

/** Öffnet die Runde über dem Startbild. zu(): zurück zum Startbild. */
export function maerz(heute: string, zu: () => void) {
  const w = worte(heute), n = KARTEN.length;
  let stand: (boolean | null)[] = [], erste = -1, i = 0;
  const zeig = (html: string, taten: Record<string, () => void>) => { tafel({ kopf: `E-Scooter. ${w.wann}.`, html, taten, rechts: ['Schließen', () => { schliesse(); zu(); }] }).scrollTop = 0; };
  const strich = () => `<div class="strich" role="img" aria-label="Karte ${i + 1} von ${n}">${KARTEN.map((_, k) => `<i class="${stand[k] === true ? 'ja' : stand[k] === false ? 'nein' : k === i ? 'dran' : ''}"></i>`).join('')}</div>`;
  const vergleich = (k: Karte) => `<div class="vergleich"><div><span>${w.links}</span><b>${k.vorher}</b></div><div class="neu"><span>${w.rechts}</span><b>${k.nachher}</b></div></div>`;
  const los = () => { stand = KARTEN.map(() => null); i = 0; frage(); };

  function frage() {
    const k = KARTEN[i];
    zeig(`${strich()}<div class="karte">${bild(k.bild)}<h2 tabindex="-1">${k.lage}</h2></div><div class="fuss"><p class="wie">${w.frage}</p><div class="wahl"><button class="antwort" data-a="ja">Geht</button><button class="antwort" data-a="nein">Geht nicht</button></div></div>`,
      { ja: () => loese(true), nein: () => loese(false) });
  }
  function loese(tipp: boolean) {
    const k = KARTEN[i], ok = stand[i] = tipp === k.geht;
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
    const teil = (t: string, a: Karte[]) => `<h3>${t}</h3>${a.map((k) => `<article>${bild(k.bild)}<div><p>${k.lage}</p>${vergleich(k)}<small>${k.warum}<br>${k.quelle.replace(/ /g, '\u00a0')}</small></div></article>`).join('')}`;
    zeig(`<div class="liste"><h2 tabindex="-1">Alles auf einen Blick</h2>${w.rest ? `<p class="hinweis">${w.rest}</p>` : ''}${teil('Das geht', KARTEN.filter((k) => k.geht))}${teil('Das geht nicht', KARTEN.filter((k) => !k.geht))}
      <p class="quelle"><a href="${QUELLE}" target="_blank" rel="noopener">Bundesgesetzblatt 2026 I Nr. 32</a>, nachgelesen am ${GEPRUEFT}. Beträge sind Regelsätze. Ersetzt keine Rechtsberatung.</p></div><div class="fuss"><button class="knopf breit" data-a="back">Zurück</button></div>`, { back });
  }
  los();
}
