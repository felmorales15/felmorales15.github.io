/* Movimiento del caso Claro Media. Lenguaje "Reparto": ver lenguaje.md.
   Cada pieza es una línea de tiempo: todas sus animaciones duran lo mismo y se mueven juntas con currentTime.
   El CSS ya trae el estado final. Aquí solo se anima desde el principio hasta ese estado.
   ?capture=1 y ?reduced=1 dejan todo quieto. ?t=3000 detiene cada pieza en ese milisegundo. */
(() => {
const D = document, $ = (s, r = D) => r.querySelector(s), $$ = (s, r = D) => [...r.querySelectorAll(s)];
const Q = new URLSearchParams(location.search);
const quieto = Q.has('capture') || Q.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches || !D.body.animate;
const fijo = Q.has('t') ? +Q.get('t') : null;
D.documentElement.classList.add('js'); if (quieto) D.documentElement.classList.add('quieto');
const movil = () => innerWidth <= 760;
const CAM = 'cubic-bezier(.6,.02,.16,1)', ENTRA = 'cubic-bezier(.2,.7,.2,1)', SALE = 'cubic-bezier(.4,0,1,.6)';

/* Piezas de HTML que solo adornan */
/* Sin JavaScript los pasos son texto. Aquí se vuelven botones */
$$('#p1 .paso').forEach((x, i) => { const b = D.createElement('button'); b.type = 'button'; b.className = 'paso'; b.dataset.ir = i + 1; b.innerHTML = x.innerHTML; if (x.hasAttribute('aria-current')) b.setAttribute('aria-current', 'step'); x.replaceWith(b); });
/* En celular el encuadre es otro y el texto alternativo también */
const alternos = () => $$('img[data-m]').forEach(m => { m.dataset.d ??= m.alt; m.alt = innerWidth <= 760 ? m.dataset.m : m.dataset.d; });
alternos(); addEventListener('resize', alternos);
$$('#p4 .col li').forEach(li => { const s = D.createElement('span'); s.className = 'lleno'; s.ariaHidden = 'true'; s.innerHTML = li.innerHTML; li.append(s); });

/* Zona visible de una pantalla: x, y y ancho en una pantalla de 1000 */
const zona = (el, x, y, w) => { const h = +getComputedStyle(el).getPropertyValue('--h'); const e = 1000 / w; return { transform: `translate(${-x / 10 * e}%, ${-y / h * 100 * e}%) scale(${e})` }; };
const base = el => { const c = getComputedStyle(el), v = n => +c.getPropertyValue(n); return zona(el, v('--x'), v('--y'), v('--w')); };

/* Hilo que une pasos: sale de lado y llega en vertical */
function hilo(svg, pts) {
  const r = 10; let d = `M${pts[0][0]} ${pts[0][1]}`, L = 0; const cortes = [0];
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x, y] = pts[i], sx = Math.sign(x - x0), sy = Math.sign(y - y0);
    if (Math.abs(x - x0) > 2 && Math.abs(y - y0) > 2) d += ` H${x - sx * r} Q${x} ${y0} ${x} ${y0 + sy * r} V${y}`;
    else d += ` L${x} ${y}`;
    const p = $('path', svg); p.setAttribute('d', d); cortes.push(p.getTotalLength());
  }
  return cortes;
}
const centro = (el, r) => { const b = el.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; };

