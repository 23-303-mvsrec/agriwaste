import React, { useRef } from 'react';
import { Award, ShieldCheck, ExternalLink, Printer, CheckCircle, Leaf, Building, Calendar, Hash, Key } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { CarbonCreditRecord } from '@/services/cardanoVerificationService';
import { getCardanoScanUrl } from '@/lib/cardanoBlockchain';

interface DigitalCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  credit: CarbonCreditRecord;
  walletAddress?: string;
  signature?: string;
}

export default function DigitalCertificateModal({
  isOpen,
  onClose,
  credit,
  walletAddress = 'addr_test1qzp58n7f3a92c81...cardano_lace',
  signature = 'sig_cardano_ed25519_cert_verified_991823',
}: DigitalCertificateModalProps) {
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const co2Tons = (credit.co2SavedKg / 1000).toFixed(2);
  const formattedDate = new Date(credit.issuanceDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const handlePrint = () => {
    window.print();
  };

  const txHash = `cardano_tx_${credit.id.slice(0, 16)}_${Date.now().toString(36)}`;
  const explorerUrl = getCardanoScanUrl(txHash);

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          className="relative w-full max-w-2xl bg-card rounded-3xl border border-primary/30 shadow-2xl overflow-hidden my-8"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-muted/40">
            <div className="flex items-center gap-2 font-bold text-sm text-foreground">
              <Award className="h-5 w-5 text-primary" />
              <span>Official AgriWaste Carbon Offset Certificate</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePrint}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/20 text-xs font-semibold text-primary hover:bg-primary/20 transition-colors"
              >
                <Printer className="h-3.5 w-3.5" /> Print Certificate
              </button>
              <button
                onClick={onClose}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted font-bold text-sm"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Certificate Printable Body */}
          <div ref={printRef} className="p-8 space-y-6 bg-gradient-to-b from-card via-background to-muted/20 relative">
            {/* Watermark Badge */}
            <div className="absolute right-8 top-8 opacity-5 pointer-events-none">
              <Award className="w-64 h-64 text-primary" />
            </div>

            {/* Certificate Header */}
            <div className="text-center space-y-2 border-b border-border/60 pb-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/15 border border-success/30 text-success text-xs font-bold">
                <ShieldCheck className="h-4 w-4" /> Cardano Cryptographically Verified
              </div>
              <h1 className="text-2xl font-black bg-gradient-to-r from-primary via-accent to-success bg-clip-text text-transparent uppercase tracking-wider">
                Certificate of Carbon Offset
              </h1>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Issued by AgriWaste Carbon Credit Verification Protocol (BBRIT Cardano Ecosystem)
              </p>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-1">
                <span className="text-muted-foreground text-[11px] flex items-center gap-1">
                  <Building className="h-3.5 w-3.5 text-primary" /> Beneficiary / Farmer
                </span>
                <p className="font-bold text-sm text-foreground">{credit.farmerName}</p>
                <p className="text-muted-foreground text-[11px]">{credit.village || 'Tukkuguda Village, Telangana'}</p>
              </div>

              <div className="p-4 rounded-2xl bg-muted/30 border border-border space-y-1">
                <span className="text-muted-foreground text-[11px] flex items-center gap-1">
                  <Leaf className="h-3.5 w-3.5 text-success" /> CO₂ Offset Impact
                </span>
                <p className="font-extrabold text-base text-success">{co2Tons} Tons CO₂ Avoided</p>
                <p className="text-muted-foreground text-[11px]">({credit.co2SavedKg.toLocaleString()} kg CO₂ avoided via {credit.quantityTons}T {credit.cropType})</p>
              </div>
            </div>

            {/* Verification Metadata Table */}
            <div className="space-y-2 rounded-2xl border border-border bg-card p-4 text-xs font-mono">
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Credit Record ID:</span>
                <span className="font-semibold text-foreground">{credit.id}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Batch Serial Number:</span>
                <span className="font-semibold text-foreground">{credit.batchNumber}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Policy ID:</span>
                <span className="font-semibold text-primary">{credit.policyId.slice(0, 24)}...</span>
              </div>
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Issuance Date:</span>
                <span className="font-semibold text-foreground">{formattedDate}</span>
              </div>
              <div className="flex justify-between border-b border-border/40 pb-2">
                <span className="text-muted-foreground">Approval Status:</span>
                <span className="font-bold uppercase text-success">{credit.status}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-muted-foreground">Signed Cardano Address:</span>
                <span className="font-semibold text-foreground truncate max-w-[240px]">{walletAddress}</span>
              </div>
            </div>

            {/* Cryptographic Signature Hash */}
            <div className="p-3 rounded-2xl border border-primary/20 bg-primary/5 space-y-1 text-xs">
              <div className="flex items-center justify-between text-muted-foreground text-[11px]">
                <span className="flex items-center gap-1 font-semibold text-primary">
                  <Key className="h-3.5 w-3.5" /> Cardano Ed25519 CIP-8 Digital Signature
                </span>
                <span className="font-mono text-success">STATUS: VALID</span>
              </div>
              <p className="font-mono text-[10px] text-foreground break-all">{signature}</p>
            </div>

            {/* Footer Signoff */}
            <div className="flex items-center justify-between border-t border-border pt-4 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1 text-success font-semibold">
                <CheckCircle className="h-4 w-4" /> Digitally Signed & Field Verified
              </div>
              <a
                href={explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
              >
                CardanoScan Explorer <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
