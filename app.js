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
const NV=VERSES.length,NT=BOOKS.findIndex(b=>b.t===1);
BOOKS.forEach(b=>{b.len=0;for(let i=b.v0;i<b.v1;i++)b.len+=VERSES[i].len;b.read=0});
const TOTAL=BOOKS.reduce((s,b)=>s+b.len,0);
const cardOf=g=>{let a=0,z=CARDS.length-1;while(a<z){const m=a+z>>1;CARDS[m].i.at(-1).g>=g?z=m:a=m+1}return a};
const refOf=k=>{const a=VERSES[k.i[0].g].n,z=VERSES[k.i.at(-1).g].n;return`${BOOKS[k.b].name} ${k.c+1},${a}${z!==a?'–'+z:''}`};

/* ---------- reading plans ---------- */
const chaps=f=>BOOKS.flatMap((b,bi)=>f(b,bi)?b.ch.map((c,ci)=>({b:bi,c:ci,len:VERSES.slice(c.v0,c.v1).reduce((s,v)=>s+v.len,0)})):[]);
const PSALMS=BOOKS.findIndex(b=>b.ab==='Ž'),PROV=PSALMS+1;
const PLANS={
  rok:{name:'Celá Biblia za rok',days:365,about:'Každý deň kúsok Starého zákona, k tomu žalm alebo Nový zákon.',tracks:()=>[chaps((b,i)=>!b.t&&i!==PSALMS),chaps((b,i)=>i===PSALMS),chaps(b=>b.t)]},
  evanjelia:{name:'Evanjeliá za 30 dní',days:30,about:'Matúš, Marek, Lukáš a Ján. Najlepší začiatok.',tracks:()=>[chaps((b,i)=>i>=NT&&i<NT+4)]},
  nz:{name:'Nový zákon za 90 dní',days:90,about:'Od Matúša po Zjavenie.',tracks:()=>[chaps(b=>b.t)]},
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
const S={v:0,last:[0,-1],read:'',scrolls:0,sec:0,days:{},mk:{},fs:22,theme:'dark',bg:'all',goal:10,plan:'',plans:{},notes:{},doneOn:'',auto:'scroll',pace:15,ts:0,ver:2};
// text fixes removed a few bogus verses, so positions saved by version 1 are shifted
const GONE=window.GONE||[],shift=g=>g-GONE.filter(x=>x<g).length;
const isMarked=g=>S.mk[g]>0,marks=()=>Object.keys(S.mk).filter(isMarked).map(Number).sort((a,b)=>S.mk[b]-S.mk[a]);
const R=new Uint8Array(NV);let nRead=0;
const setRead=g=>{if(R[g])return 0;R[g]=1;nRead++;BOOKS[VERSES[g].b].read+=VERSES[g].len;return VERSES[g].len};
const enc=()=>{const o=[];for(let i=0;i<NV;i++)if(R[i]){let j=i;while(R[j+1])j++;o.push(i+'-'+j);i=j}return o.join(',')};
const dec=(s,f)=>String(s||'').split(',').forEach(x=>{const[a,b]=x.split('-').map(n=>f(+n));if(x&&a>=0&&b<NV)for(let i=a;i<=b;i++)setRead(i)});
// two devices: what was read is united, counters keep the higher value, position follows the newer device
function merge(o){
  if(!o||typeof o!=='object')return;
  const f=o.ver>=2?g=>g:shift;dec(o.read,f);
  const mk=o.mk||Object.fromEntries((Array.isArray(o.marks)?o.marks:[]).map((g,i)=>[f(g),Math.max(1,(+o.ts||0)-1000)+i]));
  for(const[g,t]of Object.entries(mk))if(+g>=0&&+g<NV&&Number.isFinite(t)&&Math.abs(t)>Math.abs(S.mk[g]||0))S.mk[g]=t; // negative time = removed
  S.scrolls=Math.max(S.scrolls,+o.scrolls||0);S.sec=Math.max(S.sec,+o.sec||0);
  for(const[d,x]of Object.entries(o.days||{})){const y=S.days[d]||{c:0,s:0,n:0};S.days[d]={v:Math.max(y.v||0,+x.v||0),c:Math.max(y.c,+x.c||0),s:Math.max(y.s,+x.s||0),n:Math.max(y.n,+x.n||0)}}
  for(const[id,p]of Object.entries(o.plans||{})){const y=S.plans[id];if(PLANS[id]&&(!y||p.day>y.day||(p.day===y.day&&(+o.ts||0)>S.ts)))S.plans[id]={day:+p.day||0,on:String(p.on||''),at:+p.at||0}}
  for(const[g,x]of Object.entries(o.notes||{}))if(+g>=0&&+g<NV&&(+x.t||0)>(S.notes[g]?.t||0))S.notes[g]={c:+x.c||0,n:String(x.n||'').slice(0,2000),t:+x.t}; // empty note = removed
  if(o.doneOn>S.doneOn)S.doneOn=String(o.doneOn);
  if((+o.ts||0)>S.ts){if('plan'in o)S.plan=PLANS[o.plan]?o.plan:'';const ok={fs:x=>x>=16&&x<=30,goal:x=>x>=1&&x<=240,theme:x=>['dark','light','auto'].includes(x),bg:x=>['all','open','off'].includes(x),auto:x=>['scroll','voice'].includes(x),pace:x=>x>=5&&x<=40,hint:x=>x===1};for(const k in ok)if(ok[k](o[k]))S[k]=o[k];
    const v=f(+o.v);if(v>=0&&v<NV)S.v=v;if(Array.isArray(o.last))S.last=o.last.map(g=>g>=0&&g<NV?f(g):-1);S.ts=Math.min(+o.ts,Date.now()+864e5);return true}}
try{merge(JSON.parse(localStorage.getItem(KEY)))}catch(e){}
let ref=null,timer=0,dirty=false,busy=false,cloud='len v tomto zariadení',pulled=0;
const pack=()=>JSON.stringify({...S,sec:Math.round(S.sec),read:enc()});
function local(){try{localStorage.setItem(KEY,pack())}catch(e){}}
function save(now){S.ts=Date.now();dirty=true;if(now){local();push()}else if(!timer)timer=setTimeout(()=>{timer=0;local();push()},5000)}
async function push(){if(!ref||!dirty||busy)return;busy=true;dirty=false;try{await ref.set({json:pack()});cloud='uložený v tvojom účte'}catch(e){dirty=true;cloud='zápis do účtu zlyhal, skúsim znova'}busy=false;if(dirty&&!timer)timer=setTimeout(()=>{timer=0;push()},15000)}
async function pull(){const s=await ref.get();if(!s.exists)return !(s.metadata&&s.metadata.fromCache);
  const old=S.v,newer=merge(JSON.parse(s.data().json));pulled=Date.now();look();if(newer&&(mode==='plan'?S.plans[S.plan]?.day!==planDay:S.v!==old))resume();else header();return true}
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
function verse(x,hideNo){const no=x.n&&!hideNo?`<sup>${esc(x.n)}</sup>`:'',L=x.t.split('\n'),o=S.notes[x.g],w=t=>o?.c?`<mark class="h${o.c}">${t}</mark>`:t,pen=o?.n&&x.end?PEN:'';
  if(L.length>1&&L.every(l=>l.length<75))return`<p data-g="${x.g}">${L.map((l,i)=>`<span class="l">${i?'':no}${w(nb(esc(l)))}${i===L.length-1?pen:''}</span>`).join('')}</p>`;
  return`<p data-g="${x.g}">${no}${w(nb(esc(x.t)).replace(/\n/g,'<br>'))}${pen}</p>`}
function make(p){const x=DECK[p],i=textAt(p),k=CARDS[i],bk=BOOKS[k.b],el=document.createElement('article'),open=!isText(p)||i===bk.ch[k.c].c0;el.className='card'+(isText(p)?'':' '+x.k);
  let h='';if(!isText(p))h=x.k==='intro'?introHtml(x.b):doneHtml();
  else{if(open)h+=`<div class="no">${k.c+1}</div>`;k.i.forEach((x,j)=>{if(x.h)h+=`<h3>${esc(x.h)}</h3>`;h+=verse(x,open&&!j)})}
  el.innerHTML=`<div class="txt">${h}</div>`;
  if(open&&S.bg!=='off'){el.classList.add('open');const c=document.createElement('canvas');c.className='art';c.setAttribute('aria-hidden','true');el.prepend(c);el._t=0;el._paint=paint(c,k.b,k.c,feed.clientWidth,H,Math.min(2,devicePixelRatio||1));fresh.push(el);if(fresh.length===1)setTimeout(develop,30)}
  return el}
const mins=len=>{const m=Math.max(1,Math.round(len/15/60));return m<60?m+' min':(Math.round(m/30)/2).toLocaleString('sk-SK')+' h'};
function introHtml(b){const[a,w,t]=window.INTRO?.[b]||['','',''],k=BOOKS[b];
  return`<h2>${esc(k.name)}</h2><p>${nb(esc(t))}</p><dl><dt>Autor</dt><dd>${nb(esc(a))}</dd><dt>Vznik</dt><dd>${esc(w)}</dd><dt>Dĺžka</dt><dd>${k.ch.length} ${word(k.ch.length,'kapitola','kapitoly','kapitol')}, asi ${mins(k.len)}</dd></dl>`}
const unread=()=>DECK.filter(x=>typeof x==='number'&&CARDS[x].i.some(v=>v.end&&!R[v.g]));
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
function goPos(p){H=feed.clientHeight;if(!H)return;p=clamp(p);clearTimeout(rest);drag=null;finger=false;origin=p;
  live.forEach(drop);live.clear();pos=settled=p;shiftTo(p,0);enter();render();backdrop();kick()}
const redraw=()=>pos<0?0:goPos(pos);
// free reading from a given text card; an unread book opens with its introduction
function go(i){mode='free';ahead=false;DECK=FREE;const b=BOOKS[CARDS[i].b];goPos(freePos(i)-(i===b.c0&&!b.read?1:0))}
function goPlan(){const id=S.plan,P=PLANS[id];if(!P)return open('plans');const st=S.plans[id]=S.plans[id]||{day:0,on:'',at:0};mode='plan';planDay=st.day;
  if(st.day>=P.days||(st.on===iso()&&!ahead)){DECK=[{k:'done'}];return goPos(0)}
  DECK=[];for(const x of schedule(id)[st.day]){const c=BOOKS[x.b].ch[x.c];if(!x.c)DECK.push({k:'intro',b:x.b});for(let i=c.c0;i<c.c1;i++)DECK.push(i)}
  const at=DECK.indexOf(cardOf(st.at));DECK.push({k:'done'});goPos(at>0?at:0)}
function resume(){const st=S.plans[S.plan];if(S.plan&&!(st&&(st.on===iso()||st.day>=PLANS[S.plan].days)))goPlan();else go(cardOf(S.v))}
function enter(){const x=DECK[pos];spec=isText(pos)?'':x.k;cur=textAt(pos);const g=CARDS[cur].i[0].g;
  if(mode==='free'){S.v=g;S.last[BOOKS[CARDS[cur].b].t]=g}else if(!spec)S.plans[S.plan].at=g;
  if(spec==='done'){hush();if(mode==='plan'&&DECK.length>1){const st=S.plans[S.plan],n=DECK.length-1;if(st.day===planDay&&unread().length<=n*.1){st.day++;st.on=iso();st.at=0;ahead=false;save()}}
    const el=live.get(pos);if(el){el.querySelector('.txt').innerHTML=doneHtml();fit(el,pos)}}
  since=touched=Date.now();credited=false;header()}
// the daily goal in free reading: its end card comes right after the card you are on
function putDone(){doneDue=false;if(mode!=='free'||spec)return;S.doneOn=iso();DECK=DECK.slice();DECK.splice(pos+1,0,{k:'done'});for(const[i,el]of live)if(i>pos){drop(el);live.delete(i)}render();backdrop();save()}
let rest=0,drag=null,hold=0;const pad=$('#home'); // swipes work over the buttons too
// the only place that changes the current card
function turn(to,ms=300){to=clamp(to);if(to!==pos){pos=to;S.scrolls++;day().n++;save();for(const i of[to-1,to,to+1])if(i>=0&&i<=last()&&!live.has(i)){render();break}enter()}
  shiftTo(pos,still.matches?0:ms);clearTimeout(rest);rest=setTimeout(settle,(still.matches?0:ms)+40)}
function settle(){if(finger)return;const moved=settled!==pos;settled=pos;
  if(Math.abs(pos-origin)>40){origin=pos;for(const[i,el]of live)place(el,i);shiftTo(pos,0)}
  if(doneDue)putDone();render();if(speaking&&(moved||(!autoT&&!utter)))play();backdrop();kick()}
pad.addEventListener('touchstart',e=>{if(e.touches.length>1){release();return}const t=e.touches[0],p=shown(),x=e.target.closest?.('.txt');clearTimeout(rest);finger=true;if(autoT){clearTimeout(autoT);autoT=0;ringOf(0)}shiftTo(p,0);
  drag={p,y:t.clientY,x:t.clientX,mode:'',log:[[e.timeStamp,t.clientY]],in:x&&x.scrollHeight>x.clientHeight+1?x:null,top:x?x.scrollTop:0};
  const v=e.target.closest?.('p[data-g]');clearTimeout(hold);if(v)hold=setTimeout(()=>{if(drag&&!drag.mode){drag.mode='none';noteSheet(+v.dataset.g)}},480)},{passive:true});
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
const resized=()=>{if(started&&feed.clientHeight&&feed.clientHeight!==H)pos<0?resume():redraw()};let started=false;
if(window.ResizeObserver)new ResizeObserver(resized).observe(feed);else addEventListener('resize',resized);
const step=d=>turn(pos+d);
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#sheet').hidden)return $('#sheet [data-a=x]').click();if(tab!=='home'||!$('#sheet').hidden)return;if(e.key==='ArrowDown'||e.key==='PageDown'||(e.key===' '&&e.target===document.body)){e.preventDefault();step(1)}if(e.key==='ArrowUp'||e.key==='PageUp'){e.preventDefault();step(-1)}});

/* ---------- time and reading ---------- */
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=()=>S.days[iso()]||(S.days[iso()]={c:0,s:0,n:0});
let tick=Date.now();
setInterval(()=>{const now=Date.now(),dt=now-tick;tick=now;
  if(document.hidden||tab!=='home'||cur<0||!$('#sheet').hidden||dt>3000||spec==='done'){since+=dt;return}
  if(now-touched<90000||speaking){const s=dt/1000,d=day(),was=d.s;S.sec+=s;d.s+=s;dirty=true;
    if(was<S.goal*60&&d.s>=S.goal*60){if(mode==='free'&&S.doneOn!==iso()){doneDue=true;if(!finger&&settled===pos)putDone()}else if(mode==='plan')toast('Dnešný cieľ máš splnený');save()}}
  // a verse counts only after its card was on screen long enough to be read
  if(!spec&&!credited&&now-since>=Math.max(2000,CARDS[cur].len*25)){credited=true;let n=0;const b=BOOKS[CARDS[cur].b],was=b.read,had=nRead;for(const x of CARDS[cur].i)if(x.end)n+=setRead(x.g);day().c+=n;day().v=(day().v||0)+nRead-had;save();header();if(was<b.len&&b.read===b.len)toast(nRead===NV?'Prečítal si celú Bibliu':`Dočítaná kniha: ${b.name}`)}},1000);
addEventListener('pointerdown',()=>touched=Date.now(),{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){hush();if(dirty)save(true)}else{kick();if(ref&&Date.now()-pulled>30000)pull().catch(()=>{})}});
addEventListener('pagehide',()=>dirty&&save(true));

