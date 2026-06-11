import cors from "cors";
import express from "express";
import { createHandler } from "graphql-http/lib/use/express";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { router } from "./routes";
import { errorHandler } from "./middlewares/error";
import { notFoundHandler } from "./middlewares/not-found";
import { buildGraphQLContext } from "./graphql/context";
import { root, schema } from "./graphql/schema";
import { swaggerSpec } from "./docs/swagger";

export const app = express();

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (_req, res) => {
	res.json({ status: "ok", service: "senrdv-backend", timestamp: new Date().toISOString() });
});

app.get("/favicon.ico", (_req, res) => {
	res.status(204).end();
});

app.get("/docs.json", (_req, res) => {
	res.json(swaggerSpec);
});

app.use("/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/api/v1", router);
app.get("/graphql", (req, res, next) => {
	if (typeof req.query.query === "string" && req.query.query.trim().length > 0) {
		return next();
	}

	res.status(200).send(
		"GraphQL endpoint actif. Utilisez une requête POST JSON sur /graphql, ex: { \"query\": \"{ health }\" }."
	);
});
app.all(
	"/graphql",
	createHandler({
		schema,
		rootValue: root,
		context: (req) => {
			const authHeader = req.raw.headers.authorization;
			return buildGraphQLContext(authHeader);
		}
	})
);
app.use(notFoundHandler);
app.use(errorHandler);
