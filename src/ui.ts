import { type Result, sek } from './wertung';
import { LINKS } from '../recht';

const el = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const root = document.getElementById('ui')!;
const SPULE = '<svg viewBox="0 0 20 20"><path d="M5 5.5A7 7 0 1 1 3 10M5 1.5v4.2h4.2" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>';

const LAUT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/>';
const icon = (on: boolean) => LAUT + (on ? '<path d="M15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>' : '<path d="m16 9.5 5 5m0-5-5 5"/></svg>');

interface Keys { brake: (v: boolean) => void; look: (v: boolean) => void }

export class UI {
  private kopf = el('<div class="kopf"><span></span><div class="lauf" hidden></div><button class="raus" hidden>Beenden</button><button class="ton"></button></div>');
  private body = el('<div class="flaeche"></div>');
  private ruf = el('<p class="ruf" hidden></p>');
  private live = el('<div aria-live="polite" class="leise"></div>');

  day(when: string) { this.kopf.querySelector('span')!.textContent = when; }

  constructor(when: string, onSound: () => boolean, on: boolean, private keys: boolean) {
    this.kopf.querySelector('span')!.textContent = when;
    const b = this.kopf.querySelector<HTMLElement>('.ton')!;
    const show = this.zeigTon = (v: boolean) => { b.innerHTML = icon(v); b.setAttribute('aria-label', v ? 'Ton aus' : 'Ton an'); };
    show(on); b.addEventListener('click', () => show(onSound()));
    root.append(this.kopf, this.ruf, this.body, this.live);
  }

  /** Kopfzeile unterwegs: wie viele Strecken, wie viele Rückspuler. Zweimal tippen beendet, einmal ist zu leicht passiert. */
  lauf(o: { i: number; n: number; spulen?: number } | null, raus?: () => void) {
    const l = this.kopf.querySelector<HTMLElement>('.lauf')!, r = this.kopf.querySelector<HTMLButtonElement>('.raus')!; l.hidden = !o; r.hidden = !raus; r.textContent = 'Beenden';
    if (o) { l.innerHTML = `<span class="etappen">${Array.from({ length: o.n }, (_, k) => `<i class="${k < o.i ? 'ja' : k === o.i ? 'dran' : ''}"></i>`).join('')}</span>${o.spulen === undefined ? '' : `<span class="spulen">${[0, 1, 2].map((k) => `<i class="${k < o.spulen! ? '' : 'weg'}">${SPULE}</i>`).join('')}</span>`}`; l.setAttribute('role', 'img'); l.setAttribute('aria-label', `Strecke ${o.i + 1} von ${o.n}${o.spulen === undefined ? '' : `, noch ${o.spulen}-mal zurückspulen`}`); }
    let frage = 0; r.onclick = () => { if (Date.now() - frage < 3000) raus?.(); else { frage = Date.now(); r.textContent = 'Wirklich?'; setTimeout(() => { if (Date.now() - frage >= 2900) r.textContent = 'Beenden'; }, 3000); } };
  }
  /** Kurzer Zuruf oben, während es schon weitergeht. */
  zuruf(text: string, art = '') { const r = this.ruf; r.hidden = !text; r.className = `ruf ${art}`; r.innerHTML = text; if (!text) return; void r.offsetWidth; r.classList.add('zeig'); this.live.textContent = text.replace(/<[^>]*>/g, ' '); }
  leer() { this.set(''); }
  ton(an: boolean) { this.zeigTon(an); }
  private zeigTon: (v: boolean) => void;

