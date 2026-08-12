import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';

const RoleDashboard = () => {
  const { user } = useAuth();
  const label = user?.role === 'ngo' ? 'NGO' : 'Panchayat';
  return <DashboardLayout><div className="space-y-4"><h1 className="text-3xl font-bold">{label} dashboard</h1><p className="text-sm text-muted-foreground">Your role-based workspace is ready. Organization-specific modules will appear here as they become available.</p></div></DashboardLayout>;
};

export default RoleDashboard;
