// Prueba los videos en inglés y que los de español sigan igual. Uso: node pruebas/probar-idioma.mjs [carpeta de la skill]
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import {spawn, spawnSync} from 'node:child_process'; import {fileURLToPath, pathToFileURL} from 'node:url';
const R = path.dirname(path.dirname(fileURLToPath(import.meta.url))), S = path.resolve(process.argv[2] || R), W = fs.mkdtempSync(path.join(os.tmpdir(), 'Prueba idioma ñ ')); let bien = 0, mal = 0; const env = {...process.env}; delete env.GEMINI_API_KEY;
const corre = (args, mas = {}) => new Promise(ok => { const p = spawn(process.execPath, [path.join(S, 'skubashorts.mjs'), ...args], {cwd: W, env: {...env, ...mas}}); let s = ''; p.stdout.on('data', d => s += d); p.stderr.on('data', d => s += d); p.on('close', c => ok({c, s})); });
const ver = (que, si, s = '') => { si ? bien++ : mal++; console.log(`${si ? 'bien' : 'MAL '}  ${que}${si ? '' : '\n      ' + String(s).slice(0, 700)}`); };
const D = (n, ...x) => path.join(W, 'mis-videos', n, ...x), lee = n => JSON.parse(fs.readFileSync(D(n, 'video.json'))), pon = (n, f) => { const v = lee(n); f(v); fs.writeFileSync(D(n, 'video.json'), JSON.stringify(v)); }, texto = n => fs.readFileSync(D(n, 'publicar.txt'), 'utf8');
const marca = () => JSON.parse(fs.readFileSync(path.join(W, 'marca.json'))), avisos = s => (s.match(/AVISO: .*/g) || []).join('\n');
let r;
r = await corre(['preparar', '--idioma', 'ingles']); { const m = marca(); ver('preparar en inglés: marca.json en inglés', r.c === 0 && m.idioma === 'en' && m.cierre === 'Follow for more' && m.nombre === 'Your channel' && /Made with SkubaShorts/.test(r.s), JSON.stringify(m) + r.s); }
fs.writeFileSync(path.join(W, 'marca.json'), JSON.stringify({...marca(), nombre: 'My Channel', usuario: '@mychannel', etiqueta: 'Science'}));
await corre(['nuevo', 'tower']); await corre(['nuevo', 'v', '--de', 'volcan']); await corre(['nuevo', 'f', '--de', 'faro']);
r = await corre(['plan', 'tower']); ver('plantilla en inglés sin cambiar: avisa del título y las fuentes', /«titulo» todavía/.test(avisos(r.s)) && /«datos» todavía/.test(avisos(r.s)), r.s);
ver('los videos nuevos nacen en inglés', ['tower', 'v', 'f'].every(n => lee(n).idioma === 'en') && /^This tower/.test(lee('tower').guion) && /^An eruption/.test(lee('v').guion), lee('tower').guion);
for (const n of ['v', 'f']) { r = await corre(['plan', n]); ver(`el ejemplo ${n === 'v' ? 'volcan' : 'faro'} en inglés sale sin avisos`, r.c === 0 && !avisos(r.s), r.s); }
r = await corre(['textos', 'v']); { const t = texto('v'); ver('publicar.txt en inglés, sin nada en español', /^TITLE\n/.test(t) && /\nDESCRIPTION\n/.test(t) && /\nSources\n/.test(t) && /this is a recreation/.test(t) && /Made with SkubaShorts, free and open source: https/.test(t) && !/Hecho|Fuentes|recreación|TÍTULO|DESCRIPCIÓN/.test(t), t); }
// cifras
pon('tower', v => { v.titulo = 'x'; v.datos = []; v.guion = 'This tower is twice as tall as a house. It was built in 1998, it cost $3.5 million, and 40% of it is still standing after a decade. It surprises me.'; v.escaleta = [{tipo: 'titular', titulo: 'x', lineas: ['2 HOUSES', 'IN 1998', '$3.5 MILLION'], marcas: {}}, {tipo: 'titular', titulo: 'x', desde: 'and 40%', lineas: ['40%', '10 YEARS'], marcas: {}}]; });
r = await corre(['plan', 'tower']); ver('cifras dichas con palabras no dan falsa alarma', r.c === 0 && !/en pantalla|no está en el guion/.test(avisos(r.s)), r.s);
pon('tower', v => { v.escaleta[1].lineas = ['47%']; }); r = await corre(['plan', 'tower']); ver('una cifra que no está en el guion sí se avisa', /47/.test(avisos(r.s)), r.s);
pon('tower', v => { v.guion = "It isn't a tower, it's the world's oldest lighthouse. That doesn't mean it's small."; v.escaleta = [{tipo: 'titular', titulo: 'x', lineas: ['OLDEST'], marcas: {l0: "it's the world’s"}}, {tipo: 'titular', titulo: 'x', desde: 'that doesn’t', lineas: ['NOT SMALL'], marcas: {l0: "it's small"}}]; });
r = await corre(['plan', 'tower']); ver('apóstrofos rectos y curvos, en frases y marcas', r.c === 0 && !/no encuentro|no está/.test(r.s), r.s);
// el idioma equivocado
pon('v', v => delete v.idioma); r = await corre(['plan', 'v']); ver('guion en inglés marcado en español: lo avisa', /parece estar en inglés/.test(avisos(r.s)), r.s); pon('v', v => v.idioma = 'en');
r = await corre(['nuevo', 'x', '--idioma', 'fr']); ver('idioma que no está: dice cuáles hay y no crea nada', r.c === 1 && /es \(español\), en \(inglés\)/.test(r.s) && !fs.existsSync(D('x')), r.s);
// colores por su nombre, en los dos idiomas
for (const [c, si] of [['orange', true], ['Ámbar', true], ['#12ab9F', true], ['pinkish', false]]) { pon('v', v => { v.color = c; }); r = await corre(['plan', 'v']); ver(`color «${c}»: ${si ? 'lo conoce' : 'avisa que no lo conoce'}`, r.c === 0 && /no conozco el color/.test(r.s) === !si, r.s); } pon('v', v => { delete v.color; });
// planos que la escena todavía no tiene
pon('v', v => { v.escaleta[3].plano = 'giant'; }); r = await corre(['plan', 'v']); ver('plano que no está en la escena: lo avisa', /todavía no tiene el plano giant/.test(avisos(r.s)), r.s); pon('v', v => { v.escaleta[3].plano = 'neblina'; });
// el canal de otra carpeta
{ const H = path.join(W, 'otro canal'); fs.cpSync(D('v'), path.join(H, 'mis-videos', 'v'), {recursive: true, filter: () => true}); r = await corre(['plan', path.join(H, 'mis-videos', 'v')]); ver('marca.json de una carpeta de arriba: plan lo avisa y dice de qué canal', /canal: My Channel/.test(r.s) && /My Channel.*más arriba/.test(avisos(r.s)), r.s);
  const p = spawnSync(process.execPath, [path.join(S, 'skubashorts.mjs'), 'preparar'], {cwd: H, env, encoding: 'utf8'}); ver('preparar no toma el canal de arriba: hace uno para esta carpeta', fs.existsSync(path.join(H, 'marca.json')) && /My Channel/.test(p.stdout) && marca().nombre === 'My Channel', p.stdout);
  r = await corre(['plan', path.join(H, 'mis-videos', 'v')]); ver('nombre de fábrica sin cambiar: lo avisa', /todavía trae «Tu canal»/.test(avisos(r.s)) && !/más arriba/.test(r.s), r.s); }
