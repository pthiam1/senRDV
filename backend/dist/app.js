"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.app = void 0;
const cors_1 = __importDefault(require("cors"));
const express_1 = __importDefault(require("express"));
const express_2 = require("graphql-http/lib/use/express");
const helmet_1 = __importDefault(require("helmet"));
const morgan_1 = __importDefault(require("morgan"));
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const routes_1 = require("./routes");
const error_1 = require("./middlewares/error");
const not_found_1 = require("./middlewares/not-found");
const context_1 = require("./graphql/context");
const schema_1 = require("./graphql/schema");
const swagger_1 = require("./docs/swagger");
exports.app = (0, express_1.default)();
exports.app.use((0, helmet_1.default)());
exports.app.use((0, cors_1.default)());
exports.app.use(express_1.default.json());
exports.app.use((0, morgan_1.default)("dev"));
exports.app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "senrdv-backend", timestamp: new Date().toISOString() });
});
exports.app.get("/favicon.ico", (_req, res) => {
    res.status(204).end();
});
exports.app.get("/docs.json", (_req, res) => {
    res.json(swagger_1.swaggerSpec);
});
exports.app.use("/docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.swaggerSpec));
exports.app.use("/api/v1", routes_1.router);
exports.app.get("/graphql", (req, res, next) => {
    if (typeof req.query.query === "string" && req.query.query.trim().length > 0) {
        return next();
    }
    res.status(200).send("GraphQL endpoint actif. Utilisez une requête POST JSON sur /graphql, ex: { \"query\": \"{ health }\" }.");
});
exports.app.all("/graphql", (0, express_2.createHandler)({
    schema: schema_1.schema,
    rootValue: schema_1.root,
    context: (req) => {
        const authHeader = req.raw.headers.authorization;
        return (0, context_1.buildGraphQLContext)(authHeader);
    }
}));
exports.app.use(not_found_1.notFoundHandler);
exports.app.use(error_1.errorHandler);
//# sourceMappingURL=app.js.map