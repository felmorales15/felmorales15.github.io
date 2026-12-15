// Lenguaje "Calco y despiece": lo común se muestra superpuesto, alineado y separado en sus piezas.
// Solo transform y opacity. Sin rebote. ?capture=1 y ?reduced=1 dejan cada pieza en su estado final.
// ?seek=ms congela la apertura en ese momento (para revisar cuadros).
const Q = new URLSearchParams(location.search);
const QUIETO = Q.has('capture') || Q.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const SUAVE = 'cubic-bezier(.16,1,.3,1)';   // sale rápido y se asienta
const PAREJO = 'cubic-bezier(.65,0,.35,1)'; // movimientos sincronizados entre pantallas
if (QUIETO) document.documentElement.classList.add('quieto');
const $ = (s, el = document) => [...el.querySelectorAll(s)];

// Cada pieza guarda sus animaciones para poder pausarlas o repetirlas.
function pieza() {
  const p = { vivas: [] };
  // Las salidas (opacidad de 1 a 0) solo rellenan hacia adelante, para no fijar su estado antes de empezar.
  p.an = (el, frames, dur, delay = 0, easing = SUAVE, fill) => {
    if (!el) return;
    if (!fill) fill = frames[0].opacity === 1 && frames[frames.length - 1].opacity === 0 ? 'forwards' : 'both';
    const a = el.animate(frames, { duration: QUIETO ? 0 : dur, delay: QUIETO ? 0 : delay, easing, fill });
    p.vivas.push(a); return a;
  };
  p.limpiar = () => { p.vivas.forEach(a => a.cancel()); p.vivas = []; };
  return p;
}
function cuandoVisible(el, fn, umbral = .3) {
  if (!el) return;
  if (QUIETO || Q.has('seek')) return fn();
  const io = new IntersectionObserver(e => { if (e[0].isIntersecting) { io.disconnect(); fn(); } }, { threshold: umbral });
  io.observe(el);
}
function controles(caja, p, correr) {
  if (!caja) return;
  const b = caja.querySelector('[data-a=pausa]');
  if (b) b.onclick = () => { const pausar = b.textContent === 'Pausar'; p.vivas.forEach(a => pausar ? a.pause() : a.play()); b.textContent = pausar ? 'Seguir' : 'Pausar'; };
  caja.querySelector('[data-a=repetir]').onclick = () => { if (b) b.textContent = 'Pausar'; correr(); };
}
const entra = [{ opacity: 0 }, { opacity: 1 }], sale = [{ opacity: 1 }, { opacity: 0 }];
const sube = d => [{ opacity: 0, transform: `translateY(${d}px)` }, { opacity: 1, transform: 'none' }];

