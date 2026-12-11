# EventDesk

EventDesk is a MERN app for organizations to build and publish free events,
accept registrations, and manage participants. A visitor can open a published
event and register without creating an account.

## Stack

- **React, Vite, and React Router** provide the organizer dashboard, editors,
  and responsive public pages. Redux Toolkit stores organizer auth state.
- **Node.js, Express, and Zod** handle routing and input validation. Passwords
  are hashed with bcrypt and organizer sessions use an HTTP-only cookie.
- **MongoDB Atlas and Mongoose** store event settings together and registrations
  separately for querying. A transaction enforces both seat limits when visitors
  compete for capacity.
- **Multer and Cloudinary** handle image uploads. **Nodemailer** sends
  confirmations through SMTP. Mailtrap Email Sandbox is suitable for review.

## Run locally

Use Node.js 24 and npm. Create a MongoDB Atlas cluster, database user, and IP
access entry for your machine. Atlas or a MongoDB replica set is required for
registration transactions.

From the project root, start the API in PowerShell:

```powershell
cd backend
npm ci
Copy-Item .env.sample .env
```

Before starting the API, set `MONGODB_URI` in `backend/.env` to your Atlas URI
with a database name. Keep any existing `.env` and edit it in place.

Run `npm run dev` from `backend/`. The API defaults to port 3001. Check `http://localhost:3001/api/health` for startup.

Run the frontend in a second terminal from the project root:

```powershell
cd frontend
npm ci
npm run dev
```

Open the URL Vite prints, normally `http://localhost:5173`. Set
`FRONTEND_ORIGIN` in the backend and `VITE_API_BASE_URL` in the frontend if
you change those addresses. Use the same hostname for both apps.

### Optional integrations for local review

- Uploads use `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and
  `CLOUDINARY_API_SECRET` from Cloudinary's API Keys page. Restart Express
  after adding them to `backend/.env`. Logos and banners are optional.
- Email uses `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, and
  `SMTP_FROM`. For Mailtrap, copy the host, port, username, and password from
  **Sandboxes → My Sandbox → Integration → SMTP** and use
  `SMTP_FROM="EventDesk <no-reply@example.com>"`. Check the sandbox inbox
  after a registration. For real delivery, use a live provider and its
  verified sender. Without SMTP, an organizer can still run the full flow
  and see the registration ID on screen.

Keep the actual credentials in `.env` files. Both apps include committed
`.env.sample` files.

## Reviewer account

In the configured local database, run this from `backend/`:

```powershell
npm run seed:demo
```

Sign in with **organizer@eventdesk.example** and **EventDeskDemo123!**.
The seed adds an example published event and prints its relative link. For
an end-to-end walkthrough, sign up a separate organization in the app.
Use a private `DEMO_PASSWORD` if seeding a deployed database.

## Data model

```mermaid
erDiagram
    ORGANIZATION ||--o{ SESSION : owns
    ORGANIZATION ||--o{ EVENT : owns
    EVENT ||--o{ REGISTRATION : receives
```

| Collection | Stored data |
| --- | --- |
| Organization | Unique email, password hash, name, phone, description, logo |
| Session | Hashed session token, organization, expiration with a TTL index |
| Event | Organization owner, details, logo, landing page sections and theme, registration fields, ticket categories, dates, publication slug |
| Registration | Event, unique confirmation ID, ticket snapshot, answer values and original labels, timestamps |

## Features and assumptions

- Organizer signup, login, logout, session restoration, and server-side
  organization ownership checks.
- Dashboard totals, upcoming and past events, recent registrations, event
  creation, editing, cancellation, and optional logos.
- One landing template with optional banner upload, editable ordered sections,
  theme controls, and a shared preview/public renderer.
- Registration form builder with all nine core field types, required and
  optional fields, and organizer-defined choice options.
- Free ticket categories, registration windows, event and category caps,
  remaining seats, stable public URLs, publish/unpublish, and manual closure.
- Participant confirmation, optional SMTP email, per-event stats, search,
  ticket and date filters, expandable answers, and filtered CSV export.
- Event and registration times are stored in UTC. The editors display device
  local time. Participant date filters are inclusive UTC calendar dates.
- The first answered Email field receives the confirmation. Name search uses
  the labels containing “name,” alongside all email and phone fields.
- Cancelling hides the public page and preserves participant records. Failed
  confirmation email is reported on screen and does not reverse registration.
  Logo files are optional. Admin panel, QR tickets, multiple templates,
  drag-and-drop ordering, charts, and file-upload registration fields are
  omitted.

## Demo walkthrough (3–5 minutes)

1. Sign up as an organization and create an event. Add a landing banner and
   reorder two sections as the preview updates.
2. Configure a form with a required email and one choice field. Add General
   and Student categories and open registration for the current time.
3. Publish and open the public link in an incognito window. Register for a
   ticket and show the confirmation ID. If Mailtrap is configured, open the
   matching message.
4. Return to the dashboard, open **Participants**, apply a filter, expand the
   participant’s answers, and export the CSV. To demonstrate capacity, set
   up a fresh one-seat event and submit from two windows.

## Deployment

The Express server can serve the frontend build from the same origin.
From the project root, use the following build and start commands on a Node
host. Configure environment variables in the hosting dashboard, including
`NODE_ENV=production`, the Atlas URI, optional Cloudinary and SMTP settings,
and the deployed URL as `FRONTEND_ORIGIN`. Set `PORT` only if the host
does not supply it. The frontend uses the same origin when
`VITE_API_BASE_URL` is unset at build time.

```bash
npm --prefix frontend ci --include=dev && npm --prefix frontend run build && npm --prefix backend ci
npm --prefix backend start
```

Share a deployed HTTPS link for remote review. A localhost link is usable
on the machine running the app.
