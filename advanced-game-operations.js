/* Advanced Operations Pack — substantial, replayable activities for four worlds.
   Separate local progress; never overwrites existing game or account progress. */
(() => {
  "use strict";
  const $ = (s, r=document) => r.querySelector(s);
  const STORE = "bt_advanced_operations_v1";
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE) || "{}") || {}; } catch (_) {}
  const persist = () => {
    if (!window.tambayanProgress?.accountProgressReady) {
      try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch (_) {}
    }
    window.tambayanProgress?.setGameSave?.("advanced-operations", saved);
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const make = (host, key, title, intro, body) => {
    if (!host || $("#"+key)) return null;
    const section = document.createElement("section");
    section.className = "advanced-op-card";
    section.id = key;
    section.innerHTML = '<div class="advanced-op-top"><span>ADVANCED OPERATIONS</span><span class="advanced-op-tag">HARD · EXPERT</span></div><h3>'+title+'</h3><p class="advanced-op-intro">'+intro+'</p><div class="advanced-op-body">'+body+'</div>';
    host.append(section);
    return section;
  };

  // MYSTERY LIBRARY — evidence matrix with contradictions and a deduction form.
  const mysteryHost = $("#mystery-restricted") || $("#mystery");
  const mystery = make(mysteryHost, "advancedEvidenceCase", "Case 014: The Blackout Ledger",
    "A museum vault lost power for exactly six minutes. One artifact disappeared. Build the only timeline that fits every verified clue.",
    '<div class="op-brief"><b>INCIDENT LOG</b><p>Power failed 21:14–21:20. The vault door sensor recorded one opening at 21:17. The display case alarm was disabled at 21:16 and restored at 21:19.</p><p><b>Suspect statements</b><br>• Inez: “I was in the lobby from 21:10 until 21:25.” Lobby camera confirms her arrival at 21:12, but loses image during the blackout.<br>• Vale: “I never entered the vault.” His access card was used at 21:17; he says he lent it to no one.<br>• Ren: “I was repairing the east corridor light.” Maintenance log confirms the repair ended at 21:13, and a tool cart appears on the vault corridor camera at 21:18.</p><p><b>Physical evidence</b><br>• A fresh crescent-shaped scratch is on the inside latch.<br>• The missing artifact weighs 4.2 kg; the display-case foam has a clean impression matching it.<br>• A trail of fine white plaster dust runs from the east corridor to the vault threshold.</p></div><div class="op-controls"><label for="opSuspect">Who is most strongly implicated?</label><select id="opSuspect"><option value="">Choose a suspect</option><option>Inez</option><option>Vale</option><option>Ren</option></select><label for="opReason">Which evidence is the strongest link?</label><select id="opReason"><option value="">Choose evidence</option><option value="card">The access-card log alone</option><option value="dust">The plaster trail and corridor cart timing</option><option value="lobby">The lobby camera gap</option><option value="scratch">The latch scratch alone</option></select><button type="button" class="advanced-op-button" id="opSubmit">Submit deduction</button><p class="advanced-op-feedback" id="opFeedback" aria-live="polite">You have one submission. Reconcile the timeline before accusing anyone.</p></div>');
  if (mystery) {
    $("#opSubmit", mystery).addEventListener("click", () => {
      const suspect=$("#opSuspect",mystery).value, reason=$("#opReason",mystery).value, out=$("#opFeedback",mystery);
      if (!suspect || !reason) { out.textContent="Complete both parts of your deduction first."; return; }
      if (suspect==="Ren" && reason==="dust") {
        saved.case014=true; persist();
        out.textContent="CASE SOLVED · Ren's repair route, the cart's appearance during the vault opening, and matching plaster dust form the strongest connected chain. The card log implicates Vale's credential, but does not prove Vale physically entered. You separated access from presence.";
      } else out.textContent="The theory has a gap. Separate a credential's use from the person holding it, then connect the physical trace to a verified route. Reconsider the timeline.";
    });
    if(saved.case014) $("#opFeedback",mystery).textContent="CASE SOLVED · Your correct deduction is saved.";
    window.addEventListener("bt:advanced-save-restored",()=>{if(saved.case014)$("#opFeedback",mystery).textContent="CASE SOLVED · Your correct deduction is saved.";});
  }

  // SECRET HUNT — actual sequential clue trail, not a one-tap find.
  const hunt = make(mysteryHost, "advancedFieldHunt", "Restricted Hunt: The Five-Lock Cache",
    "Solve each location clue to earn a code fragment. The fragments combine into the final cache code.",
    '<div class="op-brief"><b>FIELD NOTE</b><p>Four fragments are hidden in a chain. Each answer is a place or object, not a guess at a number. Use the exact clue logic.</p></div><div class="op-hunt-clue" id="opHuntClue"></div><label for="opHuntAnswer">Your answer</label><input id="opHuntAnswer" autocomplete="off" placeholder="Type your deduction"><button type="button" class="advanced-op-button" id="opHuntSubmit">Check clue</button><p class="advanced-op-feedback" id="opHuntFeedback" aria-live="polite">Clue 1 of 4 · Hints cost no progress.</p><button type="button" class="advanced-op-button secondary" id="opHuntHint">Reveal a hint</button><div class="op-fragments" id="opFragments">Fragments recovered: none</div>');
  if (hunt) {
    const clues=[
      {q:"I have many teeth but never bite. I travel through hair, not across a road. Where is the first fragment?",a:"comb",h:"Think of a grooming tool." ,f:"7"},
      {q:"I hold a reflection but keep no memory. I am often fixed to a wall. Name me.",a:"mirror",h:"You look into me to check your appearance.",f:"2"},
      {q:"I have a spine but no bones; my pages can preserve a whole world. Name me.",a:"book",h:"Find me in a library or on a shelf.",f:"9"},
      {q:"I can lock a door without being the door. I turn, but I do not walk. Name me.",a:"key",h:"Small metal object used with a lock.",f:"4"}
    ];
    let step=Number(saved.huntStep||0), fragments=Array.isArray(saved.huntFragments)?saved.huntFragments:[];
    const clue=$("#opHuntClue",hunt), feedback=$("#opHuntFeedback",hunt), input=$("#opHuntAnswer",hunt), fragment=$("#opFragments",hunt);
    const draw=()=>{if(step>=clues.length){clue.textContent="CACHE UNLOCKED · Final code: "+fragments.join("");feedback.textContent="All four locks solved. Your cache code is saved.";input.disabled=true;return;}clue.textContent="CLUE "+(step+1)+" / 4\n"+clues[step].q;feedback.textContent="Fragment "+(step+1)+" awaits.";fragment.textContent="Fragments recovered: "+(fragments.length?fragments.join(" · "):"none");};
    $("#opHuntSubmit",hunt).addEventListener("click",()=>{if(step>=clues.length)return;if(input.value.trim().toLowerCase().replace(/[^a-z]/g,"")===clues[step].a){fragments.push(clues[step].f);step++;saved.huntStep=step;saved.huntFragments=fragments;persist();input.value="";draw();}else feedback.textContent="Not accepted. Check the clue's exact meaning; the answer is a concrete object.";});
    $("#opHuntHint",hunt).addEventListener("click",()=>{if(step<clues.length)feedback.textContent="HINT: "+clues[step].h;});
    draw();
    window.addEventListener("bt:advanced-save-restored",()=>{
      step=Math.max(0,Math.min(clues.length,Number(saved.huntStep)||0));
      fragments=Array.isArray(saved.huntFragments)?saved.huntFragments.slice(0,clues.length):[];
      input.disabled=step>=clues.length;
      draw();
    });
  }

  // COSMIC FRONTIER — resource-constrained navigation puzzle.
  const cosmic=make($("#cosmicFrontier")?.querySelector(".cosmic-shell")||$("#cosmicFrontier"),"advancedStarChart","Deep-Space Navigation: The Silent Beacon",
    "Plot a safe route through a damaged sector. Each jump consumes fuel; the anomaly field changes which route is viable.",
    '<div class="op-brief"><b>SHIP STATUS</b><p>Fuel: 9 units · Hull: stable · Cargo: beacon core (fragile)</p><p>Route rules: A→B costs 2 fuel; A→C costs 4; B→D costs 3; C→D costs 2; B→E costs 4; D→F costs 2; E→F costs 1. The beacon is at F. Avoid E if carrying fragile cargo: its radiation field damages the core.</p></div><label for="opRoute">Choose your route</label><select id="opRoute"><option value="">Select a plotted route</option><option value="A-B-D-F">A → B → D → F</option><option value="A-C-D-F">A → C → D → F</option><option value="A-B-E-F">A → B → E → F</option></select><button type="button" class="advanced-op-button" id="opRouteSubmit">Commit navigation</button><p class="advanced-op-feedback" id="opRouteFeedback" aria-live="polite">Find a route within 9 fuel that avoids the radiation field.</p>');
  if(cosmic){$("#opRouteSubmit",cosmic).addEventListener("click",()=>{const v=$("#opRoute",cosmic).value,out=$("#opRouteFeedback",cosmic);if(v==="A-B-D-F"){saved.beacon=true;persist();out.textContent="NAVIGATION SUCCESS · 2 + 3 + 2 = 7 fuel. The route reaches F with 2 fuel remaining and keeps the fragile core intact."; }else if(v==="A-C-D-F")out.textContent="Route rejected: 4 + 2 + 2 = 8 fuel, but the C corridor is marked unstable in the sector scan. Recheck the route restrictions.";else if(v==="A-B-E-F")out.textContent="Route rejected: the radiation field at E will destroy the fragile beacon core, even though the fuel total is within range.";else out.textContent="Choose a route before committing.";});if(saved.beacon)$("#opRouteFeedback",cosmic).textContent="BEACON RECOVERED · Successful navigation is saved.";
    window.addEventListener("bt:advanced-save-restored",()=>{if(saved.beacon)$("#opRouteFeedback",cosmic).textContent="BEACON RECOVERED · Successful navigation is saved.";});
  }

  // EXPERIMENT LAB — controlled variables and repeatable measurements.
  const lab=make($(".lab-workshop"),"advancedLabBench","Pressure Chamber: Find the Stable Mix",
    "Run controlled trials. Change one variable at a time, record the pressure response, then identify the stable operating window.",
    '<div class="op-brief"><b>SIMULATION MODEL</b><p>Pressure score = (temperature × 2) + (reactant units × 3) − (coolant units × 4). Stable range: 18–24 inclusive. Do not exceed temperature 10 or reactant 8.</p></div><div class="op-controls"><label>Temperature <input id="opTemp" type="range" min="4" max="10" value="7"><output id="opTempOut">7</output></label><label>Reactant units <input id="opReact" type="range" min="1" max="8" value="4"><output id="opReactOut">4</output></label><label>Coolant units <input id="opCool" type="range" min="1" max="6" value="2"><output id="opCoolOut">2</output></label><button type="button" class="advanced-op-button" id="opRunTrial">Run trial & record</button><div class="op-reading" id="opReading" aria-live="polite">No trial recorded.</div><div class="op-trial-log" id="opTrialLog">Trial log: empty</div><p class="advanced-op-feedback" id="opLabFeedback">Goal: record three different trials and identify a stable mix without exceeding safety limits.</p></div>');
  if(lab){const fields=["opTemp","opReact","opCool"];fields.forEach(id=>$("#"+id,lab).addEventListener("input",e=>$("#"+id+"Out",lab).textContent=e.target.value));let trials=Array.isArray(saved.labTrials)?saved.labTrials:[];const draw=()=>$("#opTrialLog",lab).textContent="Trial log: "+(trials.length?trials.map((t,i)=>"#"+(i+1)+" "+t.values.join("/")+" → "+t.score+(t.stable?" STABLE":"")).join(" · "):"empty");draw();$("#opRunTrial",lab).addEventListener("click",()=>{const t=Number($("#opTemp",lab).value),r=Number($("#opReact",lab).value),c=Number($("#opCool",lab).value),score=t*2+r*3-c*4,stable=score>=18&&score<=24;trials.push({values:[t,r,c],score,stable});trials=trials.slice(-8);saved.labTrials=trials;if(stable)saved.labStable=true;persist();$("#opReading",lab).textContent="Measured pressure: "+score+" units · "+(stable?"WITHIN STABLE RANGE":"OUTSIDE STABLE RANGE");$("#opLabFeedback",lab).textContent=stable?"Stable trial recorded. Now vary one control and compare the result.":"Unstable reading. Change one variable at a time so you can tell what caused the shift.";draw();});if(saved.labStable)$("#opLabFeedback",lab).textContent="A stable operating mix has been recorded. Keep experimenting to compare your trials.";
    window.addEventListener("bt:advanced-save-restored",()=>{trials=Array.isArray(saved.labTrials)?saved.labTrials:[];draw();if(saved.labStable)$("#opLabFeedback",lab).textContent="A stable operating mix has been recorded. Keep experimenting to compare your trials.";});
  }

  // DOPAMINE DISTRICT — rapid-glimpse working-memory challenge.
  const dop=make($("#dopamineDistrict")?.querySelector('[data-dop-panel="arcade"]'),"advancedWorkingMemory","Working Memory: Flash Recall",
    "A sequence flashes for only a moment. Memorize it before it vanishes, then reproduce it under pressure. Later rounds are faster, longer, and may reverse the order.",
    '<div class="op-memory-display" id="opMemoryDisplay" aria-live="polite">Press Start when you are ready.</div><div class="op-memory-controls"><button type="button" class="advanced-op-button" id="opMemoryStart">Start challenge</button><div class="op-memory-keys" id="opMemoryKeys"><button type="button" data-mem="A">A</button><button type="button" data-mem="B">B</button><button type="button" data-mem="C">C</button><button type="button" data-mem="D">D</button></div><button type="button" class="advanced-op-button" id="opMemorySubmit">Lock in answer</button></div><p class="advanced-op-feedback" id="opMemoryFeedback" aria-live="polite">Six rounds · One mistake ends the run. Can you keep your focus?</p>');
  if(dop){
    let seq=[],answer=[],round=0,accept=false,runToken=0;
    const display=$("#opMemoryDisplay",dop),feedback=$("#opMemoryFeedback",dop),keys=$("#opMemoryKeys",dop),startBtn=$("#opMemoryStart",dop),submit=$("#opMemorySubmit",dop);
    const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    const flashRound=async(token)=>{
      accept=false;answer=[];keys.hidden=true;submit.disabled=true;
      display.textContent="GET READY";
      await sleep(450);
      if(token!==runToken)return;
      for(let i=0;i<seq.length;i++){
        display.textContent=""+seq[i];
        display.dataset.flash="on";
        await sleep(Math.max(260,620-round*48));
        if(token!==runToken)return;
        display.textContent="·";
        display.dataset.flash="off";
        await sleep(Math.max(130,260-round*18));
        if(token!==runToken)return;
      }
      display.textContent="SEQUENCE LOCKED";
      await sleep(420);
      if(token!==runToken)return;
      display.textContent="YOUR TURN";
      keys.hidden=false;submit.disabled=false;accept=true;
      feedback.textContent="Round "+round+" · "+seq.length+" symbols · "+(round%2===0?"Enter in reverse order.":"Enter in the order shown.");
    };
    startBtn.addEventListener("click",()=>{
      runToken++;const token=runToken;round=1;
      seq=Array.from({length:3},()=>"ABCD"[Math.floor(Math.random()*4)]);
      feedback.textContent="Eyes on the screen. The flashes are quick.";
      flashRound(token);
    });
    keys.addEventListener("click",e=>{
      const b=e.target.closest("[data-mem]");
      if(!b||!accept||answer.length>=seq.length)return;
      answer.push(b.dataset.mem);
      display.textContent=answer.map(()=> "●").join("  ")+"   "+answer.length+"/"+seq.length;
      if(answer.length===seq.length)feedback.textContent="All symbols entered. Lock in your answer.";
    });
    submit.addEventListener("click",()=>{
      if(!accept||!seq.length)return;
      if(answer.length!==seq.length){feedback.textContent="Not yet — enter all "+seq.length+" symbols before locking in.";return;}
      accept=false;submit.disabled=true;keys.hidden=true;
      const expected=round%2===0?seq.slice().reverse():seq.slice();
      if(answer.join("")===expected.join("")){
        if(round>=6){
          saved.memoryMaster=true;saved.memoryBest=Math.max(Number(saved.memoryBest)||0,round);persist();
          feedback.textContent="PERFECT RUN · Six rounds cleared. Your memory record is saved on this device.";
          display.textContent="CHALLENGE CLEARED";seq=[];return;
        }
        round++;
        seq.push("ABCD"[Math.floor(Math.random()*4)]);
        feedback.textContent="Correct. Next flash is faster — stay sharp.";
        flashRound(runToken);
      }else{
        feedback.textContent="MISSED · The sequence broke at Round "+round+". Take a breath and try a fresh run.";
        display.textContent="RUN OVER";seq=[];answer=[];
      }
    });
    keys.hidden=true;submit.disabled=true;
    if(saved.memoryMaster)feedback.textContent="PERSONAL BEST · Six rounds cleared. Replay to beat your own focus record.";
    window.addEventListener("bt:advanced-save-restored",()=>{if(saved.memoryMaster)feedback.textContent="PERSONAL BEST · Six rounds cleared. Replay to beat your own focus record.";});
  }

  function restoreAdvancedAccountSave() {
    const cloudSave=window.tambayanProgress?.getGameSave?.("advanced-operations");
    if(cloudSave&&typeof cloudSave==="object"){
      saved=cloudSave;
    }else{
      const legacy=JSON.parse(JSON.stringify(saved));
      if(Object.keys(legacy).length&&window.confirm(
        "Import this device's existing Advanced Operations records into your signed-in account? Your original device save will be kept."
      )) saved=legacy;
      else saved={};
    }
    persist();
    window.dispatchEvent(new Event("bt:advanced-save-restored"));
  }
  window.addEventListener("tambayan:account-progress-ready",restoreAdvancedAccountSave);
  if(window.tambayanProgress?.accountProgressReady)restoreAdvancedAccountSave();
})();