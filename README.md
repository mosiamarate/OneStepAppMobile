# OneStep mobile

This directory is a separate Expo Router application. It is an incremental native migration and does not replace the Next.js app or the Capacitor WebView preview.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set the public Firebase client values for the same Firebase project used by the web app. Confirm `EXPO_PUBLIC_API_BASE_URL` points to the matching Next.js deployment.
3. From this directory, run `npm install` and `npm start`.

The app validates these public settings before loading. Do not put Firebase Admin credentials, Resend credentials, OTP secrets, or service-account files in this directory.

## Current mobile flows

- Firebase email/password login with React Native persistence.
- Signup, email verification, password recovery, and reset through the existing authenticated Next.js endpoints.
- A protected dashboard and daily mood check-in → task selection → focus timer flow.
- Resumable focus sessions, scheduled breaks, after-session reflections, and focus history.
- Profile settings, JSON data export, and confirmed account deletion.
- Fail-closed logout: the existing session endpoint must respond successfully before Firebase local state is cleared.

The native route guard reads the refreshed Firebase user's `emailVerified` state; it does not rely on the web session cookie. API requests that require identity use Firebase ID-token Bearer authentication.

Google OAuth is not included yet because the mobile platform client IDs have not been configured.

## Commands

```bash
npm start
npm run typecheck
npm run test:unit
npx expo-doctor
```

Android and iOS development builds require the respective native toolchains or a configured Expo cloud build. iOS native builds cannot be produced locally on Windows.
# onestepappmobile
