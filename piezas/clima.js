// Clima y luz: cielo con nubes, agua, nieve, lluvia o ceniza que cae, nevada que se pega, relámpago y vela.
// Medidas en metros (con otra escala, usa «escala»). Todo depende solo de t. Ejemplos cortos en la carpeta «recetas».
import {THREE, V, azar, fbm, malla} from 'escenario';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RUIDO, domo} from 'piezas/naturaleza';
const PI = Math.PI, ARR = V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), rgb = c => new THREE.Color(...c);

// ---- cielo con nubes que avanzan. nubes: 0 despejado, 1 cerrado; disco y radio: el Sol o la Luna a la vista. → {m, u, poner(t)}
const CIELO = /* glsl */`varying vec3 d; uniform vec3 sol, cenit, bajo, brillo, nube, disco, dRayo; uniform float t, nubes, radio, rayo; ${RUIDO}
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.), c=max(dot(v,sol),0.); vec3 k=mix(bajo,cenit,smoothstep(0.,.5,y)); k+=brillo*(pow(c,8.)*.30+pow(c,70.)*.55);
    vec2 p=v.xz/(y+.17)*vec2(.8,1.5); float q=f2(p*.75+vec2(t*.03,5.)), m=smoothstep(.62-nubes*.42,.86-nubes*.30,q)*smoothstep(0.,.10,y), l=f2(p*1.5+vec2(t*.04,1.)+sol.xz*.12); k=mix(k,nube*(.45+1.15*l),m*.94);
    float a=acos(clamp(dot(v,sol),-1.,1.)), s=1.-smoothstep(radio*.94,radio,a); k=mix(k,disco*(1.-.28*pow(min(a/radio,1.),3.)),s*(1.-m*.7));
    k+=rayo*vec3(.55,.62,1.)*(.18+1.6*pow(max(dot(v,dRayo),0.),14.))*(.35+l*1.3); gl_FragColor=vec4(k,1.); }`;
export function cielo({sol = V(0, 1, 0), cenit = [.17, .25, .37], bajo = [.50, .56, .64], brillo = [.35, .30, .24], nube = [.46, .51, .58], nubes = .5, disco = [0, 0, 0], radio = .02} = {}) {
  const u = {sol: {value: sol}, cenit: {value: rgb(cenit)}, bajo: {value: rgb(bajo)}, brillo: {value: rgb(brillo)}, nube: {value: rgb(nube)}, disco: {value: rgb(disco)}, dRayo: {value: V(.3, .2, -.9).normalize()}, t: {value: 0}, nubes: {value: nubes}, radio: {value: radio}, rayo: {value: 0}};
  return {m: domo(CIELO, u), u, poner(t) { u.t.value = t; }};
}

