// Ciencia: una erupción puede enfriar la Tierra siglos. Once planos en cuatro mundos: el volcán, el globo,
// el hielo y la mesa de los 22 glaciares. Estudio: Paine y otros, Nature Communications 2026. Todo genérico, sin marcas.
import {marca, THREE, V, clamp, lerp, tramo, suave, ease, azar, fbm, relieve, malla, lienzo, luzConSombra} from 'escenario';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ceniza} from 'piezas/ceniza';
import {terreno, mallaTerreno} from 'piezas/montana';
import {crearGlobo, enGlobo} from 'piezas/globo';
import {RUIDO, domo, temblor, escenaBase as esc0, cieloDia as cieloFrio, ambiente as ambiente4, matNieve, pinoFino, conNieve} from 'piezas/naturaleza';

const PI = Math.PI, ARR = V(0, 1, 0);

// ================================================================ mundo 1: el volcán (1 unidad = 10 m)
const S = 11, TAM = 1000; let V1 = null;
const CIELO1 = `varying vec3 d; uniform vec3 sol, cenit, medio, bajo, brillo; uniform float t, nub; ${RUIDO}
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.), c=max(dot(v,sol),0.); vec3 k=mix(bajo,medio,smoothstep(0.,.22,y)); k=mix(k,cenit,smoothstep(.14,.8,y)); k+=brillo*(pow(c,5.)*.35+pow(c,60.)*.8);
    vec2 p=v.xz/(y+.16)*vec2(1.1,1.7); float q=f2(p*.9+vec2(t*.012,3.)), m=smoothstep(.46,.8,q)*smoothstep(.0,.16,y)*nub, b=smoothstep(.46,.8,f2(p*.9+sol.xz*.16+vec2(t*.012,3.)));
    k=mix(k, mix(brillo*.9+bajo*.45, cenit*1.5+vec3(.03), b*.85), m*.8); gl_FragColor=vec4(k,1.); }`;

function mundoVolcan({renderer}) {
  if (V1) return V1;
  const scene = new THREE.Scene(), bruma = scene.fog = new THREE.FogExp2(0x8a7f8c, .0011), r = azar(24), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const uC = {sol: {value: V(0, 1, 0)}, cenit: {value: new THREE.Color()}, medio: {value: new THREE.Color()}, bajo: {value: new THREE.Color()}, brillo: {value: new THREE.Color()}, t: {value: 0}, nub: {value: 1}};
  scene.add(domo(CIELO1, uC));
  const ALTO = 172, T = terreno({tam: TAM, n: 640, gotas: 150000, pasos: 60, fuerza: .34, semilla: 11, suave: 7, f: (x, z) => { const d = Math.hypot(x, z), a = Math.atan2(z, x), q = d * (1 + .10 * (fbm(a * 1.4 + 4, d * .004, 1.2, 3) - .5));
    const cono = ALTO * Math.pow(Math.max(0, 1 - q / 470), 2.35), nervio = (Math.abs(fbm(Math.cos(a) * 3.2 + 8, Math.sin(a) * 3.2 + d * .004, 4.4, 4) - .5) * 2 - .35) * 26 * suave(d, 16, 90) * (1 - suave(d, 240, 460)); const lomas = fbm(x * .0065 + 3, z * .0065, 7.7, 5) * 74 * suave(d, 170, 480), pico = Math.pow(1 - Math.abs(fbm(x * .0042 + 9, z * .0042 + 2, 2.2, 5) * 2 - 1), 3) * 150 * suave(d, 330, 520);
    return cono + nervio + lomas + pico + (fbm(x * .03, z * .03, 5.1, 4) - .5) * 9; }});
  const borde = T.suave(0, 0), alto0 = T.alto, HC = Math.max(...Array.from({length: 24}, (_, i) => alto0(Math.cos(i / 24 * PI * 2) * 15, Math.sin(i / 24 * PI * 2) * 15))) - 5;
  // boca del cráter: labio irregular y hueco adentro
  T.alto = (x, z) => { const d = Math.hypot(x, z); let h = alto0(x, z); if (d < 34) { const a = Math.atan2(z, x), lab = HC + (fbm(Math.cos(a) * 2 + 3, Math.sin(a) * 2, 6.1, 3) - .5) * 9, dentro = lab - 15 * Math.pow(clamp(1 - d / 13), .7), m = suave(d, 15, 33); h = lerp(d < 13 ? dentro : lab - (d - 13) * .42, h, m); } return h; };
  // ríos de lava: bajan por la pendiente desde el labio
  const N0 = 260, lava = new Map(), cel = 3; for (const [a0, w] of [[1.25, 1], [1.95, .8], [2.6, .7], [.55, .75], [3.6, .6]]) { let x = Math.cos(a0) * 13, z = Math.sin(a0) * 13, dx = Math.cos(a0), dz = Math.sin(a0); for (let k = 0; k < N0 * (.45 + w * .5); k++) { const e = 2.2, gx = T.alto(x + e, z) - T.alto(x - e, z), gz = T.alto(x, z + e) - T.alto(x, z - e), l = Math.hypot(gx, gz) || 1; dx = dx * .72 - gx / l * .28; dz = dz * .72 - gz / l * .28; const m = Math.hypot(dx, dz) || 1; dx /= m; dz /= m; x += dx * .9; z += dz * .9; const q = (1 - k / N0) * w, rr = 1.1 + 1.5 * w * (1 - k / N0 * .6);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const key = `${Math.round(x / cel) + i},${Math.round(z / cel) + j}`; if (!lava.has(key)) lava.set(key, []); lava.get(key).push([x, z, rr, q]); } } }
  const ardor = (x, z) => { const L = lava.get(`${Math.round(x / cel)},${Math.round(z / cel)}`); let m = 0; if (L) for (const [a, b, rr, q] of L) { const e = Math.hypot(x - a, z - b) / rr; if (e < 1.6) m = Math.max(m, q * (1 - suave(e, .5, 1.6))); } return Math.max(m, Math.hypot(x, z) < 13 ? .9 : 0); };
  const c1 = new THREE.Color(.062, .054, .052), c2 = new THREE.Color(.135, .115, .105), c3 = new THREE.Color(.15, .062, .038), c4 = new THREE.Color(.045, .055, .026);
  const geo = mallaTerreno(T, {n: 720, denso: 1.55, cx: 0, cz: 30, detalle: 1.1, extra: (x, y, z) => ardor(x, z), color: (x, y, z, ny, ag, c) => { const a = fbm(x * .05, z * .05, 9, 4), b = fbm(x * .35, z * .35, 2, 3); c.copy(c1).lerp(c2, clamp(a * 1.3 - .25 + b * .4)); c.lerp(c3, suave(fbm(x * .03 + 5, z * .03, 6, 3), .5, .68) * suave(y, 70, 150) * .7); c.multiplyScalar(lerp(1.12, .62, clamp(ag / 260))); c.lerp(c4, suave(ny, .72, .9) * (1 - suave(y + a * 40, 62, 100)) * .85); }});
  const uT = {linea: {value: 400}, calor: {value: 1}, t: {value: 0}, flujoT: {value: 0}};
  const nieveGLSL = (m, conLava) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, uT); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vN2; ${conLava ? 'attribute float extra; varying float vX;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n vec4 w0 = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w0 = instanceMatrix*w0;\n vN2 = normalize(mat3(instanceMatrix)*normal);\n#else\n vN2 = normal;\n#endif\n vW = (modelMatrix*w0).xyz; ${conLava ? 'vX = extra;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vN2; uniform float linea, calor, t, flujoT; ${conLava ? 'varying float vX;' : ''} ${RUIDO}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float gr = f2(vW.xz*.9); ${conLava ? 'diffuseColor.rgb *= .62 + .8*gr; diffuseColor.rgb *= .8+.45*f2(vW.xz*3.1+vW.y);' : ''} float nv = smoothstep(linea-16., linea+10., vW.y + (f2(vW.xz*.05)-.5)*46. + (gr-.5)*20.) * smoothstep(${conLava ? '.60, .74' : '.0, .45'}, normalize(vN2).y + (gr-.5)*.22); ${conLava ? 'nv *= 1. - smoothstep(.02,.2,vX)*calor; nv *= 1.-calor*(1.-smoothstep(13.,40.,length(vW.xz)));' : ''} diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.80,.86,.95), nv);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .62, nv);')
      .replace('#include <emissivemap_fragment>', conLava ? `#include <emissivemap_fragment>\n float la = vX*calor, cos1 = f2(vW.xz*.55 + vec2(0., -flujoT*.4) + f2(vW.xz*1.7)*.6), gri = smoothstep(.26,.60,cos1); float li = smoothstep(.12,.5,la + (gri-.6)*.35); totalEmissiveRadiance += mix(vec3(1.,.07,.006), vec3(1.,.22,.025), li*gri*gri)*li*(.16+gri*gri*1.5)*1.0; diffuseColor.rgb *= 1.-li*.8;` : '#include <emissivemap_fragment>'); }; m.customProgramCacheKey = () => 'volcan' + conLava; return m; };
  const bm = relieve(512, 14, 6, 3.4); bm.repeat.set(.045, .045); const mat = nieveGLSL(new THREE.MeshStandardMaterial({vertexColors: true, roughness: .93, metalness: 0, bumpMap: bm, bumpScale: 9}), true);
  const monte = malla(geo, mat); monte.frustumCulled = false; scene.add(monte);
  // bosque de coníferas en las faldas
  { const g = []; for (let i = 0; i < 4; i++) { const c = new THREE.ConeGeometry(.36 - i * .07, .46, 7, 1); c.translate(0, .26 + i * .21, 0); g.push(c); } const tr = new THREE.CylinderGeometry(.04, .06, .2, 5); tr.translate(0, .05, 0); g.push(tr); const arb = mergeGeometries(g.map(q => q.toNonIndexed())); arb.computeVertexNormals();
    const MAX = 15000, im = new THREE.InstancedMesh(arb, nieveGLSL(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .95}), false), MAX), c = new THREE.Color(); let k = 0;
    for (let i = 0; i < 90000 && k < MAX; i++) { const cerca = i % 3 > 0, x = cerca ? (r() - .5) * 330 : (r() - .5) * 900, z = cerca ? 70 + r() * 330 : (r() - .5) * 900, y = T.alto(x, z), e = 2, p = Math.hypot(T.alto(x + e, z) - T.alto(x - e, z), T.alto(x, z + e) - T.alto(x, z - e)) / (2 * e), d = fbm(x * .02, z * .02, 13, 4); if (y + d * 36 > 92 || p > .95 || d < .40 || ardor(x, z) > 0 || (z > 318 && Math.abs(x + 47) < 46)) continue;
      const s = 2.1 + r() * 2.2; M.compose(V(x, y - .12, z), Q.setFromAxisAngle(ARR, r() * 6.3), V(s * (.9 + r() * .3), s * (1 + r() * .5), s * (.9 + r() * .3))); im.setMatrixAt(k, M); c.setRGB(.045 + r() * .03, .075 + r() * .04, .035 + r() * .015); im.setColorAt(k++, c); } im.count = k; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
  // bombas de lava: piedras que salen volando con su estela
  const NB = 300, bombas = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0xffffff}), NB); bombas.frustumCulled = false; scene.add(bombas); const tiros = Array.from({length: NB}, (_, i) => { const a = r() * PI * 2, inc = i % 2 ? .5 + r() * .6 : r() * .6; return {a, inc, v: 40 + r() * 52, t0: i < 130 ? -.5 + r() * .42 : r() * 11 - .3, s: .42 + Math.pow(r(), 3) * 1.5, c: .6 + r()}; });
  // onda de choque: cascarón casi transparente
  const onda = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.BackSide, uniforms: {a: {value: 0}}, vertexShader: 'varying vec3 n, e; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; e = -p.xyz; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying vec3 n, e; uniform float a; void main(){ float f = 1.-abs(dot(normalize(n),normalize(e))); gl_FragColor = vec4(vec3(.95,.93,1.), a*(smoothstep(.55,1.,f)*.9)); }'})); onda.frustumCulled = false; scene.add(onda);
  const silueta = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 8, 24), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false})); silueta.castShadow = true; silueta.frustumCulled = false; scene.add(silueta);   // solo da sombra
  // nieve que cae
  const NN = 1500, copos = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({color: new THREE.Color(.85, .9, 1)}), NN); copos.frustumCulled = false; scene.add(copos); const cp = Array.from({length: NN}, () => [r(), r(), r(), .5 + r() * .9, r() * 6.3]);
  const sol = luzConSombra(scene, 0xffd0a0, 4, 260, 4096, -.0003), cieloL = luzConSombra(scene, 0x9db8e6, 1.2, 260, 2048, -.0004), lumbre = new THREE.PointLight(0xff7a30, 0, 0, 1.25); scene.add(lumbre); const rel = new THREE.PointLight(0xa9c2ff, 0, 0, 1.4); scene.add(rel);
  const ce = ceniza({alturas: T.textura, tam: TAM});
  const caja3 = (l, c) => { const k = l.shadow.camera; if (k.right !== c) { k.left = k.bottom = -c; k.right = k.top = c; k.near = 1; k.far = c * 8; k.updateProjectionMatrix(); l.shadow.normalBias = c * .0022; } };
  return V1 = {scene, bruma, uC, T, HC, uT, bombas, tiros, onda, silueta, copos, cp, sol, cieloL, lumbre, rel, ce, caja3, M, Q};
}

