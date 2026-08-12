import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import {
  generateVerificationNonce,
  verifyWalletSignatureBackend,
  verifyCarbonCreditLogic,
  NonceChallenge,
  WalletVerificationSession,
  CarbonCreditRecord,
  CarbonCreditVerificationResult,
} from '@/services/cardanoVerificationService';
import { connectCardanoWallet, signCardanoAuthMessage } from '@/lib/cardanoBlockchain';

export type VerificationState =
  | 'NOT_CONNECTED'
  | 'CONNECTED_SIGNATURE_REQUIRED'
  | 'SIGNATURE_PENDING'
  | 'VERIFIED'
  | 'VERIFICATION_FAILED'
  | 'SESSION_EXPIRED';

export interface ConnectedWallet {
  id: string;
  name: string;
  address: string;
  stakeAddress?: string;
}

interface WalletContextType {
  status: VerificationState;
  connectedWallet: ConnectedWallet | null;
  verificationSession: WalletVerificationSession | null;
  activeChallenge: NonceChallenge | null;
  error: string | null;
  isDemoMode: boolean;
  setDemoMode: (enabled: boolean) => void;
  connectWallet: (walletId?: string) => Promise<{ success: boolean; error?: string }>;
  requestSignature: () => Promise<{ success: boolean; error?: string }>;
  disconnectWallet: () => void;
  clearWalletState: () => void;
  verifyCredit: (
    creditId: string,
    creditRecord: CarbonCreditRecord,
    options?: { allowRetired?: boolean; allowPendingApproval?: boolean }
  ) => CarbonCreditVerificationResult;
}

const WalletContext = createContext<WalletContextType | null>(null);

const WALLET_KEYS = [
  'agriwaste_wallet_name',
  'agriwaste_wallet_address',
  'agriwaste_wallet_stake',
  'agriwaste_wallet_sig',
  'agriwaste_wallet_nonce',
  'agriwaste_wallet_session',
  'agriwaste_wallet_user_id',
  'cardano_wallet_id',
  'cardano_wallet_status',
];

export const WalletProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [status, setStatus] = useState<VerificationState>('NOT_CONNECTED');
  const [connectedWallet, setConnectedWallet] = useState<ConnectedWallet | null>(null);
  const [verificationSession, setVerificationSession] = useState<WalletVerificationSession | null>(null);
  const [activeChallenge, setActiveChallenge] = useState<NonceChallenge | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDemoMode, setIsDemoModeState] = useState<boolean>(true); // Default to true for easy hackathon judging

  const setDemoMode = (enabled: boolean) => {
    setIsDemoModeState(enabled);
  };

  /**
   * Completely clear all wallet-related state and storage
   */
  const clearWalletState = useCallback(() => {
    setStatus('NOT_CONNECTED');
    setConnectedWallet(null);
    setVerificationSession(null);
    setActiveChallenge(null);
    setError(null);

    // Purge localStorage and sessionStorage
    WALLET_KEYS.forEach((key) => {
      try {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      } catch (e) {
        console.warn('Storage clear notice:', e);
      }
    });
  }, []);

  /**
   * Guard: Ensure wallet verification session belongs to currently authenticated user ID
   */
  useEffect(() => {
    if (!user) {
      clearWalletState();
      return;
    }

    if (verificationSession) {
      if (verificationSession.userId !== user.id) {
        // User changed! Invalidate previous session immediately
        setVerificationSession(null);
        setActiveChallenge(null);
        setError('User session changed. Re-signature required for identity verification.');
        setStatus(connectedWallet ? 'CONNECTED_SIGNATURE_REQUIRED' : 'NOT_CONNECTED');
      }
    }
  }, [user, verificationSession, connectedWallet, clearWalletState]);

  /**
   * Connect CIP-30 Cardano Browser Extension
   */
  const connectWallet = async (walletId = 'lace'): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      const err = 'User must be authenticated before connecting Cardano wallet.';
      setError(err);
      return { success: false, error: err };
    }

    setError(null);
    try {
      const walletStatus = await connectCardanoWallet(walletId, { isDemoMode });
      if (!walletStatus.connected || !walletStatus.address) {
        const err = `No CIP-30 extension detected for ${walletId}. Please install Lace/Eternl/Nami extension or enable Demo Mode for judge testing.`;
        setStatus('VERIFICATION_FAILED');
        setError(err);
        return { success: false, error: err };
      }

      const walletInfo: ConnectedWallet = {
        id: walletStatus.id || walletId,
        name: walletStatus.name,
        address: walletStatus.address,
        stakeAddress: walletStatus.stakeAddress || walletStatus.address,
      };

      setConnectedWallet(walletInfo);
      setStatus('CONNECTED_SIGNATURE_REQUIRED');
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Error connecting to Cardano wallet extension';
      setStatus('VERIFICATION_FAILED');
      setError(err);
      return { success: false, error: err };
    }
  };

  /**
   * Request Backend Challenge Nonce & Obtain Verified Digital Signature
   */
  const requestSignature = async (): Promise<{ success: boolean; error?: string }> => {
    if (!user) {
      const err = 'User is not authenticated';
      setError(err);
      return { success: false, error: err };
    }

    if (!connectedWallet || !connectedWallet.address) {
      const err = 'No connected Cardano wallet found. Please connect your wallet first.';
      setError(err);
      return { success: false, error: err };
    }

    setStatus('SIGNATURE_PENDING');
    setError(null);

    try {
      // 1. Generate challenge nonce bound to user ID and connected wallet address
      const challenge = await generateVerificationNonce(user.id, connectedWallet.address);
      setActiveChallenge(challenge);

      // 2. Request digital signature from CIP-30 wallet
      const rawSig = await signCardanoAuthMessage(connectedWallet.id, connectedWallet.address);

      const timestamp = new Date().toISOString();

      // 3. Backend Verification Step
      const backendRes = await verifyWalletSignatureBackend({
        userId: user.id,
        walletAddress: connectedWallet.address,
        stakeAddress: connectedWallet.stakeAddress,
        nonce: challenge.nonce,
        signature: rawSig,
        timestamp,
      });

      if (!backendRes.success || !backendRes.session) {
        const err = backendRes.error || 'Backend signature verification failed';
        setStatus('VERIFICATION_FAILED');
        setError(err);
        setVerificationSession(null);
        return { success: false, error: err };
      }

      // Backend verification succeeded! Save session
      setVerificationSession(backendRes.session);
      setStatus('VERIFIED');
      setError(null);
      return { success: true };
    } catch (e: any) {
      const err = e?.message || 'Digital signature verification failed';
      setStatus('VERIFICATION_FAILED');
      setError(err);
      setVerificationSession(null);
      return { success: false, error: err };
    }
  };

  /**
   * Disconnect wallet
   */
  const disconnectWallet = () => {
    clearWalletState();
  };

  /**
   * Verify Carbon Credit against business rules and backend wallet signature
   */
  const verifyCredit = (
    creditId: string,
    creditRecord: CarbonCreditRecord,
    options?: { allowRetired?: boolean; allowPendingApproval?: boolean }
  ): CarbonCreditVerificationResult => {
    return verifyCarbonCreditLogic(creditId, user, verificationSession, creditRecord, options);
  };

  return (
    <WalletContext.Provider
      value={{
        status,
        connectedWallet,
        verificationSession,
        activeChallenge,
        error,
        isDemoMode,
        setDemoMode,
        connectWallet,
        requestSignature,
        disconnectWallet,
        clearWalletState,
        verifyCredit,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
};
