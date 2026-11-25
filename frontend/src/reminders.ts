// Daily reminders: native local notifications only (no server, no timers).
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { storage } from "@/src/utils/storage";

export type ReminderTime = { id: string; hour: number; minute: number };
export type ReminderSettings = { version: 1; enabled: boolean; times: ReminderTime[]; scheduledIds: string[] };
export type PermissionState = "granted" | "undetermined" | "denied" | "blocked";

const KEY = "otg.reminders";
export const MAX_REMINDERS = 3;
export const CHANNEL_ID = "daily-reminders";
export const supportsScheduling = Platform.OS !== "web";

export const NOTIFICATION_TITLE = "Only Three Goals for 2027";
export const NOTIFICATION_BODY = "Take a moment to review your three goals and your next milestones.";

const defaults = (): ReminderSettings => ({ version: 1, enabled: false, times: [], scheduledIds: [] });

export const sortTimes = (t: ReminderTime[]) =>
  [...t].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));

export async function loadReminders(): Promise<ReminderSettings> {
  const raw = await storage.getItem<string | null>(KEY, null);
  if (raw == null) return defaults();
  try {
    const p = JSON.parse(raw);
    return {
      version: 1,
      enabled: !!p.enabled,
      times: Array.isArray(p.times)
        ? p.times
            .filter((t: any) => Number.isInteger(t?.hour) && Number.isInteger(t?.minute) && t.hour >= 0 && t.hour < 24 && t.minute >= 0 && t.minute < 60)
            .slice(0, MAX_REMINDERS)
        : [],
      scheduledIds: Array.isArray(p.scheduledIds) ? p.scheduledIds : [],
    };
  } catch {
    return defaults();
  }
}

async function saveReminders(s: ReminderSettings) {
  await storage.setItem(KEY, JSON.stringify(s));
}

export async function getPermission(): Promise<PermissionState> {
  if (!supportsScheduling) return "granted";
  try {
    const p = await Notifications.getPermissionsAsync();
    if (p.granted) return "granted";
    if (p.status === "undetermined") return "undetermined";
    return p.canAskAgain ? "denied" : "blocked";
  } catch {
    return "denied";
  }
}

export async function requestPermission(): Promise<PermissionState> {
  if (!supportsScheduling) return "granted";
  try {
    await ensureChannel(); // Android 13+ shows the prompt only once a channel exists
    const p = await Notifications.requestPermissionsAsync();
    if (p.granted) return "granted";
    return p.canAskAgain ? "denied" : "blocked";
  } catch {
    return "denied";
  }
}

async function ensureChannel() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Daily reminders",
    importance: AndroidImportance.DEFAULT,
  });
}

/** Cancels every previous schedule, then registers the given settings. Returns the saved settings. */
export async function applyReminders(input: ReminderSettings): Promise<{ settings: ReminderSettings; scheduled: number }> {
  const settings: ReminderSettings = { ...input, times: sortTimes(input.times).slice(0, MAX_REMINDERS), scheduledIds: [] };
  if (supportsScheduling) {
    for (const id of input.scheduledIds) {
      await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    }
    // The app schedules nothing else, so clearing all guarantees no duplicates.
    await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
    if (settings.enabled && settings.times.length > 0 && (await getPermission()) === "granted") {
      await ensureChannel();
      for (const t of settings.times) {
        const id = await Notifications.scheduleNotificationAsync({
          content: { title: NOTIFICATION_TITLE, body: NOTIFICATION_BODY, data: { url: "/" } },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DAILY,
            hour: t.hour,
            minute: t.minute,
            channelId: CHANNEL_ID,
          },
        });
        settings.scheduledIds.push(id);
      }
    }
  }
  await saveReminders(settings);
  return { settings, scheduled: settings.scheduledIds.length };
}

/** On launch: re-register only when the OS schedule no longer matches the saved one. */
export async function reconcileReminders() {
  if (!supportsScheduling) return;
  try {
    const s = await loadReminders();
    const osIds = (await Notifications.getAllScheduledNotificationsAsync()).map((n) => n.identifier);
    const wantsSchedule = s.enabled && s.times.length > 0 && (await getPermission()) === "granted";
    const expected = wantsSchedule ? s.times.length : 0;
    const inSync =
      osIds.length === expected &&
      s.scheduledIds.length === expected &&
      s.scheduledIds.every((id) => osIds.includes(id));
    if (!inSync) await applyReminders(s);
  } catch {
    // Never block the app because of notifications.
  }
}
