'use strict';
addEventListener('error',e=>{if(!document.querySelector('.card')&&!document.querySelector('#lock')){document.documentElement.classList.remove('boot');const w=document.querySelector('#where');w.closest('button').hidden=false;w.textContent='Appka sa nespustila';document.querySelector('#ref').textContent=String(e.message||'').slice(0,90)}});
if(!window.BIBLE){document.documentElement.classList.remove('boot');document.querySelector('#where').textContent='Text sa nenačítal';document.querySelector('#ref').textContent='Skontroluj pripojenie a otvor appku znova';throw Error('data.js')}
const B=window.BIBLE,$=s=>document.querySelector(s),feed=$('#feed'),space=$('#space'),page=$('#page');
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const nf=n=>n.toLocaleString('sk-SK');

/* ---------- text -> verses, books, cards ----------
   Cards are cut independently of font size and screen, so scroll counts stay comparable. */
const VERSES=[],BOOKS=[],CARDS=[],MAX=270;
function split(t){ // very long verses become several cards
  if(t.length<=400)return[t];
  const bits=t.match(/[^\n.!?;]+[\n.!?;“"]*\s*|\s+/g)||[t],out=[''];
  for(const b of bits){if(out.at(-1)&&out.at(-1).length+b.length>MAX)out.push('');out[out.length-1]+=b}
  return out.map(x=>x.trim()).filter(Boolean)}
B.forEach((b,bi)=>{
  const bk={v0:VERSES.length,c0:CARDS.length,name:b[0],ab:b[1],t:b[2],art:b[4],ch:[]};
  b[3].forEach((c,ci)=>{
    let cur=null;bk.ch.push({v0:VERSES.length,c0:CARDS.length});
    c.forEach(v=>{const g=VERSES.length;VERSES.push({b:bi,c:ci,n:v[0],t:v[1],len:v[1].length});
      const ps=split(v[1]);
      ps.forEach((t,pi)=>{const h=pi?'':v[2]||'';
        if(!cur||ps.length>1||cur.solo||cur.len+t.length>MAX||(h&&cur.len>110)){cur={b:bi,c:ci,i:[],len:0,solo:ps.length>1};CARDS.push(cur)}
        cur.i.push({g,t,h,n:pi?'':v[0],end:pi===ps.length-1});cur.len+=t.length})});
    Object.assign(bk.ch.at(-1),{v1:VERSES.length,c1:CARDS.length})});
  bk.v1=VERSES.length;bk.c1=CARDS.length;BOOKS.push(bk)});
// part 2 = books outside the Bible (Enoch); they never count into the progress of the Bible
const inB=b=>b.t<2,NVB=VERSES.filter(v=>inB(BOOKS[v.b])).length;
const NV=VERSES.length,NT=BOOKS.findIndex(b=>b.t===1);
BOOKS.forEach(b=>{b.len=0;for(let i=b.v0;i<b.v1;i++)b.len+=VERSES[i].len;b.read=0});
const TOTAL=BOOKS.filter(inB).reduce((s,b)=>s+b.len,0);
const cardOf=g=>{let a=0,z=CARDS.length-1;while(a<z){const m=a+z>>1;CARDS[m].i.at(-1).g>=g?z=m:a=m+1}return a};
const refOf=k=>{const a=VERSES[k.i[0].g].n,z=VERSES[k.i.at(-1).g].n;return`${BOOKS[k.b].name} ${k.c+1},${a}${z!==a?'–'+z:''}`};

/* ---------- reading plans ---------- */
const chaps=f=>BOOKS.flatMap((b,bi)=>f(b,bi)?b.ch.map((c,ci)=>({b:bi,c:ci,len:VERSES.slice(c.v0,c.v1).reduce((s,v)=>s+v.len,0)})):[]);
const PSALMS=BOOKS.findIndex(b=>b.ab==='Ž'),PROV=PSALMS+1;
const PLANS={
  rok:{name:'Celá Biblia za rok',days:365,about:'Každý deň kúsok Starého zákona, k tomu žalm alebo Nový zákon.',tracks:()=>[chaps((b,i)=>!b.t&&i!==PSALMS),chaps((b,i)=>i===PSALMS),chaps(b=>b.t===1)]},
  evanjelia:{name:'Evanjeliá za 30 dní',days:30,about:'Matúš, Marek, Lukáš a Ján. Najlepší začiatok.',tracks:()=>[chaps((b,i)=>i>=NT&&i<NT+4)]},
  nz:{name:'Nový zákon za 90 dní',days:90,about:'Od Matúša po Zjavenie.',tracks:()=>[chaps(b=>b.t===1)]},
  zalmy:{name:'Žalmy za 60 dní',days:60,about:'Dva až tri žalmy denne.',tracks:()=>[chaps((b,i)=>i===PSALMS)]},
  prislovia:{name:'Príslovia na mesiac',days:31,about:'Každý deň jedna kapitola.',tracks:()=>[chaps((b,i)=>i===PROV)]}};
// days of a plan, split by length of text; a day never stays empty in a track that has enough chapters
function schedule(id){const p=PLANS[id];if(p.list)return p.list;const D=Array.from({length:p.days},()=>[]);
  for(const T of p.tracks()){const all=T.reduce((s,c)=>s+c.len,0);let sum=0,d=0;
    if(T.length>=p.days)T.forEach((c,i)=>{const left=T.length-i;if(D[d].includes(T[i-1])&&d<p.days-1&&(left<=p.days-1-d||sum+c.len/2>all*(d+1)/p.days))d++;D[d].push(c);sum+=c.len});
    else for(const c of T){D[Math.min(p.days-1,Math.floor((sum+c.len/2)/all*p.days))].push(c);sum+=c.len}}
  return p.list=D}
const listOf=L=>{const o=[];for(const x of L){const l=o.at(-1);if(l&&l.b===x.b&&l.z===x.c-1)l.z=x.c;else o.push({b:x.b,a:x.c,z:x.c})}return o.map(x=>`${BOOKS[x.b].name} ${x.a+1}${x.z>x.a?'–'+(x.z+1):''}`).join(', ')};

/* ---------- state ---------- */
const KEY='biblia-v1';
const S={v:0,last:[0,-1],read:'',scrolls:0,sec:0,days:{},mk:{},fs:22,theme:'dark',bg:'all',goal:10,plan:'',plans:{},notes:{},doneOn:'',auto:'scroll',pace:15,bm:null,back:null,rd:-1,fm:'',hap:1,ssort:'new',shelf2:2,ts:0,ver:2};
// text fixes removed a few bogus verses, so positions saved by version 1 are shifted
const GONE=window.GONE||[],shift=g=>g-GONE.filter(x=>x<g).length;
const isMarked=g=>S.mk[g]>0,marks=()=>Object.keys(S.mk).filter(isMarked).map(Number).sort((a,b)=>S.mk[b]-S.mk[a]);
const R=new Uint8Array(NV);let nRead=0,nBib=0;
const setRead=g=>{if(R[g])return 0;R[g]=1;nRead++;if(inB(BOOKS[VERSES[g].b]))nBib++;BOOKS[VERSES[g].b].read+=VERSES[g].len;return VERSES[g].len};
const enc=()=>{const o=[];for(let i=0;i<NV;i++)if(R[i]){let j=i;while(R[j+1])j++;o.push(i+'-'+j);i=j}return o.join(',')};
const dec=(s,f)=>String(s||'').split(',').forEach(x=>{const[a,b]=x.split('-').map(n=>f(+n));if(x&&a>=0&&b<NV)for(let i=a;i<=b;i++)setRead(i)});
// two devices: what was read is united, counters keep the higher value, position follows the newer device
const tagsOf=k=>[...new Set((Array.isArray(k)?k:[]).map(x=>String(x).replace(/\s+/g,' ').trim().slice(0,30)).filter(Boolean))].slice(0,12);
function merge(o){
  if(!o||typeof o!=='object')return;
  const f=o.ver>=2?g=>g:shift;dec(o.read,f);
  const mk=o.mk||Object.fromEntries((Array.isArray(o.marks)?o.marks:[]).map((g,i)=>[f(g),Math.max(1,(+o.ts||0)-1000)+i]));
  for(const[g,t]of Object.entries(mk))if(+g>=0&&+g<NV&&Number.isFinite(t)&&Math.abs(t)>Math.abs(S.mk[g]||0))S.mk[g]=t; // negative time = removed
  S.scrolls=Math.max(S.scrolls,+o.scrolls||0);S.sec=Math.max(S.sec,+o.sec||0);
  for(const[d,x]of Object.entries(o.days||{})){const y=S.days[d]||{c:0,s:0,n:0};S.days[d]={v:Math.max(y.v||0,+x.v||0),c:Math.max(y.c,+x.c||0),s:Math.max(y.s,+x.s||0),n:Math.max(y.n,+x.n||0)}}
  for(const[id,p]of Object.entries(o.plans||{})){const y=S.plans[id];if(PLANS[id]&&(!y||p.day>y.day||(p.day===y.day&&(+o.ts||0)>S.ts)))S.plans[id]={day:+p.day||0,on:String(p.on||''),at:+p.at||0}}
  for(const[g,x]of Object.entries(o.notes||{}))if(+g>=0&&+g<NV&&(+x.t||0)>(S.notes[g]?.t||0))S.notes[g]={c:+x.c||0,n:String(x.n||'').slice(0,2000),k:tagsOf(x.k),t:+x.t}; // empty note = removed
  if(o.bm&&Number.isInteger(o.bm.g)&&o.bm.g<NV&&(+o.bm.t||0)>(S.bm?.t||0))S.bm={g:o.bm.g,q:+o.bm.q||0,t:+o.bm.t,p:PLANS[o.bm.p]?o.bm.p:''}; // g -1 = removed
  if(o.doneOn>S.doneOn)S.doneOn=String(o.doneOn);
  if((+o.ts||0)>S.ts){if('plan'in o)S.plan=PLANS[o.plan]?o.plan:'';const ok={fs:x=>x>=16&&x<=30,goal:x=>x>=1&&x<=240,theme:x=>['dark','light','auto'].includes(x),bg:x=>['all','open','off'].includes(x),auto:x=>['scroll','voice'].includes(x),pace:x=>x>=5&&x<=40,hint:x=>x===1,hap:x=>x===0||x===1,ssort:x=>['new','book'].includes(x),shelf2:x=>[0,1,2].includes(x),share:x=>!!x&&typeof x==='object'};for(const k in ok)if(ok[k](o[k]))S[k]=o[k];
    const v=f(+o.v);if(v>=0&&v<NV)S.v=v;if(Array.isArray(o.last))S.last=o.last.map(g=>g>=0&&g<NV?f(g):-1);const rd=f(+(o.rd??-1));S.rd=rd>=0&&rd<NV?rd:-1;S.fm=String(o.fm||'');const w=o.back;S.back=w&&w.g>=0&&w.g<NV?{g:+w.g,q:+w.q||0,p:PLANS[w.p]?w.p:'',a:!!w.a,n:+w.n||0}:null;S.ts=Math.min(+o.ts,Date.now()+864e5);return true}}
try{merge(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
// rd = where he really reads (last page that was read there, not just looked at); older saves do not have it, so take the end of the longest read stretch
function guess(){if(S.rd>=0||!nRead)return;let best=0;for(let i=0;i<NV;i++)if(R[i]){let j=i;while(R[j+1])j++;if(j-i+1>best){best=j-i+1;S.rd=j}i=j}}
guess();
let ref=null,timer=0,dirty=false,busy=false,cloud='len v tomto zariadení',pulled=0;
const pack=()=>JSON.stringify({...S,sec:Math.round(S.sec),read:enc()});
function local(){try{localStorage.setItem(KEY,pack())}catch(e){}}
function save(now){S.ts=Date.now();dirty=true;if(now){local();push()}else if(!timer)timer=setTimeout(()=>{timer=0;local();push()},5000)}
async function push(){if(!ref||!dirty||busy)return;busy=true;dirty=false;try{await ref.set({json:pack()});cloud='uložený v tvojom účte'}catch(e){dirty=true;cloud='zápis do účtu zlyhal, skúsim znova'}busy=false;if(dirty&&!timer)timer=setTimeout(()=>{timer=0;push()},15000)}
async function pull(){const s=await ref.get();if(!s.exists)return !(s.metadata&&s.metadata.fromCache);
  const old=S.v,newer=merge(JSON.parse(s.data().json));guess();pulled=Date.now();look();if(newer&&mode!=='set'&&(mode==='plan'?S.plans[S.plan]?.day!==planDay:S.v!==old))resume();else header();return true}
(async()=>{try{if(!window.claude)return;const[db,u]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!u)return;
  ref=db.doc('data/users/'+await u.id()+'/state/progress');if(!await pull()){ref=null;return}cloud='uložený v tvojom účte';if(S.ts)push()}catch(e){ref=null}})();

/* ---------- feed ----------
   The page turns cards itself and uses no native scrolling. Safari keeps the index of the snapped card, so adding
   and removing cards during native snap scrolling made it run on by itself. Here one swipe moves exactly one card. */
// The deck is what you swipe through: numbers are cards of text, objects are extra cards (book introduction, end of the daily portion).
// pos is the place in the deck, cur the text card it belongs to.
let DECK=[],pos=-1,mode='free',planDay=0,ahead=false,doneDue=false,spec='';
const FREE=BOOKS.flatMap((b,bi)=>[{k:'intro',b:bi},...Array.from({length:b.c1-b.c0},(_,i)=>b.c0+i)]),freePos=i=>i+CARDS[i].b+1;
const isText=p=>typeof DECK[p]==='number';
const textAt=p=>{const x=DECK[p];if(typeof x==='number')return x;if(x?.k==='intro')return BOOKS[x.b].c0;for(let i=p-1;i>=0;i--)if(isText(i))return DECK[i];return cardOf(S.v)};
let H=0,origin=0,cur=-1,settled=-1,since=Date.now(),credited=false,touched=Date.now();const live=new Map();
const NB=/(^|[\s„(])([aikosuvz]) /gi,nb=s=>s.replace(NB,'$1$2\u00a0').replace(NB,'$1$2\u00a0'); // no single-letter words at line ends
const PEN='<svg class="pen" viewBox="0 0 24 24"><path d="M4 20l1-4L16 5l3 3L8 19z"/></svg>';
function verse(x,hideNo){const no=x.n&&!hideNo?`<sup>${esc(x.n)}</sup>`:'',L=x.t.split('\n'),o=S.notes[x.g],w=t=>o?.c?`<mark class="h${o.c}">${t}</mark>`:t,pen=(o?.n||o?.k?.length)&&x.end?PEN:'';
  if(L.length>1&&L.every(l=>l.length<75))return`<p data-g="${x.g}">${L.map((l,i)=>`<span class="l">${i?'':no}${w(nb(esc(l)))}${i===L.length-1?pen:''}</span>`).join('')}</p>`;
  return`<p data-g="${x.g}">${no}${w(nb(esc(x.t)).replace(/\n/g,'<br>'))}${pen}</p>`}
function make(p){const x=DECK[p],i=textAt(p),k=CARDS[i],bk=BOOKS[k.b],el=document.createElement('article'),open=!isText(p)||i===bk.ch[k.c].c0;el.className='card'+(isText(p)?'':' '+x.k);
  let h='';if(!isText(p))h=x.k==='intro'?introHtml(x.b):x.k==='end'?endHtml():doneHtml();
  else{if(open)h+=`<div class="no">${k.c+1}</div>`;k.i.forEach((x,j)=>{if(x.h)h+=`<h3>${esc(x.h)}</h3>`;h+=verse(x,open&&!j)})}
  el.innerHTML=`<div class="txt">${h}</div>`;
  if(mode==='set'&&SET.kind==='topic')el.querySelectorAll('p[data-g]').forEach(p=>p.classList.toggle('dim',!SET.on.has(+p.dataset.g)));
  if(open&&S.bg!=='off'){el.classList.add('open');const c=document.createElement('canvas');c.className='art';c.setAttribute('aria-hidden','true');el.prepend(c);el._t=0;el._paint=paint(c,k.b,k.c,feed.clientWidth,H,Math.min(2,devicePixelRatio||1));fresh.push(el);if(fresh.length===1)setTimeout(develop,30)}
  return el}
const mins=len=>{const m=Math.max(1,Math.round(len/15/60));return m<60?m+' min':(Math.round(m/30)/2).toLocaleString('sk-SK')+' h'};
function introHtml(b){const[a,w,t]=window.INTRO?.[b]||['','',''],k=BOOKS[b];
  return`<h2>${esc(k.name)}</h2><p>${nb(esc(t))}</p><dl><dt>Autor</dt><dd>${nb(esc(a))}</dd><dt>Vznik</dt><dd>${esc(w)}</dd><dt>Dĺžka</dt><dd>${k.ch.length} ${word(k.ch.length,'kapitola','kapitoly','kapitol')}, asi ${mins(k.len)}</dd></dl>`}
const unread=()=>DECK.filter(x=>typeof x==='number'&&CARDS[x].i.some(v=>v.end&&!R[v.g]));
function endHtml(){const st=SET.kind==='story',L=st?groupOf(SET.g):[],n=L[L.indexOf(SET.i)+1],more=st&&n!==undefined;
  return`<h2>${esc(SET.name)}</h2><p>${!st?'To sú všetky verše k tejto téme. Ktorý ťa oslovil, tomu daj srdiečko.':SET.g==='ps'?'Toto boli hlavné chvíle, ktoré o tejto postave Biblia rozpráva.':SET.g==='kp'?'Sem sa oplatí vracať.':'Príbeh máš za sebou.'}</p>${more?`<button class="act" data-do="next">Ďalej: ${esc(window.STORIES[n][0])}</button>`:''}<button class="act ${more?'alt':''}" data-do="objav">Späť na Objav</button>`}
function doneHtml(){const d=S.days[iso()]||{s:0,v:0},n=streak(),sum=`<dl><dt>Dnes</dt><dd>${dur(d.s)} čítania, ${nf(d.v||0)} ${word(d.v||0,'nový verš','nové verše','nových veršov')}</dd><dt>V rade</dt><dd>${n} ${word(n,'deň','dni','dní')}</dd>`;
  if(mode!=='plan')return`<h2>Na dnes hotovo</h2><p>Splnil si svojich ${S.goal} minút. Môžeš telefón pokojne odložiť.</p>${sum}</dl><button class="act" data-do="more">Čítať ďalej</button>`;
  const P=PLANS[S.plan],st=S.plans[S.plan],left=unread().length;
  if(st.day>=P.days)return`<h2>Plán je dokončený</h2><p>${esc(P.name)}: prečítal si všetkých ${P.days} dní.</p>${sum}</dl><button class="act" data-do="plans">Vybrať ďalší plán</button>`;
  if(st.day===planDay&&st.on!==iso()||st.day===planDay&&DECK.length>1)return`<h2>Ešte niečo chýba</h2><p>Z dnešnej porcie ${word(left,'ostala','ostali','ostalo')} ${left} ${word(left,'strana','strany','strán')}, cez ktoré si len preletel.</p><button class="act" data-do="back">Vrátiť sa k nim</button>`;
  return`<h2>Na dnes hotovo</h2><p>Deň ${st.day} z ${P.days} máš za sebou.</p>${sum}<dt>Nabudúce</dt><dd>${esc(listOf(schedule(S.plan)[st.day]))}</dd></dl><button class="act" data-do="ahead">Pokračovať ďalším dňom</button>`}
// pictures are drawn after the text is on screen, one per frame, so neither start nor swiping waits for them
const fresh=[];function develop(){const el=fresh.shift();if(el?.isConnected){el._paint(el._t);el.classList.add('seen')}if(fresh.length)requestAnimationFrame(develop)}
// picture of a chapter; the seed is fixed, so a chapter always has the same one
function paint(c,b,ch,w,h,z){c.width=Math.round(w*z);c.height=Math.round(h*z);const x=c.getContext('2d');if(!x)return()=>{};const d=ART.scene(parseInt(BOOKS[b].art[ch],16),b*1009+ch*31+7,w,h);x.scale(z,z);return t=>{try{d(x,t)}catch(e){slow=99}}}
const drop=el=>{const c=el.querySelector('canvas');if(c)c.width=c.height=0;el.remove()}; // iOS frees canvas memory only this way
// faint copy of the picture behind the other cards of the chapter; a plain card background moves with the card and is cheap to scroll
const SKY=new Map();
function skyOf(b,c){const key=`${b}/${c}/${H}/${ART.light}`;if(SKY.has(key))return SKY.get(key);
  const w=feed.clientWidth,e=document.createElement('canvas');paint(e,b,c,w,H,1)(0);const x=e.getContext('2d');
  if(ART.light){x.globalCompositeOperation='difference';x.fillStyle='#fff';x.fillRect(0,0,w,H);x.globalCompositeOperation='source-over'}
  x.globalAlpha=.7;x.fillStyle=ART.light?'#fff':'#000';x.fillRect(0,0,w,H);const url=`url(${e.toDataURL('image/jpeg',.85)})`;e.width=e.height=0;
  SKY.set(key,url);if(SKY.size>6)SKY.delete(SKY.keys().next().value);return url}
let skyT=0;
function backdrop(){clearTimeout(skyT);if(S.bg!=='all')return;skyT=setTimeout(function next(){if(finger)return;
  for(const[p,el]of live)if(isText(p)&&!el._paint&&!el._sky){el._sky=1;const k=CARDS[DECK[p]];try{el.style.backgroundImage=skyOf(k.b,k.c)}catch(e){}skyT=setTimeout(next,16);return}},200)}
let finger=false;const still=matchMedia('(prefers-reduced-motion:reduce)');let raf=0,lastF=0,slow=0;
function kick(){if(!raf){lastF=0;raf=requestAnimationFrame(frame)}}
function frame(ts){raf=0;const el=live.get(pos);if(!el?.classList.contains('seen')||finger||pos!==settled||tab!=='home'||document.hidden||!$('#sheet').hidden||still.matches||slow>12||el._t>90)return;
  if(ts-lastF>=31){el._t+=lastF?Math.min(.05,(ts-lastF)/1000):.03;lastF=ts;const s=performance.now();el._paint(el._t);if(performance.now()-s>18)slow++}raf=requestAnimationFrame(frame)}
function place(el,i){el.style.top=(i-origin)*H+'px';el.style.height=H+'px'}
function fit(el,p){const g=el.querySelector('.txt'),n=isText(p)?CARDS[DECK[p]].len:200;let hi=S.fs+(n<110?6:n<170?3:0),lo=13;
  const ok=f=>{g.style.setProperty('--cfs',f+'px');return g.scrollHeight<=g.clientHeight+1};if(ok(hi))return;
  while(lo<hi){const m=(lo+hi+1)>>1;ok(m)?lo=m:hi=m-1}ok(lo)}
const last=()=>DECK.length-1,clamp=p=>Math.max(0,Math.min(last(),p));
function render(){for(const[i,el]of live)if(i<pos-3||i>pos+4){drop(el);live.delete(i)}
  for(let i=clamp(pos-2);i<=clamp(pos+3);i++)if(!live.has(i)){const el=make(i);place(el,i);space.append(el);live.set(i,el);fit(el,i)}}
const shiftTo=(p,ms)=>{space.style.transition=ms?`transform ${ms}ms cubic-bezier(.22,.8,.26,1)`:'none';space.style.transform=`translate3d(0,${-(p-origin)*H}px,0)`};
const shown=()=>{const t=getComputedStyle(space).transform;return origin-(t==='none'?0:new DOMMatrix(t).m42)/H}; // where the cards are right now, also mid-turn
function goPos(p){H=feed.clientHeight;if(!H)return;p=clamp(p);clearTimeout(rest);drag=null;finger=false;origin=p;$('#home').classList.toggle('jumped',away()); // room for the way back above the text
  
  live.forEach(drop);live.clear();pos=settled=p;shiftTo(p,0);enter();render();backdrop();kick()}
const redraw=()=>pos<0?0:goPos(pos);
// free reading from a given text card; an unread book opens with its introduction
function go(i){mode='free';ahead=false;DECK=FREE;const b=BOOKS[CARDS[i].b];goPos(freePos(i)-(i===b.c0&&!b.read?1:0))}
function goPlan(){const id=S.plan,P=PLANS[id];if(!P)return open('plans');const st=S.plans[id]=S.plans[id]||{day:0,on:'',at:0};mode='plan';planDay=st.day;
  if(st.day>=P.days||(st.on===iso()&&!ahead)){DECK=[{k:'done'}];return goPos(0)}
  DECK=[];for(const x of schedule(id)[st.day]){const c=BOOKS[x.b].ch[x.c];if(!x.c)DECK.push({k:'intro',b:x.b});for(let i=c.c0;i<c.c1;i++)DECK.push(i)}
  const at=DECK.indexOf(cardOf(st.at));DECK.push({k:'done'});goPos(at>0?at:0)}
// a topic or a story: its own short deck; it does not move the reading place, the plan or the ribbon
let SET=null;
const refG=t=>{const[,a,c,n]=t.trim().match(/^(\S+) (\d+),(\d+)$/),b=BOOKS.find(x=>x.ab===a).ch[c-1];let g=b.v0;while(g<b.v1-1&&parseInt(VERSES[g+1].n)<=+n)g++;return g};
const span=(a,z)=>{const L=[];let i=cardOf(a);for(;i<CARDS.length&&CARDS[i].i[0].g<=z;i++)L.push(i);return L};
// "Gn 6,9-Gn 8,22;Gn 11,1-9" -> first and last verse of each part
const parts=t=>t.split(';').map(x=>{const[a,z]=x.split('-'),g=refG(a);return[g,z?refG(/ /.test(z)?z:a.replace(/\d+$/,z)):g]}),once=(m,i,f)=>m.has(i)?m.get(i):(m.set(i,f()),m.get(i)),TM=new Map(),SM=new Map();
const topicOf=i=>once(TM,i,()=>{const[name,pic,t]=window.TOPICS[i];return{kind:'topic',i,name,pic,V:parts(t)}});
const storyOf=i=>once(SM,i,()=>{const[name,t,g]=window.STORIES[i],V=parts(t);let len=0;for(const[a,z]of V)for(let k=a;k<=z;k++)len+=VERSES[k].len;return{kind:'story',i,name,g,V,len}});
const storyDone=x=>x.V.every(([a,z])=>{for(let k=a;k<=z;k++)if(!R[k])return false;return true}),groupOf=g=>window.STORIES.map((_,i)=>i).filter(i=>window.STORIES[i][2]===g);
const cardsOf=x=>[...new Set(x.V.flatMap(([a,z])=>span(a,z)))];
function goSet(x,p=0){hush();leave();run=0;SET=x;SET.on=new Set(x.V.flatMap(([a,z])=>Array.from({length:z-a+1},(_,k)=>a+k)));mode='set';ahead=false;DECK=[...cardsOf(x),{k:'end'}];open('home');goPos(p);save()}
const away=()=>!!S.back&&S.back.n<BACKN;
const freeSpot=()=>{const i=cardOf(S.v),m=bmCard();if(i===m)return i;return S.rd>=0&&!away()&&!near(i)&&CARDS[i].i.every(x=>!x.end||R[x.g])?(m>=0?m:cardOf(S.rd)):i};
// free reading left today opens again where it was left; a new day starts with the plan
function resume(){const st=S.plans[S.plan];if(S.plan&&S.fm!==iso()&&!(st&&(st.on===iso()||st.day>=PLANS[S.plan].days)))goPlan();else go(freeSpot())}
function enter(){const x=DECK[pos];spec=isText(pos)?'':x.k;cur=textAt(pos);const g=CARDS[cur].i[0].g;
  if(mode!=='set')S.fm=mode==='free'?iso():'';if(mode==='free'){S.v=g;if(!away())S.last[BOOKS[CARDS[cur].b].t]=g}else if(!spec&&mode==='plan')S.plans[S.plan].at=g;
  if(spec==='done'){hush();if(mode==='plan'&&DECK.length>1){const st=S.plans[S.plan],n=DECK.length-1;if(st.day===planDay&&unread().length<=n*.1){st.day++;st.on=iso();st.at=0;ahead=false;save()}}
    const el=live.get(pos);if(el){el.querySelector('.txt').innerHTML=doneHtml();fit(el,pos)}}
  since=touched=Date.now();credited=false;header()}
// the daily goal in free reading: its end card comes right after the card you are on
function putDone(){doneDue=false;if(mode!=='free'||spec)return;S.doneOn=iso();DECK=DECK.slice();DECK.splice(pos+1,0,{k:'done'});for(const[i,el]of live)if(i>pos){drop(el);live.delete(i)}render();backdrop();save()}
let rest=0,drag=null,hold=0;const pad=$('#home'); // swipes work over the buttons too
// the only place that changes the current card
function turn(to,ms=300){to=clamp(to);if(to!==pos){credit();pos=to;S.scrolls++;day().n++;save();for(const i of[to-1,to,to+1])if(i>=0&&i<=last()&&!live.has(i)){render();break}enter()}
  shiftTo(pos,still.matches?0:ms);clearTimeout(rest);rest=setTimeout(settle,(still.matches?0:ms)+40)}
function settle(){if(finger)return;const moved=settled!==pos;settled=pos;
  if(Math.abs(pos-origin)>40){origin=pos;for(const[i,el]of live)place(el,i);shiftTo(pos,0)}
  if(doneDue)putDone();render();if(speaking&&(moved||(!autoT&&!utter)))play();backdrop();kick()}
pad.addEventListener('touchstart',e=>{if(e.touches.length>1){release();return}const t=e.touches[0],p=shown(),x=e.target.closest?.('.txt');clearTimeout(rest);finger=true;if(autoT){clearTimeout(autoT);autoT=0;ringOf(0)}shiftTo(p,0);
  drag={p,y:t.clientY,x:t.clientX,mode:'',log:[[e.timeStamp,t.clientY]],in:x&&x.scrollHeight>x.clientHeight+1?x:null,top:x?x.scrollTop:0};
  const v=e.target.closest?.('p[data-g]');clearTimeout(hold);if(v)hold=setTimeout(()=>{if(drag&&!drag.mode){drag.mode='none';buzz(12);noteSheet(+v.dataset.g,true)}},480)},{passive:true});
pad.addEventListener('touchmove',e=>{e.preventDefault();if(!drag)return;const t=e.touches[0],dy=drag.y-t.clientY,dx=drag.x-t.clientX;
  if(!drag.mode){if(Math.hypot(dx,dy)<8)return;clearTimeout(hold);const n=drag.in;drag.mode=Math.abs(dx)>Math.abs(dy)*1.2?'none':n&&(dy>0?n.scrollTop+n.clientHeight<n.scrollHeight-1:n.scrollTop>1)?'inner':'turn'}
  if(drag.mode==='inner')drag.in.scrollTop=drag.top+dy;if(drag.mode!=='turn')return;
  drag.log.push([e.timeStamp,t.clientY]);if(drag.log.length>12)drag.log.shift();
  let p=Math.max(pos-1,Math.min(pos+1,drag.p+dy/H));if(p<0)p*=.3;if(p>last())p=last()+(p-last())*.3;shiftTo(p,0)},{passive:false});
function release(e){clearTimeout(hold);if(!drag){finger=false;return}const d=drag;drag=null;finger=false;let to=pos,ms=280;
  if(e&&d.mode==='turn'){const y=e.changedTouches[0].clientY,dy=d.y-y,L=d.log.filter(l=>e.timeStamp-l[0]<120),a=L[0],v=a&&e.timeStamp>a[0]?(a[1]-y)/(e.timeStamp-a[0]):0;
    // a quick flick or a deliberate drag turns the card; dragging back cancels it
    const dir=Math.abs(v)>.2?Math.sign(v):Math.abs(dy)>H*.065?Math.sign(dy):0;if(dir&&dir===Math.sign(dy))to=pos+dir;
    ms=Math.round(Math.max(200,Math.min(340,340-Math.abs(v)*70)))}
  turn(to,ms)}
pad.addEventListener('touchend',release);pad.addEventListener('touchcancel',()=>release());
// mouse wheel and trackpad: one card for one push, however long its inertia lasts
let wheelAt=0,wheelLock=0,wheelLast=0;
pad.addEventListener('wheel',e=>{e.preventDefault();const n=Date.now(),d=Math.abs(e.deltaY),fresh=n-wheelAt>140||d>wheelLast*1.6+8;wheelAt=n;wheelLast=d;if(d<4||n<wheelLock||!fresh)return;wheelLock=n+380;turn(pos+Math.sign(e.deltaY))},{passive:false});
// behaves like an app: no text selection, no copy menu, no dragging; fields for writing and the finished picture stay normal
const field=t=>{t=t?.nodeType===3?t.parentElement:t;return!!t?.closest?.('input,textarea,.view img')};
for(const n of['selectstart','contextmenu','dragstart'])document.addEventListener(n,e=>{if(!field(e.target))e.preventDefault()});
document.addEventListener('selectionchange',()=>{const x=getSelection?.();if(x&&!x.isCollapsed&&!field(x.anchorNode)&&!typing())x.removeAllRanges()});
const typing=()=>/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName||'')&&document.activeElement.id!=='tic';
const resized=()=>{if(typing())return;if(started&&feed.clientHeight&&feed.clientHeight!==H)pos<0?resume():redraw()};let started=false;
if(window.ResizeObserver)new ResizeObserver(resized).observe(feed);else addEventListener('resize',resized);
const step=d=>turn(pos+d);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)return $('#sheet [data-a=x]').click();if(tab!=='home'||!$('#sheet').hidden)return;if(e.key==='ArrowDown'||e.key==='PageDown'||(e.key===' '&&e.target===document.body)){e.preventDefault();step(1)}if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();step(-1)}});

