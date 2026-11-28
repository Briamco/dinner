import MongoStore from "connect-mongo";
import session from "express-session";
import { currentDbConfig, sessionConfig } from "./env.js";

export function createSessionMiddleware() {
  const options = {
    name: sessionConfig.cookieName,
    secret: sessionConfig.secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
      maxAge: sessionConfig.maxAgeMs,
    },
  };

  if (sessionConfig.store !== "memory") {
    options.store = MongoStore.create({
      mongoUrl: currentDbConfig.uri,
      collectionName: "sessions",
      ttl: Math.floor(sessionConfig.maxAgeMs / 1000),
    });
  }

  return session(options);
}
