// FARO DE ALEJANDRÍA: la misma escena en papel, plastilina o neón. Sirve de base para cualquier historia con estilo.
// Planos: faro (se ve completo), alto (la cámara sube), barcos (la isla vacía), cuerpos (se arma; marcas c1, c2, c3), noche (se enciende; marca fuego),
// isla (desde arriba), sismo (se cae; marcas tiembla, cae), bloque (lo sacan del mar; marca sube) y final. Unidades: metros. Medidas: 4 de base + 57 cuadrado + 28 de ocho lados + 11 redondo + remate = unos 105 m.
// Verla: node skubashorts.mjs probar faro faro alto barcos cuerpos noche isla sismo bloque final --estilo papel
import {marca, THREE, V, lerp, clamp, ease, tramo, azar} from 'escenario';
import {estilo} from 'piezas/estilos';

const SUELO = 9, CUERPOS = [{y: 13, h: 57}, {y: 70, h: 28}, {y: 98, h: 11}], ALTO = 118, centro = V(0, 52, 0);

// ---------------------------------------------------------------- piezas de esta historia
function armarFaro(E, noche) {                                               // tres cuerpos sueltos, para poder moverlos
  const base = new THREE.Group(), A = new THREE.Group(), B = new THREE.Group(), C = new THREE.Group(), pon = (g, o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
  pon(base, E.caja(46, 4, 46, 'piedra2'), 0, SUELO, 0); pon(base, E.caja(9, 2, 8, 'piedra2'), 0, SUELO, 25);
  let i = 0; const ventana = (g, r, y, a, w = 2.2, h = 4) => pon(g, E.caja(w, h, .9, noche && (i = i * 7 + 3) % 5 < 3 ? 'oro' : 'hueco', {brillo: noche ? (i % 5 < 3 ? 1.6 : 0) : E.neon ? .12 : 0, torcido: .3, redondo: .4, ancho: 2.6}), Math.sin(a) * r, y, Math.cos(a) * r, a);
  pon(A, E.pieza((g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = lerp(1, .84, clamp(p.getY(i) / 55)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return g; })(E.barro ? E.blanda(30, 55, 30, 2.2) : new THREE.BoxGeometry(30, 55, 30, 1, E.neon ? 1 : 5, 1).translate(0, 27.5, 0)), 'piedra', {angulo: 12}), 0, 0, 0);
  pon(A, E.caja(29, 2.4, 29, 'piedra2'), 0, 54.6, 0);
  const r = azar(44); for (let j = 0; j < 44; j++) { const a = (j % 4) * Math.PI / 2, y = 3 + r() * 48, R = 15 * lerp(1, .84, (y + 1) / 55) - .1, x = (r() * 2 - 1) * (R - 3), o = E.caja(3 + r() * 1.6, 1.5, .8, r() > .4 ? 'piedra2' : 'piedra', {torcido: .4, semilla: j, redondo: .4, ancho: 2}); if ([-6, 0, 6].some(v => Math.abs(x - v) < 3.4) && (y - 4) % 9.6 < 5.6) continue; o.position.set(Math.sin(a) * R + Math.cos(a) * x, y, Math.cos(a) * R - Math.sin(a) * x); o.rotation.y = a; A.add(o); }   // piedras salidas
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (let f = 0; f < 5; f++) for (const x of [-6, 0, 6]) { if (f === 0 && x === 0) continue; const y = 5 + f * 9.6, R = 15 * lerp(1, .84, (y + 2) / 55) + .12, v = ventana(A, 0, y, a); v.position.set(Math.sin(a) * R + Math.cos(a) * x, y, Math.cos(a) * R - Math.sin(a) * x); } }
  pon(A, E.caja(5, 9, 1.2, noche ? 'oro' : 'hueco', {brillo: noche ? 1.2 : E.neon ? .25 : 0, redondo: 1.2}), 0, 0, 15.1);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pon(A, E.prisma(1.5, .3, 5.5, 6, 'oro'), x * 13, 57, z * 13);
  pon(B, E.prisma(9.4, 8.3, 26.4, 8, 'piedra'), 0, 0, 0); pon(B, E.prisma(9.6, 9.6, 1.8, 8, 'piedra2'), 0, 26.2, 0); for (let i = 0; i < 8; i++) for (const y of [6, 16]) ventana(B, 8.7 - y * .03, y, i * Math.PI / 4, 1.8, 4);
  pon(C, E.prisma(5.6, 5.6, 1.2, 24, 'piedra2'), 0, 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + .39; pon(C, E.prisma(.75, .65, 8.6, 10, 'piedra', {angulo: 60}), Math.sin(a) * 4.5, 1.2, Math.cos(a) * 4.5); }
  pon(C, E.prisma(6, 5.6, 1.2, 24, 'piedra2'), 0, 9.8, 0); pon(C, E.prisma(5.6, .5, 5.2, 24, 'techo'), 0, 11, 0); pon(C, E.bola(1.1, 'oro'), 0, 16, 0);
  return {base, A, B, C};
}
function armarBarco(E) {
  const G = new THREE.Group(), L = 9, casco = E.lamina([[-L, 3.4], [-L * .78, 0], [L * .66, 0], [L * 1.12, 4.4], [L * .7, 3.2]], 5.4, 'madera', {torcido: .5}); G.add(casco);
  const palo = E.prisma(.34, .26, 15, 8, 'madera', {angulo: 60}); palo.position.set(0, 2.6, 0); G.add(palo); const vela = E.lamina([[-5.2, 6], [-4.5, 10.5], [-4.8, 15.4], [4.8, 15.4], [5.4, 10.5], [4.7, 6]], .5, 'vela', {torcido: 1}); vela.position.z = .9; G.add(vela);
  const franja = E.lamina([[-4.6, 10.2], [-4.6, 12.2], [5.2, 12.2], [5.4, 10.2]], .35, 'techo', {torcido: .6}); franja.position.z = 1.35; G.add(franja); return G;
}

