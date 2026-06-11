import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import { Card } from "../components/ui/Card";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../stores/authStore";

export function HomePage() {
  const setSession = useAuthStore((state) => state.setSession);
  const [fullName, setFullName] = useState("Nouveau Citoyen");
  const [email, setEmail] = useState("nouveau@senrdv.sn");
  const [password, setPassword] = useState("Passer123!");
  const [message, setMessage] = useState("");

  const quickRegister = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await authApi.register({
        fullName,
        email,
        password,
        role: "CITIZEN",
      });
      setSession(result.token, result.user);
      setMessage("Compte créé avec succès. Vous êtes connecté.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création compte");
    }
  };

  return (
    <>
      <Card>
        <div className="hero">
          <img src="/SenRDV.png" alt="Logo SenRDV" className="hero-logo" />
          <div>
            <h2>Bienvenue sur SenRDV</h2>
            <p>
              Réservation citoyenne, gestion agent et pilotage administratif multi-sites pour les communes et services publics.
            </p>
            <div className="actions">
              <Link to="/register">Créer un compte</Link>
              <Link to="/login">Se connecter</Link>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Création de compte rapide">
        <form onSubmit={quickRegister} className="form-grid">
          <input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nom complet" required />
          <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="Email" required />
          <input value={password} onChange={(event) => setPassword(event.target.value)} type="password" placeholder="Mot de passe" required />
          <button type="submit">Créer compte citoyen</button>
        </form>
        {message && <p className="message">{message}</p>}
      </Card>
    </>
  );
}
