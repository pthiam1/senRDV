import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Card } from "../components/ui/Card";
import { appointmentsApi } from "../api/appointmentsApi";
import { useAuthStore } from "../stores/authStore";
import type { Appointment } from "../types/models";

export function AgentDashboardPage() {
  const token = useAuthStore((state) => state.token);

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [checkInId, setCheckInId] = useState("");
  const [message, setMessage] = useState("");

  const loadAppointments = async () => {
    try {
      const data = await appointmentsApi.list(token);
      setAppointments(data);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur chargement");
    }
  };

  useEffect(() => {
    void loadAppointments();
  }, []);

  const checkIn = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await appointmentsApi.checkIn(token, checkInId);
      setMessage("Check-in validé");
      await loadAppointments();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur check-in");
    }
  };

  return (
    <>
      <Card title="Dashboard agent">
        <p>Gestion opérationnelle des rendez-vous et check-in QR.</p>
      </Card>

      <Card title="Check-in rendez-vous">
        <form onSubmit={checkIn} className="form-grid inline-form">
          <input value={checkInId} onChange={(event) => setCheckInId(event.target.value)} placeholder="ID rendez-vous" required />
          <button type="submit">Valider check-in</button>
        </form>
      </Card>

      <Card title="Liste des rendez-vous">
        <div className="actions">
          <button onClick={() => void loadAppointments()}>Rafraîchir</button>
        </div>
        <ul className="list">
          {appointments.map((appointment) => (
            <li key={appointment.id}>
              <strong>{appointment.referenceCode}</strong> — {appointment.serviceName} — {appointment.status} — {appointment.priority}
            </li>
          ))}
        </ul>
        {message && <p className="message">{message}</p>}
      </Card>
    </>
  );
}
