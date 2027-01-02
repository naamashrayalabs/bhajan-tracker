# Bhajan Tracker — Release & Supabase Setup Checklist

App ID: `com.bhajantracker`  
Publisher: **Naam Ashraya Labs**

---

## 1. Environment Variables (`.env.local`)

Create `.env.local` in the project root (never commit `.env*` files):

```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
```

- **Never** embed or expose `service_role` in client code, `.env.local`, or Capacitor builds.
- If `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is omitted, the app runs in local-only guest mode with zero Supabase network calls.

---

## 2. Supabase Database & RLS Setup

1. Open your Supabase project → **SQL Editor**.
2. Paste and run the full contents of [`supabase/schema.sql`](../supabase/schema.sql).
3. Verify all 7 tables exist with Row Level Security (RLS) enabled:
   - `profiles`
   - `entries`
   - `mantra_entries`
   - `target_history`
   - `brahmacharya_days`
   - `wakeup_entries`
   - `settings`
4. Verify the `delete_my_cloud_data()` RPC function exists and is executable by `authenticated` users.

---

## 3. Two-Account RLS & Sync Verification

Before releasing to Google Play or the App Store, run this manual check with two separate test accounts (**Account A** and **Account B**):

1. **Guest / Local-Only Isolation:**
   - Sign out (or disable **Cloud Sync / Backup** in Settings → Account).
   - Log Naam, Mantra, Brahmacharya, and Wake Up entries; confirm zero Supabase network requests in DevTools.
2. **Opt-In Migration & Union Merge:**
   - Sign in as **Account A** and enable **Cloud Sync / Backup**.
   - Confirm a pre-merge snapshot is saved locally and local rows sync to Account A's tables.
3. **Cross-Account RLS Isolation:**
   - Sign in as **Account B** on another browser/device.
   - Confirm Account B cannot read, update, or delete any of Account A's rows (all queries are scoped by `auth.uid() = user_id`).
4. **Tombstone (`deleted_at`) Sync:**
   - Delete an entry on one device for Account A, sync, then sync on a second device for Account A.
   - Confirm the deleted entry stays deleted (`deleted_at` beats older edits).
5. **Export-Before-Delete & Account Cleanup:**
   - In Settings → Account → **Delete Account & Cloud Data**, confirm **Confirm Delete** stays gated until **Export JSON Backup** is completed.
   - Confirm `delete_my_cloud_data()` removes Account A's cloud rows and signs the session out cleanly.

---

## 4. Supabase Free-Tier Warnings

- **Inactivity Pause:** Supabase free-tier projects pause automatically after **7 days of inactivity**. Wake the project from the Supabase dashboard before testing, or upgrade to Pro before public launch.
- **Quota & Rate Limits:** If API quota or auth rate limits are exceeded, the app pauses cloud sync and surfaces a calm status banner in Settings without blocking local-only tracking.

---

## 5. Google Play & Upcoming iOS / Capacitor Prep

### Android (`com.bhajantracker`)
- `capacitor.config.ts` sets `appId: 'com.bhajantracker'`, `appName: 'Bhajan Tracker'`, and `webDir: 'dist'`.
- `android/app/src/main/AndroidManifest.xml` includes `android.permission.INTERNET`, `android:launchMode="singleTask"`, and `${applicationId}.fileprovider`.
- For native Google OAuth in Android builds, add a custom URL scheme `intent-filter` (e.g., `com.bhajantracker://login-callback`) in `AndroidManifest.xml` and register that redirect URL in **Supabase → Authentication → URL Configuration**.

### iOS (Upcoming)
- `AuthScreen.tsx` already gates the **Continue with Apple** button for iOS.
- Before building for iOS:
  - Enable **Sign in with Apple** in Apple Developer / Xcode capabilities and configure the Apple provider in Supabase Auth.
  - Register the custom OAuth redirect scheme (`CFBundleURLTypes` in `Info.plist`, e.g., `com.bhajantracker://login-callback`) and add it to Supabase Redirect URLs.
  - No hardcoded Android-only file paths are used in `src/`.

---

## 6. Local Capacitor Live-Reload (Dev Only)

`capacitor.config.ts` only enables `server.url` + `cleartext: true` when `CAP_SERVER_URL` is set in the environment, keeping release builds clean by default.

1. Start the Vite dev server (listens on `--host 0.0.0.0` at port `3000`):
   ```bash
   npm run dev
   ```
2. Sync Android with your dev server URL:
   - **Android Emulator:**
     ```powershell
     $env:CAP_SERVER_URL="http://10.0.2.2:3000"; npx cap sync android
     ```
   - **Physical Device on LAN (e.g., OnePlus 10 Pro):**
     ```powershell
     $env:CAP_SERVER_URL="http://<YOUR_LAN_IP>:3000"; npx cap sync android
     ```
3. **Cleanup before release:** Clear `CAP_SERVER_URL` and re-sync the production bundle so `server.url` / `cleartext` are removed from `android/`:
   ```powershell
   Remove-Item Env:CAP_SERVER_URL -ErrorAction SilentlyContinue
   npm run build && npx cap sync android
   ```
