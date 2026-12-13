(() => {
  "use strict";
  const root = document.documentElement;
  const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && (navigator.maxTouchPoints || 0) > 1);
  if (!isIOS) return;
  root.classList.add("bt-ios");
  root.dataset.btPlatform = "ios";

  const viewport = window.visualViewport;
  const updateViewport = () => {
    const height = viewport ? viewport.height : window.innerHeight;
    const top = viewport ? viewport.offsetTop : 0;
    root.style.setProperty("--bt-ios-vh", Math.max(1, height) + "px");
    root.style.setProperty("--bt-ios-vv-top", Math.max(0, top) + "px");
    const keyboardOpen = !!(viewport && window.innerHeight - viewport.height > 130);
    root.classList.toggle("bt-ios-keyboard-open", keyboardOpen);
  };
  updateViewport();
  if (viewport) {
    viewport.addEventListener("resize", updateViewport, { passive:true });
    viewport.addEventListener("scroll", updateViewport, { passive:true });
  }
  window.addEventListener("resize", updateViewport, { passive:true });
  window.addEventListener("orientationchange", () => setTimeout(updateViewport, 180), { passive:true });
  document.addEventListener("focusin", event => {
    if (event.target && event.target.matches("input,textarea,select,[contenteditable=true]")) {
      setTimeout(updateViewport, 80);
    }
  });
  document.addEventListener("focusout", () => setTimeout(updateViewport, 180));
})();