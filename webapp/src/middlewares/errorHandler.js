export function notFoundHandler(_req, res) {
  return res.status(404).render("404", {
    title: "Página no encontrada",
    message: "La página solicitada no existe.",
    error: "La página solicitada no existe.",
    backPath: "/",
  });
}

export function errorHandler(error, _req, res, next) {
  if (res.headersSent) return next(error);
  console.error(error);
  return res.status(500).render("500", {
    title: "Error interno",
    message: "No se pudo completar la solicitud. Inténtelo de nuevo.",
    error: "No se pudo completar la solicitud. Inténtelo de nuevo.",
    backPath: "/",
  });
}
