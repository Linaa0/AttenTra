import React, { useEffect, useRef, useState } from "react";
import { Animated, Modal, View, Text, StyleSheet, Pressable } from "react-native";
import { Feather } from "@expo/vector-icons";

const C = {
  card:      "#1f0041",
  cardBorder:"rgba(255,255,255,0.06)",
  accent:    "#7b3cff",
  accentDim: "rgba(123,60,255,0.18)",
  red:       "#ff4d6d",
  cyan:      "#00d4ff",
  gold:      "#f5a623",
  white:     "#ffffff",
  muted:     "#8a79c6",
  label:     "#d5c3ff",
  green:     "#4ade80",
};

const ICON_MAP: Record<string, { name: any; color: string }> = {
  "user":      { name: "user",      color: C.accent },
  "eye":       { name: "eye",       color: C.green  },
  "edit-3":    { name: "edit-3",    color: C.cyan   },
  "book-open": { name: "book-open", color: C.gold   },
  "users":     { name: "users",     color: C.accent },
  "zap":       { name: "zap",       color: C.gold   },
  "target":    { name: "target",    color: C.red    },
  "activity":  { name: "activity",  color: C.cyan   },
};

export type DemoMission = {
  id:          string;
  emoji:       string;
  title:       string;
  description: string;
  xpReward:    number;
  expiresIn?:  string;
};

type Props = {
  visible:   boolean;
  mission:   DemoMission | null;
  onAccept:  () => void;
  onDismiss: () => void;
};

function useTypewriter(text: string, speed = 22, active = false) {
  const [displayed, setDisplayed] = useState("");
  const idx = useRef(0);

  useEffect(() => {
    if (!active || !text) { setDisplayed(""); idx.current = 0; return; }
    idx.current = 0;
    setDisplayed("");
    const id = setInterval(() => {
      idx.current += 1;
      setDisplayed(text.slice(0, idx.current));
      if (idx.current >= text.length) clearInterval(id);
    }, speed);
    return () => clearInterval(id);
  }, [text, active]);

  return displayed;
}

export default function MissionPopup({ visible, mission, onAccept, onDismiss }: Props) {
  const scale   = useRef(new Animated.Value(0.85)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const [typeActive, setTypeActive] = useState(false);

  const icon      = mission ? (ICON_MAP[mission.emoji] ?? { name: "check-circle", color: C.accent }) : null;
  const typedDesc = useTypewriter(mission?.description ?? "", 22, typeActive);

  useEffect(() => {
    if (visible) {
      setTypeActive(false);
      Animated.parallel([
        Animated.spring(scale,   { toValue: 1, useNativeDriver: true, tension: 65, friction: 9 }),
        Animated.timing(opacity, { toValue: 1, useNativeDriver: true, duration: 280 }),
      ]).start(() => setTimeout(() => setTypeActive(true), 200));
    } else {
      setTypeActive(false);
      Animated.parallel([
        Animated.timing(scale,   { toValue: 0.85, useNativeDriver: true, duration: 200 }),
        Animated.timing(opacity, { toValue: 0,    useNativeDriver: true, duration: 200 }),
      ]).start();
    }
  }, [visible]);

  if (!mission) return null;

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={onDismiss}>
      <View style={s.backdrop}>
        <Animated.View style={[s.card, { transform: [{ scale }], opacity }]}>

          {/* Header */}
          <View style={s.row}>
            <View style={s.tagWrap}>
              <Text style={s.tag}>⚡ MISSION TRIGGERED</Text>
            </View>
            <Pressable onPress={onDismiss} hitSlop={12}>
              <Feather name="x" size={18} color={C.muted} />
            </Pressable>
          </View>

          {/* Icon */}
          <View style={s.iconCircle}>
            {icon && <Feather name={icon.name} size={32} color={icon.color} />}
          </View>

          {/* Title */}
          <Text style={s.title}>{mission.title}</Text>

          {/* Typewriter description */}
          <View style={s.descBox}>
            <Text style={s.desc}>
              {typedDesc}
              {typedDesc.length < (mission.description?.length ?? 0) && (
                <Text style={{ color: C.accent }}>|</Text>
              )}
            </Text>
          </View>

          {/* Meta */}
          <View style={s.metaRow}>
            <View style={s.chip}>
              <Feather name="star"  size={12} color={C.gold} />
              <Text style={[s.chipText, { color: C.gold }]}>{mission.xpReward} XP</Text>
            </View>
            {mission.expiresIn && (
              <View style={s.chip}>
                <Feather name="clock" size={12} color={C.muted} />
                <Text style={s.chipText}>Expires in {mission.expiresIn}</Text>
              </View>
            )}
          </View>

          {/* Actions */}
          <Pressable style={s.acceptBtn} onPress={onAccept}>
            <Text style={s.acceptText}>Accept Mission</Text>
          </Pressable>
          <Pressable style={s.skipBtn} onPress={onDismiss}>
            <Text style={s.skipText}>Skip for now</Text>
          </Pressable>

        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  backdrop:   { flex: 1, backgroundColor: "rgba(0,0,0,0.72)", justifyContent: "center", alignItems: "center", paddingHorizontal: 24 },
  card:       { width: "100%", backgroundColor: C.card, borderRadius: 24, padding: 24, borderWidth: 1, borderColor: C.cardBorder, alignItems: "center", gap: 14, shadowColor: "#7b3cff", shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 20, elevation: 16 },
  row:        { flexDirection: "row", justifyContent: "space-between", alignItems: "center", width: "100%" },
  tagWrap:    { backgroundColor: C.accentDim, borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  tag:        { color: C.accent, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 },
  iconCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: "rgba(123,60,255,0.14)", borderWidth: 1, borderColor: "rgba(123,60,255,0.3)", alignItems: "center", justifyContent: "center", marginTop: 4 },
  title:      { color: C.white, fontSize: 20, fontWeight: "800", textAlign: "center" },
  descBox:    { width: "100%", backgroundColor: "rgba(255,255,255,0.04)", borderRadius: 12, padding: 14, minHeight: 60 },
  desc:       { color: C.label, fontSize: 14, lineHeight: 22 },
  metaRow:    { flexDirection: "row", gap: 10, flexWrap: "wrap", justifyContent: "center" },
  chip:       { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(255,255,255,0.06)", borderRadius: 99, paddingHorizontal: 10, paddingVertical: 5 },
  chipText:   { color: C.muted, fontSize: 12, fontWeight: "600" },
  acceptBtn:  { width: "100%", backgroundColor: C.accent, borderRadius: 14, paddingVertical: 15, alignItems: "center", marginTop: 4 },
  acceptText: { color: C.white, fontWeight: "700", fontSize: 16 },
  skipBtn:    { paddingVertical: 6 },
  skipText:   { color: C.muted, fontSize: 13 },
});
