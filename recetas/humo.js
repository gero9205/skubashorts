// RECETA humo: una columna que crece (incendio, explosión, volcán, chimenea) con luz del Sol y brasa. 1 unidad = 1 m.
// Verla: node skubashorts.mjs probar SKILL/recetas/humo.js toma     Es de lo más pesado para la tarjeta: un plano o dos por video.
import {THREE, V, lerp, ease, tramo, fbm, malla, luzConSombra} from 'escenario';
import {escenaBase, ambiente, cieloDia, temblor} from 'piezas/naturaleza';
import {ceniza} from 'piezas/ceniza';
let A = null;
function mundo({renderer}) {
  if (A) return A; const scene = new THREE.Scene(), sol = V(-.72, .42, .55).normalize(), cenit = [.07, .19, .46], bajo = [.60, .62, .70];
  scene.add(cieloDia(sol, cenit, bajo, [1.0, .72, .42]).m); scene.fog = new THREE.FogExp2(0xb3b6c4, .003); scene.environment = ambiente(renderer, sol, cenit, bajo, [.2, .18, .15]); scene.environmentIntensity = .5;
  const g = new THREE.PlaneGeometry(600, 600, 200, 200).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (fbm(p.getX(i) * .03, p.getZ(i) * .03, 5, 4) - .5) * 5); g.computeVertexNormals(); scene.add(malla(g, new THREE.MeshStandardMaterial({color: 0x6b5f49, roughness: 1})));
  // DE DONDE SALE: aquí va lo de tu historia (un tanque de ejemplo, de 9 m de alto)
  const q = malla(new THREE.CylinderGeometry(6, 6, 9, 60), new THREE.MeshStandardMaterial({color: 0xb9bcc0, roughness: .45, metalness: .5})); q.position.y = 4.5; scene.add(q);
  return A = {scene, sol, ce: ceniza({}), lz: luzConSombra(scene, 0xfff0dc, 3.2, 40, 2048), ci: luzConSombra(scene, 0xa9c4ff, 1, 40, 1024)};
}
export default function receta(motor, b) {
  const w = mundo(motor), esc = escenaBase(w.scene), {ce} = w, ctr = V(0, 6, 0), base = V(0, 9, 0); esc.volumen = ce;
  esc.actualizar = t => { const u = ease.inOut(tramo(t, 0, b.dur)), S = 4.5;                                    // S: radio de la boca; todo lo del humo se mide en S
    ce.limpiar(); ce.tiempo(t); ce.paso(.5); ce.luz(w.sol, [2.5, 2.1, 1.7], [.30, .36, .48]); ce.niebla([.62, .63, .70], .0010); ce.colores([.012, .011, .011], [.075, .068, .064]);      // colores: el oscuro y el claro (para vapor o ceniza clara: [.09, .08, .07], [.31, .28, .26])
    ce.columna({base, S, H: lerp(4, 14, tramo(t, 0, b.dur)), ancho: .10, curva: 1, cabeza: 1.5, fase: t * 2.4, densidad: 4.5}); ce.brasa(.35, 1, 1);      // H: hasta dónde sube. brasa: fuego en la base (de noche aguanta 2 o más)
    esc.camara = {pos: V(lerp(-26, -10, u), lerp(5, 9, u), lerp(92, 112, u)).add(temblor(t, .25)), mira: V(0, lerp(26, 34, u), 0), fov: 50, cy: 1050, lente: .05, cerca: .5, lejos: 2500, horizontal: {acerca: 1.2, cy: 540}}; };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .012, p, ctr, 160); cielo(w.ci, i, (d, c) => c.setRGB(.6, .76, 1), ctr, 160); }; return esc;
}
