import { Link, Outlet } from "react-router-dom";
import { useAuthStore } from "../stores/authStore";
import { ThemeSelector } from "../components/ui/ThemeSelector";
import { RoleBadge } from "../components/ui/RoleBadge";

export function AppLayout() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  return (
    <div className="container">
      <header className="header">
        <div>
          <h1>SenRDV</h1>
          <p>Plateforme commune - Admin / Agent / Citizen</p>
        </div>
        <div className="actions">
          <ThemeSelector />
          <Link to="/">Accueil</Link>
          {!user && <Link to="/login">Connexion</Link>}
          {!user && <Link to="/register">Créer compte</Link>}
          {user?.role === "CITIZEN" && <Link to="/dashboard/citizen">Espace citoyen</Link>}
          {user?.role === "AGENT" && <Link to="/dashboard/agent">Espace agent</Link>}
          {user?.role === "ADMIN" && <Link to="/dashboard/admin">Espace admin</Link>}
          {user && (
            <button onClick={logout}>
              Déconnexion {user.role && <RoleBadge role={user.role} />}
            </button>
          )}
        </div>
      </header>

      <Outlet />
    </div>
  );
}