function volcan(motor, b) {
  const w = mundoVolcan(motor), {ce, M, Q, HC, uC, uT} = w, plano = b.plano, dur = b.dur, esc = esc0(w.scene), boca = V(0, HC - 5, 0); esc.volumen = ce; let centro = V(0, 100, 0), caja = 200, dirSol = V(-.8, .3, .5).normalize();
  const bombas = (t, g, f) => { w.tiros.forEach((q, i) => { const e = t - q.t0, vy = Math.cos(q.inc) * q.v, vr = Math.sin(q.inc) * q.v, d = 4 + vr * e, y = HC - 4 + vy * e - g * e * e / 2, x = Math.cos(q.a) * d, z = Math.sin(q.a) * d; const on = f > 0 && e > 0 && e < 6 && y > w.T.suave(x, z) - 4; if (!on) { w.bombas.setMatrixAt(i, M.makeScale(0, 0, 0)); return; }
      const v = V(Math.cos(q.a) * vr, vy - g * e, Math.sin(q.a) * vr), l = v.length(); Q.setFromUnitVectors(ARR, v.divideScalar(l)); M.compose(V(x, y, z), Q, V(q.s * .62, q.s * (1 + l * .035), q.s * .62)); w.bombas.setMatrixAt(i, M); const k = q.c * Math.exp(-e * .42) * 5 * f; w.bombas.setColorAt(i, new THREE.Color(k, k * .20, k * .025)); }); w.bombas.instanceMatrix.needsUpdate = true; if (w.bombas.instanceColor) w.bombas.instanceColor.needsUpdate = true; };
  const aire = ({cenit, medio, bajo, brillo, niebla, nd, sol, cSol, iSol, cCielo, iCielo, luzN, ambN, nub = 1}) => { uC.cenit.value.setRGB(...cenit); uC.medio.value.setRGB(...medio); uC.bajo.value.setRGB(...bajo); uC.brillo.value.setRGB(...brillo); uC.nub.value = nub; w.bruma.color.setRGB(...niebla); w.bruma.density = nd; dirSol = sol; uC.sol.value.copy(sol); w.sol.color.setRGB(...cSol); w.sol.intensity = iSol; w.cieloL.color.setRGB(...cCielo); w.cieloL.intensity = iCielo; ce.luz(sol, luzN, ambN); ce.niebla(niebla, nd * .55); };
  const ATARDECER = {cenit: [.055, .105, .25], medio: [.27, .33, .50], bajo: [.95, .56, .36], brillo: [1.5, .78, .38], niebla: [.42, .34, .37], nd: .0011, sol: V(-.83, .30, .47).normalize(), cSol: [1, .70, .46], iSol: 4.4, cCielo: [.55, .68, 1], iCielo: 1.25, luzN: [4.4, 2.75, 1.6], ambN: [.50, .58, .82]};
  const NEVADO = {cenit: [.035, .075, .20], medio: [.16, .24, .42], bajo: [.50, .50, .62], brillo: [.95, .62, .52], niebla: [.30, .36, .50], nd: .0016, sol: V(-.80, .24, .55).normalize(), cSol: [1, .74, .58], iSol: 2.9, cCielo: [.5, .66, 1], iCielo: 1.5, luzN: [2.3, 1.7, 1.35], ambN: [.26, .34, .52]};
  const sombraDe = (H, R) => { w.silueta.visible = true; w.silueta.position.set(0, HC + H * .5, 0); w.silueta.scale.set(R, Math.max(1, H / 3), R); };
  const nieva = (t, cam, f) => { w.copos.count = f > 0 ? 1500 : 0; if (!f) return; w.cp.forEach(([x, y, z, s, q], i) => { const D = 24 + z * 80, k = ((y - t * s * 4.6 / D) % 1 + 1) % 1; M.makeScale(.055 * s * f * (.5 + D * .022), .055 * s * f * (.5 + D * .022), .055 * s * f * (.5 + D * .022)); const p = V((x - .5) * D * 1.2 + Math.sin(t * 1.1 + q) * 1.1, (k - .5) * D * 1.5, -D).applyQuaternion(cam.q).add(cam.p); M.setPosition(p); w.copos.setMatrixAt(i, M); }); w.copos.instanceMatrix.needsUpdate = true; };
  const orientar = c => { const m = new THREE.Matrix4().lookAt(c.pos, c.mira, ARR); return {p: c.pos, q: new THREE.Quaternion().setFromRotationMatrix(m)}; };
  function limpio(t) { ce.limpiar(); ce.tiempo(t); ce.paso(.3); ce.colores([.075, .062, .058], [.30, .27, .255]); uC.t.value = t; uT.t.value = t; uT.flujoT.value = t; uT.calor.value = 1; uT.linea.value = 400; w.onda.visible = w.silueta.visible = false; w.copos.count = 0; w.lumbre.intensity = 0; w.lumbre.position.set(0, HC + 16, 6); w.rel.intensity = 0; centro.set(0, 100, 0); caja = 210; }
  // relámpagos dentro de la columna: [segundo, altura en S, lado]
  const rayos = (t, L, f = 1) => { let e = 0, p = null; for (const [s, y, x, z] of L) { const q = t - s; if (q > 0 && q < .34) { const k = Math.exp(-q * 13) + .75 * Math.exp(-Math.abs(q - .13) * 40); if (k > e) { e = k; p = V(x * S, HC + y * S, z * S); } } } if (p) { ce.rayo(p, e * 9 * f); w.rel.position.copy(p); w.rel.intensity = e * 900 * f; } };

  const PLANOS = {
    // gancho: la montaña revienta y la columna sale del cuadro
    erupcion(t) {
      aire(ATARDECER); uT.linea.value = 150; const e = t + .42, H = 1.2 + 10.6 * (1 - Math.exp(-e * .62)) + e * 1.15, gol = Math.exp(-t * 2.2); ce.columna({base: boca, S, H, ancho: .235, curva: 1.08, cabeza: 1.42, fase: 5.2 * (1 - Math.exp(-e * .8)) + e * 1.5, densidad: 6.5, viento: [.006, 0]});
      ce.brasa(2.2 + 2.6 * gol + .35 * Math.sin(t * 17) * Math.sin(t * 7.3), 4.2, 1.6); w.lumbre.intensity = 700 + 1500 * gol; bombas(t, 25, 1); rayos(t, [[.55, 5.2, 1.7, 2.0], [1.5, 7.6, -2.2, 2.4], [2.25, 6.2, 2.6, 2.2], [3.1, 8.6, -1.2, 3.2]]);
      w.onda.visible = t < 1; w.onda.position.copy(boca); w.onda.scale.setScalar(16 + t * 190); w.onda.material.uniforms.a.value = .5 * Math.pow(1 - tramo(t, 0, .85), 1.5); sombraDe(H * S, (1 + .24 * H) * S);
      const u = ease.inOut(tramo(t, 0, dur)); esc.camara = {pos: V(lerp(34, 18, u), lerp(84, 78, u), lerp(196, 182, u)).add(temblor(t, .35 + 2.4 * gol)), mira: V(lerp(-10, -11, u), HC + lerp(3, 13, u), 0), fov: 56, cy: 1150, lente: .12, cerca: 1, lejos: 4000, foco: 190, horizontal: {acerca: 1, cy: 610}}; centro.set(0, 120, 40);
    },
    // la columna pesa demasiado: se viene abajo y corre por las faldas
    desploma(t) {
      aire(ATARDECER); uT.linea.value = 150; const C = marca(b, 'cae', .7), q = Math.max(0, t - C + .25), k = suave(q, 0, 2.3), H = lerp(12.5, 4.6, k) + Math.min(t, C) * .5; ce.colores([.07, .058, .054], [.27, .24, .225]);
      ce.columna({base: boca, S, H, ancho: lerp(.17, .42, k), curva: 1.05, cabeza: lerp(1.5, 1.15, k), fase: t * 2.1 - q * q * 1.15, densidad: lerp(6, 4.5, k), viento: [.002, 0]}); ce.brasa(lerp(2, 1.2, k), 3, 1); w.lumbre.intensity = 600; bombas(t + 4, 25, t < C + .5 ? .8 : 0); sombraDe(H * S, 34);
      const R = 16 + 50 * Math.pow(Math.max(0, q - .28), 1.08); if (q > .28) ce.flujo({base: boca, S, radio: R, grueso: 9 + R * .125, fase: Math.max(0, q - .28) * 44, densidad: 5}); ce.paso(.22); rayos(t, [[.35, 8, 2, 2.4], [1.7, 4.6, -3, 3]], .7);
      const u = ease.inOut(tramo(t, 0, dur)); esc.camara = {pos: V(lerp(70, 46, u), lerp(96, 74, u), lerp(372, 322, u)).add(temblor(t, .3 + 1.1 * k)), mira: V(0, lerp(148, 108, u), 0), fov: 54, cy: 1050, lente: .1, cerca: 1, lejos: 4000, foco: 330}; centro.set(0, 70, 90); caja = 300;
    },
    // pregunta final: la misma montaña, ya bajo la nieve; el volcán queda a la derecha
    final(t) {
      aire(NEVADO); uT.linea.value = -300; uT.calor.value = .42; const E = marca(b, 'erup', 6), F = marca(b, 'frio', 7), pu = suave(t, E - .1, E + .25) * (1 - suave(t, F, F + .9)), fr = suave(t, F - .1, F + .8); ce.colores([.16, .16, .18], [.62, .64, .70]);
      const H = 10.5 + t * .22; ce.columna({base: boca, S: 8.5, H: H + 1.5, ancho: .25, curva: .86, cabeza: 1.18, fase: t * .85 + pu * .6, densidad: 4.6, viento: [.026, -.006]}); ce.brasa(.75 + 2.6 * pu, 2.4 + pu * 2, 1); w.lumbre.intensity = 260 + 1500 * pu; bombas(t - E + .45, 25, pu > .01 ? 1 : 0); rayos(t, [[E + .12, 5, 1.2, 2], [E + .6, 7, 2.4, 2]], .8); uT.calor.value = .42 + .5 * pu;
      const u = tramo(t, 0, dur); esc.camara = {pos: V(lerp(-64, -30, u), lerp(47, 60, u), lerp(384, 350, u)), mira: V(lerp(-46, -40, u), lerp(118, 122, u), 0), fov: 52, cy: 985, lente: .16, cerca: 1, lejos: 4000, foco: 300}; nieva(t, orientar(esc.camara), .75 + .6 * fr); centro.set(0, 70, 120); caja = 300;
    },
  };
  esc.actualizar = t => { limpio(t); if (plano !== 'erupcion') bombas(t, 25, 0); PLANOS[plano](t); w.caja3(w.sol, caja); w.caja3(w.cieloL, caja); };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.sol, dirSol, .008, p, centro, caja * 4); const c0 = w.cieloL.color.clone(); cielo(w.cieloL, i, (d, c) => c.copy(c0), centro, caja * 4); };
  return esc;
}

