// RECETA lluvia: noche de tormenta, relámpago y ventanas que se prenden. 1 unidad = 1 m. Marcas: rayo, luz.
// Verla: node skubashorts.mjs probar SKILL/recetas/lluvia.js toma
import {marca, THREE, V, lerp, ease, tramo, suave, azar, fbm, malla, luzConSombra} from 'escenario';
import {escenaBase, ambiente, pinoFino} from 'piezas/naturaleza';
import {cielo, caida, relampago} from 'piezas/clima';
let A = null;
function mundo({renderer}) {
  if (A) return A; const scene = new THREE.Scene(), r = azar(5), sol = V(-.35, .62, .50).normalize(), cenit = [.008, .013, .030], bajo = [.030, .042, .070], M = new THREE.Matrix4();
  const c = cielo({sol, cenit, bajo, brillo: [.01, .012, .02], nube: [.020, .026, .042], nubes: 1}), R = relampago({}), ll = caida({tipo: 'lluvia'}); scene.add(c.m, R.m, ll.m); scene.fog = new THREE.FogExp2(0x060810, .0042); scene.environment = ambiente(renderer, sol, cenit, bajo, [.01, .012, .015]);
  const g = new THREE.PlaneGeometry(400, 400, 200, 200).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (fbm(p.getX(i) * .05, p.getZ(i) * .05, 3, 4) - .5) * 1.4 * suave(Math.hypot(p.getX(i), p.getZ(i)), 8, 40)); g.computeVertexNormals();
  scene.add(malla(g, new THREE.MeshStandardMaterial({color: 0x26301f, roughness: .42})));                                    // mojado = roughness baja
  const pinos = new THREE.InstancedMesh(pinoFino(9, 14), new THREE.MeshStandardMaterial({color: 0x1d2b20, roughness: .8}), 160); for (let i = 0; i < 160; i++) { const a = Math.PI + r() * Math.PI, d = 24 + r() * 60, s = 7 + r() * 7; M.makeScale(s, s, s).setPosition(Math.cos(a) * d, -.5, Math.sin(a) * d); pinos.setMatrixAt(i, M); } pinos.castShadow = true; pinos.frustumCulled = false; scene.add(pinos);
  // EL LUGAR de tu historia (una casa de ejemplo, 8 x 6 m)
  const casa = new THREE.Group(), muro = new THREE.MeshStandardMaterial({color: 0x8d8371, roughness: .8}), teja = new THREE.MeshStandardMaterial({color: 0x2c2624, roughness: .5}), vid = new THREE.MeshStandardMaterial({color: 0x0a0f14, roughness: .08, emissive: 0xffa24a, emissiveIntensity: 0}), pon = (geo, mat, x, y, z) => { const m = malla(geo, mat); m.position.set(x, y, z); casa.add(m); return m; };
  pon(new THREE.BoxGeometry(8, 4.6, 6), muro, 0, 2.3, 0); const T = new THREE.Shape(); T.moveTo(-3.6, 0); T.lineTo(3.6, 0); T.lineTo(0, 2.7); T.closePath(); pon(new THREE.ExtrudeGeometry(T, {depth: 9, bevelEnabled: false}).translate(0, 0, -4.5).rotateY(Math.PI / 2), teja, 0, 4.6, 0);
  for (const x of [-2.6, 0, 2.6]) for (const y of [1.6, 3.5]) if (x || y > 2) { pon(new THREE.BoxGeometry(1.3, 1.4, .1), teja, x, y, 3.02); pon(new THREE.BoxGeometry(1.05, 1.15, .1), vid, x, y, 3.06); } pon(new THREE.BoxGeometry(1.2, 2.2, .14), teja, 0, 1.1, 3.02);
  const lumbre = new THREE.PointLight(0xffa050, 0, 0, 1.7); lumbre.position.set(0, 2.6, 5.4); casa.add(lumbre); casa.position.set(3, 0, -8); casa.rotation.y = -.3; scene.add(casa);
  return A = {scene, sol, c, R, ll, vid, lumbre, lz: luzConSombra(scene, 0x8cadff, .32, 22, 2048), ci: luzConSombra(scene, 0x6b8fff, .34, 22, 1024)};
}
export default function receta(motor, b) {
  const w = mundo(motor), esc = escenaBase(w.scene), ctr = V(3, 2, -6), RA = marca(b, 'rayo', .5), LU = marca(b, 'luz', 2.4); esc.exposicion = 1.5; esc.vineta = .3; esc.bloom = {fuerza: .5, radio: .7, umbral: 1.1};
  esc.actualizar = t => { const u = ease.inOut(tramo(t, 0, b.dur)), e = w.R.poner(t, [RA]), pr = suave(t, LU - .3, LU + .15) * (.93 + .07 * Math.sin(t * 11) * Math.sin(t * 4.7)); w.c.poner(t); w.c.u.rayo.value = e; w.lz.intensity = .32 + e * 5; w.vid.emissiveIntensity = .04 + 1.05 * pr; w.lumbre.intensity = 1 + 26 * pr;
    esc.camara = {pos: V(lerp(-8, -3, u), lerp(3.8, 2.6, u), lerp(20, 13, u)), mira: V(3, 3.4, -8), fov: 46, cy: 1010, lente: .03, cerca: .1, lejos: 2500, horizontal: {acerca: 1.35, cy: 560}}; w.ll.poner(t, esc.camara, 1); };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .14, p, ctr, 90); cielo(w.ci, i, (d, c) => c.setRGB(.42, .56, 1), ctr, 90); }; return esc;
}
