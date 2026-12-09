(() => {
  "use strict";
  const ROOT = document.getElementById("nullWorld");
  if (!ROOT || ROOT.dataset.ready === "1") return;
  ROOT.dataset.ready = "1";

  const SAVE_KEY = "bt_null_world_v1";
  const fresh = () => ({
    version: 1, room: "threshold", items: [], inspected: [], opened: [], discoveries: [],
    clues: [], difficultyMode: "medium", hintUses: 0, hintCounts: {}, cleanRunEligible: true, rewardClaimed: false, flags: { mallUnlocked: false, securityUnlocked: false, watcherSeen: false, watcherAlerted: false, selectedFeed: "", selectedFrequency: 0, surveillanceSolved: false, audioSolved: false, serviceUnlocked: false, panelSolved: false, panelAttempts: 0, caseSolved: false, clockSolved: false, mirrorUnlocked: false, ending: "", archiveUnlocked: false, finalEnding: "", chamberUnlocked: false, chamberSolved: false },
    player: { x: 2, y: 3 }, started: false
  });
  const readSave = () => {
    try {
      const data = JSON.parse(localStorage.getItem(SAVE_KEY) || "null");
      return data && data.version === 1 ? { ...fresh(), ...data, flags: { ...fresh().flags, ...(data.flags || {}) } } : fresh();
    } catch (_) { return fresh(); }
  };
  let state = readSave();
  // Backfill the Service Corridor unlock for saves made before the progression fix.
  if (state.flags.audioSolved) state.flags.serviceUnlocked = true;

  function restoreAccountSave() {
    const cloudSave = window.tambayanProgress?.getGameSave?.("the-null");
    if (cloudSave && cloudSave.version === 1) {
      state = { ...fresh(), ...cloudSave, flags: { ...fresh().flags, ...(cloudSave.flags || {}) } };
      save();
      renderRoom();
      renderStatus();
      return;
    }

    // Ask before associating an older shared-device save with this account.
    const legacy = readSave();
    const hasLegacyProgress = legacy.started || legacy.items.length || legacy.inspected.length ||
      legacy.opened.length || legacy.discoveries.length || legacy.flags.caseSolved ||
      legacy.flags.ending || legacy.flags.finalEnding;
    if (hasLegacyProgress && window.confirm(
      "Import this device's existing The Null investigation into your signed-in account? Your original device save will be kept."
    )) {
      state = legacy;
    } else if (hasLegacyProgress) {
      state = fresh();
    }
    save();
    renderRoom();
    renderStatus();
  }

  let activeObject = null;
  let moveTimer = null;
  const $ = id => ROOT.querySelector("#" + id);

  // Register account restoration only after the DOM helper exists.
  // If account progress was already ready, restoring earlier called
  // renderStatus() while the const $ binding was still in its TDZ.
  window.addEventListener("tambayan:account-progress-ready", restoreAccountSave);
  if (window.tambayanProgress?.accountProgressReady) restoreAccountSave();
  function closeInspect() {
    const dialog = $("nullInspectDialog");
    if (dialog) dialog.hidden = true;
    activeObject = null;
  }
  const rooms = {
    threshold: {
      title: "THE THRESHOLD", subtitle: "A place between places",
      description: "The elevator has no floor indicator. Dust covers the directory, except for one freshly disturbed line.",
      exits: [{ label: "THE EMPTY MALL", room: "mall", x: 4, y: 2, condition: () => true }],
      objects: [
        { id:"directory", name:"Damaged directory", type:"DOCUMENT", x:1,y:1, icon:"▤", detail:"A directory lists five locations. Four names have been scratched away. The remaining entry reads: MALL — LEVEL 0.", clue:"The mall is the first surviving location." },
        { id:"monitor", name:"Dead security monitor", type:"DEVICE", x:4,y:1, icon:"▣", detail:"The monitor is black. A faint reflection shows a tall figure standing behind you. When you turn around, the corridor is empty.", clue:"A reflection recorded something the room itself did not contain." },
        { id:"elevator", name:"Elevator panel", type:"MECHANISM", x:2,y:2, icon:"▦", detail:"The floor buttons have been removed. One narrow slot is labelled RETURN. It is sealed shut.", clue:"The elevator is not operational yet." }
      ]
    },
    mall: {
      title:"THE EMPTY MALL", subtitle:"Investigation 01 · The missing record",
      description:"A shopping mall sealed in darkness. Emergency lights still pulse, though the building has no power. Something has moved the furniture since the last time you were here.",
      exits:[{label:"RETURN TO THE THRESHOLD",room:"threshold",x:0,y:3}],
      objects:[
        {id:"security-photo",name:"Security photograph",type:"EVIDENCE",x:1,y:1,icon:"▧",detail:"A grainy photograph shows the mall corridor at 03:17. Every storefront is dark. At the far end, a person-shaped absence interrupts the light.",clue:"The first recorded anomaly appears at 03:17."},
        {id:"incident-log",name:"Incident log",type:"DOCUMENT",x:3,y:1,icon:"▤",detail:"Night shift entry: 'No visitors after closing.' A second line has been written in different ink: 'Do not count the person in the reflection.'",clue:"The night shift knew about the reflection."},
        {id:"keycard",name:"Cracked keycard",type:"ITEM",x:4,y:3,icon:"▰",detail:"A security keycard with the label OFFICE B. Its magnetic strip is damaged but still readable.",item:"Security keycard"},
        {id:"wall-clock",name:"Stopped wall clock",type:"MECHANISM",x:2,y:2,icon:"◷",detail:"The clock is stopped at 03:17. Its minute hand is loose. The time matches the security photograph. The mechanism can still be adjusted.",puzzle:"clock",clue:"03:17 is a recurring time, not a coincidence."},
        {id:"security-door",name:"Security office door",type:"LOCKED",x:5,y:2,icon:"▣",detail:"A card reader flashes amber. It needs a security keycard.",requires:"Security keycard",opens:"securityUnlocked"}
      ]
    },
    security: {
      title:"SECURITY OFFICE", subtitle:"The first room remembers you",
      description:"The security office smells of wet paper and overheated wiring. The monitor wall is active now. One screen displays this room from an angle that should not exist.",
      exits:[{label:"BACK TO THE MALL",room:"mall",x:5,y:2},{label:"SERVICE CORRIDOR",room:"service",x:6,y:4}],
      objects:[
        {id:"tape-17",name:"Audio log #17",type:"RECORDING",x:1,y:1,icon:"▣",detail:"A voice whispers: 'If the photograph changes, leave the building. If the figure is facing the camera, it has already seen you.' Then three knocks. Then silence.",clue:"The Watcher is linked to photographs and surveillance."},
        {id:"visitor-register",name:"Visitor register",type:"DOCUMENT",x:3,y:1,icon:"▤",detail:"The register lists zero visitors on the night of the incident. A torn carbon copy underneath shows one additional entry: YOUR NAME — ARRIVAL TIME: NOT RECORDED.",clue:"The player appears in a record that predates their arrival."},
        {id:"camera-feed",name:"Camera feed 04",type:"ANOMALY",x:4,y:3,icon:"▥",detail:"The feed shows the Threshold. The elevator doors open. A silhouette stands inside, facing the wall. The feed timestamp is tomorrow.",clue:"The Threshold and mall surveillance are connected across time."}
      ]
    }
,
    service: {
      title:"THE SERVICE CORRIDOR", subtitle:"STAFF ONLY · EXIT ROUTE UNKNOWN",
      description:"A narrow maintenance passage runs behind the mall walls. The emergency lights point toward an exit, but every arrow has been turned to face you.",
      exits:[{label:"RETURN TO SECURITY",room:"security",x:0,y:3},{label:"EMERGENCY EXIT",room:"mirror",x:6,y:2}],
      objects:[
        {id:"service-panel",name:"Emergency access panel",type:"LOCK MECHANISM",x:3,y:2,icon:"▦",detail:"A four-digit access panel controls the emergency exit. Its casing is warm. Four worn marks sit beneath the keypad, and the display flickers: TIME IS THE WAY OUT.",puzzle:"service-code",clue:"The corridor's exit is locked behind a four-digit time code."},
        {id:"evacuation-map",name:"Evacuation map",type:"DOCUMENT",x:1,y:1,icon:"▤",detail:"The map shows a route from the mall to an exit that is not present on the building directory. Someone has circled the service corridor in red.",clue:"The building has an undocumented exit route."},
        {id:"scratched-wall",name:"Scratches in the wall",type:"ANOMALY",x:5,y:1,icon:"✕",detail:"Hundreds of shallow marks cover the paint. Most are grouped in sets of four. One message has been carved over and over: IT DOES NOT LEAVE.",clue:"Something has tried to escape this corridor many times."}
      ]
    },
    mirror: {
      title:"THE OUTSIDE", subtitle:"CASE 03 · A street with no sky",
      description:"Cold air moves through the doorway. Beyond it is a deserted street, wet with rain. The buildings have no windows, and the streetlights all point inward. Behind you, the service door has vanished.",
      exits:[{label:"BACK TO THE SERVICE CORRIDOR",room:"service",x:0,y:4},{label:"THE RECORDS ARCHIVE",room:"archive",x:6,y:4,condition:()=>state.flags.archiveUnlocked}],
      objects:[
        {id:"street-sign",name:"Street sign",type:"EVIDENCE",x:1,y:1,icon:"▤",detail:"The sign names this street after the mall. The lettering is identical to the directory inside, including the same scratched-out locations.",clue:"The outside is built from the same directory as the interior."},
        {id:"rain-puddle",name:"Rain puddle",type:"ANOMALY",x:3,y:3,icon:"◌",detail:"The puddle reflects the mall ceiling instead of the sky. A tall figure stands behind your reflection, but the street itself is empty.",clue:"The Watcher appears in reflections even where no physical space connects."},
        {id:"exit-door",name:"The final doorway",type:"DECISION",x:5,y:1,icon:"▣",detail:"A door stands alone in the street. Two handprints stain the surface: one on the inside, one on the outside. A message appears beneath them: CHOOSE WHICH SIDE REMEMBERS YOU.",puzzle:"mirror-choice",clue:"The exit offers two choices, but neither promises escape."}
      ]
    },
    archive: {
      title:"THE RECORDS ARCHIVE", subtitle:"CASE 04 · Every name has been here before",
      description:"Rows of filing cabinets disappear into darkness. Each drawer is labelled with a date that has not happened yet. One cabinet is already open. Inside is a file bearing your name.",
      exits:[{label:"RETURN TO THE FALSE EXIT",room:"mirror",x:0,y:4}],
      objects:[
        {id:"name-ledger",name:"The name ledger",type:"DOCUMENT",x:1,y:1,icon:"▤",detail:"Every page lists the same sequence of arrivals. Your name appears at the bottom of every page, followed by a different departure date. The oldest entry is dated tomorrow.",clue:"The archive records repeated versions of your arrival."},
        {id:"empty-drawer",name:"The empty drawer",type:"ANOMALY",x:4,y:1,icon:"▣",detail:"A drawer is labelled with your name, but it contains only a warm indentation, as if a file was removed moments ago. On the back: THE WATCHER WAS THE FIRST PERSON WHO LEFT.",clue:"The Watcher may be a previous visitor who failed to escape."},
        {id:"archive-terminal",name:"Archive terminal",type:"FINAL DECISION",x:3,y:3,icon:"⌘",detail:"A terminal asks what should happen to your record. The screen offers two commands: PRESERVE the name, or ERASE it. The cursor blinks in time with the stopped clock.",puzzle:"archive-choice",clue:"Your final decision will determine what remains of you in The Null."}
      ]
    },
    chamber: {
      title:"THE FINAL CHAMBER", subtitle:"CASE 05 · THE ROOM THAT REMEMBERS",
      description:"The archive opens into a chamber too large to belong inside the building. Four suspended doorframes surround a dark central mechanism. The walls carry faint impressions of every room you crossed. There is no visible ceiling. Something is waiting at the centre.",
      exits:[{label:"RETURN TO THE RECORDS ARCHIVE",room:"archive",x:0,y:4}],
      objects:[
        {id:"chamber-clock",name:"The suspended clock",type:"MEMORY ANCHOR",x:1,y:1,icon:"◷",detail:"A clock hangs without wires or support. Its hands move backward until you look directly at them. It stops at 03:17. The mechanism is identical to the one in the mall, but this one is still warm.",clue:"FINAL CHAMBER: The 03:17 event is the anchor holding the rooms together."},
        {id:"chamber-reflection",name:"The black glass",type:"MEMORY ANCHOR",x:5,y:1,icon:"◈",detail:"A pane of black glass reflects the street from The Outside. Your reflection stands perfectly still. Behind it, the Watcher waits at the exact distance it kept throughout the investigation.",clue:"FINAL CHAMBER: The reflection is a doorway, not an image."},
        {id:"chamber-ledger",name:"The open ledger",type:"MEMORY ANCHOR",x:1,y:4,icon:"▤",detail:"The ledger contains every version of your arrival. The final page is blank except for a line written in fresh ink: THE LAST ROOM MUST BE CHOSEN, NOT FOUND.",clue:"FINAL CHAMBER: The archive can record an ending, but it cannot choose one for you."},
        {id:"null-core",name:"The central mechanism",type:"FINAL CONFRONTATION",x:5,y:4,icon:"✧",detail:"A structure of elevator doors, filing drawers, and broken mirror glass turns slowly in the dark. At its centre is a narrow space shaped exactly like a person. The Watcher is no longer outside it. It is standing where your shadow should be.",puzzle:"chamber-final",clue:"FINAL CHAMBER: The last mechanism responds to the choices you made before reaching it."}
      ]
    }
  };

  const escapeHTML = value => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function save() {
    // Keep the legacy device save untouched once an account is active; account
    // saves are stored in the account-scoped progress record instead.
    if (!window.tambayanProgress?.accountProgressReady) {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {}
    }
    window.tambayanProgress?.setGameSave?.("the-null", state);
    renderStatus();
  }
  function notify(message) { const el=$("nullToast"); if(!el)return; el.textContent=message; el.classList.add("show"); clearTimeout(notify.timer); notify.timer=setTimeout(()=>el.classList.remove("show"),2400); }
  function effectiveDifficulty() { return state.difficultyMode === "nightmare" ? "nightmare" : state.flags.caseSolved ? "hard" : "medium"; }
  function hintLimit() { return ({ medium: 3, hard: 2, nightmare: 1 })[effectiveDifficulty()]; }
  const hintText = {
    threshold: ["The directory points to the only surviving location: Level 0.", "Inspect the dark monitor. Its reflection may reveal more than the corridor."],
    mall: ["The photograph, stopped clock, and incident log all refer to the same night.", "The keycard opens Office B. Set the clock to the time repeated in the evidence."],
    security: ["Camera 04 is the feed that shows the Threshold.", "The tape asks you to cross-reference 03:17. Try the matching frequency."],
    service: ["The panel says time is the way out. Look for a four-digit time already established.", "The clock and camera both point to 03:17."],
    mirror: ["The final doorway asks you to choose between resisting the figure and following it.", "There is no correct choice; each route changes the archive and ending."],
    archive: ["Your first decision is already recorded. Now decide whether the archive keeps your name.", "Preserving and erasing lead to different versions of the final record."],
    chamber: ["Three memory anchors must be inspected: the clock, the black glass, and the ledger.", "Once all three anchors are recorded, return to the central mechanism."]
  };
  function showHint() {
    const limit = hintLimit();
    if (state.hintUses >= limit) { notify("No hints remain at this difficulty."); return; }
    const context = activeObject ? activeObject.id : state.room;
    const count = state.hintCounts[context] || 0;
    const options = hintText[state.room] || ["Explore the room and inspect anything that looks out of place."];
    const message = options[Math.min(count, options.length - 1)];
    state.hintCounts[context] = count + 1;
    state.hintUses += 1;
    state.cleanRunEligible = false;
    save();
    const output = $("nullHintText");
    if (output) { output.textContent = "HINT " + state.hintUses + "/" + limit + " · " + message; output.hidden = false; }
    notify("Hint used. The no-hint bonus is now forfeited.");
  }
  function renderStatus() {
    $("nullItemCount").textContent = state.items.length;
    $("nullClueCount").textContent = state.clues.length;
    $("nullRoomStatus").textContent = state.flags.finalEnding ? "FINAL RECORD SEALED" : state.flags.ending ? "ENDING PATH CHOSEN" : state.room === "threshold" ? "SIGNAL UNSTABLE" : "INVESTIGATION ACTIVE";
    $("nullInventoryList").innerHTML = state.items.length ? state.items.map(x=>'<span class="null-inventory-chip">'+escapeHTML(x)+'</span>').join("") : '<span class="null-empty">No collected items</span>';
    $("nullClueList").innerHTML = state.clues.length ? state.clues.map(x=>'<li>'+escapeHTML(x)+'</li>').join("") : '<li>No evidence recorded yet.</li>';
    if ($("nullEvidenceBoard")) $("nullEvidenceBoard").innerHTML = renderEvidenceBoard();
    $("nullContinue").hidden = !state.started;
    $("nullNewGame").textContent = state.started ? "RESET INVESTIGATION" : "BEGIN INVESTIGATION";
    const diffLabel = $("nullDifficultyValue"); if (diffLabel) diffLabel.textContent = effectiveDifficulty().toUpperCase();
    const diffStatus = $("nullDifficultyStatus"); if (diffStatus) diffStatus.textContent = effectiveDifficulty().toUpperCase();
    const hintCount = $("nullHintCount"); if (hintCount) hintCount.textContent = Math.max(0, hintLimit() - state.hintUses) + " / " + hintLimit();
    const medium = $("nullDifficultyMedium"), nightmare = $("nullDifficultyNightmare");
    if (medium) medium.classList.toggle("active", state.difficultyMode !== "nightmare");
    if (nightmare) nightmare.classList.toggle("active", state.difficultyMode === "nightmare");
  }
  function renderEvidenceBoard() {
    const ids = ["security-photo","wall-clock","incident-log"];
    const names = {"security-photo":"SECURITY PHOTOGRAPH · 03:17","wall-clock":"STOPPED WALL CLOCK · 03:17","incident-log":"NIGHT SHIFT LOG · NO VISITORS"};
    const ready = ids.every(id => state.inspected.includes(id));
    let out = "<p class=\"null-board-prompt\">CASE 01 · Select the three records connected to the 03:17 event.</p>";
    ids.forEach(id => { out += "<label class=\"null-evidence-choice\"><input type=\"checkbox\" data-evidence=\"" + id + "\" " + (state.opened.includes(id) ? "checked" : "") + ((!ready || state.flags.caseSolved) ? "disabled" : "") + "> " + names[id] + "</label>"; });
    out += "<button type=\"button\" class=\"null-btn\" data-check-case " + ((!ready || state.flags.caseSolved) ? "disabled" : "") + ">VERIFY EVIDENCE CONNECTION</button>";
    out += state.flags.caseSolved ? "<p class=\"null-solved\">CASE 01 VERIFIED · 03:17 WAS DELIBERATE</p>" : "<p class=\"null-board-hint\">" + (ready ? "Select all three records, then verify." : "Inspect all three records to unlock the board.") + "</p>";
    return out;
  }
  function objectMarkup(obj) {
    const found = state.inspected.includes(obj.id) || state.items.includes(obj.item);
    const locked = obj.requires && !state.items.includes(obj.requires);
    return '<button type="button" class="null-object '+(found?'is-inspected':'')+(locked?' is-locked':'')+'" data-object="'+obj.id+'" style="--obj-x:'+obj.x+';--obj-y:'+obj.y+'" aria-label="Inspect '+escapeHTML(obj.name)+'"><span>'+obj.icon+'</span><small>'+escapeHTML(obj.name)+'</small>'+(found?'<i>✓</i>':'')+'</button>';
  }
  function watcherStage() {
    if (state.flags.finalEnding) return 7;
    if (state.flags.ending) return 6;
    if (state.flags.panelSolved) return 5;
    if (state.flags.caseSolved) return 4;
    if (state.inspected.includes("camera-feed")) return 3;
    if (state.flags.securityUnlocked) return 2;
    if (state.flags.watcherSeen || state.inspected.includes("monitor")) return 1;
    return 0;
  }
  function watcherMarkup() {
    const stage = watcherStage();
    if (!stage) return "";
    const positions = {
      threshold: stage >= 3 ? "null-watcher-near" : "",
      mall: stage >= 2 ? "null-watcher-mall" : "",
      security: stage >= 3 ? "null-watcher-close" : "",
      service: stage >= 5 ? "null-watcher-corridor" : "",
      mirror: "null-watcher-mirror", archive: "null-watcher-archive",
      chamber: "null-watcher-chamber"
    };
    const messages = {
      threshold: ["", "YOU MISSED THE ELEVATOR", "IT CAME BACK WITH YOU", "THE DOORS OPENED TWICE", "YOU ARE IN THE WRONG FLOOR", "THE EXIT IS NOT FOR YOU", "YOU BROKE THE WRONG MIRROR", "THE FILE IS STILL OPEN"],
      mall: ["", "STAY WITH THE LIGHTS", "MOTION DETECTED BEHIND YOU", "CAMERA 04 IS EMPTY", "IT KNOWS YOU SOLVED IT", "THE EXIT IS NOT FOR YOU", "YOU LET IT IN", "THE FILE IS STILL OPEN"],
      security: ["", "SIGNAL FOUND", "MOTION DETECTED", "SUBJECT OUT OF FRAME", "IT KNOWS YOU SOLVED IT", "THE EXIT IS NOT FOR YOU", "YOU LET IT IN", "THE FILE IS STILL OPEN"],
      service: ["", "DO NOT TURN AROUND", "THE PIPE IS LISTENING", "IT IS IN THE WALL", "IT KNOWS YOU SOLVED IT", "THE EXIT IS NOT FOR YOU", "YOU LET IT IN", "THE FILE IS STILL OPEN"],
      mirror: ["", "YOUR REFLECTION IS LATE", "THE STREET IS NOT EMPTY", "IT CROSSED THE GLASS", "IT KNOWS YOU SOLVED IT", "THE EXIT IS NOT FOR YOU", "YOU BROKE THE WRONG MIRROR", "THE FILE IS STILL OPEN"],
      archive: ["", "A FILE WAS OPENED", "YOUR NAME IS INDEXED", "THE RECORD IS WATCHING", "IT KNOWS YOU SOLVED IT", "THE EXIT IS NOT FOR YOU", "YOU LET IT IN", "THE FILE IS STILL OPEN"],
      chamber: ["", "THE ROOM IS COUNTING", "ONE SHADOW TOO MANY", "IT IS WAITING AT THE DOOR", "IT KNOWS YOU SOLVED IT", "THE EXIT IS NOT FOR YOU", "YOU LET IT IN", "THE FILE IS STILL OPEN"]
    };
    const message = (messages[state.room] || messages.threshold)[stage] || "UNIDENTIFIED SHAPE";
    return '<div class="null-watcher null-watcher-stage-' + stage + ' null-watcher-room-' + state.room + ' ' + positions[state.room] + '" data-watcher-stage="' + stage + '" aria-label="The Watcher is present"><span></span><i></i><b>' + message + '</b></div>';
  }
  function environmentMarkup() {
    const dressing = {
      threshold: '<i class="env-door"></i><i class="env-warning"></i><i class="env-floor"></i>',
      mall: '<i class="env-store env-store-a"></i><i class="env-store env-store-b"></i><i class="env-escalator"></i><i class="env-floor"></i>',
      security: '<i class="env-monitor env-monitor-a"></i><i class="env-monitor env-monitor-b"></i><i class="env-console"></i><i class="env-cable"></i>',
      service: '<i class="env-pipe env-pipe-a"></i><i class="env-pipe env-pipe-b"></i><i class="env-grate"></i><i class="env-warning"></i>',
      mirror: '<i class="env-building env-building-a"></i><i class="env-building env-building-b"></i><i class="env-road"></i><i class="env-reflection"></i>',
      archive: '<i class="env-shelf env-shelf-a"></i><i class="env-shelf env-shelf-b"></i><i class="env-shelf env-shelf-c"></i><i class="env-desk"></i>',
      chamber: '<i class="env-ring env-ring-a"></i><i class="env-ring env-ring-b"></i><i class="env-platform"></i><i class="env-core-light"></i>'
    };
    return '<div class="null-environment null-environment-' + state.room + '" aria-hidden="true">' + (dressing[state.room] || '') + '</div>';
  }
  const mallDiscoveries = [
    {id:"escalator-shadow",x:6,y:0,icon:"◌",label:"Shadow on the escalator",message:"The escalator is switched off. A shadow climbs upward anyway. When you look again, the steps are still empty.",clue:"MALL ANOMALY: A shadow climbs the stopped escalator without a body."},
    {id:"storefront-display",x:0,y:5,icon:"✧",label:"Storefront display",requires:"security-photo",message:"A mannequin stands behind the glass. Its clothes match yours. Its head is turned toward the security camera, not toward you.",clue:"MALL ANOMALY: A storefront mannequin appears to be wearing the investigator's clothes."},
    {id:"ceiling-camera",x:6,y:5,icon:"▧",label:"Ceiling camera",requires:"incident-log",message:"The camera housing is warm. Its tiny red light blinks three times, pauses, then once. A strip of paper is caught beneath it: YOU WERE COUNTED.",clue:"MALL ANOMALY: A hidden camera records the investigator as a visitor, despite the zero-visitor log."}
  ];
  const roomDiscoveries = [
    {room:"threshold",id:"elevator-breath",x:0,y:5,icon:"〰",label:"Breathing elevator seam",message:"A slow breath fogs the narrow seam of the elevator doors. The floor indicator is dark, but a faint number appears in the condensation: 0.",flag:"watcherSeen",clue:"THRESHOLD ANOMALY: The sealed elevator appears to breathe when the reflection is disturbed."},
    {room:"threshold",id:"directory-shadow",x:6,y:5,icon:"▤",label:"Directory shadow",message:"The directory casts a shadow toward the light instead of away from it. For one second, the scratched-out floor names return. One is labelled YOUR ROOM.",minStage:3,clue:"THRESHOLD ANOMALY: A missing directory entry briefly identifies a room belonging to the investigator."},
    {room:"security",id:"monitor-afterimage",x:0,y:5,icon:"▧",label:"Monitor afterimage",message:"A monitor that is switched off still shows a pale afterimage of you standing at the mall entrance. The timestamp is several minutes in the future.",requires:"camera-feed",clue:"SECURITY ANOMALY: A powered-off monitor displays a future image of the investigator."},
    {room:"security",id:"empty-chair",x:6,y:0,icon:"◌",label:"Occupied chair",message:"The chair is pushed neatly beneath the console. Its cushion slowly rises, as if someone has just stood up. A second later, the seat is warm.",flag:"watcherAlerted",clue:"SECURITY ANOMALY: Something invisible appears to have been sitting at the console."},
    {room:"service",id:"arrow-reversal",x:0,y:5,icon:"↶",label:"Reversed exit arrow",message:"The painted emergency arrow points toward the exit. When your light passes over it, the arrow turns around. The paint beneath it is still wet.",flag:"audioSolved",clue:"SERVICE ANOMALY: The emergency route changes direction when observed."},
    {room:"service",id:"voice-in-pipe",x:6,y:5,icon:"〰",label:"Voice inside the pipe",message:"A voice travels through the pipe in your own tone: 'You already tried this door.' It is followed by three knocks from somewhere behind the wall.",flag:"panelSolved",clue:"SERVICE ANOMALY: A voice matching the investigator's warns of a previous failed escape."},
    {room:"mirror",id:"windowless-window",x:0,y:0,icon:"▣",label:"Window with a reflection",message:"A window appears on a building with no windows. It reflects the mall corridor, and a figure crosses it from left to right. The street behind you remains empty.",flag:"ending",clue:"OUTSIDE ANOMALY: A windowless building reflects an interior corridor that should not be visible."},
    {room:"mirror",id:"rain-falling-up",x:6,y:0,icon:"✧",label:"Upside-down rain",message:"One patch of rain rises from the pavement and disappears into the low clouds. In the reflection, the drops continue falling normally.",flag:"ending",clue:"OUTSIDE ANOMALY: Rain behaves differently in the street and its reflection."},
    {room:"archive",id:"drawer-number",x:6,y:0,icon:"▤",label:"Unlabelled drawer",message:"A drawer has no label, but its brass handle is warm. Inside is a blank index card. Your fingerprints slowly appear on it from the other side.",requires:"name-ledger",clue:"ARCHIVE ANOMALY: An empty index card records fingerprints before the investigator touches it."},
    {room:"archive",id:"paper-footsteps",x:6,y:5,icon:"▧",label:"Paper footprints",message:"Dusty footprints cross the top of the filing cabinets. They stop at the wall, where a fresh file tab sticks out: EXIT INTERVIEW.",flag:"finalEnding",clue:"ARCHIVE ANOMALY: Footprints cross the cabinets and end at a file created after the final decision."},
    {room:"chamber",id:"shadow-without-owner",x:3,y:0,icon:"◈",label:"Shadow without an owner",message:"A shadow stands between the suspended doorframes. It copies your posture a moment too late. When you stop moving, it takes one final step.",flag:"finalEnding",clue:"CHAMBER ANOMALY: A delayed shadow continues moving after the investigator stops."},
    {room:"chamber",id:"fourth-door",x:3,y:5,icon:"▣",label:"The fourth door",message:"A narrow doorframe has appeared behind the central mechanism. There is no handle, only a small brass plate engraved with the date of tomorrow.",flag:"chamberUnlocked",clue:"CHAMBER ANOMALY: A new door appears inside the final chamber, dated one day ahead."}
  ];
  const allDiscoveries = mallDiscoveries.map(item => ({room:"mall",...item})).concat(roomDiscoveries);
  function discoveryAvailable(item) {
    if (item.requires && !state.inspected.includes(item.requires)) return false;
    if (item.flag && !state.flags[item.flag]) return false;
    if (item.minStage && watcherStage() < item.minStage) return false;
    return true;
  }
  function discoveryMarkup() {
    return allDiscoveries.filter(item => item.room === state.room && discoveryAvailable(item)).map(item =>
      '<button type="button" class="null-discovery null-discovery-'+item.room+' '+(state.discoveries.includes(item.id)?'is-found':'')+'" data-discovery="'+item.id+'" style="--discovery-x:'+item.x+';--discovery-y:'+item.y+'" aria-label="Investigate '+escapeHTML(item.label)+'" title="'+escapeHTML(item.label)+'"><span>'+item.icon+'</span><small>'+(state.discoveries.includes(item.id)?"RECORDED":"ANOMALY")+'</small></button>'
    ).join("");
  }
  function discoverMallAnomaly(id) {
    const item = allDiscoveries.find(entry => entry.id === id);
    if (!item || item.room !== state.room) return;
    if (!discoveryAvailable(item)) { notify("The detail is still out of focus. Investigate more of this room first."); return; }
    if (state.discoveries.includes(id)) { notify("Already recorded: "+item.label+"."); return; }
    state.discoveries.push(id);
    if (item.clue && !state.clues.includes(item.clue)) state.clues.push(item.clue);
    save(); renderRoom(); sceneEffect("null-effect-alert");
    notify("HIDDEN ANOMALY RECORDED · "+item.label.toUpperCase());
  }
  function renderRoom() {
    const room=rooms[state.room] || rooms.threshold;
    $("nullRoomTitle").textContent=room.title;
    $("nullRoomSubtitle").textContent=room.subtitle;
    $("nullRoomDescription").textContent=room.description;
    const hintOutput = $("nullHintText"); if (hintOutput) { hintOutput.hidden = true; hintOutput.textContent = ""; }
    const chamberAnchors=["chamber-clock","chamber-reflection","chamber-ledger"]; const chamberCount=chamberAnchors.filter(id=>state.inspected.includes(id)).length; $("nullScene").className="null-scene null-scene-"+state.room+(state.room==="chamber"?" null-chamber-phase-"+chamberCount+(state.flags.chamberSolved?" null-chamber-ended":""):"");
    $("nullScene").innerHTML =
      '<div class="null-scene-grid" aria-hidden="true"></div>'+
      environmentMarkup()+
      discoveryMarkup()+
      '<div class="null-scene-label null-label-a">CAM 0'+(state.room==="threshold"?"1":"4")+'</div>'+
      '<div class="null-scene-label null-label-b">NO SIGNAL</div>'+
      '<div class="null-player" aria-label="Your position" style="--player-x:'+state.player.x+';--player-y:'+state.player.y+'"><span></span></div>'+
      watcherMarkup()+
      room.objects.map(objectMarkup).join("")+
      room.exits.filter(exit=>!exit.condition||exit.condition()).map(exit=>'<button type="button" class="null-exit" data-room="'+exit.room+'" style="--exit-x:'+exit.x+';--exit-y:'+exit.y+'">'+escapeHTML(exit.label)+' <b>↗</b></button>').join("")+
      '<div class="null-scene-vignette" aria-hidden="true"></div>';
    $("nullRoomMap").innerHTML=Object.keys(rooms).filter(id=>(id!=="security" || state.flags.securityUnlocked) && (id!=="service" || state.flags.serviceUnlocked) && (id!=="mirror" || state.flags.panelSolved) && (id!=="archive" || state.flags.archiveUnlocked) && (id!=="chamber" || state.flags.chamberUnlocked)).map(id=>'<button type="button" data-map-room="'+id+'" class="'+(state.room===id?'active':'')+'" '+(id==="security"&&!state.flags.securityUnlocked?'disabled':'')+'>'+escapeHTML(rooms[id].title)+'</button>').join("");
    renderStatus();
  }
  let sceneEffectTimer = null;
  function sceneEffect(name) {
    const scene = $("nullScene"); if (!scene) return;
    scene.classList.remove("null-effect-inspecting","null-effect-solved","null-effect-alert","null-effect-watcher");
    void scene.offsetWidth;
    scene.classList.add(name);
    clearTimeout(sceneEffectTimer);
    sceneEffectTimer = setTimeout(() => scene.classList.remove(name), name === "null-effect-alert" ? 1500 : name === "null-effect-watcher" ? 1900 : 1050);
  }
  function inspect(id) {
    const obj=rooms[state.room].objects.find(x=>x.id===id); if(!obj)return;
    activeObject=obj;
    $("nullInspectType").textContent=obj.type;
    $("nullInspectTitle").textContent=obj.name;
    $("nullInspectDescription").textContent=obj.detail;
    $("nullInspectClue").textContent=state.inspected.includes(id)?"Already recorded in your journal.": "Inspect carefully. Important details may be added to your case notes.";
    $("nullPuzzlePanel").hidden = obj.puzzle !== "clock" || state.flags.clockSolved;
    const servicePanel=$("nullServicePanel"); if(servicePanel){servicePanel.hidden=obj.puzzle!=="service-code"||state.flags.panelSolved;renderServicePanel();} const mirrorPanel=$("nullMirrorPanel"); if(mirrorPanel){mirrorPanel.hidden=obj.puzzle!=="mirror-choice"||!!state.flags.ending;renderMirrorPanel();} const archivePanel=$("nullArchivePanel"); if(archivePanel){archivePanel.hidden=obj.puzzle!=="archive-choice"||!!state.flags.finalEnding;renderArchivePanel();} const chamberPanel=$("nullChamberPanel"); if(chamberPanel){chamberPanel.hidden=obj.puzzle!=="chamber-final";renderChamberPanel();}
    const securityPanel = $("nullSecurityPanel"); if (securityPanel) { securityPanel.hidden = id !== "camera-feed"; renderSecurityPanel(); }
    $("nullCollectObject").hidden=!obj.item || state.items.includes(obj.item);
    $("nullUseObject").hidden=!obj.requires || state.flags.securityUnlocked;
    $("nullInspectDialog").hidden=false;
    if (!state.inspected.includes(id)) state.inspected.push(id);
    if (id === "monitor" && !state.flags.watcherSeen) {
      state.flags.watcherSeen = true;
      notify("The reflection moves after you do.");
    }
    if (id === "camera-feed" && !state.flags.watcherAlerted) {
      state.flags.watcherAlerted = true;
      notify("The figure is no longer on the recording. It is here.");
    }
    if(obj.clue && !state.clues.includes(obj.clue)) state.clues.push(obj.clue);
    save(); renderRoom(); sceneEffect(state.room==="chamber"?"null-effect-alert":"null-effect-inspecting");
  }
  function renderSecurityPanel() {
    const panel=$("nullSecurityPanel"); if(!panel)return;
    const feeds=[["02","MALL CORRIDOR","A row of dark storefronts. A trolley rolls past with no one pushing it."],["04","THRESHOLD","The elevator opens. A figure stands inside, facing the wall."],["07","SERVICE HALL","A door swings inward. The timestamp runs backward."]];
    panel.innerHTML='<div class="null-security-heading"><span>LIVE SURVEILLANCE NETWORK</span><b>● SIGNAL ACTIVE</b></div><div class="null-feed-grid">'+feeds.map(([id,name,desc])=>'<button type="button" class="null-feed-card '+(state.flags.selectedFeed===id?'active':'')+'" data-feed="'+id+'"><span class="null-feed-screen null-feed-'+id+'"><i></i><em>CAM '+id+'</em></span><strong>'+name+'</strong><small>'+(state.flags.selectedFeed===id?desc:'Tap to inspect recording')+'</small></button>').join("")+'</div><p class="null-feed-status">'+(state.flags.surveillanceSolved?'SURVEILLANCE ANOMALY CONFIRMED · FRAME 317':state.flags.selectedFeed==='04'?'The figure is facing the wall. The clock in the corner reads 03:17.':'Three feeds are available. One contains a detail that should not exist.')+'</p><div class="null-audio-console"><div><span class="null-console-label">AUDIO SPECTRUM · TAPE 17</span><strong>FREQUENCY LOCK</strong><p>Cross-reference the time found in the mall. Tune the signal to reveal the hidden voice.</p></div><div class="null-frequency-options">'+[174,263,317,404].map(n=>'<button type="button" data-frequency="'+n+'" class="'+(state.flags.selectedFrequency===n?'active':'')+'">'+n+' <small>HZ</small></button>').join("")+'</div><button type="button" class="null-btn" data-tune-audio '+(state.flags.audioSolved?'disabled':'')+'>ANALYZE SIGNAL</button><p class="null-audio-result">'+(state.flags.audioSolved?'MESSAGE DECODED: “DO NOT LET IT SEE THE EXIT.”':state.flags.selectedFrequency?'Frequency selected. Analyze when ready.':'Signal is unstable. Choose a frequency.')+'</p></div>';
  }
  function renderServicePanel() {
    const panel=$("nullServicePanel"); if(!panel)return;
    panel.innerHTML='<div class="null-service-lock"><span>EMERGENCY EXIT · ACCESS CONTROL</span><strong>ENTER FOUR-DIGIT TIME CODE</strong><p>The display repeats: TIME IS THE WAY OUT.</p><label for="nullServiceCode">ACCESS CODE</label><input id="nullServiceCode" inputmode="numeric" maxlength="4" pattern="[0-9]*" placeholder="••••" autocomplete="off"><button type="button" class="null-btn" id="nullServiceSubmit">UNLOCK EXIT</button><small>'+(state.flags.panelAttempts>=3?'The repeated time in your evidence may be the key.':'The keypad has four digits. The corridor is listening.')+'</small></div>';
  }
  function renderMirrorPanel(){const panel=$("nullMirrorPanel");if(!panel)return;panel.innerHTML='<div class="null-mirror-choice"><span>FINAL RECORD · CHOICE REQUIRED</span><h3>WHICH SIDE WILL YOU TRUST?</h3><p>The puddle ripples. Your reflection does not.</p><button type="button" class="null-btn" data-ending="refuse">BREAK THE REFLECTION</button><button type="button" class="null-btn" data-ending="follow">FOLLOW THE FIGURE</button><small>Both decisions change what the building remembers.</small></div>';}
  function renderArchivePanel(){const panel=$("nullArchivePanel");if(!panel)return;panel.innerHTML='<div class="null-archive-choice"><span>ARCHIVE TERMINAL · FINAL DECISION</span><h3>WHAT SHOULD THE ARCHIVE REMEMBER?</h3><p>Preserve the record and risk becoming part of its loop, or erase it and leave without your past.</p><button type="button" class="null-btn" data-final="preserve">PRESERVE MY NAME</button><button type="button" class="null-btn null-btn-secondary" data-final="erase">ERASE MY RECORD</button><small>Your first decision still shapes this outcome.</small></div>';}
  function renderChamberPanel(){
    const panel=$("nullChamberPanel"); if(!panel)return;
    const anchors=[
      ["chamber-clock","01 · THE TIME","The stopped clock"],
      ["chamber-reflection","02 · THE GLASS","The black reflection"],
      ["chamber-ledger","03 · THE NAME","The open ledger"]
    ];
    const count=anchors.filter(([id])=>state.inspected.includes(id)).length;
    const endings={
      "refuse-preserve":["OPEN THE EXIT","You shattered the reflection and kept your name. The chamber releases its hold. The Watcher remains behind the glass, no longer able to follow."],
      "refuse-erase":["LEAVE NO TRACE","You erased your record after breaking the reflection. The chamber forgets your shape. The exit opens onto a world that has no memory of you."],
      "follow-preserve":["TAKE THE WATCHER’S PLACE","You followed the figure and preserved your name. The chamber accepts the record and gives the Watcher a new place to stand: yours."],
      "follow-erase":["CLOSE THE LOOP","You followed the figure and erased your record. The chamber closes around an empty name. Somewhere, the elevator begins its descent again."]
    };
    const ending=endings[state.flags.finalEnding]||["SEAL THE RECORD","The chamber waits for the archive to finish its sentence."];
    if(state.flags.chamberSolved){
      panel.innerHTML='<div class="null-chamber-console null-chamber-complete"><span>THE NULL · INVESTIGATION COMPLETE · '+effectiveDifficulty().toUpperCase()+'</span><div class="null-finale-stamp">FINAL RECORD · '+String(state.flags.finalEnding||"SEALED").replace("-"," / ").toUpperCase()+'</div><h3>'+ending[0]+'</h3><p>'+ending[1]+'</p><strong>THE CHAMBER REMEMBERS.</strong><small>Your ending has been recorded in the case journal. The investigation is complete.</small><div class="null-bonus-reward">'+(state.cleanRunEligible?'✦ NO-HINT SEAL EARNED · OPTIONAL BONUS REWARD':'OPTIONAL NO-HINT SEAL: NOT EARNED · HINTS WERE USED')+'</div><div class="null-bonus-reward">COMPLETION REWARD · 40 XP'+(state.cleanRunEligible?' · NO-HINT BONUS +20 XP':' · NO-HINT BONUS NOT EARNED')+'</div>'+(state.rewardClaimed?'<small>CASE REWARDS CLAIMED · YOUR PROGRESS IS SAVED</small>':'<button type="button" class="null-btn" data-null-claim-reward>CLAIM CASE REWARDS</button>')+'</div>';
      return;
    }
    const sequence=count===0?"The clock is waiting for its time.":count===1?"One memory has answered. The glass is beginning to move.":count===2?"The chamber is almost whole. The ledger is writing by itself.":"All memories are aligned.";
    panel.innerHTML='<div class="null-chamber-console null-chamber-sequence"><span>THE NULL · FINAL SEQUENCE</span><div class="null-finale-kicker">A ROOM OUTSIDE THE BUILDING</div><h3>RECONSTRUCT WHAT BROUGHT YOU HERE</h3><p>Three memories hold the chamber in place. Inspect each anchor in the room before choosing what happens next.</p><div class="null-finale-anchors">'+anchors.map(([id,label,name],i)=>'<div class="null-finale-anchor '+(state.inspected.includes(id)?"is-aligned":"")+'"><b>'+(state.inspected.includes(id)?"✦":String(i+1).padStart(2,"0"))+'</b><span>'+label+'</span><small>'+name+'</small></div>').join("")+'</div><div class="null-anchor-progress"><b>'+count+' / 3 MEMORY ANCHORS</b><div><i style="width:'+(count/3*100)+'%"></i></div></div><p class="null-finale-whisper">'+sequence+'</p><button type="button" class="null-btn" data-seal-chamber '+(count<3?"disabled":"")+' >'+(count===3?"SEAL THE FINAL RECORD":"ALIGN THE MEMORIES")+'</button><small>'+(count<3?"The mechanism is incomplete. Find the clock, the glass, and the ledger.":"All memories are aligned. This choice cannot be undone.")+'</small></div>';
  }
  function changeRoom(id) {
    if(!rooms[id])return;
    if(id==="security"&&!state.flags.securityUnlocked){notify("The security office is still locked.");return;}
    if(id==="service"&&!state.flags.serviceUnlocked){notify("The service corridor remains sealed. Decode Tape 17 first.");return;}
    if(id==="mirror"&&!state.flags.panelSolved){notify("The emergency exit is still sealed.");return;}
    if(id==="archive"&&!state.flags.archiveUnlocked){notify("The archive has not recognized your first decision.");return;}
    if(id==="chamber"&&!state.flags.chamberUnlocked){notify("The final chamber is still sealed. Complete your record in the archive first.");return;}
    closeInspect(); state.room=id; state.started=true; state.player={x:2,y:3}; save(); renderRoom();
    if (watcherStage() >= 2) sceneEffect("null-effect-watcher");
    notify(id==="threshold"?"You return to the Threshold.":"The building shifts around you.");
    window.scrollTo({top:ROOT.offsetTop,behavior:"smooth"});
  }
  function movePlayer(event) {
    const scene=$("nullScene"), rect=scene.getBoundingClientRect();
    const x=Math.max(0,Math.min(6,Math.floor((event.clientX-rect.left)/rect.width*7)));
    const y=Math.max(0,Math.min(5,Math.floor((event.clientY-rect.top)/rect.height*6)));
    const room=rooms[state.room];
    if(room.objects.some(o=>o.x===x&&o.y===y)||room.exits.some(o=>o.x===x&&o.y===y)){notify("Something blocks that path.");return;}
    state.player={x,y}; save();
    const player=scene.querySelector(".null-player");
    if(player){player.style.setProperty("--player-x",x);player.style.setProperty("--player-y",y);}
    const ripple=document.createElement("span");
    ripple.className="null-step-ripple";
    ripple.setAttribute("aria-hidden","true");
    ripple.style.left=(event.clientX-rect.left)+"px";
    ripple.style.top=(event.clientY-rect.top)+"px";
    scene.appendChild(ripple);
    ripple.addEventListener("animationend",()=>ripple.remove(),{once:true});
    scene.classList.add("is-moving"); clearTimeout(moveTimer); moveTimer=setTimeout(()=>scene.classList.remove("is-moving"),520);
  }
  ROOT.addEventListener("click",event=>{
    if(event.target.closest("#nullHintButton")){showHint();return;}
    const difficulty=event.target.closest("[data-null-difficulty]"); if(difficulty){state.difficultyMode=difficulty.dataset.nullDifficulty==="nightmare"?"nightmare":"medium";save();renderStatus();notify(state.difficultyMode==="nightmare"?"NIGHTMARE MODE SELECTED · ONE HINT ONLY":"MEDIUM MODE SELECTED · HARD MODE UNLOCKS AS YOU PROGRESS");return;}
    const obj=event.target.closest("[data-object]"); if(obj){inspect(obj.dataset.object);return;}
    const discovery=event.target.closest("[data-discovery]"); if(discovery){discoverMallAnomaly(discovery.dataset.discovery);return;}
    const exit=event.target.closest("[data-room]"); if(exit){changeRoom(exit.dataset.room);return;}
    const map=event.target.closest("[data-map-room]"); if(map){changeRoom(map.dataset.mapRoom);return;}
    if(event.target.closest("#nullScene") && !event.target.closest(".null-object,.null-exit")){movePlayer(event);return;}
    if(event.target.closest("#nullCollectObject")&&activeObject?.item){
      if(!state.items.includes(activeObject.item))state.items.push(activeObject.item);
      notify(activeObject.item+" added to inventory."); closeInspect(); save(); renderRoom(); return;
    }
    if(event.target.closest("#nullUseObject")&&activeObject?.requires){
      if(state.items.includes(activeObject.requires)){state.flags.securityUnlocked=true;notify("Security office unlocked. Something shifts behind the glass.");closeInspect();save();renderRoom();}
      else notify("You need the correct item.");
      return;
    }

    const feed=event.target.closest("[data-feed]"); if(feed){state.flags.selectedFeed=feed.dataset.feed;if(feed.dataset.feed==="04"&&!state.flags.surveillanceSolved){state.flags.surveillanceSolved=true;const c="Camera 04 shows the Threshold at 03:17. The figure is inside the elevator.";if(!state.clues.includes(c))state.clues.push(c);notify("Camera 04: the timestamp matches the stopped clock.");}save();renderSecurityPanel();return;}
    const frequency=event.target.closest("[data-frequency]"); if(frequency){state.flags.selectedFrequency=Number(frequency.dataset.frequency);save();renderSecurityPanel();return;}
    if(event.target.closest("[data-tune-audio]")){if(!state.flags.clockSolved){notify("The signal needs the corrected 03:17 clock reference.");return;}if(state.flags.selectedFeed!=="04"){notify("Cross-reference the Threshold recording first.");return;}if(effectiveDifficulty()!=="medium"&&!state.inspected.includes("tape-17")){notify("Hard mode: inspect Audio Log #17 before decoding the signal.");return;}if(effectiveDifficulty()==="nightmare"&&!state.inspected.includes("visitor-register")){notify("Nightmare: inspect the visitor register to verify the identity anomaly.");return;}if(state.flags.selectedFrequency===317){state.flags.audioSolved=true;state.flags.serviceUnlocked=true;const c="Tape 17 decoded: “Do not let it see the exit.” The voice is recorded after the tape ends.";if(!state.clues.includes(c))state.clues.push(c);notify("Signal decoded. A second voice answers from the room.");save();renderSecurityPanel();renderRoom();sceneEffect("null-effect-solved");}else notify("The frequency is wrong. The signal fractures into static.");return;}
    const endingChoice=event.target.closest("[data-ending]"); if(endingChoice){state.flags.ending=endingChoice.dataset.ending;state.flags.archiveUnlocked=true;const clue=state.flags.ending==="refuse"?"ENDING PATH: You shattered the reflection. The street folded back into the mall, but the Watcher lost your outline.":"ENDING PATH: You followed the figure. It opened a door into the Threshold, where your name was already waiting.";if(!state.clues.includes(clue))state.clues.push(clue);notify(state.flags.ending==="refuse"?"The street fractures. You are back inside.":"The figure turns. For the first time, it has a face.");save();$("nullMirrorPanel").hidden=true;renderMirrorPanel();renderRoom();return;}
    const finalChoice=event.target.closest("[data-final]"); if(finalChoice){const choice=finalChoice.dataset.final;const first=state.flags.ending;state.flags.finalEnding=first+"-"+choice;state.flags.chamberUnlocked=true;const outcomes={"refuse-preserve":"You broke the reflection and preserved your name. The loop releases its hold, but the Watcher remains outside the glass.","refuse-erase":"You broke the reflection and erased your record. The street forgets you; the Watcher loses the only trail it could follow.","follow-preserve":"You followed the figure and preserved your name. The archive assigns you a new file: WATCHER — CURRENT OCCUPANT.","follow-erase":"You followed the figure and erased your record. The archive closes around an empty name. The loop continues without knowing who it holds."};const clue="FINAL ENDING: "+outcomes[state.flags.finalEnding];if(!state.clues.includes(clue))state.clues.push(clue);notify("FINAL RECORD SEALED · "+choice.toUpperCase());save();$("nullArchivePanel").hidden=true;renderArchivePanel();renderRoom();sceneEffect("null-effect-alert");return;}
    if(event.target.closest("[data-null-claim-reward]")){if(state.rewardClaimed){notify("Case rewards have already been claimed.");return;}if(typeof window.tambayanAwardXP!=="function"){notify("The reward system is still loading. Try again in a moment.");return;}const amount=40+(state.cleanRunEligible?20:0);if(window.tambayanAwardXP(amount,"The Null investigation completed!")){state.rewardClaimed=true;save();renderChamberPanel();notify("CASE REWARDS CLAIMED · +"+amount+" XP");}return;}
    if(event.target.closest("[data-seal-chamber]")){const anchors=["chamber-clock","chamber-reflection","chamber-ledger"];if(!anchors.every(id=>state.inspected.includes(id))){notify("The three memories are not aligned.");return;}state.flags.chamberSolved=true;const endingText="THE NULL CONCLUSION: "+(state.flags.finalEnding||"unknown");if(!state.clues.includes(endingText))state.clues.push(endingText);notify("THE CHAMBER REMEMBERS. THE INVESTIGATION IS COMPLETE.");save();renderChamberPanel();renderRoom();sceneEffect("null-effect-solved");return;}
    if(event.target.closest("#nullServiceSubmit")){const code=($("nullServiceCode")?.value||"").replace(/\D/g,"");if(effectiveDifficulty()!=="medium"&&!state.inspected.includes("evacuation-map")){notify("Hard mode: inspect the evacuation map before entering the code.");return;}if(effectiveDifficulty()==="nightmare"&&!state.inspected.includes("scratched-wall")){notify("Nightmare: study the wall markings before unlocking the exit.");return;}if(code==="0317"){state.flags.panelSolved=true;const c="CASE 02: The emergency panel accepted 0317. The exit route opens, but the corridor does not lead outside.";if(!state.clues.includes(c))state.clues.push(c);notify("ACCESS GRANTED. Something is waiting beyond the door.");save();renderServicePanel();renderRoom();sceneEffect("null-effect-solved");}else{state.flags.panelAttempts=(state.flags.panelAttempts||0)+1;notify("ACCESS DENIED. The panel rejects the sequence.");save();renderServicePanel();}return;}
    if(event.target.closest("#nullClockSubmit")){const h=Number($("nullClockHour").value),m=Number($("nullClockMinute").value);if(h===3&&m===17){state.flags.clockSolved=true;const c="The clock mechanism confirms 03:17 was manually set, not a power failure.";if(!state.clues.includes(c))state.clues.push(c);notify("The clock locks into place. Something clicks behind the wall.");save();$("nullPuzzlePanel").hidden=true;sceneEffect("null-effect-solved");}else notify("The hands resist. Check the photograph and incident log.");return;}
    const evidenceChoice = event.target.closest("[data-evidence]"); if(evidenceChoice){const id=evidenceChoice.dataset.evidence;state.opened=state.opened.includes(id)?state.opened.filter(x=>x!==id):state.opened.concat(id);save();return;}
    if(event.target.closest("[data-check-case]")){const ids=["security-photo","wall-clock","incident-log"];if(ids.every(id=>state.opened.includes(id))){state.flags.caseSolved=true;notify("The screens go black. Then one turns back on.");sceneEffect("null-effect-solved");const c="CASE 01 SOLVED: the mall incident was staged around a deliberate 03:17 event.";if(!state.clues.includes(c))state.clues.push(c);notify("Deduction confirmed. The incident log reveals a hidden entry.");save();renderRoom();}else notify("The evidence chain is incomplete. Select all three connected records.");return;}
    if(event.target.closest("#nullCloseInspect")||event.target.id==="nullInspectDialog")closeInspect();
    if(event.target.closest("#nullNewGame, #nullResetGame")){
      if(state.started&&!window.confirm("Reset The Null investigation? Your collected evidence and room progress will be erased."))return;
      closeInspect(); state=fresh(); save(); renderRoom(); $("nullLanding").hidden=false; $("nullGame").hidden=true; return;
    }
    if(event.target.closest("#nullStart")||event.target.closest("#nullContinue")){
      state.started=true; save(); $("nullLanding").hidden=true; $("nullGame").hidden=false; renderRoom(); return;
    }
    if(event.target.closest("#nullBackToTitle")){closeInspect();$("nullLanding").hidden=false;$("nullGame").hidden=true;return;}
  });
  ROOT.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&!$("nullInspectDialog").hidden)closeInspect();
  });
  $("nullInspectDialog").insertAdjacentHTML("beforeend","<div id=\"nullSecurityPanel\" class=\"null-security-panel\" hidden></div>");
  $("nullInspectDialog").insertAdjacentHTML("beforeend","<div id=\"nullServicePanel\" class=\"null-service-panel\" hidden></div>");
  $("nullInspectDialog").insertAdjacentHTML("beforeend","<div id=\"nullMirrorPanel\" class=\"null-mirror-panel\" hidden></div>");
  $("nullInspectDialog").insertAdjacentHTML("beforeend","<div id=\"nullArchivePanel\" class=\"null-archive-panel\" hidden></div>");
  $("nullInspectDialog").insertAdjacentHTML("beforeend","<div id=\"nullChamberPanel\" class=\"null-chamber-panel\" hidden></div>");
  $("nullInspectDialog").insertAdjacentHTML("beforeend","<div id=\"nullPuzzlePanel\" class=\"null-puzzle-panel\" hidden><strong>RECONSTRUCT THE CLOCK</strong><p>The photograph and stopped mechanism show the same time. Restore the hands.</p><div class=\"null-clock-inputs\"><label>HOUR<select id=\"nullClockHour\"><option>1</option><option>2</option><option selected>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option><option>9</option><option>10</option><option>11</option><option>12</option></select></label><label>MINUTE<select id=\"nullClockMinute\"><option>00</option><option>05</option><option>10</option><option>15</option><option selected>17</option><option>20</option><option>25</option><option>30</option><option>35</option><option>40</option><option>45</option><option>50</option><option>55</option></select></label></div><button type=\"button\" class=\"null-btn\" id=\"nullClockSubmit\">Set the clock</button></div>");
  const hintOutput = $("nullHintText"); if (hintOutput) hintOutput.hidden = true;
  $("nullInspectDialog").hidden=true;
  $("nullGame").hidden=true;
  if(state.started){$("nullLanding").hidden=false;$("nullContinue").hidden=false;}
  renderStatus();
  if(state.started)renderRoom();
})();