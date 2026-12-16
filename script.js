import {
  db,
  auth,
  analytics,
  logEvent,
  setUserId,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
} from "./firebase-client.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/*
 * Customer-facing application logic.
 * This file coordinates Firebase account/order features with the published menu,
 * cart, filtering, checkout, and tracking UI rendered by index.html.
 */
// Firebase updates this value whenever the visitor signs in or out.
let currentUser = null;
// Tracking must never interrupt the customer experience if Analytics is off.
const track = (name, params = {}) => {
  if (analytics) {
    try {
      logEvent(analytics, name, params);
    } catch {
      /* Analytics is optional during local development. */
    }
  }
};
// Synchronize account controls and the signed-in user's profile document.
onAuthStateChanged(auth, async (user) => {
  currentUser = user;
  if (analytics) {
    try {
      setUserId(analytics, user?.uid || null);
    } catch {
      /* Ignore unavailable analytics sessions. */
    }
  }
  const message = document.querySelector("#account-message");
  const signIn = document.querySelector("#account-sign-in");
  const signUp = document.querySelector("#account-sign-up");
  const signOutButton = document.querySelector("#account-sign-out");
  if (user) {
    try {
      await setDoc(
        doc(db, "userProfiles", user.uid),
        {
          email: user.email || "",
          displayName: user.displayName || user.email || "Restaurant customer",
          lastSeenAt: serverTimestamp(),
          createdAt: serverTimestamp(),
        },
        { merge: true },
      );
    } catch (error) {
      console.warn("Could not save user profile", error);
    }
    if (message) message.textContent = `Signed in as ${user.email}.`;
    if (signIn) signIn.hidden = true;
    if (signUp) signUp.hidden = true;
    if (signOutButton) signOutButton.hidden = false;
    track("login", { method: "password" });
  } else {
    if (message) message.textContent = "";
    if (signIn) signIn.hidden = false;
    if (signUp) signUp.hidden = false;
    if (signOutButton) signOutButton.hidden = true;
  }
});
document
  .querySelector("#account-form")
  ?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const message = document.querySelector("#account-message");
    try {
      const email = document.querySelector("#account-email").value.trim();
      const password = document.querySelector("#account-password").value;
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      message.textContent = "Unable to sign in. Check your email and password.";
    }
  });
document
  .querySelector("#account-sign-up")
  ?.addEventListener("click", async () => {
    const message = document.querySelector("#account-message");
    try {
      const email = document.querySelector("#account-email").value.trim();
      const password = document.querySelector("#account-password").value;
      if (!email || password.length < 6) {
        message.textContent =
          "Enter an email and a password of at least 6 characters.";
        return;
      }
      await createUserWithEmailAndPassword(auth, email, password);
      message.textContent = "Account created successfully.";
      track("sign_up", { method: "password" });
    } catch {
      message.textContent =
        "Unable to create this account. It may already exist.";
    }
  });
document
  .querySelector("#account-sign-out")
  ?.addEventListener("click", () => signOut(auth));
