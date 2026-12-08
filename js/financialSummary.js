/**
 * TripSplit — Stage 7A: Trip-End Financial Summary & Trip Completion
 * Dynamically computes expenditure, category breakdown, participant summaries,
 * recorded/outstanding settlements, and handles Mark Completed / Reopen Trip.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const SUMMARY_CATEGORIES = [
    "Accommodation",
    "Food",
    "Transport",
    "Activities",
    "Shopping",
    "Other",
  ];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toCents(val) {
    const num = Number(val);
    return Number.isFinite(num) ? Math.round(num * 100) : NaN;
  }

  function fromCents(cents) {
    return Math.round(Number(cents) || 0) / 100;
  }

  function formatExactMoney(amount, currencyCode) {
    const code =
      TripSplit.CURRENCIES && TripSplit.CURRENCIES[currencyCode] ? currencyCode : "INR";
    const info = TripSplit.CURRENCIES ? TripSplit.CURRENCIES[code] : { symbol: "₹" };
    const rawCents = Math.round((Number(amount) || 0) * 100);
    const sign = rawCents < 0 ? "-" : "";
    const absVal = Math.abs(rawCents) / 100;
    const locale = code === "INR" ? "en-IN" : "en-US";
    const hasDecimals = Math.abs(rawCents) % 100 !== 0;
    return (
      sign +
      info.symbol +
      absVal.toLocaleString(locale, {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
      })
    );
  }

  function formatSignedMoney(cents, currencyCode) {
    if (cents > 0) return "+" + formatExactMoney(fromCents(cents), currencyCode);
    if (cents < 0) return "-" + formatExactMoney(fromCents(Math.abs(cents)), currencyCode);
    return formatExactMoney(0, currencyCode);
  }

  function mapExpenseCategory(rawCat) {
    const clean = String(rawCat || "").trim();
    if (clean === "Stay" || clean === "Accommodation") return "Accommodation";
    if (SUMMARY_CATEGORIES.includes(clean)) return clean;
    return "Other";
  }

  TripSplit.calculateTripFinancialSummary = function (trip) {
    const plan = TripSplit.calculateSettlementPlan
      ? TripSplit.calculateSettlementPlan(trip)
      : { summary: { currency: "INR", totalExpensesCents: 0, expenseCount: 0, balances: [], completedSettlements: [] }, pending: [], completed: [] };

    const summary = plan.summary;
    const currency = summary.currency;
    const counts = TripSplit.getParticipantCounts
      ? TripSplit.getParticipantCounts(trip)
      : { active: 1, left: 0 };
    const activeCount = Math.max(0, counts.active);
    const avgPerActiveCents =
      activeCount > 0 ? Math.round(summary.totalExpensesCents / activeCount) : 0;

    const totalRecordedPaymentsCents = (plan.completed || []).reduce(
      (sum, rec) => sum + (rec.amountCents || 0),
      0
    );
    const outstandingSettlementCents = (plan.pending || []).reduce(
      (sum, tx) => sum + (tx.amountCents || 0),
      0
    );

    const catCents = {};
    SUMMARY_CATEGORIES.forEach((cat) => {
      catCents[cat] = 0;
    });

    const expenses = trip && Array.isArray(trip.expenses) ? trip.expenses : [];
    const seenIds = new Set();

    expenses.forEach((exp, idx) => {
      if (!exp || typeof exp !== "object") return;
      const key = exp.id ? String(exp.id) : `__idx_${idx}`;
      if (seenIds.has(key)) return;
      seenIds.add(key);

      const amtCents = toCents(exp.amount);
      if (!Number.isFinite(amtCents) || amtCents <= 0) return;

      const mapped = mapExpenseCategory(exp.category);
      catCents[mapped] += amtCents;
    });

    const categories = SUMMARY_CATEGORIES.map((name) => {
      const cents = catCents[name];
      const pct =
        summary.totalExpensesCents > 0
          ? Math.round((cents / summary.totalExpensesCents) * 100)
          : 0;
      return { name, cents, pct };
    });

    return {
      currency,
      totalExpensesCents: summary.totalExpensesCents,
      expenseCount: summary.expenseCount,
      totalParticipants: summary.balances.length,
      activeParticipants: activeCount,
      avgPerActiveCents,
      totalRecordedPaymentsCents,
      outstandingSettlementCents,
      categories,
      individuals: summary.balances,
      pendingSettlements: plan.pending || [],
      completedSettlements: plan.completed || [],
    };
  };

  TripSplit.initFinancialSummary = function () {
    const statePillEl = document.getElementById("fin-trip-state-pill");
    const completedBannerEl = document.getElementById("fin-completed-banner");
    const totalExpEl = document.getElementById("fin-total-expenditure");
    const expenseCountEl = document.getElementById("fin-expense-count");
    const participantCountEl = document.getElementById("fin-participant-count");
    const avgActiveEl = document.getElementById("fin-avg-active");
    const totalSettledEl = document.getElementById("fin-total-settled");
    const outstandingEl = document.getElementById("fin-outstanding-total");
    const categoryListEl = document.getElementById("fin-category-list");
    const individualListEl = document.getElementById("fin-individual-list");

    const completeBtn = document.getElementById("fin-complete-trip-btn");
    const reopenBtn = document.getElementById("fin-reopen-trip-btn");

    const modalBackdrop = document.getElementById("trip-complete-backdrop");
    const modalSummaryBox = document.getElementById("trip-complete-summary-box");
    const modalOutstandingList = document.getElementById("trip-complete-outstanding-list");
    const modalCancelBtn = document.getElementById("trip-complete-cancel-btn");
    const modalConfirmBtn = document.getElementById("trip-complete-confirm-btn");

    if (!totalExpEl || !categoryListEl || !individualListEl) return;

    let activeTripId = null;

    function formatDateNice(isoStr) {
      if (!isoStr) return "";
      const dt = new Date(isoStr);
      if (Number.isNaN(dt.getTime())) return String(isoStr);
      return dt.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
    }

    function openCompleteModal() {
      if (!activeTripId || !modalBackdrop) return;
      const latest = TripSplit.getTripById ? TripSplit.getTripById(activeTripId) : null;
      if (!latest) return;

      const fin = TripSplit.calculateTripFinancialSummary(latest);
      if (modalSummaryBox) {
        modalSummaryBox.innerHTML = `
          <div class="fin-modal-stat"><span>Total Expenditure</span><strong>${escapeHtml(formatExactMoney(fromCents(fin.totalExpensesCents), fin.currency))}</strong></div>
          <div class="fin-modal-stat"><span>Total Expenses</span><strong>${fin.expenseCount}</strong></div>
          <div class="fin-modal-stat"><span>Recorded Payments</span><strong>${escapeHtml(formatExactMoney(fromCents(fin.totalRecordedPaymentsCents), fin.currency))}</strong></div>
          <div class="fin-modal-stat"><span>Outstanding</span><strong>${escapeHtml(formatExactMoney(fromCents(fin.outstandingSettlementCents), fin.currency))}</strong></div>
        `;
      }

      if (modalOutstandingList) {
        if (fin.pendingSettlements.length === 0) {
          modalOutstandingList.innerHTML =
            '<span style="color:#176d45;">All participant balances are settled! No pending payments.</span>';
        } else {
          modalOutstandingList.innerHTML = fin.pendingSettlements
            .map((tx) => {
              const fromLbl = tx.fromStatus === "Left" ? `${tx.fromName} (Left)` : tx.fromName;
              const toLbl = tx.toStatus === "Left" ? `${tx.toName} (Left)` : tx.toName;
              return `<div>• ${escapeHtml(fromLbl)} pays ${escapeHtml(formatExactMoney(tx.amount, tx.currency))} to ${escapeHtml(toLbl)}</div>`;
            })
            .join("");
        }
      }

      modalBackdrop.hidden = false;
      if (modalConfirmBtn) modalConfirmBtn.focus();
    }

    function closeCompleteModal() {
      if (modalBackdrop) modalBackdrop.hidden = true;
    }

    function applyTripCompletionState(isCompleted) {
      if (!activeTripId || !TripSplit.updateTrip) return;
      const now = new Date().toISOString();
      const updated = TripSplit.updateTrip(activeTripId, {
        isCompleted,
        completionState: isCompleted ? "completed" : "reopened",
        completedAt: isCompleted ? now : null,
        reopenedAt: isCompleted ? null : now,
      });
      if (!updated) return;

      if (TripSplit.refreshOverviewSummary) TripSplit.refreshOverviewSummary(updated);
      if (TripSplit.refreshMyTrips) TripSplit.refreshMyTrips();
      TripSplit.renderTripFinancialSummary(updated);

      const banner = document.getElementById("overview-saved-banner");
      if (banner) {
        banner.textContent = isCompleted
          ? `"${updated.name}" marked as Completed. All records remain accessible.`
          : `"${updated.name}" has been reopened.`;
        banner.hidden = false;
      }
    }

    if (completeBtn) completeBtn.addEventListener("click", openCompleteModal);
    if (reopenBtn) reopenBtn.addEventListener("click", () => applyTripCompletionState(false));
    if (modalCancelBtn) modalCancelBtn.addEventListener("click", closeCompleteModal);
    if (modalBackdrop) {
      modalBackdrop.addEventListener("click", (e) => {
        if (e.target === modalBackdrop) closeCompleteModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalBackdrop && !modalBackdrop.hidden) closeCompleteModal();
    });
    if (modalConfirmBtn) {
      modalConfirmBtn.addEventListener("click", () => {
        closeCompleteModal();
        applyTripCompletionState(true);
      });
    }

    TripSplit.renderTripFinancialSummary = function (trip) {
      if (!trip) return;
      const latest = TripSplit.getTripById ? TripSplit.getTripById(trip.id) || trip : trip;
      activeTripId = latest.id;

      const fin = TripSplit.calculateTripFinancialSummary(latest);
      const isCompleted = Boolean(latest.isCompleted);

      if (statePillEl) {
        statePillEl.textContent = isCompleted ? "Completed" : "Active / Open";
        statePillEl.className = `fin-state-pill fin-state-pill--${isCompleted ? "completed" : "active"}`;
      }

      if (completedBannerEl) {
        if (isCompleted) {
          const dateText = latest.completedAt ? ` on ${formatDateNice(latest.completedAt)}` : "";
          completedBannerEl.textContent = `Trip marked as completed${dateText}. You can still review records or reopen this trip anytime.`;
          completedBannerEl.hidden = false;
        } else {
          completedBannerEl.hidden = true;
        }
      }

      if (completeBtn) completeBtn.hidden = isCompleted;
      if (reopenBtn) reopenBtn.hidden = !isCompleted;

      totalExpEl.textContent = formatExactMoney(fromCents(fin.totalExpensesCents), fin.currency);
      expenseCountEl.textContent = String(fin.expenseCount);
      participantCountEl.textContent = `${fin.totalParticipants} (${fin.activeParticipants} active)`;
      avgActiveEl.textContent = formatExactMoney(fromCents(fin.avgPerActiveCents), fin.currency);
      totalSettledEl.textContent = formatExactMoney(fromCents(fin.totalRecordedPaymentsCents), fin.currency);
      outstandingEl.textContent = formatExactMoney(fromCents(fin.outstandingSettlementCents), fin.currency);

      categoryListEl.innerHTML = fin.categories
        .map((cat) => {
          const amtText = formatExactMoney(fromCents(cat.cents), fin.currency);
          return `
            <div class="fin-cat-card ${cat.cents > 0 ? "has-spend" : ""}">
              <div class="fin-cat-top">
                <span class="fin-cat-name">${escapeHtml(cat.name)}</span>
                <span class="fin-cat-pct">${cat.pct}%</span>
              </div>
              <span class="fin-cat-amt">${escapeHtml(amtText)}</span>
              <div class="fin-cat-bar-track"><div class="fin-cat-bar-fill" style="width:${cat.pct}%;"></div></div>
            </div>
          `;
        })
        .join("");

      individualListEl.innerHTML = "";
      fin.individuals.forEach((entry) => {
        const p = entry.participant;
        const isFormer = p.status === "Left";

        const settledParts = [];
        if (entry.settlementPaidCents > 0) {
          settledParts.push(`${formatExactMoney(fromCents(entry.settlementPaidCents), fin.currency)} paid`);
        }
        if (entry.settlementReceivedCents > 0) {
          settledParts.push(`${formatExactMoney(fromCents(entry.settlementReceivedCents), fin.currency)} received`);
        }
        const settledText = settledParts.length > 0 ? settledParts.join(" / ") : formatExactMoney(0, fin.currency);

        const remText =
          entry.netCents > 0
            ? `${formatExactMoney(fromCents(entry.netCents), fin.currency)} to receive`
            : entry.netCents < 0
            ? `${formatExactMoney(fromCents(Math.abs(entry.netCents)), fin.currency)} to pay`
            : `${formatExactMoney(0, fin.currency)} settled`;

        const card = document.createElement("article");
        card.className = "fin-person-card";
        card.innerHTML = `
          <div class="fin-person-head">
            <h4 class="fin-person-name">${escapeHtml(p.name)}</h4>
            ${isFormer ? '<span class="member-status-badge member-status-badge--Left">Left</span>' : ""}
          </div>
          <div class="fin-person-metrics">
            <div class="fin-person-cell">
              <span class="fin-person-label">Personally Paid</span>
              <span class="fin-person-val">${escapeHtml(formatExactMoney(fromCents(entry.paidCents), fin.currency))}</span>
            </div>
            <div class="fin-person-cell">
              <span class="fin-person-label">Expense Share</span>
              <span class="fin-person-val">${escapeHtml(formatExactMoney(fromCents(entry.shareCents), fin.currency))}</span>
            </div>
            <div class="fin-person-cell">
              <span class="fin-person-label">Net Balance</span>
              <span class="fin-person-val">${escapeHtml(formatSignedMoney(entry.expenseNetCents, fin.currency))}</span>
            </div>
            <div class="fin-person-cell">
              <span class="fin-person-label">Already Settled</span>
              <span class="fin-person-val">${escapeHtml(settledText)}</span>
            </div>
            <div class="fin-person-cell fin-person-cell--wide fin-person-cell--${entry.statusKey}">
              <span class="fin-person-label">Remaining to Settle</span>
              <span class="fin-person-val">${escapeHtml(remText)}</span>
            </div>
          </div>
        `;
        individualListEl.appendChild(card);
      });
    };
  };
})(window);