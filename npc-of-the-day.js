(() => {
  "use strict";

  const NPCS = [
    {
      id: "lumi",
      name: "Lumi",
      emoji: "✨",
      title: "The Little Star Spirit",
      personality: "Shy, sweet, and curious",
      greeting: "Oh! You came back. I was hoping you would.",
      talk: [
        "I like watching the stars. They make the night feel less lonely.",
        "Sometimes I wish I could collect all the happy moments in the world.",
        "Do you think stars make wishes too?"
      ],
      ask: [
        "My favorite color? A soft lavender, like the sky just before sunset.",
        "A secret? I sometimes practice saying hello before meeting someone.",
        "I think everyone deserves a little sparkle in their day."
      ],
      goodbye: "Take care, okay? I'll be right here when you return. ✨"
    },
    {
      id: "bibi",
      name: "Bibi",
      emoji: "🐸",
      title: "The Chaotic Frog",
      personality: "Playful, nosy, and full of nonsense",
      greeting: "I have news. Actually, I have no news. But sit down.",
      talk: [
        "I saw someone talking to a plant earlier. Honestly? Same.",
        "Do you ever just want to disappear and reappear with snacks?",
        "Today's agenda: absolutely nothing. Very productive."
      ],
      ask: [
        "My favorite hobby is minding everyone's business. Respectfully.",
        "A secret? I once forgot why I entered a room. I was outside.",
        "I would win a staring contest against a fish. Probably."
      ],
      goodbye: "BYEEE! Don't forget to bring me imaginary snacks next time!"
    },
    {
      id: "momo",
      name: "Momo",
      emoji: "👻",
      title: "The Dramatic Ghost",
      personality: "Theatrical, emotional, and affectionate",
      greeting: "I have been waiting dramatically for you.",
      talk: [
        "The wind blew today. I took it personally.",
        "Sometimes I float around just to make an entrance.",
        "I deserve an award for being this mysterious."
      ],
      ask: [
        "My biggest fear? Being ignored during a dramatic monologue.",
        "A secret? I still get scared of my own reflection.",
        "I once haunted a refrigerator because I wanted a midnight snack."
      ],
      goodbye: "Farewell, my dearest visitor! Until our next dramatic encounter!"
    },
    {
      id: "pochi",
      name: "Pochi",
      emoji: "🐱",
      title: "The Sleepy Cat",
      personality: "Laid-back, sleepy, and unexpectedly wise",
      greeting: "My advice? Take a nap. Then take another.",
      talk: [
        "I found the sunniest spot in the whole Tambayanverse. It's mine.",
        "You look like you could use a little rest.",
        "I don't chase dreams. I sleep until they come to me."
      ],
      ask: [
        "My favorite food? Anything. I am not picky. Actually, I am.",
        "A secret? I pretend not to hear people when I'm comfortable.",
        "The secret to happiness is a warm blanket and zero responsibilities."
      ],
      goodbye: "Mrrp. Go have a good day. I shall return to my nap."
    },
    {
      id: "nubi",
      name: "Nubi",
      emoji: "☁️",
      title: "The Cheerful Cloud",
      personality: "Optimistic, gentle, and encouraging",
      greeting: "It's Friday! Even the clouds are celebrating!",
      talk: [
        "I hope something unexpectedly nice happens to you today.",
        "Even cloudy days have their own kind of beauty.",
        "I collect little moments that make people smile."
      ],
      ask: [
        "My favorite weather? The kind that makes everyone feel cozy.",
        "A secret? I sometimes make heart-shaped clouds for people.",
        "If I could give you anything, it would be a worry-free afternoon."
      ],
      goodbye: "Float gently through your day! Sending you a little sunshine!"
    },
    {
      id: "ruru",
      name: "Ruru",
      emoji: "🦝",
      title: "The Curious Collector",
      personality: "Observant, clever, and a little mischievous",
      greeting: "I found something interesting. Want to hear?",
      talk: [
        "Every little object has a story. I like finding them.",
        "I once spent an entire afternoon looking for a button.",
        "The best discoveries happen when you're not looking for them."
      ],
      ask: [
        "My collection? Shiny things, old notes, and forgotten treasures.",
        "A secret? I know where the best hiding spots are.",
        "I think curiosity is the best kind of adventure."
      ],
      goodbye: "Keep your eyes open! You never know what you'll discover."
    },
    {
      id: "yuki",
      name: "Yuki",
      emoji: "🌙",
      title: "The Moon Bunny",
      personality: "Gentle, thoughtful, and dreamy",
      greeting: "Before the new week begins, how was your heart this week?",
      talk: [
        "You don't have to have everything figured out tonight.",
        "I think quiet moments can be just as meaningful as loud ones.",
        "Rest is not wasted time. Even the moon has phases."
      ],
      ask: [
        "My favorite place? Somewhere peaceful, under the moonlight.",
        "A secret? I make little wishes for everyone I meet.",
        "I believe tomorrow deserves a chance, no matter how today went."
      ],
      goodbye: "Sleep peacefully, little wanderer. The moon will keep you company."
    },
    {
      id: "tavi", name: "Tavi", emoji: "📚", title: "The Study Buddy",
      personality: "Patient, curious, and quietly competitive",
      greeting: "Got a subject to tackle? Let's make it less intimidating.",
      talk: ["Small study sessions add up faster than you think.", "Try explaining a topic in your own words. That's how you find the gaps."],
      ask: ["My trick? I turn big chapters into tiny questions.", "I celebrate understanding one thing properly, not rushing ten things."],
      goodbye: "One page, one problem, one step. You've got this."
    },
    {
      id: "kiko", name: "Kiko", emoji: "🧺", title: "The Little Organizer",
      personality: "Neat, practical, and fond of clear spaces",
      greeting: "Let's give those scattered thoughts somewhere to go.",
      talk: ["A list is useful when it helps you decide what matters.", "You don't need to organize everything. Start with one corner."],
      ask: ["I sort things into now, later, and let go.", "My favorite tool is a tiny checklist."],
      goodbye: "A little order can make room for a lot of breathing space."
    },
    {
      id: "sora", name: "Sora", emoji: "🪁", title: "The Idea Architect",
      personality: "Inventive, imaginative, and encouraging",
      greeting: "Tell me the idea that's been floating around your head.",
      talk: ["An idea becomes real when you give it a first step.", "Messy drafts are allowed. They're how good plans begin."],
      ask: ["I start with what, why, and what happens next.", "Keep the first version small enough to actually finish."],
      goodbye: "Go make a little room for that idea to grow."
    },
    {
      id: "pippa", name: "Pippa", emoji: "⏳", title: "The Timekeeper",
      personality: "Cheerful, focused, and gently firm",
      greeting: "Ready for a little focus sprint? I'll keep an eye on the clock.",
      talk: ["Pick one task before you start the timer.", "A real break is part of a good work session."],
      ask: ["I like short sprints with a clear finish line.", "Put distractions somewhere out of reach for a while."],
      goodbye: "Time well spent is better than time perfectly planned."
    },
    {
      id: "remy", name: "Remy", emoji: "🧭", title: "The Curious Researcher",
      personality: "Inquisitive, thoughtful, and detail-loving",
      greeting: "What have you been curious about lately?",
      talk: ["Write down what you know before searching for what you don't.", "Good questions make learning easier."],
      ask: ["I keep a question, a few findings, and a source note.", "Curiosity is useful when you follow it somewhere."],
      goodbye: "Keep asking good questions. They open interesting doors."
    },
    {
      id: "olli", name: "Olli", emoji: "🌱", title: "The Goal Gardener",
      personality: "Steady, patient, and quietly determined",
      greeting: "What are we growing little by little?",
      talk: ["A goal needs a next action, not just a deadline.", "Progress is easier to see when you mark the small milestones."],
      ask: ["I water goals with consistency, not pressure.", "Try choosing one milestone you can reach this week."],
      goodbye: "Keep tending to it. Growth doesn't need to be loud."
    },
    {
      id: "aki", name: "Aki", emoji: "🎯", title: "The Challenge Maker",
      personality: "Energetic, resourceful, and playful",
      greeting: "Want a small challenge that leaves you with something done?",
      talk: ["A useful challenge should end with a real result.", "Make it small enough to finish today."],
      ask: ["I like challenges that teach a skill or clear a task.", "You can make progress without turning everything into a competition."],
      goodbye: "Go finish one tiny challenge. I'll be cheering."
    }
  ];
   window.tambayanNPCs = NPCS.map(npc => ({ id: npc.id, name: npc.name, emoji: npc.emoji, title: npc.title, personality: npc.personality }));

  const RARE_DIALOGUE = {
    lumi: [
      "A little secret? I saved a special sparkle just for you. ✨",
      "Sometimes, I make a wish that you'll have a wonderful day."
    ],
    bibi: [
      "Psst! You're my favorite person to bother today. 🐸",
      "I wasn't supposed to tell you this, but I hid snacks somewhere."
    ],
    momo: [
      "Wait... you can see me? I thought I was being mysterious.",
      "I'll tell you a secret, but you must gasp dramatically first!"
    ],
    pochi: [
      "Psst... I saved the warmest sleeping spot for you. 🐱",
      "You're one of the few people I'd wake up for. Don't tell anyone."
    ],
    nubi: [
      "I made a tiny heart-shaped cloud just for you. ☁️",
      "I hope you know that your presence makes this place brighter."
    ],
    ruru: [
      "I found a shiny little treasure. I was going to keep it, but I thought of you.",
      "You're officially on my list of trusted treasure hunters. 🦝"
    ],
    yuki: [
      "I made a little wish for you under the moonlight. 🌙",
      "Even on your quietest days, you are worth celebrating."
    ]
  };
  function getManilaDay() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila", year: "numeric", month: "numeric", day: "numeric"
    }).formatToParts(new Date());
    const part = key => Number(parts.find(item => item.type === key)?.value || 1);
    const year = part("year"), month = part("month"), day = part("day");
    const dayOfYear = Math.floor((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000);
    return dayOfYear % NPCS.length;
  }

  function addStyles() {
    if (document.getElementById("npcOfDayStyles")) return;

    const style = document.createElement("style");
    style.id = "npcOfDayStyles";

  style.textContent = `
  .npc-day-card {
    margin-top: 14px;
  }

  .npc-day-profile {
    padding: 20px 16px;
    border: 1px solid rgba(215, 165, 255, .55);
    border-radius: 20px;
    background: linear-gradient(
      145deg,
      rgba(174, 132, 230, .20),
      rgba(120, 95, 180, .10)
    );
    text-align: center;
    box-shadow: 0 8px 24px rgba(100, 65, 150, .12);
  }

  .npc-day-avatar {
    width: 100px;
    height: 100px;
    display: grid;
    place-items: center;
    margin: 0 auto 12px;
    border: 1px solid rgba(230, 200, 255, .65);
    border-radius: 50%;
    background: radial-gradient(
      circle,
      rgba(235, 210, 255, .35),
      rgba(160, 120, 210, .18)
    );
    box-shadow: 0 0 22px rgba(200, 155, 255, .22);
    font-size: 3.5rem;
  }

  .npc-day-name {
    margin: 6px 0;
    font-size: 1.5rem;
    font-weight: 800;
  }

  .npc-day-title {
    margin: 4px 0;
    font-weight: 600;
  }

  .npc-day-personality {
    margin: 6px 0 0;
    font-size: .9rem;
    opacity: .75;
  }

  .npc-day-dialogue {
    min-height: 76px;
    display: grid;
    place-items: center;
    margin: 14px 0;
    padding: 16px;
    border: 1px solid rgba(215, 165, 255, .22);
    border-radius: 16px;
    background: rgba(160, 120, 210, .10);
    line-height: 1.65;
    text-align: center;
  }

  .npc-day-choices {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .npc-day-choice {
    min-width: 0;
    padding: 11px 5px;
    border-radius: 12px;
    white-space: normal;
    line-height: 1.35;
  }

  .npc-episode-progress{margin:4px 0 0;font-size:.82rem;font-weight:800;color:var(--accent,#9b76cf)}
  .npc-episode-clues{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}
  .npc-episode-clue{display:grid;gap:5px;min-width:0;min-height:100px;padding:10px 7px;border:1px solid rgba(190,155,225,.45);border-radius:13px;background:rgba(155,115,200,.12);color:inherit;text-align:center;cursor:pointer}
  .npc-episode-clue>span{font-size:24px}.npc-episode-clue strong{font-size:12px;overflow-wrap:anywhere}.npc-episode-clue small{font-size:10px;opacity:.75}
  .npc-episode-clue.is-found{border-color:#7ebd9b;background:rgba(95,175,130,.16)}
  .npc-episode-evidence{display:grid;gap:6px;width:100%;padding:10px;border:1px solid rgba(190,155,225,.25);border-radius:12px;background:rgba(120,90,160,.08);font-size:12px;line-height:1.5;text-align:left}
  .npc-episode-evidence p{margin:0}.npc-episode-decision-title{padding-top:7px;font-weight:900;color:var(--accent,#9b76cf)}
  .npc-episode-ending{grid-column:1/-1;text-align:left}
  @media(max-width:420px){.npc-episode-clues{grid-template-columns:1fr}.npc-episode-clue{grid-template-columns:32px 1fr;align-items:center;min-height:0;text-align:left}.npc-episode-clue>span{grid-row:span 2}.npc-episode-clue small{grid-column:2}}
  .npc-day-note {
    margin-top: 12px;
    font-size: .8rem;
    opacity: .65;
    text-align: center;
  }
`;

    document.head.appendChild(style);
  }

  function setupNPC() {
    const card = document.getElementById("loungeCastHost");
    if (!card || card.dataset.npcReady === "true") return;
    card.dataset.npcReady = "true";
    addStyles();

    const npc = NPCS[getManilaDay()];

const todayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila"
}).format(new Date());

