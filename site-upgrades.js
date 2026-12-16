(() => {
  // Keep live order and tracking copy consistent with the Firebase workflow.
  const checkoutCopy = document.querySelector(
    "#checkout .section-heading > p:not(.eyebrow)",
  );
  if (checkoutCopy)
    checkoutCopy.textContent =
      "Orders are now saved securely in Firebase so the restaurant team can manage them from any device.";
  const trackingCopy = document.querySelector(
    "#tracking .section-heading > p:not(.eyebrow)",
  );
  if (trackingCopy)
    trackingCopy.textContent =
      "Track your shared restaurant order using its reference number.";
  // Keep the account link out of the static HTML while preserving one nav list.
  const nav = document.querySelector("#main-nav");
  if (nav && !nav.querySelector('a[href="#account"]'))
    nav.insertAdjacentHTML("beforeend", '<a href="#account">Account</a>');
})();
