// Der Speicher des Browsers. Ist er gesperrt oder voll, läuft das Spiel trotzdem, nur ohne Gedächtnis.
export function hole(k: string): string | null { try { return localStorage.getItem(k); } catch { return null; } }
export function lege(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* dann eben nicht */ } }
