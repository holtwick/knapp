// Impressum und Datenschutz. seo.ts macht daraus beim Build die Seite rechtliches.html.
// Kommt etwas dazu, das Daten überträgt oder auf dem Gerät ablegt, gehört es hier in den Text.
export const RECHTSSEITE = 'rechtliches.html';
export const LINKS = `<a href="./${RECHTSSEITE}#impressum">Impressum</a> <a href="./${RECHTSSEITE}#datenschutz">Datenschutz</a>`;
const STAND = '28. Dezember 2026';

export const RECHTSTEXT = `<h1 id="impressum">Impressum</h1>
<p>Dirk Holtwick<br>Veilchenweg 58<br>45478 Mülheim an der Ruhr<br>Deutschland</p>
<p>E-Mail: <a href="mailto:support@holtwick.de">support@holtwick.de</a><br>Telefon und Fax: +49 208 30980801</p>
<p>Umsatzsteuer-Identifikationsnummer: DE203564597</p>
<p>Verantwortlich nach § 18 Abs. 2 MStV: Dirk Holtwick, Anschrift wie oben</p>
<p>Knapp ersetzt keine Fahrschule und keine Rechtsberatung.</p>
<section>
<h1 id="datenschutz">Datenschutz</h1>
<p>Knapp läuft ohne Konto und ohne Werbung. Nach Name, E-Mail-Adresse oder Standort fragt das Spiel nicht. Verantwortlich für die Datenverarbeitung ist Dirk Holtwick, Anschrift und E-Mail stehen im Impressum.</p>
<h2>Spielstand</h2>
<p>Spielstand, Aussehen der Figur, Ton und Bildschärfe speichert der Browser im lokalen Speicher auf dem Gerät. Diese Angaben werden nicht übertragen. Sie sind nötig, damit das Spiel beim nächsten Start weitergeht (§ 25 Abs. 2 Nr. 2 TDDDG). Damit das Spiel ohne Netz läuft, legt der Browser auch die Spieldateien auf dem Gerät ab. Wer die Websitedaten im Browser löscht, entfernt beides.</p>
<h2>Aufruf der Seite</h2>
<p>Die Seite liegt bei cyon in der Schweiz. Für die Schweiz hat die EU-Kommission ein angemessenes Datenschutzniveau festgestellt. Beim Aufruf speichert der Server IP-Adresse, Uhrzeit, aufgerufene Datei, die zuvor besuchte Seite sowie Browser und Betriebssystem in Logdateien. Das dient dem Betrieb und der Sicherheit der Seite (Art. 6 Abs. 1 Buchst. f DSGVO). Die Logdateien werden nicht mit anderen Daten zusammengeführt und gelöscht, sobald sie dafür nicht mehr nötig sind.</p>
<h2>Besucherzählung</h2>
<p>Besuche zählt die Software Plausible auf einem eigenen Server in Deutschland (data.holtwick.de). Erfasst werden die aufgerufene Seite, die zuvor besuchte Seite, Browser, Betriebssystem, Art des Geräts und das Land. Plausible setzt keine Cookies. Die IP-Adresse wird nur kurz verarbeitet und nicht gespeichert. Aus ihr entsteht eine Kennung, die sich täglich ändert, ein Wiedererkennen über mehrere Tage ist damit nicht möglich. Grundlage ist das berechtigte Interesse, zu wissen, wie oft das Spiel genutzt wird (Art. 6 Abs. 1 Buchst. f DSGVO).</p>
<h2>E-Mails</h2>
<p>Wer eine E-Mail schreibt, übermittelt Adresse und Inhalt. Beides wird nur verwendet, um die Anfrage zu beantworten (Art. 6 Abs. 1 Buchst. f DSGVO), und danach gelöscht, wenn keine gesetzliche Aufbewahrungsfrist gilt.</p>
<h2>Rechte</h2>
<p>Jede Person kann Auskunft über ihre Daten verlangen, sie berichtigen oder löschen lassen, die Verarbeitung einschränken lassen und die Daten in einem gängigen Format erhalten. Der Verarbeitung auf Grundlage eines berechtigten Interesses kann sie aus Gründen, die sich aus ihrer besonderen Situation ergeben, widersprechen. Für all das reicht eine E-Mail, auch von Eltern für ihre Kinder.</p>
<p>Beschwerden nimmt jede Datenschutzaufsicht entgegen. Zuständig ist die <a href="https://www.ldi.nrw.de/">Landesbeauftragte für Datenschutz und Informationsfreiheit Nordrhein-Westfalen</a>.</p>
<p>Stand: ${STAND}</p>
</section>
<p><a href="./">Zurück zu Knapp</a></p>`;
