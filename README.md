# Cold Start

A focus-first productivity app for iPhone: a daily deck of tasks, events and habits, focus sessions with ambient sound, breaks, streaks, rewards, projects with their own bots, reminders, and day, week and month reports.

Built with Expo SDK 58 (React Native). Data lives on the phone and, once you sign in under Settings › Sync and backup, syncs through Supabase.

## Run it on your iPhone (free, no Apple subscription)

The app runs inside **Expo Go**, a free App Store app. GitHub publishes each change for you, so you never build or deploy anything yourself.

### One-time setup (about 5 minutes, on any computer)

1. Create a free account at [expo.dev](https://expo.dev/signup).
2. In Expo, open **Account settings → Access tokens** and create a token. Copy it.
3. In this GitHub repo, open **Settings → Secrets and variables → Actions → New repository secret**. Name it `EXPO_TOKEN` and paste the token.
4. Open the **Actions** tab, pick **Publish to Expo Go**, and click **Run workflow**.

When the run finishes (about 3 minutes), its summary page shows a QR code.

### On the iPhone

1. Install **Expo Go** from the App Store and sign in with the same Expo account.
2. Scan the QR code from the run summary with the Camera app. Cold Start opens in Expo Go.
3. After that, Cold Start stays in Expo Go's project list. Every push to `main` or `app/expo-foundation` publishes a new version, and Expo Go picks it up the next time you open the app.

### What works in Expo Go

Everything in the app works, including local reminders and notifications, calendar import, ambient sounds, voice nudges and haptics. Native Home Screen widgets, Live Activities and Siri need a paid Apple Developer account and a standalone build, so they are not included.

## Develop

```bash
npm install
npx expo start          # scan the QR with Expo Go on the same Wi-Fi
npx expo start --web    # preview in a browser; add ?sample=1 to load a sample month
npx tsc --noEmit && npx eslint src
```

## Layout

- `src/app`: screens (expo-router)
- `src/ui`, `src/components`: UI kit and shared pieces
- `src/theme`: design tokens from the Cold Start Figma file
- `src/art`: bot, dot-digit, badge and logo generators
- `src/data`: store (zustand, saved on the device), derived stats, hooks
- `src/services`: notifications, calendar, sound, quick-add parsing, sample data
- `supabase/`: database migration (one `records` table with row level security) and the `signup` edge function
- `.github/workflows/publish.yml`: publishes to Expo Go with EAS Update
