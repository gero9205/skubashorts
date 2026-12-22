// Columna de ceniza y nubes ardientes con volumen (volcanes, explosiones, tormentas de polvo). Se usa como esc.volumen, igual que fuegoHumo.
// Todo va en «radios de cráter» (S): una columna con bultos de coliflor, cabeza redonda, paraguas arriba y, si se pide,
// una corriente que baja pegada al terreno. La luz se calcula hacia el sol, así que los bultos se sombrean entre sí.
// Uso: const c = ceniza({...}); en actualizar(t): c.limpiar(); c.columna({...}); c.flujo({...}); c.tiempo(t).
import {THREE, V, azar, clamp} from 'escenario';

let TEX = null;
function bultos() {                       // 96³ que se repite: R, G, B = burbujas de 3, 6 y 13 celdas; A = ruido suave
  if (TEX) return TEX;
  const n = 96, d = new Uint8Array(n * n * n * 4), r = azar(77);
  const celdas = [3, 6, 13].map(f => { const p = new Float32Array(f * f * f * 3); for (let i = 0; i < p.length; i++) p[i] = r(); return {f, p}; });
  celdas.forEach(({f, p}, k) => { for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x * f / n, Y = y * f / n, Z = z * f / n, i = X | 0, j = Y | 0, l = Z | 0; let m = 9;
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const u = (i + a + f) % f, v = (j + b + f) % f, w = (l + c + f) % f, q = (w * f * f + v * f + u) * 3;
      const dx = i + a + p[q] - X, dy = j + b + p[q + 1] - Y, dz = l + c + p[q + 2] - Z, e = dx * dx + dy * dy + dz * dz; if (e < m) m = e; }
    d[(z * n * n + y * n + x) * 4 + k] = 255 * Math.sqrt(clamp(1 - m * 1.05)); } });
  const red = [4, 8, 16].map(f => ({f, v: Float32Array.from({length: f * f * f}, r)})), s = u => u * u * (3 - 2 * u), mz = (a, b, t) => a + (b - a) * t;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let k = 0, a = .57;
    for (const {f, v} of red) { const X = x * f / n, Y = y * f / n, Z = z * f / n, i = X | 0, j = Y | 0, l = Z | 0, u = s(X - i), w = s(Y - j), q = s(Z - l), g = (A, B, C) => v[((l + C) % f) * f * f + ((j + B) % f) * f + (i + A) % f];
      k += a * mz(mz(mz(g(0, 0, 0), g(1, 0, 0), u), mz(g(0, 1, 0), g(1, 1, 0), u), w), mz(mz(g(0, 0, 1), g(1, 0, 1), u), mz(g(0, 1, 1), g(1, 1, 1), u), w), q); a *= .5; }
    d[(z * n * n + y * n + x) * 4 + 3] = 255 * clamp(k); }
  TEX = new THREE.Data3DTexture(d, n, n, n); TEX.format = THREE.RGBAFormat; TEX.minFilter = TEX.magFilter = THREE.LinearFilter;
  TEX.wrapS = TEX.wrapT = TEX.wrapR = THREE.RepeatWrapping; TEX.unpackAlignment = 1; TEX.needsUpdate = true; return TEX;
}

