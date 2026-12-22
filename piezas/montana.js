// Terrenos: una altura cualquiera, desgastada por «gotas» de lluvia (erosión) para que salgan barrancos de verdad.
import {THREE, azar, clamp, lerp, fbm} from 'escenario';
const suaviza = u => { u = clamp(u); return u * u * (3 - 2 * u); };

// f(x, z) → altura. Devuelve {alto(x, z), agua(x, z), textura (R altura, G altura suavizada), n, tam}
export function terreno({f, n = 512, tam, gotas = 90000, pasos = 46, fuerza = .32, semilla = 5, suave = 10}) {
  const h = new Float32Array(n * n), ag = new Float32Array(n * n), r = azar(semilla), c = tam / (n - 1), M = (x, z) => z * n + x;
  for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) h[M(x, z)] = f(x * c - tam / 2, z * c - tam / 2) / c;     // alturas en celdas
  const br = [], rad = 3; let sw = 0; for (let a = -rad; a <= rad; a++) for (let b = -rad; b <= rad; b++) { const d = Math.hypot(a, b); if (d < rad) { br.push([a, b, rad - d]); sw += rad - d; } } br.forEach(q => { q[2] /= sw; });
  for (let g = 0; g < gotas; g++) { let x = r() * (n - 9) + 4, z = r() * (n - 9) + 4, dx = 0, dz = 0, v = 1, w = 1, s = 0;
    for (let k = 0; k < pasos; k++) { const i = x | 0, j = z | 0, u = x - i, q = z - j, o = M(i, j), a = h[o], b = h[o + 1], d = h[o + n], e = h[o + n + 1], gx = (b - a) * (1 - q) + (e - d) * q, gz = (d - a) * (1 - u) + (e - b) * u, y = a * (1 - u) * (1 - q) + b * u * (1 - q) + d * (1 - u) * q + e * u * q;
      dx = dx * .08 - gx * .92; dz = dz * .08 - gz * .92; const l = Math.hypot(dx, dz); if (l < 1e-6) break; dx /= l; dz /= l; x += dx; z += dz; ag[o] += w; if (x < 4 || z < 4 || x > n - 6 || z > n - 6) break;
      const i2 = x | 0, j2 = z | 0, u2 = x - i2, q2 = z - j2, o2 = M(i2, j2), y2 = h[o2] * (1 - u2) * (1 - q2) + h[o2 + 1] * u2 * (1 - q2) + h[o2 + n] * (1 - u2) * q2 + h[o2 + n + 1] * u2 * q2, dy = y2 - y, cap = Math.max(-dy * v * w * 5, .01);
      if (s > cap || dy > 0) { const p = dy > 0 ? Math.min(dy, s) : (s - cap) * .28; s -= p; h[o] += p * (1 - u) * (1 - q); h[o + 1] += p * u * (1 - q); h[o + n] += p * (1 - u) * q; h[o + n + 1] += p * u * q; }
      else { const p = Math.min((cap - s) * fuerza, -dy); for (const [A, B, k2] of br) h[M(i + A, j + B)] -= p * k2; s += p; }
      v = Math.sqrt(Math.max(0, v * v - dy * 3.2)); w *= .985; } }
  for (let i = 0; i < h.length; i++) h[i] *= c;
  // copia suavizada (para lo que corre encima del terreno)
  const g = Float32Array.from(h), tmp = new Float32Array(n * n);
  for (let v = 0; v < 3; v++) { for (let z = 0; z < n; z++) { let s = 0; for (let x = -suave; x <= suave; x++) s += g[M(clamp(x, 0, n - 1), z)]; for (let x = 0; x < n; x++) { tmp[M(x, z)] = s / (2 * suave + 1); s += g[M(Math.min(n - 1, x + suave + 1), z)] - g[M(Math.max(0, x - suave), z)]; } }
    for (let x = 0; x < n; x++) { let s = 0; for (let z = -suave; z <= suave; z++) s += tmp[M(x, clamp(z, 0, n - 1))]; for (let z = 0; z < n; z++) { g[M(x, z)] = s / (2 * suave + 1); s += tmp[M(x, Math.min(n - 1, z + suave + 1))] - tmp[M(x, Math.max(0, z - suave))]; } } }
  const d = new Float32Array(n * n * 2); for (let i = 0; i < h.length; i++) { d[i * 2] = h[i]; d[i * 2 + 1] = Math.max(g[i], h[i] - 2); }
  const textura = new THREE.DataTexture(d, n, n, THREE.RGFormat, THREE.FloatType); textura.minFilter = textura.magFilter = THREE.LinearFilter; textura.needsUpdate = true;
  const leer = L => (x, z) => { const X = clamp((x / tam + .5) * (n - 1), 0, n - 1.001), Z = clamp((z / tam + .5) * (n - 1), 0, n - 1.001), i = X | 0, j = Z | 0, u = X - i, q = Z - j, o = M(i, j); return (L[o] * (1 - u) + L[o + 1] * u) * (1 - q) + (L[o + n] * (1 - u) + L[o + n + 1] * u) * q; };
  return {alto: leer(h), agua: leer(ag), suave: leer(g), textura, n, tam, c};
}

// malla de n × n vértices; denso > 1 junta los vértices hacia el centro (cx, cz). color(x, y, z, pendiente, agua, c) pinta cada vértice
export function mallaTerreno(T, {n = 560, denso = 1, cx = 0, cz = 0, detalle = 0, color, extra = null}) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * n * 3), C = new Float32Array(n * n * 3), X = new Float32Array(n * n), U = new Float32Array(n * n * 2), k = new THREE.Color(), ix = [], mitad = T.tam / 2;
  const eje = (i, c) => { const u = i / (n - 1) * 2 - 1, v = Math.sign(u) * Math.pow(Math.abs(u), denso); return c + (v > 0 ? v * (mitad - c) : v * (mitad + c)); };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = eje(i, cx), z = eje(j, cz), o = j * n + i; P[o * 3] = x; P[o * 3 + 2] = z; P[o * 3 + 1] = T.alto(x, z) + (detalle ? (fbm(x * .35, z * .35, 3.3, 3) - .5) * detalle : 0); U[o * 2] = x; U[o * 2 + 1] = z; }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; ix.push(a, c, b, b, c, d); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); g.computeVertexNormals(); const N = g.attributes.normal;
  for (let o = 0; o < n * n; o++) { const x = P[o * 3], y = P[o * 3 + 1], z = P[o * 3 + 2]; color(x, y, z, N.getY(o), T.agua(x, z), k); k.toArray(C, o * 3); if (extra) X[o] = extra(x, y, z, N.getY(o)); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (extra) g.setAttribute('extra', new THREE.BufferAttribute(X, 1)); return g;
}
export {suaviza, lerp};
