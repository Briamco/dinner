const menuToggle = document.getElementById("mobile-menu-toggle");
const mainNav = document.getElementById("main-navigation");

if (menuToggle && mainNav) {
  menuToggle.addEventListener("click", () => {
    const isHidden = mainNav.classList.contains("hidden");
    mainNav.classList.toggle("hidden", !isHidden);
    menuToggle.setAttribute("aria-expanded", String(isHidden));
  });
}

const currentPath = window.location.pathname.replace(/\/$/, "") || "/";
document.querySelectorAll("#main-navigation a").forEach((link) => {
  const linkPath =
    new URL(link.href, window.location.origin).pathname.replace(/\/$/, "") || "/";
  if (
    linkPath === currentPath ||
    (linkPath !== "/" && currentPath.startsWith(`${linkPath}/`))
  ) {
    link.setAttribute("aria-current", "page");
  }
});

// Respaldo para imágenes rotas
document.querySelectorAll("img[data-fallback]").forEach((img) => {
  const fallback = () => {
    img.src = img.dataset.fallback;
  };
  img.addEventListener("error", fallback, { once: true });
  if (img.complete && img.naturalWidth === 0) fallback();
});

document.querySelectorAll(".file-dropzone").forEach((dropzone) => {
  const input = dropzone.querySelector('input[type="file"]');
  const preview = dropzone.querySelector(".file-preview");
  const copy = dropzone.querySelector(".file-dropzone-copy");
  if (!input || !preview) return;

  const showPreview = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    preview.src = URL.createObjectURL(file);
    preview.hidden = false;
    if (copy) copy.hidden = true;
  };

  input.addEventListener("change", () => showPreview(input.files[0]));
  ["dragenter", "dragover"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.add("is-dragging");
    });
  });
  ["dragleave", "drop"].forEach((eventName) => {
    dropzone.addEventListener(eventName, (event) => {
      event.preventDefault();
      dropzone.classList.remove("is-dragging");
    });
  });
  dropzone.addEventListener("drop", (event) => {
    const file = event.dataTransfer.files[0];
    if (!file) return;
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    showPreview(file);
  });
});
