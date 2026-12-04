/* RECYEL · Boceto 3: gotas que se derriten de las letras "recyel" y mariposas que vuelan por la portada */
(() => {
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const movil = matchMedia("(max-width: 820px)").matches;
  const R = () => window.RECYEL || { mx: 0, my: 0, sp: 0 };

  /* ---------- Prueba de tipografías: boceto3.html?letra=fraunces (claves en fuentes.js) ---------- */
  const letra = new URLSearchParams(location.search).get("letra") || "fraunces";   // pareja elegida: Fraunces + Inter
  const par = letra && (window.PARES_LETRA || []).find(p => p.clave === letra);
  if (par && par.clave !== "actual") {
    const l = document.createElement("link"); l.rel = "stylesheet";
    if (par.clave !== "fraunces") { l.href = `https://fonts.googleapis.com/css2?family=${par.g}&display=swap`; document.head.appendChild(l); }
    const st = document.createElement("style");
    st.textContent = `:root{--sf:'${par.texto}',-apple-system,"Segoe UI",sans-serif}
      h1,h2,h3,.titulo,.titulo-sub,.marca-agua,.gl-t,.gl-base h4,.reco h4,.ficha-info h3,.card-txt h4,.pasos h3,.dato b,.rc-n{font-family:'${par.titulos}',serif;${par.peso ? `font-weight:${par.peso};` : ""}}
      .marca-agua{letter-spacing:-.02em}`;
    document.head.appendChild(st);
    if (par.clave !== "fraunces") document.title = `${par.nombre} · ` + document.title;
  }

  /* ---------- Gotas: se colocan en la base de algunas letras, medidas en la página ---------- */
  const marca = document.querySelector(".marca-agua");
  function ponGotas() {
    if (!marca || quieto || !document.body.classList.contains("b3")) return;
    marca.querySelectorAll(".gota").forEach(g => g.remove());
    const txt = marca.firstChild; if (!txt || txt.nodeType !== 3) return;
    // la línea base: un elemento vacío en línea queda apoyado sobre ella
    const base = document.createElement("span"); base.style.cssText = "display:inline-block;width:0;height:0";
    marca.appendChild(base);
    const mr = marca.getBoundingClientRect(), y = base.getBoundingClientRect().bottom - mr.top;
    base.remove();
    const fs = parseFloat(getComputedStyle(marca).fontSize);
    // letra, posición dentro de la letra (0 a 1), duración, retraso
    const plan = [[0, .2, 7.5, 0], [1, .55, 9, 2.6], [2, .6, 8, 5.1], [4, .42, 10, 1.4], [5, .5, 8.5, 3.8]];
    for (const [i, f, t, d] of plan) {
      const rg = document.createRange(); rg.setStart(txt, i); rg.setEnd(txt, i + 1);
      const r = rg.getBoundingClientRect();
      const g = document.createElement("span"); g.className = "gota";
      g.style.left = (r.left - mr.left + r.width * f) + "px"; g.style.top = (y - fs * .012) + "px";
      g.style.setProperty("--t", t + "s"); g.style.setProperty("--d", d + "s");
      g.innerHTML = "<b></b><s></s>";
      marca.appendChild(g);
    }
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(ponGotas);
  let tr; addEventListener("resize", () => { clearTimeout(tr); tr = setTimeout(ponGotas, 200); });

  /* ---------- Ficha estilo app: chip con miniatura, título a dos tonos, datos en mosaico ----------
     app.js arma la ficha (compartida con index.html); aquí solo se reacomoda cuando se abre. */
  const dlg = document.getElementById("ficha");
  if (dlg && document.body.classList.contains("b3")) {
    const arma = () => {
      const info = dlg.querySelector(".ficha-info"), foto = dlg.querySelector(".ficha-foto img");
      if (!info || info.dataset.b3) return;
      info.dataset.b3 = "1";
      const ceja = info.querySelector(".eyebrow"), h3 = info.querySelector("h3");
      if (ceja) {
        const [cat = "", sub = "", cod = ""] = ceja.textContent.split(" · ");
        const chip = document.createElement("div"); chip.className = "ficha-chip";
        chip.innerHTML = `<img alt="" src="${foto ? foto.getAttribute("src") : ""}"><span><b></b><small></small></span>`;
        chip.querySelector("b").textContent = cod ? "Clave " + cod : sub;
        chip.querySelector("small").textContent = cod ? `${cat} · ${sub}` : cat;
        ceja.replaceWith(chip);
      }
      if (h3) {   // la primera palabra en blanco, el resto en verde claro
        const p = h3.textContent.trim().split(/\s+/);
        if (p.length > 1) { h3.textContent = p[0] + " "; const s = document.createElement("span"); s.textContent = p.slice(1).join(" "); h3.appendChild(s); }
      }
      info.querySelectorAll("li").forEach((li, i) => li.dataset.n = String(i + 1).padStart(2, "0"));
      const m = MAT.find(x => x.nombre === (h3 ? h3.textContent.trim() : "") && (x.destacado || x.nivel));
      if (m && m.nivel && h3) h3.insertAdjacentHTML("afterend", `<span class="ficha-nivel">${escH(m.nivel)}</span>`);
      if (m && m.destacado) (info.querySelector(".btn") || info.lastElementChild).insertAdjacentHTML("beforebegin",
        `<div class="ficha-dato"><b>${escH(m.destacado[0])}</b><small>${escH(m.destacado[1] || "")}</small></div>`);
      if (foto && /foto-pendiente/.test(foto.getAttribute("src"))) dlg.classList.add("sin-foto"); else dlg.classList.remove("sin-foto");
      const wa = info.querySelector(".btn");
      if (wa) wa.innerHTML = `<span>Cotizar por WhatsApp</span><i aria-hidden="true">→</i>`;
    };
    new MutationObserver(arma).observe(dlg, { childList: true });
  }

  /* ---------- Catálogo de compra (nov 2026): intro de cada familia, tabla comparativa y recordatorio ---------- */
  const F = window.FAMILIAS_COMPRA || {};
  const MAT = window.MATERIALES || [];
  const escH = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const slugF = t => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  Object.entries(F).forEach(([cat, f]) => {
    const sec = document.getElementById("compra-" + slugF(cat)); if (!sec) return;
    const tit = sec.querySelector(".cat-titulo");
    tit.insertAdjacentHTML("afterbegin", `<span class="cat-cod">${f.codigo}</span>`);
    let h = `<p class="cat-intro aparece">${escH(f.intro)}</p>`;
    if (f.tabla) h += `<div class="cat-tabla aparece"><span class="ct-et">Cómo distinguirlos de un vistazo</span><div class="ct-scroll"><table>
      <thead><tr><th>Tipo</th>${f.tabla.cols.map(c => `<th>${escH(c)}</th>`).join("")}</tr></thead>
      <tbody>${f.tabla.filas.map(r => `<tr>${r.map((c, i) => i ? `<td>${escH(c)}</td>` : `<th scope="row">${escH(c)}</th>`).join("")}</tr>`).join("")}</tbody></table></div>
      ${f.tabla.nota ? `<p class="ct-nota">${escH(f.tabla.nota)}</p>` : ""}</div>`;
    tit.insertAdjacentHTML("afterend", h);
    if (f.recuerda) sec.querySelector(".rejilla").insertAdjacentHTML("afterend", `<aside class="recuerda aparece"><span>Recuerda</span><p>${escH(f.recuerda)}</p><ul><li>Sin plásticos</li><li>Sin baterías</li><li>Sin gomas</li><li>Sin fierro</li></ul></aside>`);
  });
  // tarjetas sin foto real: etiqueta visible
  document.querySelectorAll('.card-foto img[src*="foto-pendiente"]').forEach(img => img.closest(".card").classList.add("sin-foto"));
  // .aparece agregados después de app.js: se muestran de inmediato
  document.querySelectorAll(".cat-intro, .cat-tabla, .recuerda").forEach(e => e.classList.add("visto", "in"));

  /* ---------- Glosario: "Ver foto real" abre la ficha del material si ya tiene foto ---------- */
  document.querySelectorAll(".gl-ver[data-ver]").forEach(b => {
    const card = document.querySelector(`.card-btn[aria-label="Ver ficha de ${b.dataset.ver}"]`);
    if (card) { b.dataset.id = card.dataset.id; b.hidden = false; }
  });

  /* ---------- Mariposas ---------- */
  const caja = document.querySelector(".mariposas");
  if (!caja || quieto) return;
  const colores = [
    ["#f3efe4", "#cfc6ae", "#1f3b2d"],   // crema
    ["#b7d7c1", "#5f9a78", "#1f3b2d"],   // salvia
    ["#ecd08a", "#c99a3a", "#3a2e14"],   // dorada
    ["#dfeee4", "#9cc4a9", "#2e5a43"],   // menta
    ["#f3efe4", "#9cc4a9", "#1f3b2d"]
  ];
  const ala = (c, lado) => `
    <g class="ala ${lado}">
      <path d="M50 38 C38 10 14 4 8 14 C2 26 22 38 50 40 Z" fill="url(#g${c})" stroke="${colores[c][2]}" stroke-width="1.2" stroke-opacity=".55"/>
      <path d="M50 41 C30 44 16 56 22 66 C28 74 42 62 50 44 Z" fill="url(#g${c})" stroke="${colores[c][2]}" stroke-width="1.2" stroke-opacity=".55"/>
      <circle cx="16" cy="16" r="2.4" fill="${colores[c][2]}" opacity=".5"/>
    </g>`;
  const svg = c => `
    <svg viewBox="0 0 100 80" aria-hidden="true">
      <defs><radialGradient id="g${c}" cx="70%" cy="50%" r="70%"><stop offset="0" stop-color="${colores[c][0]}"/><stop offset="1" stop-color="${colores[c][1]}"/></radialGradient></defs>
      ${ala(c, "izq")}
      <g transform="translate(100 0) scale(-1 1)">${ala(c, "der")}</g>
      <rect x="48.6" y="30" width="2.8" height="22" rx="1.4" fill="${colores[c][2]}"/>
      <path d="M49.4 31 C47 24 44 21 41 20 M50.6 31 C53 24 56 21 59 20" stroke="${colores[c][2]}" stroke-width=".9" fill="none" stroke-linecap="round"/>
    </svg>`;

  const n = movil ? 3 : 5, bichos = [];
  let W = caja.clientWidth, H = caja.clientHeight;
  addEventListener("resize", () => { W = caja.clientWidth; H = caja.clientHeight; });
  for (let i = 0; i < n; i++) {
    const el = document.createElement("div"); el.className = "mariposa";
    el.innerHTML = svg(i % colores.length);
    el.style.setProperty("--f", (.13 + Math.random() * .08).toFixed(2) + "s");
    caja.appendChild(el);
    bichos.push({ el, x: Math.random() * W, y: H * (.15 + Math.random() * .5), vx: 0, vy: 0, fase: Math.random() * 100,
      esc: .75 + Math.random() * .45, planea: 0, ang: 0 });
  }
  let mxp = -9999, myp = -9999;
  addEventListener("pointermove", e => { const r = caja.getBoundingClientRect(); mxp = e.clientX - r.left; myp = e.clientY - r.top; }, { passive: true });
  const hero = caja.closest(".hero");
  let prev = performance.now();
  (function vuela(t) {
    const dt = Math.min(50, t - prev) / 16.7; prev = t;
    if (hero.getBoundingClientRect().bottom > 0) {
      for (const b of bichos) {
        b.fase += .006 * dt;
        // deambula: rumbo que cambia suave, con ganas de quedarse en la parte alta y media de la portada
        const ruta = Math.sin(b.fase * 1.7) * 2.2 + Math.sin(b.fase * .63 + 2) * 1.6;
        let ax = Math.cos(ruta) * .06, ay = Math.sin(ruta * 1.3) * .05 - .004;
        if (b.x < W * .05) ax += .08; if (b.x > W * .95) ax -= .08;
        if (b.y < H * .08) ay += .08; if (b.y > H * .7) ay -= .08;
        const dx = b.x - mxp, dy = b.y - myp, d2 = dx * dx + dy * dy;
        if (d2 < 150 * 150) { const d = Math.sqrt(d2) || 1; ax += dx / d * .35; ay += dy / d * .35; }   // se espantan con el cursor
        b.vx = (b.vx + ax * dt) * .97; b.vy = (b.vy + ay * dt) * .97;
        const v = Math.hypot(b.vx, b.vy), max = 2.4;
        if (v > max) { b.vx *= max / v; b.vy *= max / v; }
        // aleteo: a ratos planean
        const planea = Math.sin(b.fase * 3.1) > .82;
        if (planea !== b.planea) { b.planea = planea; b.el.classList.toggle("planea", planea); }
        const sube = Math.sin(t * .012 + b.fase * 40) * (planea ? .3 : 1.6);
        b.x += b.vx * dt; b.y += (b.vy + (planea ? .25 : 0)) * dt;
        b.ang += (Math.max(-50, Math.min(50, b.vx * 22)) - b.ang) * .06;   // se ladean hacia donde vuelan
        const px = b.x - R().mx * 30, py = b.y + sube - R().sp * H * .4;
        b.el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) rotate(${b.ang.toFixed(1)}deg) scale(${b.esc})`;
      }
    }
    requestAnimationFrame(vuela);
  })(prev);
})();

/* Prompt 51 · Lupas del glosario: en las fotos de "Así se ven" y en su ficha abierta se marca el componente (lupas.js) */
(() => {
  if (!window.ponLupa) return;
  const pon = () => {
    document.querySelectorAll('[data-grupo="basicos"] .card-foto').forEach(c => { const i = c.querySelector("img"); if (i) window.ponLupa(c, i.getAttribute("src"), 40); });
    document.querySelectorAll("#ficha .ficha-foto").forEach(c => { const i = c.querySelector("img"); if (i) window.ponLupa(c, i.getAttribute("src"), 36); });
  };
  pon();
  new MutationObserver(pon).observe(document.body, { childList: true, subtree: true });
})();

/* Prompt 54 · Procesadores: fotos de panza y espalda DENTRO de la ficha de su procesador (reversos.js).
   Tocar una miniatura la muestra en grande en la mitad de la foto; "Foto principal" regresa a la original. */
(() => {
  const R = window.REVERSOS || {};
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pon = () => {
    const dlg = document.getElementById("ficha");
    if (!dlg || !dlg.open || dlg.querySelector(".rev-tiras")) return;
    const cod = ((dlg.querySelector(".ficha-chip b, .eyebrow")?.textContent || "").match(/(\d+(?:\.\d+)+)/) || [])[1];
    const lista = R[cod]; if (!lista) return;
    const foto = dlg.querySelector(".ficha-foto img"), ul = dlg.querySelector(".ficha-info ul");
    if (!foto || !ul) return;
    const orig = foto.getAttribute("src");
    const todos = [{ img: orig, t: "Foto principal", s: "La ficha completa" }, ...lista];
    const caja = document.createElement("div");
    caja.innerHTML = `<h4>Panza y espalda</h4><div class="rev-tiras">${todos.map((r, i) =>
      `<button type="button" class="rev${i ? "" : " activo"}" data-src="${r.img}" aria-pressed="${!i}"><img src="${r.img}" alt="" loading="lazy"><span><b>${esc(r.t)}</b>${esc(r.s)}</span></button>`).join("")}</div>`;
    ul.after(...caja.childNodes);
    dlg.querySelectorAll(".rev").forEach(b => b.onclick = () => {
      foto.src = b.dataset.src;
      dlg.querySelectorAll(".rev").forEach(x => { x.classList.toggle("activo", x === b); x.setAttribute("aria-pressed", x === b); });
    });
  };
  new MutationObserver(pon).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open"] });
})();
