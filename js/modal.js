/**
 * TripSplit — Placeholder Dialogs for remaining Homepage Cards
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const MESSAGES = {
    "join-trip": {
      badge: "Coming in an Upcoming Stage",
      title: "Join a Trip",
      body: "Joining friends' trips via invite links or codes will be added in a future stage. Stay tuned!",
    },
    explore: {
      badge: "Tip • Explore & Compare",
      title: "Explore Destinations",
      body: "Create or open a trip from My Trips first to use Explore & Compare tailored to your trip's destination, dates, and budget!",
    },
    menu: {
      badge: "TripSplit • Stage 3",
      title: "Save Trips & My Trips Active",
      body: "You can create trips, save them to My Trips, view, edit, or delete trips, and explore destinations.",
    },
  };

  TripSplit.initModal = function () {
    const backdrop = document.getElementById("stage-modal-backdrop");
    const closeBtn = document.getElementById("stage-modal-close");
    const okBtn = document.getElementById("stage-modal-ok");
    const badgeEl = document.getElementById("stage-modal-badge");
    const titleEl = document.getElementById("stage-modal-title");
    const bodyEl = document.getElementById("stage-modal-body");
    const menuBtn = document.getElementById("menu-button");
    const optionCards = document.querySelectorAll("[data-option]");

    if (!backdrop || !closeBtn || !okBtn || !badgeEl || !titleEl || !bodyEl) {
      return;
    }

    let lastFocused = null;

    function openModal(key, trigger) {
      const info = MESSAGES[key];
      if (!info) return;

      lastFocused = trigger || document.activeElement;
      badgeEl.textContent = info.badge;
      titleEl.textContent = info.title;
      bodyEl.textContent = info.body;
      backdrop.hidden = false;
      okBtn.focus();
    }

    function closeModal() {
      backdrop.hidden = true;
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    }

    optionCards.forEach((card) => {
      const key = card.getAttribute("data-option");
      if (key === "create-trip" || key === "my-trips") return;
      card.addEventListener("click", () => openModal(key, card));
    });

    if (menuBtn) {
      menuBtn.addEventListener("click", () => openModal("menu", menuBtn));
    }

    closeBtn.addEventListener("click", closeModal);
    okBtn.addEventListener("click", closeModal);

    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) closeModal();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !backdrop.hidden) {
        closeModal();
      }
    });
  };
})(window);