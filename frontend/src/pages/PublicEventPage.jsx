import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import EventLanding from "../components/EventLanding.jsx";
import { eventApi } from "../services/events.js";

export default function PublicEventPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.publicEvent(slug, controller.signal);
        if (!controller.signal.aborted) setEvent(result.event);
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [slug]);

  if (error) return <main className="shell"><Brand /><h1>Event unavailable</h1><p role="alert">{error}</p><Link to="/">EventDesk home</Link></main>;
  if (!event) return <main className="shell" role="status">Loading event…</main>;

  return (
    <main className="public-event">
      <Brand />
      <EventLanding event={event} landing={event.landing} />
      <section className="public-tickets">
        <h2>Free ticket categories</h2>
        <ul>{event.ticketSettings.categories.map((category) => <li key={category.key}>{category.name}</li>)}</ul>
        <p>Online registration is not available yet.</p>
      </section>
    </main>
  );
}
