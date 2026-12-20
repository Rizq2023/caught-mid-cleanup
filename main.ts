// Caught Mid-Cleanup: a huge orange tabby frozen mid-mop beside the mug
// it just knocked over, one coffee-soaked paw still stuck to the mug,
// mop in the other paw, coffee paw-prints betraying the whole story.
// Pure Node stdlib: own supersampling rasterizer + PNG encoder (zlib).
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync, chmodSync } from "node:fs";
import { join } from "node:path";

const S = 1024, SS = 2, W = S * SS;
const buf = new Uint8ClampedArray(W * W * 4);
let seed = 20261220;
const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

type Col = [number, number, number, number];
const C = (hex: string, a = 255): Col => [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16), a];
const INK = C("#33200f");

function px(x: number, y: number, c: Col) {
  if (x < 0 || y < 0 || x >= W || y >= W) return;
  const i = (y * W + x) * 4, a = c[3] / 255;
  buf[i] = c[0]*a + buf[i]*(1-a); buf[i+1] = c[1]*a + buf[i+1]*(1-a);
  buf[i+2] = c[2]*a + buf[i+2]*(1-a); buf[i+3] = 255;
}
function poly(pts: number[][], c: Col) {
  const p = pts.map(([x,y]) => [x*SS, y*SS]);
  let mn = 1e9, mx = -1e9;
  for (const [,y] of p) { mn = Math.min(mn,y); mx = Math.max(mx,y); }
  for (let y = Math.max(0, Math.floor(mn)); y <= Math.min(W-1, mx); y++) {
    const xs: number[] = [];
    for (let i = 0, j = p.length-1; i < p.length; j = i++) {
      const [xi,yi] = p[i], [xj,yj] = p[j];
      if ((yi>y) !== (yj>y)) xs.push(xi + ((y-yi)/(yj-yi))*(xj-xi));
    }
    xs.sort((a,b)=>a-b);
    for (let k = 0; k+1 < xs.length; k += 2)
      for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(W-1, xs[k+1]); x++) px(x,y,c);
  }
}
function ell(cx:number, cy:number, rx:number, ry:number, rot:number, c:Col) {
  const pts:number[][] = [], cs = Math.cos(rot), sn = Math.sin(rot);
  for (let i = 0; i < 72; i++) {
    const t = i/72*Math.PI*2, ex = Math.cos(t)*rx, ey = Math.sin(t)*ry;
    pts.push([cx+ex*cs-ey*sn, cy+ex*sn+ey*cs]);
  }
  poly(pts,c);
}
function circ(cx:number, cy:number, r:number, c:Col){ ell(cx,cy,r,r,0,c); }
function line(x1:number,y1:number,x2:number,y2:number,w:number,c:Col){
  const dx=x2-x1, dy=y2-y1, len=Math.hypot(dx,dy)||1, nx=-dy/len*w/2, ny=dx/len*w/2;
  poly([[x1+nx,y1+ny],[x2+nx,y2+ny],[x2-nx,y2-ny],[x1-nx,y1-ny]],c);
  circ(x1,y1,w/2,c); circ(x2,y2,w/2,c);
}
function curve(pts:number[][], w:number, c:Col){
  for(let i=0;i<pts.length-1;i++) line(pts[i][0],pts[i][1],pts[i+1][0],pts[i+1][1],w,c);
}
function bez(p0:number[],p1:number[],p2:number[],p3:number[],n=28){
  const out:number[][]=[];
  for(let i=0;i<=n;i++){const t=i/n,u=1-t;
    out.push([u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],
              u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]);}
  return out;
}
function blob(cx:number,cy:number,rx:number,ry:number,wob:number,c:Col){
  const pts:number[][]=[];
  for(let i=0;i<64;i++){const t=i/64*Math.PI*2;
    const k=1+wob*Math.sin(t*3+1.3)+wob*0.6*Math.sin(t*5+0.5);
    pts.push([cx+Math.cos(t)*rx*k, cy+Math.sin(t)*ry*k]);}
  poly(pts,c);
}
function rect(x:number,y:number,w:number,h:number,c:Col){ poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c); }

