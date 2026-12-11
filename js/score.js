/* Dyski Sound Maps: draws a score for two places. Shared by the public map and the private score pages. */
const BLUE="#2433d6";
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* geography */
const rad=d=>d*Math.PI/180,deg=r=>r*180/Math.PI;
function distKm(a,b){const dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);const h=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;return 6371*2*Math.asin(Math.sqrt(h));}
function bearing(a,b){const y=Math.sin(rad(b.lon-a.lon))*Math.cos(rad(b.lat));const x=Math.cos(rad(a.lat))*Math.sin(rad(b.lat))-Math.sin(rad(a.lat))*Math.cos(rad(b.lat))*Math.cos(rad(b.lon-a.lon));return(deg(Math.atan2(y,x))+360)%360;}
function dayOfYear(d){return Math.floor((d-Date.UTC(d.getUTCFullYear(),0,0))/864e5);}
function daylight(lat,d){const dec=rad(23.44)*Math.sin(2*Math.PI*(284+dayOfYear(d))/365);const x=-Math.tan(rad(lat))*Math.tan(dec);if(x>=1)return 0;if(x<=-1)return 24;return 2*deg(Math.acos(x))/15;}
function solar(lon,d){const h=d.getUTCHours()+d.getUTCMinutes()/60+lon/15;return((h%24)+24)%24;}
const hhmm=h=>String(Math.floor(h)).padStart(2,"0")+":"+String(Math.floor((h%1)*60)).padStart(2,"0");
function utm(lat,lon){const a=6378137,f=1/298.257223563,k0=.9996,e2=f*(2-f),ep2=e2/(1-e2);const zone=Math.floor((lon+180)/6)+1,l0=rad((zone-1)*6-177),p=rad(lat);
  const N=a/Math.sqrt(1-e2*Math.sin(p)**2),T=Math.tan(p)**2,C=ep2*Math.cos(p)**2,A=Math.cos(p)*(rad(lon)-l0);
  const M=a*((1-e2/4-3*e2*e2/64-5*e2**3/256)*p-(3*e2/8+3*e2*e2/32+45*e2**3/1024)*Math.sin(2*p)+(15*e2*e2/256+45*e2**3/1024)*Math.sin(4*p)-(35*e2**3/3072)*Math.sin(6*p));
  const E=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120)+5e5;let Nn=k0*(M+N*Math.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720));if(lat<0)Nn+=1e7;
  return{zone,band:"CDEFGHJKLMNPQRSTUVWX"[Math.floor((lat+80)/8)]||"X",E,N:Nn};}

