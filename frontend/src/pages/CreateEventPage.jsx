import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { eventApi } from "../services/events.js";

function inputTime(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

export default function CreateEventPage() {
  const organization = useSelector((state) => state.auth.userData);
  const { eventId } = useParams();
  const [details, setDetails] = useState(null);
  const [mode, setMode] = useState("offline");
  const [pending, setPending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!eventId) return;
    const controller = new AbortController();

    async function load() {
      try {
        const { event } = await eventApi.details(eventId, controller.signal);
        if (controller.signal.aborted) return;
        setDetails(event);
        setMode(event.mode);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [eventId]);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const logo = form.get("logo");
    form.delete("logo");
    const values = Object.fromEntries(form);
    const start = new Date(values.startsAt);
    const end = new Date(values.endsAt);

    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      setError(new Error("Choose an end date and time after the start."));
      return;
    }

    setError(null);
    setPending(true);
    try {
      const details = { ...values, startsAt: start.toISOString(), endsAt: end.toISOString() };
      let body = details;
      if (logo?.size) {
        body = new FormData();
        body.append("details", JSON.stringify(details));
        body.append("logo", logo);
      }
      if (eventId) await eventApi.update(eventId, body);
      else await eventApi.create(body);
      navigate("/dashboard", { replace: true, state: eventId ? { detailsSaved: true } : { draftCreated: true } });
    } catch (error) {
      setError(error);
    } finally {
      setPending(false);
    }
  }

  if (loadError) return <main className="shell"><Brand /><p role="alert">{loadError}</p><Link to="/dashboard">Back to dashboard</Link></main>;
  if (eventId && !details) return <main className="shell" role="status">Loading event details…</main>;

  return (
    <main className="shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>{eventId ? "Edit event details" : "Create an event draft"}</h1>
      {error && <div role="alert" className="form-error">
        <p>{error.message}</p>
        {error.details?.length > 0 && <ul>{error.details.map(({ field, message }, index) => (
          <li key={`${field}-${index}`}>{message}</li>
        ))}</ul>}
      </div>}
      <form onSubmit={handleSubmit}>
        <fieldset disabled={pending}>
          <label>Event name<input name="name" defaultValue={details?.name} maxLength={120} required /></label>
          <label>Category<input name="category" defaultValue={details?.category} maxLength={80} required /></label>
          <label>Description<textarea name="description" defaultValue={details?.description} rows={4} maxLength={4000} required /></label>
          <label>Event format<select name="mode" value={mode} onChange={(event) => setMode(event.target.value)}>
            <option value="offline">In person</option><option value="online">Online</option>
          </select></label>
          <label>{mode === "offline" ? "Venue and address" : "Online location or joining details"}
            <input name="location" defaultValue={details?.location} maxLength={300} required />
          </label>
          <div className="event-dates">
            <label>Start<input name="startsAt" type="datetime-local" defaultValue={inputTime(details?.startsAt)} required /></label>
            <label>End<input name="endsAt" type="datetime-local" defaultValue={inputTime(details?.endsAt)} required /></label>
          </div>
          <small>Dates and times use this device’s time zone.</small>
          <label>Organizer name<input name="organizerName" defaultValue={details?.organizerName ?? organization.name} maxLength={120} required /></label>
          <label>Contact email<input name="contactEmail" type="email" defaultValue={details?.contactEmail ?? organization.email} maxLength={254} required /></label>
          {details?.logoUrl && <img className="event-logo" src={details.logoUrl} alt="Current event logo" />}
          <label>Event logo (optional)<input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          <button type="submit">{pending ? "Saving…" : eventId ? "Save changes" : "Save draft"}</button>
        </fieldset>
      </form>
    </main>
  );
}
