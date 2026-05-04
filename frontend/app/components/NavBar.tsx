import { Link, usePathname } from "expo-router";
import { Pressable, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Feather } from "@expo/vector-icons";

type NavItem =
  | { label: string; href: string; library: "Ionicons"; icon: keyof typeof Ionicons.glyphMap }
  | { label: string; href: string; library: "Feather"; icon: keyof typeof Feather.glyphMap };

const navItems: NavItem[] = [
  { label: "Home",    href: "/",       library: "Ionicons", icon: "home-outline"  },
  { label: "About",   href: "/about",  library: "Feather",  icon: "users"         },
  { label: "Contact", href: "/contact",library: "Ionicons", icon: "mail-outline"  },
];

export default function NavBar() {
  const pathname = usePathname();

  return (
    <View
      style={{
        paddingTop: 16,
        paddingHorizontal: 16,
        paddingBottom: 35,
        backgroundColor: "#2a1161",
        borderTopWidth: 1,
        borderTopColor: "rgba(255,255,255,0.06)",
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-evenly", alignItems: "center" }}>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const color = isActive ? "#6c63ff" : "#8888aa";

          return (
            <Link key={item.href} href={item.href} asChild>
              <Pressable
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  paddingVertical: 6,
                  paddingHorizontal: 10,
                  gap: 4,
                }}
              >
                {item.library === "Feather" ? (
                  <Feather name={item.icon} size={22} color={color} />
                ) : (
                  <Ionicons name={item.icon} size={22} color={color} />
                )}
                <Text
                  style={{
                    fontSize: 11,
                    color: color,
                    fontWeight: isActive ? "600" : "400",
                    marginTop: 2,
                  }}
                >
                  {item.label}
                </Text>
              </Pressable>
            </Link>
          );
        })}
      </View>
    </View>
  );
}