// Funciones comunes de dibujo. Todo depende solo del tiempo: nada guarda estado entre un cuadro y otro.
const SK = (() => {
  // vertical (1080 x 1920) u horizontal (1920 x 1080): lo pone dibujo.mjs en <html data-formato>, según «formato» de video.json
  const HORIZONTAL = document.documentElement.dataset.formato === "horizontal", W = HORIZONTAL ? 1920 : 1080, H = HORIZONTAL ? 1080 : 1920;
  const PALETA = {
    paper: "#F2EEE4", ink: "#1C1B18", muted: "#6F6A60",
    teal: "#2EB1BC", ambar: "#F2A03D", violeta: "#8B6CEF", coral: "#F2705C",
  };
  const FUENTES = { marker: '"Permanent Marker"', hand: '"Patrick Hand"', body: "Nunito" };
  // Aspecto de letras y fondos de cada estilo (video.json → «estilo»). El 3D de cada estilo está en piezas/estilos.js
  const TEMAS = {
    realista: { velo: "4,6,9", fuerza: 0.72, fondo: ["#0E1519", "#05070A"], caja: "rgba(5,7,10,0.62)", redondo: 18, dicha: "#F2F5F5", falta: "rgba(242,245,245,0.38)", actual: "#071012" },
    papel: { velo: "18,60,96", fuerza: 0.16, fondo: ["#33506B", "#1B2F45"], caja: "#FBF6EA", redondo: 5, dicha: "#22364A", falta: "rgba(34,54,74,0.38)", actual: "#10202E", capas: ["#9AD3E0", "#6FB6CF", "#4A93B4", "#336F91", "#24526F", "#193A52"] },
    plastilina: { velo: "30,50,110", fuerza: 0.16, fondo: ["#54407A", "#2A1C46"], caja: "rgba(46,30,74,0.92)", redondo: 44, dicha: "#FFF8EC", falta: "rgba(255,248,236,0.42)", actual: "#1E1233", capas: ["#A48DDB", "#8A73C8", "#705AB3", "#58449A", "#43327F", "#312363"] },
    neon: { velo: "8,2,20", fuerza: 0.42, fondo: ["#1D0C38", "#06020E"], caja: "rgba(10,3,24,0.74)", redondo: 14, dicha: "#FFFFFF", falta: "rgba(214,196,255,0.45)", actual: "#0B0418" },
  };
  let TEMA = TEMAS.realista, ESTILO = "realista", PESO = 400;
  const tema = () => TEMA;
  function ponerTema(estilo, letras = {}) {
    if (TEMAS[estilo]) { ESTILO = estilo; TEMA = TEMAS[estilo]; }
    if (letras.titulo) FUENTES.marker = `"${letras.titulo}"`;
    if (letras.texto) FUENTES.body = `"${letras.texto}"`;
  }
  const _tono = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  // letras grandes del estilo: recortadas en papel, amasadas en plastilina o tubos de neón
  function _letras(ctx, str, tam, color) {
    const blanco = color === "#F2F5F5" || color === PALETA.paper, r = azar([...str].reduce((h, l) => (Math.imul(h, 31) + l.charCodeAt(0)) >>> 0, 9)), L = [...str], an = L.map(l => ctx.measureText(l).width);
    const aire = ESTILO === "neon" ? 0 : tam * 0.035, total = an.reduce((a, b) => a + b, 0) + aire * (L.length - 1); let x = -total / 2;
    const puestas = L.map((l, i) => { const q = { l, x: x + an[i] / 2, g: (r() - 0.5) * (ESTILO === "neon" ? 0 : 0.11), y: (r() - 0.5) * tam * (ESTILO === "neon" ? 0 : 0.07) }; x += an[i] + aire; return q; });
    ctx.textAlign = "center"; ctx.lineJoin = "round";
    const pasada = f => puestas.forEach(q => { if (q.l === " ") return; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.g); f(q.l); ctx.restore(); });
    if (ESTILO === "papel") {
      ctx.strokeStyle = "#FBF6EA"; ctx.lineWidth = tam * 0.25; ctx.shadowColor = "rgba(8,16,28,.45)"; ctx.shadowBlur = tam * 0.09; ctx.shadowOffsetY = tam * 0.07; ctx.shadowOffsetX = tam * 0.03; pasada(l => ctx.strokeText(l, 0, 0));
      ctx.shadowColor = "transparent"; pasada(l => ctx.strokeText(l, 0, 0));
      ctx.shadowColor = "rgba(8,16,28,.30)"; ctx.shadowBlur = tam * 0.03; ctx.shadowOffsetY = tam * 0.022; ctx.shadowOffsetX = tam * 0.01; ctx.fillStyle = blanco ? "#22364A" : color; pasada(l => ctx.fillText(l, 0, 0));
    } else if (ESTILO === "plastilina") {
      const base = blanco ? "#FFF3DE" : color; ctx.strokeStyle = blanco ? "#5B3F94" : _tono(color, -0.55); ctx.lineWidth = tam * 0.17; ctx.shadowColor = "rgba(20,8,40,.5)"; ctx.shadowBlur = tam * 0.12; ctx.shadowOffsetY = tam * 0.08; pasada(l => ctx.strokeText(l, 0, tam * 0.035));
      ctx.shadowColor = "transparent"; ctx.fillStyle = _tono(base, 0.62); pasada(l => ctx.fillText(l, -tam * 0.012, -tam * 0.022));
      const g = ctx.createLinearGradient(0, -tam * 0.4, 0, tam * 0.42); g.addColorStop(0, _tono(base, 0.16)); g.addColorStop(0.55, base); g.addColorStop(1, _tono(base, -0.24)); ctx.fillStyle = g; pasada(l => ctx.fillText(l, tam * 0.008, tam * 0.012));
    } else {
      const tubo = blanco ? "#FF6AD5" : color; ctx.strokeStyle = tubo; ctx.shadowColor = tubo;
      for (const [w, b, a] of [[0.15, 0.55, 0.35], [0.10, 0.25, 0.7]]) { ctx.save(); ctx.globalAlpha *= a; ctx.lineWidth = tam * w; ctx.shadowBlur = tam * b; pasada(l => ctx.strokeText(l, 0, 0)); ctx.restore(); }
      ctx.shadowBlur = tam * 0.08; ctx.fillStyle = blanco ? "#FFF4FC" : _tono(color, 0.82); pasada(l => ctx.fillText(l, 0, 0));
    }
  }
  // cuánto mide de ancho un texto con la letra de los títulos grandes
  function ancho(ctx, str, tam) {
    ctx.save(); ctx.font = `${PESO} ${tam}px ${FUENTES.marker}`; const suelta = ESTILO === "papel" || ESTILO === "plastilina", w = suelta ? [...str].reduce((s, l) => s + ctx.measureText(l).width, 0) + tam * 0.035 * (str.length - 1) : ctx.measureText(str).width; ctx.restore(); return w;
  }
  // tira de papel o de barro detrás de un texto chico, para que se lea sobre cualquier cielo. El texto se centra en x, y
  function cinta(ctx, x, y, ancho, tam) {
    if (ESTILO !== "papel" && ESTILO !== "plastilina") return false;
    ctx.save(); ctx.fillStyle = TEMA.caja; ctx.shadowColor = "rgba(8,16,28,.38)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6; ctx.beginPath(); const h = tam * 1.62, w = ancho + tam * 1.1, l = x - w / 2, a = y - h / 2;
    if (ESTILO === "papel") { const r = azar(Math.round(ancho)); ctx.moveTo(l, a + 3 * r()); ctx.lineTo(l + w, a - 5 * r()); ctx.lineTo(l + w - 5 * r(), a + h); ctx.lineTo(l + 6 * r(), a + h + 4 * r()); ctx.closePath(); } else ctx.roundRect(l, a, w, h, h / 2);
    ctx.fill(); ctx.restore(); return true;
  }
  // color principal: un nombre de esta lista o un color propio («#FF6A3D»)
  const ACENTOS = { teal: "#2EB1BC", ambar: "#E8A33D", violeta: "#9B7CFF", coral: "#F2705C", lima: "#A6D64B",
                    rosa: "#F06AA6" };
  const acento = (paleta, defecto = "teal") => (/^#[0-9a-f]{6}$/i.test(paleta || "") ? paleta : null) || ACENTOS[paleta] || ACENTOS[defecto];

  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, u) => a + (b - a) * u;
  const tramo = (t, t0, t1) => clamp((t - t0) / (t1 - t0));          // 0 antes de t0, 1 después de t1
  const ease = {
    inOut: u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
    out: u => 1 - Math.pow(1 - u, 3),
    outQuint: u => 1 - Math.pow(1 - u, 5),
    back: u => { const c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); },
  };

  // Azar con semilla (mulberry32): mismo resultado en cada cuadro y en cada render.
  function azar(semilla) {
    let a = semilla >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Ruido de valor 3D suave (x, y, tiempo) y su suma por octavas.
  function _h(i, j, k) {
    let n = (i * 374761393 + j * 668265263 + k * 1274126177) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const _s = u => u * u * (3 - 2 * u);
  function ruido(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
    const fx = _s(x - i), fy = _s(y - j), fz = _s(z - k);
    const c = (a, b, d) => _h(i + a, j + b, k + d);
    const x00 = lerp(c(0, 0, 0), c(1, 0, 0), fx), x10 = lerp(c(0, 1, 0), c(1, 1, 0), fx);
    const x01 = lerp(c(0, 0, 1), c(1, 0, 1), fx), x11 = lerp(c(0, 1, 1), c(1, 1, 1), fx);
    return lerp(lerp(x00, x10, fy), lerp(x01, x11, fy), fz);
  }
  function fbm(x, y, z, octavas = 4) {
    // cada octava va girada para que no se note la cuadrícula del ruido de valor
    let s = 0, a = 0.5, n = 0;
    const co = Math.cos(0.62), si = Math.sin(0.62);
    for (let o = 0; o < octavas; o++) {
      s += a * ruido(x, y, z + o * 7.1); n += a; a *= 0.5;
      const nx = (co * x - si * y) * 2.03 + 3.7, ny = (si * x + co * y) * 2.03 - 1.9;
      x = nx; y = ny; z *= 1.6;
    }
    return s / n;
  }

  // Gradiente de color: stops = [[0, "#000"], [1, "#fff"]]
  function _rgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function gradiente(stops) {
    const s = stops.map(([p, c]) => [p, _rgb(c)]);
    return u => {
      u = clamp(u);
      for (let i = 1; i < s.length; i++) {
        if (u <= s[i][0]) {
          const v = (u - s[i - 1][0]) / (s[i][0] - s[i - 1][0] || 1);
          return s[i - 1][1].map((c, k) => c + (s[i][1][k] - c) * v);
        }
      }
      return s[s.length - 1][1];
    };
  }

  // Texto con contorno de tinta, como las calcomanías de las plantillas.
  function texto(ctx, str, x, y, { fuente = "marker", tam = 120, color = PALETA.paper, tinta = PALETA.ink,
                                   grosor = 0, alinear = "center", alfa = 1, escala = 1, giro = 0 } = {}) {
    if (alfa <= 0) return;
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.scale(escala, escala);
    ctx.font = `${fuente === "marker" ? PESO : 400} ${tam}px ${FUENTES[fuente] || fuente}`;
    ctx.textAlign = alinear;
    ctx.textBaseline = "middle";
    if (ESTILO !== "realista" && fuente === "marker" && grosor > 0 && alinear === "center") { _letras(ctx, str, tam, color); ctx.restore(); return; }
    if (grosor > 0) {
      ctx.lineJoin = "round";
      ctx.lineWidth = grosor;
      ctx.strokeStyle = tinta;
      ctx.strokeText(str, 0, 0);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, 0, 0);
    ctx.restore();
  }

  // Estrella de picos irregulares (el «burst» de las plantillas), con semilla.
  function estallido(ctx, x, y, r, { picos = 14, semilla = 7, relleno = PALETA.paper, tinta = PALETA.ink,
                                     grosor = 6, escala = 1, giro = 0, sx = 1.25, sy = 0.78, valle = 0.72 } = {}) {
    const rnd = azar(semilla);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(giro);
    ctx.scale(escala, escala);
    ctx.beginPath();
    for (let i = 0; i < picos * 2; i++) {
      const a = (i / (picos * 2)) * Math.PI * 2;
      const rr = i % 2 === 0 ? r * (0.98 + 0.12 * rnd()) : r * (valle + 0.08 * rnd());
      const px = Math.cos(a) * rr * sx, py = Math.sin(a) * rr * sy;
      i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = relleno;
    ctx.fill();
    ctx.lineJoin = "round";
    ctx.lineWidth = grosor;
    ctx.strokeStyle = tinta;
    ctx.stroke();
    ctx.restore();
  }

  // Subrayado a mano que se dibuja de 0 a u (0..1).
  function subrayado(ctx, x0, x1, y, u, { color = PALETA.teal, grosor = 16, semilla = 3 } = {}) {
    if (u <= 0) return;
    const rnd = azar(semilla), n = 24, pts = [];
    for (let i = 0; i <= n; i++) pts.push([lerp(x0, x1, i / n), y + Math.sin(i / n * Math.PI * 1.3) * 7 + (rnd() - 0.5) * 3]);
    const hasta = Math.max(1, Math.round(n * clamp(u)));
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = color; ctx.lineWidth = grosor;
    ctx.beginPath();
    pts.slice(0, hasta + 1).forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
    ctx.restore();
  }

  // Aparición con golpe: devuelve {alfa, escala} para una palabra que entra en t0.
  function golpe(t, t0, dur = 0.2, desde = 1.7) {
    if (t < t0) return { alfa: 0, escala: desde };
    const u = tramo(t, t0, t0 + dur);
    return { alfa: tramo(t, t0, t0 + 0.06), escala: lerp(desde, 1, ease.back(u)) };
  }

  // ---------------------------------------------------------------- 3D sencillo (perspectiva en canvas, sin librerías)
  const v3 = {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    lerp: (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)],
    rotY: (p, ang, c = [0, 0, 0]) => {
      const x = p[0] - c[0], z = p[2] - c[2], co = Math.cos(ang), si = Math.sin(ang);
      return [c[0] + x * co + z * si, p[1], c[2] - x * si + z * co];
    },
  };

  // Cámara: pos y mira en unidades del mundo (y hacia arriba). fov vertical en grados. cy = centro óptico en pantalla.
  function camara({ pos, mira, fov = 50, cx = W / 2, cy = HORIZONTAL ? 520 : 860, alto = H }) {
    const f = v3.norm(v3.sub(mira, pos));
    const r = v3.norm(v3.cross(f, [0, 1, 0]));
    const u = v3.cross(r, f);
    const focal = (alto / 2) / Math.tan((fov * Math.PI / 180) / 2);
    return {
      pos, focal,
      proyectar(p) {
        const d = v3.sub(p, pos);
        const z = v3.dot(d, f);
        if (z < 0.05) return null;
        return { x: cx + v3.dot(d, r) * focal / z, y: cy - v3.dot(d, u) * focal / z, s: focal / z, z };
      },
    };
  }

  function linea3d(ctx, cam, a, b, { color = "#fff", grosor = 2, alfa = 1, brillo = 0, guiones = null } = {}) {
    const p = cam.proyectar(a), q = cam.proyectar(b);
    if (!p || !q || alfa <= 0) return;
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.strokeStyle = color; ctx.lineWidth = grosor; ctx.lineCap = "round";
    if (brillo) { ctx.shadowColor = color; ctx.shadowBlur = brillo; }
    if (guiones) ctx.setLineDash(guiones);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
    ctx.restore();
  }

  // Punto que se achica con la distancia; radio en unidades del mundo.
  function punto3d(ctx, cam, p, r, { color = "#fff", alfa = 1, brillo = 0, minimo = 0.6 } = {}) {
    const q = cam.proyectar(p);
    if (!q || alfa <= 0) return null;
    const rr = Math.max(minimo, r * q.s);
    ctx.save();
    ctx.globalAlpha = alfa;
    ctx.fillStyle = color;
    if (brillo) { ctx.shadowColor = color; ctx.shadowBlur = brillo; }
    ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return q;
  }

  // Halo suave (luz) con gradiente radial y mezcla aditiva.
  function halo(ctx, cam, p, r, color, alfa = 1) {
    const q = cam.proyectar(p);
    if (!q || alfa <= 0) return;
    const rr = r * q.s;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = alfa;
    const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rr);
    g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(q.x, q.y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // Piso de cuadrícula en y = 0 que se desvanece con la distancia.
  function suelo(ctx, cam, { tam = 24, paso = 1, centro = [0, 0, 0], color = "#2a3a40", alfa = 0.7 } = {}) {
    const [cx0, , cz0] = centro;
    for (let k = -tam; k <= tam; k += paso) {
      for (const eje of [0, 1]) {
        const a = eje ? [cx0 + k, 0, cz0 - tam] : [cx0 - tam, 0, cz0 + k];
        const b = eje ? [cx0 + k, 0, cz0 + tam] : [cx0 + tam, 0, cz0 + k];
        const n = 12;                              // en tramos, para que se desvanezca a lo lejos
        for (let i = 0; i < n; i++) {
          const p = v3.lerp(a, b, i / n), q = v3.lerp(a, b, (i + 1) / n);
          const m = v3.lerp(p, q, 0.5);
          const d = Math.hypot(m[0] - cx0, m[2] - cz0) / tam;
          linea3d(ctx, cam, p, q, { color, grosor: 1.2, alfa: alfa * clamp(1 - d) ** 1.5 });
        }
      }
    }
  }

  // Aristas de un cubo (centro, lado, giro en Y). u = cuánto de cada arista está dibujado (0..1).
  function cubo(ctx, cam, c, lado, { giro = 0, color = "#2EB1BC", grosor = 3, alfa = 1, brillo = 14, u = 1 } = {}) {
    const h = lado / 2, V = [];
    for (const x of [-h, h]) for (const y of [-h, h]) for (const z of [-h, h]) V.push(v3.rotY([c[0] + x, c[1] + y, c[2] + z], giro, c));
    const A = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    A.forEach(([i, j], k) => {
      const uk = clamp(u * A.length - k * 0.6);
      if (uk > 0) linea3d(ctx, cam, V[i], v3.lerp(V[i], V[j], uk), { color, grosor, alfa, brillo });
    });
    return V;
  }

  // ---------------------------------------------------------------- textos de la escena
  // Subtítulos karaoke: la frase que se está diciendo, con la palabra actual en un recuadro del color del tema.
  // palabras = [{text, start, end}] en segundos
  // cola: si a la frase le faltan tantas palabras o menos para la puntuación, se espera, para no dejar una suelta en el siguiente
  function frases(palabras, maxPal = 6, maxCar = 30, cola = 0) {
    const out = [], fin = w => !w || /[.,;:?!]$/.test(w.text); let cur = [];
    for (const [i, w] of palabras.entries()) {
      cur.push(w);
      const txt = cur.map(x => x.text).join(" "), casi = cola && palabras.slice(i + 1, i + 1 + cola).some(fin);
      if (fin(w) || ((cur.length >= maxPal || txt.length >= maxCar) && !casi)) { out.push(cur); cur = []; }
    }
    if (cur.length) out.push(cur);
    return out;
  }
  function karaoke(ctx, palabras, t, { y = 1360, acento = PALETA.teal, tam = 50, ancho = HORIZONTAL ? 1500 : 820 } = {}) {
    if (!palabras || !palabras.length) return;
    const fs = HORIZONTAL ? frases(palabras, 9, 40, 2) : frases(palabras), cx = W / 2;      // a lo ancho cabe más en un renglón
    let k = fs.findIndex((f, i) => t < (fs[i + 1] ? fs[i + 1][0].start - 0.05 : 1e9));
    if (k < 0) return;
    const f = fs[k];
    if (t < f[0].start - 0.3) return;                       // todavía no empieza a hablar
    ctx.save();
    ctx.font = `800 ${tam}px ${FUENTES.body}`;
    ctx.textBaseline = "middle";
    const esp = ctx.measureText(" ").width;
    const filas = [[]]; let w = 0;                          // hasta dos renglones
    for (const [i, p] of f.entries()) {
      const pw = ctx.measureText(p.text).width;
      if (w + pw > ancho && filas[filas.length - 1].length) { filas.push([]); w = 0; }
      filas[filas.length - 1].push({ ...p, pw, sigue: f[i + 1] ? f[i + 1].start : 1e9 }); w += pw + esp;
    }
    // fondo oscuro suave detrás de los renglones, para leerse sobre partículas o luces
    const anchoMax = Math.max(...filas.map(f2 => f2.reduce((s, p) => s + p.pw, 0) + esp * (f2.length - 1)));
    ctx.fillStyle = TEMA.caja; if (ESTILO === "papel") { ctx.shadowColor = "rgba(8,16,28,.4)"; ctx.shadowBlur = 14; ctx.shadowOffsetY = 7; }
    ctx.beginPath();
    ctx.roundRect(cx - anchoMax / 2 - 28, y - tam * 0.95, anchoMax + 56, tam * (0.6 + 1.3 * filas.length), TEMA.redondo);
    ctx.fill(); ctx.shadowColor = "transparent";
    if (ESTILO === "neon") { ctx.strokeStyle = acento; ctx.lineWidth = 3; ctx.shadowColor = acento; ctx.shadowBlur = 18; ctx.stroke(); ctx.shadowColor = "transparent"; }
    filas.forEach((fila, r) => {
      const total = fila.reduce((s, p) => s + p.pw, 0) + esp * (fila.length - 1);
      let x = cx - total / 2;
      const yy = y + r * tam * 1.3;
      for (const p of fila) {
        const dicha = t >= p.start, actual = dicha && t < Math.min(p.end + 0.05, p.sigue);
        if (actual) {
          ctx.fillStyle = acento;
          const pad = 10;
          ctx.beginPath();
          ctx.roundRect(x - pad, yy - tam * 0.62, p.pw + pad * 2, tam * 1.24, Math.min(26, TEMA.redondo * 0.6));
          ctx.fill();
        }
        ctx.fillStyle = actual ? TEMA.actual : (dicha ? TEMA.dicha : TEMA.falta);
        ctx.fillText(p.text, x, yy);
        x += p.pw + esp;
      }
    });
    ctx.restore();
  }

  // Título corto de la idea, arriba; entra con desenfoque y subida.
  // izq: si se da, el título empieza ahí en vez de ir centrado
  function titulo(ctx, txt, lt, { y = 330, izq = null, max = 880, tam = 66, color = "#F2F5F5", acento = null, palabraAcento = null } = {}) {
    if (!txt) return;
    const u = ease.out(tramo(lt, 0, 0.35));
    ctx.save();
    ctx.globalAlpha = u;
    ctx.filter = u < 1 ? `blur(${(1 - u) * 10}px)` : "none";
    ctx.font = `800 ${tam}px ${FUENTES.body}`;
    const w = ctx.measureText(txt).width;
    if (w > max) ctx.font = `800 ${Math.floor(tam * max / w)}px ${FUENTES.body}`;   // títulos largos se achican
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    const real = ESTILO === "realista" || ESTILO === "neon"; if (!real) ctx.font = `800 ${Math.floor(Math.min(tam * 0.84, tam * (max - 40) / w))}px ${FUENTES.body}`;
    const w2 = ctx.measureText(txt).width, x = izq == null ? W / 2 : izq + w2 / 2 + (real ? 0 : tam * 0.46); if (!real) cinta(ctx, x, y + (1 - u) * 26 - 2, w2, tam * 0.84);
    ctx.fillStyle = real ? color : TEMA.dicha; if (ESTILO === "neon") { ctx.shadowColor = "rgba(255,106,213,.9)"; ctx.shadowBlur = 22; }
    ctx.fillText(txt, x, y + (1 - u) * 26);
    ctx.restore();
  }

  function miles(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }

  async function esperarFuentes(tamanos = ["120px"]) {
    const cargas = [];
    for (const f of Object.values(FUENTES)) for (const t of tamanos) for (const p of [400, 800]) cargas.push(document.fonts.load(`${p} ${t} ${f}`, "Áñ1").catch(() => []));
    await Promise.all(cargas);
    await document.fonts.ready;
    const fam = n => [...document.fonts].filter(f => f.status === "loaded" && f.family.replace(/["']/g, "") === n.replace(/["']/g, ""));
    PESO = fam(FUENTES.marker).some(f => +f.weight >= 700 || /\s[789]00$/.test(f.weight)) ? 800 : 400;      // la más gruesa que tenga esa letra
    return [FUENTES.marker, FUENTES.body].filter(n => !fam(n).length).map(n => n.replace(/"/g, ""));
  }

  return { W, H, HORIZONTAL, ancho, PALETA, FUENTES, ACENTOS, tema, ponerTema, cinta, acento, clamp, lerp, tramo, ease, azar, ruido, fbm, gradiente, texto, estallido, subrayado,
           golpe, esperarFuentes, v3, camara, linea3d, punto3d, halo, suelo, cubo, frases, karaoke, titulo, miles };
})();
