(() => {
  "use strict";
  const OWNER = "glydelarat@gmail.com";
  const $ = id => document.getElementById(id);
  const board = $("feedbackWall");
  if (!board) return;
  let client = null, user = null, isOwner = false, notes = [], votes = new Set();
  let filter = "all", search = "", channel = null, busy = false;
  const labels = {suggestion:"💡 Suggestion",question:"❓ Question",bug:"🐞 Bug report",complaint:"📣 Complaint"};
  const statusLabels = {new:"New",reviewing:"Reviewing",planned:"Planned",in_progress:"In progress",resolved:"Resolved"};
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const say = message => { const el=$("fwFormMessage"); if(el) el.textContent=message; };
  function openForm(){ if(!user){say("Please sign in first to leave a note."); $("fwModal").classList.add("open"); return;} $("fwModal").classList.add("open"); $("fwTitle").focus(); }
  function closeForm(){ $("fwModal").classList.remove("open"); }
  function setupModal(){
    if($("fwModal")) return;
    const modal=document.createElement("div"); modal.id="fwModal"; modal.innerHTML=`
      <section class="fw-dialog" role="dialog" aria-modal="true" aria-labelledby="fwFormTitle">
        <div class="fw-dialog-head"><h3 id="fwFormTitle">Pin a note to the wall ✨</h3><button class="fw-close" id="fwClose" type="button" aria-label="Close">✕</button></div>
        <p class="fw-hint">Share an idea, ask a question, report a bug, or tell us what needs fixing.</p>
        <form id="fwForm">
          <label for="fwCategory">What is this about?</label>
          <select id="fwCategory" required><option value="suggestion">💡 Suggestion</option><option value="question">❓ Question</option><option value="bug">🐞 Bug report</option><option value="complaint">📣 Complaint</option></select>
          <label for="fwNoteColor">Sticky-note color</label>
          <select id="fwNoteColor" required>
            <option value="sunshine">☀️ Sunshine yellow</option><option value="lavender">💜 Lavender</option><option value="mint">🌿 Mint green</option><option value="sky">🩵 Sky blue</option><option value="peach">🍑 Peach</option><option value="rose">🌸 Rose pink</option>
          </select>
          <label for="fwNoteStyle">Sticky-note design</label>
          <select id="fwNoteStyle" required>
            <option value="classic">📌 Classic paper</option><option value="lined">📓 Lined paper</option><option value="grid">▦ Grid paper</option><option value="dotted">⠿ Dotted paper</option><option value="taped">🩹 Taped corners</option>
          </select>
          <label for="fwTitle">Note title</label><input id="fwTitle" maxlength="90" minlength="3" required placeholder="Give your note a short title">
          <label for="fwBody">Your message</label><textarea id="fwBody" maxlength="1200" minlength="5" required placeholder="Tell us what's on your mind..."></textarea>
          <label class="fw-private"><input id="fwPrivate" type="checkbox"><span><strong>Keep this private</strong><br><span class="fw-hint">Only you and the site owner can see this note. Use this for sensitive complaints.</span></span></label>
          <p class="fw-message" id="fwFormMessage" role="status" aria-live="polite"></p>
          <button class="fw-submit" id="fwSubmit" type="submit">📌 Pin my note</button>
        </form>
      </section>`;
    document.body.appendChild(modal);
    $("fwClose").addEventListener("click",closeForm);
    modal.addEventListener("click",e=>{if(e.target===modal)closeForm();});
    $("fwForm").addEventListener("submit",submit);
  }
  function render(){
    const grid=$("fwNotes"); if(!grid)return;
    const q=search.trim().toLowerCase();
    const visible=notes.filter(n=>(filter==="all" || (filter==="private"?n.is_private:n.category===filter)) &&
      (!q || (n.title+" "+n.message+" "+n.author_name).toLowerCase().includes(q)));
    if(!visible.length){grid.innerHTML='<div class="fw-empty">📌 No notes here yet. Be the first to pin one to the board!</div>';return;}
    grid.innerHTML=visible.map(n=>{
      const mine=n.user_id===user?.id, voted=votes.has(n.id), count=Number(n.vote_count||0);
      const admin=isOwner?`<div class="fw-admin"><select data-status="${n.id}" aria-label="Update status">${Object.entries(statusLabels).map(([v,l])=>`<option value="${v}" ${n.status===v?"selected":""}>${l}</option>`).join("")}</select><input data-reply="${n.id}" maxlength="1000" placeholder="Write an admin reply..." value="${esc(n.admin_reply||"")}"><button type="button" data-save-admin="${n.id}">Save update</button></div>`:"";
      return `<article class="fw-note" data-feedback-id="${esc(n.id)}" data-category="${esc(n.category)}" data-note-color="${esc(n.note_color||"sunshine")}" data-note-style="${esc(n.note_style||"classic")}"><div class="fw-note-top"><span class="fw-kind">${labels[n.category]||"📌 Feedback"}</span><span class="fw-status">${statusLabels[n.status]||"New"}</span></div><h3>${esc(n.title)}</h3><p class="fw-message">${esc(n.message)}</p>${n.admin_reply?`<p class="fw-message"><strong>💜 Owner update:</strong> ${esc(n.admin_reply)}</p>`:""}<div class="fw-note-foot"><span>✍️ ${esc(n.author_name||"Tambay")} · ${new Date(n.created_at).toLocaleDateString()}</span>${n.is_private?'<span>🔒 Private</span>':`<button class="fw-vote" type="button" data-vote="${n.id}" aria-pressed="${voted}">${voted?"💜 Supported":"🤍 Support"} · ${count}</button>`}</div>${admin}</article>`;
    }).join("");
    focusRequestedFeedback();
  }
  function focusRequestedFeedback(){
    const params=new URLSearchParams(location.search), id=params.get("openFeedback");
    if(!id)return;
    const focus=()=>{
      const target=board.querySelector('[data-feedback-id="'+CSS.escape(id)+'"]');
      if(!target)return false;
      target.scrollIntoView({behavior:"smooth",block:"center"});
      target.classList.add("bt-notification-focus");
      const url=new URL(location.href);url.searchParams.delete("openFeedback");
      history.replaceState(history.state,"",url.href);
      return true;
    };
    setTimeout(()=>{if(!focus())setTimeout(focus,700);},250);
  }
  async function load(){
    if(!client || !user)return;
    const {data,error}=await client.from("site_feedback").select("id,user_id,author_name,category,title,message,is_private,status,admin_reply,note_color,note_style,created_at").order("created_at",{ascending:false}).limit(100);
    if(error){$("fwNotes").innerHTML='<div class="fw-empty">We couldn’t load the wall right now. Please try again in a moment.</div>';console.error("Feedback load failed:",error);return;}
    notes=data||[];
    const publicIds=notes.filter(n=>!n.is_private).map(n=>n.id);
    votes=new Set();
    if(publicIds.length){
      const {data:voteRows,error:voteError}=await client.from("site_feedback_votes").select("feedback_id,user_id").in("feedback_id",publicIds);
      if(!voteError){
        const counts={};
        (voteRows||[]).forEach(v=>{counts[v.feedback_id]=(counts[v.feedback_id]||0)+1;if(v.user_id===user.id)votes.add(v.feedback_id);});
        notes=notes.map(n=>({...n,vote_count:counts[n.id]||0}));
      }
    }
    render();
  }
  async function submit(event){
    event.preventDefault(); if(busy)return;
    if(!user){say("Please sign in to submit feedback.");return;}
    const title=$("fwTitle").value.trim(), message=$("fwBody").value.trim();
    if(title.length<3||message.length<5){say("Please add a title and a little more detail.");return;}
    busy=true; $("fwSubmit").disabled=true; say("Pinning your note...");
    const profile=window.tambayanProgress?.getState?.()?.profile;
    const author=(profile?.name||user.user_metadata?.display_name||user.email?.split("@")[0]||"Tambay").slice(0,40);
    const {data:created,error}=await client.from("site_feedback").insert({
      user_id:user.id,author_name:author,category:$("fwCategory").value,title,message,is_private:$("fwPrivate").checked,note_color:$("fwNoteColor").value,note_style:$("fwNoteStyle").value
    }).select("id").single();
    busy=false; $("fwSubmit").disabled=false;
    if(error){say(error.message||"Could not submit your note. Please try again.");return;}
    if(created?.id) window.btPushActivityNotification?.("feedback_new","feedback",created.id);
    $("fwForm").reset(); closeForm(); await load();
  }
  async function vote(id){
    if(!user){alert("Please sign in to support a suggestion.");return;}
    const exists=votes.has(id);
    const result=exists
      ? await client.from("site_feedback_votes").delete().eq("feedback_id",id).eq("user_id",user.id)
      : await client.from("site_feedback_votes").insert({feedback_id:id,user_id:user.id});
    if(result.error){alert("We couldn’t update your support vote. Please try again.");return;}
    if(!exists) window.btPushActivityNotification?.("feedback_vote","feedback_vote",String(id)+":"+user.id);
    await load();
  }
  async function moderate(id){
    if(!isOwner)return;
    const status=$("feedbackWall").querySelector(`[data-status="${CSS.escape(id)}"]`)?.value;
    const reply=$("feedbackWall").querySelector(`[data-reply="${CSS.escape(id)}"]`)?.value.trim()||null;
    const {error}=await client.from("site_feedback").update({status,admin_reply:reply,updated_at:new Date().toISOString()}).eq("id",id);
    if(error){alert("Could not save the update: "+error.message);return;}
    window.btPushActivityNotification?.("feedback_update","feedback",id);
    await load();
  }
  board.addEventListener("click",e=>{
    if(e.target.closest("#fwAdd"))openForm();
    const f=e.target.closest("[data-filter]"); if(f){filter=f.dataset.filter;board.querySelectorAll("[data-filter]").forEach(b=>b.setAttribute("aria-pressed",String(b===f)));render();}
    const v=e.target.closest("[data-vote]"); if(v)vote(v.dataset.vote);
    const a=e.target.closest("[data-save-admin]"); if(a)moderate(a.dataset.saveAdmin);
  });
  $("fwSearch")?.addEventListener("input",e=>{search=e.target.value;render();});
  setupModal();
  async function attach(){
    if(!window.tambayanSupabaseClient){setTimeout(attach,400);return;}
    client=window.tambayanSupabaseClient;
    const {data}=await (window.tambayanSessionReady || client.auth.getSession()); user=data.session?.user||null;
    isOwner=(user?.email||"").toLowerCase()===OWNER;
    if(user) await load(); else $("fwNotes").innerHTML='<div class="fw-empty">💜 Sign in to view the community feedback wall and pin your own note.</div>';
    client.auth.onAuthStateChange(async(_event,session)=>{
      user=session?.user||null; isOwner=(user?.email||"").toLowerCase()===OWNER;
      if(user) await load(); else {notes=[];votes.clear();$("fwNotes").innerHTML='<div class="fw-empty">💜 Sign in to view the community feedback wall and pin your own note.</div>';}
    });
    channel=client.channel("site-feedback-wall-live").on("postgres_changes",{event:"*",schema:"public",table:"site_feedback"},()=>load()).on("postgres_changes",{event:"*",schema:"public",table:"site_feedback_votes"},()=>load()).subscribe();
  }
  attach();
  window.addEventListener("beforeunload",()=>{if(channel&&client)client.removeChannel(channel);});
})();