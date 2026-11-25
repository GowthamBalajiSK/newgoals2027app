import Ionicons from "@react-native-vector-icons/ionicons";
import { format, isValid, parse } from "date-fns";
import { useState } from "react";
import { Platform, Pressable, Text, TextInput, View } from "react-native";

import type { Milestone } from "@/src/data";
import { fonts, makeStyles, useTheme } from "@/src/theme";

type Props = {
  milestone: Milestone;
  testPrefix: string;
  isNext: boolean;
  isFirst: boolean;
  isLast: boolean;
  overdue: boolean;
  autoFocus: boolean;
  onToggle: () => void;
  onText: (t: string) => void;
  onDate: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
};

export function MilestoneRow(p: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const m = p.milestone;
  const parsed = m.date ? parse(m.date, "yyyy-MM-dd", new Date()) : null;
  const dateLabel = parsed && isValid(parsed) ? format(parsed, "MMM d, yyyy") : "Add date";
  const [h, setH] = useState<number | undefined>(undefined);

  return (
    <View style={[styles.row, p.isNext && styles.rowNext]} testID={`${p.testPrefix}`}>
      {p.isNext && (
        <Text style={styles.nextLabel} testID={`${p.testPrefix}-next-label`}>
          Next Milestone
        </Text>
      )}
      <View style={styles.main}>
        <Pressable
          testID={`${p.testPrefix}-checkbox`}
          onPress={p.onToggle}
          hitSlop={10}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: m.done }}
          style={[styles.check, m.done && styles.checkDone]}
        >
          {m.done && <Ionicons name="checkmark" size={16} color={colors.onSuccess} />}
        </Pressable>
        <TextInput
          testID={`${p.testPrefix}-input`}
          value={m.text}
          onChangeText={p.onText}
          placeholder="Describe this milestone"
          placeholderTextColor={colors.muted}
          multiline
          scrollEnabled={false}
          autoFocus={p.autoFocus}
          onContentSizeChange={(e) => setH(e.nativeEvent.contentSize.height)}
          style={[styles.input, m.done && styles.inputDone, Platform.OS === "web" && h ? { height: h } : null]}
        />
      </View>
      <View style={styles.meta}>
        <View style={styles.metaLeft}>
        <Pressable testID={`${p.testPrefix}-date-button`} onPress={p.onDate} hitSlop={6} style={styles.dateChip}>
          <Ionicons name="calendar-outline" size={14} color={m.date ? colors.onSurface : colors.muted} />
          <Text style={[styles.dateText, m.date && { color: colors.onSurface }]} testID={`${p.testPrefix}-date-text`}>
            {dateLabel}
          </Text>
        </Pressable>
        {p.overdue && (
          <View style={styles.overdue} testID={`${p.testPrefix}-overdue`}>
            <View style={styles.dot} />
            <Text style={styles.overdueText}>Overdue</Text>
          </View>
        )}
        </View>
        <IconBtn icon="arrow-up" label="Move up" disabled={p.isFirst} onPress={() => p.onMove(-1)} testID={`${p.testPrefix}-up`} />
        <IconBtn icon="arrow-down" label="Move down" disabled={p.isLast} onPress={() => p.onMove(1)} testID={`${p.testPrefix}-down`} />
        <IconBtn icon="trash-outline" label="Delete milestone" onPress={p.onDelete} testID={`${p.testPrefix}-delete`} />
      </View>
    </View>
  );
}

function IconBtn({ icon, label, onPress, disabled, testID }: { icon: "arrow-up" | "arrow-down" | "trash-outline"; label: string; onPress: () => void; disabled?: boolean; testID: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconBtn, pressed && { backgroundColor: colors.surfaceTertiary }, disabled && { opacity: 0.3 }]}
    >
      <Ionicons name={icon} size={17} color={colors.muted} />
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  row: { borderRadius: 16, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 4, marginHorizontal: -12 },
  rowNext: { backgroundColor: c.highlight, paddingTop: 12 },
  nextLabel: { fontFamily: fonts.medium, fontSize: 12, color: c.onHighlight, marginBottom: 6, marginLeft: 40 },
  main: { flexDirection: "row", alignItems: "flex-start" },
  check: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: c.borderStrong,
    backgroundColor: c.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
    marginRight: 14,
  },
  checkDone: { backgroundColor: c.check, borderColor: c.check },
  input: {
    flex: 1,
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 23,
    color: c.onSurface,
    padding: 0,
    paddingTop: 2,
    textAlignVertical: "top",
  },
  inputDone: { textDecorationLine: "line-through", color: c.muted },
  meta: { flexDirection: "row", alignItems: "center", paddingLeft: 40, minHeight: 44 },
  metaLeft: { flex: 1, flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 12 },
  dateChip: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 36 },
  dateText: { fontFamily: fonts.medium, fontSize: 13, color: c.muted },
  overdue: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 24 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: c.error },
  overdueText: { fontFamily: fonts.medium, fontSize: 12, color: c.error },
  iconBtn: { width: 40, height: 44, borderRadius: 20, alignItems: "center", justifyContent: "center" },
}));
