/**
 * TripSplit — Stage 2 Deterministic Smart Budget Planner
 * Produces rough, transparent planning estimates in code (no LLMs, no fake live prices).
 * All suggested amounts remain editable by the user.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const DISTANCE_TRANSPORT_INR = {
    nearby: 1200,
    short: 3800,
    long: 9500,
    international: 46000,
  };

  const EXPERIENCE_DAILY_INR = {
    budget: { accommodation: 900, food: 600, activities: 450, transportMult: 0.75 },
    comfortable: { accommodation: 2300, food: 1300, activities: 1000, transportMult: 1.0 },
    premium: { accommodation: 5400, food: 2700, activities: 2200, transportMult: 1.5 },
  };

  function roundToCleanStep(value, currencyCode) {
    if (currencyCode === "INR") {
      return Math.max(500, Math.round(value / 500) * 500);
    }
    return Math.max(10, Math.round(value / 10) * 10);
  }

  function convertFromInr(inrAmount, currencyCode) {
    const info = TripSplit.CURRENCIES[currencyCode] || TripSplit.CURRENCIES.INR;
    return roundToCleanStep(inrAmount * info.perInr, info.code);
  }

  function buildTierBreakdown(baseInr, scale, currencyCode) {
    const transport = convertFromInr(baseInr.transport * scale, currencyCode);
    const accommodation = convertFromInr(baseInr.accommodation * scale, currencyCode);
    const food = convertFromInr(baseInr.food * scale, currencyCode);
    const activities = convertFromInr(baseInr.activities * scale, currencyCode);
    const total = transport + accommodation + food + activities;

    return {
      transport,
      accommodation,
      food,
      activities,
      total,
      rangeMin: roundToCleanStep(total * 0.9, currencyCode),
      rangeMax: roundToCleanStep(total * 1.12, currencyCode),
    };
  }

  TripSplit.calculateSmartBudget = function (inputs) {
    const days = Math.max(1, Math.min(90, Number(inputs.days) || 3));
    const travellers = Math.max(1, Math.min(50, Number(inputs.travellers) || 2));
    const nights = days > 1 ? days - 1 : 0;
    const distanceKey = inputs.distance || "short";
    const experienceKey = inputs.experience || "comfortable";
    const vacationTypes = Array.isArray(inputs.vacationTypes) ? inputs.vacationTypes : [];
    const currency = TripSplit.CURRENCIES[inputs.currency] ? inputs.currency : "INR";

    const exp = EXPERIENCE_DAILY_INR[experienceKey] || EXPERIENCE_DAILY_INR.comfortable;

    // Transport estimate per person
    let transportPerPersonInr = DISTANCE_TRANSPORT_INR[distanceKey] || DISTANCE_TRANSPORT_INR.short;
    const customDistanceKm = Number(inputs.preferredDistanceKm);
    if (inputs.useDistanceInstead && customDistanceKm > 0) {
      transportPerPersonInr = Math.max(800, customDistanceKm * 7.5);
    }
    transportPerPersonInr *= exp.transportMult;

    // Vacation-style multipliers
    let stayMult = 1;
    let foodMult = 1;
    let activityMult = 1;

    if (vacationTypes.includes("luxury")) {
      stayMult *= 1.35;
      foodMult *= 1.25;
      activityMult *= 1.3;
    }
    if (vacationTypes.includes("backpacking")) {
      stayMult *= 0.72;
      foodMult *= 0.85;
    }
    if (vacationTypes.includes("adventure")) {
      activityMult *= 1.3;
    }
    if (vacationTypes.includes("food-shopping")) {
      foodMult *= 1.25;
      activityMult *= 1.2;
    }
    if (vacationTypes.includes("mountains") || vacationTypes.includes("beach")) {
      activityMult *= 1.1;
    }

    // Group sharing reduces accommodation cost slightly per person for 2+ travellers
    const sharingFactor = travellers >= 2 ? 0.85 : 1;

    const baseInr = {
      transport: transportPerPersonInr * travellers,
      accommodation: nights * exp.accommodation * stayMult * travellers * sharingFactor,
      food: days * exp.food * foodMult * travellers,
      activities: days * exp.activities * activityMult * travellers,
    };

    // Ensure at least modest accommodation allowance for 1-day comfort/premium rest stops
    if (nights === 0 && experienceKey !== "budget") {
      baseInr.accommodation = 800 * travellers;
    }

    return {
      currency,
      travellers,
      days,
      tiers: {
        lower: buildTierBreakdown(baseInr, 0.76, currency),
        recommended: buildTierBreakdown(baseInr, 1.0, currency),
        higher: buildTierBreakdown(baseInr, 1.38, currency),
      },
    };
  };
})(window);