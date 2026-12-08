(function(){
"use strict";
const memes=[
["hala-ka","HALA KA BEH","Pinoy","#ff9caa","😳","Shock"],
["edi-ikaw-na","EDI IKAW NA","Pinoy","#f6bd62","😏","Smirk"],
["sana-ol","SANA ALL","Pinoy","#dba8f5","🥹","Kilig"],
["wala-na-finish-na","WALA NA. FINISH NA.","Pinoy","#91b9ed","😭","Crying"],
["ako-na-naman","AKO NA NAMAN?!","Pinoy","#f2a3b8","🙄","Side-eye"],
["luh-bakit","LUH, BAKIT?","Pinoy","#9dd6c6","🤨","Confused"],
["dasal-malala","DASAL MALALA","Pinoy","#b9a5f2","🙏","Pray"],
["beh-chika","BEH, CHIKA MUNA","Pinoy","#f2c47e","🤫","Whisper"],
["sige-na-nga","SIGE NA NGA","Pinoy","#a8c9f2","😮‍💨","Sigh"],
["ayoko-na-talga","AYOKO NA TALAGA","Pinoy","#f29b91","😩","Exhausted"],
["noted-with-thanks","NOTED WITH THANKS","Pinoy","#9bd5c1","🙂","Polite"],
["good-luck-sa-atin","GOOD LUCK SA ATIN","Pinoy","#e7a5d0","🫠","Melting"],
["bruh-moment","BRUH MOMENT","Internet","#a7a1ee","😐","Blank"],
["its-giving","IT'S GIVING…","Internet","#efb2d2","💅","Slay"],
["no-thoughts","NO THOUGHTS. HEAD EMPTY.","Internet","#a5d9d0","🐸","Empty"],
["big-yikes","BIG YIKES","Internet","#f1b17d","😬","Yikes"],
["plot-twist","PLOT TWIST?!","Internet","#9db9ef","😱","Surprise"],
["main-character","MAIN CHARACTER ENERGY","Internet","#e9c77e","✨","Main"],
["i-need-a-minute","I NEED A MINUTE","Internet","#c5a5ed","🫨","Overload"],
["we-listen-we-dont-judge","WE LISTEN. WE DON'T JUDGE.","Internet","#9cc9e8","👀","Listen"],
["cat-judging","THE CAT IS JUDGING YOU","Animals","#e9b6a0","🐱","Judge"],
["dog-no-brain","NO BRAIN, JUST VIBES","Animals","#b7d5a3","🐶","Vibes"],
["tiny-cry","TINY VIOLIN MOMENT","Animals","#c0b5ef","🐹","Tiny"],
["side-eye-cat","SIDE-EYE DEPARTMENT","Animals","#e9cf8f","🐈","Side-eye"],
["mood-frog","CURRENTLY: FROG","Animals","#a7d6b8","🐸","Mood"],
["tambay-loading","TAMBAYANVERSE LOADING…","Original","#b9a5f2","🪐","Loading"],
["starving-tambay","ONLINE PERO GUTOM","Original","#f1bd7e","🍜","Hungry"],
["seen-by-the-universe","SEEN BY THE UNIVERSE","Original","#9cb9ed","👁️","Seen"],
["chaos-goblin","CHAOS GOBLIN MODE","Original","#e5a0c4","👹","Chaos"],
["beh-i-cannot","BEH, I CANNOT","Original","#a6d6ce","🫠","Cannot"]
].map(([id,label,category,color,face,mood])=>({id,label,category,color,face,mood}));
function esc(s){return String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}
function art(m){
const eyes=m.mood==="Side-eye"||m.mood==="Judge"?'<ellipse cx="177" cy="142" rx="10" ry="17" fill="#34283d"/><ellipse cx="235" cy="142" rx="10" ry="17" fill="#34283d"/><path d="M151 112l48 8m13-8 43-8" stroke="#34283d" stroke-width="9" stroke-linecap="round"/>':
m.mood==="Crying"?'<path d="M160 139q17-20 34 0m28 0q17-20 34 0" fill="none" stroke="#34283d" stroke-width="8" stroke-linecap="round"/><path d="M170 155q-16 24 0 35m80-35q16 24 0 35" fill="#75c9f2"/>':
m.mood==="Blank"||m.mood==="Empty"?'<path d="M160 145h35m25 0h35" stroke="#34283d" stroke-width="9" stroke-linecap="round"/>':
'<ellipse cx="178" cy="143" rx="11" ry="16" fill="#34283d"/><ellipse cx="239" cy="143" rx="11" ry="16" fill="#34283d"/>';
const mouth=m.mood==="Sigh"||m.mood==="Exhausted"?'<path d="M184 190q26-17 52 0" fill="none" stroke="#a34f69" stroke-width="8" stroke-linecap="round"/>':
m.mood==="Smirk"?'<path d="M185 181q30 18 53-7" fill="none" stroke="#a34f69" stroke-width="9" stroke-linecap="round"/>':
m.mood==="Crying"?'<path d="M187 187q23-24 47 0" fill="none" stroke="#a34f69" stroke-width="9" stroke-linecap="round"/>':
m.mood==="Surprise"||m.mood==="Shock"||m.mood==="Yikes"?'<ellipse cx="211" cy="188" rx="13" ry="19" fill="#a34f69"/>':
'<path d="M185 181q25 23 51 0" fill="none" stroke="#a34f69" stroke-width="8" stroke-linecap="round"/>';
return '<g><ellipse cx="210" cy="216" rx="88" ry="80" fill="#fff2dc" stroke="#47334d" stroke-width="9"/><path d="M131 126q-3-74 78-78 83 1 82 78-34-34-82-31-45-2-78 31" fill="'+m.color+'" stroke="#47334d" stroke-width="9"/>'+eyes+mouth+'<circle cx="149" cy="177" r="10" fill="#f28ba2" opacity=".65"/><circle cx="271" cy="177" r="10" fill="#f28ba2" opacity=".65"/><path d="M128 230q-35 7-42 38m196-38q35 7 42 38" stroke="#47334d" stroke-width="12" stroke-linecap="round" fill="none"/><text x="210" y="84" text-anchor="middle" font-size="31">'+m.face+'</text><path d="M92 99l-17-17m263 17 17-17" stroke="#fff" stroke-width="9" stroke-linecap="round"/></g>';
}
memes.forEach(m=>{
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="420" height="340" viewBox="0 0 420 340"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="'+m.color+'"/><stop offset="1" stop-color="#332449"/></linearGradient></defs><rect x="20" y="16" width="380" height="308" rx="36" fill="#fff8ed" stroke="#4b3656" stroke-width="9"/><rect x="31" y="27" width="358" height="286" rx="28" fill="url(#g)"/><circle cx="210" cy="164" r="128" fill="#fff" opacity=".12"/>'+art(m)+'<path d="M48 263h324v40H48z" fill="#fff8ed" stroke="#4b3656" stroke-width="5" stroke-linejoin="round"/><text x="210" y="291" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-size="'+(m.label.length>22?17:m.label.length>16?20:24)+'" font-weight="900" fill="#342443">'+esc(m.label)+'</text></svg>';
m.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
});
window.BTMemeCatalog=memes;
const categories=["Lahat","Pinoy","Internet","Animals","Original","Paborito","Kamakailan"];
const favKey="bt_meme_favorites_v1",recentKey="bt_meme_recent_v1";
function read(k){try{return JSON.parse(localStorage.getItem(k)||"[]").filter(x=>typeof x==="string")}catch(_){return[]}}
function write(k,v){try{localStorage.setItem(k,JSON.stringify(v.slice(0,40)))}catch(_){}}
let active="Lahat",query="",backdrop=null;
function open(target){
if(backdrop){backdrop.remove();backdrop=null;return;}
backdrop=document.createElement("div");backdrop.className="bt-meme-backdrop";
backdrop.innerHTML='<section class="bt-meme-picker" role="dialog" aria-modal="true" aria-label="Meme Library"><header class="bt-meme-head"><div><strong>Meme Library 😂</strong><small>Vol. 1 · 30 original reactions</small></div><button type="button" class="bt-meme-close" aria-label="Close">×</button></header><div class="bt-meme-tools"><input type="search" class="bt-meme-search" placeholder="Search memes…" aria-label="Search memes"></div><div class="bt-meme-upload-row"><button type="button" class="bt-meme-upload">＋ Upload a meme to this chat</button><input class="bt-meme-upload-input" type="file" accept="image/*" hidden></div><nav class="bt-meme-tabs" aria-label="Meme categories"></nav><div class="bt-meme-grid"></div></section>';
document.body.appendChild(backdrop);
const tabs=backdrop.querySelector(".bt-meme-tabs"),grid=backdrop.querySelector(".bt-meme-grid"),input=backdrop.querySelector(".bt-meme-search"),uploadButton=backdrop.querySelector(".bt-meme-upload"),uploadInput=backdrop.querySelector(".bt-meme-upload-input");
uploadButton.addEventListener("click",()=>uploadInput.click());
uploadInput.addEventListener("change",()=>{const file=uploadInput.files?.[0];uploadInput.value="";if(!file)return;if(!file.type.startsWith("image/")){alert("Please choose an image file.");return;}if(file.size>5*1024*1024){alert("Meme images must be 5 MB or smaller.");return;}close();document.dispatchEvent(new CustomEvent("bt:send-meme-upload",{detail:{file,target}}));});
function renderTabs(){tabs.replaceChildren();categories.forEach(cat=>{const b=document.createElement("button");b.type="button";b.className="bt-meme-tab";b.textContent=cat;b.setAttribute("aria-pressed",String(active===cat));b.onclick=()=>{active=cat;renderTabs();renderGrid()};tabs.appendChild(b);});}
function renderGrid(){grid.replaceChildren();let list=memes.filter(m=>{const q=query.toLowerCase();if(q&&!m.label.toLowerCase().includes(q)&&!m.category.toLowerCase().includes(q)&&!m.mood.toLowerCase().includes(q))return false;if(active==="Paborito")return read(favKey).includes(m.id);if(active==="Kamakailan")return read(recentKey).includes(m.id);return active==="Lahat"||m.category===active;});if(active==="Kamakailan")list.sort((a,b)=>read(recentKey).indexOf(a.id)-read(recentKey).indexOf(b.id));if(!list.length){grid.innerHTML='<p class="bt-meme-empty">Wala pang meme dito. Try another category. 💜</p>';return;}list.forEach(m=>{const card=document.createElement("div");card.className="bt-meme-card";const send=document.createElement("button");send.type="button";send.className="bt-meme-choice";const img=document.createElement("img");img.src=m.src;img.alt=m.label;img.loading="lazy";const label=document.createElement("span");label.textContent=m.label;send.append(img,label);send.onclick=()=>{write(recentKey,[m.id,...read(recentKey).filter(x=>x!==m.id)]);document.dispatchEvent(new CustomEvent("bt:send-meme",{detail:{id:m.id,target}}));close();};const fav=document.createElement("button");fav.type="button";fav.className="bt-meme-fav";const update=()=>{const yes=read(favKey).includes(m.id);fav.textContent=yes?"★":"☆";fav.setAttribute("aria-label",yes?"Remove favorite":"Add favorite");};update();fav.onclick=e=>{e.stopPropagation();const old=read(favKey);write(favKey,old.includes(m.id)?old.filter(x=>x!==m.id):[m.id,...old]);update();if(active==="Paborito")renderGrid();};card.append(send,fav);grid.appendChild(card);});}
function close(){backdrop?.remove();backdrop=null;}
backdrop.querySelector(".bt-meme-close").onclick=close;backdrop.addEventListener("click",e=>{if(e.target===backdrop)close();});input.addEventListener("input",()=>{query=input.value;renderGrid();});renderTabs();renderGrid();input.focus();
}
function ensure(container,mode,root){if(!container)return;let b=root?.querySelector(".bt-meme-open")||container.querySelector(".bt-meme-open");if(!b){b=document.createElement("button");b.type="button";b.className="bt-meme-open";b.textContent="😂 Meme";b.title="Open Meme Library";b.setAttribute("aria-label","Open Meme Library");b.addEventListener("click",()=>open(mode));}if(b.parentElement!==container)container.appendChild(b);}
function scan(){const form=document.getElementById("onlineMessageForm");if(form){const menu=form.querySelector(".online-tools-menu");if(menu)ensure(menu,"room",form);}const dm=document.getElementById("btDmWindow"),tools=dm?.querySelector(".bt-dm-tools-menu");if(tools)ensure(tools,"dm",dm);}
let scanFrame=0;
function schedule(){
if(scanFrame)return;
scanFrame=requestAnimationFrame(()=>{
scanFrame=0;
scan();
});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",schedule,{once:true});else schedule();
const composerObserver = new MutationObserver(records => {
  const selectors = "#onlineMessageForm, #btDmWindow, .online-tools-menu, .bt-dm-tools-menu";
  const containsComposer = node => node?.nodeType === 1 && (node.matches(selectors) || !!node.querySelector(selectors));
  for (const record of records) {
    const target = record.target;
    if (target?.nodeType === 1 && target.closest(selectors)) { schedule(); return; }
    if ([...record.addedNodes, ...record.removedNodes].some(containsComposer)) { schedule(); return; }
  }
});
composerObserver.observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener("load",schedule,{once:true});
})();