// Estilos visuales: papel (maqueta recortada), plastilina (cuadro por cuadro) y neon (líneas de luz). La MISMA escena sale en
// cualquiera de los tres: se arma con estas formas y cada estilo pone material, orilla, luz, mar, cielo, fuego y movimiento.
// Uso:  const E = estilo(D, motor, {escala: 12});          D.estilo viene de video.json; escala = tamaño del grano, en unidades
//       scene.add(E.caja(10, 20, 10, 'piedra'));           formas con la base en y = 0; color: nombre de COLORES o «#RRGGBB»
//       const esc = E.escena(scene, {hora: 'dia', centro: V(0, 45, 0), caja: 110});     luz y acabado listos
//       esc.actualizar = t => { const tt = E.paso(t); … }; mueve los objetos con tt (en papel y plastilina va a 12 por segundo)
import {THREE, V, lerp, clamp, azar, fbm, ruido, malla, lienzo, entorno, luzConSombra, HORIZONTAL} from 'escenario';
import {RUIDO, domo, escenaBase} from 'piezas/naturaleza';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';

const TAU = Math.PI * 2;
export const COLORES = {
  papel: {piedra: '#F3E7D0', piedra2: '#D9BF95', techo: '#C8553D', roca: '#8C7A6B', arena: '#E9CE98', hoja: '#5E8C61', madera: '#8A5A3B', vela: '#FBF6EA', hueco: '#3C3A4A', mar: '#2F7FA3', mar2: '#174C6E', espuma: '#F4F8F6', nube: '#FFFFFF', oro: '#E2A93B'},
  plastilina: {piedra: '#F8E2B8', piedra2: '#E5A86A', techo: '#E0503F', roca: '#8E7BB0', arena: '#F4C76B', hoja: '#5DB06A', madera: '#A5603A', vela: '#FFF3DE', hueco: '#4A3566', mar: '#2E9CC9', mar2: '#1C5FA8', espuma: '#F3FBFF', nube: '#FFFDF6', oro: '#F2B21F'},
  neon: {piedra: '#FF5FD2', piedra2: '#9D6BFF', techo: '#FFB347', roca: '#5B4BFF', arena: '#FF7A59', hoja: '#3CFFB0', madera: '#FF8A3C', vela: '#49E9FF', hueco: '#FFE36B', mar: '#27D7FF', mar2: '#7A2BFF', espuma: '#9FF4FF', nube: '#B78CFF', oro: '#FFD24A'},
};
const CIELOS = {                                                       // de abajo hacia arriba
  papel: {dia: ['#FFF0D0', '#FFD49C', '#B4E2E8', '#7CCBE0', '#43A6CF'], noche: ['#44527F', '#374476', '#2A3563', '#1F2850', '#161D3E']},
  plastilina: {dia: ['#FFE7BC', '#C4E9EE', '#8AD3EE', '#58B8E6', '#3A9BD9'], noche: ['#5A4B93', '#473C80', '#362F6B', '#282456', '#1C1A43']},
  neon: {dia: ['#FF4FA8', '#B12BB5', '#5A1B9A', '#2A0D5E', '#12052E'], noche: ['#6A1FA8', '#3E1385', '#230B58', '#12063A', '#07021C']},
};
const rgb = h => new THREE.Color(h);

// ---------------------------------------------------------------- geometría
// UV por caras: el grano del material mide lo mismo en todas las piezas
function uvCaja(g, escala) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)), X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), [a, b] = y >= x && y >= z ? [X, Z] : x >= z ? [Z, Y] : [X, Y]; uv[i * 2] = a / escala + .37; uv[i * 2 + 1] = b / escala + .11; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
// mueve cada punto según dónde está: las piezas vecinas siguen pegadas y nada queda perfectamente recto
function torcer(g, f, k, sem = 0) {
  const p = g.attributes.position, r = (x, y, z, s) => (ruido(x * k + s + sem, y * k + s * 1.7, z * k + s * .6) - .5) * 2 * f;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x + r(x, y, z, 11.3), y + (y > .01 ? r(x, y, z, 47.1) : 0), z + r(x, y, z, 83.7)); } return g;
}
const base = g => { g.computeBoundingBox(); return g.translate(0, -g.boundingBox.min.y, 0); };
// caja con orillas redondas y muchos puntos, para amasarla
function cajaBlanda(w, h, d, r) {
  const m = Math.min(w, h, d), R = Math.min(r, m * .49), s = v => Math.min(18, Math.max(3, Math.round(v / m * 5) + 3)), g = new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const q = V(p.getX(i), p.getY(i), p.getZ(i)), c = V(clamp(q.x, -w / 2 + R, w / 2 - R), clamp(q.y, -h / 2 + R, h / 2 - R), clamp(q.z, -d / 2 + R, d / 2 - R)), e = q.clone().sub(c); if (e.lengthSq() > 1e-9) q.copy(c).add(e.normalize().multiplyScalar(R)); p.setXYZ(i, q.x, q.y, q.z); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-3);
}
// tronco de n lados con orillas redondas
function prismaBlando(r0, r1, h, lados, r) {
  const R = Math.min(r, h * .45, Math.max(r0, r1) * .45), L = [[0, 0]], arco = (cx, cy, a0, a1) => { for (let i = 0; i <= 5; i++) { const a = lerp(a0, a1, i / 5); L.push([Math.max(0, cx + Math.cos(a) * R), cy + Math.sin(a) * R]); } };
  arco(Math.max(.001, r0 - R), R, -Math.PI / 2, 0); for (let i = 1; i < 9; i++) L.push([lerp(r0, r1, i / 9), lerp(R, h - R, i / 9)]); if (r1 > R) { arco(r1 - R, h - R, 0, Math.PI / 2); } L.push([0, h]);
  const g = new THREE.LatheGeometry(L.map(([x, y]) => new THREE.Vector2(x, y)), 64), p = g.attributes.position;
  if (lados < 20) for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), paso = TAU / lados, a = Math.atan2(x, z) + paso / 2, e = a - Math.floor(a / paso) * paso - paso / 2, k = lerp(1, Math.cos(paso / 2) / Math.cos(e) * 1.04, .85); p.setX(i, x * k); p.setZ(i, z * k); }
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-3);
}

