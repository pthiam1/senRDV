import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Card } from "../components/ui/Card";
import { authApi } from "../api/authApi";
import { useAuthStore } from "../stores/authStore";

export function LoginPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((state) => state.setSession);

  const [email, setEmail] = useState("thiam-admin@senrdv.sn");
  const [password, setPassword] = useState("Passer123!");
  const [message, setMessage] = useState("");

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");

    try {
      const result = await authApi.login({ email, password });
      setSession(result.token, result.user);

      if (result.user.role === "ADMIN") navigate("/dashboard/admin");
      else if (result.user.role === "AGENT") navigate("/dashboard/agent");
      else navigate("/dashboard/citizen");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Échec de connexion");
    }
  };

  return (
    <Card title="Connexion">
      <form onSubmit={login} className="form-grid">
        <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" required />
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Mot de passe"
          required
        />
        <button type="submit">Se connecter</button>
      </form>
      {message && <p className="message">{message}</p>}
    </Card>
  );
}
