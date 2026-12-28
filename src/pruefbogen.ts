// Nur zum Entwickeln: Zeigt von mehreren Szenen je sechs Augenblicke auf einem Blatt. Kommt nicht in die fertige Seite.
export function pruefbogen(knapp: any, kinds: string[], antwort = 0) {
  knapp.stop(); const cv = document.getElementById('bild') as HTMLCanvasElement, B = 180, H = 350, sh = document.createElement('canvas'), info: string[] = []; sh.width = B * 6; sh.height = H * kinds.length; const g = sh.getContext('2d')!;
  document.getElementById('sheet')?.remove();
  kinds.forEach((k, r) => {
    let c = 0; const tri: number[] = [];
    const snap = (t: string) => { const v = Number(document.getElementById('veil')!.style.opacity); g.drawImage(cv, 0, 0, cv.width, cv.height, c * B, r * H, B - 2, H - 2); g.fillStyle = '#ff0'; g.font = '13px sans-serif'; g.fillText(`${k} ${t}${v > 0.1 ? ` dunkel ${v.toFixed(1)}` : ''}`, c * B + 4, r * H + 14); const u = document.querySelector('.satz, .rede:not([hidden])'); if (u) { g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.fillText(u.textContent!.slice(0, 32), c * B + 4, r * H + H - 8); } tri.push(Math.round(knapp.stage.renderer.info.render.triangles / 1000)); c++; };
    knapp.spiele(k); const f = () => { const b = document.querySelectorAll<HTMLElement>('.antwort'); if (b.length && knapp.info().mode === 'ride') b[Math.min(antwort, b.length - 1)].click(); }, faehrt = () => knapp.info().mode === 'ride';
    for (let i = 0; i < 12; i++) { knapp.run(0.25); f(); } snap('3 s'); let i = 0; while (faehrt() && i++ < 240) { knapp.run(0.25); f(); if (i === 18) snap('7,5 s'); } if (c < 2) snap('kurz');
    const m = knapp.info().mode; knapp.run(1.8); snap(m);
    if (m === 'freeze' || m === 'pov') { knapp.until((q: any) => q.mode === 'pov'); knapp.run(1.7); snap('ihre Sicht'); knapp.until((q: any) => q.mode === 'peek'); knapp.run(0.2); snap('Ende'); knapp.run(5.5); snap('Nachblick'); }
    info.push(`${k}: ${m} ${tri.join('/')}k, ${knapp.info().t.toFixed(1)} s`);
  });
  sh.id = 'sheet'; sh.style.cssText = 'position:fixed;left:0;top:0;z-index:99;background:#000'; document.body.append(sh); return info;
}
