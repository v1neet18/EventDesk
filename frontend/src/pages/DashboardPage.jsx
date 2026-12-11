import EventList from "../components/EventList.jsx";
import Brand from "../components/Brand.jsx";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../services/auth.js";
import { clearUser } from "../store/authSlice.js";

export default function DashboardPage() {
  const organization = useSelector((state) => state.auth.userData);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [isSigningOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  async function handleLogout() {
    setSigningOut(true);
    setError("");

    try {
      await authApi.logout();
      dispatch(clearUser());
      navigate("/login", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className="shell builder-shell">
      <Brand />
      <h1>Organization dashboard</h1>
      {organization.logoUrl && <img className="event-logo" src={organization.logoUrl} alt="" />}
      <p>{organization.name}</p>
      <p>{organization.email}</p>
      {state?.detailsSaved && <p role="status">Event details saved.</p>}
      {state?.draftCreated && <p role="status">Event draft created.</p>}
      <section aria-labelledby="events-heading">
        <div className="events-heading">
          <h2 id="events-heading">Your events</h2>
          <Link className="button-link" to="/events/new">Create event</Link>
        </div>
        <EventList />
      </section>
      {error && <p role="alert">{error}</p>}
      <button onClick={handleLogout} disabled={isSigningOut}>
        {isSigningOut ? "Signing out…" : "Sign out"}
      </button>
    </main>
  );
}
