// La Tierra vista desde el espacio con continentes reales (contorno aproximado, trazado a mano en grados), nubes, hielo
// marino, neblina de azufre y luces de ciudades. Radio = 1. Todo se calcula en un domo (esc.scene.add(g.domo)), y un
// «tapón» invisible da la profundidad para que lo que pase por detrás del planeta no se vea.
import {THREE, V, azar} from 'escenario';
const T = {
  namerica: '-168,66 -166,68.5 -156,71 -141,70 -128,70 -115,68 -108,68 -95,68 -94,72 -88,69 -85,69.5 -81,69 -82,67 -87,66 -86,64.5 -93,62 -94.5,59 -92,57 -82.5,55 -82,52.5 -79.5,51.5 -79,54.5 -76.5,57 -78.5,60 -77.5,62.5 -70,61 -66,58.7 -64,60 -61,56 -56,52.5 -60,50 -66.5,50 -65,48 -64,46 -61,45.6 -66,43.6 -70,43.5 -70.5,41.8 -74,40.5 -75.5,37 -76,35 -81,31.5 -80,27 -80.5,25.2 -82.5,28 -84,30 -89,30.2 -94,29.5 -97.3,27.5 -97.5,22 -95.5,18.7 -91,18.6 -90,21 -87,21.5 -88.5,16 -83.5,15 -83.5,11 -80,9 -77.5,8.5 -80,7.5 -83,8.3 -85.7,10.5 -87.5,13 -93,15.5 -96,15.8 -102,18 -105.5,20.5 -106,23 -109.5,26 -112.5,30 -114.5,31.5 -111.2,26 -109.6,23 -112,25 -115,28 -117,32.5 -120.5,34.5 -122.5,37.5 -124.3,40.5 -124,46 -123,49 -128,51.5 -131,55 -135,58.5 -140,59.8 -146,61 -151,59.5 -154,58.5 -162,55 -165,54.5 -158,58 -162,59 -166,61.5 -161,64.5 -166,64.5',
  groenlandia: '-73,78 -67,80.5 -58,82.3 -45,82.7 -32,83.5 -20,82 -18,79 -20,75 -22,71.5 -26,69 -33,67.5 -40,65 -43,60 -48,61 -53,66 -51,69.5 -55,71 -58,75 -68,76',
  baffin: '-80,73.5 -72,71.5 -67,69 -62,66.5 -65,63 -72,64.5 -73,67.5 -80,70 -89,71 -89,73.5',
  ellesmere: '-90,77 -78,76.5 -70,79.5 -62,82.5 -75,83 -90,81.5',
  victoria: '-117,73 -105,73 -101,69.5 -115,69.5',
  banks: '-125,74 -116,73.5 -118,71.2 -125,71.8',
  melville: '-115,76.5 -95,77 -95,75 -112,74.8',
  devon: '-95,76.5 -80,75.7 -82,74.5 -94,74.6',
  terranova: '-59,47.7 -56,51.5 -53,47 -55.5,47',
  samerica: '-77.5,8.5 -75,11 -71.5,12.3 -68,11 -62,10.6 -57,6 -51,4.3 -50,0 -44,-2.5 -38,-3.5 -35,-6 -35,-9 -39,-13.5 -39.5,-19 -42,-23 -48,-26 -49,-29 -53.5,-34 -57,-34.7 -57.5,-38 -62,-39 -65,-41 -64,-43 -67,-46 -66,-48.5 -69,-51 -68.5,-53 -66,-55 -71,-54 -75,-50 -74,-44 -73.5,-39 -71.5,-31 -70,-23 -70.5,-18.5 -76,-14 -81,-6 -80.5,-2.5 -78.5,2 -77.5,6.5',
  africa: '-6,35.8 3,36.8 10,37.3 11,34 15,32.3 20,32 24,32 32,31.2 34,28 37,21.5 39.5,15.5 43,11.8 51,11.8 48,5 42,-1.5 39,-6 40.5,-11 40,-16 35,-20 35.5,-24 32.7,-26.5 30,-31 26,-34 19,-34.7 17,-30 14.5,-23 12,-17 13.7,-11 12,-5.5 9,-1 9.5,4 5,5.5 2,6.3 -4,5.2 -8,4.4 -13,8.5 -17,14.5 -17,21 -13,27.5 -9.7,30.5',
  madagascar: '49.3,-12 50.3,-15.7 47,-25 44,-25 43.5,-21.5 44.5,-16.3',
  eurasia: '-9,37 -9.3,43 -2,43.5 -1,46 -4.5,48.5 2,51 4.5,52.5 8.5,54 8,57 10.5,57.5 10.5,54.3 14,54 19,54.5 21,57 24,57.3 24,59.3 29.5,60 23,60 21.5,61 25,65 22,65.7 17,61.5 18.5,60 16.5,57 14.5,55.6 12.8,55.6 11,59 7,58 5,61 12,65.5 15,68.5 25.5,71 31,70 41,67 40,66 33.5,66.5 35,64.2 38,64.5 44,66 44,68.5 54,68.5 60.5,69.5 68,68.5 67,71.5 73,71.5 73.5,68 75,72.5 81,73.5 87,75 98,76.2 104,77.7 113,75.5 113,73.7 127,73 130,71 140,72.5 150,71.5 160,69.7 170,69.8 180,68.8 190,66.2 187,64.5 180,62.3 170,60 163,59.8 163,56 160,53 156.7,51 155.5,57 163.5,62.5 155,59.3 143,59.3 135,54.7 141,53 140,48.5 135,43.5 131,42.8 128,39.5 129.3,35.5 126.5,34.5 126.5,37.5 125,39.8 121.5,39 122,40.5 118,39 119,37.5 122.5,37 119.5,35 121.8,31.5 121.5,28.5 118,24.5 114,22.3 110,21 108,21.5 106,19 109,14 109,11.5 105,8.7 105,10.5 100.5,13.5 99.3,9.5 103.5,4 104,1.4 101,3 98.3,8 98.5,14 97,17 94.3,16 94.3,18.5 91.5,22.6 87,21.4 82,16.7 80,13.5 80,10.5 77.5,8 74.5,14 72.7,20 70,21 69,22.5 66.5,25.3 61.5,25.2 57,27 51,28 48.5,30.3 50,26.7 51.5,24.5 54,24 56.3,26.3 59.8,22.5 55,17 45,12.8 43,13.5 42.7,16.5 39,21.5 35,28 34.3,31.3 36,36.7 30.5,36.5 27,37 26.5,39.5 29.5,41.1 36,41.7 41.5,41.5 38,45 35,45.2 33,46 30.5,46 28,43 28.5,41.3 26,40.7 23.5,40.5 24,38 22.5,36.5 20,39.5 19.3,42 13.7,45.5 12.5,44 16,41.7 18.3,40 16.5,39.7 16,38 15.5,40 12,42 9,44.3 6,43 3.2,43 3,42 -0.3,39 -2,36.7 -5.5,36',
  bretana: '-5.5,50 1.3,51.2 1.5,52.7 -1.5,55 -2,57.5 -5,58.5 -6,56.5 -3,54.5 -5,53 -4.5,51.6',
  irlanda: '-10,52 -6,52.3 -6,55.2 -10,54.3',
  islandia: '-24,65.5 -22.5,64 -18.5,63.4 -13.7,65 -16,66.5 -21,66',
  svalbard: '11,79.5 20,80.3 27,80 21,78 16,76.8',
  novaya: '52,71 57,70.7 56,73.5 68,76.7 60,76 54,73.5',
  severnaya: '95,79.5 105,79 97,81',
  nsiberia: '138,75.8 150,75.2 140,73.8',
  honshu: '131,34.2 135,33.7 139,35 141,36 142,39.5 141,41.4 140,40 137,37 133,35.5',
  hokkaido: '140,42 143.5,42 145.5,43.4 142,45.4 141.2,43.3',
  kyushu: '130,33.5 131.7,33.3 131,31.3 130,32',
  shikoku: '132.4,33.6 134.5,34.2 134,33.2 133,32.9',
  sajalin: '142,46.2 143.5,49 143,54 142,51',
  taiwan: '120,23 121.7,25 121,22',
  luzon: '120.3,16 122,18.5 122,15 124,13 120.8,13.8',
  visayas: '122,11.5 125,12 125,10 123,9.5',
  mindanao: '122,7 125.5,9.8 126.4,7 125.3,5.7',
  borneo: '109,1.5 113,3 117,7 119,5 117.5,0.5 116,-4 111,-3 109.5,-1',
  sumatra: '95.3,5.6 100,2.5 104,-2 105.8,-5.8 102,-4 98.5,1.5',
  java: '105.2,-6.8 110.5,-6.5 114.5,-7.8 114,-8.6 106.5,-7.4',
  sulawesi: '119,0.8 124,1.5 120.5,0 122.5,-4.5 119.5,-5.5',
  sunda: '115.5,-8.2 119,-8.3 124,-8.5 120,-9.3',
  nguinea: '131,-0.8 135,-3 141,-2.6 147.5,-6 150.5,-10.5 146,-9 142,-9.2 138,-8 137,-5 132.5,-4',
  australia: '114,-22 122,-18 126,-14 130,-12 136,-12 136,-15 140,-17.5 142,-11 146,-19 153,-25.5 152.5,-32.5 150,-37.5 146,-39 140,-38 136,-34.8 131,-31.5 124,-33 118,-35 115,-34 115.7,-31.5 113.5,-26',
  tasmania: '145,-41 148,-41 147,-43.5',
  nznorte: '173,-35 178,-37.7 175,-41.5 174,-39',
  nzsur: '173,-40.7 174,-42 170.5,-46 167,-46 171,-42',
  ceilan: '80,9.5 81.8,7.5 80.5,6',
  cuba: '-84.5,22 -80,23 -74.5,20.2 -77.5,20',
  espanola: '-74,19.8 -68.5,18.7 -72,18.2',
  sicilia: '12.5,38 15.5,38.2 15,36.7',
  cerdena: '8.3,41 9.7,41 9.5,39.2 8.5,39',
  creta: '23.6,35.5 26.2,35.2 24,35',
  chipre: '32.4,35 34.4,35.5 33,34.6',
  antartida: '-180,-78 -150,-77 -120,-74 -100,-73 -75,-73 -65,-66 -57,-63.5 -60,-72 -60,-77 -35,-78 -15,-72 10,-70 40,-69 60,-67 90,-66.5 120,-66.5 145,-67 170,-71.5 165,-78 180,-78 180,-90 -180,-90'};
