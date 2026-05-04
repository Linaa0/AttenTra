import { ScrollView, Text, View } from "react-native";
import NavBar from "./components/NavBar";
import { Link } from "expo-router";
import { Pressable } from "react-native";

export default function About() {
  return (
    <View style={{ flex: 1, backgroundColor: "#13002e", paddingTop:65 }}>
      <ScrollView contentContainerStyle={{ padding: 24 }}>
        <Text style={{ color: "#7b3cff", fontSize: 12, fontWeight: "800", marginBottom: 28 }}>OUR MISSION</Text>
        <View style={{ backgroundColor: "#1f0041", borderRadius: 24, padding: 20, marginBottom: 20 }}>
          <Text style={{ color: "#7b3cff", fontSize: 17, fontWeight: "800", marginBottom: 16 }}>WHAT WE BELIEVE</Text>
          <Text style={{ color: "#d5c3ff", fontSize: 13, lineHeight: 24 }}>
            We empower you to build deep focus habits, track your progress, and grow your productivity from an intentional session at a time. Distraction is the enemy of meaning. Focus is the path. 
          </Text>
        </View>

        <View style={{ backgroundColor: "#1f0041", borderRadius: 22, padding: 18, marginBottom: 28 }}>
          <Text style={{ color: "#7b3cff", fontSize: 17, fontWeight: "700", marginBottom: 14 }}>WHAT USERS GET</Text>
          <Text style={{ color: "#d5c3ff", fontSize: 13, lineHeight: 24 }}>
            Build a sustainable routine for deep work. Not rigid schedule - a flexible system that adaptsto your life and amplifies your best hours.
          </Text>
        </View>
        <View style={{flexDirection:"row", justifyContent:"space-around", marginBottom:25}}>
          <View style={{backgroundColor: "#1f0041",borderRadius:15, paddingVertical:7,paddingHorizontal: 30}}>
            <Text style={{color:"#d5c3ff", fontSize:12,marginBottom:20}}><Text style={{color:"#7b3cff", textAlign:"center",fontSize:23,fontWeight:"700"}}> 21 {'\n'}days </Text>{'\n'} Average habit {'\n'} formation time</Text>
          </View>
          <View style={{backgroundColor: "#1f0041",borderRadius:15, padding:15,height:120}}>
            <Text style={{color:"#d5c3ff",fontSize:13}}><Text style={{color:"#7b3cff", textAlign:"center",fontSize:25,fontWeight:"700"}}>Free {'\n'} </Text>Always free to start</Text>
          </View>
        </View>

        <Link href="/signup" asChild>
          <Pressable style={{ backgroundColor: "#7b3cff", paddingVertical: 16, borderRadius: 16, alignItems: "center" }}>
            <Text style={{ color: "#d5c3ff", fontSize: 16, fontWeight: "700" }}>Become a User →</Text>
          </Pressable>
        </Link>
      </ScrollView>
      <NavBar />
    </View>
  );
}
