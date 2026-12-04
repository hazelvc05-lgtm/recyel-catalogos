/* RECYEL · Lupas del glosario: señalan en la foto real qué parte de la tarjeta es el componente del que se habla.
   La foto no se recorta: se marca el componente con un aro y se muestra ampliado en una lupa aparte, en la esquina contraria.
   Coordenadas en % de la foto cuadrada: x, y = centro del componente; r = radio de la zona que se amplía.
   Varios puntos (con letra) = solo aros con su letra, sin lupa; la leyenda está en el texto de la ficha.
   Lo usan boceto3.js (página web) y catalogo-pdf.html (PDF). */
(() => {
  const L = {
    tarjeta_electronica_detalle: [
      { x: 22, y: 52, r: 8, n: "A", t: "Pistas de cobre" },
      { x: 66, y: 26, r: 5, n: "B", t: "Pads" },
      { x: 53, y: 29, r: 7, n: "C", t: "Componentes" },
      { x: 39, y: 44, r: 11, n: "D", t: "Microcontrolador" }],
    circuitos_integrados: [{ x: 54, y: 35, r: 11, t: "Circuito integrado" }],
    procesadores_detalle: [{ x: 33, y: 22, r: 20, t: "Procesador" }],
    microprocesador_zoom: [{ x: 35, y: 62, r: 20, t: "Microprocesador" }],
    img_5413: [{ x: 70, y: 64, r: 16, t: "Resistencias" }],
    condensadores_placa: [{ x: 47, y: 38, r: 18, t: "Condensador" }]
  };
  const clave = src => (src || "").split("/").pop().replace(/\.\w+(\?.*)?$/, "");
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  /* caja: elemento posicionado donde la foto llena un cuadrado. src: la foto. tam: tamaño de la lupa en % de la caja */
  function ponLupa(caja, src, tam = 38) {
    const pts = L[clave(src)];
    if (!pts || caja.querySelector(".lupa-capa")) return false;
    const capa = document.createElement("div");
    capa.className = "lupa-capa"; capa.setAttribute("aria-hidden", "true");
    let h = "";
    if (pts.length > 1) {
      pts.forEach(p => { h += `<span class="lupa-aro con-letra" style="left:${p.x}%;top:${p.y}%;width:${p.r * 2}%"><b>${p.n}</b></span>`; });
    } else {
      const p = pts[0], r = p.r;
      const izq = p.x > 50, arriba = p.y > 50;                     // la lupa va a la esquina contraria al componente
      const m = 4, lx = izq ? m + tam / 2 : 100 - m - tam / 2, ly = arriba ? m + tam / 2 : 100 - m - tam / 2;
      const bx = lim((p.x - r) / (100 - 2 * r) * 100, 0, 100), by = lim((p.y - r) / (100 - 2 * r) * 100, 0, 100);
      const dx = lx - p.x, dy = ly - p.y, d = Math.hypot(dx, dy) || 1;   // la línea sale del borde del aro
      h += `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="${p.x + dx / d * r}" y1="${p.y + dy / d * r}" x2="${lx}" y2="${ly}"/></svg>
        <span class="lupa-aro" style="left:${p.x}%;top:${p.y}%;width:${r * 2}%"></span>
        <span class="lupa" style="left:${lx}%;top:${ly}%;width:${tam}%;background-image:url('${src}');background-size:${100 * 100 / (2 * r)}%;background-position:${bx}% ${by}%"></span>
        <span class="lupa-txt" style="left:${lx}%;top:${arriba ? ly + tam / 2 + 1.5 : ly - tam / 2 - 1.5}%;${arriba ? "" : "transform:translate(-50%,-100%)"}">${p.t}</span>`;
    }
    capa.innerHTML = h;
    caja.appendChild(capa);
    return true;
  }
  window.LUPAS = L;
  window.ponLupa = ponLupa;
})();
