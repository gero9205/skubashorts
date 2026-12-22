#!/usr/bin/env node
const AYUDA = `SkubaShorts · videos verticales u horizontales con animación 3D

  node skubashorts.mjs preparar                          revisa la computadora y crea marca.json
  node skubashorts.mjs nuevo <nombre> [--estilo papel]   crea mis-videos/<nombre>; estilos: papel, plastilina, neon (sin él, realista)
  node skubashorts.mjs nuevo <nombre> --de volcan        parte de un ejemplo: volcan, faro
  node skubashorts.mjs nuevo <nombre> --formato horizontal   de 1920 x 1080, para YouTube (sin él, vertical)
  node skubashorts.mjs nuevo <nombre> --idioma en        video en inglés (sin él, español); también sirve en «preparar»
  node skubashorts.mjs plan <carpeta>                    qué se ve en cada segundo y qué falta
  node skubashorts.mjs probar <escena> plano[:0.1,0.9]…  una escena sola, sin guion ni voz   [--dur 5] [--carpeta c] [--estilo papel] [--formato horizontal]
                                                      recetas: agua, lluvia, nieve, humo, tierra, interior, maquina (plano: toma)
  node skubashorts.mjs fotos <carpeta> [plano[:0.5]…]    tres fotos por plano y una hoja con todos
  node skubashorts.mjs voz <carpeta> <audio>             usa tu grabación
  node skubashorts.mjs voz <carpeta> --gemini [--voz Kore] [--env archivo]   la pide a Gemini con tu llave (archivo .env)
  node skubashorts.mjs borrador <carpeta>                video chico y rápido para ver el movimiento, con voz o sin ella
  node skubashorts.mjs montar <carpeta> [--tomas 64]     dibuja el video final; si se corta, sigue donde iba
  node skubashorts.mjs revisar <carpeta>                 busca fallas en el video final
  node skubashorts.mjs portada <carpeta> [--en 2.1] [--texto "UNO|DOS"]   portada sin subtítulo y con letras grandes
  node skubashorts.mjs textos <carpeta>                  publicar.txt y subtítulos .srt (montar ya los deja hechos)`;
import fs from 'node:fs'; import path from 'node:path'; import {createHash} from 'node:crypto';
import {RAIZ, Alto, LETRA_ESTILO, dep, rutaEscena, abrir, cuadro, cuadroChico, portada, tira, hoja} from './motor/dibujo.mjs';
import {canon, porRitmo, alinearCon, resolver, raras, cifrasSueltas, srt, ponerIdioma} from './motor/tiempos.mjs';
import {IDIOMAS} from './motor/idiomas.mjs';
import {hayFF, duracion, pcm16, limpiarVoz, vozGemini, codificar, unir, revisar, ff} from './motor/sonido.mjs';
const TIPOS = ['escena3d', 'foto', 'titular', 'contador', 'numeros', 'comparacion', 'barras', 'linea_tiempo', 'personas', 'particulas', 'ambiente'];
const ESTILOS = ['realista', ...Object.keys(LETRA_ESTILO)], FPS = 30, TOMAS_FOTO = 16, TOMAS_FINAL = 64, TOMAS_BORRADOR = 6, FPS_BORRADOR = 15, FRACCIONES = [.12, .5, .9], CIERRE = 2.6;
// La firma es opcional: "firma" en marca.json o en video.json. true: en el video y en publicar.txt; "texto": solo en publicar.txt; false: en ninguno
const PAGINA = 'https://github.com/gero9205/skubashorts';
// opciones de cada comando: una mal escrita se dice, no se ignora
const OPCIONES = {preparar: ['idioma'], nuevo: ['estilo', 'de', 'formato', 'idioma'], plan: [], probar: ['dur', 'carpeta', 'estilo', 'formato', 'tomas'], fotos: ['tomas'], voz: ['gemini', 'voz', 'env', 'modelo'], borrador: [], montar: ['tomas'], revisar: ['portada'], portada: ['en', 'texto'], textos: []}, NUMEROS = ['dur', 'tomas', 'portada', 'en'];

const alto = m => { throw new Alto(m); }, di = console.log, lee = f => fs.readFileSync(f, 'utf8');
const json = f => { try { return JSON.parse(lee(f).replace(/^\uFEFF/, '')); } catch (e) { alto(`${path.basename(f)} tiene un error: ${e.message}`); } };
const guarda = (f, x) => fs.writeFileSync(f, typeof x === 'string' ? x : JSON.stringify(x, null, 1));
const b64 = (f, s) => fs.writeFileSync(f, Buffer.from(s, 'base64'));
const reloj = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