/* ---------- time and reading ---------- */
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=()=>S.days[iso()]||(S.days[iso()]={c:0,s:0,n:0});
// a verse counts only after its card was on screen long enough to be read, up to about 600 words a minute
const need=i=>Math.max(1500,CARDS[i].len*16);
function credit(){const now=Date.now();if(cur<0||spec||credited||document.hidden||tab!=='home'||!$('#sheet').hidden||now-since<need(cur))return;
  credited=true;let n=0;const b=BOOKS[CARDS[cur].b],was=b.read,had=nRead;for(const x of CARDS[cur].i)if(x.end)n+=setRead(x.g);
  day().c+=n;day().v=(day().v||0)+nRead-had;if(S.back&&mode!=='set')S.back.n++;run++;if(mode!=='set'&&!away()&&(nRead>had||run>1))S.rd=CARDS[cur].i[0].g;save();header();if(was<b.len&&b.read===b.len)toast(nBib===NVB&&inB(b)?'Prečítal si celú Bibliu':`Dočítaná kniha: ${b.name}`)}
let tick=Date.now();
setInterval(()=>{const now=Date.now(),dt=now-tick;tick=now;
  if(document.hidden||tab!=='home'||cur<0||!$('#sheet').hidden||dt>3000||spec==='done'){since+=dt;return}
  if(now-touched<90000||speaking){const s=dt/1000,d=day(),was=d.s;S.sec+=s;d.s+=s;dirty=true;
    if(was<S.goal*60&&d.s>=S.goal*60){if(mode==='free'&&S.doneOn!==iso()){doneDue=true;if(!finger&&settled===pos)putDone()}else if(mode!=='free')toast('Dnešný cieľ máš splnený');save()}}
  credit()},1000);
