export function localsMiddleware(req, res, next) {
  res.locals.currentPath = req.path.replace(/\/$/, "") || "/";
  res.locals.currentYear = new Date().getFullYear();
  res.locals.currentUser = req.session?.user || null;
  res.locals.appName = "AppCenar";

  if (req.session?.flash) {
    res.locals.message = req.session.flash.message || null;
    res.locals.error = req.session.flash.error || null;
    delete req.session.flash;
  }

  next();
}