// ================================================================ mundo 2: la columna completa, a escala (1 unidad = 1 km)
let V2 = null;
const CIELO2 = `varying vec3 d; uniform vec3 sol; uniform float t, alto; ${RUIDO}
  vec3 aire(float y, float c){ vec3 k=mix(vec3(.92,.80,.72),vec3(.40,.60,.92),smoothstep(0.,.09,y)); k=mix(k,vec3(.085,.19,.50),smoothstep(.05,.30,y)); k=mix(k,vec3(.010,.022,.075),smoothstep(.20,.62,y)); return k+vec3(1.2,.75,.4)*pow(c,6.)*.35*(1.-smoothstep(.0,.4,y)); }
  void main(){ vec3 v=normalize(d); float c=max(dot(v,sol),0.), R=6371., hz=-sqrt(2.*alto/R); vec3 k;
    if (v.y>hz) k=aire(v.y-hz,c); else { float lh=length(v.xz), A=lh*lh/(2.*R), B=v.y, D=B*B-4.*A*alto, s=D>0.?(-B-sqrt(D))/(2.*A):2.*alto/max(-v.y,.001); vec2 p=v.xz*s; float dist=length(p);
      vec3 mar=mix(vec3(.010,.055,.115),vec3(.02,.12,.19),f2(p*.02)); mar+=vec3(1.,.8,.55)*pow(max(dot(reflect(v,normalize(vec3((n2(p*.9)-.5)*.22,1.,(n2(p*.9+9.)-.5)*.22))),sol),0.),20.)*.5;
      float nu=smoothstep(.47,.72,f2(p*.055+vec2(t*.01,1.7))*.75+f2(p*.24)*.28), so=smoothstep(.47,.72,f2((p+sol.xz*3.2)*.055+vec2(t*.01,1.7))*.75+f2((p+sol.xz*3.2)*.24)*.28); mar*=1.-so*.5; float bo=f2(p*.5+3.); k=mix(mar,mix(vec3(.50,.56,.70),vec3(1.22,1.08,.95),clamp(nu*1.1-so*.45+bo*.35,0.,1.)),nu*.95);
      float sh=length((p-sol.xz*-14.)*vec2(.9,.6)); k*=1.-.42*(1.-smoothstep(4.,17.,sh)); k=mix(k,aire(.004,c),1.-exp(-dist*.0042)); }
    gl_FragColor=vec4(k,1.); }`;
