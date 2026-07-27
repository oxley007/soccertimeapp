import { SymbolView } from "expo-symbols";
import { PropsWithChildren, useState } from "react";
import { Pressable } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
// 🦄 Unistyles v3: Direct component stylesheet binding parity instead of hooks
import { StyleSheet, useUnistyles } from "react-native-unistyles";

import { ThemedText } from "../themed-text";
import { ThemedView } from "../themed-view";

export function Collapsible({
  children,
  title,
}: PropsWithChildren & { title: string }) {
  const [isOpen, setIsOpen] = useState(false);

  // 🔍 useUnistyles is uniquely used here only to stream the raw theme text tint directly into the non-conforming native vector asset prop
  const { theme } = useUnistyles();

  return (
    <ThemedView>
      <Pressable
        style={({ pressed }) => [
          styles.heading,
          pressed && styles.pressedHeading,
        ]}
        onPress={() => setIsOpen((value) => !value)}
      >
        <ThemedView type="backgroundElement" style={styles.button}>
          <SymbolView
            name={{
              ios: "chevron.right",
              android: "chevron_right",
              web: "chevron_right",
            }}
            size={14}
            weight="bold"
            tintColor={theme.colors.textPrimary}
            style={styles.iconRotation(isOpen)}
          />
        </ThemedView>

        <ThemedText type="small">{title}</ThemedText>
      </Pressable>
      {isOpen && (
        <Animated.View entering={FadeIn.duration(200)}>
          <ThemedView type="backgroundElement" style={styles.content}>
            {children}
          </ThemedView>
        </Animated.View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create((theme) => ({
  heading: {
    flexDirection: "row",
    alignItems: "center",
    gap: theme.margins.sm, // Aligned seamlessly with Spacing.two
  },
  pressedHeading: {
    opacity: 0.7,
  },
  button: {
    width: theme.margins.md * 2, // Aligned seamlessly with Spacing.four
    height: theme.margins.md * 2,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  content: {
    marginTop: theme.margins.md, // Aligned seamlessly with Spacing.three
    borderRadius: theme.margins.md,
    marginLeft: theme.margins.md * 2,
    padding: theme.margins.md * 2,
  },
  // ⚡ Pure execution tracker mapping dynamic icon rotation vectors natively
  iconRotation: (isOpen: boolean) => ({
    transform: [{ rotate: isOpen ? "-90deg" : "90deg" }],
  }),
}));
