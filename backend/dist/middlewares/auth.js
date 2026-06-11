"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = exports.authenticate = void 0;
const errors_1 = require("../lib/errors");
const jwt_1 = require("../utils/jwt");
const authenticate = (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        return next(new errors_1.ApiError(401, "Token manquant"));
    }
    const token = authHeader.split(" ")[1];
    try {
        const payload = (0, jwt_1.verifyAccessToken)(token);
        req.user = {
            id: payload.sub,
            role: payload.role,
            email: payload.email,
        };
        next();
    }
    catch {
        next(new errors_1.ApiError(401, "Token invalide ou expiré"));
    }
};
exports.authenticate = authenticate;
const authorize = (...roles) => {
    return (req, _res, next) => {
        if (!req.user) {
            return next(new errors_1.ApiError(401, "Utilisateur non authentifié"));
        }
        if (!roles.includes(req.user.role)) {
            return next(new errors_1.ApiError(403, "Accès refusé"));
        }
        next();
    };
};
exports.authorize = authorize;
//# sourceMappingURL=auth.js.map