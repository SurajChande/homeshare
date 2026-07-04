# Phone Authentication — HomeShare

Complete guide for the phone number / SMS OTP authentication feature.
Covers Supabase configuration, Twilio setup, environment variables, and a testing checklist.

---

## Table of Contents

1. [Architecture](#architecture)
2. [Twilio Setup](#1-twilio-setup)
3. [Supabase Configuration](#2-supabase-configuration)
4. [Environment Variables](#3-environment-variables)
5. [Code Changes](#4-code-changes)
6. [Testing Checklist](#5-testing-checklist)

---

## Architecture

```
HomeShare App (Expo / React Native)
        │
        │  supabase.auth.signInWithOtp({ phone })
        │  supabase.auth.verifyOtp({ phone, token, type: 'sms' })
        ▼
Supabase Authentication
        │
        │  Twilio SMS provider (credentials stored only in Supabase)
        ▼
Twilio → SMS → User's phone
```

- The **frontend never communicates with Twilio directly**.
- Twilio credentials are **never stored in Expo / the client bundle**.
- All SMS delivery is handled by Supabase using the server-side Twilio integration.

---

## 1. Twilio Setup

### 1a. Create a Twilio account

1. Go to [twilio.com](https://www.twilio.com) and sign up or log in.
2. Complete phone verification and create a new project (e.g. "HomeShare").

### 1b. Get a phone number

1. In the Twilio Console, go to **Phone Numbers → Manage → Buy a number**.
2. Purchase a number with **SMS capability** in the region your users are in.
   - USA/Canada: a standard long code (+1 XXX-XXX-XXXX) works for testing.
   - Production: use a **Messaging Service** (see below) for higher deliverability.

### 1c. Create a Messaging Service (recommended for production)

A Messaging Service provides smart sender selection, scaling, and compliance tooling.

1. Go to **Messaging → Services → Create Messaging Service**.
2. Give it a name (e.g. "HomeShare Auth").
3. Add your purchased phone number as a sender.
4. Note the **Messaging Service SID** (starts with `MG...`).

### 1d. Collect credentials

You need the following values — they will be entered into the **Supabase Dashboard only**:

| Credential | Where to find it |
|---|---|
| **Account SID** | Twilio Console → Account Info |
| **Auth Token** | Twilio Console → Account Info |
| **Phone Number** | Your purchased number in E.164 format, e.g. `+14155551234` |
| **Messaging Service SID** | Messaging → Services → your service (optional but recommended) |

> **Security**: These credentials must NEVER appear in `.env`, the Expo project, or any client-side code.

---

## 2. Supabase Configuration

All steps below are performed in the **Supabase Dashboard** for your project.

### 2a. Enable Phone Auth provider

1. Go to **Authentication → Providers**.
2. Find **Phone** and toggle it **on**.
3. Leave **"Confirm phone"** enabled (this is the OTP verification step).

### 2b. Configure Twilio as the SMS provider

Still in **Authentication → Providers → Phone**:

| Field | Value |
|---|---|
| SMS Provider | `Twilio` |
| Twilio Account SID | `ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| Twilio Auth Token | `your-twilio-auth-token` |
| Twilio Message Service SID | `MGxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` (if using Messaging Service) |
| Twilio Phone Number | `+14155551234` (only if NOT using Messaging Service) |

Click **Save**.

### 2c. OTP settings

In **Authentication → Providers → Phone** (or **Authentication → Settings**):

| Setting | Recommended value |
|---|---|
| OTP Expiry | `600` seconds (10 minutes) |
| Max verification attempts | `5` |

### 2d. Rate limits

In **Authentication → Rate Limits**:

| Limit | Recommended |
|---|---|
| Token verifications per hour | `10` per email/phone (default) |
| OTP / Magic link emails per hour | Leave at default |

Adjust based on your expected traffic. Keep them conservative to prevent SMS fraud.

### 2e. Redirect URLs (for deep linking)

In **Authentication → URL Configuration**:

Add your app's redirect URLs if needed:
```
homeshare:///
exp://127.0.0.1:8081/  (local Expo Go)
https://your-cloudflare-pages-domain.pages.dev/
```

Phone OTP does not use redirect URLs (no email link), but keeping this configured
correctly is required for the existing email password-reset flow.

---

## 3. Environment Variables

The Expo app only needs the **existing** Supabase public keys. No new environment
variables are required for phone auth.

### `.env` (Expo app root)

```bash
# Already present — no changes needed
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

**No Twilio credentials should ever be added to `.env` or any client-side file.**

### Cloudflare Pages

If deploying the web build to Cloudflare Pages, ensure the same two environment
variables are set in the Cloudflare Pages dashboard under **Settings → Environment Variables**.

---

## 4. Code Changes

### Files modified

| File | What changed |
|---|---|
| `context/AuthContext.tsx` | Added `sendPhoneOtp()` and `verifyPhoneOtp()` methods and interface entries |
| `lib/auth-errors.ts` | Added phone-specific OTP error messages (expired, invalid, rate limit, SMS failure) |
| `app/(auth)/login.tsx` | Added **"Continue with Phone"** button in the cinematic landing card |
| `app/(auth)/email-login.tsx` | Added **Email / Phone tab switcher**; phone tab sends OTP and navigates to verify-otp |
| `app/(auth)/signup.tsx` | Added **Email / Phone tab switcher**; phone tab collects display name + number, sends OTP |
| `app/(auth)/_layout.tsx` | Registered `verify-otp` in the auth Stack navigator |

### Files created

| File | Purpose |
|---|---|
| `app/(auth)/verify-otp.tsx` | Reusable 6-digit OTP verification screen with countdown, resend, paste, and error handling |

### AuthContext API additions

```typescript
/** Send an SMS OTP to the given E.164 phone number via Supabase → Twilio. */
sendPhoneOtp(phone: string): Promise<void>

/**
 * Verify the SMS OTP and sign the user in (or up).
 * Pass displayName on phone sign-ups to ensure the profile is created correctly.
 */
verifyPhoneOtp(phone: string, token: string, displayName?: string): Promise<void>
```

### Phone number format

The app expects and validates **E.164** format:
- Starts with `+`
- Country code immediately after `+` (no spaces)
- 7–15 total digits

Examples: `+14155552671`, `+919876543210`, `+447911123456`

Users may type formatting characters (spaces, dashes, parentheses) — these are stripped
automatically before submission.

### Profile creation for phone users

After a successful phone OTP verification:

1. `verifyPhoneOtp` calls `supabase.auth.updateUser({ data: { display_name } })` (sign-ups only).
2. The fresh session is fetched and passed to `applySession`.
3. `applySession` → `loadProfile` → `ensureProfile()` — creates the `profiles` row if missing,
   using `user_metadata.display_name` as the initial display name.
4. Existing profiles are returned unchanged (idempotent).

Phone sign-in users who don't provide a display name will default to `'User'`; they can
update their name in Profile Settings after signing in.

---

## 5. Testing Checklist

### Prerequisites

- [ ] Supabase Phone Auth provider enabled with Twilio credentials
- [ ] At least one verified phone number available for testing
- [ ] `.env` has valid `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`

### Phone sign-up — new user

- [ ] Tap **"Continue with Phone"** on the landing screen
- [ ] Switch to the **Phone tab** on the sign-in screen
- [ ] (or) Open the Sign Up screen and switch to the **Phone tab**
- [ ] Enter a display name and phone number in E.164 format
- [ ] Tap **"Send verification code"**
- [ ] Receive SMS within ~30 seconds
- [ ] Enter the 6-digit code
- [ ] App navigates to `/(tabs)` (home feed)
- [ ] Profile is created in `public.profiles` with correct display name
- [ ] Sign out and sign in again to verify session restoration

### Phone sign-in — existing user

- [ ] Enter the phone number used during sign-up
- [ ] Tap **"Send code"**
- [ ] Receive SMS
- [ ] Enter code → app navigates to `/(tabs)`

### OTP screen behaviour

- [ ] Auto-focus on first box when screen opens
- [ ] Typing each digit moves focus to the next box automatically
- [ ] Backspace on an empty box moves focus to the previous box
- [ ] Paste a 6-digit code → all boxes fill and verification starts
- [ ] Incorrect code: shows inline error, clears boxes, focuses first box
- [ ] Expired code: shows "expired" error; tap **"Resend code"** to get a new one
- [ ] Resend countdown: 60-second timer visible; resend button hidden during countdown
- [ ] After resend: timer resets to 60 seconds and new SMS is received
- [ ] Loading indicator during verification

### Validation

- [ ] Empty phone number: shows validation error, does not call Supabase
- [ ] Invalid format (e.g. `12345`): shows friendly error message
- [ ] Short phone (too few digits): rejected
- [ ] Valid number with spaces/dashes (e.g. `+1 (415) 555-2671`): normalised and accepted

### Email auth — unchanged

- [ ] Landing screen **"Continue with Email"** still works
- [ ] Email login still works end-to-end
- [ ] Email sign-up still works end-to-end
- [ ] Password reset still works
- [ ] Email auth on Sign Up screen (Email tab) unchanged

### Session & persistence

- [ ] **Web**: close browser tab, reopen → session restored
- [ ] **iOS**: close app, reopen → session restored
- [ ] **Android**: close app, reopen → session restored
- [ ] Sign out clears session on all platforms

### Platform coverage

- [ ] Expo Go (iOS)
- [ ] Expo Go (Android)
- [ ] Expo Web (`npx expo start --web`)
- [ ] Cloudflare Pages deployment

### Error handling

- [ ] Network offline when sending OTP: `Alert` shown with message
- [ ] Network offline during OTP verification: `Alert` shown
- [ ] Wrong OTP entered 5+ times: rate-limit message shown, not a crash
- [ ] OTP sent, wait >10 minutes, enter code: "expired" message shown

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Could not send SMS" | Twilio credentials wrong in Supabase | Re-enter Account SID / Auth Token in Supabase Dashboard |
| SMS arrives but verification fails | Supabase OTP expiry too short | Increase OTP expiry to 600s |
| "Too many attempts" after first try | Supabase rate-limit set too low | Raise limit in Authentication → Rate Limits |
| No SMS received | Phone number not E.164 | Ensure number starts with `+` and country code |
| No SMS received on Twilio free trial | Twilio trial restrictions | Verify the destination number in the Twilio console |
| Profile shows "User" instead of display name | Race condition: sign-up without display name | User updates name in Profile Settings |
