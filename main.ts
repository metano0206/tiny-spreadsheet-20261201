import*as fs from'node:fs';
const{MAKEFUN_INPUT_DIR:I='/input',MAKEFUN_OUTPUT_DIR:O='/output'}=process.env;
const[DV,VA,RF,NM,NA,NU,CI]=['#DIV/0!','#VALUE!','#REF!','#NAME?','#N/A','#NUM!','#CIRC!'].map(c=>({e:c}));
const isE=v=>v?.e!==undefined;
const isN=v=>typeof v=='number',isS=v=>typeof v=='string',isB=v=>typeof v=='boolean';
const NUMRE=/^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)\s*(%?)\s*$/;
function parse(src){const ts=[...src.matchAll(/\s*(?:(\d+(?:\.\d+)?)|("(?:[^"]|"")*")|(\$?[A-Z]\$?[1-9]\d{0,2}(?::\$?[A-Z]\$?[1-9]\d{0,2})?)(?![A-Za-z0-9_.(])|([A-Za-z_][A-Za-z0-9_.]*)|(<>|<=|>=|[-+*/^&=<>%(),]))/g)];let i=0;
const op=v=>ts[i]?.[5]===v;
const bin=(nx,os)=>()=>{let a=nx();while(os.includes(ts[i]?.[5]))a=['b',ts[i++][5],a,nx()];return a};
const prim=()=>{const t=ts[i++];
if(t[1])return['l',+t[1]];
if(t[2])return['l',t[2].slice(1,-1).replaceAll('""','"')];
if(t[3]){const[p,q=p]=t[3].replaceAll('$','').split(':').map(s=>[s.charCodeAt(0)-64,+s.slice(1)]);return p===q?['r',p[0],p[1]]:['g',Math.min(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[0],q[0]),Math.max(p[1],q[1])]}
if(t[4]){const w=t[4].toUpperCase(),a=[];if(!op('('))return w==='TRUE'?['l',true]:w==='FALSE'?['l',false]:['n',w];for(i++;!op(')');op(',')&&i++)a.push(cmp());i++;return['f',w,a]}
const e=cmp();i++;return e};
const un=()=>(op('-')||op('+')?['u',ts[i++][5],un()]:prim());
const pc=()=>{let a=un();for(;op('%');i++)a=['p',a];return a};
const pw=bin(pc,['^']),pr=bin(pw,['*','/']),sm=bin(pr,['+','-']),cc=bin(sm,['&']),cmp=bin(cc,['=','<>','<','>','<=','>=']);
return cmp()}
function workbook(text){const at=new Map(),od=[];
for(const line of text.split('\n')){if(!line)continue;const[ref,s]=line.split('\t'),c=ref.charCodeAt(0)-64,r=+ref.slice(1),x={c,r};
if(s[0]==='='){x.a=parse(s.slice(1));x.f=1;od.push([c,r])}else x.v=s[0]==="'"?s.slice(1):s==='TRUE'?true:s==='FALSE'?false:/^-?\d+(\.\d+)?$/.test(s)?+s:s;
at.set(r*32+c,x)}
const fs=[...at.values()].filter(x=>x.f),circ=new Set();
const deps=f=>{const o=new Set(),w=n=>{const k=n[0];if(k==='r'){const x=at.get(n[2]*32+n[1]);if(x&&x.f)o.add(x)}else if(k==='b'){w(n[2]);w(n[3])}else if(k==='u')w(n[2]);else if(k==='p')w(n[1]);else if(k==='f')for(const a of n[2])w(a);else if(k==='g')for(const g of fs)if(g.c>=n[1]&&g.c<=n[3]&&g.r>=n[2]&&g.r<=n[4])o.add(g)};w(f.a);return[...o]};
for(const f of fs){const seen=new Set(),st=deps(f);while(st.length){const w=st.pop();if(w===f){circ.add(f);break}if(seen.has(w))continue;seen.add(w);st.push(...deps(w))}}
const fin=x=>Number.isFinite(x)?x:NU;
const val=(c,r)=>{const x=at.get(r*32+c);if(!x)return null;if(!x.f)return x.v;if(circ.has(x))return CI;if(x.v===undefined)x.v=ev(x.a)??0;return x.v};
const toN=v=>{if(isN(v)||v===null)return v||0;if(isE(v))return v;if(isB(v))return v?1:0;const m=NUMRE.exec(v);return m===null?VA:m[2]==='%'?Number(m[1])/100:Number(m[1])};
const toT=v=>{if(isS(v))return v;if(v===null)return'';if(isE(v))return v;if(isB(v))return v?'TRUE':'FALSE';return String(Number(v.toPrecision(15)))};
const toB=v=>{if(isB(v))return v;if(isE(v))return v;if(v===null)return false;if(isN(v))return v!==0;const u=v.toUpperCase();return u==='TRUE'?true:u==='FALSE'?false:VA};
const rk=v=>isN(v)?0:isS(v)?1:2;
const ord=(a,b)=>{if(a===null||b===null){if(a===null&&b===null)return 0;if(a===null)a=isN(b)?0:isS(b)?'':false;else b=isN(a)?0:isS(a)?'':false}const x=rk(a),y=rk(b);if(x!==y)return x<y?-1:1;if(x===1){const p=a.toLowerCase(),q=b.toLowerCase();return p<q?-1:p>q?1:0}const p=Number(a),q=Number(b);return p<q?-1:p>q?1:0};
const rect=n=>n[0]==='g'?n:n[0]==='r'?[0,n[1],n[2],n[1],n[2]]:null;
const cells=q=>{const o=[];for(let r=q[2];r<=q[4];r++)for(let c=q[1];c<=q[3];c++)o.push(val(c,r));return o};
const nums=as=>{const o=[];for(const a of as){const q=rect(a);if(q){for(const v of cells(q)){if(isE(v))return v;if(isN(v))o.push(v)}}else{const v=toN(ev(a));if(isE(v))return v;o.push(v)}}return o};
const look=(v,l,t)=>{let f=-1;for(let k=0;k<l.length;k++){const x=l[k];if(x===null||isE(x)||isE(v)||rk(x)!==rk(v))continue;const o=ord(x,v);if(t===0){if(o===0)return k}else if(t===1?o<=0:o>=0)f=k;else break}return f};
const wh=v=>isE(v)?v:Math.trunc(v);
const cnt=(a,l,h)=>a.length>=l&&a.length<=h;
const side=(a,l)=>{if(!cnt(a,1,2))return VA;const t=toT(ev(a[0]));if(isE(t))return t;const n=a.length===2?wh(toN(ev(a[1]))):1;if(isE(n))return n;if(n<0)return VA;return l?t.slice(0,n):n===0?'':t.slice(-n)};
const part=(a,k)=>{if(!cnt(a,1,1))return VA;let n=toN(ev(a[0]));if(isE(n))return n;n=Math.floor(n);if(n<61||n>2958465)return NU;const D=new Date((n-25569)*864e5);return[D.getUTCFullYear(),D.getUTCMonth()+1,D.getUTCDate()][k]};
const F={
SUM:a=>{const x=nums(a);return isE(x)?x:fin(x.reduce((s,y)=>s+y,0))},
AVERAGE:a=>{const x=nums(a);return isE(x)?x:x.length?fin(x.reduce((s,y)=>s+y,0)/x.length):DV},
MIN:a=>{const x=nums(a);return isE(x)?x:x.reduce((m,y)=>y<m?y:m,x.length?x[0]:0)},
MAX:a=>{const x=nums(a);return isE(x)?x:x.reduce((m,y)=>y>m?y:m,x.length?x[0]:0)},
COUNT:a=>{let n=0;for(const x of a){const q=rect(x);if(q){for(const v of cells(q))if(isN(v))n++;continue}const v=ev(x);if(isN(v))n++;else if(isB(v)||(isS(v)&&!isE(toN(v))))n++}return n},
IF:a=>{if(!cnt(a,2,3))return VA;const c=toB(ev(a[0]));if(isE(c))return c;return c?ev(a[1]):a.length===3?ev(a[2]):false},
VLOOKUP:a=>{if(!cnt(a,3,4))return VA;const v=ev(a[0]);if(isE(v))return v;if(v===null)return NA;const q=rect(a[1]);if(!q)return VA;const c=wh(toN(ev(a[2])));if(isE(c))return c;const p=a.length===4?toB(ev(a[3])):true;if(isE(p))return p;if(c<1)return VA;if(c>q[3]-q[1]+1)return RF;const k=look(v,cells([0,q[1],q[2],q[1],q[4]]),p?1:0);return k<0?NA:val(q[1]+c-1,q[2]+k)},
INDEX:a=>{if(!cnt(a,2,3))return VA;const q=rect(a[0]);if(!q)return VA;let r=wh(toN(ev(a[1])));if(isE(r))return r;let c=1;if(a.length===3){c=wh(toN(ev(a[2])));if(isE(c))return c}else if(q[2]===q[4]&&q[3]>q[1]){c=r;r=1}if(r<1||c<1)return VA;if(r>q[4]-q[2]+1||c>q[3]-q[1]+1)return RF;return val(q[1]+c-1,q[2]+r-1)},
MATCH:a=>{if(!cnt(a,2,3))return VA;const v=ev(a[0]);if(isE(v))return v;if(v===null)return NA;const q=rect(a[1]);if(!q)return VA;let t=1;if(a.length===3){t=wh(toN(ev(a[2])));if(isE(t))return t;t=Math.sign(t)}if(q[2]!==q[4]&&q[1]!==q[3])return NA;const k=look(v,cells(q),t);return k<0?NA:k+1},
CONCAT:a=>{let s='';for(const x of a){const q=rect(x);for(const v of q?cells(q):[ev(x)]){const t=toT(v);if(isE(t))return t;s+=t}}return s},
LEFT:a=>side(a,1),RIGHT:a=>side(a,0),
LEN:a=>{if(!cnt(a,1,1))return VA;const t=toT(ev(a[0]));return isE(t)?t:t.length},
DATE:a=>{if(!cnt(a,3,3))return VA;const[y,m,d]=a.map(x=>wh(toN(ev(x))));for(const v of[y,m,d])if(isE(v))return v;if(y<1900||y>9999)return NU;const s=y*12+m-1,yy=Math.floor(s/12),D=new Date(0);D.setUTCFullYear(yy,s-yy*12,1);const g=D.getTime()/864e5+25568+d;return g<61||g>2958465?NU:g},
YEAR:a=>part(a,0),MONTH:a=>part(a,1),DAY:a=>part(a,2)};
function ev(n){const[k,a,b,c]=n;
if(k==='l')return a;
if(k==='r')return val(a,b);
if(k==='g')return VA;
if(k==='n')return NM;
if(k==='u'){const v=ev(b);if(a==='+')return v;const x=toN(v);return isE(x)?x:x===0?0:-x}
if(k==='p'){const x=toN(ev(a));return isE(x)?x:x/100}
if(k==='f'){const f=F[a];return f?f(b):NM}
return bi(a,ev(b),ev(c))}
function bi(o,a,b){
if(o==='&'){const s=toT(a);if(isE(s))return s;const t=toT(b);return isE(t)?t:s+t}
if('=<>'.includes(o[0])){if(isE(a))return a;if(isE(b))return b;const r=ord(a,b);return o==='='?r===0:o==='<>'?r!==0:o==='<'?r<0:o==='>'?r>0:o==='<='?r<=0:r>=0}
const x=toN(a);if(isE(x))return x;const y=toN(b);if(isE(y))return y;
if(o==='/')return y===0?DV:fin(x/y);
if(o==='^'){if(x===0&&y===0)return NU;if(x===0&&y<0)return DV;const p=x**y;return Number.isNaN(p)?NU:fin(p)}
return fin(o==='+'?x+y:o==='-'?x-y:x*y)}
return od.map(([c,r])=>{const v=val(c,r);return String.fromCharCode(64+c)+r+'\t'+(isE(v)?v.e:isB(v)?v?'TRUE':'FALSE':isS(v)?JSON.stringify(v):v===null?'0':String(v||0))+'\n'}).join('')}
for(const id of fs.readdirSync(I).sort()){fs.mkdirSync(`${O}/${id}`,{recursive:true});fs.writeFileSync(`${O}/${id}/values.txt`,workbook(fs.readFileSync(`${I}/${id}/workbook.txt`,'utf8')))}
