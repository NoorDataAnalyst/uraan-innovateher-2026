import React, { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, getDashboardHomeForRole, useAuth } from './context/AuthContext';
import { PublicLayout } from './components/Layout';
import { UraanAssistantDrawer } from './components/UraanAssistantDrawer';
import { HomePage } from './pages/public/HomePage';
import {
  AboutPage,
  ContactPage,
  HowItWorksPage,
  PrivacySafetyPage,
  TermsPage,
} from './pages/public/InfoPages';
import {
  EmergencyResourcesPage,
  PartnersPage,
  PublicAssistancePage,
  PublicCoursesPage,
  PublicOpportunitiesPage,
  SupportResourcesPage,
} from './pages/public/CatalogPages';
import { LoginPage, RegisterPage } from './pages/public/AuthPages';
import { BeneficiaryDashboard } from './pages/dashboards/BeneficiaryDashboard';
import { DonorDashboard } from './pages/dashboards/DonorDashboard';
import { NgoDashboard } from './pages/dashboards/NgoDashboard';
import { AdminDashboard } from './pages/dashboards/AdminDashboard';
import type { UserRole } from './types/uraan';

function RoleGuard({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== allowedRole) {
    return <Navigate to={getDashboardHomeForRole(user.role)} replace />;
  }
  return <>{children}</>;
}

function AppRoutes() {
  const [assistantOpen, setAssistantOpen] = useState(false);

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route
          path="/"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <HomePage onOpenAssistant={() => setAssistantOpen(true)} />
            </PublicLayout>
          }
        />
        <Route
          path="/about"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <AboutPage />
            </PublicLayout>
          }
        />
        <Route
          path="/how-it-works"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <HowItWorksPage />
            </PublicLayout>
          }
        />
        <Route
          path="/learn-to-earn"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <PublicCoursesPage />
            </PublicLayout>
          }
        />
        <Route
          path="/opportunities"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <PublicOpportunitiesPage />
            </PublicLayout>
          }
        />
        <Route
          path="/support-resources"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <SupportResourcesPage />
            </PublicLayout>
          }
        />
        <Route
          path="/support-resources/emergency"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <EmergencyResourcesPage />
            </PublicLayout>
          }
        />
        <Route
          path="/assistance"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <PublicAssistancePage />
            </PublicLayout>
          }
        />
        <Route
          path="/partners"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <PartnersPage />
            </PublicLayout>
          }
        />
        <Route
          path="/contact"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <ContactPage />
            </PublicLayout>
          }
        />
        <Route
          path="/login"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <LoginPage />
            </PublicLayout>
          }
        />
        <Route
          path="/register"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <RegisterPage />
            </PublicLayout>
          }
        />
        <Route
          path="/privacy-safety"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <PrivacySafetyPage />
            </PublicLayout>
          }
        />
        <Route
          path="/terms"
          element={
            <PublicLayout onOpenAssistant={() => setAssistantOpen(true)}>
              <TermsPage />
            </PublicLayout>
          }
        />

        {/* Role-Protected Dashboards */}
        <Route
          path="/dashboard/beneficiary/*"
          element={
            <RoleGuard allowedRole="beneficiary">
              <BeneficiaryDashboard onOpenAssistant={() => setAssistantOpen(true)} />
            </RoleGuard>
          }
        />
        <Route
          path="/dashboard/donor/*"
          element={
            <RoleGuard allowedRole="donor">
              <DonorDashboard onOpenAssistant={() => setAssistantOpen(true)} />
            </RoleGuard>
          }
        />
        <Route
          path="/dashboard/ngo/*"
          element={
            <RoleGuard allowedRole="ngo">
              <NgoDashboard onOpenAssistant={() => setAssistantOpen(true)} />
            </RoleGuard>
          }
        />
        <Route
          path="/dashboard/admin/*"
          element={
            <RoleGuard allowedRole="admin">
              <AdminDashboard onOpenAssistant={() => setAssistantOpen(true)} />
            </RoleGuard>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <UraanAssistantDrawer open={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
