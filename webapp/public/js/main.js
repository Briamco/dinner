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