addEventListener('pointerdown',()=>touched=Date.now(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if(dirty)save(true)}else{kick();if(ref&&Date.now()-pulled>30000)pull().catch(()=>{})}});
addEventListener('pagehide',()=>dirty&&save(true));

const part=b=>100*b.read/b.len,sumPart=t=>{let r=0,l=0;for(const b of BOOKS)if(t===undefined?inB(b):b.t===t){r+=b.read;l+=b.len}return 100*r/l};
const pct=p=>p<=0?'0 %':p<.01?'<0,01 %':p>=100?'100 %':(p<1?p.toFixed(2):p<99.95?p.toFixed(1):'99,9').replace('.',',')+' %';
function header(){if(cur<0)return;const k=CARDS[cur],b=BOOKS[k.b],c=b.ch[k.c],on=isMarked(k.i[0].g);
  const T=mode!=='free'?DECK.filter(x=>typeof x==='number'):0;
  $('#where').textContent=`${b.name} ${k.c+1}`;$('#ref').textContent=T&&mode==='set'?`${SET.name}, ${T.indexOf(cur)+1} z ${T.length}`:T?`Strana ${T.indexOf(cur)+1} z ${T.length}, deň ${planDay+1} z ${PLANS[S.plan].days}`:`Strana ${cur-c.c0+1} z ${c.c1-c.c0}, ${inB(b)?'Biblia':'kniha'} ${pct(inB(b)?sumPart():part(b))}`;
  $('#ava b').textContent=b.ab;$('#ava').style.setProperty('--p',part(b)+'%');$('#rail').hidden=$('#who').hidden=!!spec;
  $('#mark').classList.toggle('on',on);$('#mark').setAttribute('aria-pressed',on);ribbon()}

/* ---------- touch: animations and haptics ----------
   Android has navigator.vibrate. An iPhone (since iOS 26.5) ticks only when a finger really taps a system switch or its
   label, never from code, so such buttons carry a transparent label of one hidden switch (.tic) that passes the tap on. */
const canBuzz=typeof navigator.vibrate==='function',canTic='switch'in HTMLInputElement.prototype;
const TIC=()=>'<label class="tic" for="tic" aria-hidden="true"></label>';
let armed=false,ticAt=0;
document.addEventListener('click',e=>{const l=e.target.closest?.('label[for=tic]');if(!l)return;if(!S.hap||l.id==='space'&&!armed)e.preventDefault();else ticAt=Date.now();armed=false}); // runs after the button's own handler
// in a sheet the action may remove the label, and a removed label does not tick, so there the action comes right after
document.addEventListener('click',e=>{const l=e.target.closest?.('#sheet .tic');if(!l)return;e.stopPropagation();if(S.hap)ticAt=Date.now();else e.preventDefault();const b=l.previousElementSibling;setTimeout(()=>b.click(),0)},true);
function buzz(ms=12){if(!S.hap)return;if(canBuzz){try{navigator.vibrate(ms)}catch(e){}}else if(canTic)setTimeout(()=>{if(Date.now()-ticAt>300){ticAt=Date.now();$('#ticfree').click()}},0)} // older iPhones, where a tap was not on a label
const anim=(el,f,ms,o={})=>{if(!el||still.matches||!el.animate)return;try{return el.animate(f,{duration:ms,easing:'cubic-bezier(.3,1.4,.5,1)',...o})}catch(e){}};
const spring=(el,a=.7,b=1.25)=>anim(el,[{transform:'scale(1)'},{transform:`scale(${a})`,offset:.2},{transform:`scale(${b})`,offset:.55},{transform:'scale(1)'}],420,{easing:'ease-out'});
function burst(el){if(still.matches)return;const b=document.createElement('span');b.className='burst';b.innerHTML='<b></b>'+Array.from({length:8},(_,i)=>`<i style="--a:${i*45+12}deg;--r:${i%2?25:31}px"></i>`).join('');el.append(b);setTimeout(()=>b.remove(),700)}
function cover(b){const w=document.createElement('div');w.className='tw';b.before(w);w.append(b);w.insertAdjacentHTML('beforeend',TIC());w.lastChild.onclick=()=>b.click();return w}
['#mark','#share','#pen','#listen'].forEach(q=>cover($(q)));

/* ---------- bookmark and the way back ----------
   The red ribbon comes first: it moves only by hand, going to it always lands on its page, and that page then is the
   reading place. The estimate (S.rd, S.back) is used for the way back only when there is no ribbon; otherwise it is
   offered as the second choice in the ribbon's menu. */
var BACKN=5,run=0; // after so many pages read at the new place it counts as the place where you read
const at_=g=>`${BOOKS[VERSES[g].b].name} ${VERSES[g].c+1},${VERSES[g].n}`;
// a very long verse covers several cards, q says which of them
const spot=()=>{const g=CARDS[cur].i[0].g;return{g,q:cur-cardOf(g)}},cardAt=x=>{const i=cardOf(x.g),k=CARDS[i+(x.q||0)];return k&&k.i[0].g===x.g?i+x.q:i};
const bmCard=()=>S.bm&&S.bm.g>=0?cardAt(S.bm):-1,backOn=()=>!!S.back&&cardAt(S.back)!==cur;
function ribbon(){const c=bmCard(),e=$('#ribbon'),st=c<0?'none':c===cur?'here':'away';if(e.dataset.st!==st)e.dataset.st=st;
  e.setAttribute('aria-label',st==='none'?'Vložiť záložku na túto stranu':st==='here'?'Záložka je na tejto strane':`Záložka: ${at_(S.bm.g)}`);
  const b=$('#backto'),on=away()&&(c<0?backOn():c!==cur),was=b.hidden;b.hidden=!on;if(on&&was)anim(b,[{transform:'translateY(-24px) scale(.94)',opacity:0},{transform:'none',opacity:1}],360);b.classList.toggle('rib',c>=0);if(on)b.querySelector('span').textContent=c<0?'Späť na '+at_(S.back.g):'Na záložku, '+at_(S.bm.g)}
// opens a verse; in the plan it was left in, if that day is still open
function land(x,p,a){const g=x.g,to=cardAt(x);const st=S.plans[p],d=p&&p===S.plan&&st&&schedule(p)[st.day],v=VERSES[g];
  if(d&&(st.on!==iso()||a)&&d.some(x=>x.b===v.b&&x.c===v.c)){st.at=g;ahead=!!a;goPlan();const at=DECK.indexOf(to);if(at>=0&&at!==pos&&to!==cur)goPos(at)}else{go(to);if(cur!==to)goPos(freePos(to))}}
// the page belongs to the place where he reads: same chapter, or a few pages around
function near(i){if(S.rd<0)return false;const k=CARDS[i],v=VERSES[S.rd];return k.b===v.b&&k.c===v.c||Math.abs(i-cardOf(S.rd))<=3}
// remembers the page he is leaving
function leave(){if(!nRead||mode==='set')return;if(!away()&&cur>=0){const here=S.rd<0||mode==='plan'||near(cur)||cur===bmCard();S.back=here?{...spot(),p:mode==='plan'?S.plan:'',a:ahead,n:0}:{g:S.rd,q:0,p:'',a:false,n:0}}}
// how: 'own' = continue reading there, 'bm' = the ribbon, 'ch' = a chapter picked in Books, otherwise a visit (saved, search)
function jump(x,p,a,how){hush();if(typeof x==='number')x={g:x,q:0};const to=cardAt(x);
  if(!nRead&&how!=='bm')S.back=null;else leave();
  if(how==='own'||how==='bm')S.rd=x.g;
  if(how==='bm'&&S.back)S.back.n=BACKN; // no hint that would lead away from the ribbon
  if(S.back&&(how==='own'||how==='ch'&&near(to)||cardAt(S.back)===to||how!=='bm'&&Math.abs(cardAt(S.back)-to)<=1))S.back=null;
  run=0;open('home');land(x,p,a);save()}
const toMark=()=>{jump(S.bm,S.bm.p,false,'bm');if(spec==='intro')goPos(pos+1)};
const goBack=()=>{const b=S.back;if(!b)return;S.back=null;S.rd=b.g;run=0;hush();open('home');land(b,b.p,b.a);save()};
function putMark(){if(cur<0)return;S.bm={...spot(),t:Date.now(),p:mode==='plan'?S.plan:''};S.rd=S.bm.g;if(S.back)S.back.n=BACKN;save();header();buzz(18);toast('Záložka je na '+at_(S.bm.g));
  anim($('#ribbon i'),[0,9,-6,3.5,-1.5,0].map(a=>({transform:`rotate(${a}deg)`})),900,{easing:'ease-in-out',delay:120})}
function markSheet(){hush();const el=$('#sheet'),here=bmCard()===cur,back=backOn()&&cardAt(S.back)!==bmCard();
  el.innerHTML=`<div role="dialog" aria-label="Záložka" class="menu"><div class="list">${here?'':`<button data-a="go"><span>Ísť na záložku</span><em>${esc(at_(S.bm.g))}</em></button><div class="tw"><button data-a="put"><span>Presunúť záložku sem</span><em>${esc(at_(CARDS[cur].i[0].g))}</em></button>${TIC()}</div>`}${back?`<button data-a="back"><span>Späť, kde si čítal</span><em>${esc(at_(S.back.g))}</em></button>`:''}<button data-a="del"><span>Odstrániť záložku</span></button></div><button class="go" data-a="x">Zavrieť</button></div>`;
  el.hidden=false;el.onclick=e=>{const a=e.target===el?'x':e.target.closest('[data-a]')?.dataset.a;if(!a)return;el.hidden=true;el.innerHTML='';
    if(a==='go')toMark();else if(a==='put')putMark();else if(a==='back')goBack();else if(a==='del'){S.bm={g:-1,t:Date.now(),p:''};save();header()}kick()}}
{const e=$('#ribbon'),i=e.querySelector('i');let y0=null,d=0,skip=0,t=0;
  e.onclick=()=>{if(Date.now()-skip<600)return;bmCard()<0?putMark():markSheet()};$('#backto').onclick=()=>bmCard()>=0?toMark():goBack();
  e.onkeydown=v=>{if(v.key==='Enter'||v.key===' '){v.preventDefault();v.stopPropagation();skip=0;e.onclick()}};
  // holding the ribbon, or pulling it down, puts it on this page
  const press=()=>{clearTimeout(t);if(e.dataset.st==='here')return;e.classList.add('hold');t=setTimeout(()=>{t=0;skip=Date.now()+1e6;off();y0=null;putMark()},450)};
  const off=()=>{clearTimeout(t);e.classList.remove('hold','pull');i.style.removeProperty('--d')};
  e.addEventListener('contextmenu',v=>v.preventDefault());
  e.addEventListener('touchstart',v=>{v.stopPropagation();skip=0;y0=v.touches.length>1?null:v.touches[0].clientY;d=0;y0===null?off():press()},{passive:true});
  e.addEventListener('touchmove',v=>{v.stopPropagation();v.preventDefault();if(y0===null||e.dataset.st==='here')return;const m=v.touches[0].clientY-y0;if(Math.abs(m)>8){clearTimeout(t);e.classList.remove('hold')}d=Math.max(0,Math.min(110,m));e.classList.toggle('pull',d>8);i.style.setProperty('--d',d>8?d+'px':'0px')},{passive:false});
  const end=v=>{v.stopPropagation();off();if(skip||d>8)skip=Date.now();if(y0!==null&&d>36&&v.type==='touchend')putMark();y0=null;d=0};
  e.addEventListener('touchend',end);e.addEventListener('touchcancel',end);
  // the same with a mouse
  e.addEventListener('pointerdown',v=>{if(v.pointerType==='mouse'){skip=0;press()}});for(const n of['pointerup','pointerleave'])e.addEventListener(n,v=>{if(v.pointerType==='mouse'){off();if(skip)skip=Date.now()}})}

