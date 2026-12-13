/**
 * Presentation rules for a SIMULATED identity status.
 * This is not an identity-verification implementation or an authorization check.
 * Plan/membership is deliberately not an input. Live credentials need a backend.
 */
export function getBadgeState({ verified = false, verificationKind } = {}) {
  const isVerified = verified === true && verificationKind === "simulated";
  return Object.freeze({
    visible: isVerified,
    variant: isVerified ? "standard" : "none",
    label: isVerified ? "Sample verification · simulated" : "Not verified · simulated",
    verification: isVerified ? "Verified (simulated)" : "Not verified (simulated)",
    explanation: isVerified
      ? "This sample badge is simulated. Verification is free and independent of Plus. Use the separate DNS check to see real domain-control evidence; that is not personal identity verification."
      : "This demo account has no sample verification. Payment cannot create a badge. No personal identity checks are performed in this prototype.",
  });
}
