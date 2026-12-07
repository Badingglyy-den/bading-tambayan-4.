(() => {
"use strict";
const root=document.getElementById("btBarangayChronicles");
if(!root||root.dataset.ready)return;
root.dataset.ready="true";
root.innerHTML=`
<div class="bc-shell">
 <header class="bc-hero">
  <div class="bc-kicker">A little neighborhood. A whole lot of personality.</div>
  <h2>Barangay Chronicles 🇵🇭</h2>
  <p>Welcome sa barangay! May sari-sari store, may kainan, may court, at siyempre… maraming ganap. Ikot-ikot ka muna. Baka may chika.</p>
 </header>
 <div class="bc-scene-wrap">
  <div class="bc-scene" role="group" aria-label="Illustrated Filipino neighborhood with a sari-sari store, carinderia, basketball court and tricycle">
   <div class="bc-sky"></div><div class="bc-sun"></div><div class="bc-cloud"></div><div class="bc-hills"></div><div class="bc-ground"></div><div class="bc-road"></div><div class="bc-wire"></div>
   <button class="bc-store" type="button" data-place="store" aria-label="Visit the sari-sari store"><span class="bc-store-window"></span></button>
   <button class="bc-carinderia" type="button" data-place="kainan" aria-label="Visit Aling Nena's carinderia"></button>
   <button class="bc-court" type="button" data-place="court" aria-label="Visit the barangay basketball court"></button>
   <span class="bc-tree one" aria-hidden="true">🌴</span><span class="bc-tree two" aria-hidden="true">🌳</span><span class="bc-basket" aria-hidden="true">🏀</span><span class="bc-trike" aria-hidden="true">🛺</span>
   <button class="bc-hotspot store" type="button" data-place="store">🛒 Sari-sari store</button>
   <button class="bc-hotspot kainan" type="button" data-place="kainan">🍛 Carinderia</button>
   <button class="bc-hotspot court" type="button" data-place="court">🏀 Court</button>
   <button class="bc-hotspot kanto" type="button" data-place="kanto">🛺 Tambayan sa kanto</button>
  </div>
 </div>
 <div class="bc-lower">
  <section class="bc-card" aria-live="polite">
   <div class="bc-kicker">May ganap sa barangay</div>
   <h3 id="bc-title">Tambay muna tayo!</h3>
   <div class="bc-dialogue"><div class="bc-speaker" id="bc-speaker">Aling Nena</div><div id="bc-line">O, bagong mukha! Dito ka lang. Bawal ang nahihiya sa tindahan ko. Joke lang. Ano'ng hanap mo?</div></div>
   <div class="bc-choices" id="bc-choices">
    <button class="bc-choice" type="button" data-reply="hello">Makikichika lang po.</button>
    <button class="bc-choice" type="button" data-reply="snack">May piso-pisong chichirya pa?</button>
    <button class="bc-choice" type="button" data-reply="sukli">May panukli po kayo sa isang libo?</button>
   </div>
  </section>
  <aside class="bc-card">
   <div class="bc-kicker">Mga kapitbahay</div><h3>Mga kilala sa lugar</h3>
   <div class="bc-resident"><span class="bc-face">👩🏻‍🦱</span><div><strong>Aling Nena</strong><small>Tindera. Updated sa lahat.</small></div></div>
   <div class="bc-resident"><span class="bc-face">🧔🏽</span><div><strong>Kuya Jun</strong><small>Tricycle driver, walking barangay news.</small></div></div>
   <div class="bc-resident"><span class="bc-face">👵🏼</span><div><strong>Tita Baby</strong><small>May tanong lang daw. Marami pala.</small></div></div>
   <p class="bc-notice">First stop pa lang 'to. The neighborhood will grow through new streets, characters, events and stories.</p>
  </aside>
 </div>
</div>`;
const title=root.querySelector("#bc-title"),speaker=root.querySelector("#bc-speaker"),line=root.querySelector("#bc-line"),choices=root.querySelector("#bc-choices");
const scenes={
store:{title:"Sa Sari-Sari Store",speaker:"Aling Nena",line:"O, anong sa'yo? May chichirya, softdrinks, load… at konting balita. Yung balita, libre. Yung chichirya, hindi.",options:[["hello","May bagong chika po ba?","Ay naku, meron! Pero dapat may binili ka muna. Joke! Dito, lahat ng balita may libreng sawsaw."],["snack","Pabili pong tigpipisong chichirya.","Ilang piraso? Ay, teka… sukli muna natin. Hindi tayo basta-basta dito, may calculator ang tindera!"],["sukli","May panukli po kayo sa isang libo?","Isang libo?! Anak, tindahan 'to, hindi bangko! Baka may barya ka muna diyan."]]},
kainan:{title:"Kainan ni Aling Nena",speaker:"Aling Nena",line:"May adobo, giniling, pritong isda at itlog. Kanin? Siyempre meron. Hindi tayo nagpapanggap na diet dito.",options:[["ulam","Ano pong best-seller?","Yung adobo. Pero lahat best-seller kapag gutom ka na. Extra rice ka na ba?"],["budget","May budget meal po?","Meron! Budget mo, bahala na. Charot. May itlog at gulay tayo, sulit na sulit."],["takeout","Pabili pong ulam, pang-takeout.","Sige! Sabihin mo kung may sabaw. Huwag mong kalimutan ang kutsara, ha!"]]},
court:{title:"Barangay Basketball Court",speaker:"Kuya Jun",line:"Uy! Kulang kami ng isang player. Marunong ka ba? Kahit taga-cheer, pwede. Basta wag yung puro 'nice shot' kahit airball.",options:[["play","Sali ako!","Ayos! Warm-up muna. Dito, kahit friendly game, may post-game analysis na parang finals."],["cheer","Cheer lang ako.","Sige! Pero dapat malakas. Yung tipong maririnig hanggang kabilang barangay."],["excuse","Dadaan lang po ako.","Sige, pero ingat. Baka ma-recruit ka pa namin pauwi."]]},
kanto:{title:"Tambayan sa Kanto",speaker:"Kuya Jun",line:"Bossing! Sakay? O tambay muna? Dito sa kanto, isang tanong lang ang 'kamusta'… pero 30 minutes ang sagot.",options:[["ride","Magkano po papunta sa palengke?","Depende kung traffic. Pero kung chika ang usapan, libre ang extra two kilometers."],["weather","Init na init ngayon, no?","Grabe. Yung electric fan, parang nagre-resign na sa trabaho."],["gossip","Ano pong pinag-uusapan dito?","Wala naman… basta may bagong kapitbahay, may bagong episode."]]}
};
function show(place){const s=scenes[place];if(!s)return;title.textContent=s.title;speaker.textContent=s.speaker;line.textContent=s.line;choices.replaceChildren(...s.options.map(([id,label,reply])=>{const b=document.createElement("button");b.className="bc-choice";b.type="button";b.textContent=label;b.addEventListener("click",()=>{line.textContent=reply;choices.replaceChildren();const back=document.createElement("button");back.type="button";back.className="bc-choice";back.textContent="← Iba namang puntahan";back.addEventListener("click",()=>show(place));choices.append(back);});return b;}));}
root.addEventListener("click",event=>{const target=event.target.closest("[data-place]");if(target&&root.contains(target))show(target.dataset.place);});
root.querySelectorAll("[data-place]").forEach(()=>{});
})();