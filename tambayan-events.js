(() => {
"use strict";
const root=document.getElementById("publicCommunity"), highlights=root?.querySelector("#communityHighlights"), client=window.tambayanSupabaseClient;
if(!root||!highlights||!client||document.getElementById("btTambayanEvents"))return;
const style=document.createElement("style");
style.textContent=`
#publicCommunity .bt-event-teaser{display:flex;align-items:center;gap:9px;margin:0 0 14px;padding:9px 11px;border:1px solid #d8bdff30;border-radius:12px;background:linear-gradient(110deg,#302443,#242039);color:#f8f2ff}
#publicCommunity .bt-event-teaser-icon{display:grid;place-items:center;width:32px;height:32px;flex:0 0 32px;border-radius:9px;background:#c6a5ff20;font-size:17px}
#publicCommunity .bt-event-teaser-copy{display:grid;gap:2px;min-width:0;flex:1}
#publicCommunity .bt-event-teaser-copy strong{font-size:12px}
#publicCommunity .bt-event-teaser-copy small{color:#c9badb;font-size:10px;line-height:1.3}
#publicCommunity .bt-event-teaser button{margin:0;padding:7px 10px;border:1px solid #d3b4ff55;border-radius:9px;background:#c6a5ff20;color:#f6edff;font-size:10px;font-weight:850}
#publicCommunity #btTambayanEvents{margin:0 0 16px;padding:14px;border:1px solid #d8bdff30;border-radius:15px;background:linear-gradient(145deg,#211c31,#1b1a2b);color:#f8f2ff}
#publicCommunity #btTambayanEvents[hidden],#publicCommunity .bt-event-form[hidden]{display:none!important}
#publicCommunity .bt-events-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
#publicCommunity .bt-events-head h3{margin:0;color:#fff;font-size:16px}
#publicCommunity .bt-events-head p{margin:3px 0 0;color:#c9badb;font-size:10px}
#publicCommunity .bt-events-head button,#publicCommunity .bt-event-create-toggle{margin:0;padding:7px 9px;border:1px solid #ffffff24;border-radius:9px;background:#ffffff0c;color:#f7efff;font-size:10px;font-weight:800}
#publicCommunity .bt-event-create-toggle{background:#c6a5ff;color:#21142e;border:0}
#publicCommunity .bt-event-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#publicCommunity .bt-event-card{min-width:0;padding:10px;border:1px solid #ffffff19;border-radius:12px;background:#ffffff08}
#publicCommunity .bt-event-date{display:inline-block;margin-bottom:5px;padding:4px 7px;border-radius:7px;background:#c6a5ff1c;color:#e4d2ff;font-size:9px;font-weight:850}
#publicCommunity .bt-event-card h4{margin:0 0 5px;color:#fff;font-size:13px;overflow-wrap:anywhere}
#publicCommunity .bt-event-card p{margin:4px 0;color:#cbbfda;font-size:10px;line-height:1.4}
#publicCommunity .bt-event-meta{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0;color:#d5c5e7;font-size:9px}
#publicCommunity .bt-event-rsvp{display:flex;align-items:center;justify-content:space-between;gap:7px;margin-top:7px;padding-top:7px;border-top:1px solid #ffffff16}
#publicCommunity .bt-event-rsvp small{color:#cbbfda;font-size:9px}
#publicCommunity .bt-event-rsvp button{margin:0;padding:6px 8px;border:1px solid #d3b4ff66;border-radius:8px;background:#c6a5ff1c;color:#f6edff;font-size:9px;font-weight:850}
#publicCommunity .bt-event-rsvp button.is-going{background:#c6a5ff;color:#21142e}
#publicCommunity .bt-event-status{min-height:15px;margin:7px 0 0;color:#d9c4ff;font-size:10px}
#publicCommunity .bt-event-empty{padding:12px;border:1px dashed #ffffff25;border-radius:10px;color:#c9badb;text-align:center;font-size:11px;line-height:1.5}
#publicCommunity .bt-event-form{margin-top:10px;padding:11px;border:1px solid #c6a5ff33;border-radius:11px;background:#ffffff06}
#publicCommunity .bt-event-form label{display:block;margin:7px 0 3px;color:#d7c9e6;font-size:10px;font-weight:750}
#publicCommunity .bt-event-form input,#publicCommunity .bt-event-form textarea{width:100%;box-sizing:border-box;margin:0;padding:8px;border:1px solid #ffffff25;border-radius:8px;background:#100d1b;color:#fff;font:inherit;font-size:11px}
#publicCommunity .bt-event-form textarea{min-height:55px;resize:vertical}
#publicCommunity .bt-event-form-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#publicCommunity .bt-event-form-actions{display:flex;justify-content:flex-end;gap:6px;margin-top:8px}
#publicCommunity .bt-event-form-actions button{margin:0;padding:7px 10px;border-radius:8px;font-size:10px;font-weight:850}
#publicCommunity .bt-event-form-actions [type=submit]{background:#c6a5ff;color:#21142e}
#publicCommunity .bt-event-form-actions [type=button]{background:#ffffff12;color:#f7efff;border:1px solid #ffffff22}
@media(max-width:520px){#publicCommunity .bt-event-list{grid-template-columns:1fr}#publicCommunity .bt-events-head{align-items:flex-start}}
`;
document.head.appendChild(style);
const shell=document.createElement("div");
shell.innerHTML=`
<div class="bt-event-teaser"><span class="bt-event-teaser-icon">🗓️</span><span class="bt-event-teaser-copy"><strong>Tambayan Events</strong><small>Little plans and barkada moments, all in one place.</small></span><button type="button" id="btEventToggle" aria-expanded="false">View Events</button></div>
<section id="btTambayanEvents" hidden aria-label="Tambayan Events">
<div class="bt-events-head"><div><h3>🗓️ Tambayan Events</h3><p>Meetups, birthdays, and community happenings.</p></div><div><button type="button" id="btEventRefresh">↻</button> <button type="button" id="btEventClose">Close</button></div></div>
<div class="bt-event-list" id="btEventList"><p class="bt-event-empty">Open to see upcoming events.</p></div>
<p class="bt-event-status" id="btEventStatus" role="status" aria-live="polite"></p>
<button type="button" class="bt-event-create-toggle" id="btEventCreateToggle" hidden>＋ Create an event</button>
<form class="bt-event-form" id="btEventForm" hidden>
<h4>Plan a little tambayan moment</h4>
<label for="btEventTitle">Event name</label><input id="btEventTitle" maxlength="70" required placeholder="e.g. Friday night game tambay">
<div class="bt-event-form-grid"><div><label for="btEventDate">Date</label><input id="btEventDate" type="date" required></div><div><label for="btEventTime">Time</label><input id="btEventTime" type="time" required></div></div>
<label for="btEventPlace">Where?</label><input id="btEventPlace" maxlength="90" placeholder="Online, chatroom, or a place">
<label for="btEventDescription">A few details (optional)</label><textarea id="btEventDescription" maxlength="240" placeholder="What should everyone know?"></textarea>
<div class="bt-event-form-actions"><button type="button" id="btEventCancel">Cancel</button><button type="submit">Post Event ✨</button></div>
</form></section>`;
highlights.insertAdjacentElement("afterend",shell);
const $=id=>document.getElementById(id), PREFIX="__BT_EVENT_RSVP__:";
let user=null,member=null,events=[],rsvps=[],busy=false;
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function decode(raw){const s=String(raw||"");if(!s.startsWith("BTMETA1:"))return{meta:{},body:s};const i=s.indexOf("\\n");if(i<0)return{meta:{},body:s};try{return{meta:JSON.parse(s.slice(8,i)),body:s.slice(i+1)};}catch(_){return{meta:{},body:s};}}
function start(e){const d=new Date(String(e.date||"")+"T"+String(e.time||"23:59"));return Number.isNaN(d.getTime())?0:d.getTime();}
function dateLabel(e){const t=start(e);return t?new Date(t).toLocaleString([],{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}):"Date to be confirmed";}
function say(m,err){const el=$("btEventStatus");if(el){el.textContent=m||"";el.style.color=err?"#ff9eae":"";}}
function identity(u,m){user=u||null;member=m||null;$("btEventCreateToggle").hidden=!user||!member;}
async function loadIdentity(){const a=await client.auth.getUser();if(a.error)throw a.error;if(!a.data?.user)return identity(null,null);const q=await client.from("community_members").select("user_id,display_name,avatar").eq("user_id",a.data.user.id).maybeSingle();if(q.error)throw q.error;identity(a.data.user,q.data);}
function parseRsvp(row){if(!String(row.content||"").startsWith(PREFIX))return null;try{return JSON.parse(row.content.slice(PREFIX.length));}catch(_){return null;}}
async function loadEvents(){
$("btEventList").innerHTML='<p class="bt-event-empty">Loading events…</p>';
try{
const q=await client.from("community_posts").select("id,user_id,author_name,author_avatar,content,created_at").order("created_at",{ascending:false}).limit(100);if(q.error)throw q.error;
events=(q.data||[]).map(post=>({post,decoded:decode(post.content)})).filter(x=>x.decoded.meta?.kind==="event"&&x.decoded.meta?.event&&start(x.decoded.meta.event)>=Date.now()).sort((a,b)=>start(a.decoded.meta.event)-start(b.decoded.meta.event));
const ids=events.map(x=>x.post.id);if(ids.length){const c=await client.from("community_comments").select("id,post_id,user_id,content").in("post_id",ids);if(c.error)throw c.error;rsvps=c.data||[];}else rsvps=[];
render();
}catch(e){console.error("[BT EVENTS]",e);$("btEventList").innerHTML='<p class="bt-event-empty">Events could not load. Please refresh.</p>';say(e.message||"Could not load events.",true);}
}
function render(){
if(!events.length){$("btEventList").innerHTML='<p class="bt-event-empty">No upcoming events yet. Start a little plan for the barkada! 💜</p>';return;}
$("btEventList").innerHTML=events.map(x=>{const e=x.decoded.meta.event,rows=rsvps.filter(r=>r.post_id===x.post.id&&parseRsvp(r)),mine=rows.find(r=>user&&r.user_id===user.id),details=e.description?'<p>'+esc(e.description)+'</p>':"",place=e.location?'<span>📍 '+esc(e.location)+'</span>':"";return '<article class="bt-event-card"><span class="bt-event-date">'+esc(dateLabel(e))+'</span><h4>'+esc(e.title)+'</h4>'+details+'<div class="bt-event-meta">'+place+'<span>by '+esc(x.post.author_name||"Tambayan member")+'</span></div><div class="bt-event-rsvp"><small>🙌 '+rows.length+' going</small><button type="button" data-event-rsvp="'+x.post.id+'" class="'+(mine?"is-going":"")+'" '+(!user||!member||busy?"disabled":"")+'>'+(mine?"You’re going ✓":user&&member?"I’m in!":"Join to RSVP")+'</button></div></article>';}).join("");
}
async function refresh(){await loadIdentity();await loadEvents();}
$("btEventToggle").addEventListener("click",async()=>{const p=$("btTambayanEvents");p.hidden=!p.hidden;$("btEventToggle").setAttribute("aria-expanded",String(!p.hidden));$("btEventToggle").textContent=p.hidden?"View Events":"Hide Events";if(!p.hidden)await refresh();});
$("btEventClose").addEventListener("click",()=>{$("btTambayanEvents").hidden=true;$("btEventToggle").setAttribute("aria-expanded","false");$("btEventToggle").textContent="View Events";});
$("btEventRefresh").addEventListener("click",refresh);
$("btEventCreateToggle").addEventListener("click",()=>{$("btEventForm").hidden=!$("btEventForm").hidden;if(!$("btEventForm").hidden)$("btEventTitle").focus();});
$("btEventCancel").addEventListener("click",()=>{$("btEventForm").reset();$("btEventForm").hidden=true;});
$("btEventList").addEventListener("click",async ev=>{
const b=ev.target.closest("[data-event-rsvp]");if(!b)return;
if(!user||!member){say("Join the Public Tambayan first to RSVP.",true);root.querySelector('[data-community-view="profile"]')?.click();return;}
if(busy)return;busy=true;b.disabled=true;const id=Number(b.dataset.eventRsvp),existing=rsvps.find(r=>r.post_id===id&&r.user_id===user.id&&parseRsvp(r));
try{if(existing){const d=await client.from("community_comments").delete().eq("id",existing.id).eq("user_id",user.id);if(d.error)throw d.error;say("RSVP removed.");}else{const d=await client.from("community_comments").insert({post_id:id,user_id:user.id,author_name:member.display_name||"Tambayan member",author_avatar:member.avatar||"💜",content:PREFIX+JSON.stringify({status:"going"})});if(d.error)throw d.error;say("You’re on the list! See you there. 💜");}await loadEvents();}catch(e){say(e.message||"Could not update your RSVP.",true);}finally{busy=false;render();}
});
$("btEventForm").addEventListener("submit",async ev=>{
ev.preventDefault();if(!user||!member){say("Join the community before creating an event.",true);return;}if(busy)return;
const title=$("btEventTitle").value.trim(),date=$("btEventDate").value,time=$("btEventTime").value,location=$("btEventPlace").value.trim(),description=$("btEventDescription").value.trim(),data={title,date,time,location,description};
if(!title||!date||!time){say("Add an event name, date, and time.",true);return;}if(start(data)<=Date.now()){say("Choose a future date and time.",true);return;}
busy=true;const submit=$("btEventForm").querySelector('[type="submit"]');submit.disabled=true;
try{const meta={kind:"event",anonymous:false,event:data},content="BTMETA1:"+JSON.stringify(meta)+"\\n"+(description||"A new barkada gathering is on the calendar!");const q=await client.from("community_posts").insert({user_id:user.id,author_name:member.display_name||"Tambayan member",author_avatar:member.avatar||"💜",content});if(q.error)throw q.error;$("btEventForm").reset();$("btEventForm").hidden=true;say("Your event is posted! ✨");await loadEvents();root.querySelector("#communityRefresh")?.click();}catch(e){say(e.message||"Could not create that event.",true);}finally{busy=false;submit.disabled=false;}
});
client.auth.onAuthStateChange((_e,session)=>{if(!session?.user){identity(null,null);render();}else loadIdentity().catch(e=>console.warn("[BT EVENTS] identity",e));});
loadIdentity().catch(e=>console.warn("[BT EVENTS] identity",e));render();
})();