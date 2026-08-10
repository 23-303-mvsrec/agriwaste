import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import PremiumStatCard from '@/components/PremiumStatCard';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLocation } from 'react-router-dom';
import type { Database, Tables } from '@/integrations/supabase/types';
import { calculateNGOPriorityScore, getNGOPriorityLabel } from '@/lib/ngoAnalytics';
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
  BarChart3,
  CalendarDays,
  Download,
  FileText,
  Leaf,
  Loader2,
  MapPinned,
  Plus,
  RefreshCcw,
  Sprout,
  Target,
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

type VillageIntelligence =
  Database['public']['Functions']['get_ngo_village_intelligence']['Returns'][number];
type Campaign = Tables<'ngo_campaigns'>;

type CampaignForm = {
  name: string;
  description: string;
  villages: string[];
  startDate: string;
  endDate: string;
  targetFarmers: string;
  targetTons: string;
};

const initialForm: CampaignForm = {
  name: '',
  description: '',
  villages: [],
  startDate: '',
  endDate: '',
  targetFarmers: '',
  targetTons: '',
};

const priorityStyles: Record<string, string> = {
  urgent: 'bg-destructive/15 text-destructive border-destructive/25',
  high: 'bg-warning/15 text-warning border-warning/25',
  medium: 'bg-accent/15 text-accent border-accent/25',
  low: 'bg-success/15 text-success border-success/25',
};

const chartColors = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))'];

const formatTons = (value: number) => `${Number(value || 0).toFixed(1)} t`;
const formatPercent = (value: number) => `${Math.round(value)}%`;

const getAdoptionRate = (row: VillageIntelligence) => {
  if (!row.farmers) return 0;
  return Math.round((Number(row.adopted_farmers || 0) / Number(row.farmers)) * 100);
};

