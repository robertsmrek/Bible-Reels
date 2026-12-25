'use strict';
/* Unlocks the text on this device once, then starts the app. Works offline after the first visit. */
(async()=>{const K='biblia-kluc',N=600000,$=s=>document.querySelector(s);
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let moving=false; // a new version took over: never mix its scripts with the old page
const say=t=>{document.documentElement.classList.remove('boot');$('#rail').hidden=true;$('#where').textContent=t};
if('serviceWorker'in navigator){const had=!!navigator.serviceWorker.controller,t0=Date.now();
  // a new version found right after opening is used at once
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&(Date.now()-t0<8000||document.documentElement.classList.contains('boot'))){moving=true;location.reload()}});navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{})}navigator.storage?.persist?.().catch(()=>{});
let box;try{const r=await fetch('data.enc');if(!r.ok)throw 0;box=new Uint8Array(await r.arrayBuffer())}catch(e){return say('Text sa nenačítal, skontroluj pripojenie')}
const salt=box.slice(0,16),iv=box.slice(16,28),body=box.slice(28);
const open=async raw=>{const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']),z=await crypto.subtle.decrypt({name:'AES-GCM',iv},k,body);return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text()};
const derive=async p=>crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:N},await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']),256);
let text='',key=null;try{const s=localStorage.getItem(K);if(s){key=un(s);text=await open(key)}}catch(e){text=''}
if(!text)text=await new Promise(done=>{const f=document.createElement('form');f.id='lock';f.innerHTML='<h2>Biblia</h2><p>Zadaj heslo. Na tomto zariadení ho už potom nebudeš potrebovať.</p><input type="password" autocomplete="current-password" aria-label="Heslo"><button>Otvoriť</button>';document.body.append(f);
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('button'),p=f.querySelector('p');b.disabled=true;b.textContent='Otváram';try{const raw=await derive(f.querySelector('input').value.trim()),t=await open(raw);key=raw;try{localStorage.setItem(K,b64(raw))}catch(e){}f.remove();done(t)}catch(e){p.textContent='Heslo nesedí. Skús ho zadať znova.';b.disabled=false;b.textContent='Otvoriť'}}});
const add=o=>new Promise((ok,no)=>{const s=document.createElement('script');Object.assign(s,o);if(o.src){s.onload=ok;s.onerror=no}document.body.append(s);if(!o.src)ok()});
window.LILI={...{"dir": "hlas/", "text": "vyslovnost-a83813ed35.enc", "files": {"lili.json": 1593, "lili.onnx": 31976589, "ort-wasm-simd.wasm": 10595041, "ort.wasm.min.js": 142930, "vyslovnost-a83813ed35.enc": 1670274, "worker.js": 1739}},key};
await add({text});for(const src of['art.js','intros.js','app.js']){if(moving)return;await add({src})}})();