// ---- agua de lago o mar: refleja scene.environment (ponlo con «ambiente»). → {m, poner(t)}
export function agua({ancho = 800, fondo = 800, color = [.012, .040, .055], olas = 1} = {}) {
  const u = {t: {value: 0}, olas: {value: olas}}, mat = new THREE.MeshStandardMaterial({color: rgb(color), roughness: .12});
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform float t, olas; ${RUIDO}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 w = vW.xz, a = vec2(t*.35,t*.8); float ds = length(vViewPosition), am = olas/(1.+ds*.006); vec2 g = vec2(n2(w*.55+a)-.5, n2(w*.55+a+31.)-.5)*.30 + vec2(n2(w*1.7-a.yx+7.)-.5, n2(w*1.7-a.yx+57.)-.5)*.26 + vec2(n2(w*5.1+a*2.)-.5, n2(w*5.1+a*2.+11.)-.5)*.20*(1.-smoothstep(20.,90.,ds)); normal = normalize(normal + (viewMatrix*vec4(g.x*am*.5,0.,g.y*am,0.)).xyz); }`); };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(ancho, fondo).rotateX(-PI / 2), mat); m.receiveShadow = true;
  return {m, u, poner(t) { u.t.value = t; }};
}

// ---- lo que cae alrededor de la cámara. tipo: nieve, lluvia o ceniza. En actualizar: c.poner(t, esc.camara, fuerza de 0 a 1)
const CAE = {nieve: {vel: 2.4, tam: .011, color: [.82, .87, .95]}, lluvia: {vel: 17, tam: .0028, largo: .42, color: [.40, .46, .56]}, ceniza: {vel: .5, tam: .0045, color: [.24, .18, .14]}};
export function caida({tipo = 'nieve', n = 2600, escala = 1, semilla = 7} = {}) {
  const {vel, tam, largo, color} = CAE[tipo], r = azar(semilla), m = new THREE.InstancedMesh(largo ? new THREE.CylinderGeometry(1, 1, 1, 4, 1, true) : new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({color: rgb(color), ...(largo ? {transparent: true, opacity: .30, depthWrite: false} : {})}), n); m.frustumCulled = false;
  const G = Array.from({length: n}, () => [r(), r(), r(), .5 + r() * .9, r() * 6.3]), giro = new THREE.Quaternion().setFromUnitVectors(ARR, V(.16, 1, 0).normalize()), recto = new THREE.Quaternion(), mira = new THREE.Quaternion(), p = V(0, 0, 0);
  return {m, poner(t, cam, fuerza = 1) {
    m.count = Math.floor(n * fuerza); m.visible = m.count > 0; if (!m.visible) return; mira.setFromRotationMatrix(M.lookAt(cam.pos, cam.mira, ARR));
    for (let i = 0; i < m.count; i++) { const [x, y, z, s, g] = G[i], D = (largo ? 2 : 4) + z * z * 42, al = D * 1.7 + 3, k = ((y - t * s * vel / al) % 1 + 1) % 1; p.set((x - .5) * D * 2.6, 0, -D).applyQuaternion(mira); p.y = (k - .5) * al; p.x += largo ? (k - .5) * al * .16 : Math.sin(t * 1.3 + g) * .35 - (k - .5) * al * .18; p.multiplyScalar(escala).add(cam.pos);
      const e = tam * s * (.7 + D * .05) * escala; M.compose(p, largo ? giro : recto, V(e, largo ? largo * s * escala : e, e)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }};
}

// ---- la nieve que se va pegando, por parches y en lo que mira hacia arriba: N.en(material) a cada uno, y N.poner(de 0 a 1)
export function nevada() {
  const u = {nev: {value: 0}}; return {u, poner(k) { u.nev.value = k; }, en(mat) {
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 w0 = vec4(transformed,1.);\n#ifdef USE_INSTANCING\n w0 = instanceMatrix*w0; vN2 = normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);\n#else\n vN2 = normalize(mat3(modelMatrix)*normal);\n#endif\n vW = (modelMatrix*w0).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vN2; uniform float nev; ${RUIDO}`).replace('#include <color_fragment>', '#include <color_fragment>\n float gr = f2(vW.xz*1.35+vW.y*.9), gf = n2(vW.xz*13.), cu = smoothstep(.35,.63,normalize(vN2).y+(gr-.5)*.3)*smoothstep(-.13,.13,gr+(gf-.5)*.10-mix(.98,.10,nev)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.84,.93)*(.90+.16*gf), cu);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .66, cu);'); };
    mat.customProgramCacheKey = () => 'nevada'; return mat; }};
}

