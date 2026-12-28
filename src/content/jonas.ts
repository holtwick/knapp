// Der Gruppenchat und der Tag, an dem Jonas nicht ankommt. Keine Wertung, keine Regel.
export interface Post { von?: string; text: string; um?: string }
/** Vor der Fahrt. Jede Gruppe höchstens fünf Nachrichten. */
export const DAVOR: Post[][] = [
  [{ um: '13:05', von: 'Samira', text: 'Wo bleibt ihr?' }, { von: 'Mika', text: 'Stehen schon am Tor.' }, { von: 'Jonas', text: 'bin gleich d' }],
  [{ um: '13:09', von: 'Samira', text: 'Was ist gleich d?' }, { von: 'Mika', text: 'Dicker Daumen.' }],
  [{ um: '13:24', von: 'Mika', text: 'Jonas?' }, { von: 'Samira', text: 'Geht nicht ran.' }, { um: '13:31', von: 'Mika', text: 'Seine Mutter hat gerade angerufen.' }],
];
export const TIPPT = 'bin gleich d';
export const DANACH: Post[] = [
  { um: '19:48', von: 'Jonas', text: 'handgelenk. samstag ohne mich' }, { von: 'Mika', text: 'Wir kommen zu dir.' }, { von: 'Samira', text: 'Mit Eis.' },
  { um: '20:15', von: 'Jonas', text: 'die fahrerin hat geschrieben. sie fährt da jeden tag' }, { von: 'Jonas', text: 'sie sagt, sie schaut jetzt zweimal' },
];
export const verlauf = (p: Post[]) => p.map((m) => `${m.um ? `<time>${m.um}</time>` : ''}<p${m.von ? '' : ' class="ich"'}>${m.von ? `<b>${m.von}</b>` : ''}${m.text}</p>`).join('');
