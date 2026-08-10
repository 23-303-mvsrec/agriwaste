import { useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Download, FileText, Loader2 } from 'lucide-react';

const AdminReports = () => {
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { supabase.from('transactions').select('id, crop_type, quantity, total_value, carbon_saved, status, created_at').order('created_at', { ascending: false }).then(({ data }) => { setRows((data || []) as Record<string, unknown>[]); setLoading(false); }); }, []);
  const download = () => { const fields = ['id', 'crop_type', 'quantity', 'total_value', 'carbon_saved', 'status', 'created_at']; const csv = [fields.join(','), ...rows.map(row => fields.map(field => JSON.stringify(row[field] ?? '')).join(','))].join('\n'); const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'agriconnect-platform-activity.csv'; anchor.click(); URL.revokeObjectURL(url); };
  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></DashboardLayout>;
  return <DashboardLayout><div className="space-y-6"><div><h1 className="text-2xl font-bold">Reports</h1><p className="text-sm text-muted-foreground mt-1">Export platform activity and environmental-impact records.</p></div><div className="rounded-xl border border-border/50 bg-card p-6 shadow-card"><FileText className="w-8 h-8 text-primary mb-3" /><h2 className="font-semibold">Platform activity report</h2><p className="text-sm text-muted-foreground mt-1">{rows.length} transaction records available, including collection status, biomass, value, and recorded carbon savings.</p><button onClick={download} className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground"><Download className="w-4 h-4" /> Download CSV</button></div></div></DashboardLayout>;
};
export default AdminReports;
