/**
 * TripSplit — Stage 2, 3, 4A & 5A Trip Overview / Saved Trip Details Page
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  TripSplit.initTripOverview = function () {
    const overviewScreenEl = document.getElementById("trip-overview-screen");
    const homepageEl = document.getElementById("homepage-screen");
    const backBtn = document.getElementById("overview-back-home-btn");
    const backLabelEl = document.getElementById("overview-back-label");
    const returnHomeBtn = document.getElementById("overview-return-home-btn");
    const myTripsShortcutBtn = document.getElementById("overview-my-trips-btn");
    const createAnotherBtn = document.getElementById("overview-create-another-btn");
    const exploreBtn = document.getElementById("overview-explore-btn");
    const editBtn = document.getElementById("overview-edit-btn");
    const deleteBtn = document.getElementById("overview-delete-btn");

    const planRouteBtn = document.getElementById("overview-plan-route-btn");
    const routeSummaryEl = document.getElementById("overview-route-summary");

    const statusBadgeEl = document.getElementById("overview-status-badge");
    const noticeBannerEl = document.getElementById("overview-saved-banner");
    const titleEl = document.getElementById("overview-trip-title");
    const routeEl = document.getElementById("overview-trip-route");
    const detailsListEl = document.getElementById("overview-details-list");
    const breakdownCardEl = document.getElementById("overview-breakdown-card");
    const breakdownListEl = document.getElementById("overview-breakdown-list");

    if (!overviewScreenEl || !homepageEl) return;

    let activeTrip = null;
    let openedFrom = "home";

    function goHome() {
      overviewScreenEl.hidden = true;
      homepageEl.hidden = false;
      global.scrollTo(0, 0);
    }

    function handleBack() {
      if (openedFrom === "my-trips" && TripSplit.openMyTrips) {
        overviewScreenEl.hidden = true;
        TripSplit.openMyTrips();
      } else {
        goHome();
      }
    }

    if (backBtn) backBtn.addEventListener("click", handleBack);
    if (returnHomeBtn) returnHomeBtn.addEventListener("click", goHome);

    if (myTripsShortcutBtn) {
      myTripsShortcutBtn.addEventListener("click", () => {
        overviewScreenEl.hidden = true;
        if (TripSplit.openMyTrips) TripSplit.openMyTrips();
      });
    }

    if (createAnotherBtn) {
      createAnotherBtn.addEventListener("click", () => {
        overviewScreenEl.hidden = true;
        if (TripSplit.openCreateTrip) {
          TripSplit.openCreateTrip();
        } else {
          const createBtn = document.querySelector('[data-option="create-trip"]');
          if (createBtn) createBtn.click();
        }
      });
    }

    if (exploreBtn) {
      exploreBtn.addEventListener("click", () => {
        if (activeTrip && TripSplit.openExplorePage) {
          TripSplit.openExplorePage(activeTrip);
        }
      });
    }

    if (planRouteBtn) {
      planRouteBtn.addEventListener("click", () => {
        if (activeTrip && TripSplit.openRoutePlanner) {
          TripSplit.openRoutePlanner(activeTrip);
        }
      });
    }

    if (editBtn) {
      editBtn.addEventListener("click", () => {
        if (activeTrip && TripSplit.openEditTrip) {
          TripSplit.openEditTrip(activeTrip.id);
        }
      });
    }

    if (deleteBtn) {
      deleteBtn.addEventListener("click", () => {
        if (activeTrip && TripSplit.confirmDeleteTrip) {
          TripSplit.confirmDeleteTrip(activeTrip);
        }
      });
    }

    TripSplit.openTripOverview = function (trip, options) {
      if (!trip) return;
      const latest = TripSplit.getTripById(trip.id) || trip;
      activeTrip = latest;

      const opts = options || {};
      if (opts.from) {
        openedFrom = opts.from;
      }

      if (backLabelEl) {
        backLabelEl.textContent = openedFrom === "my-trips" ? "My Trips" : "Home";
      }

      if (noticeBannerEl) {
        if (opts.notice) {
          noticeBannerEl.textContent = opts.notice;
          noticeBannerEl.hidden = false;
        } else {
          noticeBannerEl.hidden = true;
        }
      }

      const status = TripSplit.getTripStatus ? TripSplit.getTripStatus(latest) : { label: "Saved Trip" };
      if (statusBadgeEl) {
        statusBadgeEl.textContent = `${status.label} • Saved Trip`;
      }

      titleEl.textContent = latest.name;
      routeEl.textContent = `${latest.origin} → ${latest.destination} • ${latest.startDate} to ${latest.endDate}`;

      if (routeSummaryEl && TripSplit.formatRouteSummary) {
        routeSummaryEl.textContent = TripSplit.formatRouteSummary(latest);
      }

      const perPerson = latest.totalBudget / Math.max(1, latest.travellersCount);
      const tierLabelMap = {
        lower: "Lower budget",
        recommended: "Recommended budget",
        higher: "Higher comfort budget",
      };
      const methodLabel =
        latest.budgetMethod === "smart"
          ? `Smart Budget (${tierLabelMap[latest.budgetTier] || "Customised"})`
          : "Manual Budget";

      const rows = [
        ["Starting Location", latest.origin],
        ["Destination", latest.destination],
        ["Travel Dates", `${latest.startDate} to ${latest.endDate}`],
        ["Trip Duration", `${latest.days} day${latest.days > 1 ? "s" : ""}`],
        ["Travellers", `${latest.travellersCount} person${latest.travellersCount > 1 ? "s" : ""}`],
        ["Base Currency", latest.currency],
        ["Budget Method", methodLabel],
        ["Total Planned Budget", TripSplit.formatMoney(latest.totalBudget, latest.currency)],
        ["Per-Person Budget", TripSplit.formatMoney(perPerson, latest.currency)],
      ];

      if (
        latest.plannerInputs &&
        Array.isArray(latest.plannerInputs.vacationTypes) &&
        latest.plannerInputs.vacationTypes.length > 0 &&
        TripSplit.formatVacationTypes
      ) {
        rows.push(["Vacation Type", TripSplit.formatVacationTypes(latest.plannerInputs.vacationTypes)]);
      }

      detailsListEl.innerHTML = rows
        .map(
          ([k, v]) => `
            <div class="summary-row">
              <span class="summary-key">${k}</span>
              <span class="summary-val">${v}</span>
            </div>
          `
        )
        .join("");

      if (latest.budgetBreakdown) {
        const b = latest.budgetBreakdown;
        const bRows = [
          ["Transport allowance", TripSplit.formatMoney(b.transport, latest.currency)],
          ["Accommodation allowance", TripSplit.formatMoney(b.accommodation, latest.currency)],
          ["Food allowance", TripSplit.formatMoney(b.food, latest.currency)],
          ["Activities & misc allowance", TripSplit.formatMoney(b.activities, latest.currency)],
        ];
        breakdownListEl.innerHTML = bRows
          .map(
            ([k, v]) => `
              <div class="summary-row">
                <span class="summary-key">${k}</span>
                <span class="summary-val">${v}</span>
              </div>
            `
          )
          .join("");
        breakdownCardEl.hidden = false;
      } else {
        breakdownCardEl.hidden = true;
      }

      // Stage 5A: Render expenses for this trip
      if (TripSplit.renderTripExpenses) {
        TripSplit.renderTripExpenses(latest);
      }

      overviewScreenEl.hidden = false;
      global.scrollTo(0, 0);
    };
  };
})(window);