import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { eventApi } from "../services/events.js";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function EventList() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvents() {
      try {
        const result = await eventApi.list(controller.signal);
        if (!controller.signal.aborted) setEvents(result.events);
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      }
    }

    loadEvents();
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setError("");
    setAttempt((value) => value + 1);
  }

  if (error) return <><p role="alert">{error}</p><button onClick={retry}>Retry</button></>;
  if (!events) return <p role="status">Loading events…</p>;
  if (!events.length) return <p>No events yet. Create a draft to get started.</p>;

  return (
    <ul className="events-list">
      {events.map((event) => (
        <li key={event._id}>
          <div><strong>{event.name}</strong><p>{event.category} · {dateFormat.format(new Date(event.startsAt))}</p></div>
          <div>
            <span className="event-status">{event.status}</span>
            <p><Link to={`/events/${event._id}/landing`}>Edit landing page</Link></p>
            <p><Link to={`/events/${event._id}/registration-form`}>Edit registration form</Link></p>
            <p><Link to={`/events/${event._id}/tickets`}>Ticket settings</Link></p>
            <p><Link to={`/events/${event._id}/publication`}>{event.status === "published" ? "Publishing settings" : "Publish event"}</Link></p>
          </div>
        </li>
      ))}
    </ul>
  );
}
