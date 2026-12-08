/**
 * TripSplit — Stage 1 Rotating Travel Photographs
 * Changes photo, destination name, and funny quote smoothly every 5.5 seconds.
 * Supports arrows, indicator pills, keyboard navigation, and mobile touch swipe.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  const ROTATE_INTERVAL_MS = 5500;

  TripSplit.initCarousel = function () {
    const destinations = TripSplit.DESTINATIONS || [];
    const carouselEl = document.getElementById("destination-carousel");
    const slidesContainer = document.getElementById("carousel-slides");
    const dotsContainer = document.getElementById("carousel-dots");
    const prevBtn = document.getElementById("carousel-prev");
    const nextBtn = document.getElementById("carousel-next");

    if (!carouselEl || !slidesContainer || !dotsContainer || destinations.length === 0) {
      return;
    }

    let currentIndex = 0;
    let timerId = null;
    let isPaused = false;

    slidesContainer.innerHTML = "";
    dotsContainer.innerHTML = "";

    const slideNodes = [];
    const dotNodes = [];

    destinations.forEach((place, index) => {
      const slide = document.createElement("article");
      slide.className = "carousel-slide" + (index === 0 ? " is-active" : "");
      slide.setAttribute("aria-hidden", index === 0 ? "false" : "true");

      const imageWrap = document.createElement("div");
      imageWrap.className = "carousel-image-wrap is-loading";

      const img = document.createElement("img");
      img.className = "carousel-img";
      img.src = place.imageUrl;
      img.alt = place.alt;
      img.loading = index === 0 ? "eager" : "lazy";
      img.decoding = "async";

      let triedFallback = false;

      img.addEventListener("load", () => {
        imageWrap.classList.remove("is-loading");
      });

      img.addEventListener("error", () => {
        if (!triedFallback && place.fallbackUrl) {
          triedFallback = true;
          img.src = place.fallbackUrl;
        } else {
          imageWrap.classList.remove("is-loading");
          imageWrap.innerHTML = TripSplit.createFallbackArtwork(place.palette);
        }
      });

      imageWrap.appendChild(img);

      const overlay = document.createElement("div");
      overlay.className = "carousel-overlay";
      overlay.innerHTML = `
        <div class="destination-header">
          <h2 class="destination-name">${place.name}</h2>
          <span class="destination-tag">${place.category}</span>
        </div>
        <p class="destination-quote">“${place.quote}”</p>
      `;

      slide.appendChild(imageWrap);
      slide.appendChild(overlay);
      slidesContainer.appendChild(slide);
      slideNodes.push(slide);

      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "carousel-dot" + (index === 0 ? " is-active" : "");
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-selected", index === 0 ? "true" : "false");
      dot.setAttribute("aria-label", `Show ${place.name}`);
      dot.addEventListener("click", () => {
        goToSlide(index, true);
      });

      dotsContainer.appendChild(dot);
      dotNodes.push(dot);
    });

    function goToSlide(target, resetTimer) {
      const total = destinations.length;
      const nextIndex = ((target % total) + total) % total;

      slideNodes[currentIndex].classList.remove("is-active");
      slideNodes[currentIndex].setAttribute("aria-hidden", "true");
      dotNodes[currentIndex].classList.remove("is-active");
      dotNodes[currentIndex].setAttribute("aria-selected", "false");

      currentIndex = nextIndex;

      slideNodes[currentIndex].classList.add("is-active");
      slideNodes[currentIndex].setAttribute("aria-hidden", "false");
      dotNodes[currentIndex].classList.add("is-active");
      dotNodes[currentIndex].setAttribute("aria-selected", "true");

      if (resetTimer) {
        restartAutoRotate();
      }
    }

    function startAutoRotate() {
      stopAutoRotate();
      if (isPaused) return;
      timerId = global.setInterval(() => {
        goToSlide(currentIndex + 1, false);
      }, ROTATE_INTERVAL_MS);
    }

    function stopAutoRotate() {
      if (timerId) {
        global.clearInterval(timerId);
        timerId = null;
      }
    }

    function restartAutoRotate() {
      stopAutoRotate();
      startAutoRotate();
    }

    if (prevBtn) {
      prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1, true));
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1, true));
    }

    carouselEl.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") goToSlide(currentIndex - 1, true);
      if (event.key === "ArrowRight") goToSlide(currentIndex + 1, true);
    });

    // Touch swipe for Android & mobile browsers
    let startX = 0;
    let startY = 0;

    carouselEl.addEventListener(
      "touchstart",
      (event) => {
        if (!event.touches || event.touches.length === 0) return;
        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        isPaused = true;
        stopAutoRotate();
      },
      { passive: true }
    );

    carouselEl.addEventListener(
      "touchend",
      (event) => {
        if (!event.changedTouches || event.changedTouches.length === 0) return;
        const dx = event.changedTouches[0].clientX - startX;
        const dy = event.changedTouches[0].clientY - startY;

        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
          goToSlide(dx < 0 ? currentIndex + 1 : currentIndex - 1, false);
        }

        isPaused = false;
        startAutoRotate();
      },
      { passive: true }
    );

    carouselEl.addEventListener("mouseenter", () => {
      isPaused = true;
      stopAutoRotate();
    });

    carouselEl.addEventListener("mouseleave", () => {
      isPaused = false;
      startAutoRotate();
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        stopAutoRotate();
      } else if (!isPaused) {
        startAutoRotate();
      }
    });

    startAutoRotate();
  };
})(window);