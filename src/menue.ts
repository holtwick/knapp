// Stadtplan, Galerie, Farben, Ankunft und Duell: alles, was zwischen den Strecken liegt.
import { type Kind } from './sim/scene';
import { type Fahrt, ALLE } from './content/fahrten';
import { type Weg, type WegId, SPULEN, SZENEN, WEGE, ZIELE, reihe, uhr } from './content/wege';
import { AB, FARBEN, HAARE, HAARFARBEN, HAUT, TEILE } from './content/farben';
import { neu, tageBis } from './content/maerz';
import { type Spiel, type Stand, anzahl, fehlt, wegFrei } from './stand';
import { type Result } from './wertung';
import { tafel } from './tafel';
import { LINKS } from '../recht';

const HAKEN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4.2 4.2L16 6" fill="none" stroke="currentColor" stroke-width="3"/></svg>';
const SCHLOSS = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 9h12v9H4z" fill="currentColor"/><path d="M6.5 9V6.5a3.5 3.5 0 0 1 7 0V9" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
export const ziele = (z: boolean[], id?: WegId) => `<ul class="ziele">${ZIELE.map((t, i) => `<li class="${z[i] ? 'ja' : ''}"><i>${z[i] ? HAKEN : ''}</i>${id === 'finale' && i === 1 ? 'Ohne Stopp' : t}</li>`).join('')}</ul>`;

/** Gezeichneter Ausschnitt der Stadt. Maße in Einheiten der Zeichnung (390 × 330). */
const ORT: Record<WegId | 'daheim', [number, number]> = { daheim: [66, 268], schule: [148, 74], training: [322, 214], kino: [300, 62], finale: [148, 160] };
const LINIE: Record<WegId, string> = { schule: 'M66 268H148V74', training: 'M66 268H236V214H322', kino: 'M66 268V160H236V62H300', finale: 'M66 268V214H236V160H148V74' };
const plan = (s: Stand, wahl: WegId) => {
  const xs = [-24, 66, 148, 236, 322, 414], ys = [-30, 62, 160, 214, 268, 360], block: string[] = [];
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) {
    const x = xs[i] + 7, y = ys[k] + 7, w = xs[i + 1] - xs[i] - 14, h = ys[k + 1] - ys[k] - 14;
    if (i === 4 && k === 2) continue;
    if (i === 1 && k === 1) { block.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#2f4a3a"/>`, ...[[14, 16], [34, 30], [54, 18], [22, 56], [48, 62], [60, 44], [14, 74]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="6.5" fill="#3f6249"/>`)); continue; }
    // Häuser am Rand, Höfe in der Mitte
    block.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${['#33393e', '#363c41', '#31373b'][(i * 2 + k) % 3]}"/>`, `<rect x="${x + 15}" y="${y + 13}" width="${Math.max(0, w - 30)}" height="${Math.max(0, h - 26)}" fill="#262b2f"/>`);
  }
  const w = WEGE.map((q) => { const frei = wegFrei(s, q.id), an = q.id === wahl; return { q, frei, an, z: an ? 2 : s.ziele[q.id][0] ? 1 : 0 }; }).sort((a, b) => a.z - b.z);
  return `<svg viewBox="0 0 390 330" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="390" height="330" fill="#4a5157"/>${block.join('')}
    <path d="M329 160h61v54h-61z" fill="#2f4a3a"/><rect x="336" y="169" width="46" height="36" rx="18" fill="none" stroke="#b9613f" stroke-width="5"/><path d="M-10 316C70 300 120 334 210 318s120-20 190-6v30H-10z" fill="#24485c"/><path d="M59 300h14v34H59zM229 300h14v34h-14z" fill="#4a5157"/>
    <g fill="none" stroke-linejoin="round" stroke-linecap="round">${w.map(({ q, frei, an }) => `<path d="${LINIE[q.id]}" stroke="${an ? '#ffc20e' : '#f2efe8'}" stroke-width="${an ? 6 : 3}" ${!frei ? 'stroke-dasharray="1 9" opacity=".5"' : an ? '' : 'opacity=".5"'}/>`).join('')}</g>
    <circle class="punkt" r="7" fill="#1e2124" stroke="#ffc20e" stroke-width="4"><animateMotion dur="5s" repeatCount="indefinite" path="${LINIE[wahl]}" keyPoints="0;1;1" keyTimes="0;.85;1" calcMode="linear"/></circle>
    <circle cx="${ORT.daheim[0]}" cy="${ORT.daheim[1]}" r="8" fill="#f2efe8"/><circle cx="${ORT.daheim[0]}" cy="${ORT.daheim[1]}" r="3.5" fill="#1e2124"/></svg>`;
};

