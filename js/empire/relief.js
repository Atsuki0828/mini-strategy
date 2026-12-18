/* Display-only terrain. Political ownership and picking stay on the original grid. */
(function (G) {
  const clamp = x => Math.max(0, Math.min(1, x));
  // Periodic, multi-scale roughness, shared across the terrain pages.
  function texture(seed) {
    const rnd = G.rng(seed ^ 0x4f61), out = new Float32Array(512 * 512);
    for (let n = 4; n <= 512; n *= 2) {
      const v = Float32Array.from({length:n*n}, () => rnd() - .5);
      const amp = 1.4 / n ** .24;
      for (let y = 0; y < 512; y++) {
        const b = y*n/512, a0 = Math.floor(b)*n, a1 = (a0+n)%(n*n);
        const t = b%1, f = t*t*(3-2*t);
        for (let x = 0; x < 512; x++) {
          const a = x*n/512, i = Math.floor(a), j = (i+1)%n;
          const u = a%1, g = u*u*(3-2*u);
          out[y*512+x] += amp*((v[a0+i]*(1-g)+v[a0+j]*g)*(1-f)+(v[a1+i]*(1-g)+v[a1+j]*g)*f);
        }
      }
    }
    return out;
  }

  // Signed shore distance in world units. Use a narrow halo at the date line.
  function coast(h, w, rows, step, wrap) {
    const pad = wrap ? 24 : 0, stride = w+2*pad;
    const d = new Float32Array(stride*rows).fill(32);
    const land = new Uint8Array(d.length);
    for (let y=0; y<rows; y++) for (let x=0; x<stride; x++) {
      const i = y*stride+x;
      land[i] = h[y*w+(x-pad+w)%w] > 0;
      if (x && land[i] !== land[i-1]) d[i] = d[i-1] = .5;
      if (y && land[i] !== land[i-stride]) d[i] = d[i-stride] = .5;
    }
    for (const k of [1,-1]) {
      for (let j=0; j<d.length; j++) {
        const i = k>0 ? j : d.length-1-j, x = i%stride, p = i-k*stride;
        const left = k>0 ? x>0 : x<stride-1;
        if (left) d[i] = Math.min(d[i],d[i-k]+1);
        if (p<0 || p>=d.length) continue;
        d[i] = Math.min(d[i],d[p]+1);
        if (left) d[i] = Math.min(d[i],d[p-k]+1.414);
        if (k>0 ? x<stride-1 : x>0) d[i] = Math.min(d[i],d[p+k]+1.414);
      }
    }
    return Float32Array.from(h,(v,i) => (v>0 ? step : -step)*d[Math.floor(i/w)*stride+pad+i%w]);
  }

  class Relief {
    constructor(world, w, rows, step, heights, ids, rgb) {
      const map = world.map;
      this.w = w; this.rows = rows; this.step = step;
      this.width = map.W; this.height = map.H; this.wrap = map.wrap;
      this.noise = texture(world.seed);
      this.coast = coast(heights,w,rows,step,map.wrap);
      this.rgb = rgb;
      this.cache = new Map();
      const rnd = G.rng(world.seed ^ 0x5014), props = this.props = [];
      // Groves share a centre, but vary in age, species and density.
      for (let j=0; j<map.W*map.H/290; j++) {
        const x = rnd()*map.W, y = rnd()*map.H;
        const i = Math.floor(y/step)*w+Math.floor(x/step);
        const reg = map.regs[ids[i]];
        if (!reg || this.coast[i]<2) continue;
        const forest = reg.land==='forest', mountain = reg.land==='mountain';
        const stone = rnd() < (mountain ? .88 : reg.land==='hill' ? .38 : .035);
        if (!stone && rnd() > (forest ? .97 : reg.land==='marsh' ? .4 : reg.land==='desert' ? .015 : .14)) continue;
        const count = stone ? 1 : 2+Math.floor(rnd()*(forest ? 9 : 4));
        for (let n=0; n<count; n++) {
          const X=x+(rnd()-.5)*29, Y=y+(rnd()-.5)*22;
          if (X<0 || X>=map.W || Y<0 || Y>=map.H) continue;
          const p=Math.floor(Y/step)*w+Math.floor(X/step);
          if (this.coast[p]<4 || Math.hypot(reg.x-X,reg.y-Y)<23) continue;
          const key = stone ? (mountain && heights[p]>.36 ? 'ridge':'rock') :
            rnd() < (heights[p]>.55 ? .12:.43) ? 'oak':'pine';
          const size = key==='ridge' ? 26+rnd()*22 : key==='rock' ? 8+rnd()*13 : 9+rnd()*14;
          props.push({x:X,y:Y,key,size,flip:rnd()<.5});
        }
      }
      props.sort((a,b)=>a.y-b.y);
    }

    // Sample the map and relief independently of the zoom and page boundaries.
    paint(ctx, X, Y, scale) {
      const {w,rows,step,coast,noise,rgb,props} = this;
      const W=ctx.canvas.width,H=ctx.canvas.height, im=ctx.createImageData(W,H), data=im.data;
      const period = 512*Math.max(1,Math.round(this.width/128))/this.width;
      for (let v=0; v<H; v++) {
        const y=Y+(v+.5)/scale, b=Math.max(0,Math.min(rows-1,y/step-.5));
        const row=(b|0)*w, next=Math.min(row+w,(rows-1)*w), f=b%1;
        const ny=(Math.floor(y*4)&511)*512;
        for (let u=0; u<W; u++) {
          const x=X+(u+.5)/scale, a=x/step-.5, col=Math.floor(a), t=a-col;
          const l=this.wrap ? (col+w)%w : Math.max(0,Math.min(w-1,col));
          const r=this.wrap ? (l+1)%w : Math.min(w-1,col+1);
          const i=row+l, j=row+r, k=next+l, m=next+r;
          const A=(1-f)*(1-t), B=(1-f)*t, C=f*(1-t), D=f*t;
          const nx=Math.floor(x*period)&511, n=noise[ny+nx];
          const grain=n-noise[((ny+1024)&262143)+((nx+2)&511)];
          const d=coast[i]*A+coast[j]*B+coast[k]*C+coast[m]*D+n*1.5+grain*.65;
          const p=(v*W+u)*4;
          let red,green,blue;
          if (d<0) {
            const depth = 1/(1-d*.082), surf=clamp(1+d*1.85)+clamp(1-Math.abs(d+2.4+n)*2)*.36;
            const wave=noise[ny+((Math.floor(x*period/4)+(ny>>9))&511)];
            const light=wave*12+grain*22+surf*145;
            red=12+depth*depth*73+light; green=42+depth*116+light; blue=63+depth*94+light;
          } else {
            const sand=clamp(1-d/2.35), light=n*21+grain*48;
            const shore=clamp((d-1)/3);
            red=(rgb[i*4]*A+rgb[j*4]*B+rgb[k*4]*C+rgb[m*4]*D)*shore+(151+76*sand)*(1-shore)+light;
            green=(rgb[i*4+1]*A+rgb[j*4+1]*B+rgb[k*4+1]*C+rgb[m*4+1]*D)*shore+(151+61*sand)*(1-shore)+light;
            blue=(rgb[i*4+2]*A+rgb[j*4+2]*B+rgb[k*4+2]*C+rgb[m*4+2]*D)*shore+(98+71*sand)*(1-shore)+light;
          }
          data[p]=red; data[p+1]=green; data[p+2]=blue; data[p+3]=255;
        }
      }
      ctx.putImageData(im,0,0);
      ctx.save(); ctx.scale(scale,scale); ctx.translate(-X,-Y);
      const endX=X+W/scale+50, endY=Y+H/scale+50;
      for (const p of props) {
        if (p.y>endY) break;
        if (p.x<X-50 || p.x>endX || p.y<Y-50) continue;
        const img=G.art.get('detail/'+p.key);
        if (!img) continue;
        ctx.save(); ctx.translate(p.x,p.y);
        const s=p.size;
        ctx.fillStyle='#16241552'; ctx.beginPath(); ctx.ellipse(s*.16,0,s*.39,s*.11,-.32,0,Math.PI*2); ctx.fill();
        if (p.flip) ctx.scale(-1,1);
        ctx.drawImage(img,-s*.5,-s*.86,s,s); ctx.restore();
      }
      ctx.restore();
    }

    draw(view, offset) {
      const {cam,c,ground}=view, z=cam.z;
      const scale=z>=3.4 ? 4 : 2, span=512/scale;
      const hw=view.w/(2*z), hh=view.h/(2*z), cx=cam.x-offset;
      const x0=Math.max(0,Math.floor((cx-hw)/span)), y0=Math.max(0,Math.floor((cam.y-hh)/span));
      const x1=Math.min(this.width,cx+hw)/span, y1=Math.min(this.height,cam.y+hh)/span;
      if (z<1.55 || (Math.ceil(x1)-x0)*(Math.ceil(y1)-y0)>32) {
        c.drawImage(ground,0,0); return;
      }
      // One texture pixel of overlap prevents filtering seams at fractional zoom.
      c.save(); c.beginPath(); c.rect(0,0,this.width,this.height); c.clip();
      for (let j=y0; j<y1; j++) for (let i=x0; i<x1; i++) {
        const key=scale+':'+i+':'+j, x=i*span-1/scale, y=j*span-1/scale;
        let page=this.cache.get(key);
        if (!page && this.budget <= 0) {
          // Keep panning responsive while the missing pages sharpen over subsequent frames.
          const sx = i*span, sy = j*span;
          c.drawImage(ground,sx,sy,span,span,sx,sy,span,span);
          continue;
        }
        if (!page) {
          this.budget--;
          if (this.cache.size>=36) {
            const first=this.cache.keys().next().value;
            page=this.cache.get(first); this.cache.delete(first);
          } else {
            page=document.createElement('canvas'); page.width=page.height=514;
          }
          this.paint(page.getContext('2d'),x,y,scale);
        } else this.cache.delete(key);
        this.cache.set(key,page);
        c.drawImage(page,x,y,514/scale,514/scale);
      }
      c.restore();
    }
  }
  G.Relief = Relief;
})(globalThis.MS);
