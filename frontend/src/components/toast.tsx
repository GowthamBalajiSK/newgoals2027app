import { Text } from "react-native";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";

import { fonts, makeStyles } from "@/src/theme";

export function Toast({ message, bottom }: { message: string | null; bottom: number }) {
  const styles = useStyles();
  if (!message) return null;
  return (
    <Animated.View entering={FadeInDown} exiting={FadeOutDown} style={[styles.toast, { bottom }]} testID="toast-message" pointerEvents="none">
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const useStyles = makeStyles((c) => ({
  toast: {
    position: "absolute",
    left: 20,
    right: 20,
    backgroundColor: c.surfaceInverse,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  text: { fontFamily: fonts.medium, fontSize: 14, color: c.onSurfaceInverse },
}));
