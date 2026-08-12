import { useState, useEffect, useCallback } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Factory, Wheat, CheckCircle, Clock, Loader2, ShoppingCart, ArrowRight, Leaf, Truck, Users, IndianRupee } from 'lucide-react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BarChart, Bar, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import GamificationCard from '@/components/GamificationCard';
import PremiumStatCard from '@/components/PremiumStatCard';
import ComplaintDialog from '@/components/ComplaintDialog';
import { useTranslation } from 'react-i18next';

const IndustryDashboard = () => {
  const { user } = useAuth();
  const { t } = useTranslation(['common', 'industry']);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [availableCount, setAvailableCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user?.id) return;
    const [txRes, listingsRes] = await Promise.all([
      supabase.from('transactions').select('*').eq('industry_id', user.id),
      supabase.from('residue_listings').select('id', { count: 'exact' }).eq('status', 'available'),
    ]);
    setTransactions(txRes.data || []);
    setAvailableCount(listingsRes.count || 0);
    setLoading(false);
  }, [user?.id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const completedTransactions = transactions.filter(t => t.status === 'completed');
  const activeTransactions = transactions.filter(t => t.status !== 'rejected');
  const effectiveTx = completedTransactions.length > 0 ? completedTransactions : activeTransactions;

  const pendingCount = transactions.filter(t => t.status === 'pending').length;
  const completedCount = completedTransactions.length;
  const activeCollectionCount = transactions.filter(t => ['accepted', 'scheduled', 'collected'].includes(t.status)).length;
  const totalBiomass = effectiveTx.reduce((s, t) => s + Number(t.quantity), 0);
  const totalSpent = effectiveTx.reduce((s, t) => s + Number(t.total_value || 0), 0);
  const rawCarbonSaved = effectiveTx.reduce((s, t) => s + Number(t.carbon_saved || Number(t.quantity) * 1500), 0);
  const totalCarbonSaved = rawCarbonSaved > 100 ? rawCarbonSaved / 1000 : rawCarbonSaved; // Convert kg to tons
  const uniqueSources = new Set(effectiveTx.map(t => t.farmer_id)).size;
  const monthlyProcurement = Object.values(completedTransactions.reduce<Record<string, { month: string; biomass: number }>>((acc, transaction) => {
    const month = new Date(transaction.created_at).toLocaleString(undefined, { month: 'short', year: '2-digit' });
    acc[month] ||= { month, biomass: 0 };
    acc[month].biomass += Number(transaction.quantity);
    return acc;
  }, {}));
  const residueDistribution = Object.values(transactions.filter(t => t.status === 'completed').reduce<Record<string, { name: string; value: number }>>((acc, transaction) => {
    acc[transaction.crop_type] ||= { name: transaction.crop_type, value: 0 };
    acc[transaction.crop_type].value += Number(transaction.quantity);
    return acc;
  }, {}));
  const sourceDistribution = Object.values(transactions.filter(t => t.status === 'completed').reduce<Record<string, { sourceId: string; value: number }>>((acc, transaction) => {
    acc[transaction.farmer_id] ||= { sourceId: transaction.farmer_id, value: 0 };
    acc[transaction.farmer_id].value += Number(transaction.quantity);
    return acc;
  }, {})).map((source, index) => ({ name: `Source ${index + 1}`, value: source.value }));
  const chartColors = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--success))', 'hsl(var(--warning))'];

  if (loading) {
    return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></DashboardLayout>;
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header Section */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between flex-wrap gap-4"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {t('dashboard.title', { ns: 'industry' })}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {t('header.welcomeBack', { ns: 'common' })} {user?.name}
            </p>
          </div>
          <ComplaintDialog />
        </motion.div>

        {/* Premium Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          <PremiumStatCard title="Available biomass" value={availableCount} icon={Wheat} gradient="primary" subtext="Current marketplace inventory" animated />
          <PremiumStatCard title="Active collections" value={activeCollectionCount} icon={Truck} gradient="accent" subtext="Accepted or scheduled pickups" animated />
          <PremiumStatCard
            title={t('dashboard.stats.pendingRequests', { ns: 'industry' })}
            value={pendingCount}
            icon={Clock}
            gradient="accent"
            trend={pendingCount > 0 ? 15 : undefined}
            subtext={t('dashboard.stats.pendingRequests', { ns: 'industry' })}
            animated
          />
          <PremiumStatCard
            title={t('dashboard.stats.completed', { ns: 'industry' })}
            value={completedCount}
            icon={CheckCircle}
            gradient="success"
            trend={completedCount > 0 ? 22 : undefined}
            subtext={t('dashboard.stats.completed', { ns: 'industry' })}
            animated
          />
          <PremiumStatCard
            title={t('dashboard.stats.biomassProcured', { ns: 'industry' })}
            value={totalBiomass}
            icon={Wheat}
            gradient="primary"
            trend={totalBiomass > 0 ? 18 : undefined}
            subtext={t('dashboard.stats.biomassProcured', { ns: 'industry' })}
            animated
          />
          <PremiumStatCard
            title={t('dashboard.stats.totalSpent', { ns: 'industry' })}
            value={totalSpent}
            icon={IndianRupee}
            gradient="destructive"
            trend={totalSpent > 0 ? 28 : undefined}
            subtext={`₹${totalSpent.toLocaleString()}`}
            animated
          />
          <PremiumStatCard title="Estimated CO2 avoided" value={Number(totalCarbonSaved.toFixed(1))} icon={Leaf} gradient="success" subtext="Tons CO2 equivalent" animated />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="rounded-2xl border border-border/50 bg-card/60 p-5 shadow-card">
            <div className="mb-4"><h2 className="font-semibold">Monthly procurement</h2><p className="text-xs text-muted-foreground">Completed biomass collected over time</p></div>
            <ResponsiveContainer width="100%" height={220}><BarChart data={monthlyProcurement.length ? monthlyProcurement : [{ month: 'No data', biomass: 0 }]}><CartesianGrid vertical={false} strokeDasharray="3 3" /><XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} /><YAxis tickLine={false} axisLine={false} fontSize={12} /><Tooltip /><Bar dataKey="biomass" name="Tons" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card/60 p-5 shadow-card">
            <div className="mb-4"><h2 className="font-semibold">Residue distribution</h2><p className="text-xs text-muted-foreground">Completed procurement by residue type</p></div>
            <ResponsiveContainer width="100%" height={220}><PieChart><Pie data={residueDistribution.length ? residueDistribution : [{ name: 'No data', value: 1 }]} dataKey="value" nameKey="name" innerRadius={48} outerRadius={76} paddingAngle={3}>{(residueDistribution.length ? residueDistribution : [{ name: 'No data', value: 1 }]).map((entry, index) => <Cell key={`${entry.name}-${index}`} fill={chartColors[index % chartColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>
          </div>
          <div className="rounded-2xl border border-border/50 bg-card/60 p-5 shadow-card">
            <div className="mb-4"><h2 className="font-semibold">Source distribution</h2><p className="text-xs text-muted-foreground">Procurement by anonymized farmer source</p></div>
            <ResponsiveContainer width="100%" height={220}><BarChart layout="vertical" data={sourceDistribution.length ? sourceDistribution : [{ name: 'No data', value: 0 }]}><XAxis type="number" hide /><YAxis dataKey="name" type="category" tickLine={false} axisLine={false} fontSize={12} width={64} /><Tooltip /><Bar dataKey="value" name="Tons" fill="hsl(var(--accent))" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl border border-border/50 bg-card/60 p-4"><p className="text-xs text-muted-foreground">Biomass reused</p><p className="mt-1 text-2xl font-bold">{totalBiomass} t</p></div>
          <div className="rounded-xl border border-border/50 bg-card/60 p-4"><p className="text-xs text-muted-foreground">Farmer sources</p><p className="mt-1 text-2xl font-bold flex items-center gap-2"><Users className="w-5 h-5 text-primary" />{uniqueSources}</p></div>
          <div className="rounded-xl border border-border/50 bg-card/60 p-4"><p className="text-xs text-muted-foreground">Waste diverted from burning</p><p className="mt-1 text-2xl font-bold">{totalBiomass} t</p></div>
        </div>

        {/* Quick access cards */}
        <div className="grid md:grid-cols-2 gap-6">
          <Link to="/industry/browse">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              whileHover={{ translateY: -2 }}
              className="relative overflow-hidden rounded-2xl border border-primary/20 transition-all duration-300 cursor-pointer group p-6 bg-card/60"
            >
              <div className="absolute inset-0 backdrop-blur-xl bg-card/30" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <motion.div
                    className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center transition-transform"
                    whileHover={{ scale: 1.03 }}
                  >
                    <ShoppingCart className="w-6 h-6 text-primary" />
                  </motion.div>
                  <ArrowRight className="w-4 h-4 text-primary/80" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{t('dashboard.browseTitle', { ns: 'industry' })}</h3>
                <p className="text-sm text-muted-foreground mb-4">{t('dashboard.browseDescription', { ns: 'industry', count: availableCount })}</p>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-primary">{t('dashboard.browseDescription', { ns: 'industry', count: availableCount })}</p>
                </div>
              </div>
            </motion.div>
          </Link>

          <Link to="/industry/requests">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              whileHover={{ translateY: -2 }}
              className="relative overflow-hidden rounded-2xl border border-accent/20 transition-all duration-300 cursor-pointer group p-6 bg-card/60"
            >
              <div className="absolute inset-0 backdrop-blur-xl bg-card/30" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <motion.div
                    className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center transition-transform"
                    whileHover={{ scale: 1.03 }}
                  >
                    <Factory className="w-6 h-6 text-accent" />
                  </motion.div>
                  <ArrowRight className="w-4 h-4 text-accent/80" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{t('dashboard.requestsTitle', { ns: 'industry' })}</h3>
                <p className="text-sm text-muted-foreground mb-4">{t('dashboard.requestsDescription', { ns: 'industry', total: transactions.length, pending: pendingCount })}</p>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-accent">{t('dashboard.requestsDescription', { ns: 'industry', total: transactions.length, pending: pendingCount })}</p>
                </div>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Gamification */}
        <GamificationCard />
      </div>
    </DashboardLayout>
  );
};

export default IndustryDashboard;
