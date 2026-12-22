// RECETA nieve: empieza a nevar y todo se va cubriendo. 1 unidad = 1 m. Marca: nieva.
// Verla: node skubashorts.mjs probar SKILL/recetas/nieve.js toma
import {marca, THREE, V, lerp, ease, tramo, suave, azar, fbm, relieve, malla, luzConSombra} from 'escenario';
import {escenaBase, ambiente, pinoFino} from 'piezas/naturaleza';
import {cielo, caida, nevada} from 'piezas/clima';
let A = null;
function mundo({renderer}) {
  if (A) return A; const scene = new THREE.Scene(), r = azar(9), sol = V(-.52, .40, .42).normalize(), cenit = [.17, .25, .37], bajo = [.50, .56, .64], M = new THREE.Matrix4(), N = nevada(), mat = (color, op = {}) => N.en(new THREE.MeshStandardMaterial({color, roughness: .85, ...op}));   // todo lo que se cubre pasa por N.en
  const c = cielo({sol, cenit, bajo, nubes: .92}), co = caida({tipo: 'nieve'}); scene.add(c.m, co.m); scene.fog = new THREE.FogExp2(0xb4bfcb, .006); scene.environment = ambiente(renderer, sol, cenit, bajo, [.05, .055, .05]);
  const alto = (x, z) => (fbm(x * .04, z * .04, 3, 4) - .5) * 5 * suave(Math.hypot(x, z), 6, 40), g = new THREE.PlaneGeometry(400, 400, 240, 240).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, alto(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  const bm = relieve(512, 16, 6, 3.4); bm.repeat.set(60, 60); scene.add(malla(g, mat(0x55613a, {bumpMap: bm, bumpScale: 4})));
  const pinos = new THREE.InstancedMesh(pinoFino(11, 18), mat(0x33502f), 240); for (let i = 0; i < 240; i++) { const a = Math.PI + r() * Math.PI, d = 13 + r() * 70, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 6 + r() * 7; M.makeRotationY(r() * 6).scale(V(s, s, s)).setPosition(x, alto(x, z) - .3, z); pinos.setMatrixAt(i, M); } pinos.castShadow = pinos.receiveShadow = true; pinos.frustumCulled = false; scene.add(pinos);
  // LO QUE SE CUBRE: aquí va lo de tu historia (una camioneta de ejemplo, de 4.6 m)
  const G = new THREE.Group(), pon = (a, h, f, x, y, z, m) => { const q = malla(new THREE.BoxGeometry(a, h, f, 6, 2, 4), m); q.position.set(x, y, z); G.add(q); }, rojo = mat(0xa5321f, {roughness: .35}), vidrio = mat(0x10161c, {roughness: .1}); pon(4.6, .75, 1.8, 0, .85, 0, rojo); pon(2.0, .75, 1.6, -.1, 1.55, 0, vidrio); pon(1.9, .10, 1.66, -.1, 1.95, 0, rojo);
  for (const x of [-1.45, 1.45]) for (const z of [-.85, .85]) { const q = malla(new THREE.CylinderGeometry(.40, .40, .28, 28).rotateX(Math.PI / 2), mat(0x14161a)); q.position.set(x, .40, z); G.add(q); } G.position.set(1.5, .02, -2); G.rotation.y = .55; scene.add(G);
  return A = {scene, sol, c, co, N, lz: luzConSombra(scene, 0xffeed8, 1.5, 16, 2048), ci: luzConSombra(scene, 0xbcd4ff, 2.0, 16, 1024)};
}
export default function receta(motor, b) {
  const w = mundo(motor), esc = escenaBase(w.scene), ctr = V(1, 1, -2), E = marca(b, 'nieva', 1); esc.exposicion = 1.2; esc.vineta = .28;
  esc.actualizar = t => { const u = ease.inOut(tramo(t, 0, b.dur)); w.c.poner(t); w.N.poner(lerp(.04, .9, ease.inOut(tramo(t, E - .3, b.dur))));
    esc.camara = {pos: V(lerp(-5, -2, u), lerp(1.5, 2.6, u), lerp(11, 8.5, u)), mira: V(1.2, 1.5, -2), fov: 46, cy: 1000, lente: .03, cerca: .1, lejos: 1500, horizontal: {acerca: 1.2, cy: 580}}; w.co.poner(t, esc.camara, .15 + .85 * suave(t, E - .5, E + .6)); };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .14, p, ctr, 60); cielo(w.ci, i, (d, c) => c.setRGB(.70, .82, 1), ctr, 60); }; return esc;
}
