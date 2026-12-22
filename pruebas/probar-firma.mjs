// Prueba la firma opcional «Hecho con SkubaShorts». Uso: node pruebas/probar-firma.mjs [carpeta de la skill]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import {spawn, spawnSync} from 'node:child_process'; import {fileURLToPath} from 'node:url';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), S = path.resolve(process.argv[2] || R), W = fs.mkdtempSync(path.join(os.tmpdir(), 'Prueba firma ñ ')); let bien = 0, mal = 0; const env = {...process.env}; delete env.GEMINI_API_KEY;
const corre = args => new Promise(ok => { const p = spawn(process.execPath, [path.join(S, 'skubashorts.mjs'), ...args], {cwd: W, env}); let s = ''; p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d); p.on('close', c => ok({c, s})); });
const ver = (que, si, s = '') => { si ? bien++ : mal++; console.log(`${si ? 'bien' : 'MAL '}  ${que}${si ? '' : '\n      ' + String(s).slice(0, 700)}`); };
const D = (n, ...x) => path.join(W, 'mis-videos', n, ...x), pon = (n, f) => { const a = D(n, 'video.json'), v = JSON.parse(fs.readFileSync(a)); f(v); fs.writeFileSync(a, JSON.stringify(v)); };
const marca = x => fs.writeFileSync(path.join(W, 'marca.json'), JSON.stringify({nombre: 'Canal Ñandú', usuario: '@nandu', cierre: 'Sígueme', etiqueta: 'ciencia', color: 'ambar', ...x}));
const LINEA = /Hecho con SkubaShorts, gratis y de código abierto: https:\/\/github\.com\//, texto = n => fs.readFileSync(D(n, 'publicar.txt'), 'utf8');
// ¿En qué zona cambian dos imágenes? Devuelve [x0, y0, x1, y1] de 0 a 1, o null si son iguales.
// Rara vez el navegador suaviza el borde de las letras apenas distinto (hasta 30 de 255, no se nota); correr algo un solo punto cambia 120 o más. Por eso el límite es 40.
const pixeles = (f, w, h) => spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', `scale=${w}:${h}:flags=area`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], {maxBuffer: 1e8}).stdout;
function zona(a, b, w, h) { const A = pixeles(a, w, h), B = pixeles(b, w, h); let z = null; for (let i = 0; i < w * h; i++) if (Math.abs(A[i] - B[i]) > 40) { const x = i % w / w, y = Math.floor(i / w) / h; z = z ? [Math.min(z[0], x), Math.min(z[1], y), Math.max(z[2], x), Math.max(z[3], y)] : [x, y, x, y]; } return z; }
const foto = async (n, plano, copia) => { const r = await corre(['fotos', n, plano + ':0.9', '--tomas', '2']), f = path.join(W, copia + '.jpg'); fs.copyFileSync(D(n, 'fotos', fs.readdirSync(D(n, 'fotos')).find(x => x.includes(plano))), f); return [r, f]; };
let r;
marca({}); await corre(['nuevo', 'v', '--de', 'volcan']); await corre(['nuevo', 'h', '--de', 'volcan', '--formato', 'horizontal']);
r = await corre(['plan', 'v']); ver('sin decir nada, la lleva, y dice cómo quitarla', r.c === 0 && /firma: «Hecho con SkubaShorts».*"firma": false/.test(r.s), r.s);
r = await corre(['textos', 'v']); ver('la descripción trae el enlace', r.c === 0 && LINEA.test(texto('v')), texto('v'));
marca({firma: 'texto'}); r = await corre(['plan', 'v']); await corre(['textos', 'v']); ver('"texto": solo en la descripción', /solo en publicar\.txt/.test(r.s) && LINEA.test(texto('v')), r.s);
marca({firma: false}); r = await corre(['plan', 'v']); await corre(['textos', 'v']); ver('false: en ninguno', /sin firma/.test(r.s) && !/skubashorts/i.test(texto('v')), r.s + texto('v'));
pon('v', v => v.firma = true); r = await corre(['plan', 'v']); ver('video.json manda sobre marca.json', /«Hecho con SkubaShorts» en el video/.test(r.s), r.s); pon('v', v => delete v.firma);
marca({firma: 'no'}); r = await corre(['plan', 'v']); ver('valor mal escrito: lo explica', r.c === 1 && /«firma» lleva true/.test(r.s), r.s);
// dónde queda, y que lo demás no cambie
for (const [n, w, h, nom] of [['v', 270, 480, 'vertical'], ['h', 480, 270, 'horizontal']]) {
  marca({firma: true}); const [a, con] = await foto(n, 'erupcion', n + '-con'); marca({firma: false}); const [, sin] = await foto(n, 'erupcion', n + '-sin'), z = zona(con, sin, w, h);
  ver(`${nom}: arriba a la derecha y nada más cambia`, a.c === 0 && z && z[0] > .66 && z[2] < .97 && z[1] > .04 && z[3] < .12, JSON.stringify(z) + a.s);
}
const larga = 'Curiosidades del planeta para gente con prisa'; marca({firma: true, etiqueta: larga}); const [, c1] = await foto('v', 'erupcion', 'l-con'); marca({firma: false, etiqueta: larga}); const [, c2] = await foto('v', 'erupcion', 'l-sin'), z = zona(c1, c2, 270, 480); ver('con una etiqueta larga baja un renglón y no se encima', z && z[1] > .075, JSON.stringify(z));
marca({firma: true}); await corre(['portada', 'v', '--en', '2.1', '--texto', 'HOLA']); fs.copyFileSync(D('v', 'portada.jpg'), path.join(W, 'p1.jpg')); marca({firma: false}); await corre(['portada', 'v', '--en', '2.1', '--texto', 'HOLA']); ver('la portada nunca la lleva', zona(path.join(W, 'p1.jpg'), D('v', 'portada.jpg'), 270, 480) === null);
fs.rmSync(W, {recursive: true, force: true}); console.log(`\nfirma: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
