export function getAuthErrorMessage(error: unknown): string {
  const msg =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: string }).message)
      : 'Something went wrong';

  const lower = msg.toLowerCase();

  if (lower.includes('email not confirmed')) {
    return (
      'Your email is not confirmed yet. Open the link in the signup email, then try again.\n\n' +
      'For local testing, disable confirmation in Supabase: Authentication → Providers → Email → turn off "Confirm email".'
    );
  }

  if (lower.includes('invalid login credentials')) {
    return (
      'Incorrect email or password. If you just signed up, confirm your email first, or use the exact password from signup.'
    );
  }

  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try logging in instead.';
  }

  // OTP / phone errors
  if (lower.includes('token has expired') || lower.includes('otp expired')) {
    return 'This code has expired. Tap "Resend code" to get a new one.';
  }

  if (
    lower.includes('invalid otp') ||
    lower.includes('invalid token') ||
    lower.includes('token is invalid') ||
    lower.includes('otp is invalid')
  ) {
    return 'Incorrect code. Double-check the SMS and try again.';
  }

  if (
    lower.includes('phone') &&
    (lower.includes('invalid') || lower.includes('not supported'))
  ) {
    return 'Invalid phone number. Include your country code, e.g. +14155552671.';
  }

  if (
    lower.includes('sms') ||
    lower.includes('provider error') ||
    lower.includes('could not send')
  ) {
    return 'Could not send SMS. Check your phone number is correct and try again.';
  }

  if (
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('for security purposes')
  ) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }

  return msg;
}