/* 1. Apertura: calco y despiece ------------------------------------------------ */
(() => {
  const P = [
    { n: 'hogar', t: 'Hogar', h: 1125, ta: [16, 141, 344, 505], fi: [24, 671, 328, 424] },
    { n: 'postpago', t: 'Pospago', h: 1353, ta: [15, 141, 344, 738], fi: [24, 897, 328, 424] },
    { n: 'prepago', t: 'Prepago', h: 908, ta: [15, 141, 344, 422], fi: [24, 680, 328, 208] },
  ];
  const mesa = document.getElementById('mesa');
  const v = (x, y, w, h, t) => `--x:${x};--y:${y};--w:${w};--hh:${h};--t:${t}`;
  P.forEach((p, i) => {
    const [tx, ty, tw, th] = p.ta, [fx, fy, fw, fh] = p.fi, ult = i === 2;
    const cara = (b, s, r) => ult ? `<p class="cara" style="${r}"><b>${b}</b><span>${s}</span></p>` : '';
    mesa.insertAdjacentHTML('beforeend', `<div class="pila" style="--h:${p.h - 56}">
     <div class="base" style="--h:${p.h - 56}"><div class="pant"><div class="cab"><img src="img/${p.n}.png" alt=""></div><div class="cuerpo"><div class="rollo"><img src="img/${p.n}.png" alt=""></div></div>
      <i class="hueco top" style="${v(0, 0, 375, 78, 0)}"></i><i class="hueco" style="${v(tx, ty, tw, th, 0)}"></i><i class="hueco" style="${v(fx, fy, fw, fh, 0)}"></i></div></div>
     <p class="nom">${p.t}</p>
     <div class="capa" data-z="1" style="--z:1"><div class="recorte" style="${v(fx, fy, fw, fh, fy - 56)}"><img src="img/${p.n}.png" alt=""></div>${cara('Filas de navegación', 'Hogar 6, pospago 6, prepago 3', v(fx, fy, fw, fh, fy - 56))}</div>
     <div class="capa" data-z="2" style="--z:2"><div class="recorte" style="${v(tx, ty, tw, th, ty - 56)}"><img src="img/${p.n}.png" alt=""></div>${cara('Tarjeta de consumos', 'Una en cada detalle', v(tx, ty, tw, th, ty - 56))}</div>
     <div class="capa" data-z="3" style="--z:3"><div class="recorte top" style="${v(0, 0, 375, 78, 0)}"><img src="img/${p.n}.png" alt=""></div>${cara('Encabezado', 'Igual en los tres', v(0, 0, 375, 78, 0))}</div>
    </div>`);
  });
  const pilas = $('.pila', mesa), lec = n => document.querySelector(`.lec [data-p="${n}"]`);
  const ALTO = 50, CALCO = 22, paso = () => pilas[0].offsetWidth * 1.75;
  const hojas = p => $('.base,.recorte', p), A = pieza();
  function correr() {
    A.limpiar(); const an = A.an;
    // Calco: las tres hojas superpuestas y transparentes.
    pilas.forEach((p, i) => {
      an(p, [{ transform: `translate3d(${paso()}px,0,${i * CALCO - 60}px)` }, { transform: `translate3d(${paso()}px,0,${i * CALCO}px)` }], 1200, i * 140);
      hojas(p).forEach(h => an(h, [{ opacity: 0 }, { opacity: i ? .5 : .75 }], 900, i * 140));
    });
    an(lec(1), entra, 500, 400);
    an(document.getElementById('guia'), [{ opacity: 0, transform: 'translateZ(1px) scaleX(0)' }, { opacity: 1, transform: 'translateZ(1px)' }], 1000, 1500);
    // Se separan sin perder la altura.
    if (!QUIETO) an(lec(1), sale, 300, 2700);
    an(lec(2), entra, 500, 3000);
    pilas.forEach((p, i) => {
      an(p, [{ transform: `translate3d(${paso()}px,0,${i * CALCO}px)` }, { transform: `translate3d(${i * paso()}px,0,0)` }], 1400, 3000, PAREJO);
      hojas(p).forEach(h => an(h, [{ opacity: i ? .5 : .75 }, { opacity: 1 }], 900, 3200));
      an(p.querySelector('.nom'), entra, 500, 4100);
    });
    // Las tres se despiezan a la vez.
    if (!QUIETO) an(lec(2), sale, 300, 4700);
    an(lec(3), entra, 500, 5000);
    pilas.forEach((p, i) => {
      $('.hueco', p).forEach(h => an(h, entra, 400, 4600));
      $('.capa', p).forEach(c => {
        const z = +c.dataset.z;
        an(c, [{ transform: `translateZ(${z * 2}px)` }, { transform: `translateZ(${z * ALTO}px)` }], 1300, 4700 + i * 90 + z * 110);
        an(c.querySelector('.cara'), entra, 500, 5600 + z * 110);
      });
    });
    [1, 2].forEach(n => lec(n).style.visibility = QUIETO ? 'hidden' : '');
  }
  controles(document.getElementById('ctl-ap'), A, correr);
  const imgs = $('img', mesa); let n = imgs.filter(i => !i.complete).length;
  const arrancar = () => {
    correr();
    if (Q.has('seek')) A.vivas.forEach(a => { a.pause(); a.currentTime = +Q.get('seek'); });
  };
  if (!n) arrancar(); else imgs.forEach(i => i.complete || i.addEventListener('load', () => --n || arrancar(), { once: true }));
})();

