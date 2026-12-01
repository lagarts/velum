/* Velum — tienda de joyas. Datos en Supabase; si no está configurado, usa data/seed.json (modo demo). */
let sb=null;
function rowToProduct(r){
  const p={id:r.id,cat:r.cat,type:r.type||undefined,name:r.name,price:r.price,desc:r.description||'',img:r.img||''};
  if(r.chain)p.chain=r.chain;if(r.off)p.off=r.off;if(r.try_img)p.try=r.try_img;if(r.cut)p.cut=true;if(r.ar)p.ar=Number(r.ar);if(r.bail)p.bail=r.bail;
  return p;
}
async function checkAdmin(uid){
  try{const r=await sb.from('admins').select('user_id').eq('user_id',uid).maybeSingle();return !!(r.data&&r.data.user_id)}catch(e){return false}
}
async function uploadImage(dataUrl){
  const blob=await (await fetch(dataUrl)).blob();
  const path='p/'+Date.now().toString(36)+Math.random().toString(36).slice(2,7)+'.jpg';
  const r=await sb.storage.from('product-images').upload(path,blob,{contentType:'image/jpeg',cacheControl:'31536000'});
  if(r.error)throw r.error;
  return sb.storage.from('product-images').getPublicUrl(path).data.publicUrl;
}
async function loadData(){
  const cfg=window.VELUM_CONFIG||{};
  const seed=async()=>{const r=await fetch('data/seed.json');return r.json()};
  let out=null;
  if(cfg.supabaseUrl&&cfg.supabaseAnonKey&&window.supabase){
    try{
      sb=window.supabase.createClient(cfg.supabaseUrl,cfg.supabaseAnonKey);
      const [p,s]=await Promise.all([sb.from('products').select('*').order('sort',{ascending:true}),sb.from('store_settings').select('*').eq('id',1).maybeSingle()]);
      if(p.error)throw p.error;if(s.error)throw s.error;
      if(s.data||p.data.length){
        out={settings:(s.data&&s.data.settings)||{},pickup:(s.data&&s.data.pickup)||{},zones:(s.data&&s.data.zones)||[],products:p.data.map(rowToProduct)};
        try{localStorage.setItem('velum-cache',JSON.stringify(out))}catch(e){}
      }
    }catch(e){
      console.warn('Supabase no respondió',e);
      try{const c=localStorage.getItem('velum-cache');if(c)out=JSON.parse(c)}catch(x){}
    }
  }
  if(!out){out=await seed();if(!(cfg.supabaseUrl&&cfg.supabaseAnonKey))sb=null}
  return out;
}
(async()=>{
document.getElementById('root').innerHTML=document.getElementById('velum-tpl').innerHTML;
let DB=await loadData();
DB.settings=Object.assign({storeName:'Velum',whatsapp:'',payInfo:'',payLink:''},DB.settings);DB.pickup=Object.assign({enabled:true,address:''},DB.pickup);DB.zones=DB.zones||[];DB.products=DB.products||[];

/* ===== Configuración editable ===== */

const CATS = {
  collares: { label:'Collares', one:'collar',  photo:'neck',  orig:'neck_o.jpg',  w:1216, h:1294, vb:[130,330,1000,900], anchor:[660,930], focus:[640,760,1.6], hint:'Tocá un collar de la cinta' },
  pulseras: { label:'Pulseras', one:'pulsera', photo:'wrist', orig:'wrist_o.jpg', w:607,  h:626,  vb:[90,200,420,380],  anchor:[300,390], focus:[305,385,2.3], hint:'Tocá una pulsera de la cinta' },
  anillos:  { label:'Anillos',  one:'anillo',  photo:'hand',  orig:'hand_o.jpg',  w:604,  h:622,  vb:[120,130,480,430], anchor:[366,335], focus:[385,330,2.3], hint:'Tocá un anillo de la cinta' }
};
let PRODUCTS=DB.products;
let byId=Object.fromEntries(PRODUCTS.map(p=>[p.id,p]));
const eff = p => { const o=Math.min(90,Math.max(0,Number(p.off)||0)); return o?Math.round(p.price*(100-o)/100):p.price };
const badge = p => (Number(p.off)>0)?`<span class="pct" aria-label="${Math.round(p.off)}% de descuento"><b>${Math.round(p.off)}%</b><i>OFF</i></span>`:'';
const money = n => '$ ' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const $ = s => document.querySelector(s);

/* ===== Dibujo de joyas (SVG) ===== */
const f = n => Math.round(n*100)/100;
const poly = a => a.map(p=>f(p[0])+','+f(p[1])).join(' ');
const ring8 = (n,o)=>Array.from({length:n},(_,k)=>{const a=k*2*Math.PI/n+o;return [Math.cos(a),Math.sin(a)]});
const SH = {
  round:{d:'M0,-1A1,1 0 1 1 0,1A1,1 0 1 1 0,-1Z',pts:ring8(8,-Math.PI/8)},
  oval:{d:'M0,-1A.75,1 0 1 1 0,1A.75,1 0 1 1 0,-1Z',pts:ring8(8,-Math.PI/8).map(p=>[p[0]*.75,p[1]])},
  square:{pts:[[-.45,-.9],[.45,-.9],[.9,-.45],[.9,.45],[.45,.9],[-.45,.9],[-.9,.45],[-.9,-.45]]},
  bag:{pts:[[-.8,-.95],[.8,-.95],[.8,.95],[-.8,.95]]},
  pear:{d:'M0,-1C.45,-.45 .85,0 .82,.45C.78,.85 .42,1 0,1C-.42,1 -.78,.85 -.82,.45C-.85,0 -.45,-.45 0,-1Z',pts:[[0,-1],[.5,-.4],[.8,.3],[.55,.85],[0,1],[-.55,.85],[-.8,.3],[-.5,-.4]]},
  heart:{d:'M0,.95C-.15,.8 -1,.15 -1,-.4C-1,-.8 -.7,-.9 -.5,-.9C-.25,-.9 -.08,-.75 0,-.5C.08,-.75 .25,-.9 .5,-.9C.7,-.9 1,-.8 1,-.4C1,.15 .15,.8 0,.95Z',pts:[[0,.9],[-.55,.35],[-.95,-.2],[-.62,-.72],[-.25,-.7],[0,-.35],[.25,-.7],[.62,-.72],[.95,-.2],[.55,.35]]}
};
for (const k in SH) if (!SH[k].d) SH[k].d = 'M'+SH[k].pts.map(p=>p.join(',')).join('L')+'Z';

function gem(shape,x,y,r,o={}){
  const S=SH[shape], n=S.pts.length;
  const A=S.pts.map(p=>[p[0]*.5,p[1]*.5]), B=S.pts.map(p=>[p[0]*.88,p[1]*.88]);
  let fc='';
  for(let i=0;i<n;i++){const j=(i+1)%n;fc+=`<polygon points="${poly([A[i],A[j],B[j],B[i]])}" fill="${i%2?'rgba(255,255,255,.6)':'rgba(70,100,150,.3)'}"/>`}
  const tw=o.tw!=null?`<path class="tw" style="animation-delay:${o.tw}s" d="M.42,-.78L.5,-.52L.76,-.44L.5,-.36L.42,-.1L.34,-.36L.08,-.44L.34,-.52Z" fill="#fff"/>`:'';
  const bez=o.bezel===false?'':`<path d="${S.d}" transform="scale(1.16)" fill="url(#metal)" stroke="#6b727b" stroke-width=".09"/>`;
  return `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(o.rot||0)}) scale(${f(r)})">${bez}<path d="${S.d}" transform="scale(.9)" fill="url(#gemf)"/>${fc}<polygon points="${poly(A)}" fill="rgba(255,255,255,.55)" stroke="#fff" stroke-width=".04"/><ellipse cx="-.3" cy="-.36" rx=".17" ry=".08" transform="rotate(-35 -.3 -.36)" fill="#fff" opacity=".95"/>${tw}</g>`;
}
const pearl=(x,y,r)=>`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#pearl)" stroke="#bdb2b2" stroke-width=".25"/><ellipse cx="${f(x-r*.32)}" cy="${f(y-r*.38)}" rx="${f(r*.26)}" ry="${f(r*.14)}" fill="#fff" opacity=".9" transform="rotate(-35 ${f(x-r*.32)} ${f(y-r*.38)})"/>`;
const TRAY=`<ellipse cx="50" cy="87" rx="47" ry="9.5" fill="url(#tray)" stroke="#fff" stroke-opacity=".85" stroke-width=".6"/><ellipse cx="50" cy="86" rx="38" ry="6.5" fill="url(#trayIn)"/>`;

/* cadenas */
function catmull(pts){
  let d=`M${pts[0][0]},${pts[0][1]}`;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    d+=`C${f(p1[0]+(p2[0]-p0[0])/6)},${f(p1[1]+(p2[1]-p0[1])/6)} ${f(p2[0]-(p3[0]-p1[0])/6)},${f(p2[1]-(p3[1]-p1[1])/6)} ${p2[0]},${p2[1]}`;
  }
  return d;
}
function chain(d,style,w,shadow){
  const S={cable:{dw:w,da:`${f(w*1.9)} ${f(w*.7)}`},fine:{dw:w*.7,da:`${f(w*3)} ${f(w*.45)}`},ball:{dw:w*1.25,da:`0.01 ${f(w*1.3)}`,cap:'round'}}[style||'cable'];
  const cap=S.cap?` stroke-linecap="${S.cap}"`:'';
  let s='';
  if(shadow) s+=`<path d="${d}" transform="translate(0 ${f(w*.8)})" fill="none" stroke="#4a2014" stroke-opacity=".28" stroke-width="${f(w*1.6)}" filter="url(#blur2)"/>`;
  s+=`<path d="${d}" fill="none" stroke="#858c96" stroke-width="${f(S.dw)}" stroke-dasharray="${S.da}"${cap}/>`;
  s+=`<path d="${d}" fill="none" stroke="#fff" stroke-width="${f(S.dw*.42)}" stroke-dasharray="${S.da}"${cap} opacity=".95"/>`;
  return s;
}

/* colgantes: origen = argolla, el cuerpo cuelga hacia abajo (1 unidad = display) */
function pendant(t){
  let s=`<circle cx="0" cy="0" r="2.3" fill="none" stroke="#9aa1aa" stroke-width="1.1"/><circle cx="0" cy="0" r="2.3" fill="none" stroke="#fff" stroke-width=".4"/>`;
  if(t==='solitario') s+=`<path d="M-4.5,6 Q0,9 4.5,6 L3,3 L-3,3Z" fill="url(#metal)"/>`+gem('round',0,13.5,10,{tw:0});
  if(t==='corazon') s+=gem('heart',0,13.5,10.5,{tw:.8});
  if(t==='gota') s+=gem('pear',0,14.5,11,{tw:1.6});
  if(t==='barra'){
    s+=`<rect x="-14" y="3.2" width="28" height="8" rx="4" fill="url(#metal)" stroke="#8a919a" stroke-width=".4"/>`;
    [-9,-4.5,0,4.5,9].forEach((x,i)=>s+=gem('round',x,7.2,2.5,{bezel:false,tw:i===2?.4:null}));
  }
  if(t==='trio'){
    s+=`<rect x="-16" y="6.8" width="32" height="2.6" rx="1.3" fill="url(#metal)"/>`;
    s+=gem('round',-12,9,5.2)+gem('round',12,9,5.2)+gem('round',0,11.4,8,{tw:1.2});
  }
  if(t==='halo'){
    s+=`<circle cx="0" cy="16" r="14" fill="url(#metal)" stroke="#8a919a" stroke-width=".5"/>`;
    for(let i=0;i<10;i++){const a=i*Math.PI/5;s+=gem('round',Math.cos(a)*10.4,16+Math.sin(a)*10.4,2.6,{bezel:false})}
    s+=gem('round',0,16,6.8,{tw:.5});
  }
  return s;
}

/* pulseras: curvas (elipse sobre bandeja / recorrido de la muñeca) */
function curveEllipse(cx,cy,rx,ry){
  return {
    d:`M${cx+rx},${cy}A${rx},${ry} 0 1 1 ${cx-rx},${cy}A${rx},${ry} 0 1 1 ${cx+rx},${cy}`,
    pt(t){const a=t*2*Math.PI+Math.PI/2*0; const x=cx+rx*Math.cos(a), y=cy+ry*Math.sin(a);
      const dx=-rx*Math.sin(a), dy=ry*Math.cos(a);
      return {x,y,a:Math.atan2(dy,dx),k:.8+.3*Math.sin(a),c:Math.max(0,Math.sin(a))}},
    mid:.25, span:[.12,.38], closed:true
  };
}
function curvePath(pts){
  const N=120, S=[];
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
    for(let k=0;k<(N/(pts.length-1));k++){
      const u=k/(N/(pts.length-1)),u2=u*u,u3=u2*u;
      const m=(a,b,c,d)=>.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u2+(-a+3*b-3*c+d)*u3);
      S.push([m(p0[0],p1[0],p2[0],p3[0]),m(p0[1],p1[1],p2[1],p3[1])]);
    }
  }
  S.push(pts[pts.length-1]);
  const L=[0];for(let i=1;i<S.length;i++)L.push(L[i-1]+Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]));
  const T=L[L.length-1];
  return {
    d:'M'+S.map(p=>f(p[0])+','+f(p[1])).join('L'),
    pt(t){
      const s=t*T;let i=1;while(i<L.length-1&&L[i]<s)i++;
      const u=(s-L[i-1])/((L[i]-L[i-1])||1);
      const x=S[i-1][0]+(S[i][0]-S[i-1][0])*u,y=S[i-1][1]+(S[i][1]-S[i-1][1])*u;
      const c=Math.sin(Math.PI*t);
      return {x,y,a:Math.atan2(S[i][1]-S[i-1][1],S[i][0]-S[i-1][0]),k:.62+.38*Math.sqrt(c),c};
    },
    mid:.5, span:[.2,.8], closed:false
  };
}
function bracelet(t,cv,u,n,shadow){
  const items=[]; let s='';
  const push=(y,str)=>items.push({y,str});
  const deg=a=>a*180/Math.PI;
  const base=(w,col)=>`<path d="${cv.d}" fill="none" stroke="${col}" stroke-width="${f(w)}" stroke-linecap="round"/>`;
  if(shadow) s+=`<path d="${cv.d}" transform="translate(0 ${f(u*.35)})" fill="none" stroke="#4a2014" stroke-opacity=".3" stroke-width="${f(u*1.6)}" filter="url(#blur2)"/>`;
  const N=cv.closed?n:n;
  const T=i=>cv.closed?i/n:(i+.5)/n;
  if(t==='tennis'||t==='riviera'||t==='baguette'||t==='perlas'){
    s+=base(u*.55,'#8f969f'); s+=base(u*.22,'#e9edf0');
    for(let i=0;i<N;i++){
      const p=cv.pt(T(i)); let str='';
      if(t==='tennis') str=gem('round',p.x,p.y,u*p.k*.98,{tw:(i*.37)%3.2});
      if(t==='riviera') str=gem('round',p.x,p.y,u*p.k*(.5+.5*Math.pow(p.c,.8))*1.02,{tw:(i*.41)%3.2});
      if(t==='baguette') str=gem('bag',p.x,p.y,u*p.k*.74,{rot:deg(p.a),tw:(i*.5)%3.2});
      if(t==='perlas') str=pearl(p.x,p.y,u*p.k*.98);
      push(p.y,str);
    }
  }
  if(t==='cadena'){
    s+=chain(cv.d,'cable',u*.38,false);
    const m=cv.pt(cv.mid);
    push(m.y,gem('heart',m.x,m.y+u*.2,u*.95,{tw:.3}));
    [-.06,.06].forEach(dt=>{const p=cv.pt(cv.mid+dt*(cv.closed?1:1.6));push(p.y,gem('round',p.x,p.y,u*.34,{bezel:false}))});
  }
  if(t==='brazalete'){
    s+=base(u*1.55,'#858c96'); s+=base(u*1.3,'url(#metal)'); s+=`<path d="${cv.d}" fill="none" stroke="#fff" stroke-width="${f(u*.2)}" stroke-opacity=".9" transform="translate(0 ${f(-u*.36)})"/>`;
    for(let i=0;i<7;i++){const tt=cv.span[0]+(cv.span[1]-cv.span[0])*(i+.5)/7;const p=cv.pt(tt);push(p.y,gem('round',p.x,p.y,u*.5*p.k,{tw:(i*.5)%3}))}
  }
  items.sort((a,b)=>a.y-b.y);
  return s+items.map(i=>i.str).join('');
}

