// Arma la página con las escenas, la abre en Chromium con la tarjeta de video y saca fotos o cuadros.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {createRequire} from 'node:module'; import {fileURLToPath, pathToFileURL} from 'node:url';
export const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
export class Alto extends Error {}                         // error con explicación para quien usa la herramienta
const DEPS = process.env.SKUBASHORTS_DEPS || path.join(RAIZ, 'node_modules'), pedir = createRequire(path.join(DEPS, 'x.js'));
export function dep(nombre) { try { return pedir(nombre); } catch { throw new Alto(`falta «${nombre}». Corre «npm install» dentro de ${RAIZ}`); } }
const GPU = {win32: ['--use-angle=d3d11', '--force_high_performance_gpu'], darwin: ['--use-angle=metal'], linux: ['--use-angle=gl']}[process.platform] || [];

// nombre → archivo: primero la carpeta del video, luego las que trae la skill
export function rutaEscena(nombre, carpeta) {
  const n = String(nombre).replace(/\.js$/, ''), c = [carpeta && path.join(carpeta, 'escenas', n + '.js'), carpeta && path.join(carpeta, n + '.js'), path.join(RAIZ, 'escenas', n + '.js'), path.join(RAIZ, 'recetas', n + '.js'), path.resolve(n + '.js')].filter(Boolean);
  return c.find(f => fs.existsSync(f)) || null;
}

async function empaquetar(escenas) {
  const L = Object.entries(escenas); if (!L.length) return '';
  const piezas = {name: 'piezas', setup(b) {
    b.onResolve({filter: /^escenario$/}, () => ({path: path.join(RAIZ, 'motor', 'comun.js')}));
    b.onResolve({filter: /^piezas\//}, a => { const f = path.join(RAIZ, a.path.replace(/\.js$/, '') + '.js'); return fs.existsSync(f) ? {path: f} : {errors: [{text: `no existe la pieza «${a.path}»`}]}; });
  }};
  const contents = `import {crearMotor} from 'escenario';\n${L.map(([, f], i) => `import e${i} from ${JSON.stringify(f.replaceAll('\\', '/'))};`).join('\n')}\nwindow.E3D = {crearMotor, escenas: {${L.map(([n], i) => `${JSON.stringify(n)}: e${i}`).join(', ')}}};`;
  try {
    const r = await dep('esbuild').build({stdin: {contents, resolveDir: RAIZ, loader: 'js'}, bundle: true, minify: true, format: 'iife', target: 'chrome120', nodePaths: [DEPS], plugins: [piezas], loader: {'.png': 'dataurl', '.jpg': 'dataurl', '.glb': 'dataurl'}, write: false, logLevel: 'silent'});
    return r.outputFiles[0].text.replaceAll('</script', '<\\/script');
  } catch (e) {
    if (!e.errors) throw e;
    throw new Alto('la escena tiene un error y no se pudo armar:\n' + e.errors.slice(0, 5).map(x => `  ${x.location ? `${path.basename(x.location.file)}:${x.location.line}: ` : ''}${x.text}`).join('\n'));
  }
}

// En algunas Mac el navegador ligero no alcanza la tarjeta de video: se prueba otro (el completo, o el Chrome o Edge que ya esté instalado).
const LENTO = /swiftshader|llvmpipe|software|basic render/i;
async function navegador() {
  const pw = dep('playwright').chromium, args = [...GPU, '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--hide-scrollbars']; let peor = null, abrio = false, falla = null;
  for (const canal of process.env.SKUBASHORTS_NAVEGADOR ? [process.env.SKUBASHORTS_NAVEGADOR] : [null, 'chromium', 'chrome', 'msedge']) {
    let nav = null, gpu = '';
    try {
      nav = await pw.launch({args, ...(canal ? {channel: canal} : {})}); abrio = true; const p = await nav.newPage();
      gpu = await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); return g ? String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : 'sin nombre') : ''; }); await p.close();
    } catch (e) { falla = e; if (nav) await nav.close().catch(() => {}); continue; }
    if (gpu && !LENTO.test(gpu)) { if (peor) await peor.close().catch(() => {}); return nav; }
    if (gpu && !peor) peor = nav; else await nav.close().catch(() => {});
  }
  if (peor) return peor;
  if (abrio) throw new Alto('ningún navegador pudo dibujar en 3D en esta computadora. Instala Google Chrome y vuelve a intentar.');
  if (/Executable doesn't exist|is not found/i.test(falla?.message || '')) throw new Alto(`falta el navegador que dibuja. Corre «npx playwright install chromium --only-shell» dentro de ${RAIZ}`);
  throw falla;
}

// Letras que no son las de siempre: de Google Fonts por su nombre, o un archivo propio (.ttf, .otf, .woff2) metido en la página
export const LETRA_ESTILO = {papel: 'Luckiest Guy', plastilina: 'Titan One', neon: 'Tilt Neon'};
const letrasHtml = d => Object.entries(d.letras || {}).map(([uso, n]) => { const f = d.letrasArchivo?.[uso]; if (f) return `<style>@font-face{font-family:"${n}";src:url(${f})}</style>`;
  const q = encodeURIComponent(n).replaceAll('%20', '+'), de = 'https://fonts.googleapis.com/css2?display=swap&family='; return `<link href="${de}${q}" rel="stylesheet">\n<link href="${de}${q}:wght@800" rel="stylesheet">`; }).join('\n');