// ---------- kitchen backdrop ----------
for (let y = 0; y < S; y += 4) {
  const t = y / S;
  const c: Col = [Math.round(250-38*t), Math.round(226-44*t), Math.round(188-52*t), 255];
  rect(0, y, S, 4, c);
}
// window with morning light, left
rect(56, 64, 300, 360, C("#8a5a33"));
rect(72, 80, 268, 328, C("#ffe9b8"));
rect(196, 80, 16, 328, C("#8a5a33")); rect(72, 232, 268, 16, C("#8a5a33"));
circ(140, 150, 42, C("#ffd35e"));
for (let i = 0; i < 26; i++) ell(90+rnd()*240, 100+rnd()*280, 16+rnd()*30, 6+rnd()*9, 0, C("#fff6da", 120));
// crooked picture frame, right wall (knocked askew by the crime)
poly([[742,84],[964,116],[940,300],[718,268]], C("#7c4a26"));
poly([[762,108],[942,134],[922,278],[740,252]], C("#f7e3c2"));
ell(838,196,58,40,0.18,C("#e8a24b")); circ(838,168,26,C("#e8a24b"));
poly([[820,150],[812,122],[834,140]],C("#e8a24b")); poly([[856,150],[866,124],[844,140]],C("#e8a24b"));
// shelf with jars
rect(600, 356, 380, 18, C("#9a6538"));
for (const [jx,jw,jh,jc] of [[626,54,86,"#c96f4a"],[700,44,64,"#7fae8e"],[880,58,96,"#d9a441"]] as const){
  rect(jx, 356-jh, jw, jh, C(jc)); rect(jx-4, 356-jh-14, jw+8, 16, C("#6e4525"));
  ell(jx+jw/2, 356-jh/2, jw*0.3, jh*0.28, 0, C("#ffffff",70));
}
// hanging lamp
line(512,0,512,66,8,INK);
poly([[452,128],[572,128],[536,64],[488,64]], C("#c94f38"));
ell(512,132,62,14,0,C("#ffd98a"));
for(let i=0;i<40;i++) ell(512+(rnd()-0.5)*260, 150+rnd()*180, 30+rnd()*60, 12+rnd()*22, 0, C("#ffdf9e",26));
// table
rect(0, 700, S, 324, C("#a06a3c"));
for (let i = 0; i < 9; i++) rect(0, 712+i*36, S, 5, C("#8a5527",160));
for (let i = 0; i < 260; i++) line(rnd()*S, 706+rnd()*300, rnd()*S, 706+rnd()*300, 2, C("#7c4a26",60));
rect(0, 692, S, 14, C("#bd8149"));

// ---------- coffee flood (under everything on the table) ----------
blob(720, 806, 330, 96, 0.10, C("#4a2a12"));
blob(720, 800, 300, 82, 0.12, C("#5d3517"));
blob(660, 788, 190, 52, 0.14, C("#6f421e"));
for (let i = 0; i < 46; i++) ell(430+rnd()*560, 724+rnd()*150, 8+rnd()*36, 3+rnd()*8, 0, C("#8a5a2c",110));
for (let i = 0; i < 30; i++) circ(420+rnd()*580, 720+rnd()*170, 3+rnd()*9, C("#3c2110"));
// splash droplets frozen mid-air
for (const [dx,dy,dr] of [[612,640,13],[660,596,10],[716,618,15],[780,588,9],[838,626,12],[580,690,9],[890,676,10]] as const){
  ell(dx,dy,dr*0.7,dr*1.25,0.3,C("#5d3517")); circ(dx-dr*0.25,dy-dr*0.4,dr*0.28,C("#a97a45"));
}
// coffee beans scattered
for (let i = 0; i < 16; i++){
  const bx=470+rnd()*500, by=736+rnd()*170, a=rnd()*3;
  ell(bx,by,13,9,a,C("#4a2a12")); line(bx-Math.cos(a)*10,by-Math.sin(a)*10,bx+Math.cos(a)*10,by+Math.sin(a)*10,3,C("#2c1808"));
}

// ---------- the cat: huge, seated, frozen ----------
// tail curling around, tip twitching in the spill
curve(bez([238,806],[96,830],[70,690],[150,612]), 54, C("#e08a35"));
curve(bez([238,806],[96,830],[70,690],[150,612]), 40, C("#eda143"));
for (const t of [0.25,0.5,0.75]){ const p=bez([238,806],[96,830],[70,690],[150,612])[Math.floor(t*28)]; ell(p[0],p[1],26,13,t,C("#c96f24")); }
ell(152,606,30,20,-0.5,C("#f6c177"));
// haunches + body
ell(300,742,168,128,-0.12,C("#e08a35"));
ell(472,742,150,122,0.12,C("#e08a35"));
blob(386,610,196,238,0.03,C("#eda143"));
ell(386,668,128,168,0,C("#f8cf92"));           // cream belly
for (let i = 0; i < 26; i++){                   // tabby stripes on flanks
  const sx = 216+rnd()*70, sy = 470+rnd()*300;
  curve(bez([sx,sy],[sx+34,sy+8],[sx+52,sy+26],[sx+58,sy+52]), 11, C("#c96f24",200));
  const tx = 486+rnd()*70, ty = 470+rnd()*300;
  curve(bez([tx+58,ty],[tx+24,ty+8],[tx+6,ty+26],[tx,ty+52]), 11, C("#c96f24",200));
}
// back feet planted in the spill
ell(252,852,86,40,-0.1,C("#eda143")); ell(520,852,86,40,0.1,C("#eda143"));
for (const fx of [206,252,298,474,520,566]) line(fx,828,fx,862,6,C("#c96f24"));
ell(252,862,70,26,0,C("#5d3517",150)); ell(520,862,70,26,0,C("#5d3517",150)); // coffee-soaked soles

