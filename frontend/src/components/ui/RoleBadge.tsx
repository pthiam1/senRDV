import type { UserRole } from "../../types/models";

export function RoleBadge({ role }: { role: UserRole }) {
  return <span className={`badge badge-${role.toLowerCase()}`}>{role}</span>;
}
