/* Lenguaje "Del chip al código": un objeto con peso sale de un lugar y se asienta en otro.
   Todo movimiento sale de una línea de tiempo: el cuadro depende solo del milisegundo, sin azar. */
const PARAMS = new URLSearchParams(location.search);
const QUIETO = matchMedia('(prefers-reduced-motion: reduce)').matches || PARAMS.get('capture') === '1' || PARAMS.get('reduced') === '1';
const FIJO = PARAMS.has('t') ? +PARAMS.get('t') : null;
if (QUIETO) document.documentElement.classList.add('quieto');
let pausado = false;

const lim = x => x < 0 ? 0 : x > 1 ? 1 : x;
const tramo = (t, a, b) => lim((t - a) / (b - a));
const mezcla = (a, b, k) => a + (b - a) * k;
const asienta = p => p >= 1 ? 1 : (1 - (1 + 7 * p) * Math.exp(-7 * p)) / .9927;      /* llega y se queda, sin rebote */
const viaja = p => p < .5 ? 8 * p ** 4 : 1 - ((-2 * p + 2) ** 4) / 2;                 /* arranca pesado y frena largo */
const sale = p => 1 - (1 - p) ** 3;

/* Reloj de una pieza: corre en bucle solo a la vista y sin pausa. */
function reloj(nodo, dura, cuadro, quieto, alCerrar) {
  let t = 0, antes = 0, visible = false, pedido = 0;
  if (FIJO !== null) { cuadro(FIJO); return { ir() { cuadro(FIJO); }, repinta: () => cuadro(FIJO) }; }
  if (QUIETO) { cuadro(quieto()); return { ir: () => cuadro(quieto()), repinta: () => cuadro(quieto()) }; }
  const d = () => typeof dura === 'function' ? dura() : dura;
  function tic(ahora) {
    if (!visible) { pedido = 0; return; }
    if (!pausado) {
      t += Math.min(ahora - antes, 70);
      if (t >= d()) { t = 0; if (alCerrar) alCerrar(); }
      cuadro(t);
    }
    antes = ahora; pedido = requestAnimationFrame(tic);
  }
  new IntersectionObserver(e => {
    visible = e[e.length - 1].isIntersecting;
    if (visible && !pedido) { antes = performance.now(); pedido = requestAnimationFrame(tic); }
  }, { threshold: .2 }).observe(nodo);
  cuadro(0);
  return { ir(n) { t = n; cuadro(t); }, repinta: () => cuadro(t) };
}

/* Lienzo nítido que cubre una pieza. */
function lienzo(c) {
  const ctx = c.getContext('2d'), L = { c, ctx, W: 0, H: 0 };
  L.mide = () => {
    const d = Math.min(devicePixelRatio || 1, 2), w = c.offsetWidth, h = c.offsetHeight;
    c.width = Math.round(w * d); c.height = Math.round(h * d); L.W = w; L.H = h; L.d = d;
  };
  L.limpia = () => { ctx.setTransform(L.d, 0, 0, L.d, 0, 0); ctx.clearRect(0, 0, L.W, L.H); };
  return L;
}

/* El chip. (x, y) es el centro, s el lado, giro en radianes, vuelco de 0 a 1, alto es cuánto está levantado,
   graba de 0 a 1 convierte el oro en código, gris lo apaga. */
