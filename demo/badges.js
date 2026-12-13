/**
 * Presentation rules for a SIMULATED identity status.
 * This is not an identity-verification implementation or an authorization check.
 * A future backend must determine and authenticate both inputs.
 */
export function getBadgeState({ verified = false, plan = "free" } = {}) {
  const isVerified = verified === true;
  const isPlus = plan === "plus";
  return Object.freeze({
    visible: isVerified,
    variant: isVerified ? (isPlus ? "premium" : "standard") : "none",
    label: isVerified ? "Identity verified · simulated" : "Not verified · simulated",
    verification: isVerified ? "Verified (simulated)" : "Not verified (simulated)",
    membership: isPlus ? "Plus (preview)" : "Free",
    explanation: isVerified
      ? "This demo simulates a completed identity check. Free and Plus show the same verification level. Blue styling indicates a Plus membership, not stronger verification or a guarantee that a message is safe."
      : "This demo account has no simulated identity check. A Plus membership does not grant a verified badge. No real identity checks are performed in this prototype.",
  });
}