/* seeded randomness */
function hashStr(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

/* score glyphs */
const GLYPHS=[["M3 13L13 3M3 3L13 13M1 5L5 1M11 1L15 5","strike"],["M4 14L3 9M6.5 14L6.5 8M9 14L10 9M11.5 14L13 10.5","texture"],["M2 12V6H14V12","hold"],["M2 6Q8 14 14 6","swell"],["M8 2V14M4 6H12","single event"],["M4 4H12V12H4ZM4 4L2 2M12 4L14 2M12 12L14 14M4 12L2 14","room"],["M4 12h.1M12 12h.1M8 5h.1","sparse"],["M3 14L8 3L13 14M5.2 9H10.8","rise"],["M2 12L6 6L10 11L14 4M14 4L11 5M14 4V7","unstable"],["M3 11Q8 16 13 11M8 2V9M5 4L11 7M11 4L5 7","drone"],["M8 2V13M5 5H11M3 10Q8 16 13 10","fixed pitch"],["M5 3Q2 14 8 14Q14 14 11 3","repeat"],["M4 3L12 8L4 13","answer"],["M1 11Q8 1 15 11","fade"]];
const glyph=(i,x,y,s=1,col=BLUE)=>`<path d="${GLYPHS[i][0]}" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${col}" stroke-width="${1.3/s}" stroke-linecap="round" stroke-linejoin="round"/>`;

/* text that has to fit: the advance widths of U001 regular (per 1000 em, from fonts/u001-reg.woff2), so lines can be
   measured before drawing, in the browser and in the score job alike, instead of guessing from the number of letters */
const U001W=(()=>{const m={};[[32,"98,98,du,hf,hf,ro,l0,98,98,98,hf,ro,98,98,98,98,hf,hf,hf,hf,hf,hf,hf,hf,hf,hf,98,98,ro,ro,ro,ec,ro,ki,hf,jh,jz,fw,fd,ki,jz,7o,fd,ig,ev,p3,jz,l0,ge,li,hy,hy,hf,jz,jz,ro,jz,iy,gw,98,98,98,du,du,hf,ev,fw,ev,fw,ev,a9,fw,fw,6o,6o,ev,6o,o3,fw,fw,fw,fw,9r,du,a9,fw,fd,o3,fd,fd,db,cb,du,cb,ro"],[160,"98,98,hf,hf"],[165,"hf,du,hf,hf,du,ba,fd,ro,98,du,du,hf,ro,ar,ar,hf,fd,hf,98,hf,ar,ba,fd,ro,ro,ro,ec,ki,ki,ki,ki,ki,ki,r5,jh,fw,fw,fw,fw,7o,7o,7o,7o,jz,jz,l0,l0,l0,l0,l0,ro,l0,jz,jz,jz,jz,iy,ge,gw,ev,ev,ev,ev,ev,ev,nk,ev,ev,ev,ev,ev,6o,6o,6o,6o,fw,fw,fw,fw,fw,fw,fw,ro,fw,fw,fw,fw,fw,fd,fw,fd,ki,ev,ki,ev,ki,ev,jh,ev"],[268,"jh,ev,jz,ig,jz,fw,fw,ev"],[278,"fw,ev,fw,ev,fw,ev"],[286,"ki,fw"],[290,"ki,fw"],[296,"7q,6p,7o,6o"],[302,"7o,6o,7o,6o,mj,dd"],[310,"ig,ev,e2,ev,6o,ev,6o,ev,98,ex,a3,ev,6o,jz,fw,jz,fw,jz,fw,j1,jr,g0,l0,fw"],[336,"l0,fw,ro,p3,hy,9r,hy,9r,hy,9r,hy,du"],[350,"hy,du,hy,du,hf,a9,hf,ba,fo,9b,k2,fy,jz,fw"],[366,"jz,fw,jz,fw,jz,fw"],[376,"iy,gw,db,gw,db,gw,db"],[402,"hf"],[710,"hf,hf"],[713,"hf"],[728,"hf,hf,hf,hf,hf,hf"],[915,"fg"],[920,"l3"],[923,"kl"],[926,"hh"],[928,"k2"],[931,"gh"],[933,"j1,mn"],[936,"m4,kl"],[945,"fg,ex,dw,ex,ex,bu,fy,ex,6p,dw,ef,fg,fg,bu,fy,fy,ex,cc,gh,cv,ex,jk,dd,j1,l3"],[977,"fg"],[981,"j1,l3"],[8192,"dl,r6,dl,r6,92,6s,4j,4j,3e,5f,1i"],[8208,"98,98,98,hf,ro"],[8215,"dw,98,98,98"],[8220,"du,du,du"],[8224,"hf,hf,du"],[8230,"ro"],[8239,"5f,ro"],[8242,"99,hh"],[8249,"a9,a9"],[8252,"eo"],[8287,"6s"],[8304,"at"],[8308,"ar,at,at,at,at,at"],[8319,"at"],[8359,"q9"],[8364,"hf"]].forEach(([s,t])=>t.split(",").forEach((v,i)=>m[s+i]=parseInt(v,36)));return m;})();
function textW(s,size){let w=0;for(const ch of String(s))w+=U001W[ch.codePointAt(0)]??570;return w*size/1000*1.03;}
/* the largest size from hi down to lo (in halves) at which one line fits */
function fitSize(s,maxW,hi,lo){for(let z=hi;z>lo;z-=.5)if(textW(s,z)<=maxW)return z;return lo;}
/* words in colours, [[text, colour, startsNewLine], ...], wrapped into lines no wider than maxW at this size */
function wrapRuns(runs,size,maxW){
  const lines=[[]];let w=0;
  runs.forEach(([t,c,nl])=>{String(t).split(/\s+/).filter(Boolean).forEach((word,i)=>{
    const ln=lines[lines.length-1],ww=textW((ln.length?" ":"")+word,size);
    if(ln.length&&((nl&&i===0)||w+ww>maxW)){lines.push([[word,c]]);w=textW(word,size);}else{ln.push([word,c]);w+=ww;}});});
  return lines;
}
const lineW=(ln,size)=>textW(ln.map(x=>x[0]).join(" "),size);
/* tries each size, biggest first, until the lines all fit within maxLines; the last resort squeezes a line that still won't */
function fitRuns(runs,maxW,sizes,maxLines){
  for(const z of sizes){const ls=wrapRuns(runs,z,maxW);if(ls.length<=maxLines&&ls.every(l=>lineW(l,z)<=maxW))return{size:z,lines:ls};}
  const z=sizes[sizes.length-1];return{size:z,lines:wrapRuns(runs,z,maxW),squeeze:true};
}
/* one <text> per line, each word run in its own colour */
function runLines(fit,x,y,lh,maxW,attrs){
  return fit.lines.map((ln,i)=>{let h="",prev=null;ln.forEach(([t,c],j)=>{h+=(c===prev?" ":(prev?"</tspan> ":"")+`<tspan fill="${c}">`)+esc(t);prev=c;});
    const sq=lineW(ln,fit.size)>maxW?` textLength="${maxW}" lengthAdjust="spacingAndGlyphs"`:"";
    return `<text x="${x}" y="${(y+i*lh).toFixed(1)}" font-size="${fit.size}"${attrs||""}${sq}>${h}</tspan></text>`;}).join("");
}

/* map symbols, drawn at x,y in sheet pixels */
const SYM={
  tree:(x,y)=>`M${x} ${y+2.6}V${y}M${x-1.7} ${y-1.5}a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0`,
  conifer:(x,y)=>`M${x} ${y+2.6}V${y+1}M${x-1.9} ${y+1}L${x} ${y-3}L${x+1.9} ${y+1}Z`,
  tuft:(x,y)=>`M${x-2.6} ${y}l1 -2.4M${x} ${y}v-3M${x+2.6} ${y}l-1 -2.4`,
  scrub:(x,y)=>`M${x-1.1} ${y}a1.1 1.1 0 1 0 2.2 0a1.1 1.1 0 1 0 -2.2 0`,
  sand:(x,y)=>`M${x} ${y}h.1M${x+2} ${y+1.5}h.1M${x-2} ${y+1.2}h.1`,
  rock:(x,y)=>`M${x-2} ${y+1.5}L${x} ${y-1.6}L${x+2} ${y+1.5}`,
  marsh:(x,y)=>`M${x-3} ${y}h6M${x-1.4} ${y}l-.9 -2.3M${x+1.4} ${y}l.9 -2.3`
};

function fixWinding(fc){const geoms=fc.type==="FeatureCollection"?fc.features.map(f=>f.geometry):[fc.geometry||fc];const polys=[];for(const g of geoms){if(g.type==="Polygon")polys.push(g.coordinates);else if(g.type==="MultiPolygon")polys.push(...g.coordinates);}
  return{type:"Feature",geometry:{type:"MultiPolygon",coordinates:polys.map(p=>d3.geoArea({type:"Polygon",coordinates:p})>2*Math.PI?p.map(r=>r.slice().reverse()):p)}};}
function decode(D){const v=D.dem.split(",").map(Number),n=D.ng,z=new Float64Array(n*n);
  for(let j=0;j<n;j++){let acc=0;for(let i=0;i<n;i++){const k=j*n+i;acc=i?acc+v[k]:v[k];z[k]=acc;}}
  D.z=z;let mn=1e9,mx=-1e9;for(const x of z){if(x>.5){mn=Math.min(mn,x);mx=Math.max(mx,x);}}D.zmin=mn;D.zmax=mx;D.utm=utm(D.lat,D.lon);
  D.by={};for(const f of D.f)(D.by[f[0]]=D.by[f[0]]||[]).push(f);}
function decode(D){if(D.z)return D;const v=D.dem.split(",").map(Number),n=D.ng,z=new Float64Array(n*n);
  for(let j=0;j<n;j++){let acc=0;for(let i=0;i<n;i++){const k=j*n+i;acc=i?acc+v[k]:v[k];z[k]=acc;}}
  D.z=z;let mn=1e9,mx=-1e9;for(const x of z){if(x>.5){mn=Math.min(mn,x);mx=Math.max(mx,x);}}if(mx<0){mx=0;mn=0;}D.zmin=mn;D.zmax=mx;
  D.by={};for(const f of D.f)(D.by[f[0]]=D.by[f[0]]||[]).push(f);return D;}
let L50=null;
/* one place drawn as a map in fine black lines, like the original Sound Maps sheets:
   coastline, water, contours and roads, no words. m maps data units (0..1000 across the place) to sheet pixels */
/* map lines and text are mid grey, matching the original plotted scores */
const MAP="#767676",TXT=MAP,PA="#2433d6",PB="#e8650a";
function localMap(D,m,r,dot){
  const n=D.ng,get=c=>D.by[c]||[],u2=x=>x.toFixed(1);
  const line=a=>{let d="";for(let i=0;i<a.length;i+=2){const p=m(a[i],a[i+1]);d+=(i?"L":"M")+u2(p[0])+" "+u2(p[1]);}return d;};
  const poly=f=>f[1].length>=6?line(f[1])+(f[5]?"Z":""):"";
  const el=(u,v)=>{const i=Math.round(u/1000*(n-1)),j=Math.round(v/1000*(n-1));return(i<0||j<0||i>=n||j>=n)?null:D.z[j*n+i];};
  let o="";
  /* sea as stipple, from the height data */
  let sea="";for(let k=0;k<26000;k++){const u=r()*1200-100,v=r()*1200-100,z=el(u,v);if(z!==null&&z<.5){const p=m(u,v);sea+=`M${u2(p[0])} ${u2(p[1])}h.1`;}}
  o+=`<path d="${sea}" stroke="${MAP}" stroke-width="1" stroke-linecap="round"/>`;
  /* contours */
  const iv=[2,5,10,20,25,50,100].find(x=>(D.zmax-Math.max(0,D.zmin))/x<=22)||100;D.iv=iv;
  const lv=[];for(let h=iv;h<D.zmax;h+=iv)lv.push(h);D.nlev=lv.length;
  const g2u=x=>(x-.5)*1000/(n-1),onB=p=>p[0]<=.01||p[1]<=.01||p[0]>=n-.01||p[1]>=n-.01;
  const zz=Array.from(D.z);d3.blur2({data:zz,width:n,height:n},1);
  let cl="";for(const c of d3.contours().size([n,n]).thresholds(lv)(zz))for(const pg of c.coordinates)for(const ring of pg){let pen=false;for(const p of ring){if(onB(p)){pen=false;continue;}const q=m(g2u(p[0]),g2u(p[1]));cl+=(pen?"L":"M")+u2(q[0])+" "+u2(q[1]);pen=true;}}
  o+=`<path d="${cl}" fill="none" stroke="${MAP}" ${dot?'stroke-width=".6" stroke-dasharray="1 2.2"':'stroke-width=".45"'}/>`;
  /* water and coastline */
  o+=`<path d="${get("water").map(poly).join("")}" fill="none" stroke="${MAP}" stroke-width=".7"/>`;
  o+=`<path d="${get("stream").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width=".5" stroke-dasharray="3 1.5"/><path d="${get("river").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width="1.1"/><path d="${get("coast").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width="1"/>`;
  /* land cover: woods, moor and heath, scrub, sand, marsh, as sparse black symbols */
  const scatter=(cat,fn,dens,cap)=>{let s="",cnt=0;for(const f of get(cat)){if(f[1].length<6)continue;const pg=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let i=0;i<f[1].length;i+=2){const p=[f[1][i],f[1][i+1]];pg.push(p);x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);}
    const k=Math.min(50,Math.round(Math.abs(d3.polygonArea(pg))/dens));let t=0,pl=0;while(pl<k&&t<k*5&&cnt<cap){t++;const p=[x0+r()*(x1-x0),y0+r()*(y1-y0)];if(d3.polygonContains(pg,p)){const q=m(p[0],p[1]);s+=fn(q[0],q[1]);pl++;cnt++;}}}return s;};
  let lc=scatter("wood",(x,y)=>r()<.5?SYM.tree(x,y):SYM.conifer(x,y),300,700)+scatter("moor",SYM.tuft,320,400)+scatter("scrub",SYM.scrub,260,400)+scatter("marsh",SYM.marsh,220,250);
  o+=`<path d="${lc}" fill="none" stroke="${MAP}" stroke-width=".5"/><path d="${scatter("sand",SYM.sand,90,600)}" stroke="${MAP}" stroke-width=".9" stroke-linecap="round"/>`;
  D.cover={wood:get("wood").length,moor:get("moor").length+get("marsh").length};
  /* field boundaries, footpaths, tracks and buildings, in the finest lines */
  o+=`<path d="${get("hedge").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width=".3"/>`;
  o+=`<path d="${get("path").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width=".4" stroke-dasharray="2 1.6"/><path d="${get("track").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width=".4" stroke-dasharray="5 2"/>`;
  o+=`<path d="${get("bldg").map(poly).join("")}" fill="none" stroke="${MAP}" stroke-width=".45"/>`;
  /* roads: minor as single fine lines, main roads as fine double lines */
  o+=`<path d="${get("minor").map(f=>line(f[1])).join("")}" fill="none" stroke="${MAP}" stroke-width=".4"/>`;
  const main=["broad","aroad","mway"].map(c=>get(c).map(f=>line(f[1])).join("")).join("");
  o+=`<g fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${main}" stroke="${MAP}" stroke-width="2.6"/><path d="${main}" stroke="${dot?"#f9f8f5":"#fcfcfb"}" stroke-width="1.6"/></g>`;
  return o;
}

