import Brand from "../components/Brand.jsx";
import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { authApi } from "../services/auth.js";
import { clearUser } from "../store/authSlice.js";

export default function DashboardPage() {
  const organization = useSelector((state) => state.auth.userData);
  const dispatch = useDispatch();
  const navigate = useNavigate();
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
    <main className="shell">
      <Brand />
      <h1>Organization dashboard</h1>
      <p>{organization.name}</p>
      <p>{organization.email}</p>
      {error && <p role="alert">{error}</p>}
      <button onClick={handleLogout} disabled={isSigningOut}>
        {isSigningOut ? "Signing out…" : "Sign out"}
      </button>
    </main>
  );
}
