import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Card } from "../components/ui/Card";
import { useAuthStore } from "../stores/authStore";
import { catalogApi } from "../api/catalogApi";
import { appointmentsApi } from "../api/appointmentsApi";
import type { Appointment, Service, Site, Slot } from "../types/models";

export function CitizenDashboardPage() {
  const token = useAuthStore((state) => state.token);

  const [sites, setSites] = useState<Site[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [message, setMessage] = useState("");

  const [siteId, setSiteId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [slotId, setSlotId] = useState("");
  const [appointmentAt, setAppointmentAt] = useState("");
  const [priority, setPriority] = useState<"NORMAL" | "VIP" | "URGENCY">("NORMAL");
  const [notes, setNotes] = useState("");

  const [rescheduleId, setRescheduleId] = useState("");
  const [rescheduleDate, setRescheduleDate] = useState("");

  const loadData = async () => {
    try {
      const [siteData, serviceData, slotData, appointmentData] = await Promise.all([
        catalogApi.getSites(),
        catalogApi.getServices(siteId || undefined),
        catalogApi.getSlots(siteId || undefined, serviceId || undefined),
        appointmentsApi.list(token),
      ]);

      setSites(siteData);
      setServices(serviceData);
      setSlots(slotData);
      setAppointments(appointmentData);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur chargement");
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const createAppointment = async (event: FormEvent) => {
    event.preventDefault();
    try {
      const result = await appointmentsApi.create(token, {
        serviceId,
        siteId: siteId || undefined,
        slotId: slotId || undefined,
        appointmentAt,
        priority,
        notes: notes || undefined,
      });
      setMessage(`${result.message} | QR: ${result.qrPayload}`);
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création");
    }
  };

  const cancelAppointment = async (appointmentId: string) => {
    try {
      await appointmentsApi.updateStatus(token, appointmentId, "CANCELLED");
      setMessage("Rendez-vous annulé");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur annulation");
    }
  };

  const rescheduleAppointment = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await appointmentsApi.reschedule(token, rescheduleId, rescheduleDate, slotId || undefined);
      setMessage("Rendez-vous modifié");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur replanification");
    }
  };

  return (
    <>
      <Card title="Dashboard citoyen">
        <p>Choix service, date/heure, modification, annulation et QR check-in.</p>
      </Card>

      <Card title="Nouveau rendez-vous">
        <form onSubmit={createAppointment} className="form-grid">
          <select value={siteId} onChange={(event) => setSiteId(event.target.value)} required>
            <option value="">Choisir site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>{site.name}</option>
            ))}
          </select>
          <select value={serviceId} onChange={(event) => setServiceId(event.target.value)} required>
            <option value="">Choisir service</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
          <select value={slotId} onChange={(event) => setSlotId(event.target.value)}>
            <option value="">Choisir créneau</option>
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>{new Date(slot.startAt).toLocaleString()}</option>
            ))}
          </select>
          <input type="datetime-local" value={appointmentAt} onChange={(event) => setAppointmentAt(event.target.value)} required />
          <select value={priority} onChange={(event) => setPriority(event.target.value as "NORMAL" | "VIP" | "URGENCY")}>
            <option value="NORMAL">Normal</option>
            <option value="VIP">VIP</option>
            <option value="URGENCY">Urgence</option>
          </select>
          <input value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Notes" />
          <button type="submit">Créer</button>
        </form>
      </Card>

      <Card title="Modifier un rendez-vous">
        <form onSubmit={rescheduleAppointment} className="form-grid inline-form">
          <input value={rescheduleId} onChange={(event) => setRescheduleId(event.target.value)} placeholder="ID rendez-vous" required />
          <input
            type="datetime-local"
            value={rescheduleDate}
            onChange={(event) => setRescheduleDate(event.target.value)}
            required
          />
          <button type="submit">Replanifier</button>
        </form>
      </Card>

      <Card title="Mes rendez-vous">
        <div className="actions">
          <button onClick={() => void loadData()}>Rafraîchir</button>
        </div>
        <ul className="list">
          {appointments.map((appointment) => (
            <li key={appointment.id}>
              <strong>{appointment.referenceCode}</strong> — {appointment.serviceName} — {appointment.status} — {appointment.priority}
              <div className="actions">
                <button onClick={() => void cancelAppointment(appointment.id)}>Annuler</button>
              </div>
            </li>
          ))}
        </ul>
        {message && <p className="message">{message}</p>}
      </Card>
    </>
  );
}
