import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import { eventApi } from "../services/events.js";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const emptyFilters = { search: "", ticket: "", from: "", to: "" };

function describeParticipant(row) {
  return row.answers.find(({ label }) => /name/i.test(label))?.value
    || row.answers.find(({ type }) => type === "email")?.value
    || row.confirmationId;
}

export default function ParticipantsPage() {
  const { eventId } = useParams();
  const [filters, setFilters] = useState(emptyFilters);
  const [query, setQuery] = useState({ page: 1 });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.participants(eventId, query, controller.signal);
        if (!controller.signal.aborted) setData(result);
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    load();
    return () => controller.abort();
  }, [eventId, query]);

  function changeQuery(next) {
    setLoading(true);
    setLoadError("");
    setQuery(next);
  }

  async function exportCsv() {
    setPending(true);
    setError("");
    try {
      const file = await eventApi.exportParticipants(eventId, query);
      const url = URL.createObjectURL(file);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "eventdesk-participants.csv";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  async function cancelEvent() {
    if (!window.confirm("Cancel this event? Its public page and registrations will close.")) return;
    setPending(true);
    setError("");
    try {
      await eventApi.cancel(eventId);
      changeQuery({ ...query });
    } catch (error) {
      setError(error.message);
    } finally {
      setPending(false);
    }
  }

  function changeFilter(event) {
    setFilters({ ...filters, [event.target.name]: event.target.value });
  }

  return (
    <main className="shell builder-shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>{data ? data.event.name : "Event participants"}</h1>
      {error && <p role="alert">{error}</p>}
      {data && (
        <>
          <dl className="stats-grid">
            <div><dt>Registrations</dt><dd>{data.stats.total}</dd></div>
            <div><dt>Seats remaining</dt><dd>{data.stats.remaining}</dd></div>
            {data.stats.categories.map(({ key, name, count }) => <div key={key}><dt>{name}</dt><dd>{count}</dd></div>)}
          </dl>
          <form className="participant-filters" onSubmit={(event) => { event.preventDefault(); changeQuery({ ...filters, page: 1 }); }}>
            <label>Search name, email, or phone<input name="search" value={filters.search} onChange={changeFilter} maxLength={100} /></label>
            <label>Ticket category<select name="ticket" value={filters.ticket} onChange={changeFilter}><option value="">All categories</option>
              {data.stats.categories.map(({ key, name }) => <option key={key} value={key}>{name}</option>)}
            </select></label>
            <label>From (UTC)<input type="date" name="from" value={filters.from} onChange={changeFilter} /></label>
            <label>To (UTC)<input type="date" name="to" value={filters.to} onChange={changeFilter} /></label>
            <div className="builder-actions">
              <button type="submit" disabled={loading}>Apply filters</button>
              <button type="button" onClick={() => { setFilters(emptyFilters); changeQuery({ page: 1 }); }}>Clear</button>
              <button type="button" disabled={pending || loading || Boolean(loadError)} onClick={exportCsv}>Export CSV</button>
            </div>
          </form>
        </>
      )}
      {loading && <p role="status">Loading participants…</p>}
      {loadError && <p role="alert">{loadError}</p>}
      {!loading && !loadError && data && (
        <>
          <p>{data.total} matching {data.total === 1 ? "registration" : "registrations"}</p>
          {data.rows.map((row) => (
            <details className="participant-row" key={row.confirmationId}>
              <summary><strong>{describeParticipant(row)}</strong> · {row.ticketName} · {dateFormat.format(new Date(row.createdAt))}</summary>
              <dl>
                <dt>Registration ID</dt><dd>{row.confirmationId}</dd>
                {row.answers.map(({ key, label, value }) => (
                  <div key={key}><dt>{label}</dt><dd>{Array.isArray(value) ? value.join(", ") : value}</dd></div>
                ))}
              </dl>
            </details>
          ))}
          <div className="builder-actions participant-pagination">
            <button type="button" disabled={data.page === 1} onClick={() => changeQuery({ ...query, page: data.page - 1 })}>Previous</button>
            <span>Page {data.page}</span>
            <button type="button" disabled={data.page * data.pageSize >= data.total} onClick={() => changeQuery({ ...query, page: data.page + 1 })}>Next</button>
          </div>
          {data.event.status !== "cancelled" && <button className="danger-button" type="button" disabled={pending} onClick={cancelEvent}>Cancel event</button>}
          {data.event.status === "cancelled" && <p>Event cancelled.</p>}
        </>
      )}
    </main>
  );
}
