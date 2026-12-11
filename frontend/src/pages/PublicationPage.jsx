import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { eventApi } from "../services/events.js";

export default function PublicationPage() {
  const { eventId } = useParams();
  const [publication, setPublication] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.publication(eventId, controller.signal);
        if (!controller.signal.aborted) setPublication(result.publication);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [eventId]);

  async function changePublication(published) {
    setPending(true);
    setError("");
    setMessage("");

    try {
      const result = await eventApi.setPublication(eventId, published);
      setPublication(result.publication);
      setMessage(published ? "Event published." : "Event unpublished.");
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  async function changeRegistration(closed) {
    setPending(true);
    setError("");
    setMessage("");
    try {
      const result = await eventApi.setRegistrationStatus(eventId, closed);
      setPublication(result.publication);
      setMessage(closed ? "Registration closed." : "Registration follows the configured dates and capacity.");
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  async function copyLink(link) {
    setMessage("");
    setError("");
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Link copied.");
    } catch {
      setError("Select the public link field and copy it manually.");
    }
  }

  if (loadError) return <main className="shell"><Brand /><p role="alert">{loadError}</p><Link to="/dashboard">Back to dashboard</Link></main>;
  if (!publication) return <main className="shell" role="status">Loading publishing settings…</main>;

  const published = publication.status === "published";
  const publicPath = publication.slug ? `/event/${publication.slug}` : "";
  const publicLink = publicPath ? new URL(publicPath, window.location.origin).href : "";
  const setup = [
    ["landing", "Landing page", `/events/${eventId}/landing`],
    ["registration", "Registration form", `/events/${eventId}/registration-form`],
    ["tickets", "Ticket settings", `/events/${eventId}/tickets`],
  ];

  return (
    <main className="shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>Publish event</h1>
      <p>{publication.name} · {published ? "Published" : "Draft"}</p>
      {published ? (
        <>
          <label>Public link<input readOnly value={publicLink} onFocus={(event) => event.target.select()} /></label>
          <div className="publish-actions">
            <button type="button" onClick={() => copyLink(publicLink)}>Copy link</button>
            <Link to={publicPath} target="_blank" rel="noreferrer">Open public page</Link>
          </div>
          <div className="publish-actions">
            <button type="button" disabled={pending} onClick={() => changeRegistration(!publication.registrationClosed)}>
              {publication.registrationClosed ? "Reopen registration" : "Close registration"}
            </button>
          </div>
          <button type="button" disabled={pending} onClick={() => changePublication(false)}>{pending ? "Unpublishing…" : "Unpublish event"}</button>
        </>
      ) : (
        <>
          <ul className="publish-checklist">
            {setup.map(([key, label, to]) => <li key={key}><Link to={to}>{label}</Link><span>{publication.ready[key] ? "Ready" : "Needs setup"}</span></li>)}
          </ul>
          <button type="button" disabled={pending || !Object.values(publication.ready).every(Boolean)} onClick={() => changePublication(true)}>
            {pending ? "Publishing…" : "Publish event"}
          </button>
        </>
      )}
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
