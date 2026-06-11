declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: "CITIZEN" | "AGENT" | "ADMIN";
        email: string;
      };
    }
  }
}

export {};
