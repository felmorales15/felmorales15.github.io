/* Chat en vivo: el WhatsApp se usa solo. Un dedo toca, la persona escribe, la hoja de opciones sube y el chat responde.
   Solo se animan transform y opacity. Con movimiento reducido, ?capture=1 o ?reduced=1, cada chat queda quieto y completo. */
(function(){
const QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches||/capture=1|reduced=1/.test(location.search);
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
function resorte(k,c){let x=0,v=0,t=0;const p=[0],dt=1/240;let n=0,fin=0;while(t<2){v+=(k*(1-x)-c*v)*dt;x+=v*dt;t+=dt;if(++n%8===0)p.push(+x.toFixed(4));if(Math.abs(1-x)>.002||Math.abs(v)>.01)fin=p.length}const q=p.slice(0,fin+1);q[q.length-1]=1;return{d:q.length*8/240*1000,e:`linear(${q.join(',')})`}}
const SOP=CSS.supports('animation-timing-function','linear(0,1)');
const MOV=SOP?resorte(170,26):{d:600,e:'cubic-bezier(.16,1,.3,1)'};   /* el hilo sube y la hoja entra */
const POP=SOP?resorte(380,36):{d:420,e:'cubic-bezier(.16,1,.3,1)'};   /* un mensaje aparece */
const IDA='cubic-bezier(.65,0,.35,1)';
let pausa=false;
const vis=new WeakMap(), io='IntersectionObserver' in window?new IntersectionObserver(l=>l.forEach(e=>vis.set(e.target,e.isIntersecting)),{threshold:.35}):null;
const dormir=ms=>new Promise(r=>setTimeout(r,ms));
const ENVIAR='<svg viewBox="0 0 24 24"><path d="M2.01 21 23 12 2.01 3 2 10l15 2-15 2z"/></svg>';

class Chat{
  constructor(fono){this.f=fono;this.p=$('.pant',fono);
    this.p.insertAdjacentHTML('beforeend',`<span class="escribiendo" aria-hidden="true">escribiendo…</span><span class="texto-barra" aria-hidden="true"></span><span class="enviar" aria-hidden="true">${ENVIAR}</span><div class="velo"></div><div class="hoja" aria-hidden="true"><div class="tirador"></div><h3>Selecciona</h3><ul></ul></div><div class="dedo"></div>`);
    this.hilo=$('.hilo',fono);this.esc=$('.escribiendo',fono);this.barra=$('.texto-barra',fono);this.env=$('.enviar',fono);
    this.hoja=$('.hoja',fono);this.velo=$('.velo',fono);this.dedo=$('.dedo',fono);this.turno=0;this.h='2:16 p.m.';
    if(io)io.observe(fono);else vis.set(fono,true)}
  vivo(t){return t===this.turno}
  corta(t){if(t!==undefined&&!this.vivo(t))throw 0}
  /* Espera que solo corre con el chat a la vista y sin pausa */
  async espera(ms,t){if(QUIETO)return;let a=performance.now(),c=0;while(c<ms){this.corta(t);await dormir(Math.min(60,ms));const b=performance.now();if(!pausa&&vis.get(this.f))c+=b-a;a=b}}
  an(e,k,d,ease){if(QUIETO){Object.assign(e.style,k[k.length-1]);return Promise.resolve()}const a=e.animate(k,{duration:d,easing:ease||'ease-out',fill:'forwards'});if(pausa)a.pause();return a.finished.catch(()=>{})}
  res(e,k,r){return this.an(e,k,r.d,r.e)}
  async pon(el,t){this.corta(t);const h=this.hilo,antes=h.offsetHeight,ult=h.lastElementChild;
    const mismo=ult&&ult.classList.contains('m')&&el.classList.contains('m')&&ult.classList.contains('out')===el.classList.contains('out');
    if(el.classList.contains('m')&&!mismo)el.classList.add('prim');
    h.append(el);while(h.children.length>16)h.firstElementChild.remove();
    if(QUIETO)return;const dy=h.offsetHeight-antes;
    this.res(h,[{transform:`translateY(${dy}px)`},{transform:'none'}],MOV);
    await this.res(el,[{opacity:0,transform:'translateY(14px) scale(.97)'},{opacity:1,transform:'none'}],POP)}
  msg(lado,txt,extra=''){const d=document.createElement('div');d.className='m '+lado;d.innerHTML=txt+`<span class="hora">${this.h}</span>`+extra;return d}
  qr(txt){const d=document.createElement('div');d.className='qr';d.textContent=txt;return d}
  pildora(txt){const d=document.createElement('div');d.className='pildora';d.textContent=txt;return d}
  async toca(el,t){if(QUIETO)return;this.corta(t);const r=el.getBoundingClientRect(),s=this.p.getBoundingClientRect(),k=s.width/349;
    this.dedo.style.left=(r.left+r.width/2-s.left)/k+'px';this.dedo.style.top=(r.top+r.height/2-s.top)/k+'px';
    await this.an(this.dedo,[{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:'scale(1)'}],300);
    await this.an(this.dedo,[{transform:'scale(1)'},{transform:'scale(.78)'}],130);
    this.an(this.dedo,[{opacity:1,transform:'scale(.78)'},{opacity:0,transform:'scale(1.25)'}],240);await dormir(120)}
  async escribe(txt,t){if(!QUIETO){this.barra.textContent='';this.an(this.barra,[{opacity:1}],80);this.an(this.env,[{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'none'}],200);
      for(let i=1;i<=txt.length;i++){await this.espera(txt.length>3?50:140,t);this.barra.textContent=txt.slice(0,i)}
      await this.espera(250,t);await this.toca(this.env,t);this.an(this.barra,[{opacity:0}],60);this.an(this.env,[{opacity:0}],120)}
    await this.pon(this.msg('out',txt),t)}
  async responde(el,t,ms=800){if(!QUIETO){this.an(this.esc,[{opacity:0},{opacity:1}],150);await this.espera(ms,t);this.an(this.esc,[{opacity:1},{opacity:0}],150)}await this.pon(el,t)}
  async lista(btn,titulo,ops,elegida,t){const ul=$('ul',this.hoja);$('h3',this.hoja).textContent=titulo;
    ul.innerHTML=ops.map(o=>`<li><div><p>${o[0]}</p>${o[1]?`<small>${o[1]}</small>`:''}</div><i></i></li>`).join('');
    if(!QUIETO){await this.espera(450,t);await this.toca(btn,t);this.an(this.velo,[{opacity:0},{opacity:.35}],250);
      await this.res(this.hoja,[{transform:'translateY(105%)'},{transform:'none'}],MOV);await this.espera(650,t);
      const li=ul.children[elegida];await this.toca(li,t);li.classList.add('on');await this.espera(280,t);
      this.an(this.velo,[{opacity:.35},{opacity:0}],250);await this.an(this.hoja,[{transform:'none'},{transform:'translateY(105%)'}],280,IDA)}
    await this.pon(this.msg('out',ops[elegida][0]),t)}
  async boton(qr,t){if(!QUIETO){await this.espera(550,t);await this.toca(qr,t)}await this.pon(this.msg('out',qr.textContent),t)}
  limpia(){this.hilo.innerHTML='';this.hilo.getAnimations().forEach(a=>a.cancel());this.h='2:16 p.m.';
    [this.hoja,this.velo,this.barra,this.env,this.esc,this.dedo].forEach(e=>e.getAnimations().forEach(a=>a.cancel()));
    const b=$('.billetera',this.f);if(b){b.getAnimations().forEach(a=>a.cancel());b.style.opacity=0}}
}

/* Textos de los prototipos de Adobe XD y de los flujos de FigJam */
const SALUDO='🤓 ¡Hola! Juan, soy tu asistente virtual y me encanta estar aquí para ayudarte. ¡Cuenta conmigo!';
const MENU_NUEVO=[['✅ Tus pagos y facturas'],['⚙️ Soporte y servicio'],['🛍️ Paquetes y recargas']];
const SEL='<span class="sel">Selecciona</span>';
const FLUJOS={
  async falla(c,t){
    await c.escribe('Hola',t);
    let m=c.msg('in',SALUDO,SEL);await c.responde(m,t);
    await c.lista($('.sel',m),'Menú principal',MENU_NUEVO,1,t);
    m=c.msg('in','Ayúdame a identificar la falla que presentas, eligiendo una de las siguientes opciones',SEL);await c.responde(m,t);
    await c.lista($('.sel',m),'Fallas de internet',[['No tengo internet','Tu internet no carga ninguna página o no funciona en este momento'],['Intermitencia y lentitud','Tu internet falla por un momento, o es muy lento constantemente'],['Otras fallas de internet','Tienes problemas con el módem u otras fallas del servicio de internet']],0,t);
    await c.responde(c.msg('in','Para identificar la falla y hacer unos ajustes, necesitamos reiniciar tu módem.\n<b>¿Estás de acuerdo con reiniciar tu módem?</b>'),t);
    let q=c.qr('Sí, reiniciar');await c.pon(q,t);await c.boton(q,t);
    await c.responde(c.msg('in','⚙️ Danos 3 minutos por favor, estamos reiniciando tu módem para identificar o reparar la falla.'),t);
    await c.espera(900,t);await c.pon(c.pildora('3 minutos después'),t);c.h='2:19 p.m.';
    await c.responde(c.msg('in','↪️ Juan, ya estamos de regreso, cuéntanos si tu servicio ya funciona correctamente'),t,1000);
    q=c.qr('Mi servicio funciona');await c.pon(q,t);await c.pon(c.qr('Aún tengo fallas'),t);await c.boton(q,t);
    await c.responde(c.msg('in','☺️ ¡Listo Juan! Ya puedes seguir disfrutando de tus servicios Claro hogar'),t);
  },
  async recarga(c,t){
    await c.escribe('Hola',t);
    let m=c.msg('in',SALUDO,SEL);await c.responde(m,t);
    await c.lista($('.sel',m),'Menú principal',MENU_NUEVO,2,t);
    await c.responde(c.msg('in','Elige una opción 👇'),t);
    let q=c.qr('Pagar recarga');await c.pon(q,t);await c.pon(c.qr('Regalar recarga'),t);await c.boton(q,t);
    m=c.msg('in','¿De cuánto quieres tu recarga?',SEL);await c.responde(m,t);
    await c.lista($('.sel',m),'Valor de la recarga',[['$ 1.000'],['$ 2.000'],['$ 5.000'],['$ 10.000']],2,t);
    m=c.msg('in','<b>Recarga de $ 5.000</b>\nDuración de 60 días\n\nElige tu medio de pago👇',SEL);await c.responde(m,t);
    await c.lista($('.sel',m),'Medios de Pago',[['Nequi'],['Daviplata'],['Tarjeta de crédito o débito']],0,t);
    m=c.msg('in','Paga tu recarga en Nequi con este enlace 👇\n<span class="enlace">Pagar $ 5.000</span>');await c.responde(m,t);
    if(QUIETO)return;   /* quieto, se queda en el chat con el enlace, que cuenta más que el aviso */
    await c.espera(700,t);await c.toca($('.enlace',m),t);
    const b=$('.billetera',c.f);b.style.opacity=1;await c.res(b,[{opacity:0,transform:'translateX(100%)'},{opacity:1,transform:'none'}],MOV);
  }
};

/* Chats que avanzan solos, en bucle */
const enBucle={};
$$('[data-chat="falla"],[data-chat="recarga"]').forEach(f=>{const c=new Chat(f),flujo=f.dataset.chat;
  const corre=async()=>{const t=++c.turno;c.limpia();
    try{for(;;){await FLUJOS[flujo](c,t);if(QUIETO)return;await c.espera(4200,t);c.limpia()}}catch(e){}};
  enBucle[f.id]=corre;});

/* El chat de antes: el menú real y respuestas que mandan a otro lado. El lector puede escribirle. */
const fa=$('[data-chat="antes"]');let arrancaAntes=()=>{};
if(fa){const antes=new Chat(fa);
  const MENU=`Selecciona alguna de las siguientes opciones 👇:
<span class="menu-v"><b>1.</b> 🛍️ Paquetes y consumos
<b>2.</b> 📱 Recargas y plan
<b>3.</b> 📲 Gestiona tus equipos
<b>4.</b> 🛫 Larga Distancia Internacional
<b>5.</b> ✈️ Roaming internacional
<b>6.</b> 🗒️ Radicados por quejas y reclamos
<b>7.</b> 🔄 Actualiza tu sim</span>`;
  const P={
    paquete:{dice:['1'],resp:'Para comprar tu paquete ingresa a la app Mi Claro 📲',sale:'Sale del chat a la app Mi Claro'},
    recarga:{dice:['2'],resp:'Para recargar tu línea ingresa a la app Mi Claro 📲',sale:'Sale del chat a la app Mi Claro'},
    factura:{dice:['Quiero pagar mi factura'],resp:'Puedes pagar tu factura desde la app Mi Claro 📲',sale:'Sale del chat a la app Mi Claro'},
    falla:{dice:['No tengo internet','Asesor'],resp:'Para reportar una falla comunícate con nuestra línea de atención *611 📞',sale:'Sale del chat a una llamada al *611'},
    visita:{dice:['Necesito una visita técnica'],resp:'Puedes agendar tu visita técnica en la app Mi Claro, llamando al *611 o en un Centro de Atención y Ventas',sale:'Sale del chat a la app, al *611 o a un CAV'},
    porta:{dice:['Me quiero pasar a Claro'],resp:'Para pasarte a Claro acércate a un Centro de Atención y Ventas o llama al *611 🏬',sale:'Sale del chat a un CAV o al *611'}
  };
  const ORDEN=['falla','paquete','porta','recarga','visita','factura'];
  const salida=$('#salida'),botones=$$('#pide button');let solo=true;
  async function pedido(k,t){const x=P[k];botones.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.m===k)));
    if(salida&&!QUIETO)antes.an(salida,[{opacity:1},{opacity:0}],150);
    await antes.escribe(x.dice[0],t);
    /* "No tengo internet" no estaba en el menú: el chat no lo entiende y lo vuelve a mostrar */
    if(x.dice[1]){await antes.responde(antes.msg('in','No entendí tu respuesta. '+MENU),t);await antes.espera(900,t);await antes.escribe(x.dice[1],t)}
    await antes.responde(antes.msg('in',x.resp),t);
    if(salida){salida.innerHTML=`<span>${x.sale}</span>`;antes.an(salida,[{opacity:1}],1);
      if(!QUIETO)antes.res($('span',salida),[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],POP)}
    await antes.espera(2600,t)}
  arrancaAntes=async()=>{const t=++antes.turno;antes.limpia();
    try{await antes.pon(antes.msg('out','Hola'),t);await antes.pon(antes.msg('in',MENU),t);
      if(QUIETO){await pedido('falla',t);return}
      let i=0;while(solo&&antes.vivo(t)){await antes.espera(1000,t);await pedido(ORDEN[i++%ORDEN.length],t)}}catch(e){}};
  botones.forEach(b=>b.addEventListener('click',async()=>{solo=false;const t=++antes.turno;try{await pedido(b.dataset.m,t)}catch(e){}}));
}

$$('[data-repetir]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.repetir;if(enBucle[id])enBucle[id]();else arrancaAntes()}));
$$('[data-pausa]').forEach(b=>b.addEventListener('click',()=>{pausa=!pausa;
  $$('[data-pausa]').forEach(x=>{x.setAttribute('aria-pressed',String(pausa));x.textContent=pausa?'Seguir movimiento':'Pausar movimiento'});
  document.getAnimations().forEach(a=>{if(pausa){if(a.playState==='running')a.pause()}else if(a.playState==='paused')a.play()})}));

const empieza=()=>{arrancaAntes();Object.values(enBucle).forEach(f=>f())};
(document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve()).then(empieza);
})();
