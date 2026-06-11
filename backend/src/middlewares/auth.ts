import { NextFunction, Request, Response } from "express";
import { ApiError } from "../lib/errors";
import { verifyAccessToken } from "../utils/jwt";

export const authenticate = (req: Request, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    return next(new ApiError(401, "Token manquant"));
  }

  const token = authHeader.split(" ")[1];

  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      role: payload.role,
      email: payload.email,
    };
    next();
  } catch {
    next(new ApiError(401, "Token invalide ou expiré"));
  }
};

export const authorize = (...roles: Array<"CITIZEN" | "AGENT" | "ADMIN">) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new ApiError(401, "Utilisateur non authentifié"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "Accès refusé"));
    }

    next();
  };
};
