'use strict';
/* Every chapter gets its own picture, drawn by code. The motif comes from the words of the chapter,
   the exact shape from the book and chapter number, so the same chapter always looks the same.
   scene(kind, seed, w, h) returns draw(ctx, seconds). */
window.ART=(()=>{
const TAU=Math.PI*2,{sin,cos,PI,abs,min,max,pow}=Math;
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hsl=(h,s,l,a=1)=>`hsla(${h},${s}%,${l}%,${a})`;
const glow=(x,cx,cy,r,h,s,l,a)=>{const g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,hsl(h,s,l,a));g.addColorStop(.45,hsl(h,s,l,a*.3));g.addColorStop(1,hsl(h,s,l,0));x.fillStyle=g;x.fillRect(cx-r,cy-r,2*r,2*r)};
const disc=(h,s,l)=>hsl(h,s,api.light?100-l:l),api={light:false}; // light theme inverts the picture
const dots=(r,n,w,h)=>Array.from({length:n},()=>[r()*w,r()*h,.4+pow(r(),4)*1.6,r()*TAU,.4+r()*1.4]);
const stars=(x,S,t,h,a=1)=>{for(const[u,v,q,p,f]of S){x.fillStyle=hsl(h,60,88,a*(.35+.4*(.5+.5*sin(p+t*f))));x.beginPath();x.arc(u,v,q,0,TAU);x.fill()}};
// smooth 1D noise built from sines
const ridge=(r,k)=>{const P=Array.from({length:k},(_,i)=>[(i+1)*(.6+r()*.8),r()*TAU,1/(i+1)]);return u=>P.reduce((s,[f,p,a])=>s+a*sin(u*f*TAU+p),0)/1.8};
const path=(x,f,w,st)=>{x.beginPath();for(let u=-4;u<=w+st;u+=st){const y=f(u);u<0?x.moveTo(u,y):x.lineTo(u,y)}};
const K=[
function more(r,w,h){const H=192+r()*30,n=30,top=h*(.56+r()*.08),mx=w*(.62+r()*.24),my=h*(.13+r()*.06),A=Array.from({length:n},()=>[r()*TAU,r()*TAU,.7+r()*.6]);const S=dots(r,30,w,top*.8);
 return(x,t)=>{stars(x,S,t,H,.7);glow(x,mx,my,w*.8,H,80,62,.42);glow(x,mx,top,w*.7,H,80,55,.3);x.fillStyle=disc(H-150,60,93);x.beginPath();x.arc(mx,my,w*.055,0,TAU);x.fill();
  for(let i=0;i<n;i++){const d=i/n,y=top+pow(d,1.5)*(h-top)*1.05,am=2+d*13;const[a,b,c]=A[i];path(x,u=>y+am*sin(u/w*(9-5*d)*c+a+t*(.35+.3*d))+am*.5*sin(u/w*(17-8*d)+b-t*.5),w,8);
   x.lineTo(w+8,h);x.lineTo(-4,h);x.fillStyle=hsl(H+d*14,85,7+9*(1-d),.82);x.fill();
   const g=x.createLinearGradient(0,0,w,0),c0=max(.05,min(.95,mx/w));g.addColorStop(0,hsl(H,80,55,.16));g.addColorStop(c0,hsl(H,90,80,.85-.35*d));g.addColorStop(1,hsl(H,80,55,.16));
   path(x,u=>y+am*sin(u/w*(9-5*d)*c+a+t*(.35+.3*d))+am*.5*sin(u/w*(17-8*d)+b-t*.5),w,8);x.strokeStyle=g;x.lineWidth=.8+d;x.stroke()}}},
function hviezdy(r,w,h){const H=222+r()*46,S=dots(r,190,w,h),a=-.5-r()*.5,B=[];for(let i=0;i<230;i++){const u=(r()-.5)*2.4*h,v=(r()+r()+r()-1.5)*w*.36;B.push([w*.55+u*cos(a)-v*sin(a),h*.4+u*sin(a)+v*cos(a),.3+r()*.8,r()*TAU,1+r()])}
 const N=5+(r()*3|0),C=[];let cx=w*(.3+r()*.2),cy=h*(.1+r()*.05);for(let i=0;i<N;i++){C.push([cx,cy]);cx=max(w*.12,min(w*.9,cx+w*(r()*.42-.13)));cy+=h*(r()*.09-.02)}const sh=r()*9;
 return(x,t)=>{for(let i=-2;i<3;i++)glow(x,w*.55+i*h*.24*cos(a),h*.4+i*h*.24*sin(a),w*.62,H+i*14,75,52,.2);stars(x,B,t,H+20,.75);stars(x,S,t,H,1);
  x.strokeStyle=hsl(H,60,85,.45);x.lineWidth=.8;x.beginPath();C.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.stroke();
  C.forEach((p,i)=>{glow(x,p[0],p[1],15,46,90,80,.75);x.fillStyle='#fff';x.beginPath();x.arc(p[0],p[1],i?1.7:2.6,0,TAU);x.fill()});
  const q=(t+sh)%11;if(q<1&&t>.1){const X=w*(1.05-q*1.1),Y=h*(.06+q*.2),g=x.createLinearGradient(X,Y,X+80,Y-29);g.addColorStop(0,hsl(46,90,92,1-q));g.addColorStop(1,hsl(46,90,92,0));x.strokeStyle=g;x.lineWidth=1.6;x.beginPath();x.moveTo(X,Y);x.lineTo(X+80,Y-29);x.stroke()}}},
function hory(r,w,h){const H=228+r()*70,n=5,peaks=q=>{let P=[r()*.6,r()*.6+.2];for(let k=.62;P.length<130;k*=.5){const N=[];for(let i=0;i<P.length-1;i++)N.push(P[i],(P[i]+P[i+1])/2+(r()-.42)*k*q);N.push(P.at(-1));P=N}return P};
 const L=Array.from({length:n},(_,i)=>{const P=peaks(1.15-.1*i),b=h*(.6+i*.095),a=h*(.17-.02*i);return P.map((v,j)=>[j/(P.length-1)*w,b-a*v])}),S=dots(r,90,w,h*.5),sx=w*(.2+r()*.6);
 return(x,t)=>{stars(x,S,t,H);glow(x,sx,h*.53,w*1.05,H+88,85,60,.55);glow(x,sx,h*.53,w*.4,H+125,95,72,.4);
  L.forEach((P,i)=>{const d=i/(n-1),line=()=>{x.beginPath();P.forEach(([u,v],j)=>j?x.lineTo(u,v):x.moveTo(u,v))};line();x.lineTo(w,h);x.lineTo(0,h);const g=x.createLinearGradient(0,h*(.42+i*.09),0,h*(.7+i*.09));g.addColorStop(0,hsl(H+34*(1-d),36,31-26*d));g.addColorStop(1,hsl(H+60*(1-d),34,20-17*d));x.fillStyle=g;x.fill();
   line();x.strokeStyle=hsl(H+105*(1-d),85,82,.75-.5*d);x.lineWidth=1;x.stroke();
   if(i<4)glow(x,w*(.5+.4*sin(t*.05+i*2)),h*(.68+i*.085),w*.6,H+50,40,62,.1)})}},
function pust(r,w,h){const H=26+r()*14,n=5,sx=w*(.74+r()*.16),sy=h*(.2+r()*.08),S=dots(r,36,w,h*.4),L=Array.from({length:n},(_,i)=>{const p=r()*TAU,q=r()*TAU,k=.6+r()*.7,b=h*(.58+i*.095);return u=>b+h*.045*sin(u/w*PI*k*1.6+p)+h*.014*sin(u/w*PI*3+q)}),G=dots(r,70,w,h*.5);
 return(x,t)=>{stars(x,S,t,H+10,.6);glow(x,sx,sy,w*.9,H,95,55,.55);glow(x,sx,h*.55,w*.8,H,95,50,.25);x.fillStyle=disc(H+12,95,80);x.beginPath();x.arc(sx,sy,w*.085,0,TAU);x.fill();
  L.forEach((f,i)=>{const d=i/(n-1);path(x,f,w,5);x.lineTo(w+5,h);x.lineTo(-4,h);const g=x.createLinearGradient(sx,h*.5,w-sx,h);g.addColorStop(0,hsl(H,80,42-26*d));g.addColorStop(1,hsl(H-14,80,11-6*d));x.fillStyle=g;x.fill();
   for(let j=0;j<7;j++){path(x,u=>f(u)+j*(5+4*d)+2.5*sin(u/w*11+j*.7+t*.2),w,7);x.strokeStyle=hsl(H+10,95,74,(.42-.055*j)*(1-.5*d));x.lineWidth=.8;x.stroke()}});
  for(const[u,v,q,p,f]of G){const X=(u+t*(14+f*16))%(w+20)-10;x.fillStyle=hsl(H+14,90,80,.5);x.fillRect(X,h*.55+v*.8+4*sin(t+p),1+q,.9)}}},
function ohen(r,w,h){const H=12+r()*12,cx=w*(.42+r()*.2),E=Array.from({length:130},()=>[r()*2-1,r(),.07+r()*.13,r()*TAU,.6+pow(r(),3)*2.4]),F=Array.from({length:34},(_,i)=>[(r()+r()-1)*.75,.1+r()*.24,r()*TAU,.6+r()]);
 return(x,t)=>{glow(x,cx,h*1.02,h*.62,H,95,50,.75);glow(x,cx,h*1.02,h*.32,H+24,100,60,.7);x.globalCompositeOperation='lighter';
  for(const[u,l,p,f]of F){const b=cx+u*w,hh=h*l*(1-abs(u)*.7)*(.88+.12*sin(t*2*f+p)),s=9*sin(t*1.3*f+p),q=w*.075;x.beginPath();x.moveTo(b-q,h);x.bezierCurveTo(b-q*1.3,h-hh*.45,b+s-q*.2,h-hh*.6,b+s*2,h-hh);x.bezierCurveTo(b+s+q*.5,h-hh*.55,b+q*1.3,h-hh*.4,b+q,h);const g=x.createLinearGradient(0,h,0,h-hh);g.addColorStop(0,hsl(H+22,100,52,.17));g.addColorStop(.5,hsl(H+6,100,46,.13));g.addColorStop(1,hsl(H-8,100,42,0));x.fillStyle=g;x.fill()}
  for(const[u,v,s,p,q]of E){const k=(v+t*s)%1,X=cx+u*w*.55*(.4+k)+16*sin(k*9+p),Y=h*(1-k*1.02);x.fillStyle=hsl(H+30*(1-k),100,68,pow(1-k,.8));x.beginPath();x.arc(X,Y,q*(1-k*.5),0,TAU);x.fill()}x.globalCompositeOperation='source-over'}},
function svetlo(r,w,h){const H=36+r()*16,cx=w*(.55+r()*.3),cy=h*(.13+r()*.06),R=Array.from({length:84},(_,i)=>[i/84*TAU+r()*.05,.35+pow(r(),2)*.85,.006+r()*.028,r()*TAU]),D=dots(r,60,w,h);
 return(x,t)=>{x.globalCompositeOperation='lighter';for(const[a,l,q,p]of R){const b=a+t*.012,L=h*l*(.93+.07*sin(t*.7+p)),g=x.createRadialGradient(cx,cy,w*.06,cx,cy,L);g.addColorStop(0,hsl(H,95,72,.42));g.addColorStop(.4,hsl(H-8,90,56,.14));g.addColorStop(1,hsl(H-14,90,50,0));x.fillStyle=g;x.beginPath();x.moveTo(cx,cy);x.lineTo(cx+L*cos(b-q),cy+L*sin(b-q));x.lineTo(cx+L*cos(b+q),cy+L*sin(b+q));x.fill()}
  if(!api.light){glow(x,cx,cy,w*.85,H-6,95,58,.5);glow(x,cx,cy,w*.24,H+8,100,88,1)}x.globalCompositeOperation='source-over';if(api.light){glow(x,cx,cy,w*.5,H,60,4,1);glow(x,cx,cy,w*.24,H,60,2,1)}stars(x,D,t,H,.55)}},
function dazd(r,w,h){const H=208+r()*24,D=Array.from({length:200},()=>[r()*1.3,r(),.35+r()*.65]),C=Array.from({length:16},()=>[r()*w,r()*h*.13,w*(.24+r()*.26),r()*TAU]),P=Array.from({length:16},()=>[r()*w,h*(.8+r()*.19),r(),.25+r()*.3]);
 return(x,t)=>{for(const[u,v,q,p]of C)glow(x,u+9*sin(t*.12+p),v,q,H,35,64,.23);x.lineCap='round';
  for(const[u,v,z]of D){const Y=((v+t*.55*z)%1.1-.05)*h,X=u*w-Y*.16,l=12+26*z;x.strokeStyle=hsl(H,75,82,.1+.42*z*z);x.lineWidth=.5+z*.8;x.beginPath();x.moveTo(X,Y);x.lineTo(X-l*.16,Y+l);x.stroke()}
  for(const[u,v,p,s]of P){const k=(p+t*s)%1;x.strokeStyle=hsl(H,75,82,.6*(1-k));x.lineWidth=1;x.beginPath();x.ellipse(u,v,4+k*32,1.4+k*9,0,0,TAU);x.stroke()}}},
function strom(r,w,h){const H=88+r()*60,B=[],L=[],bx=w*(.62+r()*.16);(function g(X,Y,a,l,d){const X2=X+l*cos(a),Y2=Y+l*sin(a);B.push([X,Y,X2,Y2,d]);if(d<=0||l<5){L.push([X2,Y2,1.2+r()*2.6,r()*TAU,r()]);return}const n=r()<.3?3:2;for(let i=0;i<n;i++)g(X2,Y2,a+(i-(n-1)/2)*(.55+r()*.35)+(r()-.5)*.3,l*(.7+r()*.16),d-1);if(d<4)L.push([X2,Y2,1+r()*2,r()*TAU,r()])})(bx,h*.99,-PI/2-.06,h*.15,8);const F=dots(r,20,w,h);
 return(x,t)=>{glow(x,bx,h*.52,w*.95,H,60,44,.4);x.lineCap='round';const sw=(X,Y)=>X+(h-Y)/h*5*sin(t*.6+Y/90);
  for(const[a,b,c,d,e]of B){x.strokeStyle=hsl(H-40,34,30+(8-e)*5,.95);x.lineWidth=max(.6,pow(e,1.55)*.42);x.beginPath();x.moveTo(sw(a,b),b);x.lineTo(sw(c,d),d);x.stroke()}
  for(const[a,b,q,p,k]of L){x.fillStyle=k>.93?hsl(18,95,62,.95):hsl(H+k*30-10,72,46+k*28,.5+.3*sin(t*.8+p));x.beginPath();x.arc(sw(a,b),b,q,0,TAU);x.fill()}
  for(const[a,b,q,p,f]of F){x.fillStyle=hsl(H+15,75,66,.6);x.beginPath();x.arc((a+22*sin(t*.4+p)+w)%w,(b+t*9*f)%h,q+.5,0,TAU);x.fill()}}},
function obilie(r,w,h){const H=38+r()*10,n=105,S=Array.from({length:n},(_,i)=>[r()*1.1*w-w*.05,.24+r()*.17+.09*i/n,r()*TAU,i/n]),sx=w*(.2+r()*.6);
 return(x,t)=>{glow(x,sx,h*.55,w*.95,H-8,92,54,.5);x.lineCap='round';for(const[u,l,p,z]of S){const L=h*l,b=(17+13*sin(t*.8+u/w*4))*(.6+.6*z)+6*sin(t*1.7+p),tx=u+b,ty=h-L;x.strokeStyle=hsl(H,65,24+34*z,.45+.5*z);x.lineWidth=.6+z*.7;x.beginPath();x.moveTo(u,h);x.quadraticCurveTo(u,h-L*.6,tx,ty);x.stroke();
   x.fillStyle=hsl(H+4,88,38+32*z,.5+.5*z);const a=.12+b*.018;for(let j=0;j<6;j++)for(const s of[-1,1]){const q=j*5*(.6+.5*z);x.beginPath();x.ellipse(tx+sin(a)*-q+s*2.1,ty+q*cos(a),1.4*(.6+.5*z),3.5*(.6+.5*z),a+s*.42,0,TAU);x.fill()}}}},
function chram(r,w,h){const H=268+r()*40,n=9+(r()*4|0),cx=w*(.54+r()*.14),pt=r()<.5;
 return(x,t)=>{const by=h*1.0,arch=k=>{const W=w*(.105+.6*k),Y=h*(.735-.6*k);x.beginPath();x.moveTo(cx-W,by);x.lineTo(cx-W,Y+W);if(pt){x.quadraticCurveTo(cx-W,Y+W*.25,cx,Y-W*.25);x.quadraticCurveTo(cx+W,Y+W*.25,cx+W,Y+W)}else x.arc(cx,Y+W,W,PI,0);x.lineTo(cx+W,by)};
  glow(x,cx,h*.68,w*.85,H,65,50,.34);for(let i=n;i>=0;i--){const k=pow(i/n,1.25);arch(k);x.fillStyle=hsl(H+20*(1-k),55,3+13*(1-k),.5);x.fill();x.strokeStyle=hsl(H+110*pow(1-k,2.2),80,72,.2+.68*(1-k)*(.86+.14*sin(t*.9-i*.8)));x.lineWidth=.8+1.1*(1-k);x.stroke()}
  arch(0);const g=x.createLinearGradient(0,h*.72,0,h);g.addColorStop(0,hsl(42,95,78,.95));g.addColorStop(1,hsl(28,90,45,.55));x.fillStyle=g;x.fill();glow(x,cx,h*.82,w*.5,38,95,62,.5)}},
function kopije(r,w,h){const H=352+r()*14,n=52,S=Array.from({length:n},(_,i)=>[(i+r()*.8)/n*1.15*w-w*.07,.3+pow(r(),1.6)*.32,(r()-.5)*.14,r(),r()*TAU]).sort((a,b)=>a[3]-b[3]),E=dots(r,46,w,h);
 return(x,t)=>{glow(x,w*.5,h*.78,w*1.05,H,85,42,.5);glow(x,w*.7,h*.6,w*.5,H+24,90,50,.28);for(const[u,l,a,z,p]of S){const A=a+.012*sin(t*.9+p),L=h*l,tx=u+L*sin(A),ty=h-L*cos(A);const g=x.createLinearGradient(tx,ty,u,h);g.addColorStop(0,hsl(H+14,60,40+42*z,.95));g.addColorStop(1,hsl(H,70,14,.3));x.strokeStyle=g;x.lineWidth=.8+1.3*z;x.beginPath();x.moveTo(u,h);x.lineTo(tx,ty);x.stroke();
   const q=2.4+2.8*z;x.save();x.translate(tx,ty);x.rotate(A);x.fillStyle=hsl(H+18,65,50+38*z);x.beginPath();x.moveTo(0,-q*4.4);x.lineTo(q,0);x.lineTo(0,q*1.1);x.lineTo(-q,0);x.fill();x.restore()}
  for(const[a,b,q,p,f]of E){x.fillStyle=hsl(H+20,95,64,.6);x.beginPath();x.arc(a+9*sin(t*.5+p),((b-t*11*f)%h+h)%h,q,0,TAU);x.fill()}}},
function struny(r,w,h){const H=286+r()*60,n=26,A=Array.from({length:n},()=>[1+(r()*3|0),r()*TAU,.5+r()]),y0=h*(.7+r()*.06),am=h*.15,p0=r()*TAU;
 return(x,t)=>{glow(x,w*.5,y0,w*.85,H,75,46,.36);x.globalCompositeOperation='lighter';for(let i=0;i<n;i++){const[k,p,s]=A[i],d=i/n-.5;path(x,u=>{const e=pow(sin(PI*max(0,min(1,u/w))),1.4);return y0+d*h*.06+e*am*(sin(u/w*TAU*1.15+p0+d*2.8+t*.35)*.72+.34*sin(u/w*TAU*k+p+t*s))},w,6);
   x.strokeStyle=hsl(H+d*110,88,68,.5);x.lineWidth=1.1;x.stroke()}x.globalCompositeOperation='source-over'}},
function vietor(r,w,h){const H=166+r()*34,P=Array.from({length:120},()=>[r()*1.3-.15,r(),r(),.4+r()*.6]),a=1.2+r()*1.4,b=r()*TAU,c=r()*TAU;const F=(u,v)=>sin(u*a*2.1+b)*1.1+cos(v*2.7+c+u)*.9-.35;
 const L=P.map(([u,v,p,q])=>{const Q=[[u*w,v*h]];let X=u,Y=v;for(let i=0;i<46;i++){const f=F(X,Y);X+=.017*cos(f);Y+=.0085*sin(f);Q.push([X*w,Y*h])}return[Q,p,q]});
 return(x,t)=>{glow(x,w*.6,h*.28,w*.95,H,72,42,.32);glow(x,w*.25,h*.88,w*.8,H+34,72,42,.32);x.lineCap='round';for(const[Q,p,q]of L){x.strokeStyle=hsl(H+q*34,62,62,.14);x.lineWidth=.8;x.beginPath();Q.forEach((e,i)=>i?x.lineTo(...e):x.moveTo(...e));x.stroke();
   const k=(p+t*.09*q)%1*Q.length|0,m=min(Q.length-1,k+13);if(m-k>1){const g=x.createLinearGradient(...Q[k],...Q[m]);g.addColorStop(0,hsl(H+q*34,85,74,0));g.addColorStop(1,hsl(H+q*34,90,84,.85*q));x.strokeStyle=g;x.lineWidth=1.5;x.beginPath();for(let i=k;i<=m;i++)i===k?x.moveTo(...Q[i]):x.lineTo(...Q[i]);x.stroke()}}}},
function kriz(r,w,h){const cx=w*.68,cy=h*.36,S=dots(r,80,w,h);
 return(x,t)=>{const k=.94+.06*sin(t*.6);stars(x,S,t,30,.45);glow(x,cx,cy,w*1.05,14,92,42,.5*k);glow(x,cx,cy,w*.42,40,100,70,.6*k);
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,hsl(40,100,80,0));g.addColorStop(.2,hsl(42,100,88,.95));g.addColorStop(.42,hsl(44,100,95));g.addColorStop(1,hsl(22,95,52,.1));x.fillStyle=g;x.fillRect(cx-3.5,0,7,h);
  const q=x.createLinearGradient(cx-w*.36,0,cx+w*.36,0);q.addColorStop(0,hsl(30,100,75,0));q.addColorStop(.5,hsl(44,100,95));q.addColorStop(1,hsl(30,100,75,0));x.fillStyle=q;x.fillRect(cx-w*.36,cy-3.5,w*.72,7)}},
function kruhy(r,w,h){const H=[24,44,190,320,150][r()*5|0]+r()*18,cx=w*(.66+r()*.24),cy=h*(.76+r()*.12),f=Array.from({length:5},(_,i)=>[i+2,r()*TAU,.045/(1+i*.4)]),n=34,W=Array.from({length:n},()=>[r(),r()*TAU,.35+r()*1.5]);
 return(x,t)=>{glow(x,cx,cy,w*.95,H,72,42,.4);for(let i=1;i<=n;i++){const R=w*.036*i,[a,b,l]=W[i-1];x.beginPath();for(let j=0;j<=90;j++){const u=j/90*TAU;let q=1;for(const[k,p,m]of f)q+=m*sin(k*u+p+i*.055+t*.05);const X=cx+R*q*cos(u),Y=cy+R*q*sin(u);j?x.lineTo(X,Y):x.moveTo(X,Y)}
   x.strokeStyle=hsl(H+a*18,76,48+a*28,(.8-.62*i/n)*(.7+.3*sin(t*.8-i*.35)));x.lineWidth=.6+l*1.1;x.stroke()}
  glow(x,cx,cy,w*.1,H+15,95,82,.9)}}
];
const scene=(kind,seed,w,h)=>{const d=K[kind](rng(seed),w,h);return(x,t=0)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.save();d(x,t);x.restore()}};
return Object.assign(api,{scene,names:K.map(f=>f.name)})})();
