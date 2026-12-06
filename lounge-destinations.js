(() => {
  "use strict";

  const chooser = document.querySelector(".lounge-destination-switch");
  const loungeHeading = document.getElementById("hangout");
  const commons = document.querySelector(".commons-shell");
  if (!chooser || !loungeHeading || !commons) return;

  const publicSection = document.getElementById("publicCommunity");
  if (!publicSection) {
    console.warn("Lounge destinations: Public Tambayan screen has not mounted yet.");
    return;
  }

  const style = document.createElement("style");
  style.id = "bt-lounge-destination-screen-style";
  style.textContent = `
    #publicCommunity[hidden], .commons-shell[hidden],
    .lounge-destination-switch[hidden], #hangout[hidden] { display:none!important; }
    .bt-lounge-screen-back {
      display:inline-flex;align-items:center;gap:8px;margin:0 0 16px;
      padding:10px 15px;border:1px solid var(--line,rgba(160,130,200,.3));
      border-radius:12px;background:var(--panel2,rgba(130,100,170,.12));
      color:var(--text,#fff);font:inherit;font-weight:800;cursor:pointer;
    }
    .bt-lounge-screen-back:focus-visible { outline:3px solid var(--accent,#b99af4);outline-offset:3px; }
    #publicCommunity, .commons-shell { scroll-margin-top:16px; }
  `;
  document.head.appendChild(style);

  // The Lounge starts as a simple destination chooser. Neither destination's
  // content is displayed until the visitor deliberately opens it.
  commons.hidden = true;
  publicSection.hidden = true;

  const addBackButton = (host) => {
    if (host.querySelector(":scope > .bt-lounge-screen-back")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "bt-lounge-screen-back";
    button.textContent = "← Back to Lounge";
    button.addEventListener("click", showChooser);
    host.prepend(button);
  };
  addBackButton(commons);
  addBackButton(publicSection);

  function showChooser(updateHash = true) {
    loungeHeading.hidden = false;
    chooser.hidden = false;
    commons.hidden = true;
    publicSection.hidden = true;
    if (updateHash && location.hash !== "#hangout") history.replaceState(null, "", "#hangout");
    loungeHeading.scrollIntoView({behavior:"smooth",block:"start"});
  }

  function openDestination(which, updateHash = true) {
    const isPublic = which === "public";
    loungeHeading.hidden = true;
    chooser.hidden = true;
    commons.hidden = isPublic;
    publicSection.hidden = !isPublic;
    if (updateHash) history.replaceState(null, "", isPublic ? "#publicCommunity" : "#hangout");
    const target = isPublic ? publicSection : commons;
    target.scrollIntoView({behavior:"smooth",block:"start"});
  }

  chooser.querySelector(".lounge-destination-button.public")?.addEventListener("click", event => {
    event.preventDefault();
    openDestination("public");
  });
  chooser.querySelector(".lounge-destination-button.commons")?.addEventListener("click", event => {
    event.preventDefault();
    openDestination("commons");
  });

  // World cards, map pins, and in-app links should open the matching screen,
  // never expose the destination inline beneath the chooser.
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href="#publicCommunity"],a[href="#hangout"]');
    if (!link) return;
    if (link.closest(".lounge-destination-switch")) return;
    event.preventDefault();
    openDestination(link.getAttribute("href") === "#publicCommunity" ? "public" : "commons");
  });

  window.addEventListener("hashchange", () => {
    if (location.hash === "#publicCommunity") openDestination("public", false);
    else if (location.hash === "#hangout") showChooser(false);
  });

  if (location.hash === "#publicCommunity") openDestination("public", false);
  else if (location.hash === "#hangout") showChooser(false);
  else showChooser(false);
})();
