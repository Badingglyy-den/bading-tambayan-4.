/* BADING TAMBAYAN — persistent, background-aware text contrast
   Re-applies contrast after theme changes and after other scripts update styles. */
(() => {
  "use strict";
  const DARK_TEXT = "#211b27";
  const LIGHT_TEXT = "#ffffff";
  const CHAT_SELECTOR = "#onlineTambayan";
  const LIGHT_THEMES = new Set(["cloud", "peach", "matcha"]);
  const originalStyles = new Map();
  const SKIP_TAGS = new Set(["SCRIPT","STYLE","NOSCRIPT","SVG","PATH","CANVAS","IMG","VIDEO","IFRAME"]);
  const TRANSPARENT = c => !c || c === "transparent" || /rgba?\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(c);

  function colorParts(value) {
    const found = [];
    const re = /rgba?\(\s*([\d.]+)[, ]+\s*([\d.]+)[, ]+\s*([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)|#([\da-f]{3,8})\b/gi;
    let m;
    while ((m = re.exec(value || ""))) {
      let r,g,b,a=1;
      if (m[5]) {
        let h=m[5];
        if (h.length===3 || h.length===4) h=h.split("").map(x=>x+x).join("");
        r=parseInt(h.slice(0,2),16); g=parseInt(h.slice(2,4),16); b=parseInt(h.slice(4,6),16);
        if (h.length>=8) a=parseInt(h.slice(6,8),16)/255;
      } else {
        r=+m[1]; g=+m[2]; b=+m[3]; if (m[4]!==undefined) a=+m[4];
      }
      if ([r,g,b,a].every(Number.isFinite) && a>0.05) found.push({r,g,b,a});
    }
    return found;
  }

  function luminance(c) {
    const channel = v => { v/=255; return v<=0.04045 ? v/12.92 : Math.pow((v+0.055)/1.055,2.4); };
    return 0.2126*channel(c.r)+0.7152*channel(c.g)+0.0722*channel(c.b);
  }
  function composite(top,bottom) {
    const a=top.a;
    return {r:top.r*a+bottom.r*(1-a),g:top.g*a+bottom.g*(1-a),b:top.b*a+bottom.b*(1-a),a:1};
  }
  function backgroundColor(el) {
    let node=el;
    const layers=[];
    while(node && node.nodeType===1) {
      const cs=getComputedStyle(node);
      const image=cs.backgroundImage;
      const imageColors=colorParts(image);
      const solid=colorParts(cs.backgroundColor)[0];
      // A gradient is painted over background-color, not instead of it.
      // Blend gradient stops by alpha so transparent decorative glows do not
      // incorrectly make a dark panel look light to the contrast detector.
      if (imageColors.length && image && image!=="none") {
        const total=imageColors.reduce((sum,c)=>sum+c.a,0);
        if (total>0) {
          const overlay={
            r:imageColors.reduce((sum,c)=>sum+c.r*c.a,0)/total,
            g:imageColors.reduce((sum,c)=>sum+c.g*c.a,0)/total,
            b:imageColors.reduce((sum,c)=>sum+c.b*c.a,0)/total,
            a:imageColors.reduce((sum,c)=>sum+c.a,0)/imageColors.length
          };
          if (solid && !TRANSPARENT(cs.backgroundColor)) {
            layers.push(composite(overlay,solid));
          } else {
            layers.push(overlay);
          }
          break;
        }
      }
      if (solid && !TRANSPARENT(cs.backgroundColor)) {
        layers.push(solid);
        if (solid.a>=0.98) break;
      }
      node=node.parentElement;
    }
    if (!layers.length) {
      const bodyColor=colorParts(getComputedStyle(document.body).backgroundColor)[0];
      layers.push(bodyColor || {r:255,g:255,b:255,a:1});
    }
    let base={r:255,g:255,b:255,a:1};
    for(let i=layers.length-1;i>=0;i--) base=composite(layers[i],base);
    return base;
  }
  function contrastRatio(a,b) {
    const lighter=Math.max(a,b), darker=Math.min(a,b);
    return (lighter+0.05)/(darker+0.05);
  }
  function chooseForeground(el) {
    // Preserve intentional accent/status colors when they already have
    // accessible contrast. Only repair text that is genuinely hard to read.
    const bg=luminance(backgroundColor(el));
    const current=colorParts(getComputedStyle(el).color)[0];
    if (current && contrastRatio(luminance(current),bg) >= 4.5) {
      return getComputedStyle(el).color;
    }

    // Use a conservative boundary for mixed gradients and tinted panels:
    // medium-dark surfaces get light text; light surfaces get dark text.
    return bg < 0.34 ? LIGHT_TEXT : DARK_TEXT;
  }
  function hasOwnText(el) {
    if (el.matches("input,textarea,select,option,button")) return true;
    return Array.from(el.childNodes).some(n=>n.nodeType===3 && n.nodeValue.trim());
  }
  function isLightTheme() {
    return !!document.body && LIGHT_THEMES.has(document.body.getAttribute("data-theme"));
  }
  function setImportant(el, property, value) {
    if (el.style.getPropertyValue(property).trim() !== value ||
        el.style.getPropertyPriority(property) !== "important") {
      let saved = originalStyles.get(el);
      if (!saved) {
        saved = new Map();
        originalStyles.set(el, saved);
      }
      if (!saved.has(property)) {
        saved.set(property, {
          value: el.style.getPropertyValue(property),
          priority: el.style.getPropertyPriority(property)
        });
      }
      el.style.setProperty(property,value,"important");
    }
  }
  function restoreOriginalStyles() {
    originalStyles.forEach((saved, el) => {
      if (!el || !el.style) return;
      saved.forEach((original, property) => {
        if (original.value) el.style.setProperty(property, original.value, original.priority);
        else el.style.removeProperty(property);
      });
    });
    originalStyles.clear();
  }
  function updateOne(el) {
    if (!isLightTheme()) return;
    if (!(el instanceof Element) || SKIP_TAGS.has(el.tagName)) return;

    // Run the same contrast repair inside the Dreamscape and dark map panels.
    // Their own light buttons/cards retain dark text when it already passes
    // contrast; only low-contrast text is recolored.
    if (el.isContentEditable || el.closest("[contenteditable='true']")) return;

    // These worlds have deliberate, mixed light/dark surfaces with dedicated
    // theme CSS. The generic observer misreads their layered gradients and
    // overwrites the authored colors with inline !important styles.
    if (el.closest("#hangout, #dreamscapeOverlay, #home .verse-map-panel, #home .hidden-entrance, #home .hidden-room-card, #home .hidden-room")) return;
    if (!hasOwnText(el)) return;

    // Use the selected palette's accessible foreground consistently.
    if (el.matches("#starCount, #shopStars, .star-wallet b")) {
      const hudColor = "#ffe8a3";
      setImportant(el,"color",hudColor);
      setImportant(el,"-webkit-text-fill-color",hudColor);
    } else {
      const color=chooseForeground(el);
      setImportant(el,"color",color);
      setImportant(el,"-webkit-text-fill-color",color);
    }

    // Some legacy world styles fade the text element itself with opacity.
    // Restore readability without changing disabled-control states.
    if (!el.matches(":disabled,[aria-disabled='true']")) {
      const opacity=parseFloat(getComputedStyle(el).opacity);
      if (Number.isFinite(opacity) && opacity < 0.9) setImportant(el,"opacity","1");
    }
    // Remember our own inline write so the observer does not schedule a
    // redundant second pass for the style mutation it just created.
    if (ownStyleSnapshot) ownStyleSnapshot.set(el, el.getAttribute("style"));
  }
  let queued=false;
  let processing=false;
  let fullScanPending=false;
  const pendingRoots=new Set();
  const ownStyleSnapshot=new WeakMap();
  // Walk the document incrementally. querySelectorAll("*") creates a full
  // page-sized array in one task; on mobile that allocation can still freeze
  // scrolling even when the later style work is batched.
  let workWalkers=[];
  let workWalkerIndex=0;

  function enqueueRoot(root) {
    if (!(root instanceof Element)) return;
    pendingRoots.add(root);
  }

  function buildWorkWalkers() {
    if (!document.body) return;
    workWalkers=[];
    workWalkerIndex=0;

    if (fullScanPending) {
      workWalkers.push({
        walker: document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT),
        root: null,
        includeRoot: false
      });
      fullScanPending=false;
      pendingRoots.clear();
      return;
    }

    const roots=Array.from(pendingRoots);
    pendingRoots.clear();
    const seen=new Set();
    roots.forEach(root => {
      if (!root.isConnected || seen.has(root)) return;
      seen.add(root);
      workWalkers.push({
        walker: document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT),
        root,
        includeRoot: true
      });
    });
  }

  function schedule(root=null, full=false) {
    if (full) {
      fullScanPending=true;
      pendingRoots.clear();
    } else if (root instanceof Element && !fullScanPending) {
      enqueueRoot(root);
    }
    if (queued || processing) return;
    queued=true;
    requestAnimationFrame(() => {
      queued=false;
      if (processing) return;
      if (!isLightTheme()) {
        restoreOriginalStyles();
        pendingRoots.clear();
        fullScanPending=false;
        workWalkers=[];
        workWalkerIndex=0;
        return;
      }
      buildWorkWalkers();
      if (workWalkers.length) {
        processing=true;
        processBatch();
      }
    });
  }

  function processBatch() {
    if (!isLightTheme()) {
      restoreOriginalStyles();
      workWalkers=[];
      workWalkerIndex=0;
      processing=false;
      pendingRoots.clear();
      fullScanPending=false;
      return;
    }

    // A small bounded amount of DOM traversal and style work per frame keeps
    // touch scrolling responsive while large world sections are being built.
    let processed=0;
    while (processed<40 && workWalkerIndex<workWalkers.length) {
      const entry=workWalkers[workWalkerIndex];
      let element=null;
      if (entry.includeRoot) {
        entry.includeRoot=false;
        element=entry.root;
      } else {
        element=entry.walker.nextNode();
      }

      if (!element) {
        workWalkerIndex++;
        continue;
      }
      if (element.isConnected) updateOne(element);
      processed++;
    }

    if (workWalkerIndex<workWalkers.length) {
      requestAnimationFrame(processBatch);
      return;
    }

    workWalkers=[];
    workWalkerIndex=0;
    processing=false;
    if (fullScanPending || pendingRoots.size) schedule();
  }

  function start() {
    schedule(null,true);
    const observer=new MutationObserver(records => {
      records.forEach(record => {
        if (record.type === "attributes") {
          if (record.attributeName === "style" &&
              ownStyleSnapshot.get(record.target) === record.target.getAttribute("style")) return;

          // A body theme change affects every surface; normal mutations are
          // recalculated only within the changed element's own subtree.
          if (record.target === document.body &&
              (record.attributeName === "class" || record.attributeName === "data-theme" ||
               record.attributeName === "style")) {
            schedule(null,true);
          } else {
            schedule(record.target);
          }
          return;
        }

        if (record.type === "characterData") {
          schedule(record.target.parentElement);
          return;
        }

        record.addedNodes.forEach(node => {
          if (node instanceof Element) schedule(node);
          else if (node.parentElement) schedule(node.parentElement);
        });
      });
    });
    observer.observe(document.body,{
      subtree:true,childList:true,characterData:true,attributes:true,
      attributeFilter:["class","style","data-theme","hidden","open","aria-disabled","disabled"]
    });
    window.addEventListener("resize",() => schedule(null,true),{passive:true});
    window.addEventListener("pageshow",() => schedule(null,true));
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
})();
