/**
 * TripSplit — Stage 6A & 6B:
 * Individual Expense Balances & Simplified Debt Settlement ("Who Owes Whom")
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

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

  function getTodayDateString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatExactMoney(amount, currencyCode) {
    const code = TripSplit.CURRENCIES && TripSplit.CURRENCIES[currencyCode] ? currencyCode : "INR";
    const info = TripSplit.CURRENCIES ? TripSplit.CURRENCIES[code] : { symbol: "₹" };
    const rawCents = Math.round((Number(amount) || 0) * 100);
    const sign = rawCents < 0 ? "-" : "";
    const absVal = Math.abs(rawCents) / 100;
    const locale = code === "INR" ? "en-IN" : "en-US";
    const hasDecimals = Math.abs(rawCents) % 100 !== 0;
    return sign + info.symbol + absVal.toLocaleString(locale, {
      minimumFractionDigits: hasDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    });
  }

  function formatSignedNetMoney(netCents, currencyCode) {
    if (netCents > 0) return "+" + formatExactMoney(fromCents(netCents), currencyCode);
    if (netCents < 0) return "-" + formatExactMoney(fromCents(Math.abs(netCents)), currencyCode);
    return formatExactMoney(0, currencyCode);
  }

  TripSplit.calculateParticipantBalances = function (trip) {
    const currency = trip && TripSplit.CURRENCIES && TripSplit.CURRENCIES[trip.currency] ? trip.currency : "INR";
    const participants = trip && Array.isArray(trip.participants) ? trip.participants : [];
    const expenses = trip && Array.isArray(trip.expenses) ? trip.expenses : [];
    const recordedSettlements = trip && Array.isArray(trip.settlements) ? trip.settlements : [];

    const entryMap = new Map();
    const orderedIds = [];

    function ensureEntry(pObj) {
      if (!pObj || !pObj.id) return null;
      if (!entryMap.has(pObj.id)) {
        entryMap.set(pObj.id, {
          participant: pObj,
          paidCents: 0,
          shareCents: 0,
          settlementPaidCents: 0,
          settlementReceivedCents: 0,
          expenseNetCents: 0,
          netCents: 0,
          hasHistoricalExpenses: false,
          statusKey: "settled",
          statusLabel: "Settled",
        });
        orderedIds.push(pObj.id);
      }
      return entryMap.get(pObj.id);
    }

    participants.forEach((p) => {
      ensureEntry({
        id: p.id,
        name: p.name || "Member",
        role: p.role === "Admin" ? "Admin" : "Member",
        status: p.status === "Left" ? "Left" : "Active",
        joinedAt: p.joinedAt || null,
        leftAt: p.leftAt || null,
      });
    });

    function resolveParticipant(pid, fallbackName) {
      if (pid && entryMap.has(pid)) return entryMap.get(pid);
      const cleanName = typeof fallbackName === "string" && fallbackName.trim() ? fallbackName.trim() : "Former Member";
      if (!pid && cleanName !== "Former Member") {
        const byName = participants.find((p) => (p.name || "").trim() === cleanName);
        if (byName && entryMap.has(byName.id)) return entryMap.get(byName.id);
      }
      return ensureEntry({
        id: pid || `legacy_${cleanName}`,
        name: cleanName,
        role: "Member",
        status: "Left",
        joinedAt: null,
        leftAt: null,
      });
    }

    const seenExpenseIds = new Set();
    let totalExpensesCents = 0;
    let countedExpenses = 0;
    let unsplitExpenseCount = 0;

    expenses.forEach((exp, idx) => {
      if (!exp || typeof exp !== "object") return;
      const dedupeKey = exp.id ? String(exp.id) : `__idx_${idx}`;
      if (seenExpenseIds.has(dedupeKey)) return;
      seenExpenseIds.add(dedupeKey);

      const amountCents = toCents(exp.amount);
      if (!Number.isFinite(amountCents) || amountCents <= 0) return;

      countedExpenses += 1;
      totalExpensesCents += amountCents;

      const payerEntry = resolveParticipant(exp.paidById, exp.paidBy);
      if (payerEntry) {
        payerEntry.paidCents += amountCents;
        payerEntry.hasHistoricalExpenses = true;
      }

      const sharesObj = exp.shares && typeof exp.shares === "object" ? exp.shares : null;
      const splitIds = Array.isArray(exp.splitParticipantIds) ? exp.splitParticipantIds : [];
      const uniqueShareIds = Array.from(new Set(splitIds.concat(sharesObj ? Object.keys(sharesObj) : [])))
        .filter((pid) => Boolean(pid) && sharesObj && Object.prototype.hasOwnProperty.call(sharesObj, pid));

      if (uniqueShareIds.length === 0) {
        unsplitExpenseCount += 1;
        return;
      }

      uniqueShareIds.forEach((pid) => {
        const shareCents = toCents(sharesObj[pid]);
        if (!Number.isFinite(shareCents) || shareCents < 0) return;
        const shareEntry = resolveParticipant(pid, "Former Member");
        if (shareEntry) {
          shareEntry.shareCents += shareCents;
          shareEntry.hasHistoricalExpenses = true;
        }
      });
    });

    const seenSettlementIds = new Set();
    const completedSettlements = [];

    recordedSettlements.forEach((rec, idx) => {
      if (!rec || typeof rec !== "object") return;
      const sId = rec.id ? String(rec.id) : `__set_${idx}`;
      if (seenSettlementIds.has(sId)) return;
      seenSettlementIds.add(sId);

      const payCents = toCents(rec.amount);
      if (!Number.isFinite(payCents) || payCents <= 0) return;
      if (!rec.fromId || !rec.toId || rec.fromId === rec.toId) return;

      const fromEntry = resolveParticipant(rec.fromId, rec.fromName);
      const toEntry = resolveParticipant(rec.toId, rec.toName);
      if (fromEntry && toEntry) {
        fromEntry.settlementPaidCents += payCents;
        fromEntry.hasHistoricalExpenses = true;
        toEntry.settlementReceivedCents += payCents;
        toEntry.hasHistoricalExpenses = true;

        completedSettlements.push({
          id: sId,
          requestToken: rec.requestToken || "",
          fromId: fromEntry.participant.id,
          fromName: fromEntry.participant.name,
          fromStatus: fromEntry.participant.status,
          toId: toEntry.participant.id,
          toName: toEntry.participant.name,
          toStatus: toEntry.participant.status,
          amountCents: payCents,
          amount: fromCents(payCents),
          currency: rec.currency || currency,
          date: rec.date || (rec.paidAt ? String(rec.paidAt).slice(0, 10) : ""),
          paidAt: rec.paidAt || "",
        });
      }
    });

    const activeBalances = [];
    const formerHistoricalBalances = [];

    orderedIds.forEach((pid) => {
      const entry = entryMap.get(pid);
      if (!entry) return;

      entry.expenseNetCents = entry.paidCents - entry.shareCents;
      entry.netCents = entry.expenseNetCents + entry.settlementPaidCents - entry.settlementReceivedCents;

      if (entry.netCents > 0) {
        entry.statusKey = "receive";
        entry.statusLabel = "Should receive money";
      } else if (entry.netCents < 0) {
        entry.statusKey = "owes";
        entry.statusLabel = "Owes money";
      } else {
        entry.statusKey = "settled";
        entry.statusLabel = "Settled";
      }

      if (entry.participant.status === "Active") activeBalances.push(entry);
      else if (entry.hasHistoricalExpenses) formerHistoricalBalances.push(entry);
    });

    return {
      currency,
      totalExpensesCents,
      expenseCount: countedExpenses,
      unsplitExpenseCount,
      balances: activeBalances.concat(formerHistoricalBalances),
      completedSettlements,
    };
  };

  TripSplit.calculateSettlementPlan = function (trip) {
    const summary = TripSplit.calculateParticipantBalances(trip);
    const debtors = [];
    const creditors = [];

    summary.balances.forEach((entry) => {
      if (entry.netCents < 0) {
        debtors.push({ id: entry.participant.id, name: entry.participant.name, status: entry.participant.status, amountCents: Math.abs(entry.netCents) });
      } else if (entry.netCents > 0) {
        creditors.push({ id: entry.participant.id, name: entry.participant.name, status: entry.participant.status, amountCents: entry.netCents });
      }
    });

    const pending = [];
    const sortDesc = (arr) => arr.sort((a, b) => (b.amountCents !== a.amountCents ? b.amountCents - a.amountCents : String(a.id).localeCompare(String(b.id))));

    while (true) {
      const activeDebtors = debtors.filter((d) => d.amountCents > 0);
      const activeCreditors = creditors.filter((c) => c.amountCents > 0);
      if (activeDebtors.length === 0 || activeCreditors.length === 0) break;

      sortDesc(activeDebtors);
      sortDesc(activeCreditors);

      let matchedDebtor = null;
      let matchedCreditor = null;

      for (let i = 0; i < activeDebtors.length && !matchedDebtor; i += 1) {
        const d = activeDebtors[i];
        const exactC = activeCreditors.find((c) => c.amountCents === d.amountCents && c.id !== d.id);
        if (exactC) {
          matchedDebtor = d;
          matchedCreditor = exactC;
        }
      }

      if (!matchedDebtor) {
        matchedDebtor = activeDebtors[0];
        matchedCreditor = activeCreditors.find((c) => c.id !== matchedDebtor.id);
        if (!matchedCreditor) break;
      }

      const transferCents = Math.min(matchedDebtor.amountCents, matchedCreditor.amountCents);
      if (transferCents <= 0) break;

      pending.push({
        fromId: matchedDebtor.id,
        fromName: matchedDebtor.name,
        fromStatus: matchedDebtor.status,
        toId: matchedCreditor.id,
        toName: matchedCreditor.name,
        toStatus: matchedCreditor.status,
        amountCents: transferCents,
        amount: fromCents(transferCents),
        currency: summary.currency,
      });

      matchedDebtor.amountCents -= transferCents;
      matchedCreditor.amountCents -= transferCents;
    }

    return { summary, pending, completed: summary.completedSettlements };
  };

  TripSplit.initBalances = function () {
    const totalSpendEl = document.getElementById("balances-total-spend");
    const participantCountEl = document.getElementById("balances-participant-count");
    const noteEl = document.getElementById("balances-note");
    const listEl = document.getElementById("balances-list");

    const pendingCountEl = document.getElementById("settlements-pending-count");
    const pendingEmptyEl = document.getElementById("settlements-pending-empty");
    const pendingListEl = document.getElementById("settlements-pending-list");
    const completedGroupEl = document.getElementById("settlements-completed-group");
    const completedCountEl = document.getElementById("settlements-completed-count");
    const completedListEl = document.getElementById("settlements-completed-list");

    const confirmBackdrop = document.getElementById("settlement-confirm-backdrop");
    const confirmBodyEl = document.getElementById("settlement-confirm-body");
    const confirmAmountInput = document.getElementById("settlement-confirm-amount");
    const confirmDateInput = document.getElementById("settlement-confirm-date");
    const confirmErrorEl = document.getElementById("settlement-confirm-error");
    const confirmCancelBtn = document.getElementById("settlement-confirm-cancel-btn");
    const confirmSubmitBtn = document.getElementById("settlement-confirm-submit-btn");

    if (!totalSpendEl || !participantCountEl || !listEl) return;

    const state = { tripId: null, pendingConfirm: null, isSubmitting: false };

    function closePaymentModal() {
      state.pendingConfirm = null;
      state.isSubmitting = false;
      if (confirmErrorEl) confirmErrorEl.textContent = "";
      if (confirmAmountInput) confirmAmountInput.classList.remove("is-invalid");
      if (confirmDateInput) confirmDateInput.classList.remove("is-invalid");
      if (confirmBackdrop) confirmBackdrop.hidden = true;
    }

    function openPaymentModal(item) {
      if (!confirmBackdrop || !item) return;
      state.pendingConfirm = Object.assign({}, item, {
        requestToken: "req_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      });
      state.isSubmitting = false;

      const payerLabel = item.fromStatus === "Left" ? `${item.fromName} (Left)` : item.fromName;
      const receiverLabel = item.toStatus === "Left" ? `${item.toName} (Left)` : item.toName;
      const formatted = formatExactMoney(item.amount, item.currency);

      confirmBodyEl.textContent = `Confirm recording payment from ${payerLabel} to ${receiverLabel} (suggested: ${formatted} ${item.currency}). You can adjust the amount for partial payments.`;
      confirmAmountInput.value = item.amount.toFixed(item.amountCents % 100 === 0 ? 0 : 2);
      confirmDateInput.value = getTodayDateString();
      confirmErrorEl.textContent = "";
      confirmAmountInput.classList.remove("is-invalid");
      confirmDateInput.classList.remove("is-invalid");
      confirmBackdrop.hidden = false;
      confirmSubmitBtn.focus();
    }

    function renderBalancesList(summary) {
      totalSpendEl.textContent = formatExactMoney(fromCents(summary.totalExpensesCents), summary.currency);
      participantCountEl.textContent = String(summary.balances.length);

      if (noteEl) {
        if (summary.unsplitExpenseCount > 0) {
          noteEl.hidden = false;
          noteEl.className = "balances-note balances-note--warn";
          noteEl.textContent = `${summary.unsplitExpenseCount} expense${summary.unsplitExpenseCount === 1 ? " does" : "s do"} not have a participant split assigned yet. Edit ${summary.unsplitExpenseCount === 1 ? "it" : "them"} in Expenses to include shares.`;
        } else if (summary.expenseCount === 0) {
          noteEl.hidden = false;
          noteEl.className = "balances-note";
          noteEl.textContent = "No expenses recorded yet. Add expenses above to track paid amounts, shares, and net balances.";
        } else {
          noteEl.hidden = true;
          noteEl.textContent = "";
        }
      }

      listEl.innerHTML = "";
      summary.balances.forEach((item) => {
        const p = item.participant;
        const isFormer = p.status === "Left";
        const paidFormatted = formatExactMoney(fromCents(item.paidCents), summary.currency);
        const shareFormatted = formatExactMoney(fromCents(item.shareCents), summary.currency);
        const netFormatted = formatSignedNetMoney(item.netCents, summary.currency);

        const hasSettlementActivity = item.settlementPaidCents > 0 || item.settlementReceivedCents > 0;
        const settledParts = [];
        if (item.settlementPaidCents > 0) settledParts.push(`Paid ${formatExactMoney(fromCents(item.settlementPaidCents), summary.currency)}`);
        if (item.settlementReceivedCents > 0) settledParts.push(`Received ${formatExactMoney(fromCents(item.settlementReceivedCents), summary.currency)}`);

        const settledCellHtml = hasSettlementActivity
          ? `<div class="balance-metric-cell balance-metric-cell--full"><span class="balance-metric-label">Recorded Settlements</span><span class="balance-metric-val">${escapeHtml(settledParts.join(" • "))}</span></div>`
          : "";

        const card = document.createElement("article");
        card.className = `balance-card balance-card--${item.statusKey}`;
        card.innerHTML = `
          <div class="balance-card-top">
            <div class="balance-person-wrap">
              <h3 class="balance-person-name">${escapeHtml(p.name)}</h3>
              <div class="balance-badges-row">
                <span class="balance-status-pill balance-status-pill--${item.statusKey}">${escapeHtml(item.statusLabel)}</span>
                ${isFormer ? '<span class="member-status-badge member-status-badge--Left">Left</span>' : ""}
              </div>
            </div>
            <div class="balance-net-box">
              <span class="balance-net-label">${hasSettlementActivity ? "Remaining Net" : "Net Balance"}</span>
              <span class="balance-net-amount balance-net-amount--${item.statusKey}">${escapeHtml(netFormatted)}</span>
            </div>
          </div>
          <div class="balance-metrics-grid">
            <div class="balance-metric-cell"><span class="balance-metric-label">Total Paid</span><span class="balance-metric-val">${escapeHtml(paidFormatted)}</span></div>
            <div class="balance-metric-cell"><span class="balance-metric-label">Total Share</span><span class="balance-metric-val">${escapeHtml(shareFormatted)}</span></div>
            ${settledCellHtml}
          </div>
        `;
        listEl.appendChild(card);
      });
    }

    function renderSettlements(plan) {
      if (!pendingListEl || !pendingEmptyEl || !pendingCountEl) return;
      const pending = plan.pending || [];
      const completed = plan.completed || [];

      pendingCountEl.textContent = String(pending.length);
      pendingListEl.innerHTML = "";

      if (pending.length === 0) {
        pendingEmptyEl.hidden = false;
        pendingListEl.hidden = true;
      } else {
        pendingEmptyEl.hidden = true;
        pendingListEl.hidden = false;

        pending.forEach((tx) => {
          const payerLabel = tx.fromStatus === "Left" ? `${tx.fromName} (Left)` : tx.fromName;
          const receiverLabel = tx.toStatus === "Left" ? `${tx.toName} (Left)` : tx.toName;
          const amountFormatted = formatExactMoney(tx.amount, tx.currency);

          const card = document.createElement("article");
          card.className = "settlement-card settlement-card--pending";
          card.innerHTML = `
            <div class="settlement-card-main">
              <div style="min-width:0;flex:1;">
                <p class="settlement-flow-text">${escapeHtml(payerLabel)} pays ${escapeHtml(amountFormatted)} to ${escapeHtml(receiverLabel)}</p>
                <div class="settlement-parties-row">
                  <span class="settlement-party-chip">Paying: ${escapeHtml(payerLabel)}</span>
                  <span class="settlement-party-chip">Receiving: ${escapeHtml(receiverLabel)}</span>
                  <span class="settlement-currency-badge">${escapeHtml(tx.currency)}</span>
                </div>
              </div>
              <div class="settlement-amount-box">
                <span class="settlement-amount-val">${escapeHtml(amountFormatted)}</span>
              </div>
            </div>
            <div class="settlement-card-footer">
              <span class="settlement-date-meta">Pending payment</span>
              <button type="button" class="settlement-mark-paid-btn">Mark as Paid</button>
            </div>
          `;
          card.querySelector(".settlement-mark-paid-btn").addEventListener("click", () => openPaymentModal(tx));
          pendingListEl.appendChild(card);
        });
      }

      if (completedGroupEl && completedCountEl && completedListEl) {
        completedCountEl.textContent = String(completed.length);
        completedListEl.innerHTML = "";
        if (completed.length === 0) {
          completedGroupEl.hidden = true;
        } else {
          completedGroupEl.hidden = false;
          completed.slice().reverse().forEach((rec) => {
            const payerLabel = rec.fromStatus === "Left" ? `${rec.fromName} (Left)` : rec.fromName;
            const receiverLabel = rec.toStatus === "Left" ? `${rec.toName} (Left)` : rec.toName;
            const amountFormatted = formatExactMoney(rec.amount, rec.currency);

            const card = document.createElement("article");
            card.className = "settlement-card settlement-card--completed";
            card.innerHTML = `
              <div class="settlement-card-main">
                <div style="min-width:0;flex:1;">
                  <p class="settlement-flow-text">${escapeHtml(payerLabel)} paid ${escapeHtml(amountFormatted)} to ${escapeHtml(receiverLabel)}</p>
                  <div class="settlement-parties-row">
                    <span class="settlement-party-chip">Paid by: ${escapeHtml(payerLabel)}</span>
                    <span class="settlement-party-chip">Received by: ${escapeHtml(receiverLabel)}</span>
                    <span class="settlement-currency-badge">${escapeHtml(rec.currency)}</span>
                  </div>
                </div>
                <div class="settlement-amount-box">
                  <span class="settlement-amount-val">${escapeHtml(amountFormatted)}</span>
                  <span class="settlement-date-meta">${escapeHtml(rec.date || "Recorded")}</span>
                </div>
              </div>
            `;
            completedListEl.appendChild(card);
          });
        }
      }
    }

    if (confirmCancelBtn) confirmCancelBtn.addEventListener("click", closePaymentModal);
    if (confirmBackdrop) {
      confirmBackdrop.addEventListener("click", (e) => {
        if (e.target === confirmBackdrop) closePaymentModal();
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && confirmBackdrop && !confirmBackdrop.hidden) closePaymentModal();
    });

    if (confirmSubmitBtn) {
      confirmSubmitBtn.addEventListener("click", () => {
        if (state.isSubmitting || !state.pendingConfirm || !state.tripId || confirmBackdrop.hidden) return;

        confirmErrorEl.textContent = "";
        confirmAmountInput.classList.remove("is-invalid");
        confirmDateInput.classList.remove("is-invalid");

        const pending = state.pendingConfirm;
        const payCents = toCents(confirmAmountInput.value);
        const dateVal = confirmDateInput.value;

        if (!Number.isFinite(payCents) || payCents <= 0) {
          confirmAmountInput.classList.add("is-invalid");
          confirmErrorEl.textContent = "Enter a valid payment amount greater than 0.";
          confirmAmountInput.focus();
          return;
        }
        if (payCents > pending.amountCents) {
          confirmAmountInput.classList.add("is-invalid");
          confirmErrorEl.textContent = `Amount cannot exceed suggested settlement (${formatExactMoney(pending.amount, pending.currency)}).`;
          confirmAmountInput.focus();
          return;
        }
        if (!dateVal) {
          confirmDateInput.classList.add("is-invalid");
          confirmErrorEl.textContent = "Please select the payment date.";
          confirmDateInput.focus();
          return;
        }

        const latestTrip = TripSplit.getTripById ? TripSplit.getTripById(state.tripId) : null;
        if (!latestTrip) {
          closePaymentModal();
          return;
        }

        const existingSettlements = Array.isArray(latestTrip.settlements) ? latestTrip.settlements : [];
        if (existingSettlements.some((s) => s && s.requestToken && s.requestToken === pending.requestToken)) {
          closePaymentModal();
          TripSplit.renderTripBalances(latestTrip);
          return;
        }

        // Re-validate against live pending plan so duplicate/stale payments cannot be recorded
        const livePlan = TripSplit.calculateSettlementPlan(latestTrip);
        const matchingPending = livePlan.pending.find((p) => p.fromId === pending.fromId && p.toId === pending.toId);
        if (!matchingPending || payCents > matchingPending.amountCents) {
          confirmErrorEl.textContent = "Balances changed or this settlement was already paid. Please review updated settlements.";
          TripSplit.renderTripBalances(latestTrip);
          return;
        }

        state.isSubmitting = true;
        const newRecord = {
          id: "set_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          requestToken: pending.requestToken,
          fromId: pending.fromId,
          fromName: pending.fromName,
          toId: pending.toId,
          toName: pending.toName,
          amount: fromCents(payCents),
          currency: latestTrip.currency || pending.currency,
          date: dateVal,
          paidAt: new Date().toISOString(),
        };

        const updatedTrip = TripSplit.updateTrip(state.tripId, {
          settlements: existingSettlements.concat([newRecord]),
        });

        closePaymentModal();
        TripSplit.renderTripBalances(updatedTrip || latestTrip);
      });
    }

    TripSplit.renderTripBalances = function (trip) {
      if (!trip) return;
      const latest = TripSplit.getTripById ? TripSplit.getTripById(trip.id) || trip : trip;
      state.tripId = latest.id;
      if (confirmBackdrop && !confirmBackdrop.hidden) closePaymentModal();

      const plan = TripSplit.calculateSettlementPlan(latest);
      renderBalancesList(plan.summary);
      renderSettlements(plan);
      if (TripSplit.renderTripFinancialSummary) {
        TripSplit.renderTripFinancialSummary(latest);
      }
    };
  };
})(window);