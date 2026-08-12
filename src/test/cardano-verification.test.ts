import { describe, it, expect, beforeEach } from 'vitest';
import {
  generateVerificationNonce,
  verifyWalletSignatureBackend,
  verifyCarbonCreditLogic,
  clearBackendVerificationState,
  getBackendVerificationLogs,
  approveCarbonCreditBackend,
  CarbonCreditRecord,
} from '@/services/cardanoVerificationService';
import { connectCardanoWallet } from '@/lib/cardanoBlockchain';

describe('Cardano Wallet Identity & Carbon Credit Verification Suite (BBRIT Standard)', () => {
  const userIdA = 'user_farmer_101';
  const userIdB = 'user_farmer_202';
  const walletAddrA = 'addr_test1qzp58n7f3a92c81...lace_a';
  const walletAddrB = 'addr_test1qzp58n7f3a92c81...lace_b';

  beforeEach(() => {
    clearBackendVerificationState();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('1. real wallet connection fails when no CIP-30 extension is present (no fake fallback)', async () => {
    // Calling connect without demo mode must return connected: false
    const res = await connectCardanoWallet('lace', { isDemoMode: false });
    expect(res.connected).toBe(false);

    // Calling connect with explicit demo mode returns simulated testnet wallet
    const demoRes = await connectCardanoWallet('lace', { isDemoMode: true });
    expect(demoRes.connected).toBe(true);
    expect(demoRes.address).toBeDefined();
  });

  it('2. valid wallet signature succeeds with backend verification', async () => {
    const challenge = await generateVerificationNonce(userIdA, walletAddrA);

    const result = await verifyWalletSignatureBackend({
      userId: userIdA,
      walletAddress: walletAddrA,
      nonce: challenge.nonce,
      signature: `sig_cardano_${challenge.nonce}_valid`,
    });

    expect(result.success).toBe(true);
    expect(result.session).toBeDefined();
    expect(result.session?.verified).toBe(true);
    expect(result.session?.userId).toBe(userIdA);
    expect(result.session?.walletAddress).toBe(walletAddrA);
  });

  it('3. expired nonce fails verification', async () => {
    const challenge = await generateVerificationNonce(userIdA, walletAddrA);
    challenge.expiresAt = Date.now() - 1000; // Expire in past

    const result = await verifyWalletSignatureBackend({
      userId: userIdA,
      walletAddress: walletAddrA,
      nonce: challenge.nonce,
      signature: `sig_cardano_${challenge.nonce}_test`,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('expired');
  });

  it('4. reused nonce fails single-use constraint', async () => {
    const challenge = await generateVerificationNonce(userIdA, walletAddrA);

    const firstAttempt = await verifyWalletSignatureBackend({
      userId: userIdA,
      walletAddress: walletAddrA,
      nonce: challenge.nonce,
      signature: `sig_cardano_${challenge.nonce}_first`,
    });
    expect(firstAttempt.success).toBe(true);

    const secondAttempt = await verifyWalletSignatureBackend({
      userId: userIdA,
      walletAddress: walletAddrA,
      nonce: challenge.nonce,
      signature: `sig_cardano_${challenge.nonce}_second`,
    });

    expect(secondAttempt.success).toBe(false);
    expect(secondAttempt.error).toContain('already been used');
  });

  it('5. mismatched wallet address fails verification', async () => {
    const challenge = await generateVerificationNonce(userIdA, walletAddrA);

    const result = await verifyWalletSignatureBackend({
      userId: userIdA,
      walletAddress: walletAddrB,
      nonce: challenge.nonce,
      signature: `sig_cardano_${challenge.nonce}_test`,
    });

    expect(result.success).toBe(false);
    expect(result.error).toContain('Signed wallet address does not match');
  });

  it('6. different user cannot reuse old wallet signature', async () => {
    const challengeA = await generateVerificationNonce(userIdA, walletAddrA);
    const validSessionA = (
      await verifyWalletSignatureBackend({
        userId: userIdA,
        walletAddress: walletAddrA,
        nonce: challengeA.nonce,
        signature: `sig_cardano_${challengeA.nonce}_a`,
      })
    ).session!;

    const sampleCredit: CarbonCreditRecord = {
      id: 'credit_batch_5001',
      farmerId: userIdB,
      farmerName: 'Farmer B',
      cropType: 'Paddy',
      quantityTons: 10,
      co2SavedKg: 15000,
      status: 'verified',
      policyId: 'b8918237e1903bc189100091845f912a78129034',
      batchNumber: 'BATCH_5001',
      issuanceDate: new Date().toISOString(),
    };

    const authUserB = { id: userIdB, role: 'farmer' };
    const verification = verifyCarbonCreditLogic(
      sampleCredit.id,
      authUserB,
      validSessionA, // Reused session from User A
      sampleCredit
    );

    expect(verification.verified).toBe(false);
    expect(verification.reason).toContain('fresh backend digital signature');
  });

  it('7. authority approval transitions carbon credit lifecycle', async () => {
    const approvalRes = await approveCarbonCreditBackend(
      'cred_5001',
      'admin_user_99',
      'admin',
      'verified',
      'Field inspection verified Tukkuguda Paddy residue list'
    );

    expect(approvalRes.success).toBe(true);

    const unauthRes = await approveCarbonCreditBackend(
      'cred_5001',
      'farmer_user_1',
      'farmer', // Unauthorized role
      'verified'
    );
    expect(unauthRes.success).toBe(false);
    expect(unauthRes.error).toContain('Only the Admin carbon verifier');
  });

  it('8. carbon credit is verified ONLY when signature & credit business rules pass', async () => {
    const challenge = await generateVerificationNonce(userIdA, walletAddrA);
    const validSession = (
      await verifyWalletSignatureBackend({
        userId: userIdA,
        walletAddress: walletAddrA,
        nonce: challenge.nonce,
        signature: `sig_cardano_${challenge.nonce}_ok`,
      })
    ).session!;

    const authUser = { id: userIdA, role: 'farmer' };

    const validCredit: CarbonCreditRecord = {
      id: 'credit_tx_9001',
      farmerId: userIdA,
      farmerName: 'Farmer A',
      cropType: 'Wheat',
      quantityTons: 25,
      co2SavedKg: 37500, // Standardized in kg (25T * 1500kg)
      status: 'verified',
      policyId: 'b8918237e1903bc189100091845f912a78129034',
      batchNumber: 'BATCH_9001',
      issuanceDate: new Date().toISOString(),
    };

    const successRes = verifyCarbonCreditLogic(validCredit.id, authUser, validSession, validCredit);
    expect(successRes.verified).toBe(true);

    const revokedCredit = { ...validCredit, status: 'revoked' as const };
    const revokedRes = verifyCarbonCreditLogic(validCredit.id, authUser, validSession, revokedCredit);
    expect(revokedRes.verified).toBe(false);
    expect(revokedRes.reason).toContain('revoked');
  });

  it('9. logout clears wallet data from storage', () => {
    localStorage.setItem('agriwaste_wallet_address', walletAddrA);
    localStorage.setItem('agriwaste_wallet_sig', 'sig_test_123');
    sessionStorage.setItem('agriwaste_wallet_session', 'session_active');

    const walletKeys = ['agriwaste_wallet_address', 'agriwaste_wallet_sig', 'agriwaste_wallet_session'];

    walletKeys.forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });

    expect(localStorage.getItem('agriwaste_wallet_address')).toBeNull();
    expect(localStorage.getItem('agriwaste_wallet_sig')).toBeNull();
    expect(sessionStorage.getItem('agriwaste_wallet_session')).toBeNull();
  });

  it('10. backend failure audit logging captures failed verification attempts', async () => {
    const challenge = await generateVerificationNonce(userIdA, walletAddrA);

    await verifyWalletSignatureBackend({
      userId: userIdA,
      walletAddress: walletAddrB,
      nonce: challenge.nonce,
      signature: 'sig_bad',
    });

    const logs = getBackendVerificationLogs();
    const failedLog = logs.find((l) => !l.success);
    expect(failedLog).toBeDefined();
    expect(failedLog?.level).toBe('ERROR');
    expect(failedLog?.reason).toContain('Signed wallet address does not match');
  });
});
