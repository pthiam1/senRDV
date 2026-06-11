import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/ui/Card";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../stores/authStore";

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const register = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");

    try {
      const result = await authApi.register({
        fullName,
        email,
        password,
        phone: phone || undefined,
        role: "CITIZEN",
      });
      setSession(result.token, result.user);
      navigate("/dashboard/citizen");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création compte");
    }
  };

  return (
    <Card title="Créer un compte citoyen">
      <form onSubmit={register} className="form-grid">
        <input value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="Nom complet" required />
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" required />
        <input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Téléphone" />
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mot de passe"
          required
        />
        <button type="submit">Créer compte</button>
      </form>
      {message && <p className="message">{message}</p>}
    </Card>
  );
}
