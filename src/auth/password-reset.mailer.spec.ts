import { PasswordResetController } from './password-reset.controller';
import {
  buildPasswordResetLink,
  sendPasswordResetEmail,
  type Mailer,
} from './password-reset.mailer';

describe('buildPasswordResetLink', () => {
  it('places the token in the URL fragment instead of the query string', () => {
    const link = buildPasswordResetLink(
      'https://app.stellaraid.example/reset-password',
      'tok+en/with=special&chars',
    );
    const parsed = new URL(link);

    expect(parsed.origin + parsed.pathname).toBe(
      'https://app.stellaraid.example/reset-password',
    );
    expect(parsed.search).toBe('');
    expect(parsed.searchParams.has('token')).toBe(false);
    expect(parsed.hash).toBe('#token=tok%2Ben%2Fwith%3Dspecial%26chars');
    expect(new URLSearchParams(parsed.hash.slice(1)).get('token')).toBe(
      'tok+en/with=special&chars',
    );
  });

  it('replaces any pre-existing fragment on the base URL', () => {
    const link = buildPasswordResetLink(
      'https://app.stellaraid.example/reset-password#stale',
      'abc123',
    );

    expect(link).toBe(
      'https://app.stellaraid.example/reset-password#token=abc123',
    );
  });
});

describe('sendPasswordResetEmail', () => {
  it('delivers a fragment-based reset link usable by PasswordResetController.confirm', async () => {
    const sent: Array<{ to: string; subject: string; text: string }> = [];
    const mailer: Mailer = {
      send: (message) => {
        sent.push(message);
        return Promise.resolve();
      },
    };

    const rawToken = 'reset-token-123';
    await sendPasswordResetEmail(
      mailer,
      'user@stellaraid.example',
      'https://app.stellaraid.example/reset-password',
      rawToken,
    );

    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('user@stellaraid.example');
    expect(sent[0].text).not.toContain('?token=');

    const match = sent[0].text.match(/https:\/\/[^\s]+/);
    expect(match).not.toBeNull();

    const parsed = new URL(match![0]);
    expect(parsed.search).toBe('');
    const extractedToken = new URLSearchParams(parsed.hash.slice(1)).get(
      'token',
    );
    expect(extractedToken).toBe(rawToken);

    const resetCalls: Array<{ token: string; password: string }> = [];
    const controller = new PasswordResetController({
      resetPassword: (token, password) => {
        resetCalls.push({ token, password });
        return Promise.resolve();
      },
    });

    await controller.confirm({
      token: extractedToken!,
      password: 'new-secure-password',
    });

    expect(resetCalls).toEqual([
      { token: rawToken, password: 'new-secure-password' },
    ]);
  });
});
