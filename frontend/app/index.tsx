import Ionicons from "@react-native-vector-icons/ionicons";
import { format, parse } from "date-fns";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GoalCard } from "@/src/components/goal-card";
import { PickerSheet } from "@/src/components/picker-sheet";
import { Sheet, SheetButton } from "@/src/components/sheet";
import { type AppData, type Goal, loadData, saveData } from "@/src/data";
import { GOAL_PALETTE, fonts, makeStyles, useTheme } from "@/src/theme";

type Target = { goal: number; milestoneId: string } | null;

export default function Home() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useStyles();
  const [data, setData] = useState<AppData | null>(null);
  const ref = useRef<AppData | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [colorGoal, setColorGoal] = useState<number | null>(null);
  const [dateTarget, setDateTarget] = useState<Target>(null);
  const [deleteTarget, setDeleteTarget] = useState<Target>(null);

  useEffect(() => {
    loadData().then((d) => {
      ref.current = d;
      setData(d);
    });
  }, []);

  const updateGoal = useCallback((i: number, fn: (g: Goal) => Goal) => {
    if (!ref.current) return;
    const next: AppData = { ...ref.current, goals: ref.current.goals.map((g, k) => (k === i ? fn(g) : g)) };
    ref.current = next;
    setData(next);
    saveData(next);
  }, []);

  const findMilestone = (t: Target) => (t && data ? data.goals[t.goal].milestones.find((m) => m.id === t.milestoneId) : undefined);
  const dateMilestone = findMilestone(dateTarget);
  const deleteMilestone = findMilestone(deleteTarget);

  if (!data) return <View style={styles.root} />;

  return (
    <View style={styles.root}>
      <KeyboardAwareScrollView
        bottomOffset={32}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32, paddingHorizontal: 20, width: "100%", maxWidth: 680, alignSelf: "center" }}
        testID="home-scroll"
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title} testID="app-title" maxFontSizeMultiplier={1.5}>
              Only Three Goals for 2027
            </Text>
            <Text style={styles.tagline} testID="app-tagline">
              Focus on what matters most.
            </Text>
          </View>
          <Pressable testID="open-reminders-button" onPress={() => router.push("/reminders")} accessibilityLabel="Open reminders" style={styles.menuBtn}>
            <Ionicons name="menu-outline" size={24} color={colors.onSurface} />
          </Pressable>
        </View>

        {data.goals.map((g, i) => (
          <GoalCard
            key={g.id}
            goal={g}
            index={i}
            expanded={expanded === i}
            onToggle={() => setExpanded((e) => (e === i ? null : i))}
            onChange={(fn) => updateGoal(i, fn)}
            onPickColor={() => setColorGoal(i)}
            onPickDate={(m) => setDateTarget({ goal: i, milestoneId: m.id })}
            onDelete={(m) => setDeleteTarget({ goal: i, milestoneId: m.id })}
          />
        ))}
      </KeyboardAwareScrollView>

      <Sheet visible={colorGoal !== null} onClose={() => setColorGoal(null)} title={`Goal ${(colorGoal ?? 0) + 1} colour`} testID="color-sheet">
        <View style={styles.swatches}>
          {GOAL_PALETTE.map((c, k) => {
            const selected = colorGoal !== null && data.goals[colorGoal].color === c;
            return (
              <Pressable
                key={c}
                testID={`color-swatch-${k}`}
                accessibilityLabel={`Colour ${k + 1}`}
                accessibilityState={{ selected }}
                onPress={() => {
                  if (colorGoal !== null) updateGoal(colorGoal, (g) => ({ ...g, color: c }));
                  setColorGoal(null);
                }}
                style={[styles.swatchRing, selected && { borderColor: c }]}
              >
                <View style={[styles.swatch, { backgroundColor: c }]} />
              </Pressable>
            );
          })}
        </View>
      </Sheet>

      <PickerSheet
        visible={!!dateMilestone}
        mode="date"
        title="Target date"
        testID="date-picker-sheet"
        value={dateMilestone?.date ? parse(dateMilestone.date, "yyyy-MM-dd", new Date()) : new Date()}
        onConfirm={(d) => {
          const t = dateTarget;
          if (t) updateGoal(t.goal, (g) => ({ ...g, milestones: g.milestones.map((m) => (m.id === t.milestoneId ? { ...m, date: format(d, "yyyy-MM-dd") } : m)) }));
        }}
        onRemove={
          dateMilestone?.date
            ? () => {
                const t = dateTarget;
                if (t) updateGoal(t.goal, (g) => ({ ...g, milestones: g.milestones.map((m) => (m.id === t.milestoneId ? { ...m, date: null } : m)) }));
              }
            : undefined
        }
        onClose={() => setDateTarget(null)}
      />

      <Sheet visible={!!deleteMilestone} onClose={() => setDeleteTarget(null)} title="Delete this milestone?" testID="delete-sheet">
        <Text style={styles.deleteText} numberOfLines={3}>
          {deleteMilestone?.text ? `“${deleteMilestone.text}”` : "This empty milestone"} will be removed permanently.
        </Text>
        <View style={styles.row}>
          <SheetButton label="Cancel" variant="ghost" testID="delete-cancel-button" onPress={() => setDeleteTarget(null)} />
          <SheetButton
            label="Delete"
            variant="danger"
            testID="delete-confirm-button"
            onPress={() => {
              const t = deleteTarget;
              if (t) updateGoal(t.goal, (g) => ({ ...g, milestones: g.milestones.filter((m) => m.id !== t.milestoneId) }));
              setDeleteTarget(null);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, backgroundColor: c.surface },
  header: { flexDirection: "row", alignItems: "flex-start", marginBottom: 24 },
  headerText: { flex: 1, paddingRight: 12 },
  title: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 36, color: c.onSurface },
  tagline: { fontFamily: fonts.regular, fontSize: 15, color: c.muted, marginTop: 4 },
  menuBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: c.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
    shadowColor: c.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 8 },
  swatchRing: { width: 56, height: 56, borderRadius: 28, borderWidth: 2, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  swatch: { width: 42, height: 42, borderRadius: 21 },
  deleteText: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: c.muted },
  row: { flexDirection: "row", gap: 12, marginTop: 20 },
}));