  private set(html: string, say = ''): HTMLElement { this.body.innerHTML = html; this.live.textContent = say; return this.body; }
  private on(sel: string, fn: () => void) { this.body.querySelector(sel)?.addEventListener('click', fn); }
  private focus(sel: string) { this.body.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true }); }

  /** Eigene Beschriftung der beiden Tasten, wenn die Szene eine hat. */
  tasten: { links?: string; rechts?: string } = {};
  /** Gehst du zu Fuß? Danach richtet sich die Beschriftung der Tasten. */
  foot = false;

  title(go: () => void, neues: { gross: string; text: string; klein: string }, scooter: () => void) {
    this.set(`<div class="mitte oben"><h1 class="titel">Knapp.</h1><p class="start">Kommt gut an.</p></div>
      <div class="unten"><button class="knopf breit">Losfahren</button><button class="neues">${neues.gross ? `<b>${neues.gross}</b>` : ''}<span>${neues.text}<small>${neues.klein}</small></span></button><p class="recht">${LINKS}</p></div>`);
    this.on('.neues', scooter); this.on('.knopf', go); this.focus('.knopf');
  }
  /** Das Rad rollt von selbst. Umschauen und Bremsen sind ruhige Tasten, auffällig ist nur das Gespräch. */
  ride(k: Keys, again: boolean) {
    const hint = (t: string) => (this.keys ? `<kbd>${t}</kbd>` : '');
    this.set(`<div class="rede" hidden></div><p class="meldung" hidden></p><p class="ohr" hidden></p><div class="mitte"></div><div class="antworten"></div><div class="tasten"><button class="taste" data-k="look"><span>${this.tasten.links ?? 'Umschauen'}</span>${hint('Shift')}</button><button class="taste${again ? ' hell' : ''}" data-k="brake">${this.tasten.rechts ?? (this.foot ? 'Warten' : 'Bremsen')}${hint('Leertaste')}</button></div>`);
    for (const n of ['look', 'brake'] as const) {
      const b = this.body.querySelector<HTMLElement>(`[data-k=${n}]`)!, set = (v: boolean) => { b.classList.toggle('an', v); k[n](v); };
      b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); set(true); });
      for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => set(false));
    }
  }
  /** Die linke Taste kann unterwegs ihre Aufgabe wechseln. */
  links(text: string) { const t = this.body.querySelector('[data-k=look] span'); if (t && t.textContent !== text) t.textContent = text; }
  /** Mika sagt etwas. Mit Antworten bleibt es stehen, bis du tippst oder die Zeit um ist. */
  say(text: string, answers: string[] = [], pick: (i: number) => void = () => {}, wer = 'Mika', nachricht = false) {
    const r = this.body.querySelector<HTMLElement>('.rede'), a = this.body.querySelector<HTMLElement>('.antworten'); if (!r || !a) return;
    const m = this.body.querySelector<HTMLElement>('.meldung')!; m.hidden = !(nachricht && text); m.innerHTML = nachricht ? `<b>${wer}</b>${text}` : '';
    r.hidden = !text || nachricht; r.textContent = text; r.classList.remove('auf'); void r.offsetWidth; r.classList.add('auf');
    a.innerHTML = answers.map((t, i) => `<button class="antwort auf">${t}${this.keys ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('');
    a.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => pick(i)));
    if (text) this.live.textContent = `${wer}: ${text}`;
  }
  /** Was man hört, auch für alle ohne Ton. */
  ohr(text: string) { const o = this.body.querySelector<HTMLElement>('.ohr'); if (!o || (o.textContent === text && o.hidden === !text)) return; o.hidden = !text; o.textContent = text; if (text) this.live.textContent = text; }
  private telefon: HTMLElement | null = null;
  /** Das Handy füllt das Bild. Von der Straße bleibt fast nichts. */
  handy(html: string) {
    if (!html) { this.telefon?.remove(); this.telefon = null; return; }
    if (!this.telefon) { this.telefon = el('<div class="handy"><div></div></div>'); root.prepend(this.telefon); }
    const d = this.telefon.firstElementChild!; if (d.innerHTML !== html) d.innerHTML = html;
  }
  /** Über Mikas Kopf. Ist Mika nicht im Bild, hängt die Blase am Rand auf dieser Seite: Eine Frage ohne Text versteht niemand. */
  place(x: number, y: number, side: number) {
    const r = this.body.querySelector<HTMLElement>('.rede'); if (!r || r.hidden) return;
    const w = r.offsetWidth / 2 + (side ? 18 : 12), W = window.innerWidth;
    r.classList.toggle('links', side < 0); r.classList.toggle('rechts', side > 0);
    r.style.left = `${side ? (side < 0 ? w : W - w) : Math.min(W - w, Math.max(w, x))}px`; r.style.top = `${Math.max(70 + r.offsetHeight, side ? window.innerHeight * 0.36 : y - 14)}px`;
  }
  /** „Ampel aus“: Über jedem Fahrzeug liegt eine unsichtbare Taste. Getippt wird, was am nächsten ist. */
  kreuzung(namen: string[], text: string, tipp: (i: number) => void) {
    this.set(`<div class="wahlfeld">${namen.map((n, i) => `<button data-i="${i}" aria-label="${n}"></button>`).join('')}</div><div class="mitte"></div><div class="unten"><p class="satz auf">${text}</p></div>`, text);
    const f = this.body.querySelector<HTMLElement>('.wahlfeld')!;
    f.addEventListener('click', (e) => {
      const b = [...f.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')]; if (e.detail === 0) { const i = (e.target as HTMLElement).dataset.i; if (i) tipp(Number(i)); return; }
      const nah = b.map((q) => ({ q, d: Math.hypot(Number(q.dataset.x) - e.clientX, Number(q.dataset.y) - e.clientY) })).sort((a, c) => a.d - c.d)[0]; if (nah && nah.d < 58) tipp(Number(nah.q.dataset.i));
    });
  }
  fahrzeuge(p: { x: number; y: number }[], wartet: boolean[]) { this.body.querySelectorAll<HTMLButtonElement>('.wahlfeld button').forEach((b, i) => { b.disabled = !wartet[i]; b.dataset.x = String(p[i].x); b.dataset.y = String(p[i].y); b.style.transform = `translate(${p[i].x}px,${p[i].y}px)`; }); }
  kreuzStopp(text: string, knopf: string, go: () => void) { const u = this.body.querySelector('.unten')!; u.innerHTML = `<p class="satz auf">Knapp.</p><p class="klein auf">${text}</p><button class="knopf breit auf">${knopf}</button>`; this.live.textContent = text; this.on('.unten .knopf', go); this.focus('.unten .knopf'); }
  pressed(n: 'look' | 'brake', v: boolean) { this.body.querySelector(`[data-k=${n}]`)?.classList.toggle('an', v); }

  freeze(n: number, text: string) {
    this.set(`<div class="mitte oben"><p class="gross">${sek(n)} s</p></div><div class="unten"><p class="satz auf">${text}</p></div>`, `Stopp. ${sek(n)} Sekunden vor dem Aufprall.`);
  }
  caption(text: string) { this.set(`<div class="mitte"></div><div class="unten"><p class="satz auf">${text}</p></div>`, text.replace(/<br>/g, ' ')); }
  verdict(satz: string, recht: string, next: () => void, knopf = 'Zeit zurückdrehen') {
    this.set(`<div class="mitte"></div><div class="unten"><p class="satz auf">${satz}</p><p class="klein auf">${recht}</p><button class="knopf auf breit">${knopf}</button></div>`, satz.replace(/<br>/g, ' '));
    this.on('.knopf', next); this.focus('.knopf');
  }
  rewind(go: () => void) {
    this.set(`<div class="mitte oben"><p class="zeit">0,0 s</p><p class="klein">Zieh die Zeit hin und her.</p></div>
      <div class="unten"><div class="band"><i></i><i></i><em></em></div><button class="knopf breit">Ab hier weiter</button></div>`);
    this.on('.knopf', go); this.focus('.knopf');
  }
  time(back: number, max: number) {
    const z = this.body.querySelector('.zeit'); if (!z) return;
    z.textContent = `${back > 0.04 ? '−' : ''}${sek(back)} s`;
    const p = `${100 - (back / max) * 100}%`;
    this.body.querySelector<HTMLElement>('.band i + i')!.style.right = `${(back / max) * 100}%`;
    this.body.querySelector<HTMLElement>('.band em')!.style.left = p;
  }
  /** Welchen Teil der Höhe das Ergebnisblatt verdeckt (nur, wenn es über die ganze Breite geht). */
  covered() { const q = this.body.querySelector<HTMLElement>('.blatt'); return q && q.offsetWidth > window.innerWidth * 0.8 ? q.offsetHeight / window.innerHeight : 0; }

  result(o: Result, go: { weiter: () => void; nochmal: () => void; her: () => void }, zurueck = 'Weiter') {
    const b = (k: string, t: string, hell = false) => `<button class="knopf${hell ? '' : ' still'}" data-a="${k}">${t}</button>`;
    this.set(`<div class="mitte"></div><section class="blatt auf">
      ${o.werte.length ? `<div class="werte">${o.werte.map(([a, v]) => `<div><span>${a}</span><b>${v}</b></div>`).join('')}</div>` : ''}
      <div><p class="satz">${o.urteil}</p><p class="wie">${o.wie}</p></div>
      ${o.rule ? `<p class="regel">${o.rule.satz}</p><div class="warum" hidden>${o.rule.warum.map((w) => `<p>${w}</p>`).join('')}<p>${o.zahl}</p>
        <p><a href="${o.rule.link}" target="_blank" rel="noopener">${o.rule.quelle}</a>. Ersetzt keine Fahrschule.</p></div>` : ''}
      <div class="zeile">${o.nochmal ? b('nochmal', 'Nochmal', true) + b('weiter', zurueck) : b('weiter', zurueck, true) + b('nochmal', 'Nochmal')}${o.her ? b('her', o.knopf ?? (o.er ? 'Was er sieht' : 'Was sie sieht')) : ''}${o.rule ? b('why', 'Warum?') : ''}</div></section>`, o.urteil);
    this.on('[data-a=weiter]', go.weiter); this.on('[data-a=nochmal]', go.nochmal); this.on('[data-a=her]', go.her); this.focus('.knopf');
    this.body.querySelector('[data-a=why]')?.setAttribute('aria-expanded', 'false');
    this.on('[data-a=why]', () => { const w = this.body.querySelector<HTMLElement>('.warum')!, k = this.body.querySelector('[data-a=why]')!; w.hidden = !w.hidden; k.setAttribute('aria-expanded', String(!w.hidden)); });
  }
}
