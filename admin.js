// The admin page reuses the same Firebase services as the public page.
import {
  auth,
  db,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  analytics,
  logEvent,
} from "./firebase-client.js";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  writeBatch,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// This email is checked both in the UI and in Firestore Rules.
const ADMIN_EMAIL = "bolorunduromotirayo25162@gmail.com";
const ORDER_STATUSES = [
  "Order Received",
  "Order Confirmed",
  "Preparing Your Meal",
  "Ready for Pickup",
  "Completed",
];
// Cache the main admin page regions so tab changes update only the panel.
const loginView = document.querySelector("#login-view");
const adminView = document.querySelector("#admin-view");
const loginError = document.querySelector("#login-error");
const forgotPassword = document.querySelector("#forgot-password");
const signOutButton = document.querySelector("#sign-out");
const panel = document.querySelector("#dashboard-panel");
const money = (value) => `₦${Number(value).toLocaleString("en-NG")}`;
const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
const formatDate = (value) =>
  value?.toDate
    ? value.toDate().toLocaleString("en-NG")
    : value
      ? new Date(value).toLocaleString("en-NG")
      : "—";
// Local starter catalog used when the admin has not customized menu data yet.
const defaultFoods = [
  { id: "jollof", name: "Jollof Rice", category: "Rice & Pasta", price: 1800, image: "assets/food-images/Nigerian_Jollof_Rice.jpg" },
  { id: "fried", name: "Fried Rice", category: "Rice & Pasta", price: 1900, image: "assets/food-images/Nigerian_Fried_Rice.jpg" },
  { id: "spaghetti", name: "Spaghetti", category: "Rice & Pasta", price: 1700, image: "assets/food-images/Spaghetti.jpg" },
  {
    id: "egusi",
    name: "Egusi Soup & Eba",
    category: "Soups & Swallow",
    price: 2200,
    image: "assets/food-images/Egusi_and_Eba.jpg",
  },
  {
    id: "amala",
    name: "Amala & Ewedu",
    category: "Soups & Swallow",
    price: 2300,
    image: "assets/food-images/Amala_and_Ewedu.jpg",
  },
  {
    id: "chicken",
    name: "Chicken & Chips",
    category: "Fast Food",
    price: 2800,
    image: "assets/food-images/Chicken_and_Chips.jpg",
  },
  {
    id: "shawarma",
    name: "Chicken Shawarma",
    category: "Fast Food",
    price: 2500,
    image: "assets/food-images/Chicken_Shawarma.jpg",
  },
  { id: "meatpie", name: "Meat Pie", category: "Snacks", price: 800, image: "assets/food-images/Nigerian_Meat_Pie.jpg" },
  { id: "zobo", name: "Zobo", category: "Drinks", price: 500, image: "assets/food-images/Zobo.jpg" },
  { id: "breadegg", name: "Bread & Egg", category: "Breakfast", price: 1200, image: "assets/food-images/Bread_and_Egg.jpg" },
].map((food) => ({
  ...food,
  description: "Prepared fresh to order.",
  image: food.image || "",
  popular: false,
  available: true,
}));
// Read administrator menu state without crashing on bad JSON.
const read = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
};
defaultFoods.push(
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
);
// Food edits are published to Firebase and cached locally as an offline fallback.
let foods = read("uaFoods", defaultFoods);
defaultFoods.forEach((item) => {
  const existing = foods.find((food) => food.id === item.id);
  if (!existing) foods.push(item);
  else if (!existing.image) existing.image = item.image;
});
let orders = [];
let users = [];
let visits = [];
if (!Array.isArray(foods) || !foods.length) foods = defaultFoods;
// Save menu changes immediately so the public menu can reuse them in this browser.
const saveFoods = () => localStorage.setItem("uaFoods", JSON.stringify(foods));
// Load the latest orders for the administrator's order table.
async function loadOrders() {
  const snapshot = await getDocs(
    query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(100)),
  );
  orders = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}
