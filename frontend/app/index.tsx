import { Link } from "expo-router";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import NavBar from "./components/NavBar";
const logo = require("../assets/images/logo-removebg-preview.png")
const HeroImage = require("../assets/images/insideApp.png");

export default function Home() {
  return (
    <View style={{ flex: 1, backgroundColor: "#13002e", paddingTop:50}}>
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <Image source={logo} style={{width:"30%",height:100,marginHorizontal:120}}></Image>
        <View style={{ marginBottom: 24  }}>
            <View>
              <Text style={{ color: "#7b3cff", fontSize: 28, fontWeight: "800", letterSpacing: 1.2, marginBottom: 30,textAlign:"center",marginTop:25 }}>
              TURN FOCUS INTO PROGRESS
              </Text> 
            </View>
            <Image source={HeroImage} style={{ width: "70%", height: 200, borderRadius: 24, marginBottom: 24, resizeMode: "contain",marginHorizontal:50 }}/>            
            <Text style={{color:"#d5c3ff",fontSize:13}}>Build deep work habits, track your sessions, and grow your productivity — one intentional block at a time.</Text>
          <Text style={{ color: "#d5c3ff", fontSize: 16, lineHeight: 24, marginBottom: 28, textAlign:"center", marginTop:30,fontWeight:"700"}}>
            Start your <Text style={{color:"#7b3cff"}}> focus </Text> journey today.
          </Text>
          <Link href="/signup" asChild>
            <Pressable
              style={{
                backgroundColor: "#7b3cff",
                paddingVertical: 16,
                borderRadius: 14,
                alignItems: "center",
              }}
            >
              <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700" }}>Get started</Text>
            </Pressable>
          </Link>
        </View>
      </ScrollView>
      <NavBar />
    </View>
  );
}