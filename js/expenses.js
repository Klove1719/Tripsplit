/**
 * TripSplit — Stage 5A: Add, View, Edit, Delete & Summarize Trip Expenses
 * Uses deterministic integer-cents math for accurate totals and category summaries.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const EXPENSE_CATEGORIES = ["Stay", "Food", "Transport", "Activities", "Shopping", "Other"];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatExactMoney(amount, currencyCode) {
    const code = TripSplit.CURRENCIES && TripSplit.CURRENCIES[currencyCode] ? currencyCode : "INR";
    const info = TripSplit.CURRENCIES ? TripSplit.CURRENCIES[code] : { symbol: "₹" };
    const safe = Math.max(0, Math.round((Number(amount) || 0) * 100) / 100);
    const locale = code === "INR" ? "en-IN" : "en-US";
    const hasDecimals = Math.round(safe * 100) % 100 !== 0;

    return (
      info.symbol +
      safe.toLocaleString(locale, {
        minimumFractionDigits: hasDecimals ? 2 : 0,
        maximumFractionDigits: 2,
      })
    );
  }

  function getTodayString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  TripSplit.initExpenses = function () {
    const addTopBtn = document.getElementById("overview-add-expense-btn");
    const emptyAddBtn = document.getElementById("overview-empty-add-expense-btn");

    const summaryTotalEl = document.getElementById("expense-summary-total");
    const summaryCountEl = document.getElementById("expense-summary-count");
    const categoryGridEl = document.getElementById("expense-category-breakdown");

    const formCardEl = document.getElementById("expense-form-card");
    const formTitleEl = document.getElementById("expense-form-title");
    const titleInput = document.getElementById("expense-title-input");
    const amountInput = document.getElementById("expense-amount-input");
    const currencyDisplayInput = document.getElementById("expense-currency-display");
    const categorySelect = document.getElementById("expense-category-select");
    const dateInput = document.getElementById("expense-date-input");
    const payerInput = document.getElementById("expense-payer-input");
    const formErrorEl = document.getElementById("expense-form-error");
    const cancelBtn = document.getElementById("expense-cancel-btn");
    const submitBtn = document.getElementById("expense-submit-btn");

    const emptyBoxEl = document.getElementById("expenses-empty-state");
    const listEl = document.getElementById("expenses-list");

    const delBackdrop = document.getElementById("expense-delete-backdrop");
    const delTitleEl = document.getElementById("expense-delete-title");
    const delBodyEl = document.getElementById("expense-delete-body");
    const delCancelBtn = document.getElementById("expense-delete-cancel-btn");
    const delConfirmBtn = document.getElementById("expense-delete-confirm-btn");

    if (!formCardEl || !listEl || !emptyBoxEl || !summaryTotalEl) return;

    const state = {
      tripId: null,
      currency: "INR",
      expenses: [],
      editingExpenseId: null,
      pendingDeleteId: null,
    };

    function clearFormValidation() {
      formErrorEl.textContent = "";
      titleInput.classList.remove("is-invalid");
      amountInput.classList.remove("is-invalid");
    }

    function openExpenseForm(expenseToEdit) {
      clearFormValidation();
      const currencyInfo =
        (TripSplit.CURRENCIES && TripSplit.CURRENCIES[state.currency]) ||
        { code: "INR", symbol: "₹" };
      currencyDisplayInput.value = `${currencyInfo.code} (${currencyInfo.symbol})`;

      if (expenseToEdit) {
        state.editingExpenseId = expenseToEdit.id;
        formTitleEl.textContent = "Edit Expense";
        submitBtn.textContent = "Update Expense";
        titleInput.value = expenseToEdit.title || "";
        amountInput.value = expenseToEdit.amount || "";
        categorySelect.value = EXPENSE_CATEGORIES.includes(expenseToEdit.category)
          ? expenseToEdit.category
          : "Other";
        dateInput.value = expenseToEdit.date || getTodayString();
        payerInput.value = expenseToEdit.paidBy || "Trip Creator";
      } else {
        state.editingExpenseId = null;
        formTitleEl.textContent = "Add New Expense";
        submitBtn.textContent = "Save Expense";
        titleInput.value = "";
        amountInput.value = "";
        categorySelect.value = "Food";
        dateInput.value = getTodayString();
        payerInput.value = "Trip Creator";
      }

      formCardEl.hidden = false;
      formCardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      titleInput.focus();
    }

    function closeExpenseForm() {
      state.editingExpenseId = null;
      formCardEl.hidden = true;
      clearFormValidation();
    }

    function renderSummary() {
      // Deterministic calculation in integer cents/paise
      let totalCents = 0;
      const catCents = {};
      EXPENSE_CATEGORIES.forEach((cat) => {
        catCents[cat] = 0;
      });

      state.expenses.forEach((exp) => {
        const cents = Math.round((Number(exp.amount) || 0) * 100);
        totalCents += cents;
        const cat = EXPENSE_CATEGORIES.includes(exp.category) ? exp.category : "Other";
        catCents[cat] += cents;
      });

      summaryTotalEl.textContent = formatExactMoney(totalCents / 100, state.currency);
      summaryCountEl.textContent = String(state.expenses.length);

      categoryGridEl.innerHTML = EXPENSE_CATEGORIES.map((cat) => {
        const val = catCents[cat] / 100;
        return `
          <div class="expense-cat-pill ${val > 0 ? "has-spend" : ""}">
            <span class="expense-cat-name">${escapeHtml(cat)}</span>
            <span class="expense-cat-amt">${formatExactMoney(val, state.currency)}</span>
          </div>
        `;
      }).join("");
    }

    function renderExpenseList() {
      listEl.innerHTML = "";

      if (state.expenses.length === 0) {
        emptyBoxEl.hidden = false;
        listEl.hidden = true;
        return;
      }

      emptyBoxEl.hidden = true;
      listEl.hidden = false;

      state.expenses.forEach((exp) => {
        const cat = EXPENSE_CATEGORIES.includes(exp.category) ? exp.category : "Other";
        const card = document.createElement("article");
        card.className = "expense-card";
        card.innerHTML = `
          <div class="expense-card-top">
            <div>
              <h3 class="expense-card-title">${escapeHtml(exp.title)}</h3>
              <div class="expense-meta-row">
                <span class="expense-cat-badge expense-cat-badge--${escapeHtml(cat)}">${escapeHtml(cat)}</span>
                <span class="expense-meta-chip">${exp.date ? escapeHtml(exp.date) : "No date"}</span>
                <span class="expense-meta-chip">• Paid by ${escapeHtml(exp.paidBy || "Trip Creator")}</span>
              </div>
            </div>
            <div class="expense-card-amount">${formatExactMoney(exp.amount, state.currency)}</div>
          </div>
          <div class="expense-card-actions">
            <button type="button" class="stop-action-btn" data-edit-exp="${escapeHtml(exp.id)}">Edit</button>
            <button type="button" class="stop-action-btn stop-action-btn--delete" data-del-exp="${escapeHtml(exp.id)}">Delete</button>
          </div>
        `;

        card.querySelector("[data-edit-exp]").addEventListener("click", () => openExpenseForm(exp));
        card.querySelector("[data-del-exp]").addEventListener("click", () => openDeleteConfirm(exp));
        listEl.appendChild(card);
      });
    }

    function persistExpenses(nextExpenses) {
      state.expenses = nextExpenses;
      TripSplit.updateTrip(state.tripId, { expenses: nextExpenses });
      renderSummary();
      renderExpenseList();
    }

    function openDeleteConfirm(exp) {
      if (!exp || !delBackdrop) return;
      state.pendingDeleteId = exp.id;
      delTitleEl.textContent = `Delete "${exp.title}"?`;
      delBodyEl.textContent = `This will remove ${formatExactMoney(exp.amount, state.currency)} from this trip's expenses.`;
      delBackdrop.hidden = false;
      if (delCancelBtn) delCancelBtn.focus();
    }

    function closeDeleteConfirm() {
      state.pendingDeleteId = null;
      if (delBackdrop) delBackdrop.hidden = true;
    }

    if (delCancelBtn) delCancelBtn.addEventListener("click", closeDeleteConfirm);
    if (delBackdrop) {
      delBackdrop.addEventListener("click", (e) => {
        if (e.target === delBackdrop) closeDeleteConfirm();
      });
    }

    if (delConfirmBtn) {
      delConfirmBtn.addEventListener("click", () => {
        if (state.pendingDeleteId) {
          if (state.editingExpenseId === state.pendingDeleteId) {
            closeExpenseForm();
          }
          const filtered = state.expenses.filter((e) => e.id !== state.pendingDeleteId);
          persistExpenses(filtered);
        }
        closeDeleteConfirm();
      });
    }

    if (addTopBtn) addTopBtn.addEventListener("click", () => openExpenseForm(null));
    if (emptyAddBtn) emptyAddBtn.addEventListener("click", () => openExpenseForm(null));
    if (cancelBtn) cancelBtn.addEventListener("click", closeExpenseForm);

    if (submitBtn) {
      submitBtn.addEventListener("click", () => {
        clearFormValidation();
        const title = titleInput.value.trim();
        const rawAmount = Number(amountInput.value);
        const category = categorySelect.value;
        const date = dateInput.value;
        const paidBy = payerInput.value.trim() || "Trip Creator";

        if (!title) {
          titleInput.classList.add("is-invalid");
          formErrorEl.textContent = "Please enter an expense title.";
          titleInput.focus();
          return;
        }
        if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
          amountInput.classList.add("is-invalid");
          formErrorEl.textContent = "Please enter an amount greater than 0.";
          amountInput.focus();
          return;
        }

        const amount = Math.round(rawAmount * 100) / 100;
        const now = new Date().toISOString();

        if (state.editingExpenseId) {
          const updatedList = state.expenses.map((exp) =>
            exp.id === state.editingExpenseId
              ? Object.assign({}, exp, {
                  title,
                  amount,
                  currency: state.currency,
                  category,
                  date,
                  paidBy,
                  updatedAt: now,
                })
              : exp
          );
          persistExpenses(updatedList);
        } else {
          const newExpense = {
            id: "exp_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            title,
            amount,
            currency: state.currency,
            category,
            date,
            paidBy,
            createdAt: now,
            updatedAt: now,
          };
          persistExpenses([newExpense, ...state.expenses]);
        }

        closeExpenseForm();
      });
    }

    TripSplit.renderTripExpenses = function (trip) {
      if (!trip) return;
      const latest = TripSplit.getTripById(trip.id) || trip;
      state.tripId = latest.id;
      state.currency = latest.currency || "INR";
      state.expenses = Array.isArray(latest.expenses) ? latest.expenses.slice() : [];

      closeExpenseForm();
      closeDeleteConfirm();
      renderSummary();
      renderExpenseList();
    };
  };
})(window);