/* anillos */
const R_C=[366,335], R_A=59.4;
function ringArt(t,tray){
  const cy=57,R=24,bw=t==='banda'?8:(t==='eternity'?7.2:6.2); let s=tray?TRAY:'';
  s+=`<ellipse cx="50" cy="${cy+R+bw/2-.5}" rx="${R+4}" ry="3" fill="url(#shd)"/>`;
  s+=`<circle cx="50" cy="${cy}" r="${R}" fill="none" stroke="url(#metal)" stroke-width="${bw}"/><circle cx="50" cy="${cy}" r="${f(R-bw/2)}" fill="none" stroke="#7f8690" stroke-width=".6" opacity=".7"/><circle cx="50" cy="${cy}" r="${f(R+bw/2)}" fill="none" stroke="#fff" stroke-width=".6" opacity=".9"/>`;
  if(t==='solitario') s+=`<path d="M41,36 Q50,46 59,36 L56.5,29 L43.5,29Z" fill="url(#metal)" stroke="#8a919a" stroke-width=".4"/>`+gem('round',50,24.5,10,{tw:0});
  if(t==='halo'){
    s+=`<circle cx="50" cy="26" r="15.6" fill="url(#metal)" stroke="#8a919a" stroke-width=".5"/>`;
    for(let i=0;i<10;i++){const a=i*Math.PI/5;s+=gem('round',50+Math.cos(a)*11.6,26+Math.sin(a)*11.6,2.7,{bezel:false})}
    s+=gem('round',50,26,6.8,{tw:.6});
  }
  if(t==='eternity') for(let i=0;i<16;i++){const a=i*Math.PI/8;s+=gem('round',50+Math.cos(a)*R,cy+Math.sin(a)*R,2.9,{tw:i%5===0?(i*.2):null})}
  if(t==='trilogia') s+=gem('round',35,30,5.4)+gem('round',65,30,5.4)+gem('round',50,25,8.4,{tw:.4});
  if(t==='princesa') s+=`<path d="M42,36 Q50,45 58,36 L55,29 L45,29Z" fill="url(#metal)" stroke="#8a919a" stroke-width=".4"/>`+gem('square',50,25,9.6,{tw:.2});
  if(t==='banda'){
    for(let i=-2;i<=2;i++){const a=-Math.PI/2+i*.23;s+=gem('round',50+Math.cos(a)*R,cy+Math.sin(a)*R,2.9,{tw:i===0?.3:null})}
  }
  return s;
}
function ringTry(t){
  const bw=t==='banda'?15:(t==='eternity'?13:11.5);
  const yAt=x=>{const u=(x+62)/124;return 5-28*u*(1-u)};
  const edge=x=>Math.cos(x/72*Math.PI/2);
  const bd='M-62,5Q0,-9 62,5';
  let s=`<g transform="translate(366 338) rotate(${R_A})" opacity=".4"><path d="${bd}" fill="none" stroke="#5a2a1a" stroke-width="${bw+3}" filter="url(#blur2)"/></g>`;
  s+=`<g transform="translate(${R_C[0]} ${R_C[1]}) rotate(${R_A})"><g mask="url(#ringFade)"><path d="${bd}" fill="none" stroke="#7d848d" stroke-width="${bw+1.4}"/><path d="${bd}" fill="none" stroke="url(#metalV)" stroke-width="${bw}"/>`;
  if(t==='eternity') for(let x=-50;x<=50;x+=10.4) s+=gem('round',x,yAt(x)-.4,5.2*edge(x),{tw:(x+50)/40});
  if(t==='banda') for(let x=-24;x<=24;x+=12) s+=gem('round',x,yAt(x)-.4,4.4*edge(x),{tw:x===0?.4:null});
  s+=`</g></g>`;
  const H=`<g transform="translate(361 326)">`;
  const u={x:Math.cos(R_A*Math.PI/180),y:Math.sin(R_A*Math.PI/180)};
  if(t==='solitario') s+=H+`<path d="M-9,11 Q0,22 9,11 L6,3 L-6,3Z" fill="url(#metal)" stroke="#8a919a" stroke-width=".6"/>`+gem('round',0,-2,15,{tw:0})+`</g>`;
  if(t==='halo'){
    s+=H+`<circle cx="0" cy="2" r="23" fill="url(#metal)" stroke="#8a919a" stroke-width=".7"/>`;
    for(let i=0;i<10;i++){const a=i*Math.PI/5;s+=gem('round',Math.cos(a)*17,2+Math.sin(a)*17,4.8,{bezel:false})}
    s+=gem('round',0,2,11.4,{tw:.6})+`</g>`;
  }
  if(t==='trilogia') s+=H+gem('round',-u.x*19,-u.y*19+2,8.6)+gem('round',u.x*19,u.y*19+2,8.6)+gem('round',0,0,12.6,{tw:.3})+`</g>`;
  if(t==='princesa') s+=H+`<path d="M-10,12 Q0,22 10,12 L7,4 L-7,4Z" fill="url(#metal)" stroke="#8a919a" stroke-width=".6"/>`+gem('square',0,-1,13.6,{rot:R_A,tw:.2})+`</g>`;
  return s;
}
const NECK=[[372,505],[385,570],[405,630],[440,700],[490,775],[550,845],[610,893],[640,906],[660,910],[685,906],[740,880],[800,828],[860,775],[920,700],[965,640],[1000,598],[1018,560]];
const NECK_D=catmull(NECK);
const WRIST=[[205,470],[215,435],[235,400],[262,372],[290,352],[325,325],[355,315],[385,318],[407,340]];
const WRIST_CV=curvePath(WRIST);

