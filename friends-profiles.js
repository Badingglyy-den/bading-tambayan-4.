(() => {
"use strict";
const $=id=>document.getElementById(id), dlg=$("btFriendsDialog");
if(!dlg)return;
let db=null,me=null,people=[],links=[],active="discover",term="";
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n;};
const btn=(txt,cls,fn)=>{const b=el("button",cls,txt);b.type="button";b.onclick=fn;return b;};
function say(t,bad){const s=$("btFriendsStatus");s.textContent=t||"";s.classList.toggle("is-error",!!bad);}
function rel(id){return links.find(x=>(x.requester_id===me.id&&x.addressee_id===id)||(x.addressee_id===me.id&&x.requester_id===id));}
function avatar(p){const a=el("div","bt-friend-avatar");if(p.photo_url){const im=el("img");im.src=p.photo_url;im.alt="";a.append(im);}else a.textContent=p.avatar||"💜";return a;}
function memberCard(p,kind){
 const c=el("article","bt-friend-member");c.append(avatar(p));const info=el("div","bt-friend-member-copy");info.append(el("strong","",p.display_name||"Tambay"),el("small","",kind==="friend"?"Your friend":"Main Tambayanverse account"));c.append(info);
 const actions=el("div","bt-friend-member-actions");actions.append(btn("View profile","bt-friend-view-btn",()=>view(p)));
 const r=rel(p.user_id);
 if(kind==="friend")actions.append(btn("Remove friend","bt-friend-muted-btn",()=>remove(r)));
 else if(r?.status==="accepted")actions.append(el("span","bt-friend-state","Friends ✓"));
 else if(r?.status==="pending"&&r.requester_id===me.id)actions.append(el("span","bt-friend-state","Request sent"));
 else if(r?.status==="pending")actions.append(btn("Accept","bt-friend-primary-btn",()=>accept(r)));
 else if(p.allow_friend_requests===false)actions.append(el("span","bt-friend-state","Requests closed"));
 else actions.append(btn("＋ Add friend","bt-friend-primary-btn",()=>send(p)));
 c.append(actions);return c;
}
function render(){
 const root=$("btFriendsList");root.replaceChildren();
 if(active==="discover"){
  const rows=people.filter(p=>p.user_id!==me.id&&(p.display_name||"").toLowerCase().includes(term));
  if(!rows.length)root.append(el("div","bt-friends-empty","No matching main accounts found."));
  rows.forEach(p=>root.append(memberCard(p,"discover")));return;
 }
 if(active==="friends"){
  const ids=links.filter(x=>x.status==="accepted").map(x=>x.requester_id===me.id?x.addressee_id:x.requester_id);
  const rows=ids.map(id=>people.find(p=>p.user_id===id)).filter(Boolean);
  if(!rows.length)root.append(el("div","bt-friends-empty","Your friend list is empty for now."));
  rows.forEach(p=>root.append(memberCard(p,"friend")));return;
 }
 const pending=links.filter(x=>x.status==="pending");
 if(!pending.length){root.append(el("div","bt-friends-empty","No pending friend requests."));return;}
 pending.forEach(r=>{
  const id=r.requester_id===me.id?r.addressee_id:r.requester_id,p=people.find(x=>x.user_id===id)||{user_id:id,display_name:"Tambayan member",avatar:"💜"};
  const c=el("article","bt-friend-member");c.append(avatar(p));const info=el("div","bt-friend-member-copy");info.append(el("strong","",p.display_name),el("small","",r.requester_id===me.id?"Friend request sent":"Wants to be your friend"));c.append(info);
  const a=el("div","bt-friend-member-actions");a.append(btn("View profile","bt-friend-view-btn",()=>view(p)));
  if(r.addressee_id===me.id)a.append(btn("Accept","bt-friend-primary-btn",()=>accept(r)),btn("Decline","bt-friend-muted-btn",()=>remove(r)));
  else a.append(btn("Cancel","bt-friend-muted-btn",()=>remove(r)));
  c.append(a);root.append(c);
 });
}
async function refresh(){
 const {data:s,error:se}=await db.auth.getSession();if(se)throw se;me=s.session?.user||null;
 if(!me||me.is_anonymous){$("btFriendsWorkspace").hidden=true;say("Log in with your main account to find members and manage friends.",true);return;}
 say("Loading main-account members…");
 const [p,f]=await Promise.all([
  db.from("profiles").select("user_id,display_name,avatar,photo_url,discoverable,allow_friend_requests").eq("discoverable",true).order("display_name"),
  db.from("main_friendships").select("id,requester_id,addressee_id,status").or("requester_id.eq."+me.id+",addressee_id.eq."+me.id)
 ]);
 if(p.error)throw p.error;if(f.error)throw f.error;people=p.data||[];links=f.data||[];
 const missing=[...new Set(links.map(x=>x.requester_id===me.id?x.addressee_id:x.requester_id))].filter(id=>!people.some(p=>p.user_id===id));
 if(missing.length){const q=await db.from("profiles").select("user_id,display_name,avatar,photo_url,discoverable,allow_friend_requests").in("user_id",missing);if(q.error)throw q.error;people.push(...(q.data||[]));}
 $("btFriendsWorkspace").hidden=false;say("These are main Tambayanverse accounts. Chatroom and Community identities remain separate.");render();await privacyLoad();
}
async function privacyLoad(){
 const [p,c]=await Promise.all([db.from("profiles").select("discoverable,allow_friend_requests").eq("user_id",me.id).maybeSingle(),db.from("main_profile_cards").select("profile_visibility").eq("user_id",me.id).maybeSingle()]);
 if(p.error)throw p.error;if(c.error)throw c.error;
 $("btFriendsDiscoverable").value=p.data?.discoverable===false?"no":"yes";
 $("btFriendsAllowRequests").value=p.data?.allow_friend_requests===false?"no":"yes";
 $("btFriendsVisibility").value=c.data?.profile_visibility||"public";
}
async function savePrivacy(){
 const p=await db.from("profiles").update({discoverable:$("btFriendsDiscoverable").value==="yes",allow_friend_requests:$("btFriendsAllowRequests").value==="yes"}).eq("user_id",me.id);if(p.error)throw p.error;
 const c=await db.from("main_profile_cards").upsert({user_id:me.id,profile_visibility:$("btFriendsVisibility").value},{onConflict:"user_id"});if(c.error)throw c.error;
 say("Privacy settings saved. 💜");await refresh();
}
async function send(p){try{const viewing=!$("btFriendsProfileView").hidden;const r=await db.from("main_friendships").insert({requester_id:me.id,addressee_id:p.user_id,status:"pending"});if(r.error)throw r.error;await refresh();if(viewing)await view(p);say("Friend request sent to "+p.display_name+". 💜");}catch(e){say(e.message||"Could not send request.",true);}}
async function accept(r){try{const viewing=!$("btFriendsProfileView").hidden,id=r.requester_id===me.id?r.addressee_id:r.requester_id;const q=await db.from("main_friendships").update({status:"accepted",updated_at:new Date().toISOString()}).eq("id",r.id).eq("addressee_id",me.id);if(q.error)throw q.error;await refresh();if(viewing){const p=people.find(x=>x.user_id===id);if(p)await view(p);}say("You're now friends! 💜");}catch(e){say(e.message||"Could not accept request.",true);}}
async function remove(r){if(!r)return;if(r.status==="accepted"&&!confirm("Remove this person from your friends?"))return;try{const viewing=!$("btFriendsProfileView").hidden,id=r.requester_id===me.id?r.addressee_id:r.requester_id;const q=await db.from("main_friendships").delete().eq("id",r.id);if(q.error)throw q.error;await refresh();if(viewing){const p=people.find(x=>x.user_id===id);if(p)await view(p);}say("Friend connection updated.");}catch(e){say(e.message||"Could not update friendship.",true);}}
function showProfile(on){$("btFriendsWorkspace").hidden=on;$("btFriendsProfileView").hidden=!on;}
async function view(p){
 showProfile(true);const root=$("btFriendsProfileBody");root.replaceChildren(el("p","bt-friends-loading","Opening main profile…"));
 try{
  const q=await db.from("main_profile_cards").select("*").eq("user_id",p.user_id).maybeSingle();if(q.error)throw q.error;const d=q.data;
  root.replaceChildren();const card=el("article","bt-public-profile-card");const styles=["twilight","rose","ocean","meadow","royal","cyber","celestial","academia","kawaii","holographic","tropical","zen"];card.dataset.profileStyle=styles.includes(d?.profile_style)?d.profile_style:"twilight";card.dataset.cardTheme=d?.equipped_items?.cardTheme||"";
  const top=el("div","bt-public-profile-top"),a=el("div","bt-public-profile-avatar");a.dataset.frame=d?.equipped_items?.frame||"";
  if(p.photo_url){const im=el("img");im.src=p.photo_url;im.alt="Profile photo";a.append(im);}else a.textContent=p.avatar||"💜";top.append(a);
  const id=el("div","bt-public-profile-identity");const memberName=el("h2","",p.display_name||"Tambay");memberName.style.setProperty("color","#281a35","important");memberName.style.setProperty("-webkit-text-fill-color","#281a35","important");memberName.style.setProperty("background","#fff4fb","important");memberName.style.setProperty("border","1px solid #ead8f1","important");memberName.style.setProperty("border-radius","10px","important");memberName.style.setProperty("padding","7px 12px","important");memberName.style.setProperty("text-shadow","none","important");id.append(el("small","","TAMBAYANVERSE MEMBER"),memberName);
  const chips=el("div","bt-public-profile-chips");const names={frame:"Frame",cardTheme:"Card theme",avatar:"Accessory",aura:"Aura",badge:"Badge",title:"Title"};
  Object.keys(names).forEach(k=>{const v=d?.equipped_items?.[k];if(v)chips.append(el("span","",names[k]+" · "+String(v).replace(/^(frame_|card_|avatar_|aura_|badge_|title_)/,"").replace(/_/g," ")));});if(chips.childNodes.length)id.append(chips);
  top.append(id);card.append(top);
  if(d){if(d.bio)card.append(el("p","bt-public-profile-bio",d.bio));if(d.mood)card.append(el("p","bt-public-profile-mood","✦ "+d.mood));if(d.quote)card.append(el("blockquote","bt-public-profile-quote","“"+d.quote+"”"));
   const items=Array.isArray(d.featured_showcase)?d.featured_showcase:[];if(items.length){const sec=el("section","bt-public-profile-showcase");sec.append(el("strong","","✦ FEATURED SHOWCASE"));const row=el("div","bt-public-profile-featured");items.slice(0,3).forEach(x=>row.append(el("span","",typeof x==="string"?x.replace(/^(item:|badge:|achievement:)/,"").replace(/_/g," "):(x.icon||"✦")+" "+(x.name||x.id||"Featured item"))));sec.append(row);card.append(sec);}
  }else card.append(el("p","bt-public-profile-restricted","This member's full profile is friends-only or private, or hasn't been published yet."));
  root.append(card);const r=rel(p.user_id),actions=el("div","bt-public-profile-actions");
  if(r?.status==="accepted"){actions.append(el("span","bt-friend-state","Friends ✓"),btn("Remove friend","bt-friend-muted-btn",()=>remove(r)));}
  else if(r?.status==="pending"&&r.requester_id===me.id){actions.append(el("span","bt-friend-state","Request sent"),btn("Cancel request","bt-friend-muted-btn",()=>remove(r)));}
  else if(r?.status==="pending"){actions.append(btn("Accept request","bt-friend-primary-btn",()=>accept(r)),btn("Decline","bt-friend-muted-btn",()=>remove(r)));}
  else if(p.allow_friend_requests!==false)actions.append(btn("＋ Add friend","bt-friend-primary-btn",()=>send(p)));
  else actions.append(el("span","bt-friend-state","Friend requests are closed"));
  actions.append(btn("💬 Message","bt-friend-primary-btn",async()=>{if(typeof window.btOpenDmWithUser!=="function"){say("Private messaging is still loading. Please try again in a moment.",true);return;}dlg.close();try{await window.btOpenDmWithUser(p.user_id);}catch(e){window.alert(e?.message||"Could not open this private conversation. Please try again.");}}));
  root.append(actions);
 }catch(e){root.replaceChildren(el("p","bt-friends-empty","Couldn't load this profile: "+(e.message||"Please try again.")));}
}
$("btFriendsOpen")?.addEventListener("click",async()=>{if(!dlg.open)dlg.showModal();showProfile(false);try{await refresh();}catch(e){say(e.message||"Couldn't load friends.",true);}});
document.querySelectorAll("[data-bt-friends-tab]").forEach(b=>b.addEventListener("click",()=>{active=b.dataset.btFriendsTab;document.querySelectorAll("[data-bt-friends-tab]").forEach(x=>{x.classList.toggle("is-active",x===b);x.setAttribute("aria-pressed",x===b?"true":"false");});$("btFriendsSearch").hidden=active!=="discover";render();}));
$("btFriendsSearch")?.addEventListener("input",e=>{term=String(e.target.value||"").trim().toLowerCase();render();});
$("btFriendsRefresh")?.addEventListener("click",()=>refresh().catch(e=>say(e.message,true)));
$("btFriendsSavePrivacy")?.addEventListener("click",()=>savePrivacy().catch(e=>say(e.message,true)));
$("btFriendsBack")?.addEventListener("click",()=>showProfile(false));
async function boot(){for(let i=0;i<80;i++){db=window.tambayanSupabaseClient||null;if(db?.auth)break;await new Promise(r=>setTimeout(r,250));}if(!db?.auth){say("Account service is still loading. Reopen this panel shortly.",true);return;}db.auth.onAuthStateChange((event,session)=>{if(dlg.open){if(session?.user&&!session.user.is_anonymous)window.setTimeout(()=>refresh().catch(e=>say(e.message,true)),0);else say("Please log in with your main account.",true);}});}
boot();
})();