const part=b=>100*b.read/b.len,sumPart=t=>{let r=0,l=0;for(const b of BOOKS)if(t===undefined||b.t===t){r+=b.read;l+=b.len}return 100*r/l};
const pct=p=>p<=0?'0 %':p<.01?'<0,01 %':p>=100?'100 %':(p<1?p.toFixed(2):p<99.95?p.toFixed(1):'99,9').replace('.',',')+' %';
function header(){if(cur<0)return;const k=CARDS[cur],b=BOOKS[k.b],c=b.ch[k.c],on=isMarked(k.i[0].g);
  const T=mode==='plan'?DECK.filter(x=>typeof x==='number'):0;
  $('#where').textContent=`${b.name} ${k.c+1}`;$('#ref').textContent=T?`Strana ${T.indexOf(cur)+1} z ${T.length}, deň ${planDay+1} z ${PLANS[S.plan].days}`:`Strana ${cur-c.c0+1} z ${c.c1-c.c0}, Biblia ${pct(sumPart())}`;
  $('#ava b').textContent=b.ab;$('#ava').style.setProperty('--p',part(b)+'%');$('#rail').hidden=$('#who').hidden=!!spec;
  $('#mark').classList.toggle('on',on);$('#mark').setAttribute('aria-pressed',on)}