const LAGOS = ['50,47 53,46.5 53,41 54,37 50,37.5 49.5,41', '-92,47 -85,48.5 -84.5,46.5 -88,46.5', '-88,42 -86.2,42 -85,45.8 -87.5,45.5', '-84,46 -80,45.5 -82,43.2 -83.5,44', '-83,41.8 -79,42.8 -81,42.2', '31.8,0.3 34,0.3 34,-2.3 31.8,-2.3', '104,51.6 109.8,55.5 108,53'];
const SECO = [[5, 23, 22, 8], [25, 23, 14, 8], [47, 24, 9, 8], [58, 33, 10, 5], [103, 42, 12, 4], [85, 40, 9, 4], [133, -25, 13, 6], [122, -24, 8, 5], [21, -24, 6, 5], [-69, -24, 2.5, 6], [-111, 33, 7, 6], [-105, 29, 4, 5], [65, 43, 12, 4], [-68, -44, 3, 6]];
// [longitud, latitud, tamaño aproximado]
const CIUDADES = [[-99, 19.4, 9], [-103.4, 20.7, 5], [-100.3, 25.7, 5], [-117, 32.6, 4], [-98.2, 19, 4], [-101.6, 21.1, 3], [-89.6, 21, 2], [-106.5, 31.7, 3], [-90.5, 14.6, 3], [-84, 9.9, 2], [-79.5, 9, 2], [-82.4, 23.1, 2], [-70, 18.5, 2.5], [-66, 18.4, 2], [-118.2, 34, 9], [-122.2, 37.7, 6], [-122.3, 47.6, 4], [-112, 33.4, 5], [-115.1, 36.2, 3], [-105, 39.7, 4], [-96.8, 32.8, 7], [-95.4, 29.8, 7], [-90, 30, 3], [-84.4, 33.7, 6], [-80.2, 26, 5], [-81.4, 28.5, 4], [-82.4, 28, 3], [-87.7, 41.9, 8], [-83, 42.4, 5], [-81.7, 41.4, 3], [-79.4, 43.7, 5], [-73.6, 45.5, 4], [-74, 40.7, 10], [-75.2, 40, 6], [-77, 38.9, 6], [-71, 42.4, 5], [-93.2, 45, 4], [-90.2, 38.6, 4], [-94.6, 39.1, 3], [-86.8, 36.2, 3], [-123.1, 49.2, 3], [-114, 51, 2], [-113.5, 53.5, 2], [-97.1, 49.9, 1.5], [-66.9, 10.5, 3], [-74.1, 4.6, 5], [-75.6, 6.2, 3], [-78.5, -.2, 2], [-79.9, -2.2, 2], [-77, -12, 5], [-70.6, -33.4, 5], [-58.4, -34.6, 8], [-46.6, -23.5, 9], [-43.2, -22.9, 6], [-43.9, -19.9, 4], [-47.9, -15.8, 3], [-38.5, -3.7, 3], [-34.9, -8, 3], [-38.5, -13, 3], [-51.2, -30, 3], [-60, -3.1, 1.5], [-68.1, -16.5, 2], [-.1, 51.5, 8], [2.3, 48.9, 8], [4.5, 51.8, 8], [7, 51.4, 7], [13.4, 52.5, 5], [-3.7, 40.4, 5], [2.2, 41.4, 4], [-9.1, 38.7, 3], [12.5, 41.9, 4], [9.2, 45.5, 6], [16.4, 48.2, 3], [21, 52.2, 4], [37.6, 55.7, 7], [30.3, 59.9, 4], [30.5, 50.4, 3], [23.7, 38, 3], [29, 41, 6], [31.2, 30, 8], [35, 32, 4], [46.7, 24.7, 4], [55.3, 25.2, 5], [51.4, 35.7, 5], [67, 24.9, 5], [74.3, 31.5, 5], [77.2, 28.6, 9], [72.9, 19.1, 7], [88.4, 22.6, 6], [80.3, 13.1, 4], [77.6, 13, 5], [90.4, 23.8, 5], [100.5, 13.8, 5], [106.7, 10.8, 5], [103.8, 1.4, 4], [106.8, -6.2, 7], [112.7, -7.3, 4], [121, 14.6, 5], [114.1, 22.5, 9], [121.5, 31.2, 10], [116.4, 39.9, 8], [117.2, 39.1, 5], [126.9, 37.5, 8], [129, 35.2, 4], [139.7, 35.7, 10], [135.5, 34.7, 8], [136.9, 35.2, 5], [130.4, 33.6, 4], [141.3, 43, 3], [121.5, 25, 5], [104, 30.6, 5], [106.5, 29.5, 4], [114.3, 30.6, 4], [123.4, 41.8, 4], [3.4, 6.5, 5], [28, -26.2, 5], [18.4, -34, 3], [36.8, -1.3, 2.5], [-7.6, 33.6, 3], [3, 36.7, 3], [151.2, -33.9, 4], [145, -37.8, 4], [153, -27.5, 3], [115.9, -32, 2], [174.8, -36.9, 2]];

