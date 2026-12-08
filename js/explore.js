/**
 * TripSplit — Stage 3 (Part 1): Explore & Compare Page
 * Opens from Trip Overview, displays the current trip's destination,
 * dates, travellers, and budget, and shows 4 category cards that each
 * open their own category section.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const PHOTOS = {
    staysHotel: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
    staysHomestay: "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80",
    staysHostel: "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80",
    trTrain: "https://images.unsplash.com/photo-1474487548417-781cb71495f3?auto=format&fit=crop&w=1000&q=80",
    trBus: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=1000&q=80",
    trFlight: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?auto=format&fit=crop&w=1000&q=80",
    trCar: "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1000&q=80",
    foodCafe: "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80",
    foodIndian: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=1000&q=80",
    foodStreet: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1000&q=80",
    actSightseeing: "https://images.unsplash.com/photo-1598324789736-4861f89564a0?auto=format&fit=crop&w=1000&q=80",
    actNature: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1000&q=80",
    actAdventure: "https://images.unsplash.com/photo-1533692328991-08159ff19fca?auto=format&fit=crop&w=1000&q=80",
  };

  function convertInr(inrAmount, currencyCode) {
    const info = TripSplit.CURRENCIES[currencyCode] || TripSplit.CURRENCIES.INR;
    const raw = inrAmount * info.perInr;
    if (info.code === "INR") {
      return Math.max(50, Math.round(raw / 50) * 50);
    }
    return Math.max(2, Math.round(raw));
  }

  function buildCategoryOptions(catKey, trip) {
    const dest = trip.destination || "your destination";
    const origin = trip.origin || "your origin";
    const currency = trip.currency || "INR";
    const travellers = Math.max(1, trip.travellersCount || 2);
    const days = Math.max(1, trip.days || 2);
    const nights = Math.max(1, days - 1);

    if (catKey === "stays") {
      return {
        title: "Hotels & Stays",
        description: `Browse comfortable accommodation styles around ${dest}.`,
        items: [
          {
            name: `${dest} Backpacker Hostel`,
            type: "Hostel",
            meta: `Central ${dest}`,
            photo: PHOTOS.staysHostel,
            desc: "Social dorm beds and private bunks close to cafés and local transit.",
            estimate: `${TripSplit.formatMoney(convertInr(900, currency), currency)} / night per bed`,
          },
          {
            name: `Warm Courtyard Homestay`,
            type: "Homestay",
            meta: `Quiet neighbourhood, ${dest}`,
            photo: PHOTOS.staysHomestay,
            desc: `Family-hosted rooms for ${nights} night${nights > 1 ? "s" : ""} with local travel tips.`,
            estimate: `${TripSplit.formatMoney(convertInr(2400, currency), currency)} / night per room`,
          },
          {
            name: `${dest} Heritage Boutique Hotel`,
            type: "Hotel",
            meta: `Scenic quarter, ${dest}`,
            photo: PHOTOS.staysHotel,
            desc: "Private rooms with lounge terrace and easy access to main sights.",
            estimate: `${TripSplit.formatMoney(convertInr(4400, currency), currency)} / night per room`,
          },
        ],
      };
    }

    if (catKey === "transport") {
      return {
        title: "Transport",
        description: `Compare common ways to travel from ${origin} to ${dest}.`,
        items: [
          {
            name: "Express / Sleeper Train",
            type: "Train",
            meta: `${origin} → ${dest} railhead • ~6–14 hrs`,
            photo: PHOTOS.trTrain,
            desc: "Comfortable and budget-friendly rail journey for groups.",
            estimate: `${TripSplit.formatMoney(convertInr(1100, currency), currency)} / person (round trip est.)`,
          },
          {
            name: "Overnight AC Coach / Volvo Bus",
            type: "Bus",
            meta: `Direct highway coach • ~7–13 hrs`,
            photo: PHOTOS.trBus,
            desc: "Convenient overnight intercity bus saving a daytime travel block.",
            estimate: `${TripSplit.formatMoney(convertInr(1800, currency), currency)} / person (round trip est.)`,
          },
          {
            name: "Private Group Car / SUV Cab",
            type: "Car / Cab",
            meta: "Flexible road trip pace",
            photo: PHOTOS.trCar,
            desc: `Door-to-door road trip for ${travellers} traveller${travellers > 1 ? "s" : ""} with luggage room.`,
            estimate: `${TripSplit.formatMoney(convertInr(9500, currency), currency)} total vehicle estimate`,
          },
          {
            name: "Economy Flight + Transfer",
            type: "Flight",
            meta: "~1.5–3 hrs flight + local cab",
            photo: PHOTOS.trFlight,
            desc: `Fastest connection to the airport serving ${dest}.`,
            estimate: `${TripSplit.formatMoney(convertInr(8500, currency), currency)} / person (round trip est.)`,
          },
        ],
      };
    }

    if (catKey === "food") {
      return {
        title: "Restaurants & Food",
        description: `Discover local flavours and group dining spots in ${dest}.`,
        items: [
          {
            name: `${dest} Local Market & Chai Trail`,
            type: "Street Food",
            meta: "Regional snacks & evening chai",
            photo: PHOTOS.foodStreet,
            desc: "Taste famous local street snacks, chaats, and fresh regional tea.",
            estimate: `${TripSplit.formatMoney(convertInr(300, currency), currency)} / person per meal`,
          },
          {
            name: `Traditional ${dest} Thali Kitchen`,
            type: "Regional Dining",
            meta: "Authentic local platters",
            photo: PHOTOS.foodIndian,
            desc: "Hearty regional meals great for a shared lunch or dinner.",
            estimate: `${TripSplit.formatMoney(convertInr(550, currency), currency)} / person per meal`,
          },
          {
            name: "Hilltop / Garden View Café",
            type: "Café",
            meta: "Coffee, bakery & brunch",
            photo: PHOTOS.foodCafe,
            desc: "Relaxed café seating for slow mornings, coffee, and desserts.",
            estimate: `${TripSplit.formatMoney(convertInr(700, currency), currency)} / person per meal`,
          },
        ],
      };
    }

    return {
      title: "Activities & Experiences",
      description: `Find memorable things to do in and around ${dest}.`,
      items: [
        {
          name: `${dest} Heritage & Old Town Walk`,
          type: "Sightseeing",
          meta: "Morning walking tour",
          photo: PHOTOS.actSightseeing,
          desc: `Explore historic lanes, landmarks, and local markets in ${dest}.`,
          estimate: `${TripSplit.formatMoney(convertInr(400, currency), currency)} / person`,
        },
        {
          name: "Sunrise Viewpoint & Nature Trail",
          type: "Nature",
          meta: "Half-day outdoor trail",
          photo: PHOTOS.actNature,
          desc: `Scenic viewpoint and calm nature walk just outside ${dest}.`,
          estimate: `${TripSplit.formatMoney(convertInr(350, currency), currency)} / person`,
        },
        {
          name: "Outdoor Adventure Excursion",
          type: "Adventure",
          meta: "Guided group activity",
          photo: PHOTOS.actAdventure,
          desc: `Fun outdoor experience near ${dest} for ${travellers} traveller${travellers > 1 ? "s" : ""}.`,
          estimate: `${TripSplit.formatMoney(convertInr(1800, currency), currency)} / person`,
        },
      ],
    };
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  TripSplit.initExplore = function () {
    const exploreScreen = document.getElementById("explore-screen");
    const overviewScreen = document.getElementById("trip-overview-screen");
    const backOverviewBtn = document.getElementById("explore-back-overview-btn");

    const destEl = document.getElementById("explore-trip-dest");
    const datesEl = document.getElementById("explore-trip-dates");
    const travellersEl = document.getElementById("explore-trip-travellers");
    const budgetEl = document.getElementById("explore-trip-budget");

    const categoriesView = document.getElementById("explore-categories-view");
    const categoryView = document.getElementById("explore-category-view");
    const backCategoriesBtn = document.getElementById("explore-back-categories-btn");
    const catTitleEl = document.getElementById("explore-cat-title");
    const catDescEl = document.getElementById("explore-cat-desc");
    const itemsGridEl = document.getElementById("explore-items-grid");

    if (!exploreScreen || !overviewScreen || !categoriesView || !categoryView) {
      return;
    }

    let currentTrip = null;

    function showCategoriesGrid() {
      categoryView.hidden = true;
      categoriesView.hidden = false;
      global.scrollTo(0, 0);
    }

    function openCategorySection(catKey) {
      if (!currentTrip) return;
      const data = buildCategoryOptions(catKey, currentTrip);

      catTitleEl.textContent = data.title;
      catDescEl.textContent = data.description;
      itemsGridEl.innerHTML = "";

      data.items.forEach((item) => {
        const card = document.createElement("article");
        card.className = "explore-item-card";

        const photoWrap = document.createElement("div");
        photoWrap.className = "explore-item-photo-wrap";

        const img = document.createElement("img");
        img.className = "explore-item-photo";
        img.src = item.photo;
        img.alt = item.name;
        img.loading = "lazy";
        img.addEventListener("error", () => {
          photoWrap.innerHTML = `
            <div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;padding:14px;text-align:center;background:linear-gradient(135deg,#162A4C,#4EA8E0);color:#ffffff;font-weight:700;">
              ${escapeHtml(item.name)}
            </div>
          `;
        });

        const pill = document.createElement("span");
        pill.className = "explore-item-pill";
        pill.textContent = item.type;

        photoWrap.appendChild(img);
        photoWrap.appendChild(pill);

        const body = document.createElement("div");
        body.className = "explore-item-body";
        body.innerHTML = `
          <h3 class="explore-item-title">${escapeHtml(item.name)}</h3>
          <p class="explore-item-meta">${escapeHtml(item.meta)}</p>
          <p class="explore-item-desc">${escapeHtml(item.desc)}</p>
          <div class="explore-item-est">
            Est. ${escapeHtml(item.estimate)}
            <span class="explore-item-note">Illustrative estimate only — not a live booking price.</span>
          </div>
        `;

        card.appendChild(photoWrap);
        card.appendChild(body);
        itemsGridEl.appendChild(card);
      });

      categoriesView.hidden = true;
      categoryView.hidden = false;
      global.scrollTo(0, 0);
    }

    document.querySelectorAll("[data-cat]").forEach((card) => {
      card.addEventListener("click", () => {
        openCategorySection(card.getAttribute("data-cat"));
      });
    });

    if (backCategoriesBtn) {
      backCategoriesBtn.addEventListener("click", showCategoriesGrid);
    }

    if (backOverviewBtn) {
      backOverviewBtn.addEventListener("click", () => {
        exploreScreen.hidden = true;
        overviewScreen.hidden = false;
        global.scrollTo(0, 0);
      });
    }

    TripSplit.openExplorePage = function (tripDraft) {
      if (!tripDraft) return;
      currentTrip = tripDraft;

      destEl.textContent = tripDraft.destination;
      datesEl.textContent = `${tripDraft.startDate} to ${tripDraft.endDate}`;
      travellersEl.textContent = `${tripDraft.travellersCount} person${tripDraft.travellersCount > 1 ? "s" : ""}`;
      budgetEl.textContent = TripSplit.formatMoney(tripDraft.totalBudget, tripDraft.currency);

      showCategoriesGrid();
      overviewScreen.hidden = true;
      exploreScreen.hidden = false;
      global.scrollTo(0, 0);
    };
  };
})(window);