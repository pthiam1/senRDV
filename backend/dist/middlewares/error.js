"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const zod_1 = require("zod");
const errors_1 = require("../lib/errors");
const errorHandler = (err, _req, res, _next) => {
    if (err instanceof zod_1.ZodError) {
        return res.status(400).json({
            message: "Erreur de validation",
            errors: err.issues,
        });
    }
    if (err instanceof errors_1.ApiError) {
        return res.status(err.statusCode).json({ message: err.message });
    }
    return res.status(500).json({ message: "Erreur interne du serveur" });
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=error.js.map