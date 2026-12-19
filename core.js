// ============================================================
// PrepMyMeal : module commun (application + tableau de bord PhoneDash)
// Exposé sous window.Repas. Aucune dépendance.
// ============================================================
(() => {
  const SUPABASE_URL = "https://gcbmaihnulhvhtfyfvfr.supabase.co";
  // Clé publique "anon" : faite pour être dans une page web. Les données
  // ne sont accessibles qu'avec la clé du foyer (voir supabase/repas/schema.sql).
  const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdjYm1haWhudWxodmh0ZnlmdmZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg1OTYxNzMsImV4cCI6MjEwNDE3MjE3M30.r4dltwJjTyRCgJ5Pv7utXIqvmskpZ6ac3cL8LInMWh4";

  // Portions cuisinées par plat : Luka le soir + Luka le midi (restes) + sa copine
  const PORTIONS = { luka: 1, lukaLunch: 1, copine: 0.7 };
  const PORTIONS_TOTAL = PORTIONS.luka + PORTIONS.lukaLunch + PORTIONS.copine;

  const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
  const AISLES = ["Fruits & légumes", "Viande & poisson", "Frais", "Surgelés", "Épicerie", "Boulangerie", "Placard"];

  // ---------- Clé du foyer (partagée entre les pages de kez0x.github.io) ----------
  const KEY_LS = "repas.key";
  function captureKeyFromUrl() {
    const m = location.hash.match(/(?:^#|&)cle=([^&]+)/);
    if (m) {
      localStorage.setItem(KEY_LS, decodeURIComponent(m[1]));
      history.replaceState(null, "", location.pathname + location.search);
    }
  }
  const getKey = () => localStorage.getItem(KEY_LS) || "";
  const setKey = (k) => localStorage.setItem(KEY_LS, k.trim());

  // ---------- Dates ----------
  const pad = (n) => String(n).padStart(2, "0");
  const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  function weekStart(date = new Date(), offsetWeeks = 0) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dow = (d.getDay() + 6) % 7; // 0 = lundi
    d.setDate(d.getDate() - dow + offsetWeeks * 7);
    return iso(d);
  }
  const todayIndex = () => (new Date().getDay() + 6) % 7;

  // ---------- API ----------
  class KeyError extends Error {}
  async function rpc(fn, args) {
    const key = getKey();
    if (!key) throw new KeyError("Clé du foyer manquante");
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_key: key, ...args }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      if (err.code === "28000") throw new KeyError("Clé du foyer invalide");
      throw new Error(err.message || `Erreur ${res.status}`);
    }
    const txt = await res.text();
    return txt ? JSON.parse(txt) : null;
  }

  const api = {
    state: (week) => rpc("repas_state", { p_week: week }),
    setPlan: (week, slugs) => rpc("repas_set_plan", { p_week: week, p_slugs: slugs }),
    check: (week, item, checked) => rpc("repas_check", { p_week: week, p_item: item, p_checked: checked }),
    addItem: (week, label) => rpc("repas_add_item", { p_week: week, p_label: label }),
    setItem: (id, checked, del = false) => rpc("repas_set_item", { p_id: id, p_checked: checked, p_delete: del }),
  };

  // ---------- Calculs ----------
  function index(state) {
    const ing = Object.fromEntries(state.ingredients.map((i) => [i.key, i]));
    const rec = Object.fromEntries(state.recipes.map((r) => [r.slug, r]));
    return { ing, rec };
  }

  // Macros et coût pour UNE portion de Luka
  function nutrition(recipe, ing) {
    const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 };
    for (const { key, grams } of recipe.items) {
      const i = ing[key];
      if (!i) continue;
      t.kcal += (i.kcal * grams) / 100;
      t.protein += (i.protein * grams) / 100;
      t.carbs += (i.carbs * grams) / 100;
      t.fat += (i.fat * grams) / 100;
      if (!i.pantry) t.cost += (i.price_per_kg * grams) / 1000;
    }
    return t;
  }

  // Quantité lisible : pièces si l'ingrédient en a, sinon g / kg arrondis
  function formatQty(i, grams) {
    if (i.pantry) return "";
    if (i.unit_grams) {
      const n = Math.max(1, Math.ceil(grams / i.unit_grams - 0.15));
      return `${n} (≈ ${Math.round(grams)} g)`;
    }
    if (grams >= 1000) return `${(Math.ceil(grams / 100) / 10).toLocaleString("fr-FR")} kg`;
    const step = grams > 200 ? 50 : 10;
    return `${Math.ceil(grams / step) * step} g`;
  }

  // Liste de courses de la semaine : regroupée par rayon
  function shoppingList(state, portions = PORTIONS_TOTAL) {
    const { ing, rec } = index(state);
    const totals = {};
    for (const { slug } of state.plan) {
      const r = rec[slug];
      if (!r) continue;
      for (const { key, grams } of r.items) totals[key] = (totals[key] || 0) + grams * portions;
    }
    const groups = {};
    let cost = 0;
    for (const [key, grams] of Object.entries(totals)) {
      const i = ing[key];
      if (!i) continue;
      if (!i.pantry) cost += (i.price_per_kg * grams) / 1000;
      (groups[i.aisle] ||= []).push({ key, name: i.name, qty: formatQty(i, grams), checked: !!state.checks[key] });
    }
    const ordered = AISLES.filter((a) => groups[a]).map((a) => ({
      aisle: a,
      items: groups[a].sort((x, y) => x.name.localeCompare(y.name, "fr")),
    }));
    return { groups: ordered, cost };
  }

  // Propositions de la semaine : on évite les plats des 3 dernières semaines,
  // on favorise la saison, ordre pseudo-aléatoire stable pour la semaine.
  function proposals(state, week, count = 10) {
    const recent = new Set(state.recent);
    const month = Number(week.slice(5, 7));
    const winter = month >= 10 || month <= 3;
    let seed = [...week].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    return state.recipes
      .map((r) => {
        let score = rand();
        if (recent.has(r.slug)) score -= 1;
        if (r.season === "hiver" && winter) score += 0.25;
        if (r.season === "hiver" && !winter) score -= 0.5;
        if (r.tags.includes("favori")) score += 0.15;
        return { r, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, count)
      .map((x) => x.r);
  }

  const euros = (n) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

  window.Repas = {
    PORTIONS, PORTIONS_TOTAL, DAYS, AISLES, anonKey: SUPABASE_ANON,
    captureKeyFromUrl, getKey, setKey, KeyError,
    weekStart, todayIndex, iso,
    api, index, nutrition, formatQty, shoppingList, proposals, euros,
  };
})();
