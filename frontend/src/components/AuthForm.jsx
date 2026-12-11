import Brand from "./Brand.jsx";
import PasswordField from "./PasswordField.jsx";
import { useState } from "react";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../services/auth.js";
import { setUser } from "../store/authSlice.js";

export default function AuthForm({ isSignup = false }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const logo = form.get("logo");
    form.delete("logo");
    const fields = Object.fromEntries(form);
    setError(null);
    setPending(true);

    try {
      if (isSignup) {
        let body = fields;
        if (logo?.size) {
          body = new FormData();
          body.append("profile", JSON.stringify(fields));
          body.append("logo", logo);
        }
        await authApi.signup(body);
        navigate("/login", { replace: true, state: { email: fields.email, signedUp: true } });
      } else {
        const { organization } = await authApi.login(fields);
        dispatch(setUser(organization));
        navigate("/dashboard", { replace: true });
      }
    } catch (error) {
      setError(error);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="shell">
      <Brand />
      <h1>{isSignup ? "Create an organization account" : "Sign in"}</h1>
      {!isSignup && location.state?.signedUp && (
        <p role="status">Organization created. Sign in to open your dashboard.</p>
      )}
      {error && (
        <div role="alert" className="form-error">
          <p>{error.message}</p>
          {error.details?.length > 0 && (
            <ul>
              {error.details.map(({ field, message }, index) => (
                <li key={`${field}-${index}`}>{field ? `${field}: ` : ""}{message}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <form onSubmit={handleSubmit} className="auth-form">
        <fieldset disabled={pending}>
          {isSignup && (
            <label>
              Organization name
              <input name="name" autoComplete="organization" maxLength={120} required />
            </label>
          )}
          <label>
            {isSignup ? "Organization email" : "Email"}
            <input name="email" type="email" autoComplete={isSignup ? "email" : "username"}
              defaultValue={!isSignup ? location.state?.email : undefined} maxLength={254} required />
          </label>
          {isSignup && (
            <label>
              Phone
              <input name="phone" type="tel" autoComplete="tel" placeholder="+919876543210"
                pattern="[+]?[0-9]{7,15}" title="7 to 15 digits, with an optional leading +" required />
            </label>
          )}
          <PasswordField isSignup={isSignup} />
          {isSignup && (
            <label>
              Description (optional)
              <textarea name="description" maxLength={1000} rows={3} />
            </label>
          )}
          {isSignup && (
            <label>Organization logo (optional)<input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></label>
          )}
          <button type="submit">
            {pending ? "Please wait…" : isSignup ? "Create account" : "Sign in"}
          </button>
        </fieldset>
      </form>
      <p>
        {isSignup ? "Already have an account? " : "New to EventDesk? "}
        <Link to={isSignup ? "/login" : "/signup"}>
          {isSignup ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}
