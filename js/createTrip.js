/**
 * TripSplit — Stage 2 Create Trip Flow + Stage 3 Save Trip Integration
 * Preserves the complete Stage 2 manual & Smart Budget Planner experience,
 * saves all collected trip information cleanly without overwriting existing trips.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  TripSplit.initCreateTrip = function () {
    const homepageEl = document.getElementById("homepage-screen");
    const createScreenEl = document.getElementById("create-trip-screen");
    const createBtn = document.querySelector('[data-option="create-trip"]');
    const backHomeBtn = document.getElementById("create-back-home-btn");

    if (!homepageEl || !createScreenEl || !createBtn) return;

    const stepPills = {
      1: document.getElementById("step-pill-1"),
      2: document.getElementById("step-pill-2"),
      3: document.getElementById("step-pill-3"),
    };
    const stepPanels = {
      1: document.getElementById("create-step-1"),
      2: document.getElementById("create-step-2"),
      3: document.getElementById("create-step-3"),
    };

    const choiceManualBtn = document.getElementById("choice-manual-btn");
    const choiceSmartBtn = document.getElementById("choice-smart-btn");
    const manualSection = document.getElementById("manual-budget-section");
    const smartSection = document.getElementById("smart-planner-section");

    const manualBudgetInput = document.getElementById("manual-budget-input");
    const manualCurrencySelect = document.getElementById("manual-currency-select");
    const manualBudgetError = document.getElementById("manual-budget-error");
    const manualContinueBtn = document.getElementById("manual-continue-btn");

    const plannerOriginInput = document.getElementById("planner-origin");
    const plannerDestinationInput = document.getElementById("planner-destination");
    const plannerUndecidedToggle = document.getElementById("planner-undecided-toggle");
    const plannerDistanceBox = document.getElementById("planner-custom-distance-box");
    const plannerDistanceKmInput = document.getElementById("planner-distance-km");
    const plannerDaysInput = document.getElementById("planner-days");
    const plannerStartInput = document.getElementById("planner-start-date");
    const plannerEndInput = document.getElementById("planner-end-date");
    const plannerTravellersInput = document.getElementById("planner-travellers");
    const plannerCurrencySelect = document.getElementById("planner-currency");
    const suggestBudgetBtn = document.getElementById("suggest-budget-btn");

    const suggestionBox = document.getElementById("budget-suggestion-result");
    const rangeTextEl = document.getElementById("suggestion-range-text");
    const perPersonTextEl = document.getElementById("suggestion-per-person-text");
    const allowTransportInput = document.getElementById("allow-transport");
    const allowStayInput = document.getElementById("allow-stay");
    const allowFoodInput = document.getElementById("allow-food");
    const allowActivitiesInput = document.getElementById("allow-activities");
    const smartContinueBtn = document.getElementById("smart-continue-btn");

    const detailsErrorAlert = document.getElementById("details-error-alert");
    const tripNameInput = document.getElementById("trip-name-input");
    const tripOriginInput = document.getElementById("trip-origin-input");
    const tripDestInput = document.getElementById("trip-dest-input");
    const tripStartInput = document.getElementById("trip-start-input");
    const tripEndInput = document.getElementById("trip-end-input");
    const tripCurrencySelect = document.getElementById("trip-currency-select");
    const tripBudgetInput = document.getElementById("trip-budget-input");
    const tripTravellersInput = document.getElementById("trip-travellers-input");
    const backToBudgetBtn = document.getElementById("back-to-budget-btn");
    const toReviewBtn = document.getElementById("to-review-btn");

    const reviewSummaryList = document.getElementById("review-summary-list");
    const editDetailsBtn = document.getElementById("edit-details-btn");
    const saveTripBtn = document.getElementById("continue-to-trip-btn");

    const state = {
      currentStep: 1,
      budgetMethod: null,
      smartTier: "recommended",
      distancePref: "short",
      experiencePref: "comfortable",
      vacationTypes: [],
      suggestionData: null,
      editableBreakdown: null,
      currency: "INR",
      totalBudget: 0,
      travellers: 2,
      days: 3,
      origin: "",
      destination: "",
      startDate: "",
      endDate: "",
      tripName: "",
    };

    function resetCreateFlow() {
      state.currentStep = 1;
      state.budgetMethod = null;
      state.smartTier = "recommended";
      state.distancePref = "short";
      state.experiencePref = "comfortable";
      state.vacationTypes = [];
      state.suggestionData = null;
      state.editableBreakdown = null;
      state.currency = "INR";
      state.totalBudget = 0;
      state.travellers = 2;
      state.days = 3;
      state.origin = "";
      state.destination = "";
      state.startDate = "";
      state.endDate = "";
      state.tripName = "";

      choiceManualBtn.classList.remove("is-selected");
      choiceSmartBtn.classList.remove("is-selected");
      choiceManualBtn.setAttribute("aria-pressed", "false");
      choiceSmartBtn.setAttribute("aria-pressed", "false");
      manualSection.hidden = true;
      smartSection.hidden = true;
      suggestionBox.hidden = true;

      manualBudgetInput.value = "";
      manualCurrencySelect.value = "INR";
      manualBudgetInput.classList.remove("is-invalid");
      manualBudgetError.textContent = "";

      plannerOriginInput.value = "";
      plannerDestinationInput.value = "";
      plannerUndecidedToggle.checked = false;
      plannerDistanceBox.hidden = true;
      plannerDistanceKmInput.value = "";
      plannerDaysInput.value = "3";
      plannerStartInput.value = "";
      plannerEndInput.value = "";
      plannerTravellersInput.value = "2";
      plannerCurrencySelect.value = "INR";

      document.querySelectorAll("[data-distance]").forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-distance") === "short");
      });
      document.querySelectorAll("[data-experience]").forEach((el) => {
        el.classList.toggle("is-active", el.getAttribute("data-experience") === "comfortable");
      });
      document.querySelectorAll("[data-vtype]").forEach((el) => el.classList.remove("is-active"));

      tripNameInput.value = "";
      tripOriginInput.value = "";
      tripDestInput.value = "";
      tripStartInput.value = "";
      tripEndInput.value = "";
      tripCurrencySelect.value = "INR";
      tripBudgetInput.value = "";
      tripTravellersInput.value = "2";
      clearDetailsValidation();
    }

    function showScreen() {
      resetCreateFlow();
      homepageEl.hidden = true;
      createScreenEl.hidden = false;
      setStep(1);
      global.scrollTo(0, 0);
    }

    TripSplit.openCreateTrip = showScreen;

    function backToHome() {
      createScreenEl.hidden = true;
      homepageEl.hidden = false;
      global.scrollTo(0, 0);
    }

    function setStep(stepNumber) {
      state.currentStep = stepNumber;
      [1, 2, 3].forEach((n) => {
        if (stepPanels[n]) stepPanels[n].hidden = n !== stepNumber;
        if (stepPills[n]) {
          stepPills[n].classList.toggle("is-active", n === stepNumber);
          stepPills[n].classList.toggle("is-done", n < stepNumber);
          stepPills[n].disabled = n > stepNumber;
        }
      });
      global.scrollTo(0, 0);
    }

    [1, 2, 3].forEach((n) => {
      if (stepPills[n]) {
        stepPills[n].addEventListener("click", () => {
          if (n < state.currentStep) setStep(n);
        });
      }
    });

    function selectBudgetOption(method) {
      state.budgetMethod = method;
      choiceManualBtn.classList.toggle("is-selected", method === "manual");
      choiceSmartBtn.classList.toggle("is-selected", method === "smart");
      choiceManualBtn.setAttribute("aria-pressed", method === "manual" ? "true" : "false");
      choiceSmartBtn.setAttribute("aria-pressed", method === "smart" ? "true" : "false");

      manualSection.hidden = method !== "manual";
      smartSection.hidden = method !== "smart";
    }

    choiceManualBtn.addEventListener("click", () => selectBudgetOption("manual"));
    choiceSmartBtn.addEventListener("click", () => selectBudgetOption("smart"));

    manualContinueBtn.addEventListener("click", () => {
      const amount = Number(manualBudgetInput.value);
      if (!amount || amount <= 0) {
        manualBudgetInput.classList.add("is-invalid");
        manualBudgetError.textContent = "Please enter a valid planned budget amount greater than 0.";
        manualBudgetInput.focus();
        return;
      }

      manualBudgetInput.classList.remove("is-invalid");
      manualBudgetError.textContent = "";

      state.budgetMethod = "manual";
      state.smartTier = null;
      state.editableBreakdown = null;
      state.currency = manualCurrencySelect.value;
      state.totalBudget = Math.round(amount);

      syncStateToDetailsForm();
      setStep(2);
    });

    manualBudgetInput.addEventListener("input", () => {
      manualBudgetInput.classList.remove("is-invalid");
      manualBudgetError.textContent = "";
    });

    plannerUndecidedToggle.addEventListener("change", () => {
      const undecided = plannerUndecidedToggle.checked;
      plannerDistanceBox.hidden = !undecided;
      plannerDestinationInput.placeholder = undecided
        ? "Optional (undecided)"
        : "e.g., Manali, Goa, Jaipur";
    });

    function syncDaysFromPlannerDates() {
      if (plannerStartInput.value && plannerEndInput.value) {
        const s = new Date(plannerStartInput.value);
        const e = new Date(plannerEndInput.value);
        if (e >= s) {
          const diffDays = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
          plannerDaysInput.value = Math.max(1, diffDays);
        }
      }
    }

    plannerStartInput.addEventListener("change", syncDaysFromPlannerDates);
    plannerEndInput.addEventListener("change", syncDaysFromPlannerDates);

    document.querySelectorAll("[data-distance]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.distancePref = btn.getAttribute("data-distance");
        document.querySelectorAll("[data-distance]").forEach((el) => {
          el.classList.toggle("is-active", el === btn);
        });
      });
    });

    document.querySelectorAll("[data-experience]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.experiencePref = btn.getAttribute("data-experience");
        document.querySelectorAll("[data-experience]").forEach((el) => {
          el.classList.toggle("is-active", el === btn);
        });
      });
    });

    document.querySelectorAll("[data-vtype]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const val = chip.getAttribute("data-vtype");
        const idx = state.vacationTypes.indexOf(val);
        if (idx === -1) {
          state.vacationTypes.push(val);
          chip.classList.add("is-active");
        } else {
          state.vacationTypes.splice(idx, 1);
          chip.classList.remove("is-active");
        }
      });
    });

    document.querySelectorAll("[data-stepper-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-stepper-target");
        const delta = Number(btn.getAttribute("data-delta"));
        const input = document.getElementById(targetId);
        if (!input) return;
        const min = Number(input.getAttribute("min")) || 1;
        const max = Number(input.getAttribute("max")) || 90;
        const current = Number(input.value) || min;
        input.value = Math.min(max, Math.max(min, current + delta));
      });
    });

    suggestBudgetBtn.addEventListener("click", () => {
      const days = Math.max(1, Number(plannerDaysInput.value) || 3);
      const travellers = Math.max(1, Number(plannerTravellersInput.value) || 2);
      const currency = plannerCurrencySelect.value;

      state.days = days;
      state.travellers = travellers;
      state.currency = currency;
      state.origin = plannerOriginInput.value.trim();
      state.destination = plannerDestinationInput.value.trim();
      state.startDate = plannerStartInput.value;
      state.endDate = plannerEndInput.value;

      state.suggestionData = TripSplit.calculateSmartBudget({
        days,
        travellers,
        currency,
        distance: state.distancePref,
        experience: state.experiencePref,
        vacationTypes: state.vacationTypes,
        useDistanceInstead: plannerUndecidedToggle.checked,
        preferredDistanceKm: plannerDistanceKmInput.value,
      });

      renderTierCards();
      applyTierToEditableInputs(state.smartTier || "recommended");
      suggestionBox.hidden = false;
      suggestionBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    function renderTierCards() {
      if (!state.suggestionData) return;
      const { currency, travellers, tiers } = state.suggestionData;

      ["lower", "recommended", "higher"].forEach((tierKey) => {
        const card = document.querySelector(`[data-tier="${tierKey}"]`);
        if (!card) return;
        const t = tiers[tierKey];
        card.querySelector(".tier-amount").textContent = TripSplit.formatMoney(t.total, currency);
        card.querySelector(".tier-sub").textContent =
          TripSplit.formatMoney(t.total / travellers, currency) + " / person";
        card.classList.toggle("is-selected", state.smartTier === tierKey);
      });
    }

    function applyTierToEditableInputs(tierKey) {
      if (!state.suggestionData) return;
      state.smartTier = tierKey;
      const tier = state.suggestionData.tiers[tierKey];
      state.editableBreakdown = {
        transport: tier.transport,
        accommodation: tier.accommodation,
        food: tier.food,
        activities: tier.activities,
      };

      allowTransportInput.value = tier.transport;
      allowStayInput.value = tier.accommodation;
      allowFoodInput.value = tier.food;
      allowActivitiesInput.value = tier.activities;

      renderTierCards();
      updateSuggestionTotalsDisplay();
    }

    function updateSuggestionTotalsDisplay() {
      if (!state.suggestionData) return;
      const currency = state.suggestionData.currency;
      const travellers = state.suggestionData.travellers;

      const t = Math.max(0, Number(allowTransportInput.value) || 0);
      const a = Math.max(0, Number(allowStayInput.value) || 0);
      const f = Math.max(0, Number(allowFoodInput.value) || 0);
      const act = Math.max(0, Number(allowActivitiesInput.value) || 0);

      const total = t + a + f + act;
      state.editableBreakdown = { transport: t, accommodation: a, food: f, activities: act };
      state.totalBudget = total;

      const minRange = Math.round(total * 0.9);
      const maxRange = Math.round(total * 1.12);

      rangeTextEl.textContent =
        `${TripSplit.formatMoney(minRange, currency)} – ${TripSplit.formatMoney(maxRange, currency)} (Target: ${TripSplit.formatMoney(total, currency)})`;
      perPersonTextEl.textContent =
        `Estimated per person: ${TripSplit.formatMoney(total / travellers, currency)} for ${travellers} traveller${travellers > 1 ? "s" : ""}`;
    }

    document.querySelectorAll("[data-tier]").forEach((card) => {
      card.addEventListener("click", () => {
        applyTierToEditableInputs(card.getAttribute("data-tier"));
      });
    });

    [allowTransportInput, allowStayInput, allowFoodInput, allowActivitiesInput].forEach((input) => {
      input.addEventListener("input", updateSuggestionTotalsDisplay);
    });

    smartContinueBtn.addEventListener("click", () => {
      updateSuggestionTotalsDisplay();
      state.budgetMethod = "smart";
      syncStateToDetailsForm();
      setStep(2);
    });

    function syncStateToDetailsForm() {
      if (state.origin && !tripOriginInput.value) tripOriginInput.value = state.origin;
      if (state.destination && !tripDestInput.value) tripDestInput.value = state.destination;
      if (state.startDate && !tripStartInput.value) tripStartInput.value = state.startDate;
      if (state.endDate && !tripEndInput.value) tripEndInput.value = state.endDate;

      tripCurrencySelect.value = state.currency || "INR";
      if (state.totalBudget > 0) tripBudgetInput.value = state.totalBudget;
      tripTravellersInput.value = state.travellers || 2;
    }

    function clearDetailsValidation() {
      detailsErrorAlert.hidden = true;
      detailsErrorAlert.textContent = "";
      [
        tripNameInput,
        tripOriginInput,
        tripDestInput,
        tripStartInput,
        tripEndInput,
        tripBudgetInput,
        tripTravellersInput,
      ].forEach((el) => el.classList.remove("is-invalid"));
    }

    function validateDetailsForm() {
      clearDetailsValidation();
      const errors = [];

      const name = tripNameInput.value.trim();
      const origin = tripOriginInput.value.trim();
      const dest = tripDestInput.value.trim();
      const start = tripStartInput.value;
      const end = tripEndInput.value;
      const budget = Number(tripBudgetInput.value);
      const travellers = Number(tripTravellersInput.value);

      if (!name) {
        tripNameInput.classList.add("is-invalid");
        errors.push("Enter a trip name.");
      }
      if (!origin) {
        tripOriginInput.classList.add("is-invalid");
        errors.push("Enter a starting location.");
      }
      if (!dest) {
        tripDestInput.classList.add("is-invalid");
        errors.push("Enter a final destination.");
      }
      if (!start) {
        tripStartInput.classList.add("is-invalid");
        errors.push("Choose a start date.");
      }
      if (!end) {
        tripEndInput.classList.add("is-invalid");
        errors.push("Choose an end date.");
      }
      if (start && end && new Date(end) < new Date(start)) {
        tripEndInput.classList.add("is-invalid");
        errors.push("End date cannot be earlier than the start date.");
      }
      if (!budget || budget <= 0) {
        tripBudgetInput.classList.add("is-invalid");
        errors.push("Enter a valid total planned budget.");
      }
      if (!travellers || travellers < 1) {
        tripTravellersInput.classList.add("is-invalid");
        errors.push("Number of travellers must be at least 1.");
      }

      if (errors.length > 0) {
        detailsErrorAlert.textContent = errors.join(" ");
        detailsErrorAlert.hidden = false;
        detailsErrorAlert.scrollIntoView({ behavior: "smooth", block: "nearest" });
        return false;
      }

      const startObj = new Date(start);
      const endObj = new Date(end);
      const calcDays = Math.max(1, Math.round((endObj - startObj) / (1000 * 60 * 60 * 24)) + 1);

      state.tripName = name;
      state.origin = origin;
      state.destination = dest;
      state.startDate = start;
      state.endDate = end;
      state.days = calcDays;
      state.currency = tripCurrencySelect.value;
      state.totalBudget = Math.round(budget);
      state.travellers = Math.round(travellers);

      return true;
    }

    backToBudgetBtn.addEventListener("click", () => setStep(1));

    toReviewBtn.addEventListener("click", () => {
      if (!validateDetailsForm()) return;
      renderReviewSummary();
      setStep(3);
    });

    function renderReviewSummary() {
      const tierLabelMap = {
        lower: "Lower budget",
        recommended: "Recommended budget",
        higher: "Higher comfort budget",
      };

      const methodLabel =
        state.budgetMethod === "smart"
          ? `Smart Budget (${tierLabelMap[state.smartTier] || "Customised"})`
          : "Manual budget (I know my budget)";

      const rows = [
        ["Trip Name", state.tripName],
        ["Origin & Destination", `${state.origin} → ${state.destination}`],
        ["Travel Dates", `${state.startDate} to ${state.endDate} (${state.days} day${state.days > 1 ? "s" : ""})`],
        ["Travellers", `${state.travellers} person${state.travellers > 1 ? "s" : ""}`],
        ["Budget Method", methodLabel],
        ["Base Currency", state.currency],
        ["Total Planned Budget", TripSplit.formatMoney(state.totalBudget, state.currency)],
        ["Per-Person Estimate", TripSplit.formatMoney(state.totalBudget / state.travellers, state.currency)],
      ];

      if (state.vacationTypes.length > 0 && TripSplit.formatVacationTypes) {
        rows.push(["Vacation Type", TripSplit.formatVacationTypes(state.vacationTypes)]);
      }

      reviewSummaryList.innerHTML = rows
        .map(
          ([k, v]) => `
            <div class="summary-row">
              <span class="summary-key">${k}</span>
              <span class="summary-val">${v}</span>
            </div>
          `
        )
        .join("");
    }

    editDetailsBtn.addEventListener("click", () => setStep(2));

    saveTripBtn.addEventListener("click", () => {
      const savedTrip = TripSplit.saveTripDraft({
        name: state.tripName,
        origin: state.origin,
        destination: state.destination,
        startDate: state.startDate,
        endDate: state.endDate,
        days: state.days,
        travellersCount: state.travellers,
        currency: state.currency,
        totalBudget: state.totalBudget,
        budgetMethod: state.budgetMethod || "manual",
        budgetTier: state.budgetMethod === "smart" ? state.smartTier : null,
        budgetBreakdown: state.budgetMethod === "smart" ? state.editableBreakdown : null,
        plannerInputs:
          state.budgetMethod === "smart"
            ? {
                distance: state.distancePref,
                experience: state.experiencePref,
                vacationTypes: state.vacationTypes.slice(),
                useDistanceInstead: plannerUndecidedToggle.checked,
                preferredDistanceKm: plannerDistanceKmInput.value || null,
              }
            : null,
      });

      if (TripSplit.refreshMyTrips) TripSplit.refreshMyTrips();

      createScreenEl.hidden = true;
      TripSplit.openTripOverview(savedTrip, {
        from: "create",
        notice: `"${savedTrip.name}" has been saved to My Trips!`,
      });
    });

    createBtn.addEventListener("click", showScreen);
    backHomeBtn.addEventListener("click", backToHome);
  };
})(window);