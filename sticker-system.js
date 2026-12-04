(function(){
"use strict";
const stickers=[
{id:"gago-ka",label:"GAGO KA 😭",emoji:"😭",category:"Kalokohan",accent:"#8e62d2"},
{id:"edi-wow",label:"EDI WOW",emoji:"😎",category:"Patama",accent:"#8e62d2"},
{id:"sana-all",label:"SANA ALL",emoji:"🥹",category:"Lambing",accent:"#e56bb2"},
{id:"miss-na-kita",label:"MISS NA KITA",emoji:"💗",category:"Lambing",accent:"#df65aa"},
{id:"pagod-na-ako",label:"PAGOD NA AKO",emoji:"😩",category:"Drama",accent:"#8056c7"},
{id:"weh",label:"WEH?",emoji:"🤨",category:"Patama",accent:"#7955c9"},
{id:"hahahaha",label:"HAHAHAHA!",emoji:"🤣",category:"Kalokohan",accent:"#8b5bd2"},
{id:"ayoko-na",label:"AYOKO NA",emoji:"😤",category:"Drama",accent:"#a24fc1"},
{id:"kain-tayo",label:"KAIN TAYO",emoji:"🐶",category:"Araw-araw",accent:"#e3a24b"},
{id:"dasurv",label:"DASURV!",emoji:"⭐",category:"Bongga",accent:"#9b6ce0"},
{id:"halika-dito",label:"HALIKA DITO",emoji:"🫶",category:"Lambing",accent:"#9c62d0"},
{id:"omg-beh",label:"OMG BEH!",emoji:"😳",category:"Kalokohan",accent:"#a65bcf"}
];
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function svgFor(s){
const label=s.label.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="340" viewBox="0 0 420 340"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+s.accent+'"/><stop offset="1" stop-color="#37205e"/></linearGradient><filter id="sh"><feGaussianBlur stdDeviation="5"/></filter></defs><ellipse cx="210" cy="310" rx="120" ry="12" fill="#130b24" opacity=".18" filter="url(#sh)"/><path d="M54 94 Q35 45 90 38 Q140 0 210 28 Q290 -2 330 45 Q390 42 370 110 Q405 180 365 224 Q385 290 300 294 Q210 335 125 294 Q35 300 55 226 Q15 160 54 94Z" fill="white" stroke="#3d2862" stroke-width="12" stroke-linejoin="round"/><path d="M67 100 Q49 58 98 53 Q145 17 210 43 Q286 17 321 58 Q372 55 354 115 Q385 180 350 218 Q369 276 295 277 Q210 310 132 278 Q55 283 70 219 Q37 160 67 100Z" fill="url(#g)" stroke="#d9c2ff" stroke-width="5"/><text x="210" y="158" text-anchor="middle" font-size="92">'+s.emoji+'</text><text x="210" y="244" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+(label.length>12?29:36)+'" font-weight="900" fill="white" stroke="#382050" stroke-width="7" paint-order="stroke" stroke-linejoin="round">'+label+'</text><path d="M88 90l12-20 12 20-12 20zM320 90l12-20 12 20-12 20z" fill="#ffe79a" stroke="#fff" stroke-width="3"/></svg>';
return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
stickers.forEach(s=>s.src=svgFor(s));
window.BTStickerCatalog=stickers;
const cats=["Lahat","Kalokohan","Lambing","Drama","Patama","Araw-araw","Bongga","Paborito","Kamakailan"];
const favKey="bt_sticker_favorites_v1",recentKey="bt_sticker_recent_v1";
function read(key){try{return JSON.parse(localStorage.getItem(key)||"[]").filter(x=>typeof x==="string")}catch(_){return[]}}
function write(key,value){try{localStorage.setItem(key,JSON.stringify(value.slice(0,30)))}catch(_){}}
let active="Lahat",search="",backdrop=null;
function openPicker(targetMode){if(backdrop){backdrop.remove();backdrop=null;return;}
backdrop=document.createElement("div");backdrop.className="bt-sticker-backdrop";backdrop.innerHTML='<section class="bt-sticker-picker" role="dialog" aria-modal="true" aria-label="Tambayanverse stickers"><header class="bt-sticker-head"><div><strong>Mga Beh! 💜</strong><small>Vol. 1 · Pili ka ng reaction</small></div><button type="button" class="bt-sticker-close" aria-label="Isara">×</button></header><div class="bt-sticker-tools"><input class="bt-sticker-search" type="search" placeholder="Hanapin ang sticker…" aria-label="Hanapin ang sticker"></div><nav class="bt-sticker-tabs" aria-label="Sticker categories"></nav><div class="bt-sticker-grid"></div></section>';
document.body.appendChild(backdrop);
const panel=backdrop.querySelector(".bt-sticker-picker"),tabs=backdrop.querySelector(".bt-sticker-tabs"),grid=backdrop.querySelector(".bt-sticker-grid"),input=backdrop.querySelector(".bt-sticker-search");
function renderTabs(){tabs.replaceChildren();cats.forEach(cat=>{const b=document.createElement("button");b.type="button";b.className="bt-sticker-tab";b.textContent=cat;b.setAttribute("aria-pressed",String(active===cat));b.onclick=()=>{active=cat;renderTabs();renderGrid()};tabs.appendChild(b)})}
function renderGrid(){grid.replaceChildren();let list=stickers.filter(s=>{const q=search.toLowerCase();const ok=!q||s.label.toLowerCase().includes(q)||s.category.toLowerCase().includes(q);if(!ok)return false;if(active==="Paborito")return read(favKey).includes(s.id);if(active==="Kamakailan")return read(recentKey).includes(s.id);return active==="Lahat"||s.category===active});if(active==="Kamakailan")list.sort((a,b)=>read(recentKey).indexOf(a.id)-read(recentKey).indexOf(b.id));if(!list.length){grid.innerHTML='<p class="bt-sticker-empty">Wala pang sticker dito. Pumili muna sa ibang koleksyon. 💜</p>';return;}list.forEach(s=>{const card=document.createElement("div");card.className="bt-sticker-card";const b=document.createElement("button");b.type="button";b.className="bt-sticker-choice";b.innerHTML='<img alt="" src="'+s.src+'"><span>'+esc(s.label)+'</span>';b.onclick=()=>{write(recentKey,[s.id,...read(recentKey).filter(x=>x!==s.id)]);document.dispatchEvent(new CustomEvent("bt:send-sticker",{detail:{id:s.id,target:targetMode}}));close();};const fav=document.createElement("button");fav.type="button";fav.className="bt-sticker-fav";const updateFav=()=>{const yes=read(favKey).includes(s.id);fav.textContent=yes?"★":"☆";fav.setAttribute("aria-label",yes?"Alisin sa paborito":"Idagdag sa paborito");};updateFav();fav.onclick=e=>{e.stopPropagation();const now=read(favKey);write(favKey,now.includes(s.id)?now.filter(x=>x!==s.id):[s.id,...now]);updateFav();if(active==="Paborito")renderGrid();};card.append(b,fav);grid.appendChild(card)})}
function close(){backdrop?.remove();backdrop=null}
backdrop.querySelector(".bt-sticker-close").onclick=close;
backdrop.addEventListener("click",e=>{if(e.target===backdrop)close()});
input.addEventListener("input",()=>{search=input.value;renderGrid()});
renderTabs();renderGrid();input.focus();
}
function addButton(form,before,targetMode){
if(!form||form.querySelector(".bt-sticker-open"))return;
const b=document.createElement("button");
b.type="button";b.className="bt-sticker-open";b.textContent="✨";
b.title="Mga sticker";b.setAttribute("aria-label","Buksan ang sticker collection");
b.addEventListener("click",()=>openPicker(targetMode));
const anchor=before&&before.parentNode===form?before:form.querySelector('button[type="submit"]');
if(anchor)form.insertBefore(b,anchor);else form.appendChild(b);
}
function scan(){const room=document.getElementById("onlineMessageForm");if(room)addButton(room,document.getElementById("onlineVoiceRecordButton"),"room");const dm=document.getElementById("btDmForm");if(dm)addButton(dm,document.getElementById("btDmVoice"),"dm");}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan);else scan();
new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
})();