/* ---------- actions ---------- */
let tt=0;function toast(t){const e=$('#toast');e.textContent=t;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2200)}
function mark(only){const g=CARDS[cur].i[0].g;if(!isMarked(g))S.mk[g]=Date.now();else if(!only)S.mk[g]=-Date.now();save();header()}
$('#mark').onclick=()=>mark();
let tap=0;feed.addEventListener('click',e=>{const a=e.target.closest('[data-do]')?.dataset.do;if(a)return after(a);if(spec)return;const n=Date.now();if(n-tap<320){mark(true);const s=$('#mark svg').cloneNode(true);s.setAttribute('class','pop');$('#home').append(s);setTimeout(()=>s.remove(),760);tap=0}else tap=n});
function after(a){if(a==='more')step(1);if(a==='plans')open('plans');if(a==='ahead'){ahead=true;goPlan()}if(a==='back'){const u=unread()[0];goPos(Math.max(0,DECK.indexOf(u)))}}
$('#who').onclick=()=>{hush();const el=$('#sheet'),b=CARDS[cur].b,P=PLANS[S.plan];
  el.innerHTML=`<div role="dialog" aria-label="Čo chceš čítať" class="menu"><div class="list"><button data-a="ch"><span>Kapitoly</span><em>${esc(BOOKS[b].name)}</em></button><button data-a="all"><span>Všetky knihy</span></button></div>
    <div class="list">${P&&mode!=='plan'?`<button data-a="plan"><span>Vrátiť sa k plánu</span><em>${esc(P.name)}</em></button>`:''}<button data-a="pick"><span>${P?'Zmeniť plán čítania':'Vybrať plán čítania'}</span>${P&&mode==='plan'?`<em>${esc(P.name)}</em>`:''}</button></div><button class="go" data-a="x">Zavrieť</button></div>`;
  el.hidden=false;el.onclick=e=>{const a=e.target===el?'x':e.target.closest('button')?.dataset.a;if(!a)return;el.hidden=true;el.innerHTML='';if(a==='ch')open('toc',b);else if(a==='all')open('toc');else if(a==='plan')goPlan();else if(a==='pick')open('plans');else kick()}};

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
  return{total,speed,get state(){return state},have,download,
    unlock(){player.src=quietWav;player.play().catch(()=>{})}, // must happen right in the tap
    stop(){run++;for(const j of jobs.splice(0))j.no(Error('zrušené'));player.pause()},
    async play(at){const me=++run,slow=S.pace<13?1.28:S.pace>17?.9:1.08;for(const j of jobs.splice(0))j.no(Error('zrušené'));
      await start();if(me!==run)return false;const L=lines(at);
      for(let i=0;i<L.length;i++){const now=make(L[i],slow,true);let n=0;for(let p=at,j=i+1;n<5&&p<=Math.min(last(),at+2);p++,j=0)for(const t of lines(p).slice(j)){if(n++>=5)break;make(t,slow).catch(()=>{})}
        const u=await now;if(me!==run)return false;player.src=u;
        await new Promise((ok,no)=>{player.onended=ok;player.onerror=()=>no(Error('prehrávač'));player.onpause=()=>{if(me!==run)ok()};player.play().catch(no)});if(me!==run)return false;
        await new Promise(r=>setTimeout(r,140));if(me!==run)return false}
      return true}}})();
