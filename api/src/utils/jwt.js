import jwt from "jsonwebtoken";
import { jwtConfig } from "../config/env.js";

export function signAccessToken(payload) {
  const token = jwt.sign(payload, jwtConfig.secret, {
    expiresIn: jwtConfig.expiresIn,
  });
  const decoded = jwt.decode(token);
  const expiresAt = decoded?.exp
    ? new Date(decoded.exp * 1000).toISOString()
    : null;

  return { token, expiresAt };
}

export function verifyAccessToken(token) {
  return jwt.verify(token, jwtConfig.secret);
}