function costa(txt, r) {                  // parte cada orilla y la mueve un poco: costa con detalle
  let p = txt.split(' ').map(q => q.split(',').map(Number));
  for (let k = 0, am = .17; k < 4; k++, am *= .92) {
    const q = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); q.push(a);
      if (l < .25 || l > 60) continue;
      const u = (r() - .5) * 2 * am; q.push([(a[0] + b[0]) / 2 - dy * u, (a[1] + b[1]) / 2 + dx * u]);
    }
    p = q;
  }
  return p;
}
let MAPA = null, ORILLA = null;
export function mapaTierra() {            // R tierra, G seco, B luces
  if (MAPA) return MAPA;
  const w = 4096, h = 2048, X = l => (l + 180) / 360 * w, Y = l => (90 - l) / 180 * h, r = azar(31);
  const capa = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently: true}); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); return g; };
  const a = capa(), b = capa(), c = capa();
  const forma = (txt, col) => { const p = costa(txt, r); a.fillStyle = col; [0, -360].forEach(o => { a.beginPath(); p.forEach(([x, y]) => a.lineTo(X(x + o), Y(y))); a.closePath(); a.fill(); }); };
  Object.values(T).forEach(q => forma(q, '#fff')); LAGOS.forEach(q => forma(q, '#000'));
  for (let i = 0; i < 26; i++) { const u = i / 25; a.fillStyle = '#fff';                     // Kuriles y Aleutianas
    a.beginPath(); a.ellipse(X(155.5 - u * 9.5 + (r() - .5) * .5), Y(50.5 - u * 6.5 - Math.sin(u * 3.1) * .6), .5 + r() * 2.6, .4 + r() * 1.2, -.9, 0, 7); a.fill();
    const v = -165 - u * 28; a.beginPath(); a.ellipse(X(v < -180 ? v + 360 : v), Y(54.2 - Math.sin(u * 3.1) * 2.6 + (r() - .5) * .3), .5 + r() * 2.8, .4 + r() * .8, .2, 0, 7); a.fill(); }
  b.filter = 'blur(26px)'; SECO.forEach(([x, y, rx, ry]) => { b.fillStyle = '#fff'; b.beginPath(); b.ellipse(X(x), Y(y), rx / 360 * w, ry / 180 * h, 0, 0, 7); b.fill(); });
  c.globalCompositeOperation = 'lighter';
  const luz = (x, y, R, k) => { const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,255,255,${k})`); g.addColorStop(.35, `rgba(255,255,255,${k * .35})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, 2 * R, 2 * R); };
  CIUDADES.forEach(([x, y, s]) => { luz(X(x), Y(y), 2.5 + s * .95, .95);
    for (let i = 0; i < s * 11; i++) { const d = Math.pow(r(), 1.7) * (12 + s * 7), an = r() * 6.3; luz(X(x) + Math.cos(an) * d * 1.15, Y(y) + Math.sin(an) * d, 1.4 + r() * 2.4, .25 + r() * .55); } });
  const A = a.getImageData(0, 0, w, h), B = b.getImageData(0, 0, w, h).data, C = c.getImageData(0, 0, w, h).data;
  for (let i = 0; i < A.data.length; i += 4) { A.data[i + 1] = B[i]; A.data[i + 2] = C[i] * (A.data[i] / 255); }
  a.putImageData(A, 0, 0);
  const q = document.createElement('canvas'); q.width = 1024; q.height = 512; const qc = q.getContext('2d'); qc.filter = 'blur(5px)'; [-1024, 0, 1024].forEach(x => qc.drawImage(a.canvas, x, 0, 1024, 512));
  ORILLA = new THREE.CanvasTexture(q); ORILLA.colorSpace = THREE.NoColorSpace; ORILLA.wrapS = THREE.RepeatWrapping; ORILLA.minFilter = THREE.LinearFilter; ORILLA.generateMipmaps = false;
  MAPA = new THREE.CanvasTexture(a.canvas); MAPA.colorSpace = THREE.NoColorSpace; MAPA.wrapS = THREE.RepeatWrapping; MAPA.minFilter = MAPA.magFilter = THREE.LinearFilter; MAPA.generateMipmaps = false;
  return MAPA;
}
// grados → punto en la esfera (longitud 0 mira a +z, el este hacia +x, el norte hacia +y)
export const enGlobo = (lat, lon, r = 1) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return V(Math.cos(a) * Math.sin(o) * r, Math.sin(a) * r, Math.cos(a) * Math.cos(o) * r); };

