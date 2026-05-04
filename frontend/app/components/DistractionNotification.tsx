import React, { useEffect, useRef } from "react";
import { Animated, View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

const C = {
  bg:     "#1a0038",
  border: "rgba(123,60,255,0.4)",
  accent: "#7b3cff",
  white:  "#ffffff",
  muted:  "#8a79c6",
  label:  "#d5c3ff",
};

type Props = {
  visible:   boolean;
  platform?: string;
  onDismiss: () => void;
};

export default function DistractionNotification({ visible, platform = "YouTube", onDismiss }: Props) {
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity    = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0,    useNativeDriver: true, tension: 60, friction: 10 }),
        Animated.timing(opacity,    { toValue: 1,    useNativeDriver: true, duration: 300 }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(translateY, { toValue: -120, useNativeDriver: true, duration: 250 }),
        Animated.timing(opacity,    { toValue: 0,    useNativeDriver: true, duration: 250 }),
      ]).start();
    }
  }, [visible]);

  return (
    <Animated.View
      style={[s.container, { transform: [{ translateY }], opacity }]}
      pointerEvents={visible ? "auto" : "none"}
    >
      <View style={s.iconWrap}>
        <Text style={{ fontSize: 20 }}>📱</Text>
      </View>

      <View style={{ flex: 1 }}>
        <Text style={s.title}>Attentra · Distraction Detected</Text>
        <Text style={s.body}>
          You've been scrolling {platform} for 30 seconds.{"\n"}A mission is on its way 🎯
        </Text>
      </View>

      <Pressable onPress={onDismiss} hitSlop={12}>
        <Feather name="x" size={16} color={C.muted} />
      </Pressable>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  container: {
    position:        "absolute",
    top:             48,
    left:            16,
    right:           16,
    zIndex:          999,
    backgroundColor: C.bg,
    borderRadius:    18,
    borderWidth:     1,
    borderColor:     C.border,
    flexDirection:   "row",
    alignItems:      "center",
    padding:         14,
    gap:             12,
    shadowColor:     "#7b3cff",
    shadowOffset:    { width: 0, height: 4 },
    shadowOpacity:   0.35,
    shadowRadius:    12,
    elevation:       12,
  },
  iconWrap: {
    width:           40,
    height:          40,
    borderRadius:    12,
    backgroundColor: "rgba(123,60,255,0.18)",
    alignItems:      "center",
    justifyContent:  "center",
  },
  title: {
    color:        C.label,
    fontSize:     11,
    fontWeight:   "700",
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  body: {
    color:      C.white,
    fontSize:   13,
    lineHeight: 18,
  },
});