/* miniatura sobre bandeja (viewBox 0 0 100 100) */
function art(p,tray=true){
  if(p.cut&&p.img&&p.cat==='collares'){const w=190,h=w*(p.ar||1.145),b=p.bail||[.5,.8];return (tray?TRAY:'')+`<ellipse cx="50" cy="80" rx="22" ry="3" fill="url(#shd)"/><g clip-path="url(#nkTile)"><image href="${p.img}" x="${f(50-b[0]*w)}" y="${f(26-b[1]*h)}" width="${w}" height="${f(h)}" preserveAspectRatio="none"/></g>`}
  if(p.cut&&p.img) return (tray?TRAY:'')+`<ellipse cx="50" cy="80" rx="32" ry="3.5" fill="url(#shd)"/><image href="${p.img}" x="8" y="6" width="84" height="75" preserveAspectRatio="xMidYMax meet"/>`;
  if(p.img) return (tray?TRAY:'')+`<ellipse cx="50" cy="82" rx="30" ry="3.5" fill="url(#shd)"/><image href="${p.img}" x="13" y="7" width="74" height="74" preserveAspectRatio="xMidYMid slice" clip-path="url(#photoClip)"/><circle cx="50" cy="44" r="37" fill="none" stroke="url(#metal)" stroke-width="2.4"/>`;
  if(p.cat==='anillos') return ringArt(p.type,tray);
  let s=tray?TRAY:'';
  if(p.cat==='collares'){
    s+=`<ellipse cx="50" cy="80" rx="20" ry="3" fill="url(#shd)"/>`;
    s+=chain('M10,8Q50,96 90,8',p.chain,1.8,false);
    s+=`<g transform="translate(50 52)">${pendant(p.type)}</g>`;
  }
  if(p.cat==='pulseras'){
    s+=`<ellipse cx="50" cy="82" rx="42" ry="5" fill="url(#shd)"/>`;
    const cv=curveEllipse(50,66,41,15);
    const n={tennis:22,riviera:22,cadena:0,brazalete:0,baguette:18,perlas:18}[p.type];
    s+=bracelet(p.type,cv,{baguette:3.5,perlas:4.4,brazalete:5}[p.type]||4.1,n,false);
  }
  return s;
}
const svgArt = (p,tray=true)=>`<svg viewBox="0 0 100 100" aria-hidden="true">${art(p,tray)}</svg>`;

/* prueba sobre la foto (coordenadas de la foto) */
function ringPhotoTry(p){
  const w=112,h=Math.min(150,w*(p.ar||.8));
  return `<g class="jw"><g transform="translate(366 342) rotate(${R_A})" opacity=".35"><ellipse rx="${w/2}" ry="${f(h/2)}" fill="#5a2a1a" filter="url(#blur2)"/></g><g filter="url(#ds)"><g transform="translate(${R_C[0]} ${R_C[1]}) rotate(${R_A})"><g mask="url(#photoFade)"><image href="${p.img}" x="${-w/2}" y="${f(-h/2)}" width="${w}" height="${f(h)}" preserveAspectRatio="none"/></g></g></g></g>`;
}
function necklacePhotoTry(p){
  if(p.try) return `<g class="jw"><g filter="url(#ds)"><image href="${p.try}" x="0" y="0" width="1216" height="1294"/></g></g>`;
  const k=.75,w=786*k,h=w*(p.ar||1.145),b=p.bail||[.5,.8],x=660-b[0]*w,y=905-b[1]*h;
  return `<g class="jw"><g filter="url(#ds)" clip-path="url(#nkClip)"><image href="${p.img}" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" preserveAspectRatio="none"/></g></g>`;
}
function tryOn(p){
  if(p.cut&&p.img&&p.cat==='collares') return necklacePhotoTry(p);
  if(p.cut&&p.img) return ringPhotoTry(p);
  if(p.cat==='collares') return `<g class="jw"><g>${chain(NECK_D,p.chain,4.8,true)}</g><g transform="translate(660 911) scale(2.4)" filter="url(#ds)">${pendant(p.type)}</g></g>`;
  if(p.cat==='pulseras'){
    const n={tennis:12,riviera:12,cadena:0,brazalete:0,baguette:10,perlas:11}[p.type];
    return `<g class="jw">${bracelet(p.type,WRIST_CV,{baguette:10,perlas:11,brazalete:14}[p.type]||10.8,n,true)}</g>`;
  }
  return `<g class="jw" filter="url(#ds)">${ringTry(p.type)}</g>`;
}
function sparks(cat){
  const [ax,ay]=CATS[cat].anchor; const sc=cat==='collares'?2.2:1; let s='<g>';
  for(let i=0;i<6;i++){
    const a=Math.random()*6.28,r=(26+Math.random()*34)*sc,x=ax+Math.cos(a)*r,y=ay+Math.sin(a)*r*.8,z=(7+Math.random()*9)*sc;
    s+=`<path class="spark" style="animation-delay:${(i*.09).toFixed(2)}s" d="M${f(x)},${f(y-z)}L${f(x+z*.28)},${f(y-z*.28)}L${f(x+z)},${f(y)}L${f(x+z*.28)},${f(y+z*.28)}L${f(x)},${f(y+z)}L${f(x-z*.28)},${f(y+z*.28)}L${f(x-z)},${f(y)}L${f(x-z*.28)},${f(y-z*.28)}Z" fill="#fff" stroke="#e8c3d8" stroke-width=".8"/>`;
  }
  return s+'</g>';
}

/* ===== Estado ===== */
const state = { cat:null, sel:null, cart:{}, last:null };
try{ const raw=localStorage.getItem('velum-cart'); if(raw){const o=JSON.parse(raw); if(o&&o.cart){state.cart=Object.fromEntries(Object.entries(o.cart).filter(([k])=>byId[k]));state.last=byId[o.last]?o.last:null}} }catch(e){}
const save=()=>{try{localStorage.setItem('velum-cart',JSON.stringify({cart:state.cart,last:state.last}))}catch(e){}};
const count=()=>Object.values(state.cart).reduce((a,b)=>a+b,0);
const total=()=>Object.entries(state.cart).reduce((a,[id,q])=>a+eff(byId[id])*q,0);