/* split the frame along the line between the two people */
function halfPoly(rect,c,v,sign){const pts=[[rect[0],rect[1]],[rect[2],rect[1]],[rect[2],rect[3]],[rect[0],rect[3]]];const f=p=>sign*((p[0]-c[0])*v[0]+(p[1]-c[1])*v[1]);const out=[];
  for(let i=0;i<4;i++){const a=pts[i],b=pts[(i+1)%4],fa=f(a),fb=f(b);if(fa>=0)out.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}

/* keep the part of a convex polygon on one side of a line through c with normal n */
function clipSide(pg,c,n,sign){const f=p=>sign*((p[0]-c[0])*n[0]+(p[1]-c[1])*n[1]),out=[];
  for(let i=0;i<pg.length;i++){const a=pg[i],b=pg[(i+1)%pg.length],fa=f(a),fb=f(b);if(fa>=0)out.push(a);if((fa>=0)!==(fb>=0)){const t=fa/(fa-fb);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}return out;}
/* cut a convex polygon into k bands across direction n. Each dividing line can lean by its own angle
   (radians, kept small so the lines never cross inside the sheet); returns the bands in order and the lines */
function tiltBands(pg,n,tilts){const k=tilts.length+1,t=pg.map(p=>p[0]*n[0]+p[1]*n[1]),t0=Math.min(...t),t1=Math.max(...t),cx=d3.polygonCentroid(pg),
    along=[-n[1],n[0]],a0=cx[0]*along[0]+cx[1]*along[1],cuts=tilts.map((a,j)=>{const tt=t0+(t1-t0)*(j+1)/k,c=Math.cos(a),s=Math.sin(a);
      return{pt:[n[0]*tt+along[0]*a0,n[1]*tt+along[1]*a0],nr:[n[0]*c-n[1]*s,n[0]*s+n[1]*c]};});
  const out=[];for(let i=0;i<k;i++){let q=pg;if(i)q=clipSide(q,cuts[i-1].pt,cuts[i-1].nr,1);if(i<k-1)q=clipSide(q,cuts[i].pt,cuts[i].nr,-1);out.push(q);}
  return{bands:out,cuts};}
/* how much the line between two places leans: from the real bearing between them, at most 20 degrees */
function leanOf(p,q){const b=bearing(p,q)%180,d=(b>90?b-180:b);return rad(Math.max(-20,Math.min(20,d/4.5)));}
/* marks for one place, in that place's colour. Every choice comes from that place's own readings,
   and the randomness is seeded by the pair, so the same place looks different with each partner.
   The clock circle is always drawn on the real position; then two to four more marks are chosen,
   without repeats, from seven kinds, with odds set by the land. m maps map units to sheet pixels */
function placeMarks(p,D,d,r,pg,ctr,col,X0,Y0,W,H,m){
  const t=solar(p.lon,d),dl=daylight(p.lat,d);let b="";const kinds=[];
  const inPg=(x,y,mg)=>d3.polygonContains(pg,[x,y])&&x>X0+mg&&x<X0+W-mg&&y>Y0+mg&&y<Y0+H-mg;
  const pick=mg=>{for(let k=0;k<300;k++){const x=X0+r()*W,y=Y0+r()*H;if(inPg(x,y,mg))return[x,y];}return ctr;};
  const L=(a,dash)=>`<path d="${a}" fill="none" stroke="${col}" stroke-width="1.2" stroke-linecap="round" ${dash?`stroke-dasharray="${dash}"`:""}/>`;
  const rg=Math.max(0,D.zmax-Math.max(0,D.zmin)),n=D.ng,cnt=c=>(D.by[c]||[]).length;
  /* dotted lines ending in small circles, sprouting from a point, as on the original Sound Maps sheets */
  const sprout=(x,y,k,len)=>{for(let i=0;i<k;i++){const a=r()*Math.PI*2,l=len*(.45+r()*.7),ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l;
    b+=L(`M${x} ${y}L${ex} ${ey}`,"7 5")+`<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="3.4" fill="#fff" stroke="${col}" stroke-width="1.1"/>`;}};
  const bld=cnt("bldg"),water=cnt("water")+cnt("river")+cnt("stream")+cnt("coast")+(D.zmin<1?3:0),cover=cnt("wood")+cnt("moor")+cnt("scrub")+cnt("marsh");
  const roads=["mway","aroad","broad","minor"].flatMap(c=>D.by[c]||[]);
  /* which way the land falls: average slope over the height grid */
  let gx=0,gy=0;for(let j=1;j<n-1;j++)for(let i=1;i<n-1;i++){gx+=D.z[j*n+i+1]-D.z[j*n+i-1];gy+=D.z[(j+1)*n+i]-D.z[(j-1)*n+i];}
  const slope=Math.hypot(gx,gy)/((n-2)*(n-2)),aspect=slope>.05?Math.atan2(gy,gx):r()*Math.PI;
  const big=.7+r()*.8;   /* this place's overall scale for its marks, so some sheets are sparse and some bold */
  /* 1 clock circle: size from daylight, one tick per hour of sun time */
  const R=(14+dl*3.6)*(.85+r()*.3);b+=`<circle cx="${ctr[0]}" cy="${ctr[1]}" r="${R}" fill="none" stroke="${col}" stroke-width="1.4"/><circle cx="${ctr[0]}" cy="${ctr[1]}" r="2.4" fill="${col}"/>`;
  const nT=Math.max(1,Math.round(t%12||12));for(let i=0;i<nT;i++){const a=rad(i*30-90);b+=`<path d="M${ctr[0]+Math.cos(a)*R} ${ctr[1]+Math.sin(a)*R}L${ctr[0]+Math.cos(a)*(R-9)} ${ctr[1]+Math.sin(a)*(R-9)}" stroke="${col}" stroke-width="1.4"/>`;}
  /* from the real position, always: two to five dotted lines, more where the land rises higher */
  const ns=2+Math.min(3,Math.round(rg/120+r()*1.4));sprout(ctr[0],ctr[1],ns,(90+Math.min(160,rg*.4))*big);
  const out={t,dl,nr:0,lines:0,ns};
  const K={
    star(){const nr=Math.max(3,Math.min(11,Math.round(rg/35)+2));out.nr=nr;const [x,y]=pick(60);const len=(40+Math.min(220,rg*.7))*big;
      for(let i=0;i<nr;i++){const a=r()*Math.PI*2,l=len*(.5+r()*.6),ex=x+Math.cos(a)*l,ey=y+Math.sin(a)*l;b+=L(`M${x} ${y}L${ex} ${ey}`,i%2?"5 5":"")+`<circle cx="${ex}" cy="${ey}" r="3" fill="#fff" stroke="${col}"/>`;}
      b+=`<path d="M${x-6} ${y}h12M${x} ${y-6}v12M${x-4} ${y-4}l8 8M${x+4} ${y-4}l-8 8" stroke="${col}" stroke-width="1.2"/>`;return `star of ${nr} lines from the height`;},
    bundle(){const lines=Math.max(3,Math.min(12,D.nlev||3));out.lines=lines;const [x,y]=pick(50),bw=(70+r()*130)*big,a=0,gap=3+r()*5;   /* staves are always level */
      let s="";for(let i=0;i<lines;i++){const w=bw-(i%3)*16,ox=-Math.sin(a)*i*gap,oy=Math.cos(a)*i*gap;s+=`M${x+ox-Math.cos(a)*w/2} ${y+oy-Math.sin(a)*w/2}l${Math.cos(a)*w} ${Math.sin(a)*w}`;}
      b+=L(s);sprout(x,y,Math.floor(r()*2.4),(60+r()*120)*big);return `stave of ${lines} lines`;},
    loop(){const [x,y]=pick(60),pts=[],rough=Math.min(1,rg/250),rr0=(18+r()*30)*big;for(let i=0;i<16;i++){const a=i/16*Math.PI*2,rr=rr0+r()*(6+34*rough);pts.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr]);}
      b+=L(d3.line().curve(d3.curveCatmullRomClosed)(pts));sprout(x,y,Math.floor(r()*2.4),(60+r()*120)*big);return rough>.5?"rough loop for steep ground":"smooth loop for gentle ground";},
    dots(){const nd=Math.max(4,Math.min(24,Math.round(Math.log2(bld+2)*2.2))),[x,y]=pick(40),a=r()*Math.PI,sp=(5+120/nd)*big;
      for(let i=0;i<nd;i++){const xx=x+Math.cos(a)*(i-nd/2)*sp,yy=y+Math.sin(a)*(i-nd/2)*sp;b+=`<circle cx="${xx}" cy="${yy}" r="${i%4?1.6:3}" fill="${col}"/>`;}sprout(x,y,Math.floor(r()*2.4),(60+r()*120)*big);return `row of ${nd} dots from the buildings`;},
    zigzag(){const segs=Math.max(4,Math.min(16,(D.nlev||4)+2)),amp=(5+Math.min(24,rg/10))*big,[x,y]=pick(50),a=aspect,step=(8+r()*8)*big;let s=`M${x} ${y}`;
      for(let i=1;i<=segs;i++){const u=i*step,v=(i%2?amp:-amp)*(.6+r()*.4);s+=`L${x+Math.cos(a)*u-Math.sin(a)*v} ${y+Math.sin(a)*u+Math.cos(a)*v}`;}b+=L(s);sprout(x,y,Math.floor(r()*2.4),(60+r()*120)*big);return "zigzag as high as the land is steep";},
    road(){let best=null,bl=0;for(const f of roads){const a=f[1];if(a.length<6)continue;let l=0;for(let i=2;i<a.length;i+=2)l+=Math.hypot(a[i]-a[i-2],a[i+1]-a[i-1]);const q=m(a[0],a[1]);if(l>bl&&inPg(q[0],q[1],10)){bl=l;best=a;}}
      if(!best)return null;let s="";for(let i=0;i<best.length;i+=2){const q=m(best[i]+8,best[i+1]-8);s+=(i?"L":"M")+q[0].toFixed(1)+" "+q[1].toFixed(1);}b+=L(s,"7 4");return "dashed line beside the longest road";},
    hatch(){const [x,y]=pick(40),sz=(22+r()*30)*big,nl=Math.max(3,Math.min(10,Math.round(Math.log2(cover+2)*1.8))),a=r()*Math.PI;let s="";
      for(let i=0;i<nl;i++){const o=(i/(nl-1)-.5)*sz;s+=`M${x+Math.cos(a+Math.PI/2)*o-Math.cos(a)*sz/2} ${y+Math.sin(a+Math.PI/2)*o-Math.sin(a)*sz/2}l${Math.cos(a)*sz} ${Math.sin(a)*sz}`;}
      b+=`<rect x="${x-sz/2}" y="${y-sz/2}" width="${sz}" height="${sz}" fill="none" stroke="${col}" stroke-width="1.1" transform="rotate(${deg(a)} ${x} ${y})"/>`+L(s);sprout(x,y,Math.floor(r()*2.4),(60+r()*120)*big);return `${nl} hatched lines for woods and moor`;}
  };
  const w={star:rg>120?6:2,bundle:4,loop:3,dots:bld>150?6:bld>20?2:0,zigzag:rg>80?5:1,road:roads.length>20?5:roads.length?2:0,hatch:cover>4?5:cover?2:0};
  const k=2+(r()<.5?1:0)+(rg>150||bld>400?1:0);
  for(let i=0;i<k;i++){const ks=Object.keys(w).filter(x=>w[x]>0);if(!ks.length)break;let v=r()*ks.reduce((a,x)=>a+w[x],0),kk=ks[0];for(const x of ks){if(v<w[x]){kk=x;break;}v-=w[x];}
    w[kk]=0;const why=K[kk]();if(why)kinds.push(why);}
  out.svg=b;out.kinds=kinds;return out;
}