// Load customer profiles permitted by Firestore Rules.
async function loadUsers() {
  const snapshot = await getDocs(collection(db, "userProfiles"));
  users = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}
// Load recent anonymous and signed-in visitor activity.
async function loadVisits() {
  const snapshot = await getDocs(
    query(
      collection(db, "siteVisits"),
      orderBy("createdAt", "desc"),
      limit(200),
    ),
  );
  visits = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

// Load the shared menu so changes made by an administrator reach every device.
async function loadFoods() {
  const snapshot = await getDocs(collection(db, "foods"));
  if (!snapshot.empty) {
    foods = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    saveFoods();
  }
}

// Publish a menu item while retaining local state as an offline fallback.
async function publishFood(food) {
  try {
    await setDoc(doc(db, "foods", food.id), food);
  } catch {
    loginError.textContent =
      "The menu was saved on this device but could not be published.";
  }
}

async function removePublishedFood(id) {
  try {
    await deleteDoc(doc(db, "foods", id));
  } catch {
    loginError.textContent =
      "The menu changed locally but could not be updated online.";
  }
}

// Render one dashboard tab and attach its controls after its HTML is replaced.
function renderDashboard(tab = "overview") {
  document
    .querySelectorAll(".tab-button")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.tab === tab),
    );
  if (tab === "overview") {
    const available = foods.filter((food) => food.available).length;
    const sessions = new Set(
      visits.map((visit) => visit.visitorId).filter(Boolean),
    ).size;
    panel.innerHTML = `<div class="dashboard-stats"><div class="dash-stat"><strong>${foods.length}</strong><span>Total food items</span></div><div class="dash-stat"><strong>${available}</strong><span>Available meals</span></div><div class="dash-stat"><strong>${orders.length}</strong><span>Shared orders</span></div><div class="dash-stat"><strong>${sessions}</strong><span>Recent visitor sessions</span></div></div><p class="fine-print">Visitor data is based on visits recorded by this website. Signed-in visitors can be matched to customer accounts; anonymous visitors remain anonymous.</p>`;
    return;
  }
  if (tab === "visitors") {
    panel.innerHTML = visits.length
      ? `<table class="admin-table"><thead><tr><th>Visitor</th><th>Page</th><th>Device</th><th>Referrer</th><th>Last visit</th><th>Action</th></tr></thead><tbody>${visits.map((visit) => `<tr><td>${escapeHtml(visit.userEmail || (visit.userUid ? `Signed-in user ${visit.userUid.slice(0, 8)}` : `Anonymous ${String(visit.visitorId || "").slice(0, 8)}`))}</td><td>${escapeHtml(visit.path || "/")}</td><td>${escapeHtml(visit.device || "Unknown")}</td><td>${escapeHtml(visit.referrer || "Direct")}</td><td>${escapeHtml(formatDate(visit.createdAt))}</td><td><button class="admin-action delete" data-delete-visit="${escapeHtml(visit.id)}" type="button">Delete</button></td></tr>`).join("")}</tbody></table><p class="fine-print">Showing the latest ${visits.length} recorded visits. Deleted records cannot be recovered.</p>`
      : '<p class="fine-print">No visitor activity recorded yet.</p>';
    bindVisitControls();
    return;
  }
  if (tab === "foods") {
    panel.innerHTML = `<form class="admin-form" id="food-form"><input name="name" required placeholder="Food name"><input name="price" required type="number" min="0" placeholder="Price in ₦"><select name="category"><option>Rice & Pasta</option><option>Soups & Swallow</option><option>Fast Food</option><option>Snacks</option><option>Drinks</option><option>Breakfast</option></select><input name="description" placeholder="Short description"><input name="image" placeholder="Image URL (optional)"><button>Add food</button></form><table class="admin-table"><thead><tr><th>Food</th><th>Category</th><th>Price</th><th>Availability</th><th>Action</th></tr></thead><tbody>${foods.map((food) => `<tr><td>${escapeHtml(food.name)}</td><td>${escapeHtml(food.category)}</td><td><input data-price="${escapeHtml(food.id)}" type="number" value="${food.price}"></td><td><select data-availability="${escapeHtml(food.id)}"><option ${food.available ? "selected" : ""}>Available</option><option ${!food.available ? "selected" : ""}>Unavailable</option></select></td><td><button class="admin-action delete" data-delete-food="${escapeHtml(food.id)}" type="button">Delete</button></td></tr>`).join("")}</tbody></table><p class="fine-print">Published menu changes are shared through Firebase and cached locally for continuity.</p>`;
    bindFoodControls();
    return;
  }
  if (tab === "orders") {
    panel.innerHTML = orders.length
      ? `<table class="admin-table"><thead><tr><th>Tracking ID</th><th>Customer</th><th>Total</th><th>Status</th><th>Created</th><th>Action</th></tr></thead><tbody>${orders.map((order) => `<tr><td><strong>${escapeHtml(order.reference)}</strong></td><td>${escapeHtml(order.name)}<br><small>${escapeHtml(order.phone)}</small></td><td>${money(order.total)}</td><td><select data-order-status="${escapeHtml(order.id)}">${ORDER_STATUSES.map((status) => `<option ${status === order.status ? "selected" : ""}>${status}</option>`).join("")}</select></td><td>${escapeHtml(formatDate(order.createdAt))}</td><td><button class="admin-action delete" data-delete-order="${escapeHtml(order.id)}" type="button">Delete</button></td></tr>`).join("")}</tbody></table>`
      : '<p class="fine-print">No shared orders yet.</p>';
    bindOrderControls();
    return;
  }
  panel.innerHTML = users.length
    ? `<table class="admin-table"><thead><tr><th>Email</th><th>Name</th><th>Last seen</th><th>Action</th></tr></thead><tbody>${users.map((user) => `<tr><td>${escapeHtml(user.email)}</td><td>${escapeHtml(user.displayName)}</td><td>${escapeHtml(formatDate(user.lastSeenAt))}</td><td><button class="admin-action delete" data-delete-user="${escapeHtml(user.id)}" type="button">Delete profile</button></td></tr>`).join("")}</tbody></table><p class="fine-print">Deleting a profile removes its tracking profile; Firebase Authentication accounts must be removed from the Firebase Console.</p>`
    : '<p class="fine-print">No customer accounts yet.</p>';
  document.querySelectorAll("[data-delete-user]").forEach((button) =>
    button.addEventListener("click", async () => {
      if (!confirm("Delete this customer profile?")) return;
      await deleteDoc(doc(db, "userProfiles", button.dataset.deleteUser));
      await loadUsers();
      renderDashboard("users");
    }),
  );
}
// Connect add, delete, price, availability, and image controls for the food tab.
function bindFoodControls() {
  document.querySelector("#food-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.target);
    foods.push({
      id: `food-${Date.now()}`,
      name: data.get("name"),
      price: Number(data.get("price")),
      category: data.get("category"),
      description: data.get("description") || "A new menu item.",
      image: data.get("image") || defaultFoods[0].image,
      popular: false,
      available: true,
    });
    const newFood = foods[foods.length - 1];
    saveFoods();
    publishFood(newFood);
    renderDashboard("foods");
  });
  document.querySelectorAll("[data-delete-food]").forEach((button) =>
    button.addEventListener("click", () => {
      if (confirm("Delete this food item from the published menu?")) {
        foods = foods.filter((food) => food.id !== button.dataset.deleteFood);
        saveFoods();
        removePublishedFood(button.dataset.deleteFood);
        renderDashboard("foods");
      }
    }),
  );
  document.querySelectorAll("[data-price]").forEach((input) =>
    input.addEventListener("change", () => {
      const food = foods.find((item) => item.id === input.dataset.price);
      if (food) food.price = Number(input.value) || 0;
      saveFoods();
      if (food) publishFood(food);
    }),
  );
  document.querySelectorAll("[data-availability]").forEach((select) =>
    select.addEventListener("change", () => {
      const food = foods.find(
        (item) => item.id === select.dataset.availability,
      );
      if (food) food.available = select.value === "Available";
      saveFoods();
      if (food) publishFood(food);
    }),
  );
}
// Connect delete actions for visitor records.
function bindVisitControls() {
  document.querySelectorAll("[data-delete-visit]").forEach((button) =>
    button.addEventListener("click", async () => {
      if (!confirm("Delete this visitor record permanently?")) return;
      try {
        await deleteDoc(doc(db, "siteVisits", button.dataset.deleteVisit));
        await loadVisits();
        renderDashboard("visitors");
      } catch {
        loginError.textContent =
          "Could not delete this visitor record. Check Firebase permissions.";
      }
    }),
  );
}
// Connect order status changes and deletion actions.
function bindOrderControls() {
  document.querySelectorAll("[data-order-status]").forEach((select) =>
    select.addEventListener("change", async () => {
      const order = orders.find(
        (item) => item.id === select.dataset.orderStatus,
      );
      if (!order) return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, "orders", order.id), {
          status: select.value,
          updatedAt: serverTimestamp(),
        });
        batch.set(
          doc(db, "orderTracking", order.reference),
          {
            reference: order.reference,
            status: select.value,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
        await batch.commit();
        order.status = select.value;
      } catch {
        select.value = order.status;
        loginError.textContent =
          "Could not update this tracking status. Check Firebase permissions.";
      }
    }),
  );
  document.querySelectorAll("[data-delete-order]").forEach((button) =>
    button.addEventListener("click", async () => {
      if (!confirm("Delete this order permanently?")) return;
      await deleteDoc(doc(db, "orders", button.dataset.deleteOrder));
      await loadOrders();
      renderDashboard("orders");
    }),
  );
}
document.querySelectorAll(".tab-button").forEach((button) =>
  button.addEventListener("click", async () => {
    try {
      if (button.dataset.tab === "orders") await loadOrders();
      if (button.dataset.tab === "users") await loadUsers();
      if (button.dataset.tab === "visitors") await loadVisits();
      renderDashboard(button.dataset.tab);
    } catch {
      loginError.textContent =
        "Could not load dashboard data. Check Firestore rules and try again.";
    }
  }),
);
document
  .querySelector("#admin-login")
  .addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.textContent = "";
    const data = new FormData(event.target);
    const email = String(data.get("email")).trim().toLowerCase();
    try {
      if (email !== ADMIN_EMAIL) throw new Error("unauthorized");
      await signInWithEmailAndPassword(
        auth,
        email,
        String(data.get("password")),
      );
    } catch {
      loginError.textContent = "Unable to sign in with these credentials.";
    }
  });
forgotPassword.addEventListener("click", async () => {
  loginError.textContent = "";
  try {
    await sendPasswordResetEmail(auth, ADMIN_EMAIL);
    loginError.textContent = `Password reset email sent to ${ADMIN_EMAIL}.`;
  } catch {
    loginError.textContent = "Unable to send a password reset email.";
  }
});
signOutButton.addEventListener("click", () => signOut(auth));
onAuthStateChanged(auth, async (user) => {
  const authorized = user && user.email?.toLowerCase() === ADMIN_EMAIL;
  if (user && !authorized) {
    await signOut(auth);
    loginError.textContent =
      "This account is not authorized for restaurant administration.";
  }
  loginView.hidden = Boolean(authorized);
  adminView.hidden = !authorized;
  signOutButton.hidden = !authorized;
  if (authorized) {
    try {
      await Promise.all([loadFoods(), loadOrders(), loadUsers(), loadVisits()]);
      renderDashboard();
      if (analytics) logEvent(analytics, "admin_dashboard_view");
    } catch {
      loginError.textContent =
        "Signed in, but Firebase data could not be loaded.";
    }
  }
});
