// RECETA interior: una mesa a la luz de una vela, con sombras que tiemblan. 1 unidad = 10 cm.
// Verla: node skubashorts.mjs probar SKILL/recetas/interior.js toma
import {THREE, V, lerp, ease, tramo, fbm, relieve, lienzo, malla, luzConSombra} from 'escenario';
import {escenaBase} from 'piezas/naturaleza';
import {vela} from 'piezas/clima';
let A = null;
function mundo() {
  if (A) return A; const scene = new THREE.Scene(); scene.background = new THREE.Color(.002, .002, .003);
  const veta = lienzo(1024, 1024, (c, W) => { const im = c.createImageData(W, W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const ta = Math.floor(y / 256), v = y / 256 % 1, k = (.55 + .75 * fbm(x * .004 + ta * 9, y * .06, ta + 2, 5) + .25 * (fbm(x * .03, y * .5, 4, 3) - .5)) * (v < .018 || v > .985 ? .25 : 1), o = (y * W + x) * 4; im.data.set([132 * k, 80 * k, 48 * k, 255], o); } c.putImageData(im, 0, 0); }, {repite: true}); veta.repeat.set(2, 1);
  const mesa = malla(new THREE.BoxGeometry(44, .7, 20), new THREE.MeshStandardMaterial({map: veta, roughness: .46})); mesa.position.y = -.35; scene.add(mesa);
  const pared = malla(new THREE.BoxGeometry(80, 40, .8), new THREE.MeshStandardMaterial({color: new THREE.Color(.20, .165, .125), roughness: .95, bumpMap: relieve(256, 12, 5, 9), bumpScale: 2})); pared.position.set(0, 12, -9.5); scene.add(pared);
  const v = vela({alto: 4.2, fuerza: .8}); v.grupo.position.set(-2.2, 0, 1.6); scene.add(v.grupo);
  // EL OBJETO de tu historia (un reloj de bolsillo de ejemplo, de 11 cm con su base)
  const G = new THREE.Group(), oro = new THREE.MeshStandardMaterial({color: new THREE.Color(.72, .47, .16), metalness: .7, roughness: .28}), esfera = new THREE.MeshStandardMaterial({color: 0xe9dfc6, roughness: .5}), negro = new THREE.MeshStandardMaterial({color: 0x17120e, roughness: .4}), pon = (geo, m, x, y, z) => { const q = malla(geo, m); q.position.set(x, y, z); G.add(q); return q; };
  pon(new THREE.CylinderGeometry(3, 3, .7, 80).rotateX(Math.PI / 2), oro, 0, 0, 0); pon(new THREE.TorusGeometry(2.9, .2, 18, 90), oro, 0, 0, .36); pon(new THREE.CylinderGeometry(2.7, 2.7, .1, 80).rotateX(Math.PI / 2), esfera, 0, 0, .36); pon(new THREE.TorusGeometry(.55, .12, 12, 40), oro, 0, 3.6, 0);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, q = pon(new THREE.BoxGeometry(i % 3 ? .08 : .16, .45, .04), negro, Math.sin(a) * 2.25, Math.cos(a) * 2.25, .43); q.rotation.z = -a; } const aguja = (l, g) => pon(new THREE.BoxGeometry(g, l, .05).translate(0, l * .42, 0), negro, 0, 0, .47), hora = aguja(1.4, .16), minuto = aguja(2.1, .10); G.position.set(2.2, 2.75, -1.2); G.rotation.set(-.24, -.30, 0); scene.add(G);
  const luna = luzConSombra(scene, 0x8fb0ff, .16, 16, 2048, -.0005); scene.add(new THREE.HemisphereLight(0x3a4a78, 0x3a2412, .16)); return A = {scene, v, luna, hora, minuto};
}
export default function receta(motor, b) {
  const w = mundo(), esc = escenaBase(w.scene), ctr = V(1, 2, 0); esc.exposicion = 1.2; esc.vineta = .5; esc.bloom = {fuerza: .30, radio: .7, umbral: 1.3};
  esc.actualizar = t => { const u = ease.inOut(tramo(t, 0, b.dur)); w.v.poner(t); w.minuto.rotation.z = -.4 - t * .9; w.hora.rotation.z = -5.2 - t * .075;
    esc.camara = {pos: V(lerp(-3, 1.2, u), lerp(6.4, 5, u), lerp(23, 18.5, u)), mira: V(lerp(.6, .9, u), 2.8, -.5), fov: 42, cy: 1080, lente: .16, cerca: .2, lejos: 200, horizontal: {acerca: 1.3, cx: 1240, cy: 560}}; };
  esc.luces = (i, {mover, sol: p}) => { w.v.luces(p); mover(w.luna, V(.30, .62, .72).normalize(), .06, p, ctr, 40); }; return esc;
}
