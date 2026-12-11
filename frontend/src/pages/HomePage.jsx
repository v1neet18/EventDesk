import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import Brand from "../components/Brand.jsx";

export default function HomePage() {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  return (
    <div className="home">
      <header className="site-header">
        <Brand />
        <nav aria-label="Organization account">
          {isLoggedIn ? <Link className="button-link" to="/dashboard">Dashboard</Link> : (
            <>
              <Link className="quiet-link" to="/login">Sign in</Link>
              <Link className="button-link" to="/signup">Get started</Link>
            </>
          )}
        </nav>
      </header>
      <main className="hero">
        <div className="hero-copy">
          <h1>Make it easy to <em>show up.</em></h1>
          <p>Give your event a home. Publish a public event page, collect free registrations, and manage your guest list in one place.</p>
          <Link className="button-link hero-action" to={isLoggedIn ? "/dashboard" : "/signup"}>
            {isLoggedIn ? "Open your dashboard" : "Create an organization"} <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <figure className="event-preview">
          <figcaption>Example event page</figcaption>
          <div className="preview-card">
            <div className="event-cover">
              <p>THE DESIGN CLUB PRESENTS</p>
              <strong>Design<br />After Dark<span>.</span></strong>
            </div>
            <div className="event-info">
              <div className="date-tile"><span>MAR</span><strong>21</strong></div>
              <div><strong>Design After Dark</strong><p>6:00 PM · The Studio</p></div>
              <span className="ticket-label">Free entry</span>
            </div>
          </div>
        </figure>
      </main>
    </div>
  );
}
