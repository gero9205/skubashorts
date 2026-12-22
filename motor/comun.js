// Base de las escenas 3D (three.js). Una escena es `export default function (motor, b, D) { … return {scene, camara,
// actualizar(t), luces(i, h)} }`; t y las marcas de b.m van en segundos dentro del plano. Guía: referencia/escenas.md.
// Cada cuadro es el promedio de N tomas con la cámara, la luz y el instante movidos tantito: de ahí salen el
// desenfoque de fondo, las sombras suaves, el oscurecido de los rincones y el barrido de movimiento. Todo depende
// solo de t (nada de azar sin semilla), así que se captura cuadro por cuadro igual que los beats.
import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';

export const {W, H, HORIZONTAL} = SK;                       // 1080 x 1920, o 1920 x 1080 si el video es horizontal
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const {clamp, lerp, tramo, ease, azar, fbm, ruido} = SK;
export const marca = (b, k, def) => (b.m && b.m[k] != null ? b.m[k] : def);        // segundo en que la voz dice esa palabra
// tiempo de la escena → tiempo con el que se diseñó: pares [segundo real, segundo del diseño]; entre pares va parejo
export function encajar(t, pares) { const p = [[0, 0], ...pares].filter(([a], i, L) => !i || a > L[i - 1][0] + .05); let i = 0; while (i < p.length - 2 && t > p[i + 1][0]) i++;
  if (p.length < 2 || t >= p[p.length - 1][0]) { const u = p[p.length - 1]; return u[1] + t - u[0]; } return p[i][1] + (t - p[i][0]) * (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]); }
export const suave = (t, a, b) => { const u = tramo(t, a, b); return u * u * (3 - 2 * u); };

// n puntos en [0,1)² bien repartidos (secuencia R2), barajados con semilla
export function puntos(n, semilla) {
  const r = azar(semilla), ox = r(), oy = r(), g = 1.324717957244746;
  const p = Array.from({length: n}, (_, i) => [(ox + (i + 1) / g) % 1, (oy + (i + 1) / (g * g)) % 1]);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  return p;
}
const disco = ([u, v]) => { const r = Math.sqrt(u), a = v * Math.PI * 2; return [r * Math.cos(a), r * Math.sin(a)]; };

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FINAL = /* glsl */`
  varying vec2 vUv; uniform sampler2D tA, tR; uniform float expo, vin, seed, corte, hayR, sat;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
  vec3 srgb(vec3 c){ return mix(c*12.92, 1.055*pow(max(c,vec3(1e-5)), vec3(1.0/2.4))-0.055, step(0.0031308, c)); }
  float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))+seed)*43758.5453); }
  void main(){
    vec3 c = texture2D(tA, vUv).rgb * expo;
    float l = dot(c, vec3(.2126,.7152,.0722)); c = max(mix(vec3(l), c, sat), 0.0);
    c = srgb(aces(c));
    vec2 q = vUv - .5; q.${HORIZONTAL ? 'y' : 'x'} *= .62; c *= 1.0 - vin * smoothstep(.12, .62, dot(q, q) * 1.9);
    c += (h(gl_FragCoord.xy) - .5) * .022;
    if (hayR > .5) {                                        // de «corte» hacia arriba: gráficos antiguos
      vec3 r = srgb(clamp(texture2D(tR, vUv).rgb, 0.0, 1.0));
      r = floor(r * 31.0 + .5) / 31.0;
      float y = vUv.y - corte; c = mix(c, r, step(0.0, y));
      if (corte > .001 && corte < .999) c += vec3(1.0,.62,.5) * exp(-abs(y) * 260.0) * 1.4;
    }
    gl_FragColor = vec4(c, 1.0);
  }`;