// español, aunque la marca esté en inglés
await corre(['nuevo', 'e', '--de', 'volcan', '--idioma', 'es']); r = await corre(['plan', 'e']); await corre(['textos', 'e']);
ver('un video en español convive con la marca en inglés', !lee('e').idioma && !avisos(r.s) && /«Hecho con SkubaShorts»/.test(r.s) && /^TÍTULO\n/.test(texto('e')) && !/Made with|Sources/.test(texto('e')), r.s + texto('e'));
// sílabas: de aquí salen los subtítulos
const T = await import(pathToFileURL(path.join(S, 'motor', 'tiempos.mjs')).href); T.ponerIdioma('en'); const cuenta = o => Object.entries(o).filter(([p, n]) => T.silabas(p) !== n).map(([p, n]) => `${p}: ${T.silabas(p)}, no ${n}`).join(' · ');
let m = cuenta({made: 1, liked: 1, created: 2, people: 2, eruption: 3, "doesn't": 2, "it's": 1, 'world’s': 1, 2025: 5, '1,000': 3, '$5': 3, '40%': 4}); ver('sílabas en inglés', !m, m);
T.ponerIdioma('es'); m = cuenta({erupción: 3, 2025: 6, '1,000': 1, '40%': 6}); ver('sílabas en español', !m, m);
// Gemini de mentira: qué acento se le pide
let pedido; const riff = path.join(W, 'tono.wav'); spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'lavfi', '-t', '20', '-i', 'sine=frequency=220:sample_rate=48000', '-af', 'volume=-12dB', riff]);
const srv = http.createServer((q, a) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { pedido = JSON.parse(b); a.writeHead(200, {'content-type': 'application/json'}); a.end(JSON.stringify({outputs: [{content: [{type: 'audio', mime_type: 'audio/wav', data: fs.readFileSync(riff).toString('base64')}]}]})); }); }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
fs.writeFileSync(path.join(W, '.env'), 'GEMINI_API_KEY=llave-de-prueba\n'); const G = {SKUBASHORTS_GEMINI: `http://127.0.0.1:${srv.address().port}`}, estilo = () => pedido?.input?.[0].content[0].annotations[0].style || '';
await corre(['voz', 'f', '--gemini'], G); ver('Gemini en inglés: usa una voz nativa y no le pide acento de México', /Charon/.test(JSON.stringify(pedido.generation_config)) && /Natural and clear/.test(estilo()) && !/México/.test(estilo()), JSON.stringify(pedido).slice(0, 600));
pon('f', v => v.estilo_voz = 'British accent, calm'); await corre(['voz', 'f', '--gemini'], G); ver('y respeta el estilo de voz de cada quien', estilo() === 'British accent, calm', estilo()); srv.close(); srv.closeAllConnections?.();
{ const f = D('f', 'f.srt'); await corre(['textos', 'f']); const s = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; ver('subtítulos .srt en inglés, completos', /This lighthouse was one/.test(s) && /Comment 1 or 2\./.test(s), s.slice(0, 400)); }
// el aviso de «esta frase va demasiado rápida»: una voz nativa dice muy aprisa las preguntas cortas y eso no es que falte algo
{ const T = await import(pathToFileURL(path.join(S, 'motor', 'tiempos.mjs')).href); T.ponerIdioma('en');
  const F = ['The column can rise three times as high as an airliner.', 'The ash falls back down but the sulfur stays up there.', 'Then the glaciers grow all over the frozen mountains.', 'Could it happen today?', 'Nobody knows because the climate has already changed.'];
  const habla = prisa => { let t = 0; return F.flatMap((f, i) => { const w = f.split(' ').map(x => { const d = T.silabas(x) * .2 / (prisa[i] || 1), a = t; t += d; return {text: x, start: a, end: t}; }); t += .5; return w; }); };
  const a = T.raras(habla({3: 1.75})), b = T.raras(habla({2: 1.7})), c = T.raras(habla({3: 2.4})); ver('una pregunta corta dicha rápido no da falsa alarma; una frase larga o disparada sí', !a.length && b.length === 1 && c.length === 1, JSON.stringify([a, b, c])); }