// ---- relámpago: un solo destello suave por marca (dos seguidos cansan la vista y «revisar» los marca como parpadeo).
// En actualizar: const e = R.poner(t, [segundos]) → de 0 a 1; súmalo a la luz y a cielo().u.rayo
export function relampago({desde = V(150, 245, -430), grueso = .75, semilla = 4} = {}) {
  const r = azar(semilla), g = [], paso = desde.y / 21, tr = (p, d, n, ra) => { for (let i = 0; i < n && p.y > 0; i++) { const q = p.clone().add(V((r() - .5) * paso * 1.45 + d * paso * .25, -paso * (.77 + r() * .68), (r() - .5) * paso * .85)), v = q.clone().sub(p), l = v.length(); g.push(new THREE.CylinderGeometry(ra, ra, l, 5).translate(0, l / 2, 0).applyQuaternion(Q.setFromUnitVectors(ARR, v.normalize())).translate(p.x, p.y, p.z)); if (n > 9 && r() < .32) tr(q, r() < .5 ? -2.4 : 2.4, 5, ra * .45); p = q; } };
  tr(desde, 0, 24, grueso); const m = new THREE.Mesh(mergeGeometries(g), new THREE.MeshBasicMaterial({fog: false})); m.frustumCulled = false;
  return {m, poner(t, L) { let e = 0; for (const s of L) { const q = (t - s) / .7; if (q > 0 && q < 1) e = Math.max(e, Math.sin(PI * Math.pow(q, .55)) ** 2 * .85); } m.visible = e > .12; m.material.color.setRGB(9 * e, 10 * e, 16 * e); return e; }};
}

// ---- vela encendida (alto: de la base a la flama). En actualizar: v.poner(t). En luces: v.luces(p) → sombras suaves que tiemblan
export function vela({alto = .36, fuerza = 1, color = 0xff8f4a} = {}) {
  const k = alto / 4.2, grupo = new THREE.Group(), cera = new THREE.MeshStandardMaterial({color: rgb([.80, .70, .52]), roughness: .5, emissive: rgb([1, .42, .10]), emissiveIntensity: .16});
  const c = malla(new THREE.LatheGeometry([[0, 0], [.41, 0], [.43, 3.1], [.42, 3.52], [.36, 3.60], [.24, 3.42], [0, 3.45]].map(([a, y]) => new THREE.Vector2(a, y)), 40), cera); { const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), e = 1 + (fbm(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + y * .25, 3, 3) - .5) * .35; p.setXYZ(i, p.getX(i) * e, y > 3 ? y - .22 * Math.max(0, Math.cos(a - 1)) : y, p.getZ(i) * e); } c.geometry.computeVertexNormals(); } c.castShadow = false; grupo.add(c);
  const f = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 32), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 n, e; varying float y; void main(){ y = position.y; vec3 p = position; float s = p.y > 0. ? pow(max(1.-p.y*.98,0.),.62)*1.12 : 1.; p.xz *= s; n = normalMatrix*normal; vec4 q = modelViewMatrix*vec4(p,1.); e = -q.xyz; gl_Position = projectionMatrix*q; }', fragmentShader: 'varying vec3 n, e; varying float y; void main(){ float f = max(dot(normalize(n),normalize(e)),0.); vec3 k = mix(vec3(.12,.12,.55),vec3(8.,3.0,.62),smoothstep(-.98,-.45,y)); gl_FragColor = vec4(k*pow(f,.9),1.); }'})); f.position.y = 4.2; grupo.add(f); grupo.scale.setScalar(k);
  const luz = new THREE.PointLight(color, 0, 0, 1.45); luz.castShadow = true; luz.shadow.mapSize.set(1024, 1024); luz.shadow.bias = -.002; luz.shadow.normalBias = .3 * k; luz.shadow.camera.near = .7 * k; luz.shadow.camera.far = 60 * k; grupo.add(luz);
  return {grupo, luz, poner(t) { const fl = 1 + .10 * Math.sin(t * 12.3) * Math.sin(t * 5.1) + .05 * Math.sin(t * 21); luz.intensity = 44 * fuerza * fl * Math.pow(k, 1.45); f.scale.set(.19 + .012 * Math.sin(t * 17), .62 * (.96 + .06 * Math.sin(t * 9.1) * Math.sin(t * 6.2)), .19); f.rotation.z = .05 * Math.sin(t * 7.3) + .04 * Math.sin(t * 3.1); cera.emissiveIntensity = .16 * fl; },
    luces(p) { luz.position.set((p[0] - .5) * .3, 4.4 + (p[1] - .5) * .8, (p[0] * 7 % 1 - .5) * .3); }};
}
