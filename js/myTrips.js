/**
 * TripSplit — Stage 3: My Trips List, Edit Trip & Delete Trip Confirmation
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const VACATION_LABELS = {
    adventure: "Adventure",
    relaxation: "Relaxation",
    beach: "Beach vacation",
    mountains: "Mountains and nature",
    culture: "Sightseeing and culture",
    "food-shopping": "Food and shopping",
    luxury: "Luxury vacation",
    backpacking: "Budget-friendly backpacking",
  };

  TripSplit.formatVacationTypes = function (types) {
    if (!Array.isArray(types) || types.length === 0) return "";
    return types.map((t) => VACATION_LABELS[t] || t).join(", ");
  };

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  TripSplit.initMyTrips = function () {
    const homepageEl = document.getElementById("homepage-screen");
    const myTripsScreen = document.getElementById("my-trips-screen");
    const overviewScreen = document.getElementById("trip-overview-screen");
    const editScreen = document.getElementById("edit-trip-screen");

    const myTripsBtn = document.querySelector('[data-option="my-trips"]');
    const backHomeBtn = document.getElementById("my-trips-back-home-btn");
    const newTripBtn = document.getElementById("my-trips-new-btn");
    const countTextEl = document.getElementById("my-trips-count-text");
    const listEl = document.getElementById("my-trips-list");
    const emptyEl = document.getElementById("my-trips-empty");
    const createFirstBtn = document.getElementById("my-trips-create-first-btn");

    // Edit Trip elements
    const editBackBtn = document.getElementById("edit-back-btn");
    const editCancelBtn = document.getElementById("edit-cancel-btn");
    const editSaveBtn = document.getElementById("edit-save-btn");
    const editErrorAlert = document.getElementById("edit-error-alert");
    const editNameInput = document.getElementById("edit-name-input");
    const editOriginInput = document.getElementById("edit-origin-input");
    const editDestInput = document.getElementById("edit-dest-input");
    const editStartInput = document.getElementById("edit-start-input");
    const editEndInput = document.getElementById("edit-end-input");
    const editCurrencySelect = document.getElementById("edit-currency-select");
    const editBudgetInput = document.getElementById("edit-budget-input");
    const editTravellersInput = document.getElementById("edit-travellers-input");
    const editBreakdownSection = document.getElementById("edit-breakdown-section");
    const editAllowTransport = document.getElementById("edit-allow-transport");
    const editAllowStay = document.getElementById("edit-allow-stay");
    const editAllowFood = document.getElementById("edit-allow-food");
    const editAllowActivities = document.getElementById("edit-allow-activities");

    // Delete Confirmation Modal elements
    const deleteBackdrop = document.getElementById("delete-confirm-backdrop");
    const deleteTitleEl = document.getElementById("delete-confirm-title");
    const deleteBodyEl = document.getElementById("delete-confirm-body");
    const deleteCancelBtn = document.getElementById("delete-cancel-btn");
    const deleteConfirmBtn = document.getElementById("delete-confirm-btn");

    if (!myTripsScreen || !homepageEl || !listEl || !emptyEl) return;

    let editingTripId = null;
    let editVacationTypes = [];
    let pendingDeleteId = null;

    function renderMyTripsList() {
      const trips = TripSplit.getAllTrips();
      listEl.innerHTML = "";

      if (countTextEl) {
        countTextEl.textContent =
          trips.length === 1 ? "1 saved trip" : `${trips.length} saved trips`;
      }

      if (trips.length === 0) {
        listEl.hidden = true;
        emptyEl.hidden = false;
        if (newTripBtn) newTripBtn.hidden = true;
        return;
      }

      emptyEl.hidden = true;
      listEl.hidden = false;
      if (newTripBtn) newTripBtn.hidden = false;

      trips.forEach((trip) => {
        const status = TripSplit.getTripStatus(trip);
        const card = document.createElement("button");
        card.type = "button";
        card.className = "saved-trip-card";

        card.innerHTML = `
          <div class="saved-trip-head">
            <div>
              <h2 class="saved-trip-name">${escapeHtml(trip.name)}</h2>
              <p class="saved-trip-dest">${escapeHtml(trip.origin)} → ${escapeHtml(trip.destination)}</p>
            </div>
            <span class="trip-status-pill trip-status-pill--${status.key}">${status.label}</span>
          </div>
          <div class="saved-trip-meta">
            <div class="saved-meta-box">
              <span class="saved-meta-label">Travel Dates</span>
              <span class="saved-meta-val">${escapeHtml(trip.startDate)} to ${escapeHtml(trip.endDate)}</span>
            </div>
            <div class="saved-meta-box">
              <span class="saved-meta-label">Planned Budget</span>
              <span class="saved-meta-val">${TripSplit.formatMoney(trip.totalBudget, trip.currency)}</span>
            </div>
          </div>
          <div class="saved-trip-foot">
            <span>${trip.travellersCount} traveller${trip.travellersCount > 1 ? "s" : ""} • ${trip.days} day${trip.days > 1 ? "s" : ""}</span>
            <span>View Details →</span>
          </div>
        `;

        card.addEventListener("click", () => {
          myTripsScreen.hidden = true;
          if (TripSplit.openTripOverview) {
            TripSplit.openTripOverview(trip, { from: "my-trips" });
          }
        });

        listEl.appendChild(card);
      });
    }

    TripSplit.openMyTrips = function () {
      homepageEl.hidden = true;
      if (overviewScreen) overviewScreen.hidden = true;
      if (editScreen) editScreen.hidden = true;
      renderMyTripsList();
      myTripsScreen.hidden = false;
      global.scrollTo(0, 0);
    };

    TripSplit.refreshMyTrips = renderMyTripsList;

    if (myTripsBtn) {
      myTripsBtn.addEventListener("click", TripSplit.openMyTrips);
    }

    if (backHomeBtn) {
      backHomeBtn.addEventListener("click", () => {
        myTripsScreen.hidden = true;
        homepageEl.hidden = false;
        global.scrollTo(0, 0);
      });
    }

    function goToCreateTrip() {
      myTripsScreen.hidden = true;
      if (TripSplit.openCreateTrip) {
        TripSplit.openCreateTrip();
      } else {
        const createBtn = document.querySelector('[data-option="create-trip"]');
        if (createBtn) createBtn.click();
      }
    }

    if (newTripBtn) newTripBtn.addEventListener("click", goToCreateTrip);
    if (createFirstBtn) createFirstBtn.addEventListener("click", goToCreateTrip);

    // ------------------------------------------------------------------
    // Edit Trip Flow
    // ------------------------------------------------------------------
    function syncEditVacationChips() {
      document.querySelectorAll("[data-edit-vtype]").forEach((chip) => {
        const key = chip.getAttribute("data-edit-vtype");
        chip.classList.toggle("is-active", editVacationTypes.includes(key));
      });
    }

    document.querySelectorAll("[data-edit-vtype]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const key = chip.getAttribute("data-edit-vtype");
        const idx = editVacationTypes.indexOf(key);
        if (idx === -1) {
          editVacationTypes.push(key);
        } else {
          editVacationTypes.splice(idx, 1);
        }
        syncEditVacationChips();
      });
    });

    function clearEditValidation() {
      if (editErrorAlert) {
        editErrorAlert.hidden = true;
        editErrorAlert.textContent = "";
      }
      [
        editNameInput,
        editOriginInput,
        editDestInput,
        editStartInput,
        editEndInput,
        editBudgetInput,
        editTravellersInput,
      ].forEach((el) => {
        if (el) el.classList.remove("is-invalid");
      });
    }

    TripSplit.openEditTrip = function (tripId) {
      const trip = TripSplit.getTripById(tripId);
      if (!trip || !editScreen) return;

      editingTripId = trip.id;
      clearEditValidation();

      editNameInput.value = trip.name || "";
      editOriginInput.value = trip.origin || "";
      editDestInput.value = trip.destination || "";
      editStartInput.value = trip.startDate || "";
      editEndInput.value = trip.endDate || "";
      editCurrencySelect.value = trip.currency || "INR";
      editBudgetInput.value = trip.totalBudget || "";
      editTravellersInput.value = trip.travellersCount || 1;

      editVacationTypes =
        trip.plannerInputs && Array.isArray(trip.plannerInputs.vacationTypes)
          ? trip.plannerInputs.vacationTypes.slice()
          : [];
      syncEditVacationChips();

      if (trip.budgetBreakdown && editBreakdownSection) {
        editBreakdownSection.hidden = false;
        editAllowTransport.value = trip.budgetBreakdown.transport || 0;
        editAllowStay.value = trip.budgetBreakdown.accommodation || 0;
        editAllowFood.value = trip.budgetBreakdown.food || 0;
        editAllowActivities.value = trip.budgetBreakdown.activities || 0;
      } else if (editBreakdownSection) {
        editBreakdownSection.hidden = true;
      }

      if (overviewScreen) overviewScreen.hidden = true;
      editScreen.hidden = false;
      global.scrollTo(0, 0);
    };

    function closeEditToDetails(updatedTrip, noticeText) {
      if (editScreen) editScreen.hidden = true;
      if (TripSplit.openTripOverview && updatedTrip) {
        TripSplit.openTripOverview(updatedTrip, {
          from: "my-trips",
          notice: noticeText || "",
        });
      }
    }

    if (editBackBtn) {
      editBackBtn.addEventListener("click", () => {
        const trip = TripSplit.getTripById(editingTripId);
        closeEditToDetails(trip);
      });
    }

    if (editCancelBtn) {
      editCancelBtn.addEventListener("click", () => {
        const trip = TripSplit.getTripById(editingTripId);
        closeEditToDetails(trip);
      });
    }

    if (editSaveBtn) {
      editSaveBtn.addEventListener("click", () => {
        clearEditValidation();
        const errors = [];

        const name = editNameInput.value.trim();
        const origin = editOriginInput.value.trim();
        const destination = editDestInput.value.trim();
        const startDate = editStartInput.value;
        const endDate = editEndInput.value;
        const currency = editCurrencySelect.value;
        const totalBudget = Number(editBudgetInput.value);
        const travellersCount = Number(editTravellersInput.value);

        if (!name) {
          editNameInput.classList.add("is-invalid");
          errors.push("Enter a trip name.");
        }
        if (!origin) {
          editOriginInput.classList.add("is-invalid");
          errors.push("Enter a starting location.");
        }
        if (!destination) {
          editDestInput.classList.add("is-invalid");
          errors.push("Enter a destination.");
        }
        if (!startDate) {
          editStartInput.classList.add("is-invalid");
          errors.push("Choose a start date.");
        }
        if (!endDate) {
          editEndInput.classList.add("is-invalid");
          errors.push("Choose an end date.");
        }
        if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
          editEndInput.classList.add("is-invalid");
          errors.push("End date cannot be earlier than start date.");
        }
        if (!totalBudget || totalBudget <= 0) {
          editBudgetInput.classList.add("is-invalid");
          errors.push("Enter a valid total budget.");
        }
        if (!travellersCount || travellersCount < 1) {
          editTravellersInput.classList.add("is-invalid");
          errors.push("Travellers must be at least 1.");
        }

        if (errors.length > 0) {
          editErrorAlert.textContent = errors.join(" ");
          editErrorAlert.hidden = false;
          editErrorAlert.scrollIntoView({ behavior: "smooth", block: "nearest" });
          return;
        }

        const existing = TripSplit.getTripById(editingTripId);
        const days = Math.max(
          1,
          Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1
        );

        let updatedBreakdown = existing ? existing.budgetBreakdown : null;
        if (editBreakdownSection && !editBreakdownSection.hidden) {
          updatedBreakdown = {
            transport: Math.max(0, Number(editAllowTransport.value) || 0),
            accommodation: Math.max(0, Number(editAllowStay.value) || 0),
            food: Math.max(0, Number(editAllowFood.value) || 0),
            activities: Math.max(0, Number(editAllowActivities.value) || 0),
          };
        }

        const updatedPlannerInputs = Object.assign(
          {},
          existing && existing.plannerInputs ? existing.plannerInputs : {},
          { vacationTypes: editVacationTypes.slice() }
        );

        const updatedTrip = TripSplit.updateTrip(editingTripId, {
          name,
          origin,
          destination,
          startDate,
          endDate,
          days,
          currency,
          totalBudget: Math.round(totalBudget),
          travellersCount: Math.round(travellersCount),
          budgetBreakdown: updatedBreakdown,
          plannerInputs: updatedPlannerInputs,
        });

        renderMyTripsList();
        closeEditToDetails(updatedTrip, "Trip details updated and saved!");
      });
    }

    // ------------------------------------------------------------------
    // Delete Trip Confirmation
    // ------------------------------------------------------------------
    function closeDeleteDialog() {
      if (deleteBackdrop) deleteBackdrop.hidden = true;
      pendingDeleteId = null;
    }

    TripSplit.confirmDeleteTrip = function (trip) {
      if (!trip || !deleteBackdrop) return;
      pendingDeleteId = trip.id;
      deleteTitleEl.textContent = `Delete "${trip.name}"?`;
      deleteBodyEl.textContent =
        "This will permanently remove this saved trip from My Trips on this device.";
      deleteBackdrop.hidden = false;
      if (deleteCancelBtn) deleteCancelBtn.focus();
    };

    if (deleteCancelBtn) {
      deleteCancelBtn.addEventListener("click", closeDeleteDialog);
    }

    if (deleteBackdrop) {
      deleteBackdrop.addEventListener("click", (event) => {
        if (event.target === deleteBackdrop) closeDeleteDialog();
      });
    }

    if (deleteConfirmBtn) {
      deleteConfirmBtn.addEventListener("click", () => {
        if (pendingDeleteId) {
          TripSplit.deleteTrip(pendingDeleteId);
        }
        closeDeleteDialog();
        if (overviewScreen) overviewScreen.hidden = true;
        TripSplit.openMyTrips();
      });
    }
  };
})(window);