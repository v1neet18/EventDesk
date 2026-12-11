import { useState } from "react";

export default function PasswordField({ isSignup }) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-field">
      <label htmlFor="auth-password">Password</label>
      <div className="password-control">
        <input
          id="auth-password"
          name="password"
          type={visible ? "text" : "password"}
          autoComplete={isSignup ? "new-password" : "current-password"}
          minLength={isSignup ? 8 : undefined}
          maxLength={72}
          required
        />
        <button type="button" aria-controls="auth-password" onClick={() => setVisible((value) => !value)}>
          {visible ? "Hide password" : "Show password"}
        </button>
      </div>
    </div>
  );
}
