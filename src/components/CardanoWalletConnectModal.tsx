import React, { useState, useEffect } from 'react';
import { Wallet, ShieldCheck, Check, ExternalLink, Loader2, Zap, AlertTriangle, Key, XCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getInstalledCardanoWallets, CardanoWalletMetadata } from '@/lib/cardanoBlockchain';
import { useWallet } from '@/contexts/WalletContext';
import { useAuth } from '@/contexts/AuthContext';

interface CardanoWalletConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CardanoWalletConnectModal({
  isOpen,
  onClose,
  onSuccess,
}: CardanoWalletConnectModalProps) {
  const { user } = useAuth();
  const { status, connectedWallet, verificationSession, error: walletError, connectWallet, requestSignature, disconnectWallet } = useWallet();
  const [installed, setInstalled] = useState<CardanoWalletMetadata[]>([]);
  const [connectingId, setConnectingId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const wallets = getInstalledCardanoWallets();
      setInstalled(wallets);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const defaultWallets = [
    { id: 'lace', name: 'Lace Wallet (Chrome Extension)', recommended: true },
    { id: 'eternl', name: 'Eternl Wallet' },
    { id: 'nami', name: 'Nami Wallet' },
    { id: 'flint', name: 'Flint Wallet' },
  ];

  const handleConnectAndSign = async (walletId: string) => {
    setConnectingId(walletId);
    try {
      const connRes = await connectWallet(walletId);
      if (connRes.success) {
        const sigRes = await requestSignature();
        if (sigRes.success && onSuccess) {
          onSuccess();
        }
      }
    } catch (e) {
      console.warn('Wallet connection error:', e);
    } finally {
      setConnectingId(null);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md overflow-hidden rounded-3xl border border-primary/30 bg-card p-6 shadow-2xl space-y-5"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-accent text-white shadow-md shadow-primary/20">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">Cardano Identity Verification</h3>
                <p className="text-xs text-muted-foreground">CIP-8 / CIP-30 Signature Proof of Ownership</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="rounded-full p-1.5 text-muted-foreground hover:bg-muted transition-colors text-sm font-bold"
            >
              ✕
            </button>
          </div>

          {/* User Auth Banner */}
          <div className="rounded-2xl bg-muted/30 p-3 border border-border text-xs flex items-center justify-between">
            <span className="text-muted-foreground">Authenticated User:</span>
            <span className="font-bold text-foreground">{user?.name} ({user?.email})</span>
          </div>

          {/* Wallet Status Banner */}
          {status === 'VERIFIED' && verificationSession && (
            <div className="rounded-2xl border border-success/30 bg-success/10 p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 font-bold text-success">
                <ShieldCheck className="w-4 h-4" /> Identity Verified via Backend Signature
              </div>
              <div className="text-[11px] text-muted-foreground space-y-1 font-mono">
                <p>Wallet: {connectedWallet?.name}</p>
                <p>Address: {connectedWallet?.address}</p>
                <p className="truncate">Sig: {verificationSession.signature}</p>
              </div>
              <button
                onClick={disconnectWallet}
                className="w-full py-1.5 rounded-xl bg-destructive/10 text-destructive text-[11px] font-semibold hover:bg-destructive/20 transition-colors"
              >
                Disconnect & Reset Wallet
              </button>
            </div>
          )}

          {walletError && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-xs text-destructive flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0" />
              <span>{walletError}</span>
            </div>
          )}

          {/* Wallet Options */}
          {status !== 'VERIFIED' && (
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-muted-foreground">Choose Cardano CIP-30 Extension</label>

              {defaultWallets.map((w) => {
                const isInstalled = installed.some((i) => i.id === w.id);
                const isConnecting = connectingId === w.id;

                return (
                  <button
                    key={w.id}
                    onClick={() => handleConnectAndSign(w.id)}
                    disabled={!!connectingId}
                    className="w-full flex items-center justify-between p-3.5 rounded-2xl border border-border bg-background hover:border-primary/50 hover:bg-primary/5 transition-all text-left group disabled:opacity-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                        ₳
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs text-foreground">{w.name}</span>
                          {w.recommended && (
                            <span className="text-[10px] bg-primary/15 text-primary px-2 py-0.5 rounded-full font-bold">
                              Recommended
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-muted-foreground">
                          {isInstalled ? 'Installed & Ready' : 'CIP-30 Browser Extension'}
                        </span>
                      </div>
                    </div>

                    {isConnecting ? (
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    ) : (
                      <span className="text-xs font-semibold text-primary group-hover:translate-x-0.5 transition-transform">
                        Sign & Verify $\rightarrow$
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Verification Rules Notice */}
          <div className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-primary">
              <Zap className="w-4 h-4" /> Identity Verification Purpose
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Cardano wallet is used <strong>only</strong> for proving wallet ownership with a digital signature. Carbon credit validity requires database verification, project linkage, and metadata checks.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
