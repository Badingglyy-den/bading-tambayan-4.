(() => {
  "use strict";
  const view = document.getElementById("view-space");
  if (!view || view.dataset.mySpaceMounted === "1") return;
  view.dataset.mySpaceMounted = "1";

  const KEY = "my-space";
  const themes = {
    moonlit: { label: "Moonlit lavender", sky: "linear-gradient(145deg,#7771a8,#d5b9df 55%,#f4d9e1)", wall: "#cdb9dc", floor: "#9b7d9c", accent: "#8c70b8" },
    rose: { label: "Rose garden", sky: "linear-gradient(145deg,#c47f9a,#f4c5c9 55%,#f8e3d2)", wall: "#e8c1ca", floor: "#b98791", accent: "#bd7894" },
    ocean: { label: "Seaglass morning", sky: "linear-gradient(145deg,#6499a5,#b9dcd5 55%,#f1e8d0)", wall: "#b8d6d1", floor: "#7da6a1", accent: "#5e9296" },
    midnight: { label: "Midnight observatory", sky: "linear-gradient(145deg,#25284f,#555a87 58%,#b4a8d0)", wall: "#4c4b76", floor: "#343450", accent: "#a99bdd" }
  };
  const catalog = {
    bed: [{id:"cloud-bed",name:"Cloud quilt",look:"cloud"},{id:"rose-bed",name:"Rose quilt",look:"rose"},{id:"star-bed",name:"Starlight quilt",look:"star"}],
    shelf: [{id:"book-shelf",name:"Story shelf",look:"books"},{id:"plant-shelf",name:"Green shelf",look:"plants"},{id:"trophy-shelf",name:"Keepsake shelf",look:"trophies"}],
    plant: [{id:"fern",name:"Moon fern",look:"fern"},{id:"blossom",name:"Little blossom",look:"blossom"},{id:"cactus",name:"Tiny cactus",look:"cactus"}],
    lamp: [{id:"moon-lamp",name:"Moon lamp",look:"moon"},{id:"mushroom-lamp",name:"Mushroom lamp",look:"mushroom"},{id:"star-lamp",name:"Star lamp",look:"star"}],
    rug: [{id:"lavender-rug",name:"Lavender rug",look:"lavender"},{id:"petal-rug",name:"Petal rug",look:"petal"},{id:"night-rug",name:"Night-sky rug",look:"night"}]
  };
  const starterItems = Object.values(catalog).map(items => items[0].id);
  const allItems = Object.values(catalog).flat();
  const defaults = () => ({ version:2, theme:"moonlit", decor:{bed:"cloud-bed",shelf:"book-shelf",plant:"fern",lamp:"moon-lamp",rug:"lavender-rug"}, owned:starterItems.slice(), companionMood:0, plantWateredOn:"" });
  let save = defaults();
  let activeSlot = "bed";
  let activeTab = "room";
  let previewId = "";
  let ready = false;
  const today = () => new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Manila"}).format(new Date());

  const style = document.createElement("style");
  style.id = "my-space-styles";
  style.textContent = `
    #view-space .my-space-root{--ms-accent:#8c70b8;display:grid;gap:18px;width:100%;max-width:none;margin:8px 0 28px;color:var(--text,#fff)}
    #view-space .ms-room-card{width:100%;max-width:none}
    #view-space .ms-scene-wrap{width:100%;padding:clamp(10px,1.6vw,18px)}
    #view-space .ms-scene{width:100%;min-height:0;height:auto;aspect-ratio:16/9;max-height:680px}
    #view-space .ms-intro{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap}
    #view-space .ms-kicker{margin:0 0 5px;color:var(--ms-accent);font-size:10px;font-weight:900;letter-spacing:.18em}
    #view-space .ms-intro h2{margin:0;font-size:clamp(25px,4vw,36px);letter-spacing:-.04em}
    #view-space .ms-intro p:last-child{max-width:570px;margin:7px 0 0;color:var(--muted,#b9aecb);font-size:13px;line-height:1.6}
    #view-space .ms-room-card{overflow:hidden;border:1px solid var(--line,rgba(255,255,255,.15));border-radius:24px;background:var(--panel,#211735);box-shadow:0 18px 48px rgba(0,0,0,.18)}
    #view-space .ms-room-top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:15px 18px;border-bottom:1px solid var(--line,rgba(255,255,255,.12))}
    #view-space .ms-room-top strong{font-size:13px}
    #view-space .ms-room-top small{display:block;margin-top:3px;color:var(--muted);font-size:10px}
    #view-space .ms-theme-pill{border:1px solid color-mix(in srgb,var(--ms-accent),transparent 35%);border-radius:999px;padding:7px 11px;color:var(--ms-accent);font-size:10px;font-weight:900}
    #view-space .ms-scene-wrap{padding:clamp(10px,2vw,20px);background:linear-gradient(135deg,#211a34,#302341)}
    #view-space .ms-scene{position:relative;isolation:isolate;min-height:clamp(330px,48vw,510px);overflow:hidden;border:5px solid rgba(255,255,255,.18);border-radius:18px;background:var(--ms-sky);box-shadow:inset 0 -12px 28px rgba(34,21,39,.14)}
    #view-space .ms-wall{position:absolute;inset:0 0 29%;background:var(--ms-wall);clip-path:polygon(0 0,100% 0,100% 100%,0 100%);z-index:-1}
    #view-space .ms-floor{position:absolute;left:0;right:0;bottom:0;height:30%;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(35,19,38,.18)),var(--ms-floor);clip-path:polygon(0 0,100% 0,100% 100%,0 100%);z-index:-1}
    #view-space .ms-ceiling-glow{position:absolute;top:-20%;left:20%;width:60%;height:42%;border-radius:50%;background:rgba(255,255,255,.28);filter:blur(35px);pointer-events:none}
    #view-space .ms-window{position:absolute;top:8%;right:8%;width:22%;height:35%;min-width:92px;border:8px solid #f2e8ed;border-radius:48% 48% 13px 13px;background:linear-gradient(180deg,#31375e,#8d91bb 65%,#e8c7cf);box-shadow:0 8px 18px #35243b44,inset 0 0 0 2px #ffffff70;overflow:hidden}
    #view-space .ms-window:before,#view-space .ms-window:after{content:"";position:absolute;background:#f4e9ed88}
    #view-space .ms-window:before{width:5px;height:100%;left:50%}
    #view-space .ms-window:after{height:5px;width:100%;top:55%}
    #view-space .ms-moon{position:absolute;top:15%;left:17%;width:24px;height:24px;border-radius:50%;background:#fff1c7;box-shadow:0 0 22px #fff5d6}
    #view-space .ms-stars{position:absolute;inset:8% 8%;color:#fff;font-size:12px;letter-spacing:13px;line-height:2.3;opacity:.8}
    #view-space .ms-curtain{position:absolute;top:7%;right:5%;width:28%;height:39%;border-left:8px solid #f6d8e4;border-right:8px solid #f6d8e4;border-radius:0 0 22px 22px;pointer-events:none;filter:drop-shadow(0 4px 3px #563c5940)}
    #view-space .ms-bed{position:absolute;left:7%;bottom:23%;width:37%;height:27%;border-radius:18px 18px 9px 9px;background:linear-gradient(180deg,#f9e9f1,#bda5ca);box-shadow:0 15px 20px #30213c44;transform:skewY(-2deg)}
    #view-space .ms-bed:before{content:"";position:absolute;left:5%;right:5%;top:-16%;height:27%;border-radius:13px 13px 5px 5px;background:#f8f0ef;box-shadow:0 4px 8px #57415b35}
    #view-space .ms-bed:after{content:"";position:absolute;left:8%;right:8%;top:18%;height:63%;border-radius:12px;background:var(--ms-bed-color,#c9b4e1);box-shadow:inset 0 7px 12px #fff5}
    #view-space .ms-bed-look-rose:after{background:#d99cad}
    #view-space .ms-bed-look-star:after{background:linear-gradient(135deg,#4d4c7d,#b8a7d7)}
    #view-space .ms-bedside{position:absolute;left:43%;bottom:22%;width:9%;height:12%;border-radius:6px;background:linear-gradient(90deg,#8b6d7c,#c49c9d);box-shadow:0 9px 10px #35223b44}
    #view-space .ms-bedside:after{content:"";position:absolute;left:15%;right:15%;top:-15%;height:17%;border-radius:4px;background:#e8c7b7}
    #view-space .ms-shelf{position:absolute;left:7%;top:12%;width:22%;height:31%;border:7px solid #8e6e78;border-top-width:9px;border-radius:5px;background:repeating-linear-gradient(180deg,transparent 0 31%,#8e6e78 32% 35%,transparent 36% 66%,#8e6e78 67% 70%,transparent 71%);box-shadow:5px 8px 12px #36233d40}
    #view-space .ms-shelf:before{content:"";position:absolute;inset:5px;background:linear-gradient(90deg,#d99f91 0 12%,transparent 12% 19%,#e5d0a5 19% 29%,transparent 29% 37%,#8b9a9d 37% 49%,transparent 49% 57%,#c8a4d8 57% 70%,transparent 70%);opacity:.9}
    #view-space .ms-shelf-look-plants:before{background:linear-gradient(90deg,#7c9a78 0 20%,transparent 20% 27%,#a3b88b 27% 45%,transparent 45% 55%,#7c9a78 55% 75%,transparent 75%)}
    #view-space .ms-shelf-look-trophies:before{background:linear-gradient(90deg,#d8b66b 0 18%,transparent 18% 30%,#d8b66b 30% 48%,transparent 48% 58%,#d8b66b 58% 76%,transparent 76%)}
    #view-space .ms-desk{position:absolute;right:9%;bottom:24%;width:25%;height:13%;border-radius:5px;background:linear-gradient(180deg,#d8b39a 0 18%,#8d6d70 19% 100%);box-shadow:0 12px 13px #36233d44}
    #view-space .ms-desk:before{content:"";position:absolute;left:12%;right:12%;top:100%;height:55%;border-left:7px solid #765c69;border-right:7px solid #765c69}
    #view-space .ms-lamp{position:absolute;right:16%;bottom:37%;width:35px;height:53px}
    #view-space .ms-lamp:before{content:"";position:absolute;bottom:0;left:14px;width:7px;height:28px;border-radius:5px;background:#f0d6ae}
    #view-space .ms-lamp:after{content:"";position:absolute;top:0;left:0;width:35px;height:23px;border-radius:18px 18px 6px 6px;background:#f6d9a5;box-shadow:0 0 22px #fff0b8}
    #view-space .ms-lamp-look-mushroom:after{border-radius:18px 18px 7px 7px;background:#d98c8c}
    #view-space .ms-lamp-look-star:after{clip-path:polygon(50% 0,62% 35%,100% 38%,70% 60%,80% 100%,50% 76%,20% 100%,30% 60%,0 38%,38% 35%);border-radius:0;background:#f8e5a8}
    #view-space .ms-plant{position:absolute;right:5%;bottom:22%;width:55px;height:90px}
    #view-space .ms-plant:before{content:"";position:absolute;bottom:0;left:9px;width:39px;height:29px;border-radius:4px 4px 14px 14px;background:linear-gradient(90deg,#a86f78,#e0a6a0);box-shadow:0 7px 8px #34243b44}
    #view-space .ms-plant:after{content:"";position:absolute;bottom:25px;left:22px;width:25px;height:54px;border-radius:100% 0 100% 0;background:#6f987d;transform:rotate(28deg);box-shadow:-16px 14px 0 -4px #8caf8b,8px 22px 0 -6px #527e70}
    #view-space .ms-plant-look-blossom:after{background:#d78cae;box-shadow:-16px 14px 0 -4px #83a57f,8px 22px 0 -6px #e7c0d3}
    #view-space .ms-plant-look-cactus:after{width:19px;height:48px;left:19px;border-radius:12px;background:#76a47e;box-shadow:-12px 15px 0 -5px #76a47e,12px 15px 0 -5px #76a47e}
    #view-space .ms-rug{position:absolute;left:22%;bottom:5%;width:53%;height:18%;border-radius:50%;background:radial-gradient(ellipse,#d8c3e0,#a88bb6 70%,#7d668b);box-shadow:0 8px 9px #33213a44}
    #view-space .ms-rug-look-petal{background:radial-gradient(ellipse,#f5d4df,#d48fa9 70%,#a96d88)}
    #view-space .ms-rug-look-night{background:radial-gradient(ellipse,#7776a8,#44466f 70%,#282b50)}
    #view-space .ms-companion{position:absolute;left:49%;bottom:12%;width:68px;height:75px;cursor:pointer;filter:drop-shadow(0 9px 6px #33213a55);animation:ms-bob 3s ease-in-out infinite;transform-origin:bottom center}
    #view-space .ms-creature-body{position:absolute;left:7px;bottom:0;width:55px;height:52px;border-radius:48% 48% 42% 42%;background:linear-gradient(145deg,#fff4df,#d5b5df 70%);border:2px solid #fff9;box-shadow:inset -8px -7px 0 #9e7eb533}
    #view-space .ms-creature-ear{position:absolute;top:1px;width:20px;height:27px;border-radius:80% 20% 60% 20%;background:#d9b9e5;border:2px solid #fff9;z-index:-1}
    #view-space .ms-creature-ear.left{left:8px;transform:rotate(-22deg)}#view-space .ms-creature-ear.right{right:8px;transform:scaleX(-1) rotate(-22deg)}
    #view-space .ms-creature-eye{position:absolute;top:22px;width:5px;height:7px;border-radius:50%;background:#4a3a55}
    #view-space .ms-creature-eye.left{left:20px}.ms-creature-eye.right{right:20px}
    #view-space .ms-creature-cheek{position:absolute;top:31px;left:13px;width:9px;height:5px;border-radius:50%;background:#e8a6b8;box-shadow:22px 0 #e8a6b8}
    #view-space .ms-creature-mouth{position:absolute;left:26px;top:31px;width:7px;height:5px;border-bottom:2px solid #76556f;border-radius:50%}
    #view-space .ms-sparkle{position:absolute;color:#fff9d7;text-shadow:0 0 10px #fff;animation:ms-twinkle 2s ease-in-out infinite}
    #view-space .ms-sparkle.s1{top:15%;left:42%}.ms-sparkle.s2{top:48%;right:36%;animation-delay:.8s}.ms-sparkle.s3{top:58%;left:13%;animation-delay:1.3s}
    #view-space .ms-room-label{position:absolute;left:14px;bottom:12px;color:#fff;text-shadow:0 2px 5px #24172c;font-size:10px;font-weight:900;letter-spacing:.14em}
    #view-space .ms-scene[data-theme="midnight"] .ms-wall{filter:brightness(.75)}
    #view-space .ms-scene[data-theme="rose"] .ms-wall{filter:saturate(.9)}
    #view-space .ms-scene[data-theme="ocean"] .ms-wall{filter:hue-rotate(18deg)}
    #view-space .ms-controls{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:15px}
    #view-space .ms-control-panel{min-width:0;padding:14px;border:1px solid var(--line);border-radius:16px;background:var(--panel2,rgba(255,255,255,.035))}
    #view-space .ms-control-panel h3{margin:0 0 5px;font-size:13px}
    #view-space .ms-control-panel p{margin:0 0 11px;color:var(--muted);font-size:11px;line-height:1.5}
    #view-space .ms-theme-options,#view-space .ms-item-options{display:flex;flex-wrap:wrap;gap:7px}
    #view-space .ms-choice{min-height:35px;padding:8px 10px;border:1px solid var(--line);border-radius:11px;background:var(--panel);color:var(--text);font:inherit;font-size:10px;font-weight:800;cursor:pointer}
    #view-space .ms-choice[aria-pressed="true"]{border-color:var(--ms-accent);background:color-mix(in srgb,var(--ms-accent),transparent 86%);box-shadow:0 0 0 1px var(--ms-accent) inset}
    #view-space .ms-slot-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
    #view-space .ms-slot{border:1px solid var(--line);border-radius:999px;padding:6px 9px;background:transparent;color:var(--muted);font-size:10px;font-weight:800}
    #view-space .ms-slot.active{color:var(--ms-accent);border-color:var(--ms-accent)}
    #view-space .ms-status{min-height:18px;margin:9px 0 0;color:var(--ms-accent);font-size:10px;font-weight:800}
    #view-space .ms-lower{display:grid;grid-template-columns:1.2fr .8fr;gap:12px}
    #view-space .ms-lower-card{padding:16px;border:1px solid var(--line);border-radius:17px;background:var(--panel)}
    #view-space .ms-lower-card h3{margin:0 0 5px;font-size:14px}
    #view-space .ms-lower-card p{margin:0;color:var(--muted);font-size:11px;line-height:1.55}
    #view-space .ms-collection-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:12px}
    #view-space .ms-collection-item{padding:10px 8px;border:1px solid var(--line);border-radius:12px;text-align:center;background:var(--panel2)}
    #view-space .ms-collection-item span{display:block;font-size:22px;margin-bottom:5px}
    #view-space .ms-collection-item strong{display:block;font-size:10px}
    #view-space .ms-collection-item small{display:block;margin-top:3px;color:var(--muted);font-size:9px}
    #view-space .ms-visitor-note{display:flex;gap:10px;align-items:center;margin-top:10px;padding:10px;border-radius:12px;background:color-mix(in srgb,var(--ms-accent),transparent 90%);font-size:10px;color:var(--muted)}
    #view-space .ms-nav{display:flex;gap:8px;flex-wrap:wrap;padding:0 0 4px}
    #view-space .ms-tab{flex:1 1 120px;min-height:44px;padding:10px 14px;border:1px solid var(--line);border-radius:13px;background:var(--panel);color:var(--text);font-weight:900;font-size:12px;cursor:pointer}
    #view-space .ms-tab[aria-pressed="true"]{border-color:var(--ms-accent);background:color-mix(in srgb,var(--ms-accent),transparent 84%);color:var(--ms-accent)}
    #view-space .ms-room-toggle{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:0 0 12px;padding:12px 16px;border:1px solid color-mix(in srgb,var(--ms-accent),transparent 35%);border-radius:14px;background:color-mix(in srgb,var(--ms-accent),transparent 88%);color:var(--text);font-size:13px;font-weight:900;cursor:pointer}
    #view-space #msRoomContent[hidden]{display:none!important}
    #view-space .ms-page[hidden]{display:none!important}
    #view-space .ms-inventory-grid,#view-space .ms-shop-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    #view-space .ms-inventory-item,#view-space .ms-shop-item{min-width:0;padding:13px;border:1px solid var(--line);border-radius:15px;background:var(--panel)}
    #view-space .ms-item-icon{display:grid;place-items:center;min-height:68px;margin-bottom:9px;border-radius:11px;background:color-mix(in srgb,var(--ms-accent),transparent 88%);font-size:32px}
    #view-space .ms-inventory-item strong,#view-space .ms-shop-item strong{display:block;font-size:12px}
    #view-space .ms-inventory-item small,#view-space .ms-shop-item small{display:block;margin-top:4px;color:var(--muted);font-size:10px}
    #view-space .ms-item-action{width:100%;min-height:35px;margin-top:10px;padding:7px;border:1px solid var(--line);border-radius:10px;background:var(--panel2);color:var(--text);font-size:10px;font-weight:900;cursor:pointer}
    #view-space .ms-shop-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:13px}
    #view-space .ms-balance{padding:8px 12px;border:1px solid color-mix(in srgb,var(--ms-accent),transparent 40%);border-radius:999px;font-size:12px;font-weight:900}
    #view-space .ms-preview{display:flex;align-items:center;gap:13px;margin:14px 0;padding:13px;border:1px solid color-mix(in srgb,var(--ms-accent),transparent 45%);border-radius:15px;background:color-mix(in srgb,var(--ms-accent),transparent 91%)}
    #view-space .ms-preview[hidden]{display:none!important}
    #view-space .ms-empty{padding:22px;border:1px dashed var(--line);border-radius:14px;color:var(--muted);text-align:center;font-size:12px}
    @media(max-width:700px){#view-space .ms-inventory-grid,#view-space .ms-shop-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @keyframes ms-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
    @keyframes ms-twinkle{0%,100%{opacity:.35;transform:scale(.8)}50%{opacity:1;transform:scale(1.25)}}
    @media(max-width:700px){#view-space .ms-controls{grid-template-columns:1fr;padding:10px}#view-space .ms-lower{grid-template-columns:1fr}#view-space .ms-scene{aspect-ratio:4/3;min-height:300px;max-height:460px}#view-space .ms-bed{width:43%;left:4%}#view-space .ms-shelf{left:4%;width:25%}#view-space .ms-desk{right:5%;width:27%}#view-space .ms-companion{left:48%;transform:scale(.9);transform-origin:bottom center}#view-space .ms-collection-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
    @media(prefers-reduced-motion:reduce){#view-space .ms-companion,#view-space .ms-sparkle{animation:none}}
  `;
  document.head.appendChild(style);

  const root = document.createElement("section");
  root.className = "my-space-root";
  root.innerHTML = "<header class=\"ms-intro\"><div><p class=\"ms-kicker\">YOUR PERSONAL CORNER · A LITTLE WORLD OF YOUR OWN</p><h2>My Space</h2><p>A room that grows with your journey. Make it yours, collect your favourite pieces, and create a place that feels like home.</p></div></header>\n<nav class=\"ms-nav\" aria-label=\"My Space sections\"><button type=\"button\" class=\"ms-tab\" data-tab=\"room\" aria-pressed=\"true\">🏡 My Room</button><button type=\"button\" class=\"ms-tab\" data-tab=\"collection\" aria-pressed=\"false\">✧ My Collection</button><button type=\"button\" class=\"ms-tab\" data-tab=\"shop\" aria-pressed=\"false\">🛍️ Space Shop</button></nav>\n<section class=\"ms-page\" id=\"msRoomPage\"><button type=\"button\" class=\"ms-room-toggle\" id=\"msRoomToggle\" aria-expanded=\"false\" aria-controls=\"msRoomContent\">＋ Show My Room</button><div id=\"msRoomContent\" hidden><section class=\"ms-room-card\" aria-label=\"Your personal room\"><div class=\"ms-room-top\"><div><strong>✦ Your little room</strong><small id=\"msRoomSub\">A cozy place, just for you</small></div><span class=\"ms-theme-pill\" id=\"msThemeLabel\">MOONLIT LAVENDER</span></div>\n<div class=\"ms-scene-wrap\"><div class=\"ms-scene\" id=\"msScene\" data-theme=\"moonlit\"><div class=\"ms-wall\"></div><div class=\"ms-floor\"></div><div class=\"ms-ceiling-glow\"></div><div class=\"ms-window\"><span class=\"ms-moon\"></span><span class=\"ms-stars\">✦　·　✧</span></div><div class=\"ms-curtain\"></div><div class=\"ms-shelf\" id=\"msShelf\"></div><div class=\"ms-bed\" id=\"msBed\"></div><div class=\"ms-bedside\"></div><div class=\"ms-lamp\" id=\"msLamp\"></div><div class=\"ms-desk\"></div><div class=\"ms-plant\" id=\"msPlant\"></div><div class=\"ms-rug\" id=\"msRug\"></div><button class=\"ms-companion\" id=\"msCompanion\" type=\"button\" aria-label=\"Interact with your little companion\"><span class=\"ms-creature-ear left\"></span><span class=\"ms-creature-ear right\"></span><span class=\"ms-creature-body\"><i class=\"ms-creature-eye left\"></i><i class=\"ms-creature-eye right\"></i><i class=\"ms-creature-cheek\"></i><i class=\"ms-creature-mouth\"></i></span></button><span class=\"ms-sparkle s1\">✦</span><span class=\"ms-sparkle s2\">✧</span><span class=\"ms-sparkle s3\">✦</span><span class=\"ms-room-label\">A PLACE TO BE YOURSELF</span></div></div>\n<div class=\"ms-controls\"><section class=\"ms-control-panel\"><h3>Change the atmosphere</h3><p>Give your room a different feeling. This is separate from the website global theme.</p><div class=\"ms-theme-options\" id=\"msThemeOptions\"></div></section><section class=\"ms-control-panel\"><h3>Arrange your room</h3><p>Only furniture you own can be placed in your room.</p><div class=\"ms-slot-row\" id=\"msSlots\"></div><div class=\"ms-item-options\" id=\"msItems\"></div><p class=\"ms-status\" id=\"msStatus\" aria-live=\"polite\">Your room is ready.</p></section></div></section>\n<section class=\"ms-lower\"><article class=\"ms-lower-card\"><h3>♡ A little companion</h3><p id=\"msPetLine\">A tiny friend is keeping you company. Tap them to say hello.</p><div class=\"ms-visitor-note\"><span>✦</span><span>Your companion is always happy to see you.</span></div></article></section></div></section>\n<section class=\"ms-page\" id=\"msCollectionPage\" hidden><article class=\"ms-lower-card\"><h3>✧ My Collection</h3><p>Every decoration and furniture piece you have claimed lives here. Equip an item in your room whenever you like.</p><div class=\"ms-inventory-grid\" id=\"msInventory\"></div></article></section>\n<section class=\"ms-page\" id=\"msShopPage\" hidden><article class=\"ms-lower-card\"><div class=\"ms-shop-head\"><div><h3>🛍️ The Space Shop</h3><p>Little treasures to make your room feel more like yours.</p></div><span class=\"ms-balance\">⭐ <b id=\"msStars\">0</b> Stars</span></div><div class=\"ms-shop-grid\" id=\"msShopGrid\"></div><div class=\"ms-preview\" id=\"msPreview\" hidden><span class=\"ms-preview-icon\" id=\"msPreviewIcon\">✧</span><div class=\"ms-preview-copy\"><strong id=\"msPreviewName\"></strong><small id=\"msPreviewInfo\"></small></div><button type=\"button\" class=\"ms-item-action\" id=\"msBuyPreview\">Exchange</button></div><p class=\"ms-status\" id=\"msShopStatus\" aria-live=\"polite\">Choose a decoration to preview it before exchanging Stars.</p></article></section>";
  const firstHeading = view.querySelector(".section-heading");
  view.insertBefore(root, firstHeading || view.firstChild);

  const $ = id => root.querySelector("#" + id);
  function normalize(raw) {
    const base = defaults();
    if (!raw || typeof raw !== "object") return base;
    const theme = themes[raw.theme] ? raw.theme : base.theme;
    const decor = Object.assign({}, base.decor);
    Object.keys(catalog).forEach(slot => {
      const allowed = catalog[slot].some(item => item.id === raw.decor?.[slot]);
      if (allowed) decor[slot] = raw.decor[slot];
    });
    const owned = new Set(starterItems);
    if (Array.isArray(raw.owned)) raw.owned.forEach(id => { if (allItems.some(item => item.id === id)) owned.add(id); });
    Object.values(decor).forEach(id => owned.add(id));
    return { version:2, theme, decor, owned:[...owned], companionMood:Math.max(0,Number(raw.companionMood)||0)%4, plantWateredOn:String(raw.plantWateredOn||"") };
  }
  function persist() {
    const bridge = window.tambayanProgress;
    if (!bridge || !bridge.accountProgressReady || typeof bridge.setGameSave !== "function") {
      $("msStatus").textContent = "Sign in to save your room to your account.";
      return false;
    }
    const ok = bridge.setGameSave(KEY, save);
    $("msStatus").textContent = ok ? "Saved to your Tambayan account ✦" : "Your room could not be saved yet.";
    return ok;
  }
  function render() {
    const theme = themes[save.theme];
    const scene = $("msScene");
    scene.dataset.theme = save.theme;
    scene.style.setProperty("--ms-sky",theme.sky);
    scene.style.setProperty("--ms-wall",theme.wall);
    scene.style.setProperty("--ms-floor",theme.floor);
    root.style.setProperty("--ms-accent",theme.accent);
    $("msThemeLabel").textContent = theme.label.toUpperCase();
    $("msRoomSub").textContent = save.theme === "midnight" ? "A quiet room beneath the stars" : "A cozy place, just for you";
    const getLook = slot => catalog[slot].find(item => item.id === save.decor[slot])?.look || "";
    $("msBed").className = "ms-bed ms-bed-look-" + getLook("bed");
    $("msShelf").className = "ms-shelf ms-shelf-look-" + getLook("shelf");
    $("msPlant").className = "ms-plant ms-plant-look-" + getLook("plant");
    $("msLamp").className = "ms-lamp ms-lamp-look-" + getLook("lamp");
    $("msRug").className = "ms-rug ms-rug-look-" + getLook("rug");
    $("msThemeOptions").innerHTML = Object.entries(themes).map(([id,item]) => '<button type="button" class="ms-choice" data-theme-choice="' + id + '" aria-pressed="' + (save.theme===id) + '">' + item.label + '</button>').join("");
    $("msSlots").innerHTML = Object.keys(catalog).map(slot => '<button type="button" class="ms-choice ms-slot ' + (activeSlot===slot?"active":"") + '" data-slot="' + slot + '" aria-pressed="' + (activeSlot===slot) + '">' + slot[0].toUpperCase()+slot.slice(1) + '</button>').join("");
    const owned = new Set(save.owned);
    $("msItems").innerHTML = catalog[activeSlot].filter(item => owned.has(item.id)).map(item => '<button type="button" class="ms-choice" data-item="' + item.id + '" aria-pressed="' + (save.decor[activeSlot]===item.id) + '">' + item.name + (save.decor[activeSlot]===item.id?" · Placed":"") + '</button>').join("") || '<span class="ms-empty">No pieces owned for this spot yet. Visit the Space Shop.</span>';
    const icons = {bed:"🛏️",shelf:"📚",plant:"🪴",lamp:"🌙",rug:"🧶"};
    const ownedItems = allItems.filter(item => owned.has(item.id));
    $("msInventory").innerHTML = ownedItems.map(item => { const slot=Object.keys(catalog).find(key=>catalog[key].some(entry=>entry.id===item.id)); const equipped=save.decor[slot]===item.id; return '<article class="ms-inventory-item"><span class="ms-item-icon">' + icons[slot] + '</span><strong>' + item.name + '</strong><small>' + slot[0].toUpperCase()+slot.slice(1) + ' · ' + (equipped?"Currently placed":"In your collection") + '</small><button type="button" class="ms-item-action" data-equip="' + item.id + '">' + (equipped?"✓ In your room":"Place in room") + '</button></article>'; }).join("") || '<div class="ms-empty">Your collection is waiting for its first treasure.</div>';
    const bridge = window.tambayanProgress;
    $("msStars").textContent = bridge?.getStars?.() ?? bridge?.getState?.().stars ?? 0;
    const shopItems = allItems.filter(item => !owned.has(item.id));
    $("msShopGrid").innerHTML = shopItems.map(item => { const slot=Object.keys(catalog).find(key=>catalog[key].some(entry=>entry.id===item.id)); const cost=(item.id.includes("star")||item.id.includes("night"))?24:18; return '<article class="ms-shop-item"><span class="ms-item-icon">' + icons[slot] + '</span><strong>' + item.name + '</strong><small>' + slot[0].toUpperCase()+slot.slice(1) + ' · Cozy collection</small><button type="button" class="ms-item-action" data-preview="' + item.id + '">Preview · ⭐ ' + cost + '</button></article>'; }).join("") || '<div class="ms-empty">You collected every current Space Shop item. More treasures will arrive soon!</div>';
    const preview=allItems.find(item=>item.id===previewId&&!owned.has(item.id));
    $("msPreview").hidden=!preview;
    if(preview){ const slot=Object.keys(catalog).find(key=>catalog[key].some(entry=>entry.id===preview.id)); const cost=(preview.id.includes("star")||preview.id.includes("night"))?24:18; $("msPreviewIcon").textContent=icons[slot]; $("msPreviewName").textContent=preview.name; $("msPreviewInfo").textContent=slot[0].toUpperCase()+slot.slice(1)+" · "+cost+" Stars. Added to My Collection after exchange."; $("msBuyPreview").dataset.buy=preview.id; $("msBuyPreview").textContent="Exchange · ⭐ "+cost; }
    root.querySelectorAll("[data-tab]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.tab===activeTab)));
    $("msRoomPage").hidden=activeTab!=="room"; $("msCollectionPage").hidden=activeTab!=="collection"; $("msShopPage").hidden=activeTab!=="shop";
    $("msPetLine").textContent = ["Your little companion gives a sleepy blink. It seems happy you are here.","Your companion wiggles with excitement and trots in a tiny circle.","A tiny happy chirp! Your companion has noticed you.","Your companion settles beside the rug, keeping you company."][save.companionMood];
  }
  function load() {
    const bridge = window.tambayanProgress;
    if (!bridge || !bridge.accountProgressReady || typeof bridge.getGameSave !== "function") return;
    const stored = bridge.getGameSave(KEY);
    if (stored) save = normalize(stored);
    else { save = defaults(); bridge.setGameSave(KEY,save); }
    ready = true;
    render();
    $("msStatus").textContent = "Your room is saved with your Tambayan account.";
  }
  root.addEventListener("click",event => {
    const roomToggle=event.target.closest("#msRoomToggle");
    if(roomToggle){const content=$("msRoomContent");content.hidden=!content.hidden;roomToggle.setAttribute("aria-expanded",String(!content.hidden));roomToggle.textContent=content.hidden?"＋ Show My Room":"− Hide My Room";return;}
    const tabButton=event.target.closest("[data-tab]");
    if(tabButton){activeTab=tabButton.dataset.tab;previewId="";render();return;}
    const previewButton=event.target.closest("[data-preview]");
    if(previewButton){previewId=previewButton.dataset.preview;render();return;}
    const buyButton=event.target.closest("[data-buy]");
    if(buyButton){
      const item=allItems.find(entry=>entry.id===buyButton.dataset.buy);
      if(!item||save.owned.includes(item.id))return;
      const cost=(item.id.includes("star")||item.id.includes("night"))?24:18;
      const bridge=window.tambayanProgress;
      if(!bridge||typeof bridge.spendStars!=="function"||!bridge.spendStars(cost,item.name+" exchanged")){
        $("msShopStatus").textContent="Not enough Stars yet, or your account is still loading.";return;
      }
      save.owned.push(item.id);previewId="";render();persist();
      $("msShopStatus").textContent=item.name+" added to My Collection! ✦";return;
    }
    const equipButton=event.target.closest("[data-equip]");
    if(equipButton){
      const item=allItems.find(entry=>entry.id===equipButton.dataset.equip);
      const slot=Object.keys(catalog).find(key=>catalog[key].some(entry=>entry.id===item?.id));
      if(!item||!slot||!save.owned.includes(item.id))return;
      save.decor[slot]=item.id;activeTab="room";render();persist();
      $("msStatus").textContent=item.name+" placed in your room ✦";return;
    }
    const themeButton = event.target.closest("[data-theme-choice]");
    if (themeButton) {
      save.theme = themeButton.dataset.themeChoice;
      render(); persist(); return;
    }
    const slotButton = event.target.closest("[data-slot]");
    if (slotButton) {
      activeSlot = slotButton.dataset.slot;
      render(); return;
    }
    const itemButton = event.target.closest("[data-item]");
    if (itemButton) {
      const item = catalog[activeSlot].find(entry => entry.id === itemButton.dataset.item);
      if (!item || !save.owned.includes(item.id)) return;
      save.decor[activeSlot] = item.id;
      render(); persist(); $("msStatus").textContent = item.name + " placed in your room ✦"; return;
    }
    if (event.target.closest("#msCompanion")) {
      save.companionMood = (save.companionMood + 1) % 4;
      render(); persist();
      $("msStatus").textContent = "Your companion noticed you. ♡";
    }
  });
  window.addEventListener("tambayan:account-progress-ready",load);
  if (window.tambayanProgress?.accountProgressReady) load();
  if (!ready) render();
})();