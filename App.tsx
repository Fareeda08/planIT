import { useState } from "react";
import { StyleSheet, View, Text, Pressable } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";

import HomeScreen from "./src/screens/HomePage";
import TasksPage from "./src/screens/TaskPage";
import { TaskProvider } from "./src/context/TaskContext";

type Tab = "Home" | "Tasks";

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>("Home");

  return (
    <SafeAreaProvider>
      <TaskProvider>
        <View style={styles.container}>
          <View style={styles.screen}>
            {activeTab === "Home" ? <HomeScreen /> : <TasksPage />}
          </View>

          <SafeAreaView edges={["bottom"]} style={styles.bottomSafeArea}>
            <View style={styles.bottomNav}>
              <Pressable
                style={styles.navItem}
                onPress={() => setActiveTab("Home")}
              >
                <Text
                  style={[
                    styles.navIcon,
                    activeTab === "Home" && styles.activeNavText,
                  ]}
                >
                  ⌂
                </Text>
                <Text
                  style={[
                    styles.navLabel,
                    activeTab === "Home" && styles.activeNavText,
                  ]}
                >
                  Home
                </Text>
              </Pressable>

              <Pressable
                style={styles.navItem}
                onPress={() => setActiveTab("Tasks")}
              >
                <Text
                  style={[
                    styles.navIcon,
                    activeTab === "Tasks" && styles.activeNavText,
                  ]}
                >
                  ☷
                </Text>
                <Text
                  style={[
                    styles.navLabel,
                    activeTab === "Tasks" && styles.activeNavText,
                  ]}
                >
                  Tasks
                </Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </View>
      </TaskProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#15151B",
  },

  screen: {
    flex: 1,
  },

  bottomNav: {
    flexDirection: "row",
    backgroundColor: "#25242D",
    paddingVertical: 10,
    paddingBottom: 15,
    justifyContent: "space-around",
    borderTopWidth: 1,
    borderTopColor: "#35333C",
  },

  navItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },

  navIcon: {
    color: "#A6A1A0",
    fontSize: 23,
  },

  navLabel: {
    color: "#A6A1A0",
    fontSize: 11,
  },

  activeNavText: {
    color: "#C9A77C",
    fontWeight: "700",
  },
  bottomSafeArea: {
    backgroundColor: "#25242D",
  },
});