// ------------------------------------------------------------------ leer un video
function hacia(dir, archivo, tope) { for (let d = path.resolve(dir); ; d = path.dirname(d)) { const f = path.join(d, archivo); if (fs.existsSync(f)) return f; if (d === tope || d === path.dirname(d)) return null; } }
// La llave solo sale de la carpeta de marca.json o del archivo que la persona indique: un .env de más arriba puede ser de otro proyecto y cobrarle ahí.
function llaveGemini(dir, indicado) {
  const base = path.dirname(hacia(dir, 'marca.json') || path.join(dir, 'video.json')), env = indicado ? path.resolve(String(indicado)) : hacia(dir, '.env', base);
  if (indicado && !fs.existsSync(env)) alto(`no encuentro el archivo ${env}`);
  const llave = env && lee(env).match(/^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\s]+)/m)?.[1];
  if (llave) return [llave, env];
  if (!indicado && process.env.GEMINI_API_KEY) return [process.env.GEMINI_API_KEY, 'la variable GEMINI_API_KEY de la computadora'];
  if (env) alto(`en ${env} no hay un renglón GEMINI_API_KEY=tu_llave (escríbelo tú, no lo pegues en el chat)`);
  const otro = hacia(path.dirname(base), '.env');
  alto(`falta tu llave de Gemini: crea un archivo .env en ${base}, junto a marca.json, con el renglón GEMINI_API_KEY=tu_llave (escríbela tú, no la pegues en el chat)` +
    (otro ? `. Hay otro .env en ${path.dirname(otro)}, pero no lo usé porque puede ser de otro proyecto; si es tuyo y quieres que el costo vaya ahí, agrega --env "${otro}"` : ''));
}
function leer(carpeta) {
  let dir = path.resolve(carpeta); if (!fs.existsSync(path.join(dir, 'video.json'))) { const otra = path.resolve('mis-videos', carpeta); if (fs.existsSync(path.join(otra, 'video.json'))) dir = otra; else alto(`no encuentro video.json en «${carpeta}»`); }
  const v = json(path.join(dir, 'video.json')), fm = hacia(dir, 'marca.json'), marca = fm ? json(fm) : {};
  if (!v.guion) alto('video.json no tiene «guion»'); if (!Array.isArray(v.escaleta) || !v.escaleta.length) alto('video.json no tiene «escaleta» (la lista de planos)');
  const idioma = elIdioma(v.idioma), T = IDIOMAS[idioma]; ponerIdioma(idioma);
  const texto = [v.guion, v.pregunta].filter(Boolean).join(' ').trim(), voz = path.join(dir, 'voz.wav'), fv = path.join(dir, 'voz.json');
  let words = porRitmo(texto), fuente = 'todavía no hay voz: tiempos aproximados', real = false;
  if (fs.existsSync(voz) && fs.existsSync(fv)) {
    const g = json(fv);
    if (canon(g.texto).join(' ') !== canon(texto).join(' ')) fuente = 'el guion cambió después de grabar la voz: tiempos aproximados, vuelve a correr «voz»';
    else { if (JSON.stringify(g.ajustes || {}) !== JSON.stringify(v.ajustes || {}) || g.texto !== texto) { Object.assign(g, {texto, ajustes: v.ajustes || {}, ...alinearCon(texto, pcm16(voz), 16000, v.ajustes)}); guarda(fv, g); }
      words = g.palabras; fuente = 'tiempos de la voz'; real = true; }
  }
  const finVoz = real ? Math.max(duracion(voz), words.at(-1).end) : words.at(-1).end + .3;
  return {idioma, T, dir, dirMarca: fm && path.dirname(fm), v, marca, texto, words, fuente, real, voz, finVoz, nombre: path.basename(dir)};
}
const elEstilo = x => { const e = canon(x || 'realista').join(''); return ESTILOS.includes(e) ? e : alto(`no existe el estilo «${x}». Hay: ${ESTILOS.join(', ')}`); };
const elIdioma = x => { const i = {es: 'es', espanol: 'es', 'español': 'es', spanish: 'es', en: 'en', ingles: 'en', english: 'en'}[canon(x || 'es')[0]]; return i || alto(`no está el idioma «${x}». Hay: ${Object.entries(IDIOMAS).map(([k, t]) => `${k} (${t.nombre})`).join(', ')}`); };
// Colores: los seis de la casa, uno propio («#FF6A3D») o un nombre común en español o en inglés. Devuelve null si no lo conoce.
const CASA = ['teal', 'ambar', 'violeta', 'coral', 'lima', 'rosa'], COLORES = {amber: 'ambar', dorado: 'ambar', gold: 'ambar', violet: 'violeta', purple: 'violeta', morado: 'violeta', lime: 'lima', pink: 'rosa', turquesa: 'teal', turquoise: 'teal', naranja: '#F5832F', orange: '#F5832F', azul: '#4C9BFF', blue: '#4C9BFF', rojo: '#F0565B', red: '#F0565B', amarillo: '#F2CB3D', yellow: '#F2CB3D', verde: '#4CC38A', green: '#4CC38A'};
const elColor = x => { if (/^#[0-9a-f]{6}$/i.test(x)) return x; const n = canon(x)[0]; return CASA.includes(n) ? n : COLORES[n] || null; };
const laFirma = h => { const x = h.v.firma ?? h.marca.firma ?? true; return x === true || x === 'texto' || x === false ? x : alto(`«firma» lleva true (en el video y en publicar.txt), "texto" (solo en publicar.txt) o false (sin firma), no «${x}»`); };
const elFormato = x => { const f = {vertical: 'vertical', horizontal: 'horizontal', 169: 'horizontal', 916: 'vertical'}[canon(x || 'vertical').join('')]; return f || alto(`no existe el formato «${x}». Hay: vertical, horizontal`); };
// letra y letra_texto: un nombre de Google Fonts o un archivo propio (.ttf, .otf, .woff2) junto a marca.json o en la carpeta del video
function letras(h, estilo) {
  const r = {letras: {}, letrasArchivo: {}};
  for (const [uso, campo, def] of [['titulo', 'letra', LETRA_ESTILO[estilo]], ['texto', 'letra_texto', null]]) {
    const n = h.v[campo] || h.marca[campo] || def; if (!n) continue; if (!/\.(ttf|otf|woff2?)$/i.test(n)) { if (/["<>\\]/.test(n)) alto(`«${campo}» tiene un nombre de letra que no sirve: ${n}`); r.letras[uso] = n; continue; }
    const f = [path.resolve(h.dir, n), h.dirMarca && path.resolve(h.dirMarca, n)].find(x => x && fs.existsSync(x)); if (!f) alto(`no encuentro el archivo de letra «${n}»`);
    r.letras[uso] = 'Propia ' + uso; r.letrasArchivo[uso] = `data:font/${path.extname(f).slice(1).toLowerCase()};base64,${fs.readFileSync(f).toString('base64')}`;
  } return r;
}
function armar(h, {tomas}) {
  const {v, marca, words, finVoz} = h, estilo = elEstilo(v.estilo || marca.estilo), fin = finVoz + .3, {planos, avisos} = resolver(v.escaleta, words, fin), escenas = {}, imagenes = {};
  planos.forEach((b, i) => {
    const n = `${i + 1}. ${b.plano || b.tipo}`; if (!TIPOS.includes(b.tipo)) alto(`«${n}»: no existe el tipo «${b.tipo}». Hay: ${TIPOS.join(', ')}`);
    if (b.tipo === 'escena3d') { const f = rutaEscena(b.escena, h.dir); if (!f) alto(`«${n}»: no encuentro la escena «${b.escena}» en ${path.join(h.dir, 'escenas')}`); escenas[b.escena] = f; }
    if (b.tipo === 'foto') { const f = path.resolve(h.dir, b.imagen || ''); if (!b.imagen || !fs.existsSync(f)) alto(`«${n}»: no encuentro la imagen «${b.imagen}»`); imagenes[b.imagen] = `data:image/${path.extname(f).slice(1).toLowerCase().replace('jpg', 'jpeg')};base64,${fs.readFileSync(f).toString('base64')}`; }
  });
  // la frase de la tarjeta final: la del video, o la de marca.json; si es la que viene de fábrica, en el idioma del video
  const suya = typeof v.cierre === 'string' ? v.cierre : marca.cierre, D_marca = {...marca, cierre: Object.values(IDIOMAS).some(t => t.cierre === suya) ? h.T.cierre : suya};
  const cierre = v.cierre !== false && marca.nombre; if (cierre) planos.push({tipo: 'cierre', t0: fin, t1: fin + CIERRE, m: {}, sin_karaoke: true, fondo: marca.fondo_cierre, orden: 0});
  const total = Math.round((fin + (cierre ? CIERRE : 0)) * FPS) / FPS; planos.at(-1).t1 = total;
  return {avisos, escenas, total, D: {beats: planos, palabras: words, duracion: total, paleta: elColor(v.color || marca.color || 'teal') || 'teal', eyebrow: String(v.etiqueta ?? marca.etiqueta ?? '').toUpperCase(), marca: D_marca, imagenes, estilo, formato: elFormato(v.formato), firma: laFirma(h) === true ? h.T.firma : '', ...letras(h, estilo), video: v.titulo || h.nombre, tomas}};
}
const comoFirma = h => ({true: `firma: «${h.T.firma}» en el video y en publicar.txt (se quita con "firma": false en marca.json)`, texto: `firma: solo en publicar.txt`, false: 'sin firma'})[laFirma(h)];
const dicho = (w, a, b) => w.filter(x => x.start >= a - .05 && x.start < b - .05).map(x => x.text).join(' ');
const en3d = D => D.beats.reduce((s, b) => s + (b.tipo === 'escena3d' ? b.t1 - b.t0 : 0), 0);
// todo lo que un plano escribe en pantalla
function escrito(b) {
  const L = x => (Array.isArray(x) ? x : x == null ? [] : [x]).map(l => (l && typeof l === 'object' ? l.texto ?? l.etiqueta : l)).filter(x => x != null);
  return [b.titulo, ...L(b.lineas), ...L(b.rotulos), ...L(b.items), ...L(b.etiquetas), b.texto, b.subtexto, b.nota, b.valor, b.unidad, b.cuenta?.a, b.a?.etiqueta, b.b?.etiqueta, ...L(b.barras), ...(b.barras || []).map(x => x.valor), ...(b.tipo === 'personas' ? [b.n ?? 10, b.destacadas] : []), ...L(b.puntos)].filter(x => x != null && x !== '');
}
const oyela = L => L.slice(0, 3).map(x => `la frase «${x.texto.slice(0, 60)}» (segundo ${x.t.toFixed(0)}) queda demasiado rápida: puede que a la grabación le falte algo cerca de ahí. Óyela, y si está completa usa «ajustes»`);
function avisosDelPlan(h, a) {
  const av = [...a.avisos], P = a.D.beats.filter(b => b.tipo !== 'cierre'), s3 = en3d(a.D);
  if (P[0].tipo !== 'escena3d') av.push('el primer plano no es 3D: es lo que detiene el dedo, conviene que abra el video');
  if (s3 < Math.min(25, h.finVoz * .4)) av.push(`solo hay ${s3.toFixed(0)} s en 3D`);
  P.forEach((b, i) => { const d = b.t1 - b.t0, n = `${i + 1}. ${b.plano || b.tipo}`, tope = (i === P.length - 1 ? 11 : 9) + (a.D.formato === 'horizontal' ? 3 : 0); if (d < 1.6) av.push(`«${n}» dura ${d.toFixed(1)} s: no da tiempo de leerlo`); if (d > tope) av.push(`«${n}» dura ${d.toFixed(1)} s: pártelo en dos`); });
  if (a.D.estilo !== 'realista') for (const [n, f] of Object.entries(a.escenas)) if (!/piezas\/estilos/.test(lee(f))) av.push(`la escena «${n}» no usa la pieza «estilos»: solo las letras saldrán en ${a.D.estilo}`);
  const datos = h.v.datos || []; if (/\d/.test(h.v.guion) && !datos.length) av.push('el guion trae cifras y «datos» está vacío: anota de dónde sale cada una');
  const base = [h.texto, ...datos.map(q => q.dato)].join(' . '); P.forEach((b, i) => { const s = cifrasSueltas(escrito(b), base); if (s.length) av.push(`«${i + 1}. ${b.plano || b.tipo}»: en pantalla sale ${s.map(x => `«${x}»`).join(', ')}, y no está ni en el guion ni en «datos»: revisa la cifra`); });
  const color = h.v.color || h.marca.color; if (color && !elColor(color)) av.push(`no conozco el color «${color}» y salió teal. Hay: ${CASA.join(', ')}, naranja, azul, rojo, amarillo y verde (también en inglés), o uno propio como «#FF6A3D»`);
  // de quién es el video: un marca.json de más arriba puede ser de otro canal
  if (h.dirMarca && ![h.dir, path.dirname(h.dir), path.dirname(path.dirname(h.dir))].includes(h.dirMarca)) av.push(`el nombre del canal (${h.marca.nombre || 'sin nombre'}) sale de ${path.join(h.dirMarca, 'marca.json')}, que está en una carpeta de más arriba: si es de otro canal, corre «preparar» en la carpeta de estos videos`);
  const deFabrica = x => Object.values(IDIOMAS).some(t => t.canal === x || t.usuario === x), sinCambiar = ['nombre', 'usuario', 'etiqueta'].filter(k => deFabrica(h.marca[k]) && !(k === 'etiqueta' ? h.v.etiqueta != null : h.v.cierre === false)); if (sinCambiar.length) av.push(`marca.json todavía trae «${h.marca[sinCambiar[0]]}»: cambia ${sinCambiar.join(', ')}, que salen en el video`);
  for (const [n, f] of Object.entries(a.escenas)) { const src = lee(f), no = [...new Set(P.filter(b => b.escena === n).map(b => b.plano))].filter(p => p && !new RegExp(`(?<![\\p{L}\\p{N}_$])${String(p).replace(/[^\p{L}\p{N}_]/gu, '\\$&')}(?![\\p{L}\\p{N}_$])`, 'u').test(src)); if (no.length) av.push(`la escena «${n}» todavía no tiene ${no.length > 1 ? 'los planos' : 'el plano'} ${no.join(', ')}: saldría otro en su lugar`); }
  if (/^(cambia este título|change this title)$/i.test(h.v.titulo || '')) av.push('«titulo» todavía es el de la plantilla'); if (datos.some(q => /^(texto de ejemplo|sample text)/i.test(q.dato || '') || (q.fuentes || []).some(u => /\/\/(ejemplo-|example\.)/.test(u)))) av.push('«datos» todavía trae las fuentes de ejemplo: pon las de verdad');
  // si se olvidó el idioma, los subtítulos se desfasan y los textos fijos salen en otro
  const cuantas = k => (h.texto.match(IDIOMAS[k].comunes) || []).length, otro = Object.keys(IDIOMAS).find(k => k !== h.idioma && cuantas(k) > 2 * cuantas(h.idioma) + 2);
  if (otro) av.push(`el guion parece estar en ${IDIOMAS[otro].nombre} y el video está marcado en ${h.T.nombre}: pon "idioma": "${otro}" en video.json`);
  if (h.real) av.push(...oyela(raras(h.words)));
  for (const q of datos) if (new Set((q.fuentes || []).map(u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } }).filter(Boolean)).size < 2) av.push(`el dato «${q.dato}» no tiene dos fuentes de sitios distintos`);
  return av;
}

// publicar.txt (título, descripción, capítulos y fuentes) y los subtítulos aparte
const reloj2 = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function publicables(h, a) {
  const {v} = h, P = h.T.publicar, B = a.D.beats.filter(b => b.tipo !== 'cierre'), av = [], sub = path.join(h.dir, h.nombre + '.srt'), txt = path.join(h.dir, 'publicar.txt');
  let cap = B.filter(b => b.capitulo).map(b => ({t: b.t0, n: String(b.capitulo)})); if (cap.length && cap[0].t > 0) cap.unshift({t: 0, n: v.titulo || P.inicio});
  if (cap.length && (cap.length < 3 || cap.some((x, i) => (cap[i + 1]?.t ?? a.total) - x.t < 10))) { av.push('capítulos: YouTube pide al menos 3 y que cada uno dure 10 s o más; los dejé fuera'); cap = []; }
  const L = Array.isArray(v.descripcion) ? v.descripcion.join('\n') : v.descripcion, tags = (v.hashtags || []).slice(0, 5).map(x => '#' + String(x).replace(/^#/, '').replace(/\s+/g, ''));
  if (!L) av.push('falta «descripcion» en video.json: publicar.txt queda sin ella'); if ((v.titulo || '').length > 100) av.push('el título pasa de 100 letras: YouTube no lo acepta');
  const des = [L, cap.length && P.capitulos + '\n' + cap.map(x => `${reloj2(x.t)} ${x.n}`).join('\n'), v.datos?.length && P.fuentes + '\n' + v.datos.map(q => `- ${q.dato}: ${(q.fuentes || []).join(' · ')}`).join('\n'), P.nota + (laFirma(h) ? `\n${h.T.firma}, ${h.T.enlace}: ${PAGINA}` : ''), tags.join(' ')].filter(Boolean).join('\n\n'), pesa = Buffer.byteLength(des);
  if (pesa > 5000) av.push(`la descripción pesa ${pesa} y YouTube acepta 5000: acórtala (los acentos cuentan doble)`);
  guarda(txt, `${P.titulo}\n${v.titulo || h.nombre}\n\n${P.descripcion}\n${des}\n`);
  if (h.real) guarda(sub, srt(h.words)); di(`para publicar: ${txt}${h.real ? ' · ' + sub : ''}`); av.forEach(x => di('AVISO: ' + x));
}

// ------------------------------------------------------------------ comandos
const C = {
  async preparar(_, o) {
    const deFabrica = IDIOMAS[elIdioma(o.idioma)];
    const n = +process.versions.node.split('.')[0]; di(`Node ${process.versions.node}: ${n >= 20 ? 'bien' : 'muy viejo, instala el 20 o más nuevo'}`);
    for (const d of ['esbuild', 'playwright']) dep(d); di('piezas de npm: bien');
    const f = hayFF(); di(f ? `${f}: bien` : 'FALTA ffmpeg. Windows: winget install Gyan.FFmpeg · Mac: brew install ffmpeg. Después abre otra terminal.');
    // Una escena sencilla y una con humo: entre las dos está lo que tarda un video de verdad.
    const medir = async (escena, plano) => {
      const p = await abrir({beats: [{tipo: 'escena3d', escena, plano, t0: 0, t1: 4, m: {}}], palabras: [], duracion: 4, tomas: TOMAS_FINAL}, {[escena]: rutaEscena(escena)});
      try { if (p.avisos.length) return {aviso: p.avisos.join(' · ')}; await cuadro(p.page, 1.9); const t = Date.now(); for (let i = 0; i < 6; i++) await cuadro(p.page, 2 + i / 30); return {s: (Date.now() - t) / 6000, gpu: p.gpu}; } finally { await p.cerrar(); }
    };
    const facil = await medir('plantilla', 'lugar');
    if (facil.aviso) di('AVISO: ' + facil.aviso);
    else {
      const humo = facil.s < 1.5 ? (await medir('volcan', 'erupcion')).s : 0, pesado = humo || facil.s * 4.5, min = (x, margen) => Math.max(1, Math.ceil((x * 45 * 30 / 60 + 3) * margen)), a = min(facil.s, 1), b = Math.max(a + 2, min(pesado, 1.25));
      di(`tarjeta de video: ${facil.gpu.replace(/^ANGLE \(|\)$/g, '').slice(0, 90)}\ncada cuadro tarda ${facil.s.toFixed(2)} s en una escena sencilla y ${pesado.toFixed(2)} s con mucho humo${humo ? '' : ' (calculado)'}\nmontar un video de 60 s: de ${a} a ${b} min, según la escena`);
      if (b > 45) di('AVISO: va lento. Usa «montar --tomas 32» para tardar la mitad.');
    }
    const otra = hacia('.', 'marca.json'), aqui = path.resolve('marca.json');
    if (otra === aqui) { const m = json(aqui); di(`marca.json: ya estaba, del canal «${m.nombre || 'sin nombre'}»`); }
    else { if (otra) di(`AVISO: hay otro marca.json en ${path.dirname(otra)}, del canal «${json(otra).nombre || 'sin nombre'}». No lo toqué: hice uno para esta carpeta`); guarda('marca.json', {...(deFabrica === IDIOMAS.es ? {} : {idioma: elIdioma(o.idioma)}), nombre: deFabrica.canal, usuario: deFabrica.usuario, cierre: deFabrica.cierre, etiqueta: deFabrica.canal, color: 'teal', firma: true}); di(`creé marca.json: pon ahí tu nombre, usuario y color. Tus videos llevan «${deFabrica.firma}», chico, arriba a la derecha; si no lo quieres, pon "firma": false`); }
    if (!f) process.exitCode = 1;
  },
  async nuevo([nombre], o) {
    if (!nombre) alto('falta el nombre, por ejemplo: nuevo ballena-azul'); const id = canon(nombre).join('-'), dir = path.resolve('mis-videos', id); if (fs.existsSync(dir)) alto(`ya existe ${dir}`);
    const fm = hacia('.', 'marca.json'), deMarca = fm ? json(fm) : {}; o.estilo ||= !o.de && deMarca.estilo; const forma = elFormato(o.formato || deMarca.formato), lengua = elIdioma(o.idioma || deMarca.idioma), deEj = d => [lengua === 'es' ? '' : `video.${lengua}.json`, 'video.json'].filter(Boolean).map(x => path.join(RAIZ, 'ejemplos', d, x)).find(x => fs.existsSync(x)) || '', est = elEstilo(o.estilo), propia = !o.de, de = o.de || (est === 'realista' ? 'plantilla' : 'faro'), ej = deEj(de), f = rutaEscena(de); if (!ej && !f) alto(`no hay ejemplo «${de}». Hay: ${fs.readdirSync(path.join(RAIZ, 'ejemplos')).join(', ')}`);
    fs.mkdirSync(path.join(dir, 'escenas'), {recursive: true}); const base = json(ej || deEj('plantilla'));
    if (o.estilo) { if (est === 'realista') delete base.estilo; else base.estilo = est; } if (propia || de === 'plantilla') { base.escaleta.forEach(b => { if (b.escena) b.escena = id; }); fs.copyFileSync(f, path.join(dir, 'escenas', id + '.js')); }
    if (forma === 'horizontal') base.formato = forma; else delete base.formato; if (lengua !== 'es') base.idioma = lengua; else delete base.idioma;      // se guarda en cada video: cambiar marca.json no voltea los que ya existen
    guarda(path.join(dir, 'video.json'), base); di(`listo: ${dir}`);
  },
  async plan([c]) {
    const h = leer(c || alto('falta la carpeta del video')), a = armar(h, {tomas: TOMAS_FOTO}); di(`${h.v.titulo || h.nombre} · ${a.D.formato === 'horizontal' ? 'horizontal · ' : ''}${a.total.toFixed(1)} s · ${h.texto.split(/\s+/).length} palabras · ${h.fuente}`);
    a.D.beats.forEach((b, i) => di(`${b.t0.toFixed(2).padStart(6)}-${b.t1.toFixed(2).padStart(5)}  ${String(i + 1).padStart(2)}. ${b.tipo}${b.plano ? ' · ' + b.plano : ''}  ${JSON.stringify(b.m)}${b.tipo === 'cierre' ? '' : `\n               «${dicho(h.words, b.t0, b.t1)}»`}`));
    di(`en 3D: ${en3d(a.D).toFixed(0)} s · canal: ${h.marca.nombre || 'sin nombre'} · ${comoFirma(h)}`); for (const x of avisosDelPlan(h, a)) di('AVISO: ' + x);
  },
  async probar([escena, ...planos], o) {
    if (!escena || !planos.length) alto('uso: probar <escena> plano[:0.1,0.9] …'); const f = rutaEscena(path.basename(escena), o.carpeta ? path.resolve(o.carpeta) : path.dirname(path.resolve(escena))) || alto(`no encuentro la escena «${escena}»`), dur = +o.dur || 5;
    const L = planos.map(p => p.split(':')), beats = L.map(([p], i) => ({tipo: 'escena3d', escena: 'e', plano: p, t0: i * dur, t1: (i + 1) * dur, m: {}, corte: true, sin_karaoke: true})), deLaSkill = !path.relative(RAIZ, f).startsWith('..') && !path.isAbsolute(path.relative(RAIZ, f)), nom = path.basename(f, '.js'), sal = deLaSkill ? path.resolve('pruebas') : path.resolve(path.dirname(f), '..', 'pruebas'); fs.mkdirSync(sal, {recursive: true});
    await sacar({beats, palabras: [], duracion: dur * L.length, tomas: +o.tomas || TOMAS_FOTO, paleta: 'teal', estilo: elEstilo(o.estilo), formato: elFormato(o.formato), letras: {}}, {e: f}, L.map(([p, u], i) => ({i, n: deLaSkill ? nom + '-' + p : p, fr: u ? u.split(',').map(Number) : FRACCIONES})), sal, false);
  },
  async fotos([c, ...planos], o) {
    const h = leer(c || alto('falta la carpeta del video')), a = armar(h, {tomas: +o.tomas || TOMAS_FOTO}), ped = Object.fromEntries(planos.map(p => p.split(':'))), num = (b, i) => [String(i + 1), b.plano, b.tipo];
    const L = a.D.beats.map((b, i) => ({i, n: b.plano || b.tipo, llave: num(b, i).find(x => x in ped)})).filter(x => !planos.length || x.llave).map(x => ({...x, fr: ped[x.llave] ? ped[x.llave].split(',').map(Number) : FRACCIONES}));
    if (!L.length) alto('ningún plano se llama así; hay: ' + a.D.beats.map((b, i) => `${i + 1} ${b.plano || b.tipo}`).join(', '));
    const si = new Set(L.map(x => x.i)), D = {...a.D, beats: a.D.beats.map((b, i) => si.has(i) ? b : {tipo: 'ambiente', t0: b.t0, t1: b.t1, m: {}})}, usa = Object.fromEntries(Object.entries(a.escenas).filter(([n]) => D.beats.some(b => b.escena === n)));
    const sal = path.join(h.dir, 'fotos'); fs.mkdirSync(sal, {recursive: true}); if (!planos.length) for (const f of fs.readdirSync(sal)) if (f.endsWith('.jpg')) fs.rmSync(path.join(sal, f));
    const av = await sacar(D, usa, L, sal, !planos.length); for (const x of planos.length ? [] : avisosDelPlan(h, a)) di('AVISO: ' + x); if (!av.length) di('fotos sin avisos; ahora ábrelas y míralas');
  },
  async voz([c, audio], o) {
    const h = leer(c || alto('falta la carpeta del video')); let de = audio && path.resolve(audio), tmp = null;
    if (o.gemini) {
      const [llave, origen] = llaveGemini(h.dir, o.env); di(`la llave sale de ${origen}`);
      de = tmp = path.join(h.dir, '_gemini.wav'); di('pidiendo la voz a Gemini…'); await vozGemini(h.texto, {idioma: h.idioma, voz: o.voz || h.v.voz || h.marca.voz || h.T.quien, modelo: o.modelo || h.marca.modelo_voz, estilo: h.v.estilo_voz || h.marca.estilo_voz, llave, salida: de});
    }
    if (!de || !fs.existsSync(de)) alto('dime qué audio usar (voz <carpeta> mi-voz.mp3) o pide la voz con --gemini');
    const nueva = path.join(h.dir, '_voz.wav'); limpiarVoz(de, nueva); if (tmp) fs.rmSync(tmp, {force: true}); const s = duracion(nueva); if (s < 1) { fs.rmSync(nueva, {force: true}); alto('ese audio está vacío o casi en silencio'); }
    fs.renameSync(nueva, h.voz); const r = alinearCon(h.texto, pcm16(h.voz), 16000, h.v.ajustes); guarda(path.join(h.dir, 'voz.json'), {texto: h.texto, ajustes: h.v.ajustes || {}, ...r});
    const rit = r.palabras.length / s; di(`voz lista: ${s.toFixed(1)} s, ${rit.toFixed(1)} palabras por segundo`); [...r.avisos, ...oyela(raras(r.palabras))].forEach(x => di('AVISO: ' + x)); if (rit < 1.6 || rit > 4.2) di('AVISO: el ritmo es raro. ¿Es la grabación de este guion, completa?');
  },
  async borrador([c]) {
    const h = leer(c || alto('falta la carpeta del video')); hayFF() || ff([]); const a = armar(h, {tomas: TOMAS_BORRADOR}), salida = path.join(h.dir, h.nombre + '-borrador.mp4'); a.D.borrador = h.T.borrador; if (!h.real) di(`sin sonido: ${h.fuente}`);
    const partes = await dibujarPartes(h, a, {tomas: TOMAS_BORRADOR, dir: path.join(h.dir, 'partes-borrador'), fps: FPS_BORRADOR, borrador: true});
    unir(partes, {voz: h.real && h.voz, total: a.total, salida}); di(`borrador listo: ${salida} · ${a.total.toFixed(1)} s · chico, con grano y a ${FPS_BORRADOR} cuadros por segundo; es para ver el movimiento, no para publicar`);
  },
  async montar([c], o) {
    const h = leer(c || alto('falta la carpeta del video')); if (!h.real) alto(`${h.fuente}. Para montar hace falta la voz (sin ella puedes ver el movimiento con «borrador»).`); hayFF() || ff([]);
    const tomas = +o.tomas || TOMAS_FINAL, a = armar(h, {tomas}), partes = await dibujarPartes(h, a, {tomas, dir: path.join(h.dir, 'partes')});
    const salida = path.join(h.dir, h.nombre + '.mp4'), musica = h.v.musica && path.resolve(h.dir, h.v.musica); if (musica && !fs.existsSync(musica)) alto(`no encuentro la música «${h.v.musica}»`);
    unir(partes, {voz: h.voz, musica, volumenMusica: h.v.volumen_musica, total: a.total, salida}); di(`video listo: ${salida} · ${a.total.toFixed(1)} s · ${en3d(a.D).toFixed(0)} s en 3D`); publicables(h, a);
  },
  async portada([c], o) {
    const h = leer(c || alto('falta la carpeta del video')), q = h.v.portada || {}, a = armar(h, {tomas: TOMAS_FINAL}), B = a.D.beats, p3 = B.find(b => b.tipo === 'escena3d') || B[0], en = +(o.en ?? q.en ?? (p3.t0 + (p3.t1 - p3.t0) * .55).toFixed(2));
    const i = B.findLastIndex(b => b.t0 <= en), b = B[i]; if (en >= a.total || !['escena3d', 'foto'].includes(b?.tipo)) alto(`el segundo ${en} no cae en un plano 3D ni en una foto: elige otro con --en`);
    const parte = t => { const L = ['']; for (const w of t.split(/\s+/)) if ((L.at(-1) + ' ' + w).length > 14 && L.at(-1) && L.length < 3) L.push(w); else L[L.length - 1] = (L.at(-1) + ' ' + w).trim(); return L; };
    const suyas = (b.lineas || []).map(l => (typeof l === 'string' ? l : l.texto)), lineas = o.texto ? String(o.texto).split('|').map(x => x.trim()).filter(Boolean) : q.lineas || (suyas.length ? suyas : parte((h.v.titulo || h.nombre).toUpperCase())), f = path.join(h.dir, 'portada.jpg');
    const D = {...a.D, beats: B.map((b, k) => k === i ? b : {tipo: 'ambiente', t0: b.t0, t1: b.t1, m: {}})}, p = await abrir(D, b.escena ? {[b.escena]: a.escenas[b.escena]} : {});
    try { p.avisos.forEach(x => di('AVISO: ' + x)); fs.writeFileSync(f, await portada(p.page, en, {lineas, acento: q.acento})); } finally { await p.cerrar(); }
    di(`portada: ${f} · segundo ${en} · «${lineas.join(' / ')}»`); if (!o.texto && !q.lineas) di('AVISO: usé las letras del plano. Mejor escribe «portada» en video.json: 2 a 4 palabras que den curiosidad');
  },
  async textos([c]) { const h = leer(c || alto('falta la carpeta del video')); publicables(h, armar(h, {tomas: TOMAS_FOTO})); },
  async revisar([c], o) {
    const h = leer(c || alto('falta la carpeta del video')), video = path.join(h.dir, h.nombre + '.mp4'); if (!fs.existsSync(video)) alto('todavía no hay video: corre «montar»'); const sal = path.join(h.dir, 'revision'), r = revisar(video, sal, elFormato(h.v.formato));
    di(`${path.basename(video)} · ${r.dur.toFixed(1)} s · ${r.tam} · sonido ${r.lufs} LUFS, pico ${r.pico} dB (medido, no escuchado)\nun cuadro por segundo: ${fs.readdirSync(sal).map(f => path.join(sal, f)).join(', ')}`);
    if (o.portada !== undefined) await C.portada([c], {en: o.portada});
    r.mal.forEach(x => di('PROBLEMA: ' + x)); di('revisión: ' + (r.mal.length ? `${r.mal.length} problema(s)` : 'bien')); if (r.mal.length) process.exitCode = 1;
  },
};
// Dibuja los planos que falten y devuelve sus archivos, en orden. Los de otra calidad se quedan: probar rápido no borra lo bueno.
async function dibujarPartes(h, a, {tomas, dir, fps = FPS, borrador = false}) {
  fs.mkdirSync(dir, {recursive: true}); a.avisos.forEach(x => di('AVISO: ' + x));
  // cada plano se guarda aparte con una huella de todo lo que lo forma: si nada cambió, no se vuelve a dibujar
  const base = createHash('sha1'); for (const d of ['motor', 'piezas']) for (const f of fs.readdirSync(path.join(RAIZ, d)).sort()) if (/\.(js|html)$/.test(f)) base.update(lee(path.join(RAIZ, d, f))); const raiz = base.digest('hex'), local = path.join(h.dir, 'escenas');
  // de tus escenas solo cuentan la del plano y las que ella importa: tocar una no obliga a repetir las demás
  const mias = new Map(fs.existsSync(local) ? fs.readdirSync(local).filter(f => f.endsWith('.js')).sort().map(f => [f, lee(path.join(local, f))]) : []);
  const conLoSuyo = (f, ya = new Set()) => { ya.add(f); let s = mias.get(f); for (const g of mias.keys()) if (!ya.has(g) && new RegExp(`['"\`/]${g.slice(0, -3).replace(/[^\w-]/g, '\\$&')}(\\.js)?['"\`]`).test(mias.get(f))) s += conLoSuyo(g, ya); return s; };
  const fte = n => { const r = a.escenas[n]; return !r ? '' : r.startsWith(local) && mias.has(path.basename(r)) ? conLoSuyo(path.basename(r)) : lee(r); }, B = a.D.beats;
  const P = B.map((b, i) => { const prev = i && !b.corte ? B[i - 1] : null, f0 = Math.round(b.t0 * fps), f1 = Math.round(b.t1 * fps), usa = [prev, b].filter(Boolean);
    const x = createHash('sha1').update(JSON.stringify([raiz, tomas, fps, borrador, usa, f0, f1, a.D.palabras.filter(w => w.end > b.t0 - 4 && w.start < b.t1 + 4), a.D.paleta, a.D.estilo, a.D.formato, a.D.firma, a.D.letras, a.D.letrasArchivo, a.D.eyebrow, b.tipo === 'cierre' ? a.D.marca : 0, a.D.video, usa.map(q => fte(q.escena)), usa.map(q => a.D.imagenes[q.imagen] || 0)])).digest('hex').slice(0, 12);
    return {i, f0, f1, f: path.join(dir, `${String(i + 1).padStart(2, '0')}-${tomas}-${x}.mp4`)}; });
  const faltan = P.filter(p => !fs.existsSync(p.f)), cuadros = faltan.reduce((s, p) => s + p.f1 - p.f0, 0); di(`${P.length} planos, ${faltan.length} por dibujar (${cuadros} cuadros, ${tomas} tomas cada uno)`); di(comoFirma(h));
  if (faltan.length) {
    const si = new Set(faltan.flatMap(p => [p.i, p.i && !B[p.i].corte ? p.i - 1 : p.i])), D = {...a.D, beats: B.map((b, i) => si.has(i) ? b : {tipo: 'ambiente', t0: b.t0, t1: b.t1, m: {}})};
    const p = await abrir(D, Object.fromEntries(Object.entries(a.escenas).filter(([n]) => D.beats.some(b => b.escena === n)))), t0 = Date.now(); let hechos = 0;
    try {
      if (p.avisos.some(x => /escena 3D|imagen|letra/.test(x))) alto('no se puede montar así:\n  ' + p.avisos.join('\n  ')); p.avisos.forEach(x => di('AVISO: ' + x));
      // el primer cuadro puede caer unas milésimas antes del plano: ahí todavía tocaría el anterior, que quizá no está cargado y saldría vacío
      for (const q of faltan) { const tmp = q.f.replace('.mp4', '.tmp.mp4'), e = codificar(tmp, {fps, borrador}); try { for (let f = q.f0; f < q.f1; f++) { await e.meter(await (borrador ? cuadroChico : cuadro)(p.page, Math.max(f / fps, B[q.i].t0))); hechos++; } } finally { await e.cerrar().catch(x => { throw x; }); } fs.renameSync(tmp, q.f);
        const s = (Date.now() - t0) / 1000; di(`  plano ${q.i + 1} de ${P.length} listo · ${reloj(s)} · faltan ~${reloj(s / hechos * (cuadros - hechos))}`); }
    } finally { await p.cerrar(); }
  }
  const usados = new Set(P.map(p => path.basename(p.f))); for (const f of fs.readdirSync(dir)) if (f.endsWith('.mp4') && !usados.has(f) && (f.match(/^\d+-(\d+)-[0-9a-f]{12}\.mp4$/)?.[1] ?? String(tomas)) === String(tomas)) fs.rmSync(path.join(dir, f));
  return P.map(p => p.f);
}
async function sacar(D, escenas, L, sal, conHoja) {
  const p = await abrir(D, escenas), av = [...p.avisos];
  try {
    for (const {i, n, fr} of L) { const b = D.beats[i], d = b.t1 - b.t0, es3 = b.tipo === 'escena3d', r = await tira(p.page, fr.map(u => b.t0 + Math.min(d - .02, d * u)), D.formato === 'horizontal' ? 640 : 432, `${i + 1}. ${b.titulo || (b.tipo === 'cierre' && D.marca?.nombre) || n}`), f = path.join(sal, `${String(i + 1).padStart(2, '0')}-${n}.jpg`); b64(f, r.jpg); di(f);
      const q = Math.max(...r.medidas.map(m => m.quemado)), o = Math.max(...r.medidas.map(m => m.negro)); if (r.shader) av.push(`«${n}»: error de shader: ${r.shader}`);
      if (q > 12) av.push(`«${n}»: ${q} % de la foto está quemada (blanco sin detalle)`); if (es3 && o > (D.formato === 'horizontal' ? 78 : 60)) av.push(`«${n}»: ${o} % de la foto está en negro`); if (es3 && fr.length > 1 && r.cambia < 3) av.push(`«${n}»: casi no cambia del principio al final`); }
    if (conHoja) { const f = path.join(sal, 'hoja.jpg'); b64(f, await hoja(p.page)); di(f); }
  } finally { await p.cerrar(); }
  av.forEach(x => di('AVISO: ' + x)); return av;
}

function opciones(que, args) {
  const o = {}, pos = [], hay = OPCIONES[que];
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith('--')) { pos.push(args[i]); continue; } const [, n, junto] = args[i].match(/^--([^=]*)(?:=(.*))?$/s);
    if (!hay.includes(n)) alto(`«${que}» no conoce la opción --${n}. ${hay.length ? 'Tiene: ' + hay.map(x => '--' + x).join(', ') : 'No lleva opciones'}`);
    if (n === 'gemini') { o.gemini = true; continue; } const v = junto ?? args[++i]; if (v === undefined || v === '' || (junto === undefined && v.startsWith('--'))) alto(`a --${n} le falta su valor`);
    if (NUMEROS.includes(n) && !(Number(v) >= 0 && (n !== 'tomas' || (Number.isInteger(+v) && +v >= 1)))) alto(`--${n} lleva un número${n === 'tomas' ? ' entero' : ''}, no «${v}»`); o[n] = v;
  }
  return [pos, o];
}
for (const s of [process.stdout, process.stderr]) s.on('error', e => { if (e.code !== 'EPIPE') throw e; });      // si alguien corta la salida (| head), el trabajo sigue
const [que, ...args] = process.argv.slice(2); if (!Object.hasOwn(C, que ?? '')) { if (que && !/^(--?)?(ayuda|help|h)$/.test(que)) console.error(`ERROR: no existe el comando «${que}»`); di(AYUDA); process.exit(que && !/^(--?)?(ayuda|help|h)$/.test(que) ? 1 : 0); }
try { await C[que](...opciones(que, args)); } catch (e) { console.error('ERROR: ' + (e instanceof Alto ? e.message : e.stack)); process.exitCode = 1; }
