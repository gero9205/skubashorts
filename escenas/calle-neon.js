// Calle de neón bajo la lluvia, inventada: coche, edificios y reflejos en el piso mojado.
// Entre las marcas «viejo» y «nuevo» una línea baja y deja la escena con gráficos antiguos: pocos polígonos, pocos colores,
// pixeles grandes y sin reflejos (marcas: «viejo» y «nuevo», cuando entra y cuando sale ese aspecto). Unidades: metros; el coche avanza hacia -z.
import {marca, THREE, V, clamp, lerp, tramo, suave, ease, azar, fbm, entorno, lienzo, malla, tubo, luzConSombra} from 'escenario';

const VEL = 15, CARRIL = 1.15, ANCHO = 4.6;
// carrocería: secciones a lo largo del coche unidas en una sola piel (n y m chicos = versión de pocos polígonos)
function piel(est, n, m, cerrar = true) { const P = [], ix = [], curva = (k, u) => { const f = u * (est.length - 1), i = Math.min(est.length - 2, Math.floor(f)), q = f - i, e = q * q * (3 - 2 * q); return lerp(est[i][k], est[i + 1][k], e); };
  for (let i = 0; i <= n; i++) { const u = i / n, z = curva(0, u), w = curva(1, u), a = curva(2, u), b = curva(3, u), ex = curva(4, u), ci = curva(5, u);
    for (let j = 0; j <= m; j++) { const an = j / m * Math.PI * 2 - Math.PI / 2, c = Math.cos(an), s = Math.sin(an), p = v => Math.sign(v) * Math.pow(Math.abs(v), ex), y = (a + b) / 2 + p(s) * (b - a) / 2; P.push(p(c) * w * (1 - ci * clamp((y - a) / (b - a))), y, z); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = i * (m + 1) + j; ix.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); }
  if (cerrar) for (const i of [0, n]) { const c = P.length / 3, b = i * (m + 1); P.push(0, (P[(b + Math.round(m / 4)) * 3 + 1] + P[(b + Math.round(m * .75)) * 3 + 1]) / 2, P[b * 3 + 2]); for (let j = 0; j < m; j++) i ? ix.push(c, b + j, b + j + 1) : ix.push(c, b + j + 1, b + j); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// estación: [z, medio ancho, abajo, arriba, cuadratura, cuánto se cierra hacia arriba]; z- = frente
const CARRO = [[-2.2, .62, .4, .56, .55, .05], [-2.12, .8, .28, .64, .42, .06], [-1.6, .91, .22, .74, .34, .07], [-.8, .93, .22, .82, .32, .08], [.2, .92, .22, .86, .32, .09], [1.2, .95, .22, .92, .32, .1], [1.9, .94, .26, .96, .32, .1], [2.12, .89, .34, .95, .34, .1], [2.2, .8, .44, .88, .4, .1]];
const CABINA = [[-.95, .72, .76, .8, .5, .02], [-.35, .8, .78, 1.16, .5, .16], [.2, .8, .8, 1.31, .48, .2], [.9, .79, .82, 1.28, .48, .2], [1.5, .74, .84, 1.06, .5, .14], [1.88, .68, .86, .93, .5, .05]];

function carro(env, pintura, low = false) {
  const g = new THREE.Group(), n = low ? 8 : 96, m = low ? 8 : 64, F = low ? {flatShading: true} : {};
  const vidrio = new THREE.MeshPhysicalMaterial({color: 0x06080c, roughness: .06, clearcoat: 1, envMap: env, envMapIntensity: 1.5, ...F}), negro = new THREE.MeshStandardMaterial({color: 0x08090b, roughness: .7, envMap: env, envMapIntensity: .4, ...F});
  const rin = new THREE.MeshStandardMaterial({color: 0xb9bec6, metalness: 1, roughness: .25, envMap: env, envMapIntensity: 1.2, ...F}), luz = (c, f) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(f)});
  g.add(malla(piel(CARRO, n, m), pintura), malla(piel(CABINA, low ? 5 : 60, m), vidrio));
  if (!low) { const t = malla(piel(CABINA.map(([z, w, a, b, e, c]) => [z * .62 + .22, w * .86, b * .985 - .03, b * (z > -.5 && z < 1.1 ? 1.013 : .97), .5, .1]).slice(1, 4), 24, 40), pintura); g.add(t); }
  const caja = (w, h, d, mat, x, y, z, rx = 0) => { const o = malla(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.rotation.x = rx; g.add(o); return o; };
  // cola: franja de luz, cajuela, placa, difusor y escapes
  caja(1.5, .05, .05, luz(0xff1c12, 3), 0, .775, 2.185); [-1, 1].forEach(s => { caja(.2, .1, .06, luz(0xff2a18, 3.6), s * .66, .765, 2.175); caja(.09, .045, .05, luz(0xffa040, 1.6), s * .5, .7, 2.2);
    caja(.3, .07, .06, luz(0xe8f2ff, 8), s * .62, .6, -2.17); });
  caja(1.46, .16, .05, negro, 0, .78, 2.172); caja(.42, .12, .02, new THREE.MeshStandardMaterial({color: 0xcfd4da, roughness: .5}), 0, .6, 2.225); caja(1.35, .16, .24, negro, 0, .36, 2.12, -.35);
  for (let i = -2; i <= 2; i++) caja(.02, .13, .22, negro, i * .22, .35, 2.2, -.3);
  if (!low) { const al = malla(new THREE.BoxGeometry(1.56, .03, .26), pintura); al.position.set(0, 1.07, 2.02); al.rotation.x = .12; g.add(al); [-1, 1].forEach(s => { caja(.03, .13, .14, negro, s * .56, 1.0, 2.02); const e = malla(new THREE.CylinderGeometry(.045, .045, .1, 20, 1, true), rin); e.material.side = THREE.DoubleSide; e.rotation.x = Math.PI / 2; e.position.set(s * .5, .36, 2.26); g.add(e);
    const r = malla(new THREE.SphereGeometry(.1, 20, 14), pintura); r.scale.set(1, .62, .8); r.position.set(s * .97, .93, -.42); g.add(r); caja(.02, .012, .18, negro, s * .925, .72, .1); }); }
  for (const z of [-1.36, 1.38]) for (const s of [-1, 1]) { const r = new THREE.Group(), k = low ? 8 : 40;
    const ll = malla(low ? new THREE.CylinderGeometry(.335, .335, .24, 8) : new THREE.LatheGeometry([[.2, -.12], [.3, -.12], [.33, -.1], [.338, -.05], [.338, .05], [.33, .1], [.3, .12], [.2, .12]].map(p => new THREE.Vector2(...p)), k), negro); ll.rotation.z = Math.PI / 2; r.add(ll);
    if (!low) { const a = malla(new THREE.CylinderGeometry(.215, .215, .16, 40, 1, true), rin); a.rotation.z = Math.PI / 2; r.add(a); for (let i = 0; i < 5; i++) { const b = malla(new THREE.BoxGeometry(.03, .2, .05), rin); b.position.set(s * .085, Math.cos(i * 1.2566) * .11, Math.sin(i * 1.2566) * .11); b.rotation.x = i * 1.2566; r.add(b); } }
    const hueco = malla(new THREE.CylinderGeometry(.4, .4, .12, low ? 8 : 40), negro); hueco.rotation.z = Math.PI / 2; hueco.position.set(s * .865, .345, z); g.add(hueco); r.position.set(s * .86, .335, z); g.add(r); r.name = 'rueda'; }
  return g;
}

export default function calle_neon({renderer}, b) {
  const VIEJO = marca(b, 'viejo', 2.2), NUEVO = marca(b, 'nuevo', 3.32);
  const scene = new THREE.Scene(), r = azar(2026), niebla = new THREE.Color(0x2a0f33); scene.fog = new THREE.FogExp2(niebla, .0125);
  const env = entorno(renderer, [[[-8, 3, 0], [.6, 4, 5], 0xff2f8e, 7], [[8, 4, -3], [.6, 5, 4], 0x18c8ff, 6], [[0, 9, -3], [3, .4, 1], 0xfff0d8, 7], [[0, 9, 4], [3, .4, 1], 0xfff0d8, 7], [[0, 7, 9], [5, .4, 1], 0xff7a4a, 4], [[0, 2, -12], [10, 2.5, 1], 0xff6a6a, 2.2], [[-7, 5, 8], [1, 3, 3], 0x8a5cff, 5], [[7, 2, 8], [1, 2, 3], 0xffa23c, 4]], 0x0a0612);
  const domo = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 24), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float y=max(normalize(d).y,0.); vec3 c=mix(vec3(.52,.13,.2),vec3(.16,.05,.2),smoothstep(0.,.16,y)); c=mix(c,vec3(.018,.012,.045),smoothstep(.1,.55,y)); gl_FragColor=vec4(c,1.); }'})); scene.add(domo);
  const mundo = new THREE.Group(), espejo = new THREE.Group(), vuelta = new THREE.Group(); scene.add(mundo, vuelta); vuelta.add(espejo); espejo.scale.y = -1;
  const doble = o => { scene.add(o); const c = o.clone(); c.traverse(q => { q.castShadow = false; }); espejo.add(c); return f => { f(o); f(c); }; };

  // ---- edificios con ventanas
  const ventanas = k => { const q = azar(k * 31 + 5), cols = 8, fil = 16, tono = ['#ffcf8a', '#ffe6bd', '#9fd8ff', '#ff9ad0'][k % 4], pinta = (c, w, h, luz) => { c.fillStyle = luz ? '#000' : ['#1a1524', '#141a26', '#221420', '#17131f'][k % 4]; c.fillRect(0, 0, w, h); const s = azar(k * 31 + 5), a = w / cols, b = h / fil;
      for (let y = 0; y < fil; y++) for (let x = 0; x < cols; x++) { const on = s() < .34, v = .25 + s() * .75, p = s(); if (!luz) { c.fillStyle = '#0a0c12'; c.fillRect(x * a + a * .2, y * b + b * .2, a * .6, b * .62); } else if (on) { c.globalAlpha = v; c.fillStyle = p < .8 ? tono : '#ff6fb0'; c.fillRect(x * a + a * .2, y * b + b * .2, a * .6, b * .62); c.globalAlpha = v * .5; c.fillStyle = '#000'; if (p < .5) c.fillRect(x * a + a * .2, y * b + b * .2, a * .6, b * .2 * (1 + p)); c.globalAlpha = 1; } } };
    return [lienzo(512, 1024, (c, w, h) => pinta(c, w, h, false), {repite: true}), lienzo(512, 1024, (c, w, h) => pinta(c, w, h, true), {repite: true})]; };
  const fachadas = Array.from({length: 6}, (_, k) => { const [a, b] = ventanas(k); return new THREE.MeshStandardMaterial({map: a, emissiveMap: b, emissive: 0xffffff, emissiveIntensity: 1.25, roughness: .7, envMap: env, envMapIntensity: .25}); });
  const liso = new THREE.MeshStandardMaterial({color: 0x15121c, roughness: .8, envMap: env, envMapIntensity: .2});
  const NEON = [0xff2f8e, 0x18d0ff, 0xff7a3c, 0x9a62ff, 0x3cffb0, 0xffd23c], neon = (c, f = 3.4) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(f)});
  const letrero = (txt, color, vertical) => { const n = txt.length, w = vertical ? 200 : 110 * n + 120, h = vertical ? 150 * n + 80 : 260; return [lienzo(w, h, (c) => { c.fillStyle = '#0b0710'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = color; c.shadowColor = color; c.lineWidth = 9; c.shadowBlur = 24; c.strokeRect(20, 20, w - 40, h - 40);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 150px Nunito'; for (let k = 0; k < 2; k++) vertical ? [...txt].forEach((l, i) => c.fillText(l, w / 2, 118 + i * 150)) : c.fillText(txt, w / 2, h / 2 + 8, w - 90); c.shadowBlur = 0; c.globalAlpha = .55; c.fillStyle = '#fff'; vertical ? [...txt].forEach((l, i) => c.fillText(l, w / 2, 118 + i * 150)) : c.fillText(txt, w / 2, h / 2 + 8, w - 90); }), w / h]; };
  const LARGO_CALLE = 330, TEXTOS = ['ARCADE', 'JUEGOS', 'TACOS', 'HOTEL', 'CAFÉ', 'CINE', 'RETRO', 'DISCO', '24 H', 'RAMEN', 'MÚSICA', 'CÓMICS'], css = c => '#' + c.toString(16).padStart(6, '0'); let nt = 0;
  // dibujos de tubo de neón: control de juego genérico, estrella, rayo y flecha
  const icono = (k, esc, col) => { const g = new THREE.Group(), T = (pts, c = col, cer = true) => { const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x * esc, y * esc, 0)), cer, 'catmullrom', .12), 120, .055, 8, cer); g.add(new THREE.Mesh(geo, neon(c, 4))); };
    if (k === 0) { T([[-1, .5], [-.5, .6], [.5, .6], [1, .5], [1.35, -.3], [1.2, -.75], [.85, -.65], [.5, -.15], [-.5, -.15], [-.85, -.65], [-1.2, -.75], [-1.35, -.3]]); T([[-.9, .22], [-.4, .22]], 0x18d0ff, false); T([[-.65, .47], [-.65, -.03]], 0x18d0ff, false); for (const [x, y] of [[.5, .2], [.8, .32]]) T([[x - .09, y], [x, y + .09], [x + .09, y], [x, y - .09]], 0xffd23c); }
    if (k === 1) T(Array.from({length: 10}, (_, i) => { const a = i / 10 * Math.PI * 2 + Math.PI / 2, q = i % 2 ? .42 : 1; return [Math.cos(a) * q, Math.sin(a) * q]; }));
    if (k === 2) T([[.25, 1], [-.55, -.1], [-.05, -.1], [-.3, -1], [.55, .18], [.05, .18]]);
    if (k === 3) { T([[-1, .22], [.2, .22], [.2, .6], [1, 0], [.2, -.6], [.2, -.22], [-1, -.22]]); } return g; };
  for (const s of [-1, 1]) { let z = 26, n = 0; while (z > -LARGO_CALLE) { const w = 8 + r() * 7, h = 11 + Math.pow(r(), 1.6) * 34, d = 12, x = s * (ANCHO + 2.1 + r() * .8 + d / 2), k = Math.floor(r() * 6), cz = z - w / 2;
      const g = new THREE.BoxGeometry(d, h, w), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const lado = Math.floor(i / 4); uv.setXY(i, uv.getX(i) * (lado < 2 ? w : d) / 12, uv.getY(i) * h / 34); } const b = malla(g, [fachadas[k], fachadas[k], liso, liso, fachadas[k], fachadas[k]]); b.position.set(x, h / 2 + 3.1, cz); mundo.add(b);
      const px = s * (ANCHO + 2.05), c1 = NEON[Math.floor(r() * 6)], c2 = NEON[Math.floor(r() * 6)]; const pb = malla(new THREE.BoxGeometry(d + .5, 3.4, w), liso); pb.position.set(x - s * .3, 1.7, cz); mundo.add(pb);
      const ap = new THREE.Mesh(new THREE.BoxGeometry(.04, 1.9, w * .72), new THREE.MeshBasicMaterial({color: new THREE.Color(c1).lerp(new THREE.Color(0xffe2b8), .55).multiplyScalar(.75)})); ap.position.set(x - s * (d / 2 + .56), 1.5, cz); mundo.add(ap);
      for (let q = 0; q < 4; q++) { const m = malla(new THREE.BoxGeometry(.1, 2, .07), liso); m.position.set(x - s * (d / 2 + .6), 1.5, cz - w * .36 + w * .24 * q); mundo.add(m); }
      const tol = malla(new THREE.BoxGeometry(1.15, .09, w * .82), new THREE.MeshStandardMaterial({color: c2, roughness: .7, emissive: c2, emissiveIntensity: .1})); tol.position.set(x - s * (d / 2 + 1.0), 2.75, cz); tol.rotation.z = s * .2; mundo.add(tol);
      const ti = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, w * .86), neon(c1, 3.6)); ti.position.set(x - s * (d / 2 + .6), 3.2, cz); mundo.add(ti);
      if (r() < .85) { const t = TEXTOS[nt++ % TEXTOS.length], ver = r() < .62, [tx, asp] = letrero(t, css(c2), ver), alto = ver ? 2.1 + t.length * .75 : 1.5, an = alto * asp, m = new THREE.MeshBasicMaterial({map: tx, color: new THREE.Color(2.1, 2.1, 2.1)}), y = ver ? 4.6 + alto / 2 + r() * 2 : 5.1 + r() * 3;
        const p = new THREE.Mesh(new THREE.BoxGeometry(an, alto, .2), [liso, liso, liso, liso, m, m]); p.position.set(x - s * (d / 2 + an / 2 + .25), y, cz + (r() - .5) * w * .5); mundo.add(p); }
      if (n % 3 === 1) { const ic = icono(Math.floor(n / 3) % 4, 1.25, c1); ic.position.set(x - s * (d / 2 + 1.75), 10.2 + r() * 3, cz + w * .3); mundo.add(ic); }
      z -= w + .25; n++; } }
  // control grande sobre la calle, lo primero que se ve al fondo
  const gr = icono(0, 2.3, 0xff2f8e); gr.position.set(.2, 8.8, -52); mundo.add(gr); [-1, 1].forEach(s => mundo.add(tubo([V(s * 2.6, 9.4, -52), V(s * 4.6, 10.0, -52), V(s * 6.8, 10.8, -52)], .03, liso, {n: 10})));
  // banquetas, postes, focos colgados entre los edificios
  for (const s of [-1, 1]) { const b = malla(new THREE.BoxGeometry(6, .16, LARGO_CALLE + 60), new THREE.MeshStandardMaterial({color: 0x2c2833, roughness: .55, envMap: env, envMapIntensity: .5})); b.position.set(s * (ANCHO + 3), .08, -LARGO_CALLE / 2 + 30); mundo.add(b); }
  const foco = neon(0xffe6bf, 6), pos = new THREE.MeshStandardMaterial({color: 0x1a1a20, roughness: .5, metalness: .6, envMap: env});
  for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, z = 8 - i * 17, x = s * (ANCHO + .35); mundo.add(tubo([V(x, 0, z), V(x, 5.6, z), V(x - s * .5, 6.3, z), V(x - s * 1.7, 6.45, z)], .06, pos, {n: 30})); const f = new THREE.Mesh(new THREE.BoxGeometry(.62, .06, .2), foco); f.position.set(x - s * 1.9, 6.4, z); mundo.add(f); }
  const bu = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 10, 8), neon(0xffc27a, 3.2), 16 * 15), M = new THREE.Matrix4(); let ib = 0;
  for (let i = 0; i < 15; i++) { const z = -9 - i * 20, p = []; for (let k = 0; k < 16; k++) { const u = (k + .5) / 16 * 2 - 1, y = 6.6 + 1.5 * u * u; p.push(V(u * 6.7, y + .1, z + u * 1.4)); M.makeTranslation(u * 6.7, y, z + u * 1.4); bu.setMatrixAt(ib++, M); } mundo.add(tubo(p, .012, liso, {n: 40, lados: 5})); } bu.frustumCulled = false; mundo.add(bu);
  // torres al fondo
  for (let i = 0; i < 26; i++) { const h = 50 + r() * 110, w = 14 + r() * 16, b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), new THREE.MeshBasicMaterial({color: new THREE.Color(0x1a0a20).lerp(new THREE.Color(0x5a1c34), r() * .7), fog: false})); b.position.set((r() - .5) * 260, h / 2, -LARGO_CALLE - 60 - r() * 150); mundo.add(b); }
  const me = mundo.clone(); me.traverse(o => { o.castShadow = false; }); espejo.add(me);

  // ---- pavimento mojado: deja ver el mundo de abajo donde hay charco
  const charcos = lienzo(512, 1024, (c, w, h) => { const im = c.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w, v = y / h, q = (a, b) => fbm(a * 5, b * 10, 4.4, 5), k = q(u, v) * (1 - v) + q(u, v - 1) * v, g = 255 * lerp(.5, .93, suave(k, .4, .6)), o = (y * w + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; } c.putImageData(im, 0, 0); }, {repite: true, lineal: true}); charcos.repeat.set(1, 18);
  const asf = new THREE.MeshStandardMaterial({color: 0x12121a, roughness: .42, envMap: env, envMapIntensity: .35, alphaMap: charcos, transparent: true});
  asf.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n { float fr = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normalize(vNormal))), 0.0, 1.0), 3.0); diffuseColor.a *= 1.0 - .62 * fr; }'); };
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(ANCHO * 2, LARGO_CALLE + 60), asf); piso.rotation.x = -Math.PI / 2; piso.position.z = -LARGO_CALLE / 2 + 30; piso.receiveShadow = true; piso.renderOrder = 2; scene.add(piso);
  const raya = new THREE.MeshStandardMaterial({color: 0xd8cfae, roughness: .5, transparent: true, opacity: .7, polygonOffset: true, polygonOffsetFactor: -2}); const rayas = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, 2.6), raya, 60); for (let i = 0; i < 60; i++) { M.makeRotationX(-Math.PI / 2).setPosition(-.85, .006, 20 - i * 6); rayas.setMatrixAt(i, M); } rayas.renderOrder = 3; rayas.frustumCulled = false; scene.add(rayas);

  // ---- coches
  const pint = c => new THREE.MeshPhysicalMaterial({color: c, metalness: .35, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, envMap: env, envMapIntensity: 1.15});
  const pMio = pint(0xb4b8c6), mio = carro(env, pMio), mover1 = doble(mio), ruedas = [...mio.getObjectsByProperty('name', 'rueda'), ...espejo.children[espejo.children.length - 1].getObjectsByProperty('name', 'rueda')], bajo = carro(env, new THREE.MeshLambertMaterial({color: 0xd9d4de, flatShading: true}), true); bajo.visible = false; scene.add(bajo);
  const brillo = lienzo(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 126); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.42)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256); c.fillStyle = g; c.fillRect(0, 0, 256, 256); });
  const mancha = (c, f, w, l) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({map: brillo, color: new THREE.Color(c).multiplyScalar(f), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3})); m.rotation.x = -Math.PI / 2; m.position.y = .012; m.renderOrder = 4; scene.add(m); return m; };
  const rojo = mancha(0xff2010, .55, 3.4, 3.6), faros = mancha(0xdcecff, .5, 5.5, 16);
  const otros = [[0x1f6fd0, -2.75, -38, 11, true], [0xc42a5a, -2.8, -92, 12, true], [0xe0a020, 1.5, -30, -13, false]].map(([c, x, z, v, viene]) => { const o = carro(env, pint(c)); o.rotation.y = viene ? Math.PI : 0; const m = doble(o), f = viene ? mancha(0xdcecff, .42, 4.5, 14) : mancha(0xff2010, .4, 3, 3); return {m, x, z, v, f, viene}; });

  // ---- lluvia: rayitas que caen en un bloque que sigue a la cámara
  const NL = 900, ll = new THREE.InstancedMesh(new THREE.PlaneGeometry(.006, .42), new THREE.MeshBasicMaterial({color: new THREE.Color(.75, .72, 1), transparent: true, opacity: .2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide}), NL); ll.frustumCulled = false; ll.renderOrder = 5; scene.add(ll); const gotas = Array.from({length: NL}, () => [(r() - .5) * 11, r() * 9, r() * 26, 8.5 + r() * 2]);
  const mod = (a, b) => ((a % b) + b) % b;

  // ---- luces: cielo tenue, tubos rosa y azul que van pasando, y la luz de los postes sobre el coche
  const cieloL = luzConSombra(scene, 0x8a78c8, 1.15, 4, 1024), alto = luzConSombra(scene, 0xffe2bd, 1.6, 4, 2048), centro = V(0, .5, 0), DA = V(.15, 1, .1).normalize();
  const la = new THREE.PointLight(0xff2f8e, 0, 16, 1.6), lb = new THREE.PointLight(0x18c8ff, 0, 16, 1.6); scene.add(la, lb); const amb = new THREE.HemisphereLight(0x6a5a9a, 0x241420, .5); scene.add(amb);

  // ---- versión antigua: materiales simples, sin reflejos ni charcos, y el coche de pocos polígonos
  const cambios = []; const simple = new Map(); mundo.traverse(o => { if (!o.isMesh) return; const una = m => { if (m.isMeshBasicMaterial) return m; if (!simple.has(m)) simple.set(m, new THREE.MeshLambertMaterial({color: m.color.clone().multiplyScalar(m.map ? 1.5 : 1.7), map: m.map, emissiveMap: m.emissiveMap, emissive: m.emissiveMap ? 0xffffff : m.emissive, emissiveIntensity: m.emissiveMap ? .9 : m.emissiveIntensity, flatShading: true})); return simple.get(m); };
    cambios.push([o, o.material, Array.isArray(o.material) ? o.material.map(una) : una(o.material)]); }); const pavi = lienzo(32, 32, (c) => { const q = azar(3); for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const g = 62 + q() * 46; c.fillStyle = `rgb(${g},${g - 3},${g + 12})`; c.fillRect(x, y, 1, 1); } }, {repite: true, nitido: true}); pavi.repeat.set(5, 200); const gris = new THREE.MeshLambertMaterial({map: pavi}); cambios.push([piso, asf, gris]);
  const retro = {corte: t => t < NUEVO - .05 ? 1 - ease.inOut(tramo(t, VIEJO - .04, VIEJO + .42)) : ease.inOut(tramo(t, NUEVO - .02, NUEVO + .4)),
    entrar() { cambios.forEach(c => { c[0].material = c[2]; }); vuelta.visible = false; mio.visible = false; bajo.visible = true; ll.visible = false; rojo.visible = faros.visible = false; amb.intensity = 2.6; bajo.position.copy(mio.position); bajo.rotation.copy(mio.rotation); },
    salir() { cambios.forEach(c => { c[0].material = c[1]; }); vuelta.visible = true; mio.visible = true; bajo.visible = false; ll.visible = true; rojo.visible = faros.visible = true; amb.intensity = .5; }};

  const esc = {scene, camara: {}, subtiempos: 8, obturador: .55, exposicion: 1.0, saturacion: 1.08, vineta: .5, bloom: {fuerza: .34, radio: .66, umbral: 1.1}, retro,
    actualizar(t) {
      const z = -VEL * t, x = CARRIL + .22 * Math.sin(t * .9 - .4), gi = Math.cos(t * .9 - .4) * .2 / VEL;
      mover1(o => { o.position.set(x, .012 * Math.sin(t * 11) * Math.sin(t * 2.3), z); o.rotation.set(.004 * Math.sin(t * 7), -gi, -.02 * Math.cos(t * .9)); });
      ruedas.forEach(w => { w.rotation.x = -VEL * t / .338; });
      rojo.position.set(x, .012, z + 3.3); faros.position.set(x, .012, z - 10);
      otros.forEach(o => { const q = o.z + o.v * t; o.m(g => g.position.set(o.x, 0, q)); o.f.position.set(o.x, .012, q + (o.viene ? 8.5 : 3)); });
      pMio.envMapRotation.set(t * 2.3, 0, 0);                 // los reflejos corren por el coche como si pasaran los letreros
      la.position.set(-3.6, 2.6, z + 1.6); la.intensity = 12 * (.45 + .55 * Math.sin(t * 4.1 + .5) ** 2); lb.position.set(4.4, 2.8, z + 1.2); lb.intensity = 14 * (.45 + .55 * Math.sin(t * 3.3 + 1.9) ** 2);
      alto.intensity = 2.6 * Math.exp(-Math.pow((mod(z + 8, 17) - 8.5) / 3.2, 2)) + .35;
      // pegada a la cola y baja; en «vendió más de 3 millones» sube y abre para ver toda la calle
      const u = ease.inOut(tramo(t, NUEVO - .07, NUEVO + 2.2)), v = ease.out(tramo(t, 0, 2.2)), dist = lerp(lerp(4.6, 5.6, v), 9.4, u), lado = lerp(lerp(1.9, -.75, v), -.6, u);
      esc.camara = {pos: V(x + lado, lerp(lerp(.72, 1.0, v), 3.4, u), z + dist + 1.4), mira: V(x + lerp(.0, -.35, u), lerp(.78, 1.15, u), z - lerp(0, 1.5, u)), fov: lerp(50, 56, u), cy: lerp(1000, 1010, u), lente: .012, foco: dist, giro: lerp(.03, 0, v)};
      const c = esc.camara.pos; for (let i = 0; i < NL; i++) { const g = gotas[i]; M.makeRotationX(.12).setPosition(c.x + g[0], mod(g[1] - t * g[3], 9) + c.y - 4, c.z - 1.2 - mod(g[2] + VEL * t * .9 * 0 + (c.z % 26), 26)); ll.setMatrixAt(i, M); } ll.instanceMatrix.needsUpdate = true;
      centro.set(x, .5, z); domo.position.set(0, 0, z); vuelta.position.z = z + dist; espejo.position.z = -z - dist;       // el reflejo se inclina desde los pies de la cámara
    },
    luces(i, {mover, cielo, sol: p}) { mover(alto, DA, .3, p, centro, 8); cielo(cieloL, i, (d, c) => c.setRGB(.55 + .35 * Math.max(0, -d.x), .4, .62 + .35 * Math.max(0, d.x)), centro, 9);
      const b = ((i * .618) % 1) - .5; vuelta.rotation.x = b * .035; vuelta.rotation.z = (p[0] - .5) * .012; }};
  return esc;
}
