/* 地球マップの海岸線を作る道具。world-atlas の陸地データを細かい格子に塗り、js/empire/earth-mask.js に書き出す。
   使い方: npm i world-atlas@2 topojson-client@3 を入れたフォルダで node tools/make-earth.js <node_modules の場所> */
const path = require('path'), fs = require('fs'), nm = process.argv[2] || 'node_modules';
const topo = require(path.resolve(nm, 'topojson-client')), land = require(path.resolve(nm, 'world-atlas/land-50m.json'));
const W = 900, H = 370, LON0 = -180, LON1 = 180, LAT0 = 78, LAT1 = -60; // 北から南へ
const f = topo.feature(land, land.objects.land), rings = [];
for (const g of f.features) { const P = g.geometry.type === 'Polygon' ? [g.geometry.coordinates] : g.geometry.coordinates; for (const p of P) for (const r of p) rings.push(r); }
const bits = new Uint8Array(W * H);
for (let y = 0; y < H; y++) {
  const lat = LAT0 + (LAT1 - LAT0) * (y + .5) / H, xs = [];
  for (const r of rings) for (let k = 0; k < r.length - 1; k++) { const [x1, y1] = r[k], [x2, y2] = r[k + 1]; if ((y1 > lat) !== (y2 > lat)) xs.push(x1 + (lat - y1) / (y2 - y1) * (x2 - x1)); }
  xs.sort((a, b) => a - b);
  for (let k = 0; k + 1 < xs.length; k += 2) { const a = Math.max(0, Math.ceil((xs[k] - LON0) / (LON1 - LON0) * W - .5)), b = Math.min(W - 1, Math.floor((xs[k + 1] - LON0) / (LON1 - LON0) * W - .5)); for (let x = a; x <= b; x++) bits[y * W + x] = 1; }
}
// 南極は使わないので消す
const bytes = Buffer.alloc(Math.ceil(W * H / 8)); for (let i = 0; i < W * H; i++) if (bits[i]) bytes[i >> 3] |= 1 << (i & 7);
const out = `/* 地球の陸地（world-atlas 1:50m から tools/make-earth.js で作成。Natural Earth はパブリックドメイン） */\nMS.EARTH_MASK = { w: ${W}, h: ${H}, lon: [${LON0}, ${LON1}], lat: [${LAT0}, ${LAT1}], data: '${bytes.toString('base64')}' };\n`;
fs.writeFileSync(path.join(__dirname, '../js/empire/earth-mask.js'), out); console.log('land', bits.reduce((a, b) => a + b, 0) / bits.length, out.length);