// lo que se ve: la firma cambia con el idioma; lo demás del cuadro es igual (por qué 40: ver «zona» en probar-firma.mjs)
const foto = async copia => { await corre(['fotos', 'e', 'erupcion:0', '--tomas', '2']); const f = path.join(W, copia + '.jpg'); fs.copyFileSync(D('e', 'fotos', fs.readdirSync(D('e', 'fotos')).find(x => x.includes('erupcion'))), f); return spawnSync('ffmpeg', ['-v', 'error', '-i', f, '-vf', 'scale=270:480:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], {maxBuffer: 1e8}).stdout; };
{ const a = await foto('es'); pon('e', v => { v.idioma = 'en'; }); const b = await foto('en'), Z = []; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 40) Z.push([i % 270 / 270, Math.floor(i / 270) / 480]); const mm = k => [Math.min(...Z.map(p => p[k])), Math.max(...Z.map(p => p[k]))].map(x => +x.toFixed(2)), [x, y] = [mm(0), mm(1)];
  ver('la firma del video cambia de idioma y la escena no se mueve', Z.length > 10 && x[0] > .66 && y[0] > .04 && y[1] < .12, `cambian ${Z.length} puntos, x de ${x}, y de ${y}`); }
fs.rmSync(W, {recursive: true, force: true}); console.log(`\nidiomas: ${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
