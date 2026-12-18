/* 地球マップの海岸線を作る道具。world-atlas の陸地データを細かい格子に塗り、js/empire/earth-mask.js に書き出す。
   使い方: npm i world-atlas@2 topojson-client@3 d3-geo@3 を入れたフォルダで node tools/make-earth.js <node_modules の場所> */
const path = require('path'), fs = require('fs'), nm = process.argv[2] || 'node_modules';
const topo = require(path.resolve(nm, 'topojson-client')), land = require(path.resolve(nm, 'world-atlas/land-50m.json'));
const W = 900, H = 370, LON0 = -180, LON1 = 180, LAT0 = 78, LAT1 = -60; // 北から南へ
(async () => {
  // 日付変更線（経度180度）をまたぐ陸地は d3-geo で切り分けてから塗る。そのまま塗ると北の方に横縞が出る
  const d3 = await import(require('url').pathToFileURL(path.resolve(nm, 'd3-geo/dist/d3-geo.mjs')).href);
  const f = topo.feature(land, land.objects.land), k = W / (2 * Math.PI), proj = d3.geoEquirectangular().scale(k);
  // 縦方向は緯度の幅に合わせて引き伸ばす
  const sy = H / ((LAT0 - LAT1) * Math.PI / 180 * k), rings = []; let cur = null;
  const ctx = { moveTo(x, y) { cur = [[x, y]]; rings.push(cur); }, lineTo(x, y) { cur.push([x, y]); }, closePath() { if (cur) cur.push(cur[0]); }, arc() {}, rect() {} };
  d3.geoPath(proj.translate([W / 2, LAT0 * Math.PI / 180 * k]), ctx)(f);
  const bits = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    const yy = (y + .5) / sy, xs = [];
    for (const r of rings) for (let i = 0; i < r.length - 1; i++) { const [x1, y1] = r[i], [x2, y2] = r[i + 1]; if ((y1 > yy) !== (y2 > yy)) xs.push(x1 + (yy - y1) / (y2 - y1) * (x2 - x1)); }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const a = Math.max(0, Math.ceil(xs[i] - .5)), b = Math.min(W - 1, Math.floor(xs[i + 1] - .5)); for (let x = a; x <= b; x++) bits[y * W + x] = 1; }
  }
// 南極は使わないので消す
const bytes = Buffer.alloc(Math.ceil(W * H / 8)); for (let i = 0; i < W * H; i++) if (bits[i]) bytes[i >> 3] |= 1 << (i & 7);
const out = `/* 地球の陸地（world-atlas 1:50m から tools/make-earth.js で作成。Natural Earth はパブリックドメイン） */\nMS.EARTH_MASK = { w: ${W}, h: ${H}, lon: [${LON0}, ${LON1}], lat: [${LAT0}, ${LAT1}], data: '${bytes.toString('base64')}' };\n`;
fs.writeFileSync(path.join(__dirname, '../js/empire/earth-mask.js'), out); console.log('land', bits.reduce((a, b) => a + b, 0) / bits.length, out.length);
})();
