// Native date/time picker. Android: system dialog. iOS: inline picker in a sheet.
// Web preview only: typed input fallback (the native picker has no web version).
import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { format } from "date-fns";
import { useEffect, useState } from "react";
import { Platform, Text, TextInput, View } from "react-native";

import { Sheet, SheetButton } from "@/src/components/sheet";
import { fonts, makeStyles, useTheme } from "@/src/theme";

type Props = {
  visible: boolean;
  mode: "date" | "time";
  value: Date;
  title: string;
  onConfirm: (d: Date) => void;
  onClose: () => void;
  onRemove?: () => void;
  testID: string;
};

function parseWeb(mode: "date" | "time", text: string, base: Date): Date | null {
  if (mode === "date") {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getMonth() === +m[2] - 1 ? d : null;
  }
  const m = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const d = new Date(base);
  d.setHours(+m[1], +m[2], 0, 0);
  return d;
}

export function PickerSheet({ visible, mode, value, title, onConfirm, onClose, onRemove, testID }: Props) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [temp, setTemp] = useState(value);
  const [webText, setWebText] = useState("");
  const [webError, setWebError] = useState(false);

  useEffect(() => {
    if (!visible) return;
    /* eslint-disable react-hooks/set-state-in-effect -- reset draft each time the picker opens */
    setTemp(value);
    setWebText(format(value, mode === "date" ? "yyyy-MM-dd" : "HH:mm"));
    setWebError(false);
    /* eslint-enable react-hooks/set-state-in-effect */
    if (Platform.OS === "android") {
      DateTimePickerAndroid.open({
        value,
        mode,
        is24Hour: false,
        neutralButton: onRemove ? { label: "Remove" } : undefined,
        onChange: (event, date) => {
          if (event.type === "set" && date) onConfirm(date);
          else if (event.type === "neutralButtonPressed") onRemove?.();
          onClose();
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  if (Platform.OS === "android") return null;

  const confirm = () => {
    if (Platform.OS === "web") {
      const d = parseWeb(mode, webText, value);
      if (!d) return setWebError(true);
      onConfirm(d);
    } else onConfirm(temp);
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title} testID={testID}>
      {Platform.OS === "web" ? (
        <View>
          <TextInput
            testID={`${testID}-web-input`}
            value={webText}
            onChangeText={(t) => {
              setWebText(t);
              setWebError(false);
            }}
            placeholder={mode === "date" ? "YYYY-MM-DD" : "HH:MM (24h)"}
            placeholderTextColor={colors.muted}
            style={styles.webInput}
          />
          <Text style={[styles.hint, webError && { color: colors.error }]}>
            {webError ? "Please enter a valid " + (mode === "date" ? "date" : "time") : mode === "date" ? "Format: YYYY-MM-DD" : "Format: HH:MM, 24-hour"}
          </Text>
        </View>
      ) : (
        <View style={styles.pickerWrap}>
          <DateTimePicker
            testID={`${testID}-native`}
            value={temp}
            mode={mode}
            display={mode === "date" ? "inline" : "spinner"}
            themeVariant="light"
            accentColor={colors.brand}
            textColor={colors.onSurface}
            onChange={(_, d) => d && setTemp(d)}
          />
        </View>
      )}
      <View style={styles.row}>
        {onRemove ? (
          <SheetButton
            label="Remove date"
            variant="ghost"
            testID={`${testID}-remove`}
            onPress={() => {
              onRemove();
              onClose();
            }}
          />
        ) : (
          <SheetButton label="Cancel" variant="ghost" testID={`${testID}-cancel`} onPress={onClose} />
        )}
        <SheetButton label="Done" testID={`${testID}-done`} onPress={confirm} />
      </View>
    </Sheet>
  );
}

const useStyles = makeStyles((c) => ({
  pickerWrap: { alignItems: "center" },
  webInput: {
    fontFamily: fonts.medium,
    fontSize: 18,
    color: c.onSurface,
    backgroundColor: c.surfaceTertiary,
    borderRadius: 14,
    paddingHorizontal: 16,
    minHeight: 52,
  },
  hint: { fontFamily: fonts.regular, fontSize: 13, color: c.muted, marginTop: 8 },
  row: { flexDirection: "row", gap: 12, marginTop: 20 },
}));
