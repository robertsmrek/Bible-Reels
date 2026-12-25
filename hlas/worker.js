'use strict';
/* Computes speech on the phone, outside the page so swiping stays smooth. Voice: Piper sk_SK lili. */
importScripts('ort.wasm.min.js');
let session=null,cfg=null;const dir=self.location.href.replace(/[^/]*$/,'');
ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=dir;ort.env.logLevel='error';
function wav(a,rate){let top=.02;for(const x of a){const y=Math.abs(x);if(y>top)top=y}const g=.92/top,b=new ArrayBuffer(44+a.length*2),v=new DataView(b),s=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
  s(0,'RIFF');v.setUint32(4,36+a.length*2,true);s(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);s(36,'data');v.setUint32(40,a.length*2,true);
  const o=new Int16Array(b,44);for(let i=0;i<a.length;i++)o[i]=Math.max(-1,Math.min(1,a[i]*g))*32767;return b}
self.onmessage=async e=>{const m=e.data;try{
  if(m.model){cfg=m.cfg;session=await ort.InferenceSession.create(m.model,{executionProviders:['wasm'],graphOptimizationLevel:'all'});return self.postMessage({ready:1})}
  const ids=[1,0];for(const c of m.text){const i=cfg.ids[c];if(i!==undefined)ids.push(i,0)}ids.push(2);
  const t=performance.now(),r=await session.run({input:new ort.Tensor('int64',BigInt64Array.from(ids,BigInt),[1,ids.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.from([BigInt(ids.length)]),[1]),scales:new ort.Tensor('float32',Float32Array.from([.667,m.slow,.8]),[3])});
  const a=r[session.outputNames[0]].data,b=wav(a,cfg.rate);self.postMessage({id:m.id,wav:b,ms:performance.now()-t,sec:a.length/cfg.rate},[b])}
catch(x){self.postMessage({id:m.id,error:String(x&&x.message||x)})}};
