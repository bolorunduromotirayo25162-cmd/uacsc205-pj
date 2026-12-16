/* Animation patterns adapted from the reference site: reveal, header motion and pointer parallax. */
(() => {
  // Respect the user's operating-system preference for reduced motion.
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const header = document.querySelector(".site-header");
  const revealItems = document.querySelectorAll(
    ".section, .trust-strip, .food-card, .category-button, .offer-banner, .tracking-box, .contact-details > div",
  );

  if (!reducedMotion) {
    // Animate content only as it enters the viewport.
    revealItems.forEach((item, index) => {
      item.classList.add("motion-reveal");
      item.style.setProperty(
        "--motion-delay",
        `${Math.min(index % 6, 5) * 55}ms`,
      );
    });
    const observer = new IntersectionObserver(
      (entries, instance) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          instance.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px" },
    );
    revealItems.forEach((item) => observer.observe(item));

    // Add a small pointer-driven parallax translation to the hero visual.
    const hero = document.querySelector(".hero-visual");
    if (hero) {
      window.addEventListener(
        "pointermove",
        (event) => {
          const x = (event.clientX / window.innerWidth - 0.5) * -8;
          const y = (event.clientY / window.innerHeight - 0.5) * -6;
          hero.style.setProperty("--parallax-x", `${x}px`);
          hero.style.setProperty("--parallax-y", `${y}px`);
        },
        { passive: true },
      );
    }
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  // Hide the sticky header while scrolling down and reveal it while scrolling up.
  let previousScroll = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      if (!header) return;
      const currentScroll = window.scrollY;
      header.classList.toggle(
        "nav-hidden",
        currentScroll > previousScroll && currentScroll > 120,
      );
      header.classList.toggle("nav-scrolled", currentScroll > 30);
      previousScroll = currentScroll;
    },
    { passive: true },
  );
})();
