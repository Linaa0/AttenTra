// ─── ContactScreen.tsx ────────────────────────────────────────────────────────
import { KeyboardAvoidingView, Platform, ScrollView, View, Text, TextInput, Pressable, StyleSheet, Linking } from "react-native";
import NavBarDashboard from "./components/NavBarDashboard";
import { useRouter } from "expo-router";
import { useState } from "react";

const C = {
  bg:         "#13002e",
  card:       "#1f0041",
  cardBorder: "rgba(255,255,255,0.06)",
  accent:     "#7b3cff",
  accentDim:  "rgba(123,60,255,0.18)",
  accentBtn:  "#7b3cff",
  white:      "#ffffff",
  muted:      "#8a79c6",
  label:      "#d5c3ff",
  input:      "#240050",
};

const SOCIALS = [
  { icon: "𝕏", handle: "@focusIQ",    sub: "Follow us",   url: "https://x.com/focusIQ" },
  { icon: "in", handle: "FocusIQ App", sub: "LinkedIn",    url: "https://linkedin.com" },
  { icon: "▶",  handle: "FocusIQ",     sub: "YouTube",     url: "https://youtube.com" },
  { icon: "◎",  handle: "@focusiq",    sub: "Instagram",   url: "https://instagram.com" },
];

export default function ContactScreen() {
  const router = useRouter();
  const [name, setName]       = useState("");
  const [email, setEmail]     = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent]       = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    if (!name || !email || !message) return;
    setLoading(true);
    try {
      // 🔌 BACKEND: Replace with your contact endpoint
      const res = await fetch("https://your-api.com/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
      setName(""); setEmail(""); setMessage("");
    } catch {
      // silently fall back — add error toast here if needed
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.root}>
      <Pressable onPress={() => router.back()} style={s.backBtn}>
        <Text style={{ color: "#fff", fontSize: 18, paddingBottom: 7 }}>←</Text>
      </Pressable>

      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

          <Text style={s.pageTitle}>Get in Touch</Text>
          <Text style={s.pageSubtitle}>We'd love to hear from you</Text>

          {/* Form */}
          <View style={s.card}>
            {[
              { label: "YOUR NAME",  value: name,    set: setName,    placeholder: "Jenny Kim",              keyboard: "default",       secure: false },
              { label: "EMAIL",      value: email,   set: setEmail,   placeholder: "jenny@example.com",      keyboard: "email-address", secure: false },
            ].map(({ label, value, set, placeholder, keyboard, secure }) => (
              <View key={label} style={{ gap: 6 }}>
                <Text style={s.inputLabel}>{label}</Text>
                <TextInput
                  value={value}
                  onChangeText={set}
                  placeholder={placeholder}
                  placeholderTextColor={C.muted}
                  keyboardType={keyboard as any}
                  secureTextEntry={secure}
                  autoCapitalize="none"
                  style={s.input}
                />
              </View>
            ))}

            <Text style={s.inputLabel}>MESSAGE</Text>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Tell us what's on your mind..."
              placeholderTextColor={C.muted}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              style={[s.input, { height: 120 }]}
            />

            {sent && <Text style={{ color: C.accent, textAlign: "center", fontSize: 13 }}>✓ Message sent!</Text>}

            <Pressable style={[s.btnPrimary, loading && { opacity: 0.6 }]} onPress={handleSend} disabled={loading}>
              <Text style={s.btnPrimaryText}>{loading ? "Sending..." : "Send Message"}</Text>
            </Pressable>
          </View>

          {/* Social Grid */}
          <Text style={s.sectionTitle}>CONNECT WITH US</Text>
          <View style={s.socialGrid}>
            {SOCIALS.map((soc) => (
              <Pressable key={soc.handle} style={s.socialCard} onPress={() => Linking.openURL(soc.url)}>
                <Text style={s.socialIcon}>{soc.icon}</Text>
                <Text style={s.socialHandle}>{soc.handle}</Text>
                <Text style={s.socialSub}>{soc.sub}</Text>
              </Pressable>
            ))}
          </View>

          {/* Footer */}
          <Text style={s.footer}>Built with intelligence · Made with care</Text>
          <Pressable onPress={() => Linking.openURL("https://focusiq.app")}>
            <Text style={[s.footer, { color: C.accent }]}>focusiq.app</Text>
          </Pressable>

          <View style={{ height: 16 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <NavBarDashboard />
    </View>
  );
}

const s = StyleSheet.create({
  root:         { flex: 1, backgroundColor: C.bg },
  scroll:       { paddingHorizontal: 20, paddingBottom: 12, gap: 14 },
  backBtn:      { width: 35, height: 35, backgroundColor: C.card, borderRadius: 12, alignItems: "center", justifyContent: "center", marginTop: 50, marginLeft: 24, marginBottom: 16 },
  pageTitle:    { color: C.white, fontSize: 30, fontWeight: "800" },
  pageSubtitle: { color: C.muted, fontSize: 13 },
  card:         { backgroundColor: C.card, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: C.cardBorder, gap: 12 },
  inputLabel:   { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.2 },
  input:        { backgroundColor: C.input, color: C.white, borderRadius: 12, padding: 14, fontSize: 15 },
  btnPrimary:   { backgroundColor: C.accentBtn, borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 4 },
  btnPrimaryText:{ color: C.white, fontWeight: "700", fontSize: 16 },
  sectionTitle: { color: C.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.5 },
  socialGrid:   { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  socialCard:   { flex: 1, minWidth: "44%", backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardBorder, alignItems: "center", gap: 4 },
  socialIcon:   { color: C.white, fontSize: 22, fontWeight: "700", marginBottom: 4 },
  socialHandle: { color: C.white, fontSize: 14, fontWeight: "700" },
  socialSub:    { color: C.muted, fontSize: 12 },
  footer:       { color: C.muted, fontSize: 12, textAlign: "center" },
});