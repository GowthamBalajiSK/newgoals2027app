import { type PropsWithChildren } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { fonts, makeStyles } from "@/src/theme";

type Props = PropsWithChildren<{ visible: boolean; onClose: () => void; title: string; testID: string }>;

export function Sheet({ visible, onClose, title, testID, children }: Props) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} testID={`${testID}-backdrop`} accessibilityLabel="Close" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 24 }]} testID={testID}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          {children}
        </View>
      </View>
    </Modal>
  );
}

type ButtonProps = { label: string; onPress: () => void; testID: string; variant?: "primary" | "ghost" | "danger"; disabled?: boolean };

export function SheetButton({ label, onPress, testID, variant = "primary", disabled }: ButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        variant === "primary" && styles.btnPrimary,
        variant === "danger" && styles.btnDanger,
        variant === "ghost" && styles.btnGhost,
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
      ]}
    >
      <Text style={[styles.btnText, variant === "ghost" && styles.btnGhostText]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((c) => ({
  root: { flex: 1, justifyContent: "flex-end", backgroundColor: c.scrim },
  sheet: {
    backgroundColor: c.surfaceSecondary,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  handle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: c.borderStrong, marginBottom: 16 },
  title: { fontFamily: fonts.semibold, fontSize: 18, color: c.onSurface, marginBottom: 16 },
  btn: { minHeight: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 16, flex: 1 },
  btnPrimary: { backgroundColor: c.brandPrimary },
  btnDanger: { backgroundColor: c.error },
  btnGhost: { backgroundColor: c.surfaceTertiary },
  btnText: { fontFamily: fonts.semibold, fontSize: 15, color: c.onBrandPrimary },
  btnGhostText: { color: c.onSurface },
}));
