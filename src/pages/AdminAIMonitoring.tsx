import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { BrainCircuit, CheckCircle, Loader2, ShieldAlert } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

type PredictionLog = { id: string; prediction_type: string; prediction: Record<string, unknown>; confidence: number | null; context: Record<string, unknown>; model_version: string | null; status: string; review_outcome: string | null; error_message: string | null; created_at: string };
type LegacyListing = { id: string; crop_type: string; ai_confidence: number | null; quality_grade: string | null; created_at: string };

const AdminAIMonitoring = () => {
  const [logs, setLogs] = useState<PredictionLog[]>([]);
  const [legacy, setLegacy] = useState<LegacyListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState('all');

  const fetchData = async () => {
    const [logsResult, legacyResult] = await Promise.all([
      supabase.from('ai_prediction_logs').select('*').order('created_at', { ascending: false }),
      supabase.from('residue_listings').select('id, crop_type, ai_confidence, quality_grade, created_at').not('ai_confidence', 'is', null).order('created_at', { ascending: false }),
    ]);
    setLogs((logsResult.data || []) as PredictionLog[]);
    setLegacy((legacyResult.data || []) as LegacyListing[]);
    setLoading(false);
  };

  useEffect(() => { void fetchData(); }, []);

  const typedLogs = filterType === 'all' ? logs : logs.filter(log => log.prediction_type === filterType);
  const lowConfidence = typedLogs.filter(log => Number(log.confidence || 0) < 70);
  const analyzed = typedLogs.filter(log => log.confidence !== null);
  const averageConfidence = analyzed.length ? analyzed.reduce((sum, log) => sum + Number(log.confidence), 0) / analyzed.length : 0;
  const errors = logs.filter(log => log.error_message);
  const typeCounts = useMemo(() => ['residue_identification', 'burning_risk', 'reuse_recommendation'].map(type => ({ type, count: logs.filter(log => log.prediction_type === type).length })), [logs]);

  const review = async (id: string, outcome: 'correct' | 'incorrect' | 'needs_correction') => {
    const { error } = await supabase.from('ai_prediction_logs').update({ status: 'reviewed', review_outcome: outcome, reviewed_at: new Date().toISOString() }).eq('id', id);
    if (error) toast({ title: 'Review could not be saved', description: error.message, variant: 'destructive' });
    else { toast({ title: 'AI review saved' }); await fetchData(); }
  };

  if (loading) return <DashboardLayout><div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div></DashboardLayout>;
  return <DashboardLayout><div className="space-y-6">
    <div><h1 className="text-2xl font-bold">AI monitoring</h1><p className="text-sm text-muted-foreground mt-1">Stored prediction events and responsible-AI review status.</p></div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{[
      { label: 'Prediction volume', value: logs.length, icon: BrainCircuit, tone: 'text-primary' },
      { label: 'Average confidence', value: analyzed.length ? `${averageConfidence.toFixed(1)}%` : 'No data', icon: CheckCircle, tone: 'text-success' },
      { label: 'Low-confidence predictions', value: lowConfidence.length, icon: ShieldAlert, tone: 'text-warning' },
    ].map(card => <div key={card.label} className="bg-card rounded-xl p-5 shadow-card border border-border/50"><card.icon className={`w-5 h-5 ${card.tone} mb-3`} /><p className="text-2xl font-bold">{card.value}</p><p className="text-xs text-muted-foreground mt-1">{card.label}</p></div>)}</div>
    <div className="grid gap-4 md:grid-cols-3">{typeCounts.map(item => <div key={item.type} className="rounded-xl border border-border/50 bg-card p-4"><p className="text-xs text-muted-foreground">{item.type.replaceAll('_', ' ')}</p><p className="text-xl font-bold mt-1">{item.count}</p></div>)}</div>
    {errors.length > 0 && <div className="rounded-xl border border-warning/30 bg-warning/10 p-4"><p className="font-semibold text-warning">AI feedback/errors</p><p className="text-sm mt-1">{errors.length} logged inference error{errors.length === 1 ? '' : 's'} require attention.</p><ul className="mt-2 space-y-1 text-xs">{errors.slice(0, 5).map(error => <li key={error.id}>{new Date(error.created_at).toLocaleString()} — {error.error_message}</li>)}</ul></div>}
    <div className="flex items-center gap-3"><label className="text-sm font-medium">Prediction type</label><select value={filterType} onChange={event => setFilterType(event.target.value)} className="rounded-lg border border-input bg-background px-3 py-2 text-sm"><option value="all">All types</option><option value="residue_identification">Residue identification</option><option value="burning_risk">Burning risk</option><option value="reuse_recommendation">Reuse recommendation</option></select></div>
    <div className="rounded-xl border border-border/50 bg-card shadow-card overflow-hidden"><div className="p-5 border-b border-border/50"><h2 className="font-semibold">Low-confidence predictions</h2><p className="text-xs text-muted-foreground mt-1">Only persisted prediction events can be reviewed. Existing listing confidence is retained below as legacy data.</p></div>{lowConfidence.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">No low-confidence prediction events recorded.</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b border-border/50 text-left text-xs text-muted-foreground"><th className="p-4">Prediction</th><th className="p-4">Type</th><th className="p-4">Confidence</th><th className="p-4">Context</th><th className="p-4">Review status</th></tr></thead><tbody>{lowConfidence.map(log => <tr key={log.id} className="border-b border-border/30"><td className="p-4">{String(log.prediction.cropType || log.prediction.analysis || '—')}</td><td className="p-4">{log.prediction_type.replaceAll('_', ' ')}</td><td className="p-4 text-warning font-medium">{Number(log.confidence).toFixed(0)}%</td><td className="p-4 text-muted-foreground">{String(log.context.cropTypeHint || '—')}</td><td className="p-4"><p className="text-[10px] text-muted-foreground mb-1">{log.status === 'reviewed' ? `Reviewed: ${log.review_outcome?.replace('_', ' ')}` : 'Pending review'}</p><div className="flex flex-wrap gap-1">{(['correct', 'incorrect', 'needs_correction'] as const).map(outcome => <button key={outcome} onClick={() => review(log.id, outcome)} className={`rounded px-2 py-1 text-[10px] ${log.review_outcome === outcome ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-secondary'}`}>{outcome.replace('_', ' ')}</button>)}</div></td></tr>)}</tbody></table></div>}</div>
    {legacy.length > 0 && <div className="rounded-xl border border-border/50 bg-card shadow-card overflow-hidden"><div className="p-5 border-b border-border/50"><h2 className="font-semibold">Legacy residue classifications</h2></div><div className="p-4 text-sm text-muted-foreground">{legacy.length} historical listing classification{legacy.length === 1 ? '' : 's'} contain confidence scores. They predate review logging and are read-only.</div></div>}
  </div></DashboardLayout>;
};
export default AdminAIMonitoring;