/* ---------- actions ---------- */
let tt=0;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;anim(e,[{transform:'translate(-50%,-18px) scale(.94)',opacity:0},{transform:'translate(-50%,0)',opacity:1}],280);clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2200)}
function mark(only){const g=CARDS[cur].i[0].g,b=$('#mark'),v=b.querySelector('svg');let on=true;if(!isMarked(g))S.mk[g]=Date.now();else if(!only){S.mk[g]=-Date.now();on=false}save();header();buzz(on?14:8);
  if(on){spring(v,.6,1.35);burst(b)}else anim(v,[{transform:'scale(1)'},{transform:'scale(.72)'},{transform:'scale(1)'}],240,{easing:'ease-out'})}
$('#mark').onclick=()=>mark();
let tap=0;feed.addEventListener('click',e=>{const a=e.target.closest('[data-do]')?.dataset.do;if(a)return after(a);if(spec)return;const n=Date.now();if(n-tap<320){armed=true;mark(true);const h=$('#home').getBoundingClientRect(),s=$('#mark svg').cloneNode(true);s.setAttribute('class','pop');s.style.left=Math.max(60,Math.min(h.width-60,e.clientX-h.left))+'px';s.style.top=Math.max(110,e.clientY-h.top-46)+'px';s.style.setProperty('--t',Math.round(Math.random()*36-18)+'deg');$('#home').append(s);setTimeout(()=>s.remove(),860);tap=0}else tap=n});
function after(a){if(a==='more')step(1);if(a==='plans')open('plans');if(a==='objav'){S.shelf2=2;open(dgroup?'grp':'toc')}if(a==='next')goSet(storyOf(SET.i+1));if(a==='ahead'){ahead=true;goPlan()}if(a==='back'){const u=unread()[0];goPos(Math.max(0,DECK.indexOf(u)))}}
$('#who').onclick=()=>{hush();const el=$('#sheet'),b=CARDS[cur].b,P=PLANS[S.plan];
  el.innerHTML=`<div role="dialog" aria-label="Čo chceš čítať" class="menu"><div class="list">${mode==='set'?`<button data-a="ctx"><span>Čítať celú kapitolu</span><em>${esc(BOOKS[b].name)} ${CARDS[cur].c+1}</em></button>`:''}<button data-a="ch"><span>Kapitoly</span><em>${esc(BOOKS[b].name)}</em></button><button data-a="all"><span>Všetky knihy</span></button></div>
    <div class="list">${P&&mode!=='plan'?`<button data-a="plan"><span>Vrátiť sa k plánu</span><em>${esc(P.name)}</em></button>`:''}<button data-a="pick"><span>${P?'Zmeniť plán čítania':'Vybrať plán čítania'}</span>${P&&mode==='plan'?`<em>${esc(P.name)}</em>`:''}</button></div><button class="go" data-a="x">Zavrieť</button></div>`;
  el.hidden=false;el.onclick=e=>{const a=e.target===el?'x':e.target.closest('button')?.dataset.a;if(!a)return;el.hidden=true;el.innerHTML='';if(a==='ctx')jump(spot());else if(a==='ch')open('toc',b);else if(a==='all')open('toc');else if(a==='plan')goPlan();else if(a==='pick')open('plans');else kick()}};

// automatic play: cards move on by themselves at reading speed, or with the phone's own Slovak voice
let speaking=false,utter=null,autoT=0,watch=0,lock=null;
// some browsers (Brave) only pretend to have a voice; that must never stop the app
const synth=(()=>{try{const s=window.speechSynthesis;return s&&typeof s.speak==='function'&&typeof s.getVoices==='function'&&typeof SpeechSynthesisUtterance==='function'?s:null}catch(e){return null}})();
const voices=()=>{try{return[...(synth?.getVoices()||[])]}catch(e){return[]}},quiet=()=>{try{synth?.cancel()}catch(e){}};voices();
const isSk=v=>/^sk/i.test(v.lang||'');
function hush(){if(!speaking&&!utter)return;speaking=false;utter=null;clearTimeout(autoT);clearTimeout(watch);autoT=0;quiet();Lili?.stop();lock?.release?.().catch(()=>{});lock=null;button(false)}
function button(on){const b=$('#listen');b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Zastaviť':'Prehrávať');b.querySelector('.pl').toggleAttribute('hidden',on);b.querySelector('.pa').toggleAttribute('hidden',!on);ringOf(0)}
function ringOf(ms){const c=$('#listen .ringp'),n=c.cloneNode();n.style.animationDuration=ms+'ms';n.classList.toggle('run',ms>0);c.replaceWith(n)}
const wordsNow=()=>spec==='intro'?BOOKS[DECK[pos].b].name+'. '+window.INTRO[DECK[pos].b][2]:CARDS[cur].i.map(x=>x.t.replace(/\n/g,' ')).join(' ');
// plays the current card, then turns to the next one
function play(){if(!speaking)return;clearTimeout(autoT);clearTimeout(watch);autoT=0;if(spec==='done'||pos>=last())return hush();if(S.auto!=='voice')glide();else if(Lili)sayLili();else speak()}
function glide(){const ms=Math.max(2600,wordsNow().length/S.pace*1000+700);ringOf(ms);autoT=setTimeout(()=>{autoT=0;if(speaking&&!finger)step(1)},ms)}
function speak(){const text=wordsNow(),at=pos,v=voices().filter(isSk),u=new SpeechSynthesisUtterance(text);let begun=0;
  if(v.length)u.voice=v.find(x=>x.localService)||v[0];u.lang='sk-SK';u.rate=S.pace<13?.85:S.pace>17?1.15:1;utter=u;
  // without a working voice the cards at least keep moving
  const fail=()=>{if(utter!==u||!speaking)return;utter=null;clearTimeout(watch);quiet();toast('Hlas sa nespustil, karty len posúvam');glide()};
  u.onstart=()=>{begun=Date.now();clearTimeout(watch);
    // iOS sometimes never reports the end; move on after a generous time
    watch=setTimeout(()=>{if(utter===u&&speaking&&at===pos){utter=null;quiet();if(!finger)step(1)}},text.length*130+6000)};
  u.onend=()=>{if(utter!==u||!speaking)return;if(!begun||(text.length>40&&Date.now()-begun<400))return fail();clearTimeout(watch);utter=null;if(at===pos)autoT=setTimeout(()=>{autoT=0;if(speaking&&!finger)step(1)},250)};
  u.onerror=e=>{if(!/cancel|interrupt/.test(e.error||''))fail()};
  const say=()=>{if(utter!==u)return;try{synth.speak(u);if(synth.paused)synth.resume?.()}catch(e){fail()}};
  watch=setTimeout(()=>{if(!begun)fail()},4000);
  // iOS drops speech that follows cancel() at once, and the first one must start right in the tap
  if(synth.speaking||synth.pending){quiet();setTimeout(say,150)}else say()}
/* ---------- voice computed on the phone ----------
   window.LILI is set only by the offline version. The voice is downloaded once, then each sentence is turned into sound
   on the device, a few sentences ahead. An <audio> element also plays when the phone is in silent mode. */
const Lili=(()=>{const C=window.LILI;if(!C||!window.caches||!window.Worker||!window.WebAssembly)return null;
  const box='hlas-1',names=Object.keys(C.files),total=names.reduce((a,n)=>a+C.files[n],0),url=n=>new URL(C.dir+n,location.href).href;
  let state='none',w=null,P=null,boot=null,seq=0,busy=null,jobs=[],run=0,speed=[0,0];const made=new Map(),player=new Audio();player.preload='auto';player.setAttribute('playsinline','');
  const store=()=>caches.open(box);
  async function have(){const c=await store();for(const n of names)if(!await c.match(url(n)))return false;return true}
  async function partly(){const c=await store();for(const n of names)if(C.files[n]>5e6&&!await c.match(url(n)))return false;return true}
  async function download(tell){state='loading';try{const c=await store();let got=0;
      for(const n of names){if(await c.match(url(n))){got+=C.files[n];tell(got/total);continue}
        const q=await fetch(url(n));if(!q.ok)throw Error('sieť '+q.status);const rd=q.body.getReader(),parts=[];let mine=0;
        for(;;){const{done,value}=await rd.read();if(done)break;parts.push(value);mine+=value.length;tell(Math.min(.99,(got+Math.min(mine,C.files[n]))/total))}
        await c.put(url(n),new Response(new Blob(parts),{headers:{'Content-Type':n.endsWith('.wasm')?'application/wasm':n.endsWith('.js')?'text/javascript':'application/octet-stream'}}));got+=C.files[n]}
      for(const k of await c.keys())if(!names.some(n=>url(n)===k.url))await c.delete(k);state='saved';tell(1);return true}
    catch(e){state='none';throw e}}
  async function read(n){const r=await(await store()).match(url(n));if(!r)throw Error('chýba '+n);return r.arrayBuffer()}
  function start(){return boot=boot||(async()=>{const e=new Uint8Array(await read(C.text)),k=await crypto.subtle.importKey('raw',C.key,'AES-GCM',false,['decrypt']),z=await crypto.subtle.decrypt({name:'AES-GCM',iv:e.slice(0,12)},k,e.slice(12));
      P=JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text());if(P.c.length!==CARDS.length)throw Error('iná verzia textu');
      const cfg=JSON.parse(new TextDecoder().decode(await read('lili.json'))),model=await read('lili.onnx');w=new Worker(url('worker.js'));
      await new Promise((ok,no)=>{const t=setTimeout(()=>no(Error('príliš dlho')),60000);w.onerror=e=>no(Error(e.message||'worker'));w.onmessage=e=>{clearTimeout(t);e.data.ready?ok():no(Error(e.data.error))};w.postMessage({model,cfg},[model])});
      w.onmessage=e=>{const j=busy;busy=null;const m=e.data;if(j){if(m.error)j.no(Error(m.error));else{speed[0]+=m.ms/1000;speed[1]+=m.sec;j.ok(URL.createObjectURL(new Blob([m.wav],{type:'audio/wav'})))}}pump()};
      w.onerror=e=>{const j=busy;busy=null;j?.no(Error(e.message||'worker'));pump()};state='ready'})().catch(e=>{boot=null;w?.terminate();w=null;throw e})}
  const pump=()=>{if(busy||!jobs.length||!w)return;busy=jobs.shift();w.postMessage({id:++seq,text:busy.text,slow:busy.slow})};
  // long sentences are cut at a comma, so the first sound comes soon
  const cut=t=>{const o=[''];for(const p of t.split(/(?<=[,;:]) /)){if(o.at(-1)&&o.at(-1).length+p.length>150)o.push('');o[o.length-1]+=(o.at(-1)?' ':'')+p}return o};
  const lines=p=>{const x=DECK[p];if(typeof x==='number')return P.c[x].split('\n').flatMap(cut);return x?.k==='intro'?P.i[x.b].split('\n').flatMap(cut):[]};
  function make(text,slow,first){const key=slow+text;let m=made.get(key);if(!m){let j;m=new Promise((ok,no)=>{j={text,slow,ok,no}});m.catch(()=>made.delete(key));made.set(key,m);first?jobs.unshift(j):jobs.push(j);pump();
      while(made.size>24){const[k,o]=made.entries().next().value;if(k===key)break;made.delete(k);o.then(u=>URL.revokeObjectURL(u),()=>{})}}return m}
  const quietWav='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';
  return{total,speed,get state(){return state},have,partly,download,
    unlock(){player.src=quietWav;player.play().catch(()=>{})}, // must happen right in the tap
    stop(){run++;for(const j of jobs.splice(0))j.no(Error('zrušené'));player.pause()},
    async play(at){const me=++run,slow=S.pace<13?1.28:S.pace>17?.9:1.08;for(const j of jobs.splice(0))j.no(Error('zrušené'));
      await start();if(me!==run)return false;const L=lines(at);
      for(let i=0;i<L.length;i++){const now=make(L[i],slow,true);let n=0;for(let p=at,j=i+1;n<5&&p<=Math.min(last(),at+2);p++,j=0)for(const t of lines(p).slice(j)){if(n++>=5)break;make(t,slow).catch(()=>{})}
        const u=await now;if(me!==run)return false;player.src=u;
        await new Promise((ok,no)=>{player.onended=ok;player.onerror=()=>no(Error('prehrávač'));player.onpause=()=>{if(me!==run)ok()};player.play().catch(no)});if(me!==run)return false;
        await new Promise(r=>setTimeout(r,140));if(me!==run)return false}
      return true}}})();
let liliHere=false;Lili?.have().then(async x=>{liliHere=x;if(!x&&await Lili.partly()){await Lili.download(()=>{});liliHere=true}}).catch(()=>{});
function sayLili(){const at=pos,me=utter={};Lili.play(at).then(done=>{if(!done||utter!==me||!speaking)return;utter=null;if(at===pos&&!finger)step(1)}).catch(e=>{if(utter!==me||!speaking)return;utter=null;toast('Hlas zlyhal ('+String(e.message||e).slice(0,40)+'), karty len posúvam');glide()})}
async function getLili(b){if(Lili.state==='loading')return;const t=b.querySelector('span');try{await Lili.download(p=>{if(t.isConnected)t.textContent=`Sťahujem ${Math.round(p*100)} %`});liliHere=true;S.auto='voice';save();if(tab==='set')open('set');toast('Hlas Lili je pripravený')}catch(e){toast('Stiahnutie zlyhalo, skús to znova');if(tab==='set')open('set')}}

// says one sentence right in the tap and reports what the phone did
function sample(){if(!synth)return toast('Tento prehliadač čítať nahlas nevie');const v=voices();if(v.length&&!v.some(isSk))return toast('V telefóne chýba slovenský hlas');
  const u=new SpeechSynthesisUtterance('Na počiatku stvoril Boh nebo a zem.');let ok=0;if(v.length)u.voice=v.find(x=>isSk(x)&&x.localService)||v.find(isSk);u.lang='sk-SK';window.sampleVoice=u;
  u.onstart=()=>{ok=1;toast('Hlas hovorí. Nepočuješ ho? Vypni tichý režim.')};u.onerror=e=>toast('Hlas sa nespustil: '+(e.error||'neznáma chyba'));
  const say=()=>{try{synth.speak(u)}catch(e){toast('Hlas sa nespustil')}};if(synth.speaking||synth.pending){quiet();setTimeout(say,150)}else say();setTimeout(()=>{if(!ok)toast('Telefón hlas nespustil')},3500)}
$('#listen').onclick=()=>{buzz(10);spring($('#listen'),.82,1.12);if(speaking)return hush();
  if(Lili&&S.auto==='voice'){if(!liliHere){toast('Najprv si stiahni hlas');return open('set')}Lili.unlock();if(Lili.state!=='ready')toast('Pripravujem hlas')}
  else if(S.auto==='voice'&&(!synth||(voices().length&&!voices().some(isSk)))){toast(synth?'V telefóne chýba slovenský hlas, karty len posúvam':'Čítanie nahlas tu nefunguje, karty len posúvam');S.auto='scroll';save()}
  speaking=true;button(true);if(S.auto!=='voice'&&!S.hint){S.hint=1;toast('Karty sa posúvajú samy. Hlas zapneš v Nastaveniach.')}
  try{navigator.wakeLock?.request('screen').then(l=>{speaking?lock=l:l.release()},()=>{})}catch(e){}
  play()};