export interface Tun { chat: () => void; weg: (w: Weg) => void; spiel: (s: Spiel) => void; scooter: () => void; ton: () => boolean }
let wahl: WegId | null = null;
export function stadtplan(s: Stand, heute: string, tonAn: boolean, tun: Tun, naechster?: WegId) {
  if (naechster) wahl = naechster;
  wahl ??= [...WEGE].reverse().find((w) => wegFrei(s, w.id))!.id;
  const w = WEGE.find((q) => q.id === wahl)!, frei = wegFrei(s, w.id), n = anzahl(s), vor = w.braucht && WEGE.find((q) => q.id === w.braucht)!, tage = tageBis(heute);
  const nochmal = (id?: WegId, ton = tonAn) => stadtplan(s, heute, ton, tun, id);
  const kachel = (k: Spiel, name: string, text: string) => { const f = fehlt(s, k); return `<button class="kachel" data-a="${k}" ${f ? 'disabled' : ''}><b>${f ? SCHLOSS : ''}${name}</b><small>${f ? `Noch ${f} ${f === 1 ? 'Ziel' : 'Ziele'}` : text}</small></button>`; };
  tafel({
    kopf: `Knapp.<small>${n} von ${WEGE.length * 3} Zielen</small>`, klasse: 'plan', rechts: [tonAn ? 'Ton aus' : 'Ton an', () => nochmal(undefined, tun.ton())],
    html: `<div class="karte-stadt">${plan(s, w.id)}<span class="ort start" style="left:${(ORT.daheim[0] / 390) * 100}%;top:${(ORT.daheim[1] / 330) * 100}%">Zu Hause</span>${WEGE.map((q) => { const f = wegFrei(s, q.id); return `<button class="ort ${q.id === wahl ? 'an' : ''} ${f ? '' : 'zu'}" data-a="w-${q.id}" aria-pressed="${q.id === wahl}" style="left:${(ORT[q.id][0] / 390) * 100}%;top:${(ORT[q.id][1] / 330) * 100}%">${f ? '' : SCHLOSS}${q.id === 'finale' ? 'Alles' : q.ziel}<i>${s.ziele[q.id].map((z) => `<em class="${z ? 'ja' : ''}"></em>`).join('')}</i></button>`; }).join('')}</div>
      <div class="weg"><div><h2>${w.name}</h2><p class="wie">${uhr(w)}, ${w.strecken} Strecken, ${w.id === 'finale' ? 'ohne Zurückspulen' : `${SPULEN}-mal zurückspulen`}</p></div>${ziele(s.ziele[w.id], w.id)}
      ${frei ? '<button class="knopf breit" data-a="los">Losfahren</button>' : `<p class="hinweis">Erst ankommen: ${vor!.name}.</p>`}</div>
      <div class="kacheln">${kachel('galerie', 'Galerie', 'Stellen wiederholen')}${kachel('duell', 'Duell', 'Gegeneinander')}${kachel('crash', 'Crashtest', 'Der Dummy hält hin')}${kachel('seite', 'Seitenwechsel', s.seite ? `Bestwert ${s.seite}` : 'Du am Steuer')}${kachel('kreuzung', 'Ampel aus', s.kreuzung ? `Bestwert ${s.kreuzung}` : 'Wer fährt zuerst?')}${kachel('farben', 'Farben', 'Rad, Helm, Jacke')}${s.erlebt.includes('handy') ? `<button class="kachel" data-a="chat"><b>Gruppenchat</b><small>${s.erlebt.includes('jonas') ? 'Was Jonas schreibt' : 'Neue Nachrichten'}</small></button>` : ''}<button class="kachel" data-a="scooter"><b>Geht das?</b><small>${neu(heute) ? 'Scooter, Rad, Schilder' : `Scooter: neu in ${tage} ${tage === 1 ? 'Tag' : 'Tagen'}`}</small></button></div><p class="recht">${LINKS}</p>`,
    taten: { los: () => tun.weg(w), scooter: tun.scooter, chat: tun.chat, ...Object.fromEntries(WEGE.map((q) => [`w-${q.id}`, () => nochmal(q.id)])), ...Object.fromEntries((['galerie', 'duell', 'crash', 'seite', 'kreuzung', 'farben'] as Spiel[]).map((k) => [k, () => { if (!fehlt(s, k)) tun.spiel(k); }])) },
  });
}