// ---------------------------------------------------------------- texturas hechas por código
let TEX = {};
function granoPapel() {                                               // fibras y poros
  return TEX.papel ||= (() => { const r = azar(71), n = 512; return [true, false].map(relieve => lienzo(n, n, (c) => {
    const im = c.createImageData(n, n); for (let i = 0; i < n * n; i++) { const x = i % n, y = i / n | 0, q = fbm(x / 9, y / 9, 3.1, 3) * .5 + r() * .5, g = relieve ? 255 * (.35 + .5 * q) : 255 * (.93 + .07 * q); im.data.set([g, g, g, 255], i * 4); } c.putImageData(im, 0, 0);
    for (let i = 0; i < 900; i++) { const x = r() * n, y = r() * n, a = r() * TAU, l = 6 + r() * 22; c.strokeStyle = relieve ? `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},.16)` : `rgba(${r() > .6 ? '255,255,255' : '150,120,90'},.10)`; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + r() * 6, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  }, {repite: true, lineal: relieve})); })();
}
function huellas() {                                                  // abolladuras y huellas de dedos
  return TEX.barro ||= lienzo(512, 512, (c, n) => { const r = azar(29), A = Float32Array.from({length: n * n}, (_, i) => { const x = i % n / n, y = (i / n | 0) / n, q = (a, b) => fbm(a * 7, b * 7, 5.2, 4); return .5 + ((q(x, y) * (1 - x) + q(x - 1, y) * x) * (1 - y) + (q(x, y - 1) * (1 - x) + q(x - 1, y - 1) * x) * y - .5) * 1.1; });
    for (let k = 0; k < 34; k++) { const R = 26 + r() * 22, cx = R * 1.6 + r() * (n - R * 3.2), cy = R * 1.6 + r() * (n - R * 3.2), a = r() * TAU, ca = Math.cos(a), sa = Math.sin(a), f = .55 + r() * .75, ox = (r() - .5) * R, oy = (r() - .5) * R;
      for (let y = -R * 1.5 | 0; y < R * 1.5; y++) for (let x = -R * 1.5 | 0; x < R * 1.5; x++) { const u = (x * ca + y * sa) / R, v = (-x * sa + y * ca) / (R * 1.35), d = u * u + v * v; if (d > 1) continue; const w = (1 - d) * (1 - d), o = (cy + y | 0) * n + (cx + x | 0), l = Math.hypot(x - ox, (y - oy) * .8) + Math.sin(x * .13 + k) * 2.2; A[o] += w * (.20 * f * Math.sin(l * 1.25) - .16 * f); } }
    const im = c.createImageData(n, n); for (let i = 0; i < n * n; i++) { const g = 255 * clamp(A[i]); im.data.set([g, g, g, 255], i * 4); } c.putImageData(im, 0, 0); }, {repite: true, lineal: true});
}

// ---------------------------------------------------------------- el estilo
export function estilo(D, motor, {escala = 12} = {}) {
  const nombre = COLORES[D?.estilo] ? D.estilo : 'papel', P = COLORES[nombre], papel = nombre === 'papel', barro = nombre === 'plastilina', neon = nombre === 'neon', MAT = {}, LIN = {};
  const color = c => P[c] || c;
  const reflejos = entorno(motor.renderer, neon ? [[[0, 2, -9], [16, 3, .2], '#FF4FA8', 3], [[-9, 3, 2], [.2, 8, 10], '#27D7FF', 1.6], [[9, 4, 0], [.2, 8, 10], '#7A2BFF', 2]]
    : [[[-5, 7, 5], [7, 4, .2], '#FFF1DC', 5], [[7, 4, 4], [3, 6, .2], '#CFE6FF', 2.4], [[0, 9, -2], [10, .2, 8], '#FFFFFF', 1.6]], neon ? 0x05020c : 0x5a6270);
  // material del color pedido; brillo: cuánta luz propia tiene (ventanas, fuego)
  function mat(c, {brillo = 0, liso = false} = {}) {
    const h = color(c), k = `${h}|${brillo}|${liso}`; if (MAT[k]) return MAT[k]; const q = rgb(h), luz = brillo ? {emissive: q.clone(), emissiveIntensity: brillo} : {};
    if (papel) { const [bump, map] = granoPapel(); return MAT[k] = new THREE.MeshStandardMaterial({color: q, map, bumpMap: liso ? null : bump, bumpScale: 1.1, roughness: .96, metalness: 0, envMap: reflejos, envMapIntensity: .22, vertexColors: true, side: THREE.DoubleSide, ...luz}); }
    if (barro) return MAT[k] = new THREE.MeshPhysicalMaterial({color: q, bumpMap: huellas(), bumpScale: 5.5, roughness: .56, clearcoat: .22, clearcoatRoughness: .5, sheen: .5, sheenRoughness: .55, sheenColor: q.clone().lerp(rgb('#ffffff'), .45), envMap: reflejos, envMapIntensity: .5, ...luz});
    return MAT[k] = new THREE.MeshStandardMaterial({color: q.clone().multiplyScalar(.07).add(rgb('#0b0420').multiplyScalar(.8)), roughness: .78, metalness: .2, envMap: reflejos, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...(brillo ? {emissive: q.clone(), emissiveIntensity: brillo * .55} : {})});
  }
  const linea = (c, ancho = 4, fuerza = 1.25) => LIN[`${c}|${ancho}|${fuerza}`] ||= new LineMaterial({color: rgb(color(c)).multiplyScalar(fuerza), linewidth: ancho, toneMapped: false});
  // convierte cualquier geometría de three.js en una pieza del estilo. op: {orilla, torcido, semilla, brillo, angulo}
  function pieza(geo, c, {orilla = true, torcido = 1, semilla = 0, brillo = 0, angulo = 18, ancho = 4} = {}) {
    if (neon) angulo = Math.min(angulo, 24);
    const G = new THREE.Group(); geo.computeBoundingBox(); const tam = geo.boundingBox.getSize(V(0, 0, 0)), m = Math.max(tam.x, tam.y, tam.z);
    if (papel) {
      let g = torcer(geo, m * .006 * torcido, 3.1 / m, semilla); if (g.index) g = g.toNonIndexed(); g.deleteAttribute('normal'); g.computeVertexNormals(); uvCaja(g, escala);
      const n = g.attributes.position.count, k = new Float32Array(n * 3), r = azar(17 + semilla); for (let i = 0; i < n; i += 3) { const v = .955 + r() * .045; for (let j = 0; j < 9; j++) k[i * 3 + j] = v; } g.setAttribute('color', new THREE.BufferAttribute(k, 3));
      G.add(malla(g, mat(c, {brillo}))); if (orilla) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(g, angulo), LIN['p' + c] ||= new THREE.LineBasicMaterial({color: rgb(color(c)).lerp(rgb('#ffffff'), .55), transparent: true, opacity: .75})); G.add(l); }
    } else if (barro) {
      let g = torcer(geo, m * .012 * torcido, 4.2 / m, semilla); g = torcer(g, m * .005 * torcido, 13 / m, semilla + 5); g.computeVertexNormals(); uvCaja(g, escala); G.add(malla(g, mat(c, {brillo})));
    } else { if (!geo.attributes.normal) geo.computeVertexNormals(); G.add(malla(geo, mat(c, {brillo}))); if (orilla) G.add(new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, angulo)), linea(c, ancho, 1.25 + brillo * .3))); }
    return G;
  }
  // ---- formas (la base queda en y = 0)
  const caja = (w, h, d, c, op = {}) => pieza(base(barro ? cajaBlanda(w, h, d, op.redondo ?? Math.min(w, h, d) * .16) : new THREE.BoxGeometry(w, h, d)), c, op);
  const prisma = (r0, r1, h, lados, c, op = {}) => pieza(base(barro ? prismaBlando(r0, r1, h, lados, op.redondo ?? Math.min(r0, h) * .16) : new THREE.CylinderGeometry(Math.max(r1, .001), r0, h, Math.min(lados, neon ? 12 : 16), 1).rotateY(Math.PI / Math.min(lados, neon ? 12 : 16))), c, {angulo: lados > 12 ? 10 : 18, ...op});
  const bola = (r, c, op = {}) => pieza(base(barro ? mergeVertices((g => { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; })(new THREE.IcosahedronGeometry(r, 10)), 1e-3) : new THREE.IcosahedronGeometry(r, op.detalle ?? 1)), c, {torcido: papel ? 4 : 1, angulo: 1, ...op});
  const roca = (r, c, semilla = 0, op = {}) => { const g = new THREE.IcosahedronGeometry(r, barro ? 8 : 1); g.deleteAttribute('uv'); g.deleteAttribute('normal'); const q = torcer(mergeVertices(g, 1e-3), r * .30, 1.3 / r, semilla * 7.7 + 3); q.scale(1, .78, 1); q.translate(0, r * .42, 0); return pieza(q, c, {torcido: .6, semilla, angulo: 1, ...op}); };
  // figura plana recortada: pts [[x, y], …] y grosor. Velas, hojas, nubes, letreros
  const lamina = (pts, grosor, c, op = {}) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), g = new THREE.ExtrudeGeometry(s, barro ? {depth: grosor, bevelEnabled: true, bevelThickness: grosor * .5, bevelSize: grosor * .5, bevelSegments: 4, curveSegments: 10, steps: 1} : {depth: grosor, bevelEnabled: false, curveSegments: 10}); g.translate(0, 0, -grosor / 2); if (barro) { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return pieza(mergeVertices(g, 1e-3), c, op); } return pieza(g, c, op); };
  // isla o loma: capas recortadas (papel), montículo (plastilina) o malla de luz (neón). Devuelve grupo; la cima queda en y = alto
  function isla({r = 50, alto = 12, colores = ['arena', 'roca', 'hoja'], semilla = 1, plano = .55} = {}) {
    const G = new THREE.Group(), q = azar(90 + semilla), fase = [q() * 6, q() * 6, q() * 6], borde = (a, R) => R * (1 + .10 * Math.sin(a * 3 + fase[0]) + .06 * Math.sin(a * 5 + fase[1]) + .03 * Math.sin(a * 11 + fase[2]));
    if (papel) { const n = 5; for (let i = 0; i < n; i++) { const u = i / (n - 1), R = lerp(r, r * plano, Math.pow(u, .85)), pts = Array.from({length: 46}, (_, j) => { const a = j / 46 * TAU; return [Math.cos(a) * borde(a + i * .09, R), Math.sin(a) * borde(a + i * .09, R)]; }), h = alto / n, o = pieza(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p))), {depth: h * 1.02, bevelEnabled: false}).rotateX(-Math.PI / 2).translate(0, h * i, 0), colores[Math.min(colores.length - 1, Math.floor(u * (colores.length - .01)))], {torcido: .25, semilla: i, angulo: 40}); G.add(o); } return G; }
    const R0 = 28, A = barro ? 90 : 18, B = barro ? 26 : 6, P3 = [0, alto, 0], I = []; for (let i = 1; i <= B; i++) for (let j = 0; j < A; j++) { const u = i / B, a = j / A * TAU, R = borde(a, r) * u * 1.04, k = u < plano ? 0 : (u - plano) / (1 - plano), y = alto * (1 - k * k * 1.18) - (u > .999 ? 3 : 0); P3.push(Math.cos(a) * R, y + (neon && u > plano && u < .99 ? (q() - .5) * alto * .5 : 0), Math.sin(a) * R); }
    for (let j = 0; j < A; j++) I.push(0, 1 + (j + 1) % A, 1 + j); for (let i = 0; i < B - 1; i++) for (let j = 0; j < A; j++) { const a = 1 + i * A + j, b = 1 + i * A + (j + 1) % A; I.push(a, b, a + A, b, b + A, a + A); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setIndex(I); g.computeVertexNormals();
    if (neon) { G.add(pieza(g, colores[1] || 'roca', {angulo: 4, ancho: 3})); return G; }
    G.add(pieza(g, colores[0], {torcido: .8, semilla})); for (let i = 0; i < 16; i++) { const a = q() * TAU, d = borde(a, r) * lerp(plano + .04, .88, q()), o = roca(2 + q() * r * .07, colores[1 + i % Math.max(1, colores.length - 1)] || colores[0], i); o.position.set(Math.cos(a) * d, Math.max(0, alto * (1 - (d / r - plano) / (1 - plano)) - 2), Math.sin(a) * d); G.add(o); } return G;
  }
  // mar hasta el horizonte. poner(t) lo mueve; alto(x, z, t) dice dónde flota un barco
  function mar({ancho = 900, cerca = barro ? 300 : 250, lejos = -420, ola = 6} = {}) {
    if (HORIZONTAL && !neon) { ancho *= 2.4; lejos -= 420; }                  // a lo ancho se verían las orillas del mar
    const G = new THREE.Group(), alto = (x, z, t) => ola * (.16 * Math.sin(x * .05 + t * 1.3) + .13 * Math.sin(z * .07 + t * 1.05)) + ola * .2;
    if (papel) {
      const n = HORIZONTAL ? 52 : 36, filas = []; const r = azar(5); for (let i = 0; i < n; i++) { const u = i / (n - 1), z = lerp(lejos, cerca, Math.pow(u, .78)), L = lerp(16, 30, r()) * (ola / 6), f = r() * 9, A = ola * lerp(.5, .8, r()), tira = (sube, c, dz) => { const pts = [[-ancho / 2, -ola * 2.2]], paso = L / 8; for (let x = -ancho / 2; x <= ancho / 2; x += paso) pts.push([x, sube + A * (1 - Math.abs(Math.sin((x + f * 7) / L * Math.PI))) ** 1.25 - A * .35]); pts.push([ancho / 2, -ola * 2.2]); const o = pieza(new THREE.ShapeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(...p)))), c, {orilla: false, torcido: 0}); o.position.z = dz; return o; }, F = new THREE.Group();
        const c = '#' + rgb(P.mar2).lerp(rgb(P.mar), clamp(1.15 - u * 1.1 + (i % 2) * .16)).getHexString(); F.add(tira(0, c, 0), tira(ola * .15, 'espuma', -.9)); F.position.z = z; filas.push({F, f, v: .5 + r() * .4}); G.add(F); }
      const sobra = HORIZONTAL ? 0 : 100, fondo = malla(new THREE.PlaneGeometry(HORIZONTAL ? ancho : ancho * 1.4, cerca - lejos + 100 + sobra).rotateX(-Math.PI / 2).translate(0, -ola * .9, (cerca + lejos + 100 - sobra) / 2), new THREE.MeshStandardMaterial({color: P.mar2, roughness: 1})); G.add(fondo);
      return {grupo: G, alto, poner(t) { filas.forEach(({F, f, v}) => { F.position.x = Math.sin(t * v + f) * ola * .7; F.position.y = Math.sin(t * v * 1.4 + f * 1.7) * ola * .09; }); }};
    }
    if (barro) {
      const nx = 260, nz = 220, g = new THREE.PlaneGeometry(ancho, cerca - lejos, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, (cerca + lejos) / 2), p = g.attributes.position, uv = g.attributes.uv; if (HORIZONTAL) for (let i = 0; i < p.count; i++) { const q = p.getX(i) / ancho * 2, z = (cerca - p.getZ(i)) / (cerca - lejos); p.setXY(i, ancho / 2 * (q * .42 + q * q * q * .58), p.getY(i)); p.setZ(i, cerca - (cerca - lejos) * (z * .62 + z * z * z * .38)); }      // más fino cerca del centro
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 150, p.getZ(i) / 150);
      const a = rgb(P.mar), b = rgb(P.mar2), e = rgb(P.espuma), vetas = TEX.vetas ||= lienzo(512, 512, (c, n) => { const im = c.createImageData(n, n), k = new THREE.Color(); for (let i = 0; i < n * n; i++) { const x = i % n / n, y = (i / n | 0) / n, sx = Math.sin(x * TAU), cx = Math.cos(x * TAU), sy = Math.sin(y * TAU), cy = Math.cos(y * TAU), w = fbm(sx * 1.2 + 3, cx * 1.2 + sy, cy * 1.2, 3), q = .5 + .5 * Math.sin((fbm(sx * 1.5 + w * 3, cx * 1.5 + sy * 1.1, cy * 1.1 + 4, 3) * 5 + w * 4) * TAU * .9); k.copy(b).lerp(a, q); if (q > .93) k.lerp(e, (q - .93) * 7); k.convertLinearToSRGB(); im.data.set([k.r * 255, k.g * 255, k.b * 255, 255], i * 4); } c.putImageData(im, 0, 0); }, {repite: true});
      const bm = huellas().clone(); bm.repeat.set(150 / escala / 1.6, 150 / escala / 1.6); bm.needsUpdate = true; const M = new THREE.MeshPhysicalMaterial({map: vetas, bumpMap: bm, bumpScale: 5, roughness: .42, clearcoat: .45, clearcoatRoughness: .4, envMap: reflejos, envMapIntensity: .6}); G.add(malla(g, M)); let previo = null;
      const y = (x, z, t) => { const q = Math.sin(x * .062 + z * .03 + t * 1.1) * .5 + Math.sin(z * .095 - x * .02 + t * .9) * .5 + (ruido(x * .05 + 9, z * .05, t * .5) - .5) * 1.5; return ola * .34 * Math.sign(q) * Math.pow(Math.abs(q), .75); };
      return {grupo: G, alto: (x, z, t) => y(x, z, t) + ola * .1, poner(t) { if (t === previo) return; previo = t; for (let i = 0; i < p.count; i++) p.setY(i, y(p.getX(i), p.getZ(i), t)); p.needsUpdate = true; g.computeVertexNormals(); }};
    }
    const u = {t: {value: 0}, a: {value: rgb(P.mar)}, b: {value: rgb('#FF3FA4')}, f: {value: rgb('#0A0322')}, hz: {value: rgb(CIELOS.neon.dia[0])}, ola: {value: ola}, sol: {value: 1}}, M = new THREE.ShaderMaterial({uniforms: u, vertexShader: 'varying vec3 w; uniform float t, ola; void main(){ vec3 p = position; p.y += ola*(.16*sin(p.x*.05+t*1.3)+.13*sin(p.z*.07+t*1.05)); w = p; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: `varying vec3 w; uniform float t, sol; uniform vec3 a, b, f, hz; ${RUIDO} void main(){ vec2 q = vec2(w.x, w.z - t*9.)/12., g = abs(fract(q - .5) - .5)/max(fwidth(q), vec2(1e-4)); float d = length(w - cameraPosition), l = 1. - min(min(g.x, g.y)/1.9, 1.), n = 1. - min(min(g.x, g.y)/9., 1.);
        float lejos = smoothstep(120., 620., d); vec3 c = mix(a, b, smoothstep(130., 430., d)); float r = exp(-pow(w.x/(26. + max(-w.z, 0.)*.12), 2.))*step(.36, n2(vec2(w.x*.05, w.z*.16 + t*1.4)))*(1. - smoothstep(-260., 60., w.z))*(1. - smoothstep(.12, .38, normalize(cameraPosition - w).y))*sol;
        vec3 k = f + c*(l*l*1.15 + n*n*.10)*(1. - lejos*.75) + vec3(1.,.26,.36)*r*.6; gl_FragColor = vec4(mix(k, hz*.75, smoothstep(330., 760., d)*.8), 1.); }`});
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho * 2.6, cerca - lejos + 800, 160, 160).rotateX(-Math.PI / 2).translate(0, 0, (cerca + lejos) / 2), M); m.frustumCulled = false; G.add(m); return {grupo: G, alto: (x, z, t) => ola * (.16 * Math.sin(x * .05 + t * 1.3) + .13 * Math.sin(z * .07 + t * 1.05)), poner(t) { u.t.value = t; }, u};
  }
  // tierra firme hasta el horizonte (y = 0), con lomas al fondo. Devuelve un grupo
  function suelo({c = 'hoja', lomas = 5, ancho = 900, lejos = -420, alto = 26, semilla = 4} = {}) {
    const G = new THREE.Group(), r = azar(semilla), tono = (k, q) => '#' + rgb(color(k)).lerp(rgb(CIELOS[nombre].dia[1]), q).getHexString();
    if (neon) { const m = mar({ola: 0, ancho, lejos}); m.u.sol.value = 0; G.add(m.grupo); } else { const g = new THREE.PlaneGeometry(ancho * 1.3, 900 - lejos, barro ? 200 : 60, barro ? 200 : 60).rotateX(-Math.PI / 2).translate(0, 0, (900 + lejos) / 2 - 300), p = g.attributes.position, o = escala / 8; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = clamp((Math.hypot(x, z) - escala * 2) / (escala * 6)); p.setY(i, (fbm(x / escala / 3, z / escala / 3, 2.2, 3) - .5) * o * (barro ? 5 : 2.4) * d); } G.add(pieza(g, c, {orilla: false, torcido: 0})); }
    for (let i = 0; i < lomas; i++) { const u = (i + 1) / lomas, z = lerp(-120, lejos + 30, u), L = ancho * 1.2, f = r() * 9, h = alto * lerp(.6, 1.5, u), pts = [[-L / 2, -4]], n = neon ? 26 : 60; for (let j = 0; j <= n; j++) { const x = (j / n - .5) * L; pts.push([x, h * (.45 + .55 * Math.sin(x / (70 + 26 * i) + f) * Math.sin(x / (43 + 11 * i) + f * 2) + (neon ? (r() - .5) * .5 : 0)) + 2]); } pts.push([L / 2, -4]); const o = lamina(pts, barro ? 10 : 2, neon ? (i % 2 ? 'roca' : 'mar2') : tono(i % 2 ? 'hoja' : c, .12 + u * .42), {torcido: barro ? .3 : 0, orilla: !barro, ancho: 2.6, angulo: 40}); o.position.z = z; G.add(o); }
    return G;
  }
  // cielo y nubes. hora: 'dia' o 'noche'
  function cielo({hora = 'dia', nubes = 7, radio = 260, altura = [105, 190], semilla = 3} = {}) {
    const G = new THREE.Group(), K = CIELOS[nombre][hora].map(rgb), u = {k: {value: neon ? K : K.map(c => c.multiplyScalar(hora === 'dia' ? 1.32 : 1.1))}, noche: {value: hora === 'noche' ? 1 : 0}, t: {value: 0}}, com = `varying vec3 d; uniform vec3 k[5]; uniform float noche, t; ${RUIDO} float est(vec2 p, float q){ vec2 i = floor(p), f = fract(p) - .5; float h = h1(i); vec2 o = (vec2(h1(i + 3.1), h1(i + 7.7)) - .5)*.6; return step(q, h)*(1. - smoothstep(.07, .13, length(f - o))); }`;
    const F = papel ? `${com} void main(){ vec3 v = normalize(d); float y = asin(clamp(v.y,-1.,1.))/1.5708, a = atan(v.x, -v.z); vec3 c = k[4]; for (int i = 3; i >= 0; i--) { float e = .015 + float(i)*.085 + .016*sin(a*(9. + float(i)*3.) + float(i)*2.1) + .010*sin(a*23. + float(i)*5.), q = y - e; c *= 1. - .20*exp(-max(q, 0.)*85.); c = mix(c, k[i], 1. - smoothstep(-.0008, .0008, q)); }
        c += (n2(vec2(a, y)*420.) - .5)*.035*c; c = mix(c, vec3(1.,.93,.70)*1.5, est(vec2(a*16., y*26.), .86)*noche*smoothstep(.12,.2,y)); gl_FragColor = vec4(c, 1.); }`
      : barro ? `${com} void main(){ vec3 v = normalize(d); float y = clamp(v.y, 0., 1.), a = atan(v.x, -v.z), w = (f2(vec2(a*7., y*20.)) - .5)*.10, q = clamp((y + w)*5.2, 0., 3.999); int i = int(q); vec3 c = mix(k[i], k[i + 1], smoothstep(.12, .88, fract(q))); float z = f2(vec2(a*26. + y*8., y*46.)), z2 = f2(vec2(a*26. + y*8., y*46. + .35)); c *= 1. + (z - z2)*.42; c = mix(c, vec3(1.,.90,.55)*1.5, est(vec2(a*12., y*20.), .86)*noche*smoothstep(.1,.18,y)); gl_FragColor = vec4(c, 1.); }`
      : `${com} void main(){ vec3 v = normalize(d); float y = max(v.y, 0.), a = atan(v.x, -v.z), q = clamp(pow(y, .62)*4.6, 0., 3.999); int i = int(q); vec3 c = mix(k[i], k[i + 1], fract(q)); vec2 s = vec2(a, asin(clamp(v.y,-1.,1.)) - .15)/.185; float r = length(s), raya = smoothstep(.0, .04, fract(s.y*5.5) - clamp((.42 - s.y)*.42, 0., .62)); float sol = (1. - smoothstep(.985, 1., r))*mix(1., raya, step(s.y, .42))*(1. - noche);
        c = mix(c, mix(vec3(.85,.03,.30), vec3(.95,.30,.015), clamp(s.y*.5 + .5, 0., 1.)), sol); c += vec3(1.,.16,.5)*exp(-max(r - 1., 0.)*3.6)*.16*(1. - noche); c += vec3(.8,.85,1.)*est(vec2(a*70., y*105.), .95)*smoothstep(.10,.35,y)*1.1*(1. - sol); gl_FragColor = vec4(c, 1.); }`;
    G.add(domo(F, u)); const r = azar(semilla), moviles = [];
    if (!neon) for (let i = 0; i < nubes; i++) { const a = lerp(-.95, .95, (i + .5) / nubes) + (r() - .5) * .16, R = radio * (.85 + r() * .4), s = 11 + r() * 9, N = new THREE.Group(), c = hora === 'noche' ? (papel ? '#7C88B4' : '#8F84C4') : 'nube';
      if (papel) { for (const [k, z, q] of [[1.12, -1.6, '#' + rgb(color(c)).lerp(rgb(CIELOS.papel[hora][3]), .34).getHexString()], [1, 0, c]]) { const pts = [], L = 1.75 * s * k; [[-1, .34], [-.5, .62], [.08, .86], [.6, .6], [1, .32]].forEach(([cx, rr], j) => { for (let m = 0; m <= 9; m++) { const b = Math.PI * (1 - m / 9), X = cx * L * .72 + Math.cos(b) * rr * s * k * .82, Y = Math.sin(b) * rr * s * k * 1.02; if (!pts.length || X > pts.at(-1)[0] - s * .16) pts.push([X, Math.max(0, Y)]); } }); pts.push([pts.at(-1)[0], -s * .10], [pts[0][0], -s * .10]); const o = lamina(pts, .9, q, {torcido: .1, orilla: false, brillo: hora === 'noche' ? 0 : .22}); o.position.z = z; N.add(o); } const h = malla(new THREE.CylinderGeometry(.11, .11, 260, 5).translate(0, 130 + s * .5, 0), mat('vela')); h.castShadow = false; N.add(h); }
      else for (let j = 0; j < 6; j++) { const b = bola(s * (.34 + .34 * r()), c, {semilla: j, brillo: hora === 'noche' ? 0 : .12}); b.position.set((j - 2.5) * s * .42, (r() - .3) * s * .22 - s * .2, (r() - .5) * s * .4); N.add(b); }
      N.position.set(Math.sin(a) * R, lerp(...altura, r()), -Math.cos(a) * R); N.rotation.y = -a * .6; N.traverse(o => { o.castShadow = false; }); moviles.push({N, x: N.position.x, f: r() * 6}); G.add(N); }
    return {grupo: G, u, poner(t) { u.t.value = t; moviles.forEach(({N, x, f}) => { N.position.x = x + t * 1.6; N.rotation.z = papel ? Math.sin(t * 1.1 + f) * .025 : 0; }); }};
  }
  // fuego. poner(t, fuerza 0-1): las llamas cambian de forma y alumbran lo de alrededor (alcance: qué tanta luz da)
  function fuego(r = 5, alcance = 1) {
    const G = new THREE.Group(), L = [], q = azar(12), luz = new THREE.PointLight(neon ? '#FF9A3C' : '#FFA043', 0, 0, 2); luz.position.y = r * 1.2; G.add(luz);
    [['#E8432E', 1, 2.5, 7], ['#FF8A1F', .74, 2.0, 6], ['#FFD84A', .46, 1.4, 4]].forEach(([c, k, h, n], j) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + j, d = r * .42 * k * (i ? 1 : 0), o = papel ? lamina([[0, 0], [-.5, .25], [-.42, .62], [-.16, .8], [-.2, 1.1], [.04, 1.6], [.2, 1.02], [.46, .66], [.5, .24]].map(([x, y]) => [x * r * k * .9, y * r * h * .62]), r * .06, c, {brillo: 1.5 + j * .7, orilla: false}) : barro ? pieza(new THREE.LatheGeometry([[0, 0], [.34, .08], [.48, .36], [.36, .74], [.16, 1.12], [.05, 1.44], [0, 1.6]].map(([x, y]) => new THREE.Vector2(x * r * k * .9, y * r * h * .6)), 22), c, {brillo: 1.1 + j * .6, semilla: i}) : pieza(new THREE.ConeGeometry(r * .36 * k, r * h, 5, 1, true).translate(0, r * h / 2, 0), c, {brillo: 1.6 + j * .5, ancho: 3});
        o.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); o.rotation.y = a; o.traverse(m => { m.castShadow = false; }); L.push({o, f: q() * 9}); G.add(o); } });
    return {grupo: G, luz, poner(t, f = 1) { const s = Math.round(t * 12); L.forEach(({o, f: w}, i) => { const k = neon ? Math.sin(t * 9 + w) * .5 + Math.sin(t * 15.7 + w * 3) * .5 : azar(s * 31 + i * 7)() * 2 - 1; o.scale.set(Math.max(.001, f * (1 + k * .12)), Math.max(.001, f * (1 + k * .26)), Math.max(.001, f * (1 + k * .12))); o.rotation.z = k * .12; }); luz.intensity = f * r * r * (neon ? 80 : 300) * alcance * (1 + (neon ? Math.sin(t * 11) * .08 : (azar(s)() - .5) * .22)); G.visible = f > .01; }};
  }
  const gira = V(0, 0, 0);
  // segundo con el que se mueven los objetos: 12 poses por segundo en papel y plastilina; seguido en neón
  const paso = t => { if (neon) return t; const s = Math.floor(t * 12 + 1e-4); if (barro) { const r = azar(s >> 1); huellas().offset.set(r(), r()); } return s / 12; };
  // movimiento de mano entre pose y pose: súmalo a la rotación de una pieza
  const pulso = (t, i = 0, f = .006) => { if (neon) return 0; return (azar(Math.round(t * 12) * 13 + i * 101)() - .5) * 2 * f; };
  // escena con la luz y el acabado del estilo. centro y caja: qué zona recibe sombra
  function escena(scene, {hora = 'dia', centro = V(0, 0, 0), caja = 60, sol = V(-.52, .62, .58), niebla = 0} = {}) {
    const n = hora === 'noche', esc = escenaBase(scene), dir = sol.clone().normalize(), C = {papel: {k: n ? ['#9FB4FF', 1.0] : ['#FFEBCF', 3.3], c: n ? ['#5E6FB5', .75] : ['#CFE4F5', 1.25], a: .16}, plastilina: {k: n ? ['#A9A4FF', 1.1] : ['#FFE9CC', 2.9], c: n ? ['#6C5FB8', .8] : ['#D6E6FF', 1.15], a: .13}, neon: {k: ['#FF4FB0', n ? .9 : 1.6], c: ['#3C6BFF', .9], a: .08}}[nombre];
    const lz = luzConSombra(scene, C.k[0], C.k[1], caja, 2048), ci = luzConSombra(scene, C.c[0], C.c[1], caja, 1024), cc = rgb(C.c[0]);
    if (neon) { const l = new THREE.DirectionalLight('#FF5F8A', 1.1); l.position.copy(centro).add(V(0, caja * .5, -caja * 3)); l.target.position.copy(centro); scene.add(l, l.target); }
    if (niebla) scene.fog = new THREE.FogExp2(rgb(CIELOS[nombre][hora][1]), niebla);
    Object.assign(esc, neon ? {exposicion: 1, saturacion: 1.12, vineta: .42, obturador: .5, bloom: {fuerza: .42, radio: .72, umbral: .62}} : papel ? {exposicion: n ? 1.15 : 1.14, saturacion: 1.2, vineta: .22, obturador: 0, subtiempos: 1, bloom: {fuerza: n ? .20 : .05, radio: .6, umbral: 1.5}} : {exposicion: n ? 1.15 : 1.14, saturacion: 1.24, vineta: .24, obturador: 0, subtiempos: 1, bloom: {fuerza: n ? .19 : .06, radio: .6, umbral: 1.5}});
    esc.luces = (i, {mover, cielo: hemi, sol: p}) => { mover(lz, dir, C.a, p, centro, caja * 4); hemi(ci, i, (d, c) => c.copy(cc), centro, caja * 4); }; return Object.assign(esc, {lz, ci});
  }
  return {nombre, papel, barro, neon, P, color, blanda: (w, h, d, r) => base(cajaBlanda(w, h, d, r)), mat, linea, pieza, caja, prisma, bola, roca, lamina, isla, mar, suelo, cielo, fuego, paso, pulso, escena, reflejos};
}
