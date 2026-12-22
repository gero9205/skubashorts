// En qué segundo se dice cada palabra y cuándo entra cada plano. No usa servicios ni modelos: escucha las pausas de la
// grabación, las empareja con la puntuación del guion y reparte las palabras entre pausa y pausa según sus sílabas.
import {IDIOMAS} from './idiomas.mjs';
export const RITMO = 2.6;                        // palabras por segundo, para ver las fotos antes de tener la voz
const quita = s => s.toLowerCase().normalize('NFD').replace(/(?!ñ)[\u0300-\u036f]/g, '').normalize('NFC');
export const canon = s => quita(String(s)).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// ------------------------------------------------------------------ sílabas, según el idioma del video
let I = IDIOMAS.es;
export const ponerIdioma = id => { I = IDIOMAS[id]; };
export function silabas(tok) {
  let n = 0; for (const w of I.hablada(tok, true).split(/[^\p{L}]+/u).filter(Boolean)) n += I.silabas(w);
  return Math.max(1, n);
}

// ------------------------------------------------------------------ pausas de la grabación
// pcm: Float32Array mono a 16 kHz → {tramos: [[inicio, fin] con voz], dur}
export function pausas(pcm, hz = 16000) {
  const paso = hz / 100, n = Math.floor(pcm.length / paso), e = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < paso; k++) { const x = pcm[i * paso + k]; s += x * x; } e[i] = 10 * Math.log10(s / paso + 1e-10); }
  const o = [...e].sort((a, b) => a - b), piso = o[Math.floor(n * .03)], alto = o[Math.floor(n * .9)], corte = Math.max(piso + 6, alto - 27);
  const voz = Array.from(e, x => x > corte), tramos = [];
  for (let i = 0; i < n;) { if (!voz[i]) { i++; continue; } let j = i; while (j < n && voz[j]) j++; tramos.push([i / 100, j / 100]); i = j; }
  const junta = [];                              // huecos de menos de 0.09 s son consonantes, no pausas; ruiditos sueltos, fuera
  for (const t of tramos) { const u = junta.at(-1); if (u && t[0] - u[1] < .09) u[1] = t[1]; else junta.push([...t]); }
  return {tramos: junta.filter(([a, b]) => b - a > .05), dur: n / 100};
}