export function crearMotor(canvas, N) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true});
  renderer.debug.onShaderError = (gl, prog, vs, fs) => { window.__errorShader = (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(prog) || 'shader').trim().slice(0, 300); };
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const op = {type: THREE.HalfFloatType, depthBuffer: true};
  const toma = new THREE.WebGLRenderTarget(W, H, op), acum = new THREE.WebGLRenderTarget(W, H, {...op, depthBuffer: false});
  const retro = new THREE.WebGLRenderTarget(W / 4, H / 4, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType});
  const sumar = new FullScreenQuad(new THREE.ShaderMaterial({vertexShader: VERT, uniforms: {t: {value: toma.texture}, k: {value: 1 / N}},
    fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform float k; void main(){ gl_FragColor = vec4(min(texture2D(t,vUv).rgb, vec3(24.0))*k, 1.0); }',
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false, depthWrite: false}));
  const fin = new FullScreenQuad(new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: FINAL, depthTest: false, depthWrite: false,
    uniforms: {tA: {value: acum.texture}, tR: {value: retro.texture}, expo: {value: 1}, vin: {value: .55}, seed: {value: 0},
      corte: {value: 1}, hayR: {value: 0}, sat: {value: 1}}}));
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), .5, .6, 1);
  let tomaZ = null; const conVolumen = new FullScreenQuad(null);          // solo si la escena trae fuego o humo (esc.volumen)
  const pL = puntos(N, 5), pP = puntos(N, 9), pS = puntos(N, 13), pC = puntos(N, 21);
  const cam = new THREE.PerspectiveCamera(45, W / H, .02, 2000);
  const dx = V(0, 0, 0), dy = V(0, 0, 0), dz = V(0, 0, 0), T = V(0, 0, 0), B = V(0, 0, 0);

  // En horizontal la misma cámara se acerca un poco y pone lo importante a la derecha, porque las letras van a la izquierda.
  // Un plano puede decidirlo él: camara.horizontal = {acerca, cx, cy (px de 1920 x 1080), pos, mira, fov, …}
  const aLoAncho = c => { const q = {...c, cx: 1250, cy: 520, acerca: 1.25, ...c.horizontal}; q.fov = 2 * Math.atan(Math.tan(q.fov * Math.PI / 360) / q.acerca) * 180 / Math.PI; return q; };
  function enfocar(c, i) {          // c: {pos, mira, fov, foco (m), lente (radio, m), cy (px)}
    if (HORIZONTAL) c = aLoAncho(c);
    cam.fov = c.fov; cam.near = c.cerca || .02; cam.far = c.lejos || 2000; cam.position.copy(c.pos); cam.up.set(Math.sin(c.giro || 0), Math.cos(c.giro || 0), 0); cam.lookAt(c.mira);
    cam.updateMatrixWorld(); cam.matrixWorld.extractBasis(dx, dy, dz);
    const f = (H / 2) / Math.tan(c.fov * Math.PI / 360), foco = c.foco || c.pos.distanceTo(c.mira);
    const [lx, ly] = i < 0 ? [0, 0] : disco(pL[i]).map(q => q * (c.lente || 0));
    const [px, py] = i < 0 ? [.5, .5] : pP[i];
    cam.position.addScaledVector(dx, lx).addScaledVector(dy, ly);
    cam.setViewOffset(W, H, -lx * f / foco + px - .5 + (W / 2 - (c.cx || W / 2)), ly * f / foco + py - .5 + (H / 2 - (c.cy || 960)), W, H);
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
  }
  // luz direccional que se mueve en cada toma alrededor de dir (radio ang) → sombra suave
  function mover(luz, dir, ang, par, centro, dist) {
    T.set(Math.abs(dir.y) > .95 ? 1 : 0, Math.abs(dir.y) > .95 ? 0 : 1, 0).cross(dir).normalize(); B.copy(dir).cross(T);
    const [a, b] = disco(par);
    luz.position.copy(dir).addScaledVector(T, a * ang).addScaledVector(B, b * ang).normalize().multiplyScalar(dist).add(centro);
    luz.target.position.copy(centro); luz.target.updateMatrixWorld();
  }
  // luz del cielo: una dirección distinta del hemisferio en cada toma → rincones oscuros de verdad
  function cielo(luz, i, color, centro, dist) {
    const [u, v] = pC[i], r = Math.sqrt(u * .96), a = v * Math.PI * 2, d = V(r * Math.cos(a), Math.sqrt(1 - u * .96), r * Math.sin(a));
    luz.position.copy(d).multiplyScalar(dist).add(centro); luz.target.position.copy(centro); luz.target.updateMatrixWorld(); color(d, luz.color);
  }
  function dibujar(esc, t, opc = {}) {
    renderer.setRenderTarget(acum); renderer.setClearColor(0, 1); renderer.clear();
    const K = Math.min(esc.subtiempos || 8, N), abierto = (esc.obturador ?? .5) / 30;
    let previo = -1; const vol = esc.volumen;
    if (vol && !tomaZ) tomaZ = new THREE.WebGLRenderTarget(W, H, {...op, depthTexture: new THREE.DepthTexture(W, H, THREE.FloatType)});
    const aqui = vol ? tomaZ : toma;
    for (let i = 0; i < N; i++) {
      const k = Math.floor(i * K / N);
      if (k !== previo) { esc.actualizar(t + abierto * ((k + .5) / K - .5)); previo = k; }
      enfocar(esc.camara, i);
      esc.luces(i, {mover, cielo, sol: pS[i], N});
      renderer.setRenderTarget(aqui); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(esc.scene, cam);
      renderer.autoClear = false; renderer.setRenderTarget(acum);
      if (vol) { vol.poner(aqui, cam, i, N); conVolumen.material = vol.material; conVolumen.render(renderer); } else sumar.render(renderer);
      renderer.autoClear = true;
    }
    const b = esc.bloom || {}; bloom.strength = b.fuerza ?? .5; bloom.radius = b.radio ?? .6; bloom.threshold = b.umbral ?? 1;
    bloom.render(renderer, null, acum, 0, false);
    const u = fin.material.uniforms;
    u.hayR.value = 0; u.corte.value = 1;
    if (esc.retro) { const c = esc.retro.corte(t);
      if (c < 1) { esc.actualizar(t); enfocar(esc.camara, -1); esc.retro.entrar(); renderer.setRenderTarget(retro); renderer.clear();
        renderer.render(esc.scene, cam); esc.retro.salir(); u.hayR.value = 1; u.corte.value = c; } }
    u.expo.value = esc.exposicion || 1; u.vin.value = esc.vineta ?? .55; u.sat.value = esc.saturacion ?? 1; u.seed.value = (Math.round(t * 30) * 7.13) % 100;
    renderer.setRenderTarget(null); fin.render(renderer);
  }
  return {renderer, dibujar, cam};
}

