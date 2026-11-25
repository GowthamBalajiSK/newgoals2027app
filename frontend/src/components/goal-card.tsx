import Ionicons from "@react-native-vector-icons/ionicons";
import { format } from "date-fns";
import * as Haptics from "expo-haptics";
import { useEffect, useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { MilestoneRow } from "@/src/components/milestone-row";
import { type Goal, type Milestone, uid } from "@/src/data";
import { fonts, makeStyles, useTheme } from "@/src/theme";

type Props = {
  goal: Goal;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  onChange: (fn: (g: Goal) => Goal) => void;
  onPickColor: () => void;
  onPickDate: (m: Milestone) => void;
  onDelete: (m: Milestone) => void;
};

export function GoalCard({ goal, index, expanded, onToggle, onChange, onPickColor, onPickDate, onDelete }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const n = index + 1;
  const [focusId, setFocusId] = useState<string | null>(null);
  const [inputH, setInputH] = useState<number | undefined>(undefined);
  const rotation = useSharedValue(expanded ? 180 : 0);
  useEffect(() => {
    rotation.value = withTiming(expanded ? 180 : 0, { duration: 220 });
  }, [expanded, rotation]);
  const chevronStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${rotation.value}deg` }] }));

  const ms = goal.milestones;
  const doneCount = ms.filter((m) => m.done).length;
  const nextIdx = ms.findIndex((m) => !m.done);
  const today = format(new Date(), "yyyy-MM-dd");

  const setMilestone = (id: string, patch: Partial<Milestone>) =>
    onChange((g) => ({ ...g, milestones: g.milestones.map((m) => (m.id === id ? { ...m, ...patch } : m)) }));

  const move = (i: number, dir: -1 | 1) =>
    onChange((g) => {
      const list = [...g.milestones];
      const j = i + dir;
      if (j < 0 || j >= list.length) return g;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...g, milestones: list };
    });

  const add = () => {
    const m: Milestone = { id: uid(), text: "", done: false, date: null };
    setFocusId(m.id);
    onChange((g) => ({ ...g, milestones: [...g.milestones, m] }));
  };

  const toggleDone = (m: Milestone) => {
    if (Platform.OS !== "web") Haptics.selectionAsync().catch(() => {});
    setMilestone(m.id, { done: !m.done });
  };

  return (
    <View style={styles.card} testID={`goal-card-${n}`}>
      <View style={styles.top}>
        <Text style={[styles.label, { color: goal.color }]}>GOAL {n}</Text>
        <View style={styles.spacer} />
        <Pressable testID={`goal-${n}-color-button`} onPress={onPickColor} accessibilityLabel={`Change goal ${n} colour`} style={styles.iconBtn}>
          <Ionicons name="color-palette-outline" size={20} color={colors.muted} />
        </Pressable>
        <Pressable
          testID={`goal-${n}-toggle-button`}
          onPress={onToggle}
          accessibilityLabel={expanded ? `Collapse goal ${n}` : `Expand goal ${n}`}
          accessibilityState={{ expanded }}
          style={styles.iconBtn}
        >
          <Animated.View style={chevronStyle}>
            <Ionicons name="chevron-down" size={22} color={colors.onSurface} />
          </Animated.View>
        </Pressable>
      </View>

      <TextInput
        testID={`goal-${n}-input`}
        value={goal.text}
        onChangeText={(t) => onChange((g) => ({ ...g, text: t }))}
        placeholder={`Write your ${["first", "second", "third"][index]} goal`}
        placeholderTextColor={colors.borderStrong}
        multiline
        scrollEnabled={false}
        maxFontSizeMultiplier={1.6}
        onContentSizeChange={(e) => setInputH(e.nativeEvent.contentSize.height)}
        style={[styles.goalInput, { color: goal.color }, Platform.OS === "web" && inputH ? { height: inputH } : null]}
      />

      <Pressable onPress={onToggle} testID={`goal-${n}-summary`} style={styles.summary}>
        <Text style={styles.summaryText}>
          {ms.length === 0 ? "No milestones yet" : `${doneCount} of ${ms.length} milestones completed`}
        </Text>
      </Pressable>

      {expanded && (
        <Animated.View entering={FadeIn.duration(200)} style={styles.body} testID={`goal-${n}-milestones`}>
          <View style={styles.divider} />
          {ms.length > 0 && nextIdx === -1 && (
            <View style={styles.allDone} testID={`goal-${n}-all-complete`}>
              <Ionicons name="checkmark-done-outline" size={18} color={colors.success} />
              <Text style={styles.allDoneText}>All milestones completed</Text>
            </View>
          )}
          {ms.map((m, i) => (
            <MilestoneRow
              key={m.id}
              milestone={m}
              testPrefix={`goal-${n}-milestone-${i + 1}`}
              isNext={i === nextIdx}
              isFirst={i === 0}
              isLast={i === ms.length - 1}
              overdue={!m.done && !!m.date && m.date < today}
              autoFocus={m.id === focusId}
              onToggle={() => toggleDone(m)}
              onText={(t) => setMilestone(m.id, { text: t })}
              onDate={() => onPickDate(m)}
              onMove={(dir) => move(i, dir)}
              onDelete={() => onDelete(m)}
            />
          ))}
          <Pressable testID={`goal-${n}-add-milestone-button`} onPress={add} style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.6 }]}>
            <Ionicons name="add" size={20} color={goal.color} />
            <Text style={[styles.addText, { color: goal.color }]}>Add milestone</Text>
          </Pressable>
        </Animated.View>
      )}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  card: {
    backgroundColor: c.surfaceSecondary,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 12,
    marginBottom: 16,
    shadowColor: c.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  top: { flexDirection: "row", alignItems: "center", marginRight: -8 },
  label: { fontFamily: fonts.medium, fontSize: 12, letterSpacing: 1.4 },
  spacer: { flex: 1 },
  iconBtn: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  goalInput: {
    fontFamily: fonts.semibold,
    fontSize: 25,
    lineHeight: 34,
    padding: 0,
    marginTop: 2,
    textAlignVertical: "top",
  },
  summary: { minHeight: 36, justifyContent: "center", marginTop: 4 },
  summaryText: { fontFamily: fonts.medium, fontSize: 13, color: c.muted },
  body: { paddingBottom: 4 },
  divider: { height: 1, backgroundColor: c.divider, marginTop: 4, marginBottom: 8 },
  allDone: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: c.highlight,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginVertical: 6,
  },
  allDoneText: { fontFamily: fonts.medium, fontSize: 14, color: c.onHighlight },
  addBtn: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, marginTop: 4 },
  addText: { fontFamily: fonts.semibold, fontSize: 15 },
}));