function mundoColumna() {
  if (V2) return V2;
  const scene = new THREE.Scene(), uC = {sol: {value: V(0, 1, 0)}, t: {value: 0}, alto: {value: 12}}; scene.add(domo(CIELO2, uC)); scene.fog = new THREE.FogExp2(0xb9b6bf, .0042);
  const T = terreno({tam: 46, n: 300, gotas: 26000, pasos: 46, fuerza: .3, semilla: 3, suave: 3, f: (x, z) => { const d = Math.hypot(x, z), q = d * (1 + .5 * (fbm(x * .12 + 4, z * .12, 2, 4) - .5)); return 2.9 * Math.pow(Math.max(0, 1 - q / 17), 2.2) + fbm(x * .35, z * .35, 6, 4) * .7 * (1 - suave(q, 12, 19)) - .55 * suave(q, 13, 20); }});
  const verde = new THREE.Color(.05, .075, .03), arena = new THREE.Color(.35, .31, .25);
  const isla = malla(mallaTerreno(T, {n: 300, color: (x, y, z, ny, ag, c) => { c.setRGB(.075, .062, .055).lerp(verde, suave(ny, .8, .95) * (1 - suave(y, .5, 1.3))).lerp(arena, 1 - suave(y, .0, .07)); }}), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95})); isla.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vY = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vY;').replace('void main() {', 'void main() {\n if (vY < .02) discard;'); }; scene.add(isla);
  // avión de pasajeros genérico (agrandado para que se vea) con su estela
  const av = new THREE.Group(), bl = new THREE.MeshStandardMaterial({color: 0xf4f5f7, roughness: .4, side: THREE.DoubleSide, emissive: 0x8fa6c8, emissiveIntensity: .4, fog: false});
  const ala = (x0, z0, x1, z1, c0, c1, y0 = 0, y1 = 0) => { const g = new THREE.BufferGeometry(), e = .02, P = [[x0, y0, z0], [x0 - c0, y0, z0], [x1 - c1, y1, z1], [x1, y1, z1]], v = []; for (const s of [e, -e]) for (const p of P) v.push(p[0], p[1] + s, p[2]); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]); const q = g.toNonIndexed(); q.computeVertexNormals(); return q; };
  const fu = new THREE.CapsuleGeometry(.13, 2.2, 8, 20); fu.rotateZ(PI / 2); const timon = ala(-.75, 0, -1.2, .55, .42, .2); timon.rotateX(-PI / 2);
  const gs = [fu.toNonIndexed(), ala(.35, .05, -.55, 1.45, .62, .22, 0, .12), ala(.35, -.05, -.55, -1.45, .62, .22, 0, .12), ala(-.85, .04, -1.2, .5, .3, .14, .05, .08), ala(-.85, -.04, -1.2, -.5, .3, .14, .05, .08), timon]; gs.forEach(g => g.deleteAttribute('uv')); av.add(malla(mergeGeometries(gs), bl, {sombra: false}));
  [-.5, .5].forEach(z => { const m = malla(new THREE.CapsuleGeometry(.075, .3, 6, 14), bl, {sombra: false}); m.rotation.z = PI / 2; m.position.set(.12, -.1, z); av.add(m);
    const e = new THREE.Mesh(new THREE.PlaneGeometry(30, .16).translate(-15.4, 0, 0), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; void main(){ gl_FragColor = vec4(vec3(1.1,1.08,1.05), q.x*.8*smoothstep(0.,.4,q.y)*(1.-smoothstep(.6,1.,q.y))); }'})); e.rotation.x = -PI / 2 + .5; e.position.z = z; av.add(e); }); scene.add(av);
  // regla: tres tramos iguales, uno por cada «avión»
  const regla = new THREE.Group(), barra = (a, b2, c) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b2, c), new THREE.MeshBasicMaterial({color: 0xffffff, fog: false})); m.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n gl_Position.z = -gl_Position.w*.9995;'); }; m.renderOrder = 5; regla.add(m); return m; };
  const tramos = [0, 1, 2].map(() => barra(.42, 1, .42)), topes = [0, 1, 2, 3].map(i => { const m = barra(i % 3 ? 2 : 3.2, .3, .42); m.position.y = i * 35 / 3; return m; }); scene.add(regla);
  const sol = luzConSombra(scene, 0xffe0bd, 4, 22, 2048, -.0003), cieloL = luzConSombra(scene, 0xa9c4ea, 1.4, 22, 1024, -.0004);
  return V2 = {scene, uC, av, regla, tramos, topes, sol, cieloL, ce: ceniza({})};
}
function columna(motor, b) {
  const w = mundoColumna(), esc = esc0(w.scene), dur = b.dur, sol = V(-.82, .36, .44).normalize(), {ce} = w; esc.volumen = ce; esc.exposicion = .95;
  const L1 = marca(b, 'l0', 1.4), TR = marca(b, 'triple', 3), AV = marca(b, 'avion', 4.4), K = .9, base = V(0, 2.2, 0), amb = new THREE.Color(1.5, .70, .10), bco = new THREE.Color(.95, .98, 1.05), TRA = 35 / 3;
  esc.actualizar = t => {
    w.uC.t.value = t; w.uC.sol.value.copy(sol); ce.limpiar(); ce.tiempo(t); ce.paso(.5); ce.luz(sol, [3.3, 2.6, 1.95], [.36, .46, .66]); ce.niebla([.62, .63, .70], .0022);
    const techo = b.plano === 'techo', u = techo ? 1 : ease.inOut(tramo(t, 0, L1 + 1.15)), H = lerp(11, 36.4, u) + (techo ? .25 * t : 0), pq = techo ? 3.2 + t : Math.max(0, t - L1 - .2);
    ce.colores([.085, .070, .062], techo ? [.41, .345, .205] : [.31, .28, .26]); if (techo) { ce.luz(sol, [3.3, 2.6, 1.75], [.17, .23, .38]); ce.niebla([.50, .53, .62], .0011); }
    ce.columna({base, S: K, H, ancho: .085, curva: .98, cabeza: 1.45, fase: t * 3.1 + (techo ? 16 : 0), densidad: 4.2, paraguas: pq > 0 ? {y: 28, r: 4 + (techo ? 30 : 21) * (1 - Math.exp(-pq * .55)), grueso: 4.2} : null}); ce.brasa(1.6, 1.6, 1);
    w.regla.visible = w.av.visible = !techo;
    if (techo) { const q = ease.inOut(tramo(t, -.3, dur + .3)), a = lerp(.55, .15, q), D = lerp(92, 74, q); esc.camara = {pos: V(Math.sin(a) * D, lerp(50, 66, q), Math.cos(a) * D), mira: V(0, 27, 0), fov: 52, cy: 1040, lente: .03, cerca: .5, lejos: 3000}; w.uC.alto.value = esc.camara.pos.y; return; }
    const hh = 35 * ease.out(tramo(t, .25, L1 + 1.0)); w.regla.position.set(-17.5, 0, 4);
    w.tramos.forEach((m, i) => { const a = i * TRA, h = clamp(hh - a, .001, TRA - .5), T0 = TR + i * .24, on = suave(t, T0, T0 + .14), ll = on * (1 + 1.1 * Math.exp(-Math.max(0, t - T0) * 4)); m.scale.y = h; m.position.y = a + .25 + h / 2; m.visible = hh > a; m.material.color.copy(bco).lerp(amb, on).multiplyScalar(t > TR - .05 ? .8 + ll * .4 : 1); });
    w.topes.forEach((m, i) => { m.visible = hh >= i * TRA - .1; m.material.color.copy(i % 3 ? bco : amb); });
    w.av.visible = t > TR - .6; w.av.position.set(-4.5 + (t - AV) * 5.2, TRA, 14); w.av.scale.setScalar(2.1); w.av.rotation.set(.16, -.24, 0);
    const c = ease.inOut(tramo(t, 0, dur)); esc.camara = {pos: V(lerp(-13, 6, c), lerp(6, 15, c), lerp(97, 103, c)), mira: V(0, lerp(17, 17.5, c), 0), fov: 51, cy: lerp(1085, 1125, c), lente: .03, cerca: .5, lejos: 3000, horizontal: {acerca: 1.45, cx: 1360, cy: 530}}; w.uC.alto.value = esc.camara.pos.y;
  };
  esc.anclas = {avion: () => V(.4, .25, 0).applyEuler(w.av.rotation).multiplyScalar(2.1).add(w.av.position)};
  const ctr = V(0, 1, 0); esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.sol, sol, .008, p, ctr, 90); cielo(w.cieloL, i, (d, c) => c.setRGB(.6, .75, 1), ctr, 90); };
  return esc;
}

// ================================================================ mundo 3: el globo (radio = 1)
let V3 = null;
const FOCO = [51.4, 157.2];          // sur de Kamchatka: de ahí es una de las 11 erupciones más grandes del estudio
// volcanes de la orilla del Pacífico (latitud, longitud) para «¿podría pasar hoy?»
const FUEGO = [[19, -98.6], [19.5, -103.6], [14.5, -90.9], [12.7, -87], [10.5, -84.7], [46.2, -122.2], [46.9, -121.8], [41.4, -122.2], [58.3, -155], [56.9, -158.2], [53.4, -168.1], [51.4, 157.2], [56, 160.6], [43.4, 145], [35.4, 138.7], [31.6, 130.7], [15.1, 120.4], [13.3, 123.7], [-.7, -78.4], [-2, -78.3], [-16.4, -71.4], [-23.4, -67.7], [-39.4, -71.9], [-38.7, -71.7], [4.9, -75.3], [-8.3, 115.5], [-8.2, 118], [-4.3, 152.2], [-39.3, 175.6]];
function mundoGlobo() {
  if (V3) return V3;
  const scene = new THREE.Scene(), g = crearGlobo(); scene.add(g.domo, g.tapon);
  const suma = {transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}, NR = 150, inst = (geo, op, n) => { const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({color: 0xffffff, ...op}), n); m.frustumCulled = false; scene.add(m); return m; };
  const rayos = inst(new THREE.CapsuleGeometry(.0028, 1, 3, 8), suma, NR * 2), r = azar(8), rr = Array.from({length: NR}, () => ({a: r(), b: r(), f: r(), v: .85 + r() * .4, s: r()}));
  const puntos = inst(new THREE.SphereGeometry(1, 20, 14), {}, FUEGO.length), aros = inst(new THREE.RingGeometry(.82, 1, 48), {...suma, side: THREE.DoubleSide}, FUEGO.length);
  return V3 = {scene, g, rayos, rr, puntos, aros};
}
function globo(motor, b) {
  const w = mundoGlobo(), esc = esc0(w.scene), {u} = w.g, dur = b.dur, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), foco = enGlobo(...FOCO), UNO = V(1, 1, 1), Z = V(0, 0, 1);
  esc.subtiempos = 6; esc.obturador = .25; esc.vineta = .3; esc.luces = () => {}; esc.bloom = {fuerza: .34, radio: .7, umbral: 1.1};
  const vista = (lat, lon, D, o = {}) => { const p = enGlobo(lat, lon, D); u.ojo.value.copy(p); esc.camara = {pos: p, mira: V(0, 0, 0), fov: 40, cy: 1010, lente: 0, cerca: .05, lejos: 60, ...o}; };
  // luz del Sol como trazos: llegan, pegan en la neblina y una parte rebota
  const trazos = (t, sol, f, rebote = .75, radio = 1.03) => {
    w.rayos.visible = f > 0; if (!f) return; const T1 = V(0, 1, 0).cross(sol).normalize(), B1 = sol.clone().cross(T1), L = .16;
    const pon = (j, a, dir, e) => { if (e <= .01) M.makeScale(0, 0, 0); else { Q.setFromUnitVectors(ARR, dir); M.compose(a, Q, V(1, L, 1)); } w.rayos.setMatrixAt(j, M); w.rayos.setColorAt(j, new THREE.Color(e, .74 * e, .34 * e)); };
    w.rr.forEach((q, i) => { const R0 = Math.sqrt(q.a) * .97, an = q.b * PI * 2, golpe = T1.clone().multiplyScalar(Math.cos(an) * R0).addScaledVector(B1, Math.sin(an) * R0).addScaledVector(sol, Math.sqrt(Math.max(0, radio * radio - R0 * R0))), n = golpe.clone().normalize(), ref = sol.clone().negate().reflect(n).normalize(), k = (t * q.v * .62 + q.f) % 1, ida = k / .5, vu = (k - .5) / .5;
      pon(i * 2, golpe.clone().addScaledVector(sol, Math.max(L / 2, 1.5 * (1 - ida))), sol, ida < 1 ? f * 2.1 * suave(ida, 0, .35) : 0);
      pon(i * 2 + 1, golpe.clone().addScaledVector(ref, L / 2 + Math.max(0, vu) * 1.2), ref, vu > 0 && q.s < rebote ? f * 3 * (1 - suave(vu, .45, 1)) : 0); });
    w.rayos.instanceMatrix.needsUpdate = true; w.rayos.instanceColor.needsUpdate = true; };
  const PLANOS = {
    // la nube del volcán se vuelve neblina clara y el viento la lleva hasta cerrar la vuelta
    neblina(t) {
      const N = marca(b, 'nace', 1.4), G = marca(b, 'vuelta', 2.9), Rf = marca(b, 'refleja', 4.2), k = ease.inOut(tramo(t, .1, dur)); u.azufre.value = suave(t, N - .7, N + .3); u.frente.value = .25 + 6.3 * ease.inOut(tramo(t, N - .6, Rf + .9)); u.pluma.value = .035 + .085 * suave(t, -.4, N + .5); u.nube0.value = 1 - suave(t, G - .3, G + 1.0); u.hielo.value = 80; u.nieve.value = 70;
      const lon = 157 + lerp(-4, 152, ease.inOut(tramo(t, .5, dur + .4))); vista(lerp(38, 27, k), lon, lerp(2.35, 5.45, ease.inOut(tramo(t, .4, Rf + .2))), {cy: lerp(1060, 1010, k), horizontal: {cx: 1310}}); u.sol.value.copy(enGlobo(22, lon - 38)); trazos(t, u.sol.value, suave(t, Rf - .35, Rf + .1));
    },
    // el hielo marino del Ártico avanza hacia el sur
    artico(t) {
      const C = marca(b, 'crece', 1.2), k = ease.inOut(tramo(t, 0, dur)), g = ease.inOut(tramo(t, C - .35, dur + .15)); u.azufre.value = .55; u.frente.value = 7; u.hielo.value = lerp(84, 64, g); u.nieve.value = lerp(71, 58, g); u.nubes.value = .55;
      vista(lerp(60, 66, k), lerp(-58, -26, k), lerp(4.1, 3.75, k), {cy: 1070, horizontal: {acerca: 1.08, cx: 1300}}); u.sol.value.copy(enGlobo(32, lerp(-110, -82, k))); u.expo.value = lerp(1.02, .95, k);
    },
    // hoy: América de noche y los volcanes de la orilla del Pacífico
    hoy(t) {
      const P = marca(b, 'pulso', .7), k = ease.inOut(tramo(t, 0, dur)); u.hielo.value = 79; u.nieve.value = 68; u.nubes.value = .6; vista(lerp(16, 24, k), lerp(-76, -97, k), lerp(4.3, 3.6, k), {cy: 1040, horizontal: {acerca: 1.08, cx: 1340}}); u.sol.value.copy(enGlobo(8, lerp(14, 0, k))); w.puntos.visible = w.aros.visible = true;
      FUEGO.forEach(([la, lo], i) => { const e = t - P - (i % 9) * .1, a = suave(e, 0, .25), n = enGlobo(la, lo, 1.006), fa = ((e * .8) % 1 + 1) % 1, z = (1 - fa) * 1.6 * a; M.compose(n, Q.identity(), UNO.clone().multiplyScalar(.0105 * a + 1e-5)); w.puntos.setMatrixAt(i, M); w.puntos.setColorAt(i, new THREE.Color(3.6, .62, .06)); Q.setFromUnitVectors(Z, n.clone().normalize()); M.compose(n, Q, UNO.clone().multiplyScalar(e > 0 ? .012 + fa * .06 : 1e-5)); w.aros.setMatrixAt(i, M); w.aros.setColorAt(i, new THREE.Color(z, z * .3, z * .04)); });
      for (const m of [w.puntos, w.aros]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    },
  };
  esc.actualizar = t => { u.t.value = t; u.expo.value = u.nube0.value = u.nubes.value = u.luces.value = 1; u.azufre.value = u.pluma.value = 0; w.rayos.visible = w.puntos.visible = w.aros.visible = false; u.foco.value.copy(foco); PLANOS[b.plano](t); };
  return esc;
}

