import { verifyAccessToken } from "../utils/jwt";

export type GraphQLUser = {
  id: string;
  role: "CITIZEN" | "AGENT" | "ADMIN";
  email: string;
};

export type GraphQLContext = {
  user?: GraphQLUser;
};

export const buildGraphQLContext = (authHeader?: string): GraphQLContext => {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return {};
  }

  const token = authHeader.slice("Bearer ".length).trim();

  try {
    const payload = verifyAccessToken(token);
    return {
      user: {
        id: payload.sub,
        role: payload.role,
        email: payload.email,
      },
    };
  } catch {
    return {};
  }
};
