# EventDesk

EventDesk is a MERN app for organizations to create events, publish public
landing pages, and manage free participant registrations.

## Project structure

- `frontend/` contains the React application built with Vite and JavaScript.
- `backend/` contains the Express API, the Mongoose connection to MongoDB Atlas,
  and the organization model.

## Run locally

The frontend scaffold was tested with Node.js 26.2.0. The Atlas connection
was verified with Node.js 23.6.1. Start the frontend and backend in separate
terminals.

### Frontend

From the project root, run:

```powershell
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. The default is `http://localhost:5173`.

### Backend

Create a MongoDB Atlas cluster and a database user, then add your current IP
address to the Atlas project's IP access list.

From the project root, open a second terminal and run:

```powershell
cd backend
npm ci
Copy-Item .env.sample .env
```

If `backend/.env` already exists, keep it and update the values directly.
Set `MONGODB_URI` to your Atlas connection string and use `eventdesk` as the
database name. Keep the connection string and credentials in `backend/.env`.

The API defaults to port `3001`. Express allows requests from
`http://localhost:5173` by default. If Vite prints a different origin, update
`FRONTEND_ORIGIN` in `backend/.env`.

Start the backend:

```powershell
npm run dev
```

The terminal prints `MongoDB connected` before Express starts. Open
`http://localhost:3001/api/health` and check that it returns `{"status":"ok"}`.

## API endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check whether Express is running |
| POST | `/api/auth/signup` | Create an organization account |
| `POST` | `/api/auth/login` | Sign in and receive an HTTP-only session cookie |
| `GET` | `/api/auth/session` | Return the signed-in organization |
| `POST` | `/api/auth/logout` | Revoke the session and clear its cookie |

Signup accepts `name`, `email`, `phone`, `password`, and an optional
`description` as JSON. It returns `201` with `data.organization`, `400`
for invalid input, or `409` for an existing email.

### Test organization authentication in PowerShell

With the backend running, open a second PowerShell terminal. This creates a
new test organization in the configured database.

```powershell
$api = 'http://localhost:3001/api/auth'
$email = "organizer-$([guid]::NewGuid().ToString('N'))@example.com"
$password = 'DemoPassword123!'
$signup = @{
  name = 'EventDesk Demo'
  email = $email
  phone = '+919876543210'
  password = $password
} | ConvertTo-Json
$login = @{ email = $email; password = $password } | ConvertTo-Json

Invoke-RestMethod "$api/signup" -Method Post -ContentType 'application/json' -Body $signup
Invoke-RestMethod "$api/login" -Method Post -ContentType 'application/json' -Body $login -SessionVariable organizerSession
Invoke-RestMethod "$api/session" -WebSession $organizerSession
Invoke-RestMethod "$api/logout" -Method Post -WebSession $organizerSession
Invoke-RestMethod "$api/session" -WebSession $organizerSession
```

Expect `201`, `200`, `200`, `200`, then an HTTP `401` error. PowerShell's
`-SessionVariable` captures the login cookie and `-WebSession` reuses it.
To check invalid credentials, retry login with a different password and
expect `401`. Repeating the signup body returns `409`.

Browser clients must use `credentials: 'include'` for requests to the auth
API. The cookie uses `SameSite=Lax` and requires HTTPS in production, so
use the same site for the deployed frontend and API.

## Data model

The `Organization` model defines the organization name, email, phone,
password hash, logo URL, description, and timestamps. The schema defines a
unique index on email and excludes the password hash from default queries.

Sessions store a token hash, an organization reference, and an expiry time.

## Current status

- The React frontend displays the EventDesk welcome page.
- The Express health endpoint is reachable from the frontend through CORS.
- The backend connects to MongoDB Atlas before accepting requests.
- The signup API validates account details and hashes passwords before saving.
- The API supports organization login, logout, and session lookup.
- React signup and login screens and Redux auth integration are pending.
