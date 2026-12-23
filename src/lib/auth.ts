import { isAuthApiError } from '@supabase/supabase-js';

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'That email and password don\'t match an account.',
  email_not_confirmed: 'Confirm your email address first. The link is in the email I sent you.',
  weak_password: 'Choose a longer password, at least 8 characters.',
  same_password: 'Choose a password you haven\'t used here before.',
  over_email_send_rate_limit: 'An email is already on its way. Wait a minute before asking for another.',
  over_request_rate_limit: 'Too many attempts. Wait a few minutes and try again.',
};

export function authMessage(error: unknown): string {
  const code = isAuthApiError(error) ? error.code : undefined;
  return (code && MESSAGES[code]) || "That didn't work. Check your connection and try again.";
}

/** Only paths on this site, so a crafted link can't send people elsewhere. */
export function safeNext(next: string | null): string {
  if (!next?.startsWith('/') || /^[/\\]{2}/.test(next)) return '/';
  try {
    const url = new URL(next, window.location.origin);
    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return '/';
    if (/^\/(?:sign-in|sign-up|forgot-password)\/?$/i.test(url.pathname)) return '/';
    return url.pathname + url.search;
  } catch {
    return '/';
  }
}
