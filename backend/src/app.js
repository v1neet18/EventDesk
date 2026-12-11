import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import publicEventRoutes from "./routes/publicEvent.routes.js";
import cors from "cors";
import express from "express";
import authRoutes from "./routes/auth.routes.js";
import eventRoutes from "./routes/event.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";

const app = express();
const frontendOrigin = process.env.FRONTEND_ORIGIN ?? "http://localhost:5173";

app.use(cors({ origin: frontendOrigin, credentials: true }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/events", eventRoutes);
app.use("/api/public/events", publicEventRoutes);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api", (_req, res) => res.status(404).json({ message: "API route not found." }));

const clientDirectory = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));
if (process.env.NODE_ENV === "production" && existsSync(clientDirectory)) {
  app.use(express.static(clientDirectory));
  app.get("/{*path}", (_req, res) => res.sendFile("index.html", { root: clientDirectory }));
}

app.use(errorHandler);

export default app;