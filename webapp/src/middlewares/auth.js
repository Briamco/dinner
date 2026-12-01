import { USER_ROLES } from "../utils/constants.js";

const ROLE_HOME_PATHS = Object.freeze({
  [USER_ROLES.CLIENT.toLowerCase()]: "/client",
  [USER_ROLES.DELIVERY.toLowerCase()]: "/delivery",
  [USER_ROLES.COMMERCE.toLowerCase()]: "/commerce",
  [USER_ROLES.ADMIN.toLowerCase()]: "/admin",
});

export function getRoleHomePath(role) {
  const normalized = String(role || "").trim().toLowerCase();
  return ROLE_HOME_PATHS[normalized] || "/";
}

export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.redirect("/auth/login");
  }
  return next();
}

export function requireGuest(req, res, next) {
  if (req.session?.user) {
    return res.redirect(getRoleHomePath(req.session.user.role));
  }
  return next();
}

export function requireRole(...allowedRoles) {
  const normalizedRoles = allowedRoles.map((role) =>
    String(role).trim().toLowerCase(),
  );

  return (req, res, next) => {
    if (!req.session?.user) {
      return res.redirect("/auth/login");
    }

    const userRole = String(req.session.user.role || "").trim().toLowerCase();
    if (!normalizedRoles.includes(userRole)) {
      return res.status(403).render("403", {
        title: "Acceso denegado",
        message: "No tienes permisos para acceder a esta sección.",
        backPath: getRoleHomePath(userRole),
      });
    }

    return next();
  };
}
