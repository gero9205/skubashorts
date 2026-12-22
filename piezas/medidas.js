// Datos que se entienden de un vistazo: la regla por tramos («3 veces un avión») y el conteo («18 de 22»).
import {THREE, V, clamp, lerp, suave, ease, tramo, malla} from 'escenario';
const PI = Math.PI;

// Regla vertical partida en tramos iguales; siempre se ve, aunque algo le pase por delante.
//   const r = regla({alto: 35, tramos: 3, grosor: .42}); scene.add(r.grupo); r.grupo.position.set(…);
//   en actualizar: r.poner(t, {crece: [0.2, 2.5], prende: marca(b, 'triple', 3)});
export function regla({alto = 30, tramos = 3, grosor = .4, color = [2.4, 1.1, .16], apagado = [.95, .98, 1.05]} = {}) {
  const grupo = new THREE.Group(), on = new THREE.Color(...color), off = new THREE.Color(...apagado), T = alto / tramos;
  const barra = (a, b, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), new THREE.MeshBasicMaterial({color: 0xffffff, fog: false}));
    m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = -gl_Position.w*.9995;'); }; m.renderOrder = 5; grupo.add(m); return m; };
  const partes = Array.from({length: tramos}, () => barra(grosor, 1, grosor)), topes = Array.from({length: tramos + 1}, (_, i) => { const m = barra(grosor * (i % tramos ? 4.8 : 7.6), grosor * .7, grosor); m.position.y = i * T; return m; });
  return {grupo, poner(t, {crece = [0, 1.5], prende = 1e9, paso = .24}) {
    const h = alto * ease.out(tramo(t, crece[0], crece[1]));
    partes.forEach((m, i) => { const a = i * T, l = clamp(h - a, .001, T - grosor * 1.2), T0 = prende + i * paso, k = suave(t, T0, T0 + .14); m.visible = h > a; m.scale.y = l; m.position.y = a + grosor * .6 + l / 2; m.material.color.copy(off).lerp(on, k).multiplyScalar(1 + k * .5 * Math.exp(-Math.max(0, t - T0) * 4)); });
    topes.forEach((m, i) => { m.visible = h >= i * T - .1; m.material.color.copy(i % tramos ? off : on); });
  }};
}

// «N de M»: M piezas iguales en filas; N se encienden una por una. La geometría que le pases mide cerca de 4 de ancho.
//   const c = conteo({geo, mat, total: 22, prenden: 18}); scene.add(c.grupo);
//   en actualizar: c.poner(t, marca(b, 'prende', .3)); esc.camara = c.camara(t, b.dur);
// color: luz de las encendidas. El material conserva lo suyo: solo se le suma brillo donde prende.
export function conteo({geo, mat, total = 10, prenden = 5, paso = .075, color = [1, .3, .05], apagado = [.10, .34, .95], separa = 4.75}) {
  const grupo = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EJE = V(0, 1, 0);
  const cols = Math.max(2, Math.min(5, Math.round(Math.sqrt(total * .72)))), filas = []; for (let q = total; q > 0;) { const n = Math.min(q, cols); filas.push(n); q -= n; }
  if (filas.length > 1 && filas.at(-1) < cols) { const falta = cols - filas.at(-1); if (falta >= 2) { filas[0] -= falta >> 1; filas[filas.length - 1] += falta >> 1; } }
  const lugar = []; filas.forEach((n, f) => { for (let i = 0; i < n; i++) lugar.push([(i - (n - 1) / 2) * separa + (filas.length > 2 && n === cols ? (f % 2 ? .25 : -.25) * separa : 0), (f - (filas.length - 1) / 2) * separa]); });
  // las que NO encienden van repartidas, para que se note que son las excepciones
  const no = new Set(); for (let k = 0; k < total - prenden; k++) no.add(Math.min(total - 1, Math.floor((k + .62) * total / Math.max(1, total - prenden)))); const orden = lugar.map((_, i) => i).filter(i => !no.has(i)).slice(0, prenden);
  const g = geo.clone(), pr = new THREE.InstancedBufferAttribute(new Float32Array(total), 1); g.setAttribute('prende', pr);
  const previo = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { previo?.call(mat, s, r); s.uniforms.luzOn = {value: new THREE.Color(...color)}; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float prende; varying float vPr;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPr = prende;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPr; uniform vec3 luzOn;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += luzOn*vPr*.55;'); };
  const piezas = new THREE.InstancedMesh(g, mat, total); lugar.forEach(([x, z], i) => { M.compose(V(x, .16, z), Q.setFromAxisAngle(EJE, i * 1.7), V(1, 1, 1)); piezas.setMatrixAt(i, M); });
  const base = new THREE.InstancedMesh(new THREE.CylinderGeometry(2.18, 2.24, .3, 72), new THREE.MeshStandardMaterial({color: 0x161b24, roughness: .4, metalness: .5}), total), aros = new THREE.InstancedMesh(new THREE.TorusGeometry(2.26, .035, 8, 90).rotateX(PI / 2), new THREE.MeshBasicMaterial({color: 0xffffff}), total);
  lugar.forEach(([x, z], i) => { M.makeTranslation(x, .02, z); base.setMatrixAt(i, M); M.makeTranslation(x, .16, z); aros.setMatrixAt(i, M); aros.setColorAt(i, new THREE.Color(.2, .5, 1)); });
  const piso = malla(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), new THREE.MeshStandardMaterial({color: 0x0b1018, roughness: .42, metalness: .4})); piso.position.y = -.13;
  [piezas, base, aros].forEach(m => { m.frustumCulled = false; m.castShadow = m.receiveShadow = m !== aros; grupo.add(m); }); grupo.add(piso);
  const off = new THREE.Color(...apagado), on = new THREE.Color(color[0] * 2.6, color[1] * 2.8, color[2] * 2), co = new THREE.Color(), ancho = cols * separa + separa * .5, hondo = filas.length * separa;
  return {grupo, lugar, orden, poner(t, inicio = .3) {
    for (let i = 0; i < total; i++) { pr.array[i] = 0; aros.setColorAt(i, off); }
    orden.forEach((id, k) => { const e = t - inicio - k * paso, a = suave(e, 0, .14); pr.array[id] = a * (1 + 1.4 * Math.exp(-Math.max(0, e) * 5)); aros.setColorAt(id, co.copy(off).lerp(on, a)); });
    pr.needsUpdate = true; aros.instanceColor.needsUpdate = true;
  }, camara(t, dur) { const u = ease.inOut(tramo(t, 0, dur)), a = lerp(.13, -.07, u), el = lerp(.82, .94, u), D = Math.max(ancho * 2.3, hondo * 1.6) * lerp(1.02, 1, u); return {pos: V(Math.sin(a) * D * Math.cos(el), D * Math.sin(el), Math.cos(a) * D * Math.cos(el)), mira: V(0, 0, 0), fov: 50, cy: 1060, lente: .12, cerca: .5, lejos: 400, horizontal: {cy: 490, acerca: Math.min(.578 * D / (hondo * .8 + 3), .862 * D / ancho, 2)}}; }};
}