const FRAG = /* glsl */`varying vec3 d; uniform sampler2D mapa, orilla; uniform vec3 ojo, sol, foco; uniform float t, hielo, nieve, azufre, frente, nube0, luces, nubes, expo, pluma;
  float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 e=vec2(0,1); return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z); }
  float f3(vec3 p){ float s=0.,a=.5; p+=19.7; for(int i=0;i<6;i++){ s+=a*n3(p); p=p*2.03+vec3(7.3,1.7,4.1); a*=.5; } return s; }
  vec3 estrellas(vec3 v){ vec3 g=floor(v*130.), c=(g+.5+.55*(vec3(h3(g),h3(g+9.),h3(g+21.))-.5))/130.; float q=h3(g+50.); return vec3(.9,.95,1.)*step(.94,q)*(1.-smoothstep(.0002,.0016,length(normalize(c)-v)))*(.4+4.*pow(h3(g+70.),5.)); }
  vec2 ll(vec3 n){ return vec2(atan(n.x,n.z), asin(clamp(n.y,-1.,1.))); }
  // neblina de azufre: nace en el volcán y el viento la lleva hacia el este, hasta cerrar la vuelta
  float velo(vec3 n){ if (azufre <= 0.) return 0.; vec2 q=ll(n), f=ll(foco); float dl=mod(q.x-f.x+.35,6.28318)-.35, on=f.y-.10*dl+.16*sin(dl*1.9+.6)+.07*sin(dl*4.3), an=.10+.10*min(max(dl,0.),3.5)+.22*smoothstep(2.5,6.3,frente);
    float c=exp(-pow(abs((q.y-on)/an),2.)), fr=1.-smoothstep(frente-.55,frente,dl+(n3(n*5.+9.)-.5)*.5), s=f3(vec3(cos(q.x)*2.6,sin(q.x)*2.6,q.y*8.)+vec3(f3(n*3.+t*.03)*1.6)); return azufre*c*fr*smoothstep(-.35,.0,dl)*(.35+1.15*smoothstep(.28,.72,s)); }
  void main(){ vec3 v=normalize(d), k=estrellas(v)*.8; float sc=max(dot(v,sol),0.); k+=vec3(1.,.93,.82)*(pow(sc,900.)*60.+pow(sc,60.)*.5+pow(sc,9.)*.05);
    float b=-dot(ojo,v), R2=dot(ojo,ojo), ds=b*b-(R2-1.), ap=sqrt(max(R2-b*b,0.)); vec3 pt=normalize(ojo+v*max(b,0.)); float lt=smoothstep(-.28,.35,dot(pt,sol));
    if (b>0.) { k+=vec3(.20,.48,1.)*exp(-max(ap-1.,0.)*62.)*(1.25*lt+.10); if (azufre>0.) k+=vec3(1.,.86,.58)*velo(pt)*exp(-pow(abs((ap-1.030)/.009),2.))*1.5*lt; }
    if (ds>0.&&b>0.) { vec3 N=ojo+v*(b-sqrt(ds)); vec2 q=ll(N); vec3 m=texture2D(mapa,vec2(q.x/6.28318+.5,q.y/3.14159+.5)).rgb; float tierra=smoothstep(.35,.65,m.r), la=abs(q.y)*57.3, r1=f3(N*9.), r2=f3(N*38.), L=dot(N,sol);
      vec3 ta=normalize(cross(vec3(0,1,0),N)+vec3(1e-4)), tb=cross(N,ta); float gx=f3(N*26.+ta*.12)-f3(N*26.-ta*.12), gy=f3(N*26.+tb*.12)-f3(N*26.-tb*.12); vec3 Nr=normalize(N-(ta*gx+tb*gy)*1.3*tierra); float Lr=dot(Nr,sol);
      vec3 bos=mix(vec3(.026,.062,.026),vec3(.075,.105,.045),r2), est=mix(vec3(.165,.140,.080),vec3(.115,.115,.060),r2), des=mix(vec3(.50,.36,.20),vec3(.62,.47,.28),r1), tun=mix(vec3(.16,.15,.11),vec3(.24,.22,.18),r2);
      float sec=smoothstep(.12,.55,m.g+(r1-.5)*.75+(r2-.5)*.35); vec3 s=mix(bos,est,smoothstep(.40,.62,r1)*.8); s=mix(s,des,sec); s=mix(s,tun,smoothstep(54.,68.,la+(r1-.5)*14.));
      bool sur=N.y<0.; float lin=sur?66.:nieve, bl=smoothstep(lin-4.,lin+4.,la+(r1-.5)*13.+(r2-.5)*6.); if (q.x<-.21&&q.x>-1.30&&la>59.&&!sur&&!(q.x<-1.02&&la<75.5)) bl=max(bl,smoothstep(.40,.50,r2+.12)); s=mix(s,vec3(.83,.88,.95),bl);
      vec3 mar=mix(vec3(.008,.040,.115),vec3(.014,.085,.17),r1); float cerca=texture2D(orilla,vec2(q.x/6.28318+.5,q.y/3.14159+.5)).r; mar=mix(mar,vec3(.022,.135,.185),smoothstep(.08,.62,cerca+(r2-.5)*.2)*.55);
      float lh=sur?70.:hielo, banq=la+(f3(N*7.+2.)-.5)*16.+(f3(N*30.)-.5)*5.+(sur?0.:6.*sin(q.x+.6)), ih=smoothstep(lh-1.2,lh+.5,banq), gri=.55+.45*smoothstep(.0,.035,abs(f3(N*95.)-.5))*smoothstep(.0,.05,abs(f3(N*33.+5.)-.47)), sue=smoothstep(lh-6.,lh,banq)*step(.56,f3(N*70.));
      vec3 ice=mix(vec3(.30,.50,.66),vec3(.82,.89,.96),gri)*(.90+.18*r2); mar=mix(mar,ice,max(ih,sue*.8)); float re=max(dot(reflect(v,N),sol),0.), esp=(pow(re,160.)*.55*(.45+.9*f3(N*60.))+pow(re,16.)*.10)*(1.-max(ih,tierra)); s=mix(mar,s,tierra);
      float luzD=smoothstep(-.06,.50,mix(L,Lr,.75*tierra))*1.15; vec3 Ns=N+sol*.012; float nb=smoothstep(.50,.72,f3(N*3.6+vec3(f3(N*2.9+t*.004)*2.3,t*.008,0.))+.42*(f3(N*12.+3.)-.5)+.16*(r2-.5))*nubes, so=smoothstep(.50,.72,f3(Ns*3.6+vec3(f3(Ns*2.9+t*.004)*2.3,t*.008,0.))+.42*(f3(Ns*12.+3.)-.5))*nubes;
      float ve=velo(N), mu=max(dot(N,-v),.16); s*=1.-so*.45; s*=1.-min(ve*.42,.5); vec3 c=s*luzD*vec3(1.08,1.02,.94)+vec3(1.,.82,.58)*esp*.55; c=mix(c,vec3(.95,.97,1.)*(smoothstep(-.10,.5,L)*1.12+.015),nb*.86);
      float noche=1.-smoothstep(-.10,.10,L); c+=vec3(1.,.62,.26)*pow(m.b,1.25)*noche*luces*(1.-nb*.7)*3.2; c+=mix(vec3(.010,.018,.040),vec3(.026,.034,.052)+s*.05,tierra)*noche;
      c=mix(c,vec3(1.,.87,.62)*(smoothstep(-.16,.45,L)*1.0+.01),clamp(ve*.46/pow(mu,.55),0.,.82));
      if (pluma>0.) { float dd=acos(clamp(dot(N,foco),-1.,1.)), bo=f3(N*42.+t*.12), rr=pluma*(1.+(bo-.5)*.7), pm=1.-smoothstep(rr*.72,rr,dd); c=mix(c,mix(vec3(.20,.16,.13),vec3(.62,.55,.47),bo)*(smoothstep(-.1,.5,L+(bo-.5)*.5)*1.25+.02),pm*.96*nube0); }
      float bo=1.-max(dot(N,-v),0.); k=c*(1.-.35*pow(bo,3.))+vec3(.20,.47,1.)*pow(bo,3.4)*(.95*smoothstep(-.25,.35,L)+.07); }
    gl_FragColor=vec4(k*expo,1.); }`;

