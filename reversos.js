/* RECYEL · Prompt 54 · Procesadores: panza y espalda.
   Panza = el lado de los pines picudos dorados. Espalda = el lado de atrás.
   Criterio de compra: es "dorado" solo si la placa dorada está en la panza.
   Las fotos de reversa van DENTRO de la ficha de su procesador (no son fichas aparte).
   Se carga justo después de datos.js en boceto3.html y en catalogo-pdf.html (datos.js no se toca). */
(() => {
  const R = window.REVERSOS = {
    "2.1.1": [
      { img: "img/procesador_panza_dorada.jpg", t: "Panza dorada", s: "Placa dorada entre los pines: se compra como dorado" },
      { img: "img/procesador_espalda_aluminio.jpg", t: "Espalda dorada grande", s: "Casi siempre es aluminio pintado; lo que cuenta es la panza" }
    ],
    "2.1.2": [
      { img: "img/procesador_espalda_dorada_chica.jpg", t: "Espalda dorada chica", s: "Se compra como porcelana, aunque se venda como dorado" },
      { img: "img/procesador_espalda_placa_metal.jpg", t: "Placa metálica atrás", s: "Tráelo sin ella: pesa 5 g y se cuenta como tara" }
    ]
  };
  const M = window.MATERIALES || [], F = window.FAMILIAS_COMPRA || {};
  const por = c => M.find(m => m.codigo === c);

  const d = por("2.1.1");
  if (d) {
    d.caracteristicas = [
      "Cuerpo de cerámica/porcelana, color café oscuro.",
      "Panza: el lado de los pines picudos dorados.",
      "Placa dorada en la panza, al centro de los pines.",
      "Solo se compra como dorado si la placa dorada está en la panza.",
      "Placa dorada chica en la espalda: es dorada. Si es grande, casi siempre es aluminio pintado."
    ];
    d.destacado = ["Panza dorada", "placa dorada del lado de los pines"];
  }
  const p = por("2.1.2");
  if (p) {
    p.caracteristicas = [
      "Cuerpo de cerámica/porcelana, color café oscuro.",
      "Panza con pines dorados, sin placa dorada al centro.",
      "Si la placa dorada está en la espalda, se compra como porcelana (se vende como dorado).",
      "Si trae placa metálica en la espalda, se recibe sin ella: pesa 5 g y se cuenta como tara."
    ];
    p.destacado = ["Espalda dorada", "se compra como porcelana"];
  }
  const fp = F["Procesadores"];
  if (fp) {
    if (fp.tabla) {
      fp.tabla.filas.forEach(r => {
        if (/^2\.1\.1/.test(r[0])) r[4] = "Placa dorada en la panza";
        if (/^2\.1\.2/.test(r[0])) r[4] = "Sin placa dorada en la panza";
      });
      fp.tabla.nota = "Panza: el lado de los pines picudos dorados. Espalda: el lado de atrás.";
    }
    fp.recuerda = "Es dorado solo si la placa dorada está en la panza. Con la placa en la espalda se compra como porcelana. La placa metálica de la espalda se quita antes de traerlo: pesa 5 g y se cuenta como tara.";
  }
})();
