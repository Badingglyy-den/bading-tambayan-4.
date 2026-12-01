(()=>{"use strict";
const canvas=document.getElementById("vcWorldCanvas"),host=canvas?.parentElement;if(!canvas||!host)return;
const ctx=canvas.getContext("2d",{alpha:true,desynchronized:true});if(!ctx)return;
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
let w=0,h=0,dpr=1,raf=0,last=0,t=0,visible=true;
const motes=Array.from({length:38},()=>({x:Math.random(),y:Math.random(),v:.00008+Math.random()*.00015,r:.5+Math.random()*1.3,p:Math.random()*6.28}));
function resize(){const r=host.getBoundingClientRect();w=Math.max(1,r.width);h=Math.max(1,r.height);dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);paint(0)}
function rr(x,y,a,b,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,a,b,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function paint(dt){if(!w||!h)return;t+=dt;ctx.clearRect(0,0,w,h);
let bg=ctx.createLinearGradient(0,0,0,h);bg.addColorStop(0,"#40313e");bg.addColorStop(.65,"#49343b");bg.addColorStop(1,"#211b29");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
let glow=ctx.createRadialGradient(w*.52,h*.36,1,w*.52,h*.36,w*.55);glow.addColorStop(0,"rgba(255,194,133,.2)");glow.addColorStop(1,"transparent");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
// bookcase
rr(w*.055,h*.16,w*.27,h*.49,4,"#29232e","#a17b67");for(let row=0;row<3;row++){let y=h*(.29+row*.15);ctx.fillStyle="#b18467";ctx.fillRect(w*.06,y,w*.26,2);for(let b=0;b<8;b++){let bh=h*(.07+((b*7+row*3)%5)*.012);ctx.fillStyle=["#b77b65","#758575","#c49a70","#79677e","#a66c59"][(b+row)%5];ctx.fillRect(w*(.07+b*.029),y-bh,w*.018,bh)}}
// window and night city
let x=w*.68,y=h*.12,ww=w*.265,hh=h*.51;rr(x,y,ww,hh,6,"#1d1c2a","#bd8c6b");let sky=ctx.createLinearGradient(0,y,0,y+hh);sky.addColorStop(0,"#263a59");sky.addColorStop(.65,"#66758b");sky.addColorStop(1,"#bd8978");ctx.fillStyle=sky;ctx.fillRect(x+6,y+6,ww-12,hh-12);ctx.save();ctx.beginPath();ctx.rect(x+6,y+6,ww-12,hh-12);ctx.clip();for(let b=0;b<13;b++){let bx=x+b*ww/11,bh=hh*(.2+(b*13%7)*.035);ctx.fillStyle=b%2?"#283149":"#30364c";ctx.fillRect(bx,y+hh*.78-bh,ww*.075,bh);for(let k=0;k<4;k++){ctx.fillStyle="rgba(255,210,151,.75)";ctx.fillRect(bx+3+k*4,y+hh*.78-bh+7,2,3)}}
if(!reduce.matches){ctx.strokeStyle="rgba(224,233,245,.35)";ctx.lineWidth=1;for(let r=0;r<24;r++){let rx=x+((r*47+t*.015)%(ww-10))+5,ry=y+((r*31+t*.05)%(hh-10))+5;ctx.beginPath();ctx.moveTo(rx,ry);ctx.lineTo(rx-2,ry+9);ctx.stroke()}}ctx.restore();ctx.fillStyle="#c18e6b";ctx.fillRect(x+ww*.49,y,5,hh);ctx.fillRect(x,y+hh*.52,ww,5);
// warm pendant lamps
[.43,.55,.63].forEach((p,i)=>{let lx=w*p,ly=h*.2;ctx.strokeStyle="#211b25";ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(lx,0);ctx.lineTo(lx,ly);ctx.stroke();let l=ctx.createRadialGradient(lx,ly,1,lx,ly,h*.27);l.addColorStop(0,"rgba(255,203,139,.23)");l.addColorStop(1,"transparent");ctx.fillStyle=l;ctx.fillRect(lx-h*.27,ly-h*.02,h*.54,h*.55);ctx.fillStyle="#e7bd8c";ctx.beginPath();ctx.moveTo(lx-17,ly);ctx.quadraticCurveTo(lx,ly-17,lx+17,ly);ctx.lineTo(lx+10,ly+11);ctx.lineTo(lx-10,ly+11);ctx.fill()});
// counter and espresso machine
let cy=h*.62,wood=ctx.createLinearGradient(0,cy,0,h*.85);wood.addColorStop(0,"#bd8a69");wood.addColorStop(1,"#69463e");rr(0,cy,w*.57,h*.23,3,wood);ctx.fillStyle="#d4a17b";ctx.fillRect(0,cy,w*.57,4);rr(w*.39,h*.43,w*.12,h*.17,5,"#27232c","#b68768");rr(w*.405,h*.46,w*.09,h*.07,3,"#a8785d");
// coffee cup and rising steam
rr(w*.25,h*.57,w*.055,h*.06,4,"#f0dfca");if(!reduce.matches){ctx.strokeStyle="rgba(255,239,218,.65)";for(let k=0;k<3;k++){let q=(t*.0005+k*.34)%1;ctx.globalAlpha=Math.sin(q*Math.PI)*.7;ctx.beginPath();ctx.moveTo(w*(.266+k*.013),h*(.56-q*.1));ctx.quadraticCurveTo(w*(.25+k*.013),h*(.53-q*.1),w*(.27+k*.013),h*(.51-q*.1));ctx.stroke()}ctx.globalAlpha=1}
// timber floor and plush sofa
let floor=ctx.createLinearGradient(0,h*.84,0,h);floor.addColorStop(0,"#49343a");floor.addColorStop(1,"#211d2a");ctx.fillStyle=floor;ctx.fillRect(0,h*.84,w,h*.16);ctx.strokeStyle="rgba(230,183,144,.16)";for(let k=0;k<6;k++){ctx.beginPath();ctx.moveTo(k*w/5,h*.84);ctx.lineTo(k*w/5-w*.04,h);ctx.stroke()}rr(w*.72,h*.67,w*.21,h*.18,14,"#796074","#bd947b");rr(w*.74,h*.69,w*.055,h*.14,8,"#987b8e");rr(w*.805,h*.69,w*.055,h*.14,8,"#987b8e");rr(w*.87,h*.69,w*.045,h*.14,8,"#987b8e");
// floating dust motes
if(!reduce.matches)motes.forEach(p=>{p.y-=p.v*dt;if(p.y<-.02){p.y=1.02;p.x=Math.random()}ctx.globalAlpha=.25+.6*(.5+.5*Math.sin(t*.002+p.p));ctx.fillStyle="#ffe1b1";ctx.beginPath();ctx.arc(p.x*w,p.y*h,p.r,0,Math.PI*2);ctx.fill()});ctx.globalAlpha=1;
let v=ctx.createRadialGradient(w*.5,h*.48,h*.12,w*.5,h*.48,h*.8);v.addColorStop(0,"transparent");v.addColorStop(1,"rgba(10,8,16,.35)");ctx.fillStyle=v;ctx.fillRect(0,0,w,h)}
function frame(now){if(!visible)return;let dt=Math.min(40,now-(last||now));last=now;paint(dt);raf=requestAnimationFrame(frame)}
const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(visible&&!reduce.matches&&!raf){last=0;raf=requestAnimationFrame(frame)}else if(!visible&&raf){cancelAnimationFrame(raf);raf=0}});io.observe(host);
new ResizeObserver(resize).observe(host);document.addEventListener("visibilitychange",()=>{visible=!document.hidden;if(visible&&!reduce.matches&&!raf)raf=requestAnimationFrame(frame);else if(!visible&&raf){cancelAnimationFrame(raf);raf=0}});
if(!reduce.matches)raf=requestAnimationFrame(frame);resize();
})();