let liliHere=false;Lili?.have().then(x=>{liliHere=x},()=>{});
function sayLili(){const at=pos,me=utter={};Lili.play(at).then(done=>{if(!done||utter!==me||!speaking)return;utter=null;if(at===pos&&!finger)step(1)}).catch(e=>{if(utter!==me||!speaking)return;utter=null;toast('Hlas zlyhal ('+String(e.message||e).slice(0,40)+'), karty len posúvam');glide()})}
async function getLili(b){if(Lili.state==='loading')return;const t=b.querySelector('span');try{await Lili.download(p=>{if(t.isConnected)t.textContent=`Sťahujem ${Math.round(p*100)} %`});liliHere=true;S.auto='voice';save();if(tab==='set')open('set');toast('Hlas Lili je pripravený')}catch(e){toast('Stiahnutie zlyhalo, skús to znova');if(tab==='set')open('set')}}

// says one sentence right in the tap and reports what the phone did
function sample(){if(!synth)return toast('Tento prehliadač čítať nahlas nevie');const v=voices();if(v.length&&!v.some(isSk))return toast('V telefóne chýba slovenský hlas');
  const u=new SpeechSynthesisUtterance('Na počiatku stvoril Boh nebo a zem.');let ok=0;if(v.length)u.voice=v.find(x=>isSk(x)&&x.localService)||v.find(isSk);u.lang='sk-SK';window.sampleVoice=u;
  u.onstart=()=>{ok=1;toast('Hlas hovorí. Nepočuješ ho? Vypni tichý režim.')};u.onerror=e=>toast('Hlas sa nespustil: '+(e.error||'neznáma chyba'));
  const say=()=>{try{synth.speak(u)}catch(e){toast('Hlas sa nespustil')}};if(synth.speaking||synth.pending){quiet();setTimeout(say,150)}else say();setTimeout(()=>{if(!ok)toast('Telefón hlas nespustil')},3500)}
$('#listen').onclick=()=>{if(speaking)return hush();
  if(Lili&&S.auto==='voice'){if(!liliHere){toast('Najprv si stiahni hlas');return open('set')}Lili.unlock();if(Lili.state!=='ready')toast('Pripravujem hlas')}
  else if(S.auto==='voice'&&(!synth||(voices().length&&!voices().some(isSk)))){toast(synth?'V telefóne chýba slovenský hlas, karty len posúvam':'Čítanie nahlas tu nefunguje, karty len posúvam');S.auto='scroll';save()}
  speaking=true;button(true);if(S.auto!=='voice'&&!S.hint){S.hint=1;toast('Karty sa posúvajú samy. Hlas zapneš v Nastaveniach.')}
  try{navigator.wakeLock?.request('screen').then(l=>{speaking?lock=l:l.release()},()=>{})}catch(e){}
  play()};

