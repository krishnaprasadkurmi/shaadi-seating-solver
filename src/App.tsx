import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DashboardBentoPage } from './pages/DashboardBentoPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from './pages/AuthPages';
import { WeddingWizardPage } from './pages/WeddingWizardPage';
import { GuestsPage } from './pages/GuestsPage';
import { VenueDesignerPage } from './pages/VenueDesignerPage';
import { RequirementsPage } from './pages/RequirementsPage';
import { OptimizePage } from './pages/OptimizePage';
import { SeatingPlan3DPage } from './pages/SeatingPlan3DPage';
import { ReportPage } from './pages/ReportPage';
import { usePlatformStore } from './store/usePlatformStore';

function ToastBanner() {
  const toast = usePlatformStore((s) => s.toast);
  const clearToast = usePlatformStore((s) => s.clearToast);
  if (!toast) return null;
  return (
    <div
      onClick={clearToast}
      className={`no-print fixed bottom-5 right-5 z-50 cursor-pointer rounded-2xl border px-4 py-3 text-xs font-semibold shadow-2xl backdrop-blur-xl transition ${
        toast.kind === 'success'
          ? 'border-emerald-300 bg-emerald-600 text-white'
          : toast.kind === 'warning'
          ? 'border-amber-300 bg-amber-500 text-white'
          : 'border-purple-200 bg-[#25142F] text-white'
      }`}
    >
      {toast.message}
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<DashboardBentoPage />} />
        <Route path="/dashboard" element={<DashboardBentoPage showDashboardExtras />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/weddings/new" element={<WeddingWizardPage />} />
        <Route path="/weddings/:id/guests" element={<GuestsPage />} />
        <Route path="/weddings/:id/venue" element={<VenueDesignerPage />} />
        <Route path="/weddings/:id/requirements" element={<RequirementsPage />} />
        <Route path="/weddings/:id/optimize" element={<OptimizePage />} />
        <Route path="/weddings/:id/seating-plan" element={<SeatingPlan3DPage />} />
        <Route path="/weddings/:id/report" element={<ReportPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ToastBanner />
    </BrowserRouter>
  );
}

export default App;
