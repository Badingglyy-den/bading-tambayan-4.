(() => {
  "use strict";
  const root=document.getElementById("rageRoom");
  if(!root||root.dataset.ready)return;
  root.dataset.ready="1";
  const $=id=>root.querySelector("#"+id);
  const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch(_){return fallback}};
  const safeWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}};
  const journalKey="btRagePrivateJournalV1",draftKey="btRageAnonymousDraftsV1";
  const photoDbName="btRagePolaroidDB",photoStoreName="keepsakes",photoCaptionKey="btRagePolaroidCaptionV1",bagPhotoCaptionKey="btRageBagPolaroidCaptionV1";
  const photoObjectUrls={doll:"",bag:""};
  function openPhotoDb(){
    return new Promise((resolve,reject)=>{
      if(!("indexedDB" in window)){reject(new Error("IndexedDB is unavailable"));return;}
      const request=indexedDB.open(photoDbName,1);
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(photoStoreName))request.result.createObjectStore(photoStoreName);};
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error("Could not open local photo storage"));
    });
  }
  async function photoDbAction(mode,value,key="doll-photo"){
    const db=await openPhotoDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(photoStoreName,mode),store=tx.objectStore(photoStoreName);
      const request=mode==="readonly"?store.get(key):store.put(value,key);
      request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error("Photo storage failed"));
      tx.oncomplete=()=>db.close();tx.onerror=()=>{db.close();reject(tx.error||new Error("Photo storage failed"));};
    });
  }
  async function deleteSavedPhoto(key="doll-photo"){
    const db=await openPhotoDb();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(photoStoreName,"readwrite");tx.objectStore(photoStoreName).delete(key);
      tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error||new Error("Could not remove photo"));};
    });
  }
  function showPolaroid(blob,target="doll"){
    const isBag=target==="bag";
    const frame=$(isBag?"rageBagPolaroid":"ragePolaroid");
    const image=$(isBag?"rageBagPolaroidImage":"ragePolaroidImage");
    const caption=$(isBag?"rageBagPolaroidCaption":"ragePolaroidCaption");
    const urlKey=isBag?"bag":"doll";
    const captionKey=isBag?bagPhotoCaptionKey:photoCaptionKey;
    if(!frame||!image)return;
    if(photoObjectUrls[urlKey])URL.revokeObjectURL(photoObjectUrls[urlKey]);
    if(!blob){photoObjectUrls[urlKey]="";image.removeAttribute("src");frame.hidden=true;return;}
    photoObjectUrls[urlKey]=URL.createObjectURL(blob);image.src=photoObjectUrls[urlKey];frame.hidden=false;
    if(caption)caption.textContent=localStorage.getItem(captionKey)||"";
  }
  async function loadPolaroid(target="doll"){
    const isBag=target==="bag",key=isBag?"bag-photo":"doll-photo";
    try{const blob=await photoDbAction("readonly",undefined,key);if(blob instanceof Blob)showPolaroid(blob,target);}
    catch(_){status(isBag?"rageBagPhotoStatus":"ragePhotoStatus","Local photo storage is unavailable in this browser.");}
  }
  function resizePhoto(file){
    return new Promise((resolve,reject)=>{
      const image=new Image(),url=URL.createObjectURL(file);
      image.onload=()=>{
        const scale=Math.min(1,900/Math.max(image.naturalWidth,image.naturalHeight));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
        const context=canvas.getContext("2d");
        if(!context){URL.revokeObjectURL(url);reject(new Error("Image processing is unavailable"));return;}
        context.drawImage(image,0,0,canvas.width,canvas.height);URL.revokeObjectURL(url);
        canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Could not prepare this picture")),"image/jpeg",0.82);
      };
      image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("This picture could not be opened"));};
      image.src=url;
    });
  }
  let hits=0,pins=0,smashes=0;
  const status=(id,msg)=>{const el=$(id);if(el)el.textContent=msg};
  const escapeHTML=value=>String(value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  function renderJournal(){
    const list=$("rageJournalList");if(!list)return;
    const notes=safeRead(journalKey,[]);
    list.innerHTML=notes.length?notes.map((n,i)=>'<article class="rage-note">'+escapeHTML(n.text)+'<small>'+escapeHTML(n.date)+' · Private to this browser <button class="rage-btn secondary" data-delete-journal="'+i+'" type="button">Delete</button></small></article>').join(""):'<p class="rage-muted">Your private pages will appear here. Nobody else can see them.</p>';
  }
  function renderDrafts(){
    const list=$("rageDraftList");if(!list)return;
    const notes=safeRead(draftKey,[]);
    list.innerHTML=notes.length?notes.map((n,i)=>'<article class="rage-note">'+escapeHTML(n.text)+'<small>Unpublished anonymous draft · saved on this device <button class="rage-btn secondary" data-delete-draft="'+i+'" type="button">Delete</button></small></article>').join(""):'<p class="rage-muted">No saved drafts yet.</p>';
  }
  function updatePinCount(){const el=$("ragePinCount");if(el)el.textContent=pins+" "+(pins===1?"pin":"pins");}
  function updateSmashCount(){const el=$("rageSmashCount");if(el)el.textContent=smashes+" / 12 smashed";}
  function addImpactInk(target,event){
    const layer=$(target==="bag"?"rageBagInkLayer":"rageDollInkLayer");
    if(!layer)return;
    const surface=$(target==="bag"?"ragePunchTarget":"rageDoll");
    const rect=surface.getBoundingClientRect();
    const x=event&&Number.isFinite(event.clientX)?((event.clientX-rect.left)/rect.width)*100:50;
    const y=event&&Number.isFinite(event.clientY)?((event.clientY-rect.top)/rect.height)*100:50;
    const mark=document.createElement("span");
    mark.className="rage-ink-mark";
    mark.style.left=Math.max(4,Math.min(96,x))+"%";
    mark.style.top=Math.max(4,Math.min(96,y))+"%";
    mark.style.setProperty("--ink-size",(18+Math.random()*24)+"px");
    mark.style.setProperty("--ink-tilt",(Math.random()*90-45)+"deg");
    mark.setAttribute("aria-hidden","true");
    layer.append(mark);
  }
  function placePin(doll,event){
    addImpactInk("doll",event);
    const rect=doll.getBoundingClientRect();
    const x=event.clientX?((event.clientX-rect.left)/rect.width)*100:50;
    const y=event.clientY?((event.clientY-rect.top)/rect.height)*100:48;
    const pin=document.createElement("span");
    pin.className="rage-needle";
    pin.style.left=Math.max(8,Math.min(92,x))+"%";
    pin.style.top=Math.max(12,Math.min(88,y))+"%";
    pin.style.setProperty("--needle-tilt",(Math.random()*54-27)+"deg");
    pin.setAttribute("aria-hidden","true");
    $("ragePinboard").append(pin);
    pins++;updatePinCount();
    status("ragePinStatus",pins+" visible "+(pins===1?"needle":"needles")+" placed. Tap another spot or reset the doll.");
    doll.classList.remove("doll-tapped");void doll.offsetWidth;doll.classList.add("doll-tapped");
    setTimeout(()=>doll.classList.remove("doll-tapped"),220);
  }
  function punchBag(event){
    addImpactInk("bag",event);
    hits++;
    const bag=$("ragePunchTarget");
    bag.classList.remove("punching");void bag.offsetWidth;bag.classList.add("punching");
    const impact=$("ragePunchImpact");
    impact.classList.remove("show");void impact.offsetWidth;impact.classList.add("show");
    $("ragePunchCount").textContent=hits+" "+(hits===1?"hit":"hits");
    $("ragePunchMeter").style.width=(hits%10||10)*10+"%";
    status("ragePunchStatus",hits%10===0?"10-hit combo! Take a breath, or keep going.":"Nice hit. The bag is swinging — tap again!");
    setTimeout(()=>{bag.classList.remove("punching");impact.classList.remove("show");},520);
  }
  function smashPlate(button){
    if(button.disabled)return;
    button.disabled=true;button.classList.add("shattered");smashes++;updateSmashCount();
    const remaining=12-smashes;
    status("rageSmashStatus",remaining?remaining+" plates left. Pick another one!":"Every plate is smashed. Bring in a fresh rack when you're ready.");
    if(!remaining){$("ragePlateEmpty").hidden=false;$("rageRefillPlates").hidden=false;}
  }
  function refillPlates(){
    root.querySelectorAll("[data-plate]").forEach((plate,i)=>{plate.disabled=false;plate.classList.remove("shattered");plate.setAttribute("aria-label","Smash plate "+(i+1));});
    smashes=0;updateSmashCount();$("ragePlateEmpty").hidden=true;$("rageRefillPlates").hidden=true;
    status("rageSmashStatus","12 fresh plates are ready. Pick your target.");
  }
  function setupPolaroid(config){
    const input=$(config.inputId),captionInput=$(config.captionInputId);
    if(input)input.addEventListener("change",async()=>{
      const file=input.files&&input.files[0];if(!file)return;
      if(!file.type.startsWith("image/")){status(config.statusId,"Please choose an image file.");input.value="";return;}
      if(file.size>12*1024*1024){status(config.statusId,"That photo is quite large. Please choose one under 12 MB.");input.value="";return;}
      status(config.statusId,"Preparing your tiny Polaroid…");
      try{
        const blob=await resizePhoto(file);showPolaroid(blob,config.target);
        status(config.statusId,"Your Polaroid is attached. Saving a local copy…");
        try{await photoDbAction("readwrite",blob,config.storageKey);status(config.statusId,"Your Polaroid is attached and saved on this device.");}
        catch(_){status(config.statusId,"Your Polaroid is visible for now, but this browser could not save it. It may disappear after you close or refresh the app.");}
      }catch(_){status(config.statusId,"Could not open this picture. Please choose another image and try again.");}
      input.value="";
    });
    if(captionInput){
      captionInput.value=localStorage.getItem(config.captionKey)||"";
      captionInput.addEventListener("input",()=>{
        try{localStorage.setItem(config.captionKey,captionInput.value.slice(0,48));}catch(_){}
        const caption=$(config.captionId);if(caption)caption.textContent=captionInput.value.slice(0,48);
      });
    }
  }
  setupPolaroid({target:"doll",inputId:"ragePolaroidInput",captionInputId:"ragePolaroidCaptionInput",captionId:"ragePolaroidCaption",statusId:"ragePhotoStatus",storageKey:"doll-photo",captionKey:photoCaptionKey});
  setupPolaroid({target:"bag",inputId:"rageBagPolaroidInput",captionInputId:"rageBagPolaroidCaptionInput",captionId:"rageBagPolaroidCaption",statusId:"rageBagPhotoStatus",storageKey:"bag-photo",captionKey:bagPhotoCaptionKey});
  root.addEventListener("click",event=>{
    const doll=event.target.closest("#rageDoll");
    if(doll){placePin(doll,event);return;}
    const plate=event.target.closest("[data-plate]");
    if(plate){smashPlate(plate);return;}
    const b=event.target.closest("button");if(!b)return;
    if(b.id==="rageRemovePolaroid"){
      deleteSavedPhoto("doll-photo").then(()=>{showPolaroid(null,"doll");status("ragePhotoStatus","The Polaroid was removed from the doll.");}).catch(()=>status("ragePhotoStatus","Could not remove the saved photo."));
      return;
    }
    if(b.id==="rageRemoveBagPolaroid"){
      deleteSavedPhoto("bag-photo").then(()=>{showPolaroid(null,"bag");status("rageBagPhotoStatus","The Polaroid was removed from the punching bag.");}).catch(()=>status("rageBagPhotoStatus","Could not remove the saved photo."));
      return;
    }
    if(b.id==="rageClearPins"){$("ragePinboard").innerHTML="";$("rageDollInkLayer").innerHTML="";pins=0;updatePinCount();status("ragePinStatus","The doll is reset. Start again whenever you're ready.");return;}
    if(b.id==="ragePunchTarget"){punchBag(event);return;}
    if(b.id==="rageRefillPlates"){refillPlates();return;}
    if(b.id==="rageSaveJournal"){const text=$("rageJournalInput").value.trim();if(!text){status("rageJournalStatus","Write a little something first.");return;}const notes=safeRead(journalKey,[]);notes.unshift({text,date:new Date().toLocaleString()});if(!safeWrite(journalKey,notes)){status("rageJournalStatus","Storage is full. Copy your note somewhere safe.");return;}$("rageJournalInput").value="";status("rageJournalStatus","Saved privately on this device.");renderJournal();return;}
    if(b.id==="rageSaveDraft"){const text=$("rageVentInput").value.trim();if(!text){status("rageVentStatus","Write your vent first.");return;}const notes=safeRead(draftKey,[]);notes.unshift({text,date:Date.now()});if(!safeWrite(draftKey,notes)){status("rageVentStatus","Could not save. Device storage may be full.");return;}$("rageVentInput").value="";status("rageVentStatus","Saved as a private draft. It has NOT been published.");renderDrafts();return;}
    if(b.dataset.deleteJournal!==undefined){const notes=safeRead(journalKey,[]);notes.splice(Number(b.dataset.deleteJournal),1);safeWrite(journalKey,notes);renderJournal();return;}
    if(b.dataset.deleteDraft!==undefined){const notes=safeRead(draftKey,[]);notes.splice(Number(b.dataset.deleteDraft),1);safeWrite(draftKey,notes);renderDrafts();return;}
    if(b.id==="rageLetGo"){const text=$("rageVentInput").value.trim();if(!text){status("rageVentStatus","Write something first, then let it go.");return;}const paper=$("rageBurnPaper");paper.hidden=false;paper.textContent="🔥 "+text;paper.classList.remove("burning");void paper.offsetWidth;paper.classList.add("burning");$("rageVentInput").value="";status("rageVentStatus","Released. Your note was not posted or saved.");setTimeout(()=>{paper.hidden=true;paper.textContent="";},1800);return;}
  });
  updatePinCount();updateSmashCount();renderJournal();renderDrafts();loadPolaroid("doll");loadPolaroid("bag");
})();