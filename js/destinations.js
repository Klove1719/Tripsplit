/**
 * TripSplit — Stage 1 Indian Destination Photographs & Quotes
 * Includes mountains, beaches, historical cities, backwaters, nature, and lakes
 * with fallback image URLs and offline scenic artwork.
 */
(function (global) {
  const TripSplit = (global.TripSplit = global.TripSplit || {});

  TripSplit.DESTINATIONS = [
    {
      id: "manali",
      name: "Manali",
      category: "Mountains",
      quote: "My bank account said stay home. My heart booked the mountains.",
      imageUrl:
        "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1400&q=80",
      fallbackUrl:
        "https://images.unsplash.com/photo-1626714100232-cc5bb5952838?auto=format&fit=crop&w=1400&q=80",
      alt: "Snow-capped Himalayan peaks and evergreen valley in Manali, Himachal Pradesh",
      palette: ["#1D3557", "#4EA8E0", "#FAF7F2"],
    },
    {
      id: "goa",
      name: "Goa",
      category: "Beaches",
      quote: "Calories don't count when you're on vacation.",
      imageUrl:
        "https://images.unsplash.com/photo-1587922546307-776227941871?auto=format&fit=crop&w=1400&q=80",
      fallbackUrl:
        "https://images.unsplash.com/photo-1609169038317-1af7b0038c76?auto=format&fit=crop&w=1400&q=80",
      alt: "Warm golden sunset over palm trees and beach in Goa",
      palette: ["#162A4C", "#F47A38", "#FDE5CE"],
    },
    {
      id: "jaipur",
      name: "Jaipur",
      category: "Historical City",
      quote: "Getting lost is just an unplanned sightseeing tour.",
      imageUrl:
        "https://images.unsplash.com/photo-1598324789736-4861f89564a0?auto=format&fit=crop&w=1400&q=80",
      fallbackUrl:
        "https://images.unsplash.com/photo-1712648024400-a3dce39ceffc?auto=format&fit=crop&w=1400&q=80",
      alt: "Historic pink sandstone architecture in Jaipur, Rajasthan",
      palette: ["#7A2E3A", "#F47A38", "#FCE3DA"],
    },
    {
      id: "kerala",
      name: "Kerala",
      category: "Backwaters",
      quote: "Work can wait. The backwaters cannot.",
      imageUrl:
        "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=1400&q=80",
      fallbackUrl:
        "https://images.unsplash.com/photo-1783954873671-2b8f6df4c82d?auto=format&fit=crop&w=1400&q=80",
      alt: "Traditional houseboat gliding across calm palm-lined Kerala backwaters",
      palette: ["#164A3B", "#2E9E6B", "#DCF5E8"],
    },
    {
      id: "rishikesh",
      name: "Rishikesh",
      category: "Nature & River",
      quote: "Currently accepting donations for my travel fund.",
      imageUrl:
        "https://images.unsplash.com/photo-1603867106100-0d2039fc8757?auto=format&fit=crop&w=1400&q=80",
      fallbackUrl:
        "https://images.unsplash.com/photo-1718383538535-49ff3dd8c550?auto=format&fit=crop&w=1400&q=80",
      alt: "Emerald Ganga river flowing through forested hills in Rishikesh",
      palette: ["#162A4C", "#2E9E6B", "#CBE8F9"],
    },
    {
      id: "udaipur",
      name: "Udaipur",
      category: "Lakes & Heritage",
      quote: "I followed my heart, and it led me to a lakeside café.",
      imageUrl:
        "https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1400&q=80",
      fallbackUrl:
        "https://images.unsplash.com/photo-1676444490527-cf8f7894e9f0?auto=format&fit=crop&w=1400&q=80",
      alt: "Serene lakefront palaces and Aravalli hills in Udaipur, Rajasthan",
      palette: ["#162A4C", "#4EA8E0", "#F7E9D7"],
    },
  ];

  TripSplit.createFallbackArtwork = function (palette) {
    const [deep, mid, light] = palette || ["#162A4C", "#4EA8E0", "#FAF7F2"];
    return `
      <div class="carousel-fallback-art" style="background: linear-gradient(160deg, ${light} 0%, ${mid} 58%, ${deep} 100%);">
        <svg viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <circle cx="620" cy="110" r="56" fill="#FFFFFF" opacity="0.32" />
          <path d="M0 320 L190 190 L350 295 L540 165 L800 320 L800 450 L0 450 Z" fill="${deep}" opacity="0.44" />
          <path d="M0 365 Q200 325 400 365 T800 365 L800 450 L0 450 Z" fill="${deep}" opacity="0.72" />
        </svg>
      </div>
    `;
  };
})(window);