import { useCallback, useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { approveCarbonCreditBackend, CarbonCreditRecord, CarbonCreditStatus } from '@/services/cardanoVerificationService';
import { CheckCircle2, ClipboardCheck, Leaf, Loader2, MapPin, RotateCcw, ShieldCheck, XCircle } from 'lucide-react';

const statusLabel: Record<CarbonCreditStatus, string> = {
  draft: 'Preparing evidence',
  pending_verification: 'Ready for review',
  issued: 'Issued',
  verified: 'Verified',
  retired: 'Retired',
  revoked: 'Returned for correction',
};

const statusStyle: Record<CarbonCreditStatus, string> = {
  draft: 'bg-muted text-muted-foreground',
  pending_verification: 'bg-warning/15 text-warning',
  issued: 'bg-primary/15 text-primary',
  verified: 'bg-success/15 text-success',
  retired: 'bg-muted text-muted-foreground',
  revoked: 'bg-destructive/15 text-destructive',
};

function mapCredit(record: any): CarbonCreditRecord {
  return {
    id: record.id,
    transaction_id: record.transaction_id || undefined,
    farmerId: record.farmer_id,
    farmerName: record.farmer_name,
    village: record.village || 'Not recorded',
    cropType: record.crop_type,
    quantityTons: Number(record.quantity_tons),
    co2SavedKg: Number(record.co2_saved_kg),
    status: record.status as CarbonCreditStatus,
    policyId: record.policy_id || '',
    batchNumber: record.batch_number,
    issuanceDate: record.issuance_date || record.created_at,
    expiryDate: record.expiry_date || undefined,
    approverId: record.approver_id || undefined,
    approvedAt: record.approved_at || undefined,
    approvalNotes: record.approval_notes || undefined,
  };
}

export default function CarbonCreditVerification() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [credits, setCredits] = useState<CarbonCreditRecord[]>([]);
  const [selectedCredit, setSelectedCredit] = useState<CarbonCreditRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState('');

  const loadCredits = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('carbon_credit_records')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      toast({ title: 'Could not load the review queue', description: error.message, variant: 'destructive' });
    }

    const mapped = (data || []).map(mapCredit);
    setCredits(mapped);
    setSelectedCredit((current) => mapped.find((credit) => credit.id === current?.id) || mapped[0] || null);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    loadCredits();
  }, [loadCredits]);

  const pendingCredits = useMemo(
    () => credits.filter((credit) => credit.status === 'pending_verification'),
    [credits],
  );

  const updateStatus = async (status: 'verified' | 'revoked') => {
    if (!selectedCredit || !user) return;
    if (!notes.trim()) {
      toast({ title: 'Add a short review note', description: 'This creates a clear audit trail for the farmer and support team.', variant: 'destructive' });
      return;
    }

    setSaving(true);
    const result = await approveCarbonCreditBackend(selectedCredit.id, user.id, user.role, status, notes.trim());
    setSaving(false);

    if (!result.success) {
      toast({ title: 'Review was not saved', description: result.error, variant: 'destructive' });
      return;
    }

    toast({
      title: status === 'verified' ? 'Carbon credit verified' : 'Sent back for correction',
      description: 'The decision and review note were recorded.',
    });
    setNotes('');
    await loadCredits();
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-primary">Admin workspace</p>
            <h1 className="mt-1 text-2xl font-bold text-foreground">Carbon credit review</h1>
            <p className="mt-1 text-sm text-muted-foreground">Review completed collections and make the final carbon-credit decision.</p>
          </div>
          <div className="flex items-center gap-2 text-sm font-medium text-warning">
            <ClipboardCheck className="h-4 w-4" /> {pendingCredits.length} waiting for review
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)]">
          <section className="space-y-3" aria-label="Carbon credit review queue">
            <h2 className="text-sm font-semibold text-foreground">Review queue</h2>
            {loading ? (
              <div className="flex min-h-32 items-center justify-center border border-border bg-card"><Loader2 className="h-5 w-5 animate-spin text-primary" /></div>
            ) : credits.length === 0 ? (
              <div className="border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No completed collections need review right now.</div>
            ) : (
              <div className="space-y-2">
                {credits.map((credit) => (
                  <button
                    key={credit.id}
                    onClick={() => { setSelectedCredit(credit); setNotes(credit.approvalNotes || ''); }}
                    className={`w-full border p-4 text-left transition-colors ${selectedCredit?.id === credit.id ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-primary/40'}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-foreground">{credit.farmerName}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{credit.cropType} · {credit.quantityTons} tonnes</p>
                      </div>
                      <span className={`shrink-0 px-2 py-1 text-xs font-medium ${statusStyle[credit.status]}`}>{statusLabel[credit.status]}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="border border-border bg-card p-5">
            {selectedCredit ? (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Collection {selectedCredit.batchNumber}</p>
                    <h2 className="mt-1 text-xl font-bold text-foreground">{selectedCredit.farmerName}</h2>
                  </div>
                  <span className={`px-2 py-1 text-xs font-medium ${statusStyle[selectedCredit.status]}`}>{statusLabel[selectedCredit.status]}</span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="border border-border p-3"><p className="text-xs text-muted-foreground">Crop collected</p><p className="mt-1 font-semibold">{selectedCredit.cropType}</p></div>
                  <div className="border border-border p-3"><p className="text-xs text-muted-foreground">Quantity</p><p className="mt-1 font-semibold">{selectedCredit.quantityTons} tonnes</p></div>
                  <div className="border border-border p-3"><p className="text-xs text-muted-foreground">Estimated avoided CO2</p><p className="mt-1 font-semibold">{(selectedCredit.co2SavedKg / 1000).toFixed(1)} tonnes</p></div>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="h-4 w-4 text-primary" /> {selectedCredit.village}</div>

                {selectedCredit.status === 'pending_verification' ? (
                  <div className="space-y-3 border-t border-border pt-5">
                    <div>
                      <h3 className="font-semibold text-foreground">Review decision</h3>
                      <p className="mt-1 text-sm text-muted-foreground">Confirm that the completed collection matches the available evidence, then record a short note.</p>
                    </div>
                    <textarea
                      value={notes}
                      onChange={(event) => setNotes(event.target.value)}
                      placeholder="Example: Weighbridge receipt and collection photo match the transaction."
                      rows={3}
                      className="w-full border border-input bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <div className="flex flex-wrap justify-end gap-2">
                      <button onClick={() => updateStatus('revoked')} disabled={saving} className="inline-flex items-center gap-2 border border-destructive/30 px-4 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50"><RotateCcw className="h-4 w-4" /> Return for correction</button>
                      <button onClick={() => updateStatus('verified')} disabled={saving} className="inline-flex items-center gap-2 bg-success px-4 py-2 text-sm font-medium text-success-foreground hover:bg-success/90 disabled:opacity-50"><CheckCircle2 className="h-4 w-4" /> Verify credit</button>
                    </div>
                  </div>
                ) : (
                  <div className="border-t border-border pt-5">
                    <p className="flex items-center gap-2 text-sm font-medium text-foreground"><ShieldCheck className="h-4 w-4 text-success" /> Decision recorded</p>
                    {selectedCredit.approvalNotes && <p className="mt-2 text-sm text-muted-foreground">{selectedCredit.approvalNotes}</p>}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex min-h-72 flex-col items-center justify-center text-center text-muted-foreground"><Leaf className="mb-3 h-8 w-8" /><p className="text-sm">Select a collection to review.</p></div>
            )}
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
}
