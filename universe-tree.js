
(() => {
  "use strict";
  const PERSONAL_KEY = "bt_universe_tree_preview_session_v1";
  const state = { nurtures: 0, blooms: 0, location: "sanctuary", raf: 0, canvas: null, ctx: null, particles: [], width: 0, height: 0, last: 0, reduced: window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches };
  const tree3d = { renderer:null, scene:null, camera:null, group:null, clock:null, canvas:null, light:null };
  const $ = (s, root=document) => root.querySelector(s);
  const safeText = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function loadSession(){ try { const v=JSON.parse(sessionStorage.getItem(PERSONAL_KEY)||"{}"); state.nurtures=Number(v.nurtures)||0; state.blooms=Number(v.blooms)||0; } catch(_){} }
  function saveSession(){ try { sessionStorage.setItem(PERSONAL_KEY,JSON.stringify({nurtures:state.nurtures,blooms:state.blooms})); } catch(_){} }
  function insertPreview(){
    const home=$("#home"); if(!home || $("#btTreePreview")) return;
    const card=document.createElement("section"); card.id="btTreePreview"; card.setAttribute("aria-labelledby","btTreePreviewTitle");
    card.innerHTML='<div class="bt-tree-preview-inner"><div class="bt-tree-preview-art"><canvas id="btTreePreviewCanvas" aria-hidden="true"></canvas></div><div class="bt-tree-preview-copy"><p class="eyebrow">A NEW SANCTUARY IS AWAKENING</p><h2 id="btTreePreviewTitle">The Universe Tree</h2><p>A living heart at the center of our little universe. Every member leaves a little light; together, we help its branches reach the stars.</p><div class="bt-tree-preview-meta"><span class="bt-tree-chip">✧ Personal blooms</span><span class="bt-tree-chip">✦ Shared milestones</span><span class="bt-tree-chip">⌁ Hidden sanctuaries</span></div><button class="bt-tree-enter" type="button" data-open-universe-tree>Enter the sanctuary ↗</button></div></div>';
    const anchor=$("#whatsNew") || $(".stats-grid",home); if(anchor) anchor.insertAdjacentElement("afterend",card); else home.prepend(card);
    const c=$("#btTreePreviewCanvas"); if(c) drawPreview(c);
  }
  function insertMapGate(){
    const destinations=$(".verse-map-panel .map-destinations"); if(!destinations || $(".map-tree-sanctuary",destinations)) return;
    const a=document.createElement("a"); a.className="map-location map-tree-sanctuary"; a.href="#universe-tree"; a.innerHTML="<span>✧</span><strong>Universe Tree</strong><small>Shared Sanctuary</small>"; a.addEventListener("click",e=>{e.preventDefault();openWorld();});
    destinations.appendChild(a);
  }
  function createOverlay(){
    if($("#btUniverseTreeOverlay")) return;
    const wrap=document.createElement("div"); wrap.id="btUniverseTreeOverlay"; wrap.hidden=true;
    wrap.innerHTML='<div class="bt-tree-world"><header class="bt-tree-topbar"><div class="bt-tree-brand"><span class="bt-tree-brand-mark">✧</span><span><b>The Universe Tree</b><small>THE HEART OF THE TAMBAYANVERSE</small></span></div><button class="bt-tree-close" type="button" data-close-tree>✕ Close</button></header><main class="bt-tree-hero"><div class="bt-tree-heading"><div><p class="eyebrow">THE LIVING SANCTUARY · PREVIEW</p><h1 id="btTreeLocationTitle">Where every little light belongs.</h1><p id="btTreeLocationText">An ancient tree suspended between worlds. Its roots remember every kindness, its branches hold every discovery, and its heart glows brighter when we grow together.</p></div><span class="bt-tree-stage">✦ STAGE III · FLOURISHING</span></div><section class="bt-tree-scene" aria-label="Animated fantasy environment of the Universe Tree"><canvas id="btTreeWorldCanvas"></canvas><div class="bt-tree-scene-vignette"></div><span class="bt-tree-scene-caption">THE SANCTUARY OF SHARED LIGHT</span></section><div class="bt-tree-content-grid"><section class="bt-tree-panel"><h3>Two ways to help it grow</h3><p>Your own discoveries add personal blossoms. Shared milestones transform the great tree for everyone.</p><div class="bt-tree-progress-row"><span>✧ Your personal resonance</span><b id="btTreePersonalCount">0 blooms</b></div><div class="bt-tree-meter"><i id="btTreePersonalMeter" style="width:0%"></i></div><div class="bt-tree-progress-row"><span>✦ Community awakening</span><b>64% · sample</b></div><div class="bt-tree-meter"><i style="width:64%"></i></div><div class="bt-tree-actions"><button class="bt-tree-action primary" type="button" data-tree-nurture>✧ Nurture the tree</button><button class="bt-tree-action" type="button" data-tree-bloom>＋ Plant a personal bloom</button></div><p class="bt-tree-preview-note">Preview interaction only. Personal actions are kept in this browser session; community progress is illustrative and is not synced to member accounts yet.</p></section><aside class="bt-tree-panel"><h3>The tree remembers</h3><p>Milestones become part of the universe&apos;s shared story.</p><div class="bt-tree-stat-grid"><div class="bt-tree-stat"><b id="btTreeNurtures">0</b><small>YOUR NURTURES</small></div><div class="bt-tree-stat"><b id="btTreeBlooms">0</b><small>PERSONAL BLOOMS</small></div></div><div class="bt-tree-chronicle"><div class="bt-tree-entry"><span>✦</span><div><b>The first light</b><br>The sanctuary has begun to awaken.</div></div><div class="bt-tree-entry"><span>❀</span><div><b>Branches of belonging</b><br>Each world will one day leave its own mark.</div></div><div class="bt-tree-entry"><span>☾</span><div><b>Secrets beneath the roots</b><br>Hidden chambers await future milestones.</div></div></div></aside></div><section class="bt-tree-panel" style="margin-top:16px"><h3>Places within the tree</h3><p>Choose a sanctuary to preview its story. Some chambers are still waiting for community milestones.</p><div class="bt-tree-locations"><button class="bt-tree-location" data-tree-location="heart"><span>✧</span><b>Heart Chamber</b><small>The ancient light inside the trunk</small></button><button class="bt-tree-location" data-tree-location="roots"><span>⌘</span><b>Root Library</b><small>Stories held beneath the earth</small></button><button class="bt-tree-location" data-tree-location="canopy"><span>☾</span><b>Lantern Canopy</b><small>Wishes suspended among the leaves</small></button><button class="bt-tree-location locked" data-tree-location="observatory"><span>✦</span><b>Star Observatory</b><small>Opens with a future shared milestone</small></button></div></section></main></div><div class="bt-tree-toast" id="btTreeToast" role="status" aria-live="polite"></div>';
    document.body.appendChild(wrap);
    wrap.addEventListener("click",e=>{
      const close=e.target.closest("[data-close-tree]"); if(close){closeWorld();return;}
      if(e.target===wrap){closeWorld();return;}
      const nurture=e.target.closest("[data-tree-nurture]"); if(nurture){state.nurtures++;saveSession();updateMeters();toast("A ribbon of light travels through the roots ✧");return;}
      const bloom=e.target.closest("[data-tree-bloom]"); if(bloom){state.blooms++;saveSession();updateMeters();toast("A new personal blossom has taken root ❀");return;}
      const loc=e.target.closest("[data-tree-location]"); if(loc){setLocation(loc.dataset.treeLocation);}
    });
    wrap.querySelector(".bt-tree-close").addEventListener("click",closeWorld);
    const c=$("#btTreeWorldCanvas"); initThree(c);
    updateMeters();
  }
  function updateMeters(){
    $("#btTreePersonalCount").textContent=state.blooms+" blooms";
    $("#btTreePersonalMeter").style.width=Math.min(100,state.blooms*12)+"%";
    $("#btTreeNurtures").textContent=state.nurtures;
    $("#btTreeBlooms").textContent=state.blooms;
  }
  function toast(msg){const el=$("#btTreeToast");if(!el)return;el.textContent=msg;el.classList.add("show");clearTimeout(el._hide);el._hide=setTimeout(()=>el.classList.remove("show"),2300);}
  const locations={
    sanctuary:["Where every little light belongs.","An ancient tree suspended between worlds. Its roots remember every kindness, its branches hold every discovery, and its heart glows brighter when we grow together."],
    heart:["The Heart Chamber","At the center of the trunk, a living star turns every shared milestone into a pulse of warm light."],
    roots:["The Root Library","Beneath the sanctuary, luminous roots hold the stories, discoveries, and memories that shaped the universe."],
    canopy:["The Lantern Canopy","Above the clouds, little lanterns carry hopes and wishes from every corner of the Tambayanverse."],
    observatory:["The Star Observatory","A future chamber where the community can trace its greatest milestones across the constellations."]
  };
  function setLocation(key){
    state.location=key;const pair=locations[key]||locations.sanctuary;
    $("#btTreeLocationTitle").textContent=pair[0];$("#btTreeLocationText").textContent=pair[1];
    document.querySelectorAll("[data-tree-location]").forEach(b=>b.classList.toggle("active",b.dataset.treeLocation===key));
    if(key==="observatory")toast("This chamber is reserved for a future community milestone ✦");
    if(state.canvas) state.canvas.dataset.location=key;
  }
  function openWorld(){
    createOverlay();const o=$("#btUniverseTreeOverlay");o.hidden=false;document.body.style.overflow="hidden";setLocation("sanctuary");
    const c=$("#btTreeWorldCanvas");if(c)initThree(c);
    if(!state.raf)animate(0);
  }
  function closeWorld(){const o=$("#btUniverseTreeOverlay");if(o)o.hidden=true;document.body.style.overflow="";}
  function drawPreview(canvas){setupCanvas(canvas,true);drawScene(canvas.getContext("2d"),canvas.width,canvas.height,0,true);}
  function setupCanvas(canvas,preview=false){
    if(!canvas)return;
    const rect=canvas.getBoundingClientRect();const w=Math.max(320,Math.floor(rect.width||800));const h=Math.max(170,Math.floor(rect.height||480));const dpr=Math.min(1.7,window.devicePixelRatio||1);
    canvas.width=Math.floor(w*dpr);canvas.height=Math.floor(h*dpr);
    if(!preview){state.canvas=canvas;state.ctx=canvas.getContext("2d");state.width=w;state.height=h;state.dpr=dpr;}
    const ctx=canvas.getContext("2d");ctx.setTransform(dpr,0,0,dpr,0,0);
    if(!preview){state.width=w;state.height=h;state.dpr=dpr;state.ctx=ctx;}
    return {ctx,w,h};
  }
  function seeded(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
  function glow(ctx,x,y,r,color,alpha=1){ctx.save();ctx.globalAlpha=alpha;ctx.shadowColor=color;ctx.shadowBlur=r*2;const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();}
  function branch(ctx,x,y,len,angle,width,depth,seed){
    const ex=x+Math.cos(angle)*len,ey=y+Math.sin(angle)*len;
    const bend=(seeded(seed)-.5)*len*.34;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+ex)/2+bend,(y+ey)/2-bend*.35,ex,ey);
    const grad=ctx.createLinearGradient(x,y,ex,ey);grad.addColorStop(0,"#563b62");grad.addColorStop(.48,"#9a6e82");grad.addColorStop(1,"#d4a9a1");
    ctx.strokeStyle=grad;ctx.lineWidth=width;ctx.lineCap="round";ctx.shadowColor="rgba(207,156,255,.2)";ctx.shadowBlur=depth<3?8:2;ctx.stroke();
    if(depth<=0){leafCluster(ctx,ex,ey,seed);return;}
    const spread=.28+seeded(seed+3)*.2;
    branch(ctx,ex,ey,len*.76,angle-spread,width*.72,depth-1,seed+11);
    branch(ctx,ex,ey,len*.72,angle+spread,width*.68,depth-1,seed+23);
    if(depth>2)branch(ctx,ex,ey,len*.48,angle+(seeded(seed+8)-.5)*.5,width*.5,depth-2,seed+37);
  }
  function leafCluster(ctx,x,y,seed){
    const palettes=["#b5f0d6","#d8c0ff","#f2d39a","#8bd5d0","#e5a9d6"];
    for(let i=0;i<7;i++){const a=seeded(seed+i*5)*Math.PI*2;const r=5+seeded(seed+i*7)*17;const px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.65;ctx.save();ctx.translate(px,py);ctx.rotate(a);ctx.fillStyle=palettes[Math.floor(seeded(seed+i*9)*palettes.length)];ctx.globalAlpha=.7+seeded(seed+i)*.25;ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=8;ctx.beginPath();ctx.ellipse(0,0,3+seeded(seed+i)*4,7+seeded(seed+i*2)*5,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  }
  function drawScene(ctx,pw,ph,time,preview=false){
    if(!ctx)return;const w=preview?pw:state.width,h=preview?ph:state.height,dpr=preview?1:state.dpr||1;
    ctx.save();ctx.setTransform(dpr,0,0,dpr,0,0);
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#101c27");sky.addColorStop(.48,"#263c3a");sky.addColorStop(1,"#101d20");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const moonX=w*.78,moonY=h*.17;glow(ctx,moonX,moonY,27,"#f4e9c9",.55);ctx.fillStyle="#f4edda";ctx.beginPath();ctx.arc(moonX,moonY,11,0,Math.PI*2);ctx.fill();
    for(let i=0;i<85;i++){const x=seeded(i+8)*w,y=seeded(i+181)*h*.48;ctx.globalAlpha=.22+.35*(.5+.5*Math.sin(time*.001+i));ctx.fillStyle="#e5e8d6";ctx.fillRect(x,y,1,1);}ctx.globalAlpha=1;
    // Distant forest layers create depth behind the main tree.
    for(let layer=0;layer<3;layer++){const count=9+layer*3,base=h*(.69+layer*.045);for(let i=0;i<count;i++){const x=(i+.35)*w/count+(seeded(i+layer*41)-.5)*22,scale=(.55+seeded(i+layer*19)*.7)*(layer===0?.8:1);ctx.save();ctx.translate(x,base);ctx.scale(scale,scale);ctx.fillStyle=layer===0?"#172d2b":layer===1?"#132623":"#0d1c1d";ctx.fillRect(-5,-h*.25,10,h*.25);for(let j=0;j<4;j++){ctx.beginPath();ctx.arc((j-1.5)*13,-h*(.17+(j%2)*.045),22,0,Math.PI*2);ctx.fill();}ctx.restore();}}
    // Forest floor and soft moonlit clearing.
    const ground=h*.82;const mist=ctx.createRadialGradient(w*.5,ground,2,w*.5,ground,w*.58);mist.addColorStop(0,"rgba(181,207,157,.18)");mist.addColorStop(1,"rgba(181,207,157,0)");ctx.fillStyle=mist;ctx.fillRect(0,ground-h*.25,w,h*.4);
    ctx.fillStyle="#101d1b";ctx.beginPath();ctx.moveTo(0,ground);ctx.quadraticCurveTo(w*.5,ground-h*.07,w,ground);ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fill();
    // One unmistakable old forest tree: broad trunk, exposed roots and a rounded crown.
    const cx=w*.5,base=ground+8,top=h*.08;
    ctx.lineCap="round";ctx.lineJoin="round";
    for(let i=0;i<7;i++){const side=i%2?1:-1,spread=42+i*10;ctx.beginPath();ctx.moveTo(cx+(i-3)*4,base);ctx.bezierCurveTo(cx+side*24,base-2,cx+side*spread,base+12,cx+side*(spread+22),base+5);ctx.strokeStyle=i%2?"#493d2c":"#66513a";ctx.lineWidth=10-i*.65;ctx.stroke();}
    const trunk=ctx.createLinearGradient(cx-45,0,cx+40,0);trunk.addColorStop(0,"#40352b");trunk.addColorStop(.48,"#826347");trunk.addColorStop(1,"#4a392b");
    ctx.beginPath();ctx.moveTo(cx-28,base);ctx.bezierCurveTo(cx-20,base-h*.23,cx-37,top+h*.31,cx-10,top+h*.12);ctx.quadraticCurveTo(cx,top+h*.02,cx+13,top+h*.13);ctx.bezierCurveTo(cx+29,base-h*.26,cx+18,base-h*.13,cx+32,base);ctx.closePath();ctx.fillStyle=trunk;ctx.fill();
    // Bark ridges.
    for(let i=0;i<7;i++){const x=cx-19+i*6;ctx.beginPath();ctx.moveTo(x,base-5);ctx.quadraticCurveTo(x-8,base-h*.38,x+(i%2?4:-3),top+h*.18);ctx.strokeStyle=i%2?"rgba(211,174,126,.3)":"rgba(20,24,19,.3)";ctx.lineWidth=2.2;ctx.stroke();}
    // Strong, natural branches reaching into the canopy.
    const branch2=(x,y,len,angle,width,depth,seed)=>{const ex=x+Math.cos(angle)*len,ey=y+Math.sin(angle)*len;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+ex)/2+(seeded(seed)-.5)*len*.18,(y+ey)/2,ex,ey);ctx.strokeStyle="#5a4632";ctx.lineWidth=width;ctx.stroke();if(depth>0){branch2(ex,ey,len*.72,angle-.35,width*.68,depth-1,seed+3);branch2(ex,ey,len*.7,angle+.34,width*.66,depth-1,seed+9);}};
    branch2(cx-8,base-h*.48,w*.22,-2.55,12,3,4);branch2(cx+8,base-h*.52,w*.23,-.58,12,3,17);branch2(cx-3,base-h*.66,w*.16,-1.9,9,2,27);branch2(cx+3,base-h*.68,w*.17,-1.25,9,2,38);
    // A full leafy crown in layered greens, not crystals or floating objects.
    const clusters=[[-.2,.23,.17],[.02,.13,.19],[-.36,.32,.14],[.35,.3,.16],[-.42,.49,.13],[-.12,.49,.18],[.2,.48,.18],[.43,.5,.13],[-.03,.69,.14],[.25,.68,.12]];
    clusters.forEach((p,i)=>{const x=cx+p[0]*w,y=top+p[1]*h,r=p[2]*Math.min(w,h);const g=ctx.createRadialGradient(x-r*.3,y-r*.4,2,x,y,r);g.addColorStop(0,i%3===0?"#789b62":"#52764d");g.addColorStop(.72,i%2?"#365b3d":"#426744");g.addColorStop(1,"#243e30");ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();for(let j=0;j<9;j++){const a=seeded(i*19+j)*Math.PI*2,rr=r*(.25+seeded(j+i*31)*.62);ctx.fillStyle=j%3===0?"rgba(168,190,117,.38)":"rgba(25,58,37,.25)";ctx.beginPath();ctx.arc(x+Math.cos(a)*rr,y+Math.sin(a)*rr*.7,3+seeded(j+7)*5,0,Math.PI*2);ctx.fill();}});
    // Soft moonlight through leaves and slow-moving fireflies.
    glow(ctx,cx,top+h*.44,Math.min(w,h)*.18,"#b5d69a",.12);
    for(let i=0;i<38;i++){const x=(seeded(i+401)*w+Math.sin(time*.00042+i*1.7)*18+w)%w,y=(seeded(i+811)*h*.76+Math.cos(time*.00055+i)*13)%h*.78;const pulse=.45+.45*(.5+.5*Math.sin(time*.002+i*2));glow(ctx,x,y,2.4+seeded(i+12)*2.2,"#f5e9a6",pulse);ctx.fillStyle="#fff5bd";ctx.globalAlpha=pulse;ctx.beginPath();ctx.arc(x,y,1.25,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    // Ferns and low shrubs frame the clearing.
    for(let side of [-1,1])for(let i=0;i<5;i++){const x=cx+side*(w*(.25+i*.045)),y=ground+4;ctx.strokeStyle=i%2?"#456b43":"#58794a";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*12,y-18,x+side*20,y-34-i*2);ctx.stroke();for(let j=0;j<4;j++){ctx.beginPath();ctx.ellipse(x+side*(8+j*3),y-8-j*6,3,7,-side*.55,0,Math.PI*2);ctx.fillStyle="#53764a";ctx.fill();}}
    ctx.restore();
  }

  function tube(parent, points, radius, material, segments=24){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],p[1],p[2])));
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,radius,7,false),material);
    mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function initThree(canvas){
    if(!canvas)return;
    if(!window.THREE){setupCanvas(canvas);if(!state.raf)animate(0);return;}
    if(tree3d.renderer){tree3d.canvas=canvas;resizeThree();return;}
    const T=window.THREE,rect=canvas.getBoundingClientRect(),w=Math.max(320,rect.width||800),h=Math.max(280,rect.height||480);
    const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"low-power"});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25));renderer.setSize(w,h,false);
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
    const scene=new T.Scene();scene.background=new T.Color("#17262a");scene.fog=new T.FogExp2("#243a35",.035);
    const camera=new T.PerspectiveCamera(43,w/h,.1,100);camera.position.set(0,6.3,21);camera.lookAt(0,5.1,0);
    scene.add(new T.HemisphereLight("#d5dfd0","#263328",1.7));
    const moonLight=new T.DirectionalLight("#e6e6c9",2.5);moonLight.position.set(-7,13,5);moonLight.castShadow=true;scene.add(moonLight);
    const warm=new T.PointLight("#e8d69c",18,24);warm.position.set(5,8,4);scene.add(warm);
    const group=new T.Group();scene.add(group);
    const bark=new T.MeshStandardMaterial({color:"#60472f",roughness:.92});
    const barkLight=new T.MeshStandardMaterial({color:"#866344",roughness:.88});
    const greens=["#294b32","#365d3a","#426b42","#52794a","#668653","#78935b"].map(c=>new T.MeshStandardMaterial({color:c,roughness:1}));
    const groundMat=new T.MeshStandardMaterial({color:"#1b3028",roughness:1});
    const ground=new T.Mesh(new T.CircleGeometry(22,64),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.38;ground.receiveShadow=true;group.add(ground);
    // Background forest: several layers of real trunks and rounded crowns.
    for(let layer=0;layer<2;layer++)for(let i=0;i<13;i++){
      const x=(i-6)*2.75+(seeded(i+layer*31)-.5)*.7,z=-7-layer*5,y=-.35,scale=(.65+seeded(i+layer*73)*.48)*(layer?1.15:.9);
      const trunkMesh=new T.Mesh(new T.CylinderGeometry(.12*scale,.25*scale,4.2*scale,7),bark);trunkMesh.position.set(x,y+1.7*scale,z);group.add(trunkMesh);
      for(let j=0;j<3;j++){const crown=new T.Mesh(new T.IcosahedronGeometry(1.35*scale,1),greens[(i+j+layer)%greens.length]);crown.position.set(x+(j-1)*.48*scale,y+3.8*scale+j*.48*scale,z);crown.scale.set(1.25,.95,1);group.add(crown);}
    }
    // Main tree with a thick, tapering trunk and exposed roots.
    tube(group,[[0,-.25,0],[-.28,1.4,.05],[-.12,3.4,0],[.18,5.7,-.12],[.05,8.1,-.2],[.35,10.1,-.3]],.72,bark,56);
    tube(group,[[0,.2,.12],[-.12,2,.2],[-.02,4.4,.12],[.18,7.3,0]],.2,barkLight,42);
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2,ex=Math.cos(a)*(2.7+(i%3)*.45),ez=Math.sin(a)*(2+(i%2)*.35);tube(group,[[0,.1,0],[Math.cos(a)*.8,-.05,Math.sin(a)*.7],[ex*.65,-.25,ez*.65],[ex,-.36,ez]],.16+(i%3)*.035,i%2?bark:barkLight,24);}
    const branchEnds=[];
    function growBranch(start,end,r,depth,seed){
      tube(group,[start,[(start[0]+end[0])*.5+(seeded(seed)-.5)*.6,(start[1]+end[1])*.5+.3,(start[2]+end[2])*.5],end],r,depth>1?bark:barkLight,18);
      if(depth===0){branchEnds.push(end);return;}
      for(let k=0;k<2;k++){const sign=k?1:-1,span=1.2+seeded(seed+k+3)*.55;const next=[end[0]+sign*span,end[1]+.8+seeded(seed+k+7)*.5,end[2]+(seeded(seed+k+11)-.5)*1.1];growBranch(end,next,r*.66,depth-1,seed*3+k+5);}
    }
    for(let i=0;i<8;i++){const side=i%2?1:-1,start=[(i-3.5)*.12,4+(i%3)*.5,0],end=[side*(2.8+(i%3)*.55),6.5+(i%4)*.55,(i-3.5)*.35];growBranch(start,end,.25,3,40+i*13);}
    // A broad, organic crown built from overlapping leaf masses.
    const crownSpecs=[[-3.4,7.4,0,2.15],[-2.1,8.8,.2,2.25],[0,9.25,0,2.55],[2.1,8.7,-.1,2.35],[3.55,7.5,.1,2.0],[-2.8,6.8,1.1,1.9],[0,7.3,1.2,2.25],[2.8,6.9,1,1.9],[-1.2,10.4,-.4,1.8],[1.25,10.25,-.3,1.8]];
    crownSpecs.forEach((p,i)=>{const mesh=new T.Mesh(new T.IcosahedronGeometry(p[3],2),greens[i%greens.length]);mesh.position.set(p[0],p[1],p[2]);mesh.scale.set(1.15,.88,.92);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);});
    // Leaf detail: small green clusters break up the silhouette.
    const leafGeo=new T.IcosahedronGeometry(.19,1),leafCount=360,leafMesh=new T.InstancedMesh(leafGeo,greens[3],leafCount),dummy=new T.Object3D(),color=new T.Color();
    for(let i=0;i<leafCount;i++){const u=seeded(i+13)*Math.PI*2,v=(seeded(i+301)-.5)*Math.PI*.9,rad=2.5+seeded(i+711)*3.1;const x=Math.cos(u)*Math.cos(v)*rad,y=8.1+Math.sin(v)*3.2,z=Math.sin(u)*Math.cos(v)*rad*.82;dummy.position.set(x,y,z);dummy.rotation.set(seeded(i+1)*2,seeded(i+2)*6,seeded(i+3)*3);const sc=.35+seeded(i+4)*.55;dummy.scale.set(sc,sc*1.25,sc*.7);dummy.updateMatrix();leafMesh.setMatrixAt(i,dummy.matrix);color.set(greens[Math.floor(seeded(i+8)*greens.length)].color);leafMesh.setColorAt(i,color);}
    leafMesh.instanceMatrix.needsUpdate=true;group.add(leafMesh);
    // Moon, layered distant hills, and a soft forest clearing.
    const moon=new T.Mesh(new T.SphereGeometry(.82,24,16),new T.MeshBasicMaterial({color:"#f0ebd2"}));moon.position.set(9,13,-18);scene.add(moon);
    const moonGlow=new T.PointLight("#e8e2c2",12,35);moonGlow.position.copy(moon.position);scene.add(moonGlow);
    for(let i=0;i<5;i++){const hill=new T.Mesh(new T.SphereGeometry(5.5,24,12),new T.MeshStandardMaterial({color:i%2?"#203b32":"#294334",roughness:1}));hill.scale.set(2,.45,.8);hill.position.set((i-2)*8,-1.7,-18-i%2*2);scene.add(hill);}
    // Fireflies: warm points that drift independently around the tree.
    const fireflyPositions=[],fireflyBase=[];
    for(let i=0;i<54;i++){const x=(seeded(i+2100)-.5)*17,y=1+seeded(i+2200)*10,z=(seeded(i+2300)-.5)*8;fireflyPositions.push(x,y,z);fireflyBase.push([x,y,z]);}
    const fireflyGeo=new T.BufferGeometry();fireflyGeo.setAttribute("position",new T.Float32BufferAttribute(fireflyPositions,3));
    const fireflies=new T.Points(fireflyGeo,new T.PointsMaterial({color:"#fff0a6",size:.16,transparent:true,opacity:.95,sizeAttenuation:true}));
    group.add(fireflies);
    tree3d.renderer=renderer;tree3d.scene=scene;tree3d.camera=camera;tree3d.group=group;tree3d.canvas=canvas;tree3d.fireflies=fireflies;tree3d.fireflyBase=fireflyBase;
    if(!state.raf)animate(0);
  }
  function resizeThree(){
    if(!tree3d.renderer){const c=$("#btTreeWorldCanvas");if(c){setupCanvas(c);}return;}
    const r=tree3d.canvas.getBoundingClientRect(),w=Math.max(320,r.width||800),h=Math.max(280,r.height||480);
    tree3d.renderer.setSize(w,h,false);tree3d.camera.aspect=w/h;tree3d.camera.updateProjectionMatrix();
  }

  function animate(now){
    if(!$("#btUniverseTreeOverlay")||$("#btUniverseTreeOverlay").hidden){state.raf=0;return;}
    if(tree3d.renderer){
      if(!state.reduced){
        tree3d.group.rotation.y=Math.sin(now*.00013)*.045;
        if(tree3d.fireflies){const a=tree3d.fireflies.geometry.attributes.position,base=tree3d.fireflyBase;for(let i=0;i<base.length;i++){const p=base[i];a.setXYZ(i,p[0]+Math.sin(now*.00055+i)*.45,p[1]+Math.sin(now*.0012+i*1.7)*.38,p[2]+Math.cos(now*.0007+i)*.3);}a.needsUpdate=true;}
      }
      tree3d.renderer.render(tree3d.scene,tree3d.camera);
    }else if(!state.reduced && now-state.last>32){state.last=now;drawScene(state.ctx,state.width,state.height,now);}
    else if(state.reduced && !state.last){drawScene(state.ctx,state.width,state.height,0);state.last=now;}
    if(state.reduced){state.raf=0;return;}
    state.raf=requestAnimationFrame(animate);
  }
  function init(){
    loadSession();insertPreview();insertMapGate();createOverlay();
    document.addEventListener("click",e=>{if(e.target.closest("[data-open-universe-tree]"))openWorld();});
    window.addEventListener("resize",()=>{const o=$("#btUniverseTreeOverlay");if(o&&!o.hidden)resizeThree();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#btUniverseTreeOverlay")&&!$("#btUniverseTreeOverlay").hidden)closeWorld();});
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
