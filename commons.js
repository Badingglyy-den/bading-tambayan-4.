(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const client = () => window.tambayanSupabaseClient || null;
  const access = $("commonsAccess");
  const memberArea = $("commonsMemberArea");
  if (!access || !memberArea) return;

  const setAccess = (title, message, action) => {
    access.innerHTML = "";
    const mark = document.createElement("div");
    mark.className = "commons-access-mark";
    mark.textContent = "✦";
    const copy = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = title;
    const p = document.createElement("p");
    p.textContent = message;
    copy.append(strong, p);
    if (action) {
      const link = document.createElement("a");
      link.className = "commons-access-action";
      link.href = action.href || "#home";
      link.textContent = action.label;
      if (action.account) link.addEventListener("click", event => { event.preventDefault(); document.getElementById("accountOpen")?.click(); });
      copy.appendChild(link);
    }
    access.append(mark, copy);
    access.hidden = false;
    memberArea.hidden = true;
  };

  async function waitForClient(maxAttempts = 80) {
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const supabase = client();
      if (supabase?.auth?.getSession && supabase?.from) return supabase;
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    return null;
  }

  async function checkMembership(supabase = client()) {
    if (!supabase?.auth?.getSession || !supabase?.from) {
      setAccess("Membership check unavailable", "Please refresh after your Tambayan account has finished loading.");
      return;
    }
    try {
      const withTimeout = (promise, label, ms = 12000) => Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(label + " timed out")), ms))
      ]);
      let sessionResult = await withTimeout(supabase.auth.getSession(), "Account session check");
      let user = sessionResult?.data?.session?.user || null;
      if (!user) {
        setAccess("Sign in to enter The Commons", "The Commons is reserved for signed-in Public Tambayan members.", {account:true,label:"Open account sign in"});
        return;
      }
      const { data, error } = await withTimeout(
        supabase.from("community_members").select("user_id,display_name").eq("user_id", user.id).maybeSingle(),
        "Public Tambayan membership lookup"
      );
      if (error) throw error;
      if (!data) {
        setAccess("A members-only destination", "Join Public Tambayan first. Your universe account and existing progress stay separate and safe.", {href:"#publicCommunity",label:"Visit Public Tambayan"});
        return;
      }
      access.hidden = true;
      memberArea.hidden = false;
    } catch (error) {
      console.error("The Commons membership check failed:", error);
      setAccess("We couldn't verify your membership", "Please refresh and try again. Your account and progress have not been changed.");
    }
  }

  const room = $("commonsRoom");
  const roomContent = $("commonsRoomContent");
  const roomLabel = $("commonsRoomLabel");
  const destinations = {
    makers: {
      label:"THE MAKERS' HALL",
      title:"Build something that belongs to everyone.",
      intro:"The Makers' Hall is your design workshop. Shape the Welcome Pavilion, try unexpected combinations, and give the Commons a signature landmark.",
      body:'<div class="commons-room-banner"><strong>Project in focus · The Welcome Pavilion</strong><p>A new gathering structure for The Commons. The first build phase is choosing its shape, materials, and signature details.</p></div><p>Choose a building element to preview your contribution.</p><div class="commons-action-row"><button class="commons-action" data-maker="arch">Add an arch</button><button class="commons-action secondary" data-maker="garden">Add a garden bed</button><button class="commons-action secondary" data-maker="lantern">Add a lantern</button></div><div class="commons-feedback" id="commonsMakerFeedback" role="status">Your selection will appear as a personal preview in this first layout pass.</div><div class="commons-room-banner" id="commonsMakerPreview"><strong>Welcome Pavilion · Blueprint</strong><p>Foundation stage · waiting for its first design choices.</p></div>'
    },
    studio: {
      label:"THE SKILL STUDIO",
      title:"Learn by making, one small skill at a time.",
      intro:"Bite-sized creative missions help you practice real skills. Try a challenge, compare your choices, and leave with a technique you can use outside the Commons.",
      body:'<div class="commons-skill-list"><button class="commons-skill active" data-skill="visual"><strong>Visual composition</strong><small>Arrange shapes, balance, and negative space.</small></button><button class="commons-skill" data-skill="writing"><strong>Micro-copy writing</strong><small>Make a clear message with fewer words.</small></button><button class="commons-skill" data-skill="design"><strong>Color pairing</strong><small>Build a palette with contrast and harmony.</small></button></div><div class="commons-room-banner" id="commonsSkillLesson"><strong>Workshop · Visual composition</strong><p>Exercise: imagine a poster with one headline, one image, and one button. Place the headline first, then leave enough empty space around the image so the message has room to breathe.</p></div><div class="commons-action-row"><button class="commons-action" id="commonsSkillDone">Finish this practice</button></div><div class="commons-feedback" id="commonsSkillFeedback" role="status">Choose a workshop and try its exercise.</div>'
    },
    festival: {
      label:"THE FESTIVAL GROUNDS",
      title:"A little place for special occasions.",
      intro:"The grounds host themed celebrations, playful festival activities, creative showcases, and limited-time surprises. Each event has its own little atmosphere.",
      body:'<div class="commons-event-list"><article class="commons-event"><span class="event-date">SEASONAL SHOWCASE</span><h4>Lanterns in Bloom</h4><p>A night-time installation where glowing lanterns form a shared constellation of color.</p><button class="commons-action" data-event="lanterns">Save my place</button></article><article class="commons-event"><span class="event-date">CREATIVE WEEKEND</span><h4>Make & Display</h4><p>A themed showcase for handmade visual pieces, tiny designs, and creative experiments.</p><button class="commons-action secondary" data-event="display">Save my place</button></article></div><div class="commons-feedback" id="commonsFestivalFeedback" role="status">Event interest is a local preview in this first layout pass; live member RSVPs will need shared event storage.</div>'
    },
    canvas: {
      label:"THE LIVING CANVAS",
      title:"One artwork. Many little contributions.",
      intro:"Paint a tiny pattern, make a color trail, or turn the blank grid into a mini pixel scene. Every tile is yours to experiment with in this preview.",
      body:'<div class="commons-room-banner"><strong>Canvas theme · A place we grow together</strong><p>Use the palette to make a small pattern. This is a local preview, not yet the shared member canvas.</p></div><div class="commons-canvas-tools" id="commonsPalette"><button class="commons-swatch active" style="background:#9b7bc5" data-color="#9b7bc5" aria-label="Lavender"></button><button class="commons-swatch" style="background:#e7a9bf" data-color="#e7a9bf" aria-label="Rose"></button><button class="commons-swatch" style="background:#8ab9a2" data-color="#8ab9a2" aria-label="Sage"></button><button class="commons-swatch" style="background:#e7c77e" data-color="#e7c77e" aria-label="Gold"></button><button class="commons-swatch" style="background:#86a9d5" data-color="#86a9d5" aria-label="Blue"></button><button class="commons-swatch" style="background:#44395d" data-color="#44395d" aria-label="Deep violet"></button></div><div class="commons-canvas-grid" id="commonsCanvasGrid" aria-label="Interactive mural preview"></div><div class="commons-action-row"><button class="commons-action secondary" id="commonsCanvasClear">Clear my preview</button></div><div class="commons-feedback" id="commonsCanvasFeedback" role="status">Choose a color, then tap tiles to paint.</div>'
    },
    dome: {
      label:"THE EXPERIENCE DOME",
      title:"Step inside a scene that changes around you.",
      intro:"The dome is a mood-changing escape. Switch the atmosphere, discover its hidden visual details, and choose the scene that matches your moment.",
      body:'<div class="commons-dome-scene" id="commonsDomeScene" data-scene="twilight"><strong id="commonsDomeTitle">Twilight Atrium</strong><p id="commonsDomeCopy">A quiet vaulted space beneath a sky of drifting lights. Choose another atmosphere to transform the room.</p></div><div class="commons-action-row"><button class="commons-action" data-scene="aurora">Aurora Drift</button><button class="commons-action secondary" data-scene="garden">Sunlit Conservatory</button><button class="commons-action secondary" data-scene="ocean">Blue Hour</button><button class="commons-action secondary" data-scene="twilight">Twilight Atrium</button></div><div class="commons-feedback" role="status">Select an atmosphere to change the dome.</div>'
    }
  };

  const missionState = {makers:false,canvas:false,dome:false};
  function updateMission(key) {
    if (key) missionState[key] = true;
    const count = Object.values(missionState).filter(Boolean).length;
    const counter = $("commonsMissionCount");
    const progress = $("commonsMissionProgress");
    if (counter) counter.innerHTML = "<strong>"+count+" / 3</strong><small>details completed</small>";
    if (progress) progress.style.width = (count/3*100)+"%";
    Object.keys(missionState).forEach(name => {
      const item = document.querySelector('[data-mission-item="'+name+'"]');
      if (!item) return;
      item.classList.toggle("is-done",missionState[name]);
      const status = item.querySelector(".commons-mission-status");
      const button = item.querySelector("button");
      if (status) status.textContent = missionState[name] ? "Finished this visit ✓" : "Ready when you are";
      if (button) button.textContent = missionState[name] ? "Revisit" : "Start";
    });
  }

  function openRoom(key) {
    const item = destinations[key];
    if (!item) return;
    roomLabel.textContent = item.label;
    roomContent.className = "commons-room-content";
    roomContent.innerHTML = '<span class="commons-kicker">'+item.label+'</span><h3>'+item.title+'</h3><p>'+item.intro+'</p>'+item.body;
    room.hidden = false;
    room.scrollIntoView({behavior:"smooth",block:"start"});
    if (key === "canvas") setupCanvas();
  }

  document.querySelectorAll("[data-commons-open]").forEach(button => {
    button.addEventListener("click", () => openRoom(button.dataset.commonsOpen));
  });
  $("commonsBack")?.addEventListener("click", () => {
    room.hidden = true;
    $("commonsDestinations")?.scrollIntoView({behavior:"smooth",block:"start"});
  });

  const curiosityPrompts = {
    imagine: [
      "Imagine the Commons had a secret room that appeared only once a year. What would be inside—and what would visitors have to do to find it?",
      "Invent a mascot for The Commons. Give it a name, one unusual talent, and a tiny flaw.",
      "Design a festival that celebrates something ordinary, like rainy afternoons or midnight snacks."
    ],
    make: [
      "Create a three-color identity for the Welcome Pavilion: one welcoming color, one surprising accent, and one readable text color.",
      "Sketch a tiny emblem using only three shapes. What story does it tell about belonging?",
      "Invent a festival keepsake that is useful, beautiful, and small enough to fit in a pocket."
    ],
    explore: [
      "Choose a dome atmosphere and imagine what sound belongs there. Is it rain on glass, distant waves, or a soft night breeze?",
      "Find a pattern in the Living Canvas: make a repeating shape, a hidden initial, or a tiny constellation.",
      "Pick one corner of the Makers' Hall and imagine the detail that would make a first-time visitor smile."
    ]
  };
  document.addEventListener("click", event => {
    const mission = event.target.closest("[data-commons-mission]");
    if (mission) {
      const target = mission.dataset.commonsMission;
      openRoom(target);
      const item = document.querySelector('[data-mission-item="'+target+'"]');
      const status = item?.querySelector(".commons-mission-status");
      if (status && !missionState[target]) status.textContent = "In progress · make your choice";
    }
    const quest = event.target.closest("[data-commons-quest]");
    if (quest) {
      const options = curiosityPrompts[quest.dataset.commonsQuest] || [];
      const prompt = options[Math.floor(Math.random() * options.length)];
      const result = $("commonsQuestResult");
      if (result) result.textContent = prompt + " ✦";
      document.querySelectorAll("[data-commons-quest]").forEach(button => button.setAttribute("aria-pressed", String(button === quest)));
    }
    if (event.target.closest("#commonsSkillDone")) {
      $("commonsSkillFeedback").textContent = "Practice marked complete for this visit. Your account XP and stars were not changed.";
    }
    const maker = event.target.closest("[data-maker]");
    if (maker) {
      const names = {arch:"An arched entrance",garden:"A planted garden bed",lantern:"A hanging lantern"};
      const feedback = $("commonsMakerFeedback");
      const preview = $("commonsMakerPreview");
      if (feedback) feedback.textContent = names[maker.dataset.maker] + " selected. This is a visual contribution preview only.";
      if (preview) preview.innerHTML = "<strong>Welcome Pavilion · Your design choice</strong><p>"+names[maker.dataset.maker]+" has been added to this preview. The entrance is taking shape.</p>";
      updateMission("makers");
    }
    const skill = event.target.closest("[data-skill]");
    if (skill) {
      document.querySelectorAll(".commons-skill").forEach(x => x.classList.toggle("active", x === skill));
      const lessons = {
        visual:["Workshop · Visual composition","Exercise: imagine a poster with one headline, one image, and one button. Place the headline first, then leave enough empty space around the image so the message has room to breathe."],
        writing:["Workshop · Micro-copy writing","Exercise: write a button label for a page where someone saves a draft. Keep it clear, specific, and under four words. Avoid vague labels like “Submit”."],
        design:["Workshop · Color pairing","Exercise: choose one main color, one supporting color, and one high-contrast text color. Make sure the text remains readable on both light and dark surfaces."]
      };
      const lesson = lessons[skill.dataset.skill];
      $("commonsSkillLesson").innerHTML = "<strong>"+lesson[0]+"</strong><p>"+lesson[1]+"</p>";
      $("commonsSkillFeedback").textContent = "Workshop selected. Try the exercise, then mark your practice complete.";
    }
    const ev = event.target.closest("[data-event]");
    if (ev) {
      ev.textContent = "Place noted ✓";
      ev.disabled = true;
      $("commonsFestivalFeedback").textContent = "Your interest is shown in this session preview. Shared RSVPs will be connected when event storage is added.";
    }
    const scene = event.target.closest("[data-scene]");
    if (scene) {
      const details = {
        aurora:["Aurora Drift","Soft ribbons of light move across a deep evening sky."],
        garden:["Sunlit Conservatory","Warm sunlight settles across a glass room filled with greenery."],
        ocean:["Blue Hour","A calm blue horizon glows beneath a wide, quiet sky."],
        twilight:["Twilight Atrium","A quiet vaulted space beneath a sky of drifting lights."]
      }[scene.dataset.scene];
      $("commonsDomeScene").dataset.scene = scene.dataset.scene;
      $("commonsDomeTitle").textContent = details[0];
      $("commonsDomeCopy").textContent = details[1];\n      updateMission("dome");
    }
  });

  let selectedColor = "#9b7bc5";
  function setupCanvas() {
    const grid = $("commonsCanvasGrid");
    if (!grid || grid.dataset.ready) return;
    grid.dataset.ready = "1";
    for (let i=0;i<64;i++) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "commons-canvas-cell";
      cell.setAttribute("aria-label","Mural tile "+(i+1));
      cell.addEventListener("click", () => {
        cell.style.background = selectedColor;
        $("commonsCanvasFeedback").textContent = "Tile "+(i+1)+" updated. Your signature pattern is taking shape.";
        updateMission("canvas");
      });
      grid.appendChild(cell);
    }
    $("commonsPalette")?.addEventListener("click", event => {
      const swatch = event.target.closest("[data-color]");
      if (!swatch) return;
      selectedColor = swatch.dataset.color;
      document.querySelectorAll(".commons-swatch").forEach(x => x.classList.toggle("active", x === swatch));
    });
    $("commonsCanvasClear")?.addEventListener("click", () => {
      grid.querySelectorAll(".commons-canvas-cell").forEach(cell => cell.style.background = "");
      $("commonsCanvasFeedback").textContent = "Your local mural preview has been cleared.";
    });
  }

  (async () => {
    const supabase = await waitForClient();
    if (!supabase) {
      setAccess("Membership check unavailable", "The account connection did not finish loading. Please refresh and try again.");
      return;
    }
    if (supabase.auth?.onAuthStateChange) {
      supabase.auth.onAuthStateChange(() => setTimeout(() => checkMembership(supabase), 0));
    }
    await checkMembership(supabase);
  })();
})();