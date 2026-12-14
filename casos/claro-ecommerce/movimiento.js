(function(){
const raiz=document.documentElement,QUIETO=matchMedia('(prefers-reduced-motion: reduce)').matches||/capture=1|reduced=1/.test(location.search);
raiz.classList.add('js');if(QUIETO)raiz.classList.add('quieto');
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
// Resorte a linear(): k rigidez, c amortiguación, masa 1
function resorte(k,c){let x=0,v=0,t=0;const p=[0],dt=1/240;let n=0,fin=0;while(t<2){v+=(k*(1-x)-c*v)*dt;x+=v*dt;t+=dt;if(++n%8===0)p.push(+x.toFixed(4));if(Math.abs(1-x)>.002||Math.abs(v)>.01)fin=p.length}const q=p.slice(0,fin+1);q[q.length-1]=1;return{d:q.length*8/240*1000,e:`linear(${q.join(',')})`}}
const MOV=resorte(110,21),POP=resorte(320,32),IDA='cubic-bezier(.65,0,.35,1)';
let pausa=false;const vis=new WeakMap(),io='IntersectionObserver'in window&&new IntersectionObserver(l=>l.forEach(e=>vis.set(e.target,e.isIntersecting)),{threshold:.3});
const dormir=ms=>new Promise(r=>setTimeout(r,ms));
const espera=async ms=>{let t=0,a=performance.now();while(t<ms){await dormir(Math.min(60,ms));const b=performance.now();if(!pausa)t+=b-a;a=b}};
const puerta=async el=>{while(pausa||!vis.get(el))await dormir(120)};
const an=(e,k,d,ease)=>{const a=e.animate(k,{duration:d,easing:ease||'ease-out',fill:'forwards'});if(pausa)a.pause();return a.finished.catch(()=>{})};
const res=(e,k,r)=>an(e,k,r.d,r.e);
const crea=(c,p)=>{const d=document.createElement('div');d.className=c;p.append(d);return d};
async function toca(dedo,x,y,k){dedo.style.left=x*k+'px';dedo.style.top=y*k+'px';await an(dedo,[{opacity:0,transform:'scale(1.7)'},{opacity:1,transform:'scale(1)'}],300);await an(dedo,[{transform:'scale(1)'},{transform:'scale(.78)'}],130);await an(dedo,[{opacity:1,transform:'scale(.78)'},{opacity:0,transform:'scale(1.25)'}],240)}
function mirar(el,fn){if(QUIETO||!io)return;io.observe(el);fn()}

// 1. Apertura: la compra completa
(function(){const f=$('#compra');if(!f)return;const p=$('.pant',f),li=$$('.ruta li'),opc=$('.opc');
const marca=n=>li.forEach((l,i)=>l.classList.toggle('on',i===n));marca(0);if(QUIETO)return;
const E=[{s:'catalogo-movil',baja:250,t:[98,331],n:0},{s:'detalle-movil',baja:140,t:[187,632],n:1},{s:'carrito-movil',baja:300,t:[187,612],n:2},{s:'ahora-envio-movil',baja:330,t:[187,669],n:4,datos:1},{s:'ahora-tarjetas-movil',t:[91,330],n:5},{s:'ahora-tarjeta-elegida-movil',t:[187,498],n:5,corte:1},{hoja:1},{s:'ahora-cuotas-movil',t:[187,614],n:5},{s:'ticket-movil',n:6}];
const capas=E.map((c,i)=>{if(!c.s)return null;if(!i)return $('.capa',p);const d=crea('capa',p);d.innerHTML=`<img src="pantallas/${c.s}.webp" alt="">`;return d});
const velo=crea('velo',p),hoja=new Image(),dedo=crea('dedo',p);hoja.src='pantallas/codigo.webp';hoja.alt='';hoja.className='hoja';p.insertBefore(hoja,dedo);
mirar(f,async()=>{let prev=null;for(;;)for(const[i,c]of E.entries()){await puerta(f);const k=f.offsetWidth/375;
 if(c.hoja){an(velo,[{opacity:0},{opacity:.6}],350);await res(hoja,[{opacity:0,transform:'translateY(60px)'},{opacity:1,transform:'none'}],POP);await espera(1300);an(velo,[{opacity:.6},{opacity:0}],300);await an(hoja,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(40px)'}],260);continue}
 if(c.datos){marca(3);await res(opc,[{opacity:0,transform:'translateY(50px) scale(.94)'},{opacity:1,transform:'none'}],POP);await espera(2200);await an(opc,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-30px) scale(.97)'}],300)}
 const capa=capas[i],im=$('img',capa);im.getAnimations().forEach(a=>a.cancel());capa.getAnimations().forEach(a=>a.cancel());p.insertBefore(capa,velo);capa.style.opacity=1;marca(c.n);
 if(prev&&!c.corte){res(prev,[{transform:'none'},{transform:'translateX(-28%)'}],MOV);await res(capa,[{transform:'translateX(100%)'},{transform:'none'}],MOV)}prev=capa;
 await espera(c.corte?300:500);if(c.baja){await an(im,[{transform:'none'},{transform:`translateY(${-c.baja*k}px)`}],1000,IDA);await espera(200)}
 if(c.t)await toca(dedo,...c.t,k);else await espera(2600)}});
$$('.lado').forEach((e,i)=>{e.animate([{translate:'0 0'},{translate:`0 ${i?18:-18}px`}],{duration:4200+i*700,direction:'alternate',iterations:Infinity,easing:'ease-in-out'});if(!i)$('img',e).animate([{transform:'none'},{transform:'translateY(-34%)'}],{duration:14000,direction:'alternate',iterations:Infinity,easing:'ease-in-out'})});
})();

// 2. Página anterior: el scroll del lector la recorre. Sin soporte, baja sola
if(!QUIETO&&!CSS.supports('animation-timeline','view()')){const i=$('.conscroll');i&&i.animate([{transform:'none'},{transform:'translateY(-70.4%)'}],{duration:16000,direction:'alternate',iterations:Infinity,easing:'ease-in-out'})}
$$('.cita p').forEach(p=>{const t=p.textContent;p.setAttribute('aria-label',t);p.innerHTML=t.split(' ').map((w,i)=>`<span aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ')});

// 3. El paso que sale de la barra
(function(){const el=$('#barra');if(!el)return;const or=$('#sale'),de=$('#llega'),v=$('.vuela',el),op=$('#llenar'),nu=$$('.nuevo',el);
mirar(el,async()=>{for(;;){await puerta(el);const a=or.getBoundingClientRect(),b=de.getBoundingClientRect(),T=`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width},${a.height/b.height})`;
 nu.concat(op).forEach(e=>an(e,[{opacity:.2}],350));v.animate([{transform:T,opacity:0},{transform:T,opacity:1}],{duration:450,fill:'forwards'});await espera(1300);
 nu.forEach((e,i)=>setTimeout(()=>res(e,[{opacity:.2,transform:'translateY(14px)'},{opacity:1,transform:'none'}],POP),i*80));await espera(350);
 await res(v,[{transform:T},{transform:'none'}],{d:MOV.d*1.35,e:MOV.e});an(op,[{opacity:.2},{opacity:1}],400);await espera(6500);await an(v,[{opacity:1},{opacity:0}],300)}})})();

// 4. Filtros
(function(){const f=$('#filtros');if(!f)return;const p=$('.pant',f),[a,b]=$$('.capa',p),im=$('img',b),dedo=crea('dedo',p);if(QUIETO){b.style.opacity=1;return}
mirar(f,async()=>{for(;;){await puerta(f);const k=f.offsetWidth/375;await espera(900);await toca(dedo,187,290,k);await an(b,[{opacity:0},{opacity:1}],220);await espera(1100);await an(im,[{transform:'none'},{transform:`translateY(${-330*k}px)`}],1300,IDA);await espera(1500);await an(im,[{transform:`translateY(${-330*k}px)`},{transform:'none'}],900,IDA);await toca(dedo,187,290,k);await an(b,[{opacity:1},{opacity:0}],220);await espera(900)}})})();

// 5. Detalle con notas
(function(){const f=$('#detalle');if(!f)return;const l=$('.larga',f),m=$$('.marca',f),n=$$('#notas li'),Y=[480,790,956];
if(QUIETO){$('#notas').parentElement.classList.add('todas');l.style.transform=`translateY(${-480*f.offsetWidth/375}px)`;return}
mirar(f,async()=>{let y=0;for(;;)for(let i=0;i<3;i++){await puerta(f);const k=f.offsetWidth/375;m.forEach(e=>e.classList.remove('on'));await an(l,[{transform:`translateY(${-y*k}px)`},{transform:`translateY(${-Y[i]*k}px)`}],1300,IDA);y=Y[i];m[i].classList.add('on');n.forEach((e,j)=>e.classList.toggle('on',i===j));await espera(2600)}})})();

// 6. Dos páginas que bajan a la misma velocidad
(function(){const el=$('#carrera');if(!el)return;const F=$$('figure',el).map((g,i)=>({g,im:$('img',g),r:$('.riel i',g),fin:$('.fin',g),px:[1824,355][i],t:$('.fin',g).textContent}));if(QUIETO)return;
mirar(el,async()=>{for(;;){await puerta(el);F.forEach(o=>{o.fin.textContent='';o.im.getAnimations().forEach(a=>a.cancel());an(o.r,[{transform:'scaleX(0)'},{transform:'scaleX(0)'}],1)});await espera(900);
 await Promise.all(F.map(async o=>{const k=$('.fono',o.g).offsetWidth/375,d=o.px/300*1000;an(o.r,[{transform:'scaleX(0)'},{transform:'scaleX(1)'}],d,'linear');await an(o.im,[{transform:'none'},{transform:`translateY(${-o.px*k}px)`}],d,'linear');o.fin.textContent=o.t}));
 await espera(3200);await Promise.all(F.map(o=>an(o.im,[{transform:`translateY(${-o.px*$('.fono',o.g).offsetWidth/375}px)`},{transform:'none'}],900,IDA)))}})})();

// 7. Pago: solo o con clic
(function(){const f=$('#pago');if(!f)return;const p=$('.pant',f),C=$$('.capa',p),velo=$('.velo',p),hoja=$('.hoja',p),dedo=crea('dedo',p),T=$$('.tabs button');let n=0,solo=!QUIETO,turno=0;
const pon=(e,k,r)=>QUIETO?Object.assign(e.style,k[k.length-1]):res(e,k,r||POP);
const ir=m=>{T.forEach((b,i)=>b.setAttribute('aria-pressed',i===m));pon(C[1],[{opacity:m>0?1:0}]);pon(velo,[{opacity:m===1?.6:0}]);
 if((m===1)!==(n===1))pon(hoja,m===1?[{opacity:0,transform:'translateY(60px)'},{opacity:1,transform:'none'}]:[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(40px)'}]);
 if((m===2)!==(n===2)){C[2].style.opacity=1;pon(C[2],m===2?[{transform:'translateX(100%)'},{transform:'none'}]:[{transform:'none'},{transform:'translateX(100%)'}],MOV)}n=m};
C[2].style.transform='translateX(100%)';
const mano=m=>{solo=false;turno++;ir(m)};T.forEach((b,i)=>b.addEventListener('click',()=>mano(i)));f.addEventListener('click',()=>mano((n+1)%3));
mirar(f,async()=>{while(solo){await puerta(f);if(!solo)break;const k=f.offsetWidth/375,y=turno;await espera(1300);if(!solo||y!==turno)break;
 if(n===0){await toca(dedo,91,330,k);if(!solo)break;await an(C[1],[{opacity:0},{opacity:1}],180);await espera(500);if(!solo)break;await toca(dedo,187,498,k)}else if(n===1)await espera(1200);else await toca(dedo,187,614,k);
 if(solo)ir((n+1)%3)}})})();

const b=$('#pausa');if(b)b.addEventListener('click',()=>{pausa=!pausa;b.classList.toggle('off',pausa);$('span',b).textContent=pausa?'Seguir movimiento':'Pausar movimiento';document.getAnimations().forEach(a=>{if(a.timeline!==document.timeline)return;if(pausa){if(a.playState==='running')a.pause()}else if(a.playState==='paused')a.play()})});
})();
