// PLANTILLA: copia este archivo y cambia el mundo por el de tu historia.
// Cuatro planos en dos mundos: un lugar con un objeto al centro (lugar, tamano, final) y un conteo «6 de 10» (cuenta).
// Verla: node skubashorts.mjs probar plantilla lugar tamano cuenta final
import {marca, THREE, V, lerp, ease, tramo, suave, azar, fbm, malla, luzConSombra} from 'escenario';
import {escenaBase, cieloDia, ambiente, matNieve, pinoFino, conNieve, temblor} from 'piezas/naturaleza';
import {regla, conteo} from 'piezas/medidas';

// ---------------------------------------------------------------- mundo 1. Anota siempre la escala: 1 unidad = 1 m
let A = null;                                                     // cada mundo se arma una sola vez y lo comparten sus planos
const ALTURA = 30;                                                // la cifra verificada de la historia, nunca a ojo
const suelo = (x, z) => { const d = Math.hypot(x, z); return (fbm(x * .03, z * .03, 5, 4) - .5) * 14 * suave(d, 14, 70) + (fbm(x * .2, z * .2, 8, 3) - .5) * .5; };
function mundoLugar({renderer}) {
  if (A) return A;
  const scene = new THREE.Scene(), r = azar(31), sol = V(-.55, .42, .50).normalize(), cenit = [.07, .19, .46], bajo = [.55, .64, .80];
  scene.add(cieloDia(sol, cenit, bajo, [1.0, .72, .42]).m); scene.fog = new THREE.FogExp2(0x9fb2cf, .0042);
  const env = ambiente(renderer, sol, cenit, bajo, [.55, .62, .74]); scene.environment = env; scene.environmentIntensity = .55;
  const g = new THREE.PlaneGeometry(420, 420, 260, 260).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, suelo(p.getX(i), p.getZ(i))); g.computeVertexNormals();
  scene.add(malla(g, matNieve({color: 0xdfe8f4})));
  // EL OBJETO DE LA HISTORIA va aquí (una torre de ejemplo)
  const metal = new THREE.MeshStandardMaterial({color: 0xb9432c, roughness: .42, metalness: .35}), claro = new THREE.MeshStandardMaterial({color: 0xe9e4da, roughness: .5});
  const objeto = new THREE.Group(); for (let i = 0; i < 6; i++) { const h = ALTURA / 6, a = 2.5 - i * .22, m = malla(new THREE.CylinderGeometry(a - .22, a, h, 48), i % 2 ? claro : metal); m.position.y = h * (i + .5); objeto.add(m); } scene.add(objeto);
  const arb = new THREE.InstancedMesh(pinoFino(9, 16), conNieve(new THREE.MeshStandardMaterial({color: 0x4d6b55, roughness: .95}), .5), 260), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); arb.castShadow = arb.receiveShadow = true; arb.frustumCulled = false;
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 20 + Math.pow(r(), .7) * 120, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 6 + r() * 6, oculto = z > 6 && x > -42 && x < 26; /* nada entre la cámara y el objeto */ M.compose(V(x, suelo(x, z) - .2, z), Q.setFromAxisAngle(V(0, 1, 0), r() * 6), oculto ? V(0, 0, 0) : V(s, s * 1.15, s)); arb.setMatrixAt(i, M); } scene.add(arb);
  const R = regla({alto: ALTURA, tramos: 3, grosor: .35}); R.grupo.position.set(7.5, 0, 0); scene.add(R.grupo);
  return A = {scene, sol, R, lz: luzConSombra(scene, 0xfff0dc, 3.1, 60, 2048), ci: luzConSombra(scene, 0xa9c4ff, .9, 60, 1024)};
}
function lugar(motor, b) {
  const w = mundoLugar(motor), esc = escenaBase(w.scene), dur = b.dur, centro = V(0, 12, 0), q = b.plano;
  esc.anclas = {punta: () => V(0, ALTURA, 0)};                    // puntos para los rótulos del beat
  // «horizontal»: lo que cambia si el video es de 1920 x 1080 (acerca, cx, cy, mira…). Sin él, se acerca 1.25 y centra la mira en x 1250
  esc.actualizar = t => {                                         // SOLO depende de t: nada de Date ni Math.random
    const u = ease.inOut(tramo(t, 0, dur));
    w.R.grupo.visible = q === 'tamano';
    if (q === 'tamano') { w.R.poner(t, {crece: [.15, 1.8], prende: marca(b, 'triple', dur * .55)}); esc.camara = {pos: V(lerp(24, 17, u), 10, lerp(73, 68, u)), mira: V(2, 15, 0), fov: 46, cy: 1100, lente: .08, horizontal: {acerca: 1.32, cy: 485}}; }
    else if (q === 'final') esc.camara = {pos: V(lerp(-38, -32, u), lerp(8, 6, u), lerp(64, 61, u)), mira: V(-9, 15, 0), fov: 50, cy: 1180, lente: .10, horizontal: {mira: V(0, 15, 0), acerca: 1.45, cy: 490}};   // el objeto a la derecha: deja libre la izquierda
    else esc.camara = {pos: V(lerp(-32, -14, u), lerp(3, 7, u), lerp(72, 57, u)).add(temblor(t, .15)), mira: V(0, 15, 0), fov: 54, cy: 1110, lente: .10, horizontal: {acerca: 1.35, cy: 485}};
  };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .012, p, centro, 240); cielo(w.ci, i, (d, c) => c.setRGB(.6, .76, 1), centro, 240); };
  return esc;
}

// ---------------------------------------------------------------- mundo 2: «6 de 10»
let B = null;
function mundoCuenta() {
  if (B) return B;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(.006, .010, .018); scene.fog = new THREE.FogExp2(0x070b14, .012);
  const pieza = new THREE.ConeGeometry(1.25, 2.6, 7).translate(0, 1.3, 0), mat = new THREE.MeshStandardMaterial({color: 0x8b93a3, roughness: .55, metalness: .25, flatShading: true});
  const c = conteo({geo: pieza, mat, total: 10, prenden: 6}); scene.add(c.grupo);
  return B = {scene, c, lz: luzConSombra(scene, 0xbcd2ff, 2.4, 16, 2048), ci: luzConSombra(scene, 0x7d9fe0, .9, 16, 1024)};
}
function cuenta(motor, b) {
  const w = mundoCuenta(), esc = escenaBase(w.scene), dir = V(-.55, .72, .42).normalize(), O = V(0, 0, 0); esc.bloom = {fuerza: .42, radio: .7, umbral: 1.1}; esc.exposicion = 1.1;
  esc.actualizar = t => { w.c.poner(t, marca(b, 'prende', .4)); esc.camara = w.c.camara(t, b.dur); };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, dir, .03, p, O, 60); cielo(w.ci, i, (d, c) => c.setRGB(.45, .62, 1), O, 60); };
  return esc;
}

const PLANOS = {lugar, tamano: lugar, final: lugar, cuenta};
export default function escena(motor, b, D) { return (PLANOS[b.plano] || lugar)(motor, b, D); }
