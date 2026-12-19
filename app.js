(() => {
  const R = window.Repas;
  const $ = (s, el = document) => el.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  R.captureKeyFromUrl();

  // Le week-end, on prépare la semaine suivante
  let offset = [0, 6].includes(new Date().getDay()) ? 1 : 0;
  let week = R.weekStart(new Date(), offset);
  let state = null;
  let idx = null;
  let selected = new Set(); // propositions cochées
  let tab = "semaine";

  // ---------- Chargement ----------
  async function load() {
    try {
      state = await R.api.state(week);
      idx = R.index(state);
      render();
    } catch (e) {
      if (e instanceof R.KeyError) askKey(e.message);
      else toast(e.message);
    }
  }

  function askKey(msg) {
    const dlg = $("#key-dialog");
    $("#key-error").textContent = msg === "Clé du foyer manquante" ? "" : msg;
    if (!dlg.open) dlg.showModal();
  }
  $("#key-form").addEventListener("submit", () => {
    R.setKey($("#key-form").key.value);
    load();
  });

  // ---------- En-tête semaine ----------
  const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });
  function renderHeader() {
    const start = new Date(week + "T12:00:00");
    const end = new Date(start); end.setDate(end.getDate() + 6);
    const rel = { 0: "Cette semaine", 1: "Semaine prochaine", "-1": "Semaine dernière" }[offset] || "Semaine";
    $("#week-label").textContent = rel;
    let meta = `${dateFmt.format(start)} → ${dateFmt.format(end)}`;
    if (state?.plan.length) meta += ` · ${R.euros(R.shoppingList(state).cost)} estimés`;
    $("#week-meta").textContent = meta;
  }
  $("#prev-week").onclick = () => { offset--; week = R.weekStart(new Date(), offset); selected.clear(); load(); };
  $("#next-week").onclick = () => { offset++; week = R.weekStart(new Date(), offset); selected.clear(); load(); };

  // ---------- Onglets ----------
  document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => {
    tab = b.dataset.tab;
    document.querySelectorAll(".tabs button").forEach((x) => x.classList.toggle("active", x === b));
    document.querySelectorAll(".tab").forEach((s) => (s.hidden = s.id !== `tab-${tab}`));
    render();
  }));

  function render() {
    if (!state) return;
    renderHeader();
    if (tab === "semaine") renderWeek();
    if (tab === "courses") renderShopping();
    if (tab === "recettes") renderRecipes();
  }

  // ---------- Carte d'un plat ----------
  function macroLine(r) {
    const n = R.nutrition(r, idx.ing);
    return `${Math.round(n.kcal)} kcal · ${Math.round(n.protein)} g prot · ${R.euros(n.cost)}/portion`;
  }
  function recipeCard(r, extra = "") {
    return `<div class="card recipe" data-slug="${r.slug}">
      <div class="r-main"><strong>${esc(r.name)}</strong>
      <span class="muted small">${r.minutes ? r.minutes + " min · " : ""}${macroLine(r)}</span></div>${extra}</div>`;
  }

  // ---------- Semaine ----------
  function renderWeek() {
    const el = $("#tab-semaine");
    if (!state.plan.length) {
      const props = R.proposals(state, week, 10);
      el.innerHTML = `
        <p class="intro">Choisis les plats de la semaine <span class="muted">(${selected.size}/7)</span>. Chaque plat fait le dîner pour vous deux et ton déjeuner du lendemain.</p>
        ${props.map((r) => recipeCard(r, `<span class="pick ${selected.has(r.slug) ? "on" : ""}">${selected.has(r.slug) ? "✓" : "+"}</span>`)).join("")}
        <button class="ghost wide" id="more">Voir tout le catalogue</button>
        ${selected.size ? `<div class="sticky"><button class="primary wide" id="validate">Valider ${selected.size} plat${selected.size > 1 ? "s" : ""}</button></div>` : ""}`;
      el.querySelectorAll(".recipe").forEach((c) => c.addEventListener("click", () => {
        const s = c.dataset.slug;
        if (selected.has(s)) selected.delete(s);
        else if (selected.size < 7) selected.add(s);
        renderWeek();
      }));
      $("#more").onclick = () => pickRecipe(null, (slug) => { if (selected.size < 7) selected.add(slug); renderWeek(); });
      if (selected.size) $("#validate").onclick = async () => {
        const slugs = [...selected];
        while (slugs.length < 7) slugs.push(null);
        await save(slugs);
        selected.clear();
      };
      return;
    }

    const byDay = Object.fromEntries(state.plan.map((p) => [p.day, p.slug]));
    const isCurrent = offset === 0;
    el.innerHTML = R.DAYS.map((d, i) => {
      const r = idx.rec[byDay[i]];
      const today = isCurrent && i === R.todayIndex() ? " today" : "";
      return `<div class="day${today}" data-day="${i}">
        <div class="d-name">${d}${today ? " · ce soir" : ""}</div>
        ${r ? recipeCard(r, `<button class="ghost swap" data-day="${i}" aria-label="Changer">⇄</button>`)
             : `<button class="card empty" data-day="${i}">Soir libre · ajouter un plat</button>`}
      </div>`;
    }).join("") + `<button class="ghost wide danger" id="reset">Recommencer la semaine</button>`;

    el.querySelectorAll(".recipe").forEach((c) => c.addEventListener("click", (ev) => {
      if (ev.target.closest(".swap")) return;
      showRecipe(idx.rec[c.dataset.slug]);
    }));
    el.querySelectorAll(".swap, .empty").forEach((b) => b.addEventListener("click", () => {
      const day = Number(b.dataset.day);
      pickRecipe(day, async (slug) => {
        const slugs = R.DAYS.map((_, i) => byDay[i] || null);
        slugs[day] = slug;
        await save(slugs);
      });
    }));
    $("#reset").onclick = async () => { await save([]); };
  }

  async function save(slugs) {
    try {
      await R.api.setPlan(week, slugs);
      await load();
    } catch (e) { toast(e.message); }
  }

  // ---------- Fiche recette ----------
  function showRecipe(r) {
    const n = R.nutrition(r, idx.ing);
    const items = r.items.map(({ key, grams }) => {
      const i = idx.ing[key];
      const total = i.pantry ? "" : R.formatQty(i, grams * R.PORTIONS_TOTAL);
      return `<li><span>${esc(i.name)}</span><span class="muted">${i.pantry ? "placard" : `${Math.round(grams)} g · total ${total}`}</span></li>`;
    }).join("");
    $("#sheet-body").innerHTML = `
      <h2>${esc(r.name)}</h2>
      <p class="muted">${r.minutes ? r.minutes + " min · " : ""}Pour ta portion : ${Math.round(n.kcal)} kcal · ${Math.round(n.protein)} g prot · ${Math.round(n.carbs)} g gluc · ${Math.round(n.fat)} g lip</p>
      <h3>Ingrédients <span class="muted small">(ta portion · total pour ${R.PORTIONS_TOTAL.toLocaleString("fr-FR")} portions)</span></h3>
      <ul class="ings">${items}</ul>
      <h3>Préparation</h3>
      <ol class="steps">${r.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
    $("#sheet").showModal();
  }

  // Choisir un plat dans tout le catalogue
  function pickRecipe(day, onPick) {
    const list = [...state.recipes].sort((a, b) => a.name.localeCompare(b.name, "fr"));
    $("#sheet-body").innerHTML = `<h2>${day == null ? "Ajouter un plat" : R.DAYS[day]}</h2>` +
      list.map((r) => recipeCard(r)).join("");
    $("#sheet-body").querySelectorAll(".recipe").forEach((c) => c.addEventListener("click", () => {
      $("#sheet").close();
      onPick(c.dataset.slug);
    }));
    $("#sheet").showModal();
  }

  // ---------- Courses ----------
  function renderShopping() {
    const el = $("#tab-courses");
    if (!state.plan.length) {
      el.innerHTML = `<p class="intro">Choisis d'abord les plats de la semaine : la liste se génère toute seule.</p>`;
      return;
    }
    const { groups, cost } = R.shoppingList(state);
    const left = groups.flatMap((g) => g.items).filter((i) => !i.checked && i.qty).length;
    el.innerHTML = `
      <p class="intro">${left ? `${left} article${left > 1 ? "s" : ""} à acheter` : "Tout est dans le caddie 🎉"} · ${R.euros(cost)} estimés <span class="muted small">(prix moyens, approximatifs)</span></p>
      ${groups.map((g) => `
        <h3>${g.aisle === "Placard" ? "Placard · à vérifier" : g.aisle}</h3>
        <ul class="shop">${g.items.map((i) => `
          <li class="${i.checked ? "done" : ""}" data-key="${i.key}">
            <span class="box">${i.checked ? "✓" : ""}</span><span class="label">${esc(i.name)}</span><span class="qty">${i.qty}</span>
          </li>`).join("")}</ul>`).join("")}
      <h3>Autres articles</h3>
      <ul class="shop">${state.custom.map((c) => `
        <li class="${c.checked ? "done" : ""}" data-id="${c.id}">
          <span class="box">${c.checked ? "✓" : ""}</span><span class="label">${esc(c.label)}</span><button class="ghost del" aria-label="Supprimer">✕</button>
        </li>`).join("")}</ul>
      <form id="add-item" class="add"><input name="label" placeholder="Ajouter (lait, café…)" maxlength="120"><button class="primary">+</button></form>`;

    el.querySelectorAll("li[data-key]").forEach((li) => li.addEventListener("click", async () => {
      const key = li.dataset.key;
      const now = !state.checks[key];
      state.checks[key] = now; renderShopping(); // affichage immédiat
      try { await R.api.check(week, key, now); } catch (e) { toast(e.message); load(); }
    }));
    el.querySelectorAll("li[data-id]").forEach((li) => li.addEventListener("click", async (ev) => {
      const item = state.custom.find((c) => c.id === li.dataset.id);
      if (ev.target.closest(".del")) {
        state.custom = state.custom.filter((c) => c !== item); renderShopping();
        try { await R.api.setItem(item.id, false, true); } catch (e) { toast(e.message); load(); }
        return;
      }
      item.checked = !item.checked; renderShopping();
      try { await R.api.setItem(item.id, item.checked); } catch (e) { toast(e.message); load(); }
    }));
    $("#add-item").addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const label = ev.target.label.value.trim();
      if (!label) return;
      try { await R.api.addItem(week, label); await load(); } catch (e) { toast(e.message); }
    });
  }

  // ---------- Recettes ----------
  function renderRecipes() {
    const el = $("#tab-recettes");
    const list = [...state.recipes].sort((a, b) => a.name.localeCompare(b.name, "fr"));
    el.innerHTML = `<p class="intro">${list.length} recettes · valeurs pour ta portion (≈ 200 g de féculents crus et 200 g de viande ou poisson).</p>` +
      list.map((r) => recipeCard(r)).join("");
    el.querySelectorAll(".recipe").forEach((c) => c.addEventListener("click", () => showRecipe(idx.rec[c.dataset.slug])));
  }

  // ---------- Divers ----------
  function toast(msg) {
    let t = $(".toast");
    if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.append(t); }
    t.textContent = msg; t.classList.add("show");
    clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("show"), 3500);
  }

  // Synchronisation : on recharge quand on revient sur l'app, et toutes les 30 s sur l'onglet courses
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") load(); });
  setInterval(() => { if (tab === "courses" && document.visibilityState === "visible" && !$("#sheet").open) load(); }, 30000);

  load();
})();