/* ===== Canasto de metal ===== */
function basketHTML(){
  let mesh='';
  for(let i=0;i<=6;i++){const t=i/6;mesh+=`<line x1="${f(7+50*t)}" y1="23" x2="${f(12.5+39*t)}" y2="52"/>`}
  [31,39,47].forEach(y=>{const d=5.5*(y-23)/29;mesh+=`<line x1="${f(7+d)}" y1="${y}" x2="${f(57-d)}" y2="${y}"/>`});
  return `<span class="peek"></span>
  <svg class="bk" viewBox="0 0 64 56" aria-hidden="true">
    <path d="M15 22C15 3 49 3 49 22" fill="none" stroke="#858c96" stroke-width="4.6" stroke-linecap="round"/>
    <path d="M15 22C15 3 49 3 49 22" fill="none" stroke="url(#metal)" stroke-width="3" stroke-linecap="round"/>
    <path d="M7 23H57L51.5 49.5Q51 52 48.5 52H15.5Q13 52 12.5 49.5Z" fill="rgba(255,255,255,.34)" stroke="#858c96" stroke-width="1.6" stroke-linejoin="round"/>
    <g stroke="#a3aab3" stroke-width=".9">${mesh}</g>
    <rect x="4" y="19.5" width="56" height="5.5" rx="2.75" fill="url(#metal)" stroke="#858c96" stroke-width="1.2"/>
  </svg><span class="badge">0</span>`;
}
function paintBasket(){
  const n=count();
  document.querySelectorAll('.basket-btn').forEach(b=>{
    if(!b.firstChild) b.innerHTML=basketHTML();
    b.querySelector('.badge').textContent=n; b.classList.toggle('has',n>0);
    b.querySelector('.peek').innerHTML=state.last?svgArt(byId[state.last],false):'';
  });
}

/* ===== Inicio ===== */
function buildHome(){
  const el=$('#picker');
  el.innerHTML=Object.entries(CATS).map(([k,c])=>{
    const [fx,fy,z]=c.focus,left=100*(.5-z*fx/c.w),top=100*(.5-z*fy/c.w);
    const n=PRODUCTS.filter(p=>p.cat===k).length;
    return `<button class="pick" data-cat="${k}" aria-label="Ver ${c.label.toLowerCase()}">
      <span class="disc"><span class="ph"><img src="${c.orig}" alt="" style="width:${z*100}%;left:${f(left)}%;top:${f(top)}%"></span></span>
      <span class="txt"><b>${c.label}</b><span class="mono">${n} modelos</span><span class="go">Elegir ${c.one} →</span></span></button>`;
  }).join('');
  el.onclick=e=>{const b=e.target.closest('[data-cat]');if(b)location.hash=b.dataset.cat};
}

/* ===== Tienda ===== */
const belt={x:0,L:0,paused:false,hover:false,drag:false,sx:0,sx0:0,anim:null,suppress:false,speed:.5};
const vp=$('#vp'),track=$('#track');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

function enterShop(cat){
  state.cat=cat;state.sel=null;zoomReset();
  const c=CATS[cat];
  $('#tabs').innerHTML=Object.entries(CATS).map(([k,v])=>`<button data-cat="${k}" aria-current="${k===cat}">${v.label}</button>`).join('');
  const svg=$('#stageSvg');
  svg.setAttribute('viewBox',c.vb.join(' '));
  svg.innerHTML=`<image href="${c.photo}.jpg" width="${c.w}" height="${c.h}"/><g id="ov"></g>`;
  $('#hint').textContent=c.hint+' ↓';$('#hint').classList.remove('off');
  paintInfo();
  belt.anim=null;
  const list=PRODUCTS.filter(p=>p.cat===cat);
  const mk=k=>Array.from({length:k},()=>list.map(p=>`<button class="item" data-id="${p.id}" aria-label="${esc(p.name)}, ${money(eff(p))}${Number(p.off)>0?', '+Math.round(p.off)+'% de descuento':''}"><span class="art">${svgArt(p)}${badge(p)}</span><span class="tag"><b>${esc(p.name)}</b><i>${money(eff(p))}</i></span></button>`).join('')).join('');
  if(!list.length){track.innerHTML='<p class="emptybelt">Pronto vamos a sumar '+c.label.toLowerCase()+' acá.</p>';belt.L=0;belt.x=0;track.style.transform='none';return}
  track.innerHTML=mk(3);
  requestAnimationFrame(()=>{
    measure();
    const vw=vp.clientWidth;
    if(belt.L&&belt.L<vw*1.05){track.innerHTML=mk(Math.ceil(vw/belt.L)+3);measure()}
    belt.x=belt.L;
    statusPaint();
  });
}
function measure(){
  const n=PRODUCTS.filter(p=>p.cat===state.cat).length,it=track.children;
  belt.L=it.length>n?it[n].offsetLeft-it[0].offsetLeft:0;
}
function paintInfo(){
  const p=state.sel,c=CATS[state.cat],n=PRODUCTS.filter(x=>x.cat===state.cat).length;
  $('#iEye').textContent=`${c.label} · ${p?'Modelo '+(PRODUCTS.filter(x=>x.cat===state.cat).indexOf(p)+1)+' de '+n:n+' modelos'}`;
  $('#iName').textContent=p?p.name:`Elegí un ${c.one}`;
  $('#iPrice').innerHTML=p?(Number(p.off)>0?`<s class="was">${money(p.price)}</s> ${money(eff(p))}`:money(p.price)):'';
  $('#stage').querySelectorAll('.pct').forEach(e=>e.remove());
  if(p&&Number(p.off)>0)$('#stage').insertAdjacentHTML('beforeend',badge(p).replace('class="pct"','class="pct big"'));
  $('#iDesc').textContent=p?p.desc:'Tocá cualquier joya de la cinta y mirá cómo te queda en la foto.';
  $('#addBtn').disabled=!p;
  document.querySelectorAll('.item').forEach(i=>i.classList.toggle('on',!!p&&i.dataset.id===p.id));
}
/* ===== Lupa ===== */
const ZOOM={collares:[660,945,300],pulseras:[300,395,240],anillos:[372,335,230]};
const zm={on:false,cx:0,cy:0,cur:null,to:null,raf:0,drag:null};
function stageAspect(){const r=$('#stage').getBoundingClientRect();return r.height/Math.max(1,r.width)}
function zoomVB(){const c=CATS[state.cat],w=zm.w,h=w*stageAspect();
  const cx=Math.min(c.w-w/2,Math.max(w/2,zm.cx)),cy=Math.min(c.h-h/2,Math.max(h/2,zm.cy));
  return [cx-w/2,cy-h/2,w,h]}
function vbAnim(){
  cancelAnimationFrame(zm.raf);
  const svg=$('#stageSvg');
  const step=()=>{
    const a=zm.cur,b=zm.to;let done=true;
    for(let i=0;i<4;i++){a[i]+=(b[i]-a[i])*.22;if(Math.abs(b[i]-a[i])>.3)done=false}
    if(done)for(let i=0;i<4;i++)a[i]=b[i];
    svg.setAttribute('viewBox',a.map(f).join(' '));
    if(!done)zm.raf=requestAnimationFrame(step);
  };
  step();
}
function zoomSet(on){
  const c=CATS[state.cat];if(!c)return;
  zm.on=on;
  if(!zm.cur)zm.cur=c.vb.slice();
  if(on){const z=ZOOM[state.cat];zm.cx=z[0];zm.cy=z[1];zm.w=z[2];zm.to=zoomVB()}
  else zm.to=c.vb.slice();
  $('#stage').classList.toggle('zoomed',on);
  const b=$('#lupa');b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Alejar':'Acercar con la lupa');
  $('#lupaPlus').style.display=on?'none':'';
  document.querySelector('.stage .chip').textContent=on?'Zoom · arrastrá para mover':'Prueba virtual';
  vbAnim();
}
function zoomReset(){
  zm.on=false;zm.cur=null;cancelAnimationFrame(zm.raf);
  const st=$('#stage');if(!st)return;st.classList.remove('zoomed');
  const b=$('#lupa');if(b){b.setAttribute('aria-pressed','false');b.setAttribute('aria-label','Acercar con la lupa');$('#lupaPlus').style.display=''}
  const ch=document.querySelector('.stage .chip');if(ch)ch.textContent='Prueba virtual';
}
$('#lupa').addEventListener('click',()=>zoomSet(!zm.on));
$('#stage').addEventListener('pointerdown',e=>{if(!zm.on||e.target.closest('.lupa'))return;zm.drag={x:e.clientX,y:e.clientY,cx:zm.cx,cy:zm.cy};try{e.currentTarget.setPointerCapture(e.pointerId)}catch(_){}});
$('#stage').addEventListener('pointermove',e=>{if(!zm.drag)return;const r=$('#stage').getBoundingClientRect(),k=zm.w/r.width;
  zm.cx=zm.drag.cx-(e.clientX-zm.drag.x)*k;zm.cy=zm.drag.cy-(e.clientY-zm.drag.y)*k;zm.to=zoomVB();zm.cur=zm.to.slice();$('#stageSvg').setAttribute('viewBox',zm.to.map(f).join(' '))});