function makeScore(A,B,DA,DB,when,key,opts){
  opts=opts||{};
  decode(DA);decode(DB);
  const d=new Date(when),day=when.slice(0,10);
  const pairKey=`${A.lat.toFixed(3)},${A.lon.toFixed(3)}|${B.lat.toFixed(3)},${B.lon.toFixed(3)}|${day}`,rA=rng(hashStr("a|"+pairKey)),rB=rng(hashStr("b|"+pairKey)),rM=rng(hashStr(A.place+B.place+day));
  const km=distKm(A,B),brg=bearing(A,B);
  const X0=40,Y0=40,W=600,H=627,c=[X0+W/2,Y0+H/2],v=[Math.sin(rad(brg)),-Math.cos(rad(brg))],rect=[X0,Y0,X0+W,Y0+H];
  const hA=halfPoly(rect,c,v,-1),hB=halfPoly(rect,c,v,1),cA=d3.polygonCentroid(hA),cB=d3.polygonCentroid(hB),s=.95;
  /* a place can carry a small shift (in map units, up to about 120 either way), which moves its point within the map it already has */
  const mk=(cc,p)=>{const sh=(p&&p.shift)||[0,0];return(u,w)=>[cc[0]+(u-500-sh[0])*s,cc[1]+(w-500-sh[1])*s];};
  const pstr=pg=>"M"+pg.map(p=>p.map(q=>q.toFixed(1)).join(" ")).join("L")+"Z";
  let o=`<svg viewBox="0 0 1000 707" xmlns="http://www.w3.org/2000/svg" font-family="U001,Helvetica,Arial,sans-serif"><rect width="1000" height="707" fill="#fff"/><defs><clipPath id="ca${key}"><path d="${pstr(hA)}"/></clipPath><clipPath id="cb${key}"><path d="${pstr(hB)}"/></clipPath><clipPath id="fr${key}"><rect x="${X0}" y="${Y0}" width="${W}" height="${H}"/></clipPath></defs><path d="${pstr(hA)}" fill="#fcfcfb"/><path d="${pstr(hB)}" fill="#f9f8f5"/>`;
  const sx=-v[1],sy=v[0];
  /* the second side can hold several places (an alumnus's residencies), each in its own band reaching the split line */
  const extra=(opts.bands||[]).filter(x=>x&&x.D);extra.forEach(x=>decode(x.D));
  const sides=extra.length?[{p:B,D:DB}].concat(extra.map(x=>({p:x.p,D:x.D}))):[];
  /* the latest place sits in the middle band, the others either side; each dividing line leans by the bearing between its two places */
  const bandFor=[];let bands=[],cuts=[];if(sides.length){const mid=Math.floor(sides.length/2);const slots=[mid];for(let d=1;slots.length<sides.length;d++){if(mid-d>=0)slots.push(mid-d);if(slots.length<sides.length&&mid+d<sides.length)slots.push(mid+d);}
    const at=[];slots.forEach((sl,i)=>at[sl]=sides[i].p);const tb=tiltBands(hB,[sx,sy],at.slice(1).map((q,j)=>leanOf(at[j],q)));bands=tb.bands;cuts=tb.cuts;sides.forEach((_,i)=>bandFor[i]=bands[slots[i]]);}
  o+=`<g clip-path="url(#ca${key})">${localMap(DA,mk(cA,A),rM)}</g>`;
  if(!sides.length)o+=`<g clip-path="url(#cb${key})">${localMap(DB,mk(cB,B),rM,true)}</g>`;
  else sides.forEach((x,i)=>{x.pg=bandFor[i];x.c=d3.polygonCentroid(x.pg);o+=`<clipPath id="cb${key}${i}"><path d="${pstr(x.pg)}"/></clipPath><g clip-path="url(#cb${key}${i})">${localMap(x.D,mk(x.c,x.p),rM,true)}</g>`;});
  o+=`<g clip-path="url(#fr${key})"><path d="M${c[0]-sx*800} ${c[1]-sy*800}L${c[0]+sx*800} ${c[1]+sy*800}" stroke="${MAP}" stroke-width=".9"/>`;
  if(sides.length)o+=`<g clip-path="url(#cb${key})">`+cuts.map(c=>{const d=[-c.nr[1],c.nr[0]];return `<path d="M${c.pt[0]-d[0]*900} ${c.pt[1]-d[1]*900}L${c.pt[0]+d[0]*900} ${c.pt[1]+d[1]*900}" stroke="${MAP}" stroke-width=".9" stroke-dasharray="2 3"/>`;}).join("")+`</g>`;
  /* the line between them: blue from the first place, orange from the second, meeting halfway */
  const ux=cB[0]-cA[0],uy=cB[1]-cA[1],ul=Math.hypot(ux,uy)||1,vx=ux/ul,vy=uy/ul,px=-vy,py=vx,mx=(cA[0]+cB[0])/2,my=(cA[1]+cB[1])/2;
  o+=`<path d="M${cA[0]-vx*900} ${cA[1]-vy*900}L${mx} ${my}" stroke="${PA}" stroke-width="1.3"/><path d="M${mx} ${my}L${cB[0]+vx*900} ${cB[1]+vy*900}" stroke="${PB}" stroke-width="1.3"/>`;
  const off=40+rM()*50,hl=ul/2,q=(t)=>[mx+px*off+vx*t,my+py*off+vy*t];
  o+=`<path d="M${q(-hl).join(" ")}L${q(0).join(" ")}" stroke="${PA}" stroke-width="1.2" stroke-dasharray="7 6"/><path d="M${q(0).join(" ")}L${q(hl).join(" ")}" stroke="${PB}" stroke-width="1.2" stroke-dasharray="7 6"/><circle cx="${q(-hl)[0]}" cy="${q(-hl)[1]}" r="4" fill="#fff" stroke="${PA}" stroke-width="1.2"/><circle cx="${q(hl)[0]}" cy="${q(hl)[1]}" r="4" fill="#fff" stroke="${PB}" stroke-width="1.2"/>`;
  const MA=placeMarks(A,DA,d,rA,hA,cA,PA,X0,Y0,W,H,mk(cA,A)),MB=sides.length?placeMarks(B,DB,d,rB,sides[0].pg,sides[0].c,PB,X0,Y0,W,H,mk(sides[0].c,B)):placeMarks(B,DB,d,rB,hB,cB,PB,X0,Y0,W,H,mk(cB,B));
  /* each other place gets its own clock circle and dotted lines, in the same orange */
  let more="";sides.slice(1).forEach((x,i)=>{const rr=rng(hashStr("b"+i+"|"+pairKey));more+=placeMarks(x.p,x.D,d,rr,x.pg,x.c,PB,X0,Y0,W,H,mk(x.c,x.p)).svg;});
  o+=MA.svg+MB.svg+more+`</g><rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="none" stroke="${MAP}"/>`;
  /* side panel */
  const LX=670,LW=290;o+=`<rect x="${LX}" y="${Y0}" width="${LW}" height="${H}" fill="none" stroke="${MAP}"/><path d="M${LX} ${Y0+H-58}h${LW}" stroke="${MAP}"/>`;
  const rc=[LX+LW/2,Y0+110],RR=78,mid=d3.geoInterpolate([A.lon,A.lat],[B.lon,B.lat])(.5);
  const rp=d3.geoAzimuthalEquidistant().rotate([-mid[0],-mid[1]]).clipAngle(90).fitExtent([[rc[0]-RR+16,rc[1]-RR+16],[rc[0]+RR-16,rc[1]+RR-16]],{type:"MultiPoint",coordinates:[[A.lon,A.lat],[B.lon,B.lat]].concat((opts.bands||[]).filter(x=>x&&x.p).map(x=>[x.p.lon,x.p.lat]))});
  rp.clipExtent([[rc[0]-RR-30,rc[1]-RR-30],[rc[0]+RR+30,rc[1]+RR+30]]);const rpath=d3.geoPath(rp);
  const gm=d3.geoInterpolate([A.lon,A.lat],[B.lon,B.lat]);
  o+=`<clipPath id="rc${key}"><circle cx="${rc[0]}" cy="${rc[1]}" r="${RR}"/></clipPath><g clip-path="url(#rc${key})"><path d="${rpath(L50)||""}" fill="none" stroke="${MAP}" stroke-width=".6"/><path d="${rpath({type:"LineString",coordinates:[[A.lon,A.lat],gm(.5)]})}" fill="none" stroke="${PA}" stroke-width="1.4"/><path d="${rpath({type:"LineString",coordinates:[gm(.5),[B.lon,B.lat]]})}" fill="none" stroke="${PB}" stroke-width="1.4"/></g><circle cx="${rc[0]}" cy="${rc[1]}" r="${RR}" fill="none" stroke="${MAP}"/>`;
  sides.slice(1).forEach(x=>{const p=rp([x.p.lon,x.p.lat]);if(p)o+=`<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#fff" stroke="${PB}" stroke-width="1.2"/>`;});
  [[rp([A.lon,A.lat]),PA],[rp([B.lon,B.lat]),PB]].forEach(([p,cc])=>o+=`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="${cc}"/>`);
  o+=`<text x="${rc[0]}" y="${rc[1]+RR+18}" text-anchor="middle" font-size="11" fill="${TXT}">${Math.round(km).toLocaleString("en-GB")} km · ${Math.round(brg)}°</text>`;
  const title=`${A.place} to ${B.place}`,TW=LW-32;
  /* the title: one line if it fits, otherwise the second place starts a new line and long names wrap, shrinking to fit */
  let tf=fitRuns([[A.place,PA],["to",TXT],[B.place,PB]],TW,[20,17],1);
  if(tf.squeeze)tf=fitRuns([[A.place,PA],["to",TXT],[B.place,PB,true]],TW,[18,17,16,15,14],2);
  if(tf.squeeze)tf=fitRuns([[A.place,PA],["to",TXT],[B.place,PB,true]],TW,[18,17,16,15,14,13,12],3);
  const tlh=Math.round(tf.size*1.34),yo=tf.lines.length>1?(tf.lines.length-1)*tlh:0;
  o+=runLines(tf,LX+16,Y0+(tf.lines.length>1?250:260),tlh,TW,` font-weight="300" fill="${TXT}"`);
  /* symbols: each place sets its own count (hillier places get more) and its own odds; blue set first, then orange, like the title */
  const nSym=D=>{const rg=D.zmax-Math.max(0,D.zmin);return rg<50?2:rg<100?3:rg<200?4:rg<400?5:6;};
  const weights=(D,dl)=>{const rg=D.zmax-Math.max(0,D.zmin),w=[8,8,8,8,6,6,8,7,6,7,6,8,7,7],x=(i,f)=>w[i]*=f;
    if((D.by.coast||[]).length||D.zmin<1){x(3,2);x(10,2);}
    if(rg>150||(D.by.cliff||[]).length){x(0,2);x(7,2);}if(rg<40)x(2,2);if(rg>250)x(8,1.6);
    if((D.by.moor||[]).length+(D.by.marsh||[]).length)x(1,2);
    const nr=(D.by.minor||[]).length;if(nr>300){x(5,2);x(11,2);}if(nr<80)x(6,2);
    if(dl>12)x(9,2);if(dl<10)x(13,2);if(km>5000)x(12,2);return w;};
  /* each symbol is used once at most on a sheet */
  const used=new Set();
  const pickG=(rr,w)=>{const ww=w.map((x,i)=>used.has(i)?0:x),t=ww.reduce((a,b)=>a+b,0);let v=rr()*t,i=0;while((v>ww[i]||!ww[i])&&i<ww.length-1){v-=ww[i];i++;}used.add(i);return i;};
  const seq=[];const kA=nSym(DA),kB=nSym(DB),wA=weights(DA,MA.dl),wB=weights(DB,MB.dl);
  for(let i=0;i<kA;i++)seq.push([pickG(rA,wA),PA]);for(let i=0;i<kB;i++)seq.push([pickG(rB,wB),PB]);
  /* one row when they fit, otherwise the blue set on the first row and the orange set on the second */
  let rows;if(seq.length<=7)rows=[seq];else rows=[seq.slice(0,kA),seq.slice(kA)];
  rows.forEach((row,j)=>row.forEach(([g,cc],i)=>o+=glyph(g,LX+16+i*36,Y0+292+yo+j*40,1.4,cc)));
  const ty=Y0+292+yo+rows.length*40+30;
  /* optional lines under the symbols, for example the thanks on an alumni invitation */
  (opts.note||[]).forEach((l,i)=>o+=`<text x="${LX+16}" y="${ty+i*15}" font-size="${l.size||10}" fill="${l.color||TXT}">${esc(l.text)}</text>`);
  
  const date=d.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
  /* bottom of the panel: who, the moment the score was made for, and the sun time that moment in each place */
  const utc=String(d.getUTCHours()).padStart(2,"0")+":"+String(d.getUTCMinutes()).padStart(2,"0");
  const sunNames=textW(`Sun time 00:00 ${A.place}, 00:00 ${B.place}`,10)<=TW;
  const nm=x=>String(x||"").replace(/\s*\([^)]*\)/g,"").trim(),nA=nm(A.name),nB=nm(B.name);
  /* who: one line, shrinking a little for long names, or two smaller lines for very long ones */
  const who=nA||nB?[[nA,PA],["and",TXT],[nB,PB]]:[["Working on a piece now",TXT]];
  let wf=fitRuns(who,TW,[10,9.5,9,8.5,8],1);if(wf.squeeze)wf=fitRuns(who,TW,[9,8.5,8,7.5],2);
  o+=`<g font-size="10" fill="${TXT}">`+runLines(wf,LX+16,Y0+H-(wf.lines.length>1?46:40),9.5,TW)+
    `<text x="${LX+16}" y="${Y0+H-26}">${esc(date)}, ${utc} UTC</text>`+
    `<text x="${LX+16}" y="${Y0+H-12}">Sun time <tspan fill="${PA}">${hhmm(MA.t)}${sunNames?" "+esc(A.place):""}</tspan>, <tspan fill="${PB}">${hhmm(MB.t)}${sunNames?" "+esc(B.place):""}</tspan></text></g></svg>`;
  const mins=Math.min(12,Math.max(3,Math.round(km/1200)+3));
  const readings=[
    ["Maps",`${A.place} / ${B.place}`,"The sheet is split across the line between you. Each half is a real map of one place, about 2 km across: coastline, water, contours, land cover, buildings, paths and roads"],
    ["Colours","Blue / orange","Each person's marks are drawn in their own colour, from their own place's readings. The maps are grey"],
    ["Distance",`${Math.round(km).toLocaleString("en-GB")} km`,`Suggested length of about ${mins} minutes`],
    ["Bearing",`${Math.round(brg)}°`,"Angle of the split and of the long line through both of you"],
    ["Solar time",`${hhmm(MA.t)} / ${hhmm(MB.t)}`,"Ticks on each person's clock circle, which sits on their real position"],
    ["Daylight today",`${MA.dl.toFixed(1)} h / ${MB.dl.toFixed(1)} h`,"Size of each clock circle"],
    ["Highest point",`${Math.round(DA.zmax)} m / ${Math.round(DB.zmax)} m`,"Sets the odds for stars and zigzags, and how far they reach"],
    ["Marks",`${MA.kinds.length+1} / ${MB.kinds.length+1}`,`Blue: clock circle with ${MA.ns} dotted lines, ${MA.kinds.join(", ")}. Orange: clock circle with ${MB.ns} dotted lines, ${MB.kinds.join(", ")}`],
    ["Symbols",`${kA} / ${kB}`,"Each place sets its own number of symbols from its height range, and its own odds from its coast, slopes, land cover and roads"]
  ];
  return{svg:o,readings,title,mins,date,km,panel:{x:LX,y:ty-10,w:LW,bottom:Y0+H-58}};
}



