/* Caso Mercado Pago POS · lenguaje "Desglose": la cifra se parte en sus piezas y vuelve a sumar.
   Sin dependencias. Con ?capture=1 o movimiento reducido, todo queda en su estado final. */
(() => {
'use strict';

const Q = new URLSearchParams(location.search);
const CAPTURA = Q.has('capture');
const REDUCIDO = CAPTURA || Q.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const SOPORTA = CSS.supports('animation-timing-function', 'linear(0, 1)');

/* Resorte físico (masa 1, rigidez k, amortiguación c) convertido a una curva linear() de CSS. */
function resorte(k, c) {
  let x = 0, v = 0, t = 0;
  const dt = 1 / 1000, muestras = [];
  while (t < 4) {
    const a = -k * (x - 1) - c * v;
    v += a * dt; x += v * dt; t += dt;
    muestras.push(x);
    if (t > .05 && Math.abs(x - 1) < .0005 && Math.abs(v) < .005) break;
  }
  const n = 48, pts = [];
  for (let i = 0; i <= n; i++)
    pts.push(+muestras[Math.min(muestras.length - 1, Math.round(i / n * (muestras.length - 1)))].toFixed(4));
  pts[n] = 1;
  return { ease: `linear(${pts.join(',')})`, ms: t * 1000, pts };
}

/* Lenguaje del caso: firme, sin rebote, porque todo es dinero. */
const L = { mov: resorte(330, 36), pop: resorte(420, 40), escala: .85, stagger: 45, tope: 540,
  dur: { ui: 180, onda: 1100, trazo: 1100, pista: 800 } };
const curva = t => t === 'pop' ? (SOPORTA ? L.pop.ease : 'cubic-bezier(.2,.9,.3,1)')
                                : (SOPORTA ? L.mov.ease : 'cubic-bezier(.22,1,.36,1)');
let vistos = new WeakSet();
const fillDe = el => vistos.has(el) ? 'forwards' : (vistos.add(el), 'both');
const anim = (el, kf, o = {}) => {
  const tipo = o.easing || 'mov';
  const op = Object.assign({ duration: tipo === 'pop' ? L.pop.ms : L.mov.ms, fill: fillDe(el) }, o);
  op.easing = curva(tipo);
  op.duration *= L.escala;
  if (op.delay) op.delay *= L.escala;
  if (REDUCIDO) { op.duration = 1; op.delay = 0; }
  return el.animate(kf, op);
};
const espera = ms => new Promise(r => setTimeout(r, REDUCIDO ? 0 : ms * L.escala));
/* Latencia simulada del lector: no es movimiento, se respeta también con movimiento reducido. */
const latencia = ms => new Promise(r => setTimeout(r, ms));
const escalonar = i => Math.min(i * L.stagger, L.tope);
const limpiar = raiz => { raiz.getAnimations({ subtree: true }).forEach(a => a.cancel()); vistos = new WeakSet(); };

/* ---------- Cuentas ---------- */
const num = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const pesos = n => '$' + num(n);
function cuentas(S) {
  const total = S.monto;
  const iva = S.iva === 'propio' ? Math.min(S.propio || 0, total) : Math.round(total - total / (1 + S.iva / 100));
  const com = Math.round(total * .0329), fijo = 800, ivaT = total > 0 ? Math.round((com + fijo) * .19) : 0;
  return { total, iva, sub: total - iva, com, fijo, ivaT };
}
const textoIva = (S, c) => S.iva === 'propio' ? `Impuestos incluidos (${pesos(c.iva)})` : `IVA incluido ${S.iva}% (${pesos(c.iva)})`;
const textoTarifa = c => `Tu tarifa por esta venta ${pesos(c.com)} + ${pesos(c.fijo)} + ${pesos(c.ivaT)} IVA (19%)`;

/* ---------- Íconos ---------- */
const svg = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICO = {
  atras: svg('<path d="M15 5l-7 7 7 7"/>', 2.2),
  cerrar: svg('<path d="M6 6l12 12M18 6L6 18"/>', 2.2),
  borrar: svg('<path d="M8.5 5H20v14H8.5L2.5 12z"/><path d="M11.5 9.5l5 5m0-5l-5 5"/>', 1.6),
  chev: svg('<path d="M9 5l7 7-7 7"/>'),
  usuario: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', 1.8),
  ayuda: svg('<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6"/><path d="M12 17h.01"/>', 1.8),
  alerta: svg('<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4.5M12 17.6h.01"/>', 1.8),
  ok: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.6),
  pesos: svg('<circle cx="12" cy="12" r="9"/><path d="M14.8 9.3c-.4-1-1.5-1.6-2.8-1.6-1.6 0-2.8.8-2.8 2.1 0 2.9 5.8 1.5 5.8 4.4 0 1.3-1.3 2.2-3 2.2-1.4 0-2.6-.7-3-1.8M12 6v1.7M12 16.4V18"/>', 1.7),
  calculadora: svg('<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3.5" rx=".5"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 16.5h.01M12 16.5h.01M15.5 16.5h.01"/>', 1.7),
  metricas: svg('<rect x="3.5" y="4.5" width="17" height="15" rx="1"/><path d="M9.5 4.5v15M15 4.5v15M9.5 11.5H15M15 9h5.5"/>', 1.7),
  costos: svg('<rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M5.5 9.5v5M18.5 9.5v5"/>', 1.7),
  mas: svg('<path d="M12 4.5v15M4.5 12h15"/>', 1.7),
  bajar: svg('<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>', 1.9)
};

let qrCache = '';
function qr() {
  if (qrCache) return qrCache;
  const n = 25; let s = 11, r = '';
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const ojo = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7" fill="#333"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3" fill="#333"/>`;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const enOjo = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
    if (!enOjo && rnd() > .5) r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  }
  return (qrCache = `<svg viewBox="-1 -1 ${n + 2} ${n + 2}" shape-rendering="crispEdges" role="img" aria-label="Código QR del comprobante"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#fff"/><g fill="#333">${r}</g>${ojo(0, 0)}${ojo(n - 7, 0)}${ojo(0, n - 7)}</svg>`);
}