['pointerup','pointercancel'].forEach(t=>$('#stage').addEventListener(t,()=>{zm.drag=null}));
addEventListener('resize',()=>{if(zm.on){zm.to=zoomVB();zm.cur=zm.to.slice();$('#stageSvg').setAttribute('viewBox',zm.to.map(f).join(' '))}});
function select(id,el){
  const p=byId[id];state.sel=p;
  $('#ov').innerHTML=tryOn(p)+sparks(state.cat);
  $('#hint').classList.add('off');
  paintInfo();
  if(el){const target=el.offsetLeft+el.offsetWidth/2-vp.clientWidth/2;glide(target)}
}
function glide(to){
  belt.anim={from:belt.x,to,t0:performance.now(),dur:520};
}
function nudge(dir){
  const w=track.children[0].getBoundingClientRect().width+12;
  glide(belt.x+dir*w*2);
}
function statusPaint(){}
let last=performance.now();
function tick(now){
  const dt=Math.min(50,now-last)/16.67;last=now;
  if($('#shop').hidden||!belt.L){requestAnimationFrame(tick);return}
  if(belt.anim){
    const a=belt.anim,u=Math.min(1,(now-a.t0)/a.dur),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
    belt.x=a.from+(a.to-a.from)*e;if(u>=1)belt.anim=null;
  }else{
    if(!belt.drag)belt.x+=belt.speed*dt;
    while(belt.x>=2*belt.L){belt.x-=belt.L;belt.sx0-=belt.L}
    while(belt.x<belt.L){belt.x+=belt.L;belt.sx0+=belt.L}
  }
  track.style.transform=`translate3d(${f(-belt.x)}px,0,0)`;
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

vp.addEventListener('pointerdown',e=>{belt.drag=true;belt.anim=null;belt.sx=e.clientX;belt.sx0=belt.x;belt.moved=false});
addEventListener('pointermove',e=>{if(!belt.drag)return;const dx=e.clientX-belt.sx;if(Math.abs(dx)>5)belt.moved=true;if(belt.moved)belt.x=belt.sx0-dx});
addEventListener('pointerup',()=>{if(!belt.drag)return;belt.drag=false;if(belt.moved){belt.suppress=true;setTimeout(()=>belt.suppress=false,0)}});
addEventListener('pointercancel',()=>{belt.drag=false});
track.addEventListener('click',e=>{if(belt.suppress)return;const it=e.target.closest('.item');if(it)select(it.dataset.id,it)});
$('#prev').onclick=()=>nudge(-1);
$('#next').onclick=()=>nudge(1);
$('#tabs').onclick=e=>{const b=e.target.closest('[data-cat]');if(b&&b.dataset.cat!==state.cat)location.hash=b.dataset.cat};
$('#back').onclick=()=>{location.hash=''};

/* ===== Agregar y animación al canasto ===== */
let toastT;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),1800)}
function addToCart(p,from){
  const target=document.querySelector('.screen:not([hidden]) .basket-btn');
  const commit=()=>{
    state.cart[p.id]=(state.cart[p.id]||0)+1;state.last=p.id;save();paintBasket();renderCart();
    if(target){target.classList.remove('bump');void target.offsetWidth;target.classList.add('bump')}
    toast(`${p.name} agregado al canasto`);
  };
  if(!from||!target||reduce){commit();return}
  const a=from.getBoundingClientRect(),b=target.getBoundingClientRect();
  const fl=document.createElement('div');fl.className='fly';fl.innerHTML=svgArt(p,false);document.body.appendChild(fl);
  const x0=a.left+a.width/2-46,y0=a.top-60,x1=b.left+b.width/2-46,y1=b.top-20;
  const an=fl.animate([
    {transform:`translate(${x0}px,${y0}px) scale(.6)`,opacity:0},
    {transform:`translate(${x0}px,${y0-60}px) scale(1.15)`,opacity:1,offset:.3},
    {transform:`translate(${x1}px,${y1}px) scale(.3) rotate(25deg)`,opacity:.95}
  ],{duration:850,easing:'cubic-bezier(.55,.05,.45,1)'});
  an.onfinish=()=>{fl.remove();commit()};
}
$('#addBtn').onclick=e=>{if(state.sel)addToCart(state.sel,e.currentTarget)};

/* ===== Panel del canasto ===== */
function renderCart(){
  const ids=Object.keys(state.cart);
  $('#lines').innerHTML=ids.length?ids.map(id=>{const p=byId[id],q=state.cart[id];
    return `<div class="line"><div class="th">${svgArt(p,false)}</div><div><b>${esc(p.name)}</b><span class="pr">${money(eff(p))}${Number(p.off)>0?` <s>${money(p.price)}</s>`:''} · ${CATS[p.cat].one}</span></div>
    <div class="qty"><button data-d="-1" data-id="${id}" aria-label="Quitar uno">−</button><span>${q}</span><button data-d="1" data-id="${id}" aria-label="Agregar uno">+</button></div></div>`}).join('')
    :`<div class="empty">Todavía no hay joyas en tu canasto.<br>Elegí un collar, una pulsera o un anillo y sumalo.</div>`;
  $('#total').textContent=money(total());
  $('#payBtn').classList.toggle('dis',!ids.length);
}
$('#lines').onclick=e=>{
  const b=e.target.closest('[data-d]');if(!b)return;
  const id=b.dataset.id;state.cart[id]=(state.cart[id]||0)+Number(b.dataset.d);
  if(state.cart[id]<=0)delete state.cart[id];
  if(!state.cart[state.last])state.last=Object.keys(state.cart).pop()||null;
  save();paintBasket();renderCart();
};
const openCart=()=>{renderCart();$('#cart').hidden=false;$('#closeCart').focus()};
const closeCart=()=>{$('#cart').hidden=true};
document.addEventListener('click',e=>{if(e.target.closest('[data-cart]'))openCart()});
$('#closeCart').onclick=closeCart;$('#keep').onclick=closeCart;$('#veil').onclick=closeCart;
addEventListener('keydown',e=>{if(e.key==='Escape')closeCart()});

/* ===== Rutas (#collares, #pulseras, #anillos) ===== */
function route(){
  const h=location.hash.replace('#','');
  closeCart();
  if(CATS[h]){$('#home').hidden=true;$('#shop').hidden=false;enterShop(h)}
  else{$('#shop').hidden=true;$('#home').hidden=false}
  paintBasket();
}
buildHome();
addEventListener('hashchange',route);
route();

/* ===== Utilidades ===== */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const TYPES={
  collares:[['solitario','Solitario'],['corazon','Corazón'],['gota','Gota'],['barra','Barra'],['trio','Trío'],['halo','Halo']],
  pulseras:[['tennis','Riviera clásica'],['riviera','Riviera degradé'],['cadena','Cadena con corazón'],['brazalete','Brazalete'],['baguette','Baguette'],['perlas','Perlas']],
  anillos:[['solitario','Solitario'],['halo','Halo'],['eternity','Eternity'],['trilogia','Trilogía'],['princesa','Princesa'],['banda','Alianza con piedras']]
};
const CHAINS=[['cable','Eslabones'],['fine','Fina'],['ball','Bolitas']];
const typeLabel=p=>((TYPES[p.cat]||[]).find(t=>t[0]===p.type)||[0,p.type])[1];
const digits=s=>String(s||'').replace(/\D/g,'');
const okUrl=u=>/^https?:\/\/\S+$/i.test(String(u||'').trim());

/* ===== Cerrar ventanas ===== */
function closeModal(m){m.hidden=true}
document.addEventListener('click',e=>{const c=e.target.closest('[data-close]');if(c){const m=c.closest('.modal');if(m)closeModal(m)}});
addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.modal').forEach(m=>{m.hidden=true})});

