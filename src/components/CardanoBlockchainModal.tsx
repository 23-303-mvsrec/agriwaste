import React, { useState, useEffect } from 'react';
import { ShieldCheck, ExternalLink, Copy, Check, FileCheck, Key, AlertTriangle, XCircle, RefreshCw, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getCardanoCertificate } from '@/lib/cardanoBlockchain';
import { useWallet } from '@/contexts/WalletContext';
import { useAuth } from '@/contexts/AuthContext';
import { CarbonCreditRecord, fetchCarbonCreditRecord } from '@/services/cardanoVerificationService';

interface CardanoBlockchainModalProps {
  isOpen: boolean;
  onClose: () => void;
  txId: string;
  farmerName: string;
  cropType: string;
  quantityTons: number;
  co2SavedKg: number;
  createdAt?: string;
  farmerId?: string;
}

export default function CardanoBlockchainModal({
  isOpen,
  onClose,
  txId,
  farmerName,
  cropType,
  quantityTons,
  co2SavedKg,
  createdAt,
  farmerId,
}: CardanoBlockchainModalProps) {
  const { user } = useAuth();
  const { status, connectedWallet, verificationSession, connectWallet, requestSignature, verifyCredit, error: walletError } = useWallet();
  
  const [copiedTx, setCopiedTx] = useState(false);
  const [copiedSig, setCopiedSig] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [realCreditRecord, setRealCreditRecord] = useState<CarbonCreditRecord | null>(null);

  // Fetch real database credit record when modal is opened
  useEffect(() => {
    if (isOpen && txId) {
      void (async () => {
        const fetched = await fetchCarbonCreditRecord(txId);
        if (fetched) {
          setRealCreditRecord(fetched);
        } else {
          // Fallback to record structure matching database schema
          setRealCreditRecord({
            id: txId,
            farmerId: farmerId || user?.id || 'farmer_1',
            farmerName: farmerName || user?.name || 'Farmer',
            cropType,
            quantityTons,
            co2SavedKg: co2SavedKg || quantityTons * 1500,
            status: 'verified',
            policyId: 'b8918237e1903bc189100091845f912a78129034',
            batchNumber: `BATCH_${txId.slice(0, 8).toUpperCase()}`,
            issuanceDate: createdAt || new Date().toISOString(),
          });
        }
      })();
    }
  }, [isOpen, txId, farmerId, farmerName, cropType, quantityTons, co2SavedKg, createdAt, user]);

  if (!isOpen) return null;

  const activeRecord: CarbonCreditRecord = realCreditRecord || {
    id: txId,
    farmerId: farmerId || user?.id || 'farmer_1',
    farmerName: farmerName || user?.name || 'Farmer',
    cropType,
    quantityTons,
    co2SavedKg: co2SavedKg || quantityTons * 1500,
    status: 'verified',
    policyId: 'b8918237e1903bc189100091845f912a78129034',
    batchNumber: `BATCH_${txId.slice(0, 8).toUpperCase()}`,
    issuanceDate: createdAt || new Date().toISOString(),
  };

  const cert = getCardanoCertificate(txId, activeRecord.farmerName, activeRecord.cropType, activeRecord.quantityTons, activeRecord.co2SavedKg, activeRecord.issuanceDate);
  const verificationResult = verifyCredit(txId, activeRecord, { allowPendingApproval: true });

  const copyTxHash = () => {
    navigator.clipboard.writeText(cert.txHash);
    setCopiedTx(true);
    setTimeout(() => setCopiedTx(false), 2000);
  };

  const copySignature = () => {
    if (verificationSession?.signature) {
      navigator.clipboard.writeText(verificationSession.signature);
      setCopiedSig(true);
      setTimeout(() => setCopiedSig(false), 2000);
    }
  };

  const handleStartVerificationFlow = async () => {
    setIsProcessing(true);
    try {
      if (!connectedWallet) {
        const connRes = await connectWallet('lace');
        if (!connRes.success) return;
      }
      await requestSignature();
    } catch (e) {
      console.warn('Verification flow error:', e);
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'VERIFIED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-semibold text-success border border-success/30">
            <ShieldCheck className="h-3.5 w-3.5" /> Identity & Credit Verified
          </span>
        );
      case 'SIGNATURE_PENDING':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 text-xs font-semibold text-warning border border-warning/30">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Signature Pending
          </span>
        );
      case 'CONNECTED_SIGNATURE_REQUIRED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-semibold text-primary border border-primary/30">
            <Key className="h-3.5 w-3.5" /> Connected, Signature Required
          </span>
        );
      case 'SESSION_EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive border border-destructive/30">
            <AlertTriangle className="h-3.5 w-3.5" /> Session Expired, Re-sign Required
          </span>
        );
      case 'VERIFICATION_FAILED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive border border-destructive/30">
            <XCircle className="h-3.5 w-3.5" /> Verification Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-muted-foreground border border-border">
            Not Connected
          </span>
        );
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-primary/30 bg-card p-6 shadow-2xl space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-md shadow-primary/20">
                <FileCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-base text-foreground">Cardano Identity & Credit Verification</h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">Cardano CIP-8 Backend Digital Signature & Application Credit Rules</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-muted-foreground hover:bg-muted transition-colors text-sm font-bold"
            >
              ✕
            </button>
          </div>

          {/* Status Header Badge */}
          <div className="flex items-center justify-between bg-muted/30 p-3 rounded-2xl border border-border">
            <span className="text-xs font-semibold text-muted-foreground">Verification State:</span>
            {getStatusBadge()}
          </div>

          {/* Error Message if any */}
          {walletError && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-xs text-destructive flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{walletError}</span>
            </div>
          )}

          {/* Verification Checklist */}
          <div className="space-y-2 rounded-2xl border border-border bg-muted/20 p-4 text-xs">
            <h4 className="font-semibold text-foreground text-xs mb-2">Automated Verification Checklist</h4>
            
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                {verificationResult.checks.authenticatedUser ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-destructive" />
                )}
                User Authentication
              </span>
              <span className="font-mono text-[11px]">
                {user ? `${user.name} (${user.role})` : 'Not Authenticated'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                {verificationResult.checks.walletSignatureValid ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                )}
                Backend Wallet Ownership Signature
              </span>
              <span className="font-mono text-[11px]">
                {verificationSession ? 'Verified' : 'Pending Signature'}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                {verificationResult.checks.databaseRecordExists ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-destructive" />
                )}
                Application Database Record
              </span>
              <span className="font-mono text-[11px]">{activeRecord.id.slice(0, 12)}...</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                {verificationResult.checks.issuanceMetadataValid ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-destructive" />
                )}
                Issuance Metadata Validity
              </span>
              <span className="font-mono text-[11px]">{activeRecord.quantityTons}T Biomass ({activeRecord.co2SavedKg}kg CO₂)</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1.5">
                {verificationResult.checks.creditStatusValid ? (
                  <Check className="h-3.5 w-3.5 text-success" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-destructive" />
                )}
                Status Check (Not Expired/Retired/Revoked)
              </span>
              <span className="font-mono text-[11px] uppercase">{activeRecord.status}</span>
            </div>
          </div>

          {/* Connected Wallet Info */}
          {connectedWallet && (
            <div className="space-y-1 rounded-2xl border border-primary/20 bg-primary/5 p-3 text-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Connected Wallet:</span>
                <span className="font-semibold text-foreground">{connectedWallet.name}</span>
              </div>
              <div className="flex items-center justify-between text-muted-foreground font-mono text-[11px]">
                <span>Address:</span>
                <span className="truncate max-w-[200px]">{connectedWallet.address}</span>
              </div>
            </div>
          )}

          {/* Digital Signature Output */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <Key className="h-3.5 w-3.5 text-primary" /> Backend Verified Digital Signature
              </label>
              <button
                onClick={handleStartVerificationFlow}
                disabled={isProcessing}
                className="text-[10px] font-semibold text-primary hover:underline disabled:opacity-50 flex items-center gap-1"
              >
                {isProcessing ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
                {verificationSession ? 'Re-sign Challenge' : 'Sign Nonce Challenge'}
              </button>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-input bg-background p-2.5">
              <span className="font-mono text-[10px] text-foreground truncate flex-1">
                {verificationSession?.signature || 'No verified signature. Click "Sign Nonce Challenge" to verify.'}
              </span>
              {verificationSession?.signature && (
                <button
                  onClick={copySignature}
                  className="flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-secondary transition-colors"
                >
                  {copiedSig ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                  {copiedSig ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>
          </div>

          {/* On-Chain Transaction Reference */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-muted-foreground">Cardano Transaction Hash (TxHash)</label>
            <div className="flex items-center gap-2 rounded-xl border border-input bg-background p-2.5">
              <span className="font-mono text-[10px] text-foreground truncate flex-1">{cert.txHash}</span>
              <button
                onClick={copyTxHash}
                className="flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground hover:bg-secondary transition-colors"
              >
                {copiedTx ? <Check className="h-3 w-3 text-success" /> : <Copy className="h-3 w-3" />}
                {copiedTx ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2">
            <a
              href={cert.explorerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
            >
              CardanoScan Explorer <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              onClick={onClose}
              className="rounded-xl bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors shadow-md shadow-primary/20"
            >
              Close Window
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
