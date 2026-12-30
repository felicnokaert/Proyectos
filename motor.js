// ===== Motor: arma grupos, cruces y horarios. No toca la pantalla. =====
const RONDA={2:'Final',4:'Semifinal',8:'Cuartos',16:'Octavos',32:'16avos'};
const cuantosGrupos=n=>n<=5?1:n<=8?2:n<=11?3:n<=23?4:8;
function mezclar(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function ordenLlave(p){let o=[0];while(o.length<p){const l=o.length*2;o=o.flatMap(x=>[x,l-1-x])}return o}
// Devuelve los partidos con sus dependencias. ids: equipos ya mezclados.
function armar(ids,tipo,tercero){
  const ms=[],n=ids.length;let k=0;const add=o=>{o.id='p'+(++k);o.dep=o.dep||[];ms.push(o);return o};
  const grupos={};let refs;
  if(tipo!=='elim'){
    const lg=tipo!=='grupos',G=lg?1:cuantosGrupos(n),L='ABCDEFGH'.slice(0,G).split('');L.forEach(l=>grupos[l]=[]);ids.forEach((t,i)=>grupos[L[i%G]].push(t));
    const deG={};
    for(const l of L){const e=[...grupos[l]];if(e.length%2)e.push(null);const m=e.length;deG[l]=[];
      for(let r=0;r<m-1;r++){for(let i=0;i<m/2;i++){const a=e[i],b=e[m-1-i];if(a&&b)deG[l].push(add({fase:'G',gr:l,lab:lg?'Fecha '+(r+1):'Grupo '+l,r,fa:{t:a},fb:{t:b}}).id)}e.splice(1,0,e.pop())}}
    const q=(l,p)=>({ref:{g:l,p},dep:deG[l]}),todos=Object.values(deG).flat(),t3=s=>({ref:{x:s},dep:todos});
    refs=tipo==='liga'?[]:lg&&n>5?[q('A',1),q('A',4),q('A',2),q('A',3)]:G===1?[q('A',1),q('A',2)]:G===2?[q('A',1),q('B',2),q('B',1),q('A',2)]
      :G===3?[q('A',1),t3(1),q('B',1),q('C',2),q('A',2),q('B',2),q('C',1),t3(2)]
      :G===4?[q('A',1),q('B',2),q('C',1),q('D',2),q('B',1),q('A',2),q('D',1),q('C',2)]
      :[q('A',1),q('B',2),q('C',1),q('D',2),q('E',1),q('F',2),q('G',1),q('H',2),q('B',1),q('A',2),q('D',1),q('C',2),q('F',1),q('E',2),q('H',1),q('G',2)];
    if(tipo==='grupos'&&G===1&&tercero&&n>3)add({fase:'K',lab:'Tercer puesto',ron:3,r:198,fa:{g:'A',p:3},fb:{g:'A',p:4},dep:deG.A});
  }else{let p=2;while(p<n)p*=2;refs=ordenLlave(p).map(i=>i<n?{ref:{t:ids[i]},dep:[]}:null)}
  let nivel=0;
  while(refs.length>1){const c=refs.length,sig=[],jug=[];nivel++;let num=0;
    for(let i=0;i<c;i+=2){const a=refs[i],b=refs[i+1];num++;
      if(!a||!b){sig.push(a||b);continue}
      const ult=c===2,extra=ult?ms.filter(m=>m.ron===3).map(m=>m.id):[];
      const m=add({fase:'K',ron:c,num,r:100+nivel*10,lab:RONDA[c]+(c>2?' '+num:''),fa:a.ref,fb:b.ref,dep:[...new Set([...a.dep,...b.dep,...extra])]});
      if(ult)m.r=199;jug.push(m);sig.push({ref:{w:m.id},dep:[m.id]})}
    if(c===4&&tercero&&jug.length===2)add({fase:'K',lab:'Tercer puesto',ron:3,r:198,fa:{l:jug[0].id},fb:{l:jug[1].id},dep:jug.map(m=>m.id)});
    refs=sig}
  return{ms,grupos}}
// Reparte los partidos en turnos y canchas: nadie juega dos a la vez y se evita jugar seguido.
function horarios(ms,canchas){
  const falta=new Set(ms),sl={},ult={};let s=0;
  const eq=m=>[m.fa.t,m.fb.t].filter(Boolean);
  while(falta.size&&s<999){const usados=new Set;let c=1;
    while(c<=canchas){let mejor=null,mk=1e9;
      for(const m of falta){if(m.dep.some(d=>!(sl[d]<s)))continue;const e=eq(m);if(e.some(t=>usados.has(t)))continue;
        const seg=e.some(t=>ult[t]===s-1)||m.dep.some(d=>sl[d]===s-1&&m.fase==='K');const k=m.r+(seg?1.5:0);if(k<mk){mk=k;mejor=m}}
      if(!mejor)break;falta.delete(mejor);sl[mejor.id]=s;mejor.s=s;mejor.c=c++;eq(mejor).forEach(t=>{usados.add(t);ult[t]=s})}
    s++}
  return s}
const aMin=h=>{const[a,b]=String(h||'0:0').split(':').map(Number);return a*60+b},aHora=m=>{m=((m%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')};
const OPC=[['grupos',true,'Tipo Mundial','Grupos, cruces y tercer puesto'],['grupos',false,'Tipo Mundial, sin tercer puesto','Grupos y cruces'],['elim',true,'Eliminación directa','El que pierde queda afuera; con tercer puesto'],['elim',false,'Eliminación directa, sin tercer puesto','El que pierde queda afuera'],['ligaf',true,'Todos contra todos y finales','Los cuatro primeros juegan semis y final'],['liga',false,'Todos contra todos','Sale campeón el primero de la tabla']];
function opciones(cfg,n){if(n<3)return[];const ini=aMin(cfg.ini);let fin=aMin(cfg.fin);if(fin<=ini)fin+=1440;const ids=Array.from({length:n},(_,i)=>'t'+i),v=new Set;
  return OPC.map(([tipo,ter,txt,des],i)=>{const{ms}=armar(ids,tipo,ter),s=horarios(ms,cfg.can),f=ini+(s-1)*(cfg.dur+cfg.cam)+cfg.dur;return{i,tipo,ter,txt,des,n:ms.length,fin:f,entra:f<=fin,sobra:fin-f}}).filter(o=>{const k=(o.tipo==='ligaf'?'liga2':o.tipo)+o.n;if(o.tipo==='ligaf'&&n<6)return false;if(v.has(k))return false;v.add(k);return true})}
const elegida=(cfg,ops)=>ops.find(o=>o.i===cfg.op)||ops.find(o=>o.entra&&o.i<4)||ops.filter(o=>o.i<4).pop();

// ----- Resultados -----
const otro=l=>l==='a'?'b':'a';
const goles=(m,l)=>(m.ev||[]).filter(e=>e.k==='gol'&&e.l===l||e.k==='ec'&&e.l===otro(l)).length;
const pens=(m,l)=>(m.pen||[]).filter(p=>p.l===l&&p.ok).length;
function gana(m){if(m.st!=='f')return null;const d=goles(m,'a')-goles(m,'b')||pens(m,'a')-pens(m,'b');return d>0?'a':d<0?'b':null}
function lector(T){ // T:{ms,grupos,teams}
  const by=Object.fromEntries(T.ms.map(m=>[m.id,m])),memo={},tm={};
  function tabla(l){if(tm[l])return tm[l];
    const js=T.ms.filter(m=>m.gr===l&&m.st==='f');
    const base=(ids,j)=>Object.fromEntries(ids.map(t=>{const r={t,pj:0,g:0,e:0,p:0,gf:0,gc:0,pt:0,fp:0};for(const m of j){const s=m.fa.t===t?'a':m.fb.t===t?'b':0;if(!s)continue;const x=goles(m,s),y=goles(m,otro(s));r.pj++;r.gf+=x;r.gc+=y;x>y?(r.g++,r.pt+=3):x<y?r.p++:(r.e++,r.pt++);for(const e of m.ev||[])if(e.l===s)r.fp+=e.k==='am'?1:e.k==='ro'?3:0}r.dg=r.gf-r.gc;return[t,r]}));
    const R=base(T.grupos[l]||[],js),k=r=>[r.pt,r.dg,r.gf].join();
    const lst=Object.values(R),h={};for(const r of lst){const ig=lst.filter(o=>k(o)===k(r)).map(o=>o.t);h[r.t]=ig.length>1?base(ig,js.filter(m=>ig.includes(m.fa.t)&&ig.includes(m.fb.t)))[r.t]:{pt:0,dg:0}}
    return tm[l]=lst.sort((a,b)=>b.pt-a.pt||b.dg-a.dg||b.gf-a.gf||h[b.t].pt-h[a.t].pt||h[b.t].dg-h[a.t].dg||a.fp-b.fp||((T.teams[a.t]?.so||0)-(T.teams[b.t]?.so||0)))}
  const listo=l=>T.ms.filter(m=>m.gr===l).every(m=>m.st==='f');
  function terceros(){return Object.keys(T.grupos).map(l=>({l,...tabla(l)[2]})).sort((a,b)=>b.pt/(b.pj||1)-a.pt/(a.pj||1)||b.dg/(b.pj||1)-a.dg/(a.pj||1)||b.gf/(b.pj||1)-a.gf/(a.pj||1)||a.fp-b.fp)}
  function eq(r){if(!r)return null;if(r.t)return r.t;const k=JSON.stringify(r);if(k in memo)return memo[k];let v=null;
    if(r.g)v=listo(r.g)?tabla(r.g)[r.p-1]?.t:null;
    else if(r.x){if(Object.keys(T.grupos).every(listo)){const q=terceros().slice(0,2).map(o=>o.l).sort().join('');const p={AB:['B','A'],AC:['C','A'],BC:['C','B']}[q];v=p?tabla(p[r.x-1])[2]?.t:null}}
    else{const m=by[r.w||r.l],g=m&&gana(m);v=g?eq(m['f'+(r.w?g:otro(g))]):null}
    return memo[k]=v||null}
  const txt=r=>r.g?r.p+'.º grupo '+r.g:r.x?'Mejor tercero':r.w?'Gana '+by[r.w]?.lab.toLowerCase():r.l?'Pierde '+by[r.l]?.lab.toLowerCase():'A definir';
  return{by,tabla,eq,txt,terceros}}
