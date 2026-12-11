import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation } from "react-router-dom";
import { authApi } from "../services/auth.js";
import { clearUser, setUser } from "../store/authSlice.js";

export default function AuthBootstrap({ children }) {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const isLoading = useSelector((state) => state.auth.isLoading);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function restoreSession() {
      try {
        const { organization } = await authApi.session(controller.signal);
        if (!controller.signal.aborted) dispatch(setUser(organization));
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error.status === 401) dispatch(clearUser());
        else setError(error.message);
      }
    }

    restoreSession();
    return () => controller.abort();
  }, [attempt, dispatch]);

  if (pathname === "/" || pathname.startsWith("/event/")) return children;

  if (error) {
    return (
      <main className="shell">
        <h1>Couldn’t check your session</h1>
        <p role="alert">{error}</p>
        <button onClick={() => { setError(""); setAttempt((value) => value + 1); }}>
          Retry
        </button>
      </main>
    );
  }

  if (isLoading) return <main className="shell" role="status">Checking your session…</main>;

  return children;
}
