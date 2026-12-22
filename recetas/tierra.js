// RECETA tierra: el planeta desde el espacio, con un punto encendido en un lugar real. Radio = 1. Marca: punto. Ancla: lugar.
// Verla: node skubashorts.mjs probar SKILL/recetas/tierra.js toma
import {marca, THREE, V, lerp, ease, tramo, suave} from 'escenario';
import {escenaBase} from 'piezas/naturaleza';
import {crearGlobo, enGlobo} from 'piezas/globo';
const LUGAR = [19.4, -99.1];                                      // latitud y longitud de tu historia (Ciudad de México de ejemplo)
let A = null;
function mundo() {
  if (A) return A; const scene = new THREE.Scene(), g = crearGlobo(), n = enGlobo(...LUGAR, 1.006); scene.add(g.domo, g.tapon);
  const punto = new THREE.Mesh(new THREE.SphereGeometry(.013, 20, 14), new THREE.MeshBasicMaterial({color: new THREE.Color(3.6, .62, .06)})), aro = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), new THREE.MeshBasicMaterial({transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}));
  punto.position.copy(n); aro.position.copy(n); aro.quaternion.setFromUnitVectors(V(0, 0, 1), n.clone().normalize()); scene.add(punto, aro); return A = {scene, g, n, punto, aro};
}
export default function receta(motor, b) {
  const w = mundo(), esc = escenaBase(w.scene), {u} = w.g, P = marca(b, 'punto', 1.4); esc.luces = () => {}; esc.subtiempos = 6; esc.obturador = .25; esc.vineta = .3; esc.bloom = {fuerza: .34, radio: .7, umbral: 1.1}; esc.anclas = {lugar: () => w.n.clone()};
  esc.actualizar = t => { const k = ease.inOut(tramo(t, 0, b.dur)), [la, lo] = LUGAR, fa = ((t - P) * .8 % 1 + 1) % 1, on = suave(t, P, P + .25);
    u.t.value = t; u.nubes.value = .7; u.hielo.value = 79; u.nieve.value = 68;                                 // hielo y nieve: latitud hasta donde llegan (90 = nada). u.azufre: neblina
    u.sol.value.copy(enGlobo(12, lo + 50));                                                                    // de dónde pega el Sol; con lo + 100 o más, es de noche y se ven las ciudades
    w.punto.scale.setScalar(on + 1e-4); w.aro.scale.setScalar(on * (.015 + fa * .09) + 1e-5); const z = (1 - fa) * 1.6; w.aro.material.color.setRGB(z, z * .3, z * .04);
    const p = enGlobo(lerp(la - 6, la + 6, k), lo + lerp(-34, -6, k), lerp(4.4, 3.2, k)); u.ojo.value.copy(p); esc.camara = {pos: p, mira: V(0, 0, 0), fov: 40, cy: 1040, lente: 0, cerca: .05, lejos: 60, horizontal: {acerca: 1.05, cx: 1320}}; };
  return esc;
}
