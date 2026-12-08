/**
 * TripSplit — Stage 4A, 4B & 4C:
 * Route Planner, Transport Modes, Journey Timeline & Stop Schedule/Notes
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const ORIGIN_ID = "__origin__";
  const DEST_ID = "__dest__";

  const TRANSPORT_MODES = [
    { key: "car", label: "Car/Cab" },
    { key: "bus", label: "Bus" },
    { key: "train", label: "Train" },
    { key: "flight", label: "Flight" },
    { key: "bike", label: "Bike/Two-wheeler" },
    { key: "walking", label: "Walking" },
  ];

  const TRANSPORT_LABELS = {
    car: "Car/Cab",
    bus: "Bus",
    train: "Train",
    flight: "Flight",
    bike: "Bike/Two-wheeler",
    walking: "Walking",
  };

  function getTransportIconSvg(modeKey) {
    if (modeKey === "bus") {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="14" rx="3"/><path d="M4 11h16"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/><path d="M7 18v2"/><path d="M17 18v2"/></svg>';
    }
    if (modeKey === "train") {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14"/><path d="M12 3v8"/><path d="m8 18-2 3"/><path d="m16 18 2 3"/></svg>';
    }
    if (modeKey === "flight") {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5Z"/></svg>';
    }
    if (modeKey === "bike") {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="18.5" cy="17.5" r="3.5"/><path d="M15 6h3l2 5.5"/><path d="M12 17.5 9.5 10H6l-1 4"/><path d="M14 17.5 11.5 9h4"/></svg>';
    }
    if (modeKey === "walking") {
      return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4.5" r="2"/><path d="m10 21 2-6 3 2v4"/><path d="m7 14 3-4 4 1 3 3"/></svg>';
    }
    return '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 11l2-5h10l2 5"/><rect x="3" y="11" width="18" height="7" rx="2"/><circle cx="7" cy="18" r="1.5"/><circle cx="17" cy="18" r="1.5"/></svg>';
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDateTime(dateStr, timeStr) {
    if (dateStr && timeStr) return `${dateStr} at ${timeStr}`;
    if (dateStr) return dateStr;
    if (timeStr) return timeStr;
    return "";
  }

  function validateSchedule(arrDate, arrTime, depDate, depTime) {
    if (arrDate && depDate) {
      if (depDate < arrDate) {
        return "Departure date cannot be earlier than arrival date.";
      }
      if (depDate === arrDate && arrTime && depTime && depTime < arrTime) {
        return "Departure time cannot be earlier than arrival time on the same day.";
      }
    } else if (!arrDate && !depDate && arrTime && depTime && depTime < arrTime) {
      return "Departure time cannot be earlier than arrival time (or enter departure date).";
    }
    return "";
  }

  function buildSchedulePillsHtml(stop) {
    const arrText = formatDateTime(stop.arrivalDate, stop.arrivalTime);
    const depText = formatDateTime(stop.departureDate, stop.departureTime);
    const pills = [];

    if (arrText) pills.push(`<span class="stop-detail-chip">Arrival: ${escapeHtml(arrText)}</span>`);
    if (depText) pills.push(`<span class="stop-detail-chip">Departure: ${escapeHtml(depText)}</span>`);
    if (stop.stayDuration) {
      pills.push(`<span class="stop-detail-chip stop-detail-chip--stay">Stay: ${escapeHtml(stop.stayDuration)}</span>`);
    }

    const pillsHtml = pills.length ? `<div class="stop-details-pills">${pills.join("")}</div>` : "";
    const notesHtml = stop.notes ? `<p class="stop-note-preview">${escapeHtml(stop.notes)}</p>` : "";
    return pillsHtml + notesHtml;
  }

  TripSplit.formatRouteSummary = function (trip) {
    if (!trip) return "";
    const stops = Array.isArray(trip.routeStops) ? trip.routeStops : [];
    const segments = Array.isArray(trip.routeSegments) ? trip.routeSegments : [];

    if (stops.length === 0 && segments.length === 0) {
      return `${trip.origin} → ${trip.destination} (No intermediate stops yet)`;
    }

    const nodes = [trip.origin].concat(stops.map((s) => s.name)).concat([trip.destination]);
    if (segments.length === nodes.length - 1) {
      let line = nodes[0];
      for (let i = 0; i < segments.length; i += 1) {
        const modeLabel = TRANSPORT_LABELS[segments[i].mode] || "Car/Cab";
        line += ` → (${modeLabel}) → ${nodes[i + 1]}`;
      }
      return line;
    }
    return nodes.join(" → ");
  };

  TripSplit.initRoutePlanner = function () {
    const routeScreen = document.getElementById("route-planner-screen");
    const overviewScreen = document.getElementById("trip-overview-screen");
    const backBtn = document.getElementById("route-back-overview-btn");
    const subtitleEl = document.getElementById("route-trip-subtitle");
    const errorAlertEl = document.getElementById("route-error-alert");

    const originInput = document.getElementById("route-origin-input");
    const destInput = document.getElementById("route-destination-input");
    const flowListEl = document.getElementById("route-flow-list");

    const stopsEmptyEl = document.getElementById("route-stops-empty");
    const stopsListEl = document.getElementById("route-stops-list");
    const openAddStopBtn = document.getElementById("route-open-add-stop-btn");

    const stopFormCard = document.getElementById("route-stop-form-card");
    const stopFormTitle = document.getElementById("route-stop-form-title");
    const stopNameInput = document.getElementById("route-stop-name-input");
    const stopLocInput = document.getElementById("route-stop-location-input");
    const stopArrDateInput = document.getElementById("route-stop-arr-date");
    const stopArrTimeInput = document.getElementById("route-stop-arr-time");
    const stopDepDateInput = document.getElementById("route-stop-dep-date");
    const stopDepTimeInput = document.getElementById("route-stop-dep-time");
    const stopDurationInput = document.getElementById("route-stop-duration");
    const stopNotesInput = document.getElementById("route-stop-notes");
    const stopErrorEl = document.getElementById("route-stop-error");
    const stopSubmitBtn = document.getElementById("route-stop-submit-btn");
    const stopCancelBtn = document.getElementById("route-stop-cancel-btn");

    const saveRouteBtn = document.getElementById("route-save-btn");

    const stopDeleteBackdrop = document.getElementById("stop-delete-backdrop");
    const stopDeleteTitle = document.getElementById("stop-delete-title");
    const stopDeleteBody = document.getElementById("stop-delete-body");
    const stopDeleteCancelBtn = document.getElementById("stop-delete-cancel-btn");
    const stopDeleteConfirmBtn = document.getElementById("stop-delete-confirm-btn");

    if (!routeScreen || !overviewScreen || !flowListEl || !stopsListEl) return;

    const state = {
      tripId: null,
      origin: "",
      destination: "",
      stops: [],
      segmentModes: {},
      editingStopId: null,
      openScheduleStopId: null,
      pendingDeleteStopId: null,
    };

    function getOrderedNodes() {
      const originTitle = state.origin.trim() || "Starting Point";
      const destTitle = state.destination.trim() || "Final Destination";

      const nodes = [
        { id: ORIGIN_ID, role: "Starting Point", title: originTitle, kind: "origin", marker: "A" },
      ];

      state.stops.forEach((stop, index) => {
        nodes.push({
          id: stop.id,
          role: `Stop ${index + 1}`,
          title: stop.name,
          sub: stop.location,
          stopData: stop,
          kind: "stop",
          marker: String(index + 1),
        });
      });

      nodes.push({
        id: DEST_ID,
        role: "Final Destination",
        title: destTitle,
        kind: "dest",
        marker: "B",
      });

      return nodes;
    }

    function pairKey(fromId, toId) {
      return `${fromId}->${toId}`;
    }

    function getSegmentMode(fromId, toId) {
      const saved = state.segmentModes[pairKey(fromId, toId)];
      return TRANSPORT_LABELS[saved] ? saved : "car";
    }

    function renderJourneyTimeline() {
      const nodes = getOrderedNodes();
      flowListEl.innerHTML = "";

      if (state.stops.length === 0) {
        const tip = document.createElement("p");
        tip.className = "timeline-empty-tip";
        tip.textContent =
          "Direct route (no intermediate stops). Select your travel mode below or add stops above.";
        flowListEl.appendChild(tip);
      }

      nodes.forEach((node, index) => {
        const isLast = index === nodes.length - 1;
        const extraDetails = node.stopData ? buildSchedulePillsHtml(node.stopData) : "";

        const itemEl = document.createElement("div");
        itemEl.className = `timeline-item timeline-item--${node.kind}`;
        itemEl.innerHTML = `
          <div class="timeline-rail">
            <span class="timeline-marker">${escapeHtml(node.marker)}</span>
            ${!isLast ? '<span class="timeline-line" aria-hidden="true"></span>' : ""}
          </div>
          <div class="timeline-card">
            <span class="timeline-role">${escapeHtml(node.role)}</span>
            <h3 class="timeline-loc-name">${escapeHtml(node.title)}</h3>
            ${node.sub ? `<p class="timeline-loc-sub">${escapeHtml(node.sub)}</p>` : ""}
            ${extraDetails}
          </div>
        `;
        flowListEl.appendChild(itemEl);

        if (!isLast) {
          const nextNode = nodes[index + 1];
          const pKey = pairKey(node.id, nextNode.id);
          const currentMode = getSegmentMode(node.id, nextNode.id);

          const connectorEl = document.createElement("div");
          connectorEl.className = "timeline-connector";

          const optionsHtml = TRANSPORT_MODES.map(
            (m) =>
              `<option value="${m.key}"${m.key === currentMode ? " selected" : ""}>${m.label}</option>`
          ).join("");

          connectorEl.innerHTML = `
            <div class="timeline-connector-rail" aria-hidden="true">
              <span class="timeline-connector-line"></span>
            </div>
            <div class="timeline-transport-box">
              <div class="transport-badge">
                <span class="transport-icon-box transport-icon-box--${currentMode}">
                  ${getTransportIconSvg(currentMode)}
                </span>
                <div>
                  <span class="transport-meta-label">To ${escapeHtml(nextNode.title)}</span>
                  <strong style="font-size:0.84rem;color:var(--navy-900);">${TRANSPORT_LABELS[currentMode]}</strong>
                </div>
              </div>
              <select
                class="transport-select"
                aria-label="Transport mode from ${escapeHtml(node.title)} to ${escapeHtml(nextNode.title)}"
              >
                ${optionsHtml}
              </select>
            </div>
          `;

          const selectEl = connectorEl.querySelector(".transport-select");
          const iconBox = connectorEl.querySelector(".transport-icon-box");
          const modeLabelEl = connectorEl.querySelector("strong");

          selectEl.addEventListener("change", () => {
            const chosen = selectEl.value;
            state.segmentModes[pKey] = chosen;
            iconBox.className = `transport-icon-box transport-icon-box--${chosen}`;
            iconBox.innerHTML = getTransportIconSvg(chosen);
            modeLabelEl.textContent = TRANSPORT_LABELS[chosen] || "Car/Cab";
          });

          flowListEl.appendChild(connectorEl);
        }
      });
    }

    function moveStop(index, direction) {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= state.stops.length) return;

      const updated = state.stops.slice();
      const temp = updated[index];
      updated[index] = updated[targetIndex];
      updated[targetIndex] = temp;
      state.stops = updated;

      renderStopCards();
      renderJourneyTimeline();
    }

    function renderStopCards() {
      stopsListEl.innerHTML = "";

      if (state.stops.length === 0) {
        stopsEmptyEl.hidden = false;
        stopsListEl.hidden = true;
        return;
      }

      stopsEmptyEl.hidden = true;
      stopsListEl.hidden = false;

      state.stops.forEach((stop, index) => {
        const isFirst = index === 0;
        const isLast = index === state.stops.length - 1;
        const isInlineOpen = state.openScheduleStopId === stop.id;

        const card = document.createElement("div");
        card.className = "stop-card";
        card.innerHTML = `
          <div class="stop-card-top">
            <div class="stop-card-info">
              <span class="stop-badge">Stop ${index + 1}</span>
              <h3 class="stop-card-name">${escapeHtml(stop.name)}</h3>
              <p class="stop-card-loc">${escapeHtml(stop.location)}</p>
              ${buildSchedulePillsHtml(stop)}
            </div>
          </div>
          <div class="stop-card-controls">
            <div class="stop-reorder-group">
              <button type="button" class="stop-action-btn" data-move-up="${index}" ${isFirst ? "disabled" : ""}>↑ Up</button>
              <button type="button" class="stop-action-btn" data-move-down="${index}" ${isLast ? "disabled" : ""}>↓ Down</button>
            </div>
            <div class="stop-card-actions">
              <button type="button" class="stop-action-btn stop-action-btn--schedule" data-schedule-stop="${escapeHtml(stop.id)}">${isInlineOpen ? "Close Schedule" : "Schedule & Notes"}</button>
              <button type="button" class="stop-action-btn" data-edit-stop="${escapeHtml(stop.id)}">Edit</button>
              <button type="button" class="stop-action-btn stop-action-btn--delete" data-del-stop="${escapeHtml(stop.id)}">Delete</button>
            </div>
          </div>
          <div class="stop-inline-form" data-inline-box="${escapeHtml(stop.id)}" ${isInlineOpen ? "" : "hidden"}>
            <p class="stop-inline-title">Schedule, Stay Duration &amp; Notes</p>
            <div class="stop-schedule-grid" style="margin-top:0;">
              <div class="field-group">
                <label class="field-label">Arrival date</label>
                <input type="date" class="field-input" data-in-arr-date value="${escapeHtml(stop.arrivalDate || "")}" />
              </div>
              <div class="field-group">
                <label class="field-label">Arrival time</label>
                <input type="time" class="field-input" data-in-arr-time value="${escapeHtml(stop.arrivalTime || "")}" />
              </div>
              <div class="field-group">
                <label class="field-label">Departure date</label>
                <input type="date" class="field-input" data-in-dep-date value="${escapeHtml(stop.departureDate || "")}" />
              </div>
              <div class="field-group">
                <label class="field-label">Departure time</label>
                <input type="time" class="field-input" data-in-dep-time value="${escapeHtml(stop.departureTime || "")}" />
              </div>
            </div>
            <div class="form-grid" style="margin-top:10px;">
              <div class="field-group">
                <label class="field-label">Duration of stay</label>
                <input type="text" class="field-input" data-in-duration placeholder="e.g., 2 nights, 4 hours" value="${escapeHtml(stop.stayDuration || "")}" />
              </div>
              <div class="field-group">
                <label class="field-label">Notes</label>
                <textarea rows="2" class="field-input field-textarea" data-in-notes placeholder="Places to visit, hotel details, reminders...">${escapeHtml(stop.notes || "")}</textarea>
              </div>
            </div>
            <span class="field-error" data-in-error style="display:block;margin-top:6px;"></span>
            <div class="btn-row" style="margin-top:10px;">
              <button type="button" class="btn-secondary" data-in-cancel>Cancel</button>
              <button type="button" class="btn-primary" data-in-save>Apply Details</button>
            </div>
          </div>
        `;

        card.querySelector("[data-move-up]").addEventListener("click", () => moveStop(index, -1));
        card.querySelector("[data-move-down]").addEventListener("click", () => moveStop(index, 1));
        card.querySelector("[data-edit-stop]").addEventListener("click", () => openStopForm(stop));
        card.querySelector("[data-del-stop]").addEventListener("click", () => openDeleteStopConfirm(stop));

        card.querySelector("[data-schedule-stop]").addEventListener("click", () => {
          state.openScheduleStopId = isInlineOpen ? null : stop.id;
          renderStopCards();
        });

        card.querySelector("[data-in-cancel]").addEventListener("click", () => {
          state.openScheduleStopId = null;
          renderStopCards();
        });

        card.querySelector("[data-in-save]").addEventListener("click", () => {
          const arrDate = card.querySelector("[data-in-arr-date]").value;
          const arrTime = card.querySelector("[data-in-arr-time]").value;
          const depDate = card.querySelector("[data-in-dep-date]").value;
          const depTime = card.querySelector("[data-in-dep-time]").value;
          const stayDuration = card.querySelector("[data-in-duration]").value.trim();
          const notes = card.querySelector("[data-in-notes]").value.trim();
          const errEl = card.querySelector("[data-in-error]");

          const schedError = validateSchedule(arrDate, arrTime, depDate, depTime);
          if (schedError) {
            errEl.textContent = schedError;
            return;
          }

          state.stops = state.stops.map((s) =>
            s.id === stop.id
              ? Object.assign({}, s, {
                  arrivalDate: arrDate,
                  arrivalTime: arrTime,
                  departureDate: depDate,
                  departureTime: depTime,
                  stayDuration,
                  notes,
                })
              : s
          );
          state.openScheduleStopId = null;
          renderStopCards();
          renderJourneyTimeline();
        });

        stopsListEl.appendChild(card);
      });
    }

    function openStopForm(stopToEdit) {
      stopErrorEl.textContent = "";
      stopNameInput.classList.remove("is-invalid");
      stopLocInput.classList.remove("is-invalid");

      if (stopToEdit) {
        state.editingStopId = stopToEdit.id;
        stopFormTitle.textContent = "Edit Intermediate Stop";
        stopSubmitBtn.textContent = "Update Stop";
        stopNameInput.value = stopToEdit.name || "";
        stopLocInput.value = stopToEdit.location || "";
        if (stopArrDateInput) stopArrDateInput.value = stopToEdit.arrivalDate || "";
        if (stopArrTimeInput) stopArrTimeInput.value = stopToEdit.arrivalTime || "";
        if (stopDepDateInput) stopDepDateInput.value = stopToEdit.departureDate || "";
        if (stopDepTimeInput) stopDepTimeInput.value = stopToEdit.departureTime || "";
        if (stopDurationInput) stopDurationInput.value = stopToEdit.stayDuration || "";
        if (stopNotesInput) stopNotesInput.value = stopToEdit.notes || "";
      } else {
        state.editingStopId = null;
        stopFormTitle.textContent = "Add Intermediate Stop";
        stopSubmitBtn.textContent = "Add Stop";
        stopNameInput.value = "";
        stopLocInput.value = "";
        if (stopArrDateInput) stopArrDateInput.value = "";
        if (stopArrTimeInput) stopArrTimeInput.value = "";
        if (stopDepDateInput) stopDepDateInput.value = "";
        if (stopDepTimeInput) stopDepTimeInput.value = "";
        if (stopDurationInput) stopDurationInput.value = "";
        if (stopNotesInput) stopNotesInput.value = "";
      }

      stopFormCard.hidden = false;
      stopNameInput.focus();
    }

    function closeStopForm() {
      state.editingStopId = null;
      stopFormCard.hidden = true;
      stopErrorEl.textContent = "";
      stopNameInput.value = "";
      stopLocInput.value = "";
    }

    function openDeleteStopConfirm(stop) {
      if (!stop || !stopDeleteBackdrop) return;
      state.pendingDeleteStopId = stop.id;
      stopDeleteTitle.textContent = `Delete "${stop.name}"?`;
      stopDeleteBody.textContent =
        "This intermediate stop will be removed and your route segments will update.";
      stopDeleteBackdrop.hidden = false;
      if (stopDeleteCancelBtn) stopDeleteCancelBtn.focus();
    }

    function closeDeleteStopConfirm() {
      state.pendingDeleteStopId = null;
      if (stopDeleteBackdrop) stopDeleteBackdrop.hidden = true;
    }

    if (stopDeleteCancelBtn) stopDeleteCancelBtn.addEventListener("click", closeDeleteStopConfirm);

    if (stopDeleteBackdrop) {
      stopDeleteBackdrop.addEventListener("click", (e) => {
        if (e.target === stopDeleteBackdrop) closeDeleteStopConfirm();
      });
    }

    if (stopDeleteConfirmBtn) {
      stopDeleteConfirmBtn.addEventListener("click", () => {
        if (state.pendingDeleteStopId) {
          const delId = state.pendingDeleteStopId;
          const idx = state.stops.findIndex((s) => s.id === delId);

          if (idx !== -1) {
            const nodesBefore = getOrderedNodes();
            const prevNode = nodesBefore[idx];
            const nextNode = nodesBefore[idx + 2];
            const incomingMode = getSegmentMode(prevNode.id, delId);
            const bridgedKey = pairKey(prevNode.id, nextNode.id);
            if (!state.segmentModes[bridgedKey]) {
              state.segmentModes[bridgedKey] = incomingMode;
            }
          }

          if (state.editingStopId === delId) closeStopForm();
          if (state.openScheduleStopId === delId) state.openScheduleStopId = null;
          state.stops = state.stops.filter((s) => s.id !== delId);
          renderStopCards();
          renderJourneyTimeline();
        }
        closeDeleteStopConfirm();
      });
    }

    if (openAddStopBtn) openAddStopBtn.addEventListener("click", () => openStopForm(null));
    if (stopCancelBtn) stopCancelBtn.addEventListener("click", closeStopForm);

    if (stopSubmitBtn) {
      stopSubmitBtn.addEventListener("click", () => {
        const name = stopNameInput.value.trim();
        const location = stopLocInput.value.trim();
        const arrivalDate = stopArrDateInput ? stopArrDateInput.value : "";
        const arrivalTime = stopArrTimeInput ? stopArrTimeInput.value : "";
        const departureDate = stopDepDateInput ? stopDepDateInput.value : "";
        const departureTime = stopDepTimeInput ? stopDepTimeInput.value : "";
        const stayDuration = stopDurationInput ? stopDurationInput.value.trim() : "";
        const notes = stopNotesInput ? stopNotesInput.value.trim() : "";

        stopErrorEl.textContent = "";
        stopNameInput.classList.remove("is-invalid");
        stopLocInput.classList.remove("is-invalid");

        if (!name || !location) {
          if (!name) stopNameInput.classList.add("is-invalid");
          if (!location) stopLocInput.classList.add("is-invalid");
          stopErrorEl.textContent = "Please enter both a stop name and a location.";
          return;
        }

        const schedError = validateSchedule(arrivalDate, arrivalTime, departureDate, departureTime);
        if (schedError) {
          stopErrorEl.textContent = schedError;
          return;
        }

        const stopPayload = {
          name,
          location,
          arrivalDate,
          arrivalTime,
          departureDate,
          departureTime,
          stayDuration,
          notes,
        };

        if (state.editingStopId) {
          state.stops = state.stops.map((s) =>
            s.id === state.editingStopId ? Object.assign({ id: s.id }, stopPayload) : s
          );
        } else {
          const newStopId =
            "stop_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6);
          const prevLastId =
            state.stops.length > 0 ? state.stops[state.stops.length - 1].id : ORIGIN_ID;

          const existingFinalKey = pairKey(prevLastId, DEST_ID);
          if (state.segmentModes[existingFinalKey]) {
            state.segmentModes[pairKey(prevLastId, newStopId)] =
              state.segmentModes[existingFinalKey];
          }

          state.stops.push(Object.assign({ id: newStopId }, stopPayload));
        }

        closeStopForm();
        renderStopCards();
        renderJourneyTimeline();
      });
    }

    originInput.addEventListener("input", () => {
      state.origin = originInput.value;
      originInput.classList.remove("is-invalid");
      errorAlertEl.hidden = true;
      renderJourneyTimeline();
    });

    destInput.addEventListener("input", () => {
      state.destination = destInput.value;
      destInput.classList.remove("is-invalid");
      errorAlertEl.hidden = true;
      renderJourneyTimeline();
    });

    if (saveRouteBtn) {
      saveRouteBtn.addEventListener("click", () => {
        const origin = originInput.value.trim();
        const destination = destInput.value.trim();

        errorAlertEl.hidden = true;
        originInput.classList.remove("is-invalid");
        destInput.classList.remove("is-invalid");

        if (!origin || !destination) {
          if (!origin) originInput.classList.add("is-invalid");
          if (!destination) destInput.classList.add("is-invalid");
          errorAlertEl.textContent =
            "Starting point and final destination are required to save the route.";
          errorAlertEl.hidden = false;
          errorAlertEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
          return;
        }

        // Auto-apply any open inline stop schedule form before saving
        if (state.openScheduleStopId) {
          const openBox = stopsListEl.querySelector(
            `[data-inline-box="${state.openScheduleStopId}"]`
          );
          if (openBox) {
            const arrDate = openBox.querySelector("[data-in-arr-date]").value;
            const arrTime = openBox.querySelector("[data-in-arr-time]").value;
            const depDate = openBox.querySelector("[data-in-dep-date]").value;
            const depTime = openBox.querySelector("[data-in-dep-time]").value;
            const stayDuration = openBox.querySelector("[data-in-duration]").value.trim();
            const notes = openBox.querySelector("[data-in-notes]").value.trim();
            const schedError = validateSchedule(arrDate, arrTime, depDate, depTime);
            if (schedError) {
              openBox.querySelector("[data-in-error]").textContent = schedError;
              openBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
              return;
            }
            state.stops = state.stops.map((s) =>
              s.id === state.openScheduleStopId
                ? Object.assign({}, s, {
                    arrivalDate: arrDate,
                    arrivalTime: arrTime,
                    departureDate: depDate,
                    departureTime: depTime,
                    stayDuration,
                    notes,
                  })
                : s
            );
            state.openScheduleStopId = null;
          }
        }

        const cleanStops = state.stops.map((s) => ({
          id: s.id,
          name: s.name,
          location: s.location,
          arrivalDate: s.arrivalDate || "",
          arrivalTime: s.arrivalTime || "",
          departureDate: s.departureDate || "",
          departureTime: s.departureTime || "",
          stayDuration: s.stayDuration || "",
          notes: s.notes || "",
        }));

        const nodes = getOrderedNodes();
        const cleanSegments = [];
        for (let i = 0; i < nodes.length - 1; i += 1) {
          cleanSegments.push({
            fromId: nodes[i].id,
            toId: nodes[i + 1].id,
            mode: getSegmentMode(nodes[i].id, nodes[i + 1].id),
          });
        }

        const updatedTrip = TripSplit.updateTrip(state.tripId, {
          origin,
          destination,
          routeStops: cleanStops,
          routeSegments: cleanSegments,
        });

        if (TripSplit.refreshMyTrips) TripSplit.refreshMyTrips();

        routeScreen.hidden = true;
        if (TripSplit.openTripOverview && updatedTrip) {
          TripSplit.openTripOverview(updatedTrip, {
            notice: "Route, transport modes, and stop schedule saved!",
          });
        } else {
          overviewScreen.hidden = false;
        }
      });
    }

    if (backBtn) {
      backBtn.addEventListener("click", () => {
        routeScreen.hidden = true;
        const latest = TripSplit.getTripById(state.tripId);
        if (latest && TripSplit.openTripOverview) {
          TripSplit.openTripOverview(latest);
        } else {
          overviewScreen.hidden = false;
        }
      });
    }

    TripSplit.openRoutePlanner = function (trip) {
      if (!trip) return;
      const latest = TripSplit.getTripById(trip.id) || trip;

      state.tripId = latest.id;
      state.origin = latest.origin || "";
      state.destination = latest.destination || "";
      state.openScheduleStopId = null;
      state.stops = Array.isArray(latest.routeStops)
        ? latest.routeStops.map((s) => ({
            id: s.id || "stop_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
            name: s.name || "",
            location: s.location || "",
            arrivalDate: s.arrivalDate || "",
            arrivalTime: s.arrivalTime || "",
            departureDate: s.departureDate || "",
            departureTime: s.departureTime || "",
            stayDuration: s.stayDuration || "",
            notes: s.notes || "",
          }))
        : [];

      state.segmentModes = {};
      if (Array.isArray(latest.routeSegments)) {
        latest.routeSegments.forEach((seg) => {
          if (seg && seg.fromId && seg.toId && TRANSPORT_LABELS[seg.mode]) {
            state.segmentModes[pairKey(seg.fromId, seg.toId)] = seg.mode;
          }
        });
      }

      if (subtitleEl) {
        subtitleEl.textContent = `Schedule, transport & timeline for "${latest.name}"`;
      }
      errorAlertEl.hidden = true;
      originInput.classList.remove("is-invalid");
      destInput.classList.remove("is-invalid");
      originInput.value = state.origin;
      destInput.value = state.destination;

      closeStopForm();
      renderStopCards();
      renderJourneyTimeline();

      overviewScreen.hidden = true;
      routeScreen.hidden = false;
      global.scrollTo(0, 0);
    };
  };
})(window);