/* ===== Pagar ===== */
const pay={mode:'pickup',zone:0};
const shipCost=()=>{if(pay.mode!=='zone')return 0;const z=DB.zones[pay.zone];return z?(Number(z.cost)||0):0};
function openPay(){
  if(!count())return;
  closeCart();
  pay.mode=DB.pickup.enabled?'pickup':(DB.zones.length?'zone':'coord');pay.zone=0;
  paintPay();$('#payM').hidden=false;
}
function paySummary(){
  const sub=total(),sc=shipCost(),lbl=pay.mode==='zone'?'Envío':(pay.mode==='pickup'?'Retiro por el local':'Entrega');
  return `<div><span>Subtotal</span><span>${money(sub)}</span></div><div><span>${lbl}</span><span>${pay.mode==='zone'?money(sc):(pay.mode==='coord'?'A coordinar':'Gratis')}</span></div><div class="t"><span>Total</span><span>${money(sub+sc)}</span></div>`;
}
function paintPay(){
  const hasP=DB.pickup.enabled,hasZ=DB.zones.length>0,o=[];
  if(hasP)o.push(`<label class="opt ${pay.mode==='pickup'?'on':''}"><input type="radio" name="dm" value="pickup" ${pay.mode==='pickup'?'checked':''}><span><b>Retiro por el local</b><small>${esc(DB.pickup.address||'Sin costo de envío')}</small></span></label>`);
  if(hasZ)o.push(`<label class="opt ${pay.mode==='zone'?'on':''}"><input type="radio" name="dm" value="zone" ${pay.mode==='zone'?'checked':''}><span><b>Envío a domicilio</b><small>El costo depende de la zona</small></span></label>`);
  if(!hasP&&!hasZ)o.push(`<label class="opt on"><input type="radio" name="dm" value="coord" checked><span><b>Coordinar la entrega</b><small>Lo acordamos por WhatsApp</small></span></label>`);
  $('#payBox').innerHTML=`<div class="mhead"><h3>Finalizar compra</h3><button class="icon-btn" data-close aria-label="Cerrar">✕</button></div>
  <form id="payForm" novalidate>
    <div class="fld"><label for="pn">Nombre completo</label><input id="pn" autocomplete="name" placeholder="Ej: María Pérez"></div>
    <div class="fld"><label for="pc">Celular</label><input id="pc" type="tel" inputmode="tel" autocomplete="tel" placeholder="Ej: 11 2345 6789"></div>
    <div class="opts" id="payOpts">${o.join('')}</div>
    <div id="zoneBox" ${pay.mode==='zone'?'':'hidden'}>
      <div class="fld"><label for="pz">Zona de envío</label><select id="pz">${DB.zones.map((z,i)=>`<option value="${i}" ${i===pay.zone?'selected':''}>${esc(z.name||'Zona')} · ${money(Number(z.cost)||0)}</option>`).join('')}</select></div>
      <div class="fld"><label for="pa">Dirección de entrega</label><input id="pa" autocomplete="street-address" placeholder="Calle, número, piso"></div>
    </div>
    <div class="fld"><label for="pnotes">Aclaraciones (opcional)</label><input id="pnotes"></div>
    <div class="sum" id="paySum">${paySummary()}</div>
    <p class="err" id="perr" role="alert"></p>
    <button class="primary" type="submit"><span>Confirmar pedido</span><span aria-hidden="true">→</span></button>
  </form>`;
  const f=$('#payForm');
  f.addEventListener('change',e=>{
    if(e.target.name==='dm'){pay.mode=e.target.value;$('#zoneBox').hidden=pay.mode!=='zone';f.querySelectorAll('.opt').forEach(l=>l.classList.toggle('on',l.querySelector('input').checked))}
    if(e.target.id==='pz')pay.zone=Number(e.target.value)||0;
    $('#paySum').innerHTML=paySummary();
  });
  f.addEventListener('submit',e=>{e.preventDefault();submitPay()});
}
function orderText(c){
  const ids=Object.keys(state.cart),sc=shipCost();
  const ent=pay.mode==='pickup'?'Retiro por el local':(pay.mode==='zone'?`Envío a ${(DB.zones[pay.zone]||{}).name||''} (${money(sc)})`:'A coordinar');
  return `Hola ${DB.settings.storeName||'Velum'}! Quiero hacer este pedido:\n`+ids.map(id=>`- ${state.cart[id]} x ${byId[id].name} (${money(eff(byId[id])*state.cart[id])})`).join('\n')
   +`\n\nSubtotal: ${money(total())}\nEntrega: ${ent}\nTotal: ${money(total()+sc)}\n\nNombre: ${c.name}\nCelular: ${c.phone}`+(c.addr?`\nDirección: ${c.addr}`:'')+(c.notes?`\nAclaraciones: ${c.notes}`:'');
}
function saveOrder(c){
  if(!sb)return;
  try{
    const ids=Object.keys(state.cart),sc=shipCost();
    sb.from('orders').insert({customer_name:c.name,phone:c.phone,address:c.addr||null,delivery:pay.mode==='pickup'?'retiro':(pay.mode==='zone'?'envio':'coordinar'),zone:pay.mode==='zone'?((DB.zones[pay.zone]||{}).name||null):null,shipping:sc,subtotal:total(),total:total()+sc,notes:c.notes||null,
      items:ids.map(id=>({id,name:byId[id].name,qty:state.cart[id],unit:eff(byId[id]),orig:byId[id].price}))}).then(()=>{},()=>{});
  }catch(e){}
}
function submitPay(){
  const c={name:$('#pn').value.trim(),phone:$('#pc').value.trim(),addr:pay.mode==='zone'?$('#pa').value.trim():'',notes:$('#pnotes').value.trim()};
  const err=m=>{$('#perr').textContent=m};
  if(c.name.split(/\s+/).filter(Boolean).length<2)return err('Escribí tu nombre y apellido.');
  if(digits(c.phone).length<8)return err('Escribí un celular válido, con código de área.');
  if(pay.mode==='zone'&&c.addr.length<5)return err('Escribí la dirección de entrega.');
  saveOrder(c);
  const wa=digits(DB.settings.whatsapp),link=`https://wa.me/${wa}?text=${encodeURIComponent(orderText(c))}`;
  const pi=(DB.settings.payInfo||'').trim(),pl=(DB.settings.payLink||'').trim();
  $('#payBox').innerHTML=`<div class="mhead"><h3>Casi listo</h3><button class="icon-btn" data-close aria-label="Cerrar">✕</button></div>
   <p class="hint" style="font-size:14px;margin-bottom:12px">Tu pedido está armado. Envialo por WhatsApp para que ${esc(DB.settings.storeName||'Velum')} lo confirme.</p>
   <div class="sum">${paySummary()}</div>
   ${pi?`<div class="payinfo"><span class="lbl">Datos para pagar</span><p>${esc(pi).replace(/\n/g,'<br>')}</p></div>`:''}
   <a class="primary" id="sendWA" href="${esc(link)}" target="_blank" rel="noopener"><span>Enviar pedido por WhatsApp</span><span aria-hidden="true">↗</span></a>
   ${okUrl(pl)?`<a class="ghost" href="${esc(pl)}" target="_blank" rel="noopener" style="margin-top:8px">Pagar online</a>`:''}
   <button class="ghost" id="payBack" style="margin-top:8px">Volver y editar</button>`;
  $('#payBack').onclick=()=>paintPay();
  $('#sendWA').addEventListener('click',()=>{setTimeout(()=>{state.cart={};state.last=null;save();paintBasket();renderCart();closeModal($('#payM'));toast('Gracias por tu compra. Vaciamos tu canasto.')},800)});
}
$('#payBtn').onclick=openPay;

/* ===== Admin: acceso ===== */
let isAdmin=false;
if(sb){try{const {data:{session}}=await sb.auth.getSession();if(session)isAdmin=await checkAdmin(session.user.id)}catch(e){}}
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-admin]'))return;
  closeCart();
  if(isAdmin)openAdmin();else{$('#lerr').textContent='';$('#lp').value='';$('#loginM').hidden=false;setTimeout(()=>$('#lu').focus(),50)}
});
$('#loginForm').addEventListener('submit',async e=>{
  e.preventDefault();
  const u=$('#lu').value.trim().toLowerCase(),p=$('#lp').value,err=m=>{$('#lerr').textContent=m};
  if(!sb){err('La tienda todavía no está conectada a Supabase (ver config.js).');return}
  if(!u||!p){err('Escribí tu email y tu contraseña.');return}
  $('#lerr').textContent='Ingresando…';
  try{
    const r=await sb.auth.signInWithPassword({email:u,password:p});
    if(r.error){await new Promise(x=>setTimeout(x,600));err('Email o contraseña incorrectos.');return}
    if(!(await checkAdmin(r.data.user.id))){await sb.auth.signOut();err('Esa cuenta no tiene permiso de administrador.');return}
  }catch(er){err('No pude conectar. Revisá tu internet e intentá de nuevo.');return}
  isAdmin=true;$('#loginM').hidden=true;$('#lp').value='';openAdmin();
});

