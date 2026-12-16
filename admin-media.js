/* Local image uploader for menu items. Images stay in the browser until a shared media backend is connected. */
// The food form is created dynamically when the administrator opens the Foods
// tab, so this function can safely attach the picker after each render.
const attachImagePicker = () => {
  const form = document.querySelector("#food-form");
  if (!form || form.querySelector("#image-upload")) return;
  const picker = document.createElement("input");
  picker.id = "image-upload";
  picker.type = "file";
  picker.accept = "image/*";
  picker.setAttribute("aria-label", "Upload food image");
  picker.title = "Upload food image";
  // Convert the selected image to a data URL. This preserves the current
  // browser-local behavior without adding a new storage service.
  picker.addEventListener("change", () => {
    const file = picker.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      picker.value = "";
      alert("Please choose an image smaller than 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      const url = form.querySelector('input[name="image"]');
      if (url) url.value = String(reader.result);
    });
    reader.readAsDataURL(file);
  });
  form.append(picker);
};
// Watch the dashboard for the dynamically-created food form.
new MutationObserver(attachImagePicker).observe(
  document.querySelector("#dashboard-panel"),
  { childList: true, subtree: true },
);
attachImagePicker();
