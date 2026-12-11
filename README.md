# EventDesk

EventDesk is a MERN app for organizations to create events, publish public
landing pages, and manage free participant registrations.

## Project structure

- `frontend/` contains the React application built with Vite and JavaScript.
- `backend/` will contain the Express API and MongoDB integration.

## Run locally

This project was developed using Node.js 26.2.0. Start the frontend and backend
in separate terminals.

### Frontend

From the project root, run:

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite. The frontend runs at
`http://localhost:5173` by default.

### Backend

From the project root, open a second terminal and run:

```bash
cd backend
npm ci
npm run dev
```

The API runs at `http://localhost:3001` by default. Open
`http://localhost:3001/api/health` to check that it returns `{"status":"ok"}`.

Express allows requests from `http://localhost:5173` by default. If Vite uses
a different origin, copy `backend/.env.sample` to `backend/.env`, set
`FRONTEND_ORIGIN` to the actual frontend origin, and restart Express.

## Current status

- The React frontend displays the EventDesk welcome page.
- The Express API exposes a health endpoint that the frontend origin can read.
- MongoDB integration and organization authentication are next.