// ================================================================ mundo 4: hielo y nieve (metros)

let V4 = null;
function mundoBanquisa({renderer}) {
  if (V4) return V4; const scene = new THREE.Scene(), sol = V(.46, .26, -.85).normalize(), cen = [.07, .18, .42], baj = [.58, .50, .50], c = cieloFrio(sol, cen, baj, [1.5, 1.0, .62]); scene.add(c.m); scene.fog = new THREE.FogExp2(0x9a8c92, .0030); const env = ambiente4(renderer, sol, cen, baj, [.10, .16, .22]), r = azar(41);
  const olas = relieve(512, 9, 4, 5.5); olas.repeat.set(70, 70); const mar = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-PI / 2), new THREE.MeshStandardMaterial({color: 0x0a2b3d, roughness: .30, metalness: 0, envMap: env, envMapIntensity: .9, bumpMap: olas, bumpScale: 5})); mar.position.set(0, 0, -600); mar.receiveShadow = true; scene.add(mar);
  // placas: un mosaico de Voronoi; cada placa crece desde su centro hasta tocar a las vecinas
  const A = 150, L = 250, paso = 7.4, pts = []; for (let z = 0; z < L; z += paso) for (let x = -A / 2; x < A / 2; x += paso) pts.push([x + (r() - .5) * paso * .95, -z + (r() - .5) * paso * .95]);
  const P = [], N = [], Cc = [], Col = []; const tri = (a, b2, c2, o, f, k) => { const n = b2.clone().sub(a).cross(c2.clone().sub(a)).normalize(); [a, b2, c2].forEach(q => { P.push(q.x, q.y, q.z); N.push(n.x, n.y, n.z); Cc.push(o[0], o[1], f); Col.push(...k); }); };
  pts.forEach((o, i) => { let po = [[-8, -8], [8, -8], [8, 8], [-8, 8]]; for (const q of pts) { const dx = q[0] - o[0], dz = q[1] - o[1], d2 = dx * dx + dz * dz; if (q === o || d2 > 330) continue; const out = []; for (let k = 0; k < po.length; k++) { const a = po[k], b2 = po[(k + 1) % po.length], fa = a[0] * dx + a[1] * dz - d2 / 2, fb = b2[0] * dx + b2[1] * dz - d2 / 2; if (fa <= 0) out.push(a); if (fa * fb < 0) { const u = fa / (fa - fb); out.push([a[0] + (b2[0] - a[0]) * u, a[1] + (b2[1] - a[1]) * u]); } } po = out; if (po.length < 3) return; }
    for (let k = 0; k < 2; k++) { const q = []; po.forEach((a, j) => { const b2 = po[(j + 1) % po.length]; q.push([a[0] * .78 + b2[0] * .22, a[1] * .78 + b2[1] * .22], [a[0] * .22 + b2[0] * .78, a[1] * .22 + b2[1] * .78]); }); po = q; }
    const h = .42 + r() * .5, f = r(), n = po.length, an = po.map(([x, z]) => 1 + (fbm((o[0] + x) * .6, (o[1] + z) * .6, 3, 3) - .5) * .10), q = (s, y) => po.map(([x, z], j) => V(x * s * an[j], y, z * s * an[j])), t0 = q(.93, h), t1 = q(.985, h - .16), t2 = q(.95, -.5), m = q(.5, h + .10 + r() * .12), ce0 = V(0, h + .12, 0), bl = [.88, .93, 1], az = [.30, .62, .80];
    for (let j = 0; j < n; j++) { const k = (j + 1) % n; tri(ce0, m[k], m[j], o, f, bl); tri(m[j], m[k], t0[k], o, f, bl); tri(m[j], t0[k], t0[j], o, f, bl); tri(t0[j], t0[k], t1[k], o, f, bl); tri(t0[j], t1[k], t1[j], o, f, bl); tri(t1[j], t1[k], t2[k], o, f, az); tri(t1[j], t2[k], t2[j], o, f, az); } });
  const g = new THREE.BufferGeometry(); [['position', P], ['normal', N], ['cen', Cc], ['color', Col]].forEach(([k, a]) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3))); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.length / 3 * 2, 2)); const U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, P[i * 3] + Cc[i * 3], P[i * 3 + 2] + Cc[i * 3 + 1]);
  const uG = {crece: {value: 0}, t: {value: 0}}, mat = matNieve({vertexColors: true, color: 0xffffff, envMap: env, envMapIntensity: .55, roughness: .5, rep: .3, bumpScale: 2.2}); mat.onBeforeCompile = s => { Object.assign(s.uniforms, uG); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cen; uniform float crece, t;').replace('#include <begin_vertex>', '#include <begin_vertex>\n float e1 = cen.z*.55, sc = mix(.10, 1.0, smoothstep(e1, e1+.45, crece)); transformed.xz = cen.xy + transformed.xz*sc; transformed.y = transformed.y*(.4+.6*sc) + .05*sin(t*1.3 + cen.x*.3 + cen.y*.2)*(1.2-crece);'); };
  const placas = new THREE.Mesh(g, mat); placas.frustumCulled = false; placas.receiveShadow = true; placas.position.z = 12; scene.add(placas);
  // témpanos a lo lejos
  for (let i = 0; i < 11; i++) { const q = new THREE.IcosahedronGeometry(1, 5), p = q.attributes.position, sx = 12 + r() * 26, sy = 8 + r() * 20; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), e = 1 + (Math.abs(fbm(x * 2 + i * 7, y * 2, z * 2, 4) - .5) * 2 - .3) * .75; p.setXYZ(k, x * e * sx, Math.max(-.3, y * e) * sy, z * e * sx * .7); } q.computeVertexNormals(); const m = malla(q, matNieve({color: 0xcfe2f2, envMap: env, envMapIntensity: .7}), {sombra: false}); m.position.set((r() - .5) * 420, -1, -190 - r() * 260); scene.add(m); }
  const NR = 90, rayos = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.035, 1, 3, 8), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false}), NR * 2); rayos.frustumCulled = false; scene.add(rayos); const rr = Array.from({length: NR}, () => ({x: (r() - .5) * 46, z: -6 - r() * 70, f: r(), v: .9 + r() * .4, a: (r() - .5) * .5}));
  const lz = luzConSombra(scene, 0xffcf9c, 2.6, 40, 2048), ci = luzConSombra(scene, 0xa8c6f0, 1.25, 40, 1024); return V4 = {scene, sol, c, uG, olas, rayos, rr, lz, ci};
}
function blanco(motor, b) {
  const w = mundoBanquisa(motor), esc = esc0(w.scene), dur = b.dur, Rf = marca(b, 'refleja', 1.3), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); esc.exposicion = .95; esc.bloom = {fuerza: .26, radio: .6, umbral: 1.5};
  esc.actualizar = t => { w.c.u.t.value = t; w.uG.t.value = t; w.uG.crece.value = lerp(.30, 1.02, ease.inOut(tramo(t, -.3, dur - .25))); w.olas.offset.set(t * .10, t * .16); const u = ease.inOut(tramo(t, 0, dur)), f = suave(t, Rf - .3, Rf + .15);
    w.rayos.visible = f > 0; if (f) { const L = 3.2, ida = w.sol, vu = V(-.1, .55, .82).normalize(); w.rr.forEach((q, i) => { const k = (t * q.v * .95 + q.f) % 1, a = V(q.x, .7, q.z), re = vu.clone().add(V(q.a, 0, 0)).normalize(), i1 = k / .45, i2 = (k - .45) / .55; const pon = (j, p, dir, e) => { if (e <= .01) M.makeScale(0, 0, 0); else { Q.setFromUnitVectors(ARR, dir); M.compose(p, Q, V(1, L, 1)); } w.rayos.setMatrixAt(j, M); w.rayos.setColorAt(j, new THREE.Color(e, .76 * e, .40 * e)); };
      pon(i * 2, a.clone().addScaledVector(ida, L / 2 + Math.max(0, 1 - i1) * 34), ida, i1 < 1 ? f * 1.3 * suave(i1, 0, .5) : 0); pon(i * 2 + 1, a.clone().addScaledVector(re, L / 2 + Math.max(0, i2) * 26), re, i2 > 0 ? f * 2.6 * (1 - suave(i2, .35, 1)) : 0); }); w.rayos.instanceMatrix.needsUpdate = true; w.rayos.instanceColor.needsUpdate = true; }
    esc.camara = {pos: V(lerp(-2.4, 2.2, u), lerp(5.2, 9.5, u), lerp(16, 8, u)), mira: V(lerp(-3, 0, u), lerp(2.4, .5, u), -32), fov: 60, cy: 1010, lente: .05, foco: 24, cerca: .2, lejos: 2000}; };
  const ctr = V(0, 0, -18); esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .01, p, ctr, 160); cielo(w.ci, i, (d, c) => c.setRGB(.6, .78, 1), ctr, 160); }; return esc;
}