function armarGrua(E) {                                               // barcaza con grúa y el bloque que cuelga
  const G = new THREE.Group(), pon = (o, x, y, z, rz = 0) => { o.position.set(x, y, z); o.rotation.z = rz; G.add(o); return o; }; pon(E.caja(30, 4, 14, 'madera'), -17, -1, 0); pon(E.caja(8, 7, 8, 'vela'), -26, 3, 0); pon(E.caja(9, 1.2, 9, 'techo'), -26, 10, 0);
  pon(E.prisma(1.1, .8, 26, 8, 'techo', {angulo: 60}), -10, 3, 0); pon(E.prisma(.8, .6, 25, 8, 'techo', {angulo: 60}), -12, 24, 0, -1.32); const cuerda = E.prisma(.22, .22, 1, 6, 'hueco', {orilla: false, torcido: 0}); G.add(cuerda);
  const bloque = new THREE.Group(), piedra = E.caja(13, 8, 8, 'piedra', {torcido: 1.6}), faja = [-3.2, 3.2].map(x => { const f = E.caja(.9, 8.5, 8.5, 'hueco', {orilla: false, torcido: .2}); f.position.set(x, -.2, 0); return f; }); bloque.add(piedra, ...faja); G.add(bloque); return {G, cuerda, bloque};
}

// ---------------------------------------------------------------- el mundo: uno por hora del día
const MUNDOS = {};
function mundo(motor, D, hora) {
  if (MUNDOS[hora]) return MUNDOS[hora];
  const E = estilo(D, motor, {escala: 15}), scene = new THREE.Scene(), faro = armarFaro(E, hora === 'noche'), torre = new THREE.Group(), isla = E.isla({r: 62, alto: SUELO, colores: E.barro ? ['arena', 'roca', 'hoja'] : ['roca', 'arena', 'hoja'], plano: .6}), mar = E.mar(), cielo = E.cielo({hora}), fuego = E.fuego(3.6, hora === 'noche' ? 11 : 3), b1 = armarBarco(E), b2 = armarBarco(E), grua = armarGrua(E);
  torre.add(faro.A, faro.B, faro.C); faro.C.add(fuego.grupo); fuego.grupo.position.y = 1.4; scene.add(isla, faro.base, torre, mar.grupo, cielo.grupo, b1, b2, grua.G);
  const r = azar(8); for (let i = 0; i < 12; i++) { const a = .6 + i / 12 * 5.1, d = 36 + r() * 8, h = 6 + r() * 5, o = new THREE.Group(), copa = E.papel || E.neon ? E.prisma(h * .34, .05, h, 7, 'hoja') : E.bola(h * .36, 'hoja'), tr = E.prisma(.55, .45, 2.6, 8, 'madera', {angulo: 60}); copa.position.y = 2.2; o.add(tr, copa); o.position.set(Math.sin(a) * d, SUELO - .3, Math.cos(a) * d); scene.add(o); }
  // trozos para cuando se cae: cada uno sabe a qué cuerpo pertenece y cómo vuela
  const trozos = new THREE.Group(), T = []; [[CUERPOS[1], 8.4, 5, 16], [CUERPOS[2], 4.8, 2, 8], [{y: 46, h: 24}, 12.5, 3, 18]].forEach(([c, R, filas, n], k) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, s = 2.4 + r() * (k === 1 ? 1.6 : 3.4), o = E.caja(s * 1.3, s, s * 1.1, i % 4 ? 'piedra' : 'piedra2', {semilla: i}); T.push({o, p: V(Math.cos(a) * R * r(), c.y + r() * c.h, Math.sin(a) * R * r()), v: V(Math.cos(a) * (6 + r() * 13), 2 + r() * 9, Math.abs(Math.sin(a)) * (6 + r() * 13)), g: V(r() - .5, r() - .5, r() - .5).multiplyScalar(5), espera: (k === 1 ? 0 : k === 0 ? .25 : .7) + r() * .35}); trozos.add(o); } }); scene.add(trozos); trozos.visible = false;
  const esc = {}; return MUNDOS[hora] = {E, scene, faro, torre, grua, mar, cielo, fuego, b1, b2, trozos, T, luz: E.escena(scene, {hora, centro, caja: 118})};
}