/* ---------- sharing: a small picture editor ---------- */
const SHARE={bg:['art','#000000','#ffffff','#f3ead7','#14213d','#5c1a2b','#1f4d3a','none'],ratio:['post','story','square'],font:['sans','serif','round'],align:['left','center'],ink:['auto','#ffffff','#111111','#f5b942','#ff5a6e','#6fd08c','#7ab8ff'],ref:[true,false],nums:[false,true]};
const FONTS={sans:'-apple-system,BlinkMacSystemFont,"SF Pro Display",system-ui,sans-serif',serif:'ui-serif,"New York",Georgia,"Times New Roman",serif',round:'ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif'};
const INKS=['#f5b942','#ff5a6e','#ff9f45','#6fd08c','#7ab8ff','#d59bff','#ffffff','#111111'];
const shareOf=o=>{const r={size:100,dim:55};for(const k in SHARE)r[k]=SHARE[k].includes(o?.[k])?o[k]:SHARE[k][0];if(o?.size>=60&&o.size<=150)r.size=+o.size;if(o?.dim>=15&&o.dim<=100)r.dim=+o.dim;return r};
const lum=c=>{const n=parseInt(c.slice(1),16);return(.299*(n>>16)+.587*(n>>8&255)+.114*(n&255))/255};
function studio(){hush();const k=CARDS[cur],o=shareOf(S.share),el=$('#sheet'),paintd=new Map(),MAXT=1200,W=1080,HS={post:1350,story:1920,square:1080};
  let kind=parseInt(BOOKS[k.b].art[k.c],16),seed=k.b*1009+k.c*31+7,ink=INKS[0],how='ink',panel='what',items=k.i.map(x=>({g:x.g,t:x.t,n:x.n||VERSES[x.g].n})),picking=false,boxes=[],file=null,job=0,artC=null,artKey='';
  const refOfRange=(a,z)=>{const p=VERSES[a],q=VERSES[z];return p.c===q.c?`${p.c+1},${p.n}${z>a?'–'+q.n:''}`:`${p.c+1},${p.n} – ${q.c+1},${q.n}`};
  const refText=()=>`${BOOKS[k.b].name} ${refOfRange(items[0].g,items.at(-1).g)}`;
  const plain=()=>items.map(x=>x.t.replace(/\n/g,' ')).join(' ')+`\n${refText()}`;
  // any run of verses can be shared, also across cards and chapters
  const size_=(a,z)=>{let n=0;for(let g=a;g<=z;g++)n+=VERSES[g].len;return n};
  const range=(a,z)=>{if(size_(a,z)>MAXT){toast('Viac textu sa na obrázok nezmestí');return false}items=[];for(let g=a;g<=z;g++)items.push({g,t:VERSES[g].t,n:VERSES[g].n});return true};
  function pick(){picking=true;const a=items[0].g,z=items.at(-1).g,bk=BOOKS[k.b],c0=VERSES[a].c,c1=Math.min(bk.ch.length-1,Math.max(VERSES[z].c,k.c)+1),box=el.querySelector('.pickv');let h='';
    for(let c=c0;c<=c1;c++){h+=`<h4>${esc(bk.name)} ${c+1}</h4>`;for(let g=bk.ch[c].v0;g<bk.ch[c].v1;g++)h+=`<button data-pick="${g}"><sup>${esc(VERSES[g].n)}</sup>${esc(VERSES[g].t.replace(/\n/g,' '))}</button>`}
    box.innerHTML=h;el.querySelector('.studio-in').classList.add('picking');shade_();box.querySelector('.on')?.scrollIntoView({block:'center'})}
  function shade_(){const a=items[0].g,z=items.at(-1).g;el.querySelectorAll('[data-pick]').forEach(b=>{const g=+b.dataset.pick,on=g>=a&&g<=z;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});const n=z-a+1;el.querySelector('[data-act=picked]').textContent=`Hotovo, ${n} ${word(n,'verš','verše','veršov')}`}
  // tapping outside the selection stretches it, tapping its edge shortens it, tapping inside starts again from there
  function tapVerse(g){const a=items[0].g,z=items.at(-1).g;if(g<a)range(g,z);else if(g>z)range(a,g);else if(a===z)return;else if(g===a)range(a+1,z);else if(g===z)range(a,z-1);else range(g,g);shade_()}
  // a text line is a list of words; a one-letter word sticks to the next one
  function lay(x,f,room){const font=w=>`${w} ${f}px ${FONTS[o.font]}`,out=[],gap=()=>x.measureText(' ').width;x.font=font(600);const sp=gap();
    items.forEach(v=>{const vi=v.g;let n=0;v.t.split('\n').forEach((row,ri)=>{let line=[],w=0,glue=[];const push=()=>{if(!glue.length)return;const gw=glue.reduce((a,t)=>a+t.w,0)+sp*(glue.length-1);if(line.length&&w+sp+gw>room){out.push({t:line,w});line=[];w=0}for(const t of glue){t.x=line.length?w+(t.num?sp*.6:sp):0;if(line.length&&line.at(-1).num)t.x=w+sp*.45;line.push(t);w=t.x+t.w}glue=[]};
        if(!ri&&o.nums&&v.n){x.font=font(600).replace(f+'px',f*.55+'px');glue.push({s:v.n,num:1,w:x.measureText(v.n).width});x.font=font(600)}
        for(const s of row.split(' ')){if(!s)continue;glue.push({s,key:vi+':'+n++,w:x.measureText(s).width});if(!/^[„(]?[aikosuvz]$/i.test(s))push()}push();if(line.length)out.push({t:line,w})});if(out.length)out.at(-1).end=1});return{lines:out,sp}}
  function draw(){const c=el.querySelector('canvas');if(!c)return;const H2=HS[o.ratio],x=c.getContext('2d');if(c.width!==W||c.height!==H2){c.width=W;c.height=H2}x.clearRect(0,0,W,H2);
    if(o.bg==='art'){x.fillStyle='#000';x.fillRect(0,0,W,H2);const key=[kind,seed,H2].join();if(artKey!==key){artKey=key;artC=artC||document.createElement('canvas');artC.width=W;artC.height=H2;const l=ART.light;ART.light=false;try{const a=artC.getContext('2d');a.scale(2.5,2.5);ART.scene(kind,seed,W/2.5,H2/2.5)(a,2)}catch(e){}ART.light=l}x.globalAlpha=o.dim/100;x.drawImage(artC,0,0);x.globalAlpha=1}
    else if(o.bg!=='none'){x.fillStyle=o.bg;x.fillRect(0,0,W,H2)}
    const base=o.ink!=='auto'?o.ink:o.bg[0]==='#'&&lum(o.bg)>.6?'#111111':'#ffffff',pad=100,top=o.ratio==='story'?250:100,bot=(o.ratio==='story'?250:100)+(o.ref?90:0),room=H2-top-bot;let f=Math.round((o.ratio==='story'?82:70)*o.size/100),L;const lh=1.4,tall_=l=>l.reduce((a,q)=>a+f*lh+(q.end?f*.4:0),0)-f*.4;
    for(;;f-=2){L=lay(x,f,W-2*pad);if(f<=22||(tall_(L.lines)<=room&&L.lines.every(q=>q.w<=W-2*pad)))break}
    boxes=[];let y=top+(room-tall_(L.lines))/2+f*1.02;const shade=o.bg==='art'?()=>{x.shadowColor='rgba(0,0,0,.85)';x.shadowBlur=24}:()=>{};x.textBaseline='alphabetic';
    for(const q of L.lines){x.shadowBlur=0;x.shadowColor='transparent';const x0=o.align==='center'?(W-q.w)/2:pad;
      q.t.forEach((t,i)=>{if(t.num)return;const m=paintd.get(t.key);boxes.push({key:t.key,x:x0+t.x-L.sp/2,y:y-f*1.02,w:t.w+L.sp,h:f*lh});if(m?.how==='mark'){const nx=q.t[i+1],on=nx&&!nx.num&&paintd.get(nx.key),run=on&&on.how==='mark'&&on.c===m.c;x.fillStyle=m.c;x.fillRect(x0+t.x-f*.1,y-f*.86,(run?nx.x-t.x:t.w+f*.2)+.5,f*1.14)}});
      for(const t of q.t){const m=paintd.get(t.key);x.shadowBlur=0;x.shadowColor='transparent';if(m?.how!=='mark')shade();if(t.num){x.font=`600 ${f*.55}px ${FONTS[o.font]}`;x.fillStyle=base;x.globalAlpha=.6;x.fillText(t.s,x0+t.x,y-f*.32);x.globalAlpha=1;continue}
        x.font=`600 ${f}px ${FONTS[o.font]}`;if(m?.how==='mark'){x.fillStyle=lum(m.c)>.5?'#111111':'#ffffff';x.fillText(t.s,x0+t.x,y);continue}
        const z=m&&t.s.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u);let px=x0+t.x;for(const[s,col]of z?[[z[1],base],[z[2],m.c],[z[3],base]]:[[t.s,base]]){if(!s)continue;x.fillStyle=col;x.fillText(s,px,y);px+=x.measureText(s).width}}
      y+=f*lh+(q.end?f*.4:0)}
    if(o.ref){shade();x.font=`500 40px ${FONTS[o.font]}`;x.fillStyle=base;x.globalAlpha=.78;const s=refText();x.fillText(s,o.align==='center'?(W-x.measureText(s).width)/2:pad,H2-(o.ratio==='story'?250:100));x.globalAlpha=1}x.shadowBlur=0;x.shadowColor='transparent';
    file=null;clearTimeout(job);job=setTimeout(()=>c.toBlob(b=>{if(b)file=new File([b],'vers.png',{type:'image/png'})},'image/png'),160)}
  const chip=(key,v,label,on,extra='')=>`<button data-set="${key}" data-v="${v}" class="${on?'on':''}" aria-pressed="${on}" ${extra}>${label}</button>`,row=(l,h)=>`<div class="ln"><span>${l}</span><div class="opts">${h}</div></div>`;
  const sw=(key,v,on,label)=>`<button data-set="${key}" data-v="${v}" class="sw ${on?'on':''} ${v==='none'?'clear':v==='art'?'pic':v==='auto'?'auto':''}" style="${v[0]==='#'?`background:${v}`:''}" aria-label="${label}" aria-pressed="${on}">${v==='auto'?'A':''}</button>`;
  const NAMES={art:'Obraz kapitoly',none:'Bez pozadia','#000000':'Čierna','#ffffff':'Biela','#f3ead7':'Krémová','#14213d':'Modrá','#5c1a2b':'Bordová','#1f4d3a':'Zelená',auto:'Automaticky'};
  function controls(){let h='';
    if(panel==='bg')h=row('Pozadie',SHARE.bg.map(v=>sw('bg',v,o.bg===v,NAMES[v])).join(''))+(o.bg==='art'?`<div class="ln"><span>Jas obrazu</span><input type="range" data-r="dim" min="15" max="100" value="${o.dim}" aria-label="Jas obrazu"></div><div class="ln"><span>Obraz</span><div class="opts"><button data-act="other">Iný obraz</button><button data-act="own">Pôvodný</button></div></div>`:`<p class="empty">${o.bg==='none'?'Obrázok bude priehľadný. Hodí sa do Stories alebo na vlastnú fotku.':'Text sa farbou prispôsobí pozadiu.'}</p>`);
    if(panel==='text')h=row('Formát',[['post','Príspevok'],['story','Stories'],['square','Štvorec']].map(([v,l])=>chip('ratio',v,l,o.ratio===v)).join(''))+row('Písmo',[['sans','Moderné'],['serif','Knižné'],['round','Oblé']].map(([v,l])=>chip('font',v,l,o.font===v,`style="font-family:${FONTS[v].replace(/"/g,"'")}"`)).join(''))+row('Zarovnať',[['left','Vľavo'],['center','Na stred']].map(([v,l])=>chip('align',v,l,o.align===v)).join(''))+`<div class="ln"><span>Veľkosť</span><input type="range" data-r="size" min="60" max="150" value="${o.size}" aria-label="Veľkosť textu"></div>`;
    if(panel==='color')h='<p class="empty">Ťukni na slová v náhľade alebo cez ne prejdi prstom.</p>'+row('Farba slov',INKS.map(v=>sw('pen',v,ink===v,'Farba slov')).join(''))+row('Štýl',chip('how','ink','Písmo',how==='ink')+chip('how','mark','Zvýrazniť',how==='mark')+(paintd.size?'<button data-act="wipe">Zmazať</button>':''))+row('Celý text',SHARE.ink.map(v=>sw('ink',v,o.ink===v,NAMES[v]||'Farba textu')).join(''));
    if(panel==='what')h=row('Verše',`<button data-act="pick" class="on">Vybrať verše</button>${items.at(-1).g+1<BOOKS[k.b].v1?'<button data-act="more">+ ďalší verš</button>':''}`)+row('Miesto',chip('ref','true','Zobraziť',o.ref)+chip('ref','false','Skryť',!o.ref))+row('Čísla veršov',chip('nums','true','Zobraziť',o.nums)+chip('nums','false','Skryť',!o.nums));
    const p=el.querySelector('.ctl'),t=p.scrollTop;p.innerHTML=h;p.scrollTop=t;el.querySelectorAll('.tabs button').forEach(b=>{const on=b.dataset.tab===panel;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}
  el.className='studio';el.innerHTML=`<div role="dialog" aria-label="Zdieľať" class="studio-in"><div class="bar2"><button class="icon" data-a="x" aria-label="Zavrieť">${BACK}</button><button class="btn" data-act="copy">Kopírovať text</button><button class="btn main" data-act="send">Zdieľať</button></div>
    <div class="view"><canvas aria-label="Náhľad obrázka" role="img"></canvas></div><div class="seg tabs">${[['what','Verše'],['bg','Pozadie'],['text','Text'],['color','Farby']].map(([v,l])=>`<button data-tab="${v}">${l}</button>`).join('')}</div><div class="ctl"></div><div class="pickv"></div><button class="go main" data-act="picked">Hotovo</button></div>`;
  el.hidden=false;const cv=el.querySelector('canvas'),keep=()=>{S.share={...o};save()};
  const close=()=>{clearTimeout(job);if(artC)artC.width=0;cv.width=0;el.hidden=true;el.innerHTML='';el.className='';el.oninput=null;kick()};
  // paint words with a tap or by sliding over them
  let brush=0;const hit=e=>{const q=cv.getBoundingClientRect(),X=(e.clientX-q.left)*W/q.width,Y=(e.clientY-q.top)*cv.height/q.height;return boxes.find(b=>X>=b.x&&X<b.x+b.w&&Y>=b.y&&Y<b.y+b.h)};
  const dab=e=>{const b=hit(e);if(!b)return;const m=paintd.get(b.key),same=m&&m.c===ink&&m.how===how;if(!brush)brush=same?-1:1;if(brush>0&&!same)paintd.set(b.key,{c:ink,how});else if(brush<0&&m)paintd.delete(b.key);else return;draw()};
  cv.onpointerdown=e=>{e.preventDefault();cv.setPointerCapture?.(e.pointerId);brush=0;if(panel!=='color'){panel='color';controls()}dab(e);cv.onpointermove=dab};cv.onpointerup=cv.onpointercancel=()=>{cv.onpointermove=null;if(panel==='color')controls()};
  el.oninput=e=>{const n=e.target.dataset.r;if(n){o[n]=+e.target.value;draw();keep()}};
  el.onclick=async e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
    if('pick'in d)return tapVerse(+d.pick);if(d.a==='x'&&!picking)return close();
    if(d.act==='pick')return pick();if(d.act==='picked'||d.a==='x'){picking=false;el.querySelector('.studio-in').classList.remove('picking');el.querySelector('.pickv').innerHTML='';draw();return controls()}
    if(d.act==='more'){const z=items.at(-1).g;if(range(items[0].g,z+1)){draw();controls()}return}
    if(d.tab){panel=d.tab;return controls()}
    if(d.set){const v=d.v;if(d.set==='pen')ink=v;else if(d.set==='how')how=v;else{o[d.set]=v==='true'?true:v==='false'?false:v;keep()}draw();return controls()}
    if(d.act==='other'){const was=kind;while(kind===was)kind=Math.random()*ART.names.length|0;seed=Math.random()*1e9|0;return draw()}
    if(d.act==='own'){kind=parseInt(BOOKS[k.b].art[k.c],16);seed=k.b*1009+k.c*31+7;return draw()}
    if(d.act==='wipe'){paintd.clear();draw();return controls()}
    if(d.act==='copy'){try{await navigator.clipboard.writeText(plain());toast('Text je skopírovaný')}catch(x){toast('Kopírovanie tu nie je povolené')}return}
    if(d.act==='send'){const f=file||await new Promise(r=>cv.toBlob(b=>r(new File([b],'vers.png',{type:'image/png'})),'image/png'));let can=false;try{can=!!navigator.canShare?.({files:[f]})}catch(x){}
      if(can)try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}
      // no system sharing here: show the finished picture so it can be saved by holding a finger
      const img=new Image();img.alt='Hotový obrázok';img.src=cv.toDataURL('image/png');el.querySelector('.view').replaceChildren(img);el.querySelector('.tabs').hidden=true;t.hidden=true;el.querySelector('.ctl').innerHTML='<p class="empty">Podrž prst na obrázku a ulož ho.</p><button class="go" data-act="edit">Späť k úpravám</button>';return}
    if(d.act==='edit'){el.querySelector('.view').replaceChildren(cv);el.querySelector('.tabs').hidden=false;el.querySelector('[data-act=send]').hidden=false;controls();draw()}};
  controls();draw()}
