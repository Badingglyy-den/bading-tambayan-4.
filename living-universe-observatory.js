(() => {
  "use strict";

  const EVENT_SLUG = "the-missing-star";
  const EVENT_KEY = "missing-star";
  const section = document.getElementById("observatoryAnomaly");
  if (!section) return;

  const title = document.getElementById("observatoryAnomalyTitle");
  const copy = document.getElementById("observatoryAnomalyCopy");
  const action = document.getElementById("observatoryAnomalyAction");
  const status = document.getElementById("observatoryAnomalyStatus");
  let currentEvent = null;
  let busy = false;

  function render() {
    const engine = window.BTLivingUniverse;
    if (!engine) return;
    const event = engine.getActiveEvents().find(item => item.slug === EVENT_SLUG);
    currentEvent = event || null;
    section.hidden = !event;
    if (!event) return;

    const found = engine.getDiscoveries().some(item =>
      item.event_id === event.id && item.discovery_key === EVENT_KEY
    );

    if (found) {
      title.textContent = "The missing star has been found";
      copy.textContent = "You noticed the extra point of light. The Observatory has recorded your discovery.";
      action.hidden = true;
      status.textContent = "✦ Discovery recorded";
      status.hidden = false;
      return;
    }

    title.textContent = event.payload?.display_title || "Something is out of place in the sky";
    copy.textContent = event.payload?.prompt || "One point of light does not belong to any of the four constellations. Take a closer look.";
    action.hidden = false;
    action.disabled = busy;
    action.textContent = busy ? "Recording discovery…" : "Investigate the extra star";
    status.hidden = true;
  }

  action?.addEventListener("click", async () => {
    if (busy || !currentEvent || !window.BTLivingUniverse) return;
    busy = true;
    render();
    try {
      await window.BTLivingUniverse.recordDiscovery(
        currentEvent.id,
        EVENT_KEY,
        { source: "observatory", interaction: "missing-star-signal" }
      );
      status.textContent = "✦ Discovery recorded — you found the star that didn't belong.";
      status.hidden = false;
    } catch (error) {
      status.textContent = error?.message || "The signal could not be recorded. Please try again.";
      status.hidden = false;
    } finally {
      busy = false;
      render();
      if (status && !status.hidden && !engineHasDiscovery()) {
        status.hidden = false;
      }
    }
  });

  function engineHasDiscovery() {
    return !!currentEvent && window.BTLivingUniverse?.getDiscoveries().some(item =>
      item.event_id === currentEvent.id && item.discovery_key === EVENT_KEY
    );
  }

  window.addEventListener("bt:living-universe-updated", render);
  window.addEventListener("bt:living-universe-discovery", render);
  render();
})();