export function ceniza({sol = V(0, 1, 0), luz = [3, 2.2, 1.5], ambiente = [.3, .38, .52], alturas = null, tam = 1} = {}) {
  const u = {tC: {value: null}, tZ: {value: null}, tN: {value: bultos()}, tH: {value: alturas}, tam: {value: tam}, inv: {value: new THREE.Matrix4()}, ojo: {value: V(0, 0, 0)}, k: {value: 1}, semilla: {value: 0}, t: {value: 0},
    sol: {value: sol.clone()}, cSol: {value: V(...luz)}, cAmb: {value: V(...ambiente)}, base: {value: V(0, 0, 0)}, S: {value: 1}, H: {value: 0}, perfil: {value: new THREE.Vector4(.3, 1, 1.3, 0)}, par: {value: V(0, 0, 0)},
    viento: {value: new THREE.Vector2()}, fase: {value: 0}, den: {value: 0}, claro: {value: V(.5, .47, .45)}, oscuro: {value: V(.2, .17, .155)}, brasa: {value: V(0, 3, 0)}, rayo: {value: new THREE.Vector4(0, 0, 0, 0)},
    fl: {value: new THREE.Vector4(0, 0, 0, 0)}, flF: {value: 0}, a: {value: V(0, 0, 0)}, b: {value: V(0, 0, 0)}, niebla: {value: new THREE.Vector4(0, 0, 0, 0)}, paso: {value: .3}, hueco: {value: 0}};
  const material = new THREE.ShaderMaterial({glslVersion: THREE.GLSL3, uniforms: u, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: 'out vec2 q; void main(){ q = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`precision highp float; precision highp sampler3D; in vec2 q; out vec4 sale;
    uniform sampler2D tC, tZ, tH; uniform sampler3D tN; uniform mat4 inv; uniform vec3 ojo, sol, cSol, cAmb, base, par, claro, oscuro, brasa, a, b; uniform vec4 perfil, rayo, fl, niebla; uniform vec2 viento; uniform float tam, k, semilla, t, S, H, fase, den, flF, paso, hueco;
    vec2 caja(vec3 o, vec3 d){ vec3 i = 1.0/(d + vec3(1e-6)), x = (a-o)*i, y = (b-o)*i, m = min(x,y), M = max(x,y); return vec2(max(max(m.x,m.y),m.z), min(min(M.x,M.y),M.z)); }
    float radio(float y){ return 1.0 + perfil.x*pow(max(y,0.0), perfil.y); }
    // cuánto adentro está el punto (en radios de cráter) y qué tan grandes son los bultos ahí
    float forma(vec3 p, out float R){
      float y = p.y; vec2 eje = viento*y*y; float rr = length(p.xz - eje), Rh = radio(H)*perfil.z; R = radio(min(y,H));
      float c = min(R - rr, y + 1.6); float hc = H - Rh;                              // tronco
      c = min(c, (hc - y)*1.2 + Rh*.35);
      vec2 eh = viento*hc*hc; float e = Rh - length(vec3(p.x-eh.x, (y-hc)*1.12, p.z-eh.y)); float m = clamp(.5 + .5*(e-c)/(Rh*.35), 0.0, 1.0); c = mix(c, e, m) + Rh*.0875*m*(1.0-m)*4.0*.5; R = mix(R, Rh, m*.75);
      if (hueco > 0.0) c = min(c, length(vec3(p.x-eh.x, (y-hc)*1.0, p.z-eh.y)) - Rh*hueco);
      if (par.y > 0.0) { float dy = y - par.x, gz = par.z*mix(1.0, .62, step(0.0, dy)), e2 = length(vec2(length(p.xz - viento*par.x*par.x)/par.y, dy/gz)), u2 = (1.0 - e2)*gz; R = mix(R, par.z*1.5, step(c, u2)); c = max(c, u2); }
      return c; }
    float humo(vec3 w, bool fino, out float hueq, out float alto, out float tipo){
      vec3 p = (w - base)/S; float R, c = den > 0.0 ? forma(p, R) : -1e3; float D = 0.0; hueq = .5; alto = p.y; tipo = 0.0; float lejos = min(0.0, c + min(R,7.0)*.60);
      if (den > 0.0 && c > -R*.62) { float A = min(R, 7.0); vec3 g = vec3(p.x, p.y - fase, p.z);
        vec4 n1 = texture(tN, g/15.0 + vec3(.13,.2,.71)); vec3 tw = (n1.a-.5)*vec3(1.7,.9,-1.3);
        vec4 n2 = texture(tN, (g+tw)/4.6); float g1 = smoothstep(1.2, 4.5, R);
        float n = mix((n1.b-.62)*.35, (n1.r-.60)*.62 + (n1.g-.60)*.34, g1)*A + ((n2.r-.6)*.62 + (n2.g-.6)*.34)*min(A,2.1)*.62; float fi = 0.0;
        if (fino) { vec4 n3 = texture(tN, (g+tw*1.2)/1.37); fi = (n3.r-.6)*.5 + (n3.g-.6)*.3; n += fi*min(A,2.0)*.2; }
        hueq = clamp(.5 + n/(A*.55), 0.0, 1.0); D = smoothstep(0.0, .16 + .05*R, c + n)*den; }
      if (fl.x > 0.0) { vec2 uv = w.xz/tam + .5; vec2 hh = texture(tH, uv).rg; float r = length(w.xz - base.xz), an = atan(w.z-base.z, w.x-base.x); vec3 dir = vec3(w.xz-base.xz,0.0).xzy/max(r,1.0); dir.y = 0.0;
        float Rf = fl.x*(.62 + .75*texture(tN, vec3(an*.318, .37, .61)).a), e = fl.y*(.30 + .95*smoothstep(.45,.97,r/Rf))*(1. - smoothstep(.86,1.0,r/Rf))*smoothstep(0.0,S*2.5,r); float piso = mix(hh.x, hh.y, .7), c2 = piso + e - w.y; 
        float da = an - 1.5708; da -= 6.28318*floor((da+3.14159)/6.28318); vec3 g = vec3(da*fl.x*.85, w.y - t*2.5 - r*.25, r - flF); if (c2 > -fl.y) { vec4 n1 = texture(tN, g/(fl.y*4.2)), n2 = texture(tN, g/(fl.y*1.25)+n1.a*.2); float n = ((n1.r-.6)*.9 + (n1.g-.6)*.55 + (n2.r-.6)*.34 + (fino ? (n2.b-.6)*.16 : 0.0))*fl.y*smoothstep(0.0,.4,e/fl.y);
          float d2 = smoothstep(0.0, fl.y*.12, c2 + n)*step(.01,e)*fl.w; if (d2 > D) { hueq = clamp(.5 + n/(fl.y*.8),0.0,1.0); tipo = 1.0; } D = max(D, d2); } float l2 = min(0.0, c2 + fl.y*.95)/S*.8; if (r > Rf) l2 = min(l2, (Rf-r)/S*.7); lejos = max(lejos, l2); }
      alto = den > 0.0 && D <= 0.0 ? lejos : (tipo > .5 ? (w.y-base.y)/S : p.y); if (D <= 0.0) alto = lejos; return D; }
    void main(){
      vec3 fondo = min(texture(tC,q).rgb, vec3(24.0)); float z = texture(tZ,q).r;
      vec4 A4 = inv*vec4(q*2.0-1.0, -1.0, 1.0), B4 = inv*vec4(q*2.0-1.0, z*2.0-1.0, 1.0); vec3 A = A4.xyz/A4.w, B = B4.xyz/B4.w, d = normalize(B-A), o = A; float tm = z >= 1.0 ? 1e7 : length(B-A);
      float j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))) + semilla); vec3 luz = vec3(0); float T = 1.0, t0 = 0.0, pesoT = 0.0;
      vec2 c = caja(o,d); c.x = max(c.x,0.0); c.y = min(c.y,tm);
      if (c.y > c.x && (den > 0.0 || fl.x > 0.0)) { float s = c.x + j*paso*S, dt = paso*S, hu, al, ti;
        for (int i = 0; i < 80; i++) { if (s > c.y || T < .015) break; vec3 w = o + d*s; float D = humo(w, true, hu, al, ti);
          float j2 = .55 + .9*fract(j*7.13 + float(i)*.61803); if (D <= .001) { s += max(dt*j2, -al*S*.85); continue; }
          float h2, a2, t2, u = S*(ti > .5 ? .55 : .8 + .10*min(al,12.0)); float os = humo(w+sol*u*.28,true,h2,a2,t2)*.28 + humo(w+sol*u*.85,false,h2,a2,t2)*.7 + humo(w+sol*u*2.1,false,h2,a2,t2)*1.5 + humo(w+sol*u*4.6,false,h2,a2,t2)*2.2; os *= u/S;
          float ci = humo(w+vec3(0.0,u*1.1,0.0),false,h2,a2,t2); float ab = 1.0-exp(-D*dt/S);
          vec3 col = mix(oscuro, claro, clamp(ti > .5 ? .30 : smoothstep(.5, 13.0, al)*.85 + .1, 0.0, 1.0)); float rin = mix(.16, 1.0, smoothstep(.22,.78,hu));
          vec3 l = cSol*(exp(-os*1.25)*.95 + exp(-os*.22)*.14)*mix(.6,1.0,rin) + cAmb*(.35 + .65*(1.0-.75*min(ci,1.0)))*rin;
          vec3 L = col*l; vec3 p = (w-base)/S;
          if (brasa.x > 0.0) { float dc = length(p*vec3(1.0,.62,1.0)), fe = brasa.x/(1.0 + dc*dc*.55); L += col*vec3(1.0,.30,.07)*fe*4.2*(.25+.75*rin);
            float fu = exp(-max(p.y,0.0)/brasa.y)*(1.0-smoothstep(.10,.50,hu + p.y*.02))*step(ti,.5)*(1.0-smoothstep(radio(p.y)*.4, radio(p.y)*1.15+.5, length(p.xz))); L += mix(vec3(1.0,.11,.012), vec3(1.0,.36,.07), fu)*fu*brasa.x*1.35*(.75 + brasa.z*.25); }
          if (rayo.w > 0.0) { vec3 e = (w-rayo.xyz)/S; L += col*vec3(.62,.74,1.0)*rayo.w/(.25 + dot(e,e)); }
          if (niebla.w > 0.0) L = mix(L, niebla.rgb, 1.0-exp(-s*niebla.w));
          luz += T*ab*L; T *= 1.0-ab; s += dt*j2*(1.0 + .03*float(i)); } }
      sale = vec4(min(fondo*T + luz, vec3(24.0))*k, 1.0); }`});
  const api = {material, u, limpiar() { u.den.value = 0; u.fl.value.set(0, 0, 0, 0); u.brasa.value.set(0, 3, 0); u.rayo.value.w = 0; u.par.value.set(0, 0, 0); u.viento.value.set(0, 0); u.hueco.value = 0; },
    // H = altura del frente; ancho, curva: cómo se abre; cabeza: tamaño de la bola de arriba; todo en radios de cráter (S)
    columna({base, S, H, ancho = .3, curva = 1, cabeza = 1.3, fase = 0, densidad = 5, viento = [0, 0], paraguas = null, hueco = 0}) { u.base.value.copy(base); u.S.value = S; u.H.value = H; u.perfil.value.set(ancho, curva, cabeza, 0); u.fase.value = fase; u.den.value = densidad; u.viento.value.set(...viento); u.hueco.value = hueco;
      if (paraguas) u.par.value.set(paraguas.y, paraguas.r, paraguas.grueso);
      const R = Math.max((1 + ancho * Math.pow(H, curva)) * cabeza, paraguas ? paraguas.r : 0) * 1.45 + 1, vx = viento[0] * H * H, vz = viento[1] * H * H, alto = Math.max(H, paraguas ? paraguas.y + paraguas.grueso * 1.6 : 0) * 1.1 + 2;
      u.a.value.set(base.x + S * (Math.min(0, vx) - R), base.y - S * 2, base.z + S * (Math.min(0, vz) - R)); u.b.value.set(base.x + S * (Math.max(0, vx) + R), base.y + S * alto, base.z + S * (Math.max(0, vz) + R)); },
    // corriente que baja: radio del frente y grueso en unidades del mundo
    flujo({base, S, radio, grueso, fase, densidad = 4, hasta = 0}) { u.base.value.copy(base); u.S.value = S; u.fl.value.set(radio, grueso, 0, densidad); u.flF.value = fase; const r = radio * 1.3; u.a.value.set(Math.min(u.a.value.x, base.x - r), Math.min(hasta, u.a.value.y), Math.min(u.a.value.z, base.z - r)); u.b.value.set(Math.max(u.b.value.x, base.x + r), Math.max(base.y + grueso * 1.5, u.b.value.y), Math.max(u.b.value.z, base.z + r)); },
    brasa(f, alto = 3, pulso = 1) { u.brasa.value.set(f, alto, pulso); }, rayo(p, f) { u.rayo.value.set(p.x, p.y, p.z, f); }, niebla(c, k) { u.niebla.value.set(c[0], c[1], c[2], k); }, paso(p) { u.paso.value = p; },
    colores(osc, cla) { u.oscuro.value.set(...osc); u.claro.value.set(...cla); }, luz(dir, c, amb) { u.sol.value.copy(dir); u.cSol.value.set(...c); u.cAmb.value.set(...amb); }, terreno(tex, tam2) { u.tH.value = tex; u.tam.value = tam2; }, tiempo(t) { u.t.value = t; },
    poner(toma, cam, i, N) { u.tC.value = toma.texture; u.tZ.value = toma.depthTexture; u.inv.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); u.ojo.value.copy(cam.position); u.k.value = 1 / N; u.semilla.value = (i * .61803398875) % 1; }};
  return api;
}