export async function abrir(datos, escenas) {
  const lee = f => fs.readFileSync(path.join(RAIZ, 'motor', f), 'utf8'), paquete = await empaquetar(escenas);
  const json = JSON.stringify(datos).replaceAll('</script', '<\\/script');
  const ancho = datos.formato === 'horizontal', viewport = ancho ? {width: 1920, height: 1080} : {width: 1080, height: 1920};
  const html = lee('pagina.html').replace('data-formato="vertical"', `data-formato="${ancho ? 'horizontal' : 'vertical'}"`).replace('<!--LETRAS-->', () => letrasHtml(datos)).replace('/*BASE*/', () => lee('base.js')).replace('/*DATOS*/{}', () => json).replace('/*ESCENAS3D*/', () => paquete);
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'skubashorts-')), 'pagina.html'); fs.writeFileSync(tmp, html);
  const borrar = () => fs.rmSync(path.dirname(tmp), {recursive: true, force: true}); let nav;
  try { nav = await navegador(); } catch (e) { borrar(); throw e; }
  const cerrar = async () => { await nav.close().catch(() => {}); borrar(); };
  try {
    const page = await nav.newPage({viewport, deviceScaleFactor: 1}), errores = []; page.on('pageerror', e => errores.push(e.message));
    await page.goto(pathToFileURL(tmp).href);
    await page.waitForFunction(() => window.__listo === true, null, {timeout: 240000 + 15000 * datos.beats.length}).catch(e => { throw new Alto('la página no terminó de prepararse' + (errores[0] ? ': ' + errores[0] : ` (${e.message.split('\n')[0]})`)); });
    const avisos = await page.evaluate(() => window.__avisos || []);
    return {page, cerrar, avisos, gpu: await page.evaluate(() => window.__gpu || '')};
  } catch (e) { await cerrar(); throw e; }
}
export const cuadro = async (page, t) => { await page.evaluate(x => window.renderAt(x), t); return page.screenshot({type: 'jpeg', quality: 98}); };
// a la mitad del tamaño y sin pasar por la captura del navegador: para el borrador
export const cuadroChico = async (page, t) => Buffer.from(await page.evaluate(x => { window.renderAt(x); const c = document.getElementById('c'), s = window.__chico ||= Object.assign(document.createElement('canvas'), {width: c.width / 2, height: c.height / 2}), k = s.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, s.width, s.height); return s.toDataURL('image/jpeg', .9).split(',')[1]; }, t), 'base64');
export const portada = async (page, t, q) => { await page.evaluate(([t, q]) => window.portada(t, q), [t, q]); const saca = quality => page.screenshot({type: 'jpeg', quality}), b = await saca(94); return b.length < 1.9e6 ? b : saca(82); };   // YouTube no acepta miniaturas de más de 2 MB

// Dibuja los instantes de un plano, los junta en una tira y los mide. Guarda el de en medio para la hoja general.
export async function tira(page, tiempos, ancho, rotulo) {
  return page.evaluate(({tiempos, ancho, rotulo}) => {
    const todo = document.getElementById('c'), HZ = todo.width > todo.height, a = ancho, h = Math.round(a * todo.height / todo.width), [kw, kh] = HZ ? [192, 108] : [108, 192], [mw, mh] = HZ ? [480, 270] : [270, 480], s = document.createElement('canvas'); s.width = tiempos.length * (a + 8) - 8; s.height = h;
    const c = s.getContext('2d', {willReadFrequently: true}); c.fillStyle = '#fff'; c.fillRect(0, 0, s.width, h); const ch = document.createElement('canvas'); ch.width = kw; ch.height = kh; const k = ch.getContext('2d', {willReadFrequently: true}), gr = [], medidas = [];
    tiempos.forEach((t, i) => { window.renderAt(t); c.imageSmoothingQuality = 'high'; c.drawImage(todo, i * (a + 8), 0, a, h); k.drawImage(todo, 0, 0, kw, kh);
      const p = k.getImageData(0, 0, kw, kh).data, n = p.length / 4, g = new Float32Array(n); let q = 0, o = 0, l = 0;
      for (let j = 0; j < n; j++) { const r = p[j * 4], v = p[j * 4 + 1], b = p[j * 4 + 2]; g[j] = (r + v + b) / 3; l += g[j]; if (Math.min(r, v, b) > 250) q++; if (g[j] < 7) o++; }
      gr.push(g); medidas.push({t: +t.toFixed(2), luz: Math.round(l / n), quemado: +(q / n * 100).toFixed(1), negro: +(o / n * 100).toFixed(1)});
      if (i === (tiempos.length >> 1)) { const m = document.createElement('canvas'); m.width = mw; m.height = mh; const mc = m.getContext('2d'); mc.imageSmoothingQuality = 'high'; mc.drawImage(todo, 0, 0, mw, mh); (window.__hoja ||= []).push([m, rotulo]); } });
    let cambia = 99; if (gr.length > 1) { const A = gr[0], B = gr.at(-1); let d = 0; for (let j = 0; j < A.length; j++) d += Math.abs(A[j] - B[j]); cambia = +(d / A.length).toFixed(1); }
    return {jpg: s.toDataURL('image/jpeg', .9).split(',')[1], medidas, cambia, shader: window.__errorShader || ''};
  }, {tiempos, ancho, rotulo});
}
export const hoja = page => page.evaluate(() => { const L = window.__hoja || [], mw = L[0]?.[0].width || 270, mh = L[0]?.[0].height || 480, cw = mw + 8, al = mh + 36, col = Math.min(mw > mh ? 4 : 6, Math.max(1, L.length)), f = Math.ceil(L.length / col), s = document.createElement('canvas'); s.width = col * cw; s.height = f * al; const c = s.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, s.width, s.height); c.fillStyle = '#111'; c.font = '700 18px sans-serif'; L.forEach(([m, r], i) => { const x = (i % col) * cw + 4, y = Math.floor(i / col) * al; c.drawImage(m, x, y); c.fillText(r, x + 4, y + mh + 22, mw - 8); }); return s.toDataURL('image/jpeg', .9).split(',')[1]; });