// share sheet with a picture of the verse
function picture(k){const W=1080,HH=1350,c=document.createElement('canvas');c.width=W;c.height=HH;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,W,HH);
  if(S.bg!=='off'){const a=document.createElement('canvas');paint(a,k.b,k.c,432,540,2.5)(2);x.globalAlpha=.55;x.drawImage(a,0,0);x.globalAlpha=1;x.shadowColor='#000';x.shadowBlur=26}
  const F='-apple-system,BlinkMacSystemFont,"SF Pro Display",system-ui,sans-serif',src=nb(k.i.map(i=>i.t).join('\n'));let f=68,L;
  for(;;f-=3){x.font=`600 ${f}px ${F}`;L=[];for(const p of src.split('\n')){let l='';for(const w of p.split(' ')){const n=l?l+' '+w:w;if(x.measureText(n).width>W-200&&l){L.push(l);l=w}else l=n}L.push(l)}if(L.length*f*1.4<HH-380||f<30)break}
  x.fillStyle='#fff';let y=(HH-120-L.length*f*1.4)/2+f;for(const l of L){x.fillText(l,100,y);y+=f*1.4}
  x.fillStyle='#d0d0d4';x.font=`500 38px ${F}`;x.fillText(refOf(k),100,HH-110);return c}
$('#share').onclick=()=>{hush();const k=CARDS[cur],text=k.i.map(x=>x.t.replace(/\n/g,' ')).join(' ')+`\n${refOf(k)}`,c=picture(k),el=$('#sheet');
  el.innerHTML='<div role="dialog" aria-label="Zdieľať"><img alt="Verš ako obrázok"><p class="empty">Obrázok uložíš podržaním prsta.</p><button class="go main" data-a="img">Poslať obrázok</button><button class="go" data-a="txt">Skopírovať text</button><button class="go" data-a="x">Zavrieť</button></div>';
  el.querySelector('img').src=c.toDataURL('image/png');el.hidden=false;let file=null;c.toBlob(b=>{file=new File([b],'vers.png',{type:'image/png'});let ok=false;try{ok=!!navigator.canShare?.({files:[file]})}catch(e){}if(!ok)el.querySelector('[data-a=img]')?.remove()});
  el.onclick=async e=>{const a=e.target===el?'x':e.target.dataset.a;if(!a)return;
    if(a==='img')try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')return toast('Nedá sa poslať, podrž prst na obrázku')}
    if(a==='txt')try{await navigator.clipboard.writeText(text);toast('Text je skopírovaný')}catch(e){toast('Kopírovanie tu nie je povolené')}
    el.hidden=true;el.innerHTML='';kick()}};

// highlights and notes: pencil button, or hold a finger on a verse
const COLORS=['Bez farby','Žltá','Zelená','Modrá','Ružová'];
function noteSheet(g){hush();const L=[...new Set(CARDS[cur].i.map(x=>x.g))],el=$('#sheet'),born=Date.now();if(!L.includes(g))g=L[0];
  const put=o=>{const y=S.notes[g]||{c:0,n:''};S.notes[g]={c:y.c||0,n:y.n||'',...o,t:Date.now()};save()};
  const draw=()=>{const y=S.notes[g]||{c:0,n:''},v=VERSES[g];el.innerHTML=`<div role="dialog" aria-label="Zvýrazniť a poznámka" class="note">${L.length>1?`<div class="chips">${L.map(x=>`<button data-v="${x}" class="${x===g?'on':''}" aria-pressed="${x===g}" aria-label="Verš ${esc(VERSES[x].n)}">${esc(VERSES[x].n)}</button>`).join('')}</div>`:''}
    <p class="quote">${esc(v.t.replace(/\n/g,' '))}</p><div class="dots">${COLORS.map((c,i)=>`<button data-c="${i}" class="d${i} ${(y.c||0)===i?'on':''}" aria-label="${c}" aria-pressed="${(y.c||0)===i}"></button>`).join('')}</div>
    <textarea aria-label="Poznámka" maxlength="2000" placeholder="Poznámka k veršu ${esc(BOOKS[v.b].name)} ${v.c+1},${esc(v.n)}">${esc(y.n||'')}</textarea><button class="go main" data-a="x">Hotovo</button></div>`;
    el.querySelector('textarea').oninput=e=>put({n:e.target.value})};
  draw();el.className='up';el.hidden=false;
  el.onclick=e=>{if(Date.now()-born<450)return;const d=e.target.dataset;if(e.target===el||d.a==='x'){el.hidden=true;el.innerHTML='';el.className='';redraw()}else if(d.v){g=+d.v;draw()}else if(d.c){put({c:+d.c});draw()}}}
$('#pen').onclick=()=>noteSheet(CARDS[cur].i[0].g);