// ------------------------------------------------------------------ emparejar guion y pausas
const peso = tok => (/[.!?…]["»)]*$/.test(tok) ? 3 : /[:;]["»)]*$/.test(tok) ? 2.4 : /,["»)]*$/.test(tok) ? 1.5 : 0);
export function alinear(texto, pcm, hz = 16000) {
  const toks = texto.split(/\s+/).filter(t => canon(t).length || /\d/.test(t)), {tramos, dur} = pausas(pcm, hz), N = toks.length, P = tramos.length;
  if (!N || !P) return repartir(toks, 0, dur || N / RITMO);
  const sil = toks.map(silabas), ac = [0]; sil.forEach(s => ac.push(ac.at(-1) + s));
  const habla = tramos.reduce((s, [a, b]) => s + b - a, 0), cada = habla / ac[N];
  const hs = [0]; tramos.forEach(([a, b]) => hs.push(hs.at(-1) + b - a));                                   // segundos de voz acumulados
  // camino[j][i]: menor costo de haber dicho i palabras cuando termina el tramo j
  const INF = 1e18, costo = Array.from({length: P + 1}, () => new Float64Array(N + 1).fill(INF)), de = Array.from({length: P + 1}, () => new Array(N + 1));
  costo[0][0] = 0;
  for (let j = 1; j <= P; j++) for (let i = 1; i <= N; i++) {
    if (j < P && N - i < 1) continue;
    const hueco = j < P ? tramos[j][0] - tramos[j - 1][1] : 0, p = i < N ? peso(toks[i - 1]) : 0;
    // pausa sin puntuación: cuesta más entre más larga; con puntuación, es lo que se espera
    const fin = j === P ? 0 : p ? -p * Math.min(1, hueco / .25) : .6 + hueco * 5;
    for (let q = Math.max(0, j - 7); q < j; q++) {                                                          // q…j: pausas de en medio que se ignoran
      const s = hs[j] - hs[q]; let dentro = 0; for (let k = q + 1; k < j; k++) dentro += .5 + (tramos[k][0] - tramos[k - 1][1]) * 9;
      for (let a = Math.max(0, i - 45); a < i; a++) {
        if (costo[q][a] >= INF) continue;
        const si = ac[i] - ac[a], esp = si * cada, v = .010 * si + .012, d = s - esp;
        let salta = 0; for (let k = a + 1; k < i; k++) salta += peso(toks[k - 1]) * .55;                    // puntuación que no hizo pausa
        const c = costo[q][a] + d * d / v + dentro + salta + fin;
        if (c < costo[j][i]) { costo[j][i] = c; de[j][i] = [q, a]; }
      }
    }
  }
  if (costo[P][N] >= INF) return repartir(toks, tramos[0][0], tramos.at(-1)[1]);
  const out = new Array(N);
  for (let j = P, i = N; j > 0;) {
    const [q, a] = de[j][i], total = hs[j] - hs[q], s = sil.slice(a, i); s[s.length - 1] += .55;             // la última sílaba antes de una pausa se alarga
    const suma = s.reduce((x, y) => x + y, 0); let k = 0;
    const real = x => { let r = x, t = q; while (t < j - 1 && r > tramos[t][1] - tramos[t][0] + 1e-6) { r -= tramos[t][1] - tramos[t][0]; t++; } return tramos[t][0] + r; };
    for (let w = a; w < i; w++) { const t0 = real(total * k / suma); k += s[w - a]; out[w] = {text: toks[w], start: +t0.toFixed(3), end: +Math.max(t0 + .06, real(total * k / suma - .001)).toFixed(3)}; }
    j = q; i = a;
  }
  return out;
}
export function repartir(toks, t0, t1) {
  const s = toks.map(t => silabas(t) + peso(t) * .9), suma = s.reduce((a, b) => a + b, 0) || 1; let k = 0;
  return toks.map((text, i) => { const a = t0 + (t1 - t0) * k / suma; k += s[i]; const b = t0 + (t1 - t0) * (k - peso(text) * .9) / suma; return {text, start: +a.toFixed(3), end: +b.toFixed(3)}; });
}
export const porRitmo = texto => { const toks = texto.split(/\s+/).filter(Boolean); return repartir(toks, 0, toks.length / RITMO); };

// ------------------------------------------------------------------ buscar frases
const fichas = words => words.flatMap((w, i) => canon(w.text).map(c => [c, i]));
export function buscar(words, frase, desde = 0, hasta = 1e9) {
  const q = canon(frase), f = fichas(words); if (!q.length) return null;
  for (let k = 0; k + q.length <= f.length; k++) { const i0 = f[k][1], s = words[i0].start; if (s < desde || s >= hasta) continue; if (q.every((x, j) => f[k + j][0] === x)) return [i0, f[k + q.length - 1][1]]; }
  return null;
}

// Frases que no cuadran con la grabación. Si a la voz le falta una, las de junto quedan apretadas y su ritmo se dispara.
// No lo nota siempre: si lo que falta es corto, se reparte entre las vecinas. Oír la voz completa sigue haciendo falta.
export function raras(words) {
  const F = []; let f = []; for (const w of words) { f.push(w); if (/[.!?…]["»)]*$/.test(w.text)) { F.push(f); f = []; } } if (f.length) F.push(f);
  const R = F.map(f => { const sil = f.reduce((s, w) => s + silabas(w.text), 0); return {texto: f.map(w => w.text).join(' '), t: f[0].start, sil, ritmo: sil / Math.max(.05, f.at(-1).end - f[0].start)}; }).filter(x => x.sil >= 4);
  if (R.length < 4) return []; const medio = R.map(x => x.ritmo).sort((a, b) => a - b)[R.length >> 1];
  // medido con voces completas: en español la frase más rápida llegó a 1.41 y en inglés a 1.32, pero ahí las muy cortas («Could it happen today?») llegan a 1.77
  return R.filter(x => x.ritmo > medio * (x.sil < I.corta ? 1.9 : 1.45));
}

// Cifras escritas en pantalla que ni el guion ni «datos» mencionan. Se comparan en letras: «1,000», «1000» y «mil» son lo mismo.
// Numerar no cuenta: «1. OPCIÓN», «Parte 2», «Paso 3: abrir».
export function cifrasSueltas(textos, dichoPor) {
  const {otras} = I;
  const todo = ` ${canon(I.hablada(dichoPor)).flatMap(x => (otras[x] ? [x, otras[x]] : [x])).join(' ')} `, sin = [];
  for (const x of textos) for (const m of String(x).replace(/^\s*\d[.)]\s+(?=\D)/, '').replace(new RegExp(`^\\s*(${I.numera})\\s+(n\\.?[º°]\\s*|#)?\\d{1,2}\\s*(?=$|[:.·-])`, 'i'), '').replace(/(\d)[,\s](?=\d{3}\b)/g, '$1').matchAll(/(?<![\p{L}\d.])\d+(?:\.\d+)?/gu)) {
    const n = canon(I.hablada(m[0])).join(' '); if (+m[0] === 1 ? !I.uno.test(todo) : !todo.includes(` ${n} `)) sin.push(m[0]);
  }
  return [...new Set(sin)];
}

// Subtítulos aparte (.srt): hasta dos renglones de 42 letras, cortados donde hay puntuación
export function srt(words) {
  const G = []; let g = [], n = 0; const cierra = () => { if (g.length) G.push(g); g = []; n = 0; };
  for (const w of words) { if (n + w.text.length > 80) cierra(); g.push(w); n += w.text.length + 1; if (/[.!?…]["»)]*$/.test(w.text) || (/[,:;]["»)]*$/.test(w.text) && n >= 34)) cierra(); } cierra();
  const hora = s => { const k = Math.round(s * 1000), p = (x, q = 2) => String(x).padStart(q, '0'); return `${p(Math.floor(k / 3600000))}:${p(Math.floor(k / 60000) % 60)}:${p(Math.floor(k / 1000) % 60)},${p(k % 1000, 3)}`; };
  const parte = t => { if (t.length <= 42) return t; const m = t.length / 2; let q = -1; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && Math.abs(i - m) < Math.abs(q - m)) q = i; return t.slice(0, q) + '\n' + t.slice(q + 1); };
  return G.map((g, i) => `${i + 1}\n${hora(g[0].start)} --> ${hora(Math.min(g.at(-1).end + .35, i + 1 < G.length ? G[i + 1][0].start : 1e9))}\n${parte(g.map(w => w.text).join(' '))}\n`).join('\n');
}

