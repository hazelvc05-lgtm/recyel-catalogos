/* RECYEL · Catálogos de compra y venta — v3 minimalista
   Todo el material sale de datos.js: para agregar material solo se edita ese archivo.
   Solo se muestra el material que ya tiene foto; al agregarle foto en datos.js, aparece solo. */
(() => {
  const M = window.MATERIALES.filter(m => m.img).map((m, i) => ({ ...m, id: i }));
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const slug = s => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const WA = "525620147216";
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cats = c => [...new Set(M.filter(m => m.catalogo === c).map(m => m.categoria))].filter(k => k !== "Conceptos básicos");
  const delCat = (c, cat) => M.filter(m => m.catalogo === c && m.categoria === cat);
  const etiquetaCat = { compra: "Compra", venta: "Venta", ambos: "Compra y venta" };
  const N = { compra: M.filter(m => m.catalogo !== "venta").length, venta: M.filter(m => m.catalogo !== "compra").length, total: M.length };

  // Estado compartido con la portada (tronco.js)
  window.RECYEL = { sp: 0, mx: 0, my: 0 };

  /* ---------- Tema claro / oscuro ---------- */
  const btnTema = $("#tema");
  function ponTema(t) {
    document.documentElement.dataset.tema = t;
    btnTema.setAttribute("aria-pressed", t === "oscuro");
    btnTema.setAttribute("aria-label", t === "oscuro" ? "Cambiar a tema claro" : "Cambiar a tema oscuro");
    $('meta[name="theme-color"]').content = t === "oscuro" ? "#0e0e0d" : "#f1ede5";
    try { localStorage.setItem("recyel-tema", t); } catch (e) {}
    dispatchEvent(new CustomEvent("tema", { detail: t }));
  }
  ponTema(document.documentElement.dataset.tema || "claro");
  btnTema.onclick = () => {
    const nuevo = document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro";
    if (document.startViewTransition && !quieto) document.startViewTransition(() => ponTema(nuevo)); else ponTema(nuevo);
  };

  /* ---------- Tarjetas ---------- */
  const tarjeta = (m, i = 0) => `
    <article class="card aparece" style="--d:${(i % 4) * 60}ms">
      <button class="card-btn" data-id="${m.id}" aria-label="Ver ficha de ${esc(m.nombre)}">
        <div class="card-foto"><img src="${m.img}" alt="${esc(m.nombre)}" loading="lazy" decoding="async" width="1400" height="1400">
          ${m.foto === "provisional" ? '<span class="aviso">Foto provisional</span>' : ""}</div>
        <div class="card-txt">
          ${m.codigo ? `<span class="codigo">${m.codigo}</span>` : ""}
          <h4>${esc(m.nombre)}</h4>
          <ul>${m.caracteristicas.slice(0, 2).map(c => `<li>${esc(c)}</li>`).join("")}</ul>
        </div>
        <span class="card-ir" aria-hidden="true">↗</span>
      </button>
    </article>`;

  $('[data-grupo="basicos"]').innerHTML = M.filter(m => m.categoria === "Conceptos básicos").map(tarjeta).join("");
  ["compra", "venta"].forEach(c => {
    $(`[data-indice="${c}"]`).innerHTML = cats(c).map(k => `<a href="#${c}-${slug(k)}">${esc(k)} <span>${delCat(c, k).length}</span></a>`).join("");
    $(`[data-catalogo="${c}"]`).innerHTML = cats(c).map(k => `
      <section class="categoria" id="${c}-${slug(k)}" aria-labelledby="t-${c}-${slug(k)}">
        <div class="cat-titulo aparece"><h3 id="t-${c}-${slug(k)}">${esc(k)}</h3><span class="n">${delCat(c, k).length} ${delCat(c, k).length === 1 ? "pieza" : "piezas"}</span></div>
        <div class="rejilla">${delCat(c, k).map(tarjeta).join("")}</div>
      </section>`).join("");
  });

  /* ---------- Ficha ---------- */
  const dlg = $("#ficha");
  function abrir(id) {
    const m = M[id];
    dlg.innerHTML = `
      <div class="ficha-foto"><img src="${m.img}" alt="${esc(m.nombre)}"></div>
      <div class="ficha-info">
        <button class="cerrar" aria-label="Cerrar ficha">×</button>
        <p class="eyebrow">${etiquetaCat[m.catalogo]} · ${esc(m.categoria)}${m.codigo ? " · " + m.codigo : ""}</p>
        <h3 id="ficha-titulo">${esc(m.nombre)}</h3>
        ${m.descripcion ? `<p>${esc(m.descripcion)}</p>` : ""}
        ${m.caracteristicas.length ? `<h4>Cómo identificarlo</h4><ul>${m.caracteristicas.map(c => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
        ${m.foto === "provisional" ? `<p class="nota-foto">Foto provisional: falta confirmar que sea la tarjeta correcta.</p>` : ""}
        <a class="btn btn-negro" href="https://wa.me/${WA}?text=${encodeURIComponent("Hola, quiero información de: " + m.nombre)}" target="_blank" rel="noopener">Cotizar por WhatsApp</a>
      </div>`;
    $(".cerrar", dlg).onclick = () => dlg.close();
    dlg.showModal();
    history.replaceState(null, "", "#m-" + id);
  }
  dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => history.replaceState(null, "", location.pathname));
  document.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) { cerrarPanel(); abrir(+b.dataset.id); } });

  /* ---------- Buscador ---------- */
  const q = $("#q"), res = $("#resultados");
  let hits = [], sel = 0;
  const texto = m => norm([m.nombre, m.codigo, m.categoria, m.descripcion, ...m.caracteristicas].join(" "));
  function buscar() {
    const t = norm(q.value.trim());
    hits = t ? M.filter(m => t.split(/\s+/).every(p => texto(m).includes(p)))
      .sort((a, b) => (norm(b.nombre).includes(t) - norm(a.nombre).includes(t))).slice(0, 7) : [];
    sel = 0;
    res.hidden = !t; q.setAttribute("aria-expanded", !!t);
    res.innerHTML = hits.length ? hits.map((m, i) => `
      <li role="option" id="r-${i}" aria-selected="${i === sel}" data-id="${m.id}">
        <img src="${m.img}" alt="" width="42" height="42">
        <span><b>${esc(m.nombre)}</b><small>${etiquetaCat[m.catalogo]} · ${esc(m.categoria)}</small></span>
      </li>`).join("")
      : `<li class="vacio">No encontramos "${esc(q.value)}". Pregúntanos por WhatsApp: 56 2014 7216.</li>`;
    q.setAttribute("aria-activedescendant", hits.length ? "r-0" : "");
  }
  q.addEventListener("input", buscar);
  q.addEventListener("keydown", e => {
    if (e.key === "Escape") { q.value = ""; buscar(); return; }
    if (!hits.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length;
      $$("li", res).forEach((li, i) => li.setAttribute("aria-selected", i === sel));
      q.setAttribute("aria-activedescendant", "r-" + sel);
    }
    if (e.key === "Enter") { e.preventDefault(); abrir(hits[sel].id); }
  });
  document.addEventListener("click", e => { if (!e.target.closest(".buscador")) { res.hidden = true; q.setAttribute("aria-expanded", false); } });
  q.addEventListener("focus", () => q.value && buscar());
  document.addEventListener("keydown", e => {
    if (e.key === "/" && !/input|textarea/i.test(document.activeElement.tagName) && !dlg.open) { e.preventDefault(); scrollTo({ top: 0 }); q.focus(); }
  });

  /* ---------- Panel lateral ---------- */
  const panel = $("#panel"), velo = $("#velo"), btnPanel = $("[data-panel]");
  const lista = arr => `<ul>${arr.map(m => `<li><button data-id="${m.id}">${esc(m.nombre)}</button></li>`).join("")}</ul>`;
  panel.innerHTML = `
    <div class="panel-cab"><span>Categorías</span><button class="cerrar" aria-label="Cerrar panel">×</button></div>
    <details open><summary>Conceptos básicos <span>${M.filter(m => m.categoria === "Conceptos básicos").length}</span></summary>${lista(M.filter(m => m.categoria === "Conceptos básicos"))}</details>
    ${["compra", "venta"].map(c => `<h5>Catálogo de ${c}</h5>
      ${cats(c).map(k => `<details><summary>${esc(k)} <span>${delCat(c, k).length}</span></summary>${lista(delCat(c, k))}</details>`).join("")}`).join("")}`;
  function abrirPanel() { panel.hidden = velo.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("panel-abierto"))); btnPanel.setAttribute("aria-expanded", true); $(".cerrar", panel).focus(); }
  function cerrarPanel() {
    if (!document.body.classList.contains("panel-abierto")) return;
    document.body.classList.remove("panel-abierto"); btnPanel.setAttribute("aria-expanded", false);
    setTimeout(() => { panel.hidden = velo.hidden = true; }, 550); btnPanel.focus();
  }
  btnPanel.onclick = () => document.body.classList.contains("panel-abierto") ? cerrarPanel() : abrirPanel();
  $(".cerrar", panel).onclick = cerrarPanel; velo.onclick = cerrarPanel;
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !dlg.open) cerrarPanel(); });

  /* ---------- Separar palabras ---------- */
  function partir(el, conInterior) {
    let i = 0;
    const rec = nodo => [...nodo.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(t => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(t); return; }
          const w = document.createElement("span"); w.className = "w";
          if (conInterior) w.innerHTML = `<span style="--i:${i++}">${esc(t)}</span>`; else w.textContent = t;
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== "BR") rec(n);
    });
    rec(el);
  }
  $$(".revela").forEach(el => partir(el, true));
  const manifiesto = $(".manifiesto"); partir(manifiesto, false);
  const palabrasM = $$(".w", manifiesto);

  /* ---------- Revelado con scroll + contadores ---------- */
  const contar = el => {
    const fin = N[el.dataset.n] ?? 0, t0 = performance.now();
    if (quieto) { el.textContent = fin; return; }
    const paso = t => { const k = ease(clamp((t - t0) / 1300)); el.textContent = Math.round(fin * k); if (k < 1) requestAnimationFrame(paso); };
    requestAnimationFrame(paso);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("visto");
    $$("[data-n]", e.target).forEach(contar);
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -10% 0px" });
  $$(".aparece, .revela").forEach(el => io.observe(el));

  /* ---------- Scroll: portada, manifiesto y barra ---------- */
  const hero = $(".hero"), heroAbajo = $(".hero-abajo"), marca = $(".marca-agua"), desliza = $(".desliza"), barra = $(".barra");
  let mx = 0, my = 0, yPrev = scrollY;
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  (function cuadro() {
    const R = window.RECYEL;
    const r = hero.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, hero.offsetHeight - innerHeight));
    R.sp += (p - R.sp) * (quieto ? 1 : .1); R.mx += (mx - R.mx) * .05; R.my += (my - R.my) * .05;
    if (r.bottom > 0) {
      const f = ease(clamp(R.sp / .55));
      heroAbajo.style.opacity = 1 - f; heroAbajo.style.transform = `translateY(${f * -40}px)`;
      heroAbajo.style.pointerEvents = f > .5 ? "none" : "";
      marca.style.transform = `translate(-50%, ${R.sp * -18}vh) scale(${1 + R.sp * .12})`; marca.style.opacity = 1 - clamp(R.sp * 1.4);
      desliza.style.opacity = 1 - clamp(R.sp * 6);
    }
    // Manifiesto: cada palabra pasa de gris a negro conforme baja la página
    const b = manifiesto.getBoundingClientRect();
    if (b.top < innerHeight && b.bottom > 0) {
      const k = clamp((innerHeight * .85 - b.top) / (b.height + innerHeight * .35));
      const n = k * palabrasM.length;
      palabrasM.forEach((w, i) => w.style.setProperty("--k", (18 + 82 * clamp(n - i)) + "%"));
    }
    requestAnimationFrame(cuadro);
  })();
  addEventListener("scroll", () => {
    const y = scrollY, pasoPortada = y > hero.offsetHeight - innerHeight * 1.05;
    barra.classList.toggle("solida", y > 40);
    barra.classList.toggle("esconde", pasoPortada && y > yPrev + 4 && !document.body.classList.contains("panel-abierto"));
    if (y < yPrev - 4) barra.classList.remove("esconde");
    yPrev = y;
  }, { passive: true });

  /* ---------- Pantalla de carga: solo hasta que aparece el tronco desnudo;
     después el musgo crece en la portada mientras termina de cargar todo (tronco.js) ---------- */
  const loader = $("#loader"), num = $("#ld-num"), barraLd = $(".ld-barra i");
  let real = 0, hayTronco = false;
  addEventListener("tronco-progreso", e => { real = Math.max(real, e.detail); });
  addEventListener("tronco-base", () => { real = 1; hayTronco = true; });
  const t0 = performance.now(); let mostrado = 0;
  (function anima(t) {
    const minimo = clamp((t - t0) / 700), meta = Math.min(hayTronco ? 1 : real * .96, minimo);
    mostrado += (meta - mostrado) * .16; if (meta >= 1 && mostrado > .995) mostrado = 1;
    num.textContent = Math.round(mostrado * 100); barraLd.style.transform = `scaleX(${mostrado})`;
    if (mostrado < 1 && t - t0 < 12000) return requestAnimationFrame(anima);
    termina();
  })(t0);
  function termina() {
    loader.classList.add("fuera"); document.body.classList.remove("cargando");
    setTimeout(() => document.body.classList.add("listo"), 150);
    setTimeout(() => loader.remove(), 900);
    $$(".hero-datos [data-n]").forEach(contar);
  }

  /* ---------- Efectos suaves ---------- */
  // Línea de progreso de lectura
  const linea = $(".progreso i");
  const fotosTG = $$(".tg-foto img");
  (function efectos() {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (linea) linea.style.transform = `scaleX(${clamp(scrollY / Math.max(1, max))})`;
    // parallax dentro de las fotos grandes
    fotosTG.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const k = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      img.style.setProperty("--py", (k * -36).toFixed(1) + "px");
    });
    requestAnimationFrame(efectos);
  })();

  // Tarjetas: luz que sigue al cursor + leve inclinación 3D
  const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const INCLINA = ".card-btn, .tarjeta-grande, .pasos li, .dato";
  if (fino && !quieto) {
    let activa = null;
    const suelta = el => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); el.classList.remove("con-luz"); };
    addEventListener("pointermove", e => {
      const el = e.target.closest && e.target.closest(INCLINA);
      if (activa && activa !== el) suelta(activa);
      activa = el; if (!el) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.classList.add("con-luz");
      el.style.setProperty("--lx", (x * 100).toFixed(1) + "%"); el.style.setProperty("--ly", (y * 100).toFixed(1) + "%");
      el.style.setProperty("--ry", ((x - .5) * 6).toFixed(2) + "deg"); el.style.setProperty("--rx", ((.5 - y) * 5).toFixed(2) + "deg");
    }, { passive: true });

    // Botones magnéticos
    const IMAN = ".pildora, .btn, .dato i, .flecha";
    let iman = null;
    addEventListener("pointermove", e => {
      const el = e.target.closest && e.target.closest(IMAN);
      if (iman && iman !== el) iman.style.translate = "";
      iman = el; if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.translate = `${((e.clientX - r.left - r.width / 2) * .22).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * .3).toFixed(1)}px`;
    }, { passive: true });
  }

  // Liga directa a una ficha: index.html#m-12
  const hm = location.hash.match(/^#m-(\d+)$/); if (hm && M[hm[1]]) setTimeout(() => abrir(+hm[1]), 300);
})();
