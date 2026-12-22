// RECETA agua: lago o mar con reflejo, montañas al fondo y algo que flota. 1 unidad = 1 m.
// Verla: node skubashorts.mjs probar SKILL/recetas/agua.js toma
import {THREE, V, lerp, ease, tramo, suave, fbm, malla, luzConSombra} from 'escenario';
import {escenaBase, ambiente} from 'piezas/naturaleza';
import {terreno, mallaTerreno} from 'piezas/montana';
import {cielo, agua} from 'piezas/clima';
let A = null;
function mundo({renderer}) {
  if (A) return A; const scene = new THREE.Scene(), sol = V(.30, .20, -.93).normalize(), cenit = [.16, .23, .42], bajo = [.95, .58, .34];
  const c = cielo({sol, cenit, bajo, brillo: [.9, .5, .26], nube: [.85, .50, .40], nubes: .34, disco: [9, 6, 3.4], radio: .02}); scene.add(c.m);
  scene.environment = ambiente(renderer, sol, cenit, bajo, [.03, .035, .035]); scene.fog = new THREE.FogExp2(0xb98a72, .0011);      // el agua refleja «environment»
  const w = agua(); scene.add(w.m); w.m.position.z = -200;
  const T = terreno({tam: 1400, n: 320, gotas: 40000, semilla: 17, suave: 3, f: (x, z) => -8 + suave(-z, 280, 560) * (Math.pow(1 - Math.abs(fbm(x * .0042 + 6, z * .0042 + 1, 3, 5) * 2 - 1), 2) * 120 + 14)});
  const m = malla(mallaTerreno(T, {n: 420, color: (x, y, z, ny, ag, q) => q.setRGB(.10, .085, .08)}), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95})); m.frustumCulled = false; scene.add(m);
  // LO QUE FLOTA: aquí va lo de tu historia (una lancha de ejemplo, de 5 m)
  const crema = new THREE.MeshStandardMaterial({color: 0xe8e2d6, roughness: .6}), f = new THREE.Shape(); f.moveTo(-2.4, 0); f.quadraticCurveTo(-2.3, -.9, 0, -1); f.quadraticCurveTo(2, -.9, 3, 0); f.quadraticCurveTo(2, .9, 0, 1); f.quadraticCurveTo(-2.3, .9, -2.4, 0);
  const lancha = new THREE.Group(), casco = malla(new THREE.ExtrudeGeometry(f, {depth: .9, bevelEnabled: true, bevelSize: .12, bevelThickness: .1}).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({color: 0x9c3b26, roughness: .5})); casco.position.y = -.25; lancha.add(casco);
  for (const [a, h, d, x, y, m] of [[1.5, 1.1, 1.2, -.6, 1.3, crema], [1.9, .1, 1.5, -.6, 1.9, crema], [1.52, .42, 1.0, -.6, 1.5, new THREE.MeshStandardMaterial({color: 0x10181f, roughness: .1})], [.09, 1.6, .09, -1.1, 2.6, crema]]) { const q = malla(new THREE.BoxGeometry(a, h, d), m); q.position.set(x, y, 0); lancha.add(q); } scene.add(lancha);
  return A = {scene, sol, c, w, lancha, lz: luzConSombra(scene, 0xffc08a, 1.1, 14, 2048), ci: luzConSombra(scene, 0xc4cfff, 1.7, 14, 1024)};
}
export default function receta(motor, b) {
  const w = mundo(motor), esc = escenaBase(w.scene), ctr = V(0, 0, 0); esc.exposicion = .95;
  esc.actualizar = t => { const u = ease.inOut(tramo(t, 0, b.dur)); w.c.poner(t); w.w.poner(t);
    w.lancha.position.set(lerp(-1.6, 1.2, t / b.dur), Math.sin(t * 1.5) * .10, -4); w.lancha.rotation.set(Math.sin(t * 1.1) * .05, .35, Math.sin(t * 1.5 + 1) * .04);
    esc.camara = {pos: V(lerp(-4, -1, u), lerp(3.2, 2.2, u), lerp(16, 12, u)), mira: V(0, 2, -4), fov: 48, cy: 990, lente: .03, cerca: .1, lejos: 2500, horizontal: {acerca: 1.25, cy: 600}}; };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, V(w.sol.x, .3, w.sol.z).normalize(), .012, p, ctr, 90); cielo(w.ci, i, (d, c) => c.setRGB(.7, .8, 1), ctr, 90); }; return esc;
}
