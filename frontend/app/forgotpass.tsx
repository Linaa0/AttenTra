import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";

export default function ForgotPassword() {
  const router = useRouter();

  return (
    <View style={{ flex: 1, backgroundColor: "#13002e" }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {/* Back Button */}
        <View style={{ paddingTop: 56, paddingHorizontal: 24 }}>
          <Pressable
            onPress={() => router.back()}
            style={{
              width: 44,
              height: 44,
              backgroundColor: "#1f0041",
              borderRadius: 12,
              alignItems: "center",
              justifyContent: "center",
              marginTop:35,
              marginLeft:3,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 18,paddingBottom:7  }}>←</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: "space-between" }}
          keyboardShouldPersistTaps="handled">
          {/* Top Content */}
            <View style={{ gap: 20 }}>
                {/* Title */}
                <View style={{ marginTop: 24 }}>
                  <Text style={{ color: "#fff", fontSize: 36, fontWeight: "800", lineHeight: 44 }}>
                    Reset your{"\n"}password 🔑
                  </Text>
                  <Text style={{ color: "#c0aee8", fontSize: 14, marginTop: 12, lineHeight: 22 }}>
                    Enter your email and we'll send you a 6-digit code to reset your password.
                  </Text>
                </View>

                {/* Email Input */}
                <View style={{ gap: 8, marginTop: 12 }}>
                  <Text style={{ color: "#c0aee8", fontSize: 12, fontWeight: "800", letterSpacing: 1 }}>
                    EMAIL ADDRESS
                  </Text>
                  <View style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#1f0041",
                    borderRadius: 14,
                    paddingHorizontal: 16,
                    gap: 10,
                  }}>
                    <Text style={{ fontSize: 16 }}>✉️</Text>
                    <TextInput
                      placeholder="you@example.com"
                      placeholderTextColor="#6a5a9a"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      style={{
                        flex: 1,
                        color: "#fff",
                        fontSize: 15,
                        paddingVertical: 16,
                      }}
                    />
                  </View>
                </View>
            </View>

          {/* Bottom Button */}
          <Pressable
            style={{
              backgroundColor: "#7b3cff",
              borderRadius: 18,
              paddingVertical: 18,
              alignItems: "center",
              marginTop: 40,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 15, fontWeight: "800", letterSpacing: 1 }}>
              SEND RESET CODE →
            </Text>
          </Pressable>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}