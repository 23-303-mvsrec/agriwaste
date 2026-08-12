import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import PremiumStatCard from '@/components/PremiumStatCard';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import type { Database, Tables } from '@/integrations/supabase/types';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle,
  Download,
  FileText,
  Flame,
  Loader2,
  MapPinned,
  Megaphone,
  Plus,
  RefreshCcw,
  ShieldCheck,
  Truck,
  Users,
  Wheat,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type VillageOperation =
  Database['public']['Functions']['get_panchayat_village_operations']['Returns'][number];
type Drive = Tables<'panchayat_collection_drives'>;
type Program = Tables<'panchayat_awareness_programs'>;
type Incident = Tables<'burning_incidents'>;

const chartColors = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--destructive))'];

const statusStyles: Record<string, string> = {
  planned: 'bg-muted text-muted-foreground border-border',
  active: 'bg-accent/15 text-accent border-accent/25',
  paused: 'bg-warning/15 text-warning border-warning/25',
  completed: 'bg-success/15 text-success border-success/25',
  open: 'bg-destructive/15 text-destructive border-destructive/25',
  resolved: 'bg-success/15 text-success border-success/25',
  high: 'bg-destructive/15 text-destructive border-destructive/25',
  medium: 'bg-warning/15 text-warning border-warning/25',
  low: 'bg-success/15 text-success border-success/25',
};

const formatTons = (value: number) => `${Number(value || 0).toFixed(1)} t`;

const PanchayatDashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [villages, setVillages] = useState<VillageOperation[]>([]);
  const [drives, setDrives] = useState<Drive[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDrive, setSavingDrive] = useState(false);
  const [savingProgram, setSavingProgram] = useState(false);
  const [savingIncident, setSavingIncident] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [driveForm, setDriveForm] = useState({ name: '', village: '', scheduledDate: '', targetTons: '', notes: '' });
  const [programForm, setProgramForm] = useState({ title: '', village: '', programDate: '', attendees: '', notes: '' });
  const [incidentForm, setIncidentForm] = useState({ village: '', severity: 'medium', incidentDate: new Date().toISOString().slice(0, 10), notes: '' });

  const fetchDashboard = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError(null);

    const [villageRes, driveRes, programRes, incidentRes] = await Promise.all([
      supabase.rpc('get_panchayat_village_operations'),
      supabase.from('panchayat_collection_drives').select('*').eq('panchayat_id', user.id).order('created_at', { ascending: false }),
      supabase.from('panchayat_awareness_programs').select('*').eq('panchayat_id', user.id).order('created_at', { ascending: false }),
      supabase.from('burning_incidents').select('*').eq('panchayat_id', user.id).order('incident_date', { ascending: false }),
    ]);

    if (villageRes.error || driveRes.error || programRes.error || incidentRes.error) {
      setError(villageRes.error?.message || driveRes.error?.message || programRes.error?.message || incidentRes.error?.message || 'Unable to load Panchayat dashboard.');
      setVillages([]);
      setDrives([]);
      setPrograms([]);
      setIncidents([]);
    } else {
      setVillages(villageRes.data || []);
      setDrives(driveRes.data || []);
      setPrograms(programRes.data || []);
      setIncidents(incidentRes.data || []);
    }

    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    const nextTab = location.hash.replace('#', '');
    if (['overview', 'villages', 'hotspots', 'drives', 'programs', 'reports'].includes(nextTab)) {
      setActiveTab(nextTab);
    } else {
      setActiveTab('overview');
    }
  }, [location.hash]);

  const villageNames = useMemo(() => villages.map(row => row.village).sort(), [villages]);
  const totals = useMemo(() => {
    const residue = villages.reduce((sum, row) => sum + Number(row.residue_available || 0), 0);
    const collected = villages.reduce((sum, row) => sum + Number(row.completed_tons || 0), 0);
    const highRisk = villages.filter(row => Number(row.burning_risk || 0) >= 75).length;
    const burningIncidents = incidents.length;
    const openIncidents = incidents.filter(incident => incident.status === 'open').length;
    const progress = residue + collected > 0 ? Math.round((collected / (residue + collected)) * 100) : 0;

    return { residue, collected, highRisk, burningIncidents, openIncidents, progress };
  }, [villages, incidents]);

  const topRiskVillages = villages.slice(0, 6).map(row => ({
    village: row.village,
    risk: Number(row.burning_risk || 0),
    incidents: Number(row.open_incidents || 0),
  }));
  const progressRows = villages.slice(0, 8).map(row => ({
    village: row.village,
    progress: Number(row.collection_progress || 0),
    residue: Number(row.residue_available || 0),
  }));
  const incidentPie = [
    { name: 'Open', value: totals.openIncidents },
    { name: 'Resolved', value: Math.max(0, totals.burningIncidents - totals.openIncidents) },
  ];

  const createDrive = async () => {
    if (!user?.id || savingDrive) return;
    if (!driveForm.name.trim() || !driveForm.village) {
      toast({ title: 'Drive needs a name and village', variant: 'destructive' });
      return;
    }

    setSavingDrive(true);
    const { error: insertError } = await supabase.from('panchayat_collection_drives').insert({
      panchayat_id: user.id,
      name: driveForm.name.trim(),
      village: driveForm.village,
      scheduled_date: driveForm.scheduledDate || null,
      target_tons: Number(driveForm.targetTons || 0),
      notes: driveForm.notes.trim() || null,
      status: 'planned',
    });

    if (insertError) {
      toast({ title: 'Could not create drive', description: insertError.message, variant: 'destructive' });
    } else {
      toast({ title: 'Collection drive created' });
      setDriveForm({ name: '', village: '', scheduledDate: '', targetTons: '', notes: '' });
      await fetchDashboard();
    }

    setSavingDrive(false);
  };

  const createProgram = async () => {
    if (!user?.id || savingProgram) return;
    if (!programForm.title.trim() || !programForm.village) {
      toast({ title: 'Program needs a title and village', variant: 'destructive' });
      return;
    }

    setSavingProgram(true);
    const { error: insertError } = await supabase.from('panchayat_awareness_programs').insert({
      panchayat_id: user.id,
      title: programForm.title.trim(),
      village: programForm.village,
      program_date: programForm.programDate || null,
      attendees: Number(programForm.attendees || 0),
      notes: programForm.notes.trim() || null,
      status: 'planned',
    });

    if (insertError) {
      toast({ title: 'Could not create program', description: insertError.message, variant: 'destructive' });
    } else {
      toast({ title: 'Awareness program created' });
      setProgramForm({ title: '', village: '', programDate: '', attendees: '', notes: '' });
      await fetchDashboard();
    }

    setSavingProgram(false);
  };

  const logIncident = async () => {
    if (!user?.id || savingIncident) return;
    if (!incidentForm.village) {
      toast({ title: 'Incident needs a village', variant: 'destructive' });
      return;
    }

    setSavingIncident(true);
    const { error: insertError } = await supabase.from('burning_incidents').insert({
      panchayat_id: user.id,
      village: incidentForm.village,
      severity: incidentForm.severity,
      incident_date: incidentForm.incidentDate,
      notes: incidentForm.notes.trim() || null,
      status: 'open',
    });

    if (insertError) {
      toast({ title: 'Could not log incident', description: insertError.message, variant: 'destructive' });
    } else {
      toast({ title: 'Burning incident logged' });
      setIncidentForm({ village: '', severity: 'medium', incidentDate: new Date().toISOString().slice(0, 10), notes: '' });
      await fetchDashboard();
    }

    setSavingIncident(false);
  };

  const updateStatus = async (table: 'panchayat_collection_drives' | 'panchayat_awareness_programs' | 'burning_incidents', id: string, status: string) => {
    const { error: updateError } = await supabase.from(table).update({ status }).eq('id', id);
    if (updateError) {
      toast({ title: 'Could not update status', description: updateError.message, variant: 'destructive' });
      return;
    }
    await fetchDashboard();
  };

  const downloadReport = () => {
    const headers = ['Village', 'Farmers', 'Residue available tons', 'Completed tons', 'Collection progress', 'Burning risk', 'Open incidents', 'Active drives', 'Awareness programs'];
    const rows = villages.map(row => [
      row.village,
      row.farmers,
      row.residue_available,
      row.completed_tons,
      row.collection_progress,
      row.burning_risk,
      row.open_incidents,
      row.active_drives,
      row.awareness_programs,
    ]);
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `panchayat-operations-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Panchayat Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Local governance for village monitoring, collection operations, burning incidents, and public programs.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={fetchDashboard}>
              <RefreshCcw className="mr-2 h-4 w-4" />
              Refresh
            </Button>
            <Button onClick={downloadReport} disabled={villages.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Export report
            </Button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            {error}
          </div>
        )}

        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            setActiveTab(value);
            window.history.replaceState(null, '', value === 'overview' ? '/panchayat' : `/panchayat#${value}`);
          }}
          className="space-y-6"
        >
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/70 p-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="villages">Village Monitoring</TabsTrigger>
            <TabsTrigger value="hotspots">Burning Hotspots</TabsTrigger>
            <TabsTrigger value="drives">Collection Drives</TabsTrigger>
            <TabsTrigger value="programs">Awareness Programs</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <PremiumStatCard title="Total villages" value={villages.length} icon={MapPinned} gradient="primary" subtext="Villages with approved farmers" animated />
              <PremiumStatCard title="High-risk villages" value={totals.highRisk} icon={AlertTriangle} gradient="destructive" subtext="Risk score 75 or higher" animated />
              <PremiumStatCard title="Residue available" value={Number(totals.residue.toFixed(1))} icon={Wheat} gradient="primary" subtext="Tons awaiting collection" animated />
              <PremiumStatCard title="Collection progress" value={`${totals.progress}%`} icon={Truck} gradient="success" subtext={`${formatTons(totals.collected)} completed`} animated={false} />
              <PremiumStatCard title="Burning incidents" value={totals.burningIncidents} icon={Flame} gradient="destructive" subtext={`${totals.openIncidents} open`} animated />
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card xl:col-span-2">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold">Village operations watchlist</h2>
                  <p className="text-sm text-muted-foreground">Risk, incidents, and collection activity by village.</p>
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={topRiskVillages.length ? topRiskVillages : [{ village: 'No data', risk: 0, incidents: 0 }]}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="village" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="risk" name="Burning risk" fill="hsl(var(--destructive))" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="incidents" name="Open incidents" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </section>

              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <h2 className="text-lg font-semibold">Governance queue</h2>
                <div className="mt-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Active drives</span>
                    <span className="text-2xl font-bold">{drives.filter(drive => drive.status === 'active').length}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Open incidents</span>
                    <span className="text-2xl font-bold">{totals.openIncidents}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Programs planned</span>
                    <span className="text-2xl font-bold">{programs.filter(program => program.status !== 'completed').length}</span>
                  </div>
                  <Progress value={totals.progress} />
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="villages" className="space-y-6">
            <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Village monitoring</h2>
                <p className="text-sm text-muted-foreground">Operational indicators for collection readiness and local response.</p>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={progressRows.length ? progressRows : [{ village: 'No data', progress: 0, residue: 0 }]}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="village" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="progress" name="Collection progress %" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="residue" name="Available tons" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>

            <section className="rounded-lg border border-border/50 bg-card/60 shadow-card">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50 text-left text-xs uppercase text-muted-foreground">
                      <th className="p-4">Village</th>
                      <th className="p-4">Farmers</th>
                      <th className="p-4">Residue</th>
                      <th className="p-4">Collected</th>
                      <th className="p-4">Progress</th>
                      <th className="p-4">Open incidents</th>
                      <th className="p-4">Active drives</th>
                    </tr>
                  </thead>
                  <tbody>
                    {villages.map(row => (
                      <tr key={row.village} className="border-b border-border/30">
                        <td className="p-4 font-medium">{row.village}</td>
                        <td className="p-4">{row.farmers}</td>
                        <td className="p-4">{formatTons(Number(row.residue_available))}</td>
                        <td className="p-4">{formatTons(Number(row.completed_tons))}</td>
                        <td className="p-4">
                          <div className="flex min-w-36 items-center gap-3">
                            <Progress value={Number(row.collection_progress)} className="h-2" />
                            <span className="w-9 text-right">{row.collection_progress}%</span>
                          </div>
                        </td>
                        <td className="p-4">{row.open_incidents}</td>
                        <td className="p-4">{row.active_drives}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {villages.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No villages are available for monitoring yet.</p>}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="hotspots" className="space-y-6">
            <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
              <div className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <h2 className="text-lg font-semibold">Log burning incident</h2>
                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="incident-village">Village</Label>
                    <select id="incident-village" value={incidentForm.village} onChange={event => setIncidentForm({ ...incidentForm, village: event.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Select village</option>
                      {villageNames.map(village => <option key={village} value={village}>{village}</option>)}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="incident-severity">Severity</Label>
                      <select id="incident-severity" value={incidentForm.severity} onChange={event => setIncidentForm({ ...incidentForm, severity: event.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="incident-date">Date</Label>
                      <Input id="incident-date" type="date" value={incidentForm.incidentDate} onChange={event => setIncidentForm({ ...incidentForm, incidentDate: event.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="incident-notes">Notes</Label>
                    <Textarea id="incident-notes" value={incidentForm.notes} onChange={event => setIncidentForm({ ...incidentForm, notes: event.target.value })} placeholder="Location notes, response team, or evidence source" />
                  </div>
                  <Button className="w-full" onClick={logIncident} disabled={savingIncident || villageNames.length === 0}>
                    {savingIncident ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Log incident
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Burning hotspots</h2>
                {incidents.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No burning incidents have been logged.</div>
                ) : (
                  incidents.map(incident => (
                    <article key={incident.id} className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold">{incident.village}</h3>
                            <Badge className={statusStyles[incident.severity]} variant="outline">{incident.severity}</Badge>
                            <Badge className={statusStyles[incident.status]} variant="outline">{incident.status}</Badge>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{new Date(incident.incident_date).toLocaleDateString()}</p>
                          {incident.notes && <p className="mt-2 text-sm">{incident.notes}</p>}
                        </div>
                        {incident.status === 'open' && (
                          <Button variant="outline" onClick={() => updateStatus('burning_incidents', incident.id, 'resolved')}>
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Resolve
                          </Button>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="drives" className="space-y-6">
            <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
              <div className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <h2 className="text-lg font-semibold">Create collection drive</h2>
                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="drive-name">Drive name</Label>
                    <Input id="drive-name" value={driveForm.name} onChange={event => setDriveForm({ ...driveForm, name: event.target.value })} placeholder="Ward-level biomass pickup" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="drive-village">Village</Label>
                    <select id="drive-village" value={driveForm.village} onChange={event => setDriveForm({ ...driveForm, village: event.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Select village</option>
                      {villageNames.map(village => <option key={village} value={village}>{village}</option>)}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="drive-date">Scheduled date</Label>
                      <Input id="drive-date" type="date" value={driveForm.scheduledDate} onChange={event => setDriveForm({ ...driveForm, scheduledDate: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="drive-target">Target tons</Label>
                      <Input id="drive-target" type="number" min="0" step="0.1" value={driveForm.targetTons} onChange={event => setDriveForm({ ...driveForm, targetTons: event.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="drive-notes">Operational notes</Label>
                    <Textarea id="drive-notes" value={driveForm.notes} onChange={event => setDriveForm({ ...driveForm, notes: event.target.value })} placeholder="Vehicle allocation, pickup points, or staffing notes" />
                  </div>
                  <Button className="w-full" onClick={createDrive} disabled={savingDrive || villageNames.length === 0}>
                    {savingDrive ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Create drive
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Collection drives</h2>
                {drives.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No collection drives scheduled.</div>
                ) : (
                  drives.map(drive => (
                    <article key={drive.id} className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold">{drive.name}</h3>
                            <Badge className={statusStyles[drive.status]} variant="outline">{drive.status}</Badge>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{drive.village}{drive.scheduled_date ? ` - ${new Date(drive.scheduled_date).toLocaleDateString()}` : ''}</p>
                          <p className="mt-2 text-sm">{formatTons(Number(drive.collected_tons))} collected of {formatTons(Number(drive.target_tons))}</p>
                          <Progress className="mt-3 h-2" value={Number(drive.target_tons) ? Math.min(100, (Number(drive.collected_tons) / Number(drive.target_tons)) * 100) : 0} />
                        </div>
                        <select value={drive.status} onChange={event => updateStatus('panchayat_collection_drives', drive.id, event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
                          <option value="planned">Planned</option>
                          <option value="active">Active</option>
                          <option value="paused">Paused</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="programs" className="space-y-6">
            <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
              <div className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <h2 className="text-lg font-semibold">Create awareness program</h2>
                <div className="mt-4 space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="program-title">Program title</Label>
                    <Input id="program-title" value={programForm.title} onChange={event => setProgramForm({ ...programForm, title: event.target.value })} placeholder="Village residue rules meeting" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="program-village">Village</Label>
                    <select id="program-village" value={programForm.village} onChange={event => setProgramForm({ ...programForm, village: event.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                      <option value="">Select village</option>
                      {villageNames.map(village => <option key={village} value={village}>{village}</option>)}
                    </select>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="program-date">Program date</Label>
                      <Input id="program-date" type="date" value={programForm.programDate} onChange={event => setProgramForm({ ...programForm, programDate: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="program-attendees">Expected attendees</Label>
                      <Input id="program-attendees" type="number" min="0" value={programForm.attendees} onChange={event => setProgramForm({ ...programForm, attendees: event.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="program-notes">Program notes</Label>
                    <Textarea id="program-notes" value={programForm.notes} onChange={event => setProgramForm({ ...programForm, notes: event.target.value })} placeholder="Agenda, ward members, or enforcement reminders" />
                  </div>
                  <Button className="w-full" onClick={createProgram} disabled={savingProgram || villageNames.length === 0}>
                    {savingProgram ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Create program
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="text-lg font-semibold">Awareness programs</h2>
                {programs.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">No awareness programs scheduled.</div>
                ) : (
                  programs.map(program => (
                    <article key={program.id} className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold">{program.title}</h3>
                            <Badge className={statusStyles[program.status]} variant="outline">{program.status}</Badge>
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">{program.village}{program.program_date ? ` - ${new Date(program.program_date).toLocaleDateString()}` : ''}</p>
                          <p className="mt-2 text-sm">{program.attendees} expected attendees</p>
                          {program.notes && <p className="mt-1 text-sm text-muted-foreground">{program.notes}</p>}
                        </div>
                        <select value={program.status} onChange={event => updateStatus('panchayat_awareness_programs', program.id, event.target.value)} className="h-10 rounded-md border border-input bg-background px-3 text-sm">
                          <option value="planned">Planned</option>
                          <option value="active">Active</option>
                          <option value="paused">Paused</option>
                          <option value="completed">Completed</option>
                        </select>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-3">
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <ShieldCheck className="mb-3 h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Village operations</h2>
                <p className="mt-1 text-sm text-muted-foreground">{villages.length} villages monitored with {drives.length} collection drives scheduled.</p>
              </section>
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <Flame className="mb-3 h-5 w-5 text-destructive" />
                <h2 className="text-lg font-semibold">Burning response</h2>
                <p className="mt-1 text-sm text-muted-foreground">{totals.openIncidents} open of {totals.burningIncidents} logged incidents.</p>
              </section>
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <Megaphone className="mb-3 h-5 w-5 text-accent" />
                <h2 className="text-lg font-semibold">Public programs</h2>
                <p className="mt-1 text-sm text-muted-foreground">{programs.length} awareness programs with {programs.reduce((sum, program) => sum + Number(program.attendees || 0), 0)} expected attendees.</p>
              </section>
            </div>

            <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Operations report</h2>
                  <p className="text-sm text-muted-foreground">Collection progress and burning incident resolution.</p>
                </div>
                <Button onClick={downloadReport} disabled={villages.length === 0}>
                  <Download className="mr-2 h-4 w-4" />
                  Download CSV
                </Button>
              </div>
              <div className="grid gap-6 lg:grid-cols-2">
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={incidentPie} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={4}>
                      {incidentPie.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={progressRows.length ? progressRows : [{ village: 'No data', progress: 0 }]}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="village" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="progress" name="Progress %" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default PanchayatDashboard;
