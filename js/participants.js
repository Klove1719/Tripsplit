/**
 * TripSplit — Stage 5B: Trip Participant Management
 * Manages active and left members, roles (Admin/Member), join/exit timestamps,
 * and ensures at least one active Admin always remains on the trip.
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

  function formatTimestamp(isoStr) {
    if (!isoStr) return "—";
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return String(isoStr);
    return date.toLocaleString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  TripSplit.initParticipants = function () {
    const addBtn = document.getElementById("overview-add-member-btn");
    const activeCountEl = document.getElementById("member-summary-active");
    const leftCountEl = document.getElementById("member-summary-left");
    const alertEl = document.getElementById("member-action-alert");

    const formCardEl = document.getElementById("member-form-card");
    const nameInput = document.getElementById("member-name-input");
    const roleSelect = document.getElementById("member-role-select");
    const formErrorEl = document.getElementById("member-form-error");
    const cancelBtn = document.getElementById("member-cancel-btn");
    const submitBtn = document.getElementById("member-submit-btn");

    const activeListEl = document.getElementById("members-active-list");
    const toggleLeftBtn = document.getElementById("members-toggle-left-btn");
    const toggleLeftLabelEl = document.getElementById("members-toggle-left-label");
    const toggleLeftArrowEl = document.getElementById("members-toggle-left-arrow");
    const leftPanelEl = document.getElementById("members-left-panel");
    const leftEmptyEl = document.getElementById("members-left-empty");
    const leftListEl = document.getElementById("members-left-list");

    const leaveBackdrop = document.getElementById("member-leave-backdrop");
    const leaveTitleEl = document.getElementById("member-leave-title");
    const leaveBodyEl = document.getElementById("member-leave-body");
    const leaveCancelBtn = document.getElementById("member-leave-cancel-btn");
    const leaveConfirmBtn = document.getElementById("member-leave-confirm-btn");

    if (!activeListEl || !formCardEl || !activeCountEl || !leftCountEl) return;

    const state = {
      tripId: null,
      participants: [],
      editingMemberId: null,
      pendingLeaveId: null,
      showLeftMembers: false,
    };

    function clearActionAlert() {
      if (!alertEl) return;
      alertEl.hidden = true;
      alertEl.textContent = "";
    }

    function showActionAlert(message) {
      if (!alertEl) return;
      alertEl.textContent = message;
      alertEl.hidden = false;
      alertEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function clearAddFormValidation() {
      if (formErrorEl) formErrorEl.textContent = "";
      if (nameInput) nameInput.classList.remove("is-invalid");
    }

    function openAddForm() {
      clearActionAlert();
      clearAddFormValidation();
      nameInput.value = "";
      roleSelect.value = "Member";
      formCardEl.hidden = false;
      formCardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      nameInput.focus();
    }

    function closeAddForm() {
      formCardEl.hidden = true;
      nameInput.value = "";
      clearAddFormValidation();
    }

    function getActiveList() {
      return state.participants.filter((p) => p.status === "Active");
    }

    function getLeftList() {
      return state.participants.filter((p) => p.status === "Left");
    }

    function persistParticipants(nextParticipants) {
      const updatedTrip = TripSplit.updateTrip(state.tripId, {
        participants: nextParticipants,
      });
      if (!updatedTrip) return;

      state.participants = Array.isArray(updatedTrip.participants)
        ? updatedTrip.participants.slice()
        : [];

      renderAll();

      if (TripSplit.refreshOverviewSummary) {
        TripSplit.refreshOverviewSummary(updatedTrip);
      }
      if (TripSplit.renderTripExpenses) {
        TripSplit.renderTripExpenses(updatedTrip, { preserveOpenForm: true });
      }
      if (TripSplit.renderTripBalances) {
        TripSplit.renderTripBalances(updatedTrip);
      }
      if (TripSplit.refreshMyTrips) {
        TripSplit.refreshMyTrips();
      }
    }

    function renderSummary() {
      activeCountEl.textContent = String(getActiveList().length);
      leftCountEl.textContent = String(getLeftList().length);
    }

    function renderActiveMembers() {
      const activeMembers = getActiveList();
      const activeAdmins = activeMembers.filter((m) => m.role === "Admin");
      activeListEl.innerHTML = "";

      activeMembers.forEach((member) => {
        const isLastActiveAdmin = member.role === "Admin" && activeAdmins.length <= 1;
        const isEditing = state.editingMemberId === member.id;

        const card = document.createElement("article");
        card.className = "member-card";
        card.innerHTML = `
          <div class="member-card-top">
            <div style="min-width:0;flex:1;">
              <h3 class="member-card-name">${escapeHtml(member.name)}</h3>
              <div class="member-badges-row">
                <span class="member-role-badge member-role-badge--${escapeHtml(member.role)}">${escapeHtml(member.role)}</span>
                <span class="member-status-badge member-status-badge--Active">Active</span>
                ${isLastActiveAdmin ? '<span class="expense-meta-chip">• Primary Admin</span>' : ""}
              </div>
              <p class="member-time-meta">Joined: ${escapeHtml(formatTimestamp(member.joinedAt))}</p>
            </div>
          </div>

          <div class="member-inline-edit" ${isEditing ? "" : "hidden"}>
            <div class="field-group">
              <label class="field-label">Member name *</label>
              <input type="text" class="field-input" data-edit-member-input value="${escapeHtml(member.name)}" />
              <span class="field-error" data-edit-member-error></span>
            </div>
            <div class="btn-row" style="margin-top:10px;">
              <button type="button" class="btn-secondary" data-edit-member-cancel>Cancel</button>
              <button type="button" class="btn-primary" data-edit-member-save>Save Name</button>
            </div>
          </div>

          <div class="member-card-controls">
            <label class="member-role-control">
              <span>Role:</span>
              <select class="member-role-select" data-role-select aria-label="Role for ${escapeHtml(member.name)}">
                <option value="Admin"${member.role === "Admin" ? " selected" : ""}>Admin</option>
                <option value="Member"${member.role === "Member" ? " selected" : ""}>Member</option>
              </select>
            </label>
            <div class="member-card-actions">
              <button type="button" class="stop-action-btn" data-edit-member-btn>${isEditing ? "Editing..." : "Edit Name"}</button>
              <button type="button" class="stop-action-btn stop-action-btn--delete" data-leave-member-btn>Mark as Left</button>
            </div>
          </div>
        `;

        const roleDropdown = card.querySelector("[data-role-select]");
        roleDropdown.addEventListener("change", () => {
          clearActionAlert();
          const nextRole = roleDropdown.value === "Admin" ? "Admin" : "Member";

          if (member.role === "Admin" && nextRole !== "Admin" && activeAdmins.length <= 1) {
            roleDropdown.value = "Admin";
            showActionAlert(
              "The last active Admin cannot lose their Admin role. Promote another active member to Admin first."
            );
            return;
          }

          const updated = state.participants.map((p) =>
            p.id === member.id ? Object.assign({}, p, { role: nextRole }) : p
          );
          persistParticipants(updated);
        });

        card.querySelector("[data-edit-member-btn]").addEventListener("click", () => {
          clearActionAlert();
          state.editingMemberId = isEditing ? null : member.id;
          renderActiveMembers();
          if (!isEditing) {
            const input = activeListEl.querySelector("[data-edit-member-input]");
            if (input) input.focus();
          }
        });

        card.querySelector("[data-edit-member-cancel]").addEventListener("click", () => {
          state.editingMemberId = null;
          renderActiveMembers();
        });

        card.querySelector("[data-edit-member-save]").addEventListener("click", () => {
          const editInput = card.querySelector("[data-edit-member-input]");
          const editError = card.querySelector("[data-edit-member-error]");
          const nextName = editInput.value.trim();

          if (!nextName) {
            editInput.classList.add("is-invalid");
            editError.textContent = "Please enter a member name.";
            editInput.focus();
            return;
          }

          state.editingMemberId = null;
          const updated = state.participants.map((p) =>
            p.id === member.id ? Object.assign({}, p, { name: nextName }) : p
          );
          persistParticipants(updated);
        });

        card.querySelector("[data-leave-member-btn]").addEventListener("click", () => {
          clearActionAlert();
          if (member.role === "Admin" && activeAdmins.length <= 1) {
            showActionAlert(
              "The last active Admin cannot be marked as Left. Promote another active member to Admin first."
            );
            return;
          }
          openLeaveConfirm(member);
        });

        activeListEl.appendChild(card);
      });
    }

    function renderLeftMembers() {
      const leftMembers = getLeftList();
      if (toggleLeftLabelEl) {
        toggleLeftLabelEl.textContent = `Members who have left (${leftMembers.length})`;
      }
      if (toggleLeftArrowEl) {
        toggleLeftArrowEl.textContent = state.showLeftMembers ? "Hide ▲" : "View ▼";
      }
      if (toggleLeftBtn) {
        toggleLeftBtn.setAttribute("aria-expanded", state.showLeftMembers ? "true" : "false");
      }
      if (!leftPanelEl || !leftEmptyEl || !leftListEl) return;

      leftPanelEl.hidden = !state.showLeftMembers;
      leftListEl.innerHTML = "";

      if (leftMembers.length === 0) {
        leftEmptyEl.hidden = false;
        leftListEl.hidden = true;
        return;
      }

      leftEmptyEl.hidden = true;
      leftListEl.hidden = false;

      leftMembers.forEach((member) => {
        const card = document.createElement("article");
        card.className = "member-card member-card--left";
        card.innerHTML = `
          <div class="member-card-top">
            <div style="min-width:0;flex:1;">
              <h3 class="member-card-name">${escapeHtml(member.name)}</h3>
              <div class="member-badges-row">
                <span class="member-role-badge member-role-badge--${escapeHtml(member.role)}">${escapeHtml(member.role)}</span>
                <span class="member-status-badge member-status-badge--Left">Left</span>
              </div>
              <p class="member-time-meta">
                Joined: ${escapeHtml(formatTimestamp(member.joinedAt))}<br />
                Left: ${escapeHtml(formatTimestamp(member.leftAt))}
              </p>
            </div>
          </div>
        `;
        leftListEl.appendChild(card);
      });
    }

    function renderAll() {
      renderSummary();
      renderActiveMembers();
      renderLeftMembers();
    }

    function openLeaveConfirm(member) {
      if (!member || !leaveBackdrop) return;
      state.pendingLeaveId = member.id;
      leaveTitleEl.textContent = `Mark "${member.name}" as Left?`;
      leaveBodyEl.textContent =
        "They will be moved to Members who have left with an exit timestamp and kept in trip history.";
      leaveBackdrop.hidden = false;
      if (leaveCancelBtn) leaveCancelBtn.focus();
    }

    function closeLeaveConfirm() {
      state.pendingLeaveId = null;
      if (leaveBackdrop) leaveBackdrop.hidden = true;
    }

    if (leaveCancelBtn) leaveCancelBtn.addEventListener("click", closeLeaveConfirm);
    if (leaveBackdrop) {
      leaveBackdrop.addEventListener("click", (e) => {
        if (e.target === leaveBackdrop) closeLeaveConfirm();
      });
    }

    if (leaveConfirmBtn) {
      leaveConfirmBtn.addEventListener("click", () => {
        if (state.pendingLeaveId) {
          const target = state.participants.find((p) => p.id === state.pendingLeaveId);
          const activeAdmins = getActiveList().filter((m) => m.role === "Admin");

          if (target && !(target.role === "Admin" && activeAdmins.length <= 1)) {
            if (state.editingMemberId === target.id) {
              state.editingMemberId = null;
            }
            const exitNow = new Date().toISOString();
            const updated = state.participants.map((p) =>
              p.id === target.id
                ? Object.assign({}, p, { status: "Left", leftAt: exitNow })
                : p
            );
            state.showLeftMembers = true;
            persistParticipants(updated);
          }
        }
        closeLeaveConfirm();
      });
    }

    if (toggleLeftBtn) {
      toggleLeftBtn.addEventListener("click", () => {
        state.showLeftMembers = !state.showLeftMembers;
        renderLeftMembers();
      });
    }

    if (addBtn) addBtn.addEventListener("click", openAddForm);
    if (cancelBtn) cancelBtn.addEventListener("click", closeAddForm);
    if (nameInput) nameInput.addEventListener("input", clearAddFormValidation);

    if (submitBtn) {
      submitBtn.addEventListener("click", () => {
        clearAddFormValidation();
        const name = nameInput.value.trim();
        const role = roleSelect.value === "Admin" ? "Admin" : "Member";

        if (!name) {
          nameInput.classList.add("is-invalid");
          formErrorEl.textContent = "Please enter a member name.";
          nameInput.focus();
          return;
        }

        const newMember = {
          id: "part_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
          name,
          role,
          joinedAt: new Date().toISOString(),
          status: "Active",
          leftAt: null,
        };

        closeAddForm();
        persistParticipants(state.participants.concat([newMember]));
      });
    }

    TripSplit.renderTripParticipants = function (trip) {
      if (!trip) return;
      const latest = TripSplit.getTripById(trip.id) || trip;
      state.tripId = latest.id;
      state.participants = Array.isArray(latest.participants)
        ? latest.participants.slice()
        : [];
      state.editingMemberId = null;

      clearActionAlert();
      closeAddForm();
      closeLeaveConfirm();
      renderAll();
    };
  };
})(window);