/* ---------- Pantallas del producto, reconstruidas del Figma ---------- */
const barra = () => `<div class="estado-barra" aria-hidden="true"><span>9:41</span><i>
<svg viewBox="0 0 18 12" style="width:calc(17*var(--u))"><rect x="0" y="8" width="3" height="4" rx="1" fill="#fff"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#fff"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#fff"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#fff"/></svg>
<svg viewBox="0 0 26 12" style="width:calc(25*var(--u))"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="#fff" stroke-opacity=".55"/><rect x="2" y="2" width="19" height="8" rx="1.8" fill="#fff"/><rect x="24" y="4" width="2" height="4" rx="1" fill="#fff" fill-opacity=".55"/></svg></i></div>`;
const cab = (t, atras, ayuda) => `<div class="cab">${atras ? `<button type="button" data-ir="${atras}" data-dir="-1" aria-label="Volver">${ICO.atras}</button>` : '<span></span>'}<span>${t}</span>${ayuda ? `<span style="display:grid;place-items:center" title="¿Necesitas ayuda?">${ICO.ayuda}</span>` : '<span></span>'}</div>`;
const teclas = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'borrar', '0', '00'];

function pantalla(v, S) {
  const c = cuentas(S);
  const filas = `<div class="filas"><div><span>${S.desc || 'Venta'}</span><span>${pesos(c.sub)}</span></div><div><span>Impuestos</span><span>${pesos(c.iva)}</span></div><div class="tot"><span>Total</span><span>${pesos(c.total)}</span></div><div class="tarifa-fila"><span>Tu tarifa por esta venta</span><span>${pesos(c.com)} + ${pesos(c.fijo)} + ${pesos(c.ivaT)} IVA</span></div></div>`;
  switch (v) {
    case 'inicio': {
      const movs = [];
      if (S.ultimo) movs.push(`<div class="mov nuevo"><i>${ICO.bajar}</i><div><small>Cobro POS</small><b>${S.ultimo.desc}</b></div><em>15/01/2024<br>${'$ ' + num(S.ultimo.total)}</em></div>`);
      while (movs.length < 3) movs.push(`<div class="mov"><i>${ICO.bajar}</i><div><small>Cobro POS</small><b>Café y torta</b></div><em>01/01/2024<br>$ 34.000</em></div>`);
      return `${barra()}<div class="cab inicio"><div class="saludo"><span class="avatar">${ICO.usuario}</span>Hola, Laura</div></div>
<div class="cuerpo-app" style="gap:calc(12*var(--u))">
<div class="tarjeta-app saldo"><small>Tu saldo es</small><strong>$ 1´234.567</strong><span class="b-app sec" style="display:grid;place-items:center">Retirar dinero</span></div>
<div class="tarjeta-app atajos" aria-hidden="true"><span><i>${ICO.pesos}</i>Cobrar</span><span><i>${ICO.calculadora}</i>Simulador</span><span><i>${ICO.metricas}</i>Métricas</span><span><i>${ICO.costos}</i>Costos</span><span><i>${ICO.mas}</i>Más</span></div>
<button type="button" class="b-app" data-ir="monto" data-objetivo>Cobrar con POS</button>
<div class="tarjeta-app mov-lista"><div class="mov-cab"><h3>Tus últimas transacciones</h3><span>Ver más</span></div>${movs.join('')}</div></div>`;
    }
    case 'monto':
      return `${barra()}${cab('Cobrar con POS', 'inicio')}
<div class="cuerpo-app"><div class="monto">
<p class="pide">Escribe el monto que vas a cobrar</p>
<p class="cifra-app"><small>$</small><span data-monto>${num(S.monto)}</span></p>
<p class="iva"><span data-iva>${textoIva(S, c)}</span><button type="button" data-accion="hoja">Editar</button></p>
<p class="tarifa-app" data-tarifa>${textoTarifa(c)}</p></div>
<div class="campo"><label for="desc-${S.id}">Descripción</label><input id="desc-${S.id}" data-desc value="${S.desc}" placeholder="Ej: camisa" autocomplete="off"></div>
<p class="radio-app">Es una compra de mercado libre</p>
<div class="teclado" role="group" aria-label="Teclado numérico">${teclas.map(t => t === 'borrar'
        ? `<button type="button" data-tecla="borrar" aria-label="Borrar">${ICO.borrar}</button>`
        : `<button type="button" data-tecla="${t}">${t}</button>`).join('')}</div></div>
<div class="pie-app"><button type="button" class="b-app" data-accion="continuar-monto" ${S.monto ? '' : 'disabled'}>Continuar</button></div>
${S.hoja ? hojaIva(S) : ''}`;
    case 'detalle':
      return `${barra()}${cab('Cobrar con POS', 'monto')}
<div class="cuerpo-app"><div class="detalle"><h3>Detalle de la transacción</h3><p class="lbl">Monto a cobrar</p>
<p class="cifra-app" data-cifra><small>$</small>${num(c.total)}</p>${filas}</div></div>
<div class="pie-app"><button type="button" class="b-app" data-accion="cobrar">Cobrar</button><button type="button" class="b-app sec" data-ir="monto" data-dir="-1">Corregir</button></div>`;
    case 'conectar': {
      let abajo;
      if (S.conectado) abajo = '<p>Mercado Pago POS 1234</p>';
      else if (S.encontrado) abajo = `<div class="lista-disp"><button type="button" data-disp aria-pressed="${S.disp}">Mercado Pago POS 1234</button></div>`;
      else abajo = '<p>Buscando dispositivo por bluetooth...</p>';
      return `${barra()}${cab('Conectar dispositivo', 'detalle', true)}
<div class="centro-app"><div class="lector" data-lector><span class="ondas"></span><span class="ondas"></span></div>
<h3>${S.conectado ? 'Conectado correctamente' : 'Selecciona el dispositivo'}</h3>${abajo}</div>
<div class="pie-app">${S.conectado ? '' : `<button type="button" class="b-app" data-accion="conectar" ${S.disp ? '' : 'disabled'}>Continuar</button>`}</div>`;
    }
    case 'tarjeta':
      return `${barra()}${cab('Ingreso de tarjeta', 'detalle', true)}
<div class="centro-app"><div class="lector" style="margin-top:calc(40*var(--u))"><span class="tarjeta-fis" data-tarjeta ${S.leyendo ? 'style="transform:translateY(calc(34*var(--u)))"' : ''}></span></div>
${S.leyendo ? '<h3>Leyendo tarjeta ...</h3><p>Por favor no la retires</p>' : '<h3 style="font-size:calc(19*var(--u))">Acerca, inserta o desliza la tarjeta en tu dispositivo POS</h3>'}</div>`;
    case 'cuotas':
    case 'cuenta': {
      const credito = v === 'cuotas';
      const ops = credito
        ? [1, 3, 6, 9, 12, 18, 24].map(n => `<button type="button" data-cuotas="${n}"><span>${n} ${n > 1 ? 'cuotas' : 'cuota'} de ${pesos(c.total / n)}</span>${ICO.chev}</button>`)
        : ['Ahorros', 'Corriente'].map(n => `<button type="button" data-cuenta="${n}"><span>${n}</span>${ICO.chev}</button>`);
      return `${barra()}${cab('Cobrar con POS', 'tarjeta')}
<div class="cuerpo-app"><div class="resumen"><span>Tarjeta de ${credito ? 'crédito' : 'débito'}</span><span><small>Monto a cobrar</small><strong data-cifra>$ ${num(c.total)}</strong></span></div>
<p class="titulo-lista">${credito ? 'Selecciona el número de cuotas' : 'Selecciona el tipo de cuenta'}</p>
<div class="filas-op">${ops.join('')}</div></div>`;
    }
    case 'firma':
      return `<div class="apaisado">${cab('Firma digital', 'cuotas')}
<div class="lienzo-firma" data-firma><div class="guia"></div><p>Firma del titular de la tarjeta</p>
<svg viewBox="0 0 720 250" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="" fill="none" stroke="#0A0080" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div>
<div class="pie-app"><button type="button" class="b-app sec" data-accion="borrar-firma">Borrar</button><button type="button" class="b-app" data-accion="firmar" ${S.firmado ? '' : 'disabled'}>Confirmar</button></div></div>`;
    case 'error':
      return `${barra()}${cab('Proceso de cobro', 'tarjeta', true)}
<div class="centro-app"><span class="error-ico">${ICO.alerta}</span><h3>Ocurrió un error</h3></div>
<div class="pie-app"><button type="button" class="b-app" data-accion="reintentar">Reintentar</button></div>`;
    case 'exito':
      return `${barra()}<div class="cab"><button type="button" data-accion="fin" aria-label="Cerrar">${ICO.cerrar}</button><span>¡Pago exitoso!</span><span></span></div>
<div class="cuerpo-app" style="padding-top:calc(10*var(--u))"><div class="detalle" style="margin:0 calc(-16*var(--u))"><h3>Detalle de la transacción</h3>
<p class="cifra-app" style="margin-top:calc(10*var(--u))"><small>$</small>${num(c.total)}</p>${filas}
<div class="aprobada"><span>Transacción aprobada</span><span>ID#23456789 | 15 de enero</span></div></div>
<div class="qr-caja" data-qr>${qr()}<p>Escanea para compartir comprobante, o comparte vía:</p><div class="vias"><span>Teléfono</span><span>Correo</span></div></div></div>
<div class="pie-app"><button type="button" class="b-app" data-accion="fin">Finalizar</button></div>`;
  }
  return '';
}