export function galerie(s: Stand, bilder: Partial<Record<Kind, string>>, go: { spiel: (k: Kind) => void; zu: () => void }) {
  const da = ALLE.filter((k) => s.erlebt.includes(k)).length, folge = reihe(ALLE);
  tafel({
    kopf: 'Galerie', rechts: ['Stadtplan', go.zu],
    html: `<div class="liste"><div><h2>${da} von ${ALLE.length} Stellen erlebt</h2><p class="wie">Hier kannst du so oft zurückspulen, wie du willst.</p></div><div class="bilder">${folge.map((k) => s.erlebt.includes(k)
      ? `<button data-a="${k}"><img src="${bilder[k] ?? ''}" alt="" width="330" height="220"><b>${SZENEN[k].name}</b></button>` : '<div class="leer"><span>Noch nicht erlebt</span></div>').join('')}</div></div>`,
    taten: Object.fromEntries(s.erlebt.map((k) => [k, () => go.spiel(k)])),
  });
}

export function farben(s: Stand, go: { waehl: () => void; zu: () => void }) {
  const n = anzahl(s), eigene = (titel: string, k: 'haut' | 'haarfarbe', f: [string, number][]) => `<div class="farbreihe"><span>${titel}</span><div>${f.map(([name, c], i) => `<button class="farbe ${s[k] === i ? 'an' : ''}" data-a="${k}-${i}" aria-pressed="${s[k] === i}" aria-label="${name}" style="--f:#${c.toString(16).padStart(6, '0')}"></button>`).join('')}</div></div>`;
  tafel({
    kopf: 'Farben', ganz: false, rechts: ['Fertig', go.zu],
    html: `<div class="farbreihe"><span>Haare</span><div class="haare">${HAARE.map((t, i) => `<button class="schalter ${s.haar === i ? 'an' : ''}" data-a="haar-${i}" aria-pressed="${s.haar === i}">${t}</button>`).join('')}</div></div>${eigene('Haut', 'haut', HAUT)}${eigene('Haarfarbe', 'haarfarbe', HAARFARBEN)}` + TEILE.map((t) => `<div class="farbreihe"><span>${FARBEN[t].name}</span><div>${FARBEN[t].farben.map(([name, c], i) => { const f = AB[i] - n; return `<button class="farbe ${s.wahl[t] === i ? 'an' : ''}" data-a="${t}-${i}" ${f > 0 ? 'disabled' : ''} aria-pressed="${s.wahl[t] === i}" aria-label="${name}${f > 0 ? `, noch ${f} Ziele` : ''}" style="--f:#${c.toString(16).padStart(6, '0')}">${f > 0 ? `<b>${AB[i]}</b>` : ''}</button>`; }).join('')}</div></div>`).join('') + `<p class="wie">Die Zahl sagt, ab wie vielen Zielen es die Farbe gibt. Du hast ${n}.</p>`,
    taten: Object.fromEntries([...HAARE.map((_, i) => [`haar-${i}`, () => { s.haar = i; go.waehl(); farben(s, go); }] as const), ...HAUT.map((_, i) => [`haut-${i}`, () => { s.haut = i; go.waehl(); farben(s, go); }] as const), ...HAARFARBEN.map((_, i) => [`haarfarbe-${i}`, () => { s.haarfarbe = i; go.waehl(); farben(s, go); }] as const), ...TEILE.flatMap((t) => AB.map((_, i) => [`${t}-${i}`, () => { s.wahl[t] = i; go.waehl(); farben(s, go); }] as const))]),
  });
}