/* ---------- pages ---------- */
let tab='home',query='',paintJob=0;
const dur=s=>s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':Math.floor(s/3600)+' h '+(s<36000?Math.round(s%3600/60)+' min':'');
// one missed day does not break the streak, two in a row do
function streak(){let n=0,gap=0;const d=new Date();if(!S.days[iso(d)]?.c)d.setDate(d.getDate()-1);for(;;d.setDate(d.getDate()-1)){if(S.days[iso(d)]?.c){n++;gap=0}else if(++gap>1||!n)return n}}
const word=(n,a,b,c)=>n===1?a:n>1&&n<5?b:c;
const GEAR='<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',BACK='<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CHEV='<svg class="chev" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',sub=(t,act,label='Späť')=>`<div class="top sub"><button class="icon" data-${act} aria-label="${label}"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><h1>${t}</h1></div>`;
const row=(d,l,v='')=>`<button data-${d}><span>${l}</span><em>${v}</em>${CHEV}</button>`;
let part2=-1,from='me';
const top_=(t,act,ico,label)=>`<div class="top"><h1>${t}</h1>${act?`<button class="icon" data-${act} aria-label="${label}">${ico}</button>`:''}</div>`;
function open(p,book){const top=tab===p&&(p==='set'||p==='plans')?page.scrollTop:0;if(p==='plans'&&tab!=='plans')from=tab;tab=p;paintJob++;if(p!=='home')hush();
  document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x.dataset.p===(p==='set'||p==='plans'||p==='backup'?'me':p)));
  page.hidden=p==='home';if(p==='home'){touched=since=Date.now();kick();return}
  let h='';
  if(p==='toc'&&book===undefined)h=`<label class="search" style="margin:4px 0 0"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><input id="q" type="search" placeholder="Slovo alebo miesto, napr. Jn 3,16" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Hľadať v Biblii"></label><div id="res">${grid()}</div>`;
  if(p==='toc'&&book!==undefined){const b=BOOKS[book],k=CARDS[cur];h=sub(esc(b.name),'back','Všetky knihy')+`<div class="bar g"><i style="width:${part(b)}%"></i></div><p class="lead" style="margin-bottom:22px">${pct(part(b))} prečítané</p><div class="ch">`+b.ch.map((c,i)=>{let all=true;for(let g=c.v0;g<c.v1&&all;g++)all=!!R[g];return`<button class="${all?'done':''} ${k.b===book&&k.c===i?'now':''}" data-c="${i}" data-g="${c.v0}"${all?` aria-label="${i+1}, prečítaná"`:''}><span>${i+1}</span></button>`}).join('')+'</div>'}
  if(p==='saved')h=saved();if(p==='plans')h=plans();
  if(p==='me')h=me();if(p==='set')h=settings();if(p==='backup')h=backup();
  page.innerHTML=h;page.scrollTop=top;if(book!==undefined)tiles(book);const q=$('#q');if(q){let t=0;const run=()=>{query=q.value.trim();$('#res').innerHTML=query.length<2?grid():find(query)};if(query){q.value=query;run()}q.oninput=()=>{clearTimeout(t);t=setTimeout(run,180)};q.onkeydown=e=>e.key==='Enter'&&q.blur()}}
let shelf='mk';
function saved(){const N=Object.entries(S.notes).filter(([,x])=>shelf==='no'?x.n:x.c).sort((a,b)=>b[1].t-a[1].t),M=marks();
  const list=shelf==='mk'?M.map(g=>{const k=CARDS[cardOf(g)];return`<button class="hit" data-g="${g}"><b>${esc(refOf(k))}</b><span>${esc(k.i.map(x=>x.t).join(' '))}</span></button>`}):N.map(([g,x])=>{const v=VERSES[g];return`<button class="hit ${x.c?'c'+x.c:''}" data-g="${g}"><b>${esc(BOOKS[v.b].name)} ${v.c+1},${esc(v.n)}</b>${x.n?`<em>${esc(x.n)}</em>`:''}<span>${esc(v.t)}</span></button>`});
  return top_('Uložené')+seg('shelf',[['mk','Srdiečka'],['hl','Zvýraznené'],['no','Poznámky']],shelf)+(list.join('')||`<p class="empty" style="margin-top:22px">${{mk:'Keď ťa niečo zaujme, ťukni na text dvakrát.',hl:'Podrž prst na verši a vyber farbu.',no:'Podrž prst na verši a napíš, prečo ťa zaujal.'}[shelf]}</p>`)}
function plans(){const item=id=>{const P=PLANS[id],st=S.plans[id],on=S.plan===id,len=schedule(id).flat().reduce((s,c)=>s+c.len,0),end=st&&st.day>=P.days;
    return`<button data-plan="${id}" class="${on?'on':''}" aria-pressed="${on}"><i></i><span><b>${P.name}</b><small>${P.about} Asi ${mins(len/P.days)} denne.</small>${st&&st.day?`<small class="n">${end?'Dokončený':`Prečítané dni: ${st.day} z ${P.days}`}</small>`:''}</span></button>`};
  return sub('Plán čítania','from')+`<div class="pick"><button data-plan="" class="${S.plan?'':'on'}" aria-pressed="${!S.plan}"><i></i><span><b>Voľné čítanie</b><small>Čítaš, čo chceš, bez denného rozpisu.</small></span></button>${Object.keys(PLANS).map(item).join('')}</div>
  <button class="go main" data-start>${S.plan?'Čítať dnešnú časť':'Čítať'}</button><p class="empty" style="margin-top:14px">Plán môžeš kedykoľvek zmeniť, postup v každom ti ostane. Vynechaný deň nedobiehaš.</p>`}
// finished chapters light up with their picture
function tiles(b){if(S.bg==='off')return;const job=paintJob,L=[...page.querySelectorAll('.ch .done')];(function next(){if(job!==paintJob)return;for(const e of L.splice(0,5)){const c=document.createElement('canvas');e.prepend(c);e.classList.add('lit');paint(c,b,+e.dataset.c,220,176,.75)(2)}if(L.length)requestAnimationFrame(next)})()}
const grid=()=>{const t=part2<0?BOOKS[CARDS[cur].b].t:part2,g=S.last[t];
  return`<div style="margin-top:14px">${seg('part',[[0,'Starý zákon'],[1,'Nový zákon']],t)}</div>${g>=0?`<div class="list" style="margin-top:14px"><button data-g="${g}"><span>Pokračovať</span><em>${esc(BOOKS[VERSES[g].b].name)} ${VERSES[g].c+1}</em>${CHEV}</button></div>`:''}<div class="books">`+BOOKS.map((b,i)=>b.t!==t?'':`<button data-b="${i}"><span class="ring" style="--p:${part(b)}%"><b>${b.ab}</b></span>${b.name}</button>`).join('')+'</div>'};
function today_(){const P=PLANS[S.plan],st=P&&(S.plans[S.plan]||{day:0,on:''});if(!P)return`<div class="list" style="margin-top:22px">${row('plans','Plán čítania','Voľné čítanie')}</div>`;
  const end=st.day>=P.days,done=st.on===iso();
  return`<div class="plan on"><div class="br"><h3>${P.name}</h3><span>${end?'Hotovo':`Deň ${st.day+1} z ${P.days}`}</span></div><div class="bar g"><i style="width:${100*st.day/P.days}%"></i></div><p>${end?'Plán máš dočítaný.':`${done?'Dnes hotovo. Zajtra':'Dnes'}: ${esc(listOf(schedule(S.plan)[st.day]))}`}</p><div class="two"><button class="btn main" data-today>${end||done?'Otvoriť':'Čítať'}</button><button class="btn" data-plans>Zmeniť plán</button></div></div>`}