const piezas = [];
function pieza(id, { dur, bucle, mira, traza, armar, tic }) {
  const el = D.getElementById(id); if (!el) return;
  const o = { el, an: [], visto: false, pausa: false, fin: false };
  const [bP, bR] = $$('.ctl button', el);
  const api = {
    m: false, dur,
    /* cuadros: [ms, propiedades, curva con la que llega] */
    a(n, cuadros) {
      if (!n) return;
      const k = cuadros.map(([t, p, c]) => ({ offset: Math.min(1, t / dur), ...p, c }));
      if (k[0].offset > 0) k.unshift({ ...k[0], offset: 0 });
      if (k.at(-1).offset < 1) k.push({ ...k.at(-1), offset: 1 });
      k.forEach((q, i) => { q.easing = k[i + 1]?.c || CAM; }); k.forEach(q => delete q.c);
      const an = n.animate(k, { duration: dur, fill: 'both', iterations: bucle ? Infinity : 1 }); an.pause(); o.an.push(an);
    },
    ver(n, t, d = 450, de = 0) { this.a(n, [[t, { opacity: de }], [t + d, { opacity: 1 }, ENTRA]]); },
    clic(cam, pasos) { /* pasos: [ms, x, y, clic?] */
      const c = $('.cur', cam), h = +getComputedStyle(cam).getPropertyValue('--h'); if (!c) return;
      const p = (x, y) => ({ transform: `translate(${x / 10}%, ${y / h * 100}%)` }), t0 = pasos[0][0], t1 = pasos.at(-1)[0];
      this.a(c, pasos.map(([t, x, y]) => [t, p(x, y)]));
      this.a(c, [[t0, { opacity: 0 }], [t0 + 200, { opacity: 1 }, ENTRA], [t1, { opacity: 1 }], [t1 + 250, { opacity: 0 }, SALE]]);
      const s = []; pasos.forEach(([t, , , k]) => k && s.push([t - 160, { transform: 'scale(1)' }], [t, { transform: 'scale(.8)' }, ENTRA], [t + 180, { transform: 'scale(1)' }, ENTRA]));
      if (s.length) this.a($('svg', c), s);
    }
  };
  const ms = () => o.an[0] ? (+o.an[0].currentTime || 0) : 0;
  const limpia = () => { o.an.forEach(a => { a.onfinish = null; a.cancel(); }); o.an = []; $$('.hilo path', el).forEach(h => { h.style.strokeDasharray = ''; }); };
  const arma = t => { limpia(); api.m = movil(); el.classList.add('andando'); traza?.(el, api); armar(el, api); o.an.forEach(a => a.currentTime = t); if (!bucle) o.an[0].onfinish = termina; };
  const rotulo = () => { if (bP) { bP.textContent = o.pausa ? 'Continuar' : 'Pausar'; bP.setAttribute('aria-label', bP.textContent + ': ' + el.dataset.nombre); bP.hidden = o.fin; } };
  bR?.setAttribute('aria-label', 'Repetir: ' + el.dataset.nombre);
  function termina() { if (D.activeElement === bP) bR.focus({ preventScroll: true }); o.fin = true; limpia(); el.classList.remove('andando'); rotulo(); }
  const corre = () => { if (o.visto && !o.pausa && !o.fin) o.an.forEach(a => a.play()); };
  const para = () => o.an.forEach(a => { if (a.playState === 'running' || a.pending) a.pause(); });
  o.ir = t => { o.fin = false; if (!o.an.length) arma(t); else { o.an.forEach(a => { a.pause(); a.currentTime = t; }); } tic?.(el, t % dur); rotulo(); };
  o.fija = t => { o.pausa = true; para(); o.ir(t); };
  o.traza = () => traza?.(el, api);
  o.rearma = () => { if (!o.an.length) return o.traza(); const t = ms(); arma(t); corre(); };
  let lista = !!bucle;
  if (quieto) { traza?.(el, api); piezas.push(o); return o; }
  bP.onclick = () => { o.pausa = !o.pausa; o.pausa ? para() : corre(); rotulo(); };
  bR.onclick = () => { o.pausa = false; o.visto = lista = true; limpia(); o.fin = false; arma(0); corre(); rotulo(); };
  arma(0); rotulo();
  if (fijo != null) { o.pausa = true; o.ir(Math.min(fijo, dur - 1)); piezas.push(o); return o; }
/* Arranca cuando la parte que importa llega al centro de la ventana. Después corre mientras se vea la pieza */
  const obs = (n, f, rootMargin) => new IntersectionObserver(([e]) => f(e.isIntersecting), { rootMargin }).observe(n);
  obs(el, v => { o.visto = v && lista; o.enVista = v; o.visto ? corre() : para(); }, '0px');
  if (!lista) obs(mira ? $(mira, el) : el, v => { if (v && !lista) { lista = true; o.visto = o.enVista !== false; corre(); } }, '-30% 0px -30% 0px');
  if (tic) (function g() { if (o.visto && !o.pausa) tic(el, ms() % dur); requestAnimationFrame(g); })();
  let ancho = innerWidth;
  addEventListener('resize', () => { if (innerWidth === ancho) return; ancho = innerWidth; o.rearma(); });
  o.corre = corre; piezas.push(o); return o;
}

