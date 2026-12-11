import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { eventApi } from "../services/events.js";

function createCategory(name = "", quantity = 25) {
  return { key: crypto.randomUUID(), name, quantity };
}

function localDateTime(value) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export default function TicketSettingsPage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [tickets, setTickets] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.tickets(eventId, controller.signal);
        if (controller.signal.aborted) return;
        setEvent(result.event);
        setTickets(result.tickets ? {
          ...result.tickets,
          opensAt: localDateTime(result.tickets.opensAt),
          closesAt: localDateTime(result.tickets.closesAt),
        } : {
          categories: [createCategory("General")],
          maxRegistrations: 25,
          opensAt: "",
          closesAt: "",
        });
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [eventId]);

  function update(changes) {
    setTickets((current) => ({ ...current, ...changes }));
    setSaved(false);
    setError(null);
  }

  function editCategory(key, changes) {
    update({ categories: tickets.categories.map((category) => category.key === key ? { ...category, ...changes } : category) });
  }

  async function save(event) {
    event.preventDefault();
    setSaved(false);
    setError(null);

    const opensAt = new Date(tickets.opensAt);
    const closesAt = new Date(tickets.closesAt);

    if (!Number.isFinite(opensAt.getTime()) || !Number.isFinite(closesAt.getTime()) || closesAt <= opensAt) {
      setError(new Error("Registration must close after it opens."));
      return;
    }

    setPending(true);
    try {
      await eventApi.saveTickets(eventId, {
        categories: tickets.categories.map(({ name, quantity, key }) => ({ key, name, quantity: Number(quantity) })),
        maxRegistrations: Number(tickets.maxRegistrations),
        opensAt: opensAt.toISOString(),
        closesAt: closesAt.toISOString(),
      });
      setSaved(true);
    } catch (error) {
      setError(error);
    } finally {
      setPending(false);
    }
  }

  if (loadError) return <main className="shell"><Brand /><p role="alert">{loadError}</p><Link to="/dashboard">Back to dashboard</Link></main>;
  if (!tickets) return <main className="shell" role="status">Loading ticket settings…</main>;

  const categoryTotal = tickets.categories.reduce((sum, { quantity }) => sum + Number(quantity), 0);
  const capacity = Math.min(categoryTotal, Number(tickets.maxRegistrations));

  return (
    <main className="shell builder-shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>Ticket settings</h1>
      <p>{event.name}</p>
      <div className="builder-grid">
        <form onSubmit={save}>
          <fieldset disabled={pending}>
            <h2>Free ticket categories</h2>
            {tickets.categories.map((category, index) => (
              <div className="builder-section" key={category.key}>
                <label>Category name<input value={category.name} onChange={(e) => editCategory(category.key, { name: e.target.value })} maxLength={80} required /></label>
                <label>Quantity<input type="number" min="1" max="100000" step="1" value={category.quantity} onChange={(e) => editCategory(category.key, { quantity: e.target.value })} required /></label>
                <button type="button" aria-label={`Remove category ${index + 1}`} disabled={tickets.categories.length === 1} onClick={() => update({ categories: tickets.categories.filter(({ key }) => key !== category.key) })}>Remove</button>
              </div>
            ))}
            <button type="button" disabled={tickets.categories.length >= 20} onClick={() => update({ categories: [...tickets.categories, createCategory()] })}>Add category</button>
            <h2>Capacity and dates</h2>
            <label>Event-wide registration limit<input type="number" min="1" max="100000" step="1" value={tickets.maxRegistrations} onChange={(e) => update({ maxRegistrations: e.target.value })} required /></label>
            <div className="event-dates">
              <label>Registration opens<input type="datetime-local" value={tickets.opensAt} onChange={(e) => update({ opensAt: e.target.value })} required /></label>
              <label>Registration closes<input type="datetime-local" value={tickets.closesAt} onChange={(e) => update({ closesAt: e.target.value })} required /></label>
            </div>
            <small>Times use this device’s time zone.</small>
            <button type="submit">{pending ? "Saving…" : "Save ticket settings"}</button>
          </fieldset>
          {saved && <p role="status">Ticket settings saved.</p>}
          {error && <div role="alert" className="form-error">
            <p>{error.message}</p>
            {error.details?.map(({ field, message }, index) => <p key={`${field}-${index}`}>{message}</p>)}
          </div>}
        </form>
        <aside aria-label="Capacity summary">
          <h2>Capacity summary</h2>
          <div className="builder-section registration-preview">
            <span>Total tickets across categories: <strong>{categoryTotal.toLocaleString()}</strong></span>
            <span>Event-wide limit: <strong>{Number(tickets.maxRegistrations).toLocaleString()}</strong></span>
            <span>Maximum possible registrations: <strong>{capacity.toLocaleString()}</strong></span>
          </div>
        </aside>
      </div>
    </main>
  );
}
