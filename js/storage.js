/**
 * TripSplit — Stage 2, 3, 4A & 4B Persistent Trip Storage
 * Preserves trip details, budget, routeStops, and routeSegments in localStorage.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const TRIPS_STORAGE_KEY = "tripsplit_trips_v1";
  const LEGACY_STAGE2_KEY = "tripsplit_stage2_drafts_v1";
  let memoryFallback = [];

  TripSplit.CURRENCIES = {
    INR: { code: "INR", name: "Indian Rupee", symbol: "₹", perInr: 1 },
    USD: { code: "USD", name: "US Dollar", symbol: "$", perInr: 1 / 85 },
    EUR: { code: "EUR", name: "Euro", symbol: "€", perInr: 1 / 92 },
    GBP: { code: "GBP", name: "British Pound", symbol: "£", perInr: 1 / 108 },
  };

  TripSplit.formatMoney = function (amount, currencyCode) {
    const code = TripSplit.CURRENCIES[currencyCode] ? currencyCode : "INR";
    const info = TripSplit.CURRENCIES[code];
    const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
    const locale = code === "INR" ? "en-IN" : "en-US";
    return info.symbol + safeAmount.toLocaleString(locale);
  };

  function generateUniqueId() {
    return "trip_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
  }

  function sanitizeTrip(raw) {
    if (!raw || typeof raw !== "object") return null;
    const start = typeof raw.startDate === "string" ? raw.startDate : "";
    const end = typeof raw.endDate === "string" ? raw.endDate : "";
    let days = Number(raw.days) || 1;
    if (start && end && !Number.isNaN(Date.parse(start)) && !Number.isNaN(Date.parse(end))) {
      days = Math.max(1, Math.round((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1);
    }

    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : generateUniqueId(),
      status: raw.status || "saved",
      schemaVersion: 4,
      createdAt: raw.createdAt || new Date().toISOString(),
      updatedAt: raw.updatedAt || new Date().toISOString(),
      name: typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : "Untitled Trip",
      origin: typeof raw.origin === "string" ? raw.origin : "—",
      destination: typeof raw.destination === "string" ? raw.destination : "—",
      startDate: start,
      endDate: end,
      days,
      travellersCount: Math.max(1, Number(raw.travellersCount) || 1),
      currency: TripSplit.CURRENCIES[raw.currency] ? raw.currency : "INR",
      totalBudget: Math.max(0, Number(raw.totalBudget) || 0),
      budgetMethod: raw.budgetMethod === "smart" ? "smart" : "manual",
      budgetTier: raw.budgetTier || null,
      budgetBreakdown: raw.budgetBreakdown && typeof raw.budgetBreakdown === "object" ? raw.budgetBreakdown : null,
      plannerInputs: raw.plannerInputs && typeof raw.plannerInputs === "object" ? raw.plannerInputs : null,
      // Stage 4A & 4B Route & Transport Segments:
      routeStops: Array.isArray(raw.routeStops) ? raw.routeStops : [],
      routeSegments: Array.isArray(raw.routeSegments) ? raw.routeSegments : [],
      // Reserved fields for upcoming stages:
      members: Array.isArray(raw.members) ? raw.members : [],
      invitations: Array.isArray(raw.invitations) ? raw.invitations : [],
      expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
      settlements: Array.isArray(raw.settlements) ? raw.settlements : [],
    };
  }

  function writeTrips(list) {
    try {
      global.localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(list));
    } catch (_err) {
      memoryFallback = list.slice();
    }
  }

  TripSplit.getAllTrips = function () {
    try {
      const raw = global.localStorage.getItem(TRIPS_STORAGE_KEY);
      if (raw === null) {
        const legacyRaw = global.localStorage.getItem(LEGACY_STAGE2_KEY);
        if (legacyRaw) {
          const legacyParsed = JSON.parse(legacyRaw);
          if (Array.isArray(legacyParsed)) {
            const migrated = legacyParsed.map(sanitizeTrip).filter(Boolean);
            writeTrips(migrated);
            return migrated;
          }
        }
        return [];
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.map(sanitizeTrip).filter(Boolean);
    } catch (_err) {
      return memoryFallback.slice();
    }
  };

  TripSplit.readDrafts = TripSplit.getAllTrips;

  TripSplit.getTripById = function (tripId) {
    if (!tripId) return null;
    return TripSplit.getAllTrips().find((t) => t.id === tripId) || null;
  };

  TripSplit.saveTripDraft = function (tripInput) {
    const now = new Date().toISOString();
    const allTrips = TripSplit.getAllTrips();

    const newTrip = sanitizeTrip(
      Object.assign({}, tripInput, {
        id: tripInput.id || generateUniqueId(),
        status: "saved",
        createdAt: tripInput.createdAt || now,
        updatedAt: now,
      })
    );

    const remaining = allTrips.filter((t) => t.id !== newTrip.id);
    remaining.unshift(newTrip);
    writeTrips(remaining);

    return newTrip;
  };

  TripSplit.updateTrip = function (tripId, updates) {
    const allTrips = TripSplit.getAllTrips();
    let updatedTrip = null;

    const nextList = allTrips.map((trip) => {
      if (trip.id !== tripId) return trip;
      updatedTrip = sanitizeTrip(
        Object.assign({}, trip, updates, {
          id: trip.id,
          createdAt: trip.createdAt,
          updatedAt: new Date().toISOString(),
        })
      );
      return updatedTrip;
    });

    if (updatedTrip) {
      writeTrips(nextList);
    }
    return updatedTrip;
  };

  TripSplit.deleteTrip = function (tripId) {
    const nextList = TripSplit.getAllTrips().filter((t) => t.id !== tripId);
    writeTrips(nextList);
    return nextList;
  };

  TripSplit.getTripStatus = function (trip) {
    if (!trip || !trip.startDate || !trip.endDate) {
      return { key: "upcoming", label: "Upcoming" };
    }
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    const today = `${yyyy}-${mm}-${dd}`;

    if (today < trip.startDate) return { key: "upcoming", label: "Upcoming" };
    if (today > trip.endDate) return { key: "completed", label: "Completed" };
    return { key: "ongoing", label: "Ongoing" };
  };
})(window);