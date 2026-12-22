// Todo lo que pasa por ffmpeg: leer la voz, pedirla a Gemini, mezclar, unir y revisar el video terminado.
import {IDIOMAS} from './idiomas.mjs';
import fs from 'node:fs'; import path from 'node:path'; import {spawn, spawnSync} from 'node:child_process'; import {Alto} from './dibujo.mjs';
export const FF = process.env.FFMPEG || 'ffmpeg';
export function hayFF() { const r = spawnSync(FF, ['-version'], {encoding: 'utf8', windowsHide: true}); return r.status === 0 ? r.stdout.split('\n')[0].split(' ').slice(0, 3).join(' ') : ''; }
export function ff(args, {binario = false} = {}) {
  const r = spawnSync(FF, ['-hide_banner', '-nostdin', '-nostats', ...args], {maxBuffer: 1 << 30, windowsHide: true, encoding: binario ? 'buffer' : 'utf8'});
  if (r.error) throw new Alto('no encuentro ffmpeg. Windows: «winget install Gyan.FFmpeg». Mac: «brew install ffmpeg». Luego abre otra terminal.');
  if (r.status !== 0) throw new Alto('ffmpeg falló: ' + String(r.stderr).trim().split('\n').slice(-3).join(' | ').slice(0, 400));
  return binario ? r.stdout : r.stderr;
}
export const duracion = f => { const m = ff(['-i', f, '-f', 'null', '-']).match(/time=(\d+):(\d+):([\d.]+)(?![\s\S]*time=)/); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : 0; };
export function pcm16(f) { const b = ff(['-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], {binario: true}); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - b.length % 4)); }
export const volumen = f => { const s = ff(['-i', f, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-']), u = r => { const L = [...s.matchAll(r)]; return L.length ? +L.at(-1)[1] : NaN; }; return {lufs: u(/I:\s+(-?[\d.]+) LUFS/g), pico: u(/Peak:\s+(-?[\d.]+) dBFS/g)}; };
// cualquier audio → voz.wav: mono, 48 kHz, sin el silencio de las orillas
export function limpiarVoz(de, a) { const orilla = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05'; ff(['-y', '-i', de, '-vn', '-ac', '1', '-ar', '48000', '-af', `${orilla},areverse,${orilla},areverse`, '-c:a', 'pcm_s16le', a]); }

const audioDe = o => { if (!o || typeof o !== 'object') return null; if (o.inlineData?.data) return o.inlineData; if (o.type === 'audio' && typeof o.data === 'string') return o; for (const v of Object.values(o)) { const r = audioDe(v); if (r) return r; } return null; };
// Los modelos 3.x reciben la dirección de la voz aparte del texto; en los 2.5 va al principio y no se lee.
export async function vozGemini(texto, {voz = 'Kore', modelo = 'gemini-3.8-flash-tts', idioma = 'es', estilo = IDIOMAS[idioma].voz, llave, salida}) {
  const base = process.env.SKUBASHORTS_GEMINI || 'https://generativelanguage.googleapis.com', viejo = /^gemini-2/.test(modelo);
  const url = viejo ? `${base}/v1beta/models/${encodeURIComponent(modelo)}:generateContent` : `${base}/v1beta/interactions`, cuerpo = viejo
    ? {contents: [{parts: [{text: (estilo ? estilo + IDIOMAS[idioma].lee : '') + texto}]}], generationConfig: {responseModalities: ['AUDIO'], speechConfig: {voiceConfig: {prebuiltVoiceConfig: {voiceName: voz}}}}}
    : {model: modelo, input: [{type: 'user_input', content: [{type: 'text', text: texto, ...(estilo ? {annotations: [{type: 'speech_metadata', style: estilo}]} : {})}]}], response_format: {type: 'audio'}, generation_config: {speech_config: [{voice: voz}]}};
  let r; try { r = await fetch(url, {method: 'POST', headers: {'content-type': 'application/json', 'x-goog-api-key': llave}, signal: AbortSignal.timeout(300000), body: JSON.stringify(cuerpo)}); }
  catch (e) { throw new Alto('no hubo respuesta de Gemini: ' + (e.cause?.code || e.message)); }
  const j = await r.json().catch(() => ({})), ayuda = {429: ' (llegaste al límite de tu cuenta: espera, o graba tu propia voz)', 404: ' (ese modelo de voz no existe o ya no está: pon otro en «modelo_voz» de marca.json)', 400: ' (revisa la llave y el nombre de la voz)', 403: ' (esa llave no tiene permiso)'}[r.status] || '';
  if (!r.ok) throw new Alto(`Gemini respondió ${r.status}: ${String(j.error?.message || '').slice(0, 200)}${ayuda}`);
  const d = audioDe(j); if (!d) throw new Alto('Gemini no devolvió audio; vuelve a intentarlo');
  const b = Buffer.from(d.data, 'base64'), wav = b.subarray(0, 4).toString('latin1') === 'RIFF', hz = +((d.mimeType || d.mime_type || '').match(/rate=(\d+)/)?.[1] || 24000), crudo = salida + (wav ? '.riff' : '.pcm'); fs.writeFileSync(crudo, b);
  try { ff(['-y', ...(wav ? [] : ['-f', 's16le', '-ar', String(hz), '-ac', '1']), '-i', crudo, salida]); } finally { fs.rmSync(crudo, {force: true}); }
}

// recibe cuadros JPEG uno por uno y deja un tramo de video sin sonido
export function codificar(salida, {fps = 30, borrador = false} = {}) {
  const p = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-vf', 'scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', borrador ? 'veryfast' : 'medium', '-crf', borrador ? '24' : '17', '-r', String(fps),
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-video_track_timescale', '15360', salida], {stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true});
  let err = ''; p.stderr.on('data', d => err += d); p.stdin.on('error', () => {}); const fin = new Promise((ok, no) => { p.on('error', no); p.on('close', c => (c === 0 ? ok() : no(new Alto('ffmpeg falló: ' + err.slice(-300))))); }); fin.catch(() => {});
  return {meter: b => new Promise((ok, no) => p.stdin.write(b, e => (e ? no(new Alto('ffmpeg se cerró antes de tiempo: ' + err.slice(-300))) : ok()))), cerrar: () => { p.stdin.end(); return fin; }};
}

export function unir(partes, {voz, musica, volumenMusica = .14, total, salida}) {
  const lista = path.join(path.dirname(partes[0]), 'lista.txt'); fs.writeFileSync(lista, partes.map(f => `file '${path.resolve(f).replaceAll('\\', '/').replaceAll("'", "'\\''")}'`).join('\n'));
  const T = total.toFixed(3), tope = 'alimiter=limit=0.80:level=disabled';
  if (!voz) return ff(['-y', '-f', 'concat', '-safe', '0', '-i', lista, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-t', T, '-movflags', '+faststart', salida]);
  const g = Math.min(20, -16 - volumen(voz).lufs);
  const ent = ['-f', 'concat', '-safe', '0', '-i', lista, '-i', voz], v = `[1:a]aresample=48000,volume=${g.toFixed(2)}dB,${tope},apad=whole_dur=${T}`;
  let af = `${v}[a]`;
  if (musica) { ent.push('-stream_loop', '-1', '-i', musica); af = `${v},asplit=2[v][k];[2:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:${T},volume=${volumenMusica},afade=t=in:d=1,afade=t=out:st=${Math.max(0, total - 1.8).toFixed(3)}:d=1.8[m0];[m0][k]sidechaincompress=threshold=0.03:ratio=5:attack=25:release=380[m];[v][m]amix=inputs=2:duration=first:dropout_transition=0:normalize=0,${tope}[a]`; }
  ff(['-y', ...ent, '-filter_complex', af, '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ac', '2', '-t', T, '-movflags', '+faststart', salida]);
}

export function revisar(video, carpeta, formato = 'vertical') {
  const ancho = formato === 'horizontal', debe = ancho ? '1920x1080' : '1080x1920';
  const mal = [], info = ff(['-i', video, '-t', '0.1', '-f', 'null', '-']), tam = info.match(/Video:.*?(\d{3,4}x\d{3,4}).*?([\d.]+) fps/), dur = duracion(video);
  if (tam?.[1] !== debe) mal.push(`mide ${tam?.[1] || '?'}, no ${debe}`);
  const det = ff(['-i', video, '-vf', 'blackdetect=d=0.12:pix_th=0.08,freezedetect=n=-55dB:d=1.2', '-an', '-f', 'null', '-']);
  for (const m of det.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)) mal.push(`pantalla negra de ${(+m[1]).toFixed(2)} a ${(+m[2]).toFixed(2)} s`);
  for (const m of det.matchAll(/freeze_start: ([\d.]+)/g)) mal.push(`imagen congelada desde ${(+m[1]).toFixed(2)} s`);
  const b = ff(['-v', 'error', '-i', video, '-vf', `scale=${ancho ? '96:54' : '54:96'},format=gray`, '-f', 'rawvideo', '-'], {binario: true}), n = 5184, luz = []; for (let i = 0; i + n <= b.length; i += n) { let s = 0; for (let k = 0; k < n; k++) s += b[i + k]; luz.push(s / n); }
  for (let i = 2; i < luz.length; i++) { const a = luz[i - 1] - luz[i - 2], c = luz[i] - luz[i - 1]; const suave = (luz[i - 2] - luz[i - 3]) / a > .5 && (luz[i + 1] - luz[i]) / c > .5; if (Math.abs(a) > 4 && Math.abs(c) > 4 && a * c < 0 && !suave) mal.push(`parpadeo en ${((i - 1) / 30).toFixed(2)} s`); }
  const {lufs, pico} = volumen(video); if (!(lufs >= -21 && lufs <= -12)) mal.push(`volumen fuera de lo normal: ${lufs} LUFS`); if (pico > 0) mal.push(`el sonido satura: pico de ${pico} dB`);
  fs.mkdirSync(carpeta, {recursive: true}); for (const f of fs.readdirSync(carpeta)) if (/^hoja-\d+\.jpg$/.test(f)) fs.rmSync(path.join(carpeta, f));
  for (let h = 0, n = Math.max(1, Math.round(dur)); h * 24 < n; h++) ff(['-y', '-ss', String(h * 24), '-i', video, '-vf', `fps=1,scale=${ancho ? 384 : 270}:-1,tile=${ancho ? 4 : 6}x${Math.ceil(Math.min(24, n - h * 24) / (ancho ? 4 : 6))}:padding=6:color=white`, '-frames:v', '1', '-q:v', '3', path.join(carpeta, `hoja-${h + 1}.jpg`)]);   // sin renglones vacíos
  return {dur, tam: tam?.[1], lufs, pico, mal};
}