/* one place on its own (or several side by side), filling the frame: the score an alumnus opens with,
   before they add where they are now. With opts.marks each place gets its own marks and the panel its symbols, in one colour */
function placePreview(B,DB,when,key,opts){
  opts=opts||{};decode(DB);
  const d=new Date(when),seed=B.place+when.slice(0,10)+(opts.seed||""),rM=rng(hashStr(seed)),col=opts.color||PB;
  const X0=40,Y0=40,W=600,H=627,s=.95,rect=[[X0,Y0],[X0+W,Y0],[X0+W,Y0+H],[X0,Y0+H]];
  let o=`<svg viewBox="0 0 1000 707" xmlns="http://www.w3.org/2000/svg" font-family="U001,Helvetica,Arial,sans-serif"><rect width="1000" height="707" fill="#fff"/><defs><clipPath id="fr${key}"><rect x="${X0}" y="${Y0}" width="${W}" height="${H}"/></clipPath></defs><rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="#f9f8f5"/>`;
  const extra=(opts.bands||[]).filter(x=>x&&x.D);extra.forEach(x=>decode(x.D));
  /* oldest on the left, the latest on the right; each dividing line leans by the bearing between its two places */
  const all=extra.map(x=>({p:x.p,D:x.D})).concat([{p:B,D:DB}]);
  const tb=all.length>1?tiltBands(rect,[1,0],all.slice(1).map((x,j)=>leanOf(all[j].p,x.p))):{bands:[rect],cuts:[]};
  let marks="";
  all.forEach((x,i)=>{const pg=tb.bands[i],bc=all.length>1?d3.polygonCentroid(pg):[X0+W/2,Y0+H/2],mm=(u,w)=>[bc[0]+(u-500)*s,bc[1]+(w-500)*s];
    o+=`<clipPath id="fr${key}${i}"><path d="M${pg.map(p=>p.map(q=>q.toFixed(1)).join(" ")).join("L")}Z"/></clipPath><g clip-path="url(#fr${key}${i})">${localMap(x.D,mm,rM,true)}${opts.marks?"":`<circle cx="${bc[0].toFixed(1)}" cy="${bc[1].toFixed(1)}" r="2.4" fill="${col}"/>`}</g>`;
    if(opts.marks)marks+=placeMarks(x.p,x.D,d,rng(hashStr("m"+i+"|"+seed)),pg,bc,col,X0,Y0,W,H,mm).svg;});
  o+=`<g clip-path="url(#fr${key})">`+tb.cuts.map(c=>{const dd=[-c.nr[1],c.nr[0]];return `<path d="M${c.pt[0]-dd[0]*900} ${c.pt[1]-dd[1]*900}L${c.pt[0]+dd[0]*900} ${c.pt[1]+dd[1]*900}" stroke="${MAP}" stroke-width=".9" stroke-dasharray="2 3"/>`;}).join("")+marks+`</g>`;
  o+=`<rect x="${X0}" y="${Y0}" width="${W}" height="${H}" fill="none" stroke="${MAP}"/>`;
  const LX=670,LW=290;o+=`<rect x="${LX}" y="${Y0}" width="${LW}" height="${H}" fill="none" stroke="${MAP}"/><path d="M${LX} ${Y0+H-58}h${LW}" stroke="${MAP}"/>`;
  o+=`<text x="${LX+16}" y="${Y0+60}" font-size="11" fill="${TXT}">${esc(opts.kicker||"")}</text>`;
  const pf=fitRuns([[B.place,col]],LW-32,[20,18,17,16,15,14],2),plh=Math.round(pf.size*1.34),py=(pf.lines.length-1)*plh;
  o+=runLines(pf,LX+16,Y0+92,plh,LW-32,` font-weight="300"`);
  let ny=Y0+130+py;
  if(opts.marks){/* symbols: more for hillier places, none repeated */
    const rg=Math.max(...all.map(x=>x.D.zmax-Math.max(0,x.D.zmin))),k=Math.min(7,(rg<50?2:rg<100?3:rg<200?4:rg<400?5:6)+all.length-1),rr=rng(hashStr("g|"+seed)),pool=GLYPHS.map((_,i)=>i);
    for(let i=0;i<k&&pool.length;i++){const g=pool.splice(Math.floor(rr()*pool.length),1)[0];o+=glyph(g,LX+16+i*36,Y0+118+py,1.4,col);}ny=Y0+172+py;}
  (opts.note||[]).forEach((l,i)=>o+=`<text x="${LX+16}" y="${ny+i*15}" font-size="${l.size||10}" fill="${l.color||TXT}">${esc(l.text)}</text>`);
  const date=d.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"});
  o+=`<g font-size="10" fill="${TXT}"><text x="${LX+16}" y="${Y0+H-33}">${esc(opts.footer||"")}</text><text x="${LX+16}" y="${Y0+H-19}">${esc(date)}</text></g></svg>`;
  return{svg:o};
}
