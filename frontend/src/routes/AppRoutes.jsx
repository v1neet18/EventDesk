import ParticipantsPage from "../pages/ParticipantsPage.jsx";
import PublicationPage from "../pages/PublicationPage.jsx";
import PublicEventPage from "../pages/PublicEventPage.jsx";
import TicketSettingsPage from "../pages/TicketSettingsPage.jsx";
import RegistrationBuilderPage from "../pages/RegistrationBuilderPage.jsx";
import { useSelector } from "react-redux";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import AuthForm from "../components/AuthForm.jsx";
import CreateEventPage from "../pages/CreateEventPage.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import LandingBuilderPage from "../pages/LandingBuilderPage.jsx";
import HomePage from "../pages/HomePage.jsx";

export default function AppRoutes() {
  const location = useLocation();
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/signup" element={isLoggedIn ? <Navigate to="/dashboard" replace /> : <AuthForm key="signup" isSignup />} />
      <Route path="/login" element={isLoggedIn ? <Navigate to="/dashboard" replace /> : <AuthForm key="login" />} />
      <Route path="/events/:eventId/landing" element={isLoggedIn ? <LandingBuilderPage key={location.pathname} /> : <Navigate to="/login" replace />} />
      <Route path="/events/:eventId/registration-form" element={isLoggedIn ? <RegistrationBuilderPage key={location.pathname} /> : <Navigate to="/login" replace />} />
      <Route path="/events/:eventId/tickets" element={isLoggedIn ? <TicketSettingsPage key={location.pathname} /> : <Navigate to="/login" replace />} />
      <Route path="/event/:slug" element={<PublicEventPage key={location.pathname} />} />
      <Route path="/events/:eventId/publication" element={isLoggedIn ? <PublicationPage key={location.pathname} /> : <Navigate to="/login" replace />} />
      <Route path="/events/:eventId/participants" element={isLoggedIn ? <ParticipantsPage key={location.pathname} /> : <Navigate to="/login" replace />} />
      <Route path="/events/:eventId/details" element={isLoggedIn ? <CreateEventPage key={location.pathname} /> : <Navigate to="/login" replace />} />
      <Route path="/events/new" element={isLoggedIn ? <CreateEventPage /> : <Navigate to="/login" replace />} />
      <Route path="/dashboard" element={isLoggedIn ? <DashboardPage /> : <Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
