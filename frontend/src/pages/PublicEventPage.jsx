import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import EventLanding from "../components/EventLanding.jsx";
import RegistrationFields from "../components/RegistrationFields.jsx";
import { eventApi } from "../services/events.js";

const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function PublicEventPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.publicEvent(slug, controller.signal);
        if (!controller.signal.aborted) setEvent(result.event);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [slug]);

  async function register(submitEvent) {
    submitEvent.preventDefault();
    const data = new FormData(submitEvent.currentTarget);
    const answers = Object.fromEntries(event.registrationFields.map(({ key, type }) => [
      key, type === "checkbox" ? data.getAll(key) : data.get(key) ?? "",
    ]));

    setError(null);
    setPending(true);
    try {
      const { registration } = await eventApi.register(slug, { ticketKey: data.get("ticketKey"), answers });
      setConfirmation(registration);
    } catch (error) {
      setError(error);
      if (error.status === 409) {
        try {
          const result = await eventApi.publicEvent(slug);
          setEvent(result.event);
        } catch {
          // Keep the registration error visible if the refresh fails.
        }
      }
    } finally {
      setPending(false);
    }
  }

  if (loadError) return <main className="shell"><Brand /><h1>Event unavailable</h1><p role="alert">{loadError}</p><Link to="/">EventDesk home</Link></main>;
  if (!event) return <main className="shell" role="status">Loading event…</main>;

  const { state, remaining, tickets } = event.availability;
  return (
    <main className="public-event">
      <Brand />
      <EventLanding event={event} landing={event.landing} publicPage />
      <section className="public-tickets" aria-labelledby="registration-heading">
        {confirmation ? (
          <div role="status">
            <h2 id="registration-heading">Registration confirmed</h2>
            <p>You’re registered for <strong>{confirmation.eventName}</strong>.</p>
            <p>Ticket: {confirmation.ticketName}</p>
            <p>Registration ID: <strong>{confirmation.confirmationId}</strong></p>
            {confirmation.emailStatus === "sent" && <p>A confirmation email was sent.</p>}
            {["failed", "unavailable"].includes(confirmation.emailStatus) && (
              <p>The confirmation email could not be sent. Keep your registration ID for your records.</p>
            )}
          </div>
        ) : (
          <>
            <h2 id="registration-heading">Free registration</h2>
            {state === "upcoming" && <p>Registration opens {formatDate.format(new Date(event.ticketSettings.opensAt))}.</p>}
            {state === "closed" && <p>Registration is closed.</p>}
            {state === "sold-out" && <p>This event is sold out.</p>}
            {state === "open" && <p>{remaining} {remaining === 1 ? "seat" : "seats"} remaining for this event.</p>}
            <ul className="public-seat-list">
              {tickets.map((ticket) => <li key={ticket.key}>{ticket.name} · {ticket.remaining} remaining</li>)}
            </ul>
            {error && <div className="form-error" role="alert">
              <p>{error.message}</p>
              {error.details?.length > 0 && <ul>{error.details.map(({ field, message }) => <li key={field}>{message}</li>)}</ul>}
            </div>}
            {state === "open" && (
              <form className="public-registration" onSubmit={register}>
                <fieldset disabled={pending}>
                  <label>Ticket category
                    <select name="ticketKey" defaultValue="" required>
                      <option value="">Choose a category</option>
                      {tickets.map((ticket) => <option key={ticket.key} value={ticket.key} disabled={!ticket.remaining}>{ticket.name}</option>)}
                    </select>
                  </label>
                  <RegistrationFields fields={event.registrationFields} />
                  <button type="submit">{pending ? "Registering…" : "Register for free"}</button>
                </fieldset>
              </form>
            )}
          </>
        )}
      </section>
    </main>
  );
}