$('#share').onclick=()=>{buzz(8);spring($('#share svg'),.8,1.15);studio()};

// highlights and notes: pencil button, or hold a finger on a verse
const COLORS=['Bez farby','Žltá','Zelená','Modrá','Ružová'];
// the panel sits at the bottom; while writing it rides on top of the keyboard (iOS lays the keyboard over the page)
function lift(){const e=$('#sheet'),v=window.visualViewport;if(!v||e.hidden||e.className.includes('studio'))return;const gap=$('#app').getBoundingClientRect().bottom-v.offsetTop-v.height,up=typing()&&gap>120?gap:0;
  e.style.setProperty('--kb',up+'px');e.style.setProperty('--room',(up?v.height:$('#app').clientHeight)+'px');e.classList.toggle('kbd',up>0)}
for(const n of['resize','scroll'])window.visualViewport?.addEventListener(n,lift);
addEventListener('focusin',()=>setTimeout(lift,60));addEventListener('focusout',()=>setTimeout(lift,80));
// panels are closed by pulling them down, like in any app
{const e=$('#sheet');let y=null,x=0,d=0,p=null,on=false;
  e.addEventListener('touchstart',v=>{y=null;if(v.touches.length>1||e.className.includes('studio')||e.classList.contains('deaf')||v.target===e||v.target.closest('textarea,input'))return;p=e.firstElementChild;if(!p||p.scrollTop>0)return;y=v.touches[0].clientY;x=v.touches[0].clientX;d=0;on=false},{passive:true});
  e.addEventListener('touchmove',v=>{if(y===null)return;const a=v.touches[0].clientY-y,b=Math.abs(v.touches[0].clientX-x);if(!on){if(Math.abs(a)<8&&b<8)return;if(a<=0||b>a){y=null;return}on=true}v.preventDefault();d=Math.max(0,a);p.style.transition='none';p.style.transform=`translateY(${d}px)`},{passive:false});
  const end=v=>{if(y===null||!on){y=null;return}y=null;on=false;const q=p;if(d>90&&v.type==='touchend'){q.style.transition='transform .18s ease-in';q.style.transform='translateY(110%)';setTimeout(()=>{if(q.isConnected&&!e.hidden)e.click()},still.matches?0:170)}else{q.style.transition='transform .22s ease-out';q.style.transform=''}};
  e.addEventListener('touchend',end);e.addEventListener('touchcancel',end)}
function noteSheet(g,held){hush();const L=[...new Set(CARDS[tab==='saved'?cardOf(g):cur].i.map(x=>x.g))],el=$('#sheet');let born=0;if(!L.includes(g))g=L[0];
  const put=o=>{const y=S.notes[g]||{c:0,n:''};S.notes[g]={c:y.c||0,n:y.n||'',k:y.k||[],...o,t:Date.now()};save()};let adding=false;
  const draw=()=>{const y=S.notes[g]||{c:0,n:''},v=VERSES[g],mine=y.k||[],all=[...new Set([...mine,...allTags().map(x=>x[0])])];el.innerHTML=`<div role="dialog" aria-label="Zvýrazniť a poznámka" class="note">${L.length>1?`<div class="chips">${L.map(x=>`<button data-v="${x}" class="${x===g?'on':''}" aria-pressed="${x===g}" aria-label="Verš ${esc(VERSES[x].n)}">${esc(VERSES[x].n)}</button>`).join('')}</div>`:''}
    <p class="quote">${esc(v.t.replace(/\n/g,' '))}</p><div class="dots">${COLORS.map((c,i)=>`<div class="tw"><button data-c="${i}" class="d${i} ${(y.c||0)===i?'on':''}" aria-label="${c}" aria-pressed="${(y.c||0)===i}"></button>${TIC()}</div>`).join('')}</div>
    <textarea aria-label="Poznámka" maxlength="2000" placeholder="Poznámka k veršu ${esc(BOOKS[v.b].name)} ${v.c+1},${esc(v.n)}">${esc(y.n||'')}</textarea><div class="tags">${all.map(k=>`<button data-k="${esc(k)}" class="${mine.includes(k)?'on':''}" aria-pressed="${mine.includes(k)}">${esc(k)}</button>`).join('')}${adding?'':'<button data-k="" class="new">+ Štítok</button>'}</div>${adding?'<form class="newtag"><input type="text" maxlength="30" enterkeyhint="done" autocomplete="off" placeholder="Napr. modlitba, útecha" aria-label="Názov štítka"><button>Pridať</button></form>':''}<button class="go main" data-a="x">Hotovo</button></div>`;
    el.querySelector('textarea').oninput=e=>put({n:e.target.value});const f=el.querySelector('.newtag');if(f)f.onsubmit=e=>{e.preventDefault();addTag()}};
  const addTag=()=>{const i=el.querySelector('.newtag input'),k=tagsOf([i?.value])[0];adding=false;if(k){const m=S.notes[g]?.k||[],have=allTags().find(x=>norm(x[0])===norm(k));put({k:tagsOf([...m,have?have[0]:k])})}draw()};
  draw();el.className='low';el.hidden=false;anim(el.firstElementChild,[{transform:'translateY(60%)'},{transform:'none'}],260,{easing:'cubic-bezier(.2,.8,.25,1)'});lift();
  // opened by holding: the finger is still down over the panel, so the panel stays deaf until it is lifted
  if(held){el.classList.add('deaf');born=Infinity;const up=()=>{removeEventListener('touchend',up,true);removeEventListener('touchcancel',up,true);born=Date.now();setTimeout(()=>el.classList.remove('deaf'),120)};addEventListener('touchend',up,true);addEventListener('touchcancel',up,true)}
  el.onclick=e=>{if(Date.now()-born<250)return;const d=e.target.dataset;if(e.target===el||d.a==='x'){if(adding)addTag();el.hidden=true;el.innerHTML='';el.className='';redraw();if(tab==='saved')open('saved')}else if('k'in d){if(!d.k){adding=true;draw();el.querySelector('.newtag input').focus()}else{const m=S.notes[g]?.k||[];put({k:m.includes(d.k)?m.filter(x=>x!==d.k):[...m,d.k]});buzz(8);draw()}}else if(d.v){if(adding)addTag();g=+d.v;draw()}else if(d.c){put({c:+d.c});draw();buzz(8);spring(el.querySelector('.dots .on'),.8,1.2)}}}
$('#pen').onclick=()=>{buzz(8);spring($('#pen svg'),.8,1.15);noteSheet(CARDS[cur].i[0].g)};

/* ---------- pages ---------- */
let tab='home',query='',paintJob=0;
const dur=s=>s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h '+(s<36000?Math.round(s%3600/60)+' min':'');
// one missed day does not break the streak, two in a row do
function streak(){let n=0,gap=0;const d=new Date();if(!S.days[iso(d)]?.c)d.setDate(d.getDate()-1);for(;;d.setDate(d.getDate()-1)){if(S.days[iso(d)]?.c){n++;gap=0}else if(++gap>1||!n)return n}}
const word=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;
const GEAR='<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',BACK='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CHEV='<svg class="chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',sub=(t,act,label='Späť')=>`<div class="top sub"><button class="icon" data-${act} aria-label="${label}"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><h1>${t}</h1></div>`;
const row=(d,l,v='')=>`<button data-${d}><span>${l}</span><em>${v}</em>${CHEV}</button>`;
let from='me';
const field_=ph=>`<form class="search" role="search" autocomplete="off" style="margin:4px 0 0"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="q" type="text" inputmode="text" enterkeyhint="search" placeholder="${ph}" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Hľadať"><button type="button" id="qx" aria-label="Vymazať" hidden><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></form>`;
const top_=(t,act,ico,label)=>`<div class="top"><h1>${t}</h1>${act?`<button class="icon" data-${act} aria-label="${label}">${ico}</button>`:''}</div>`;
function open(p,book){const top=tab===p&&(p==='set'||p==='plans')?page.scrollTop:0;if(p==='plans'&&tab!=='plans')from=tab;if(tab==='saved')stop=page.scrollTop;const again=tab===p;if(tab==='toc'&&S.shelf2===2&&!page.hidden)dtop=again?0:page.scrollTop;tab=p;page.querySelectorAll('.tile canvas').forEach(c=>c.width=0);paintJob++;if(p!=='home')hush();
  document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x.dataset.p===(p==='set'||p==='plans'||p==='backup'||p==='about'?'me':p==='grp'?'toc':p)));
  page.hidden=p==='home';if(p==='home'){touched=since=Date.now();setTimeout(resized,0);kick();return}
  let h='';
  if(p==='toc'&&book===undefined)h=field_('Slovo alebo miesto, napr. Jn 3,16')+`<div id="res">${grid()}</div>`;
  if(p==='toc'&&book!==undefined){const b=BOOKS[book],k=CARDS[cur];h=sub(esc(b.name),'back','Všetky knihy')+`<div class="bar g"><i style="width:${part(b)}%"></i></div><p class="lead" style="margin-bottom:22px">${pct(part(b))} prečítané</p><div class="ch">`+b.ch.map((c,i)=>{const p=chPart(c),all=p===1;return`<button class="${all?'done':p?'some':''} ${k.b===book&&k.c===i?'now':''}" data-c="${i}" data-g="${c.v0}" aria-label="${i+1}${all?', prečítaná':p?`, prečítané ${Math.floor(p*100)} %`:''}"><span>${i+1}</span>${S.bm&&S.bm.g>=c.v0&&S.bm.g<c.v1?'<u></u>':''}${p&&!all?`<i style="--p:${Math.max(8,Math.min(94,p*100))}%"></i>`:''}</button>`}).join('')+'</div>'}
  if(p==='saved')h=saved();if(p==='grp'){h=groupPage();setTimeout(drawTiles,0)}if(p==='plans')h=plans();
  if(p==='me')h=me();if(p==='set')h=settings();if(p==='backup')h=backup();if(p==='about')h=about();
  page.innerHTML=h;page.scrollTop=top;if(book!==undefined)tiles(book);const q=$('#q');if(p==='saved'){savedDraw();page.scrollTop=stop;searchBox(q,sq,v=>{sq=v;smax=60;savedDraw()})}else if(q){if(!query&&S.shelf2===2)page.scrollTop=dtop;searchBox(q,query,v=>{query=v;$('#res').innerHTML=v.length<2?grid():find(v)})}}
// plain text field in a form, the same kind as the password field, which types well on the iPhone; it is never redrawn while typing
function searchBox(q,first,show){let t=0,shown=null;const x=$('#qx');
  const run=()=>{clearTimeout(t);const v=q.value.trim();if(v===shown)return;shown=v;show(v)};
  const soon=()=>{x.hidden=!q.value;clearTimeout(t);t=setTimeout(run,180)};
  if(first){q.value=first;x.hidden=false;run()}else shown='';
  for(const n of['input','keyup','change','compositionend'])q.addEventListener(n,soon);
  q.form.onsubmit=e=>{e.preventDefault();run();q.blur()};
  x.onclick=e=>{e.stopPropagation();q.value='';x.hidden=true;run();q.focus()}}
const chPart=c=>{let r=0,l=0;for(let g=c.v0;g<c.v1;g++){l+=VERSES[g].len;if(R[g])r+=VERSES[g].len}return r===l?1:r/l};
/* ---------- saved ----------
   One list of hearts, highlights and notes; every verse is there once. Search, kind, colour and label narrow it together. */
const HEART='<svg class="ho" viewBox="0 0 24 24"><path d="M12 20s-8.500-4.900-8.500-11A4.700 4.700 0 0 1 12 6.200 4.700 4.700 0 0 1 20.500 9c0 6.100-8.500 11-8.500 11z"/></svg>';
let shelf='all',sq='',scol=0,stag='',smax=60,sopen=new Set(),stop=0;
const allTags=()=>{const m=new Map();for(const x of Object.values(S.notes))for(const k of x.k||[])m.set(k,(m.get(k)||0)+1);return[...m].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'sk'))};
function savedAll(){const m=new Map();
  for(const g of marks()){const k=CARDS[cardOf(g)];m.set(g,{g,h:1,c:0,n:'',k:[],t:S.mk[g],ref:refOf(k),text:k.i.map(x=>x.t).join(' ')})}
  for(const[i,x]of Object.entries(S.notes)){if(!x.c&&!x.n&&!x.k?.length)continue;const g=+i,v=VERSES[g],o=m.get(g)||{g,h:0,ref:at_(g),text:v.t,t:0};m.set(g,{...o,c:x.c,n:x.n,k:x.k||[],t:Math.max(o.t,x.t)})}
  return[...m.values()]}
const KIND={all:()=>true,mk:x=>x.h,hl:x=>x.c,no:x=>x.n};
function savedList(){const A=savedAll(),ws=norm(sq).split(/\s+/).filter(Boolean);
  const hit=x=>{if(!ws.length)return true;const v=VERSES[x.g],h=norm(`${x.ref} ${BOOKS[v.b].ab} ${v.c+1},${v.n} ${x.text} ${x.n} ${x.k.join(' ')}`);return ws.every(w=>h.includes(w))};
  return A.filter(x=>KIND[shelf](x)&&(shelf!=='hl'||!scol||x.c===scol)&&(!stag||x.k.includes(stag))&&hit(x))}
function when(t){const d=new Date(t),n=new Date();if(t<15778368e5)return'Staršie';const days=Math.round((new Date(iso(n)+'T12:00')-new Date(iso(d)+'T12:00'))/864e5);
  if(days<=0)return'Dnes';if(days===1)return'Včera';if(days<7)return'Posledných 7 dní';const m=d.toLocaleDateString('sk-SK',{month:'long',year:'numeric'});return m[0].toUpperCase()+m.slice(1)}
