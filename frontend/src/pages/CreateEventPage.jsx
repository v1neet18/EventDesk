import { useState } from "react";
import { useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { eventApi } from "../services/events.js";

export default function CreateEventPage() {
  const organization = useSelector((state) => state.auth.userData);
  const [mode, setMode] = useState("offline");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const start = new Date(values.startsAt);
    const end = new Date(values.endsAt);

    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      setError(new Error("Choose an end date and time after the start."));
      return;
    }

    setError(null);
    setPending(true);

    try {
      await eventApi.create({ ...values, startsAt: start.toISOString(), endsAt: end.toISOString() });
      navigate("/dashboard", { replace: true, state: { draftCreated: true } });
    } catch (error) {
      setError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>Create an event draft</h1>
      {error && (
        <div role="alert" className="form-error">
          <p>{error.message}</p>
          {error.details?.length > 0 && <ul>{error.details.map(({ field, message }, index) => (
            <li key={`${field}-${index}`}>{message}</li>
          ))}</ul>}
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <fieldset disabled={pending}>
          <label>Event name<input name="name" maxLength={120} required /></label>
          <label>Category<input name="category" maxLength={80} required /></label>
          <label>Description<textarea name="description" rows={4} maxLength={4000} required /></label>
          <label>
            Event format
            <select name="mode" value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="offline">In person</option>
              <option value="online">Online</option>
            </select>
          </label>
          <label>{mode === "offline" ? "Venue and address" : "Online location or joining details"}
            <input name="location" maxLength={300} required />
          </label>
          <div className="event-dates">
            <label>Start<input name="startsAt" type="datetime-local" required /></label>
            <label>End<input name="endsAt" type="datetime-local" required /></label>
          </div>
          <small>Dates and times use this device’s time zone.</small>
          <label>Organizer name<input name="organizerName" defaultValue={organization.name} maxLength={120} required /></label>
          <label>Contact email<input name="contactEmail" type="email" defaultValue={organization.email} maxLength={254} required /></label>
          <button type="submit">{pending ? "Saving…" : "Save draft"}</button>
        </fieldset>
      </form>
    </main>
  );
}