function me(){const p=sumPart(),d=S.days[iso()]||{c:0,s:0,n:0},rc=p/100*TOTAL,cs=Object.values(S.days).reduce((a,x)=>a+x.c,0),speed=S.sec>600&&cs?Math.max(6,Math.min(35,cs/S.sec)):15,left=(TOTAL-rc)/speed,days=Math.ceil(left/(S.goal*60)),end=new Date();end.setDate(end.getDate()+days);
  const wk=[...Array(7)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-6+i);return{l:['Ne','Po','Ut','St','Št','Pi','So'][x.getDay()],s:S.days[iso(x)]?.s||0,now:i===6}}),max=Math.max(S.goal*60,...wk.map(x=>x.s)),n=streak(),g=S.goal*60;
  return top_('Môj pokrok','set',GEAR,'Nastavenia')+`<div class="huge">${pct(p)}</div><p class="lead">${p>=100?'Prečítal si celú Bibliu.':`Pri ${S.goal} minútach denne dočítaš v ${end.toLocaleDateString('sk-SK',{month:'long',year:'numeric'}).replace(/^(\S+)/,m=>({január:'januári',február:'februári',marec:'marci',apríl:'apríli',máj:'máji',jún:'júni',júl:'júli',august:'auguste',september:'septembri',október:'októbri',november:'novembri',december:'decembri'}[m]||m))}. Zostáva asi ${Math.round(left/3600)} h.`}</p>
  ${today_()}
  <div class="br"><span>Dnes</span><span>${dur(d.s)} z ${S.goal} min</span></div><div class="bar g"><i style="width:${Math.min(100,100*d.s/g)}%"></i></div>
  <div class="three"><div><b>${nf(n)}</b><span>${word(n,'deň','dni','dní')} v rade</span></div><div><b>${nf(nRead)}</b><span>z ${nf(NV)} veršov</span></div><div><b>${nf(S.scrolls)}</b><span>${word(S.scrolls,'scroll','scrolly','scrollov')}</span></div></div>
  <h4>Posledných 7 dní</h4><div class="week">${wk.map(x=>`<div class="${x.s>=g?'ok':''} ${x.now?'now':''}">${x.s>=30?Math.max(1,Math.round(x.s/60)):''}<i style="height:${66*x.s/max}px"></i>${x.l}</div>`).join('')}</div>
  <h4>Celá Biblia</h4>${[0,1].map(t=>`<div class="br"><span>${t?'Nový':'Starý'} zákon</span><span>${pct(sumPart(t))}</span></div><div class="bar"><i style="width:${sumPart(t)}%"></i></div>`).join('')}
  <div class="br"><span>Čas čítania spolu</span><span>${dur(S.sec)}</span></div>`}
const seg=(k,o,v)=>`<div class="seg">${o.map(([a,l])=>`<button class="${a===v?'on':''}" aria-pressed="${a===v}" data-${k}="${a}">${l}</button>`).join('')}</div>`;
const settings=()=>sub('Nastavenia','me')+`<h4>Čítanie</h4><div class="list">${row('plans','Plán čítania',S.plan?esc(PLANS[S.plan].name):'Voľné čítanie')}</div><h4>Denný cieľ</h4>${seg('goal',[[5,'5 min'],[10,'10 min'],[15,'15 min'],[20,'20 min'],[30,'30 min']],S.goal)}<h4>Prehrávanie</h4>${seg('auto',[['scroll','Len posúvať'],['voice','Čítať nahlas']],S.auto)}<div style="margin-top:8px">${seg('pace',[[11,'Pomaly'],[15,'Normálne'],[20,'Rýchlo']],S.pace)}</div>${Lili&&S.auto==='voice'&&!liliHere?`<div class="list" style="margin-top:8px"><button data-lili><span>${Lili.state==='loading'?'Sťahujem':'Stiahnuť hlas Lili'}</span><em>${Math.round(Lili.total/1e6)} MB</em></button></div>`:''}<p class="empty" style="margin-top:10px">${S.auto==='voice'&&Lili?'Hlas Lili počíta priamo tvoj telefón. Stiahne sa raz, potom číta aj bez internetu.':S.auto==='voice'?'Karty číta hlas telefónu. Ak nič nepočuješ, vypni tichý režim a pridaj hlasitosť.':'Tlačidlo prehrávania posúva karty samo podľa dĺžky textu.'}</p><h4>Vzhľad</h4>${seg('th',[['dark','Tmavý'],['light','Svetlý'],['auto','Podľa telefónu']],S.theme)}
  <h4>Obrazy kapitol</h4>${seg('bg',[['all','Všade'],['open','Na začiatku'],['off','Vypnuté']],S.bg)}<p class="empty" style="margin-top:10px">Každá kapitola má vlastný obraz podľa toho, o čom sa v nej píše.</p>
  <h4>Veľkosť písma</h4>${seg('fs',[[18,'Malé'],[22,'Stredné'],[25,'Veľké'],[29,'Najväčšie']],S.fs)}
  <h4>Údaje</h4><div class="list">${row('backup','Záloha a prenos postupu')}</div>`;
const backup=()=>sub('Záloha','set')+`<p class="empty">Postup je ${cloud}. Na inom zariadení ho obnovíš tak, že tam vložíš text zálohy.</p><textarea id="bk" aria-label="Text zálohy" placeholder="Sem vlož zálohu, ak chceš obnoviť postup"></textarea><div class="seg act"><button data-ex>Vytvoriť zálohu</button><button data-im>Obnoviť</button></div>`;

