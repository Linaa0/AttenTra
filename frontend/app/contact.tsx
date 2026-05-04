import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import NavBar from "./components/NavBar";
import { FontAwesome } from '@expo/vector-icons';
import { MaterialIcons } from '@expo/vector-icons';

export default function Contact() {
  return (
    <View style={{ flex: 1, backgroundColor: "#13002e", paddingTop:65}}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={{ padding: 24, flexGrow: 1, justifyContent: "center" }}>
          <Text style={{ color: "#7b3cff", fontSize: 12, fontWeight: "800", marginBottom: 28 }}>CONTACT US</Text>
          <View style={{ backgroundColor: "#1f0041", borderRadius: 24, paddingHorizontal: 20,paddingVertical:45, gap: 16 }}>
            <Text style={{ color: "white", fontSize: 20,fontWeight:"700", marginBottom: 5, textAlign:"center" }}>Send a message</Text>
            <Text style={{color:"#d5c3ff",fontSize:13,}}>We read every message and reply within 24 hours.</Text>
            <TextInput
              placeholder="Your full name"
              placeholderTextColor="#8a79c6"
              style={{
                backgroundColor: "#240050",
                color: "#fff",
                borderRadius: 14,
                padding: 16,
                fontSize: 16,
              }}
            />
            <TextInput
              placeholder="Your email address"
              placeholderTextColor="#8a79c6"
              keyboardType="email-address"
              style={{
                backgroundColor: "#240050",
                color: "#fff",
                borderRadius: 14,
                padding: 16,
                fontSize: 16,
              }}
            />
            <TextInput
              placeholder="What's this about?"
              placeholderTextColor="#8a79c6"
              style={{
                backgroundColor: "#240050",
                color: "#fff",
                borderRadius: 14,
                padding: 16,
                fontSize: 16,
              }}
            />
            <TextInput
              placeholder="Tell us what's on your mind..."
              placeholderTextColor="#8a79c6"
              multiline
              numberOfLines={4}
              style={{
                backgroundColor: "#240050",
                color: "#fff",
                borderRadius: 14,
                padding: 16,
                fontSize: 16,
                minHeight: 120,
                textAlignVertical: "top",
              }}
            />
            <Pressable style={{ backgroundColor: "#7b3cff", borderRadius: 16, paddingVertical: 16, alignItems: "center" }}>
              <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>SEND IT →</Text>
            </Pressable>
          </View>

          <View style={{ marginTop: 28, padding: 18}}>
            <Text style={{ color: "#fff", fontSize: 35,fontWeight:"700" ,marginBottom: 12 }}>Let's Talk.</Text>
            <Text style={{ color: "#d5c3ff", fontSize: 14,marginBottom:30 }}>Whether you're stuck, curious, or have ideas to share — we're here. No bots, no runarounds. Just real people who care about focus.</Text>
            <View style={{borderWidth:2, borderColor:'#3B1558' ,flexDirection:"row" ,gap:10,backgroundColor:"#1f0041",padding:10,borderRadius: 15, marginBottom:20}}>
              <MaterialIcons name="email" size={28} color="#8c8b8b" />
              <Text style = {{color:"white"}}>Email {'\n'}attentra@gmail.com</Text>
            </View>  
            <View style={{borderWidth:2, borderColor:'#3B1558' ,flexDirection:"row" ,gap:10,backgroundColor:"#1f0041",padding:10,borderRadius: 15, marginBottom:20}}>
              <FontAwesome name="whatsapp" size={28} color="#25D366" />
              <Text style = {{color:"white"}}>whatsapp {'\n'}+250 728 456 630 </Text>
            </View>
            <View style={{borderWidth:2, borderColor:'#3B1558' ,flexDirection:"row" ,gap:10,backgroundColor:"#1f0041",padding:10,borderRadius: 15, marginBottom:20}}>
              <FontAwesome name="twitter" size={28} color="#1DA1F2" />
              <Text style = {{color:"white"}}>Twitter {'\n'}@attentra</Text>
            </View>
            <View style={{borderWidth:2, borderColor:'#3B1558' ,flexDirection:"row" ,gap:10,backgroundColor:"#1f0041",padding:10,borderRadius: 15, marginBottom:20}}>
              <MaterialIcons name="messenger" size={28} color="white" />
              <Text style = {{color:"white"}}>Discord Community {'\n'}Join 3,400+ members</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <NavBar />
    </View>
  );
}
