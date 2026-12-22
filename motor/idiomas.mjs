// Lo que cambia con el idioma del video: textos fijos, cómo se leen las cifras y cuántas sílabas tiene cada palabra (de ahí salen los subtítulos).
// Para agregar otro: copia un bloque, tradúcelo y mide los subtítulos con una voz de verdad. Ojo con las cifras: es y en escriben 1,000 y 3.5.
const spell = w => /^[A-Z]{2,5}$/.test(w) && (w.length <= 3 || !/[AEIOU]/.test(w) || /^[^AEIOU]{2}/.test(w));

// ------------------------------------------------------------------ español
const U = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'];
const D10 = ['', '', 'veinti', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const C100 = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
export function enLetras(n) {
  n = Math.floor(n);
  if (n === 0) return 'cero'; if (n <= 20) return U[n]; if (n === 100) return 'cien';
  if (n < 30) return 'veinti' + U[n % 10]; if (n < 100) return D10[Math.floor(n / 10)] + (n % 10 ? ' y ' + U[n % 10] : '');
  if (n < 1000) return (C100[Math.floor(n / 100)] + ' ' + (n % 100 ? enLetras(n % 100) : '')).trim();
  if (n < 1e6) { const m = Math.floor(n / 1000); return ((m > 1 ? enLetras(m) + ' ' : '') + 'mil ' + (n % 1000 ? enLetras(n % 1000) : '')).trim(); }
  if (n < 1e12) { const m = Math.floor(n / 1e6); return ((m > 1 ? enLetras(m) + ' millones ' : 'un millón ') + (n % 1e6 ? enLetras(n % 1e6) : '')).trim(); }
  return 'un número muy grande';
}
const es = {
  nombre: 'español', firma: 'Hecho con SkubaShorts', enlace: 'gratis y de código abierto', borrador: 'BORRADOR', cierre: 'Sígueme para más', canal: 'Tu canal', usuario: '@tucanal',
  publicar: {titulo: 'TÍTULO', descripcion: 'DESCRIPCIÓN', capitulos: 'Capítulos', inicio: 'Inicio', fuentes: 'Fuentes', nota: 'Animación 3D: es una recreación, hecha con ayuda de inteligencia artificial.'},
  quien: 'Kore', voz: 'Habla en español de México, con acento neutro, natural y claro, como quien le cuenta algo sorprendente a un amigo. Ritmo pausado, con una pausa breve después de cada cifra importante.',
  lee: ' Lee exactamente el siguiente texto:\n\n', comunes: /(?<![\p{L}])(el|la|los|las|de|que|y|en|una|por|con|del|se|es)(?![\p{L}])/giu,
  // «1,000» → mil · «3.5» → tres punto cinco · «40%» → cuarenta por ciento
  hablada(tok) {
    let s = tok.replace(/(\d)[,\s](?=\d{3}\b)/g, '$1');
    s = s.replace(/(\d+)\.(\d+)/g, (_, a, b) => `${enLetras(+a)} punto ${b.length > 2 ? [...b].map(x => enLetras(+x)).join(' ') : enLetras(+b)}`);
    return s.replace(/\d+/g, x => ' ' + enLetras(+x) + ' ').replace(/%/g, ' por ciento ').replace(/\$/g, ' pesos ').replace(/°/g, ' grados ');
  },
  silabas(w) {
    if (/^[A-ZÑ]{2,5}$/.test(w) && (!/[AEIOU]/.test(w) || /^[^AEIOU]{2}/.test(w))) return w.length * 1.4;        // siglas que se deletrean (GTA, FBI)
    const v = w.toLowerCase().replace(/qu(?=[eiéí])/g, 'q').replace(/gu(?=[eiéí])/g, 'g').replace(/y$/, 'i').match(/[aeiouáéíóúü]+/g) || ['a']; let n = 0;
    for (const g of v) { let k = 1; for (let i = 1; i < g.length; i++) if (/[aeoáéíóú]/.test(g[i]) && /[aeoáéíóú]/.test(g[i - 1])) k++; n += k; } return n;
  },
  otras: {doble: 'dos', doblan: 'dos', triple: 'tres', cuadruple: 'cuatro', decada: 'diez', decadas: 'diez', docena: 'doce', siglo: 'cien', milenio: 'mil'},
  uno: / (un|uno|una|primer|primera|primero) /, corta: 0, numera: 'parte|paso|cap[ií]tulo|n[uú]mero|raz[oó]n|lugar|receta|etapa|fase|nivel|dato|ejemplo|acto|top',
};

// ------------------------------------------------------------------ inglés
const UE = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'], DE = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function inWords(n) {
  n = Math.floor(n); if (n < 20) return UE[n]; if (n < 100) return DE[Math.floor(n / 10)] + (n % 10 ? ' ' + UE[n % 10] : ''); if (n >= 1e15) return 'a very large number';
  for (const [k, w] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand'], [100, 'hundred']]) if (n >= k) return inWords(n / k) + ' ' + w + (n % k ? ' ' + inWords(n % k) : '');
}
const en = {
  nombre: 'inglés', firma: 'Made with SkubaShorts', enlace: 'free and open source', borrador: 'DRAFT', cierre: 'Follow for more', canal: 'Your channel', usuario: '@yourchannel',
  publicar: {titulo: 'TITLE', descripcion: 'DESCRIPTION', capitulos: 'Chapters', inicio: 'Intro', fuentes: 'Sources', nota: '3D animation: this is a recreation, made with the help of artificial intelligence.'},
  // el acento lo da la voz, no la indicación: Google las tiene nativas de cada país, y Charon es de Estados Unidos
  quien: 'Charon', voz: 'Natural and clear, like someone telling a friend something surprising. Unhurried pace, with a short pause after each important figure.',
  lee: ' Read exactly the following text:\n\n', comunes: /(?<![\p{L}])(the|of|and|to|is|that|it|was|with|for|are|this|you|than)(?![\p{L}])/giu,
  // "1,000" → one thousand · "3.5" → three point five · "$5" → five dollars · 2025, sin coma, se lee como año: twenty twenty five
  hablada(tok, comoAnio) {
    let s = comoAnio ? tok.replace(/(?<![\d,.$])(1[1-9]|20)(\d\d)(?![\d%]|[,.]\d)/g, (m, a, b) => (b === '00' ? m : ` ${inWords(+a)} ${+b < 10 ? 'oh ' : ''}${inWords(+b)} `)) : tok;
    s = s.replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\$(\d+(?:\.\d+)?)/g, '$1 dollars ').replace(/(\d+)\.(\d+)/g, (_, a, b) => `${inWords(+a)} point ${[...b].map(x => inWords(+x)).join(' ')}`);
    s = s.replace(/([sd])n['’]t\b/gi, '$1 nt').replace(/(\p{L})['’](?=\p{L})/gu, '$1');      // «it's» es un golpe; «doesn't», dos
    return s.replace(/\d+/g, x => ' ' + inWords(+x) + ' ').replace(/%/g, ' percent ').replace(/°/g, ' degrees ');
  },
  silabas(w) {
    if (spell(w)) return w.length * 1.2; let x = w.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''); if (x.length <= 3) return 1;
    x = x.replace(/(?:[^laeiouy]es|[^dt]ed|[^laeiouy]e)$/, m => m[0]).replace(/^y/, ''); return Math.max(1, (x.match(/[aeiouy]{1,2}/g) || []).length);      // la «e» muda del final no suena: «made», «liked»
  },
  otras: {double: 'two', doubles: 'two', doubled: 'two', twice: 'two', triple: 'three', tripled: 'three', quadruple: 'four', decade: 'ten', decades: 'ten', dozen: 'twelve', century: 'one hundred', millennium: 'one thousand'},
  uno: / (a|an|one|first|single) /, corta: 8, numera: 'part|step|chapter|number|reason|place|recipe|stage|phase|level|fact|example|act|top',
};
export const IDIOMAS = {es, en};