// head: enormous, ears flattened sideways (guilt semaphore)
poly([[250,292],[84,330],[158,430],[268,404]], C("#e08a35"));   // left ear flat out
poly([[522,292],[688,330],[614,430],[504,404]], C("#e08a35"));   // right ear flat out
poly([[244,314],[132,340],[182,404],[256,392]], C("#f2a0a0"));
poly([[528,314],[640,340],[590,404],[516,392]], C("#f2a0a0"));
blob(386,392,212,186,0.025,C("#f2a94e"));
ell(386,470,132,96,0,C("#fbe3b8"));                              // muzzle mask
for (let i = -2; i <= 2; i++)                                    // forehead stripes
  curve(bez([386+i*44,232],[386+i*48,268],[386+i*46,292],[386+i*42,318]), 13, C("#c96f24"));
for (const s of [-1,1]) for (let i = 0; i < 3; i++)              // cheek stripes
  curve(bez([386+s*196,420+i*38],[386+s*160,428+i*38],[386+s*138,440+i*36],[386+s*128,458+i*34]), 10, C("#c96f24",210));
// raised guilty brows
curve(bez([252,330],[300,302],[348,300],[382,322]), 15, C("#8a4d16"));
curve(bez([520,330],[472,302],[424,300],[390,322]), 15, C("#8a4d16"));
// huge eyes, pupils side-glancing at the mug
for (const ex of [316,456]){
  ell(ex,392,58,66,0,C("#ffffff"));
  circ(ex+26,398,30,C("#3f7d3a")); circ(ex+30,400,17,C("#191007"));
  circ(ex+20,386,9,C("#ffffff")); circ(ex+38,414,5,C("#ffffff"));
  curve(bez([ex-56,378],[ex-20,338],[ex+26,336],[ex+56,372]), 9, INK); // upper lid line
}
// nose + small open o-mouth with one tooth
poly([[362,462],[410,462],[386,492]], C("#d96a6a"));
ell(386,528,30,24,0,C("#7c2f22")); ell(386,540,20,12,0,C("#e88a8a"));
poly([[368,508],[386,508],[377,530]], C("#ffffff"));
curve(bez([386,492],[386,506],[372,512],[352,508]), 7, INK);
curve(bez([386,492],[386,506],[400,512],[420,508]), 7, INK);
// whiskers, stiff with alarm
for (const s of [-1,1]) for (let i = 0; i < 4; i++)
  curve(bez([386+s*70,470+i*16],[386+s*170,448+i*26],[386+s*250,442+i*34],[386+s*318,436+i*42]), 5, C("#fff4e0",235));
// sweat drops of guilt
for (const [dx,dy] of [[196,330],[578,322],[160,420]] as const){
  ell(dx,dy,13,20,0.25,C("#9fd4e8")); circ(dx-4,dy-7,4,C("#ffffff"));
}

// ---------- mug: giant, tipped, still held ----------
const mugA = -0.42; // tilt
function rotPt(x:number,y:number,cx:number,cy:number,a:number):number[]{
  const cs=Math.cos(a),sn=Math.sin(a); return [cx+(x-cx)*cs-(y-cy)*sn, cy+(x-cx)*sn+(y-cy)*cs];
}
const MC=[792,700];
const mugBody=[[690,586],[894,586],[874,812],[710,812]].map(p=>rotPt(p[0],p[1],MC[0],MC[1],mugA));
poly(mugBody, C("#c93b2e"));
const mugShade=[[690,586],[742,586],[730,812],[710,812]].map(p=>rotPt(p[0],p[1],MC[0],MC[1],mugA));
poly(mugShade, C("#a82c20"));
const rimC=rotPt(792,586,MC[0],MC[1],mugA);
ell(rimC[0],rimC[1],104,34,mugA,C("#e0574a"));
ell(rimC[0],rimC[1],86,25,mugA,C("#4a2a12"));            // coffee still inside rim
ell(rimC[0]-24,rimC[1]-4,34,9,mugA,C("#7a4a22"));
// handle, up in the air
const hPts=bez(rotPt(894,630,MC[0],MC[1],mugA),rotPt(992,640,MC[0],MC[1],mugA),rotPt(992,760,MC[0],MC[1],mugA),rotPt(880,782,MC[0],MC[1],mugA),30);
curve(hPts,34,C("#c93b2e"));
// coffee pouring from rim into flood
curve(bez([rimC[0]-70,rimC[1]+16],[640,640],[618,720],[640,792]), 30, C("#5d3517"));
curve(bez([rimC[0]-70,rimC[1]+16],[640,640],[618,720],[640,792]), 15, C("#7a4a22"));
// steam curls
for (const sx of [724,796,862])
  curve(bez([sx,540],[sx-34,486],[sx+34,440],[sx-8,384]), 11, C("#ffffff",150));