// ---------------------------------------------------------------- la bola de nieve que crece al rodar
let V5 = null; const PEND = .40;
const loma = (x, z) => -x * PEND + (fbm(x * .05 + 3, z * .05, 4, 4) - .5) * 3.4 * suave(Math.abs(z), 3, 16) + (fbm(x * .4, z * .4, 7, 3) - .5) * .22 + Math.pow(Math.max(0, -z - 10) / 60, 1.6) * 22;
function mundoBola({renderer}) {
  if (V5) return V5; const scene = new THREE.Scene(), sol = V(-.62, .44, .42).normalize(), cen = [.07, .20, .50], baj = [.52, .66, .86], c = cieloFrio(sol, cen, baj, [1.0, .8, .6]); scene.add(c.m); scene.fog = new THREE.FogExp2(0x9fb8dc, .0042); const r = azar(52), uB = {bx: {value: 0}, br: {value: 1}};
  const g = new THREE.PlaneGeometry(260, 150, 640, 380); g.rotateX(-PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = p.getZ(i) / 75, z = Math.sign(u) * Math.pow(Math.abs(u), 1.9) * 75 - 18 * Math.abs(u); p.setXYZ(i, x, loma(x, z), z); uv.setXY(i, x, z); } g.computeVertexNormals();
  const radioEn = 'float rEn(float x){ return .30 + 1.75*pow(clamp((x+9.)/30., 0., 1.), .8); } float surco(vec2 q){ float a = rEn(q.x)*.62, e = abs(q.y)/a; return (e < 1. ? -.20*a*(1.-e*e) : 0.) + .13*a*exp(-pow((e-1.18)/.22, 2.)); }';
  const mat = matNieve({rep: .22, bumpScale: 2.6}); mat.onBeforeCompile = s => { Object.assign(s.uniforms, uB); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float bx, br; varying vec2 vQ; ${radioEn}`).replace('#include <begin_vertex>', '#include <begin_vertex>\n vQ = position.xz; transformed.y += surco(position.xz)*step(position.x, bx)*smoothstep(-9.5,-8.,position.x);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float bx, br; varying vec2 vQ; ${radioEn}`).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n float en = step(vQ.x, bx)*smoothstep(-9.5,-8.,vQ.x), gz = (surco(vQ+vec2(0.,.03))-surco(vQ-vec2(0.,.03)))/.06*en; normal = normalize(normal + (viewMatrix*vec4(0.,0.,-gz*.7,0.)).xyz);').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= 1. - .16*en0(vQ);').replace('void main() {', 'float en0(vec2 q){ return step(q.x,bx)*smoothstep(-9.5,-8.,q.x)*(1.-smoothstep(.75,1.05,abs(q.y)/(rEn(q.x)*.62))); }\nvoid main() {'); };
  const nieve = malla(g, mat); scene.add(nieve);
  const bola = malla(new THREE.IcosahedronGeometry(1, 40), matNieve({color: 0xf2f6fc, rep: 1.6, bumpScale: 5})); { const q = bola.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const v = V(q.getX(i), q.getY(i), q.getZ(i)).normalize(), e = 1 + (fbm(v.x * 2.2 + 4, v.y * 2.2, v.z * 2.2, 4) - .5) * .26 + Math.max(0, fbm(v.x * 7, v.y * 7, v.z * 7 + 3, 3) - .52) * .34; q.setXYZ(i, v.x * e, v.y * e, v.z * e); } bola.geometry.computeVertexNormals(); } scene.add(bola);
  const NP = 1500, polvo = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({color: 0xf4f8ff, roughness: .8}), NP); polvo.castShadow = true; polvo.frustumCulled = false; scene.add(polvo); const pp = Array.from({length: NP}, (_, i) => ({t: -.6 + i / NP * 4.6, a: (r() - .5) * 2.2, v: 1.4 + r() * 3.2, u: 1.2 + r() * 3.4, s: .008 + Math.pow(r(), 4) * .060}));
  const arb = new THREE.InstancedMesh(pinoFino(), conNieve(new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .92}), .58), 420), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), co = new THREE.Color(); let k = 0; while (k < 420) { const x = -70 + r() * 190, z = -15 - Math.pow(r(), .7) * 62; if (fbm(x * .04, z * .04, 3, 3) < .42) { if (r() > .02) continue; } const s = 6 + r() * 6; M.compose(V(x, loma(x, z) - .25, z), Q.setFromAxisAngle(ARR, r() * 6), V(s * .85, s, s * .85)); arb.setMatrixAt(k, M); const m = r(); co.setRGB(.035 + m * .03, .065 + m * .04, .045 + m * .03); arb.setColorAt(k++, co); } arb.castShadow = arb.receiveShadow = true; arb.frustumCulled = false; scene.add(arb);
  const picos = terreno({tam: 900, n: 300, gotas: 30000, semilla: 9, suave: 3, f: (x, z) => Math.pow(1 - Math.abs(fbm(x * .0052 + 2, z * .0052, 3, 5) * 2 - 1), 2.4) * 260}), roca = new THREE.Color(.16, .18, .22), blc = new THREE.Color(.82, .88, .97), pm = malla(mallaTerreno(picos, {n: 300, color: (x, y, z, ny, ag, c2) => c2.copy(roca).lerp(blc, suave(ny, .55, .72))}), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .9}), {sombra: false}); pm.position.set(120, -190, -560); scene.add(pm);
  const lz = luzConSombra(scene, 0xffe3c2, 3.7, 16, 2048, -.0004), ci = luzConSombra(scene, 0x9fc0f2, 1.7, 16, 1024, -.0005); return V5 = {scene, sol, c, uB, bola, polvo, pp, lz, ci};
}
function bolaNieve(motor, b) {
  const w = mundoBola(motor), esc = esc0(w.scene), dur = b.dur, M = new THREE.Matrix4(), ctr = V(0, 0, 0), inc = Math.atan(PEND); esc.obturador = .35;
  const rEn = x => .30 + 1.75 * Math.pow(clamp((x + 9) / 30), .8), xEn = t => -8.2 + 4.2 * t + 1.35 * t * t; const Nn = V(Math.sin(inc), Math.cos(inc), 0);
  esc.actualizar = t => { w.c.u.t.value = t; const x = xEn(t), r = rEn(x); let g = 0; for (let i = 0; i < 40; i++) { const a = xEn(t * i / 40), c = xEn(t * (i + 1) / 40); g += (c - a) / Math.cos(inc) / rEn((a + c) / 2); }
    const c0 = V(x, loma(x, 0), 0).addScaledVector(Nn, r * .84); c0.y += .05 * r * Math.abs(Math.sin(t * 7)); w.bola.position.copy(c0); w.bola.scale.setScalar(r * .93); w.bola.rotation.set(.3 * Math.sin(t), 0, 0); w.bola.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -g)); w.uB.bx.value = x - r * .15; w.uB.br.value = r;
    w.pp.forEach((q, i) => { const e = t - q.t, xs = xEn(q.t), rs = rEn(xs); if (e < 0 || e > 1.1) { M.makeScale(0, 0, 0); } else { const px = xs - rs * .5 + (4.6 + q.v * .2 + q.t) * e * .72, pz = Math.sign(q.a) * rs * .5 + q.a * q.v * e * .8, py = loma(xs, 0) + q.u * e - 4.9 * e * e + .1; const s = q.s * (.6 + rs * .9) * (py < loma(px, pz) - .05 ? 0 : 1); M.makeScale(s, s, s); M.setPosition(px, py, pz); } w.polvo.setMatrixAt(i, M); }); w.polvo.instanceMatrix.needsUpdate = true;
    const u = ease.inOut(tramo(t, 0, dur)), D = lerp(5.2, 10.8, u); esc.camara = {pos: V(x + lerp(2.6, 5.4, u), loma(x, 0) + lerp(.9, 2.2, u) - lerp(.6, 1.2, u), D), mira: V(x - lerp(.3, .6, u), c0.y + lerp(.5, .9, u), 0), fov: 56, cy: 985, lente: .035, foco: D * .98, cerca: .1, lejos: 2500, giro: .05}; ctr.copy(c0); };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .012, p, ctr, 60); cielo(w.ci, i, (d, c) => c.setRGB(.6, .78, 1), ctr, 60); }; return esc;
}