/* 2. La ruta: tres pantallas en escalera y los toques en orden ---------------- */
(() => {
  const caja = document.getElementById('ruta'), p = pieza();
  cuandoVisible(caja, () => {
    $('.ruta figure', caja).forEach((f, i) => p.an(f, sube(48), 900, i * 120));
    $('.marca', caja).forEach((m, i) => p.an(m, [{ opacity: 0, transform: 'scale(1.15)' }, { opacity: 1, transform: 'none' }], 500, 700 + i * 300));
  });
})();

/* 3. Las tres zonas: cotas trazadas en orden ----------------------------------- */
(() => {
  const caja = document.getElementById('zonas'), p = pieza();
  cuandoVisible(caja, () => $('.zonas li', caja).forEach((li, i) => p.an(li, [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], 700, 200 + i * 280)));
})();

/* 4. La fórmula: puntos y notas en orden ---------------------------------------- */
(() => {
  const caja = document.getElementById('formula'), p = pieza();
  cuandoVisible(caja, () => {
    $('.cota', caja).forEach((c, i) => p.an(c, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], 500, 300 + i * 280));
    $('.notas li', caja).forEach((l, i) => p.an(l, sube(12), 600, 380 + i * 280));
  }, .4);
})();

/* 5. Las mismas piezas: se resaltan a la vez en los tres ----------------------- */
(() => {
  const caja = document.getElementById('piezas'), p = pieza();
  const ops = $('input[name=pieza]', caja), rollos = $('.rollo', caja);
  let actual = null;
  function mostrar(cual, delay = 0) {
    rollos.forEach(r => {
      const baja = +(r.dataset[cual] || 0) * r.offsetWidth / 375;
      const desde = r.dataset.baja || 0;
      p.an(r, [{ transform: `translateY(${-desde}px)` }, { transform: `translateY(${-baja}px)` }], 1100, delay, PAREJO);
      r.dataset.baja = baja;
      $('.ven', r).forEach(v => {
        const es = v.classList.contains(cual), era = actual && v.classList.contains(actual);
        if (es) p.an(v, [{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }], 550, delay + 500 + ($('.ven.' + cual, r).indexOf(v)) * 50);
        else if (era) p.an(v, sale, 250, delay);
      });
    });
    actual = cual;
    ops.forEach(o => o.checked = o.value === cual);
  }
  function correr() {
    p.limpiar(); actual = null; rollos.forEach(r => r.dataset.baja = 0);
    if (QUIETO) return mostrar('fila');
    mostrar('tarjeta', 0);
    setTimeout(() => mostrar('bloque'), 2300);
    setTimeout(() => mostrar('fila'), 4600);
  }
  let auto = [];
  const correrAuto = () => { auto.forEach(clearTimeout); auto = []; const st = window.setTimeout; window.setTimeout = (f, t) => { const id = st(f, t); auto.push(id); return id; }; correr(); window.setTimeout = st; };
  ops.forEach(o => o.addEventListener('change', () => { auto.forEach(clearTimeout); auto = []; p.vivas.forEach(a => a.finish()); mostrar(o.value); }));
  rollos.forEach(r => r.classList.add('mueve'));
  controles(document.getElementById('ctl-piezas'), p, correrAuto);
  cuandoVisible(caja, correrAuto, .4);
})();

/* 6. La secuencia de Elegidos ----------------------------------------------------- */
(() => {
  const caja = document.getElementById('flujo'), p = pieza();
  cuandoVisible(caja, () => $('.pasos figure', caja).forEach((f, i) => p.an(f, sube(36), 800, i * 160)), .25);
})();

/* 7. El contraste: las barras crecen hasta su valor ------------------------------- */
(() => {
  const caja = document.getElementById('contraste'), p = pieza();
  cuandoVisible(caja, () => $('.barra i', caja).forEach((b, i) => p.an(b, [{ transform: 'scaleX(0)' }, { transform: 'none' }], 1000, 200 + i * 200)), .4);
})();

// Revisión: ?seek=ms congela todas las piezas en ese instante.
if (Q.has('seek')) setInterval(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = +Q.get('seek'); }), 50);