track("page_view", {
  page_title: document.title,
  page_location: window.location.href,
});
// Stable anonymous ID used to group repeat visits in the admin dashboard.
const visitorStorageKey = "uaVisitorId";
const visitorId =
  localStorage.getItem(visitorStorageKey) ||
  (crypto.randomUUID
    ? crypto.randomUUID()
    : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`);
localStorage.setItem(visitorStorageKey, visitorId);
setDoc(doc(db, "siteVisits", `${visitorId}-${Date.now()}`), {
  visitorId,
  userUid: currentUser?.uid || null,
  userEmail: currentUser?.email || null,
  path: window.location.pathname || "/",
  title: document.title.slice(0, 120),
  referrer: document.referrer.slice(0, 300),
  device: navigator.userAgent.slice(0, 180),
  createdAt: serverTimestamp(),
}).catch((error) => console.warn("Could not record visitor activity", error));
document.querySelector("#checkout-form")?.addEventListener(
  "submit",
  async (event) => {
    if (!cart.length) return;
    try {
      const form = new FormData(event.target);
      const message = createWhatsAppMessage(form);
      const reference =
        message.match(/UA-\d{6}/)?.[0] ||
        `UA-${Date.now().toString().slice(-6)}`;
      const orderRef = doc(collection(db, "orders"));
      const orderData = {
        reference,
        name: String(form.get("name") || ""),
        phone: String(form.get("phone") || ""),
        fulfilment: String(form.get("fulfilment") || ""),
        location:
          document.querySelector("#delivery-location").value.trim() ||
          "Restaurant pickup",
        total: cartTotal() + DELIVERY_FEE,
        items: cart.map((item) => ({ ...item })),
        status: "Order Received",
        createdAt: serverTimestamp(),
        ownerUid: currentUser?.uid || null,
      };
      const batch = writeBatch(db);
      batch.set(orderRef, orderData);
      batch.set(doc(db, "orderTracking", reference), {
        reference,
        status: "Order Received",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      track("purchase", {
        transaction_id: reference,
        value: cartTotal() + DELIVERY_FEE,
        currency: "NGN",
      });
    } catch (error) {
      console.warn("Could not save shared order", error);
    }
  },
  true,
);
const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  WHATSAPP_NUMBER = "2348164461093",
  DELIVERY_FEE = 0;
// Starter catalog. Each bundled image keeps the filename supplied by the restaurant.
const defaultFoods = [
  {
    id: "jollof",
    name: "Jollof Rice",
    category: "Rice & Pasta",
    price: 1800,
    description: "Smoky tomato rice with plantain.",
    image: "assets/food-images/Nigerian_Jollof_Rice.jpg",
    popular: true,
    available: true,
  },
  {
    id: "fried",
    name: "Fried Rice",
    category: "Rice & Pasta",
    price: 1900,
    description: "Colourful fried rice with vegetables.",
    image: "assets/food-images/Nigerian_Fried_Rice.jpg",
    popular: true,
    available: true,
  },
  {
    id: "spaghetti",
    name: "Spaghetti",
    category: "Rice & Pasta",
    price: 1700,
    description: "Seasoned spaghetti in rich sauce.",
    image: "assets/food-images/Spaghetti.jpg",
    popular: false,
    available: true,
  },
  {
    id: "egusi",
    name: "Egusi Soup & Eba",
    category: "Soups & Swallow",
    price: 2200,
    description: "A hearty Nigerian soup with eba.",
    image: "assets/food-images/Egusi_and_Eba.jpg",
    popular: true,
    available: true,
  },
  {
    id: "amala",
    name: "Amala & Ewedu",
    category: "Soups & Swallow",
    price: 2300,
    description: "Soft amala with classic soup.",
    image: "assets/food-images/Amala_and_Ewedu.jpg",
    popular: false,
    available: true,
  },
  {
    id: "chicken",
    name: "Chicken & Chips",
    category: "Fast Food",
    price: 2800,
    description: "Crispy chicken with golden chips.",
    image: "assets/food-images/Chicken_and_Chips.jpg",
    popular: true,
    available: true,
  },
  {
    id: "shawarma",
    name: "Chicken Shawarma",
    category: "Fast Food",
    price: 2500,
    description: "Loaded wrap with chicken and vegetables.",
    image: "assets/food-images/Chicken_Shawarma.jpg",
    popular: false,
    available: true,
  },
  {
    id: "meatpie",
    name: "Meat Pie",
    category: "Snacks",
    price: 800,
    description: "Flaky pastry with savoury filling.",
    image: "assets/food-images/Nigerian_Meat_Pie.jpg",
    popular: false,
    available: true,
  },
  {
    id: "zobo",
    name: "Zobo",
    category: "Drinks",
    price: 500,
    description: "Chilled hibiscus drink with ginger.",
    image: "assets/food-images/Zobo.jpg",
    popular: true,
    available: true,
  },
  {
    id: "breadegg",
    name: "Bread & Egg",
    category: "Breakfast",
    price: 1200,
    description: "Campus breakfast classic.",
    image: "assets/food-images/Bread_and_Egg.jpg",
    popular: false,
    available: true,
  },
];
// Nigerian dishes are grouped together so they are easy to customize.
const nigerianFoods = [
  {
    id: "ofada",
    name: "Ofada Rice & Ayamase",
    category: "Rice & Pasta",
    price: 2600,
    description: "Local rice with green pepper sauce and boiled egg.",
    image: "assets/food-images/Ofada_Rice_and_Ayamase.jpg",
    popular: true,
    available: true,
  },
  {
    id: "pepper-soup",
    name: "Catfish Pepper Soup",
    category: "Soups & Swallow",
    price: 2800,
    description: "Spiced catfish broth with scent leaf and peppers.",
    image: "assets/food-images/Catfish_Pepper_Soup.jpg",
    popular: true,
    available: true,
  },
  {
    id: "suya",
    name: "Beef Suya",
    category: "Fast Food",
    price: 2500,
    description: "Yaji-coated grilled beef with onions and tomatoes.",
    image: "assets/food-images/Beef_Suya.jpg",
    popular: true,
    available: true,
  },
  {
    id: "moi-moi",
    name: "Moi Moi",
    category: "Breakfast",
    price: 1000,
    description: "Steamed bean pudding with a soft, savoury finish.",
    image: "assets/food-images/Moi_Moi.jpg",
    popular: false,
    available: true,
  },
  {
    id: "akara",
    name: "Akara & Pap",
    category: "Breakfast",
    price: 1500,
    description: "Crisp bean fritters served with warm pap.",
    image: "assets/food-images/Akara_and_Pap.jpg",
    popular: false,
    available: true,
  },
  {
    id: "yam-porridge",
    name: "Yam Porridge",
    category: "Rice & Pasta",
    price: 2200,
    description: "Tender yam cooked in a rich tomato and palm-oil sauce.",
    image: "assets/food-images/Yam_Porridge.jpg",
    popular: false,
    available: true,
  },
  {
    id: "puff-puff",
    name: "Puff-Puff",
    category: "Snacks",
    price: 700,
    description: "Light, golden Nigerian dough bites.",
    image: "assets/food-images/Puff_Puff.jpg",
    popular: false,
    available: true,
  },
  {
    id: "chapman",
    name: "Chapman",
    category: "Drinks",
    price: 1200,
    description: "Chilled fruit drink with citrus and grenadine notes.",
    image: "assets/food-images/Chapman.jpg",
    popular: false,
    available: true,
  },
];
defaultFoods.push(...nigerianFoods);
// Read browser JSON safely and return a fallback if storage is unavailable.
const readStorage = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch (error) {
    console.warn(`Could not read ${key}`, error);
    return fallback;
  }
};
const localImageVersion = "20261216-3";
const refreshLocalImage = (image) => {
  if (!image || !image.includes("assets/food-images/")) return image || "";
  const [path] = image.split("?");
  return `${path}?v=${localImageVersion}`;
};
const currentImageForFood = (food) => {
  const bundled = defaultFoods.find((item) => item.id === food?.id);
  return refreshLocalImage(bundled?.image || food?.image || "");
};
// The menu and cart are local UI state; published menu data and submitted orders
// are also synchronized with Firebase when the connection is available.
let foods = readStorage("uaFoods", defaultFoods),
  cart = readStorage("uaCart", []),
  orders = readStorage("uaOrders", []);
if (!Array.isArray(foods) || !foods.length) foods = defaultFoods;
defaultFoods.forEach((item) => {
  const existing = foods.find((food) => food.id === item.id);
  if (!existing) foods.push(item);
  else existing.image = item.image || existing.image;
});
foods = foods.map((food) => ({
  ...food,
  image: currentImageForFood(food),
}));
if (!Array.isArray(cart)) cart = [];
if (!Array.isArray(orders)) orders = [];
cart = cart
  .filter((line) => line && foods.some((food) => food.id === line.id))
  .map((line) => ({
    ...line,
    quantity: Math.max(1, Number(line.quantity) || 1),
  }));
let activeCategory = "All";

// The hero carousel uses published menu items, so restaurant staff can change
// the featured meals from the same data source as the full menu.
const showcaseState = {
  index: 0,
  timer: null,
  resumeTimer: null,
  initialized: false,
  touchStartX: 0,
};

// Prefer popular available meals, then fill the carousel with other meals.
function getShowcaseFoods() {
  const available = foods.filter((food) => food.available !== false);
  const popular = available.filter((food) => food.popular);
  return [...popular, ...available.filter((food) => !food.popular)]
    .filter(
      (food, index, list) =>
        list.findIndex((item) => item.id === food.id) === index,
    )
    .slice(0, 5);
}

// Render slides and controls without adding a carousel dependency.
function renderShowcase() {
  const stage = $("#showcase-stage");
  const indicators = $("#showcase-indicators");
  if (!stage || !indicators) return;

  const slides = getShowcaseFoods();
  if (!slides.length) return;
  showcaseState.index = Math.min(showcaseState.index, slides.length - 1);

  stage.innerHTML = slides
    .map(
      (food, index) => `
        <article class="showcase-slide" data-slide="${index}" aria-hidden="${index !== showcaseState.index}">
          <div class="showcase-media ${food.image ? "has-image" : "category-visual"}" data-category="${esc(food.category)}">
            ${food.image ? `<img src="${esc(food.image)}" alt="${esc(food.name)}" loading="${index === 0 ? "eager" : "lazy"}" />` : `<span>${esc(food.category)}</span>`}
          </div>
          <div class="showcase-copy">
            <p class="showcase-kicker">Featured from the menu</p>
            <h2>${esc(food.name)}</h2>
            <p>${esc(food.description)}</p>
            <div class="showcase-meta">
              <strong>${money(food.price)}</strong>
              <button class="button light showcase-order" type="button" data-showcase-food="${esc(food.id)}">Order now <b>→</b></button>
            </div>
          </div>
        </article>`,
    )
    .join("");

  indicators.innerHTML = slides
    .map(
      (food, index) =>
        `<button class="showcase-dot" type="button" role="tab" aria-label="Show ${esc(food.name)}" aria-selected="${index === showcaseState.index}" data-showcase-index="${index}"></button>`,
    )
    .join("");

  if (!showcaseState.initialized) initializeShowcaseControls();
  updateShowcase();
  startShowcase();
}

// Show one slide, update accessibility state, and restart its entrance motion.
function updateShowcase() {
  $("#showcase-stage")
    ?.querySelectorAll(".showcase-slide")
    .forEach((slide, index) => {
      const active = index === showcaseState.index;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
  $("#showcase-indicators")
    ?.querySelectorAll(".showcase-dot")
    .forEach((dot, index) => {
      dot.classList.toggle("active", index === showcaseState.index);
      dot.setAttribute("aria-selected", String(index === showcaseState.index));
    });
}

function moveShowcase(step) {
  const total = getShowcaseFoods().length;
  if (total < 2) return;
  showcaseState.index = (showcaseState.index + step + total) % total;
  updateShowcase();
  pauseShowcase();
}

// Pause after interaction, then resume autoplay after a short quiet period.
function pauseShowcase() {
  clearInterval(showcaseState.timer);
  clearTimeout(showcaseState.resumeTimer);
  showcaseState.resumeTimer = setTimeout(startShowcase, 7000);
}

function startShowcase() {
  clearInterval(showcaseState.timer);
  clearTimeout(showcaseState.resumeTimer);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (getShowcaseFoods().length < 2) return;
  showcaseState.timer = setInterval(() => {
    showcaseState.index = (showcaseState.index + 1) % getShowcaseFoods().length;
    updateShowcase();
  }, 5000);
}

function initializeShowcaseControls() {
  const showcase = $("#food-showcase");
  if (!showcase) return;
  showcaseState.initialized = true;

  $("#showcase-previous").addEventListener("click", () => moveShowcase(-1));
  $("#showcase-next").addEventListener("click", () => moveShowcase(1));
  $("#showcase-indicators").addEventListener("click", (event) => {
    const dot = event.target.closest("[data-showcase-index]");
    if (!dot) return;
    showcaseState.index = Number(dot.dataset.showcaseIndex) || 0;
    updateShowcase();
    pauseShowcase();
  });
  $("#showcase-stage").addEventListener("click", (event) => {
    if (!event.target.closest(".showcase-order")) return;
    $("#menu").scrollIntoView({ behavior: "smooth" });
  });
  showcase.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") moveShowcase(-1);
    if (event.key === "ArrowRight") moveShowcase(1);
  });
  showcase.addEventListener("mouseenter", pauseShowcase);
  showcase.addEventListener("mouseleave", startShowcase);
  showcase.addEventListener(
    "touchstart",
    (event) => {
      showcaseState.touchStartX = event.changedTouches[0].clientX;
      pauseShowcase();
    },
    { passive: true },
  );
  showcase.addEventListener(
    "touchend",
    (event) => {
      const distance =
        event.changedTouches[0].clientX - showcaseState.touchStartX;
      if (Math.abs(distance) > 45) moveShowcase(distance > 0 ? -1 : 1);
    },
    { passive: true },
  );
}
const money = (n) => `₦${Number(n).toLocaleString("en-NG")}`;
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Persist menu, cart, and fallback order state between browser visits.
function save() {
  localStorage.setItem("uaFoods", JSON.stringify(foods));
  localStorage.setItem("uaCart", JSON.stringify(cart));
  localStorage.setItem("uaOrders", JSON.stringify(orders));
}
// Show a short, non-blocking status message.
function toast(message) {
  const node = $("#toast");
  if (!node) return;
  node.textContent = message;
  node.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove("show"), 2600);
}

// Prefer the published Firestore menu when the restaurant has created one.
// The bundled catalog remains a safe fallback while the collection is empty
// or temporarily unavailable.
async function loadSharedFoods() {
  try {
    const snapshot = await getDocs(collection(db, "foods"));
    if (!snapshot.empty) {
      foods = snapshot.docs.map((item) => {
        const published = { id: item.id, ...item.data() };
        const fallback = defaultFoods.find((food) => food.id === item.id);
        return {
          ...fallback,
          ...published,
          image: currentImageForFood({
            ...published,
            image: fallback?.image || published.image || "",
          }),
        };
      });
      save();
      renderCategories();
      renderMenu();
      renderPopular();
      renderCart();
      renderShowcase();
    }
  } catch (error) {
    console.warn("Could not load the published menu", error);
  }
}
$("#menu-toggle").addEventListener("click", () => {
  $("#main-nav").classList.toggle("open");
  $("#menu-toggle").setAttribute(
    "aria-expanded",
    $("#main-nav").classList.contains("open"),
  );
});
$$(".main-nav a").forEach((a) =>
  a.addEventListener("click", () => $("#main-nav").classList.remove("open")),
);
$("#theme-toggle").addEventListener("click", () => {
  document.body.classList.toggle("dark");
  localStorage.setItem(
    "uaTheme",
    document.body.classList.contains("dark") ? "dark" : "light",
  );
});
if (localStorage.getItem("uaTheme") === "dark")
  document.body.classList.add("dark");
$("#hero-order").addEventListener("click", () =>
  $("#menu").scrollIntoView({ behavior: "smooth" }),
);
// Category labels must match each food item's category field.
const categories = [
  ["All", "✦"],
  ["Rice & Pasta", "🍚"],
  ["Soups & Swallow", "🥣"],
  ["Fast Food", "🍔"],
  ["Snacks", "🥟"],
  ["Drinks", "🥤"],
  ["Breakfast", "🍳"],
];
// Draw category buttons in the discovery section and menu toolbar.
function renderCategories() {
  $("#category-row").innerHTML = categories
    .map(
      ([name, icon]) =>
        `<button class="category-button ${name === activeCategory ? "active" : ""}" data-category="${esc(name)}"><span>${icon}</span><small>${esc(name)}</small></button>`,
    )
    .join("");
  $("#filter-row").innerHTML = categories
    .map(
      ([name]) =>
        `<button class="filter-button ${name === activeCategory ? "active" : ""}" data-category="${esc(name)}">${esc(name)}</button>`,
    )
    .join("");
  $$("[data-category]").forEach((b) =>
    b.addEventListener("click", () => {
      activeCategory = b.dataset.category;
      renderCategories();
      renderMenu();
    }),
  );
}
// Build one accessible menu card with the supplied food photograph.
function foodCard(food) {
  const media = food.image ? `<img src="${esc(food.image)}" alt="${esc(food.name)}" loading="lazy" />` : `<span>${esc(food.category)}</span>`;
  return `<article class="food-card"><div class="food-image-wrap ${food.image ? "has-image" : ""}" data-category="${esc(food.category)}" aria-label="${esc(food.name)} visual">${media}${food.available ? "" : '<span class="unavailable">Currently unavailable</span>'}</div><div class="food-card-body"><small class="eyebrow">${esc(food.category)}</small><h3>${esc(food.name)}</h3><p>${esc(food.description)}</p><div class="food-meta"><strong class="price">${money(food.price)}</strong><button class="add-button" data-add="${esc(food.id)}" ${food.available ? "" : "disabled"}>${food.available ? "Add to cart" : "Unavailable"}</button></div></div></article>`;
}
function bindAddButtons() {
  ["#menu-grid", "#popular-grid"].forEach((selector) => {
    const grid = $(selector);
    if (!grid || grid.dataset.addButtonsBound === "true") return;
    grid.dataset.addButtonsBound = "true";
    grid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add]");
      if (!button || !grid.contains(button)) return;
      event.preventDefault();
      addToCart(button.dataset.add);
    });
  });
}
// Apply search, category, and price sorting before rendering the full catalog.
function renderMenu() {
  const search = $("#menu-search").value.toLowerCase();
  let list = foods.filter(
    (f) =>
      (activeCategory === "All" || f.category === activeCategory) &&
      (!search ||
        `${f.name} ${f.description} ${f.category}`
          .toLowerCase()
          .includes(search)),
  );
  const sort = $("#sort-menu").value;
  if (sort === "low") list.sort((a, b) => a.price - b.price);
  if (sort === "high") list.sort((a, b) => b.price - a.price);
  $("#menu-grid").innerHTML = list.map(foodCard).join("");
  $("#menu-empty").hidden = list.length > 0;
  bindAddButtons();
}
// Render the featured cards marked as popular.
function renderPopular() {
  $("#popular-grid").innerHTML = foods
    .filter((f) => f.popular)
    .slice(0, 3)
    .map(foodCard)
    .join("");
  bindAddButtons();
}
$("#menu-search").addEventListener("input", renderMenu);
$("#sort-menu").addEventListener("change", renderMenu);
// Calculate the subtotal from current prices and quantities.
function cartTotal() {
  return cart.reduce((sum, line) => {
    const food = foods.find((f) => f.id === line.id);
    return sum + (food ? food.price * line.quantity : 0);
  }, 0);
}
// Add one unit of a menu item to the cart.
function addToCart(id) {
  const item = cart.find((line) => line.id === id);
  if (item) item.quantity++;
  else cart.push({ id, quantity: 1 });
  save();
  renderCart();
  toast("Added to your cart");
}
// Change a cart line quantity and remove it when it reaches zero.
function changeQuantity(id, amount) {
  const item = cart.find((line) => line.id === id);
  if (!item) return;
  item.quantity += amount;
  if (item.quantity < 1) cart = cart.filter((line) => line.id !== id);
  save();
  renderCart();
}
// Keep the checkout summary synchronized with cart state.
function renderCheckoutSummary() {
  const lines = cart.filter((line) =>
    foods.some((food) => food.id === line.id),
  );
  $("#checkout-summary").innerHTML = lines.length
    ? lines
        .map((line) => {
          const f = foods.find((x) => x.id === line.id);
          return `<div class="summary-line"><span>${esc(f.name)}<small>Qty ${line.quantity}</small></span><strong>${money(f.price * line.quantity)}</strong></div>`;
        })
        .join("")
    : '<p class="fine-print">Your cart is empty. Add meals before checkout.</p>';
  $("#checkout-total").textContent = money(cartTotal() + DELIVERY_FEE);
}
// Draw cart lines, totals, quantity controls, and remove actions.
function renderCart() {
  $("#cart-count").textContent = cart.reduce(
    (sum, line) => sum + line.quantity,
    0,
  );
  $("#cart-items").innerHTML = cart.length
    ? cart
        .map((line) => {
          const f = foods.find((x) => x.id === line.id);
          return f
            ? `<div class="cart-line"><div class="cart-line-media" data-category="${esc(f.category)}" aria-hidden="true">${f.image ? `<img src="${esc(f.image)}" alt="" />` : ""}</div><div><strong>${esc(f.name)}</strong><small>${money(f.price)} each</small><div class="quantity"><button data-minus="${esc(f.id)}">−</button><span>${line.quantity}</span><button data-plus="${esc(f.id)}">+</button></div></div><div><span class="line-total">${money(f.price * line.quantity)}</span><button class="remove-item" data-remove="${esc(f.id)}">Remove</button></div></div>`
            : "";
        })
        .join("")
    : '<div class="cart-empty"><strong>🛒</strong><p>Your cart is empty.<br>Add a meal to get started.</p></div>';
  $("#cart-total").textContent = money(cartTotal());
  $$("[data-plus]").forEach((b) =>
    b.addEventListener("click", () => changeQuantity(b.dataset.plus, 1)),
  );
  $$("[data-minus]").forEach((b) =>
    b.addEventListener("click", () => changeQuantity(b.dataset.minus, -1)),
  );
  $$("[data-remove]").forEach((b) =>
    b.addEventListener("click", () => {
      cart = cart.filter((line) => line.id !== b.dataset.remove);
      save();
      renderCart();
      toast("Item removed");
    }),
  );
  renderCheckoutSummary();
}
// Open the drawer and expose its expanded state.
function openCart() {
  renderCart();
  $("#cart-drawer").classList.add("open");
  $("#drawer-overlay").classList.add("open");
  $("#cart-drawer").setAttribute("aria-hidden", "false");
}
// Close the drawer and hide it from assistive technology.
function closeCart() {
  $("#cart-drawer").classList.remove("open");
  $("#drawer-overlay").classList.remove("open");
  $("#cart-drawer").setAttribute("aria-hidden", "true");
}
$("#open-cart").addEventListener("click", openCart);
$("#close-cart").addEventListener("click", closeCart);
$("#drawer-overlay").addEventListener("click", closeCart);
$("#clear-cart").addEventListener("click", () => {
  if (cart.length && confirm("Clear every item from your cart?")) {
    cart = [];
    save();
    renderCart();
    toast("Cart cleared");
  }
});
$("#checkout-button").addEventListener("click", () => {
  closeCart();
  $("#checkout").scrollIntoView({ behavior: "smooth" });
});
// Show and require a location only for campus delivery.
function toggleDeliveryField() {
  const delivery =
    document.querySelector('input[name="fulfilment"]:checked')?.value ===
    "Campus delivery";
  $("#location-label").classList.toggle("hidden", !delivery);
  $("#delivery-location").required = delivery;
}
$$('input[name="fulfilment"]').forEach((radio) =>
  radio.addEventListener("change", toggleDeliveryField),
);
// Format the validated form and cart for the restaurant WhatsApp hand-off.
function createWhatsAppMessage(form) {
  const lines = cart
    .map((line) => {
      const f = foods.find((x) => x.id === line.id);
      return `${f.name} x${line.quantity} — ${money(f.price)} each — ${money(f.price * line.quantity)}`;
    })
    .join("\n");
  const address = $("#delivery-location").value.trim() || "Restaurant pickup";
  const subtotal = cartTotal();
  return `Hello UniAbuja Restaurant, I would like to place an order.\n\nCustomer name: ${form.get("name")}\nCustomer phone: ${form.get("phone")}\nFulfilment: ${form.get("fulfilment")}\nDelivery address: ${address}\n\nOrder items:\n${lines}\n\nSubtotal: ${money(subtotal)}\nDelivery fee: ${money(DELIVERY_FEE)}\nTotal: ${money(subtotal + DELIVERY_FEE)}\n\nPlease confirm my order. Welcome reference: UA-${Date.now().toString().slice(-6)}`;
}
$("#checkout-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!cart.length) {
    toast("Add a meal before placing an order");
    return;
  }
  const form = new FormData(event.target);
  const message = createWhatsAppMessage(form);
  const whatsappWindow = window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer",
  );
  if (!whatsappWindow) {
    toast("Please allow pop-ups to open WhatsApp. Your cart is still محفوظ.");
    return;
  }
  const reference =
    message.match(/UA-\d{6}/)?.[0] || `UA-${Date.now().toString().slice(-6)}`;
  orders.push({
    reference,
    name: form.get("name"),
    phone: form.get("phone"),
    fulfilment: form.get("fulfilment"),
    location: $("#delivery-location").value,
    total: cartTotal() + DELIVERY_FEE,
    items: cart.map((x) => ({ ...x })),
    status: "Order Received",
    created: new Date().toISOString(),
  });
  cart = [];
  save();
  renderCart();
  event.target.reset();
  toggleDeliveryField();
  $("#order-success").hidden = false;
  $("#order-success").innerHTML =
    `<strong>WhatsApp order started successfully.</strong><p>Reference <strong>${reference}</strong> · Please send the pre-filled WhatsApp message to complete your order.</p>`;
  $("#track-reference").value = reference;
  toast("WhatsApp opened with your order");
});
$("#track-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const ref = $("#track-reference").value.trim().toUpperCase();
  const result = $("#tracking-result");
  try {
    const tracking = await getDoc(doc(db, "orderTracking", ref));
    const order = tracking.exists()
      ? tracking.data()
      : orders.find((item) => item.reference === ref);
    if (!order) {
      result.innerHTML =
        '<span class="track-icon">?</span><h3>Order not found</h3><p>Check the tracking ID or place a WhatsApp order first.</p>';
      return;
    }
    const steps = [
      "Order Received",
      "Order Confirmed",
      "Preparing Your Meal",
      "Ready for Pickup",
      "Completed",
    ];
    const index = Math.max(0, steps.indexOf(order.status));
    result.innerHTML = `<span class="track-icon">✓</span><h3>${esc(order.reference)}</h3><p>${order.name ? `${esc(order.name)} · ` : ""}${order.fulfilment ? `${esc(order.fulfilment)} · ` : ""}${order.total ? money(order.total) : "Status updated"}</p><div class="status-steps">${steps.map((step, i) => `<div class="status-step ${i <= index ? "done" : ""}"><i></i>${step}</div>`).join("")}</div>`;
  } catch {
    result.innerHTML =
      '<span class="track-icon">!</span><h3>Tracking unavailable</h3><p>Please try again in a moment.</p>';
  }
});
// Send contact enquiries through the same monitored WhatsApp channel as orders.
$("#contact-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const message = [
    "Hello UniAbuja Restaurant, I have an enquiry.",
    "",
    `Name: ${form.get("name")}`,
    `Email: ${form.get("email")}`,
    `Phone: ${form.get("phone") || "Not provided"}`,
    "",
    `Message: ${form.get("message")}`,
  ].join("\n");
  const whatsappWindow = window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer",
  );
  if (!whatsappWindow) {
    toast("Please allow pop-ups to send your enquiry.");
    return;
  }
  event.target.reset();
  toast("WhatsApp opened with your enquiry.");
});
renderCategories();
renderMenu();
renderPopular();
renderCart();
renderShowcase();
toggleDeliveryField();
loadSharedFoods();
// Some desktop browsers block popups; fall back to the same tab without losing the cart.