const savedRow=x=>`<div class="hitw ${x.c?'c'+x.c:''}"><button class="hit" data-g="${x.g}"><b>${esc(x.ref)}${x.h?HEART:''}</b>${x.n?`<em>${esc(x.n)}</em>`:''}<span>${esc(x.text.replace(/\n/g,' '))}</span>${x.k.length?`<small>${x.k.map(esc).join(', ')}</small>`:''}</button><button class="more" data-ed="${x.g}" aria-label="Upraviť ${esc(x.ref)}"><svg viewBox="0 0 24 24"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg></button></div>`;
function savedRes(){const A=savedAll(),n=k=>A.filter(KIND[k]).length,L=savedList(),T=allTags(),plain_=!sq&&!stag&&shelf==='all';if(stag&&!T.some(x=>x[0]===stag)){stag='';return savedRes()}
  if(!A.length)return bmRow()+`<p class="empty" style="margin-top:22px">Zatiaľ tu nič nemáš. Keď ťa niečo zaujme, ťukni na text dvakrát. Podržaním verša ho zvýrazníš, pridáš poznámku alebo štítok.</p>`;
  const chip=(k,v,l,c,on)=>`<button data-${k}="${esc(v)}" class="${on?'on':''}" aria-pressed="${on}">${l}${c===''?'':` <i>${nf(c)}</i>`}</button>`;
  let h=(plain_?bmRow():'')+`<div class="fil">${[['all','Všetko'],['mk','Srdiečka'],['hl','Zvýraznené'],['no','Poznámky']].map(([k,l])=>chip('shelf',k,l,n(k),shelf===k)).join('')}</div>`;
  if(shelf==='hl')h+=`<div class="fil cols">${[0,1,2,3,4].map(c=>`<button data-scol="${c}" class="${c?'h'+c:'any'} ${scol===c?'on':''}" aria-pressed="${scol===c}" aria-label="${c?COLORS[c]:'Všetky farby'}">${c?'':'Všetky'}</button>`).join('')}</div>`;
  if(T.length)h+=`<div class="fil lab">${T.map(([k,c])=>chip('stag',k,esc(k),c,stag===k)).join('')}</div>`;
  h+=`<div class="srt"><span>${nf(L.length)} ${word(L.length,'položka','položky','položiek')}</span><button data-ssort>${S.ssort==='new'?'Od najnovších':'Podľa knihy'}<svg viewBox="0 0 24 24"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg></button></div>`;
  if(!L.length)return h+`<p class="empty">Nič tu nesedí. Skús iné slovo alebo zruš filter.</p>${plain_?'':'<button class="go" data-sclear>Zrušiť filtre</button>'}`;
  if(S.ssort==='book'){L.sort((a,b)=>a.g-b.g);const by=new Map();for(const x of L){const b=VERSES[x.g].b;by.has(b)?by.get(b).push(x):by.set(b,[x])}
    // many items: books stay folded and serve as an index
    const fold=L.length>25&&by.size>1&&!sq;for(const[b,X]of by){const on=!fold||sopen.has(b);h+=(fold?`<button class="bk ${on?'on':''}" data-sbook="${b}" aria-expanded="${on}"><span>${esc(BOOKS[b].name)}</span><i>${X.length}</i>${CHEV}</button>`:`<h4>${esc(BOOKS[b].name)}</h4>`)+(on?X.map(savedRow).join(''):'')}return h}
  L.sort((a,b)=>b.t-a.t||a.g-b.g);let was='';for(const x of L.slice(0,smax)){const w=when(x.t);if(w!==was)h+=`<h4>${was=w}</h4>`;h+=savedRow(x)}
  return h+(L.length>smax?`<button class="go" data-smore>Zobraziť ďalšie</button>`:'')}
const savedDraw=()=>{const X=[...page.querySelectorAll('.fil')].map(e=>e.scrollLeft);$('#res').innerHTML=savedRes();page.querySelectorAll('.fil').forEach((e,i)=>e.scrollLeft=X[i]||0)};
const saved=()=>top_('Uložené')+field_('Hľadať v uložených')+'<div id="res"></div>';
function plans(){const item=id=>{const P=PLANS[id],st=S.plans[id],on=S.plan===id,len=schedule(id).flat().reduce((s,c)=>s+c.len,0),end=st&&st.day>=P.days;
    return`<button data-plan="${id}" class="${on?'on':''}" aria-pressed="${on}"><i></i><span><b>${P.name}</b><small>${P.about} Asi ${mins(len/P.days)} denne.</small>${st&&st.day?`<small class="n">${end?'Dokončený':`Prečítané dni: ${st.day} z ${P.days}`}</small>`:''}</span></button>`};
  return sub('Plán čítania','from')+`<div class="pick"><button data-plan="" class="${S.plan?'':'on'}" aria-pressed="${!S.plan}"><i></i><span><b>Voľné čítanie</b><small>Čítaš, čo chceš, bez denného rozpisu.</small></span></button>${Object.keys(PLANS).map(item).join('')}</div>
  <button class="go main" data-start>${S.plan?'Čítať dnešnú časť':'Čítať'}</button><p class="empty" style="margin-top:14px">Plán môžeš kedykoľvek zmeniť, postup v každom ti ostane. Vynechaný deň nedobiehaš.</p>`}
// finished chapters light up with their picture
function tiles(b){if(S.bg==='off')return;const job=paintJob,L=[...page.querySelectorAll('.ch .done,.ch .some')];(function next(){if(job!==paintJob)return;for(const e of L.splice(0,5)){const c=document.createElement('canvas');e.prepend(c);e.classList.add('lit');paint(c,b,+e.dataset.c,220,176,.75)(2)}if(L.length)requestAnimationFrame(next)})()}
const bmRow=()=>bmCard()<0?'':`<div class="list bmrow"><button data-bm><i></i><span>Záložka</span><em>${esc(at_(S.bm.g))}</em>${CHEV}</button></div>`;
/* ---------- discover ---------- */
const dayVerse=()=>{const L=window.TOPICS.flatMap((t,i)=>topicOf(i).V).filter(([a,z])=>/[.!?][“”]?$/.test(VERSES[z].t.trim())&&VERSES.slice(a,z+1).reduce((s,v)=>s+v.len,0)<=250),d=Math.floor((new Date(iso()+'T12:00')-new Date('2026-01-01T12:00'))/864e5);return L[((d*37)%L.length+L.length)%L.length]};
const pics=g=>{const v=VERSES[g];return`data-pb="${v.b}" data-pc="${v.c}"`};
let dgroup='',dtop=0;
const topicsRow=k=>`<div class="rowx two2">${window.TOPICS.map((t,i)=>t[3]!==k?'':`<button class="tile" data-topic="${i}" data-pk="${t[1]}" data-ps="${i+200}"><b>${t[0]}</b></button>`).join('')}</div>`;
const CHECK='<svg class="ok" viewBox="0 0 24 24" aria-label="prečítané"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>';
function groupRow(k){const L=groupOf(k).map(storyOf),n=L.filter(storyDone).length,t=window.GROUPS.find(x=>x[0]===k);
  return`<div class="hx"><h4>${t[1]}</h4><button data-all="${k}">${n?`${n} z ${L.length}`:`Všetky (${L.length})`}${CHEV}</button></div><div class="rowx">${L.map(x=>`<button class="tile poster" data-story="${x.i}" data-pk="${window.STORIES[x.i][3]}" data-ps="${x.i+1}">${storyDone(x)?CHECK:''}<b>${esc(x.name)}</b><small>${mins(x.len)}</small></button>`).join('')}</div>`}
const groupPage=()=>{const L=groupOf(dgroup).map(storyOf),t=window.GROUPS.find(x=>x[0]===dgroup);return sub(t[1],'back','Späť na Objav')+`<p class="lead" style="margin:0 0 8px">Prečítané ${L.filter(storyDone).length} z ${L.length}</p>`+L.map(x=>`<button class="story" data-story="${x.i}"><span class="tile" data-pk="${window.STORIES[x.i][3]}" data-ps="${x.i+1}"></span><span><b>${esc(x.name)}</b><small>${esc(at_(x.V[0][0]))}, ${mins(x.len)}</small></span>${storyDone(x)?CHECK:CHEV}</button>`).join('')};
function discover(){const[d,z]=dayVerse(),v=VERSES[z],text=VERSES.slice(d,z+1).map(x=>x.t.replace(/\n/g,' ')).join(' ');
  return`<button class="tile day" data-visit="${d}" ${pics(d)}><small>Verš na dnes</small><p>${esc(text)}</p><b>${esc(at_(d))}${z>d?'–'+esc(v.n):''}</b></button>
  <div class="list" style="margin-top:12px"><button data-any><svg viewBox="0 0 24 24" class="dice"><path d="M4 7h3.500c5 0 4 10 9 10H20M4 17h3.500c1.700 0 2.700-1.100 3.400-2.500M13.500 9.500C14.200 8 15 7 16.500 7H20M17.500 4.500 20 7l-2.500 2.500M17.500 14.500 20 17l-2.500 2.500"/></svg><span>Prekvap ma</span><em>Niečo, čo si ešte nečítal</em></button></div>
  <h4>Čo práve prežívaš</h4>${topicsRow('f')}${groupRow('sz')}${groupRow('jz')}${groupRow('pd')}<h4>O čom chceš čítať</h4>${topicsRow('t')}${groupRow('zz')}${groupRow('ps')}${groupRow('kp')}${groupRow('ck')}
  <h4>Mimo Biblie</h4>${BOOKS.map((b,i)=>inB(b)?'':`<button class="story" data-b="${i}"><span class="tile" data-pk="hviezdy" data-ps="300"></span><span><b>Kniha Enocha</b><small>Starý židovský apokryf, ${b.ch.length} kapitol${b.read?`, ${pct(part(b))}`:''}</small></span>${CHEV}</button>`).join('')}
  <h4>Plány čítania</h4><div class="rowx">${Object.entries(PLANS).map(([id,P])=>{const st=S.plans[id];return`<button class="pcard ${S.plan===id?'on':''}" data-plans><b>${P.name}</b><span>${S.plan===id?`Čítaš, deň ${Math.min(P.days,(st?.day||0)+1)}`:st?.day?`Prečítané dni: ${st.day}`:`Asi ${mins(schedule(id).flat().reduce((s,c)=>s+c.len,0)/P.days)} denne`}</span></button>`}).join('')}</div>`}
function surprise(){const all=window.STORIES.map((_,i)=>i).filter(i=>window.STORIES[i][2]!=='ps'),L=all.filter(i=>!storyDone(storyOf(i))),P=L.length?L:all;dgroup='';goSet(storyOf(P[Math.floor(Math.random()*P.length)]))}
// pictures of the tiles, only for those near the screen
function drawTiles(){if(S.bg==='off'||!window.IntersectionObserver)return;const job=paintJob,o=new IntersectionObserver(E=>{for(const e of E){if(!e.isIntersecting)continue;o.unobserve(e.target);if(job!==paintJob)return o.disconnect();requestAnimationFrame(()=>{const t=e.target,w=t.clientWidth,h=t.clientHeight;if(!t.isConnected||!w)return;const c=document.createElement('canvas');t.prepend(c);t.classList.add('lit');const z=1.5;
      if(t.dataset.pk){c.width=w*z;c.height=h*z;const x=c.getContext('2d');if(!x)return;x.scale(z,z);try{ART.scene(Math.max(0,ART.names.indexOf(norm(t.dataset.pk))),(+t.dataset.ps||0)*97+7,w,h)(x,2)}catch(e){}}else paint(c,+t.dataset.pb,+t.dataset.pc,w,h,z)(2)})}},{root:page,rootMargin:'120px'});
  page.querySelectorAll('.tile').forEach(t=>o.observe(t))}
const grid=()=>{const t=S.shelf2,g=S.last[t],tabs=seg('part',[[2,'Objav'],[0,'Starý zákon'],[1,'Nový zákon']],t);setTimeout(drawTiles,0);if(t===2)return`<div style="margin-top:14px">${tabs}</div>${discover()}`;
  return`<div style="margin-top:14px">${tabs}</div><div style="margin-top:14px">${bmRow()}</div>${g>=0?`<div class="list"><button data-own="${g}"><span>Pokračovať</span><em>${esc(BOOKS[VERSES[g].b].name)} ${VERSES[g].c+1}</em>${CHEV}</button></div>`:''}<div class="books">`+BOOKS.map((b,i)=>b.t!==t?'':`<button data-b="${i}"><span class="ring" style="--p:${part(b)}%"><b>${b.ab}</b></span>${b.name}</button>`).join('')+'</div>'+(t?'':'<h4>Mimo Biblie</h4><div class="books">'+BOOKS.map((b,i)=>b.t!==2?'':`<button data-b="${i}"><span class="ring" style="--p:${part(b)}%"><b>${b.ab}</b></span>${b.name}</button>`).join('')+'</div>')};
function today_(){const P=PLANS[S.plan],st=P&&(S.plans[S.plan]||{day:0,on:''});if(!P)return`<div class="list" style="margin-top:22px">${row('plans','Plán čítania','Voľné čítanie')}</div>`;
  const end=st.day>=P.days,done=st.on===iso();
  return`<div class="plan on"><div class="br"><h3>${P.name}</h3><span>${end?'Hotovo':`Deň ${st.day+1} z ${P.days}`}</span></div><div class="bar g"><i style="width:${100*st.day/P.days}%"></i></div><p>${end?'Plán máš dočítaný.':`${done?'Dnes hotovo. Zajtra':'Dnes'}: ${esc(listOf(schedule(S.plan)[st.day]))}`}</p><div class="two"><button class="btn main" data-today>${end||done?'Otvoriť':'Čítať'}</button><button class="btn" data-plans>Zmeniť plán</button></div></div>`}
function me(){const p=sumPart(),d=S.days[iso()]||{c:0,s:0,n:0},rc=p/100*TOTAL,cs=Object.values(S.days).reduce((a,x)=>a+x.c,0),speed=S.sec>600&&cs?Math.max(6,Math.min(35,cs/S.sec)):15,left=(TOTAL-rc)/speed,days=Math.ceil(left/(S.goal*60)),end=new Date();end.setDate(end.getDate()+days);
  const wk=[...Array(7)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-6+i);return{l:['Ne','Po','Ut','St','Št','Pi','So'][x.getDay()],s:S.days[iso(x)]?.s||0,now:i===6}}),max=Math.max(S.goal*60,...wk.map(x=>x.s)),n=streak(),g=S.goal*60;
  return top_('Môj pokrok','set',GEAR,'Nastavenia')+`<div class="huge">${pct(p)}</div><p class="lead">${p>=100?'Prečítal si celú Bibliu.':`Pri ${S.goal} minútach denne dočítaš v ${end.toLocaleDateString('sk-SK',{month:'long',year:'numeric'}).replace(/^(\S+)/,m=>({január:'januári',február:'februári',marec:'marci',apríl:'apríli',máj:'máji',jún:'júni',júl:'júli',august:'auguste',september:'septembri',október:'októbri',november:'novembri',december:'decembri'}[m]||m))}. Zostáva asi ${Math.round(left/3600)} h.`}</p>
  ${today_()}
  <div class="br"><span>Dnes</span><span>${dur(d.s)} z ${S.goal} min</span></div><div class="bar g"><i style="width:${Math.min(100,100*d.s/g)}%"></i></div>
  <div class="three"><div><b>${nf(n)}</b><span>${word(n,'deň','dni','dní')} v rade</span></div><div><b>${nf(nBib)}</b><span>z ${nf(NVB)} veršov</span></div><div><b>${nf(S.scrolls)}</b><span>${word(S.scrolls,'scroll','scrolly','scrollov')}</span></div></div>
  <h4>Posledných 7 dní</h4><div class="week">${wk.map(x=>`<div class="${x.s>=g?'ok':''} ${x.now?'now':''}">${x.s>=30?Math.max(1,Math.round(x.s/60)):''}<i style="height:${66*x.s/max}px"></i>${x.l}</div>`).join('')}</div>
  <h4>Celá Biblia</h4>${[0,1].map(t=>`<div class="br"><span>${t?'Nový':'Starý'} zákon</span><span>${pct(sumPart(t))}</span></div><div class="bar"><i style="width:${sumPart(t)}%"></i></div>`).join('')}
  <div class="br"><span>Čas čítania spolu</span><span>${dur(S.sec)}</span></div>`}
