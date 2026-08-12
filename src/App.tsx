import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, getRoleHomePath, useAuth } from "@/contexts/AuthContext";
import { WalletProvider } from "@/contexts/WalletContext";
import { DemoProvider } from "@/contexts/DemoContext";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import FarmerDashboard from "./pages/FarmerDashboard";
import FarmerListResidue from "./pages/FarmerListResidue";
import FarmerRequests from "./pages/FarmerRequests";
import IndustryDashboard from "./pages/IndustryDashboard";
import IndustryBrowse from "./pages/IndustryBrowse";
import IndustryRequests from "./pages/IndustryRequests";
import IndustryBiomassMap from "./pages/IndustryBiomassMap";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminTransactions from "./pages/AdminTransactions";
import AdminFraudReports from "./pages/AdminFraudReports";
import AdminComplaints from "./pages/AdminComplaints";
import AdminVillageMonitoring from "./pages/AdminVillageMonitoring";
import AdminAIMonitoring from "./pages/AdminAIMonitoring";
import AdminReports from "./pages/AdminReports";
import NGODashboard from "./pages/NGODashboard";
import PanchayatDashboard from "./pages/PanchayatDashboard";
import ProfileSettings from "./pages/ProfileSettings";
import NotFound from "./pages/NotFound";
import CarbonCreditVerification from "./pages/CarbonCreditVerification";
import RoleDashboard from "./pages/RoleDashboard";

const queryClient = new QueryClient();

function ProtectedRoute({ children, allowedRole }: { children: React.ReactNode; allowedRole?: string }) {
  const { isAuthenticated, loading, user } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRole && user?.role !== allowedRole) return <Navigate to={getRoleHomePath(user?.role)} replace />;
  return <>{children}</>;
}

const AppRoutes = () => (
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/farmer" element={<ProtectedRoute allowedRole="farmer"><FarmerDashboard /></ProtectedRoute>} />
      <Route path="/farmer/list" element={<ProtectedRoute allowedRole="farmer"><FarmerListResidue /></ProtectedRoute>} />
      <Route path="/farmer/requests" element={<ProtectedRoute allowedRole="farmer"><FarmerRequests /></ProtectedRoute>} />
      <Route path="/farmer/settings" element={<ProtectedRoute allowedRole="farmer"><ProfileSettings /></ProtectedRoute>} />
      <Route path="/industry" element={<ProtectedRoute allowedRole="industry"><IndustryDashboard /></ProtectedRoute>} />
      <Route path="/industry/browse" element={<ProtectedRoute allowedRole="industry"><IndustryBrowse /></ProtectedRoute>} />
      <Route path="/industry/map" element={<ProtectedRoute allowedRole="industry"><IndustryBiomassMap /></ProtectedRoute>} />
      <Route path="/industry/requests" element={<ProtectedRoute allowedRole="industry"><IndustryRequests /></ProtectedRoute>} />
      <Route path="/industry/settings" element={<ProtectedRoute allowedRole="industry"><ProfileSettings /></ProtectedRoute>} />
      <Route path="/ngo" element={<ProtectedRoute allowedRole="ngo"><NGODashboard /></ProtectedRoute>} />
      <Route path="/panchayat" element={<ProtectedRoute allowedRole="panchayat"><PanchayatDashboard /></ProtectedRoute>} />
      <Route path="/ngo/settings" element={<ProtectedRoute allowedRole="ngo"><ProfileSettings /></ProtectedRoute>} />
      <Route path="/panchayat/settings" element={<ProtectedRoute allowedRole="panchayat"><ProfileSettings /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute allowedRole="admin"><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/users" element={<ProtectedRoute allowedRole="admin"><AdminUsers /></ProtectedRoute>} />
      <Route path="/admin/transactions" element={<ProtectedRoute allowedRole="admin"><AdminTransactions /></ProtectedRoute>} />
      <Route path="/admin/fraud-reports" element={<ProtectedRoute allowedRole="admin"><AdminFraudReports /></ProtectedRoute>} />
      <Route path="/admin/complaints" element={<ProtectedRoute allowedRole="admin"><AdminComplaints /></ProtectedRoute>} />
      <Route path="/admin/villages" element={<ProtectedRoute allowedRole="admin"><AdminVillageMonitoring /></ProtectedRoute>} />
      <Route path="/admin/ai-monitoring" element={<ProtectedRoute allowedRole="admin"><AdminAIMonitoring /></ProtectedRoute>} />
      <Route path="/admin/reports" element={<ProtectedRoute allowedRole="admin"><AdminReports /></ProtectedRoute>} />
      <Route path="/admin/settings" element={<ProtectedRoute allowedRole="admin"><ProfileSettings /></ProtectedRoute>} />
      <Route path="/verify-credits" element={<ProtectedRoute allowedRole="admin"><CarbonCreditVerification /></ProtectedRoute>} />
      <Route path="/verify-credits/:creditId" element={<ProtectedRoute allowedRole="admin"><CarbonCreditVerification /></ProtectedRoute>} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </BrowserRouter>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <WalletProvider>
          <DemoProvider>
            <AppRoutes />
          </DemoProvider>
        </WalletProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
