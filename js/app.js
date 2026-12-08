/**
 * TripSplit — Stage 1 through Stage 5A Bootstrap
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  TripSplit.stage = "5A";

  document.addEventListener("DOMContentLoaded", () => {
    // Stage 1
    TripSplit.runIntro();
    TripSplit.initCarousel();
    TripSplit.initModal();

    // Stage 2
    TripSplit.initTripOverview();
    TripSplit.initCreateTrip();

    // Stage 3
    TripSplit.initExplore();
    TripSplit.initMyTrips();

    // Stage 4
    TripSplit.initRoutePlanner();

    // Stage 5A
    TripSplit.initExpenses();
  });
})(window);