const seg=(k,o,v)=>`<div class="seg">${o.map(([a,l])=>`<button class="${a===v?'on':''}" aria-pressed="${a===v}" data-${k}="${a}">${l}</button>`).join('')}</div>`;
const settings=()=>sub('Nastavenia','me')+`<h4>Čítanie</h4><div class="list">${row('plans','Plán čítania',S.plan?esc(PLANS[S.plan].name):'Voľné čítanie')}</div><h4>Denný cieľ</h4>${seg('goal',[[5,'5 min'],[10,'10 min'],[15,'15 min'],[20,'20 min'],[30,'30 min']],S.goal)}<h4>Prehrávanie</h4>${seg('auto',[['scroll','Len posúvať'],['voice','Čítať nahlas']],S.auto)}<div style="margin-top:8px">${seg('pace',[[11,'Pomaly'],[15,'Normálne'],[20,'Rýchlo']],S.pace)}</div>${Lili&&S.auto==='voice'&&!liliHere?`<div class="list" style="margin-top:8px"><button data-lili><span>${Lili.state==='loading'?'Sťahujem':'Stiahnuť hlas Lili'}</span><em>${Math.round(Lili.total/1e6)} MB</em></button></div>`:''}<p class="empty" style="margin-top:10px">${S.auto==='voice'&&Lili?'Hlas Lili počíta priamo tvoj telefón. Stiahne sa raz, potom číta aj bez internetu.':S.auto==='voice'?'Karty číta hlas telefónu. Ak nič nepočuješ, vypni tichý režim a pridaj hlasitosť.':'Tlačidlo prehrávania posúva karty samo podľa dĺžky textu.'}</p><h4>Vzhľad</h4>${seg('th',[['dark','Tmavý'],['light','Svetlý'],['auto','Podľa telefónu']],S.theme)}
  ${canBuzz||canTic?`<h4>Vibrácie</h4>${seg('hap',[[1,'Zapnuté'],[0,'Vypnuté']],S.hap)}`:''}<h4>Obrazy kapitol</h4>${seg('bg',[['all','Všade'],['open','Na začiatku'],['off','Vypnuté']],S.bg)}<p class="empty" style="margin-top:10px">Každá kapitola má vlastný obraz podľa toho, o čom sa v nej píše.</p>
  <h4>Veľkosť písma</h4>${seg('fs',[[18,'Malé'],[22,'Stredné'],[25,'Veľké'],[29,'Najväčšie']],S.fs)}
  <h4>Údaje</h4><div class="list">${row('backup','Záloha a prenos postupu')}</div>
  <h4>Informácie</h4><div class="list">${row('about','O aplikácii a zdroje')}</div>`;
const MIT='Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';
const about=()=>sub('O aplikácii a zdroje','set')+`<div class="legal"><h4>Text Biblie</h4><p>Sväté písmo Starého i Nového zákona, katolícky preklad. Slovenský ústav svätého Cyrila a Metoda, Rím 1995.</p><p>Preklad podľa vydaní Spolku svätého Vojtecha v Trnave: Starý zákon z roku 1955, Nový zákon z roku 1986.</p><p>Preklad je chránený autorským právom a práva patria ich držiteľom. V appke slúži na osobné čítanie, nie na ďalšie šírenie.</p><p>Text je prevedený z PDF. Opravené sú zjavné preklepy, úvodzovky a číslovanie, niektoré čísla veršov chýbajú. Poznámky z tlačeného vydania tu nie sú. Presné znenie na citovanie over v tlačenom vydaní.</p>
  <h4>Kniha Enocha</h4><p>Slovenský preklad anglického vydania, ktoré pripravil R. H. Charles (1855 – 1931). Autor slovenského prekladu nie je v zdroji uvedený. Opravených je päť zjavných chýb prekladu.</p><p>Kniha nepatrí do katolíckej Biblie, preto sa neráta do jej percent.</p>
  <h4>Úvody, témy a príbehy</h4><p>Úvody ku knihám, výber tém a názvy príbehov vznikli s pomocou umelej inteligencie (Claude) a neprešli odbornou kontrolou. Nie sú súčasťou Svätého písma ani výkladom Cirkvi.</p>
  <h4>Obrazy a ikona</h4><p>Obrazy ku kapitolám kreslí priamo kód appky. Nie sú to fotografie ani diela iných autorov.</p>
  ${Lili?`<h4>Hlas Lili</h4><p>Model Piper sk_SK-lili-medium, projekt Rhasspy, licencia MIT. Nahrávky hlasu: Nabu Casa, CC0. Zvuk počíta ONNX Runtime Web 1.18.0, © Microsoft Corporation, licencia MIT.</p><details><summary>Znenie licencie MIT</summary><p lang="en">${esc(MIT)}</p></details>`:''}
  <h4>Súkromie</h4><p>${Lili?'Postup, srdiečka, poznámky aj záložka sú uložené len v tomto zariadení. Appka nemá účty, reklamy ani meranie návštevnosti. Web beží na službe GitHub Pages, ktorá ako každý hosting vidí IP adresu pri načítaní stránky.':`Postup je ${cloud}. Appka nemá reklamy ani meranie návštevnosti.`}</p>
  <h4>Upozornenie</h4><p>Súkromná nekomerčná appka. Nie je to oficiálna aplikácia Cirkvi ani vydavateľa prekladu a používa sa bez záruky.</p>
  <p>Vytvoril Róbert Smrek. Verzia 24, december 2026.</p></div>`;
const backup=()=>sub('Záloha','set')+`<p class="empty">Postup je ${cloud}. V zálohe je všetko: čo si prečítal, srdiečka, poznámky, záložka aj nastavenia.</p>
  <button class="go main" data-fsave>Uložiť zálohu do súboru</button><button class="go" data-fload>Obnoviť zo súboru</button><input id="bf" type="file" hidden aria-label="Súbor zálohy">
  <p class="empty" style="margin-top:14px">Obnova neuberie nič z toho, čo už máš prečítané. Miesto čítania a nastavenia prevezme zo zálohy.</p>
  <h4>Bez súboru</h4><textarea id="bk" aria-label="Text zálohy" placeholder="Sem vlož text zálohy" style="margin-top:0"></textarea><div class="seg act"><button data-ex>Kopírovať zálohu</button><button data-im>Obnoviť z textu</button></div>`;
// backup file: Claude's own saving in the artifact, the share sheet on a phone ("Save to Files"), else a normal download
let saver=null;(async()=>{try{saver=await window.claude?.use('downloads')||null}catch(e){}})();
async function saveFile(){const name=`biblia-zaloha-${iso()}.json`,text=pack();
  try{if(saver){await saver.save({filename:name,data:text});return toast('Záloha je uložená')}
    const f=new File([text],name,{type:'application/json'});let can=false;try{can=navigator.maxTouchPoints>0&&!!navigator.canShare?.({files:[f]})}catch(e){}
    if(can)try{await navigator.share({files:[f]});return toast('Záloha je hotová')}catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);toast('Záloha sa ukladá do stiahnutých súborov')
  }catch(e){toast('Súbor sa neuložil, skús kopírovať text')}}
function restore(text){let o;try{o=JSON.parse(String(text).replace(/^\uFEFF/,''));if(!o||typeof o.read!=='string')throw 0}catch(e){return toast('Toto nie je platná záloha')}
  o.ts=Date.now()+1;merge(o);guess();save(true);look();open('home');resume();toast('Postup je obnovený')}
page.addEventListener('change',e=>{if(e.target.id!=='bf')return;const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>2e7)return toast('Toto nie je platná záloha');f.text().then(restore,()=>toast('Súbor sa nedá prečítať'))});

// search ignores diacritics and letter case
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const IDX=[];
const index=n=>{while(IDX.length<Math.min(n,NV))IDX.push(norm(VERSES[IDX.length].t).replace(/\n/g,' '))};
setTimeout(function warm(){index(IDX.length+1200);if(IDX.length<NV)setTimeout(warm,60)},2500);

function find(q){const n=norm(q),m=n.match(/^(\d?)\.?\s*([a-z][a-z ]*?)\.?\s*(\d+)?(?:\s*[,.:\s]\s*(\d+))?$/);let h='',hits=0;
  if(m){const key=(m[1]+m[2].replace(/ /g,'')).replace(/^(kniha)?h?enoch(a|ova)?$/,'enoch'),b=BOOKS.find(b=>norm(b.ab)===key)||(key.length>2&&BOOKS.find(b=>norm(b.name).replace(/[. ]/g,'').startsWith(key)));
    if(b){const c=b.ch[(+m[3]||1)-1];if(c){let g=c.v0;if(m[4])while(g<c.v1-1&&parseInt(VERSES[g+1].n)<=+m[4])g++;h+=`<button class="hit" data-g="${g}"><b>${esc(b.name)} ${VERSES[g].c+1},${esc(VERSES[g].n)}</b><span>${esc(VERSES[g].t)}</span></button>`}else return`<p class="empty" style="margin-top:24px">${esc(b.name)} má len ${b.ch.length} ${word(b.ch.length,'kapitolu','kapitoly','kapitol')}.</p>`}}
  if(n.length>2){const T=window.TOPICS.map((t,i)=>[t[0],'topic',i,'Téma']).concat(window.STORIES.map((t,i)=>[t[0],'story',i,window.GROUPS.find(g=>g[0]===t[2])[2]])).filter(x=>norm(x[0]).split(' ').some(w=>w.startsWith(n))||norm(x[0]).startsWith(n));if(T.length)h+=`<div class="list" style="margin-top:14px">${T.map(x=>`<button data-${x[1]}="${x[2]}"><span>${x[0]}</span><em>${x[3]}</em>${CHEV}</button>`).join('')}</div>`}
  index(NV);let list='';const ws=n.split(/\s+/),exact=IDX.some(t=>t.includes(n)),key=exact?n:ws.reduce((a,b)=>b.length>a.length?b:a);
  for(let g=0;g<NV;g++){const at=IDX[g].indexOf(key);if(at<0||(!exact&&!ws.every(w=>IDX[g].includes(w))))continue;if(++hits>60)continue;const v=VERSES[g],a=Math.max(0,at-50);
    list+=`<button class="hit" data-g="${g}"><b>${esc(BOOKS[v.b].name)} ${v.c+1},${esc(v.n)}</b><span>${a?'…':''}${esc(v.t.slice(a,at))}<mark>${esc(v.t.slice(at,at+key.length))}</mark>${esc(v.t.slice(at+key.length))}</span></button>`}
  return h+(hits?`<h4>${nf(hits)} ${word(hits,'verš','verše','veršov')}${hits>60?', prvých 60':''}</h4>`+list:h?'':'<p class="empty" style="margin-top:24px">Nič som nenašiel. Skús kratšie slovo alebo jeho začiatok.</p>')}
page.onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if('b'in d)open('toc',+d.b);else if('back'in d)open('toc');else if('set'in d)open('set');else if('me'in d)open('me');
  else if('plans'in d)open('plans');else if('backup'in d)open('backup');else if('about'in d)open('about');else if('lili'in d)getLili(t);else if('from'in d){const f=from;open(['set','home'].includes(f)?f:'me')}
  else if(d.part){S.shelf2=+d.part;save();$('#res').innerHTML=grid()}else if(d.topic){dgroup='';goSet(topicOf(+d.topic))}else if(d.story){if(tab!=='grp')dgroup='';goSet(storyOf(+d.story))}else if(d.all){dgroup=d.all;open('grp')}else if('any'in d)surprise();else if(d.visit)jump(+d.visit);else if(d.shelf){shelf=d.shelf;scol=0;smax=60;savedDraw()}
  else if('scol'in d){scol=+d.scol;smax=60;savedDraw()}else if('stag'in d){stag=stag===d.stag?'':d.stag;smax=60;savedDraw()}
  else if('ssort'in d){S.ssort=S.ssort==='new'?'book':'new';save();savedDraw()}else if('sbook'in d){const b=+d.sbook;sopen.has(b)?sopen.delete(b):sopen.add(b);savedDraw()}
  else if('smore'in d){smax+=100;savedDraw()}else if('sclear'in d){sq=stag='';shelf='all';scol=0;$('#q').value='';$('#qx').hidden=true;stop=0;page.scrollTop=0;savedDraw()}
  else if('ed'in d)noteSheet(+d.ed)
  else if('plan'in d){const id=d.plan,st=S.plans[id];if(id&&(!st||(st.day>=PLANS[id].days&&S.plan!==id)))S.plans[id]={day:0,on:'',at:0};const was=S.plan;S.plan=id;ahead=false;save();if(was!==id){if(id)goPlan();else go(freeSpot())}open('plans')}
  else if('start'in d||'today'in d){open('home');if(S.plan&&(mode!=='plan'||'today'in d))goPlan()}
  else if('own'in d)jump(+d.own,'',false,'own');else if('bm'in d)toMark();else if('c'in d){const c=BOOKS[VERSES[+d.g].b].ch[+d.c],p=chPart(c);if(S.bm&&S.bm.g>=c.v0&&S.bm.g<c.v1){toast('Otvorené na záložke');return toMark()}let g=c.v0;if(p&&p<1){if(S.rd>=c.v0&&S.rd<c.v1)g=S.rd;while(g<c.v1&&R[g])g++;if(g===c.v1){g=c.v0;while(R[g])g++}if(g>c.v0&&cardOf(g)!==cardOf(c.v0))toast('Pokračuješ tam, kde si skončil')}jump(g,'',false,'ch')}
  else if('g'in d)jump(+d.g)
  else if(d.bg){S.bg=d.bg;save();redraw();open('set')}
  else if(d.auto){S.auto=d.auto;if(d.auto==='voice'&&!Lili)sample();else quiet();save();open('set')}
  else if(d.pace){S.pace=+d.pace;save();open('set')}
  else if(d.hap){S.hap=+d.hap;save();buzz();open('set')}
  else if(d.goal){S.goal=+d.goal;save();open('set')}
  else if(d.fs){S.fs=+d.fs;look();redraw();save();open('set')}
  else if(d.th){S.theme=d.th;look();save();open('set')}
  else if('ex'in d){const a=$('#bk');a.value=pack();a.select();navigator.clipboard?.writeText(a.value).then(()=>toast('Záloha je skopírovaná'),()=>toast('Text zálohy si skopíruj ručne'))}
  else if('im'in d)restore($('#bk').value);else if('fsave'in d)saveFile();else if('fload'in d)$('#bf').click()};
document.querySelectorAll('nav button').forEach(x=>x.onclick=()=>{if(!x.classList.contains('on'))spring(x.querySelector('svg'),.8,1.14);open(x.dataset.p)});
// an iPhone home-screen app reports a height without the status bar, which left an empty strip under the tab bar
function tall(){const r=document.documentElement,on=navigator.standalone===true;r.classList.toggle('alone',on);if(!on||typing())return;const up=innerHeight>=innerWidth,full=up?Math.max(screen.height,screen.width):Math.min(screen.height,screen.width),gap=full-innerHeight;r.style.setProperty('--full',(gap>0&&gap<100?full:innerHeight)+'px')}
tall();addEventListener('resize',tall);addEventListener('focusout',()=>setTimeout(()=>{if(!typing()){scrollTo(0,0);tall();resized()}},60));addEventListener('orientationchange',()=>setTimeout(tall,300));
const mq=matchMedia('(prefers-color-scheme:light)');mq.addEventListener?.('change',()=>look());
function look(){const r=document.documentElement;r.style.setProperty('--fs',S.fs+'px');const l=S.theme==='light'||(S.theme==='auto'&&mq.matches);r.dataset.theme=l?'light':'dark';if(ART.light!==l){ART.light=l;redraw()}}
document.documentElement.classList.remove('boot');started=true;look();open('home');resume();
if(pos<0)setTimeout(resized,300);
