import Ionicons from "@react-native-vector-icons/ionicons";
import { format } from "date-fns";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Pressable, ScrollView, Switch, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PickerSheet } from "@/src/components/picker-sheet";
import { Toast } from "@/src/components/toast";
import { uid } from "@/src/data";
import {
  MAX_REMINDERS,
  type PermissionState,
  type ReminderSettings,
  type ReminderTime,
  applyReminders,
  getPermission,
  loadReminders,
  requestPermission,
  sortTimes,
  supportsScheduling,
} from "@/src/reminders";
import { fonts, makeStyles, useTheme } from "@/src/theme";

const label = (t: { hour: number; minute: number }) => format(new Date(2000, 0, 1, t.hour, t.minute), "h:mm a");

export default function Reminders() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useStyles();
  const [settings, setSettings] = useState<ReminderSettings | null>(null);
  const [permission, setPermission] = useState<PermissionState>("undetermined");
  const [editing, setEditing] = useState<{ id: string | null; value: Date } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshPermission = useCallback(() => getPermission().then(setPermission), []);

  useEffect(() => {
    loadReminders().then(setSettings);
    refreshPermission();
    const sub = AppState.addEventListener("change", (s) => s === "active" && refreshPermission());
    return () => {
      sub.remove();
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, [refreshPermission]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  };

  if (!settings) return <View style={styles.root} />;

  const times = sortTimes(settings.times);
  const full = times.length >= MAX_REMINDERS;
  const permissionProblem = settings.enabled && (permission === "denied" || permission === "blocked");

  const toggle = async (on: boolean) => {
    setSettings((s) => s && { ...s, enabled: on });
    if (!on) return;
    let p = await getPermission();
    if (p !== "granted" && p !== "blocked") p = await requestPermission();
    setPermission(p);
  };

  const confirmTime = (d: Date) => {
    const hour = d.getHours();
    const minute = d.getMinutes();
    const id = editing?.id ?? null;
    if (settings.times.some((t) => t.id !== id && t.hour === hour && t.minute === minute)) {
      setError(`${label({ hour, minute })} is already one of your reminders.`);
      return;
    }
    setError(null);
    setSettings((s) => {
      if (!s) return s;
      if (id) return { ...s, times: s.times.map((t) => (t.id === id ? { ...t, hour, minute } : t)) };
      if (s.times.length >= MAX_REMINDERS) return s;
      return { ...s, times: [...s.times, { id: uid(), hour, minute }] };
    });
  };

  const remove = (t: ReminderTime) => {
    setError(null);
    setSettings((s) => s && { ...s, times: s.times.filter((x) => x.id !== t.id) });
  };

  const save = async () => {
    setSaving(true);
    try {
      const { settings: saved, scheduled } = await applyReminders(settings);
      setSettings(saved);
      if (!saved.enabled) showToast("Reminders saved. Reminders are off.");
      else if (saved.times.length === 0) showToast("Saved. Add a time to receive reminders.");
      else if (!supportsScheduling) showToast("Reminders saved. They are delivered by the installed app.");
      else if (scheduled === 0) showToast("Saved. Allow notifications to receive reminders.");
      else showToast(`Saved. ${scheduled} daily reminder${scheduled > 1 ? "s" : ""} scheduled.`);
    } catch {
      showToast("Could not schedule reminders. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable testID="reminders-back-button" onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityLabel="Back" style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.onSurface} />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} testID="reminders-title">
          Reminders
        </Text>
        <Text style={styles.subtitle}>A gentle daily nudge to review your goals.</Text>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Daily reminders</Text>
              <Text style={styles.cardSub}>{settings.enabled ? "On" : "Off"}</Text>
            </View>
            <Switch
              testID="reminders-enabled-switch"
              value={settings.enabled}
              onValueChange={toggle}
              trackColor={{ false: colors.borderStrong, true: colors.success }}
              thumbColor={colors.surfaceSecondary}
            />
          </View>
        </View>

        {permissionProblem && (
          <View style={styles.warn} testID="permission-denied-banner">
            <Ionicons name="notifications-off-outline" size={20} color={colors.warning} />
            <View style={styles.flex}>
              <Text style={styles.warnText}>
                Notifications are turned off for this app, so reminders can’t be delivered. Everything else keeps working.
              </Text>
              <Pressable testID="open-settings-button" onPress={() => Linking.openSettings()} style={styles.settingsBtn}>
                <Text style={styles.settingsText}>Open Settings</Text>
              </Pressable>
            </View>
          </View>
        )}

        {!supportsScheduling && (
          <Text style={styles.note} testID="web-preview-note">
            Notifications are delivered by the installed Android or iOS app. Your preferences are still saved here.
          </Text>
        )}

        <View style={[styles.card, !settings.enabled && styles.dim]}>
          <View style={styles.timesHead}>
            <Text style={styles.cardTitle}>Reminder times</Text>
            <Text style={styles.count} testID="reminder-count">
              {times.length} of {MAX_REMINDERS}
            </Text>
          </View>
          {times.length === 0 && (
            <Text style={styles.empty} testID="reminders-empty">
              No reminder times yet.
            </Text>
          )}
          {times.map((t, i) => (
            <View key={t.id} style={[styles.timeRow, i > 0 && styles.timeRowBorder]} testID={`reminder-row-${i + 1}`}>
              <Pressable
                testID={`reminder-time-${i + 1}`}
                onPress={() => setEditing({ id: t.id, value: new Date(2000, 0, 1, t.hour, t.minute) })}
                style={styles.timeBtn}
                accessibilityLabel={`Edit reminder at ${label(t)}`}
              >
                <Ionicons name="alarm-outline" size={20} color={colors.muted} />
                <Text style={styles.timeText}>{label(t)}</Text>
                <Ionicons name="pencil-outline" size={15} color={colors.muted} />
              </Pressable>
              <Pressable testID={`reminder-delete-${i + 1}`} onPress={() => remove(t)} style={styles.iconBtn} accessibilityLabel={`Delete reminder at ${label(t)}`}>
                <Ionicons name="trash-outline" size={19} color={colors.muted} />
              </Pressable>
            </View>
          ))}
          {error && (
            <Text style={styles.error} testID="reminder-duplicate-error">
              {error}
            </Text>
          )}
          <Pressable
            testID="add-reminder-button"
            disabled={full}
            onPress={() => {
              setError(null);
              setEditing({ id: null, value: new Date(2000, 0, 1, 9, 0) });
            }}
            style={({ pressed }) => [styles.addBtn, (pressed || full) && { opacity: full ? 0.45 : 0.7 }]}
          >
            <Ionicons name="add" size={20} color={colors.onSurface} />
            <Text style={styles.addText}>{full ? "Maximum of three reminders" : "Add reminder time"}</Text>
          </Pressable>
        </View>

        <Text style={styles.note}>
          Reminders repeat every day in your device’s local time. Android and iOS may delay delivery slightly to save battery.
        </Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Pressable testID="save-reminders-button" onPress={save} disabled={saving} style={({ pressed }) => [styles.saveBtn, (pressed || saving) && { opacity: 0.8 }]}>
          <Text style={styles.saveText}>{saving ? "Saving…" : "Save Reminders"}</Text>
        </Pressable>
      </View>

      <Toast message={toast} bottom={insets.bottom + 92} />

      <PickerSheet
        visible={!!editing}
        mode="time"
        title={editing?.id ? "Edit reminder time" : "New reminder time"}
        testID="time-picker-sheet"
        value={editing?.value ?? new Date()}
        onConfirm={confirmTime}
        onClose={() => setEditing(null)}
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  flex: { flex: 1 },
  header: { paddingHorizontal: 12, backgroundColor: c.surface },
  backBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, color: c.onSurface },
  subtitle: { fontFamily: fonts.regular, fontSize: 15, color: c.muted, marginTop: 4, marginBottom: 24 },
  card: {
    backgroundColor: c.surfaceSecondary,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
    shadowColor: c.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  dim: { opacity: 0.75 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 17, color: c.onSurface },
  cardSub: { fontFamily: fonts.medium, fontSize: 13, color: c.muted, marginTop: 2 },
  timesHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  count: { fontFamily: fonts.medium, fontSize: 13, color: c.muted },
  empty: { fontFamily: fonts.regular, fontSize: 15, color: c.muted, paddingVertical: 8 },
  timeRow: { flexDirection: "row", alignItems: "center", minHeight: 56 },
  timeRowBorder: { borderTopWidth: 1, borderTopColor: c.divider },
  timeBtn: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  timeText: { fontFamily: fonts.semibold, fontSize: 20, color: c.onSurface },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  error: { fontFamily: fonts.medium, fontSize: 13, color: c.error, marginTop: 8 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 52,
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: c.borderStrong,
    marginTop: 12,
  },
  addText: { fontFamily: fonts.medium, fontSize: 15, color: c.onSurface },
  warn: { flexDirection: "row", gap: 12, backgroundColor: c.surfaceSecondary, borderRadius: 20, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: c.border },
  warnText: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21, color: c.onSurface },
  settingsBtn: { alignSelf: "flex-start", minHeight: 40, justifyContent: "center", marginTop: 4 },
  settingsText: { fontFamily: fonts.semibold, fontSize: 14, color: c.brand },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 20, color: c.muted, marginBottom: 16, paddingHorizontal: 4 },
  footer: { paddingHorizontal: 20, paddingTop: 12, backgroundColor: c.surface },
  saveBtn: { minHeight: 56, borderRadius: 18, backgroundColor: c.brandPrimary, alignItems: "center", justifyContent: "center" },
  saveText: { fontFamily: fonts.semibold, fontSize: 16, color: c.onBrandPrimary },
}));