function hojaIva(S) {
  const op = (val, txt) => `<label><input type="radio" name="iva-${S.id}" value="${val}" ${String(S.iva) === String(val) ? 'checked' : ''}>${txt}</label>`;
  return `<div class="velo" data-accion="cerrar-hoja"></div>
<div class="hoja-app" role="dialog" aria-modal="true" aria-label="Impuestos de la venta"><p>Selecciona la opción de impuestos que incluiste en la venta</p>
<div class="opciones">${op(19, '19%')}${op(5, '5%')}${op(0, '0%')}${op('propio', `$ <input class="propio" data-propio inputmode="numeric" aria-label="Valor de impuestos" value="${S.propio || ''}">`)}</div>
<button type="button" class="b-app" data-accion="cerrar-hoja">Continuar</button></div>`;
}

const estadoBase = id => ({ id, v: 'inicio', monto: 0, iva: 19, propio: 0, desc: 'Café y torta', hoja: false,
  encontrado: false, disp: false, conectado: false, leyendo: false, tarjeta: null, firmado: false, ultimo: null });

/* Pinta una pantalla quieta (apertura, estados, tarjeta). */
function pintarQuieta(app, v, extra = {}) {
  const S = Object.assign(estadoBase(app.dataset.id || 'q'), extra);
  app.innerHTML = `<div class="vista" data-v="${v}">${pantalla(v, S)}</div>`;
  app.inert = true;
  app.setAttribute('aria-hidden', 'true');
  return app.firstElementChild;
}