// Pone tiempo a la escaleta → {planos: [{…, t0, t1, m}], avisos}
export function resolver(escaleta, words, total) {
  const avisos = [], ts = []; let previo = 0;
  const nombre = (b, k) => `${k + 1}. ${b.plano || b.tipo}`;
  escaleta.forEach((b, k) => {
    if (!k) return ts.push(0);
    if (!b.desde) { avisos.push(`«${nombre(b, k)}» no tiene «desde»: se reparte entre sus vecinos`); return ts.push(null); }
    const r = buscar(words, b.desde, Math.max(0, previo - .5));
    if (!r) { avisos.push(`«${nombre(b, k)}»: no encuentro «${b.desde}» en el guion después del plano anterior`); return ts.push(null); }
    previo = words[r[0]].start; ts.push(Math.max(0, previo - .08));
  });
  for (let k = 0; k < ts.length; k++) if (ts[k] == null) { let z = k; while (z < ts.length && ts[z] == null) z++; const a = ts[k - 1], b = z < ts.length ? ts[z] : total, n = z - k + 1; for (let i = k; i < z; i++) ts[i] = a + (b - a) * (i - k + 1) / n; }
  const planos = escaleta.map((b, k) => {
    const t0 = +ts[k].toFixed(3), t1 = +(k + 1 < ts.length ? ts[k + 1] : total).toFixed(3), m = {};
    for (const [clave, valor] of Object.entries(b.marcas || {})) {
      const fin = String(valor).startsWith('fin:'), r = buscar(words, fin ? String(valor).slice(4) : String(valor), t0 - .5, t1 + .6);
      if (!r) { avisos.push(`«${nombre(b, k)}»: la marca ${clave} («${valor}») no se dice en ese plano`); continue; }
      const t = (fin ? words[r[1]].end : words[r[0]].start) - t0;
      m[clave] = +Math.min(t, Math.max(0, t1 - t0 - .9)).toFixed(3);                                         // que alcance a animarse
    }
    const {desde, marcas, ...resto} = b;
    return {...resto, t0, t1, m, orden: b.orden ?? escaleta.slice(0, k).filter(x => x.tipo === b.tipo).length};
  });
  return {planos, avisos};
}

// Con «ajustes» ({"dos veces": 4.23}) se fija a mano el segundo de una frase que quedó corrida; lo demás se acomoda solo.
export function alinearCon(texto, pcm, hz, ajustes = {}) {
  let w = alinear(texto, pcm, hz); const avisos = [], cortes = [];
  for (const [frase, s] of Object.entries(ajustes)) { const r = buscar(w, frase); if (r) cortes.push([r[0], +s]); else avisos.push(`ajuste: no encuentro «${frase}» en el guion`); }
  if (!cortes.length) return {palabras: w, avisos};
  cortes.sort((a, b) => a[0] - b[0]); const toks = w.map(x => x.text), total = pcm.length / hz, out = [];
  const bordes = [[0, 0], ...cortes.filter(([i]) => i > 0), [toks.length, total]];
  for (let k = 0; k + 1 < bordes.length; k++) { const [i0, s0] = bordes[k], [i1, s1] = bordes[k + 1]; if (i1 <= i0 || s1 <= s0) { avisos.push('ajustes: los segundos van en desorden'); return {palabras: w, avisos}; }
    out.push(...alinear(toks.slice(i0, i1).join(' '), pcm.subarray(Math.round(s0 * hz), Math.round(s1 * hz)), hz).map(x => ({...x, start: +(x.start + s0).toFixed(3), end: +(x.end + s0).toFixed(3)}))); }
  return {palabras: out, avisos};
}
