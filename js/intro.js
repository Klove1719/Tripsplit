/**
 * TripSplit — Stage 1 Full-Screen Intro Controller
 * Plays once (~2 seconds) when the website opens or refreshes,
 * then fades out and removes the intro screen completely from the DOM
 * before revealing the independent homepage screen.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const INTRO_HOLD_MS = 1850;
  const INTRO_FADE_MS = 350;

  TripSplit.runIntro = function () {
    const introEl = document.getElementById("intro-screen");
    const homepageEl = document.getElementById("homepage-screen");

    if (!homepageEl) return;

    if (!introEl) {
      homepageEl.hidden = false;
      homepageEl.classList.add("is-entered");
      return;
    }

    const prefersReducedMotion =
      global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const holdTime = prefersReducedMotion ? 500 : INTRO_HOLD_MS;

    global.setTimeout(() => {
      introEl.classList.add("is-exiting");

      global.setTimeout(() => {
        // Completely remove intro from the DOM so nothing remains behind or above
        if (introEl.parentNode) {
          introEl.parentNode.removeChild(introEl);
        }

        // Reveal the independent homepage screen
        homepageEl.hidden = false;
        global.scrollTo(0, 0);

        global.requestAnimationFrame(() => {
          homepageEl.classList.add("is-entered");
        });
      }, INTRO_FADE_MS);
    }, holdTime);
  };
})(window);