// ---------------------------------------------------------------- ayudas para armar cosas
export function entorno(renderer, cajas, fondo = 0x05070a) {      // estudio invisible de cajas de luz → reflejos
  const s = new THREE.Scene(); s.background = new THREE.Color(fondo);
  cajas.forEach(([pos, tam, color, fuerza]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...tam), new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(fuerza)}));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); });
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}
export function lienzo(w, h, dibuja, {repite = false, nitido = false, lineal = false} = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibuja(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = lineal ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (nitido) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; } return t;
}
// relieve repetible de ruido en gris (para bumpMap)
export function relieve(n, escala, oct, semilla, f = x => x) {
  return lienzo(n, n, (c) => { const im = c.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n, v = y / n, q = (a, b) => fbm(a * escala, b * escala, semilla, oct);
      const k = (q(u, v) * (1 - u) + q(u - 1, v) * u) * (1 - v) + (q(u, v - 1) * (1 - u) + q(u - 1, v - 1) * u) * v;
      const g = 255 * clamp(f(k)), o = (y * n + x) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = g; im.data[o + 3] = 255; }
    c.putImageData(im, 0, 0); }, {repite: true, lineal: true});
}
export function malla(geo, mat, {sombra = true} = {}) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = sombra; return m; }
export function tubo(pts, r, mat, {n = 60, lados = 8, cerrado = false} = {}) {
  return malla(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, cerrado), n, r, lados, cerrado), mat); }
export function luzConSombra(scene, color, fuerza, caja, tam = 2048, sesgo = -.0004) {
  const l = new THREE.DirectionalLight(color, fuerza), c = l.shadow.camera; l.castShadow = true; l.shadow.mapSize.set(tam, tam);
  c.left = -caja; c.right = caja; c.top = caja; c.bottom = -caja; c.near = .05; c.far = caja * 8; l.shadow.bias = sesgo; l.shadow.normalBias = caja * .003;
  scene.add(l, l.target); return l; }

