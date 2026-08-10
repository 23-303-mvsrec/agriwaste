import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Loader2, MapPin } from 'lucide-react';

type Row = { village: string; farmers: number; residue: number; collected: number; crop: string; latest: string };

const AdminVillageMonitoring = () => {
  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState('');
  const [crop, setCrop] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase.from('profiles').select('user_id, village').eq('approved', true),
      supabase.from('residue_listings').select('farmer_id, crop_type, quantity, address, created_at, status'),
      supabase.from('transactions').select('farmer_id, crop_type, quantity, created_at, status'),
    ]).then(([profiles, listings, transactions]) => {
      const farmerVillage = new Map((profiles.data || []).map(profile => [profile.user_id, profile.village || 'Unknown location']));
      const grouped = new Map<string, Row>();
      (profiles.data || []).forEach(profile => { const village = profile.village || 'Unknown location'; const current = grouped.get(village) || { village, farmers: 0, residue: 0, collected: 0, crop: '—', latest: '' }; current.farmers += 1; grouped.set(village, current); });
      (listings.data || []).filter(listing => listing.status === 'available').forEach(listing => { const village = farmerVillage.get(listing.farmer_id) || String(listing.address || 'Unknown location'); const current = grouped.get(village) || { village, farmers: 0, residue: 0, collected: 0, crop: listing.crop_type, latest: listing.created_at }; current.residue += Number(listing.quantity); current.crop = listing.crop_type; current.latest = current.latest > listing.created_at ? current.latest : listing.created_at; grouped.set(village, current); });
      (transactions.data || []).filter(transaction => transaction.status === 'completed').forEach(transaction => { const village = farmerVillage.get(transaction.farmer_id) || 'Unknown location'; const current = grouped.get(village) || { village, farmers: 0, residue: 0, collected: 0, crop: transaction.crop_type, latest: transaction.created_at }; current.collected += Number(transaction.quantity); grouped.set(village, current); });
      setRows(Array.from(grouped.values())); setLoading(false);
    });
  }, []);

  const crops = Array.from(new Set(rows.map(row => row.crop).filter(cropName => cropName !== '—')));
  const filtered = useMemo(() => rows.filter(row => (!search || row.village.toLowerCase().includes(search.toLowerCase())) && (crop === 'all' || row.crop === crop)), [rows, search, crop]);
  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></DashboardLayout>;
  return <DashboardLayout><div className="space-y-6"><div><h1 className="text-2xl font-bold">Village monitoring</h1><p className="text-sm text-muted-foreground mt-1">Participation, residue availability, and completed collection activity.</p></div><div className="flex flex-col md:flex-row gap-3"><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search village" className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm" /><select value={crop} onChange={event => setCrop(event.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm"><option value="all">All residue types</option>{crops.map(cropName => <option key={cropName}>{cropName}</option>)}</select></div><div className="rounded-xl border border-border/50 bg-card shadow-card overflow-hidden"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border/50 text-left text-xs text-muted-foreground"><th className="p-4">Village</th><th className="p-4">Farmers</th><th className="p-4">Residue available (t)</th><th className="p-4">Collected (t)</th><th className="p-4">Risk status</th><th className="p-4">Intervention</th></tr></thead><tbody>{filtered.map(row => <tr key={row.village} className="border-b border-border/30"><td className="p-4 font-medium"><MapPin className="inline w-3.5 h-3.5 mr-1 text-primary" />{row.village}</td><td className="p-4">{row.farmers}</td><td className="p-4">{row.residue.toFixed(1)}</td><td className="p-4">{row.collected.toFixed(1)}</td><td className="p-4 text-muted-foreground">Not recorded</td><td className="p-4 text-muted-foreground">Not recorded</td></tr>)}</tbody></table>{filtered.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No villages match these filters.</p>}</div></div></div></DashboardLayout>;
};
export default AdminVillageMonitoring;
