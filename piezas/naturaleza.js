// Piezas de paisaje para las escenas 3D: ruido para shaders, cielos, luz de ambiente, nieve y pinos.
// Uso: import {escenaBase, cieloDia, ambiente, pinoFino} from 'piezas/naturaleza';
import {THREE, V, fbm, suave, azar, relieve} from 'escenario';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const PI = Math.PI;
// GLSL: h1 azar, n2 ruido suave, f2 ruido con detalle. Se pega al principio de cualquier shader: `${RUIDO}`
export const RUIDO = /* glsl */`float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float f2(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n2(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s; }`;
const domoVert = 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position*100.0,1.0); gl_Position = p; gl_Position.z = p.w*.9999; }';
// cielo (u otra cosa) dibujado en todas direcciones: el fragmento recibe la dirección en `varying vec3 d`
export function domo(fragmento, uniforms) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms, vertexShader: domoVert, fragmentShader: fragmento})); m.frustumCulled = false; m.renderOrder = -10; return m; }
// sacudida de cámara: súmala a pos; f = tamaño
export const temblor = (t, f) => V((fbm(t * 23, 1, 2.1, 2) - .5) * f, (fbm(t * 27, 2, 2.1, 2) - .5) * f, (fbm(t * 21, 3, 2.1, 2) - .5) * f);
// valores de acabado con los que empieza toda escena
export const escenaBase = scene => ({scene, camara: {}, subtiempos: 8, obturador: .55, exposicion: 1, saturacion: 1.08, vineta: .42, bloom: {fuerza: .28, radio: .65, umbral: 1.4}, luces: null, actualizar: null, anclas: {}});
const CIELO4 = `varying vec3 d; uniform vec3 sol, cenit, bajo, brillo; uniform float t; ${RUIDO}
  void main(){ vec3 v=normalize(d); float y=max(v.y,0.), c=max(dot(v,sol),0.); vec3 k=mix(bajo,cenit,smoothstep(0.,.55,y)); k+=brillo*(pow(c,6.)*.16+pow(c,90.)*.42+smoothstep(.9992,.9998,c)*7.);
    vec2 p=v.xz/(y+.14)*vec2(.9,1.9); float m=smoothstep(.50,.80,f2(p*.8+vec2(t*.01,5.)))*smoothstep(.01,.14,y); k=mix(k,bajo*1.05+brillo*.25,m*.6); gl_FragColor=vec4(k,1.); }`;
// cielo de día con nubes. sol: dirección; cenit, bajo (horizonte) y brillo (halo del sol): [r, g, b]. → {m, u}: scene.add(m)
export const cieloDia = (sol, cenit, bajo, brillo) => { const u = {sol: {value: sol}, cenit: {value: new THREE.Color(...cenit)}, bajo: {value: new THREE.Color(...bajo)}, brillo: {value: new THREE.Color(...brillo)}, t: {value: 0}}; return {m: domo(CIELO4, u), u}; };
// reflejos y luz de relleno que combinan con ese cielo (envMap de los materiales)
export const ambiente = (renderer, sol, cenit, bajo, suelo) => { const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 48, 32), p = g.attributes.position, k = new Float32Array(p.count * 3), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(), q = Math.max(0, v.dot(sol)); if (v.y < 0) c.setRGB(...suelo); else { c.setRGB(...bajo).lerp(new THREE.Color(...cenit), suave(v.y, 0, .55)); c.r += 2 * Math.pow(q, 70); c.g += 1.6 * Math.pow(q, 70); c.b += 1.2 * Math.pow(q, 70); } c.toArray(k, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(k, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors: true, side: THREE.BackSide, toneMapped: false}))); return new THREE.PMREMGenerator(renderer).fromScene(s, .012).texture; };
// nieve o hielo: rep = qué tan chico es el grano
export const matNieve = (op = {}, relleno = '') => { const b = relieve(512, 22, 5, 8.8); b.repeat.set(op.rep || .12, op.rep || .12); delete op.rep; const m = new THREE.MeshStandardMaterial({color: 0xdfe8f3, roughness: .72, bumpMap: b, bumpScale: 3, ...op}); m.userData.relleno = relleno; return m; };
// pino con ramas, de 1 de alto. Para un bosque: new THREE.InstancedMesh(pinoFino(8, 14), material, n)
export const pinoFino = (capas = 12, n = 22) => { const r = azar(5), P = []; for (let i = 0; i < capas; i++) { const u = i / capas, y0 = .10 + u * .80, R = (.30 * Math.pow(1 - u, .82) + .015), h = .16 * (1 - u * .45), giro = r() * 6; const pt = []; for (let j = 0; j < n; j++) { const a = giro + j / n * PI * 2, q = R * (j % 2 ? .62 + r() * .12 : .92 + r() * .20); pt.push([Math.cos(a) * q, y0 - (j % 2 ? .0 : .030 + r() * .02), Math.sin(a) * q]); } for (let j = 0; j < n; j++) { const a = pt[j], b = pt[(j + 1) % n]; P.push(0, y0 + h, 0, ...b, ...a, ...a, ...b, 0, y0 + .02, 0); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const t = new THREE.CylinderGeometry(.018, .030, .16, 7).translate(0, .06, 0).toNonIndexed(); t.deleteAttribute('uv'); t.deleteAttribute('normal'); const m = mergeGeometries([g, t]); m.computeVertexNormals(); m.setAttribute('uv', new THREE.Float32BufferAttribute(m.attributes.position.count * 2, 2)); return m; };
// la nieve se queda en las caras que miran hacia arriba
export const conNieve = (m, k = .5) => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 nw = inverseTransformDirection(normal, viewMatrix); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84,.90,.98), smoothstep(' + (k - .12).toFixed(2) + ',' + (k + .12).toFixed(2) + ', nw.y)); }'); }; return m; };
