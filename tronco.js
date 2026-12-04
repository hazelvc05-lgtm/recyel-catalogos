/* RECYEL · Portada: tronco fotorrealista con musgo que crece mientras carga la página.
   Técnica (la misma de la roca flotante): imágenes fotorrealistas generadas con IA y recortadas,
   animadas con parallax, flotación y luz. Dos fotos idénticas del tronco (sin musgo / con musgo)
   y una máscara de dónde está el musgo; un shader de WebGL revela el musgo con ruido orgánico,
   creciendo desde varias semillas conforme avanza la carga. */
(() => {
  const capa = document.querySelector(".tronco-capa");
  const cv = document.getElementById("tronco");
  const esp = document.getElementById("esporas");
  const aviso = document.querySelector(".desliza");
  if (!capa || !cv) return;

  const movil = matchMedia("(max-width: 820px)").matches;
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = movil ? "-m" : "";
  const V = capa.dataset.v || "?v=10";
  const DIR = capa.dataset.carpeta || "img/tronco";   // boceto 3 usa otra imagen (img/bosque)
  const crece = capa.dataset.crece !== "no";
  const R = window.RECYEL || (window.RECYEL = { sp: 0, mx: 0, my: 0 });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const emite = (n, d) => dispatchEvent(new CustomEvent(n, { detail: d }));
  const suave = t => t * t * (3 - 2 * t);

  /* ---------- Descarga con progreso real ---------- */
  const partes = { base: 0, musgo: 0, mascara: 0, relieve: 0 };
  const pesos = { base: 1, musgo: .6, mascara: .4 };
  async function trae(clave, url) {
    const r = await fetch(url);
    const total = +r.headers.get("content-length") || 0;
    let blob;
    if (r.body && total) {
      const rd = r.body.getReader(), trozos = []; let n = 0;
      for (;;) {
        const { done, value } = await rd.read(); if (done) break;
        trozos.push(value); n += value.length; partes[clave] = n / total;
      }
      blob = new Blob(trozos);
    } else blob = await r.blob();
    partes[clave] = 1;
    try { return await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" }); }
    catch (e) { return await createImageBitmap(blob); }
  }

  /* ---------- WebGL ---------- */
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return sinWebGL();

  const VS = `attribute vec2 p; varying vec2 v; void main(){ v = vec2(p.x*.5+.5, .5-p.y*.5); gl_Position = vec4(p,0.,1.); }`;
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D tB, tM, tK, tR;
uniform float g, asp, t, P, hojas, todo;
uniform vec3 sombra;
uniform vec2 luz;
vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return -1. + 2.*fract(sin(p)*43758.5453); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p), u = f*f*(3.-2.*f);
  return mix(mix(dot(h2(i),f), dot(h2(i+vec2(1,0)),f-vec2(1,0)),u.x), mix(dot(h2(i+vec2(0,1)),f-vec2(0,1)), dot(h2(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y); }
float fbm(vec2 p){ float s = 0., a = .5; for(int i=0;i<5;i++){ s += a*ns(p); p *= 2.03; a *= .5; } return s; }
void main(){
  // el lienzo es más alto que la foto (margen P arriba y abajo) para que quepa la sombra
  vec2 uv0 = vec2(v.x, (v.y - P) / (1. - 2.*P));
  float dentro = step(0., uv0.y) * step(uv0.y, 1.);
  // PROFUNDIDAD: parallax por capas, lo más cercano se mueve más con el cursor
  float z0 = texture2D(tR, uv0).b;
  vec2 par = vec2(luz.x * .018, luz.y * .05);
  vec2 uv = uv0 - par * (z0 - .35);
  float z = texture2D(tR, uv).b;
  uv = uv0 - par * (z - .35);
  // HOJAS AL VIENTO: helechos y musgo que cuelga se mecen solos, cada hoja con su propio ritmo
  if (hojas > 0.) {
    float sw = texture2D(tK, uv).g * hojas;
    if (sw > .002) {
      float fase = ns(uv0 * vec2(11., 5.)) * 9.;
      float rafaga = .65 + .35 * sin(t * .37 + uv0.x * 3.);
      float r1 = sin(t * 1.25 + fase + uv0.x * 16.) + .45 * sin(t * 2.9 + fase * 1.7);
      float r2 = cos(t * 1.05 + fase * 1.3 + uv0.y * 9.);
      uv += vec2(r1 * .0042, r2 * .0065) * sw * rafaga;
    }
  }
  vec4 b = texture2D(tB, uv);
  vec4 m = texture2D(tM, uv);
  // TODO EL TRONCO (boceto 3): primero aparece la madera con las tarjetas, creciendo de izquierda a derecha
  // con un frente orgánico; el musgo empieza a crecer cuando ya va la mitad del tronco
  float gM = g, aT = 1., frente = 0.;
  if (todo > 0.) {
    float gT = clamp(g / .55, 0., 1.);
    gM = clamp((g - .3) / .7, 0., 1.);
    if (gT < 1.) {
      vec2 q0 = vec2(uv0.x*asp, uv0.y);
      float n0 = fbm(q0*2.6) * .5 + .5, f0 = fbm(q0*38.) * .5 + .5;
      float u0 = uv0.x * 1.0 + n0 * .28 + f0 * .1 + abs(uv0.y - .5) * .12;
      float x0 = (gT * 1.5 - u0) / .1;
      float pt = ns(q0*160.) * .5 + .5;
      aT = smoothstep(0., 1., clamp(x0 * 1.3 + (pt - .5) * .8, 0., 1.));
      frente = aT * (1. - aT) * 4.;
    }
    b.a *= aT;
  }
  float k = texture2D(tK, uv).r;
  vec3 rel = texture2D(tR, uv).rgb;
  z = rel.b;
  float r = k, edad = 1.;
  if (gM < 1.) {
    vec2 q = vec2(uv.x*asp, uv.y);
    // semillas: el musgo nace en varios puntos del tronco y se extiende
    float d = 9.;
    d = min(d, length(q - vec2(.16*asp, .46)));
    d = min(d, length(q - vec2(.31*asp, .40)));
    d = min(d, length(q - vec2(.52*asp, .52)));
    d = min(d, length(q - vec2(.64*asp, .30)));
    d = min(d, length(q - vec2(.78*asp, .36)));
    d = min(d, length(q - vec2(.95*asp, .22)));
    d = min(d, length(q - vec2(.57*asp, .80)));
    float n = fbm(q*4.) * .5 + .5;
    float fino = fbm(q*55.) * .5 + .5;
    // el musgo entra primero por las grietas (corteza más oscura)
    float grieta = 1. - dot(b.rgb, vec3(.333));
    float u = d*1.5 + n*.32 + fino*.18 - grieta*.2;
    // helechos y brotes que sobresalen: salen al final y van subiendo desde el tronco
    u += (1. - b.a) * (.2 + (.45 - uv.y) * .5);
    u = clamp(u, 0., 1.2);
    float G = gM * 1.32;
    float x = (G - u) / .18;
    edad = clamp(x, 0., 1.);
    // aparece en puntitos sueltos que se van juntando, no como una mancha de golpe
    float punto = ns(q*140.) * .5 + .5;
    r = smoothstep(0., 1., clamp(x*1.5 + (punto - .5)*.9, 0., 1.)) * k;
  }
  // el musgo recién nacido es más pálido y amarillento; madura a su verde con el tiempo
  r *= aT;
  float lm = dot(m.rgb, vec3(.333));
  vec3 joven = mix(vec3(lm), m.rgb, .5) * vec3(1.06, 1.03, .82);
  vec3 mc = mix(joven, m.rgb, smoothstep(0., 1., edad));
  float A = mix(b.a, m.a, r) * dentro;
  vec3 c = (b.rgb*b.a*(1.-r) + mc*m.a*r) * dentro;

  // LUZ 3D: normales del relieve iluminadas por una luz que sigue al cursor
  vec2 nxy = rel.rg * 2. - 1.;
  vec3 N = normalize(vec3(nxy, sqrt(max(.05, 1. - dot(nxy, nxy)))));
  vec3 L = normalize(vec3(-.45 + luz.x * 1.6, .65 - luz.y * 1.3, .7));
  float dif = dot(N, L);
  c *= mix(.72, 1.2, clamp(dif * .5 + .5, 0., 1.));
  // brillo leve en la corteza húmeda y luz de contorno del lado de la luz
  vec3 H = normalize(L + vec3(0., 0., 1.));
  c += vec3(1., .98, .9) * pow(max(dot(N, H), 0.), 40.) * .10 * A * (1. - r * .6);
  c += vec3(.95, .97, .88) * pow(1. - N.z, 2.2) * max(dot(normalize(nxy + 1e-4), L.xy), 0.) * .22 * A;
  // oclusión: los bordes (arriba y abajo del cilindro) se oscurecen y el tronco se ve redondo
  c *= mix(.62, 1., smoothstep(.0, .55, z));
  // brillo suave en el borde que va apareciendo
  c += vec3(.86, .96, .78) * frente * .22 * A;

  // SOMBRA proyectada sobre la página: separa el tronco del fondo, como si saliera de la pantalla
  vec2 so = vec2(-luz.x * .02 + .006, .085 + luz.y * .03);
  float sh = 0.;
  for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
    vec2 o = vec2(float(i) * .006, float(j) * .016);
    vec2 su = uv0 - so + o;
    sh += texture2D(tB, su).a * step(0., su.y) * step(su.y, 1.);
  }
  sh = sh / 25. * .34 * (todo > 0. ? clamp(g / .55, 0., 1.) : 1.);
  float sa = sh * (1. - A);
  gl_FragColor = vec4(c + sombra * sa, A + sa);
}`;
  const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  let pr;
  try {
    pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link");
  } catch (e) { console.warn(e); return sinWebGL(); }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const ap = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(pr, n);
  const uG = U("g"), uAsp = U("asp"), uT = U("t"), uLuz = U("luz"), uSombra = U("sombra");
  const PAD = .14;
  gl.uniform1f(U("P"), PAD);
  gl.uniform1f(U("hojas"), capa.dataset.hojas === "si" && !quieto ? 1 : 0);   // boceto 3: hojas que se mecen solas
  const todo = capa.dataset.aparece === "todo" && !quieto;   // boceto 3: aparece todo el tronco, no solo el musgo
  gl.uniform1f(U("todo"), todo ? 1 : 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);

  function textura(unidad, fuente, vacio = [0, 0, 0, 0]) {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (fuente) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(vacio));
    return tx;
  }
  gl.uniform1i(U("tB"), 0); gl.uniform1i(U("tM"), 1); gl.uniform1i(U("tK"), 2); gl.uniform1i(U("tR"), 3);
  textura(1, null); textura(2, null); textura(3, null, [128, 128, 0, 255]);

  let asp = 2752 / 960, hayBase = false, hayMusgo = false, anchoMax = 2752;
  function medida() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const w = Math.min(Math.round(cv.clientWidth * dpr), anchoMax), h = Math.round(w / asp * (1 + 2 * PAD));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  }
  addEventListener("resize", medida);

  /* ---------- Carga ---------- */
  trae("base", `${DIR}/base${S}.webp${V}`).then(img => {
    asp = img.width / img.height; anchoMax = Math.min(img.width, gl.getParameter(gl.MAX_TEXTURE_SIZE)); textura(0, img); hayBase = true; medida();
    emite("tronco-base");
    trae("relieve", `${DIR}/relieve${S}.webp${V}`).then(rl => textura(3, rl)).catch(() => {});
    return Promise.all([trae("musgo", `${DIR}/musgo${S}.webp${V}`), trae("mascara", `${DIR}/mascara${S}.png${V}`)]);
  }).then(([m, k]) => { textura(1, m); textura(2, k); hayMusgo = true; })
    .catch(e => {
      // Si se abre el archivo con doble clic (file://) el navegador bloquea la descarga: se muestra la foto fija
      console.warn("tronco", e);
      if (!hayBase) return sinWebGL();
      emite("tronco-base"); hayMusgo = true;
    });

  // progreso de la carga de la base, para la pantalla de carga
  (function pb() { emite("tronco-progreso", partes.base); if (!hayBase) requestAnimationFrame(pb); })();

  /* ---------- Esporas (partículas suaves con profundidad) ---------- */
  const ctx = esp && esp.getContext("2d");
  const motas = [];
  const punto = document.createElement("canvas"); punto.width = punto.height = 64;
  let tono = "";
  function pintaPunto() {
    const oscuro = document.documentElement.dataset.tema === "oscuro" || document.body.classList.contains("b2");
    tono = oscuro ? "241,237,229" : "31,59,45";
    const p = punto.getContext("2d"); p.clearRect(0, 0, 64, 64);
    const gr = p.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${tono},1)`); gr.addColorStop(.35, `rgba(${tono},.45)`); gr.addColorStop(1, `rgba(${tono},0)`);
    p.fillStyle = gr; p.fillRect(0, 0, 64, 64);
  }
  pintaPunto(); addEventListener("tema", pintaPunto);
  function siembra() {
    if (!esp) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    esp.width = esp.clientWidth * dpr; esp.height = esp.clientHeight * dpr;
    motas.length = 0;
    const n = movil ? 34 : 70;
    for (let i = 0; i < n; i++) motas.push({
      x: Math.random(), y: Math.random(), z: .25 + Math.random() * .9,
      v: .006 + Math.random() * .014, f: Math.random() * 6.28, a: .18 + Math.random() * .4
    });
  }
  siembra(); addEventListener("resize", siembra);
  function dibujaEsporas(t, dt) {
    if (!ctx) return;
    const W = esp.width, H = esp.height, dpr = W / Math.max(1, esp.clientWidth);
    ctx.clearRect(0, 0, W, H);
    for (const m of motas) {
      if (!quieto) { m.y -= m.v * dt * m.z * .9; if (m.y < -.05) { m.y = 1.05; m.x = Math.random(); } }
      const x = (m.x + Math.sin(t * .0003 + m.f) * .015 - R.mx * .05 * m.z) * W;
      const y = (m.y - R.my * .03 * m.z - R.sp * .25 * m.z) * H;
      const s = (m.z > 1 ? 22 : 7 + m.z * 9) * dpr;
      ctx.globalAlpha = m.a * (m.z > 1 ? .35 : 1) * (.6 + .4 * Math.sin(t * .001 + m.f * 3));
      ctx.drawImage(punto, x - s / 2, y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Ciclo ---------- */
  // Para revisar el crecimiento: index.html?musgo=0.4 congela el musgo en ese punto (0 a 1)
  const fijo = parseFloat(new URLSearchParams(location.search).get("musgo"));
  let g = quieto ? 1 : 0, tBase = 0, avisoListo = false, prev = performance.now();
  const escena = cv.closest(".escena");
  const hero = cv.closest(".hero");
  function cuadro(t) {
    const dt = Math.min(64, t - prev) / 1000; prev = t;
    const visible = hero.getBoundingClientRect().bottom > 0;
    if (hayBase && !tBase && !document.body.classList.contains("cargando")) { tBase = t; capa.classList.add("entra"); }

    // crecimiento: limitado por la carga real y por el tiempo (~6.5 s), para que siempre se vea crecer
    if (tBase && g < 1) {
      const real = (partes.musgo * .55 + partes.mascara * .3 + (document.readyState === "complete" ? .15 : .05));
      const tiempo = clamp((t - tBase - (todo ? 150 : 450)) / (todo ? 8500 : 6500));
      // con «todo», la madera puede ir apareciendo aunque el musgo siga descargando
      const meta = hayMusgo ? Math.min(real, suave(tiempo)) : todo ? Math.min(.5, suave(tiempo)) : 0;
      if (!crece) g = 1; else
      if (fijo >= 0 && fijo < 1) { g = fijo; if (aviso) aviso.textContent = `Musgo fijo · ${Math.round(g * 100)}%`; } else
      g = quieto ? 1 : Math.min(1, g + Math.max(0, meta - g) * .12 + (meta >= 1 && g > .985 ? 1 : 0));
      if (aviso) aviso.textContent = `${todo ? "Creciendo" : "Cargando musgo"} · ${Math.round(g * 100)}%`;
    }
    if (g >= 1 && !avisoListo && aviso) { avisoListo = true; aviso.textContent = "Desliza"; aviso.classList.add("listo"); emite("tronco-listo"); }

    if (visible) {
      // flotación, inclinación con el cursor y acercamiento con el scroll
      const s = t / 1000;
      const bob = quieto ? 0 : Math.sin(s * .7) * 7;
      const rz = quieto ? 0 : Math.sin(s * .45) * .35;
      const ry = R.mx * 11, rx = -R.my * 8;
      const zoom = 1 + R.sp * (movil ? .35 : .6);
      const sube = R.sp * -14;
      capa.style.transform = `translate(-50%, -50%) translate3d(${R.mx * -18}px, calc(${bob}px + ${sube}vh), 0) rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${zoom})`;
      capa.style.opacity = 1 - clamp((R.sp - .72) / .28);
      capa.style.setProperty("--bob", (bob + 7) / 14);
      if (escena) { escena.style.setProperty("--cx", (R.mx + .5) * 100 + "%"); escena.style.setProperty("--cy", (R.my + .5) * 100 + "%"); }

      if (hayBase) {
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform1f(uG, g); gl.uniform1f(uAsp, asp); gl.uniform1f(uT, s);
        gl.uniform2f(uLuz, R.mx, R.my);
        if (document.documentElement.dataset.tema === "oscuro" || document.body.classList.contains("b2")) gl.uniform3f(uSombra, 0, .02, .01); else gl.uniform3f(uSombra, .07, .12, .09);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      dibujaEsporas(t, dt);
    }
    requestAnimationFrame(cuadro);
  }
  requestAnimationFrame(cuadro);

  function sinWebGL() {
    const img = new Image(); img.src = `${DIR}/musgo${S}.webp${V}`; img.alt = ""; img.className = "tronco-img";
    cv.replaceWith(img); capa.classList.add("entra");
    img.decode().catch(() => {}).finally(() => { emite("tronco-base"); emite("tronco-listo"); if (aviso) aviso.textContent = "Desliza"; });
  }
})();