// uniformes: ojo (cámara), sol, foco (volcán), hielo y nieve (latitud donde empiezan), azufre (0-1), frente (radianes de vuelta
// que lleva la neblina, 0-6.3), pluma (radio de la nube oscura), nube0 (su opacidad), luces, nubes, expo
export function crearGlobo() {
  const u = {mapa: {value: mapaTierra()}, orilla: {value: ORILLA}, ojo: {value: V(0, 0, 4)}, sol: {value: V(-.6, .3, .7).normalize()}, foco: {value: enGlobo(51.4, 157.2)}, t: {value: 0}, hielo: {value: 80}, nieve: {value: 72}, azufre: {value: 0}, frente: {value: 0}, nube0: {value: 1}, luces: {value: 1}, nubes: {value: 1}, expo: {value: 1}, pluma: {value: 0}};
  const domo = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: u, fragmentShader: FRAG,
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix*vec4(mat3(viewMatrix)*position*10.0,1.0); gl_Position = p; gl_Position.z = p.w*.9999; }'}));
  domo.frustumCulled = false; domo.renderOrder = -10;
  const tapon = new THREE.Mesh(new THREE.SphereGeometry(.998, 96, 64), new THREE.MeshBasicMaterial({colorWrite: false})); tapon.renderOrder = -9;
  return {domo, tapon, u};
}
