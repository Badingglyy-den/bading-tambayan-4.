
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
    const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,"#0b1730");sky.addColorStop(.42,"#252047");sky.addColorStop(.76,"#27304c");sky.addColorStop(1,"#0c1727");ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const aurora=ctx.createRadialGradient(w*.5,h*.28,2,w*.5,h*.34,w*.62);aurora.addColorStop(0,"rgba(188,128,255,.26)");aurora.addColorStop(.55,"rgba(76,153,183,.12)");aurora.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=aurora;ctx.fillRect(0,0,w,h);
    for(let i=0;i<105;i++){const x=seeded(i+8)*w,y=seeded(i+181)*h*.72,a=.25+.55*(.5+.5*Math.sin(time*.0015+i));ctx.globalAlpha=a;ctx.fillStyle=i%7===0?"#f6dca8":"#e9e3ff";ctx.beginPath();ctx.arc(x,y,i%9===0?1.5:.7,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    // Distant floating islands and waterfalls.
    for(let i=0;i<4;i++){const x=w*(.08+i*.27),y=h*(.48+(i%2)*.09),scale=.55+(i%3)*.16;ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.fillStyle="#18243b";ctx.beginPath();ctx.moveTo(-72,0);ctx.quadraticCurveTo(-42,-28,0,-19);ctx.quadraticCurveTo(43,-29,72,0);ctx.lineTo(26,34);ctx.lineTo(4,67);ctx.lineTo(-24,29);ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(166,206,218,.24)";ctx.lineWidth=2;ctx.stroke();ctx.restore();}
    // Main floating sanctuary island.
    const groundY=h*.79;ctx.save();ctx.fillStyle="#17253b";ctx.beginPath();ctx.moveTo(w*.12,groundY);ctx.quadraticCurveTo(w*.5,groundY-h*.17,w*.88,groundY);ctx.lineTo(w*.76,h*.91);ctx.lineTo(w*.65,h*.96);ctx.lineTo(w*.5,h*.92);ctx.lineTo(w*.32,h*.98);ctx.lineTo(w*.2,h*.9);ctx.closePath();ctx.fill();ctx.strokeStyle="rgba(187,155,226,.38)";ctx.lineWidth=2;ctx.stroke();
    const islandGlow=ctx.createLinearGradient(0,groundY,0,h);islandGlow.addColorStop(0,"rgba(121,202,196,.35)");islandGlow.addColorStop(1,"rgba(25,41,66,0)");ctx.fillStyle=islandGlow;ctx.fillRect(w*.15,groundY,w*.7,h-groundY);ctx.restore();
    // Cascading water threads.
    for(let i=0;i<5;i++){const x=w*(.25+i*.12),start=groundY+4;ctx.beginPath();ctx.moveTo(x,start);ctx.bezierCurveTo(x-12,start+22,x+18,h*.91,x+(i%2?8:-8),h*1.03);ctx.strokeStyle=i%2?"rgba(133,220,226,.55)":"rgba(201,176,255,.42)";ctx.lineWidth=2+i%2;ctx.shadowColor="#9adfe9";ctx.shadowBlur=10;ctx.stroke();}ctx.shadowBlur=0;
    // Tree trunk with layered roots.
    const cx=w*.5,base=groundY-5,top=h*.12;
    ctx.save();ctx.lineCap="round";
    for(let i=0;i<7;i++){const spread=(i-3)*.07;ctx.beginPath();ctx.moveTo(cx,base);ctx.bezierCurveTo(cx+spread*w*.35,base-h*.2,cx-spread*w*.16,top+h*.25,cx+spread*w*.2,top+h*.05);ctx.strokeStyle=i%2?"#6f536f":"#a27a8e";ctx.lineWidth=13-i*.9;ctx.shadowColor="#bd8df0";ctx.shadowBlur=7;ctx.stroke();}
    ctx.shadowBlur=0;
    for(let i=0;i<8;i++){const side=i%2?1:-1;ctx.beginPath();ctx.moveTo(cx+(i-4)*3,base-4);ctx.bezierCurveTo(cx+side*35,base+4,cx+side*(65+i*7),base+12,cx+side*(90+i*8),base+5);ctx.strokeStyle=i%2?"#80627c":"#aa8192";ctx.lineWidth=8-i*.45;ctx.stroke();}
    // Branch architecture.
    for(let i=0;i<5;i++){const y=base-h*(.25+i*.095),side=i%2?1:-1;branch(ctx,cx+(i-2)*4,y,Math.min(w*.24,95+i*7),side*(.45+i*.08)-Math.PI/2,8-i*.9,4,30+i*19);}
    // Crown silhouette layers.
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2,rx=w*.19,ry=h*.23,x=cx+Math.cos(a)*rx,y=top+h*.19+Math.sin(a)*ry;glow(ctx,x,y,42,"#9d78d2",.26);leafCluster(ctx,x,y,i*43+9);}
    glow(ctx,cx,top+h*.22,46,"#f5d8a0",.75);glow(ctx,cx,base-h*.42,23,"#c6a0ff",.5);
    ctx.restore();
    // Crystal growths on the island.
    for(let i=0;i<13;i++){const x=w*(.2+seeded(i+90)*.6),y=groundY+seeded(i+120)*18,hh=8+seeded(i+33)*24;ctx.beginPath();ctx.moveTo(x-5,y);ctx.lineTo(x,y-hh);ctx.lineTo(x+6,y);ctx.closePath();ctx.fillStyle=i%2?"rgba(190,153,255,.8)":"rgba(143,220,218,.8)";ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0;}
    // Floating motes.
    for(let i=0;i<34;i++){const x=(seeded(i+401)*w+Math.sin(time*.00045+i)*14+w)%w,y=(seeded(i+811)*h*.75+Math.cos(time*.0005+i)*12)%h*.8;glow(ctx,x,y,2.5+seeded(i+12)*2,i%4===0?"#f5d59b":"#d7b5ff",.42+.25*Math.sin(time*.001+i));}
    // Location tint gives the four chambers their own atmosphere.
    if(state.location==="roots"){ctx.fillStyle="rgba(36,151,174,.12)";ctx.fillRect(0,0,w,h);}
    if(state.location==="canopy"){ctx.fillStyle="rgba(196,131,220,.12)";ctx.fillRect(0,0,w,h);}
    if(state.location==="heart"){glow(ctx,cx,top+h*.22,90,"#f4d29c",.35);}
    if(state.location==="observatory"){ctx.fillStyle="rgba(89,105,196,.18)";ctx.fillRect(0,0,w,h);}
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));renderer.setSize(w,h,false);
    renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    const scene=new T.Scene();scene.background=new T.Color("#10172f");scene.fog=new T.FogExp2("#151a36",.027);
    const camera=new T.PerspectiveCamera(42,w/h,.1,100);camera.position.set(0,5.2,18);camera.lookAt(0,3.3,0);
    scene.add(new T.HemisphereLight("#c7c9ff","#25203a",1.55));
    const key=new T.DirectionalLight("#ffe0b1",3.1);key.position.set(-5,11,8);key.castShadow=true;scene.add(key);
    const rim=new T.PointLight("#ad7bff",42,24);rim.position.set(0,8,-4);scene.add(rim);
    const aqua=new T.PointLight("#64d5d0",24,18);aqua.position.set(-7,1,4);scene.add(aqua);
    const group=new T.Group();scene.add(group);
    const bark=new T.MeshStandardMaterial({color:"#74536c",roughness:.78,metalness:.08});
    const barkLight=new T.MeshStandardMaterial({color:"#a77b8d",roughness:.68,metalness:.12});
    const leafMats=["#8acbb6","#a7dfc8","#c6a6e9","#e8c78f","#7ab9c6"].map(c=>new T.MeshStandardMaterial({color:c,roughness:.52,metalness:.04,emissive:c,emissiveIntensity:.16}));
    const islandMat=new T.MeshStandardMaterial({color:"#26344a",roughness:.92,metalness:.04});
    const crystalMat=new T.MeshStandardMaterial({color:"#a98ce9",roughness:.2,metalness:.35,emissive:"#7652c9",emissiveIntensity:.5});
    const waterMat=new T.MeshStandardMaterial({color:"#73d8df",roughness:.18,metalness:.22,emissive:"#43aebc",emissiveIntensity:.6,transparent:true,opacity:.78});
    // Floating sanctuary: layered stone, moss and luminous water.
    const island=new T.Mesh(new T.SphereGeometry(7.4,48,28),islandMat);island.scale.set(1.18,.34,.82);island.position.y=-1.35;island.receiveShadow=true;group.add(island);
    const upper=new T.Mesh(new T.CylinderGeometry(7.1,6.2,.55,64,1),new T.MeshStandardMaterial({color:"#354d50",roughness:.94}));upper.position.y=-.1;upper.scale.z=.8;group.add(upper);
    const under=new T.Mesh(new T.ConeGeometry(5.9,4.8,48,3),islandMat);under.position.y=-3.25;under.scale.set(1.1,1,.8);group.add(under);
    // Root network spreads over the island before falling away into the clouds.
    for(let i=0;i<11;i++){const a=i/11*Math.PI*2,ex=Math.cos(a)*(4.7+(i%3)*.42),ez=Math.sin(a)*(3.2+(i%2)*.5);tube(group,[[0,.3,0],[Math.cos(a)*1.2,-.1,Math.sin(a)*.8],[ex*.68,-.18,ez*.68],[ex,-.55,ez]],.12+(i%3)*.025,i%2?bark:barkLight,28);}
    // Curving central trunk.
    tube(group,[[0,-.1,0],[-.22,1.1,.05],[.12,2.8,0],[-.12,4.6,-.08],[.2,6.6,0],[0,7.9,-.15]],.48,bark,54);
    tube(group,[[-.12,.2,.12],[-.2,2,.16],[.05,4.1,.12],[.18,6.2,.05]],.16,barkLight,42);
    // Large sweeping branches and fine twigs.
    const branchEnds=[];
    function growBranch(start,end,r,depth,seed){
      tube(group,[start,[(start[0]+end[0])*.5+(seeded(seed)-.5)*.7,(start[1]+end[1])*.5+.35,(start[2]+end[2])*.5],end],r,depth>1?bark:barkLight,20);
      if(depth===0){branchEnds.push(end);return;}
      for(let k=0;k<2;k++){const sign=k?1:-1,span=1.05+seeded(seed+k+3)*.55;const next=[end[0]+sign*span,end[1]+.8+seeded(seed+k+7)*.45,end[2]+(seeded(seed+k+11)-.5)*1.2];growBranch(end,next,r*.64,depth-1,seed*3+k+5);}
    }
    for(let i=0;i<7;i++){const side=i%2?1:-1,start=[(i-3)*.09,3.2+(i%3)*.55,0],end=[side*(2.1+(i%3)*.55),5.3+(i%4)*.5,(i-3)*.3];growBranch(start,end,.19,3,40+i*13);}
    // Dense canopy made from instanced, individually tinted leaf forms.
    const leafGeo=new T.IcosahedronGeometry(.23,1),leafCount=620,leafMesh=new T.InstancedMesh(leafGeo,leafMats[0],leafCount),dummy=new T.Object3D(),color=new T.Color();
    for(let i=0;i<leafCount;i++){const u=seeded(i+13)*Math.PI*2,v=(seeded(i+301)-.5)*Math.PI*.92,rad=3.1+seeded(i+711)*2.1;const x=Math.cos(u)*Math.cos(v)*rad,y=5.7+Math.sin(v)*3.15,z=Math.sin(u)*Math.cos(v)*rad*.72;dummy.position.set(x,y,z);dummy.rotation.set(seeded(i+1)*2,seeded(i+2)*6,seeded(i+3)*3);const sc=.48+seeded(i+4)*.95;dummy.scale.set(sc,sc*1.3,sc*.7);dummy.updateMatrix();leafMesh.setMatrixAt(i,dummy.matrix);color.set(leafMats[Math.floor(seeded(i+8)*leafMats.length)].color);leafMesh.setColorAt(i,color);}
    leafMesh.instanceMatrix.needsUpdate=true;leafMesh.castShadow=true;group.add(leafMesh);
    // A glowing heart suspended in the trunk.
    const heart=new T.Mesh(new T.OctahedronGeometry(.62,3),new T.MeshStandardMaterial({color:"#ffe4ad",emissive:"#f4bfff",emissiveIntensity:2.4,metalness:.18,roughness:.16}));heart.position.set(0,4.25,.28);group.add(heart);
    const heartLight=new T.PointLight("#f4c9ff",24,10);heartLight.position.copy(heart.position);group.add(heartLight);
    // Crystal gardens around the island.
    for(let i=0;i<28;i++){const a=seeded(i+900)*Math.PI*2,rad=4.1+seeded(i+1000)*2.1,x=Math.cos(a)*rad,z=Math.sin(a)*rad*.7,y=.15+seeded(i+1200)*.12;const crystal=new T.Mesh(new T.OctahedronGeometry(.18+seeded(i+1300)*.35,0),crystalMat);crystal.position.set(x,y,z);crystal.rotation.set(.2,seeded(i+1400)*4,.15);crystal.scale.y=1.8+seeded(i+1500);group.add(crystal);}
    // Waterfall threads spilling from the floating island.
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2,x=Math.cos(a)*5.4,z=Math.sin(a)*3.7; tube(group,[[x,-.3,z],[x*1.02,-1.3,z*1.02],[x*.92,-2.7,z*.92],[x*1.12,-4.4,z*1.12]],.055,waterMat,22);}
    // Distant floating islets and their hanging mineral spires.
    for(let i=0;i<5;i++){const a=i/5*Math.PI*2,rad=10.5,x=Math.cos(a)*rad,y=1.4+(i%2)*2.3,z=Math.sin(a)*rad*.58;const rock=new T.Mesh(new T.DodecahedronGeometry(1.55+(i%3)*.35,1),islandMat);rock.position.set(x,y,z);rock.scale.set(1.6,.55,1.15);group.add(rock);const spire=new T.Mesh(new T.ConeGeometry(.45,2.3,7),crystalMat);spire.position.set(x,y-1.55,z);group.add(spire);}
    // Distant stars and drifting fireflies.
    const starPositions=[],motePositions=[];for(let i=0;i<850;i++){starPositions.push((seeded(i+1700)-.5)*52,seeded(i+1800)*28-2,(seeded(i+1900)-.5)*42-12);}const starGeo=new T.BufferGeometry();starGeo.setAttribute("position",new T.Float32BufferAttribute(starPositions,3));const stars=new T.Points(starGeo,new T.PointsMaterial({color:"#e9ddff",size:.055,transparent:true,opacity:.8}));scene.add(stars);
    const moteGeo=new T.BufferGeometry();for(let i=0;i<100;i++)motePositions.push((seeded(i+2100)-.5)*18,seeded(i+2200)*11,(seeded(i+2300)-.5)*9);moteGeo.setAttribute("position",new T.Float32BufferAttribute(motePositions,3));const motes=new T.Points(moteGeo,new T.PointsMaterial({color:"#eacbff",size:.095,transparent:true,opacity:.85}));group.add(motes);
    tree3d.renderer=renderer;tree3d.scene=scene;tree3d.camera=camera;tree3d.group=group;tree3d.canvas=canvas;tree3d.heart=heart;tree3d.heartLight=heartLight;tree3d.motes=motes;tree3d.stars=stars;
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
        tree3d.heart.rotation.y=now*.00035;tree3d.heart.rotation.x=Math.sin(now*.0005)*.12;
        tree3d.heartLight.intensity=20+Math.sin(now*.002)*5;
        tree3d.motes.rotation.y=now*.00004;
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
