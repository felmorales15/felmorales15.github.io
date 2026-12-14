const $ = id => document.getElementById(id);
const op = (e, v) => { e.style.opacity = v; };
/* caja de un elemento dentro de otro, sin transformaciones */
function caja(e, raiz) { let x = 0, y = 0, n = e; while (n && n !== raiz) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: e.offsetWidth, h: e.offsetHeight }; }

/* ---------- Apertura ---------- */
(() => {
  tarjetaSim($('plastico'));
  const esc = $('esc'), L = lienzo($('lz')), sim = $('sim'), dest = $('dest'), tapa = $('tapa'), sello = $('sello'), aviso = $('aviso'), fono = $('fono'), toque = $('toque');
  const g = -11 * Math.PI / 180, sk = .05, sy = .95, M = [Math.cos(g), Math.sin(g), sk * Math.cos(g) - sy * Math.sin(g), sk * Math.sin(g) + sy * Math.cos(g)];
  const DURA = 9200; let G;
  function mide() {
    L.mide(); const s = caja(sim, esc), p = caja(fono, esc);
    const ox = (SIM.cx - .5) * s.w, oy = (SIM.cy - .5) * s.h;
    G = { x0: s.x + s.w / 2 + M[0] * ox + M[2] * oy, y0: s.y + s.h / 2 + M[1] * ox + M[3] * oy, s0: SIM.chip * s.w,
      s1: QR.lado * p.w, x1: p.x + (QR.x + QR.lado / 2) * p.w, y1: p.y + QR.y * p.h + QR.lado * p.w / 2 };
    G.sube = Math.min(G.s1 * .55, 110);
  }
  function cuadro(t) {
    const fin = tramo(t, 8300, 8800);
    op(toque, .5 * tramo(t, 620, 700) * (1 - tramo(t, 780, 1000)));
    const lev = asienta(tramo(t, 950, 1650)), via = viaja(tramo(t, 1350, 2650)), baja = tramo(t, 2250, 2900), cae = baja * baja * (3 - 2 * baja);
    const alto = lev * (1 - cae), golpe = Math.sin(Math.PI * tramo(t, 2780, 3080)) * .006, empuje = Math.sin(Math.PI * tramo(t, 950, 1350));
    sim.style.transform = `matrix(${M},0,${(empuje * 3).toFixed(2)})`;
    fono.style.transform = `scale(${1 - golpe})`;
    op(dest, sale(tramo(t, 1500, 1900)) * (1 - fin));
    const listo = tramo(t, 4350, 4500);
    op(tapa, 1 - listo);
    const s = sale(tramo(t, 4080, 4420)); op(sello, Math.min(1, s * 1.6) * (1 - fin)); sello.style.transform = `scale(${mezcla(.55, 1, s)})`;
    const a = asienta(tramo(t, 4750, 5450)); aviso.style.transform = `translateY(${(-16 * (1 - a)).toFixed(2)}%)`;
    L.limpia();
    const mt = M.map((v, i) => mezcla(v, [1, 0, 0, 1][i], via)), vuelco = Math.sin(Math.PI * via);
    mt[0] *= 1 - vuelco * .2; mt[1] *= 1 - vuelco * .2;
    chip(L.ctx, { x: mezcla(G.x0, G.x1, via), y: mezcla(G.y0, G.y1, via) - G.sube * vuelco - lev * (1 - via) * 10, s: mezcla(G.s0, G.s1, via) * (1 + .12 * alto),
      giro: g * (1 - via) + vuelco * .35, matriz: mt, alto, vuelco: 0, graba: tramo(t, 3000, 4250), alfa: t < 8300 ? 1 - listo : 0 });
    if (fin) chip(L.ctx, { x: G.x0, y: G.y0, s: G.s0, giro: g, matriz: M, alfa: fin });
  }
  mide(); const R = reloj(esc, DURA, cuadro, () => 7000);
  addEventListener('resize', () => { mide(); R.repinta(); });
  addEventListener('load', () => { mide(); R.repinta(); });
})();

/* ---------- El celular sin bandeja: la tarjeta topa, insiste una vez y se devuelve ---------- */
(() => {
  if (!$('choque')) return;
  tarjetaSim($('plastico2'));
  const z = $('choque'), s = $('sim2'), f = $('cf'), L = lienzo($('lz3'));
  const pinta = () => { L.mide(); L.limpia(); chip(L.ctx, { x: SIM.cx * L.W, y: SIM.cy * L.H, s: SIM.chip * L.W }); };
  const bote = (t, a, fuerza) => t < a ? 0 : fuerza * Math.sin((t - a) / 95) * Math.exp(-(t - a) / 150);
  function cuadro(t) {
    const lejos = -z.offsetWidth * .2;
    let x = mezcla(lejos, 0, t < 700 ? 0 : tramo(t, 700, 1600) ** 2.2);
    if (t > 1600) x = -Math.abs(bote(t, 1600, 34)) ;
    if (t > 2500) x = -46 * sale(tramo(t, 2500, 2900)) * (1 - tramo(t, 3000, 3260) ** 2);
    if (t > 3260) x = -Math.abs(bote(t, 3260, 20));
    if (t > 4400) x = lejos * viaja(tramo(t, 4400, 5900));
    s.style.transform = `translateX(${x.toFixed(2)}px)`;
    f.style.transform = `translateX(${(bote(t, 1600, 5) + bote(t, 3260, 3)).toFixed(2)}px)`;
  }
  pinta(); const R = reloj(z, 6300, cuadro, () => 2400);
  addEventListener('resize', () => { pinta(); R.repinta(); }); addEventListener('load', pinta);
})();

