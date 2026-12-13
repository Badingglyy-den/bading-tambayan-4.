(() => {
  "use strict";

  const root = document.getElementById("communityGarden");
  if (!root) return;

  const $ = id => document.getElementById(id);
  const client = () => window.tambayanSupabaseClient || null;
  const projects = [
    {
      key: "lantern-village",
      icon: "🏮",
      name: "Lantern Village",
      tagline: "Turn a quiet corner into a place that glows.",
      description: "A little village of warm lights, tiny stalls, and places to sit together. Every contribution helps the village grow from a few lanterns into a welcoming night market.",
      goal: 50,
      stages: ["The first lights", "A little village", "The night market", "A village full of life"],
      art: "lantern",
      accent: "amber"
    },
    {
      key: "community-clubhouse",
      icon: "🏡",
      name: "The Community Clubhouse",
      tagline: "Build a shared home for everyone.",
      description: "Help shape a clubhouse with a reading nook, game table, music corner, and a wall of community memories. It becomes more complete as everyone pitches in.",
      goal: 50,
      stages: ["The foundation", "Rooms taking shape", "Almost home", "Doors wide open"],
      art: "clubhouse",
      accent: "mint"
    },
    {
      key: "mystery-station",
      icon: "🚉",
      name: "The Mysterious Station",
      tagline: "Restore a station that has been waiting for visitors.",
      description: "A forgotten train station has appeared at the edge of the map. Repair its platform, uncover its little details, and help discover where its midnight train is meant to go.",
      goal: 50,
      stages: ["A signal in the dark", "The platform returns", "The station wakes", "Next stop: together"],
      art: "station",
      accent: "violet"
    }
  ];

  const contributionTypes = {
    materials: { label: "Bring supplies", icon: "🧱", detail: "I helped build or decorate." },
    ideas: { label: "Share an idea", icon: "💡", detail: "I added an idea to the project." },
    kindness: { label: "Spread kindness", icon: "💜", detail: "I cheered the community on." }
  };

  let selectedProject = projects[0].key;
  let rows = [];
  let profileMap = {};
  let userId = null;
  let busy = false;

  function node(tag, className, content) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (content !== undefined) el.textContent = content;
    return el;
  }

  function setStatus(message, isError = false) {
    const status = $("ggStatus");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("is-error", isError);
  }

  function getManilaDate() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(new Date());
    const value = {};
    parts.forEach(part => { if (part.type !== "literal") value[part.type] = part.value; });
    return value.year + "-" + value.month + "-" + value.day;
  }

  function rowsFor(key) {
    return rows.filter(row => row.project_key === key);
  }

  function countFor(key) {
    return rowsFor(key).length;
  }

  function stageFor(project, count) {
    if (count >= project.goal) return 3;
    if (count >= 25) return 2;
    if (count >= 10) return 1;
    return 0;
  }

  function hasContributedToday(key) {
    const today = getManilaDate();
    return rows.some(row => row.project_key === key &&
      row.user_id === userId && row.contribution_day === today);
  }

  function createProjectCard(project) {
    const count = countFor(project.key);
    const stage = stageFor(project, count);
    const percent = Math.min(100, Math.round(count / project.goal * 100));
    const card = node("article", "gg-project-card gg-" + project.accent + " gg-stage-" + stage);
    card.dataset.project = project.key;

    const scene = node("div", "gg-project-scene gg-scene-" + project.art);
    scene.setAttribute("aria-hidden", "true");
    scene.appendChild(node("span", "gg-scene-sky", "✦  ·  ✧"));
    scene.appendChild(node("span", "gg-scene-symbol", project.icon));
    scene.appendChild(node("span", "gg-scene-ground", " "));
    scene.appendChild(node("span", "gg-stage-sparkles", stage === 0 ? "" : stage === 1 ? "✧" : stage === 2 ? "✧  ✦" : "✧  ✦  ✧"));
    card.appendChild(scene);

    const body = node("div", "gg-project-body");
    const meta = node("div", "gg-project-meta");
    meta.appendChild(node("span", "gg-project-kicker", "COMMUNITY PROJECT"));
    meta.appendChild(node("span", "gg-project-count", count + " / " + project.goal + " helps"));
    body.appendChild(meta);
    body.appendChild(node("h4", "gg-project-title", project.name));
    body.appendChild(node("p", "gg-project-tagline", project.tagline));

    const progress = node("div", "gg-progress-track");
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", project.name + " progress");
    progress.setAttribute("aria-valuemin", "0");
    progress.setAttribute("aria-valuemax", String(project.goal));
    progress.setAttribute("aria-valuenow", String(Math.min(count, project.goal)));
    const fill = node("span", "gg-progress-fill");
    fill.style.width = percent + "%";
    progress.appendChild(fill);
    body.appendChild(progress);

    const foot = node("div", "gg-project-foot");
    foot.appendChild(node("span", "gg-stage-label", project.stages[stage]));
    const button = node("button", "gg-open-project", "Visit project  ↗");
    button.type = "button";
    button.dataset.ggOpen = project.key;
    foot.appendChild(button);
    body.appendChild(foot);
    card.appendChild(body);
    return card;
  }

  function renderProjects() {
    const grid = $("ggProjectGrid");
    if (!grid) return;
    grid.replaceChildren();
    projects.forEach(project => grid.appendChild(createProjectCard(project)));
  }

  function renderActivity(project) {
    const list = $("ggActivityList");
    if (!list) return;
    list.replaceChildren();
    const recent = rowsFor(project.key).slice(0, 6);
    if (!recent.length) {
      const empty = node("div", "gg-empty-activity");
      empty.appendChild(node("span", "gg-empty-icon", "🕯️"));
      empty.appendChild(node("strong", "", "The first little contribution is waiting."));
      empty.appendChild(node("p", "", "Be the first to leave a mark on this project."));
      list.appendChild(empty);
      return;
    }

    recent.forEach(row => {
      const item = node("article", "gg-activity-item");
      const kind = contributionTypes[row.contribution_type] || contributionTypes.kindness;
      item.appendChild(node("span", "gg-activity-icon", kind.icon));
      const copy = node("div", "gg-activity-copy");
      const profile = profileMap[row.user_id] || {};
      const name = profile.display_name || "A tambay friend";
      copy.appendChild(node("strong", "", name + " · " + kind.label));
      if (row.note) copy.appendChild(node("p", "", row.note));
      else copy.appendChild(node("p", "", kind.detail));
      item.appendChild(copy);
      const date = new Date(row.created_at);
      item.appendChild(node("time", "gg-activity-time",
        Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString(undefined, { month: "short", day: "numeric" })));
      list.appendChild(item);
    });
  }

  function renderDetail() {
    const project = projects.find(item => item.key === selectedProject) || projects[0];
    const count = countFor(project.key);
    const stage = stageFor(project, count);
    const percent = Math.min(100, Math.round(count / project.goal * 100));
    $("ggDetailIcon").textContent = project.icon;
    $("ggDetailName").textContent = project.name;
    $("ggDetailDescription").textContent = project.description;
    $("ggDetailStage").textContent = project.stages[stage];
    $("ggDetailCount").textContent = count + " of " + project.goal + " community contributions";
    $("ggDetailFill").style.width = percent + "%";
    $("ggDetailFill").parentElement.setAttribute("aria-valuenow", String(Math.min(count, project.goal)));
    $("ggDetailScene").className = "gg-detail-scene gg-scene-" + project.art + " gg-" + project.accent + " gg-stage-" + stage;
    $("ggDetailScene").replaceChildren(node("span", "gg-detail-scene-icon", project.icon),
      node("span", "gg-detail-scene-caption", project.stages[stage]),
      node("span", "gg-stage-sparkles", stage === 0 ? "" : stage === 1 ? "✧" : stage === 2 ? "✧  ✦" : "✧  ✦  ✧"));
    const already = hasContributedToday(project.key);
    const submit = $("ggContributeButton");
    submit.disabled = already || busy;
    submit.textContent = already ? "You helped today ✓" : "Add my contribution";
    $("ggContributionType").disabled = already || busy;
    $("ggContributionNote").disabled = already || busy;
    setStatus(already ? "You've already added to this project today. Come back tomorrow for another little contribution. 💜" : "Every small contribution moves the whole project forward.");
    renderActivity(project);
    document.querySelectorAll("[data-gg-open]").forEach(button => {
      button.closest(".gg-project-card")?.classList.toggle("is-selected", button.dataset.ggOpen === project.key);
    });
  }

  async function loadData() {
    const supabase = client();
    if (!supabase) throw new Error("The community connection is still starting.");
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError) throw sessionError;
    userId = sessionData?.session?.user?.id || null;
    if (!userId) throw new Error("Please sign in to join the shared projects.");

    const { data, error } = await supabase
      .from("gathering_contributions")
      .select("id,project_key,contribution_type,note,user_id,contribution_day,created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw error;
    rows = Array.isArray(data) ? data : [];

    const ids = [...new Set(rows.map(row => row.user_id).filter(Boolean))];
    profileMap = {};
    if (ids.length) {
      const { data: profiles, error: profileError } = await supabase
        .from("profiles")
        .select("user_id,display_name,avatar")
        .in("user_id", ids);
      if (profileError) console.warn("Gathering Grounds profile names unavailable:", profileError);
      (profiles || []).forEach(profile => { profileMap[profile.user_id] = profile; });
    }

    renderProjects();
    renderDetail();
    $("ggConnectionState").textContent = "Shared with the community";
    $("ggConnectionState").classList.remove("is-offline");
  }

  async function submitContribution() {
    if (busy) return;
    const supabase = client();
    if (!supabase || !userId) {
      setStatus("Please sign in again before contributing.", true);
      return;
    }
    const type = $("ggContributionType").value;
    const note = $("ggContributionNote").value.trim().slice(0, 240);
    if (!contributionTypes[type]) {
      setStatus("Choose how you'd like to help first.", true);
      return;
    }
    if (hasContributedToday(selectedProject)) {
      renderDetail();
      return;
    }

    busy = true;
    $("ggContributeButton").disabled = true;
    $("ggContributeButton").textContent = "Adding your contribution…";
    setStatus("Adding your little mark to the shared project…");
    try {
      const { error } = await supabase.from("gathering_contributions").insert({
        project_key: selectedProject,
        contribution_type: type,
        note,
        user_id: userId
      });
      if (error) {
        if (error.code === "23505") {
          setStatus("You've already helped this project today. Come back tomorrow. 💜", true);
          await loadData();
          return;
        }
        throw error;
      }
      $("ggContributionNote").value = "";
      await loadData();
      setStatus("Your contribution is part of the shared build now. Thank you! 💜");
    } catch (error) {
      console.error("Gathering Grounds contribution failed:", error);
      setStatus("We couldn't save that contribution. Please try again in a moment.", true);
    } finally {
      busy = false;
      if (root.querySelector(".gg-detail-panel:not([hidden])")) {
        const message = $("ggStatus").textContent;
        const isError = $("ggStatus").classList.contains("is-error");
        renderDetail();
        setStatus(message, isError);
      }
    }
  }

  function openProject(key) {
    if (!projects.some(project => project.key === key)) return;
    if (selectedProject !== key) $("ggContributionNote").value = "";
    selectedProject = key;
    $("ggDetailPanel").hidden = false;
    renderDetail();
    $("ggDetailPanel").scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      block: "start"
    });
  }

  root.addEventListener("click", event => {
    const open = event.target.closest("[data-gg-open]");
    if (open) openProject(open.dataset.ggOpen);
    if (event.target.closest("#ggRefresh")) {
      const button = $("ggRefresh");
      button.disabled = true;
      button.textContent = "Refreshing…";
      loadData().catch(error => setStatus(error.message || "Couldn't refresh the shared projects.", true))
        .finally(() => { button.disabled = false; button.textContent = "↻ Refresh progress"; });
    }
    if (event.target.closest("#ggCloseDetail")) $("ggDetailPanel").hidden = true;
  });

  $("ggContributionForm").addEventListener("submit", event => {
    event.preventDefault();
    submitContribution();
  });

  async function waitForClient(maxAttempts = 120) {
    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const supabase = client();
      if (supabase && supabase.auth && typeof supabase.auth.getSession === "function" &&
          typeof supabase.from === "function" && typeof supabase.channel === "function") {
        try {
          const { data, error } = await supabase.auth.getSession();
          if (!error && data?.session?.user?.id) return supabase;
        } catch (error) {
          console.warn("Waiting for Gathering Grounds account:", error);
        }
      }
      await new Promise(resolve => window.setTimeout(resolve, 250));
    }
    return null;
  }

  async function start() {
    try {
      const supabase = await waitForClient();
      if (!supabase) throw new Error("The community connection is still starting. Please refresh and try again.");
      await loadData();
      const liveChannel = supabase
        .channel("gathering-grounds-community-live")
        .on("postgres_changes", {
          event: "INSERT",
          schema: "public",
          table: "gathering_contributions"
        }, () => {
          loadData().catch(error => console.warn("Gathering Grounds live refresh:", error));
        })
        .subscribe();
      window.addEventListener("beforeunload", () => {
        supabase.removeChannel(liveChannel);
      }, { once: true });
    } catch (error) {
      console.error("Gathering Grounds load failed:", error);
      $("ggConnectionState").textContent = "Connection unavailable";
      $("ggConnectionState").classList.add("is-offline");
      setStatus(error.message || "The shared projects couldn't load. Please refresh and try again.", true);
    }
  }

  start();
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) loadData().catch(error => console.warn("Gathering Grounds refresh:", error));
  });
  window.setInterval(() => {
    if (!document.hidden && userId) loadData().catch(error => console.warn("Gathering Grounds refresh:", error));
  }, 60000);
})();
