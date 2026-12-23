(() => {

const $=i=>document.getElementById(i),R=Math.sqrt(3)/2,H=10*R,U=60,M=.12*H;
const A=[0,H],B=[-5,0],C=[5,0],N=[[0,1],[-R,-.5],[R,-.5]],K=[0,5*R,5*R],S=[[B,C],[C,A],[A,B]],sub='₁₂₃';
const st={p:[1.8,3.4],areas:false,out:false};
const dist=p=>N.map((n,i)=>n[0]*p[0]+n[1]*p[1]+K[i]);
const px=p=>[p[0]*U,-p[1]*U],pt=p=>px(p).map(v=>v.toFixed(1)).join(' ');
const add=(p,v,k)=>[p[0]+v[0]*k,p[1]+v[1]*k];
const fix=v=>(Math.abs(v)<5e-4?0:v).toFixed(3).replace('-','−');
function clamp(p){
  const m=st.out?M:0;
  if(dist(p).every(d=>d>=-m))return p;
  const g=[0,H/3],k=1+3*m/H,V=[A,B,C].map(v=>[v[0]*k,g[1]+(v[1]-g[1])*k]);
  let best,bd=1/0;
  V.forEach((a,i)=>{const b=V[(i+1)%3],u=[b[0]-a[0],b[1]-a[1]];
    const t=Math.max(0,Math.min(1,((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]**2+u[1]**2)));
    const q=add(a,u,t),e=Math.hypot(p[0]-q[0],p[1]-q[1]);if(e<bd){bd=e;best=q}});
  return best;
}
const col=i=>`var(--c-${'abc'[i]})`;
$('fig').innerHTML=`<g id="shade"></g><g id="ext" stroke="var(--color-text-faint)" stroke-width="1.5" stroke-dasharray="4 7"></g>
<path d="M${pt(A)}L${pt(B)}L${pt(C)}Z" fill="none" stroke="var(--color-text)" stroke-width="3" stroke-linejoin="round"/>
<path d="M${pt(A)}L0 0" stroke="var(--color-text)" stroke-width="3" stroke-dasharray="3 7"/>
<text x="0" y="${-H*U-16}" text-anchor="middle" fill="var(--color-text)">A</text><text x="-326" y="30" fill="var(--color-text)">B</text><text x="308" y="30" fill="var(--color-text)">C</text>
<text x="-26" y="${-H*U*.7}" fill="var(--color-text)">h</text><g id="perp"></g>
<g id="P" tabindex="0" role="application" aria-label="Point P. Use the arrow keys to move it."><circle r="44" fill="transparent"/><circle class="halo" r="19" fill="var(--color-text)" fill-opacity=".16"/><circle r="8" fill="var(--color-text)"/></g>
<text id="Pl" fill="var(--color-text)" pointer-events="none">P</text>`;
$('vals').innerHTML=[0,1,2].map(i=>`<div class="readout-row k${i+1}"><span>d${sub[i]}, to ${['BC','CA','AB'][i]}</span><span class="coord" id="v${i}"></span></div>`).join('')+'<div class="readout-row"><span>Sum</span><span class="coord" id="vs"></span></div><div class="readout-row"><span>Altitude h</span><span class="coord" id="vh"></span></div>';
const presets={Centre:[0,H/3],'On a side':[2,0],'At a vertex':A,Random:null};
$('pre').innerHTML=Object.keys(presets).map(k=>`<button type="button" class="btn">${k}</button>`).join('');
function draw(){
  const p=st.p,d=dist(p),feet=d.map((v,i)=>add(p,N[i],-v));
  $('fig').setAttribute('viewBox',st.out?'-425 -665 850 755':'-350 -575 700 625');
  $('fig').classList.toggle('wide',st.out);
  $('ext').innerHTML=st.out?S.map(([a,b])=>{const u=[(b[0]-a[0])/10,(b[1]-a[1])/10];return `<path d="M${pt(a)}L${pt(add(a,u,-2.2))}M${pt(b)}L${pt(add(b,u,2.2))}"/>`}).join(''):'';
  $('shade').innerHTML=st.areas?S.map(([a,b],i)=>`<path d="M${pt(p)}L${pt(a)}L${pt(b)}Z" fill="${col(i)}" fill-opacity="${d[i]<0?.5:.24}" stroke="${col(i)}" stroke-width="1.5"/>`).join(''):'';
  $('perp').innerHTML=d.map((v,i)=>{
    const f=feet[i],n=N[i],t=[-n[1],n[0]],q=Math.sign(v)*.24;let o=`<path d="M${pt(p)}L${pt(f)}" stroke="${col(i)}" stroke-width="6" stroke-linecap="round"/>`;
    if(Math.abs(v)>.4){const a=add(f,t,.24),b=add(a,n,q),c=add(f,n,q);o+=`<path d="M${pt(a)}L${pt(b)}L${pt(c)}" fill="none" stroke="${col(i)}" stroke-width="2.5"/>`}
    o+=`<circle cx="${px(f)[0]}" cy="${px(f)[1]}" r="5" fill="${col(i)}"/>`;
    if(Math.abs(v)>.9){const m=px(add(add(p,n,-v*.55),t,i==0?-.42:.42));o+=`<text x="${m[0]}" y="${m[1]+9}" text-anchor="middle" fill="${col(i)}">d${sub[i]}</text>`}
    return o}).join('');
  $('P').setAttribute('transform',`translate(${pt(p)})`);
  const l=px(p);$('Pl').setAttribute('x',l[0]-42);$('Pl').setAttribute('y',l[1]+30);
  const w=v=>v/H*(st.out?100/1.25:100);
  $('alt').style.cssText=`left:0;width:${w(H)}%`;
  let x=0;const seg=(v,i,back)=>{const L=Math.abs(v),s=back?x-L:x;x+=v;return `<i style="left:${w(s)}%;width:${w(L)}%;background:${col(i)}"></i>`};
  $('pos').innerHTML=d.map((v,i)=>v>0?seg(v,i):'').join('');
  const anyNeg=d.some(v=>v<-5e-4);
  $('neg').innerHTML=anyNeg?d.map((v,i)=>v<0?seg(v,i,true):'').join(''):'';
  $('neg').style.display=st.out?'block':'none';
  $('sumlab').textContent=st.out?'d₁ + d₂ + d₃, with negatives stepping back below':'d₁ + d₂ + d₃';
  d.forEach((v,i)=>$('v'+i).textContent=fix(v));
  $('vs').textContent=fix(d[0]+d[1]+d[2]);$('vh').textContent=fix(H);
  const z=d.filter(v=>Math.abs(v)<5e-4).length,eq=Math.max(...d)-Math.min(...d)<5e-3;
  const msg=anyNeg?'P is outside, so at least one distance is negative. The signed sum is still h.':z==2?'P is at a vertex: two distances are zero and the third is the altitude itself.':z==1?'P is on a side: one distance is zero and the other two make up h.':eq?'P is at the centre: all three distances equal h/3, the inradius.':'';
  if($('note').textContent!==msg)$('note').textContent=msg;
  $('areas').checked=st.areas;$('out').checked=st.out;
}
const move=p=>{st.p=clamp(p);draw()};
const at=e=>{const m=$('fig').getScreenCTM().inverse(),q=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);return [q.x/U,-q.y/U]};
let off=null,dragged=false;
$('P').addEventListener('pointerdown',e=>{const q=at(e);off=[st.p[0]-q[0],st.p[1]-q[1]];dragged=true;$('P').setPointerCapture(e.pointerId)});
$('P').addEventListener('pointermove',e=>{if(off){const q=at(e);move([q[0]+off[0],q[1]+off[1]])}});
for(const n of['pointerup','pointercancel'])$('P').addEventListener(n,()=>{off=null;setTimeout(()=>dragged=false)});
$('fig').addEventListener('click',e=>{if(!dragged)move(at(e))});
$('P').addEventListener('keydown',e=>{const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];if(v){e.preventDefault();move(add(st.p,v,e.shiftKey?.5:.1))}});
$('pre').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;let p=presets[b.textContent];
  if(!p){let u=Math.random(),v=Math.random();if(u+v>1){u=1-u;v=1-v}p=[B[0]+10*u+5*v,H*v]}move(p)});
$('areas').addEventListener('change',e=>{st.areas=e.target.checked;draw()});
$('out').addEventListener('change',e=>{st.out=e.target.checked;move(st.p)});
draw();
})();
