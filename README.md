# UniAbuja Restaurant

University of Abuja Restaurant is a responsive campus-food ordering website. It combines a branded Nigerian restaurant experience with a searchable menu, cart, checkout hand-off, customer accounts, order tracking, and a protected restaurant administration page.

The project is intentionally image-safe: food cards and brand sections use polished CSS visual treatments until the restaurant team adds approved menu photography through the admin tools.

## Project overview

### Intended users

- **Students, staff, and visitors:** browse meals, filter the menu, manage a cart, submit an order, and track an order reference.
- **Restaurant staff:** sign in at `/admin`, review orders and visitor activity, manage menu items, change availability, and upload local food images.
- **Future maintainers:** use the comments, section structure, and this guide to find the correct place for changes.

### Main features

- Responsive public restaurant landing page.
- Automatic food showcase hero with autoplay, arrows, indicators, keyboard controls, touch swipes, and reduced-motion support.
- University of Abuja emblem branding.
- Nigerian food catalog with administrator-managed prices and availability.
- Search, category filtering, and price sorting.
- Shopping cart with quantity controls and automatic totals.
- Pickup or campus-delivery checkout options.
- Firebase order and order-tracking records.
- WhatsApp order hand-off using the configured restaurant number.
- Firebase email/password customer accounts.
- Protected administrator authentication.
- Admin order, visitor, customer, food, price, and availability management.
- Optional local menu-image uploads with a 2 MB browser-side limit.
- Scroll reveals, header hide/show motion, pointer parallax, hover transitions, and reduced-motion support.
- Semantic landmarks, skip link, labelled forms, and an accessibility learning section.

## Technologies used

| Technology              | Purpose                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------ |
| HTML5                   | Semantic page structure, forms, landmarks, and accessible content.                         |
| CSS3                    | Branding, responsive layout, cards, drawer states, visual fallbacks, and animations.       |
| Modern JavaScript       | Menu rendering, cart behavior, validation, animation enhancements, and admin interactions. |
| Firebase App            | Initializes the existing Firebase project.                                                 |
| Firebase Authentication | Customer and administrator email/password sessions.                                        |
| Cloud Firestore         | Orders, order tracking, user profiles, and visitor activity.                               |
| Firebase Hosting        | Static hosting and the `/admin` rewrite.                                                   |
| WhatsApp link hand-off  | Opens a pre-filled order message; payment is not collected by this frontend.               |
| Browser localStorage    | Stores the editable menu, cart, and fallback local order state.                            |

Firebase 10.12.2 is loaded from the Google CDN, so this project does not currently use npm or a bundler.

## Folder and file structure

```text
uniabuja-restaurant 2/
├── index.html                 # Public customer website
├── admin.html                 # Admin login and dashboard shell
├── style.css                 # Main design system and responsive styles
├── brand.css                 # Emblem, image-safe visual fallbacks, and motion styles
├── script.js                 # Menu, cart, checkout, accounts, and tracking
├── admin.js                  # Admin auth, dashboard tabs, and management actions
├── admin-media.js            # Browser-local food image uploader
├── animation-upgrades.js     # Scroll reveal, header motion, and parallax
├── semantic-upgrades.js      # Accessible names and dynamic relationships
├── site-upgrades.js          # Small copy and navigation enhancements
├── firebase-client.js        # Shared Firebase initialization and exports
├── firestore.rules           # Firestore access and data validation rules
├── firestore.indexes.json    # Firestore composite-index configuration
├── firebase.json             # Hosting, rewrite, and Firestore configuration
├── assets/
│   ├── uniabuja-logo.jpg        # Current supplied University of Abuja logo
│   ├── restaurant-emblem.png    # Legacy asset retained for compatibility
│   └── university-of-abuja-royal-restaurant-emblem.jpg # Legacy asset
└── README.md                 # This guide
```

There is no `src/`, `dist/`, or `package.json` at present. The site is a static multi-page application served directly from the project root.

## How the website works

### Public page

1. `index.html` provides the semantic sections and empty containers for dynamic content.
2. `script.js` loads the catalog, renders cards, and attaches event listeners.
3. `localStorage` restores menu edits, cart lines, and fallback order records.
4. Firebase Authentication updates the customer account area.
5. Firestore receives visitor records, orders, and tracking documents.
6. The checkout action opens a pre-filled WhatsApp message after saving the shared order.
7. `semantic-upgrades.js` adds accessible labels after dynamic elements exist.
8. `animation-upgrades.js` observes sections and adds motion classes without changing layout.

### Admin page

1. Firebase Hosting rewrites `/admin` to `admin.html` using `firebase.json`.
2. `admin.js` first shows the login form.
3. Firebase Authentication signs the user in.
4. The script checks the signed-in email against the configured administrator email.
5. Firestore Rules independently enforce administrator permissions.
6. Dashboard tabs replace the panel content and then bind controls to the new elements.
7. The admin publishes menu edits to the shared Firestore `foods` collection and also caches them in browser localStorage for continuity when the network is unavailable.

### Data collections

- `orders`: customer order details and status.
- `orderTracking`: limited reference/status records for public tracking.
- `userProfiles`: customer email and profile timestamps.
- `siteVisits`: anonymous or signed-in visit metadata.
- `foods`: published menu items, prices, descriptions, availability, and optional image URLs.

## Local setup

### Requirements

- A modern browser.
- A local static server. Opening `index.html` directly works for much of the UI, but Firebase Auth/Analytics are more reliable over HTTP.
- A Firebase project with Email/Password Authentication and Cloud Firestore enabled if cloud features are required.
- Optional: Firebase CLI for local hosting and deployment.

