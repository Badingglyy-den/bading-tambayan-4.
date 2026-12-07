(() => {
  "use strict";
  const PANEL_ID="btCreativeClubhouse";
  const TILE_ID="btCreativeClubhouseTile";
  const STYLE_ID="bt-creative-clubhouse-styles";
  let mounted=false;
  const storyLines=[];
  let currentPrompt="";
  let currentSpotlight="";

  const prompts=[
    "A tiny dragon applies for a job at a convenience store.",
    "Two strangers discover they have been dreaming the same dream.",
    "The moon sends a very awkward voice note to the ocean.",
    "A forgotten umbrella knows everyone's secrets.",
    "A sleepy ghost is trying to become a morning person.",
    "The last star in the sky refuses to go to bed."
  ];
  const memeScenes=[
    ["WHEN THE GROUP CHAT SAYS “QUICK QUESTION”","AND THE SUN IS ALREADY COMING UP"],
    ["ME: I’LL JUST REST FOR FIVE MINUTES","ALSO ME: WAKING UP IN A DIFFERENT ERA"],
    ["WHEN YOU FINALLY UNDERSTAND THE INSTRUCTIONS","BUT THE DEADLINE WAS YESTERDAY"],
    ["I SAID I WAS GOING TO BE PRODUCTIVE","THE SNACK DRAWER HAD OTHER PLANS"],
    ["WHEN SOMEONE SAYS “LET’S TAKE A PHOTO”","AND YOU FORGOT HOW TO STAND"]
  ];
  const spotlightPrompts=[
    "A small skill I secretly enjoy is…",
    "Something I made that I’m proud of…",
    "A topic I could talk about for hours…",
    "A little thing I can teach someone…",
    "A recent moment when I surprised myself…"
  ];
  const $=(selector,root)=>root.querySelector(selector);
  const esc=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  async function copy(value,button){
    const old=button.textContent;
    try{
      if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(value);
      else{
        const field=document.createElement("textarea");field.value=value;field.style.position="fixed";field.style.opacity="0";
        document.body.appendChild(field);field.select();const ok=document.execCommand("copy");field.remove();if(!ok)throw new Error("copy");
      }
      button.textContent="Copied ✓";
    }catch(_){button.textContent="Copy unavailable";}
    window.setTimeout(()=>button.textContent=old,1500);
  }
  function styles(){
    if(document.getElementById(STYLE_ID))return;
    const s=document.createElement("style");s.id=STYLE_ID;
    s.textContent=`
      #view-community #${PANEL_ID}[hidden]{display:none!important}
      #view-community #${PANEL_ID}{color:var(--text,#fff);font-family:inherit}
      #view-community #${PANEL_ID} .cc-shell{max-width:1120px;margin:0 auto;padding:clamp(12px,2.5vw,24px);border:1px solid var(--line,rgba(255,255,255,.14));border-radius:23px;background:linear-gradient(145deg,var(--panel,#211735),var(--panel2,#2a1d3d))}
      #view-community #${PANEL_ID} .cc-hero{padding:clamp(18px,4vw,30px);border:1px solid var(--line,rgba(255,255,255,.15));border-radius:19px;background:radial-gradient(circle at 90% 5%,color-mix(in srgb,var(--accent,#bd91ef) 23%,transparent),transparent 42%),var(--panel,#211735)}
      #view-community #${PANEL_ID} .cc-kicker{color:var(--accent,#c6a5ff);font-size:10px;font-weight:950;letter-spacing:.17em}
      #view-community #${PANEL_ID} h2{margin:8px 0;color:var(--text,#fff);font-size:clamp(27px,5vw,40px);line-height:1.08}
      #view-community #${PANEL_ID} p{color:var(--muted,#b9aecb);font-size:13px;line-height:1.65}
      #view-community #${PANEL_ID} .cc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:13px;margin-top:14px}
      #view-community #${PANEL_ID} .cc-card{min-width:0;padding:17px;border:1px solid var(--line,rgba(255,255,255,.14));border-radius:17px;background:var(--panel,#211735)}
      #view-community #${PANEL_ID} .cc-card h3{margin:0 0 6px;color:var(--text,#fff);font-size:16px}
      #view-community #${PANEL_ID} .cc-card>p{margin:0 0 12px}
      #view-community #${PANEL_ID} .cc-result{min-height:76px;margin:10px 0;padding:13px;border:1px dashed var(--line,rgba(255,255,255,.2));border-radius:13px;background:var(--panel2,#2a1d3d);color:var(--text,#fff);font-size:13px;line-height:1.6;overflow-wrap:anywhere}
      #view-community #${PANEL_ID} .cc-result strong{display:block;margin-bottom:5px;color:var(--accent,#c6a5ff);font-size:10px;letter-spacing:.1em}
      #view-community #${PANEL_ID} .cc-input{box-sizing:border-box;width:100%;min-height:43px;margin:5px 0 9px;padding:10px 12px;border:1px solid var(--line,rgba(255,255,255,.2));border-radius:11px;background:var(--bg,#171126);color:var(--text,#fff);font:inherit;font-size:14px}
      #view-community #${PANEL_ID} .cc-input::placeholder{color:var(--muted,#b9aecb);opacity:1}
      #view-community #${PANEL_ID} textarea.cc-input{min-height:84px;resize:vertical}
      #view-community #${PANEL_ID} .cc-actions{display:flex;flex-wrap:wrap;gap:8px}
      #view-community #${PANEL_ID} .cc-btn{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:9px 13px;border:1px solid var(--accent,#bd91ef);border-radius:11px;background:var(--accent2,#d9baff);color:var(--bt-on-accent,#21172e);font:inherit;font-size:12px;font-weight:850;cursor:pointer}
      #view-community #${PANEL_ID} .cc-btn.alt{background:var(--panel2,#2a1d3d);color:var(--text,#fff)}
      #view-community #${PANEL_ID} .cc-btn:disabled{opacity:.45;cursor:not-allowed}
      #view-community #${PANEL_ID} .cc-story-lines{display:grid;gap:7px;margin:10px 0}
      #view-community #${PANEL_ID} .cc-story-line{padding:9px 11px;border-radius:10px;background:var(--panel2,#2a1d3d);color:var(--text,#fff);font-size:12px;line-height:1.55}
      #view-community #${PANEL_ID} .cc-meme{display:grid;place-items:center;gap:10px;min-height:155px;margin:10px 0;padding:15px;border:1px solid var(--line);border-radius:14px;background:linear-gradient(145deg,#35244c,#1b1428);color:#fff;text-align:center}
      #view-community #${PANEL_ID} .cc-meme strong{font-size:clamp(13px,3vw,18px);line-height:1.4;letter-spacing:.04em}
      #view-community #${PANEL_ID} .cc-meme span{font-size:clamp(12px,2.5vw,15px);font-weight:900;line-height:1.4;color:#ffe3a9}
      #view-community #${PANEL_ID} .cc-foot{margin:12px 0 0;font-size:10px}
      @media(max-width:650px){#view-community #${PANEL_ID} .cc-grid{grid-template-columns:1fr}#view-community #${PANEL_ID} .cc-shell{padding:10px;border-radius:17px}#view-community #${PANEL_ID} .cc-card{padding:14px}}
      @media(prefers-reduced-motion:reduce){#view-community #${PANEL_ID} *{animation:none!important;transition:none!important}}
    `;
    document.head.appendChild(s);
  }
  function build(layout){
    const panel=document.createElement("section");
    panel.id=PANEL_ID;panel.className="lounge-section";panel.dataset.loungePanel="creative-clubhouse";panel.hidden=true;
    panel.innerHTML=`
      <div class="cc-shell">
        <header class="cc-hero">
          <span class="cc-kicker">MAKE SOMETHING OUT OF NOTHING</span>
          <h2>🎨 The Creative Clubhouse</h2>
          <p>A cozy studio for ideas, silly creations, and little moments worth sharing. No scores, no pressure, and no need to be an artist.</p>
        </header>
        <div class="cc-grid">
          <article class="cc-card">
            <h3>📖 The Story Relay</h3>
            <p>Start a story with a surprise prompt. Take turns adding one line and see where the plot goes.</p>
            <div class="cc-result" id="ccPrompt"><strong>YOUR STORY STARTER</strong>Tap for a fresh opening scene.</div>
            <div class="cc-actions"><button class="cc-btn" type="button" data-action="prompt">Give us a prompt</button><button class="cc-btn alt" type="button" data-action="story-reset">New story</button></div>
            <div class="cc-story-lines" id="ccStoryLines" aria-live="polite"></div>
            <label class="cc-kicker" for="ccStoryLine">ADD THE NEXT LINE</label>
            <textarea class="cc-input" id="ccStoryLine" maxlength="180" placeholder="And then, completely unexpectedly..."></textarea>
            <div class="cc-actions"><button class="cc-btn" type="button" data-action="story-add">Add to the story</button><button class="cc-btn alt" type="button" data-action="story-copy">Copy story</button></div>
          </article>
          <article class="cc-card">
            <h3>😂 Meme Caption Studio</h3>
            <p>Pick a familiar situation and give it your own caption. Create something the group chat would understand.</p>
            <div class="cc-meme" id="ccMeme"><strong>YOUR TOP CAPTION</strong><span>YOUR BOTTOM CAPTION</span></div>
            <label class="cc-kicker" for="ccMemeTop">TOP CAPTION</label>
            <input class="cc-input" id="ccMemeTop" maxlength="65" placeholder="When you said just one more episode...">
            <label class="cc-kicker" for="ccMemeBottom">BOTTOM CAPTION</label>
            <input class="cc-input" id="ccMemeBottom" maxlength="65" placeholder="And suddenly it's 3 AM">
            <div class="cc-actions"><button class="cc-btn" type="button" data-action="meme-random">Surprise me</button><button class="cc-btn alt" type="button" data-action="meme-preview">Preview caption</button><button class="cc-btn alt" type="button" data-action="meme-copy">Copy caption</button></div>
          </article>
          <article class="cc-card">
            <h3>🌟 Little Talent Spotlight</h3>
            <p>Shine a light on a skill, a hobby, or something you are quietly proud of.</p>
            <div class="cc-result" id="ccSpotlightPrompt"><strong>SPOTLIGHT QUESTION</strong>Tap below to draw a prompt.</div>
            <label class="cc-kicker" for="ccSpotlightName">YOUR NAME OR NICKNAME</label>
            <input class="cc-input" id="ccSpotlightName" maxlength="24" placeholder="What should we call you?">
            <label class="cc-kicker" for="ccSpotlightAnswer">YOUR LITTLE SPOTLIGHT</label>
            <textarea class="cc-input" id="ccSpotlightAnswer" maxlength="220" placeholder="Tell us a little about it..."></textarea>
            <div class="cc-actions"><button class="cc-btn" type="button" data-action="spotlight-prompt">Draw a prompt</button><button class="cc-btn alt" type="button" data-action="spotlight-make">Make my spotlight card</button><button class="cc-btn alt" type="button" data-action="spotlight-copy" disabled>Copy card</button></div>
            <div class="cc-result" id="ccSpotlightCard" aria-live="polite">Your spotlight card will appear here.</div>
          </article>
          <article class="cc-card">
            <h3>💌 Tiny Kindness Postcard</h3>
            <p>Write a small note for a friend. Keep it here or copy it to share privately.</p>
            <label class="cc-kicker" for="ccPostcardTo">TO</label>
            <input class="cc-input" id="ccPostcardTo" maxlength="30" placeholder="A friend’s name">
            <label class="cc-kicker" for="ccPostcardMessage">YOUR NOTE</label>
            <textarea class="cc-input" id="ccPostcardMessage" maxlength="220" placeholder="Just a little reminder that..."></textarea>
            <div class="cc-result" id="ccPostcardPreview">Your postcard preview will appear here.</div>
            <div class="cc-actions"><button class="cc-btn" type="button" data-action="postcard-preview">Preview postcard</button><button class="cc-btn alt" type="button" data-action="postcard-copy">Copy postcard</button></div>
          </article>
        </div>
        <p class="cc-foot">Creations stay in this browser session unless you copy them. Nothing is posted publicly or saved to account progress automatically.</p>
      </div>`;
    layout.appendChild(panel);return panel;
  }
  function mount(){
    if(mounted)return true;
    const view=document.getElementById("view-community");
    const layout=view?.querySelector(".hangout-layout");
    const grid=view?.querySelector(".lounge-hub-grid");
    const hub=view?.querySelector(".lounge-hub");
    if(!view||!layout||!grid||!hub)return false;
    if(document.getElementById(TILE_ID)||document.getElementById(PANEL_ID)){mounted=true;return true;}
    styles();
    let tile=grid.querySelector('[data-lounge-open="spaces"]');
    if(!tile){tile=document.createElement("button");grid.appendChild(tile);}
    tile.removeAttribute("data-lounge-open");tile.id=TILE_ID;tile.type="button";tile.className="lounge-hub-tile";tile.setAttribute("aria-controls",PANEL_ID);
    tile.innerHTML='<span class="lounge-hub-icon" aria-hidden="true">🎨</span><span class="lounge-hub-copy"><strong>The Creative Clubhouse</strong><small>Stories, memes, talent spotlights, and little notes</small></span><span class="lounge-hub-arrow" aria-hidden="true">↗</span>';
    const panel=build(layout);
    tile.addEventListener("click",event=>{
      event.preventDefault();event.stopPropagation();
      const welcome=layout.querySelector(".lounge-welcome");if(welcome)welcome.hidden=true;
      hub.hidden=true;view.querySelectorAll("[data-lounge-panel]").forEach(node=>node.hidden=true);
      panel.hidden=false;
      const back=view.querySelector(".lounge-back-button");if(back)back.hidden=false;
      view.dataset.loungeOpen="creative-clubhouse";
      history.pushState({view:"community",lounge:"creative-clubhouse"},"","#community/creative-clubhouse");
      window.scrollTo({top:0,behavior:"instant"});
    });
    view.querySelector(".lounge-back-button")?.addEventListener("click",()=>{panel.hidden=true;window.__btShowLoungeHub?.(true);});

    panel.addEventListener("click",event=>{
      const button=event.target.closest("[data-action]");if(!button)return;
      const action=button.dataset.action;
      if(action==="prompt"){
        currentPrompt=prompts[Math.floor(Math.random()*prompts.length)];
        $("#ccPrompt",panel).innerHTML="<strong>YOUR STORY STARTER</strong>"+esc(currentPrompt);
      }
      if(action==="story-reset"){storyLines.length=0;$("#ccStoryLines",panel).replaceChildren();$("#ccStoryLine",panel).value="";}
      if(action==="story-add"){
        const input=$("#ccStoryLine",panel),line=input.value.trim();if(!line)return;
        storyLines.push(line);const node=document.createElement("div");node.className="cc-story-line";node.textContent=(storyLines.length)+". "+line;$("#ccStoryLines",panel).appendChild(node);input.value="";
      }
      if(action==="story-copy")copy([currentPrompt,...storyLines].filter(Boolean).join("\n"),button);
      if(action==="meme-random"){
        const scene=memeScenes[Math.floor(Math.random()*memeScenes.length)];
        $("#ccMemeTop",panel).value=scene[0];$("#ccMemeBottom",panel).value=scene[1];
        $("#ccMeme",panel).innerHTML="<strong>"+esc(scene[0])+"</strong><span>"+esc(scene[1])+"</span>";
      }
      if(action==="meme-preview"){
        const top=$("#ccMemeTop",panel).value.trim()||"YOUR TOP CAPTION";
        const bottom=$("#ccMemeBottom",panel).value.trim()||"YOUR BOTTOM CAPTION";
        $("#ccMeme",panel).innerHTML="<strong>"+esc(top)+"</strong><span>"+esc(bottom)+"</span>";
      }
      if(action==="meme-copy"){
        const top=$("#ccMemeTop",panel).value.trim(),bottom=$("#ccMemeBottom",panel).value.trim();
        if(top||bottom)copy([top,bottom].filter(Boolean).join("\n"),button);
      }
      if(action==="spotlight-prompt"){
        currentSpotlight=spotlightPrompts[Math.floor(Math.random()*spotlightPrompts.length)];
        $("#ccSpotlightPrompt",panel).innerHTML="<strong>SPOTLIGHT QUESTION</strong>"+esc(currentSpotlight);
      }
      if(action==="spotlight-make"){
        const name=$("#ccSpotlightName",panel).value.trim(),answer=$("#ccSpotlightAnswer",panel).value.trim();
        if(!name||!answer){$("#ccSpotlightCard",panel).textContent="Add your name and a little description first.";return;}
        const card="🌟 LITTLE TALENT SPOTLIGHT\n"+name+"\n"+(currentSpotlight||"A little thing worth celebrating")+
          "\n"+answer+"\nMade at The Creative Clubhouse";
        panel.dataset.spotlightCard=card;
        $("#ccSpotlightCard",panel).innerHTML="<strong>YOUR SPOTLIGHT CARD</strong>"+esc(name)+"<br>"+esc(answer);
        $('[data-action="spotlight-copy"]',panel).disabled=false;
      }
      if(action==="spotlight-copy")copy(panel.dataset.spotlightCard||"",button);
      if(action==="postcard-preview"){
        const to=$("#ccPostcardTo",panel).value.trim(),message=$("#ccPostcardMessage",panel).value.trim();
        $("#ccPostcardPreview",panel).innerHTML=to&&message?"<strong>A LITTLE NOTE FOR "+esc(to.toUpperCase())+"</strong>"+esc(message):"Add a name and a note to preview your postcard.";
      }
      if(action==="postcard-copy"){
        const to=$("#ccPostcardTo",panel).value.trim(),message=$("#ccPostcardMessage",panel).value.trim();
        if(to&&message)copy("💌 A little note for "+to+":\n"+message,button);
      }
    });
    mounted=true;return true;
  }
  function start(){
    if(mount())return;
    const observer=new MutationObserver(()=>{if(mount())observer.disconnect();});
    observer.observe(document.documentElement,{childList:true,subtree:true});
    window.setTimeout(()=>observer.disconnect(),30000);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();