// heart on mug, cracked
const heartC=rotPt(792,706,MC[0],MC[1],mugA);
circ(heartC[0]-24,heartC[1]-12,26,C("#ffe3c2")); circ(heartC[0]+24,heartC[1]-12,26,C("#ffe3c2"));
poly([[heartC[0]-46,heartC[1]],[heartC[0]+46,heartC[1]],[heartC[0],heartC[1]+62]],C("#ffe3c2"));
curve([[heartC[0],heartC[1]-34],[heartC[0]-12,heartC[1]-6],[heartC[0]+10,heartC[1]+16],[heartC[0]-4,heartC[1]+44]],6,C("#c93b2e"));

// ---------- arms: one paw ON the mug, one gripping the mop ----------
// right arm reaching to mug, paw coffee-soaked brown
curve(bez([540,560],[640,560],[700,600],[742,652]), 64, C("#eda143"));
ell(752,662,52,44,0.5,C("#6f421e"));                    // soaked paw on mug wall
for (let i = 0; i < 4; i++) ell(724+i*20, 692+((i%2)*8), 13,17,0.4,C("#5d3517"));
ell(752,700,10,22,0,C("#5d3517")); circ(752,730,8,C("#5d3517")); // drip falling
// left arm down to mop handle
curve(bez([238,566],[168,640],[150,716],[176,788]), 60, C("#eda143"));
ell(182,796,48,42,0.3,C("#f2a94e"));
for (let i = 0; i < 4; i++) ell(152+i*20, 824, 12,16,0.2,C("#e08a35"));
// mop: handle diagonal, head drowned in the flood
line(96,640,316,872,26,C("#9a6538")); line(96,640,316,872,12,C("#bd8149"));
circ(92,634,20,C("#7c4a26"));
for (let i = 0; i < 22; i++){
  const a = -0.9 + i/21*1.8;
  curve(bez([316,872],[316+Math.sin(a)*84,912],[316+Math.sin(a)*128,930],[316+Math.sin(a)*158,920]), 16, i%2?C("#e8dcc0"):C("#c9b48c"));
}
ell(316,900,96,28,0,C("#5d3517",150));                  // mop head soaked brown
// bucket, already half full of evidence
poly([[52,856],[196,856],[178,972],[70,972]], C("#4a7d9b"));
ell(124,856,72,18,0,C("#5d3517"));
curve(bez([56,862],[70,792],[178,792],[192,862]), 9, C("#33566b"));
ell(100,850,26,7,0,C("#8a5a2c"));

// ---------- paw-print trail from mug to cat ----------
function pawPrint(x:number,y:number,s:number,a:number,c:Col){
  ell(x,y,17*s,14*s,a,c);
  for (const o of [[-20,-16],[-7,-23],[7,-23],[20,-16]] as const)
    ell(x+o[0]*s*Math.cos(a)-o[1]*s*Math.sin(a), y+o[0]*s*Math.sin(a)+o[1]*s*Math.cos(a), 7*s,9*s,a,c);
}
pawPrint(648,862,1.15,0.5,C("#3c2110"));
pawPrint(566,902,1.0,0.2,C("#3c2110",220));
pawPrint(486,872,0.9,-0.2,C("#3c2110",190));
pawPrint(900,884,1.05,-0.6,C("#3c2110",230));

// ---------- fur texture + grain (density, deterministic) ----------
for (let i = 0; i < 1500; i++){
  const a=rnd()*Math.PI*2, r=Math.sqrt(rnd());
  const fx=386+Math.cos(a)*r*196, fy=560+Math.sin(a)*r*290;
  line(fx,fy,fx+(rnd()-0.5)*16,fy+8+rnd()*10,3,C(rnd()>0.5?"#d97f2c":"#f7bd6e",90));
}
for (let i = 0; i < 2600; i++) circ(rnd()*S, rnd()*S, 1.6, C(rnd()>0.5?"#000000":"#ffffff", 26));


