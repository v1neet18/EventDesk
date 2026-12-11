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
| `GET` | `/api/events` | List event drafts owned by the signed-in organization |
| `POST` | `/api/events` | Create an event draft for the signed-in organization |

Signup accepts `name`, `email`, `phone`, `password`, and an optional
`description` as JSON. It returns `201` with `data.organization`, `400`
for invalid input, or `409` for an existing email.

### Test organization authentication in the browser

Start the backend and frontend in separate terminals. Open the Vite URL
and choose **Create an account**. Use a fresh test email and a password of
at least eight characters. Signup should take you to the sign-in form.

1. Use **Show password** and **Hide password** to verify the input keeps its value.
   Try an incorrect password and check for the inline error.
2. Sign in with the correct password. The dashboard shows your organization
   name and email.
3. Refresh the dashboard. It should restore your session from the API.
4. Sign out, then visit `/dashboard` directly. The app should redirect
   you to sign-in.
5. Repeat signup with the same email to check the duplicate-email message.

The frontend uses Redux for auth state. It keeps the session cookie in the
browser and restores the organization through `GET /api/auth/session`.
The API URL defaults to `http://localhost:3001`. For a different API URL,
copy `frontend/.env.sample` to `frontend/.env`, set `VITE_API_BASE_URL`,
and restart Vite. Use the same hostname for both local apps.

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

## Test event drafts in the browser

1. Sign in and choose **Create event** from the dashboard.
2. Enter the event details and try an end time before its start. The form
   should show a validation error.
3. Fix the time and save. The dashboard should show the new draft.
4. Refresh, then sign in as a second organization. The first organization's
   draft should appear only for its owner.

Event times are entered in the organizer's device time zone and stored as
UTC timestamps. Event drafts are private to the organization that owns them.

## Test the landing page builder

1. Sign in and choose **Edit landing page** next to an event draft.
2. Change the heading, add and reorder two sections, and change the theme.
   Check that the preview updates as you edit.
3. Save the page and refresh. Check that content, theme, and section order
   are restored.
4. Open the builder URL using a different organization account. The API
   should return 404.

### Configure Cloudinary banner uploads

Create or sign in to a Cloudinary account. In the Cloudinary console, find
your product environment's cloud name, API key, and API secret. Add them to
`backend/.env` using the names in `backend/.env.sample` and restart Express.
Keep these values on the backend. The API can still save text and theme
changes without Cloudinary credentials.

Select a JPEG, PNG, or WebP banner up to 5 MB in the landing builder.
The preview uses the local file immediately. **Save landing page** uploads
it and stores its secure URL. Refresh the builder to confirm it is saved.
Try replacing and removing the banner, then save and refresh after each change.

Saved landing pages can be published from the event dashboard.

## Test the registration form builder

On the dashboard, choose **Edit registration form** for a draft. Add or
remove fields, mark fields required, and enter one option per line for
dropdowns, radio buttons, and checkboxes. The form preview updates as you
edit. Save and refresh to check that the fields and their options persist.

The builder supports short text, long text, email, phone, number, dropdown,
radio, checkbox, and date fields. The saved form appears on the public event page.

## Test ticket settings

Choose **Ticket settings** for a draft. Set General to 50, add Student with
25, and set the event-wide limit to 60. The capacity summary should show
75 category seats and 60 maximum possible registrations. Choose opening and
closing times, then save and refresh. Check that the values persist.

Ticket limits and dates are saved per event. The public page shows remaining seats and the API enforces both limits.

## Publish and test a public event link

Save the landing page, registration form, and ticket settings for a draft.
On the dashboard, choose **Publish event**, review the checklist, and
publish. Copy the link and open it in a private browser window. Check that
the saved banner, sections, event details, and free ticket categories appear.

Unpublish the event and reload the public link. The page should be
unavailable. Publish again to restore the same URL. Public paths use readable
slugs such as `/event/techfest-2027`. If a slug is already taken, the API adds
a number such as `/event/techfest-2027-2`.

### Reviewer access

A localhost link works on the computer running the frontend. For a local
review, clone the repo, configure MongoDB, and start both apps using the steps
above. Sign in, publish a test event, and open its link in a private window on
that computer.

For remote review without local setup, deploy the frontend and backend,
configure the frontend's `VITE_API_BASE_URL` and the API's
`FRONTEND_ORIGIN`, and share the deployed event link. Serve the frontend and
API on the same site for organizer login cookies, and configure the frontend
host to serve `index.html` for direct links such as `/event/techfest-2027`.
Published pages accept free participant registrations.
## Test public registration and seat limits

1. Set an event's registration window to include the current time. Give
   General one seat, Student two seats, and set the event-wide limit to two.
2. Publish and open the public link in a signed-out browser. Register once
   for General. The confirmation displays a unique registration ID.
3. Reload. General should show zero remaining and Student should still be
   selectable. Register for Student and reload again. The event should
   now show Sold out despite Student having another category seat.
4. For a concurrency check, set up a fresh event with one seat, open its
   link in two windows, fill both forms, and submit them together. Only one
   should confirm. MongoDB transactions require Atlas or a replica set.
5. On an event with seats left, use **Close registration** in its publishing
   settings. The public page should show Closed. Reopen it to use the
   configured dates and limits again.

## Configure registration confirmation email

For development, open a Mailtrap Email Sandbox and copy the SMTP settings
from its SMTP integration tab. Add them in `backend/.env` using the names
from `backend/.env.sample` and restart Express.

```dotenv
SMTP_HOST=sandbox.smtp.mailtrap.io
SMTP_PORT=2525
SMTP_USER=your_sandbox_username
SMTP_PASS=your_sandbox_password
SMTP_FROM="EventDesk <no-reply@example.com>"
```

The sandbox captures the email for inspection. For real email delivery,
configure your sending provider's SMTP settings and an approved sender.
Keep credentials in `backend/.env`.

To test, add a required **Email** field to the event's registration form and
open its published page with tickets available. Submit as a visitor and
compare the event name, ticket name, and registration ID on the confirmation
screen with the email in Mailtrap.

The first filled Email field is used when the form has more than one.
Registrations without an email address still confirm on screen. If SMTP
fails, the registration stays saved and the confirmation screen still
provides the registration ID.

## Data model

The `Organization` model defines the organization name, email, phone,
password hash, logo URL, description, and timestamps. The schema defines a
unique index on email and excludes the password hash from default queries.

Sessions store a token hash, an organization reference, and an expiry time.

An `Event` belongs to one organization and stores its basic details, date
range, draft status, and landing page content and styles.

A `Registration` belongs to an event and stores its confirmation ID,
ticket selection, submitted answers, and the field labels at registration time.

## Current status

- The React frontend supports signup, sign-in, a protected dashboard, and sign-out.
- The Express health endpoint is reachable from the frontend through CORS.
- The backend connects to MongoDB Atlas before accepting requests.
- The signup API validates account details and hashes passwords before saving.
- The API supports organization login, logout, and session lookup.
- Redux restores the organization session on refresh. Organizers can create and list private event drafts.
- Organizers can customize and preview an event landing page before publishing.
- Organizers can configure and preview an event registration form.
- Organizers can configure free ticket categories, capacity, and registration dates.
- Organizers can publish and unpublish event pages with stable public links.
- Visitors can register for published events. The API enforces ticket limits and registration dates.
- Registration confirmation emails can be sent through a configured SMTP provider.
