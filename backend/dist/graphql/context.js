"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildGraphQLContext = void 0;
const jwt_1 = require("../utils/jwt");
const buildGraphQLContext = (authHeader) => {
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return {};
    }
    const token = authHeader.slice("Bearer ".length).trim();
    try {
        const payload = (0, jwt_1.verifyAccessToken)(token);
        return {
            user: {
                id: payload.sub,
                role: payload.role,
                email: payload.email,
            },
        };
    }
    catch {
        return {};
    }
};
exports.buildGraphQLContext = buildGraphQLContext;
//# sourceMappingURL=context.js.map