// Ein Blatt über dem Bild. ganz: verdeckt alles, dann ruht die Szene darunter. Sonst liegt es unten und das Bild läuft weiter.
export type Taten = Record<string, () => void>;
let offen: HTMLElement | null = null;
export const verdeckt = () => !!offen && offen.dataset.ganz === '1';
export function zu() { offen?.remove(); offen = null; }
/** kopf: Titelzeile, rechts: Beschriftung und Tat des Knopfs oben rechts. */
export function tafel(o: { kopf: string; html: string; taten?: Taten; rechts?: [string, () => void]; ganz?: boolean; klasse?: string }) {
  const alt = offen, box = document.createElement('section'), oben = alt?.dataset.kopf === o.kopf ? alt.scrollTop : 0;
  box.className = `tafel ${o.ganz === false ? 'unten' : ''} ${o.klasse ?? ''}`; box.dataset.ganz = o.ganz === false ? '0' : '1'; box.dataset.kopf = o.kopf; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', o.kopf.replace(/<[^>]*>/g, ''));
  box.innerHTML = `<header><span>${o.kopf}</span>${o.rechts ? `<button data-a="rechts">${o.rechts[0]}</button>` : ''}</header>${o.html}`;
  const taten: Taten = { ...o.taten, ...(o.rechts ? { rechts: o.rechts[1] } : {}) };
  box.addEventListener('click', (e) => { const k = (e.target as HTMLElement).closest<HTMLElement>('[data-a]')?.dataset.a; if (k && taten[k]) taten[k](); });
  document.getElementById('ui')!.append(box); alt?.remove(); offen = box; box.scrollTop = oben;
  const f = box.querySelector<HTMLElement>('h2'); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); }
  return box;
}
