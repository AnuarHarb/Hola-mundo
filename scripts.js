(function () {
  "use strict";

  const WATER_KEY = "waterTracker";
  const FOOD_KEY = "foodDiary";
  const MEAL_KIND = { SNACK: "snack", FULL: "full" };

  function todayKey() {
    return new Date().toISOString().slice(0, 10);
  }

  function formatTodayLabel() {
    const d = new Date();
    return new Intl.DateTimeFormat("es", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d);
  }

  function newId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return String(Date.now()) + "-" + Math.random().toString(16).slice(2);
  }

  function clampNutrition(n) {
    const x = typeof n === "number" ? n : Number(n);
    if (!Number.isFinite(x) || x < 0) return 0;
    return x;
  }

  function parseNumberInput(value) {
    const x = parseFloat(String(value).trim().replace(",", "."));
    return Number.isFinite(x) ? x : NaN;
  }

  function formatMacro(n) {
    const x = clampNutrition(n);
    if (Number.isInteger(x)) return String(x);
    const s = x.toFixed(1);
    return s.endsWith(".0") ? s.slice(0, -2) : s;
  }

  /* ——— Water ——— */

  const waterEls = {
    count: document.getElementById("water-count"),
    todayLabel: document.getElementById("today-label"),
    add: document.getElementById("btn-add"),
    undo: document.getElementById("btn-undo"),
    reset: document.getElementById("btn-reset"),
  };

  function loadWaterState() {
    try {
      const raw = localStorage.getItem(WATER_KEY);
      if (!raw) return { date: todayKey(), count: 0 };
      const data = JSON.parse(raw);
      if (data.date !== todayKey()) {
        return { date: todayKey(), count: 0 };
      }
      return {
        date: data.date,
        count: Number.isFinite(data.count) ? Math.max(0, Math.floor(data.count)) : 0,
      };
    } catch {
      return { date: todayKey(), count: 0 };
    }
  }

  function saveWaterState(state) {
    localStorage.setItem(WATER_KEY, JSON.stringify(state));
  }

  let waterState = loadWaterState();

  function renderWater() {
    if (waterState.date !== todayKey()) {
      waterState = { date: todayKey(), count: 0 };
      saveWaterState(waterState);
    }
    waterEls.count.textContent = String(waterState.count);
    waterEls.todayLabel.textContent = formatTodayLabel();
    waterEls.undo.disabled = waterState.count === 0;
  }

  waterEls.add.addEventListener("click", () => {
    waterState = { date: todayKey(), count: waterState.count + 1 };
    saveWaterState(waterState);
    renderWater();
  });

  waterEls.undo.addEventListener("click", () => {
    if (waterState.count === 0) return;
    waterState = { date: todayKey(), count: waterState.count - 1 };
    saveWaterState(waterState);
    renderWater();
  });

  waterEls.reset.addEventListener("click", () => {
    if (waterState.count === 0) return;
    if (!window.confirm("¿Poner el contador de hoy en cero?")) return;
    waterState = { date: todayKey(), count: 0 };
    saveWaterState(waterState);
    renderWater();
  });

  /* ——— Food ——— */

  const foodEls = {
    form: document.getElementById("food-form"),
    name: document.getElementById("food-name"),
    calories: document.getElementById("food-calories"),
    protein: document.getElementById("food-protein"),
    carbs: document.getElementById("food-carbs"),
    fat: document.getElementById("food-fat"),
    list: document.getElementById("food-list"),
    empty: document.getElementById("food-empty"),
    sumKcal: document.getElementById("sum-kcal"),
    sumProtein: document.getElementById("sum-protein"),
    sumCarbs: document.getElementById("sum-carbs"),
    sumFat: document.getElementById("sum-fat"),
    fullKcal: document.getElementById("full-kcal"),
    fullProtein: document.getElementById("full-protein"),
    fullCarbs: document.getElementById("full-carbs"),
    fullFat: document.getElementById("full-fat"),
    snackKcal: document.getElementById("snack-kcal"),
    snackProtein: document.getElementById("snack-protein"),
    snackCarbs: document.getElementById("snack-carbs"),
    snackFat: document.getElementById("snack-fat"),
  };

  function normalizeMealKind(value) {
    return value === MEAL_KIND.SNACK ? MEAL_KIND.SNACK : MEAL_KIND.FULL;
  }

  function normalizeFoodEntry(raw) {
    const mealKind = normalizeMealKind(raw.mealKind);
    return {
      id: raw.id && String(raw.id).length ? String(raw.id) : newId(),
      name: String(raw.name || "").trim() || "Sin nombre",
      mealKind,
      calories: clampNutrition(raw.calories),
      proteinG: clampNutrition(raw.proteinG),
      carbsG: clampNutrition(raw.carbsG),
      fatG: clampNutrition(raw.fatG),
      createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
    };
  }

  function loadFoodState() {
    try {
      const raw = localStorage.getItem(FOOD_KEY);
      if (!raw) return { date: todayKey(), entries: [] };
      const data = JSON.parse(raw);
      if (data.date !== todayKey()) {
        return { date: todayKey(), entries: [] };
      }
      const list = Array.isArray(data.entries) ? data.entries : [];
      return {
        date: todayKey(),
        entries: list.map((e) => normalizeFoodEntry(e)),
      };
    } catch {
      return { date: todayKey(), entries: [] };
    }
  }

  function saveFoodState(state) {
    localStorage.setItem(FOOD_KEY, JSON.stringify(state));
  }

  let foodState = loadFoodState();

  function sumMacros(entries) {
    return entries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        proteinG: acc.proteinG + e.proteinG,
        carbsG: acc.carbsG + e.carbsG,
        fatG: acc.fatG + e.fatG,
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );
  }

  function mealKindLabel(kind) {
    return kind === MEAL_KIND.SNACK ? "Snack" : "Comida completa";
  }

  function setSummaryElements(totals, els) {
    els.kcal.textContent = formatMacro(totals.calories);
    els.protein.textContent = formatMacro(totals.proteinG);
    els.carbs.textContent = formatMacro(totals.carbsG);
    els.fat.textContent = formatMacro(totals.fatG);
  }

  function renderFood() {
    if (foodState.date !== todayKey()) {
      foodState = { date: todayKey(), entries: [] };
      saveFoodState(foodState);
    }

    const entries = foodState.entries.slice().sort((a, b) => {
      return String(a.createdAt).localeCompare(String(b.createdAt));
    });

    const total = sumMacros(entries);
    setSummaryElements(total, {
      kcal: foodEls.sumKcal,
      protein: foodEls.sumProtein,
      carbs: foodEls.sumCarbs,
      fat: foodEls.sumFat,
    });

    const fullEntries = entries.filter((e) => e.mealKind === MEAL_KIND.FULL);
    const snackEntries = entries.filter((e) => e.mealKind === MEAL_KIND.SNACK);
    setSummaryElements(sumMacros(fullEntries), {
      kcal: foodEls.fullKcal,
      protein: foodEls.fullProtein,
      carbs: foodEls.fullCarbs,
      fat: foodEls.fullFat,
    });
    setSummaryElements(sumMacros(snackEntries), {
      kcal: foodEls.snackKcal,
      protein: foodEls.snackProtein,
      carbs: foodEls.snackCarbs,
      fat: foodEls.snackFat,
    });

    foodEls.list.replaceChildren();
    entries.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "food-item";
      li.dataset.id = entry.id;

      const chip = document.createElement("span");
      chip.className =
        "food-item__chip" +
        (entry.mealKind === MEAL_KIND.SNACK ? " food-item__chip--snack" : " food-item__chip--full");
      chip.textContent = mealKindLabel(entry.mealKind);

      const body = document.createElement("div");
      body.className = "food-item__body";

      const title = document.createElement("p");
      title.className = "food-item__name";
      title.textContent = entry.name;

      const meta = document.createElement("p");
      meta.className = "food-item__meta";
      meta.textContent =
        formatMacro(entry.calories) +
        " kcal · P " +
        formatMacro(entry.proteinG) +
        " g · C " +
        formatMacro(entry.carbsG) +
        " g · G " +
        formatMacro(entry.fatG) +
        " g";

      body.append(title, meta);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn--ghost btn--small btn--danger food-item__remove";
      removeBtn.setAttribute(
        "aria-label",
        "Eliminar del registro: " + entry.name.slice(0, 80)
      );
      removeBtn.textContent = "Eliminar";
      removeBtn.addEventListener("click", () => {
        foodState = {
          date: todayKey(),
          entries: foodState.entries.filter((e) => e.id !== entry.id),
        };
        saveFoodState(foodState);
        renderFood();
      });

      li.append(chip, body, removeBtn);
      foodEls.list.append(li);
    });

    const isEmpty = entries.length === 0;
    foodEls.empty.hidden = !isEmpty;
    foodEls.list.hidden = isEmpty;
  }

  foodEls.form.addEventListener("submit", (ev) => {
    ev.preventDefault();
    const name = foodEls.name.value.trim();
    if (!name) {
      foodEls.name.focus();
      foodEls.name.setAttribute("aria-invalid", "true");
      return;
    }
    foodEls.name.removeAttribute("aria-invalid");

    const mealKindInput = foodEls.form.querySelector('input[name="mealKind"]:checked');
    const mealKind = normalizeMealKind(mealKindInput ? mealKindInput.value : MEAL_KIND.FULL);

    const cal = parseNumberInput(foodEls.calories.value);
    const p = parseNumberInput(foodEls.protein.value);
    const c = parseNumberInput(foodEls.carbs.value);
    const f = parseNumberInput(foodEls.fat.value);

    if (Number.isNaN(cal) || cal < 0) {
      foodEls.calories.focus();
      return;
    }
    if (Number.isNaN(p) || p < 0) {
      foodEls.protein.focus();
      return;
    }
    if (Number.isNaN(c) || c < 0) {
      foodEls.carbs.focus();
      return;
    }
    if (Number.isNaN(f) || f < 0) {
      foodEls.fat.focus();
      return;
    }

    const entry = normalizeFoodEntry({
      id: newId(),
      name,
      mealKind,
      calories: cal,
      proteinG: p,
      carbsG: c,
      fatG: f,
      createdAt: new Date().toISOString(),
    });

    foodState = {
      date: todayKey(),
      entries: foodState.entries.concat(entry),
    };
    saveFoodState(foodState);
    foodEls.form.reset();
    document.getElementById("meal-kind-full").checked = true;
    foodEls.name.focus();
    renderFood();
  });

  window.addEventListener("focus", () => {
    waterState = loadWaterState();
    foodState = loadFoodState();
    renderWater();
    renderFood();
  });

  function renderAll() {
    renderWater();
    renderFood();
  }

  renderAll();
})();