// clean guilty eyes on top of texture: huge, side-glancing at the mug
for (const ex of [316,456]){
  ell(ex,392,60,68,0,C("#ffffff"));
  circ(ex+28,398,34,C("#3f7d3a")); circ(ex+32,400,19,C("#191007"));
  circ(ex+22,384,10,C("#ffffff")); circ(ex+42,416,5,C("#ffffff"));
  curve(bez([ex-58,380],[ex-20,336],[ex+28,334],[ex+58,374]), 10, INK);
  curve(bez([ex-52,428],[ex-10,452],[ex+34,450],[ex+54,420]), 6, C("#8a4d16",180));
}
// left paw visibly gripping the mop handle
ell(196,742,46,40,0.5,C("#f2a94e"));
for (let i = 0; i < 4; i++) ell(168+i*19, 768, 12,16,0.3,C("#e08a35"));

// ---------- caption banner ----------
rect(0, 936, S, 88, C("#33200f"));
rect(0, 936, S, 6, C("#c93b2e"));
const FONT: Record<string,string[]> = {
  C:["01110","10001","10000","10000","10000","10001","01110"],
  L:["10000","10000","10000","10000","10000","10000","11111"],
  E:["11111","10000","10000","11110","10000","10000","11111"],
  A:["01110","10001","10001","11111","10001","10001","10001"],
  N:["10001","11001","10101","10011","10001","10001","10001"],
  U:["10001","10001","10001","10001","10001","10001","01110"],
  P:["11110","10001","10001","11110","10000","10000","10000"],
  W:["10001","10001","10001","10101","10101","11011","10001"],
  S:["01111","10000","10000","01110","00001","00001","11110"],
  G:["01110","10001","10000","10111","10001","10001","01111"],
  O:["01110","10001","10001","10001","10001","10001","01110"],
  I:["11111","00100","00100","00100","00100","00100","11111"],
  R:["11110","10001","10001","11110","10100","10010","10001"],
  T:["11111","00100","00100","00100","00100","00100","00100"],
  " ":["00000","00000","00000","00000","00000","00000","00000"],
};
const caption = "CLEANUP WAS GOING GREAT";
const cw = 30, ch = 9, totalW = caption.length*(cw+7)-7;
let cx = (S-totalW)/2;
for (const chrc of caption){
  const glyph = FONT[chrc];
  for (let gy = 0; gy < 7; gy++) for (let gx = 0; gx < 5; gx++)
    if (glyph[gy][gx] === "1") rect(cx+gx*6, 952+gy*ch, 6, ch, C("#ffe9b8"));
  cx += cw+7;
}

// ---------- downsample + PNG encode ----------
const out = new Uint8ClampedArray(S*S*4);
for (let y = 0; y < S; y++) for (let x = 0; x < S; x++){
  let r=0,g=0,b=0;
  for (let dy=0;dy<SS;dy++) for (let dx=0;dx<SS;dx++){
    const i=((y*SS+dy)*W+(x*SS+dx))*4; r+=buf[i]; g+=buf[i+1]; b+=buf[i+2];
  }
  const o=(y*S+x)*4, n=SS*SS;
  out[o]=r/n; out[o+1]=g/n; out[o+2]=b/n; out[o+3]=255;
}
const raw = Buffer.alloc(S*(S*4+1));
for (let y = 0; y < S; y++){
  raw[y*(S*4+1)] = 0;
  Buffer.from(out.buffer, y*S*4, S*4).copy(raw, y*(S*4+1)+1);
}
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c&1 ? 0xedb88320^(c>>>1) : c>>>1; crcTable[n]=c; }
function crc32(b: Buffer){ let c = -1; for (const v of b) c = crcTable[(c^v)&0xff]^(c>>>8); return (c^-1)>>>0; }
function chunk(type: string, data: Buffer){
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(S,0); ihdr.writeUInt32BE(S,4);
ihdr[8]=8; ihdr[9]=6; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
const png = Buffer.concat([
  Buffer.from([137,80,78,71,13,10,26,10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 6 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const dir = process.env.MAKEFUN_OUTPUT_DIR || process.env.ENTRY_OUT || ".";
try { mkdirSync(dir, { recursive: true }); } catch {}
const path = join(dir, "entry.png");
writeFileSync(path, png);
try { chmodSync(path, 0o644); } catch {}
console.log(`wrote ${path} ${png.length} bytes ${S}x${S}`);
