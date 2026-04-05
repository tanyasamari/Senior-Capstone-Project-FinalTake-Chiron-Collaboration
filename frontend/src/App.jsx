import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";

import ProtectedRoute from "./components/chiron/ProtectedRoute";
import ProtectedAdminRoute from "./components/chiron/ProtectedAdminRoute";

/* =======================
   CHIRON PAGES
   ======================= */
import HomePage from "./pages/chiron/ChironLanding";
import DashboardPage from "./pages/chiron/Dashboard";
import TasksPage from "./pages/chiron/Tasks";
import ControlsPage from "./pages/chiron/ControlsPage";
import MonitoringPage from "./pages/chiron/MonitoringPage";
import EventHistoryPage from "./pages/chiron/EventHistoryPage";
import EvidenceLibraryPage from "./pages/chiron/EvidenceLibraryPage";
import AccountSettings from "./pages/chiron/AccountSettings";
import AuditHubPage from "./pages/chiron/AuditHubPage";
import UserProfileChoicesUI from "./pages/chiron/UserProfileChoices";
import SupportPage from "./pages/chiron/SupportPage";
import UserNotificationsUI from "./pages/chiron/UserNotifications";
import AboutPageUI from "./pages/chiron/AboutPage";
import CyberEssentialsAssessement from "./pages/chiron/assessments/CyberEssentials";
import CyberEssentialsReview from "./pages/chiron/assessments/CyberEssentialsReview";
import CMMCAssessment from "./pages/chiron/assessments/CMMC";
import CMMCReview from "./pages/chiron/assessments/CMMCReview";
import ISO22Assessment from "./pages/chiron/assessments/ISO2700122";
import ISO22Review from "./pages/chiron/assessments/ISO2700122Review";
import ControlDetailPage from "./pages/chiron/ControlDetailPage";

/* =======================
   FINALTAKE PAGES
   ======================= */
import FinalTakeHomePage from "./pages/finaltake/HomePage";
import FinalTakeLogin from "./pages/finaltake/Login";
import FinalTakeSignup from "./pages/finaltake/SignUp";
import FinalTakeProfile from "./pages/finaltake/Profile";
import FinalTakeReviews from "./pages/finaltake/Reviews";
import FinalTakeMediaPage from "./pages/finaltake/MediaPage";
import FinalTakeResetPassword from "./pages/finaltake/ResetPassword";

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <AuthProvider>
        <Router>
          <Routes>

            {/* =======================
               ROOT / REDIRECTS
               ======================= */}
            <Route path="/" element={<Navigate to="/finaltake" replace />} />
            <Route path="/finaltake/home" element={<Navigate to="/finaltake" replace />} />

            {/* =======================
               FINALTAKE (PUBLIC)
               ======================= */}
            <Route path="/finaltake" element={<FinalTakeHomePage />} />
            <Route path="/finaltake/login" element={<FinalTakeLogin />} />
            <Route path="/finaltake/signup" element={<FinalTakeSignup />} />
            <Route path="/finaltake/resetpassword" element={<FinalTakeResetPassword />} />

            {/* Profile (self + others) */}
            <Route path="/finaltake/profile" element={<FinalTakeProfile />} />
            <Route path="/finaltake/profile/:userId" element={<FinalTakeProfile />} />

            <Route path="/finaltake/reviews" element={<FinalTakeReviews />} />
            <Route path="/finaltake/media/:mediaId" element={<FinalTakeMediaPage />} />

            {/* =======================
               CHIRON (AUTH REQUIRED)
               ======================= */}
            <Route
              path="/chiron"
              element={
                <ProtectedRoute>
                  <HomePage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/audit"
              element={
                <ProtectedRoute>
                  <AuditHubPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/support"
              element={
                <ProtectedRoute>
                  <SupportPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/aboutpage"
              element={
                <ProtectedRoute>
                  <AboutPageUI />
                </ProtectedRoute>
              }
            />

            {/* =======================
               ADMIN ONLY
               ======================= */}
            <Route
              path="/tasks"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <TasksPage />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/controls"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <ControlsPage />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/evidence/:assessmentId/:controlId"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <ControlDetailPage />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/library"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <EvidenceLibraryPage />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/monitoring"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <MonitoringPage />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <EventHistoryPage />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            {/* =======================
               ASSESSMENTS (ADMIN)
               ======================= */}
            <Route
              path="/assessments/CyberEssentials"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <CyberEssentialsAssessement />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/assessments/CyberEssentialsReview"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <CyberEssentialsReview />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/assessments/CMMC"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <CMMCAssessment />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/assessments/CMMCReview"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <CMMCReview />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/assessments/ISO2700122"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <ISO22Assessment />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            <Route
              path="/assessments/ISO2700122Review"
              element={
                <ProtectedRoute>
                  <ProtectedAdminRoute>
                    <ISO22Review />
                  </ProtectedAdminRoute>
                </ProtectedRoute>
              }
            />

            {/* =======================
               ACCOUNT
               ======================= */}
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <AccountSettings />
                </ProtectedRoute>
              }
            />

            <Route
              path="/userprofilechoices"
              element={
                <ProtectedRoute>
                  <UserProfileChoicesUI />
                </ProtectedRoute>
              }
            />

            <Route
              path="/usernotifications"
              element={
                <ProtectedRoute>
                  <UserNotificationsUI />
                </ProtectedRoute>
              }
            />

          </Routes>
        </Router>
      </AuthProvider>
    </>
  );
}

export default App;
