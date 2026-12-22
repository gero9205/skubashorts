// COHETE: lo mínimo de una escena con estilo, en tierra firme. Un solo plano, sin marcas: despega a los 1 s y el humo lo tapa.
// Verla: node skubashorts.mjs probar cohete despegue:0.15,0.5,0.8 --estilo plastilina --dur 4
import {THREE, V, lerp, ease, tramo, clamp} from 'escenario';
import {estilo} from 'piezas/estilos';
let M;                                                                 // el mundo se arma una sola vez
export default function (motor, b, D) {
  if (!M) { const scene = new THREE.Scene(), E = estilo(D, motor, {escala: 10}), suelo = E.suelo({c: 'arena'}), cielo = E.cielo({hora: 'dia'}),
      torre = new THREE.Group(), cohete = new THREE.Group(), pon = (g, o, x, y, z, r = 0) => { o.position.set(x, y, z); o.rotation.y = r; g.add(o); return o; };
    pon(scene, E.caja(34, 3, 34, 'piedra2'), 0, 0, 0); for (let i = 0; i < 6; i++) { pon(torre, E.caja(7, .8, 7, 'techo'), -14, 3 + i * 9, 0); pon(torre, E.prisma(.7, .7, 9, 6, 'roca'), -16.5, 3 + i * 9, 2.5); pon(torre, E.prisma(.7, .7, 9, 6, 'roca'), -11.5, 3 + i * 9, -2.5); }
    pon(cohete, E.prisma(5, 5, 34, 16, 'vela'), 0, 4, 0); pon(cohete, E.prisma(5, .4, 11, 16, 'techo'), 0, 38, 0); pon(cohete, E.prisma(5.2, 5.2, 2, 16, 'techo'), 0, 20, 0); pon(cohete, E.prisma(2.6, 3.4, 4, 12, 'hueco'), 0, 0, 0);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, f = E.lamina([[0, 0], [7, -5], [7, 1], [0, 12]], 1, 'techo'); f.position.set(Math.cos(a) * 4.8, 5, Math.sin(a) * 4.8); f.rotation.y = -a; cohete.add(f); } const v = E.bola(1.8, 'mar'); v.position.set(0, 28, 3.8); cohete.add(v);
    const f = E.fuego(4, 3); f.grupo.rotation.x = Math.PI; cohete.add(f.grupo);
    const humo = Array.from({length: 22}, (_, i) => { const o = E.bola(3 + i % 4, 'nube', {semilla: i}); scene.add(o); return o; });
    for (let i = 0; i < 5; i++) pon(scene, E.roca(3 + i % 3 * 2, 'roca', i), -50 + i * 24, 0, -40 + (i * 37) % 50);
    scene.add(suelo, cielo.grupo, torre, cohete); M = {scene, E, cielo, cohete, f, humo, luz: E.escena(scene, {hora: 'dia', centro: V(0, 30, 0), caja: 70})}; }
  const {E, cielo, cohete, f, humo} = M, esc = {...M.luz};
  esc.actualizar = t => { const tt = E.paso(t), k = Math.max(0, tt - 1), y = k * k * 6; cielo.poner(tt); cohete.position.set(E.pulso(tt, 1, .2), 3 + y, 0); f.poner(tt, clamp(tt / .6));
    humo.forEach((o, i) => { const e = ease.out(tramo(tt, .3 + i * .05, 1.8 + i * .05)), a = i * 2.4; o.position.set(Math.cos(a) * (6 + 26 * e), -1 + (i % 3) * 2.5 * e, Math.sin(a) * (6 + 20 * e)); o.scale.setScalar(Math.max(.001, e * 1.3)); });
    esc.camara = {pos: V(lerp(40, 22, t / b.dur), 14, 105), mira: V(0, 26 + y * .45, 0), fov: 44, cy: 1060, lente: .3}; };
  return esc;
}
