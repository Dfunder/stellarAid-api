export interface Mailer {
  send(message: { to: string; subject: string; text: string }): Promise<void>;
}

/**
 * Build a password-reset link with the token in the URL fragment (`#token=...`)
 * so it is not sent to servers or recorded in proxy and access logs.
 */
export function buildPasswordResetLink(
  resetUrlBase: string,
  token: string,
): string {
  const baseUrl = resetUrlBase.split('#')[0];
  return `${baseUrl}#token=${encodeURIComponent(token)}`;
}

/** Deliver the reset token; creating a token without sending it is a no-op. */
export async function sendPasswordResetEmail(
  mailer: Mailer,
  to: string,
  resetUrlBase: string,
  token: string,
): Promise<void> {
  const link = buildPasswordResetLink(resetUrlBase, token);
  await mailer.send({
    to,
    subject: 'Reset your StellarAid password',
    text: `Use this link to choose a new password: ${link}\nIt expires soon. If you did not ask for this, ignore this email.`,
  });
}
