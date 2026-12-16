/*
 * Adds accessible names and relationships after the original visual markup is
 * loaded. The visual layout and existing element IDs remain unchanged.
 */
(() => {
  const labelSections = {
    categories: "Meal categories",
    popular: "Popular meals",
    offers: "Special offers",
    menu: "Full restaurant menu",
    checkout: "Checkout",
    tracking: "Order tracking",
    about: "About the restaurant",
    contact: "Contact the restaurant",
  };

  // Give major sections useful landmark names for screen-reader users.
  Object.entries(labelSections).forEach(([id, label]) => {
    const section = document.getElementById(id);
    if (section) section.setAttribute("aria-label", label);
  });

  const main = document.querySelector("main");
  if (main) main.setAttribute("aria-label", "UniAbuja Restaurant content");

  // The emblem is decorative beside the visible brand name.
  document.querySelectorAll(".brand-mark").forEach((mark) => {
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "";
    mark.style.backgroundImage = "url('assets/uniabuja-logo.jpg')";
    mark.style.backgroundSize = "cover";
    mark.style.backgroundPosition = "center";
  });

  // Turn the existing search label into a named search landmark.
  const search = document.getElementById("menu-search");
  if (search) {
    const searchForm = search.closest("label");
    if (searchForm) {
      const form = document.createElement("form");
      form.className = searchForm.className;
      form.setAttribute("role", "search");
      form.setAttribute("aria-label", "Search menu");
      searchForm.replaceWith(form);
      form.append(searchForm.querySelector(".sr-only"), search);
    }
  }

  // Menu cards are generated dynamically, so observe both grids after filters.
  ["popular-grid", "menu-grid"].forEach((id) => {
    const grid = document.getElementById(id);
    if (grid) {
      grid.setAttribute("role", "list");
      const markCards = () =>
        grid
          .querySelectorAll(".food-card")
          .forEach((card) => card.setAttribute("role", "listitem"));
      markCards();
      new MutationObserver(markCards).observe(grid, { childList: true });
    }
  });

  // Keep aria-hidden, inert, and the cart button state synchronized.
  const cart = document.getElementById("cart-drawer");
  const cartButton = document.getElementById("open-cart");
  if (cart && cartButton) {
    const syncCartState = () => {
      const open = cart.classList.contains("open");
      cart.setAttribute("aria-hidden", String(!open));
      cart.inert = !open;
      cartButton.setAttribute("aria-expanded", String(open));
    };
    new MutationObserver(syncCartState).observe(cart, {
      attributes: true,
      attributeFilter: ["class"],
    });
    syncCartState();
  }

  document
    .querySelectorAll(".contact-details > div")
    .forEach((item) => item.setAttribute("role", "group"));
  document
    .querySelectorAll(
      ".footer-grid > div:nth-child(2), .footer-grid > div:nth-child(3)",
    )
    .forEach((group) => group.setAttribute("role", "navigation"));
})();
