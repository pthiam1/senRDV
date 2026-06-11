import { Link } from "react-router-dom";
import { Card } from "../components/ui/Card";

export function NotFoundPage() {
  return (
    <Card title="Page introuvable">
      <p>La ressource demandée n'existe pas.</p>
      <Link to="/">Retour accueil</Link>
    </Card>
  );
}