/* ===== Admin: panel ===== */
const ad={orders:null,tab:'prod',cat:'collares',edit:null,draft:null,dirty:false,confirm:null,closing:false,msg:''};
function openAdmin(){ad.draft=JSON.parse(JSON.stringify(DB));ad.dirty=false;ad.edit=null;ad.confirm=null;ad.closing=false;ad.msg='';$('#admin').hidden=false;paintAdmin()}
const offLine=p=>Number(p.off)>0?`Final: ${money(eff(p))}`:'';
function setDirty(){ad.dirty=true;ad.closing=false;const b=$('#adSave'),m=$('#adMsg');if(b)b.disabled=false;if(m)m.textContent='Hay cambios sin guardar.'}
function optHtml(list,sel){return list.map(t=>`<option value="${esc(t[0])}" ${t[0]===sel?'selected':''}>${esc(t[1])}</option>`).join('')}
function prodList(){
  const d=ad.draft,list=d.products.filter(p=>p.cat===ad.cat);
  const chips=Object.entries(CATS).map(([k,c])=>`<button class="chip2" data-cat2="${k}" aria-current="${k===ad.cat}">${c.label} (${d.products.filter(p=>p.cat===k).length})</button>`).join('');
  const rows=list.map(p=>`<div class="prow"><div class="th"><svg viewBox="0 0 100 100" aria-hidden="true">${art(p,false)}</svg></div><div style="min-width:0">
    <b>${esc(p.name)||'(sin nombre)'}</b><div class="mono sub">${esc(typeLabel(p))}${p.img?' · con foto':''}</div>
    <div class="acts disc">${Number(p.off)>0?`<label class="offl">Descuento <input type="number" min="1" max="90" step="5" inputmode="numeric" data-off="${esc(p.id)}" value="${Math.round(p.off)}" aria-label="Porcentaje de descuento de ${esc(p.name)}"> %</label><button class="ghost sm danger" data-act="offoff" data-id="${esc(p.id)}">Quitar descuento</button>`:`<button class="ghost sm" data-act="offon" data-id="${esc(p.id)}">＋ Agregar descuento</button>`}<span class="mono sub final">${offLine(p)}</span></div>
    <div class="acts"><input type="number" min="0" step="100" inputmode="numeric" data-price="${esc(p.id)}" value="${Number(p.price)||0}" aria-label="Precio de ${esc(p.name)}">
    <button class="ghost sm" data-act="edit" data-id="${esc(p.id)}">Editar</button>
    ${ad.confirm===p.id?`<button class="ghost sm danger" data-act="delyes" data-id="${esc(p.id)}">Sí, eliminar</button><button class="ghost sm" data-act="delno">No</button>`:`<button class="ghost sm danger" data-act="del" data-id="${esc(p.id)}">Eliminar</button>`}</div></div></div>`).join('');
  return `<div class="chips">${chips}<button class="primary sm push" data-act="add" style="flex:none;padding:9px 14px"><span>＋ Agregar producto</span></button></div>${rows||'<p class="hint">No hay productos en esta categoría. Agregá el primero.</p>'}`;
}
function editForm(){
  const p=ad.edit.p,cats=Object.entries(CATS).map(([k,c])=>[k,c.label]);
  return `<h4>${ad.edit.isNew?'Nuevo producto':'Editar producto'}</h4>
  <div class="fld"><label for="ef-cat">Categoría</label><select id="ef-cat" data-f="cat">${optHtml(cats,p.cat)}</select></div>
  <div class="fld"><label for="ef-name">Nombre</label><input id="ef-name" data-f="name" value="${esc(p.name)}" placeholder="Ej: Solitario Luna"></div>
  <div class="fld"><label for="ef-price">Precio ($)</label><input id="ef-price" type="number" min="0" step="100" inputmode="numeric" data-f="price" value="${Number(p.price)||0}"></div>
  <div class="fld"><label for="ef-off">Descuento (% OFF, 0 = sin cartel)</label><input id="ef-off" type="number" min="0" max="90" step="5" inputmode="numeric" data-f="off" value="${Number(p.off)||0}"></div>
  <div class="fld"><label for="ef-desc">Descripción</label><textarea id="ef-desc" rows="3" data-f="desc">${esc(p.desc)}</textarea></div>
  <div class="fld"><span class="lbl">Foto del producto</span><div class="photo"><div class="pv"><svg viewBox="0 0 100 100" aria-hidden="true">${art(p,false)}</svg></div>
    <div class="col"><label class="ghost sm filebtn" id="phLbl"><span>${p.img?'Cambiar foto':'Subir foto'}</span><input type="file" id="phFile" accept="image/*" aria-label="Elegir foto del producto"></label>${p.img?'<button class="ghost sm danger" data-act="phrm">Quitar foto</button>':''}</div></div>
    <p class="hint" id="phStat" role="status" style="color:inherit">La foto se ve en la cinta y en el canasto. Se achica sola y se guarda en la nube de la tienda.</p>
    <div class="photo-url"><label for="phUrl" class="lbl">¿No te deja subirla? Pegá el link de la imagen</label><div style="display:flex;gap:6px"><input id="phUrl" type="url" inputmode="url" placeholder="https://..." style="flex:1;min-width:0"><button type="button" class="ghost sm" data-act="phurl">Usar link</button></div></div></div>
  <div class="fld"><label for="ef-type">Modelo para la prueba virtual</label><select id="ef-type" data-f="type">${optHtml(TYPES[p.cat],p.type)}</select>
    <p class="hint">Define cómo se ve puesto sobre la foto de la modelo.</p></div>
  ${p.cat==='collares'?`<div class="fld"><label for="ef-chain">Cadena</label><select id="ef-chain" data-f="chain">${optHtml(CHAINS,p.chain||'cable')}</select></div>`:''}
  <div style="display:flex;gap:8px"><button class="primary" data-act="pcommit"><span>Guardar producto</span></button><button class="ghost" data-act="pcancel" style="max-width:130px">Cancelar</button></div>
  <p class="err" id="eerr" role="alert"></p>`;
}
function shipForm(){
  const d=ad.draft;
  return `<h4>Retiro</h4>
  <label class="opt"><input type="checkbox" data-k="pickup.enabled" ${d.pickup.enabled?'checked':''}><span><b>Retiro por el local</b><small>Sin costo para el cliente</small></span></label>
  <div class="fld" style="margin-top:10px"><label for="k-addr">Dirección y horarios del local</label><input id="k-addr" data-k="pickup.address" value="${esc(d.pickup.address)}" placeholder="Ej: Calle 123, lunes a sábado de 10 a 19"></div>
  <h4>Lugares de envío y costo</h4>
  ${d.zones.map((z,i)=>`<div class="zrow"><input data-z="name" data-i="${i}" value="${esc(z.name)}" placeholder="Zona o barrio" aria-label="Zona ${i+1}"><input type="number" min="0" step="100" inputmode="numeric" data-z="cost" data-i="${i}" value="${Number(z.cost)||0}" aria-label="Costo de envío ${i+1}"><button class="ghost sm danger" data-act="zdel" data-i="${i}" aria-label="Quitar zona">✕</button></div>`).join('')||'<p class="hint">Todavía no cargaste zonas. Sin zonas, los clientes solo pueden retirar o coordinar por WhatsApp.</p>'}
  <button class="ghost sm" data-act="zadd" style="margin-top:4px">＋ Agregar zona</button>
  <h4>Contacto y pago</h4>
  <div class="fld"><label for="k-wa">WhatsApp que recibe los pedidos</label><input id="k-wa" data-k="settings.whatsapp" inputmode="numeric" value="${esc(d.settings.whatsapp)}" placeholder="Ej: 5491123456789"><p class="hint">Con código de país y sin + ni espacios.</p></div>
  <div class="fld"><label for="k-pi">Datos para pagar (alias, CBU, etc.)</label><textarea id="k-pi" rows="3" data-k="settings.payInfo" placeholder="Ej: Alias: velum.joyas">${esc(d.settings.payInfo)}</textarea></div>
  <div class="fld"><label for="k-pl">Link de pago online (opcional)</label><input id="k-pl" data-k="settings.payLink" value="${esc(d.settings.payLink)}" placeholder="https://mpago.la/..."><p class="hint">Por ejemplo un link de cobro de Mercado Pago. Se muestra como botón “Pagar online”.</p></div>`;
}
function paintAdmin(){
  const prev=$('#adBody'),st=prev?prev.scrollTop:0,d=ad.draft;
  const body=ad.edit?editForm():(ad.tab==='prod'?prodList():(ad.tab==='orders'?ordersView():shipForm()));
  const mb=(JSON.stringify(d).length/1048576);
  const msg=ad.msg||(ad.dirty?'Hay cambios sin guardar.':'Sin cambios.');
  $('#adIn').innerHTML=`<div class="ad-head"><b>Panel Velum</b><div style="display:flex;gap:8px"><button class="ghost sm" data-act="logout">Cerrar sesión</button><button class="icon-btn" data-act="close" aria-label="Cerrar">✕</button></div></div>
  ${ad.edit?'':`<div class="ad-tabs"><button data-tab="prod" aria-current="${ad.tab==='prod'}">Productos</button><button data-tab="ship" aria-current="${ad.tab==='ship'}">Envíos y pago</button><button data-tab="orders" aria-current="${ad.tab==='orders'}">Pedidos</button></div>`}
  <div class="ad-body" id="adBody">${body}</div>
  <div class="ad-foot"><span class="ad-msg" id="adMsg" role="status">${esc(msg)}</span><button class="primary" data-act="save" id="adSave" ${ad.dirty&&!ad.edit?'':'disabled'}><span>Guardar cambios</span><span aria-hidden="true">↗</span></button></div>`;
  const nb=$('#adBody');if(nb)nb.scrollTop=st;
}
async function readPhoto(file){
  const M=640;let src,w,h,cleanup=()=>{};
  try{
    const bm=await createImageBitmap(file,{imageOrientation:'from-image'});src=bm;w=bm.width;h=bm.height;cleanup=()=>{try{bm.close()}catch(_){}};
  }catch(e1){
    const url=URL.createObjectURL(file);
    try{
      const im=await new Promise((ok,no)=>{const x=new Image();x.onload=()=>ok(x);x.onerror=()=>no(new Error('decode'));x.src=url});
      src=im;w=im.naturalWidth||im.width;h=im.naturalHeight||im.height;
    }finally{URL.revokeObjectURL(url)}
  }
  const k=Math.min(1,M/Math.max(w,h)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
  const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(src,0,0,c.width,c.height);cleanup();
  const out=c.toDataURL('image/jpeg',.8);
  if(!out||out.length<100)throw new Error('canvas');
  return out;
}
const setPath=(o,path,v)=>{const k=path.split('.');let t=o;for(let i=0;i<k.length-1;i++)t=t[k[i]];t[k[k.length-1]]=v};

$('#admin').addEventListener('click',async e=>{
  const t=e.target.closest('[data-tab],[data-cat2],[data-act]');if(!t)return;
  const d=ad.draft;
  if(t.dataset.tab){ad.tab=t.dataset.tab;ad.msg='';if(ad.tab==='orders')loadOrders();return paintAdmin()}
  if(t.dataset.cat2){ad.cat=t.dataset.cat2;ad.confirm=null;return paintAdmin()}
  const a=t.dataset.act;
  if(a==='add'){ad.edit={isNew:true,p:{id:'n'+Date.now().toString(36),cat:ad.cat,type:TYPES[ad.cat][0][0],chain:'cable',name:'',price:0,desc:'',img:''}};return paintAdmin()}
  if(a==='edit'){const p=d.products.find(x=>x.id===t.dataset.id);if(p){ad.edit={isNew:false,p:JSON.parse(JSON.stringify(p))};paintAdmin()}return}
  if(a==='offon'||a==='offoff'){const p=d.products.find(x=>x.id===t.dataset.id);if(p){p.off=a==='offon'?20:0;ad.dirty=true;ad.msg='';ad.closing=false}return paintAdmin()}
  if(a==='del'){ad.confirm=t.dataset.id;return paintAdmin()}
  if(a==='delno'){ad.confirm=null;return paintAdmin()}
  if(a==='delyes'){d.products=d.products.filter(x=>x.id!==t.dataset.id);ad.confirm=null;ad.dirty=true;ad.msg='';return paintAdmin()}
  if(a==='pcancel'){ad.edit=null;return paintAdmin()}
  if(a==='phurl'){
    const u=String(($('#phUrl')||{}).value||'').trim();
    if(!/^https?:\/\/\S+$/i.test(u)){phMsg('Pegá un link que empiece con https://',true);return}
    phMsg('Cargando imagen…');
    const ok=await new Promise(r=>{const x=new Image();x.onload=()=>r(true);x.onerror=()=>r(false);x.src=u});
    if(!ok){phMsg('No pude abrir esa imagen desde el link.',true);return}
    ad.edit.p.img=u;ad.edit.p.cut=false;ad.edit.p.ar=0;delete ad.edit.p.try;paintAdmin();phMsg('¡Foto cargada desde el link!');return
  }
  if(a==='phrm'){ad.edit.p.img='';ad.edit.p.cut=false;ad.edit.p.ar=0;delete ad.edit.p.try;return paintAdmin()}
  if(a==='pcommit'){
    const p=ad.edit.p;
    if(!String(p.name).trim()){$('#eerr').textContent='Escribí el nombre del producto.';return}
    p.name=String(p.name).trim();p.price=Math.max(0,Number(p.price)||0);p.off=Math.min(90,Math.max(0,Math.round(Number(p.off)||0)));
    if(ad.edit.isNew)d.products.push(p);else{const i=d.products.findIndex(x=>x.id===p.id);if(i>=0)d.products[i]=p}
    ad.cat=p.cat;ad.edit=null;ad.dirty=true;ad.msg='';return paintAdmin();
  }
  if(a==='zadd'){d.zones.push({name:'',cost:0});ad.dirty=true;ad.msg='';return paintAdmin()}
  if(a==='zdel'){d.zones.splice(Number(t.dataset.i),1);ad.dirty=true;ad.msg='';return paintAdmin()}
  if(a==='close'){
    if(ad.dirty&&!ad.closing){ad.closing=true;ad.msg='Hay cambios sin guardar. Tocá ✕ de nuevo para descartarlos.';return paintAdmin()}
    $('#admin').hidden=true;return;
  }
  if(a==='logout'){isAdmin=false;if(sb)try{await sb.auth.signOut()}catch(er){}$('#admin').hidden=true;return}
  if(a==='odone'){const o=(ad.orders||[]).find(x=>x.id===t.dataset.id);if(o&&sb){const ns=o.status==='entregado'?'nuevo':'entregado';const r=await sb.from('orders').update({status:ns}).eq('id',o.id);if(!r.error){o.status=ns;paintAdmin()}}return}
  if(a==='save')return adSave();
});
$('#admin').addEventListener('input',e=>{
  const t=e.target,d=ad.draft;
  if(t.dataset.off!==undefined){const p=d.products.find(x=>x.id===t.dataset.off);if(p){p.off=Math.min(90,Math.max(0,Math.round(Number(t.value)||0)));setDirty();const r=t.closest('.prow'),e=r&&r.querySelector('.final');if(e)e.textContent=offLine(p)}return}
  if(t.dataset.price!==undefined){const p=d.products.find(x=>x.id===t.dataset.price);if(p){p.price=Math.max(0,Number(t.value)||0);setDirty()}return}
  if(t.dataset.f&&ad.edit){ad.edit.p[t.dataset.f]=t.type==='number'?Number(t.value)||0:t.value;return}
  if(t.dataset.z!==undefined){const z=d.zones[Number(t.dataset.i)];if(z){z[t.dataset.z]=t.dataset.z==='cost'?Math.max(0,Number(t.value)||0):t.value;setDirty()}return}
  if(t.dataset.k){setPath(d,t.dataset.k,t.type==='checkbox'?t.checked:t.value);setDirty()}
});
$('#admin').addEventListener('change',async e=>{
  const t=e.target;
  if(t.dataset.f==='cat'&&ad.edit){ad.edit.p.cat=t.value;ad.edit.p.type=TYPES[t.value][0][0];return paintAdmin()}
  if(t.dataset.k==='pickup.enabled'){setPath(ad.draft,'pickup.enabled',t.checked);setDirty()}
  if(t.id==='phFile'&&t.files&&t.files[0]){const f0=t.files[0];await takePhoto(f0);try{t.value=''}catch(_){}}
});
function phMsg(m,bad){const x=$('#phStat');if(x){x.textContent=m;x.style.color=bad?'#b3121c':'inherit';x.style.fontWeight=bad?'600':''}}
async function takePhoto(file){
  if(!ad.edit)return;
  if(file.type&&!/^image\//.test(file.type)){phMsg('Ese archivo no es una imagen ('+file.type+'). Elegí una foto JPG o PNG.',true);return}
  const lbl=$('#phLbl span');if(lbl)lbl.textContent='Cargando…';
  phMsg('Procesando '+(file.name||'foto')+' ('+Math.round(file.size/1024)+' KB)…');
  try{
    let img=await readPhoto(file);if(!ad.edit)return;if(sb){phMsg('Subiendo la foto…');img=await uploadImage(img);if(!ad.edit)return}
    ad.edit.p.img=img;ad.edit.p.cut=false;ad.edit.p.ar=0;delete ad.edit.p.try;paintAdmin();phMsg('¡Foto cargada! Tocá "Guardar producto" y después "Guardar cambios".');
  }catch(er){
    if(lbl)lbl.textContent=(ad.edit&&ad.edit.p.img)?'Cambiar foto':'Subir foto';
    phMsg((er&&er.message&&sb&&/storage|bucket|row-level|JWT|policy|Unauthorized/i.test(er.message)?'No pude subir la foto: '+er.message:'No pude leer esa foto'+(file.type?' ('+file.type+')':'')+'. Probá con otra en JPG o PNG, o pegá el link de la imagen.'),true);
  }
}
$('#admin').addEventListener('dragover',e=>{if(ad.edit)e.preventDefault()});
$('#admin').addEventListener('drop',e=>{if(!ad.edit)return;const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(f){e.preventDefault();takePhoto(f)}});
addEventListener('paste',e=>{if(!ad.edit||$('#admin').hidden)return;const it=[...(e.clipboardData&&e.clipboardData.items||[])].find(x=>x.type&&x.type.startsWith('image/'));if(it){e.preventDefault();takePhoto(it.getAsFile())}});
async function adSave(){
  const b=$('#adSave'),setMsg=m=>{ad.msg=m;const x=$('#adMsg');if(x)x.textContent=m};
  if(!sb){setMsg('Falta conectar Supabase (ver config.js).');return}
  b.disabled=true;setMsg('Guardando…');
  const d=ad.draft;
  try{
    const rows=d.products.map((p,i)=>({id:p.id,cat:p.cat,type:p.type||null,chain:p.chain||null,name:p.name,price:Math.round(Number(p.price)||0),off:Math.round(Number(p.off)||0),description:p.desc||'',img:p.img||'',try_img:p.try||null,cut:!!p.cut,ar:p.ar||null,bail:p.bail||null,sort:i}));
    let r;
    if(rows.length){r=await sb.from('products').upsert(rows,{onConflict:'id'});if(r.error)throw r.error}
    const ex=await sb.from('products').select('id');if(ex.error)throw ex.error;
    const keep=new Set(rows.map(x=>x.id)),gone=ex.data.map(x=>x.id).filter(id=>!keep.has(id));
    if(gone.length){r=await sb.from('products').delete().in('id',gone);if(r.error)throw r.error}
    r=await sb.from('store_settings').upsert({id:1,settings:d.settings,pickup:d.pickup,zones:d.zones,updated_at:new Date().toISOString()});if(r.error)throw r.error;
    try{localStorage.removeItem('velum-cache')}catch(er){}
    try{sessionStorage.setItem('velum-reopen','1')}catch(er){}
    location.reload();
  }catch(er){
    const m=String((er&&er.message)||'');
    setMsg(/row-level|permission|JWT|expired/i.test(m)?'Tu sesión venció o no tenés permiso. Cerrá sesión y volvé a ingresar.':'No se pudo guardar: '+(m||'error de conexión')+'.');
    b.disabled=false;
  }
}
async function loadOrders(){
  if(!sb){return}
  ad.orders=null;
  const r=await sb.from('orders').select('*').order('created_at',{ascending:false}).limit(100);
  ad.orders=r.error?[]:r.data;ad.ordersErr=r.error?r.error.message:'';
  if(ad.tab==='orders'&&!ad.edit)paintAdmin();
}
function ordersView(){
  if(!sb)return '<p class="hint">Los pedidos se guardan cuando la tienda está conectada a Supabase.</p>';
  if(ad.orders===null)return '<p class="hint">Cargando pedidos…</p>';
  if(ad.ordersErr)return '<p class="err">No pude leer los pedidos: '+esc(ad.ordersErr)+'</p>';
  if(!ad.orders.length)return '<p class="hint">Todavía no hay pedidos. Cuando alguien confirme una compra, aparece acá.</p>';
  const fmt=s=>{try{return new Date(s).toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}catch(e){return ''}};
  return ad.orders.map(o=>`<div class="prow" style="grid-template-columns:minmax(0,1fr)"><div style="min-width:0">
    <b style="white-space:normal">${esc(o.customer_name)} · ${money(o.total)}</b>
    <div class="mono sub">${fmt(o.created_at)} · ${esc(o.phone)} · ${o.delivery==='envio'?'Envío a '+esc(o.zone||''):(o.delivery==='retiro'?'Retiro':'A coordinar')}</div>
    <div class="hint" style="margin-top:4px">${(o.items||[]).map(i=>esc(i.qty+' x '+i.name)).join(' · ')}${o.address?'<br>Dirección: '+esc(o.address):''}${o.notes?'<br>Nota: '+esc(o.notes):''}</div>
    <div class="acts"><button class="ghost sm" data-act="odone" data-id="${esc(o.id)}">${o.status==='entregado'?'✓ Entregado (deshacer)':'Marcar como entregado'}</button></div></div></div>`).join('');
}
try{if(sessionStorage.getItem('velum-reopen')==='1'){sessionStorage.removeItem('velum-reopen');if(isAdmin){openAdmin();ad.msg='Cambios guardados. Ya los ven todos los clientes.';paintAdmin()}}}catch(er){}
var __boot=1;

})();
