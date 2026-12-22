// RECETA máquina: engranes que embonan y un pistón, en metal con reflejos de estudio. 1 unidad = 10 cm.
// Verla: node skubashorts.mjs probar SKILL/recetas/maquina.js toma
import {THREE, V, lerp, ease, tramo, relieve, entorno, malla, luzConSombra} from 'escenario';
import {escenaBase} from 'piezas/naturaleza';
const TAU = Math.PI * 2, MOD = .42;                               // MOD: tamaño del diente. Dos engranes embonan si comparten MOD
const radio = dientes => dientes * MOD / 2;                        // la distancia entre centros es radio(a) + radio(b)
function engrane(dientes, grueso, mat, hoyos = 5) {
  const R = radio(dientes), s = new THREE.Shape(), P = []; for (let i = 0; i < dientes; i++) for (const [u, r] of [[-.27, R - MOD * .55], [-.13, R + MOD * .45], [.13, R + MOD * .45], [.27, R - MOD * .55]]) { const a = (i + u) / dientes * TAU; P.push([Math.cos(a) * r, Math.sin(a) * r]); }
  P.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); const hoyo = (x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); s.holes.push(h); }; hoyo(0, 0, R * .13); for (let i = 0; i < hoyos; i++) { const a = i / hoyos * TAU; hoyo(Math.cos(a) * R * .52, Math.sin(a) * R * .52, R * .20); }
  return malla(new THREE.ExtrudeGeometry(s, {depth: grueso, bevelEnabled: true, bevelSize: .035, bevelThickness: .035, bevelSegments: 2, curveSegments: 40}).translate(0, 0, -grueso / 2), mat);
}
let A = null;
function mundo({renderer}) {
  if (A) return A; const scene = new THREE.Scene(); scene.background = new THREE.Color(.012, .014, .018); scene.environment = entorno(renderer, [[[-9, 7, 5], [6, 5, .3], 0xfff1dd, 26], [[9, 4, 6], [3, 8, .3], 0xbfd6ff, 16], [[0, 6, 12], [14, 4, .3], 0xffffff, 20]]); scene.environmentIntensity = 1.1;      // cajas de luz: dónde, tamaño, color y fuerza
  const ray = relieve(256, 60, 3, 2), metal = (color, roughness) => new THREE.MeshStandardMaterial({color, metalness: .92, roughness, bumpMap: ray, bumpScale: .25}), acero = metal(0xb9bec6, .30), bronce = metal(0xc08a3e, .28), oscuro = metal(0x4a4f57, .42);
  const fondo = malla(new THREE.BoxGeometry(140, 90, .5), new THREE.MeshStandardMaterial({color: 0x161c24, roughness: .8})); fondo.position.z = -1.6; scene.add(fondo);
  const a = engrane(28, .9, bronce, 6), b2 = engrane(14, .9, acero, 0), c = engrane(20, .9, oscuro, 5); b2.position.set(radio(28) + radio(14), 0, 0); c.position.set(-Math.cos(.9) * (radio(28) + radio(20)), Math.sin(.9) * (radio(28) + radio(20)), 0); scene.add(a, b2, c);
  for (const m of [a, b2, c]) { const e = malla(new THREE.CylinderGeometry(.45, .45, 2.6, 40).rotateX(Math.PI / 2), acero); e.position.copy(m.position); scene.add(e); }
  // biela y pistón, movidos por el engrane grande
  const biela = malla(new THREE.BoxGeometry(1, .5, .3).translate(.5, 0, 0), acero), piston = malla(new THREE.CylinderGeometry(1.1, 1.1, 1.8, 60), bronce), perno = malla(new THREE.CylinderGeometry(.28, .28, 1.2, 30).rotateX(Math.PI / 2), oscuro); scene.add(biela, piston, perno); for (const x of [-1.35, 1.35]) { const m = malla(new THREE.BoxGeometry(.3, 8, 1.6), acero); m.position.set(x, -9.4, 1.1); scene.add(m); }      // la guía del pistón
  return A = {scene, a, b2, c, biela, piston, perno, lz: luzConSombra(scene, 0xfff0dc, 5, 14, 2048), ci: luzConSombra(scene, 0xa9c4ff, 1.8, 14, 1024)};
}
export default function receta(motor, b) {
  const w = mundo(motor), esc = escenaBase(w.scene), ctr = V(0, -2, 0), L = 6.6; esc.exposicion = 1.05;
  esc.actualizar = t => { const u = ease.inOut(tramo(t, 0, b.dur)), g = t * .9;                                // el chico gira al revés y al doble: 28 dientes contra 14
    w.a.rotation.z = g; w.b2.rotation.z = -g * 28 / 14 + Math.PI / 14 + Math.PI; const f = Math.PI - .9; w.c.rotation.z = f + Math.PI + Math.PI / 20 - (g - f) * 28 / 20;
    const px = Math.cos(g - .9) * 3.4, py = Math.sin(g - .9) * 3.4, yy = py - Math.sqrt(L * L - px * px); w.perno.position.set(px, py, .9); w.biela.position.set(px, py, 1.1); w.biela.rotation.z = Math.atan2(yy - py, -px); w.biela.scale.x = L; w.piston.position.set(0, yy - .4, 1.1);
    esc.camara = {pos: V(lerp(-9, 5, u), lerp(1, 3, u), lerp(44, 40, u)), mira: V(.4, -2.6, 0), fov: 40, cy: 1040, lente: .16, cerca: .5, lejos: 300, horizontal: {acerca: 1.35, cy: 540}}; };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, V(-.45, .62, .64).normalize(), .05, p, ctr, 50); cielo(w.ci, i, (d, c) => c.setRGB(.7, .82, 1), ctr, 50); }; return esc;
}