export interface Blatt { fahrt: Fahrt; result: Result; stopps: number }
/** Ende eines Weges, angekommen oder nicht. */
export function ankunft(w: Weg, blaetter: Blatt[], geschafft: boolean[], neues: string[], go: { plan: () => void; nochmal: () => void }, schluss?: { name: string; regel: string }) {
  const da = geschafft[0], ernst = blaetter.filter((b) => b.result.note !== 'ruhig');
  tafel({
    kopf: `${w.name}<small>${w.id === 'finale' && da ? 'Mo 7:58' : uhr(w, blaetter.length)}</small>`,
    html: `<div class="liste"><div><h2 class="riesig">${!da ? 'Bis hierher.' : w.id === 'finale' ? '7:58. Zu früh.' : 'Angekommen.'}</h2>${da ? '' : `<p class="regel">Alle ${SPULEN} Rückspuler sind weg. ${blaetter.length} von ${w.strecken} Strecken geschafft.</p>`}</div>${schluss ? `<div><h3>${schluss.name}</h3><p class="regel">${schluss.regel}</p></div>` : ''}
      ${da ? ziele(geschafft, w.id) : ''}${neues.length ? `<div class="neu-da">${neues.map((n) => `<p><span>Neu</span>${n}</p>`).join('')}</div>` : ''}
      ${ernst.length ? `<h3>Unterwegs</h3>${ernst.map((b) => `<details><summary><b>${SZENEN[b.fahrt.kind].name}</b><span class="note ${b.result.note}">${b.stopps ? `${b.stopps}× ${w.id === 'finale' ? 'gestoppt' : 'zurück'}, ` : ''}${b.result.urteil}</span></summary><p>${b.result.wie}</p>${b.result.werte[1] ? `<p>${b.result.werte[1][0]}: ${b.result.werte[1][1]}</p>` : ''}<p><b>${b.result.rule!.satz}</b></p>${b.result.rule!.warum.map((t) => `<p>${t}</p>`).join('')}<p><a href="${b.result.rule!.link}" target="_blank" rel="noopener">${b.result.rule!.quelle}</a></p></details>`).join('')}` : ''}</div>
      <div class="fuss"><button class="knopf breit" data-a="${da ? 'plan' : 'nochmal'}">${da ? 'Zum Stadtplan' : 'Nochmal'}</button><button class="knopf breit still" data-a="${da ? 'nochmal' : 'plan'}">${da ? 'Nochmal' : 'Zum Stadtplan'}</button></div>`,
    taten: go as unknown as Record<string, () => void>,
  });
}

export function uebergabe(erste: boolean, punkte: number, go: { los: () => void; zu: () => void }) {
  tafel({
    kopf: 'Duell', rechts: ['Beenden', go.zu],
    html: `<div class="karte">${erste ? '<h2>Drei Stellen, eine Chance.</h2><p class="regel">Beide bekommen dieselben Gefahren, jeweils gemischt. Zurückspulen gibt es nicht.</p><p class="regel">Sauber 3 Punkte, zu knapp 2, Glück gehabt 1, Stopp 0.</p>' : `<p class="gross zahl">${punkte}<small> von 9</small></p><h2>Gib das Handy weiter.</h2><p class="regel">Jetzt ist dein Gegenüber dran.</p>`}</div><div class="fuss"><button class="knopf breit" data-a="los">Los</button></div>`,
    taten: { los: go.los },
  });
}
export function duellEnde(a: number, b: number, go: { nochmal: () => void; zu: () => void }) {
  tafel({
    kopf: 'Duell', html: `<div class="karte"><div class="duell"><div><span>Zuerst dran</span><b>${a}</b></div><div><span>Danach dran</span><b>${b}</b></div></div><h2>${a === b ? 'Gleichstand.' : a > b ? 'Gewonnen hat, wer angefangen hat.' : 'Gewonnen hat, wer danach dran war.'}</h2></div><div class="fuss"><button class="knopf breit" data-a="nochmal">Revanche</button><button class="knopf breit still" data-a="zu">Zum Stadtplan</button></div>`,
    taten: go as unknown as Record<string, () => void>,
  });
}
