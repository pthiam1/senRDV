import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import type { UserRole } from "../types/models";
import { useAuthStore } from "../stores/authStore";

type Props = {
  children: ReactNode;
  roles?: UserRole[];
};

export function ProtectedRoute({ children, roles }: Props) {
  const user = useAuthStore((state) => state.user);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
