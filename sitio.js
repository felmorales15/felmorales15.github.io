{
  const raiz = document.documentElement;
  raiz.classList.add("js");

  const escritorio = matchMedia("(min-width: 900px)");
  const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)");
  let movimiento = !sinMovimiento.matches;

  const paneles = [...document.querySelectorAll(".panel")];
  const pestanas = [...document.querySelectorAll(".pestanas button")];
  const pasos = [...document.querySelectorAll(".paso")];
  const actual = document.querySelector("[data-actual]");
  let activo = 0;

  // El video toma la versión 16:9 en escritorio y la 9:16 en el teléfono.
  const cargar = (video) => {
    const fuente = escritorio.matches ? video.dataset.h : video.dataset.v;
    const poster = escritorio.matches ? video.dataset.ph : video.dataset.pv;
    if (poster && video.getAttribute("poster") !== poster) video.setAttribute("poster", poster);
    if (fuente && video.dataset.cargado !== fuente) {
      video.src = fuente;
      video.dataset.cargado = fuente;
    }
  };
  const reproducir = (video) => {
    if (!video || !movimiento) return;
    cargar(video);
    const p = video.play();
    if (p) p.catch(() => {});
  };
  const pausar = (video) => { if (video && !video.paused) video.pause(); };

  // Escritorio: un panel activo a la vez, según el paso que cruza el centro de la pantalla.
  const activar = (i) => {
    if (i === activo && paneles[i].classList.contains("activo")) return;
    activo = i;
    paneles.forEach((p, j) => {
      const on = j === i;
      p.classList.toggle("activo", on);
      p.toggleAttribute("inert", escritorio.matches && !on);
      const v = p.querySelector("video");
      if (on) { if (v) { v.currentTime = 0; reproducir(v); } } else pausar(v);
    });
    pestanas.forEach((b, j) => {
      b.setAttribute("aria-current", j === i ? "true" : "false");
      const barra = b.querySelector(".barra i");
      if (barra && j !== i) barra.style.transform = "";
    });
    if (actual) actual.textContent = String(i + 1).padStart(2, "0");
  };

  const ioPasos = new IntersectionObserver((entradas) => {
    for (const e of entradas) if (e.isIntersecting) activar(Number(e.target.dataset.i));
  }, { rootMargin: "-50% 0px -50% 0px" });

  // Teléfono: cada video corre solo mientras se ve.
  const ioMovil = new IntersectionObserver((entradas) => {
    for (const e of entradas) {
      const v = e.target.querySelector("video");
      if (!v) continue;
      if (e.isIntersecting) reproducir(v); else pausar(v);
    }
  }, { threshold: 0.4 });

  // La barra de la pestaña activa avanza con el video.
  paneles.forEach((p, i) => {
    const v = p.querySelector("video");
    const barra = pestanas[i] && pestanas[i].querySelector(".barra i");
    if (v && barra) v.addEventListener("timeupdate", () => {
      if (i === activo && v.duration) barra.style.transform = `scaleX(${(v.currentTime / v.duration).toFixed(3)})`;
    });
  });

  const irA = (i) => {
    if (escritorio.matches && pasos[i]) {
      const y = pasos[i].getBoundingClientRect().top + scrollY + 2;
      scrollTo({ top: y, behavior: sinMovimiento.matches ? "auto" : "smooth" });
    } else if (paneles[i]) {
      paneles[i].scrollIntoView({ behavior: sinMovimiento.matches ? "auto" : "smooth", block: "start" });
    }
  };
  pestanas.forEach((b, i) => b.addEventListener("click", () => irA(i)));
  document.querySelectorAll("[data-ir]").forEach((a) => a.addEventListener("click", (ev) => {
    ev.preventDefault();
    irA(Number(a.dataset.ir));
  }));

  const montar = () => {
    ioPasos.disconnect();
    ioMovil.disconnect();
    paneles.forEach((p) => { p.removeAttribute("inert"); pausar(p.querySelector("video")); });
    if (escritorio.matches) {
      pasos.forEach((p) => ioPasos.observe(p));
      activar(activo);
    } else {
      paneles.forEach((p) => { p.classList.remove("activo"); ioMovil.observe(p); });
    }
  };
  montar();
  escritorio.addEventListener("change", () => {
    paneles.forEach((p) => { const v = p.querySelector("video"); if (v) { v.removeAttribute("src"); delete v.dataset.cargado; v.load(); } });
    montar();
  });

  // Portada: cada póster del abanico corre su video al pasar el mouse o al enfocarlo.
  document.querySelectorAll(".arco a").forEach((a) => {
    const v = a.querySelector("video");
    if (!v) return;
    const on = () => { if (!movimiento) return; a.classList.add("suena"); reproducir(v); };
    const off = () => { a.classList.remove("suena"); pausar(v); };
    a.addEventListener("pointerenter", on);
    a.addEventListener("focus", on);
    a.addEventListener("pointerleave", off);
    a.addEventListener("blur", off);
  });

  // Con movimiento reducido en el equipo, los videos no arrancan solos.
  const pintarMov = () => {
      document.querySelectorAll("video").forEach((v) => {
      if (!movimiento) pausar(v);
    });
    if (movimiento) {
      if (escritorio.matches) reproducir(paneles[activo] && paneles[activo].querySelector("video"));
      else montar();
    }
  };
  pintarMov();

  // Copiar el correo.
  document.querySelectorAll("[data-copiar]").forEach((b) => {
    const texto = b.textContent;
    b.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copiar);
        b.textContent = b.dataset.hecho;
      } catch {
        b.textContent = b.dataset.copiar;
      }
      setTimeout(() => { b.textContent = texto; }, 2200);
    });
  });
}
