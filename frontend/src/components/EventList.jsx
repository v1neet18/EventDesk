import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { eventApi } from "../services/events.js";

const formatDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

function DraftList({ events }) {
  if (!events.length) return <p>No events in this group.</p>;

  return (
    <ul className="events-list">
      {events.map((event) => (
        <li key={event._id}>
          <div>
            <strong>{event.name}</strong>
            <p>{event.category} · {formatDate.format(new Date(event.startsAt))}</p>
            <span className="event-status">{event.status}</span>
          </div>
          <div className="event-links">
            <Link to={`/events/${event._id}/details`}>Edit details</Link>
            <Link to={`/events/${event._id}/landing`}>Edit landing page</Link>
            <Link to={`/events/${event._id}/registration-form`}>Edit registration form</Link>
            <Link to={`/events/${event._id}/tickets`}>Ticket settings</Link>
            {event.status !== "cancelled" && (
              <Link to={`/events/${event._id}/publication`}>{event.status === "published" ? "Publishing settings" : "Publish event"}</Link>
            )}
            <Link to={`/events/${event._id}/participants`}>Participants</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function EventList() {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const result = await eventApi.dashboard(controller.signal);
        if (!controller.signal.aborted) {
          setDashboard({ ...result, upcoming: result.events.filter(({ endsAt, status }) => status !== "cancelled" && new Date(endsAt) >= new Date()) });
        }
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      }
    }
    load();
    return () => controller.abort();
  }, [attempt]);

  if (error) return <><p role="alert">{error}</p><button onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Retry</button></>;
  if (!dashboard) return <p role="status">Loading dashboard…</p>;

  const { totals, events, recent, upcoming } = dashboard;
  const upcomingIds = new Set(upcoming.map(({ _id }) => _id));

  return (
    <>
      <dl className="stats-grid">
        <div><dt>Total events</dt><dd>{totals.events}</dd></div>
        <div><dt>Active events</dt><dd>{totals.active}</dd></div>
        <div><dt>Registrations</dt><dd>{totals.registrations}</dd></div>
      </dl>
      <h3>Upcoming and ongoing</h3>
      <DraftList events={upcoming} />
      <h3>Past and cancelled</h3>
      <DraftList events={events.filter(({ _id }) => !upcomingIds.has(_id))} />
      <h3>Recent registrations</h3>
      {recent.length ? <ul className="events-list">{recent.map((row) => (
        <li key={row.confirmationId}>
          <Link to={`/events/${row.event}/participants`}>{row.eventName}</Link>
          <span>{row.ticketName} · {formatDate.format(new Date(row.createdAt))}</span>
        </li>
      ))}</ul> : <p>No registrations yet.</p>}
    </>
  );
}