// search ignores diacritics and letter case
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();const IDX=[];
const index=n=>{while(IDX.length<Math.min(n,NV))IDX.push(norm(VERSES[IDX.length].t).replace(/\n/g,' '))};
setTimeout(function warm(){index(IDX.length+1200);if(IDX.length<NV)setTimeout(warm,60)},2500);

function find(q){const n=norm(q),m=n.match(/^(\d?)\.?\s*([a-z][a-z ]*?)\.?\s*(\d+)?(?:\s*[,.:\s]\s*(\d+))?$/);let h='',hits=0;
  if(m){const key=m[1]+m[2].replace(/ /g,''),b=BOOKS.find(b=>norm(b.ab)===key)||(key.length>2&&BOOKS.find(b=>norm(b.name).replace(/[. ]/g,'').startsWith(key)));
    if(b){const c=b.ch[(+m[3]||1)-1];if(c){let g=c.v0;if(m[4])while(g<c.v1-1&&parseInt(VERSES[g+1].n)<=+m[4])g++;h+=`<button class="hit" data-g="${g}"><b>${esc(b.name)} ${VERSES[g].c+1},${esc(VERSES[g].n)}</b><span>${esc(VERSES[g].t)}</span></button>`}else return`<p class="empty" style="margin-top:24px">${esc(b.name)} má len ${b.ch.length} ${word(b.ch.length,'kapitolu','kapitoly','kapitol')}.</p>`}}
  index(NV);let list='';const ws=n.split(/\s+/),exact=IDX.some(t=>t.includes(n)),key=exact?n:ws.reduce((a,b)=>b.length>a.length?b:a);
  for(let g=0;g<NV;g++){const at=IDX[g].indexOf(key);if(at<0||(!exact&&!ws.every(w=>IDX[g].includes(w))))continue;if(++hits>60)continue;const v=VERSES[g],a=Math.max(0,at-50);
    list+=`<button class="hit" data-g="${g}"><b>${esc(BOOKS[v.b].name)} ${v.c+1},${esc(v.n)}</b><span>${a?'…':''}${esc(v.t.slice(a,at))}<mark>${esc(v.t.slice(at,at+key.length))}</mark>${esc(v.t.slice(at+key.length))}</span></button>`}
  return h+(hits?`<h4>${nf(hits)} ${word(hits,'verš','verše','veršov')}${hits>60?', prvých 60':''}</h4>`+list:h?'':'<p class="empty" style="margin-top:24px">Nič som nenašiel. Skús kratšie slovo alebo jeho začiatok.</p>')}
page.onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if('b'in d)open('toc',+d.b);else if('back'in d)open('toc');else if('set'in d)open('set');else if('me'in d)open('me');
  else if('plans'in d)open('plans');else if('backup'in d)open('backup');else if('lili'in d)getLili(t);else if('from'in d){const f=from;open(['set','home'].includes(f)?f:'me')}
  else if(d.part){part2=+d.part;$('#res').innerHTML=grid()}else if(d.shelf){shelf=d.shelf;open('saved')}
  else if('plan'in d){const id=d.plan,st=S.plans[id];if(id&&(!st||(st.day>=PLANS[id].days&&S.plan!==id)))S.plans[id]={day:0,on:'',at:0};const was=S.plan;S.plan=id;ahead=false;save();if(was!==id){if(id)goPlan();else go(cardOf(S.v))}open('plans')}
  else if('start'in d||'today'in d){open('home');if(S.plan&&(mode!=='plan'||'today'in d))goPlan()}
  else if('g'in d){open('home');go(cardOf(+d.g));save()}
  else if(d.bg){S.bg=d.bg;save();redraw();open('set')}
  else if(d.auto){S.auto=d.auto;if(d.auto==='voice'&&!Lili)sample();else quiet();save();open('set')}
  else if(d.pace){S.pace=+d.pace;save();open('set')}
  else if(d.goal){S.goal=+d.goal;save();open('set')}
  else if(d.fs){S.fs=+d.fs;look();redraw();save();open('set')}
  else if(d.th){S.theme=d.th;look();save();open('set')}
  else if('ex'in d){const a=$('#bk');a.value=pack();a.select();navigator.clipboard?.writeText(a.value).then(()=>toast('Záloha je skopírovaná'),()=>toast('Text zálohy si skopíruj ručne'))}
  else if('im'in d){try{const o=JSON.parse($('#bk').value);if(typeof o.read!=='string')throw 0;o.ts=Date.now()+1;merge(o);save(true);look();open('home');resume();toast('Postup je obnovený')}catch(e){toast('Toto nie je platná záloha')}}};
document.querySelectorAll('nav button').forEach(x=>x.onclick=()=>open(x.dataset.p));
// an iPhone home-screen app reports a height without the status bar, which left an empty strip under the tab bar
function tall(){const r=document.documentElement,on=navigator.standalone===true;r.classList.toggle('alone',on);if(!on||/INPUT|TEXTAREA/.test(document.activeElement?.tagName))return;const up=innerHeight>=innerWidth,full=up?Math.max(screen.height,screen.width):Math.min(screen.height,screen.width),gap=full-innerHeight;r.style.setProperty('--full',(gap>0&&gap<100?full:innerHeight)+'px')}
tall();addEventListener('resize',tall);addEventListener('focusout',()=>setTimeout(()=>{if(!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)){scrollTo(0,0);tall()}},60));addEventListener('orientationchange',()=>setTimeout(tall,300));
const mq=matchMedia('(prefers-color-scheme:light)');mq.addEventListener?.('change',()=>look());
function look(){const r=document.documentElement;r.style.setProperty('--fs',S.fs+'px');const l=S.theme==='light'||(S.theme==='auto'&&mq.matches);r.dataset.theme=l?'light':'dark';if(ART.light!==l){ART.light=l;redraw()}}
document.documentElement.classList.remove('boot');started=true;look();open('home');resume();
if(pos<0)setTimeout(resized,300);