/* 1. El producto en uso */
let actual = 0;
const ini = [0, 5600, 11400, 16800], DUR = 22400, QUIETA = [2400, 8200, 13000, 18900]; /* dónde se detiene cada paso si el lector lo escoge */
const p1 = pieza('p1', {
  dur: DUR, bucle: true,
  armar(el, p) {
    const c = n => $(`[data-cam="${n}"]`, el), [s1, s2, s3, s3b, s4] = $$('.pant', el), m = p.m;
    const X = { transform: 'translateX(100%)' }, O = { transform: 'translateX(0)' }, I = { transform: 'translateX(-18%)' };
    const E = 800;
    /* La pantalla siguiente entra por la derecha y tapa la anterior */
    p.a(s1, [[ini[1] - 100, O], [ini[1] + E, I], [ini[2] + 900, I], [ini[2] + 901, O]]);
    [[s2, ini[1], ini[2]], [s3, ini[2], 14400]].forEach(([s, a, b]) => p.a(s, [[0, X], [a - 100, X], [a + E, O], [b - 100, O], [b + E, I]]));
    p.a(s3b, [[0, X], [14300, X], [15100, O], [ini[3] - 100, O], [ini[3] + E, I]]);
    p.a(s4, [[0, X], [ini[3] - 100, X], [ini[3] + E, O]]);
    /* Vuelta al inicio: la última se apaga sobre la primera */
    [s2, s3, s3b].forEach(s => p.a(s, [[0, { opacity: 1 }], [ini[3] + E + 50, { opacity: 1 }], [ini[3] + E + 51, { opacity: 0 }], [DUR - 1, { opacity: 0 }]]));
    p.a(s4, [[DUR - 500, { opacity: 1 }], [DUR, { opacity: 0 }, SALE]]);
    /* Deja sus datos */
    const f = c('form'), z = (...a) => zona(f, ...a), ult = ini[2];
    if (!m) p.a(f, [[0, z(0, 0, 1000)], [2500, z(0, 0, 1000)], [3800, z(500, 284, 500)], [ult + 1000, z(500, 284, 500)], [ult + 1001, z(0, 0, 1000)]]);
    $$('.tapa', f).forEach((t, i) => p.a(t, [[0, { transform: 'scaleX(1)' }], [500 + i * 420, { transform: 'scaleX(1)' }], [850 + i * 420, { transform: 'scaleX(0)' }, 'cubic-bezier(.3,.3,.6,1)'], [ult + 1000, { transform: 'scaleX(0)' }], [ult + 1001, { transform: 'scaleX(1)' }]]));
    p.clic(f, [[3500, 760, 380], [4500, 612, 492, 1], [5000, 612, 492]]);
    /* Arma su paquete */
    const k = c('cot');
    p.a(k, [[ini[1] + 200, zona(k, 0, 40, 1000)], [ini[1] + 1500, zona(k, 50, 112, 900)], [8300, zona(k, 50, 112, 900)], [9300, zona(k, 530, 226, 410)]]);
    p.clic(k, [[6700, 480, 560], [7600, 576, 460, 1], [7780, 578, 461]]);
    p.a($('.antes', k), [[0, { opacity: 1 }], [7680, { opacity: 1 }], [7960, { opacity: 0 }, ENTRA]]);
    const km = c('cotm');
    p.a(km, [[ini[1] + 1200, zona(km, 0, 400, 1000)], [8200, zona(km, 0, 660, 1000)], [8900, zona(km, 0, 660, 1000)], [10600, zona(km, 0, 1600, 1000)]]);
    /* Paga */
    const g = c('pago'), h = c('comp');
    if (!m) {
      p.a(g, [[ini[2] + 200, zona(g, 0, 40, 1000)], [ini[2] + 1500, zona(g, 50, 116, 900)]]);
      p.a(h, [[15000, zona(h, 0, 10, 1000)], [16000, zona(h, 50, 50, 900)]]);
    }
    p.clic(g, m ? [[12500, 840, 320], [13700, 815, 428, 1], [14300, 815, 428]] : [[12500, 560, 420], [13700, 800, 428, 1], [14300, 800, 428]]);
    /* Ve sus resultados */
    const r = c('res'), rm = c('resm');
    p.a(r, [[ini[3] + 200, zona(r, 0, 20, 1000)], [ini[3] + 1500, zona(r, 50, 58, 900)], [19400, zona(r, 50, 58, 900)], [20800, zona(r, 50, 205, 900)]]);
    p.a(rm, [[18600, zona(rm, 0, 640, 1000)], [20200, zona(rm, 0, 1200, 1000)]]);
    $$('.paso i', el).forEach((b, i) => { const a = ini[i], z2 = ini[i + 1] ?? DUR;
      p.a(b, [[0, { transform: 'scaleX(0)' }], [a, { transform: 'scaleX(0)' }], [z2, { transform: 'scaleX(1)' }, 'linear'], ...(z2 < DUR ? [[z2 + 1, { transform: 'scaleX(0)' }]] : [])]); });
  },
  tic(el, t) { let n = 0; ini.forEach((a, i) => { if (t >= a) n = i; }); marca(n + 1); }
});
function marca(n) { if (n === actual) return; actual = n; $$('#p1 .paso').forEach((b, i) => i + 1 === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')); }
$$('#p1 .paso').forEach(b => b.onclick = () => { const n = +b.dataset.ir;
  if (quieto) { $('#p1').dataset.paso = n; marca(n); } else { p1.fija(QUIETA[n - 1]); marca(n); } });

/* 2. El proceso con asesor */
let cortes = [];
pieza('p2', {
  mira: '.carriles',
  dur: 8600,
  traza(el) { const r = $('.carriles', el).getBoundingClientRect(); cortes = hilo($('.hilo', el), $$('.carriles li', el).map(l => centro(l, r))); },
  armar(el, p) {
    const P = 620, t0 = 400, L = cortes.at(-1), path = $('.hilo path', el); path.style.strokeDasharray = `${L} ${L + 20}`;
    p.a(path, cortes.map((c, i) => [t0 + i * P, { strokeDashoffset: L - c }, 'cubic-bezier(.5,0,.4,1)'])); p.ver(path, t0, 80);
    $$('.carriles li', el).forEach((l, i) => p.a(l, [[0, { opacity: .14 }], [t0 + i * P - 260, { opacity: .14 }], [t0 + i * P + 40, { opacity: 1 }, ENTRA]]));
    $$('.carril span', el).forEach((s, i) => p.ver(s, 7300 + i * 350, 450));
  }
});

/* 3. Así se trabajaba cada fase */
pieza('p3', {
  dur: 2400, mira: '.riel',
  armar(el, p) {
    const v = p.m ? 'scaleY' : 'scaleX';
    p.a($('.via', el), [[0, { transform: v + '(0)' }], [2000, { transform: v + '(1)' }, 'cubic-bezier(.4,0,.3,1)']]);
    $$('li', el).forEach((l, i) => p.ver(l, 60 + i * 240, 300, .35));
  }
});

/* 4. De la plataforma completa a cuatro fases */
pieza('p4', {
  mira: '.mesa',
  dur: 7200,
  armar(el, p) {
    const mesa = $('.mesa', el), R = mesa.getBoundingClientRect(), f = $$('[data-m]', el).sort((a, b) => a.dataset.m - b.dataset.m), m = p.m;
    const w = f[0].offsetWidth, h = f[0].offsetHeight, cols = m ? 2 : 4, lugar = m ? [0, 1, 2, 5, 6, 3, 4, 7] : [0, 1, 2, 3, 4, 5, 6, 7], g = 3, X0 = (R.width - cols * w - (cols - 1) * g) / 2;
    const alto = f[0].getBoundingClientRect().top - R.top, Y0 = m ? 60 : alto + h + 14;
    const mono = $('.mono', el); mono.style.left = X0 + 'px'; mono.style.top = (Y0 - (m ? 48 : 68)) + 'px';
    const sale = m ? [3300, 3200, 3100, 3000] : [2800, 3400, 4000, 4900], VUELO = 950;
    const fase = [0, 1, 2, 3, 3, 2, 2, 3];
    p.a(mono, [[0, { opacity: 1 }], [2500, { opacity: 1 }], [2750, { opacity: 0 }, SALE]]);
    const n = [0, 0, 0, 0];
    f.forEach((li, i) => { const b = li.getBoundingClientRect(), dx = X0 + (lugar[i] % cols) * (w + g) - (b.left - R.left), dy = Y0 + Math.floor(lugar[i] / cols) * (h + g) - (b.top - R.top), t = sale[fase[i]] + (m ? 0 : n[fase[i]]++ * 90);
      const A = { transform: `translate(${dx}px,${dy}px)` };
      p.a(li, [[0, { opacity: 0 }], [i * 50, { opacity: 0 }], [300 + i * 50, { opacity: 1 }, ENTRA]]);
      p.a(li, [[0, A], [t, A], [t + VUELO, { transform: 'translate(0,0)' }]]);
    });
    $$('.col', el).forEach((c, i) => { const t = m ? 4000 + i * 450 : sale[i] - 100; p.ver($('h3', c), t, 400); $$('.lleno', c).forEach((l, j) => p.ver(l, (m ? t : sale[i] + VUELO) + 100 + j * 90, 400)); });
    /* Las tres frases se leen desde el inicio. Se resalta la que corresponde */
    const G = .55, turno = [[0, 1400], [1400, 2800], [2800, 6600]];
    $$('.relato li', el).forEach((l, i) => { const [a, z] = turno[i]; p.a(l, [[0, { opacity: i ? G : 1 }], [a, { opacity: i ? G : 1 }], [a + 250, { opacity: 1 }, ENTRA], ...(i < 2 ? [[z, { opacity: 1 }], [z + 250, { opacity: G }, ENTRA], [6600, { opacity: G }], [7000, { opacity: 1 }, ENTRA]] : [])]); });
  }
});

/* 5. Dos formas de armar un paquete */
pieza('p5', {
  mira: '.v',
  dur: 9000,
  armar(el, p) {
    const a = $('[data-cam="a"]', el), b = $('[data-cam="b"]', el), [v1, v2] = $$('.v', el);
    p.clic(a, [[700, 400, 560], [1800, 576, 460, 1], [1960, 578, 461]]);
    $$('.antes', v1).forEach(i => p.a(i, [[0, { opacity: 1 }], [1880, { opacity: 1 }], [2160, { opacity: 0 }, ENTRA]]));
    p.ver($('h4 span', v1), 3000, 450); p.ver($('.cierre p', v1), 3300, 450);
    $$('.velo', b).forEach((v, i) => p.a(v, [[0, { opacity: .82 }], [4300 + i * 800, { opacity: .82 }], [4700 + i * 800, { opacity: 0 }, ENTRA]]));
    p.ver($('.recorte', v2), 6900, 450);
    p.ver($('h4 span', v2), 7700, 450); p.ver($('.cierre p', v2), 8000, 450);
  }
});

/* 6. Las cuatro fases */
pieza('f1', {
  mira: '.escena1',
  dur: 4600,
  armar(el, p) {
    const l = $('[data-cam="l"]', el), v2 = $('.v2', el);
    p.clic(l, p.m ? [[500, 330, 230], [1700, 130, 271, 1], [2200, 130, 271]] : [[500, 420, 420], [1700, 130, 271, 1], [2200, 130, 271]]);
    p.a(v2, [[0, { opacity: 0, transform: 'translateY(48px)' }], [1900, { opacity: 0, transform: 'translateY(48px)' }], [2800, { opacity: 1, transform: 'none' }, ENTRA]]);
  }
});
pieza('f2', {
  mira: '.v1',
  dur: 5400,
  traza(el) { if (movil()) return;
    const r = $('.escena2', el).getBoundingClientRect(), [a, b] = ['1', '2'].map(n => $(`[data-aro="${n}"]`, el).getBoundingClientRect()), v = $('.v2', el);
    const x = b.left - r.left + b.width / 2, fin = v.offsetTop + v.offsetWidth * .062;
    hilo($('.hilo', el), [[a.right - r.left, a.top - r.top + a.height / 2], [x, fin]]); const c = $('.hilo circle', el); c.setAttribute('cx', x); c.setAttribute('cy', fin); },
  armar(el, p) {
    const path = $('.hilo path', el), v2 = $('.v2', el);
    p.clic($('[data-cam="cot"]', el), p.m ? [[400, 840, 300], [1400, 800, 420, 1], [1800, 800, 420]] : [[400, 620, 420], [1400, 800, 420, 1], [1800, 800, 420]]);
    p.ver($('.v1 .aro', el), 1500, 300);
    p.a(v2, [[0, { opacity: 0, transform: 'translateY(60px)' }], [1700, { opacity: 0, transform: 'translateY(60px)' }], [2600, { opacity: 1, transform: 'none' }, ENTRA]]);
    if (!p.m) { const L = path.getTotalLength(); path.style.strokeDasharray = `${L} ${L + 20}`;
      p.a(path, [[0, { strokeDashoffset: L }], [2500, { strokeDashoffset: L }], [3700, { strokeDashoffset: 0 }]]);
      p.ver(path, 2500, 80); p.ver($('.hilo circle', el), 3600, 200); }
    $$('.v2 .aro', el).forEach((a, i) => p.ver(a, 3800 + i * 400, 350));
  }
});
pieza('f3', {
  mira: '.compra',
  dur: 6200,
  armar(el, p) {
    $$('.compra li', el).forEach((l, i) => { if (i) p.a(l, [[0, { opacity: 0, transform: 'translateX(-40px)' }], [i * 1200, { opacity: 0, transform: 'translateX(-40px)' }], [i * 1200 + 700, { opacity: 1, transform: 'none' }, ENTRA]]); p.ver($('.aro', l), 600 + i * 1200, 350); });
    const a = $('[data-cam="adm"]', el); p.clic(a, [[3900, 880, 330], [5000, 780, 378, 1], [5500, 780, 378]]);
  }
});
pieza('f4', {
  mira: '.pie1',
  dur: 7200,
  armar(el, p) {
    const a = $('[data-cam="pz"]', el), b = $('[data-cam="apr"]', el), r = $('[data-cam="re"]', el);
    p.clic(a, p.m ? [[500, 300, 520], [1700, 135, 610, 1], [2200, 135, 610]] : [[500, 420, 520], [1700, 135, 610, 1], [2200, 135, 610]]);
    p.ver($('.pie2', el), 2100, 600, .65);
    p.clic(b, [[3000, 870, 330], [4200, 880, 256, 1], [4700, 880, 256]]);
    p.ver($('.res', el), 4600, 600, .65);
  }
});

/* El hilo depende de la tipografía: se vuelve a medir cuando carga */
D.fonts?.ready.then(() => piezas.forEach(o => o.rearma()));
if (quieto) addEventListener('resize', () => piezas.forEach(o => o.traza()));
addEventListener('load', () => { if (quieto) piezas.forEach(o => o.traza()); });
})();
