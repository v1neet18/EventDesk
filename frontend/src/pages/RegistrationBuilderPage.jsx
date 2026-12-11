import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import RegistrationFields from "../components/RegistrationFields.jsx";
import { eventApi } from "../services/events.js";

const types = {
  text: "Short text",
  textarea: "Long text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  select: "Dropdown",
  radio: "Radio buttons",
  checkbox: "Checkboxes",
  date: "Date",
};

const choiceTypes = new Set(["select", "radio", "checkbox"]);
const fieldLimit = 20;

function newField(label = "", type = "text", required = false) {
  return { key: crypto.randomUUID(), label, type, required, optionsText: "" };
}

function parseOptions(value) {
  return value.split("\n").map((option) => option.trim()).filter(Boolean);
}

export default function RegistrationBuilderPage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.registrationForm(eventId, controller.signal);
        if (controller.signal.aborted) return;
        setEvent(result.event);
        setFields(result.fields
          ? result.fields.map(({ options, ...field }) => ({ ...field, optionsText: options.join("\n") }))
          : [newField("Full name", "text", true), newField("Email", "email", true), newField("Phone", "phone")]);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [eventId]);

  function edit(nextFields) {
    setFields(nextFields);
    setFeedback("");
    setError(null);
  }

  function changeField(key, changes) {
    edit(fields.map((field) => field.key === key ? { ...field, ...changes } : field));
  }

  const payload = fields.map(({ optionsText, ...field }) => ({
    ...field,
    label: field.label.trim(),
    options: choiceTypes.has(field.type) ? parseOptions(optionsText) : [],
  }));

  async function save(event) {
    event.preventDefault();
    setPending(true);
    setFeedback("");
    setError(null);

    try {
      await eventApi.saveRegistrationForm(eventId, { fields: payload });
      setFeedback("Registration form saved.");
    } catch (error) {
      setError(error);
    } finally {
      setPending(false);
    }
  }

  if (loadError) return <main className="shell"><Brand /><p role="alert">{loadError}</p><Link to="/dashboard">Back to dashboard</Link></main>;
  if (!event) return <main className="shell" role="status">Loading registration form…</main>;

  return (
    <main className="shell builder-shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>Registration form builder</h1>
      <p>{event.name}</p>
      <div className="builder-grid">
        <form onSubmit={save}>
          <fieldset disabled={pending}>
            <h2>Form fields</h2>
            {fields.map((field, index) => (
              <div className="builder-section" key={field.key}>
                <label>Field label<input value={field.label} onChange={(e) => changeField(field.key, { label: e.target.value })} maxLength={100} required /></label>
                <label>Field type<select value={field.type} onChange={(e) => changeField(field.key, { type: e.target.value })}>
                  {Object.entries(types).map(([type, label]) => <option key={type} value={type}>{label}</option>)}
                </select></label>
                {choiceTypes.has(field.type) && (
                  <label>Options (one per line)<textarea rows={3} maxLength={2020} value={field.optionsText} onChange={(e) => changeField(field.key, { optionsText: e.target.value })} required /></label>
                )}
                <div className="builder-actions">
                  <label className="inline-check">
                    <input type="checkbox" checked={field.required} onChange={(e) => changeField(field.key, { required: e.target.checked })} />
                    Required
                  </label>
                  <button type="button" aria-label={`Remove field ${index + 1}`} onClick={() => edit(fields.filter(({ key }) => key !== field.key))}>Remove</button>
                </div>
              </div>
            ))}
            <div className="builder-actions">
              <button type="button" disabled={fields.length >= fieldLimit} onClick={() => edit([...fields, newField()])}>Add field</button>
              <button type="submit" disabled={!fields.length || pending}>{pending ? "Saving…" : "Save form"}</button>
            </div>
          </fieldset>
          {feedback && <p role="status">{feedback}</p>}
          {error && <div role="alert" className="form-error">
            <p>{error.message}</p>
            {error.details?.map(({ field, message }, index) => <p key={`${field}-${index}`}>{field}: {message}</p>)}
          </div>}
        </form>
        <aside aria-label="Live registration form preview">
          <h2>Live preview</h2>
          <div className="builder-section registration-preview">
            {payload.length ? (
              <RegistrationFields fields={payload.map((field) => ({ ...field, label: field.label || "Untitled field" }))} />
            ) : <p>Add a field to see it here.</p>}
          </div>
        </aside>
      </div>
    </main>
  );
}