// ---------------------------------------------------------------- el glaciar que baja por el valle
let V6 = null; const eje6 = z => Math.sin(z * .011 + .5) * 26 + Math.sin(z * .027) * 7, piso6 = z => Math.max(0, -z + 60) * .24 + Math.max(0, -z - 120) * .22;
function mundoGlaciar({renderer}) {
  if (V6) return V6; const scene = new THREE.Scene(), sol = V(-.26, .60, .76).normalize(), cen = [.10, .24, .54], baj = [.60, .68, .82], c = cieloFrio(sol, cen, baj, [1.2, .9, .62]); scene.add(c.m); scene.fog = new THREE.FogExp2(0x9fb2d0, .00085); const r = azar(63), env = ambiente4(renderer, sol, cen, baj, [.3, .32, .34]);
  const T = terreno({tam: 900, n: 460, gotas: 75000, pasos: 50, semilla: 21, suave: 4, f: (x, z) => { const d = Math.abs(x - eje6(z)), e = Math.max(0, d - 34); const lad = 250 * (1 - Math.exp(-Math.pow(e / 120, 1.45))), cr = Math.pow(1 - Math.abs(fbm(x * .0062 + 5, z * .0062, 4, 5) * 2 - 1), 2) * 190 * suave(e, 40, 190); return piso6(z) + lad * (.75 + .5 * fbm(x * .008, z * .008, 9, 3)) + cr + (fbm(x * .04, z * .04, 2, 4) - .5) * 5 * suave(e, -5, 30); }});
  const ro = new THREE.Color(.15, .135, .125), ro2 = new THREE.Color(.27, .24, .215), pa = new THREE.Color(.075, .09, .038), nv = new THREE.Color(.82, .88, .96); const bm = relieve(512, 14, 6, 3.4); bm.repeat.set(.05, .05);
  const monte = malla(mallaTerreno(T, {n: 560, denso: 1.25, cx: 0, cz: 60, detalle: 1.2, color: (x, y, z, ny, ag, k) => { const a = fbm(x * .05, z * .05, 9, 4), q = fbm(x * .4, z * .4, 2, 3); k.copy(ro).lerp(ro2, clamp(a * 1.5 - .3 + q * .4)).lerp(pa, suave(ny, .78, .93) * (1 - suave(y + a * 40, 40, 90)) * .9).lerp(nv, suave(y + a * 70, 128, 165) * suave(ny, .48, .66)); }}), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .94, bumpMap: bm, bumpScale: 8})); monte.frustumCulled = false; scene.add(monte);
  const uI = {zf: {value: 0}}, gi = new THREE.PlaneGeometry(2, 1, 150, 520), FOR = `uniform float zf; float vG0; ${RUIDO} float ejeZ(float z){ return sin(z*.011+.5)*26. + sin(z*.027)*7.; } float pisoZ(float z){ return max(0.,-z+60.)*.24 + max(0.,-z-120.)*.22; }
    vec3 hielo(vec2 q){ float bo = zf - 10.*q.x*q.x*q.x*q.x - 16.*q.x*q.x + (f2(vec2(q.x*4.,3.))-.5)*16., z = mix(-420., bo, 1.-pow(1.-q.y,1.35)), at = bo - z, w = 47. + 9.*sin(z*.02) - 12.*exp(-at/22.); float x = ejeZ(z) + q.x*w, e = sqrt(max(0.,1.-q.x*q.x*.96)), g = 30.*pow(clamp(at/75.,0.,1.),.42)*(.35+.65*e);
      float m = z - zf, ar = m + 13.*q.x*q.x; float gr = pow(abs(sin(ar*.21 + f2(vec2(q.x*5.,m*.05))*3.2)), .55); float se = f2(vec2(x*.16, m*.16)); vG0 = gr; g += (gr-.75)*3.6*(.3+.7*exp(-at/70.))*e*smoothstep(0.,9.,at) + (se-.5)*7.*exp(-at/55.)*smoothstep(0.,7.,at); return vec3(x, pisoZ(z) - 2.5 + g, z); }`;
  const mh = new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .5, envMap: env, envMapIntensity: .5, side: THREE.DoubleSide}); const inyecta = s => { Object.assign(s.uniforms, uI); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying float vA, vG; ${FOR}`).replace('#include <beginnormal_vertex>', 'vec2 q0 = vec2(position.x, position.y+.5); vec3 p0 = hielo(q0), pa = hielo(q0+vec2(.013,0.)), pb = hielo(q0+vec2(0.,.0022)); vec3 objectNormal = normalize(cross(pb-p0, pa-p0)); objectNormal *= sign(objectNormal.y+.0001);').replace('#include <begin_vertex>', 'vec3 transformed = p0; vP = p0; vA = zf - p0.z; hielo(q0); vG = vG0;'); };
  mh.onBeforeCompile = s => { inyecta(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; varying float vA, vG; uniform float zf; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n vec3 nw = inverseTransformDirection(normalize(vNormal), viewMatrix); float m = vP.z - zf, fi = f2(vec2(vP.x*.5, m*.5)), be = f2(vec2(vP.y*1.6 + fi*2., m*.07)); float gi = 1.-smoothstep(.0,.055,abs(f2(vec2(vP.x*.09,m*.30)+7.)-.5)), pl = smoothstep(.25,.66,abs(nw.y) + (fi-.5)*.4)*(1.-.75*gi)*smoothstep(.10,.55,vG+(fi-.5)*.3); diffuseColor.rgb = mix(mix(vec3(.05,.22,.38), vec3(.22,.47,.62), be), vec3(.50,.57,.67), pl); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17,.15,.14), smoothstep(.60,.74,f2(vec2(vP.x*.35, m*.035)+4.))*.45);'); }; mh.customProgramCacheKey = () => 'hielo6';
  { const q = gi.index.array; for (let i = 0; i < q.length; i += 3) { const a = q[i]; q[i] = q[i + 1]; q[i + 1] = a; } } const hielo = new THREE.Mesh(gi, mh); hielo.frustumCulled = false; hielo.castShadow = hielo.receiveShadow = true; const md = new THREE.MeshDepthMaterial(); md.onBeforeCompile = s => { inyecta(s); s.vertexShader = s.vertexShader.replace('vec3 transformed = p0; vP = p0; vA = zf - p0.z; hielo(q0); vG = vG0;', 'vec3 transformed = hielo(vec2(position.x, position.y+.5)); vP = transformed; vA = 0.;'); }; hielo.customDepthMaterial = md; scene.add(hielo);
  // rocas que empuja el frente (morrena) y bosque en el valle
  const roc = new THREE.IcosahedronGeometry(1, 2); { const p = roc.attributes.position; for (let i = 0; i < p.count; i++) { const e = 1 + (fbm(p.getX(i) * 1.6 + 5, p.getY(i) * 1.6, p.getZ(i) * 1.6, 3) - .5) * .9; p.setXYZ(i, p.getX(i) * e, p.getY(i) * e * .75, p.getZ(i) * e); } roc.computeVertexNormals(); }
  const NRo = 1500, rocas = new THREE.InstancedMesh(roc, new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .95}), NRo), ro3 = Array.from({length: NRo}, (_, i) => { const g = .88 + r() * .3; rocas.setColorAt(i, new THREE.Color(.17 * g, .15 * g, .135 * g)); const a = (r() + r()) / 2; return {u: (r() - .5) * 2, d: a * 17 - 4, h: (1 - Math.abs(a - .5) * 2) * 5 * r(), s: .5 + Math.pow(r(), 4) * 3.6, g: r() * 6.3, k: r() * 3}; }); rocas.castShadow = rocas.receiveShadow = true; rocas.frustumCulled = false; scene.add(rocas);
  const NA = 2600, arb = new THREE.InstancedMesh(pinoFino(8, 14), new THREE.MeshStandardMaterial({color: 0xffffff, roughness: .95}), NA), ar = []; for (let i = 0; i < 40000 && ar.length < NA; i++) { const z = -60 + r() * 330, x = eje6(z) + (r() - .5) * 250, d = Math.abs(x - eje6(z)), y = T.alto(x, z); if (y > 78 || fbm(x * .03, z * .03, 5, 3) < .40 || (z > 190 && d < 34)) continue; const g = .7 + r() * .6; arb.setColorAt(ar.length, new THREE.Color(.05 * g, .085 * g, .042 * g)); ar.push({x, y, z, s: 8 + r() * 9, d, g: r() * 6.3}); } arb.count = ar.length; arb.castShadow = arb.receiveShadow = true; arb.frustumCulled = false; scene.add(arb);
  const lz = luzConSombra(scene, 0xffe4c4, 4.5, 170, 4096, -.0003), ci = luzConSombra(scene, 0xaac6f2, 2.1, 170, 2048, -.0004); return V6 = {scene, sol, c, T, uI, rocas, ro3, arb, ar, lz, ci};
}
function glaciar(motor, b) {
  const w = mundoGlaciar(motor), esc = esc0(w.scene), dur = b.dur, Av = marca(b, 'avanza', .7), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ctr = V(0, 20, 60); esc.exposicion = 1.08;
  esc.actualizar = t => { w.c.u.t.value = t; const zf = -30 + 22 * t + 118 * ease.inOut(tramo(t, Av - .5, dur + .5)); w.uI.zf.value = zf;
    w.ro3.forEach((q, i) => { const z = zf - 26 * q.u * q.u + q.d, x = eje6(z) + q.u * 46, ro = zf * .05 * (1 + q.k * .3); M.compose(V(x, Math.max(piso6(z), w.T.suave(x, z) - 3) + q.h + q.s * .2, z), Q.setFromEuler(E.set(q.g + ro, q.g * 2, q.k)), V(q.s, q.s, q.s)); w.rocas.setMatrixAt(i, M); }); w.rocas.instanceMatrix.needsUpdate = true;
    w.ar.forEach((q, i) => { const fr = zf - 26 * Math.pow(q.d / 46, 2) + 11, e = q.d < 50 ? suave(fr, q.z - 5, q.z + 5) : 0; M.compose(V(q.x, q.y - .5 - e * 1.5, q.z + e * 3), Q.setFromEuler(E.set(e * 1.5, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(ARR, q.g)), V(q.s * .9, q.s, q.s * .9).multiplyScalar(e > .98 ? 0 : 1)); w.arb.setMatrixAt(i, M); }); w.arb.instanceMatrix.needsUpdate = true;
    const u = ease.inOut(tramo(t, 0, dur)); esc.camara = {pos: V(eje6(215) + lerp(34, 20, u), lerp(70, 54, u), lerp(246, 226, u)).add(temblor(t, .5)), mira: V(eje6(0) * .4 - 2, lerp(34, 30, u), 0), fov: 55, cy: 1100, lente: .12, foco: 170, cerca: 1, lejos: 3500}; };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.lz, w.sol, .008, p, ctr, 600); cielo(w.ci, i, (d, c) => c.setRGB(.6, .76, 1), ctr, 600); }; return esc;
}

// ---------------------------------------------------------------- 22 avances de glaciares; 18 coinciden con una erupción
let V7 = null;
function mundoCuenta({renderer}) {
  if (V7) return V7; const scene = new THREE.Scene(); scene.background = new THREE.Color(.006, .010, .018); scene.fog = new THREE.FogExp2(0x070b14, .016); const r = azar(72);
  const T = terreno({tam: 4.6, n: 170, gotas: 9000, pasos: 30, fuerza: .25, semilla: 4, suave: 2, f: (x, z) => { const d = Math.hypot(x, z), a = Math.atan2(z, x), q = d * (1 + .16 * (fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2, 3, 3) - .5)); let h = 2.1 * Math.pow(Math.max(0, 1 - q / 2.15), 1.55) + (fbm(x * 2.2, z * 2.2, 6, 4) - .5) * .22 * (1 - suave(q, 1.5, 2.1)); if (d < .24) h = Math.min(h, 1.62 - .25 * (1 - d / .24)); return h; }});
  const g = mallaTerreno(T, {n: 170, color: (x, y, z, ny, ag, c) => { const a = fbm(x * 3, z * 3, 9, 3); c.setRGB(.09, .085, .09).lerp(new THREE.Color(.80, .88, .98), suave(ny + (a - .5) * .4, .50, .68) * suave(Math.hypot(x, z), .2, .42)); }, extra: (x, y, z) => { const d = Math.hypot(x, z), a = Math.atan2(z, x); let m = d < .27 ? 1 : 0; for (const [a0, l] of [[1.3, 1.5], [2.2, 1.0], [.5, .9], [-1.4, 1.3]]) { const e = Math.abs(((a - a0 - .35 * (fbm(d * 3, a0, 2, 2) - .5) * 3 + PI * 3) % (2 * PI)) - PI) * d; m = Math.max(m, (1 - suave(e, .035, .085)) * (1 - suave(d, l * .6, l))); } return m; }});
  const ix = g.index.array, P = g.attributes.position, sal = []; for (let i = 0; i < ix.length; i += 3) if (Math.hypot(P.getX(ix[i]), P.getZ(ix[i])) < 2.12) sal.push(ix[i], ix[i + 1], ix[i + 2]); g.setIndex(sal);
  const lug = []; [3, 4, 4, 4, 4, 3].forEach((n, f) => { for (let i = 0; i < n; i++) lug.push([(i - (n - 1) / 2) * 4.75 + [0, 0, 1.2, -1.2, 0, 0][f], (f - 2.5) * 4.75]); }); const orden = lug.map((_, i) => i), sin = [4, 10, 12, 19];   // los 4 que no coinciden
  const prende = new THREE.InstancedBufferAttribute(new Float32Array(22), 1); g.setAttribute('prende', prende); const uL = {t: {value: 0}}, mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75});
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, uL); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float extra, prende; varying float vX, vK; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vX = extra; vK = prende; vL = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vX, vK; varying vec3 vL; uniform float t; ${RUIDO}`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float la = smoothstep(.25,.7,vX)*min(vK,1.), c1 = f2(vL.xz*7. - vec2(0.,t*1.2)); totalEmissiveRadiance += mix(vec3(1.,.09,.008), vec3(1.,.32,.04), c1)*la*(.5+c1*2.2)*(1.+max(0.,vK-1.)*2.5); totalEmissiveRadiance += vec3(1.,.20,.03)*min(vK,1.)*.55*exp(-length(vL.xz)*1.9)*(.4+.6*c1); totalEmissiveRadiance += vec3(.05,.16,.34)*(1.-min(vK,1.))*.10; diffuseColor.rgb *= 1.-la*.7;'); };
  const mon = new THREE.InstancedMesh(g, mat, 22), M = new THREE.Matrix4(), Q = new THREE.Quaternion(); lug.forEach(([x, z], i) => { M.compose(V(x, .16, z), Q.setFromAxisAngle(ARR, i * 1.7), V(1, 1, 1)); mon.setMatrixAt(i, M); }); mon.castShadow = mon.receiveShadow = true; mon.frustumCulled = false; scene.add(mon);
  const bg = new THREE.CylinderGeometry(2.18, 2.24, .3, 72), base = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({color: 0x161b24, roughness: .4, metalness: .5}), 22), an = new THREE.InstancedMesh(new THREE.TorusGeometry(2.26, .035, 8, 90).rotateX(PI / 2), new THREE.MeshBasicMaterial({color: 0xffffff}), 22); [base, an].forEach(o => { o.frustumCulled = false; scene.add(o); }); base.castShadow = base.receiveShadow = true; lug.forEach(([x, z], i) => { M.makeTranslation(x, .02, z); base.setMatrixAt(i, M); M.makeTranslation(x, .16, z); an.setMatrixAt(i, M); an.setColorAt(i, new THREE.Color(.2, .5, 1)); });
  const piso = malla(new THREE.PlaneGeometry(200, 200).rotateX(-PI / 2), new THREE.MeshStandardMaterial({color: 0x0b1018, roughness: .42, metalness: .4})); piso.position.y = -.13; scene.add(piso);
  const NC = 18 * 16, chis = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({color: 0xffffff}), NC); chis.frustumCulled = false; scene.add(chis); const cc = Array.from({length: NC}, () => ({a: r() * 6.3, v: .5 + r() * 1.1, u: 2.6 + r() * 2.4, f: r(), s: .022 + r() * .035}));
  const sol = luzConSombra(scene, 0xbcd2ff, 2.3, 16, 2048), ci = luzConSombra(scene, 0x7d9fe0, .8, 16, 1024); return V7 = {scene, lug, orden: orden.filter(i => !sin.includes(i)), prende, uL, an, chis, cc, sol, ci};
}
function cuenta(motor, b) {
  const w = mundoCuenta(motor), esc = esc0(w.scene), dur = b.dur, P0 = marca(b, 'prende', .2), M = new THREE.Matrix4(), ctr = V(0, 0, 0), dir = V(-.55, .72, .42).normalize(), az = new THREE.Color(.10, .34, .95), am = new THREE.Color(2.6, .85, .10), co = new THREE.Color(); esc.bloom = {fuerza: .42, radio: .7, umbral: 1.1}; esc.exposicion = 1.1;
  esc.actualizar = t => { w.uL.t.value = t; for (let i = 0; i < 22; i++) { w.prende.array[i] = 0; w.an.setColorAt(i, az); }
    w.orden.forEach((id, k) => { const e = t - P0 - k * .075, a = suave(e, 0, .14), f = a * (1 + 1.4 * Math.exp(-Math.max(0, e) * 5)); w.prende.array[id] = f; w.an.setColorAt(id, co.copy(az).lerp(am, a)); const [x, z] = w.lug[id]; for (let j = 0; j < 16; j++) { const q = w.cc[k * 16 + j], v = (e * 1.05 + q.f) % 1; if (e < .05 || e < q.f * .4 || v < 0) M.makeScale(0, 0, 0); else { const tt = v * .95, s = q.s * (1 - v * .6); M.makeScale(s, s * 1.6, s); M.setPosition(x + Math.cos(q.a) * q.v * tt, 1.75 + q.u * tt - 4.4 * tt * tt, z + Math.sin(q.a) * q.v * tt); } w.chis.setMatrixAt(k * 16 + j, M); const l = 4.5 * (1 - v); w.chis.setColorAt(k * 16 + j, co.setRGB(l, l * .26, l * .04)); } });
    w.prende.needsUpdate = true; w.an.instanceColor.needsUpdate = w.chis.instanceMatrix.needsUpdate = w.chis.instanceColor.needsUpdate = true;
    const u = ease.inOut(tramo(t, 0, dur)), a = lerp(.13, -.07, u), D = lerp(45.5, 44.5, u), el = lerp(.82, .94, u); esc.camara = {pos: V(Math.sin(a) * D * Math.cos(el), D * Math.sin(el), Math.cos(a) * D * Math.cos(el)), mira: V(0, 0, 0), fov: 50, cy: 1060, lente: .12, cerca: .5, lejos: 300, horizontal: {acerca: 1.1, cy: 480}}; };
  esc.luces = (i, {mover, cielo, sol: p}) => { mover(w.sol, dir, .03, p, ctr, 60); cielo(w.ci, i, (d, c) => c.setRGB(.45, .62, 1), ctr, 60); }; return esc;
}

const MUNDO = {erupcion: volcan, desploma: volcan, final: volcan, columna, techo: columna, neblina: globo, artico: globo, hoy: globo, blanco, bola: bolaNieve, glaciar, cuenta};
export default function escena(motor, b, D) { return (MUNDO[b.plano] || volcan)(motor, b, D); }