// ---------------------------------------------------------------- fuego y humo con volumen (esc.volumen = fuegoHumo())
// Hasta 3 chorros: llama(i, {pos, dir, r, largo, fuerza, azul}) y 4 nubes: nube(i, {pos, radios, densidad, color, sube}).
// Se ocultan detrás de lo que tienen enfrente (usa la profundidad de cada toma). plasma({…}) es la funda de una reentrada.
let RUIDO3 = null;
function ruido3() {                       // 64³ que se repite, 3 octavas
  if (RUIDO3) return RUIDO3;
  const n = 64, d = new Uint8Array(n * n * n), r = azar(404), red = [8, 16, 32].map(f => ({f, v: Float32Array.from({length: f * f * f}, r)}));
  const s = u => u * u * (3 - 2 * u);
  for (let z = 0, o = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, o++) { let a = .58, k = 0;
    for (const {f, v} of red) { const X = x * f / n, Y = y * f / n, Z = z * f / n, i = X | 0, j = Y | 0, l = Z | 0, u = s(X - i), w = s(Y - j), q = s(Z - l), g = (a1, b1, c1) => v[((l + c1) % f) * f * f + ((j + b1) % f) * f + (i + a1) % f];
      const c0 = lerp(lerp(g(0, 0, 0), g(1, 0, 0), u), lerp(g(0, 1, 0), g(1, 1, 0), u), w), c1 = lerp(lerp(g(0, 0, 1), g(1, 0, 1), u), lerp(g(0, 1, 1), g(1, 1, 1), u), w); k += a * lerp(c0, c1, q); a *= .5; }
    d[o] = 255 * clamp(k); }
  RUIDO3 = new THREE.Data3DTexture(d, n, n, n); RUIDO3.format = THREE.RedFormat; RUIDO3.minFilter = RUIDO3.magFilter = THREE.LinearFilter;
  RUIDO3.wrapS = RUIDO3.wrapT = RUIDO3.wrapR = THREE.RepeatWrapping; RUIDO3.unpackAlignment = 1; RUIDO3.needsUpdate = true; return RUIDO3;
}
export function fuegoHumo({sol = V(0, 1, 0), luz = [3, 2.4, 1.8], ambiente = [.35, .42, .55]} = {}) {
  const v4 = n => Array.from({length: n}, () => new THREE.Vector4(0, 0, 0, 0)), u = {tC: {value: null}, tZ: {value: null}, tN: {value: ruido3()}, inv: {value: new THREE.Matrix4()},
    ojo: {value: V(0, 0, 0)}, k: {value: 1}, semilla: {value: 0}, t: {value: 0}, sol: {value: sol}, cSol: {value: V(...luz)}, cAmb: {value: V(...ambiente)},
    fO: {value: v4(3)}, fD: {value: v4(3)}, fI: {value: v4(3)}, hC: {value: v4(4)}, hR: {value: v4(4)}, hK: {value: v4(4)},
    pC: {value: V(0, 0, 0)}, pA: {value: V(1, 0, 0)}, pF: {value: V(0, 1, 0)}, pI: {value: 0}};
  const material = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'out vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`precision highp float; precision highp sampler3D; in vec2 q; out vec4 sale;
    uniform sampler2D tC, tZ; uniform sampler3D tN; uniform mat4 inv; uniform vec3 ojo, sol, cSol, cAmb, pC, pA, pF; uniform float k, semilla, t, pI;
    uniform vec4 fO[3], fD[3], fI[3], hC[4], hR[4], hK[4];
    float N(vec3 p){ return texture(tN, p).r; }
    vec2 caja(vec3 o, vec3 d, vec3 a, vec3 b){ vec3 i = 1.0/(d + vec3(1e-6)), x = (a-o)*i, y = (b-o)*i, m = min(x,y), M = max(x,y); return vec2(max(max(m.x,m.y),m.z), min(min(M.x,M.y),M.z)); }
    vec3 llama(vec3 p, int i, out float op){              // p local: z a lo largo del chorro
      float R = fO[i].w, L = fD[i].w, s = p.z / L, r = length(p.xy); op = 0.0; if (s < 0.0 || s > 1.0) return vec3(0);
      float n = N(vec3(p.xy / (R*5.2), p.z / (R*11.0) - t*2.6*(22.0/L)) + float(i)*.37), n2 = N(vec3(p.xy / (R*2.1), p.z / (R*5.0) - t*5.1*(22.0/L)));
      float w = R * (.62 + 1.5*s + (n-.5)*(.35 + 2.4*s)), x = r / max(w, .01);
      float den = exp(-x*x*2.0) * pow(1.0 - s, 1.35) * (.72 + .7*n2);
      float dia = pow(.5 + .5*cos(p.z*6.2832/(R*2.7)), 5.0) * exp(-s*4.5) * exp(-x*x*5.0);
      vec3 c = mix(vec3(1.0,.60,.27), vec3(1.0,.27,.07), smoothstep(.1,.75,s + x*.28)); c = mix(c, vec3(1.0,.86,.66), exp(-x*x*3.5)*(1.0-s*.8));
      c = mix(c, vec3(.42,.5,1.0), fI[i].y * exp(-s*9.0) * smoothstep(.25,1.1,x)); return (c*den + vec3(1.0,.82,.7)*dia*1.3) * fI[i].x / R; }
    float humo(vec3 p, out vec3 col){ float d = 0.0; col = vec3(0); float a = N(p*.0085 + vec3(0,-t*.016,0)), b = N(p*.027 + vec3(t*.01,-t*.05,0)), c = N(p*.083 + vec3(0,-t*.12,t*.03));
      float n = a*.5 + b*.33 + c*.17;
      for (int i = 0; i < 4; i++) { if (hK[i].w <= 0.0) continue; vec3 e = (p - hC[i].xyz)/hR[i].xyz; float f = 1.0 - dot(e,e); if (f <= -.9) continue;
        float x = smoothstep(.0,.42, f*.9 + (n-.5)*2.3) * smoothstep(-.9,.1,f) * hK[i].w; d += x; col += hK[i].rgb*x; }
      col /= max(d,1e-4); return d; }
    void main(){
      vec3 base = min(texture(tC,q).rgb, vec3(24.0)); float z = texture(tZ,q).r;
      vec4 a = inv*vec4(q*2.0-1.0, -1.0, 1.0), b = inv*vec4(q*2.0-1.0, z*2.0-1.0, 1.0); vec3 A = a.xyz/a.w, B = b.xyz/b.w, d = normalize(B-A), o = A; float tm = z >= 1.0 ? 1e6 : length(B-A);
      float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))) + semilla); vec3 luz = vec3(0); float T = 1.0;
      // humo
      float h0 = 1e6, h1 = -1e6; for (int i = 0; i < 4; i++) { if (hK[i].w <= 0.0) continue; vec3 r = hR[i].xyz*1.36; vec2 c = caja(o,d,hC[i].xyz-r,hC[i].xyz+r); if (c.y > max(c.x,0.0)) { h0 = min(h0,max(c.x,0.0)); h1 = max(h1,c.y); } }
      float corte = 1e6;                                   // a qué distancia el humo ya tapa casi todo: lo usa la llama
      h1 = min(h1, tm); if (h1 > h0) { const int P = 9; float dt = (h1-h0)/float(P);
        for (int i = 0; i < P; i++) { vec3 p = o + d*(h0 + dt*(float(i)+j)), col; float den = humo(p,col); if (den < .002) continue;
          vec3 c2; float s = humo(p+sol*7.0,c2)*7.0 + humo(p+sol*20.0,c2)*15.0; float ab = 1.0-exp(-den*dt);
          vec3 l = cSol*(exp(-s*.8)*.8 + exp(-s*.2)*.22) + cAmb*(.75 + .45*clamp((p.y)/60.0,0.0,1.0));
          for (int m = 0; m < 3; m++) if (fI[m].x > 0.0) { vec3 c3 = fO[m].xyz + fD[m].xyz*min(fD[m].w*.45, 26.0); float D = length(p-c3); l += vec3(1.0,.42,.13)*fI[m].x*fO[m].w*6.0/(40.0 + D*D); }
          luz += T*ab*col*l; T *= 1.0-ab; if (T < .35 && corte > 1e5) corte = h0 + dt*float(i); if (T < .01) break; } }
      // chorros
      for (int i = 0; i < 3; i++) { if (fI[i].x <= 0.0) continue; vec3 w = fD[i].xyz, uu = normalize(abs(w.y) > .9 ? vec3(1,0,0)-w*w.x : cross(vec3(0,1,0),w)), vv = cross(w,uu), r = o - fO[i].xyz;
        vec3 ol = vec3(dot(r,uu),dot(r,vv),dot(r,w)), dl = vec3(dot(d,uu),dot(d,vv),dot(d,w)); float R = fO[i].w, L = fD[i].w; vec2 c = caja(ol,dl,vec3(-R*4.2,-R*4.2,0),vec3(R*4.2,R*4.2,L));
        c.x = max(c.x,0.0); c.y = min(c.y,tm); if (c.y <= c.x) continue; const int P = 9; float dt = (c.y-c.x)/float(P); vec3 e = vec3(0); float op;
        for (int m = 0; m < P; m++) e += llama(ol + dl*(c.x + dt*(float(m)+j)), i, op)*dt; luz += e * (c.x > corte ? T : mix(1.0,T,.25)); }
      // plasma de reentrada: cuerpo de 52 m a lo largo de pA, el aire llega desde -pF
      if (pI > 0.0) { vec3 pL = cross(pA,pF), r = o-pC; vec3 ol = vec3(dot(r,pA),dot(r,pF),dot(r,pL)), dl = vec3(dot(d,pA),dot(d,pF),dot(d,pL)); vec2 c = caja(ol,dl,vec3(-40,-10,-26),vec3(40,120,26)); c.x = max(c.x,0.0); c.y = min(c.y,tm);
        if (c.y > c.x) { const int P = 12; float dt = (c.y-c.x)/float(P); for (int m = 0; m < P; m++) { vec3 p = ol + dl*(c.x + dt*(float(m)+j));
          float aa = p.x/26.5, W = 5.0*sqrt(max(0.0, 1.0 - pow(max(aa,0.0)*1.0,4.0)))*step(-1.06,aa)*smoothstep(1.06,.98,aa); if (abs(aa) > 1.25) continue; W = max(W,.8*smoothstep(1.25,.95,abs(aa)));
          float f = max(p.y,0.0), st = N(vec3(p.x*.07, p.y*.012 - t*1.9, p.z*.07)), st2 = N(vec3(p.x*.2, p.y*.03 - t*4.4, p.z*.2));
          float rho = p.y < 0.0 ? length(p.yz) : abs(p.z), an = 1.2 + f*.06, g = exp(-pow((rho - W*(1.0+.012*f) - .9)/an, 2.0));
          float fr = p.y < 1.0 ? 1.15*exp(-pow((length(p.yz)-W-.9)/.8,2.0)) : 0.0, cola = exp(-f/34.0)*(.25+1.5*st*st2*2.0);
          float relleno = p.y > 0.0 ? exp(-pow(p.z/(W+1.0+f*.05),2.0)*1.3)*.4 : 0.0, orilla = smoothstep(1.25,1.0,abs(aa));
          vec3 col = mix(vec3(1.0,.62,.42), vec3(1.0,.22,.34), smoothstep(0.0,22.0,f)); col = mix(col, vec3(.55,.16,.75), smoothstep(16.0,75.0,f));
          luz += col*(g*cola + relleno*cola + fr)*orilla*pI*dt*.16; } } }
      sale = vec4(min(base*T + luz, vec3(24.0))*k, 1.0); }`});
  const api = {material, u, limpiar() { u.fI.value.forEach(v => v.set(0, 0, 0, 0)); u.hK.value.forEach(v => v.set(0, 0, 0, 0)); u.pI.value = 0; },
    llama(i, {pos, dir, r, largo, fuerza, azul = .7}) { u.fO.value[i].set(pos.x, pos.y, pos.z, r); u.fD.value[i].set(dir.x, dir.y, dir.z, largo); u.fI.value[i].set(fuerza, azul, 0, 0); },
    nube(i, {pos, radios, densidad, color = [.9, .88, .86]}) { u.hC.value[i].set(pos.x, pos.y, pos.z, 0); u.hR.value[i].set(...radios, 0); u.hK.value[i].set(...color, densidad); },
    plasma({pos, eje, flujo, fuerza}) { u.pC.value.copy(pos); u.pA.value.copy(eje); u.pF.value.copy(flujo); u.pI.value = fuerza; },
    tiempo(t) { u.t.value = t; },
    poner(toma, cam, i, N) { u.tC.value = toma.texture; u.tZ.value = toma.depthTexture; u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.ojo.value.copy(cam.position); u.k.value = 1 / N; u.semilla.value = (i * .61803398875) % 1; }};
  return api;
}
export {THREE};
