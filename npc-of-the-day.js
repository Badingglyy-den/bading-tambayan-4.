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
  const HEART_TALKS = {"lumi":[["A wish you keep quiet","I wish every visitor could see themselves the way the stars see them: already full of light.","I still think that wish is worth keeping. Some wishes take their time.","shy",0],["Your favorite little moment","When the sky turns lavender and someone stays a little longer to watch it with me.","I saved a tiny sparkle from that evening. It reminds me of you.","happy",0],["A secret hope","I want to be brave enough to say hello first, without rehearsing it.","You make practicing feel less scary.","heart",3]],"bibi":[["The real snack ranking","Crunchy snacks win. Unless there's cake. Cake is not a snack; it's a major event.","I have reconsidered. Cake is now its own food group.","playful",0],["A ridiculous confession","I once blamed a missing biscuit on a suspicious-looking spoon. The spoon was innocent.","The spoon and I have settled our differences.","embarrassed",0],["Who gets your trust?","Someone who shares their snacks and doesn't ask me to explain the crumbs.","Fine. You're officially on the snack committee.","happy",3]],"momo":[["Your biggest stage fright","A quiet room after I announce a grand entrance. The silence is devastating.","I may have prepared a backup monologue. And a backup for that.","dramatic",0],["What makes a perfect scene?","A little mystery, a heartfelt pause, and someone who stays for the final act.","You stayed. I shall remember this curtain call.","heart",0],["What do you hide backstage?","A box of old notes from people who laughed at my performances. I kept every one.","Perhaps one day I'll show you the whole collection.","shy",3]],"pochi":[["Your ideal afternoon","A warm patch of sunlight, a soft blanket, and absolutely no urgent plans.","You understand the art of doing less. Excellent.","sleepy",0],["A tiny thing that matters","When someone sits beside me without asking me to be more energetic.","That kind of quiet company is rare. Thank you.","heart",0],["Your secret talent","I can identify the comfiest seat in any room in under five seconds.","I have already picked one out for you.","playful",3]],"nubi":[["What do you do on cloudy days?","I make little cloud shapes that remind people they can begin again tomorrow.","I made one for you. It looks a little like a heart.","happy",0],["What makes you feel brave?","When someone tells the truth about having a hard day. That takes courage.","You don't have to pretend to be sunny with me.","heart",0],["A wish for this place","That nobody here feels they must earn their place by being cheerful all the time.","I'll keep that wish floating above the Lounge.","thoughtful",3]],"ruru":[["Your most treasured find","A tiny paper ticket with a note on the back. I never learned who wrote it.","I keep it safe because unfinished stories are still stories.","thoughtful",0],["Why collect forgotten things?","They remind me that something can be overlooked and still be important.","I suppose that includes people, too.","heart",0],["Your best hiding spot","I could tell you. But then it wouldn't be a very good hiding spot, would it?","All right, one clue: look where the light lands at sunset.","playful",3]],"yuki":[["What do you wish for at night?","That people speak to themselves as gently as they speak to someone they love.","I hope you remember that when the night gets quiet.","heart",0],["Your favorite moon phase","The thin crescent. It reminds me that being unfinished is still being beautiful.","You don't have to be whole all at once.","thoughtful",0],["A thought you rarely share","Sometimes I worry that being gentle makes me easy to overlook.","Thank you for noticing the quiet parts of me.","shy",3]],"tavi":[["How do you handle a difficult subject?","I turn it into one question I can answer, then another. Small pages, not mountains.","You can borrow my question cards whenever you need them.","curious",0],["What makes you proud?","When someone stops saying 'I'm bad at this' and starts asking 'what part can I learn?'","That shift is bigger than any perfect score.","happy",0],["Your hidden competitive side","I keep a private leaderboard of how many confusing things I've made understandable.","You're now my favorite study partner.","playful",3]],"kiko":[["What do you never throw away?","A useful little note, especially if someone took time to write it for me.","I filed yours somewhere safe. Naturally.","heart",0],["How do you reset a messy day?","Clear one surface. Put one thing back. Decide what can wait.","A small clear space can be a kind beginning.","thoughtful",0],["Your organizing secret","I have a box labelled 'things that don't need a box'. It's very full.","Please don't tell the others. I have a reputation.","embarrassed",3]],"sora":[["Where do your ideas come from?","Usually from noticing something ordinary and asking what else it could become.","You just gave me three new ideas by asking that.","curious",0],["What scares you about creating?","That I'll keep polishing the plan and never let the first version exist.","Maybe we can make something imperfect together.","shy",0],["Your biggest dream for the Lounge","A place where every half-formed idea has room to take shape.","I think you belong in that kind of place, too.","happy",3]],"pippa":[["What do you do when time feels short?","I choose one thing that matters and give it a clear beginning and end.","You don't need to race every clock. Some things can wait.","thoughtful",0],["Do you ever take breaks?","Absolutely. A timer that never rests is a very poor timekeeper.","I saved a little pause in the schedule for us.","playful",0],["What are you quietly proud of?","Learning that being dependable doesn't mean saying yes to everything.","You can count on me to remind you of that.","heart",3]],"remy":[["What question are you chasing?","Why do people remember tiny kindnesses for years, even when they forget big events?","I suspect the answer is hidden in the details.","curious",0],["How do you know when research is enough?","When the evidence answers the question and I can explain what remains uncertain.","A good answer leaves room for better questions.","thoughtful",0],["Your most personal discovery","That listening carefully can teach you more than collecting facts.","You asked, then waited. That's a rare skill.","heart",3]],"olli":[["What helps a goal grow?","A small action repeated with care, and enough patience for roots to form.","Your little steps count, even when nobody sees them.","thoughtful",0],["What happens when a plant grows slowly?","I check the soil before blaming the seed. Growth has its own timing.","I hope you give yourself that same kindness.","heart",0],["What are you growing here?","A garden where people can begin again without feeling behind.","There's room for your hopes in it, too.","happy",3]],"aki":[["What makes a challenge worth trying?","When you learn something useful, even if you don't win the first round.","A good attempt gives you something to build on.","playful",0],["Do you ever get nervous?","Of course. I just give the nerves a tiny job and start anyway.","We can be nervous and brave at the same time.","happy",0],["Your secret soft spot","I act like every contest is serious, but I keep every kind note people give me.","This one is going in the special pocket.","embarrassed",3]]};
   window.tambayanNPCs = NPCS.map(npc => ({ id: npc.id, name: npc.name, emoji: npc.emoji, title: npc.title, personality: npc.personality }));
  window.createTambayanNPCPortrait = function(id, className) {
    const character = NPCS.find(item => item.id === id);
    const root = document.createElement("div");
    root.className = "npc-portrait" + (className ? " " + className : "");
    root.dataset.character = id;
    root.setAttribute("role", "img");
    root.setAttribute("aria-label", character ? character.name + " illustrated character" : "Tambayan resident");
    let memory = {};
    try {
      const notes = window.tambayanProgress?.getNPCWorkshop?.()?.notes || [];
      memory = notes.find(item => item && item.kind === "npc-story-memory" && item.npcId === id) || {};
    } catch (_) {}
    const look = memory.equippedLook || "classic";
    const art = {
      lumi:{c:"#f5c85d",d:"#b979d2",skin:"#fff0c7",shape:'<path d="M80 19 93 48 124 36 108 66 139 82 106 96 116 129 83 112 62 139 57 105 23 108 43 79 17 57 53 58Z"/><path d="M54 89Q80 59 107 89L111 120Q81 143 50 120Z" fill="#ffe8a0"/>',extra:'<path d="M49 55Q39 30 67 26Q88 7 105 32Q128 35 115 59" fill="none" stroke="#fff6c9" stroke-width="7" stroke-linecap="round"/><path d="M43 48l-9-9m82 9 10-10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>'},
      bibi:{c:"#77c98b",d:"#31865b",skin:"#b9f0a7",shape:'<path d="M37 76Q23 43 39 29Q55 24 63 52Q80 43 97 52Q106 24 122 30Q139 48 123 78Q137 113 112 133Q80 151 48 132Q24 113 37 76Z"/><ellipse cx="55" cy="64" rx="16" ry="19"/><ellipse cx="105" cy="64" rx="16" ry="19"/>',extra:'<ellipse cx="55" cy="64" rx="8" ry="12" fill="#fff"/><ellipse cx="105" cy="64" rx="8" ry="12" fill="#fff"/><path d="M76 93Q80 101 84 93" fill="none" stroke="#276747" stroke-width="3"/>'},
      momo:{c:"#a99ad9",d:"#5c4c83",skin:"#e7ddff",shape:'<path d="M80 27Q111 28 115 62L125 126Q80 147 35 126L45 62Q49 28 80 27Z"/><path d="M50 57Q39 20 75 20Q108 9 111 52Q94 40 80 48Q65 39 50 57Z"/>',extra:'<path d="M50 96Q35 108 42 127M110 96Q125 108 118 127" fill="none" stroke="#e7ddff" stroke-width="9" stroke-linecap="round"/><path d="M64 102Q80 116 96 102" fill="none" stroke="#5c4c83" stroke-width="3"/>'},
      pochi:{c:"#d7a77e",d:"#93634e",skin:"#ffe2c9",shape:'<path d="M43 63 31 22Q55 23 67 48Q80 40 94 48Q107 22 130 22L117 68Q133 102 112 129Q80 149 48 129Q27 102 43 63Z"/>',extra:'<path d="M43 57 39 34 59 52M117 57l4-23-20 18" fill="#f4b7a4" stroke="#93634e" stroke-width="3"/><path d="M67 94l-8-5m42 5 8-5M73 108q7 7 14 0" stroke="#765047" stroke-width="3" fill="none" stroke-linecap="round"/>'},
      nubi:{c:"#a8b9f3",d:"#6e79bd",skin:"#e4eaff",shape:'<path d="M39 104Q17 99 27 77Q30 58 51 60Q56 30 82 38Q100 22 115 48Q141 46 137 76Q151 103 122 112Q112 136 84 127Q56 142 39 104Z"/><path d="M44 91Q51 72 68 78Q83 61 99 78Q116 72 123 94Q117 119 84 116Q54 123 44 91Z" fill="#dce5ff"/>',extra:'<path d="M48 57Q39 42 54 35M112 47q14-16 24-4" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M72 99q8 9 16 0" stroke="#6677b4" stroke-width="3" fill="none" stroke-linecap="round"/>'},
      ruru:{c:"#b78d72",d:"#694e49",skin:"#f4d4b7",shape:'<path d="M42 70 32 26 65 43Q80 34 96 43L128 26 118 73Q132 111 108 132Q80 148 52 132Q28 111 42 70Z"/>',extra:'<path d="M39 83Q58 65 77 81Q97 65 121 83L112 99Q97 92 80 99Q61 92 47 99Z" fill="#57454c"/><path d="M57 54l-9-13m64 13 9-13" stroke="#f1d4b4" stroke-width="4" stroke-linecap="round"/>'},
      yuki:{c:"#c4d9ef",d:"#758eae",skin:"#f2f7ff",shape:'<path d="M45 62Q37 30 57 22Q74 17 80 51Q87 17 105 22Q124 31 115 64Q135 104 111 130Q80 148 49 130Q25 104 45 62Z"/>',extra:'<path d="M47 52Q37 9 60 18Q74 28 70 52M90 52Q88 26 104 18Q127 9 116 52" fill="#f4f8ff" stroke="#758eae" stroke-width="3"/><path d="M69 105q11 9 22 0" stroke="#758eae" stroke-width="3" fill="none"/>'},
      tavi:{c:"#b8895f",d:"#72513b",skin:"#f5d7aa",shape:'<path d="M39 35Q80 19 121 35L115 130Q80 142 45 130Z"/><path d="M48 45Q80 30 112 45L108 121Q80 132 52 121Z" fill="#f9e9c8"/>',extra:'<path d="M80 40V128" stroke="#b8895f" stroke-width="4"/><path d="M91 53l18 18-18 18" fill="none" stroke="#d28b58" stroke-width="4"/><path d="M61 76h12m-12 12h12" stroke="#a58a69" stroke-width="3"/>'},
      kiko:{c:"#d2a66f",d:"#8a603e",skin:"#f4d5a5",shape:'<path d="M42 51Q80 28 118 51L125 120Q80 143 35 120Z"/><path d="M35 66Q80 39 125 66" fill="none" stroke="#8a603e" stroke-width="8"/>',extra:'<path d="M43 80h74M40 97h80M45 114h70" stroke="#fff0ca" stroke-width="5"/><path d="M60 50q20-22 40 0" fill="none" stroke="#8a603e" stroke-width="5"/>'},
      sora:{c:"#72b9df",d:"#426eaa",skin:"#d7f1ff",shape:'<path d="M80 22 132 78 80 137 28 78Z"/><path d="M80 22V137M28 78h104" stroke="#e5f8ff" stroke-width="3"/>',extra:'<path d="M80 22 80 137" stroke="#426eaa" stroke-width="3"/><path d="M53 78q27-22 54 0-27 22-54 0Z" fill="#e8f8ff"/><path d="M80 137q-8 13-20 17" fill="none" stroke="#426eaa" stroke-width="4"/>'},
      pippa:{c:"#e8a1bd",d:"#a65f86",skin:"#ffe0eb",shape:'<path d="M63 28Q80 18 97 28L92 58Q119 73 112 111Q105 139 80 137Q55 139 48 111Q41 73 68 58Z"/>',extra:'<path d="M80 29v28m0 0-13 16m13-16 13 16" stroke="#a65f86" stroke-width="4" fill="none"/><circle cx="80" cy="92" r="24" fill="none" stroke="#fff0f5" stroke-width="5"/><path d="M80 92V76m0 16 12 7" stroke="#a65f86" stroke-width="3" stroke-linecap="round"/>'},
      remy:{c:"#9b9eb5",d:"#5e627d",skin:"#e7e8f4",shape:'<path d="M80 26Q119 26 124 70Q129 113 96 132Q80 142 64 132Q31 113 36 70Q41 26 80 26Z"/>',extra:'<circle cx="80" cy="81" r="29" fill="none" stroke="#eaf0ff" stroke-width="7"/><path d="M102 104l21 22" stroke="#5e627d" stroke-width="8" stroke-linecap="round"/><path d="M58 58q22-17 44 0" stroke="#fff" stroke-width="4" fill="none"/>'},
      olli:{c:"#7cbf83",d:"#477d52",skin:"#e1f4c7",shape:'<path d="M80 135Q38 118 42 78Q46 43 80 24Q114 43 118 78Q122 118 80 135Z"/>',extra:'<path d="M80 128Q75 79 108 49M80 104Q64 75 51 68" stroke="#477d52" stroke-width="5" fill="none"/><path d="M80 128v13" stroke="#477d52" stroke-width="5"/><path d="M66 72q7-8 14 0m10 0q7-8 14 0" stroke="#477d52" stroke-width="3" fill="none"/>'},
      aki:{c:"#e49c68",d:"#a95745",skin:"#ffe0b7",shape:'<path d="M80 25 119 43 135 80 119 117 80 135 41 117 25 80 41 43Z"/><path d="M80 39 107 52 120 80 107 108 80 121 53 108 40 80 53 52Z" fill="#ffd19c"/>',extra:'<path d="M58 50l-9-16m62 16 9-16" stroke="#a95745" stroke-width="5" stroke-linecap="round"/><path d="M63 100q17 15 34 0" stroke="#a95745" stroke-width="4" fill="none" stroke-linecap="round"/>'}
    };
    const p = art[id] || art.nubi;
    const artInstance = (window.__btNpcArtInstance = (window.__btNpcArtInstance || 0) + 1);
    const artKey = id + "-" + artInstance;
    const outfit = look === "starlight" ? '<path d="M42 103Q80 127 118 103L129 145H31Z" fill="#765bb5" stroke="#fff0a8" stroke-width="4"/><path d="M80 112l5 9 10 1-8 7 2 10-9-5-9 5 2-10-8-7 10-1Z" fill="#ffe58c"/>' :
      look === "moonbeam" ? '<path d="M39 104Q80 125 121 104L128 145H32Z" fill="#536b9c" stroke="#dcecff" stroke-width="4"/><path d="M109 35a15 15 0 1 0 17 18 17 17 0 1 1-17-18Z" fill="#fff0b2"/>' :
      look === "heartglow" ? '<path d="M39 105Q80 129 121 105L130 145H30Z" fill="#bd6d9e" stroke="#ffe3f2" stroke-width="4"/><path d="M80 111c-18-14-28 7 0 24 28-17 18-38 0-24Z" fill="#fff0f5"/>' : "";
    const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
    svg.setAttribute("viewBox","0 0 160 160");
    svg.setAttribute("aria-hidden","true");
    svg.innerHTML = '<defs><linearGradient id="body-'+artKey+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p.c+'"/><stop offset="1" stop-color="'+p.d+'"/></linearGradient><radialGradient id="shine-'+artKey+'"><stop stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="80" cy="143" rx="43" ry="7" fill="#44345d" opacity=".12"/><g stroke="'+p.d+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><g fill="url(#body-'+artKey+')">'+p.shape+'</g>'+p.extra+outfit+'</g><g fill="'+p.skin+'" stroke="'+p.d+'" stroke-width="2"><ellipse cx="80" cy="79" rx="27" ry="25"/></g><g fill="#fff"><ellipse cx="69" cy="77" rx="7" ry="9"/><ellipse cx="91" cy="77" rx="7" ry="9"/></g><g fill="#3b3150"><ellipse cx="70" cy="79" rx="3.2" ry="5"/><ellipse cx="90" cy="79" rx="3.2" ry="5"/></g><g fill="#ee9cae" opacity=".72"><ellipse cx="58" cy="91" rx="7" ry="3.5"/><ellipse cx="102" cy="91" rx="7" ry="3.5"/></g><path d="M72 96Q80 103 88 96" fill="none" stroke="#71465b" stroke-width="2.8" stroke-linecap="round"/><path d="M58 68q9-8 17-2m10 0q8-6 17 2" fill="none" stroke="'+p.d+'" stroke-width="3" stroke-linecap="round"/><ellipse cx="53" cy="49" rx="34" ry="27" fill="url(#shine-'+artKey+')" opacity=".45"/></svg>';
    root.appendChild(svg);
    root.dataset.look = look;
    return root;
  };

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
  .npc-portrait>svg{position:relative;z-index:1;width:100%;height:100%;display:block;overflow:visible;filter:drop-shadow(0 4px 3px #30204a20);animation:npcPortraitBob 3.6s ease-in-out infinite}
  .npc-portrait[data-character="nubi"]>svg{animation:npcCloudFloat 4.2s ease-in-out infinite}
  @keyframes npcPortraitBob{0%,100%{transform:translateY(1px)}50%{transform:translateY(-3px)}}
  @keyframes npcCloudFloat{0%,100%{transform:translateY(1px) rotate(-1deg)}50%{transform:translateY(-4px) rotate(1deg)}}
  .npc-wardrobe{margin:12px auto 0;max-width:290px;text-align:left}
  .npc-wardrobe-title{font-size:.82rem;font-weight:800;color:var(--text)}
  .npc-wardrobe-hint{margin:4px 0 8px;font-size:.72rem;line-height:1.4;color:var(--muted)}
  .npc-wardrobe-choices{display:flex;flex-wrap:wrap;gap:6px}
  .npc-look-choice{font-size:.72rem;padding:6px 9px}
  .npc-look-choice:disabled{opacity:.5;cursor:not-allowed}
  .npc-friendship{max-width:220px;margin:12px auto 0;text-align:left}
  .npc-friendship-label{display:block;margin-bottom:5px;font-size:.72rem;font-weight:750;color:var(--text,#55436e)}
  .npc-friendship-track{display:block;height:7px;overflow:hidden;border-radius:20px;background:rgba(120,95,160,.16)}
  .npc-friendship-fill{display:block;height:100%;border-radius:20px;background:linear-gradient(90deg,#b99be9,#e8a9ce);transition:width .35s ease}
  .npc-hangout-status{width:100%;padding:12px;border-radius:13px;background:var(--panel2,rgba(150,120,190,.1));color:var(--text);font-size:.86rem;line-height:1.55;white-space:pre-line}
  .npc-hangout-status.is-complete{border:1px solid rgba(170,130,220,.4);animation:npcHangoutPop .35s ease}
  .npc-hangout-option{width:100%;text-align:left}
  @keyframes npcHangoutPop{0%{transform:scale(.98);opacity:.65}100%{transform:scale(1);opacity:1}}
  .npc-day-avatar>svg{transition:filter .25s ease,transform .25s ease}
  .npc-day-avatar[data-mood="happy"]>svg{filter:drop-shadow(0 0 9px #f4c86b);animation:npcMoodHappy .55s ease}
  .npc-day-avatar[data-mood="heart"]>svg{filter:drop-shadow(0 0 10px #ef9bc7);animation:npcMoodHeart .8s ease}
  .npc-day-avatar[data-mood="shy"]>svg{filter:saturate(.88) drop-shadow(0 0 7px #d9a9e8);animation:npcMoodShy .65s ease}
  .npc-day-avatar[data-mood="playful"]>svg{animation:npcMoodPlay .5s ease}
  .npc-day-avatar[data-mood="embarrassed"]>svg{filter:drop-shadow(0 0 8px #f2a2b6);animation:npcMoodShy .65s ease}
  .npc-day-avatar[data-mood="dramatic"]>svg{filter:drop-shadow(0 0 9px #a997ed);animation:npcMoodDrama .65s ease}
  .npc-day-avatar[data-mood="sleepy"]>svg{filter:saturate(.78);animation:npcMoodSleep 1.1s ease}
  .npc-day-avatar[data-mood="thoughtful"]>svg{filter:drop-shadow(0 0 7px #9abde8);animation:npcMoodThink .75s ease}
  .npc-day-avatar[data-mood="curious"]>svg{animation:npcMoodCurious .55s ease}
  .npc-day-dialogue[data-mood="heart"]{border-color:rgba(239,155,199,.6);background:linear-gradient(135deg,rgba(239,155,199,.14),rgba(160,120,210,.1))}
  .npc-day-dialogue[data-mood="happy"]{border-color:rgba(244,200,107,.55)}
  .npc-day-dialogue[data-mood="thoughtful"]{border-color:rgba(145,180,230,.55)}
  @keyframes npcMoodHappy{0%,100%{transform:translateY(0)}35%{transform:translateY(-7px) rotate(4deg)}70%{transform:translateY(-2px) rotate(-3deg)}}
  @keyframes npcMoodHeart{0%,100%{transform:scale(1)}45%{transform:scale(1.09)}}
  @keyframes npcMoodShy{0%,100%{transform:translateX(0)}30%{transform:translateX(-3px) rotate(-3deg)}65%{transform:translateX(3px) rotate(3deg)}}
  @keyframes npcMoodPlay{0%,100%{transform:rotate(0)}30%{transform:rotate(-7deg) translateY(-3px)}65%{transform:rotate(7deg)}}
  @keyframes npcMoodDrama{0%,100%{transform:scale(1)}45%{transform:scale(1.1) rotate(-4deg)}}
  @keyframes npcMoodSleep{0%,100%{transform:translateY(0)}50%{transform:translateY(3px) scale(.97)}}
  @keyframes npcMoodThink{0%,100%{transform:translateX(0)}50%{transform:translateX(4px)}}
  @keyframes npcMoodCurious{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px) rotate(3deg)}}
  @media(prefers-reduced-motion:reduce){.npc-day-avatar>svg{animation:none!important}}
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


  /* Character portraits: every resident gets their own silhouette and signature details. */
  .npc-portrait{--npc-main:#bca4e8;--npc-deep:#7660a8;--npc-light:#f4eaff;position:relative;display:grid;place-items:center;flex:none;overflow:hidden;width:104px;height:104px;margin:0 auto 12px;border:1px solid color-mix(in srgb,var(--npc-main) 65%,white);border-radius:28px;background:radial-gradient(circle at 50% 28%,color-mix(in srgb,var(--npc-light) 72%,transparent),transparent 58%),linear-gradient(145deg,color-mix(in srgb,var(--npc-main) 30%,transparent),color-mix(in srgb,var(--npc-deep) 22%,transparent));box-shadow:0 9px 24px color-mix(in srgb,var(--npc-deep) 18%,transparent);isolation:isolate}
  .npc-portrait-shape{position:relative;z-index:1;display:block;width:58px;height:58px;background:var(--npc-main);border:2px solid color-mix(in srgb,var(--npc-deep) 42%,white);box-shadow:inset -7px -7px 0 color-mix(in srgb,var(--npc-deep) 16%,transparent),0 5px 12px #30204a22}
  .npc-portrait-face{position:absolute;z-index:2;left:50%;top:53%;width:26px;height:9px;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 4px 3px,#34294a 0 2px,transparent 2.5px),radial-gradient(circle at 22px 3px,#34294a 0 2px,transparent 2.5px)}
  .npc-portrait-face:after{content:"";position:absolute;left:50%;top:7px;width:7px;height:3px;transform:translateX(-50%);border-bottom:1.5px solid #65415f;border-radius:0 0 8px 8px}
  .npc-portrait-mark{position:absolute;z-index:3;right:12px;top:10px;font-size:19px;filter:drop-shadow(0 2px 2px #30204a22)}
  .npc-portrait[data-character="lumi"]{--npc-main:#f7d56d;--npc-deep:#b982d8;--npc-light:#fff5bd}.npc-portrait[data-character="lumi"] .npc-portrait-shape{width:57px;height:57px;clip-path:polygon(50% 0,62% 34%,98% 38%,70% 61%,79% 98%,50% 77%,20% 98%,29% 61%,2% 38%,38% 34%);border:0;box-shadow:none}.npc-portrait[data-character="lumi"] .npc-portrait-face{top:57%}
  .npc-portrait[data-character="bibi"]{--npc-main:#79ce8b;--npc-deep:#33865a;--npc-light:#caffd1}.npc-portrait[data-character="bibi"] .npc-portrait-shape{width:61px;height:49px;margin-top:13px;border-radius:48% 48% 44% 44%}.npc-portrait[data-character="bibi"] .npc-portrait-shape:before,.npc-portrait[data-character="bibi"] .npc-portrait-shape:after{content:"";position:absolute;top:-12px;width:19px;height:24px;border-radius:50%;background:var(--npc-main);border:2px solid var(--npc-deep)}.npc-portrait[data-character="bibi"] .npc-portrait-shape:before{left:2px}.npc-portrait[data-character="bibi"] .npc-portrait-shape:after{right:2px}
  .npc-portrait[data-character="momo"]{--npc-main:#d9d5f6;--npc-deep:#8275c1;--npc-light:#f7f4ff}.npc-portrait[data-character="momo"] .npc-portrait-shape{width:55px;height:65px;border-radius:48% 48% 12px 12px;clip-path:polygon(0 0,100% 0,100% 83%,84% 100%,68% 86%,50% 100%,32% 86%,15% 100%,0 83%)}.npc-portrait[data-character="momo"] .npc-portrait-face{top:48%}
  .npc-portrait[data-character="pochi"]{--npc-main:#e7ad83;--npc-deep:#a96f55;--npc-light:#ffe1c7}.npc-portrait[data-character="pochi"] .npc-portrait-shape{width:57px;height:54px;border-radius:42% 42% 48% 48%}.npc-portrait[data-character="pochi"] .npc-portrait-shape:before,.npc-portrait[data-character="pochi"] .npc-portrait-shape:after{content:"";position:absolute;top:-15px;width:23px;height:25px;background:var(--npc-main);border:2px solid var(--npc-deep);clip-path:polygon(50% 0,100% 100%,0 100%)}.npc-portrait[data-character="pochi"] .npc-portrait-shape:before{left:-2px;transform:rotate(-13deg)}.npc-portrait[data-character="pochi"] .npc-portrait-shape:after{right:-2px;transform:rotate(13deg)}
  .npc-portrait[data-character="nubi"]{--npc-main:#f7f8ff;--npc-deep:#8ca6d8;--npc-light:#d9ecff}.npc-portrait[data-character="nubi"] .npc-portrait-shape{width:70px;height:39px;margin-top:11px;border-radius:28px;background:linear-gradient(180deg,#fff 0 48%,#dce8ff 100%);border:2px solid #a7bde5;box-shadow:inset 0 -5px 0 #c7d8f4,0 5px 12px #617cad33}.npc-portrait[data-character="nubi"] .npc-portrait-shape:before,.npc-portrait[data-character="nubi"] .npc-portrait-shape:after{content:"";position:absolute;bottom:16px;border-radius:50%;background:inherit;border:inherit;border-bottom:0}.npc-portrait[data-character="nubi"] .npc-portrait-shape:before{left:9px;width:31px;height:31px}.npc-portrait[data-character="nubi"] .npc-portrait-shape:after{right:8px;width:39px;height:39px}.npc-portrait[data-character="nubi"] .npc-portrait-face{top:59%;width:25px}.npc-portrait[data-character="nubi"] .npc-portrait-mark{right:8px;top:7px;color:#e6b7db}
  .npc-portrait[data-character="ruru"]{--npc-main:#c58c61;--npc-deep:#704a3d;--npc-light:#f6d8b5}.npc-portrait[data-character="ruru"] .npc-portrait-shape{width:57px;height:57px;border-radius:43% 43% 47% 47%}.npc-portrait[data-character="ruru"] .npc-portrait-shape:before,.npc-portrait[data-character="ruru"] .npc-portrait-shape:after{content:"";position:absolute;top:-11px;width:22px;height:25px;background:#9a684d;border:2px solid var(--npc-deep);clip-path:polygon(50% 0,100% 100%,0 100%)}.npc-portrait[data-character="ruru"] .npc-portrait-shape:before{left:0}.npc-portrait[data-character="ruru"] .npc-portrait-shape:after{right:0}.npc-portrait[data-character="ruru"] .npc-portrait-face{width:35px;height:12px;background:linear-gradient(90deg,#493b39 0 38%,#f3e4d3 39% 61%,#493b39 62%);border-radius:50%}
  .npc-portrait[data-character="yuki"]{--npc-main:#f0eaff;--npc-deep:#8b79c4;--npc-light:#d9d4ff}.npc-portrait[data-character="yuki"] .npc-portrait-shape{width:54px;height:53px;border-radius:46% 46% 48% 48%}.npc-portrait[data-character="yuki"] .npc-portrait-shape:before,.npc-portrait[data-character="yuki"] .npc-portrait-shape:after{content:"";position:absolute;top:-27px;width:17px;height:42px;border-radius:90% 90% 25% 25%;background:#eee9ff;border:2px solid var(--npc-deep)}.npc-portrait[data-character="yuki"] .npc-portrait-shape:before{left:2px;transform:rotate(-12deg)}.npc-portrait[data-character="yuki"] .npc-portrait-shape:after{right:2px;transform:rotate(12deg)}
  .npc-portrait[data-character="tavi"]{--npc-main:#9c78c9;--npc-deep:#614783;--npc-light:#eadbff}.npc-portrait[data-character="tavi"] .npc-portrait-shape{width:58px;height:64px;border-radius:7px 12px 10px 7px;background:linear-gradient(90deg,#fff1c8 0 12%,#bda1e7 13% 100%);transform:rotate(-5deg)}.npc-portrait[data-character="tavi"] .npc-portrait-face{top:58%}
  .npc-portrait[data-character="kiko"]{--npc-main:#d9ad73;--npc-deep:#967047;--npc-light:#fff0c9}.npc-portrait[data-character="kiko"] .npc-portrait-shape{width:59px;height:53px;margin-top:10px;border-radius:10px 10px 24px 24px;background:repeating-linear-gradient(90deg,#d9ad73 0 7px,#edca91 7px 11px);border-top:7px solid #a97949}.npc-portrait[data-character="kiko"] .npc-portrait-face{top:59%}
  .npc-portrait[data-character="sora"]{--npc-main:#7dc7df;--npc-deep:#397f9f;--npc-light:#d5f6ff}.npc-portrait[data-character="sora"] .npc-portrait-shape{width:52px;height:52px;border-radius:5px;transform:rotate(45deg);background:linear-gradient(135deg,#a8e7f4 0 50%,#6bb5d5 51%)}.npc-portrait[data-character="sora"] .npc-portrait-face{top:54%}
  .npc-portrait[data-character="pippa"]{--npc-main:#f0a4b9;--npc-deep:#a65b78;--npc-light:#ffe0e9}.npc-portrait[data-character="pippa"] .npc-portrait-shape{width:50px;height:62px;border-radius:18px 18px 18px 18px;clip-path:polygon(0 0,100% 0,69% 38%,69% 62%,100% 100%,0 100%,31% 62%,31% 38%)}.npc-portrait[data-character="pippa"] .npc-portrait-face{top:51%}
  .npc-portrait[data-character="remy"]{--npc-main:#8db7a8;--npc-deep:#47786d;--npc-light:#dff8eb}.npc-portrait[data-character="remy"] .npc-portrait-shape{width:58px;height:58px;border-radius:50%;background:radial-gradient(circle,#d9e7c4 0 12%,#739b8f 13% 19%,#b8d2bf 20% 100%)}.npc-portrait[data-character="remy"] .npc-portrait-mark{right:7px;top:7px}
  .npc-portrait[data-character="olli"]{--npc-main:#91c77e;--npc-deep:#4c895b;--npc-light:#e2f8d7}.npc-portrait[data-character="olli"] .npc-portrait-shape{width:46px;height:43px;margin-top:19px;border-radius:8px 8px 18px 18px;background:linear-gradient(90deg,#c98c70 0 100%);border-top:5px solid #e7b58d}.npc-portrait[data-character="olli"] .npc-portrait-shape:before,.npc-portrait[data-character="olli"] .npc-portrait-shape:after{content:"";position:absolute;top:-32px;width:30px;height:23px;background:#70b86d;border-radius:100% 0 100% 0}.npc-portrait[data-character="olli"] .npc-portrait-shape:before{left:-13px;transform:rotate(12deg)}.npc-portrait[data-character="olli"] .npc-portrait-shape:after{right:-13px;transform:rotate(78deg)}
  .npc-portrait[data-character="aki"]{--npc-main:#f1c45f;--npc-deep:#a56c2e;--npc-light:#fff0b8}.npc-portrait[data-character="aki"] .npc-portrait-shape{width:58px;height:58px;border-radius:17px;background:linear-gradient(135deg,#ffe58c,#e9a94d)}.npc-portrait[data-character="aki"] .npc-portrait-shape:before{content:"";position:absolute;inset:10px;border:4px solid #fff4c7;border-radius:50%}.npc-portrait[data-character="aki"] .npc-portrait-face{display:none}
  .npc-portrait--small{width:48px;height:48px;margin:0;border-radius:14px}.npc-portrait--small .npc-portrait-shape{transform:scale(.57)}.npc-portrait--small .npc-portrait-mark{right:3px;top:2px;font-size:12px}
  @media(prefers-reduced-motion:no-preference){.npc-portrait:not(.npc-portrait--small){animation:npcPortraitFloat 4.5s ease-in-out infinite}.npc-portrait[data-character="bibi"] .npc-portrait-shape,.npc-portrait[data-character="nubi"] .npc-portrait-shape{animation:npcPortraitBreathe 3.2s ease-in-out infinite}@keyframes npcPortraitFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}@keyframes npcPortraitBreathe{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}}
  @media(max-width:420px){.npc-portrait:not(.npc-portrait--small){width:92px;height:92px}}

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

    const castStyle = document.createElement("style");
    castStyle.textContent = ".npc-cast-directory{display:grid;gap:12px;margin:0 0 16px;padding:14px;border:1px solid rgba(190,155,225,.35);border-radius:18px;background:linear-gradient(145deg,rgba(169,132,211,.12),rgba(255,255,255,.035))}.npc-cast-directory-heading h3{margin:0;font-size:1.05rem}.npc-cast-directory-heading p{margin:4px 0 0;font-size:.82rem;opacity:.72;line-height:1.45}.npc-cast-resident-section{overflow:hidden;border:1px solid rgba(190,155,225,.25);border-radius:15px;background:rgba(255,255,255,.24)}.npc-cast-resident-section+.npc-cast-resident-section{margin-top:8px}.npc-cast-resident-section>summary{display:flex;align-items:center;gap:9px;min-height:62px;padding:10px 12px;list-style:none;cursor:pointer}.npc-cast-resident-section>summary::-webkit-details-marker{display:none}.npc-cast-section-icon{display:grid;place-items:center;flex:0 0 34px;width:34px;height:34px;border-radius:11px;background:rgba(155,118,207,.13);font-size:1.15rem}.npc-cast-section-text{display:grid;gap:2px;min-width:0;flex:1}.npc-cast-section-text strong{font-size:.86rem}.npc-cast-section-text small{font-size:.68rem;opacity:.7;line-height:1.25}.npc-cast-section-count{font-size:.64rem;opacity:.65;white-space:nowrap}.npc-cast-section-chevron{font-size:1.1rem;transition:transform .18s ease}.npc-cast-resident-section[open]>summary .npc-cast-section-chevron{transform:rotate(180deg)}.npc-cast-resident-section .npc-cast-resident-grid{padding:0 10px 10px}.npc-cast-resident-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.npc-cast-resident{position:relative;display:flex;align-items:center;gap:9px;min-width:0;min-height:76px;padding:9px;border:1px solid rgba(190,155,225,.25);border-radius:14px;background:rgba(255,255,255,.48);color:inherit;text-align:left;cursor:pointer;transition:transform .18s ease,border-color .18s ease,background .18s ease}.npc-cast-resident:active{transform:scale(.98)}.npc-cast-resident.is-selected{border:2px solid var(--accent,#9b76cf);background:rgba(155,118,207,.16);box-shadow:0 0 0 2px rgba(155,118,207,.1)}.npc-cast-resident-portrait{flex:0 0 48px;width:48px;height:48px}.npc-cast-resident-identity{display:grid;gap:3px;min-width:0}.npc-cast-resident-identity strong{font-size:.88rem}.npc-cast-resident-identity small{font-size:.68rem;line-height:1.25;opacity:.72;overflow-wrap:anywhere}.npc-cast-today-mark{position:absolute;right:6px;top:5px;padding:2px 5px;border-radius:20px;background:rgba(155,118,207,.17);font-size:.52rem;font-weight:900;letter-spacing:.06em}.npc-cast-resident.is-today .npc-cast-resident-identity{padding-top:5px}.npc-cast-panel-title{grid-column:1/-1;margin:4px 0;text-align:center;font-weight:900;color:var(--accent,#9b76cf)}.npc-cast-panel-copy{grid-column:1/-1;margin:4px 0;padding:10px 12px;border:1px solid rgba(190,155,225,.25);border-radius:12px;background:rgba(145,110,190,.08);font-size:.9rem;line-height:1.55;text-align:center}.npc-cast-memory{grid-column:1/-1;display:grid;gap:5px;padding:11px 12px;border:1px solid rgba(190,155,225,.28);border-radius:13px;background:rgba(145,110,190,.08);text-align:left}.npc-cast-memory p{margin:0;font-size:.86rem;line-height:1.5}.npc-cast-memory small{opacity:.65;font-size:.72rem;text-transform:capitalize}";
    document.head.appendChild(castStyle);

    const dailyResident = NPCS[getManilaDay()];
    const npc = NPCS.find(item => item.id === card.dataset.selectedNpcId) || dailyResident;

    // Keep the complete cast visible above the selected resident's story.
    const directory = document.createElement("section");
    directory.className = "npc-cast-directory";
    directory.setAttribute("aria-label", "Meet all Lounge Cast residents");
    const directoryHeading = document.createElement("div");
    directoryHeading.className = "npc-cast-directory-heading";
    const directoryTitle = document.createElement("h3");
    directoryTitle.textContent = "Meet the residents";
    const directoryCopy = document.createElement("p");
    directoryCopy.textContent = "Browse the Lounge in little corners. Open a section to meet its residents.";
    directoryHeading.append(directoryTitle, directoryCopy);
    const residentSections = [
      {id:"soft-hearts",title:"Cozy hearts",description:"Gentle souls and comforting company",icon:"☁️",residents:["lumi","nubi","yuki","pochi"]},
      {id:"playful-corner",title:"Playful corner",description:"Big personalities, silly moments, and challenges",icon:"🎈",residents:["bibi","momo","aki","pippa"]},
      {id:"curious-corner",title:"Curious minds",description:"Clues, questions, and little discoveries",icon:"🔎",residents:["ruru","tavi","remy"]},
      {id:"makers-garden",title:"Makers & growers",description:"Ideas, plans, and patient progress",icon:"🌱",residents:["kiko","sora","olli"]}
    ];
    residentSections.forEach(group => {
      const section = document.createElement("details");
      section.className = "npc-cast-resident-section";
      section.open = group.residents.includes(npc.id);
      const summary = document.createElement("summary");
      const sectionIcon = document.createElement("span");
      sectionIcon.className = "npc-cast-section-icon";
      sectionIcon.textContent = group.icon;
      const sectionText = document.createElement("span");
      sectionText.className = "npc-cast-section-text";
      const sectionTitle = document.createElement("strong");
      sectionTitle.textContent = group.title;
      const sectionDescription = document.createElement("small");
      sectionDescription.textContent = group.description;
      sectionText.append(sectionTitle, sectionDescription);
      const count = document.createElement("span");
      count.className = "npc-cast-section-count";
      count.textContent = group.residents.length + " residents";
      const chevron = document.createElement("span");
      chevron.className = "npc-cast-section-chevron";
      chevron.textContent = "⌄";
      summary.append(sectionIcon, sectionText, count, chevron);
      const residentGrid = document.createElement("div");
      residentGrid.className = "npc-cast-resident-grid";
      group.residents.forEach(residentId => {
        const resident = NPCS.find(item => item.id === residentId);
        if (!resident) return;
        const selected = resident.id === npc.id;
        const residentButton = document.createElement("button");
        residentButton.type = "button";
        residentButton.className = "npc-cast-resident" + (selected ? " is-selected" : "") + (resident.id === dailyResident.id ? " is-today" : "");
        residentButton.setAttribute("aria-pressed", selected ? "true" : "false");
        residentButton.setAttribute("aria-label", "Meet " + resident.name + (resident.id === dailyResident.id ? ", today's featured resident" : ""));
        const portrait = window.createTambayanNPCPortrait(resident.id, "npc-cast-resident-portrait");
        const identity = document.createElement("span");
        identity.className = "npc-cast-resident-identity";
        const residentName = document.createElement("strong");
        residentName.textContent = resident.name;
        const residentTitle = document.createElement("small");
        residentTitle.textContent = resident.title;
        identity.append(residentName, residentTitle);
        residentButton.append(portrait, identity);
        if (resident.id === dailyResident.id) {
          const todayMark = document.createElement("span");
          todayMark.className = "npc-cast-today-mark";
          todayMark.textContent = "TODAY";
          residentButton.appendChild(todayMark);
        }
        residentButton.addEventListener("click", () => {
          if (card.dataset.selectedNpcId === resident.id) return;
          card.dataset.selectedNpcId = resident.id;
          card.dataset.npcReady = "false";
          card.replaceChildren();
          setupNPC();
        });
        residentGrid.appendChild(residentButton);
      });
      section.append(summary, residentGrid);
      directory.appendChild(section);
    });
    directory.prepend(directoryHeading);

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

    const avatar = window.createTambayanNPCPortrait(npc.id);
    avatar.classList.add("npc-day-avatar");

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
    const wardrobe = document.createElement("div");
    wardrobe.className = "npc-wardrobe";
    const wardrobeTitle = document.createElement("div");
    wardrobeTitle.className = "npc-wardrobe-title";
    wardrobeTitle.textContent = "Friendship looks";
    const wardrobeHint = document.createElement("p");
    wardrobeHint.className = "npc-wardrobe-hint";
    wardrobe.append(wardrobeTitle, wardrobeHint);
    const wardrobeChoices = document.createElement("div");
    wardrobeChoices.className = "npc-wardrobe-choices";
    wardrobe.appendChild(wardrobeChoices);
    function renderWardrobe() {
      const memory = getStoryMemory();
      const bond = Math.max(0, Number(memory.affinity) || 0);
      const looks = [
        {id:"classic",label:"Original",need:0},
        {id:"starlight",label:"Starlight cape",need:3},
        {id:"moonbeam",label:"Moonbeam cloak",need:6},
        {id:"heartglow",label:"Heartglow form",need:12}
      ];
      wardrobeChoices.replaceChildren();
      looks.forEach(item => {
        const unlocked = bond >= item.need;
        const button = document.createElement("button");
        button.type = "button";
        button.className = "small-btn npc-look-choice";
        button.disabled = !unlocked;
        button.textContent = (memory.equippedLook === item.id || (!memory.equippedLook && item.id === "classic") ? "✓ " : "") + item.label + (unlocked ? "" : " · " + item.need + " bond");
        button.addEventListener("click", () => {
          if (!unlocked) return;
          const latest = getStoryMemory();
          latest.equippedLook = item.id;
          saveStoryMemory(latest);
          document.querySelectorAll('.npc-portrait[data-character="'+npc.id+'"]').forEach(oldPortrait => {
            const fresh = window.createTambayanNPCPortrait(npc.id, oldPortrait.className.replace("npc-portrait","").trim());
            oldPortrait.replaceWith(fresh);
          });
          renderWardrobe();
        });
        wardrobeChoices.appendChild(button);
      });
      wardrobeHint.textContent = "Earn bond through daily hangouts to unlock new appearances. " + bond + " friendship points.";
    }
    renderWardrobe();
    profile.appendChild(wardrobe);
    const friendship = document.createElement("div");
    friendship.className = "npc-friendship";
    const friendshipLabel = document.createElement("span");
    friendshipLabel.className = "npc-friendship-label";
    const friendshipTrack = document.createElement("span");
    friendshipTrack.className = "npc-friendship-track";
    const friendshipFill = document.createElement("span");
    friendshipFill.className = "npc-friendship-fill";
    friendshipTrack.appendChild(friendshipFill);
    friendship.append(friendshipLabel, friendshipTrack);
    profile.appendChild(friendship);
    function updateFriendship() {
      const bond = Math.max(0, Number(getStoryMemory().affinity) || 0);
      const stage = bond >= 12 ? "Heartbound" : bond >= 6 ? "Close friend" : bond >= 3 ? "Getting closer" : "New friend";
      friendshipLabel.textContent = "💜 " + stage + " · " + bond + " bond";
      friendshipFill.style.width = Math.min(100, (bond % 3) / 3 * 100) + "%";
      friendshipTrack.setAttribute("aria-label", bond + " friendship points");
    }
    updateFriendship();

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

    function setReaction(mood) {
      const allowed = ["happy","shy","heart","playful","embarrassed","dramatic","sleepy","thoughtful","curious"];
      const nextMood = allowed.includes(mood) ? mood : "curious";
      avatar.dataset.mood = nextMood;
      dialogue.dataset.mood = nextMood;
      avatar.setAttribute("aria-label", npc.name + " looks " + nextMood);
    }

    function showRandom(lines) {
      const rareLines = RARE_DIALOGUE[npc.id] || [];
      const isRare = Math.random() < 0.12;
      if (isRare && rareLines.length > 0) {
        const index = Math.floor(Math.random() * rareLines.length);
        dialogue.textContent = "🌟 Rare moment! " + rareLines[index];
        setReaction("happy");
        return;
      }
      const index = Math.floor(Math.random() * lines.length);
      dialogue.textContent = lines[index];
      const moods = {lumi:"shy",bibi:"playful",momo:"dramatic",pochi:"sleepy",nubi:"happy",ruru:"curious",yuki:"thoughtful",tavi:"curious",kiko:"thoughtful",sora:"happy",pippa:"thoughtful",remy:"curious",olli:"happy",aki:"playful"};
      setReaction(moods[npc.id]);
    }

    function showHeartTalk() {
      const topics = HEART_TALKS[npc.id] || [];
      const memory = getStoryMemory();
      const bond = Math.max(0, Number(memory.affinity) || 0);
      const seen = Array.isArray(memory.topicsSeen) ? memory.topicsSeen : [];
      dialogue.textContent = bond >= 6
        ? npc.name + " leans a little closer. “You can ask me something I don't tell everyone.”"
        : bond >= 3
          ? npc.name + " seems more comfortable with you now. “What would you like to know?”"
          : npc.name + " tilts their head. “There's more to me than my usual little stories. Ask away.”";
      setReaction(bond >= 6 ? "heart" : bond >= 3 ? "happy" : "curious");
      choices.replaceChildren();
      topics.forEach((topic,index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "small-btn npc-day-choice";
        const unlocked = bond >= topic[4];
        button.disabled = !unlocked;
        button.textContent = unlocked ? topic[0] + (seen.includes(index) ? " ↻" : "") : "🔒 " + topic[0] + " · " + topic[4] + " bond";
        button.addEventListener("click", () => {
          if (!unlocked) return;
          const latest = getStoryMemory();
          const previous = Array.isArray(latest.topicsSeen) ? latest.topicsSeen : [];
          const repeated = previous.includes(index);
          latest.topicsSeen = Array.from(new Set(previous.concat(index)));
          latest.conversationCount = (Number(latest.conversationCount) || 0) + 1;
          latest.lastConversation = topic[0];
          saveStoryMemory(latest);
          awardCastBond("conversation", index);
          recordCastMemory("conversation", topic[0], topic[1 + (repeated ? 1 : 0)]);
          dialogue.textContent = topic[1 + (repeated ? 1 : 0)];
          setReaction(topic[3]);
          choices.replaceChildren();
          const again = document.createElement("button");
          again.type = "button";
          again.className = "small-btn npc-day-choice";
          again.textContent = "💬 Ask something else";
          again.addEventListener("click", showHeartTalk);
          const back = document.createElement("button");
          back.type = "button";
          back.className = "small-btn npc-day-choice";
          back.textContent = "← Back to " + npc.name;
          back.addEventListener("click", () => { dialogue.textContent = npc.greeting; setReaction("happy"); renderActions(); });
          choices.append(again, back);
        });
        choices.appendChild(button);
      });
      const back = document.createElement("button");
      back.type = "button";
      back.className = "small-btn npc-day-choice";
      back.textContent = "← Back to resident menu";
      back.addEventListener("click", renderActions);
      choices.appendChild(back);
    }

    function showHangout() {
      const activities = {
        lumi:{title:"Catch the falling star",prompt:"A tiny star is drifting between three clouds. Which path will help it land safely?",options:["Follow the warm golden glow","Chase the fastest sparkle","Wait for the wind to settle"],correct:0,success:"You guided the little star home. Lumi gives you a tiny keepsake sparkle.",miss:"The star loops around once more. Lumi giggles and invites you to try again."},
        bibi:{title:"Bibi's snack detective test",prompt:"Three snack clues are on the table: crumbs, a clean napkin, and a suspicious lettuce leaf. What should you inspect first?",options:["The crumbs trail","The clean napkin","The lettuce leaf"],correct:0,success:"Case solved! Bibi dramatically appoints you Chief Snack Detective.",miss:"Bibi gasps. “A bold theory! But the crumbs are literally pointing at the answer.”"},
        momo:{title:"The dramatic cue",prompt:"Momo's stage lights are out. Which cue should bring the scene back to life?",options:["A quiet breath before the first line","A thunderous finale before the story starts","A mysterious exit"],correct:0,success:"The stage glows softly. Momo gives you an extravagant bow.",miss:"Momo clutches their chest. “Excellent drama, questionable timing!”"},
        pochi:{title:"Find the coziest corner",prompt:"Pochi wants to make a quiet rest spot. What belongs there first?",options:["A soft blanket and a little space","A loud alarm clock","A pile of unfinished chores"],correct:0,success:"You made the perfect cozy nook. Pochi settles beside you, purring.",miss:"Pochi blinks slowly. “That sounds… suspiciously not relaxing.”"},
        nubi:{title:"Make a kinder forecast",prompt:"A friend is having a cloudy day. What should Nubi send first?",options:["A gentle check-in and room to talk","A demand to cheer up immediately","A list of things they did wrong"],correct:0,success:"A tiny rainbow appears. Nubi shares a heart-shaped cloud with you.",miss:"The cloud gets a little droopy. Nubi reminds you that kindness starts with listening."},
        ruru:{title:"The collector's hidden clue",prompt:"Ruru hid a keepsake in the lounge. One shelf has fresh dust marks, one has a loose thread, and one is perfectly tidy. Where do you look?",options:["Behind the shelf with fresh dust marks","Inside the empty flower vase","Under the perfectly tidy rug"],correct:0,success:"You found the keepsake! Ruru adds you to the trusted treasure-hunter list.",miss:"Ruru twitches their ears. “Interesting guess. Look for the place that was moved recently.”"},
        yuki:{title:"A wish for the moon",prompt:"The moon has room for one wish tonight. Which wish should Yuki send?",options:["May everyone find a place to belong","May nobody ever make a mistake","May tomorrow be exactly like today"],correct:0,success:"Your wish becomes a small moonbeam. Yuki quietly saves one for you.",miss:"Yuki smiles softly. “Let's choose a wish that leaves room for people to grow.”"},
        tavi:{title:"The page puzzle",prompt:"A difficult chapter feels overwhelming. What's the best first move?",options:["Turn it into one small question","Read every page twice without pausing","Skip straight to the hardest exercise"],correct:0,success:"Tavi stamps your page with a little gold bookmark. Smart studying!",miss:"Tavi nudges the book closer. “Let's make the first step smaller.”"},
        kiko:{title:"Sort the lounge parcel",prompt:"Kiko has three things to sort: an urgent note, an old receipt, and a keepsake photo. What goes first?",options:["The urgent note","The old receipt","The keepsake photo"],correct:0,success:"Everything has a place. Kiko gives you a tiny organizer charm.",miss:"Kiko rearranges the pile gently. “Let's start with what needs attention now.”"},
        sora:{title:"Build the idea bridge",prompt:"Sora has a big idea but no starting point. What should the blueprint contain first?",options:["One clear next action","Ten unrelated future features","A perfect final design before testing"],correct:0,success:"The first bridge piece clicks into place. Sora lights up with excitement.",miss:"Sora sketches again. “Big ideas need a first brick, not the whole castle.”"},
        pippa:{title:"Beat the clock kindly",prompt:"The timer is running and three tasks are waiting. What's the smartest move?",options:["Choose one task for this focus block","Try to do all three at once","Keep changing tasks every minute"],correct:0,success:"The clock chimes. Pippa celebrates your focused minute with a tiny hourglass pin.",miss:"Pippa pauses the clock. “One thing at a time. You don't have to race everything.”"},
        remy:{title:"Which clue is reliable?",prompt:"A research note has a bold claim, no source, and a date from years ago. What should Remy check first?",options:["Find the original source and verify the date","Share it because it sounds convincing","Ignore every other source"],correct:0,success:"A clear trail appears in Remy's notebook. You earn the Curious Eye mark.",miss:"Remy adjusts their magnifier. “Let's verify before we believe.”"},
        olli:{title:"Help the seed grow",prompt:"A new seedling is drooping. What is the best first step?",options:["Check its light and soil before watering","Pour lots of water immediately","Pull it up to inspect the roots"],correct:0,success:"A new leaf unfurls. Olli gives you a little garden token.",miss:"Olli steadies the pot. “Careful observation comes before doing more.”"},
        aki:{title:"The tiny challenge",prompt:"A challenge looks impossible. How do you make it doable?",options:["Break it into the smallest useful first step","Wait until you feel completely ready","Add even more tasks to the challenge"],correct:0,success:"Challenge cleared! Aki gives you a champion's fist bump.",miss:"Aki grins. “Let's shrink the first step until it's ready to start.”"}
      };
      const activity = activities[npc.id] || activities.bibi;
      const memory = getStoryMemory();
      const alreadyPlayed = memory.lastHangoutDay === todayKey;
      dialogue.textContent = "🎮 " + activity.title + "\n\n" + activity.prompt;
      choices.replaceChildren();
      const status = document.createElement("p");
      status.className = "npc-hangout-status";
      status.textContent = alreadyPlayed ? "You already shared today's little activity. Come back tomorrow for another moment together." : "Choose your answer. A little moment together can grow your friendship.";
      choices.appendChild(status);
      activity.options.forEach((option,index) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "small-btn npc-day-choice npc-hangout-option";
        button.textContent = option;
        button.disabled = alreadyPlayed;
        button.addEventListener("click", () => {
          if (button.disabled) return;
          choices.querySelectorAll("button").forEach(item => item.disabled = true);
          const latest = getStoryMemory();
          if (latest.lastHangoutDay === todayKey) return;
          latest.lastHangoutDay = todayKey;
          latest.hangouts = (Number(latest.hangouts) || 0) + 1;
          latest.affinity = Math.max(0, Number(latest.affinity) || 0) + 1;
          saveStoryMemory(latest);
          recordCastMemory("hangout", activity.title, index === activity.correct ? activity.success : activity.miss);
          status.textContent = (index === activity.correct ? "✨ " + activity.success : "💬 " + activity.miss) + "\n\nFriendship +" + 1 + " · Total bond: " + latest.affinity;
          status.classList.add("is-complete");
          updateFriendship();
        });
        choices.appendChild(button);
      });
      const back = document.createElement("button");
      back.type = "button"; back.className = "small-btn npc-day-choice"; back.textContent = "Back to " + npc.name;
      back.addEventListener("click", () => { dialogue.textContent = npc.greeting; renderActions(); });
      choices.appendChild(back);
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


    function castTodayKey() {
      return new Intl.DateTimeFormat("en-CA", {timeZone:"Asia/Manila"}).format(new Date());
    }
    function recordCastMemory(kind, title, detail) {
      const latest = getStoryMemory();
      const entries = Array.isArray(latest.castMemories) ? latest.castMemories.slice() : [];
      entries.unshift({kind, title, detail, day:castTodayKey()});
      latest.castMemories = entries.slice(0, 24);
      saveStoryMemory(latest);
    }
    function awardCastBond(kind, identity) {
      const latest = getStoryMemory();
      const stamp = castTodayKey() + ":" + kind + ":" + String(identity);
      const earned = Array.isArray(latest.bondedMoments) ? latest.bondedMoments : [];
      if (!earned.includes(stamp)) {
        latest.bondedMoments = earned.concat(stamp).slice(-60);
        latest.affinity = Math.max(0, Number(latest.affinity) || 0) + 1;
        saveStoryMemory(latest);
      }
      updateFriendship();
      return Math.max(0, Number(getStoryMemory().affinity) || 0);
    }
    function getCastFriendships() {
      const progress = window.tambayanProgress?.getNPCWorkshop?.() || {};
      const notes = Array.isArray(progress.notes) ? progress.notes : [];
      const links = new Map();
      notes.filter(item => item && item.kind === "npc-story-memory").forEach(memory => {
        (Array.isArray(memory.castConnections) ? memory.castConnections : []).forEach(link => {
          if (!link || !link.npcId) return;
          const key = [memory.npcId, link.npcId].sort().join("|");
          const prior = links.get(key);
          if (!prior || (Number(link.bond)||0) > prior.bond) links.set(key, {
            a:memory.npcId,b:link.npcId,bond:Number(link.bond)||0,
            lastMoment:link.lastMoment||"",lastDay:link.lastDay||"",
            sharedMoments:Array.isArray(link.sharedMoments)?link.sharedMoments:[]
          });
        });
      });
      return Array.from(links.values()).sort((a,b)=>b.bond-a.bond);
    }
    function showCastFriendships() {
      const links = getCastFriendships();
      castPanelIntro("Friendships across the Lounge", links.length
        ? "The residents are building friendships with one another, not just with you. Their shared moments leave little traces in the Lounge."
        : "The residents haven't made a shared memory together yet. Join a group moment and you'll start seeing their friendships grow.", "happy");
      links.slice(0,12).forEach(link => {
        const a=NPCS.find(item=>item.id===link.a), b=NPCS.find(item=>item.id===link.b);
        if (!a || !b) return;
        const entry=document.createElement("div");entry.className="npc-cast-memory";
        const heading=document.createElement("strong");heading.textContent=a.name+" & "+b.name;
        const copy=document.createElement("p");copy.textContent=(link.lastMoment ? "Last shared: "+link.lastMoment+". " : "")+"They've shared "+link.sharedMoments.length+" group "+(link.sharedMoments.length===1?"moment":"moments")+".";
        const meta=document.createElement("small");meta.textContent="Friendship level "+link.bond+" · "+(link.lastDay||"A growing friendship");
        entry.append(heading,copy,meta);choices.appendChild(entry);
      });
      addCastBackButton();
    }
    function recordGroupMemoryForCast(group, title, detail) {
      const progress = window.tambayanProgress?.getNPCWorkshop?.() || {};
      const notes = Array.isArray(progress.notes) ? progress.notes.slice() : [];
      const day = castTodayKey();
      const participants = group.names.map(name => NPCS.find(item => item.name === name)).filter(Boolean);
      participants.forEach(resident => {
        let memory = notes.find(item => item && item.kind === "npc-story-memory" && item.npcId === resident.id);
        if (!memory) {
          memory = {kind:"npc-story-memory",npcId:resident.id,title:resident.name,affinity:0,chapter:1,lastDay:"",choices:[]};
          notes.unshift(memory);
        }
        const connections = Array.isArray(memory.castConnections) ? memory.castConnections.slice() : [];
        participants.filter(other => other.id !== resident.id).forEach(other => {
          let link = connections.find(item => item && item.npcId === other.id);
          if (!link) { link={npcId:other.id,bond:0,lastMoment:"",lastDay:"",sharedMoments:[]}; connections.push(link); }
          const stamp = day + ":" + title;
          const earned = Array.isArray(link.bondedMoments) ? link.bondedMoments : [];
          if (!earned.includes(stamp)) {
            link.bond = Math.max(0,Number(link.bond)||0)+1;
            link.bondedMoments = earned.concat(stamp).slice(-40);
          }
          const moments = Array.isArray(link.sharedMoments) ? link.sharedMoments.slice() : [];
          if (!moments.some(item => item && item.day === day && item.title === title)) moments.unshift({title,day});
          link.sharedMoments = moments.slice(0,12);
          link.lastMoment = title; link.lastDay = day;
        });
        memory.castConnections = connections.slice(0,40);
        const stamp = day + ":group:" + title;
        const earned = Array.isArray(memory.bondedMoments) ? memory.bondedMoments : [];
        if (!earned.includes(stamp)) {
          memory.bondedMoments = earned.concat(stamp).slice(-60);
          memory.affinity = Math.max(0,Number(memory.affinity)||0)+1;
        }
        const entries = Array.isArray(memory.castMemories) ? memory.castMemories.slice() : [];
        if (!entries.some(item => item && item.kind === "group-moment" && item.day === day && item.title === title)) entries.unshift({kind:"group-moment",title,detail,day});
        memory.castMemories = entries.slice(0,24);
      });
      progress.notes = notes.slice(0,50);
      window.tambayanProgress?.setNPCWorkshop?.(progress);
      updateFriendship();
    }
    function castPanelIntro(title, copy, mood) {
      dialogue.textContent = copy;
      setReaction(mood || "curious");
      choices.replaceChildren();
      const heading = document.createElement("p");
      heading.className = "npc-cast-panel-title";
      heading.textContent = title;
      choices.appendChild(heading);
    }
    function addCastBackButton() {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "small-btn npc-day-choice";
      back.textContent = "← Back to resident menu";
      back.addEventListener("click", renderActions);
      choices.appendChild(back);
    }
    function showDailyLife() {
      const hour = Number(new Intl.DateTimeFormat("en-US",{timeZone:"Asia/Manila",hour:"2-digit",hourCycle:"h23"}).format(new Date()));
      const scenes = [
        {range:[5,10],title:"A gentle morning",mood:"happy",text:npc.id==="bibi"?"Bibi is inspecting the breakfast table and has already declared the crumbs suspicious.":npc.id==="pochi"?"Pochi has found the warmest patch of morning light and is guarding it with great seriousness.":npc.id==="nubi"?"Nubi is arranging tiny cloud shapes to make the morning feel softer.":npc.name+" is easing into the morning, taking care of a small favorite ritual."},
        {range:[10,16],title:"A busy little afternoon",mood:"playful",text:npc.id==="ruru"?"Ruru is checking the shelves for something that wasn't there yesterday.":npc.id==="tavi"?"Tavi has opened a book and is turning a difficult idea into tiny questions.":npc.id==="sora"?"Sora is sketching an idea for the Lounge on a kite-shaped note.":npc.name+" is busy with a small project and seems happy to have company."},
        {range:[16,20],title:"The golden-hour pause",mood:"thoughtful",text:npc.id==="lumi"?"Lumi is watching the light change and collecting the brightest little moments.":npc.id==="olli"?"Olli is checking the garden and giving a little plant the time it needs.":npc.id==="momo"?"Momo is rehearsing a dramatic sunset entrance. The timing is apparently essential.":npc.name+" has paused for a quiet moment as the Lounge settles into evening."},
        {range:[20,24],title:"A cozy evening",mood:"sleepy",text:npc.id==="yuki"?"Yuki is making a tiny moon wish for everyone who visits tonight.":npc.id==="pochi"?"Pochi is already halfway through a nap. This is apparently the evening plan.":npc.id==="momo"?"Momo is setting the stage for a very small, very emotional night performance.":npc.name+" has settled into a cozy corner and is enjoying the quieter hours."},
        {range:[0,5],title:"A quiet late-night moment",mood:"shy",text:npc.id==="lumi"?"Lumi is counting the stars and saving one little sparkle for a visitor.":npc.id==="nubi"?"Nubi is floating quietly above the Lounge, keeping watch over the sleepy room.":npc.name+" is still awake, enjoying the peaceful hush before morning."}
      ];
      const scene = scenes.find(item => hour >= item.range[0] && hour < item.range[1]) || scenes[0];
      castPanelIntro(scene.title, scene.text, scene.mood);
      const detail = document.createElement("p");
      detail.className = "npc-cast-panel-copy";
      detail.textContent = "A little snapshot from " + npc.name + "'s day. Come back at another time and the Lounge may feel different.";
      choices.appendChild(detail);
      const memory = getStoryMemory();
      const last = memory.lastDailyLifeDay === castTodayKey();
      const btn = document.createElement("button");
      btn.type="button"; btn.className="small-btn npc-day-choice";
      btn.textContent = last ? "You checked in on today's moment ✓" : "Spend a quiet moment together";
      btn.disabled = last;
      btn.addEventListener("click", () => {
        const latest=getStoryMemory(); if(latest.lastDailyLifeDay===castTodayKey())return;
        latest.lastDailyLifeDay=castTodayKey(); latest.dailyLifeVisits=(Number(latest.dailyLifeVisits)||0)+1;
        latest.castMemories=[{kind:"daily-life",title:scene.title,detail:scene.text,day:castTodayKey()},...(latest.castMemories||[])].slice(0,24);
        saveStoryMemory(latest);
        const bond=awardCastBond("daily-life","check-in");
        dialogue.textContent=npc.name+" seems glad you stayed for a little while. Nothing else needed to happen.\n\nFriendship +1 · Total bond: "+bond;
        setReaction("heart"); btn.textContent="A moment saved to your memory album ✓"; btn.disabled=true;
      });
      choices.append(btn); addCastBackButton();
    }
    function showSurpriseEncounter() {
      const memory=getStoryMemory(), today=castTodayKey();
      castPanelIntro("A little unexpected moment", memory.lastSurpriseDay===today
        ? npc.name+" has already shared today's surprise with you. There may be another little moment tomorrow."
        : npc.name+" looks like they were just about to tell you something. “Oh! You're here. I found something and thought of you.”","curious");
      if(memory.lastSurpriseDay!==today) {
        const events = [
          ["A tiny keepsake","A small keepsake has turned up in "+npc.name+"'s things. They want you to have it.","heart"],
          ["A curious rumor","Someone in the Lounge left a mysterious note. "+npc.name+" has a theory, but wants to hear yours first.","playful"],
          ["An unexpected invitation",npc.name+" has saved you a seat for a quiet little activity. “No pressure. I just thought it might be nice.”","happy"]
        ];
        const event=events[(Number(today.replace(/-/g,""))+npc.id.length)%events.length];
        dialogue.textContent=event[1]; setReaction(event[2]);
        const accept=document.createElement("button"); accept.type="button";accept.className="small-btn npc-day-choice";accept.textContent="✨ Share the moment";
        accept.addEventListener("click",()=>{
          const latest=getStoryMemory();if(latest.lastSurpriseDay===today)return;
          latest.lastSurpriseDay=today;latest.surpriseCount=(Number(latest.surpriseCount)||0)+1;
          latest.castMemories=[{kind:"surprise",title:event[0],detail:event[1],day:today},...(latest.castMemories||[])].slice(0,24);
          saveStoryMemory(latest);
          const bond=awardCastBond("surprise","daily-encounter");
          dialogue.textContent="“I'm glad you were here for that,” "+npc.name+" says. The little moment is tucked into your memory album.\n\nFriendship +1 · Total bond: "+bond;
          setReaction("heart");accept.disabled=true;accept.textContent="Surprise saved ✓";
        });
        choices.append(accept);
      }
      addCastBackButton();
    }
    function showUnexpectedEncounter() {
      const today=castTodayKey();
      const roster=NPCS.filter(person=>person.id!==npc.id);
      const seed=Number(today.replace(/-/g,""))+npc.id.split("").reduce((sum,ch)=>sum+ch.charCodeAt(0),0);
      const other=roster[seed%roster.length], third=roster[(seed*7+3)%roster.length];
      const pair=[npc,other].sort((a,b)=>a.id.localeCompare(b.id)), encounterId=pair.map(person=>person.id).join("-");
      const memory=getStoryMemory(), completed=memory.livingEncounterDay===today&&memory.livingEncounterId===encounterId;
      const scenes=[
        {title:"The borrowed umbrella",mood:"thoughtful",intro:other.name+" has borrowed "+npc.name+"'s little umbrella. A sudden shower has caught them both outside the reading nook, and neither wants to admit they forgot to check the weather.",choices:[
          {label:"Offer to walk back together",kind:"teamwork",reply:"You share the umbrella and make the long way back feel like a tiny adventure.",mood:"happy"},
          {label:"Help them turn it into a game",kind:"playful",reply:"The two turn every puddle into a stepping-stone challenge. Even the umbrella gets a name.",mood:"playful"},
          {label:"Find a dry place and listen",kind:"kindness",reply:"You find a sheltered corner. The conversation becomes quieter, and a little more honest.",mood:"heart"}]},
        {title:"The almost-finished surprise",mood:"curious",intro:npc.name+" and "+other.name+" are preparing a surprise for "+third.name+", but they disagree about whether it should be silly, beautiful, or wonderfully practical.",choices:[
          {label:"Combine all three ideas",kind:"creative",reply:"The surprise becomes a curious mix of handmade decorations, a ridiculous reveal, and one thoughtful little gift.",mood:"happy"},
          {label:"Let each resident add one detail",kind:"teamwork",reply:"Nobody has to give up their idea. The surprise feels unmistakably like all of them.",mood:"heart"},
          {label:"Ask the guest of honor what they love",kind:"thoughtful",reply:"They pause, then decide the best surprise is one that makes the other person feel seen.",mood:"thoughtful"}]},
        {title:"A note with two handwriting styles",mood:"curious",intro:other.name+" found a note tucked between the Lounge books. The first half is written in "+npc.name+"'s handwriting. The second half seems to answer it.",choices:[
          {label:"Read it together",kind:"curiosity",reply:"The note turns out to be an old idea they both forgot they had started. They decide to finish it together.",mood:"curious"},
          {label:"Keep the note as a keepsake",kind:"kindness",reply:"They fold it carefully and agree that unfinished plans can still be worth remembering.",mood:"heart"},
          {label:"Write the next line together",kind:"creative",reply:"A fresh line appears beneath the old ones. The note is no longer a mystery; it is the beginning of something new.",mood:"happy"}]}
      ];
      const scene=scenes[seed%scenes.length];
      castPanelIntro("An unexpected resident encounter",completed
        ? "Today's encounter with "+other.name+" has already become a memory. "+npc.name+" still smiles when they think about it."
        : scene.intro,scene.mood);
      const cast=document.createElement("p");cast.className="npc-cast-panel-copy";
      const participants=[npc,other,...(third.id!==npc.id&&third.id!==other.id?[third]:[])];
      cast.textContent=participants.map(person=>person.name).join(" · ")+" are part of this little story.";
      choices.appendChild(cast);
      if(!completed) {
        const prompt=document.createElement("p");prompt.className="npc-cast-panel-copy";prompt.textContent="How would you help the moment unfold?";choices.appendChild(prompt);
        scene.choices.forEach(option=>{
          const button=document.createElement("button");button.type="button";button.className="small-btn npc-day-choice";button.textContent=option.label;
          button.addEventListener("click",()=>{
            const latest=getStoryMemory();if(latest.livingEncounterDay===today&&latest.livingEncounterId===encounterId)return;
            const progress=window.tambayanProgress?.getNPCWorkshop?.()||{},notes=Array.isArray(progress.notes)?progress.notes.slice():[];
            const stamp=today+":encounter:"+encounterId;
            participants.forEach(person=>{
              let saved=notes.find(item=>item&&item.kind==="npc-story-memory"&&item.npcId===person.id);
              if(!saved){saved={kind:"npc-story-memory",npcId:person.id,title:person.name,affinity:0,chapter:1,lastDay:"",choices:[]};notes.unshift(saved);}
              saved.castMemories=[{kind:"unexpected-encounter",title:scene.title,detail:option.reply,day:today,with:participants.filter(p=>p.id!==person.id).map(p=>p.name),choice:option.kind},...(Array.isArray(saved.castMemories)?saved.castMemories:[])].slice(0,24);
              saved.livingEncounterDay=today;saved.livingEncounterId=encounterId;
              const earned=Array.isArray(saved.bondedMoments)?saved.bondedMoments:[];
              if(!earned.includes(stamp)){saved.bondedMoments=earned.concat(stamp).slice(-60);saved.affinity=Math.max(0,Number(saved.affinity)||0)+1;}
              const links=Array.isArray(saved.castConnections)?saved.castConnections.slice():[];
              participants.filter(p=>p.id!==person.id).forEach(partner=>{
                let link=links.find(item=>item&&item.npcId===partner.id);
                if(!link){link={npcId:partner.id,bond:0,lastMoment:"",lastDay:"",sharedMoments:[],bondedMoments:[]};links.push(link);}
                const pairStamp=stamp+":"+option.kind, pairEarned=Array.isArray(link.bondedMoments)?link.bondedMoments:[];
                if(!pairEarned.includes(pairStamp)){link.bond=Math.max(0,Number(link.bond)||0)+1;link.bondedMoments=pairEarned.concat(pairStamp).slice(-40);}
                const moments=Array.isArray(link.sharedMoments)?link.sharedMoments.slice():[];
                if(!moments.some(item=>item&&item.day===today&&item.title===scene.title))moments.unshift({title:scene.title,day:today,choice:option.kind});
                link.sharedMoments=moments.slice(0,12);link.lastMoment=scene.title;link.lastDay=today;
              });
              saved.castConnections=links.slice(0,40);
            });
            progress.notes=notes.slice(0,50);window.tambayanProgress?.setNPCWorkshop?.(progress);
            dialogue.textContent=option.reply+" "+npc.name+" and "+other.name+" exchange a look; this is now one of their shared stories.\n\nTheir friendship grew, and the moment was added to the residents' memory albums.";
            setReaction(option.mood);updateFriendship();button.disabled=true;button.textContent="This moment is saved ✓";
            Array.from(choices.querySelectorAll("button")).forEach(item=>{if(item!==button&&item.textContent!=="← Back to resident menu")item.disabled=true;});
          });
          choices.appendChild(button);
        });
      } else {
        const saved=document.createElement("p");saved.className="npc-cast-panel-copy";saved.textContent="Come back tomorrow for another resident encounter. Your choice is already saved in the cast's shared memories.";choices.appendChild(saved);
      }
      addCastBackButton();
    }
    function showMemoryAlbum() {
      const memories=Array.isArray(getStoryMemory().castMemories)?getStoryMemory().castMemories:[];
      castPanelIntro("Your moments with "+npc.name, memories.length
        ? "Little moments you've shared are gathered here. New memories appear as your friendship grows."
        : "Your album is waiting for its first little moment. Spend time together, share a surprise, or have a conversation to begin filling it.","thoughtful");
      if(!memories.length){addCastBackButton();return;}
      memories.slice(0,8).forEach(item=>{
        const entry=document.createElement("div");entry.className="npc-cast-memory";
        const heading=document.createElement("strong");heading.textContent=item.title||"A little memory";
        const copy=document.createElement("p");copy.textContent=item.detail||"A moment you shared.";
        const meta=document.createElement("small");meta.textContent=(item.day||"")+(item.kind?" · "+item.kind.replace(/-/g," "):"");
        entry.append(heading,copy,meta);choices.appendChild(entry);
      });
      addCastBackButton();
    }
    function showGroupMoment() {
      const groups = [
        {names:["Nubi","Bibi","Pochi"],title:"The snack-and-cloud committee",text:"Bibi insists the Lounge needs an official snack forecast. Nubi predicts a 100% chance of kindness, while Pochi votes for a blanket-covered picnic."},
        {names:["Lumi","Yuki","Momo"],title:"A little night-sky gathering",text:"Lumi is arranging tiny lights, Yuki is choosing a wish for the group, and Momo is practicing the grandest possible introduction."},
        {names:["Ruru","Kiko","Tavi"],title:"The mystery of the missing bookmark",text:"Ruru found a clue, Kiko made a neat evidence list, and Tavi has turned the whole thing into a three-question puzzle."},
        {names:["Sora","Pippa","Aki"],title:"The tiny idea festival",text:"Sora has a plan, Pippa has given it a ten-minute time slot, and Aki has already turned it into a friendly challenge."},
        {names:["Remy","Olli","Pochi"],title:"A very patient afternoon",text:"Remy is asking the garden thoughtful questions, Olli is tending the seedlings, and Pochi is supervising from the coziest seat."}
      ];
      const group=groups[(Number(castTodayKey().replace(/-/g,""))+npc.id.length)%groups.length];
      const groupIds=group.names.map(name=>NPCS.find(item=>item.name===name)?.id).filter(Boolean);
      const prior=getCastFriendships().find(link=>groupIds.includes(link.a)&&groupIds.includes(link.b)&&link.lastMoment===group.title);
      castPanelIntro(group.title,prior
        ? group.text+" They've shared this kind of afternoon before, and the group is already falling into its familiar rhythm."
        : group.text,"happy");
      const names=document.createElement("p");names.className="npc-cast-panel-copy";names.textContent=group.names.join(" · ")+" are spending time together today.";
      choices.appendChild(names);
      const response=document.createElement("p");response.className="npc-cast-panel-copy";response.textContent=prior
        ? npc.name+" smiles: “We did this together before. Everyone remembers their little part. Come join us again.”"
        : npc.name+" turns to you: “You can join us. There's room.”";
      choices.appendChild(response);
      const join=document.createElement("button");join.type="button";join.className="small-btn npc-day-choice";join.textContent="💜 Join the group";
      join.addEventListener("click",()=>{
        recordGroupMemoryForCast(group,group.title,group.text);
        dialogue.textContent="You spend a little time with the group. "+npc.name+" makes sure you feel included.\n\nThe moment was saved for everyone who joined, and each resident's friendship grew.";
        setReaction("heart");join.disabled=true;join.textContent="Group moment saved for everyone ✓";
      });
      choices.append(join);addCastBackButton();
    }

    const actions = [
      {
        label: "🎮 Play together",
        run: showHangout
      },
      {
        label: "🌤 Daily life",
        run: showDailyLife
      },
      {
        label: "✨ Surprise encounter",
        run: showSurpriseEncounter
      },
      {
        label: "🌟 Unexpected encounters",
        run: showUnexpectedEncounter
      },
      {
        label: "📚 Memory album",
        run: showMemoryAlbum
      },
      {
        label: "👥 Group moment",
        run: showGroupMoment
      },
      {
        label: "🤝 Cast friendships",
        run: showCastFriendships
      },
      {
        label: "📖 Story",
        run: showStory
      },
      {
        label: "💜 Get to know them",
        run: showHeartTalk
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
          setReaction("shy");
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

    card.append(directory, container);
  }

  function start() {
    setupNPC();

    // Lounge Cast navigation is handled by layout.js as a first-class
    // destination in the "Your Lounge, Your Pace" hub. This module only
    // renders the daily resident and story experience.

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