// ---------------------------------------------------------------- planos
export default function escena(motor, b, D) {
  const q = b.plano, hora = q === 'noche' ? 'noche' : 'dia', w = mundo(motor, D, hora), {E, faro, torre, grua, mar, cielo, fuego, b1, b2} = w, dur = b.dur, esc = {...w.luz, anclas: {punta: () => V(0, 112, 0), cuadrado: () => V(15, 42, 12), ocho: () => V(9, 84, 4), redondo: () => V(5, 104, 2), isla: () => V(38, 9, 30), bloque: () => grua.bloque.getWorldPosition(V(0, 0, 0)).add(V(7, 5, 4))}};
  const c = [marca(b, 'c1', .5), marca(b, 'c2', 1.5), marca(b, 'c3', 2.5)], tf = marca(b, 'fuego', .9), ts = marca(b, 'tiembla', .3), tc = marca(b, 'cae', dur * .45), tb = marca(b, 'sube', .2);
  const barco = (o, x, z, ry, t, i) => { o.position.set(x, mar.alto(x, z, t) - .6, z); o.rotation.set(E.pulso(t, i) + Math.sin(t * 1.2 + i) * .03, ry, Math.sin(t * 1.5 + i * 2) * .06); };
  esc.actualizar = t => {
    const u = ease.inOut(tramo(t, 0, dur)), s = tramo(t, 0, dur), tt = E.paso(t); mar.poner(tt); cielo.poner(tt);
    torre.position.set(0, 0, 0); torre.rotation.set(0, 0, 0); w.trozos.visible = false; torre.visible = !['bloque', 'barcos'].includes(q); grua.G.visible = q === 'bloque';
    [faro.A, faro.B, faro.C].forEach((g, i) => { g.visible = true; g.position.set(0, CUERPOS[i].y, 0); g.rotation.set(0, 0, 0); g.scale.setScalar(1); if (q === 'cuerpos') { const e = tramo(tt, c[i] - .30, c[i] + .02), r = tramo(tt, c[i] + .02, c[i] + .42); g.visible = e > 0; g.position.y += (1 - e * e) * 70; const a = Math.sin(r * Math.PI) * .10 * (1 - r); g.scale.set(1 + a, 1 - a * 1.5, 1 + a); g.rotation.y = (1 - e) * .5; } });
    fuego.poner(tt, q === 'noche' ? ease.out(tramo(tt, tf, tf + .5)) : q === 'cuerpos' ? ease.out(tramo(tt, c[2] + .35, c[2] + .7)) * .8 : q === 'sismo' ? 0 : .8);
    if (q === 'sismo') {
      const f = ease.out(tramo(t, ts, ts + .4)), k = tt - tc, m = f * (k < 0 ? .5 + tramo(t, ts, tc) : Math.exp(-k * 1.1)); torre.rotation.z = Math.sin(tt * 21) * .011 * m + (k > 0 ? 0 : 0); torre.rotation.x = Math.sin(tt * 17 + 1) * .008 * m; torre.position.x = Math.sin(tt * 31) * .5 * m;
      if (k > 0) { const a = Math.min(1.6, k * k * .85); faro.C.position.x += k * 13; faro.C.position.y -= k * k * 24; faro.C.rotation.z = -k * 1.3; faro.B.rotation.z = -a; faro.B.position.x += k * 5; faro.B.position.y -= k * k * 13; if (faro.C.position.y < SUELO) faro.C.visible = false; if (faro.B.position.y < SUELO + 8) faro.B.visible = false;
        w.trozos.visible = true; w.T.forEach(({o, p, v, g, espera}) => { const h = Math.max(0, k - espera), suelo = Math.hypot(p.x + v.x * h, p.z + v.z * h) < 58 ? SUELO : 1; o.visible = k > espera; let y = p.y + v.y * h - 14 * h * h, fr = h; if (y < suelo) { fr = (v.y + Math.sqrt(v.y * v.y + 56 * (p.y - suelo))) / 28; y = suelo - .4; } o.position.set(p.x + v.x * fr, y, p.z + v.z * fr); o.rotation.set(g.x * fr, g.y * fr, g.z * fr); }); }
      esc.camara = {pos: V(lerp(70, 96, u) + Math.sin(t * 37) * .7 * m, 34 + Math.sin(t * 29) * .8 * m, lerp(312, 284, u)), mira: V(4, 52, 0), fov: 42, cy: 1270, lente: .6};
    } else if (q === 'cuerpos') esc.camara = {pos: V(lerp(-120, -70, u), lerp(46, 62, u), lerp(268, 284, u)), mira: V(0, 55, 0), fov: 42, cy: 1150, lente: .6, horizontal: {acerca: 1.15, cy: 500}};
    else if (q === 'noche') esc.camara = {pos: V(lerp(46, 14, u), lerp(16, 24, u), lerp(318, 288, u)), mira: V(0, 54, 0), fov: 42, cy: 1280, lente: .6};
    else if (q === 'alto') { const v = ease.inOut(tramo(t, 0, dur * .9)); esc.camara = {pos: V(lerp(34, 58, v), lerp(15, 96, v), lerp(96, 122, v)), mira: V(0, lerp(26, 96, v), 0), fov: 50, cy: lerp(960, 1180, v), lente: .5}; }
    else if (q === 'barcos') esc.camara = {pos: V(lerp(-34, -14, u), lerp(13, 22, u), lerp(250, 205, u)), mira: V(0, lerp(16, 12, u), 0), fov: 42, cy: lerp(1180, 1130, u), lente: .12, horizontal: {acerca: 1.1, cx: 1350, cy: 560}};
    else if (q === 'isla') esc.camara = {pos: V(lerp(120, 66, u), lerp(352, 322, u), lerp(160, 172, u)), mira: V(0, 26, 0), fov: 42, cy: 1260, lente: .8};
    else if (q === 'bloque') {
      const x = 8, z = 96, y = mar.alto(x, z, tt), k = ease.inOut(tramo(tt, tb, tb + Math.min(2.6, dur * .6))), h = lerp(-9, 9, k); grua.G.position.set(x, y, z); grua.G.rotation.set(0, -.22, Math.sin(tt * 1.1) * .012 + E.pulso(tt, 3)); grua.bloque.position.set(12, h, 0); grua.bloque.rotation.set(0, Math.sin(tt * .8) * .22, Math.sin(tt * 1.7) * .03); const alto = 30.2 - h - 8; grua.cuerda.position.set(12, h + 8, 0); grua.cuerda.scale.y = alto;
      esc.camara = {pos: V(lerp(34, 18, u), lerp(17, 24, u), lerp(178, 190, u)), mira: V(8, 12, 92), fov: 42, cy: 1190, lente: .35, horizontal: {acerca: 1.12, cx: 1420, cy: 540}};
    } else if (q === 'final') esc.camara = {pos: V(Math.sin(lerp(.55, -.35, s)) * 318, lerp(90, 66, u), Math.cos(lerp(.55, -.35, s)) * 318), mira: V(0, 50, 0), fov: 42, cy: 1290, lente: .7, horizontal: {cy: 490}};
    else esc.camara = {pos: V(lerp(-62, 4, u), lerp(11, 27, u), lerp(236, 306, u)), mira: V(0, lerp(58, 55, u), 0), fov: 42, cy: lerp(1100, 1280, u), lente: .6, horizontal: {cy: 500}};
    if (q === 'barcos') { barco(b1, lerp(-26, -20, s), lerp(172, 112, s), 1.25, tt, 1); barco(b2, lerp(34, 26, s), lerp(120, 78, s), 1.9, tt, 2); }
    else { barco(b1, lerp(-58, -20, s) + (q === 'noche' ? -10 : 0), q === 'final' ? 92 : q === 'bloque' ? -70 : 118, .28, tt, 1); barco(b2, lerp(96, 78, s), -40, Math.PI - .3, tt, 2); }
  };
  return esc;
}