const NGODashboard = () => {
  const { user } = useAuth();
  const location = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [villages, setVillages] = useState<VillageIntelligence[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [form, setForm] = useState<CampaignForm>(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState({
    risk: 'all',
    location: '',
    crop: 'all',
    activitySince: '',
  });

  const fetchDashboard = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError(null);

    const [villageRes, campaignRes] = await Promise.all([
      supabase.rpc('get_ngo_village_intelligence'),
      supabase
        .from('ngo_campaigns')
        .select('*')
        .eq('ngo_id', user.id)
        .order('created_at', { ascending: false }),
    ]);

    if (villageRes.error || campaignRes.error) {
      setError(villageRes.error?.message || campaignRes.error?.message || 'Unable to load NGO dashboard.');
      setVillages([]);
      setCampaigns([]);
    } else {
      setVillages(villageRes.data || []);
      setCampaigns(campaignRes.data || []);
    }

    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    const nextTab = location.hash.replace('#', '');
    if (['overview', 'villages', 'campaigns', 'farmers', 'reports'].includes(nextTab)) {
      setActiveTab(nextTab);
    } else {
      setActiveTab('overview');
    }
  }, [location.hash]);

  const totals = useMemo(() => {
    const farmers = villages.reduce((sum, row) => sum + Number(row.farmers || 0), 0);
    const reached = villages.reduce((sum, row) => sum + Number(row.active_farmers || 0), 0);
    const highRisk = villages.filter(row => Number(row.burning_risk || 0) >= 75).length;
    const available = villages.reduce((sum, row) => sum + Number(row.residue_available || 0), 0);
    const co2 = villages.reduce((sum, row) => sum + Number(row.co2_avoided || 0), 0);
    const submissions = villages.reduce((sum, row) => sum + Number(row.residue_submissions || 0), 0);
    const adopted = villages.reduce((sum, row) => sum + Number(row.adopted_farmers || 0), 0);
    const completed = villages.reduce((sum, row) => sum + Number(row.completed_tons || 0), 0);

    return { farmers, reached, highRisk, available, co2, submissions, adopted, completed };
  }, [villages]);

  const villageNames = useMemo(() => villages.map(row => row.village).sort(), [villages]);
  const activeCampaigns = campaigns.filter(campaign => campaign.status === 'active').length;

  const cropOptions = useMemo(() => {
    const crops = new Set<string>();
    villages.forEach(row => (row.crop_types || []).forEach(crop => crops.add(crop)));
    return [...crops].sort();
  }, [villages]);

  const getActiveInterventionCount = useCallback((village: string) => (
    campaigns.filter(campaign => campaign.status === 'active' && campaign.target_villages.includes(village)).length
  ), [campaigns]);

  const getInterventionStatus = useCallback((village: string) => {
    const assigned = campaigns.filter(campaign => campaign.target_villages.includes(village));
    if (assigned.some(campaign => campaign.status === 'active')) return 'active';
    if (assigned.some(campaign => campaign.status === 'planned')) return 'planned';
    if (assigned.length > 0 && assigned.every(campaign => campaign.status === 'completed')) return 'completed';
    if (assigned.length > 0) return 'paused';
    return 'not started';
  }, [campaigns]);

  const getPriorityScore = useCallback((row: VillageIntelligence) => calculateNGOPriorityScore({
    burningRisk: Number(row.burning_risk || 0),
    residueAvailable: Number(row.residue_available || 0),
    farmers: Number(row.farmers || 0),
    participatingFarmers: Number(row.active_farmers || 0),
    activeInterventions: getActiveInterventionCount(row.village),
  }), [getActiveInterventionCount]);

  const filteredVillages = useMemo(() => {
    return villages.filter(row => {
      const risk = Number(row.burning_risk || 0);
      const locationMatch = row.village.toLowerCase().includes(filters.location.trim().toLowerCase());
      const cropMatch = filters.crop === 'all' || (row.crop_types || []).includes(filters.crop);
      const dateMatch = !filters.activitySince || (row.latest_activity && new Date(row.latest_activity) >= new Date(filters.activitySince));
      const riskMatch = filters.risk === 'all'
        || (filters.risk === 'urgent' && risk >= 75)
        || (filters.risk === 'high' && risk >= 50 && risk < 75)
        || (filters.risk === 'medium' && risk >= 25 && risk < 50)
        || (filters.risk === 'low' && risk < 25);

      return locationMatch && cropMatch && dateMatch && riskMatch;
    });
  }, [filters, villages]);

  const priorityVillages = useMemo(() => (
    [...filteredVillages].sort((a, b) => getPriorityScore(b) - getPriorityScore(a)).slice(0, 8)
  ), [filteredVillages, getPriorityScore]);

  const topRiskVillages = useMemo(() => priorityVillages.slice(0, 6), [priorityVillages]);

  const toggleVillage = (village: string) => {
    setForm(current => ({
      ...current,
      villages: current.villages.includes(village)
        ? current.villages.filter(item => item !== village)
        : [...current.villages, village],
    }));
  };

  const createCampaign = async () => {
    if (!user?.id || saving) return;
    if (!form.name.trim() || form.villages.length === 0) {
      toast({
        title: 'Campaign needs a name and villages',
        description: 'Choose at least one monitored village before creating the campaign.',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    const { error: insertError } = await supabase.from('ngo_campaigns').insert({
      ngo_id: user.id,
      name: form.name.trim(),
      description: form.description.trim() || null,
      target_villages: form.villages,
      start_date: form.startDate || null,
      end_date: form.endDate || null,
      target_farmers: Number(form.targetFarmers || 0),
      target_tons: Number(form.targetTons || 0),
      status: 'planned',
    });

    if (insertError) {
      toast({ title: 'Could not create campaign', description: insertError.message, variant: 'destructive' });
    } else {
      toast({ title: 'Campaign created', description: 'The NGO campaign is ready to track.' });
      setForm(initialForm);
      await fetchDashboard();
    }

    setSaving(false);
  };

  const updateCampaignStatus = async (campaign: Campaign, status: Campaign['status']) => {
    const { error: updateError } = await supabase
      .from('ngo_campaigns')
      .update({ status })
      .eq('id', campaign.id)
      .eq('ngo_id', user?.id || '');

    if (updateError) {
      toast({ title: 'Could not update campaign', description: updateError.message, variant: 'destructive' });
      return;
    }

    setCampaigns(current => current.map(item => (item.id === campaign.id ? { ...item, status } : item)));
  };

  const getCampaignImpact = (campaign: Campaign) => {
    const assigned = villages.filter(row => campaign.target_villages.includes(row.village));
    const farmers = assigned.reduce((sum, row) => sum + Number(row.active_farmers || 0), 0);
    const tons = assigned.reduce((sum, row) => sum + Number(row.completed_tons || 0), 0);
    const co2 = assigned.reduce((sum, row) => sum + Number(row.co2_avoided || 0), 0);
    const farmersProgress = campaign.target_farmers ? Math.min(100, (farmers / campaign.target_farmers) * 100) : 0;
    const tonsProgress = Number(campaign.target_tons) ? Math.min(100, (tons / Number(campaign.target_tons)) * 100) : 0;

    return { farmers, tons, co2, farmersProgress, tonsProgress };
  };

  const downloadReport = () => {
    const headers = [
      'Village',
      'Farmers',
      'Farmers reached',
      'Adopted farmers',
      'Residue submissions',
      'Residue available tons',
      'Completed tons',
      'CO2 avoided',
      'Crop types',
      'Burning risk',
      'Priority score',
      'Priority label',
      'Intervention status',
    ];
    const rows = filteredVillages.map(row => [
      row.village,
      row.farmers,
      row.active_farmers,
      row.adopted_farmers,
      row.residue_submissions,
      row.residue_available,
      row.completed_tons,
      row.co2_avoided,
      (row.crop_types || []).join('; '),
      row.burning_risk,
      getPriorityScore(row),
      getNGOPriorityLabel(getPriorityScore(row)),
      getInterventionStatus(row.village),
    ]);
    const csv = [headers, ...rows].map(row => row.map(value => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `ngo-village-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const villageChartData = topRiskVillages.map(row => ({
    village: row.village,
    risk: Number(row.burning_risk || 0),
    residue: Number(row.residue_available || 0),
  }));
  const adoptionChartData = filteredVillages.slice(0, 8).map(row => ({ village: row.village, adoption: getAdoptionRate(row) }));
  const impactChartData = [
    { name: 'Available', value: Math.max(totals.available, 0) },
    { name: 'Collected', value: Math.max(totals.completed, 0) },
  ];

  const hasCoordinates = villages.some(row => row.avg_lat !== null && row.avg_lng !== null);
  const latValues = villages.map(row => Number(row.avg_lat)).filter(Number.isFinite);
  const lngValues = villages.map(row => Number(row.avg_lng)).filter(Number.isFinite);
  const minLat = latValues.length ? Math.min(...latValues) : 0;
  const maxLat = latValues.length ? Math.max(...latValues) : 1;
  const minLng = lngValues.length ? Math.min(...lngValues) : 0;
  const maxLng = lngValues.length ? Math.max(...lngValues) : 1;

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
            <h1 className="text-3xl font-bold tracking-tight">NGO Dashboard</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Village risk, farmer adoption, campaign progress, and verified environmental impact.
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
            window.history.replaceState(null, '', value === 'overview' ? '/ngo' : `/ngo#${value}`);
          }}
          className="space-y-6"
        >
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1 bg-muted/70 p-1">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="villages">Village Intelligence</TabsTrigger>
            <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
            <TabsTrigger value="farmers">Farmers</TabsTrigger>
            <TabsTrigger value="reports">Reports</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <PremiumStatCard title="Villages monitored" value={villages.length} icon={MapPinned} gradient="primary" subtext="Approved farmer villages" animated />
              <PremiumStatCard title="Farmers reached" value={totals.farmers} icon={Users} gradient="accent" subtext="Registered in monitored villages" animated />
              <PremiumStatCard title="Farmers participating" value={totals.reached} icon={Sprout} gradient="success" subtext="Farmers with residue submissions" animated />
              <PremiumStatCard title="High-risk villages" value={totals.highRisk} icon={AlertTriangle} gradient="destructive" subtext="Risk score 75 or higher" animated />
              <PremiumStatCard title="Residue available" value={Number(totals.available.toFixed(1))} icon={Wheat} gradient="primary" subtext="Tons available now" animated />
              <PremiumStatCard title="CO2 avoided" value={Number(totals.co2.toFixed(1))} icon={Leaf} gradient="success" subtext="From completed collections" animated />
              <PremiumStatCard title="Adoption rate" value={formatPercent(totals.farmers ? (totals.adopted / totals.farmers) * 100 : 0)} icon={BarChart3} gradient="accent" subtext="Sustainable reuse adoption" animated={false} />
            </div>

            <div className="grid gap-5 xl:grid-cols-3">
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card xl:col-span-2">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold">High-risk village watchlist</h2>
                  <p className="text-sm text-muted-foreground">Intervention priorities based on available residue and adoption progress.</p>
                </div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={villageChartData.length ? villageChartData : [{ village: 'No data', risk: 0, residue: 0 }]}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="village" tickLine={false} axisLine={false} fontSize={12} />
                    <YAxis tickLine={false} axisLine={false} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="risk" name="Burning risk" fill="hsl(var(--destructive))" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="residue" name="Residue tons" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </section>

              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold">Campaign status</h2>
                  <p className="text-sm text-muted-foreground">Active field work across assigned villages.</p>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Active campaigns</span>
                    <span className="text-2xl font-bold">{activeCampaigns}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Residue submissions</span>
                    <span className="text-2xl font-bold">{totals.submissions}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Adoption rate</span>
                    <span className="text-2xl font-bold">{formatPercent(totals.farmers ? (totals.adopted / totals.farmers) * 100 : 0)}</span>
                  </div>
                  <Progress value={totals.farmers ? (totals.adopted / totals.farmers) * 100 : 0} />
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="villages" className="space-y-6">
            <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Village intelligence filters</h2>
                <p className="text-sm text-muted-foreground">Filters use aggregate village data from existing residue, farmer, transaction, and campaign records.</p>
              </div>
              <div className="grid gap-3 md:grid-cols-4">
                <div className="space-y-2">
                  <Label htmlFor="ngo-risk-filter">Risk</Label>
                  <select id="ngo-risk-filter" value={filters.risk} onChange={event => setFilters({ ...filters, risk: event.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="all">All risk levels</option>
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ngo-location-filter">Location</Label>
                  <Input id="ngo-location-filter" value={filters.location} onChange={event => setFilters({ ...filters, location: event.target.value })} placeholder="Search village" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ngo-crop-filter">Crop</Label>
                  <select id="ngo-crop-filter" value={filters.crop} onChange={event => setFilters({ ...filters, crop: event.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="all">All crops</option>
                    {cropOptions.map(crop => <option key={crop} value={crop}>{crop}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ngo-date-filter">Activity since</Label>
                  <Input id="ngo-date-filter" type="date" value={filters.activitySince} onChange={event => setFilters({ ...filters, activitySince: event.target.value })} />
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
              <div className="mb-4 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">Risk map</h2>
                  <p className="text-sm text-muted-foreground">Village-level risk markers only; farmer addresses remain private.</p>
                </div>
                <Badge variant="outline">{hasCoordinates ? 'Mapped coordinates' : 'Ranked layout'}</Badge>
              </div>
              <div className="relative min-h-[300px] overflow-hidden rounded-lg border border-border/40 bg-muted/40">
                {filteredVillages.length === 0 ? (
                  <div className="flex h-[300px] items-center justify-center text-sm text-muted-foreground">No village intelligence available yet.</div>
                ) : (
                  filteredVillages.map((row, index) => {
                    const left = hasCoordinates && row.avg_lng !== null && maxLng !== minLng
                      ? 8 + ((Number(row.avg_lng) - minLng) / (maxLng - minLng)) * 84
                      : 14 + (index % 4) * 23;
                    const top = hasCoordinates && row.avg_lat !== null && maxLat !== minLat
                      ? 8 + ((maxLat - Number(row.avg_lat)) / (maxLat - minLat)) * 84
                      : 14 + Math.floor(index / 4) * 22;
                    const urgent = Number(row.burning_risk) >= 75;
                    return (
                      <div
                        key={row.village}
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                        style={{ left: `${Math.min(92, Math.max(8, left))}%`, top: `${Math.min(88, Math.max(12, top))}%` }}
                      >
                        <div className={`h-4 w-4 rounded-full border-2 shadow-lg ${urgent ? 'border-destructive bg-destructive' : 'border-primary bg-primary'}`} />
                        <div className="mt-1 min-w-28 rounded-md bg-background/95 px-2 py-1 text-xs shadow-sm">
                          <p className="font-medium">{row.village}</p>
                          <p className="text-muted-foreground">Risk {row.burning_risk}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="rounded-lg border border-border/50 bg-card/60 shadow-card">
              <div className="border-b border-border/50 p-5">
                <h2 className="text-lg font-semibold">Intervention priority</h2>
                <p className="text-sm text-muted-foreground">Deterministic score: burning risk, available residue, participation gap, minus active interventions.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50 text-left text-xs uppercase text-muted-foreground">
                      <th className="p-4">Village</th>
                      <th className="p-4">Priority score</th>
                      <th className="p-4">Priority</th>
                      <th className="p-4">Intervention status</th>
                      <th className="p-4">Signal summary</th>
                    </tr>
                  </thead>
                  <tbody>
                    {priorityVillages.map(row => {
                      const score = getPriorityScore(row);
                      const label = getNGOPriorityLabel(score);
                      return (
                        <tr key={row.village} className="border-b border-border/30">
                          <td className="p-4 font-medium">{row.village}</td>
                          <td className="p-4">
                            <div className="flex min-w-36 items-center gap-3">
                              <Progress value={score} className="h-2" />
                              <span className="w-8 text-right">{score}</span>
                            </div>
                          </td>
                          <td className="p-4">
                            <Badge className={priorityStyles[label] || priorityStyles.low} variant="outline">{label}</Badge>
                          </td>
                          <td className="p-4">{getInterventionStatus(row.village)}</td>
                          <td className="p-4 text-muted-foreground">
                            Risk {row.burning_risk}, {formatTons(Number(row.residue_available))}, {row.active_farmers}/{row.farmers} participating
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {priorityVillages.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No villages match these filters.</p>}
              </div>
            </section>

            <section className="rounded-lg border border-border/50 bg-card/60 shadow-card">
              <div className="border-b border-border/50 p-5">
                <h2 className="text-lg font-semibold">Village list</h2>
                <p className="text-sm text-muted-foreground">Burning risk, available biomass, and intervention priority.</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50 text-left text-xs uppercase text-muted-foreground">
                      <th className="p-4">Village</th>
                      <th className="p-4">Participating farmers</th>
                      <th className="p-4">Adoption</th>
                      <th className="p-4">Crops</th>
                      <th className="p-4">Residue</th>
                      <th className="p-4">Burning risk</th>
                      <th className="p-4">Intervention</th>
                      <th className="p-4">Latest activity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredVillages.map(row => (
                      <tr key={row.village} className="border-b border-border/30">
                        <td className="p-4 font-medium">{row.village}</td>
                        <td className="p-4">{row.active_farmers}/{row.farmers}</td>
                        <td className="p-4">{formatPercent(getAdoptionRate(row))}</td>
                        <td className="p-4 text-muted-foreground">{(row.crop_types || []).join(', ') || 'Not recorded'}</td>
                        <td className="p-4">{formatTons(Number(row.residue_available))}</td>
                        <td className="p-4">
                          <div className="flex min-w-36 items-center gap-3">
                            <Progress value={Number(row.burning_risk)} className="h-2" />
                            <span className="w-8 text-right">{row.burning_risk}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge className={priorityStyles[row.intervention_priority] || priorityStyles.low} variant="outline">
                            {getInterventionStatus(row.village)}
                          </Badge>
                        </td>
                        <td className="p-4 text-muted-foreground">
                          {row.latest_activity ? new Date(row.latest_activity).toLocaleDateString() : 'No activity'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredVillages.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">No villages match these filters.</p>}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="campaigns" className="space-y-6">
            <section className="grid gap-6 xl:grid-cols-[420px_1fr]">
              <div className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <div className="mb-4">
                  <h2 className="text-lg font-semibold">Create campaign</h2>
                  <p className="text-sm text-muted-foreground">Assign monitored villages and set adoption or residue collection targets.</p>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="campaign-name">Campaign name</Label>
                    <Input id="campaign-name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} placeholder="Stubble awareness drive" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="campaign-description">Field notes</Label>
                    <Textarea id="campaign-description" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })} placeholder="Training, collection awareness, or village meeting plan" />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="campaign-start">Start date</Label>
                      <Input id="campaign-start" type="date" value={form.startDate} onChange={event => setForm({ ...form, startDate: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="campaign-end">End date</Label>
                      <Input id="campaign-end" type="date" value={form.endDate} onChange={event => setForm({ ...form, endDate: event.target.value })} />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="target-farmers">Target farmers</Label>
                      <Input id="target-farmers" type="number" min="0" value={form.targetFarmers} onChange={event => setForm({ ...form, targetFarmers: event.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="target-tons">Target tons</Label>
                      <Input id="target-tons" type="number" min="0" step="0.1" value={form.targetTons} onChange={event => setForm({ ...form, targetTons: event.target.value })} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Assign villages</Label>
                    <div className="max-h-44 space-y-2 overflow-y-auto rounded-md border border-border/50 p-2">
                      {villageNames.length === 0 ? (
                        <p className="p-2 text-sm text-muted-foreground">No monitored villages available.</p>
                      ) : (
                        villageNames.map(village => (
                          <button
                            key={village}
                            type="button"
                            onClick={() => toggleVillage(village)}
                            className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors ${form.villages.includes(village) ? 'bg-primary/15 text-primary' : 'hover:bg-muted'}`}
                          >
                            <span>{village}</span>
                            {form.villages.includes(village) && <Target className="h-4 w-4" />}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                  <Button className="w-full" onClick={createCampaign} disabled={saving || villageNames.length === 0}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                    Create campaign
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-semibold">Track campaigns</h2>
                  <p className="text-sm text-muted-foreground">Campaign impact is calculated from assigned village activity.</p>
                </div>
                {campaigns.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                    No campaigns yet. Create one from monitored villages to begin tracking impact.
                  </div>
                ) : (
                  campaigns.map(campaign => {
                    const impact = getCampaignImpact(campaign);
                    return (
                      <article key={campaign.id} className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-semibold">{campaign.name}</h3>
                              <Badge variant="outline">{campaign.status}</Badge>
                            </div>
                            {campaign.description && <p className="mt-1 text-sm text-muted-foreground">{campaign.description}</p>}
                            <p className="mt-2 text-xs text-muted-foreground">
                              {campaign.target_villages.length} villages assigned
                              {campaign.start_date ? ` - ${new Date(campaign.start_date).toLocaleDateString()}` : ''}
                              {campaign.end_date ? ` to ${new Date(campaign.end_date).toLocaleDateString()}` : ''}
                            </p>
                          </div>
                          <select
                            value={campaign.status}
                            onChange={event => updateCampaignStatus(campaign, event.target.value)}
                            className="h-10 rounded-md border border-input bg-background px-3 text-sm"
                          >
                            <option value="planned">Planned</option>
                            <option value="active">Active</option>
                            <option value="paused">Paused</option>
                            <option value="completed">Completed</option>
                          </select>
                        </div>
                        <div className="mt-5 grid gap-4 md:grid-cols-3">
                          <div>
                            <p className="text-xs text-muted-foreground">Farmers reached</p>
                            <p className="text-2xl font-bold">{impact.farmers}</p>
                            <Progress className="mt-2 h-2" value={impact.farmersProgress} />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Campaign impact</p>
                            <p className="text-2xl font-bold">{formatTons(impact.tons)}</p>
                            <Progress className="mt-2 h-2" value={impact.tonsProgress} />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">CO2 avoided</p>
                            <p className="text-2xl font-bold">{Number(impact.co2 || 0).toFixed(1)}</p>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </section>
          </TabsContent>

          <TabsContent value="farmers" className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <PremiumStatCard title="Participation" value={totals.reached} icon={Sprout} gradient="primary" subtext="Farmers with submissions" animated />
              <PremiumStatCard title="Adoption" value={totals.adopted} icon={Leaf} gradient="success" subtext="Farmers with completed collection" animated />
              <PremiumStatCard title="Residue submissions" value={totals.submissions} icon={Wheat} gradient="accent" subtext="All submitted residue records" animated />
              <PremiumStatCard title="Adoption rate" value={formatPercent(totals.farmers ? (totals.adopted / totals.farmers) * 100 : 0)} icon={BarChart3} gradient="success" subtext="Across monitored villages" animated={false} />
            </div>

            <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Participation and adoption</h2>
                <p className="text-sm text-muted-foreground">Village-level farmer movement without exposing individual contact details.</p>
              </div>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={adoptionChartData.length ? adoptionChartData : [{ village: 'No data', adoption: 0 }]}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="village" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="adoption" name="Adoption %" fill="hsl(var(--success))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </section>
          </TabsContent>

          <TabsContent value="reports" className="space-y-6">
            <div className="grid gap-5 lg:grid-cols-3">
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <FileText className="mb-3 h-5 w-5 text-primary" />
                <h2 className="text-lg font-semibold">Environmental impact</h2>
                <p className="mt-1 text-sm text-muted-foreground">Completed collections avoided {Number(totals.co2).toFixed(1)} tons of CO2 and moved {formatTons(totals.completed)} into reuse.</p>
              </section>
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <Users className="mb-3 h-5 w-5 text-accent" />
                <h2 className="text-lg font-semibold">Adoption</h2>
                <p className="mt-1 text-sm text-muted-foreground">{totals.adopted} of {totals.farmers} monitored farmers have completed at least one collection.</p>
              </section>
              <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
                <CalendarDays className="mb-3 h-5 w-5 text-success" />
                <h2 className="text-lg font-semibold">Village progress</h2>
                <p className="mt-1 text-sm text-muted-foreground">{villages.length} villages monitored, with {totals.highRisk} currently marked urgent.</p>
              </section>
            </div>

            <section className="rounded-lg border border-border/50 bg-card/60 p-5 shadow-card">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Residue movement report</h2>
                  <p className="text-sm text-muted-foreground">Available biomass compared with completed collection volume.</p>
                </div>
                <Button onClick={downloadReport} disabled={villages.length === 0}>
                  <Download className="mr-2 h-4 w-4" />
                  Download CSV
                </Button>
              </div>
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={impactChartData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={94} paddingAngle={4}>
                    {impactChartData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default NGODashboard;
