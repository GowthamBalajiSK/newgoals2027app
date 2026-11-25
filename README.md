# Only Three Goals for 2027

*Focus on what matters most.*

An offline Expo (React Native + TypeScript) app with three goals, their milestones, and optional daily reminders.

## Privacy and data
- All data stays on the device, saved with AsyncStorage (`otg.data` and `otg.reminders`, versioned `version: 1`).
- There is no backend, no account, no analytics, no ads and no network calls.
- Fonts (Poppins and Ionicons) are bundled in `assets/fonts` and inside the icon package, so nothing loads from the internet.
- **Cloud backup:** on Android, `android.allowBackup: false` turns off Auto Backup. **On iOS this is not possible:** Expo has no setting to exclude AsyncStorage files from iCloud/iTunes backup. Doing it would need custom native code (`NSURLIsExcludedFromBackupKey`), so app data may be included in the user's own encrypted iCloud device backup.

## Run
```bash
cd frontend
yarn install
npx expo start          # scan the QR code with Expo Go
```

## Build
Use the Emergent **Publish** button to make Android and iOS builds. Notification delivery, offline cold start and the native date and time pickers should be checked on an installed build on a real device.

## Structure
- `app/index.tsx`: home screen with the three goal cards
- `app/reminders.tsx`: reminders screen
- `src/data.ts`: goal storage. It fills in any missing fields and never overwrites existing data.
- `src/reminders.ts`: schedules, cancels and re-checks local daily notifications
- `src/components/*`: goal card, milestone row, bottom sheets, date and time picker, toast

## Reminders
- Off by default. Up to 3 daily times are allowed, and duplicate times are rejected.
- Uses an Expo local `DAILY` trigger in the device's local time zone. There are no JS timers and no push server.
- Saving cancels every earlier schedule before registering new ones. Turning reminders off cancels them all.
- At each launch the app compares its saved notification IDs with the OS schedule. It re-schedules only when they don't match, so restarts never create duplicates.
- Android: uses a "Daily reminders" channel and asks for POST_NOTIFICATIONS only when reminders are turned on. Exact-alarm permissions are blocked on purpose, so Android may deliver a reminder a few minutes late (Doze/battery optimisation).

## Known limitations
- The web preview cannot schedule notifications; there, dates and times are typed in instead of picked.
- Some Android phones (aggressive battery savers) may delay or drop scheduled notifications after a force-stop.
