// Simula una Mac donde el navegador ligero no alcanza la tarjeta. Uso: SKUBASHORTS_DEPS=… node probar-navegador.mjs [carpeta de la skill]
import path from 'node:path'; import {fileURLToPath, pathToFileURL} from 'node:url';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), m = await import(pathToFileURL(path.join(path.resolve(process.argv[2] || R), 'motor', 'dibujo.mjs')).href);
const pw = m.dep('playwright').chromium, real = pw.launch.bind(pw), D = {beats: [{tipo: 'escena3d', escena: 'plantilla', plano: 'lugar', t0: 0, t1: 4, m: {}}], palabras: [], duracion: 4, tomas: 2}, E = {plantilla: m.rutaEscena('plantilla')}; let mal = 0;
const caso = async (que, reglas, bien) => { const usados = []; pw.launch = o => { const k = o.channel || 'ligero', r = reglas[k] || 'falta'; usados.push(`${k}:${r}`); if (r === 'falta') return Promise.reject(new Error("Executable doesn't exist at …")); const args = r === 'lento' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : r === 'nada' ? ['--disable-gpu', '--disable-3d-apis'] : o.args; return real({...o, args}); };
  let s; try { const p = await m.abrir(D, E); s = p.gpu; await p.cerrar(); } catch (e) { s = 'ERROR ' + (e instanceof m.Alto ? '(explicado) ' : '(sin explicar) ') + e.message; } const ok = bien(s); if (!ok) mal++; console.log(`${ok ? 'bien' : 'MAL '}  ${que}: ${usados.join(' → ')} → ${s.slice(0, 110)}`); };
const tarjeta = s => !/swiftshader|ERROR/i.test(s);
await caso('normal', {ligero: 'ok'}, tarjeta);
await caso('ligero sin tarjeta, hay Chrome', {ligero: 'lento', chrome: 'ok'}, tarjeta);
await caso('ligero sin 3D, hay Chrome', {ligero: 'nada', chrome: 'ok'}, tarjeta);
await caso('ninguno con tarjeta: sigue lento', {ligero: 'lento'}, s => /swiftshader/i.test(s));
await caso('ninguno dibuja en 3D', {ligero: 'nada'}, s => /explicado.*Chrome/.test(s));
await caso('no hay navegador', {}, s => /explicado.*playwright install/.test(s));
process.exit(mal ? 1 : 0);