const N = QR.n;
function surcos(ctx) {
  const a = 13.2, b = N - 13.2, c = N / 2;
  ctx.beginPath();
  ctx.roundRect(a, 9.6, b - a, N - 19.2, 4.2);
  for (const y of [14.2, N - 14.2]) { ctx.moveTo(0, y); ctx.lineTo(a, y); ctx.moveTo(b, y); ctx.lineTo(N, y); }
  ctx.moveTo(c, 0); ctx.lineTo(c, 9.6); ctx.moveTo(c, N); ctx.lineTo(c, N - 9.6);
}
function chip(ctx, { x, y, s, giro = 0, vuelco = 0, matriz = null, alto = 0, graba = 0, gris = 0, alfa = 1 }) {
  if (alfa <= 0) return;
  const u = s / N, r = 4.6;
  ctx.save(); ctx.globalAlpha = alfa;
  if (alto > .01) {                                   /* sombra en el plano de abajo: se aleja y se ablanda al subir */
    const d = ctx.getTransform().a, L = 4000;
    ctx.save(); ctx.globalAlpha = alfa * (.42 - .16 * alto);
    ctx.shadowColor = '#10151d'; ctx.shadowBlur = (4 + alto * s * .2) * d; ctx.shadowOffsetX = L * d;
    ctx.translate(x + alto * s * .1 - L, y + alto * s * .34); ctx.rotate(giro); ctx.scale(u * (1 - vuelco * .1), u);
    ctx.beginPath(); ctx.roundRect(-N / 2, -N / 2, N, N, r); ctx.fill(); ctx.restore();
  }
  ctx.translate(x, y);
  if (matriz) ctx.transform(...matriz, 0, 0); else ctx.rotate(giro);
  ctx.scale(u * (1 - vuelco * .14), u * (1 - vuelco * .05)); ctx.translate(-N / 2, -N / 2);
  if (graba < 1) {
    if (alto > .01 || vuelco > .01) { ctx.fillStyle = '#8a6a2c'; ctx.beginPath(); ctx.roundRect(.15, .75, N, N, r); ctx.fill(); }
    const f = (giro * 1.5 + vuelco * .5 + alto * .25) * N;              /* el brillo se corre al girar */
    const g = ctx.createLinearGradient(-8 + f, -4, N + 8 + f, N + 4);
    const oro = [[0, '#c79f4f'], [.22, '#e3c47c'], [.42, '#f6e7bd'], [.5, '#ecd292'], [.74, '#d2aa58'], [1, '#b98e3f']];
    const pl = [[0, '#a9aeb5'], [.22, '#c6cad0'], [.42, '#e3e6e9'], [.5, '#d3d7dc'], [.74, '#b3b8bf'], [1, '#9aa0a8']];
    ctx.beginPath(); ctx.roundRect(0, 0, N, N, r);
    for (const [capa, a] of gris <= 0 ? [[oro, 1]] : gris >= 1 ? [[pl, 1]] : [[oro, 1], [pl, gris]]) {
      const h = capa === oro ? g : ctx.createLinearGradient(-8, -4, N + 8, N + 4);
      for (const [p, k] of capa) h.addColorStop(p, k);
      ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = h; ctx.fill(); ctx.restore();
    }
    ctx.save(); ctx.clip();
    ctx.lineWidth = .62; ctx.strokeStyle = 'rgba(255,250,230,.75)'; ctx.save(); ctx.translate(.38, .42); surcos(ctx); ctx.stroke(); ctx.restore();
    ctx.strokeStyle = gris > .5 ? '#6b727b' : '#80602a'; surcos(ctx); ctx.stroke();
    ctx.restore();
    ctx.lineWidth = .35; ctx.strokeStyle = 'rgba(95,68,22,.55)'; ctx.beginPath(); ctx.roundRect(.17, .17, N - .34, N - .34, r); ctx.stroke();
  }
  if (graba > 0) {                                     /* un frente en diagonal graba casilla por casilla */
    const ancho = .16, w = graba * (1 + ancho);
    for (let f = 0; f < N; f++) for (let c = 0; c < N; c++) {
      const k = lim((w - (c + f) / (2 * N - 2)) / ancho); if (!k) continue;
      const oscuro = QR.m[f][c] === '1', l = .25 + .78 * sale(k);
      ctx.fillStyle = oscuro ? '#111' : '#fff';
      ctx.fillRect(c + (1 - l) / 2, f + (1 - l) / 2, l, l);
    }
  }
  ctx.restore();
}

/* SIM Card: plástico rojo con su corte, el hueco del chip y las marcas de precorte de los otros tamaños. */
function tarjetaSim(nodo) {
  const id = nodo.id;
  const borde = 'M16 0H262L300 38V184a16 16 0 0 1-16 16H16a16 16 0 0 1-16-16V16A16 16 0 0 1 16 0Z';
  nodo.innerHTML = `<svg viewBox="-2 -2 304 210" aria-hidden="true">
  <defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ea3a2c"/><stop offset=".5" stop-color="#da291c"/><stop offset="1" stop-color="#c62015"/></linearGradient>
  <linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f140b"/><stop offset=".18" stop-color="#ab1c11"/><stop offset="1" stop-color="#b92015"/></linearGradient></defs>
  <path d="${borde}" transform="translate(0 5)" fill="#8d150c"/><path d="${borde}" fill="url(#${id}a)"/>
  <path d="M16 .8H261.7L299.2 38.3" fill="none" stroke="#ff8d80" stroke-opacity=".7" stroke-width="1.4"/>
  <g fill="none" stroke="#a9190e" stroke-width="1.3"><path d="M134 38H252L274 60V150a8 8 0 0 1-8 8H134a8 8 0 0 1-8-8V46a8 8 0 0 1 8-8Z"/></g>
  <g fill="none" stroke="#ff7d70" stroke-opacity=".55" stroke-width="1" transform="translate(.9 1.2)"><path d="M134 38H252L274 60V150a8 8 0 0 1-8 8H134a8 8 0 0 1-8-8V46a8 8 0 0 1 8-8Z"/></g>
  <rect x="153" y="51" width="94" height="94" rx="11" fill="url(#${id}b)"/>
  <svg x="22" y="80" width="82" height="36" viewBox="${LOGO_CAJA}" preserveAspectRatio="xMidYMid meet"><path d="${LOGO}" fill="#fff"/></svg></svg>`;
}
const SIM = { cx: 200 / 304 + 2 / 304, cy: 100 / 210, chip: 90 / 304 };   /* centro y lado del chip, en proporción de la tarjeta */