/* ---------- Tres opciones ---------- */
(() => {
  if (!$('mesa')) return;
  const mesa = $('mesa'), L = lienzo($('lz2')), b = [...$('ops').querySelectorAll('button')], barras = b.map(x => x.querySelector('i')), dice = $('dice');
  const DUR = [5600, 6400, 8200]; let op1 = 0, G;
  const textos = ['Sin eSIM', 'Una eSIM que no le sirve. Hay que ir a un CAV para revertirla.', 'eSIM lista para instalar'];
  function mide() {
    L.mide(); const a = caja($('f1'), mesa), c = caja($('f2'), mesa), s = a.w * .46;
    G = { s, a: [a.x + a.w / 2, a.y + a.h * .5], c: [c.x + c.w / 2, c.y + c.h * .44], q: [a.x + (QR.x + QR.lado / 2) * a.w, a.y + QR.y * a.h + QR.lado * a.w / 2], qs: QR.lado * a.w };
  }
  function elige(n) { op1 = n; b.forEach((x, i) => x.setAttribute('aria-pressed', i === n)); barras.forEach(x => x.style.transform = 'scaleX(0)'); dice.textContent = textos[n]; }
  function cuadro(t) {
    const D = DUR[op1], fin = 1 - tramo(t, D - 350, D); barras[op1].style.transform = `scaleX(${QUIETO ? 0 : t / D})`;
    const c = op1 === 2; L.limpia();
    op($('m0'), c ? 1 - tramo(t, 0, 300) : 1);
    op($('m1'), c ? 1 : 0); op($('m2'), c ? tramo(t, 2500, 2800) : 0); op($('m3'), c ? tramo(t, 3700, 4050) * fin : 0);
    const h = c ? asienta(tramo(t, 800, 1500)) * (1 - sale(tramo(t, 2450, 2800))) : 0;
    $('mh').style.transform = `translateY(${(101 * (1 - h)).toFixed(2)}%)`;
    if (op1 === 0) {                       /* el chip se queda en el celular equivocado */
      const n = asienta(tramo(t, 500, 1300)); op($('mv'), .55 * tramo(t, 400, 900) * fin);
      chip(L.ctx, { x: G.a[0], y: G.a[1] - 30 * (1 - n), s: G.s, alto: (1 - n) * .9, alfa: tramo(t, 500, 750) * fin });
      op(dice, tramo(t, 1900, 2300) * fin);
    } else {
      const ini = c ? 4500 : 900, v = viaja(tramo(t, ini, ini + 1300)), w = Math.sin(Math.PI * v), sube = asienta(tramo(t, ini - 500, ini + 100)), baja = tramo(t, ini + 950, ini + 1500);
      op($('mv'), c ? .5 * h : 0);
      const o = c ? G.q : G.a, s0 = c ? G.qs : G.s;
      if (t > ini - 500) chip(L.ctx, { x: mezcla(o[0], G.c[0], v), y: mezcla(o[1], G.c[1], v) - G.s * .35 * w, s: mezcla(s0, G.s, v) * (1 + .08 * sube * (1 - baja)), giro: w * .16, vuelco: w,
        alto: sube * (1 - baja), gris: op1 === 1 ? tramo(t, ini + 1900, ini + 2300) : 0, alfa: tramo(t, ini - 500, ini - 250) * fin });
      op(dice, tramo(t, ini + 1900, ini + 2300) * fin);
    }
  }
  elige(QUIETO ? 2 : FIJO !== null && PARAMS.has('op') ? +PARAMS.get('op') : 0); mide();
  const R = reloj(mesa, () => DUR[op1], cuadro, () => [3500, 5000, 7300][op1], () => elige((op1 + 1) % 3));
  b.forEach((x, i) => x.addEventListener('click', () => { elige(i); R.ir(0); }));
  addEventListener('resize', () => { mide(); R.repinta(); }); addEventListener('load', () => { mide(); R.repinta(); });
})();

/* ---------- Recorrido ---------- */
(() => {
  if (!$('rec')) return;
  const r = $('rec'), a = $('ant'), s = $('seg');
  const mueve = d => r.scrollBy({ left: d * r.children[0].offsetWidth * Math.max(1, Math.floor(innerWidth / 420)), behavior: QUIETO ? 'auto' : 'smooth' });
  a.onclick = () => mueve(-1); s.onclick = () => mueve(1);
  const mira = () => { a.disabled = r.scrollLeft < 8; s.disabled = r.scrollLeft > r.scrollWidth - r.clientWidth - 8; };
  r.addEventListener('scroll', mira, { passive: true }); addEventListener('load', mira); mira();
})();

/* ---------- 93 de cada 100, grabados casilla por casilla como el código ---------- */
(() => {
  if (!$('cien')) return;
  const c = $('cien');
  for (let f = 0; f < 10; f++) for (let k = 0; k < 10; k++) { const i = document.createElement('i'); i.style.setProperty('--d', f + k); if (f === 9 && k > 2) i.className = 'no'; c.append(i); }
  if (QUIETO || FIJO !== null) return;
  c.classList.add('espera');
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { c.classList.remove('espera'); o.disconnect(); } }, { threshold: .45 }).observe(c);
})();

$('pausa').onclick = e => { pausado = !pausado; e.currentTarget.setAttribute('aria-pressed', pausado); e.currentTarget.setAttribute('aria-label', pausado ? 'Reanudar movimiento' : 'Pausar movimiento'); };
