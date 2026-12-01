# PRD: Only Three Goals for 2027

## Original problem statement
A minimal, offline-first Expo (React Native + TypeScript) app with exactly three goals, milestones for each goal, and optional local daily reminders (up to 3). Data is stored only on the device: no backend, no accounts, no analytics. Poppins fonts are bundled locally. Premium light lavender design, no bottom navigation.

## User choices
- Milestones are reordered with move up / move down arrows.
- Only one goal can be open at a time.

## Architecture
- Expo Router with two screens: `/` (home) and `/reminders`.
- `src/data.ts`: versioned AsyncStorage data (`otg.data`, version 1). It fills in missing fields and never overwrites existing data.
- `src/reminders.ts`: expo-notifications DAILY triggers. It cancels all old schedules before re-scheduling, and at launch it compares saved IDs with the OS schedule to prevent duplicates.
- Native date and time pickers (@react-native-community/datetimepicker). The web preview uses typed input instead.
- Android: `allowBackup: false`. Exact-alarm permissions are blocked.

## Implemented (2026-06)
- Branding: home-screen name "Only Three"; three-ring target logo in the goal colours (icon, adaptive icon, splash, favicon).
- 3 goal cards: editable text, colour per goal (8 colours), expand/collapse.
- Milestones:
  - Add, edit, delete with confirmation, move up/down, mark done.
  - Target date with overdue indicator.
  - Next Milestone highlight, and an "All milestones completed" message.
- Reminders screen:
  - Master switch and up to 3 times; duplicates are blocked.
  - Edit and delete times, then Save.
  - If notification permission is denied, a banner offers Open Settings.
- Tapping a notification opens home. README added.

## Backlog
- P1: real-device QA of notification delivery and offline cold start.
- P2: optional iOS backup exclusion (needs a native module).