### Option 1: Firebase CLI

```powershell
npm install -g firebase-tools
firebase login
firebase use uniabuja-restaurant
firebase serve
```

Open the local URL printed by Firebase. The admin route will be available at `/admin`.

### Option 2: another static server

Use any static server that serves the project root, for example VS Code Live Server. Do not move files into a different folder because `firebase.json` expects the root to be the hosting directory.

### Configuration

There are no `.env` variables in this version. Firebase browser configuration is in [firebase-client.js](./firebase-client.js). The project ID, authentication domain, and storage bucket must match the Firebase project being deployed.

Before production use, review the administrator email in [admin.js](./admin.js) and [firestore.rules](./firestore.rules). Keep the values consistent.

## Feature guide

| Feature            | Main implementation                                             | How to change it                                                                                                      |
| ------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Branding           | `brand.css`, `assets/uniabuja-logo.jpg`, `semantic-upgrades.js` | The supplied University of Abuja logo is used across public, admin, metadata, and branded visual sections.            |
| Menu catalog       | `script.js`, `admin.js`, Firestore `foods`                      | Manage published items in the admin Foods tab. The bundled catalog is a safe fallback when Firestore is unavailable.  |
| Images             | `admin-media.js`, `brand.css`                                   | Upload an approved image from the admin Foods tab, or provide an image URL. CSS visuals remain available without one. |
| Search/filter/sort | `script.js`                                                     | Update `categories`, item `category`, or the `renderMenu` filter logic.                                               |
| Cart               | `script.js`                                                     | `addToCart`, `changeQuantity`, `renderCart`, and `cartTotal` control the cart.                                        |
| Checkout           | `script.js`, `firebase-client.js`                               | Update the form fields, delivery policy, or WhatsApp number carefully.                                                |
| Authentication     | `script.js`, `admin.js`, `firebase-client.js`                   | Firebase Console controls providers; the scripts control UI behavior.                                                 |
| Orders/tracking    | `script.js`, `admin.js`, `firestore.rules`                      | Keep collection names, allowed status values, and field validation aligned.                                           |
| Hero showcase      | `index.html`, `script.js`, `brand.css`                          | Change carousel timing, featured-item selection, controls, and image presentation.                                    |
| Animations         | `animation-upgrades.js`, `brand.css`, `style.css`               | Adjust motion timing/classes while preserving reduced-motion rules.                                                   |
| Accessibility      | `semantic-upgrades.js`, HTML labels, skip link                  | Add accessible names when introducing new dynamic controls.                                                           |
| Colors/layout      | `style.css`, `brand.css`                                        | Edit the variables at the top of `style.css` first.                                                                   |

## Customization guide

### Add or edit a food

Edit the matching object in `script.js` and `admin.js`. Use:

```js
{
  id: "unique-id",
  name: "Food name",
  category: "Rice & Pasta",
  price: 2000,
  description: "Short plain-language description.",
  image: "",
  popular: false,
  available: true
}
```

Leave `image` empty when an approved food photograph is not yet available. The website will show its branded category visual instead. Do not reuse an ID.

### Replace the emblem

Replace `assets/uniabuja-logo.jpg` with an approved logo file, or update its references in `brand.css`, `admin.html`, `index.html`, and `semantic-upgrades.js`. Keep descriptive alternative text on any meaningful image.

### Change colors and typography

Edit the CSS variables at the beginning of `style.css`. The layout uses system fonts and Georgia for highlighted editorial text, so no font download is required.

### Add a section

Add semantic HTML inside `<main>` in `index.html`, give it a unique ID, add a navigation link if needed, and update `semantic-upgrades.js` if it needs an accessible section name. Use the shared `.section`, `.section-heading`, and `.soft-bg` classes to preserve the existing layout language.

## Deployment

```powershell
firebase login
firebase use uniabuja-restaurant
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

The Hosting rewrite in `firebase.json` maps `/admin` to `admin.html` without exposing an admin link in the public navigation. Authentication and Firestore rules must be deployed before using the dashboard in production.

The current checkout is a WhatsApp workflow, not a payment gateway. A real payment integration should be added as a separate backend feature with server-side verification and secrets; do not place payment secrets in browser JavaScript.

## Troubleshooting

### The page is blank or a module fails

Serve the project over HTTP instead of opening it with `file://`. Check the browser console and confirm that all files remain in the project root.

### Firebase says permission denied

Confirm the Firebase project selected by the browser config, deploy `firestore.rules`, and verify that Email/Password Authentication is enabled. Admin access requires the exact authorized email.

### `/admin` returns a 404

Use Firebase Hosting or another server that supports the rewrite in `firebase.json`. With a basic static server, open `/admin.html` directly.

### Food images are not visible

This is expected until an image is uploaded. Open the admin Foods tab, choose an image under 2 MB, and submit the food form. Browser-local data is cleared if site storage is cleared.

### A new food does not appear

Use a unique ID, check the selected category, clear an old `uaFoods` localStorage value if it contains stale data, and reload the page.

### Animations are not visible

The site intentionally disables motion when the operating system requests reduced motion. Otherwise, verify that `animation-upgrades.js`, `brand.css`, and `style.css` are all loaded.

## Quality checks

The project can be syntax-checked without a build step:

```powershell
node --check script.js
node --check admin.js
node --check admin-media.js
node --check animation-upgrades.js
node --check firebase-client.js
```

The HTML/CSS/JavaScript source has been formatted with Prettier. Keep formatting consistent when making future changes, and test the public page, `/admin`, cart controls, checkout validation, account actions, menu filtering, and mobile navigation after edits.