/* ---------- Pieza: el monto que se desglosa (apertura) ---------- */
function piezaFirma(raiz) {
  const total = raiz.querySelector('.total');
  const filas = [...raiz.querySelectorAll('.partes > div')];
  const chips = [...raiz.querySelectorAll('.tarifa dd span')];
  const tocar = () => {
    limpiar(raiz);
    const base = total.getBoundingClientRect();
    filas.forEach((f, i) => {
      const dy = base.top + base.height * .5 - f.getBoundingClientRect().top;
      anim(f, [{ transform: `translateY(${dy}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { delay: 160 + escalonar(i) });
    });
    chips.forEach((c, i) => anim(c, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { easing: 'pop', delay: 520 + escalonar(i) }));
  };
  raiz.querySelector('[data-repetir]')?.addEventListener('click', tocar);
  return tocar;
}

/* ---------- Pieza: A contra B con descarte ---------- */
const CRITERIOS = {
  comprobante: {
    a: { h: 'Pedir el correo o el teléfono del cliente', m: 'Enviar comprobante a<div class="campo-mini">Correo o teléfono del cliente</div>', r: 'Escribir los datos del cliente mientras atiende es tedioso y propenso a errores.' },
    b: { h: 'Un QR que el cliente escanea', m: () => `<div class="qr-mini">${qr()}<div>Escanea para compartir comprobante<div class="fila" style="border:0;padding-top:.5rem"><span>Teléfono</span><span>Correo</span></div></div></div>`, r: 'El teléfono y el correo quedan como segunda opción.' }
  },
  iva: {
    a: { h: 'Cobrar solo el total', m: '<div class="grande">$123.000</div><div class="fila"><span>IVA</span><span>lo calcula el vendedor</span></div>', r: 'El vendedor calculaba el IVA por su cuenta.' },
    b: { h: 'El IVA dentro del monto', m: '<div class="grande" data-total>$123.000</div><div class="fila" data-parte><span>Subtotal</span><span>$103.361</span></div><div class="fila" data-parte><span>IVA incluido 19%</span><span>$19.639</span></div>', r: 'Por defecto 19 %, con 5 %, 0 % o un porcentaje propio.' }
  },
  cuotas: {
    a: { h: 'Cuotas que repiten el total', m: '<div class="fila"><span>1x</span><span>$ 123.000</span></div><div class="fila"><span>2x</span><span>$ 123.000</span></div><div class="fila"><span>3x</span><span>$ 123.000</span></div><div class="fila"><span>4x</span><span>$ 123.000</span></div>', r: 'Cada opción repetía el total de la compra.' },
    b: { h: 'El valor de cada cuota', m: '<div class="grande" data-total>$123.000</div><div class="fila" data-parte><span>3 cuotas de</span><span>$41.000</span></div><div class="fila" data-parte><span>6 cuotas de</span><span>$20.500</span></div><div class="fila" data-parte><span>12 cuotas de</span><span>$10.250</span></div><div class="fila" data-parte><span>24 cuotas de</span><span>$5.125</span></div>', r: 'Dice cuánto paga el cliente por cuota.' }
  }
};
function piezaAB(raiz) {
  const mesa = raiz.querySelector('.ab-mesa');
  const tabs = [...raiz.querySelectorAll('[role="tab"]')];
  let actual = 'comprobante';
  const pintar = clave => {
    const k = CRITERIOS[clave];
    const html = (o, tipo) => `<div class="op ${tipo}"><span class="eti">${tipo === 'elegida' ? 'Elegida' : 'Descartada'}</span><h3>${o.h}</h3><div class="muestra">${typeof o.m === 'function' ? o.m() : o.m}</div><p class="razon">${o.r}</p></div>`;
    mesa.innerHTML = html(k.a, 'descartada') + html(k.b, 'elegida');
  };
  const jugar = async clave => {
    actual = clave;
    tabs.forEach(t => { const si = t.dataset.criterio === clave; t.setAttribute('aria-selected', String(si)); t.tabIndex = si ? 0 : -1; if (si) mesa.setAttribute('aria-labelledby', t.id); });
    limpiar(mesa);
    pintar(clave);
    const [a, b] = mesa.children;
    [a, b].forEach((op, i) => anim(op, [{ opacity: 0 }, { opacity: 1 }], { duration: L.dur.ui * 1.5, delay: escalonar(i) }));
    const razones = [a.querySelector('.razon'), b.querySelector('.razon')];
    razones.forEach(r => anim(r, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }));
    const partes = [...b.querySelectorAll('[data-parte]')];
    partes.forEach(p => anim(p, [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }));
    await espera(400);
    if (actual !== clave) return;
    /* La descartada baja a la bandeja; la elegida sube al centro. */
    const apilado = matchMedia('(max-width: 760px)').matches;
    anim(a, [{ transform: 'none' }, { transform: `translateY(${apilado ? 6 : 18}px) scale(.97)` }]);
    anim(b, [{ transform: 'none' }, { transform: `translateY(${apilado ? -2 : -6}px)` }]);
    const total = b.querySelector('[data-total]');
    if (total) {
      const base = total.getBoundingClientRect();
      partes.forEach((p, i) => {
        const dy = base.top + base.height / 2 - p.getBoundingClientRect().top - p.offsetHeight / 2;
        anim(p, [{ opacity: 0, transform: `translateY(${dy}px)` }, { opacity: 1, transform: 'none' }], { delay: 120 + escalonar(i) });
      });
    }
    razones.forEach((r, i) => anim(r, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { easing: 'pop', delay: 380 + escalonar(i) }));
  };
  tabs.forEach(t => t.addEventListener('click', () => jugar(t.dataset.criterio)));
  raiz.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || !e.target.matches('[role="tab"]')) return;
    e.preventDefault();
    const i = tabs.indexOf(e.target), n = tabs.length;
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
    tabs[j].focus(); jugar(tabs[j].dataset.criterio);
  });
  raiz.querySelector('[data-repetir]').addEventListener('click', () => jugar(actual));
  pintar(actual);
  return () => jugar(actual);
}

/* ---------- Pieza: prototipo navegable ---------- */
const PASOS = {
  inicio: 'Toca Cobrar con POS.',
  monto: 'Escribe un monto con el teclado. Editar cambia el IVA.',
  detalle: 'Revisa el detalle y toca Cobrar.',
  conectar: 'Elige el lector y toca Continuar.',
  tarjeta: 'Simula la tarjeta en el lector con los botones de abajo.',
  cuotas: 'Elige las cuotas: se calculan con tu monto.',
  cuenta: 'Elige el tipo de cuenta.',
  firma: 'Firma con el dedo o el mouse, o usa la firma de ejemplo.',
  error: 'La lectura falló. Toca Reintentar.',
  exito: 'El cliente escanea el QR para recibir su comprobante. Finalizar te lleva al inicio.'
};
function piezaPrototipo(raiz) {
  const app = raiz.querySelector('.app');
  const tel = raiz.querySelector('.tel');
  const escena = raiz.querySelector('.proto-escena');
  const paso = raiz.querySelector('[data-paso]');
  const sims = [...raiz.querySelectorAll('[data-sim]')];
  const pista = raiz.querySelector('.pista');
  const calc = raiz.querySelector('[data-calculo]');
  let S = estadoBase('p');
  let girado = false, tocado = false;
  const vista = () => app.lastElementChild;

  const calculo = () => {
    const c = cuentas(S);
    calc.innerHTML = `<div><dt>Monto</dt><dd>${pesos(c.total)}</dd></div>`
      + `<div><dt>Subtotal</dt><dd>${pesos(c.sub)}</dd></div>`
      + `<div><dt>${S.iva === 'propio' ? 'Impuestos incluidos' : `IVA incluido ${S.iva} %`}</dt><dd>${pesos(c.iva)}</dd></div>`
      + `<div><dt>Tarifa de la venta</dt><dd>${pesos(c.com)} + ${pesos(c.fijo)} + ${pesos(c.ivaT)} IVA</dd></div>`;
  };
  const enfocar = (el, v) => {
    if (v === 'tarjeta') return sims.find(b => !b.disabled)?.focus({ preventScroll: true });
    if (v === 'firma') return raiz.querySelector('[data-sim="firma"]').focus({ preventScroll: true });
    const t = el.querySelector('[data-objetivo], .filas-op button, [data-disp], .teclado button, .pie-app button:not([disabled])')
      || el.querySelector('button:not([disabled])');
    (t || app).focus({ preventScroll: true });
  };
  const panel = () => {
    paso.textContent = PASOS[S.v] || '';
    sims.forEach(b => {
      const tipo = b.dataset.sim;
      b.disabled = tipo === 'firma' ? !(S.v === 'firma' && !S.firmado) : !(S.v === 'tarjeta' && !S.leyendo);
    });
  };

  /* En pantallas angostas el teléfono no gira: la firma se hace en vertical, a un tamaño usable con el dedo. */
  const angosta = matchMedia('(max-width: 760px)');
  const girar = async aHorizontal => {
    if (angosta.matches) aHorizontal = false;
    if (girado === aHorizontal) return;
    girado = aHorizontal;
    const s = Math.min(1, (escena.clientWidth - 48) / tel.offsetHeight, (escena.clientHeight - 48) / tel.offsetWidth);
    const a = 'rotate(0deg) scale(1)', b = `rotate(-90deg) scale(${s.toFixed(3)})`;
    tel.getAnimations().forEach(x => x.cancel());
    tel.animate([{ transform: aHorizontal ? a : b }, { transform: aHorizontal ? b : a }],
      { duration: REDUCIDO ? 1 : L.mov.ms * L.escala, easing: curva('mov'), fill: 'forwards' });
  };

  const ir = (v, dir = 1, foco = false) => {
    const vieja = vista();
    const conFoco = app.contains(document.activeElement);
    if (vieja) vieja.inert = true;
    S.v = v;
    const nueva = document.createElement('div');
    nueva.className = 'vista'; nueva.dataset.v = v;
    nueva.innerHTML = pantalla(v, S);
    app.appendChild(nueva);
    if (vieja && vieja !== nueva) {
      if (v === 'firma' || vieja.dataset.v === 'firma') {
        anim(nueva, [{ opacity: 0 }, { opacity: 1 }], { duration: L.mov.ms * .7 });
        anim(vieja, [{ opacity: 1 }, { opacity: 0 }], { duration: L.mov.ms * .55 }).finished.then(() => vieja.remove(), () => vieja.remove());
      } else {
        anim(nueva, [{ transform: `translateX(${dir * 100}%)` }, { transform: 'translateX(0)' }]);
        anim(vieja, [{ transform: 'translateX(0)', opacity: 1 }, { transform: `translateX(${-dir * 30}%)`, opacity: .3 }], { duration: L.mov.ms * .8 })
          .finished.then(() => vieja.remove(), () => vieja.remove());
      }
    }
    alEntrar(v, nueva);
    panel();
    calculo();
    if (conFoco || foco) enfocar(nueva, v);
  };

  const rehacer = () => {
    const el = vista(), habia = app.contains(document.activeElement);
    el.innerHTML = pantalla(S.v, S);
    if (habia) enfocar(el, S.v);
    return el;
  };

  async function alEntrar(v, el) {
    girar(v === 'firma');
    if (v === 'conectar' && !S.encontrado) {
      el.querySelectorAll('.ondas').forEach((o, i) => anim(o, [{ opacity: .9, transform: 'scale(.7)' }, { opacity: 0, transform: 'scale(1.25)' }], { duration: L.dur.onda, iterations: 2, delay: i * 450, easing: 'mov', fill: 'none' }));
      await latencia(1700);
      if (S.v !== 'conectar') return;
      S.encontrado = true;
      const nuevo = rehacer().querySelector('.lista-disp');
      if (nuevo) anim(nuevo, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { easing: 'pop' });
    }
    if (v === 'cuotas' || v === 'cuenta') {
      /* Desglose: las opciones salen del monto a cobrar. */
      const total = el.querySelector('[data-cifra]').getBoundingClientRect();
      [...el.querySelectorAll('.filas-op button')].forEach((b, i) => {
        const dy = total.top - b.getBoundingClientRect().top;
        anim(b, [{ opacity: 0, transform: `translateY(${dy * .35}px)` }, { opacity: 1, transform: 'none' }], { delay: 140 + escalonar(i) });
      });
    }
    if (v === 'firma') prepararFirma(el);
    if (v === 'exito') {
      /* Desglose: las filas del comprobante salen de la cifra cobrada. */
      const cifra = el.querySelector('.detalle .cifra-app').getBoundingClientRect();
      const filas = [...el.querySelectorAll('.filas > div, .aprobada, [data-qr]')];
      filas.forEach((f, i) => {
        const dy = cifra.top + cifra.height / 2 - f.getBoundingClientRect().top - f.offsetHeight / 2;
        anim(f, [{ opacity: 0, transform: `translateY(${(dy * .35).toFixed(1)}px)` }, { opacity: 1, transform: 'none' }], { delay: 160 + escalonar(i) });
      });
    }
  }

  function prepararFirma(el) {
    const zona = el.querySelector('[data-firma]'), lienzo = zona.querySelector('svg'), trazo = lienzo.querySelector('path');
    const ok = el.querySelector('[data-accion="firmar"]'), guia = zona.querySelector('p');
    let d = '', activo = false, largo = 0, ult = null;
    const punto = e => {
      const p = lienzo.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
      const m = lienzo.getScreenCTM(); return m ? p.matrixTransform(m.inverse()) : p;
    };
    zona.addEventListener('pointerdown', e => {
      activo = true; zona.setPointerCapture(e.pointerId);
      const p = punto(e); ult = p; d += `M${p.x.toFixed(1)} ${p.y.toFixed(1)}`; trazo.setAttribute('d', d); guia.hidden = true;
    });
    zona.addEventListener('pointermove', e => {
      if (!activo) return;
      const p = punto(e); largo += Math.hypot(p.x - ult.x, p.y - ult.y); ult = p;
      d += `L${p.x.toFixed(1)} ${p.y.toFixed(1)}`; trazo.setAttribute('d', d);
      if (largo > 80 && !S.firmado) { S.firmado = true; ok.disabled = false; panel(); }
    });
    ['pointerup', 'pointercancel'].forEach(t => zona.addEventListener(t, () => { activo = false; }));
    el.borrarFirma = () => { d = ''; largo = 0; trazo.setAttribute('d', ''); guia.hidden = false; S.firmado = false; ok.disabled = true; panel(); };
    el.firmaEjemplo = () => {
      d = 'M112 176 C128 128 150 72 166 80 C181 90 152 168 141 190 C172 142 204 120 214 139 C221 154 204 174 215 177 C231 180 249 131 262 135 C272 139 258 174 270 175 C285 176 300 141 312 143 C322 146 310 171 322 171 C336 171 351 150 359 121 C366 96 371 80 364 86 C352 96 350 160 358 175 C366 189 394 150 409 148 C424 146 414 175 430 174 C452 172 470 150 492 151 C524 152 566 163 624 139';
      trazo.setAttribute('d', d); guia.hidden = true; S.firmado = true; ok.disabled = false; panel();
      if (raiz.contains(document.activeElement) || document.activeElement === document.body) ok.focus({ preventScroll: true });
      const L1 = trazo.getTotalLength();
      trazo.style.strokeDasharray = L1;
      anim(trazo, [{ strokeDashoffset: L1 }, { strokeDashoffset: 0 }], { duration: L.dur.trazo, fill: 'none' }).finished.then(() => { trazo.style.strokeDasharray = ''; }, () => {});
    };
  }

  const actualizarMonto = () => {
    const el = vista(), c = cuentas(S);
    el.querySelector('[data-monto]').textContent = num(S.monto);
    el.querySelector('[data-iva]').textContent = textoIva(S, c);
    el.querySelector('[data-tarifa]').textContent = textoTarifa(c);
    el.querySelector('[data-accion="continuar-monto"]').disabled = !S.monto;
    calculo();
  };

  const abrirHoja = () => {
    S.hoja = true;
    const el = vista();
    el.insertAdjacentHTML('beforeend', hojaIva(S));
    const velo = el.querySelector('.velo'), hoja = el.querySelector('.hoja-app');
    [...el.children].forEach(n => { if (n !== velo && n !== hoja) n.inert = true; });
    anim(velo, [{ opacity: 0 }, { opacity: 1 }], { duration: L.dur.ui, easing: 'pop' });
    anim(hoja, [{ transform: 'translateY(100%)' }, { transform: 'none' }], { easing: 'pop' });
    hoja.querySelector('input:checked')?.focus({ preventScroll: true });
  };
  const cerrarHoja = () => {
    S.hoja = false;
    const el = vista(), velo = el.querySelector('.velo'), hoja = el.querySelector('.hoja-app');
    if (!hoja) return;
    [...el.children].forEach(n => { n.inert = false; });
    hoja.inert = true;
    actualizarMonto();
    anim(velo, [{ opacity: 1 }, { opacity: 0 }], { duration: L.dur.ui });
    anim(hoja, [{ transform: 'none' }, { transform: 'translateY(100%)' }], { duration: L.mov.ms * .8 }).finished.then(() => { velo.remove(); hoja.remove(); }, () => { velo.remove(); hoja.remove(); });
    el.querySelector('[data-accion="hoja"]')?.focus({ preventScroll: true });
  };

  const leer = async tipo => {
    if (S.v !== 'tarjeta' || S.leyendo) return;
    const conFoco = raiz.contains(document.activeElement);
    S.leyendo = true; S.tarjeta = tipo;
    if (conFoco) app.focus({ preventScroll: true });
    panel();
    const el = vista(), carta = el.querySelector('[data-tarjeta]');
    await anim(carta, [{ transform: 'none' }, { transform: 'translateY(calc(34 * var(--u)))' }]).finished.catch(() => {});
    if (S.v !== 'tarjeta') return;
    rehacer();
    await latencia(1500);
    if (S.v !== 'tarjeta') return;
    S.leyendo = false;
    ir(tipo === 'falla' ? 'error' : tipo === 'credito' ? 'cuotas' : 'cuenta', 1, conFoco);
  };

  const acciones = {
    'continuar-monto': () => S.monto && ir('detalle'),
    hoja: abrirHoja,
    'cerrar-hoja': cerrarHoja,
    cobrar: () => { S.encontrado = false; S.disp = false; S.conectado = false; ir('conectar'); },
    conectar: async () => {
      const conFoco = app.contains(document.activeElement);
      if (conFoco) app.focus({ preventScroll: true });
      S.conectado = true; const el = rehacer();
      anim(el.querySelector('h3'), [{ opacity: 0 }, { opacity: 1 }], { easing: 'pop' });
      await latencia(1200);
      if (S.v === 'conectar') ir('tarjeta', 1, conFoco);
    },
    reintentar: () => { S.leyendo = false; ir('tarjeta', -1); },
    'borrar-firma': () => vista().borrarFirma?.(),
    firmar: () => S.firmado && ir('exito'),
    fin: () => { S.ultimo = { desc: S.desc || 'Venta', total: S.monto }; const ultimo = S.ultimo; S = estadoBase('p'); S.ultimo = ultimo; ir('inicio', -1); }
  };

  app.addEventListener('click', e => {
    const t = e.target.closest('button, [data-accion]');
    if (!t || !app.contains(t)) return;
    if (!tocado) { tocado = true; pista.getAnimations().forEach(a => a.cancel()); }
    if (t.dataset.tecla) {
      const k = t.dataset.tecla;
      if (k === 'borrar') S.monto = Math.floor(S.monto / 10);
      else if (S.monto < 1e7) S.monto = Math.min(S.monto * (k === '00' ? 100 : 10) + (k === '00' ? 0 : +k), 99999999);
      actualizarMonto(); return;
    }
    if ('disp' in t.dataset) { S.disp = true; t.setAttribute('aria-pressed', 'true'); vista().querySelector('[data-accion="conectar"]').disabled = false; return; }
    if (t.dataset.cuotas) { S.firmado = false; ir('firma'); return; }
    if (t.dataset.cuenta) { ir('exito'); return; }
    if (t.dataset.ir) {
      if (S.v === 'firma' && t.dataset.ir === 'cuotas') { ir('cuotas', -1); return; }
      ir(t.dataset.ir, +(t.dataset.dir || 1)); return;
    }
    acciones[t.dataset.accion]?.();
  });
  app.addEventListener('input', e => {
    if (e.target.matches('[data-desc]')) S.desc = e.target.value.slice(0, 28);
    if (e.target.name?.startsWith('iva-')) { S.iva = e.target.value === 'propio' ? 'propio' : +e.target.value; actualizarMonto(); }
    if (e.target.matches('[data-propio]')) {
      S.propio = +e.target.value.replace(/\D/g, '') || 0; S.iva = 'propio';
      const r = vista().querySelector('input[value="propio"]'); if (r) r.checked = true; actualizarMonto();
    }
  });
  app.addEventListener('keydown', e => {
    if (e.key === 'Escape' && S.hoja) { cerrarHoja(); return; }
    /* En el monto, las teclas numéricas y Retroceso escriben como el teclado de la pantalla. */
    if (S.v !== 'monto' || S.hoja || e.target.matches('input') || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^[0-9]$/.test(e.key)) { e.preventDefault(); if (S.monto < 1e7) S.monto = S.monto * 10 + +e.key; actualizarMonto(); }
    else if (e.key === 'Backspace') { e.preventDefault(); S.monto = Math.floor(S.monto / 10); actualizarMonto(); }
  });
  sims.forEach(b => b.addEventListener('click', () => {
    if (b.dataset.sim === 'firma') { vista().firmaEjemplo?.(); return; }
    leer(b.dataset.sim);
  }));
  raiz.querySelector('[data-reiniciar]').addEventListener('click', () => {
    tel.getAnimations().forEach(a => a.cancel()); girado = false;
    S = estadoBase('p'); app.innerHTML = ''; ir('inicio');
  });

  /* La página trae escrito el inicio para leerse sin JavaScript; aquí se vuelve interactivo. */
  app.innerHTML = ''; app.inert = false; app.removeAttribute('aria-hidden'); app.tabIndex = -1;
  ir('inicio');
  /* Pista: dos pulsos sobre el primer toque, una sola vez. */
  return () => {
    if (tocado || REDUCIDO) return;
    const obj = vista().querySelector('[data-objetivo]');
    if (!obj) return;
    const r = obj.getBoundingClientRect(), re = escena.getBoundingClientRect();
    pista.style.left = `${r.left - re.left + r.width / 2 - 23}px`;
    pista.style.top = `${r.top - re.top + r.height / 2 - 23}px`;
    pista.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: .9, transform: 'scale(1)', offset: .35 }, { opacity: 0, transform: 'scale(1.5)' }],
      { duration: L.dur.pista, delay: 500, easing: curva('mov') });
  };
}

/* ---------- Pieza: estados en ciclo ---------- */
const ESTADOS = [
  ['monto', { monto: 0 }],
  ['conectar', {}],
  ['conectar', { encontrado: true, disp: true }],
  ['conectar', { encontrado: true, conectado: true }],
  ['tarjeta', {}],
  ['tarjeta', { leyendo: true }],
  ['error', {}],
  ['exito', {}]
];
function piezaEstados(raiz) {
  const app = raiz.querySelector('.app');
  const botones = [...raiz.querySelectorAll('[data-estado]')];
  const pausa = raiz.querySelector('[data-pausa]');
  let i = -1, corriendo = false, pausado = false, turno = 0, reanudar = null;
  app.dataset.id = 'e';
  app.setAttribute('aria-hidden', 'true');
  app.innerHTML = '';
  const mostrar = j => {
    i = j;
    botones.forEach((b, k) => k === j ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    const [v, extra] = ESTADOS[j];
    const vieja = app.firstElementChild;
    const S = Object.assign(estadoBase('e'), { monto: 123000 }, extra);
    const nueva = document.createElement('div');
    nueva.className = 'vista'; nueva.innerHTML = pantalla(v, S);
    app.appendChild(nueva); app.inert = true;
    if (vieja) {
      anim(nueva, [{ opacity: 0 }, { opacity: 1 }], { duration: L.mov.ms * .6 });
      anim(vieja, [{ opacity: 1 }, { opacity: 0 }], { duration: L.mov.ms * .6 }).finished.then(() => vieja.remove(), () => vieja.remove());
    }
  };
  const recorrer = async () => {
    const mio = ++turno; corriendo = true; pausado = false; pausa.textContent = 'Pausar'; pausa.setAttribute('aria-pressed', 'false'); pausa.disabled = false;
    for (let j = 0; j < ESTADOS.length; j++) {
      if (mio !== turno) return;
      mostrar(j);
      await espera(1200);
      if (pausado) await new Promise(r => { reanudar = r; });
    }
    if (mio === turno) { corriendo = false; pausa.disabled = true; }
  };
  botones.forEach((b, k) => b.addEventListener('click', () => { turno++; corriendo = false; pausa.disabled = true; mostrar(k); }));
  pausa.addEventListener('click', () => {
    if (!corriendo) return;
    pausado = !pausado; pausa.textContent = pausado ? 'Seguir' : 'Pausar'; pausa.setAttribute('aria-pressed', String(pausado));
    if (!pausado && reanudar) { reanudar(); reanudar = null; }
  });
  raiz.querySelector('[data-repetir]').addEventListener('click', () => { if (reanudar) { reanudar(); reanudar = null; } recorrer(); });
  pausa.disabled = true;
  mostrar(ESTADOS.length - 1);
  return recorrer;
}

/* ---------- Arranque ---------- */
document.querySelectorAll('[data-quieta]').forEach(app => {
  const [v, monto] = app.dataset.quieta.split(':');
  pintarQuieta(app, v, { monto: +(monto || 0) });
});

const piezas = {};
const firma = document.querySelector('[data-pieza="firma"]');
if (firma) piezas.firma = piezaFirma(firma);
const ab = document.querySelector('[data-pieza="ab"]');
if (ab) piezas.ab = piezaAB(ab);
const proto = document.querySelector('[data-pieza="prototipo"]');
if (proto) piezas.prototipo = piezaPrototipo(proto);
const estados = document.querySelector('[data-pieza="estados"]');
if (estados) piezas.estados = piezaEstados(estados);
if (REDUCIDO) {
  /* Movimiento reducido o captura: cada pieza salta a su estado final. */
  Object.values(piezas).forEach(f => f());
} else {
  /* La firma arranca al cargar si se ve en el primer pantallazo; si no (en móvil queda abajo), espera a entrar en vista. */
  const firmaYa = firma && firma.getBoundingClientRect().top < innerHeight * .8;
  if (firmaYa) piezas.firma();
  else firma?.classList.add('espera');
  const io = new IntersectionObserver(ents => ents.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.remove('espera');
    piezas[e.target.dataset.pieza]?.();
  }), { threshold: .4 });
  Object.keys(piezas).filter(k => k !== 'firma' || !firmaYa).forEach(k => io.observe(document.querySelector(`[data-pieza="${k}"]`)));
}
document.documentElement.classList.remove('antes');
window.L = L;
})();
