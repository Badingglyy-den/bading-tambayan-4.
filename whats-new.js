(() => {
"use strict";
const root=document.getElementById("whatsNew");
if(!root)return;
const toggle=root.querySelector("#whatsNewToggle");
const content=root.querySelector("#whatsNewContent");
const dot=root.querySelector("#whatsNewDot");
const STORAGE_KEY="bt_whats_new_seen_v1";
// Change this ID and add a note whenever a new release is published.
const UPDATE_ID="2026-12-07-neighborhood-adventure1";
const notes=[
{icon:"🔥",title:"The Campfire is open in Public Tambayan",text:"Visit the Campfire when you need to rant, open up, ask for advice, or share a small win. Choose the kind of support you need, and connect through a dedicated feed with gentle reactions."},
{icon:"🌱",title:"Community Garden has its own Lounge entrance",text:"Open Community Garden directly from the Lounge destinations. Visit Daily Poll, Mood Garden, and My Little Patch, then unfold five more garden paths whenever you feel like exploring."},
{icon:"🧺",title:"Barangay Chronicles has new places and changing neighborhood events",text:"Explore the Palengke for market shopping and basket-prep activities, or visit the Jeepney Stop to choose routes and get ready for your ride. The neighborhood also has changing little events, from market specials and basketball games to clean-up drives and fresh merienda. Your basketball court, tricycle terminal, and resident screens remain available."},
{icon:"🧭",title:"Explore Barangay Chronicles one destination at a time",text:"Start with Explore Barangay, then enter the basketball court for its own game modes, team settings, and free-throw challenge, or visit the tricycle terminal for route choices, dispatch settings, and a pre-trip checklist. Each place now has its own screen and activities."},
{icon:"🏘️",title:"Every Barangay Chronicles resident has a place of their own",text:"Tap Aling Nena, Kuya Jun, or Tita Baby to enter a dedicated illustrated screen. Explore their own activities, stories, and little adventures, then return to the neighborhood hub whenever you like."},
{icon:"🇵🇭",title:"Barangay Chronicles brings Pinoy neighborhood life to the Lounge",text:"Explore an illustrated Filipino neighborhood with a sari-sari store, carinderia, basketball court, tricycle and tambayan sa kanto. Visit each spot and choose playful Taglish conversations with familiar neighborhood characters. This is the first district, with more streets, residents and events planned."},
{icon:"🏮",title:"Community Garden becomes The Gathering Grounds",text:"Choose a shared project — Lantern Village, the Community Clubhouse, or the Mysterious Station — and contribute once a day with supplies, ideas, or encouragement. Everyone’s contributions build the same community progress and unlock visible project milestones. Your previous Garden, personal keepsakes, Daily Poll, and Mood Garden are preserved in a tucked-away archive."},
{icon:"🗝️",title:"Secret Encounters are waiting between the worlds",text:"Follow three connected mysteries across the Chaos Arcade, Mystery Library, and Comfort Corner. Meet Bibi, Ruru, and Yuki in unexpected places, choose how each encounter unfolds, and keep your discoveries in a personal journal. Each first-time encounter grants 12 XP, with a 20 XP completion bonus. Progress saves with your Tambayan account."},
{icon:"🛍️",title:"My Space now has its own Collection and Space Shop",text:"My Room, My Collection, and the Space Shop now have separate sections. Your owned decorations appear in your collection, and you can preview furniture before exchanging Stars. The main Tambayan Star Shop stays separate. Existing room arrangements are preserved."},
{icon:"🏡",title:"Your first My Space room is open",text:"Enter your own cozy illustrated room, change its atmosphere, rearrange the starter furniture, and interact with your little companion. Your room choices save to your Tambayan account and stay separate from the website-wide theme."},
{icon:"🎁",title:"A Prize Counter has opened in the Game Corner",text:"Save the tickets you earn from booth games and exchange them for four one-time keepsakes: Golden Ticket Pin, Arcade Star Badge, Detective Lens Charm, and Bullseye Ribbon. Your ticket balance and collection are saved with your account."},
{icon:"🎟️",title:"The Game Corner now has six playable booths",text:"Visit the Lucky Spin Booth, Quick Play reaction arcade, Mystery Challenge, precision Skill Games, and a fresh Daily Arcade word scramble. The existing Tambayan Game Show stays available as its own booth. Earn daily XP through the normal Tambayan reward system and collect Game Corner tickets as you play."},
{icon:"👥",title:"Meet all 14 Lounge Cast residents",text:"The Lounge Cast now opens with a visible directory of all 14 residents, each with their own portrait, name, and character title. Tap any resident to open their personal conversations, activities, friendship progress, stories, and memory album. Today’s featured resident is marked separately."},
{icon:"🌤",title:"The Lounge Cast has a life beyond conversations",text:"Check each resident’s changing daily scene, discover a once-a-day surprise encounter, collect your shared moments in a personal memory album, and join playful group scenes with other residents. These additions use each resident’s existing story memory and keep your friendship bonds, stories, and equipped looks intact."},
{icon:"💜",title:"The Lounge Cast has deeper conversations and reactions",text:"Get to know all 14 residents through personal questions and character-specific answers. Each resident remembers which topics you have explored, and closer friendships unlock more private conversations. Their portraits now react with expressive movement and mood animations when you interact. Existing friendship bonds, stories, and equipped looks are preserved."},
{icon:"💜",title:"The Lounge Cast can now play with you",text:"Meet a daily resident for a character-specific mini activity: guide Lumi’s star, solve Bibi’s snack mystery, help Nubi make a kinder forecast, uncover Ruru’s keepsake, and more. Complete a daily hangout to grow your friendship bond and watch the friendship meter progress. Your existing stories, clues, endings, and account progress remain intact."},
{icon:"🔢",title:"Sudoku now generates fresh puzzles",text:"Every board uses a randomized valid 6×6 solution, with six progressive difficulty steps and a changing set of empty cells. Check your entries, clear each board, and keep the original 16 XP completion reward."},
{icon:"🎨",title:"Color Reaction becomes Chromatic Rush",text:"Master 30 rounds across ten color levels. Choose Classic, timed Sprint, or Precision with only three mistakes allowed. Sprint wrong taps cost three seconds; the original completion reward remains in place."},
{icon:"🔎",title:"Spot the Difference becomes a 24-stage expedition",text:"Explore six illustrated scenes across Warm-up, Focused, Expert, and Master difficulty. Reveal up to two optional detail clues per stage; each clue reduces the stage XP reward. Original stage rewards remain unchanged when you solve without hints."},
{icon:"🧠",title:"Memory Match becomes a three-level recall challenge",text:"Choose Cozy, Classic, or Expert boards with 12, 16, or 20 cards. Track your moves and time, see your best move count for each difficulty during the current session, and keep the original completion reward."},
{icon:"🧮",title:"Quick Math becomes Math Quest",text:"Choose Warm-up, Focused, or Expert challenges, from basic arithmetic to multi-step equations. Reveal optional hints, track solved problems and streaks, and keep the original 8 XP reward for each correct answer."},
{icon:"🎯",title:"Higher or Lower becomes Number Hunt",text:"Choose Chill, Classic, Expert, or Genius ranges from 1–50 up to 1–500. Use warmer/colder clues, review your guess history, avoid repeats, and build a streak while keeping the original 8 XP reward."},
{icon:"🕵️",title:"Emoji Detective has become a three-case Casebook",text:"Investigate the Missing Moonstone, the Last Train Ticket, and the Vanishing Recipe. Compare evidence, check suspect statements, reconstruct timelines, and make three deductions in each case to earn XP."},
{icon:"🧠",title:"Color Memory now gets harder as you improve",text:"Remember longer sequences as the rounds progress. The preview speeds up through Warm-up, Focused, Advanced, Expert, and Master tiers. Your personal-best record is preserved."},
{icon:"⏱️",title:"Memory Under Pressure is now in the Arcade",text:"The Number Blink challenge has evolved into a progressive timed memory game. Memorize longer numbers, race the answer timer, and build a personal-best level. Your existing Dopamine District records remain preserved."},
{icon:"🔤",title:"Word Scramble has grown into Word Lab",text:"Try 25 words across Easy, Medium, and Hard tiers, with category labels and optional clues. Build a solving streak, choose your difficulty, and keep your progress in the wider Arcade rewards system."},
{icon:"🧩",title:"Emoji Decoder becomes Emoji Cipher",text:"Solve 24 picture puzzles across Easy, Medium, and Hard. Choose a difficulty, reveal optional clues, and build a decoding streak. Correct answers continue to use the existing Arcade reward system."},
{icon:"🕵️",title:"Riddle Room now has Case Files",text:"Take on 29 riddles across Easy, Medium, and Hard. Each case has an optional hint, category label, and solving-streak tracker. Correct solutions keep the original 8 XP reward."},
{icon:"🔐",title:"Code Breaker becomes Crack the Vault",text:"Choose Starter, Standard, Expert, or Vault difficulty. Crack unique 3- to 6-digit codes, review your guess history, and build a solving streak. The existing 10 XP reward remains."},
{icon:"🎯",title:"Odd One Out becomes Think Sideways",text:"Solve 30 reasoning puzzles across Easy, Medium, and Hard. Spot the outsider in science, language, geography, numbers, and more. Reveal optional clues, read explanations, and build a solving streak while keeping the original 8 XP reward."},
{icon:"🧠",title:"Pattern Panic becomes Sequence Lab",text:"Crack 30 number and letter sequences across Easy, Medium, and Hard. Learn each hidden rule with optional hints and clear explanations, track solved puzzles and streaks, and keep the original 8 XP reward."},
{icon:"🎮",title:"Chaos Arcade is easier to explore",text:"Find a game by name or filter the collection by Starter, Warm-up, Intermediate, Advanced, or Expert difficulty. The new search and level filters make the 25-game arcade easier to navigate on phones and desktops."},
{icon:"🎪",title:"The Little Festival has arrived",text:"Visit the Fortune Booth for playful fortunes, open Mystery Gifts, spin the Festival Wheel, create a festival photo card, and collect stamps in your Festival Passport. Pop-up activities bring fresh surprises to the Lounge."},
{icon:"🕯️",title:"Enter The Secret Society",text:"Investigate connected mysteries, examine evidence, compare persons of interest, and make your accusation only after studying the clues. Your discoveries unfold across three investigations."},
{icon:"🎨",title:"The Creative Clubhouse is open",text:"Pass a story along in Story Relay, make a meme caption, share a little talent, and send Tiny Kindness Postcards. A cozy creative space for making things together."},
{icon:"🎤",title:"The Tambayan Game Show is now in the Lounge",text:"Gather 2–6 players for secret bids, sealed vault choices, and a final wager. Pass the device around and see who takes the studio crown."},
{icon:"💬",title:"Public Tambayan chatroom got a layout refresh",text:"Message cards, sender details, timestamps, replies, reactions, and media now have a cleaner, more readable layout—while the existing community and messaging features remain in place."},
{icon:"☁️",title:"World 11 has become The Dreamscape",text:"The Enchanted Atlas has been replaced by three dream destinations: The Cloud Garden, The Echo Library, and The Moonlit Shore. Find nine memories, awaken each destination’s wonder, solve its riddle, and uncover the Moonflower Sanctuary, Forbidden Wing, and Submerged Sanctuary. The environments now respond as you progress: flowers bloom, library pages and shelves stir, and the moonlit tide rises. Your discoveries stay in your personal Dream Journal and Memory Collection."},
{icon:"🌌",title:"Explore the Dreamkeeper’s Observatory",text:"The secret fourth destination is now a multi-chapter exploration. Search the Star Map, Empty Hourglass, and Keeper’s Locket; restore the lantern sequence; then meet the figure waiting beyond the stars. The room now reacts as you investigate: constellations appear, the telescope sweeps the sky, the hourglass stirs, and the locket glows. Your clues and journal discoveries save with your Dreamscape progress. Find the hidden constellation after collecting all three traces; the Waking Door now waits until the entire Observatory story is complete."},
{icon:"🌠",title:"The Dreamscape now has a cinematic finale",text:"After completing the three realms and the Dreamkeeper’s Observatory, choose how your journey ends. Watch the Cloud Garden, Echo Library, and Moonlit Shore converge beneath an animated constellation. Each choice has its own visual ending: release the dreams, keep the lantern, or carry their light between worlds."},
{icon:"🧩",title:"Advanced Operations are open in four worlds",text:"Take on a multi-evidence museum investigation, a chained four-lock field hunt, a fuel-limited deep-space navigation mission, a controlled-variable laboratory simulation, and a six-round working-memory challenge. Progress is saved separately on this device."},
{icon:"🧩",title:"More puzzles, riddles, and detective rounds",text:"The Arcade now has a much larger mix of riddles, odd-one-out questions, number and letter patterns, and evidence-based mini cases. The Tambayan game corner also has more roleplay mysteries, plot starters, hot takes, and courtroom debates."},
{icon:"🏅",title:"The Badge & Collection system has grown",text:"Explore new world-themed badges, track collection completion, claim bonus stars and collector badges for completed sets, and view earned badges in one showcase. Existing progress is preserved."},
{icon:"🕶️",title:"Public Tambayan has an Anonymous Corner",text:"Choose to post anonymously, comment anonymously, and browse a dedicated anonymous feed. Your account remains attached privately for community moderation."},
{icon:"📊",title:"Polls, questions, and community activities",text:"Start a poll with up to four choices, open a discussion, or share a community activity. Members can vote and see live totals in the feed."},
{icon:"☀️",title:"A daily tambay prompt",text:"A fresh conversation starter gives everyone an easy way to join in. Save posts you want to come back to, react, and comment."},
{icon:"🧠",title:"Dopamine District is here",text:"Explore the Quick Dopamine Arcade, Sensory Reset Room, Where Did I Put It?, and Hyperfocus Interior Studio—interactive spaces designed for different moods and play styles."},
{icon:"🔎",title:"Where Did I Put It? has six detailed rooms",text:"Search the Kitchen, Basement, Bedroom, Garage, Laundry Room, and Living Room, each with eight unique target objects and room-specific clutter."},
{icon:"🌙",title:"Dopamine District now has a dark midnight look",text:"The world now uses a darker interface with brighter, easier-to-read text while keeping each attraction's colorful personality."},
{icon:"📲",title:"Bading Tambayan can now live on your home screen",text:"Install the website as an app-like shortcut on your phone. It still opens the same Tambayanverse, with the same account and features."},
{icon:"🌱",title:"The Community Garden has more places to explore",text:"Visit the Wish Tree, Little Acts, Big Blooms, Garden Notes, Firefly Moments, and Seasonal Greenhouse."},
{icon:"📖",title:"The Diary has new keepsake rooms",text:"Try the Random Drawer, unsent letters, Message in a Bottle, Museum of Me, Red Thread, and hidden page notes."},
{icon:"🎵",title:"The Forgotten Attic Music Box can play melodies",text:"Listen to its original little music-box tunes, then replay or stop the sound whenever you like."}
];;
let seen="";
try{seen=localStorage.getItem(STORAGE_KEY)||"";}catch(_){}
if(seen===UPDATE_ID)dot.hidden=true;
toggle.addEventListener("click",()=>{
const opening=content.hidden;
content.hidden=!opening;
toggle.setAttribute("aria-expanded",String(opening));
toggle.querySelector(".whats-new-label").textContent=opening?"Hide updates":"See what's new";
if(opening){dot.hidden=true;try{localStorage.setItem(STORAGE_KEY,UPDATE_ID);}catch(_){}}
});
const list=root.querySelector("#whatsNewList");
const makeItem=(note,collapsible=false)=>{
const icon=document.createElement("span");icon.className="whats-new-icon";icon.setAttribute("aria-hidden","true");icon.textContent=note.icon;
const heading=document.createElement("span");heading.className="whats-new-entry-title";heading.textContent=note.title;
const paragraph=document.createElement("p");paragraph.textContent=note.text;
if(collapsible){
const item=document.createElement("details");item.className="whats-new-entry";
const summary=document.createElement("summary");summary.append(icon,heading);
const hint=document.createElement("span");hint.className="whats-new-entry-hint";hint.textContent="Details";summary.append(hint);
item.append(summary,paragraph);return item;
}
const item=document.createElement("article");item.className="whats-new-item";
const copy=document.createElement("div");const title=document.createElement("h3");title.textContent=note.title;
copy.append(title,paragraph);item.append(icon,copy);return item;
};
const categoryFor=(note)=>{
const value=(note.title+" "+note.text).toLowerCase();
if(/my space|my room|space shop|prize counter|badge & collection|collectible|collection completion/.test(value))return "Personal spaces & collectibles";
if(/lounge cast|resident|public tambayan|anonymous corner|polls|daily tambay|community activity|creative clubhouse|game show|chatroom|community garden|kindness postcard/.test(value))return "Community & characters";
if(/sudoku|color reaction|spot the difference|memory match|quick math|higher or lower|emoji detective|color memory|memory under pressure|word lab|emoji cipher|riddle room|crack the vault|think sideways|sequence lab|chaos arcade|arcade|game corner|game corner|advanced operations/.test(value))return "Games & challenges";
if(/dreamscape|dreamkeeper|secret encounter|secret society|festival|diary|forgotten attic|dopamine district|where did i put|world 11|world 10|mystery library|expedition|little festival|wish tree|seasonal/.test(value))return "Worlds & discoveries";
if(/home screen|install|music box/.test(value))return "Website & app improvements";
return "Worlds & discoveries";
};
const latest=notes.slice(0,3);
const archive=notes.slice(3);
const latestSection=document.createElement("section");latestSection.className="whats-new-latest";
const latestHeading=document.createElement("h3");latestHeading.className="whats-new-section-title";latestHeading.textContent="Fresh from the universe";
const latestGrid=document.createElement("div");latestGrid.className="whats-new-latest-grid";
latest.forEach(note=>latestGrid.append(makeItem(note)));
latestSection.append(latestHeading,latestGrid);list.append(latestSection);
const groups=new Map();
archive.forEach(note=>{const category=categoryFor(note);if(!groups.has(category))groups.set(category,[]);groups.get(category).push(note);});
const order=["Worlds & discoveries","Games & challenges","Community & characters","Personal spaces & collectibles","Website & app improvements"];
const archiveHeading=document.createElement("h3");archiveHeading.className="whats-new-section-title whats-new-archive-title";archiveHeading.textContent="Explore the update archive";
list.append(archiveHeading);
const archiveGrid=document.createElement("div");archiveGrid.className="whats-new-categories";
order.forEach(category=>{
const entries=groups.get(category);if(!entries||!entries.length)return;
const details=document.createElement("details");details.className="whats-new-category";
const summary=document.createElement("summary");
const label=document.createElement("span");label.className="whats-new-category-name";label.textContent=category;
const count=document.createElement("span");count.className="whats-new-category-count";count.textContent=entries.length+" updates";
summary.append(label,count);details.append(summary);
const body=document.createElement("div");body.className="whats-new-category-items";
entries.forEach(note=>body.append(makeItem(note,true)));
details.append(body);archiveGrid.append(details);
});
list.append(archiveGrid);
const total=document.createElement("p");total.className="whats-new-total";total.textContent=notes.length+" updates, organized so you can find what you’re looking for.";
list.append(total);
})();
