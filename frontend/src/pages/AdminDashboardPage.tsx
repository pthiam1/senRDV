import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Card } from "../components/ui/Card";
import { adminApi } from "../api/adminApi";
import { catalogApi } from "../api/catalogApi";
import { useAuthStore } from "../stores/authStore";
import type { Service, Site, Slot, User } from "../types/models";

export function AdminDashboardPage() {
  const token = useAuthStore((state) => state.token);

  const [summary, setSummary] = useState<Record<string, unknown> | null>(null);
  const [agents, setAgents] = useState<User[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [message, setMessage] = useState("");

  const [agentName, setAgentName] = useState("Agent Administration");
  const [agentEmail, setAgentEmail] = useState("agent.admin@senrdv.sn");
  const [agentPassword, setAgentPassword] = useState("Passer123!");
  const [siteName, setSiteName] = useState("Mairie Nord");
  const [siteAddress, setSiteAddress] = useState("Dakar Nord");
  const [serviceName, setServiceName] = useState("Etat Civil");
  const [dailyLimit, setDailyLimit] = useState(70);
  const [selectedSiteId, setSelectedSiteId] = useState("");

  const [slotServiceId, setSlotServiceId] = useState("");
  const [slotStart, setSlotStart] = useState("");
  const [slotEnd, setSlotEnd] = useState("");
  const [slotCapacity, setSlotCapacity] = useState(20);

  const loadData = async () => {
    try {
      const [summaryData, agentsData, siteData, serviceData, slotData] = await Promise.all([
        adminApi.summary(token),
        adminApi.listAgents(token),
        catalogApi.getSites(),
        catalogApi.getServices(),
        catalogApi.getSlots(),
      ]);
      setSummary(summaryData);
      setAgents(agentsData);
      setSites(siteData);
      setServices(serviceData);
      setSlots(slotData);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur chargement admin");
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const createAgent = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminApi.createAgent(token, { fullName: agentName, email: agentEmail, password: agentPassword });
      setMessage("Agent créé");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création agent");
    }
  };

  const createSite = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminApi.createSite(token, { name: siteName, address: siteAddress });
      setMessage("Site créé");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création site");
    }
  };

  const createService = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminApi.createService(token, {
        name: serviceName,
        dailyLimit,
        siteId: selectedSiteId || undefined,
      });
      setMessage("Service créé");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création service");
    }
  };

  const createSlot = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await adminApi.createSlot(token, {
        siteId: selectedSiteId,
        serviceId: slotServiceId,
        startAt: slotStart,
        endAt: slotEnd,
        capacity: slotCapacity,
      });
      setMessage("Créneau créé");
      await loadData();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erreur création créneau");
    }
  };

  return (
    <>
      <Card title="Dashboard administration">
        <div className="actions">
          <button onClick={() => void loadData()}>Rafraîchir statistiques</button>
          <a href={adminApi.exportCsvUrl()} target="_blank" rel="noreferrer">Export PDF/Excel (CSV)</a>
        </div>
        {summary && <pre className="json-preview">{JSON.stringify(summary, null, 2)}</pre>}
      </Card>

      <Card title="Gestion des agents">
        <form onSubmit={createAgent} className="form-grid inline-form">
          <input value={agentName} onChange={(event) => setAgentName(event.target.value)} placeholder="Nom agent" required />
          <input value={agentEmail} onChange={(event) => setAgentEmail(event.target.value)} placeholder="Email agent" required />
          <input value={agentPassword} onChange={(event) => setAgentPassword(event.target.value)} placeholder="Mot de passe" required />
          <button type="submit">Créer agent</button>
        </form>
        <ul className="list">
          {agents.map((agent) => (
            <li key={agent.id}>{agent.fullName} — {agent.email}</li>
          ))}
        </ul>
      </Card>

      <Card title="Gestion des sites, services et créneaux">
        <form onSubmit={createSite} className="form-grid inline-form">
          <input value={siteName} onChange={(event) => setSiteName(event.target.value)} placeholder="Nom site" required />
          <input value={siteAddress} onChange={(event) => setSiteAddress(event.target.value)} placeholder="Adresse" />
          <button type="submit">Créer site</button>
        </form>

        <form onSubmit={createService} className="form-grid inline-form">
          <select value={selectedSiteId} onChange={(event) => setSelectedSiteId(event.target.value)} required>
            <option value="">Choisir site</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>{site.name}</option>
            ))}
          </select>
          <input value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Nom service" required />
          <input type="number" value={dailyLimit} onChange={(event) => setDailyLimit(Number(event.target.value))} required />
          <button type="submit">Créer service</button>
        </form>

        <form onSubmit={createSlot} className="form-grid inline-form">
          <select value={slotServiceId} onChange={(event) => setSlotServiceId(event.target.value)} required>
            <option value="">Service créneau</option>
            {services.map((service) => (
              <option key={service.id} value={service.id}>{service.name}</option>
            ))}
          </select>
          <input type="datetime-local" value={slotStart} onChange={(event) => setSlotStart(event.target.value)} required />
          <input type="datetime-local" value={slotEnd} onChange={(event) => setSlotEnd(event.target.value)} required />
          <input type="number" value={slotCapacity} onChange={(event) => setSlotCapacity(Number(event.target.value))} required />
          <button type="submit">Créer créneau</button>
        </form>

        <div className="inline-row">
          <strong>Services configurés:</strong>
          <span>{services.length}</span>
          <strong>Créneaux configurés:</strong>
          <span>{slots.length}</span>
        </div>
      </Card>

      {message && <p className="message">{message}</p>}
    </>
  );
}
