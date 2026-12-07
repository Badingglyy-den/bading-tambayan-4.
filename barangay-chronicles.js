(() => {
"use strict";
const root=document.getElementById("btBarangayChronicles");
if(!root||root.dataset.ready)return;
root.dataset.ready="true";
root.innerHTML=`
<div class="bc-shell">
 <header class="bc-hero">
  <div class="bc-hero-top"><span class="bc-kicker">ISANG MUNTING BARANGAY · MARAMING KUWENTO</span><span class="bc-weather">☀️  3:24 PM <i>•</i> 32°C</span></div>
  <h2>Barangay Chronicles <span>🇵🇭</span></h2>
  <p>Welcome sa barangay! May tindahan, may kainan, may court, at siyempre… maraming ganap. Ikot-ikot ka muna. Baka may chika.</p>
  <div class="bc-hero-tags"><span>🏘️ Neighborhood life</span><span>💬 Kwentuhang Pinoy</span><span>🎉 Everyday adventures</span></div>
  <button class="bc-explore-entry" type="button" data-explore>🧭 Explore Barangay <span>Enter the neighborhood ↗</span></button>
 </header>
 <div class="bc-scene-wrap" hidden>
  <div class="bc-scene" role="group" aria-label="Illustrated Filipino neighborhood with sari-sari store, carinderia, basketball court, tricycle and colorful houses">
   <svg class="bc-landscape" viewBox="0 0 1200 620" preserveAspectRatio="xMidYMid slice" role="img" aria-label="A sunny Filipino barangay street with colorful homes, sari-sari store, carinderia, basketball court and a tricycle">
    <defs>
     <linearGradient id="bcSky" x2="0" y2="1"><stop stop-color="#76c5e2"/><stop offset="1" stop-color="#d8f1df"/></linearGradient>
     <linearGradient id="bcRoad" x2="0" y2="1"><stop stop-color="#c5b49c"/><stop offset="1" stop-color="#8e806f"/></linearGradient>
     <linearGradient id="bcStore" x2="0" y2="1"><stop stop-color="#ffe19a"/><stop offset="1" stop-color="#e9a94f"/></linearGradient>
     <linearGradient id="bcHouse" x2="0" y2="1"><stop stop-color="#f7c6a1"/><stop offset="1" stop-color="#df8e78"/></linearGradient>
     <filter id="bcShadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="9" stdDeviation="7" flood-color="#355044" flood-opacity=".25"/></filter>
     <pattern id="bcTiles" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 0H22V22" fill="none" stroke="#9c6a46" stroke-opacity=".25" stroke-width="2"/></pattern>
    </defs>
    <rect width="1200" height="620" fill="url(#bcSky)"/>
    <circle cx="1000" cy="105" r="55" fill="#ffe79c"/><circle cx="1000" cy="105" r="78" fill="#ffe79c" opacity=".2"/>
    <g class="bc-clouds" fill="#fff" opacity=".78"><path d="M120 125c-35 0-35-39 0-39 12-35 66-29 70 2 35-4 43 38 7 38z"/><path d="M720 78c-24 0-25-28 0-28 10-26 47-22 51 2 25-3 31 26 5 26z"/></g>
    <path d="M0 250Q180 160 350 240T720 220T1200 225V390H0Z" fill="#86b77a"/>
    <path d="M0 300Q190 220 380 300T760 275T1200 285V425H0Z" fill="#6ca66d"/>
    <g opacity=".95">
     <path d="M0 287L0 183 90 145 178 183V315H0Z" fill="#f2c28b" stroke="#85513b" stroke-width="8"/><path d="M-8 188L90 127 188 188" fill="none" stroke="#a64d3b" stroke-width="19"/><rect x="24" y="220" width="43" height="56" fill="#8bc4c2" stroke="#fff0d4" stroke-width="7"/><rect x="106" y="220" width="43" height="56" fill="#8bc4c2" stroke="#fff0d4" stroke-width="7"/>
     <path d="M1000 290V175L1090 137 1180 175V305H1000Z" fill="#f0d49a" stroke="#88553b" stroke-width="8"/><path d="M990 180L1090 120 1190 180" fill="none" stroke="#b75b45" stroke-width="20"/><rect x="1024" y="218" width="42" height="58" fill="#8fc4c2" stroke="#fff0d4" stroke-width="7"/><rect x="1105" y="218" width="42" height="58" fill="#8fc4c2" stroke="#fff0d4" stroke-width="7"/>
    </g>
    <path d="M0 345Q300 300 600 350T1200 335V620H0Z" fill="#9bc878"/>
    <path d="M0 480Q300 430 610 475T1200 455V620H0Z" fill="#83b96f"/>
    <g filter="url(#bcShadow)">
     <path d="M95 355V215L220 155 350 215V390H95Z" fill="url(#bcStore)" stroke="#75452f" stroke-width="10"/>
     <path d="M78 220L220 140 365 220" fill="none" stroke="#a74638" stroke-width="24" stroke-linejoin="round"/>
     <path d="M110 245H336V285H110Z" fill="#f7e5b5" stroke="#75452f" stroke-width="6"/>
     <text x="223" y="272" font-size="24" font-weight="900" text-anchor="middle" fill="#6c3928" letter-spacing="2">SARI-SARI</text>
     <rect x="124" y="303" width="195" height="72" rx="5" fill="#7db8b0" stroke="#75452f" stroke-width="7"/>
     <path d="M144 306V374M173 306V374M202 306V374M231 306V374M260 306V374M289 306V374" stroke="#fff0cf" stroke-width="7"/>
     <g><rect x="135" y="319" width="22" height="28" rx="4" fill="#f26e58"/><rect x="165" y="314" width="22" height="34" rx="4" fill="#f6d15c"/><rect x="195" y="322" width="22" height="26" rx="4" fill="#8c79c5"/><rect x="225" y="316" width="22" height="32" rx="4" fill="#e77f9c"/><rect x="255" y="320" width="22" height="28" rx="4" fill="#68a8a0"/></g>
     <rect x="175" y="375" width="85" height="95" fill="#7d4934" stroke="#603b2d" stroke-width="7"/><circle cx="245" cy="420" r="5" fill="#f6d27a"/>
    </g>
    <g filter="url(#bcShadow)">
     <path d="M850 345V230L965 180 1080 230V385H850Z" fill="#f4d9b4" stroke="#80533a" stroke-width="9"/>
     <path d="M832 234L965 165 1097 234" fill="none" stroke="#b65b44" stroke-width="23"/>
     <path d="M875 255H1055V292H875Z" fill="#d9684c" stroke="#80533a" stroke-width="5"/>
     <text x="965" y="281" font-size="19" text-anchor="middle" font-weight="900" fill="#fff4dc">KAINAN NI NENA</text>
     <rect x="880" y="310" width="150" height="66" fill="#fff0d4" stroke="#80533a" stroke-width="6"/>
     <path d="M900 310V376M930 310V376M960 310V376M990 310V376" stroke="#c58a5b" stroke-width="3"/>
     <g font-size="31"><text x="896" y="357">🍲</text><text x="943" y="357">🍚</text><text x="988" y="357">🥘</text></g>
    </g>
    <g filter="url(#bcShadow)">
     <path d="M440 345L600 310 760 345 760 445 440 445Z" fill="#d68a58" stroke="#f8e6c8" stroke-width="8"/>
     <path d="M600 318V439M455 393H745" stroke="#f8e6c8" stroke-width="5" fill="none"/>
     <circle cx="600" cy="390" r="40" fill="none" stroke="#f8e6c8" stroke-width="5"/>
     <path d="M600 305V280H630V305" fill="none" stroke="#754b38" stroke-width="7"/>
     <rect x="625" y="258" width="9" height="34" fill="#754b38"/><path d="M630 260L660 270" stroke="#754b38" stroke-width="6"/>
     <text x="600" y="430" fill="#fff5df" font-size="19" font-weight="900" text-anchor="middle">BARANGAY COURT</text>
    </g>
    <g fill="#477f50" stroke="#6d4c34" stroke-width="8"><path d="M45 420Q-15 335 30 285Q80 320 62 390Q100 320 132 305Q150 370 80 425Z"/><path d="M1120 430Q1080 340 1125 280Q1170 330 1150 405Q1195 330 1230 320Q1240 390 1165 435Z"/></g>
    <g stroke="#74513b" stroke-width="10"><path d="M68 420L88 515M1150 425L1135 520"/></g>
    <g fill="#ffdb91"><path d="M380 190l-35-40 40 20 28-43 4 53z"/><path d="M790 180l-30-35 38 17 24-42 7 50z"/></g>
    <g class="bc-market-stall" filter="url(#bcShadow)">
     <path d="M352 397H486V474H352Z" fill="#b77b4b" stroke="#714b34" stroke-width="7"/>
     <path d="M340 398L356 345H480L498 398Z" fill="#fff0c8" stroke="#714b34" stroke-width="7"/>
     <path d="M348 390L359 350H382L377 398H354Z" fill="#d95f4c"/><path d="M382 350H408L409 398H377Z" fill="#f2c65c"/><path d="M408 350H434L440 398H409Z" fill="#5d9a69"/><path d="M434 350H470L488 398H440Z" fill="#d95f4c"/>
     <path d="M366 415H470V465H366Z" fill="#f5d9a7" stroke="#714b34" stroke-width="4"/>
     <g><circle cx="385" cy="435" r="12" fill="#e46c4d"/><circle cx="413" cy="435" r="12" fill="#83ad55"/><circle cx="442" cy="435" r="12" fill="#f1c34f"/><path d="M381 423l4-8 5 8M409 423l4-8 5 8M438 423l4-8 5 8" stroke="#557b48" stroke-width="4" fill="none"/></g>
     <text x="419" y="486" text-anchor="middle" font-size="13" font-weight="900" fill="#fff4d5">PALENGKE</text>
    </g>
    <path d="M0 505Q250 470 500 510T1000 500T1200 500V620H0Z" fill="url(#bcRoad)"/>
    <path d="M0 520Q250 485 500 525T1000 515T1200 515" fill="none" stroke="#f2dfbf" stroke-width="12"/>
    <path d="M0 586Q250 551 500 591T1000 581T1200 581" fill="none" stroke="#f2dfbf" stroke-width="12"/>
    <g stroke="#3e3a38" stroke-width="4" fill="none"><path d="M0 92Q330 165 650 95T1200 100"/><path d="M0 120Q330 193 650 123T1200 128"/></g>
    <g fill="#fff0c8" stroke="#9b593d" stroke-width="3"><path d="M420 105l28 0 0 28-28 0z"/><path d="M470 114l28 0 0 28-28 0z"/><path d="M520 120l28 0 0 28-28 0z"/></g>
    <g class="bc-jeepney-art" transform="translate(790 455)" filter="url(#bcShadow)">
     <circle cx="34" cy="78" r="20" fill="#292e32" stroke="#f4dfb8" stroke-width="7"/><circle cx="158" cy="78" r="20" fill="#292e32" stroke="#f4dfb8" stroke-width="7"/>
     <path d="M10 32Q12 18 34 18H143Q165 18 177 43L190 75H0L10 32Z" fill="#e7b94e" stroke="#694b34" stroke-width="7"/>
     <path d="M34 25H143L157 52H24Z" fill="#8bc8d0" stroke="#694b34" stroke-width="5"/>
     <path d="M0 58H184V76H0Z" fill="#d94e43" stroke="#694b34" stroke-width="5"/>
     <path d="M49 25V51M82 25V51M116 25V51" stroke="#fff1c8" stroke-width="4"/>
     <text x="91" y="70" text-anchor="middle" font-size="11" font-weight="900" fill="#fff7df">MABUHAY</text>
    </g>
    <g class="bc-moving-trike" transform="translate(510 455)" filter="url(#bcShadow)">
     <circle cx="28" cy="62" r="26" fill="#292e32" stroke="#e7d5b4" stroke-width="8"/><circle cx="28" cy="62" r="8" fill="#b6a58e"/>
     <circle cx="152" cy="62" r="26" fill="#292e32" stroke="#e7d5b4" stroke-width="8"/><circle cx="152" cy="62" r="8" fill="#b6a58e"/>
     <path d="M24 40L38 0H127L151 43Z" fill="#e8bd52" stroke="#684c34" stroke-width="7"/>
     <path d="M48 5H118L132 36H38Z" fill="#8bc8ce" stroke="#684c34" stroke-width="5"/>
     <path d="M0 42H165L180 60H-5Z" fill="#d74e43" stroke="#684c34" stroke-width="6"/>
     <path d="M65 5V36M105 5V36" stroke="#f7edce" stroke-width="5"/>
     <text x="88" y="57" font-size="13" font-weight="900" fill="#fff3d5" text-anchor="middle">BAYANIHAN</text>
    </g>
    <g class="bc-walking-neighbors" fill="#f4c8a1" stroke="#6f4c3a" stroke-width="4"><circle cx="390" cy="455" r="17"/><path d="M375 475L365 515H412L406 475Z" fill="#4e87a0"/><circle cx="790" cy="450" r="16"/><path d="M775 470L766 510H810L806 470Z" fill="#d46e5e"/></g>
    <g fill="#f5d56e"><circle cx="390" cy="455" r="6"/><circle cx="790" cy="450" r="6"/></g>
    <g opacity=".55" fill="#fff"><circle cx="350" cy="550" r="3"/><circle cx="850" cy="570" r="4"/><circle cx="730" cy="520" r="2"/></g>
   </svg>
   <div class="bc-scene-caption"><span>📍 Barangay Mabuhay</span><span>Choose a destination to enter</span></div>
   <button class="bc-hotspot store" type="button" data-place="store">🛒 Sari-sari store <b>↗</b></button>
   <button class="bc-hotspot kainan" type="button" data-place="kainan">🍛 Carinderia <b>↗</b></button>
   <button class="bc-hotspot court" type="button" data-place="court">🏀 Barangay court <b>↗</b></button>
   <button class="bc-hotspot kanto" type="button" data-place="kanto">🛺 Tricycle terminal <b>↗</b></button>
   <button class="bc-hotspot market" type="button" data-place="market">🧺 Palengke <b>↗</b></button>
   <button class="bc-hotspot jeepney" type="button" data-place="jeepney">🚌 Jeepney stop <b>↗</b></button>
  </div>
 </div>
 <div class="bc-lower" hidden>
  <section class="bc-event-card" aria-live="polite"><div class="bc-event-mark">📣</div><div><span class="bc-kicker">MAY GANAP SA BARANGAY</span><strong data-event-title>Balitang Barangay</strong><p data-event-copy>May bagong kuwento sa bawat ikot mo.</p></div><span class="bc-event-tag">TODAY</span></section>
  <section class="bc-card bc-talk" aria-live="polite">
   <div class="bc-card-heading"><span class="bc-round-icon">💬</span><div><div class="bc-kicker">MAY GANAP SA BARANGAY</div><h3 id="bc-title">Tambay muna tayo!</h3></div><span class="bc-live">● LIVE</span></div>
   <div class="bc-dialogue"><div class="bc-speaker" id="bc-speaker">Aling Nena</div><div id="bc-line">O, bagong mukha! Dito ka lang. Bawal ang nahihiya sa tindahan ko. Joke lang. Ano'ng hanap mo?</div></div>
   <div class="bc-choices" id="bc-choices">
    <button class="bc-choice" type="button" data-reply="hello">Makikichika lang po.</button>
    <button class="bc-choice" type="button" data-reply="snack">May piso-pisong chichirya pa?</button>
    <button class="bc-choice" type="button" data-reply="sukli">May panukli po kayo sa isang libo?</button>
   </div>
  </section>
  <aside class="bc-card bc-residents-card">
   <div class="bc-card-heading"><span class="bc-round-icon">🏘️</span><div><div class="bc-kicker">MGA KAPITBAHAY</div><h3>Mga kilala sa lugar</h3></div></div>
   <button class="bc-resident" type="button" data-resident="nena"><span class="bc-face bc-nena">👩🏻‍🦱</span><span class="bc-resident-copy"><strong>Aling Nena</strong><small>Tindera. Updated sa lahat.</small></span><span class="bc-status">Kausapin ↗</span></button>
   <button class="bc-resident" type="button" data-resident="jun"><span class="bc-face bc-jun">🧔🏽</span><span class="bc-resident-copy"><strong>Kuya Jun</strong><small>Tricycle driver, walking barangay news.</small></span><span class="bc-status">Kausapin ↗</span></button>
   <button class="bc-resident" type="button" data-resident="baby"><span class="bc-face bc-baby">👵🏼</span><span class="bc-resident-copy"><strong>Tita Baby</strong><small>May tanong lang daw. Marami pala.</small></span><span class="bc-status">Kausapin ↗</span></button>
   <p class="bc-notice">Dito, kahit simpleng araw may kuwento. Babalik ka pa, ha?</p>
  </aside>
 </div>
</div>`;
const title=root.querySelector("#bc-title"),speaker=root.querySelector("#bc-speaker"),line=root.querySelector("#bc-line"),choices=root.querySelector("#bc-choices");
const barangayEvents=[
{title:"May mini palengke sale!",copy:"May bagong dating na gulay at prutas. Silip sa palengke bago maubos ang mangga."},
{title:"Jeepney traffic sa kanto",copy:"Medyo mahaba ang pila sa sakayan. Planuhin ang ruta at magbaon ng pasensya."},
{title:"May liga sa barangay court",copy:"May friendly basketball game mamaya. Baka kailangan nila ng shooter o taga-cheer."},
{title:"Kapitbahay clean-up drive",copy:"May naglilinis ng paligid ngayong hapon. Puwedeng tumulong kahit saglit lang."},
{title:"May bagong turon sa tindahan!",copy:"Mainit-init pa raw. Daan muna kay Aling Nena bago mag-ikot sa barangay."}
];
function refreshBarangayEvent(){const event=barangayEvents[Math.floor(Math.random()*barangayEvents.length)];const heading=root.querySelector("[data-event-title]"),copy=root.querySelector("[data-event-copy]");if(heading)heading.textContent=event.title;if(copy)copy.textContent=event.copy;}
const scenes={
store:{title:"Sa Sari-Sari Store",speaker:"Aling Nena",line:"O, anong sa'yo? May chichirya, softdrinks, load… at konting balita. Yung balita, libre. Yung chichirya, hindi.",options:[["hello","May bagong chika po ba?","Ay naku, meron! Pero dapat may binili ka muna. Joke! Dito, lahat ng balita may libreng sawsaw."],["snack","Pabili pong tigpipisong chichirya.","Ilang piraso? Ay, teka… sukli muna natin. Hindi tayo basta-basta dito, may calculator ang tindera!"],["sukli","May panukli po kayo sa isang libo?","Isang libo?! Anak, tindahan 'to, hindi bangko! Baka may barya ka muna diyan."]]},
kainan:{title:"Kainan ni Aling Nena",speaker:"Aling Nena",line:"May adobo, giniling, pritong isda at itlog. Kanin? Siyempre meron. Hindi tayo nagpapanggap na diet dito.",options:[["ulam","Ano pong best-seller?","Yung adobo. Pero lahat best-seller kapag gutom ka na. Extra rice ka na ba?"],["budget","May budget meal po?","Meron! Budget mo, bahala na. Charot. May itlog at gulay tayo, sulit na sulit."],["takeout","Pabili pong ulam, pang-takeout.","Sige! Sabihin mo kung may sabaw. Huwag mong kalimutan ang kutsara, ha!"]]},
court:{title:"Barangay Basketball Court",speaker:"Kuya Jun",line:"Uy! Kulang kami ng isang player. Marunong ka ba? Kahit taga-cheer, pwede. Basta wag yung puro 'nice shot' kahit airball.",options:[["play","Sali ako!","Ayos! Warm-up muna. Dito, kahit friendly game, may post-game analysis na parang finals."],["cheer","Cheer lang ako.","Sige! Pero dapat malakas. Yung tipong maririnig hanggang kabilang barangay."],["excuse","Dadaan lang po ako.","Sige, pero ingat. Baka ma-recruit ka pa namin pauwi."]]},
kanto:{title:"Tambayan sa Kanto",speaker:"Kuya Jun",line:"Bossing! Sakay? O tambay muna? Dito sa kanto, isang tanong lang ang 'kamusta'… pero 30 minutes ang sagot.",options:[["ride","Magkano po papunta sa palengke?","Depende kung traffic. Pero kung chika ang usapan, libre ang extra two kilometers."],["weather","Init na init ngayon, no?","Grabe. Yung electric fan, parang nagre-resign na sa trabaho."],["gossip","Ano pong pinag-uusapan dito?","Wala naman… basta may bagong kapitbahay, may bagong episode."]]}
};
const residents={
nena:{title:"Chika sa Tindahan",speaker:"Aling Nena",line:"Ay, ikaw pala! May bagong dating na turon. Mainit-init pa. Pero teka… may narinig ka na ba tungkol sa nawawalang walis ni Kapitan?",options:[["turon","Turon muna po!","Ayan, may taste ka! Mainit pa 'yan. Huwag lang magmadali, baka pati dila mo mag-resign."],["chika","Ano pong balita?","May nag-iwan daw ng sampung paso sa tapat ng barangay hall. Hanggang ngayon walang umaamin. Ang galing magtanim, pero mahiyain!"],["help","May maitutulong po ba ako?","Kung makita mo ang nawawalang walis ni Kapitan, sabihin mo sa akin. Baka nasa court—doon kasi laging may nawawala."]]},
jun:{title:"Usapang Kanto",speaker:"Kuya Jun",line:"O, sakay! Joke lang, pahinga muna ako. Kakabalik ko lang galing palengke. May bagong ruta raw na mas mabilis… kapag walang traffic at walang tricycle na nakikipag-unahan.",options:[["route","May shortcut po ba?","Meron, pero secret. Una, ngumiti ka sa traffic enforcer. Pangalawa, tanggapin mong hindi lahat ng shortcut ay shortcut."],["trike","Paano po magmaneho ng tricycle?","Una, respeto sa pasahero. Pangalawa, tingin sa side mirror. Pangatlo, huwag makipagkarera sa jeep—hindi ito action movie."],["basket","May laro po ba sa court?","Meron mamaya! Hanap kami ng shooter. Kung hindi ka marunong, okay lang—ikaw taga-score. Basta honest ha!"]]},
baby:{title:"Tita Baby Knows",speaker:"Tita Baby",line:"Naku, sakto! May itatanong sana ako. Hindi naman ito chismis… information gathering lang. May pinagkaiba 'yon, 'di ba?",options:[["plants","Sino po may-ari ng mga paso?","Aba, hindi ko alam. Pero nakita ko si Jun na may dalang lupa kanina. Hindi ibig sabihin siya na agad ha! Observation lang."],["recipe","Ano pong sikreto sa lumpia?","Dapat maraming gulay, tamang timpla, at… huwag mong sasabihin kay Nena, pero mas masarap kapag siya ang nagluto."],["advice","May advice po kayo?","Huwag kang mangutang ng payong kapag maaraw. Kasi kapag umulan, lahat biglang busy. At laging magdala ng extra plastic."]]}
};
function talkResident(id){const r=residents[id];if(!r)return;title.textContent=r.title;speaker.textContent=r.speaker;line.textContent=r.line;choices.replaceChildren(...r.options.map(([key,label,reply])=>{const b=document.createElement("button");b.className="bc-choice";b.type="button";b.textContent=label;b.addEventListener("click",()=>{line.textContent=reply;choices.replaceChildren();const again=document.createElement("button");again.type="button";again.className="bc-choice";again.textContent="↻ May itatanong pa ako";again.addEventListener("click",()=>talkResident(id));choices.append(again);const back=document.createElement("button");back.type="button";back.className="bc-choice";back.textContent="← Balik sa barangay";back.addEventListener("click",()=>show("store"));choices.append(back);});return b;}));}
const residentScreens={
nena:{name:"Aling Nena",role:"Reyna ng Sari-Sari Store",tag:"Tindahan ni Nena",intro:"Dito nagsisimula ang lahat ng balita. May bagong paninda, may suki, at may isang nawawalang walis na pinag-uusapan ng buong barangay.",portrait:"👩🏻‍🦱",art:"nena",props:["🥫","🍬","🧃","🪴"],activities:[["snack","🥨","Pili ng merienda","Pumili ng meryenda sa counter."],["suki","🛍️","Asikasuhin ang suki","Tulungan si Nena sa isang mabilis na tindahan task."],["mystery","🧹","Imbestigahan ang nawawalang walis","May clue raw sa paligid ng tindahan."]],responses:{snack:"Pinili mo ang turon at malamig na gulaman. Approved ni Nena! Sabi niya, perfect daw 'yan habang nakikinig ng chika.",suki:"May suki na nagbayad ng ₱100 para sa ₱37 na bili. Bilangin ang sukli nang maayos—₱63! Ayos, pasado ka sa tindahan duty.",mystery:"Sa likod ng kahon ng noodles, may nakita kang maliit na bakas ng putik. Isinulat ni Nena ang clue sa kanyang maliit na notebook."}},
jun:{name:"Kuya Jun",role:"Hari ng Kanto at Tricycle Route",tag:"Terminal ni Kuya Jun",intro:"Dito nagpapahinga ang mga drayber, nagpapalitan ng ruta, at nagkukuwentuhan kung saan pinakamabigat ang traffic ngayong araw.",portrait:"🧔🏽",art:"jun",props:["🛺","🪖","🗺️","🏀"],activities:[["route","🗺️","Pumili ng ruta","Tulungan si Jun pumili ng mas maayos na biyahe."],["trike","🛺","Ayusin ang tricycle","May kailangang i-check bago bumiyahe."],["court","🏀","Hamunin sa free throw","Subukan ang tatlong tira sa barangay court."]],responses:{route:"Pinili mo ang rutang dumadaan sa eskinita. Mas maikli, pero may dalawang humps at isang asong mahilig humarang. Ingat biyahe!",trike:"Na-check mo ang gulong, ilaw, at side mirror. Sabi ni Jun, 'Safety first. Hindi tayo bida sa action movie.'",court:"Swak ang unang tira, tumama sa ring ang pangalawa, at pumasok ang pangatlo! Sabi ni Jun, may potential ka raw—pero libre muna ang tubig."}},
baby:{name:"Tita Baby",role:"Tagapag-alaga ng mga Halaman at Kuwento",tag:"Bahay ni Tita Baby",intro:"May mga paso sa veranda, lumang recipe sa kusina, at mga kuwentong hindi niya inaaming alam niya. Dito ka muna, mag-merienda tayo.",portrait:"👵🏼",art:"baby",props:["🪴","🌺","🍲","📻"],activities:[["plants","🪴","Alagaan ang mga halaman","Piliin ang tamang alaga para sa halaman niya."],["recipe","🍲","Timplahan ang lumpia","Tulungan siyang pumili ng kulang na sangkap."],["advice","📻","Makinig sa payo ni Tita","May munting life advice at kuwento siya."]],responses:{plants:"Diniligan mo ang halaman at inalis ang tuyong dahon. May bagong usbong sa paso! Sabi ni Tita Baby, 'Ayan, may progress. Hindi lahat minamadali.'",recipe:"Nadagdag mo ang carrots at sibuyas sa palaman. Tikman muna bago dagdagan ng asin—iyan ang sikreto ni Tita.",advice:"'Huwag mong ikumpara ang halaman mo sa halaman ng kapitbahay. Iba-iba ang panahon ng pamumulaklak.' Tapos binigyan ka niya ng lumpia."}}
};
function openResidentScreen(id){
 const r=residentScreens[id];if(!r)return;
 const shell=root.querySelector(".bc-shell");if(shell)shell.hidden=true;
 root.querySelector(".bc-resident-screen")?.remove();
 const screen=document.createElement("section");screen.className="bc-resident-screen bc-screen-"+r.art;screen.setAttribute("aria-label",r.name+" activity screen");
 screen.innerHTML=`<button class="bc-screen-back" type="button" data-screen-back>← Back to Barangay</button>
 <header class="bc-screen-hero"><div class="bc-screen-copy"><span class="bc-kicker">${r.tag}</span><h2>${r.name}</h2><p class="bc-screen-role">${r.role}</p><p>${r.intro}</p></div><div class="bc-screen-portrait" aria-hidden="true">${r.portrait}</div></header>
 <div class="bc-screen-art" aria-hidden="true"><div class="bc-art-sun"></div><div class="bc-art-building"></div><div class="bc-art-counter"></div><div class="bc-art-props">${r.props.map(p=>`<span>${p}</span>`).join("")}</div><div class="bc-art-ground"></div></div>
 <div class="bc-screen-body"><div class="bc-screen-heading"><div><span class="bc-kicker">ANONG GAGAWIN NATIN?</span><h3>Tambay, tulong, at konting adventure</h3></div><span class="bc-screen-stamp">3 activities</span></div>
 <div class="bc-activity-grid">${r.activities.map(([key,icon,name,desc])=>`<button type="button" class="bc-activity" data-resident-action="${key}"><span class="bc-activity-icon">${icon}</span><span><strong>${name}</strong><small>${desc}</small></span><b>↗</b></button>`).join("")}</div>
 <div class="bc-screen-result" aria-live="polite"><strong>Welcome sa ${r.tag}!</strong><p>Pumili ng activity sa taas para magsimula.</p></div></div>`;
 root.append(screen);
 screen.addEventListener("click",event=>{
  if(event.target.closest("[data-screen-back]")){screen.remove();if(shell)shell.hidden=false;return;}
  const action=event.target.closest("[data-resident-action]");if(!action)return;
  const response=r.responses[action.dataset.residentAction];if(!response)return;
  screen.querySelectorAll(".bc-activity").forEach(b=>b.classList.toggle("is-selected",b===action));
  const result=screen.querySelector(".bc-screen-result");result.innerHTML="";
  const heading=document.createElement("strong");heading.textContent="✨ "+action.querySelector("strong").textContent;
  const paragraph=document.createElement("p");paragraph.textContent=response;
  result.append(heading,paragraph);
 });
 screen.querySelector("[data-screen-back]")?.focus({preventScroll:true});
}
const locationScreens={
court:{title:"Barangay Basketball Court",eyebrow:"COURT SIDE · GAME DAY",subtitle:"Sapatos ready? Pili ng laro, ayusin ang teams, at subukan ang tira mo.",icon:"🏀",theme:"court",sections:[
{title:"Choose your game",desc:"Anong klaseng laro ang trip mo?",items:[["shootout","🎯","Free-throw shootout","Practice your accuracy."],["horse","🐴","H-O-R-S-E","Take turns matching tricky shots."],["pickup","👟","Pickup game","Set up a friendly barangay match."]]},
{title:"Court settings",desc:"I-set ang laro bago magsimula.",items:[["three","3️⃣","3 vs 3","Quick half-court game."],["five","5️⃣","5 vs 5","Full-team barangay match."],["casual","🤝","Casual mode","No pressure, puro saya."]]}
],action:"Start court activity",result:"Ready na ang court! Nagtipon ang players at nagsimula ang warm-up. May tubig sa gilid—hydrate muna bago yabang."},
terminal:{title:"Tricycle Terminal",eyebrow:"BIYAHE CENTRAL · TERMINAL",subtitle:"Pumili ng ruta, tingnan ang pila, at siguraduhing road-ready ang tricycle bago bumiyahe.",icon:"🛺",theme:"terminal",sections:[
{title:"Choose your route",desc:"Saan ang biyahe natin?",items:[["palengke","🧺","Palengke","Maikli pero maraming tawiran."],["paaralan","🏫","Paaralan","Busy tuwing uwian."],["bayan","🏘️","Town proper","Main road, minsan traffic."]]},
{title:"Dispatch settings",desc:"Ayusin ang biyahe bago umalis.",items:[["regular","🛺","Regular queue","Sundan ang pila ng pasahero."],["special","📍","Special trip","Diretso sa napiling destination."],["shared","👥","Shared ride","Pagsamahin ang magkakalapit ang ruta."]]}
],extraTitle:"🛺 Pre-trip checklist",extraHtml:`<p>Check each item before dispatch.</p><div class="bc-checklist"><label><input class="bc-extra-check" type="checkbox"> Tires and brakes</label><label><input class="bc-extra-check" type="checkbox"> Headlight and signal lights</label><label><input class="bc-extra-check" type="checkbox"> Side mirror</label><label><input class="bc-extra-check" type="checkbox"> Helmet ready</label></div>`,action:"Dispatch tricycle",result:"Naka-line up na ang biyahe! Sabi ni Kuya Jun: 'Check side mirror, signal, at pasensya. Lalo na pasensya.'"},
market:{title:"Palengke ng Barangay Mabuhay",eyebrow:"PAMILIHAN · PRESYONG KAPITBAHAY",subtitle:"Mamili ng sariwang gulay, prutas, at pang-ulam. May suki discount daw… basta kilala ka ni Aling Nena!",icon:"🧺",theme:"market",sections:[
{title:"Pili ng bibilhin",desc:"Ano ang ilalagay natin sa bayong?",items:[["gulay","🥬","Gulay bundle","Kangkong, talong, at kamatis."],["prutas","🍌","Prutas pang-merienda","Saging na saba at mangga."],["ulam","🐟","Pang-ulam","Isda at kaunting rekado."]]},
{title:"Diskarte sa pamamalengke",desc:"Paano tayo mamimili ngayon?",items:[["budget","🪙","Budget mode","Unahin ang kailangan, saka ang gusto."],["suki","🤝","Suki tawad","Magtanong nang maayos sa tindera."],["fresh","🌿","Freshness check","Piliin ang sariwa at maayos ang kalidad."]]}
],extraTitle:"🧾 Ihanda ang bayong",extraHtml:`<p>I-check ang mga dala bago umuwi.</p><div class="bc-checklist"><label><input class="bc-extra-check" type="checkbox"> Bayong o reusable bag</label><label><input class="bc-extra-check" type="checkbox"> Listahan ng bibilhin</label><label><input class="bc-extra-check" type="checkbox"> Sukli at budget</label><label><input class="bc-extra-check" type="checkbox"> Lalagyan ng malamig na pagkain</label></div>`,action:"Tapos na mamalengke",result:"Ayos ang pinamili! May gulay, prutas, at pang-ulam. Sabi ng tindera, bumalik ka raw kapag may bagong dating na mangga."},
jeepney:{title:"Jeepney Stop",eyebrow:"SAKAY NA · BIYAHE TAYO",subtitle:"Pumili ng ruta, tingnan kung saan bababa, at pumwesto nang maayos. Bayad muna, bago chika kay Manong.",icon:"🚌",theme:"jeepney",sections:[
{title:"Pili ng ruta",desc:"Saan tayo sasakay?",items:[["palengke","🧺","Palengke route","Dadaan sa palengke at bayan."],["school","🏫","School route","Madalas matao tuwing uwian."],["plaza","⛪","Plaza route","Dadaan sa plaza at munisipyo."]]},
{title:"Sakay settings",desc:"Ihanda ang biyahe mo.",items:[["regular","💵","Regular fare","Bayad ayon sa karaniwang pamasahe."],["student","🎒","Student fare","Ipakita ang valid student ID."],["priority","💺","Priority seat","Ibigay ang upuan sa nangangailangan."]]}
],extraTitle:"🚌 Bago umandar",extraHtml:`<p>Mga paalala habang naghihintay at sumasakay.</p><div class="bc-checklist"><label><input class="bc-extra-check" type="checkbox"> Ihanda ang eksaktong bayad</label><label><input class="bc-extra-check" type="checkbox"> Alamin ang bababaan</label><label><input class="bc-extra-check" type="checkbox"> Umupo nang maayos</label><label><input class="bc-extra-check" type="checkbox"> Hawakan ang gamit</label></div>`,action:"Sakay na!",result:"Ready ka na! Sumakay nang maayos, mag-abot ng bayad, at magsabi ng 'Para po!' bago bumaba."}
};
function openLocationScreen(id){
 const data=locationScreens[id];if(!data)return;
 const shell=root.querySelector(".bc-shell");if(shell)shell.hidden=true;
 root.querySelector(".bc-resident-screen")?.remove();
 root.querySelector(".bc-location-screen")?.remove();
 const screen=document.createElement("section");screen.className="bc-location-screen bc-location-"+data.theme;
 screen.setAttribute("aria-label",data.title);
 screen.innerHTML=`<button class="bc-screen-back" type="button" data-location-back>← Back to Barangay map</button>
 <header class="bc-location-hero"><div><span class="bc-kicker">${data.eyebrow}</span><h2>${data.title}</h2><p>${data.subtitle}</p></div><span class="bc-location-icon">${data.icon}</span></header>
 <div class="bc-location-art"><div class="bc-location-sun"></div><div class="bc-location-ground"></div><div class="bc-location-feature">${data.icon}</div><span class="bc-location-deco one">${id==="court"?"🏀":"🪖"}</span><span class="bc-location-deco two">${id==="court"?"🏆":"🗺️"}</span></div>
 <div class="bc-location-content">${data.sections.map((section,index)=>`<section class="bc-location-section"><div class="bc-screen-heading"><div><span class="bc-kicker">STEP ${index+1}</span><h3>${section.title}</h3><p>${section.desc}</p></div></div><div class="bc-location-options">${section.items.map(([key,icon,name,desc])=>`<button type="button" class="bc-location-option" data-location-choice="${key}" data-group="${index}"><span>${icon}</span><strong>${name}</strong><small>${desc}</small></button>`).join("")}</div></section>`).join("")}
 <section class="bc-location-section bc-location-extra"><h3>${data.extraTitle||(id==="court"?"🏀 Court challenge":"Activity checklist")}</h3>${data.extraHtml||(id==="court"?`<p>Tap Shoot to take a free throw. Try to beat your own score!</p><div class="bc-shoot-row"><strong>Score: <span data-score>0</span> / 3</strong><button type="button" class="bc-shoot-button" data-shoot>🏀 Shoot!</button><button type="button" class="bc-reset-button" data-reset>Reset</button></div>`:"")}</section>
 <div class="bc-location-result" aria-live="polite"><strong>${data.action}</strong><p>${data.result}</p></div>
 <button class="bc-location-start" type="button" data-location-start>${data.action} ↗</button></div>`;
 root.append(screen);
 const selected=new Map();
 screen.addEventListener("click",event=>{
  if(event.target.closest("[data-location-back]")){screen.remove();if(shell)shell.hidden=false;return;}
  const choice=event.target.closest("[data-location-choice]");
  if(choice){const group=choice.dataset.group;screen.querySelectorAll('[data-group="'+group+'"]').forEach(b=>b.classList.toggle("is-selected",b===choice));selected.set(group,choice.querySelector("strong").textContent);return;}
  if(event.target.closest("[data-shoot]")){const score=screen.querySelector("[data-score]");let n=Number(score.textContent);if(n<3){score.textContent=String(n+(Math.random()>.38?1:0));if(n===2)screen.querySelector("[data-shoot]").disabled=true;}return;}
  if(event.target.closest("[data-reset]")){screen.querySelector("[data-score]").textContent="0";screen.querySelector("[data-shoot]").disabled=false;return;}
  if(event.target.closest("[data-location-start]")){const result=screen.querySelector(".bc-location-result");const picks=Array.from(selected.values());const checks=screen.querySelectorAll(".bc-extra-check:checked").length;result.innerHTML="";const strong=document.createElement("strong");strong.textContent="✨ "+data.action+" — ready!";const p=document.createElement("p");p.textContent=(picks.length?"Your setup: "+picks.join(" · ")+". ":"")+(checks?checks+" preparation checks completed. ":"")+data.result;result.append(strong,p);}
 });
}
function show(place){const s=scenes[place];if(!s)return;title.textContent=s.title;speaker.textContent=s.speaker;line.textContent=s.line;choices.replaceChildren(...s.options.map(([id,label,reply])=>{const b=document.createElement("button");b.className="bc-choice";b.type="button";b.textContent=label;b.addEventListener("click",()=>{line.textContent=reply;choices.replaceChildren();const back=document.createElement("button");back.type="button";back.className="bc-choice";back.textContent="← Iba namang puntahan";back.addEventListener("click",()=>show(place));choices.append(back);});return b;}));}
root.addEventListener("click",event=>{const explore=event.target.closest("[data-explore]");if(explore){const scene=root.querySelector(".bc-scene-wrap"),lower=root.querySelector(".bc-lower");if(scene)scene.hidden=false;if(lower)lower.hidden=false;refreshBarangayEvent();explore.hidden=true;scene?.scrollIntoView({behavior:"smooth",block:"start"});return;}const resident=event.target.closest("[data-resident]");if(resident&&root.contains(resident)){openResidentScreen(resident.dataset.resident);return;}const target=event.target.closest("[data-place]");if(target&&root.contains(target)){if(target.dataset.place==="court")openLocationScreen("court");else if(target.dataset.place==="kanto")openLocationScreen("terminal");else if(target.dataset.place==="market"||target.dataset.place==="jeepney")openLocationScreen(target.dataset.place);else show(target.dataset.place);}});

})();