const visitKey = `tambayan_npc_visit_${todayKey}_${npc.id}`;

let isReturningVisitor = false;

try {
  isReturningVisitor = localStorage.getItem(visitKey) === "visited";
  localStorage.setItem(visitKey, "visited");
} catch (error) {
  console.warn("NPC visit tracking unavailable:", error);
}
    const container = document.createElement("div");
    container.className = "npc-day-card";

    const profile = document.createElement("div");
    profile.className = "npc-day-profile";

    const avatar = document.createElement("div");
    avatar.className = "npc-day-avatar";
    avatar.textContent = npc.emoji;

    const name = document.createElement("h4");
    name.className = "npc-day-name";
    name.textContent = npc.name;

    const title = document.createElement("p");
    title.className = "npc-day-title";
    title.textContent = npc.title;

    const personality = document.createElement("p");
    personality.className = "npc-day-personality";
    personality.textContent = npc.personality;

    profile.append(avatar, name, title, personality);

    const dialogue = document.createElement("div");
    dialogue.className = "npc-day-dialogue";
    dialogue.setAttribute("role", "status");
    dialogue.setAttribute("aria-live", "polite");
    dialogue.textContent = isReturningVisitor
  ? `You're back! ${npc.name} is happy to see you again. 💜`
  : npc.greeting;

    const choices = document.createElement("div");
    choices.className = "npc-day-choices";

    const note = document.createElement("p");
    note.className = "npc-day-note";
    note.textContent = "A new visitor and a new mystery rotate daily · progress is saved to your account.";

    function showRandom(lines) {
  const rareLines = RARE_DIALOGUE[npc.id] || [];
  const isRare = Math.random() < 0.12;

  if (isRare && rareLines.length > 0) {
    const index = Math.floor(Math.random() * rareLines.length);
    dialogue.textContent = `🌟 Rare moment! ${rareLines[index]}`;
    return;
  }

  const index = Math.floor(Math.random() * lines.length);
  dialogue.textContent = lines[index];
}

    function getStoryMemory() {
      try {
        const progress = window.tambayanProgress?.getNPCWorkshop?.() || {};
        const notes = Array.isArray(progress.notes) ? progress.notes : [];
        return notes.find(item => item && item.kind === "npc-story-memory" && item.npcId === npc.id) || {
          kind: "npc-story-memory", npcId: npc.id, title: npc.name, affinity: 0, chapter: 1, lastDay: "", choices: []
        };
      } catch (_) { return { kind: "npc-story-memory", npcId: npc.id, title: npc.name, affinity: 0, chapter: 1, lastDay: "", choices: [] }; }
    }
    function saveStoryMemory(memory) {
      try {
        const progress = window.tambayanProgress?.getNPCWorkshop?.() || {};
        const notes = Array.isArray(progress.notes) ? progress.notes.slice() : [];
        const index = notes.findIndex(item => item && item.kind === "npc-story-memory" && item.npcId === npc.id);
        if (index >= 0) notes[index] = memory; else notes.unshift(memory);
        progress.notes = notes.slice(0, 50);
        window.tambayanProgress?.setNPCWorkshop?.(progress);
      } catch (error) { console.warn("NPC story progress could not be saved:", error); }
    }
    function showStory() {
      const memory = getStoryMemory();
      const cases = {
        lumi: { title:"The Star That Went Missing", intro:"A tiny star has fallen into the Lounge's wishing fountain. It was glowing a moment ago. Now only a ripple remains.", clues:[
          ["✨","Silver dust","A trail of silver dust leads away from the fountain, but stops beside a dry flowerpot.","The star did not fall into the water. Someone carefully carried it away."],
          ["🎀","A damp ribbon","A lavender ribbon is caught on the fountain's edge. It smells faintly of moonflowers.","The ribbon belongs to someone who visits the garden after sunset."],
          ["🐾","Tiny footprints","Three tiny prints circle the flowerpot, then turn toward the quiet reading nook.","Whoever took the star wanted to keep it safe, not hide it."]
        ]},
        bibi: { title:"The Case of the Missing Snacks", intro:"THREE SNACKS. GONE. Bibi has declared a full investigation and appointed you lead detective.", clues:[
          ["🍪","The crumb trail","A trail of cookie crumbs leads away from the snack table and stops near the sofa.","The thief was eating while walking. Not exactly a professional criminal."],
          ["🥬","The suspicious vegetable","A tiny lettuce leaf is tucked under the table. Bibi insists vegetables are not part of the snack menu.","Someone tried to cover the crumbs with a healthy snack. Very suspicious."],
          ["🐾","The tiny muddy print","A small muddy footprint points toward the blanket fort. It is much too small for Bibi's boots.","The culprit is probably hiding nearby—and may be embarrassed."]
        ]},
        momo: { title:"The Envelope That Wrote Back", intro:"A sealed envelope appeared on the empty stage. It is addressed to Momo, but the handwriting looks exactly like their own.", clues:[
          ["🖋️","The ink blot","The ink is still fresh, but the pen used is one Momo lost last month.","Someone has been using Momo's old things."],
          ["📜","The torn corner","A tiny piece of paper reads: 'You already know the answer.'","This letter may be a reminder, not a warning."],
          ["🌬️","The cold draft","A cold breeze slips through a locked backstage door.","Something—or someone—has been visiting the stage after hours."]
        ]},
        pochi: { title:"The Blanket Fort Mystery", intro:"Pochi found a warm, empty blanket fort with a note inside: 'Reserved for someone who needs a quiet place.'", clues:[
          ["🧶","A loose thread","The thread matches the soft blue blanket Pochi keeps folded nearby.","Pochi helped build the fort, but did not finish it alone."],
          ["☕","A warm cup","A cup of cocoa is still warm beside the entrance.","The visitor left only moments ago."],
          ["💌","A folded note","The note says, 'You can rest here. No explanation needed.'","This was made as a kindness for someone having a difficult day."]
        ]},
        nubi: { title:"The Cloud That Wouldn't Rain", intro:"A little cloud over the Lounge refuses to rain. Nubi thinks it is carrying a secret it cannot say out loud.", clues:[
          ["💧","A floating raindrop","One drop is trapped inside a tiny bubble.","The cloud has been holding back tears, not weather."],
          ["🌈","A faint rainbow","A small rainbow appears whenever someone nearby smiles.","The cloud reacts to kindness."],
          ["📝","A damp message","The message reads: 'I don't want to make anyone sad.'","Nubi is worried that sharing feelings will burden others."]
        ]},
        ruru: { title:"The Key With No Lock", intro:"A shiny key appeared in Ruru's collection. Neither of you knows what it opens, but it feels oddly familiar.", clues:[
          ["🔑","Scratches on the key","The scratches form three tiny stars.","The key has been handled many times."],
          ["📦","A dusty box","A small box sits behind the display shelf. Its lock is shaped like a star.","The key may belong to something Ruru forgot about."],
          ["🧵","A familiar thread","A thread tied to the key matches an old friendship bracelet.","This is a keepsake, not a treasure to sell."]
        ]},
        yuki: { title:"The Wish Without a Name", intro:"A moon-shaped paper boat drifts through the garden pond, carrying a wish with no name attached.", clues:[
          ["🌙","The paper moon","The paper is folded from an old community event flyer.","The wish may have been written during a gathering."],
          ["💜","The purple ink","The handwriting says, 'I hope I find a place where I belong.'","The writer is asking for connection."],
          ["🌸","A floating petal","A flower petal from the garden rests inside the boat.","The wish came from someone who visits this garden often."]
        ]},
        tavi: { title:"The Page That Kept Changing", intro:"A book in the Lounge library has one page that keeps rewriting itself. Tavi wants to solve the pattern.", clues:[
          ["📖","The changing sentence","The page repeats: 'Start with what you know.'","The message is a clue about how to solve the puzzle."],
          ["🔢","The margin numbers","The numbers match the order of books on the shelf.","The answer is hidden in the library arrangement."],
          ["✏️","The pencil mark","A tiny mark points to a book about asking for help.","The mystery may be a lesson someone left for themselves."]
        ]},
        kiko: { title:"The Lounge's Secret Message", intro:"Someone rearranged every object in the Lounge into a message. Kiko is determined to decode it without moving anything.", clues:[
          ["🧸","The plush toy","It faces the window, not the room.","The objects are pointing somewhere."],
          ["🕯️","The little lamp","Its light falls on three letters: T, H, A.","The message is being revealed in pieces."],
          ["🗒️","The final note","The remaining letters spell 'THANK YOU'.","Someone wanted to express gratitude quietly."]
        ]},
        sora: { title:"The Missing Piece of the Map", intro:"A strange idea sketch appeared on Sora's worktable. The final piece is missing, and the drawing seems to point somewhere.", clues:[
          ["🖍️","The color swatch","The swatch matches the mural near the Lounge entrance.","The sketch is connected to a familiar place."],
          ["📐","The folded ruler","Its measurements match the empty wall beside the community board.","The missing piece may be meant to be built, not found."],
          ["🪁","The kite string","A string leads to a rolled-up plan behind the table.","Sora has been planning a surprise for everyone."]
        ]},
        pippa: { title:"The Missing Minute", intro:"The Lounge clock stops for exactly one minute every hour. Pippa suspects someone is hiding a message in the pauses.", clues:[
          ["⏰","The stopped clock","The hands pause at the same minute every time.","The pause is deliberate."],
          ["🔔","The quiet bell","The bell rings softly just before the clock stops.","There is a signal hidden in the sound."],
          ["📅","The marked calendar","A tiny star appears on every date with a special memory.","The missing minute is a reminder to pause and appreciate the day."]
        ]},
        remy: { title:"Three Clues, One Truth", intro:"Remy found three clues that contradict each other. One is true, one is misleading, and one was planted as a joke.", clues:[
          ["🧾","The receipt","It lists an item that was never sold in the Lounge.","Someone planted false evidence."],
          ["🪶","The feather","It matches a decoration near the open window.","This clue is real, but it may not explain the mystery."],
          ["🔍","The tiny scratch","It appears on the lock that was supposedly never opened.","The scratch is the strongest evidence."]
        ]},
        olli: { title:"The Seed That Sprouted Overnight", intro:"A mysterious seed has sprouted in the Community Garden. Olli wants to find out what kind of care it needs.", clues:[
          ["🌱","The first leaf","It turns toward the shared garden path.","The plant responds to people passing by."],
          ["💧","The water mark","The soil was watered by several different watering cans.","Many people have cared for it."],
          ["🪴","The empty pot","A note says, 'Let everyone help it grow.'","The plant is a symbol of shared care."]
        ]},
        aki: { title:"The Challenge With No Instructions", intro:"A challenge card appeared with no instructions—only a symbol and the words: 'Make the impossible practical.'", clues:[
          ["🎯","The target symbol","It is made of several small circles, not one big target.","The challenge can be broken into smaller steps."],
          ["🧩","The puzzle piece","It fits a much larger picture on the wall.","No one has to solve the whole thing alone."],
          ["🗒️","The blank checklist","The first box says, 'Choose one small beginning.'","The challenge is about starting, not being perfect."]
        ]}
      };
      const episode = cases[npc.id] || cases.bibi;
      if (memory.lastEpisodeDay === todayKey) {
        dialogue.textContent = "🏁 You and " + npc.name + " already finished today's episode: " + (memory.lastEnding || "A new memory together") + ".\n\nYour bond: " + memory.affinity + " · Chapter " + memory.chapter + ". Come back for the next encounter.";
        choices.replaceChildren();
        const replay = document.createElement("button");
        replay.type = "button"; replay.className = "small-btn npc-day-choice"; replay.textContent = "Back to character";
        replay.addEventListener("click", () => { dialogue.textContent = npc.greeting; renderActions(); });
        choices.appendChild(replay);
        return;
      }
      dialogue.textContent = "🎬 " + episode.title + "\n\n" + episode.intro + "\n\nInvestigate all three clues to unlock the final decision.";
      choices.replaceChildren();
      const progress = document.createElement("p");
      progress.className = "npc-episode-progress";
      progress.textContent = "Evidence found: 0 / 3";
      choices.appendChild(progress);
      const clueGrid = document.createElement("div");
      clueGrid.className = "npc-episode-clues";
      choices.appendChild(clueGrid);
      const evidence = document.createElement("div");
      evidence.className = "npc-episode-evidence";
      evidence.textContent = "Your evidence notebook is empty. Tap an item to inspect it.";
      choices.appendChild(evidence);
      const endings = [
        { label:"💜 Be honest and return what you found", ending:"The Kind-Hearted Ending", reply:"You choose kindness. " + npc.name + " smiles as the clues finally make sense, and the mystery ends with a heartfelt surprise.", bond:2 },
        { label:"🕵️ Set a clever little trap", ending:"The Detective Ending", reply:"Your plan works! The culprit is caught in the act, and " + npc.name + " cannot stop laughing at how neatly everything came together.", bond:2 },
        { label:"🤫 Keep the secret between you", ending:"The Secret-Keeper Ending", reply:npc.name + " understands why you chose discretion. Some mysteries are best resolved gently, away from an audience.", bond:3 }
      ];
      const found = new Set();
      episode.clues.forEach((clue, clueIndex) => {
        const button = document.createElement("button");
        button.type = "button"; button.className = "npc-episode-clue";
        const emoji = document.createElement("span"); emoji.textContent = clue[0];
        const label = document.createElement("strong"); label.textContent = clue[1];
        const hint = document.createElement("small"); hint.textContent = "Tap to inspect";
        button.append(emoji,label,hint);
        button.addEventListener("click", () => {
          if (found.has(clueIndex)) return;
          found.add(clueIndex);
          button.classList.add("is-found");
          hint.textContent = "Clue collected ✓";
          progress.textContent = "Evidence found: " + found.size + " / 3";
          const line = document.createElement("p");
          line.textContent = clue[1] + ": " + clue[3];
          evidence.appendChild(line);
          if (found.size === 3) {
            const prompt = document.createElement("p");
            prompt.className = "npc-episode-decision-title";
            prompt.textContent = "All clues collected. What should you do?";
            evidence.appendChild(prompt);
            endings.forEach(option => {
              const choice = document.createElement("button");
              choice.type = "button"; choice.className = "small-btn npc-day-choice npc-episode-ending"; choice.textContent = option.label;
              choice.addEventListener("click", () => {
                const latest = getStoryMemory();
                if (latest.lastEpisodeDay === todayKey) return;
                latest.affinity = Math.max(0, Number(latest.affinity) || 0) + option.bond;
                latest.lastEpisodeDay = todayKey;
                latest.chapter = Math.max(1, Number(latest.chapter) || 1) + 1;
                latest.lastEnding = option.ending;
                latest.choices = Array.isArray(latest.choices) ? latest.choices.slice(-19) : [];
                latest.choices.push({ day:todayKey, episode:episode.title, ending:option.ending, evidence:Array.from(found) });
                const secrets = {
                  lumi:"I keep one tiny star for the people who make this place feel less lonely.",
                  bibi:"I pretend everything is a joke when I am nervous. You make that easier.",
                  momo:"The envelope was written by me. It is a message from a braver version of myself.",
                  pochi:"I built the blanket fort for anyone who needs somewhere to rest.",
                  nubi:"Sometimes I hold the rain because I do not want anyone to think it is their fault.",
                  ruru:"The key belongs to a little box of keepsakes from every friend I have made.",
                  yuki:"The wish was for someone to feel at home, wherever they are.",
                  tavi:"The changing page is a lesson I wrote when I was afraid to ask for help.",
                  kiko:"The objects spell 'thank you'. I wanted to say it without making a fuss.",
                  sora:"The missing sketch is a map of a place we have not built yet.",
                  pippa:"The clock pauses so I can enjoy one quiet minute without feeling behind.",
                  remy:"I planted one silly clue. I wanted someone to enjoy solving a mystery with me.",
                  olli:"The seed grows best when people care for the garden together.",
                  aki:"The challenge was about finding a first step, not doing the impossible."
                };
                const revealSecret = latest.affinity >= 6 && latest.secretUnlocked !== true;
                if (revealSecret) latest.secretUnlocked = true;
                saveStoryMemory(latest);
                dialogue.textContent = "🏆 " + option.ending + "\n\n" + option.reply + "\n\n💜 " + npc.name + " bond: " + latest.affinity + " · Chapter " + latest.chapter + (revealSecret ? "\n\n🔐 " + npc.name + "'s secret: " + secrets[npc.id] : "");
                choices.replaceChildren();
                const finish = document.createElement("button");
                finish.type = "button"; finish.className = "small-btn npc-day-choice"; finish.textContent = "Return to " + npc.name;
                finish.addEventListener("click", () => { dialogue.textContent = npc.goodbye; renderActions(); });
                choices.appendChild(finish);
              });
              choices.appendChild(choice);
            });
          }
        });
        clueGrid.appendChild(button);
      });
    }

    const actions = [
      {
        label: "📖 Story",
        run: showStory
      },
      {
        label: "💬 Talk",
        run: () => showRandom(npc.talk)
      },
      {
        label: "❔ Ask",
        run: () => showRandom(npc.ask)
      },
      {
        label: "👋 Goodbye",
        run: () => {
          dialogue.textContent = npc.goodbye;
        }
      }
    ];

    function renderActions() {
      choices.replaceChildren();
      actions.forEach(action => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "small-btn npc-day-choice";
        button.textContent = action.label;
        button.addEventListener("click", action.run);
        choices.appendChild(button);
      });
    }
    renderActions();

    container.append(profile, dialogue, choices, note);

    card.appendChild(container);
  }

  function start() {
    setupNPC();

    const enterButton = document.getElementById("loungeCastEnterBtn");
    const backButton = document.getElementById("loungeCastBackBtn");
    const castHeading = document.getElementById("loungeCast");
    const castExperience = document.getElementById("loungeCastExperience");

    if (enterButton && castHeading && castExperience && !enterButton.dataset.castBound) {
      enterButton.dataset.castBound = "true";
      enterButton.addEventListener("click", () => {
        const loungeHeading = document.getElementById("hangout");
        const loungeLayout = document.querySelector(".hangout-layout");
        if (loungeHeading) loungeHeading.hidden = true;
        if (loungeLayout) loungeLayout.hidden = true;
        castHeading.hidden = false;
        castExperience.hidden = false;
        // The Cast lives after the Lounge in document flow, so scroll to the
        // actual destination instead of the top of the whole website.
        requestAnimationFrame(() => castHeading.scrollIntoView({ behavior: "smooth", block: "start" }));
      });
    }

    if (backButton && castHeading && castExperience && !backButton.dataset.castBound) {
      backButton.dataset.castBound = "true";
      backButton.addEventListener("click", () => {
        castHeading.hidden = true;
        castExperience.hidden = true;
        const lounge = document.getElementById("hangout");
        const loungeLayout = document.querySelector(".hangout-layout");
        if (lounge) lounge.hidden = false;
        if (loungeLayout) loungeLayout.hidden = false;
        if (lounge) lounge.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    // Retry briefly in case the Lounge layout loads after this script.
    let attempts = 0;

    const observer = new MutationObserver(() => {
      setupNPC();

      attempts += 1;

      if (
        document.querySelector('#loungeCastHost[data-npc-ready="true"]') ||
        attempts > 30
      ) {
        observer.disconnect();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    setTimeout(() => observer.disconnect(), 10000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {
      once: true
    });
  } else {
    start();
  }
})();
