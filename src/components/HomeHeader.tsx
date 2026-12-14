import { StyleSheet, Text, View, AppState } from "react-native";
import { useEffect, useState } from "react";

type HomeHeaderProps = {
  userName: string;
};

const getGreeting = () => {
  const hour = new Date().getHours();

  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";

  return "Evening";
};

export default function HomeHeader({ userName }: HomeHeaderProps) {
  const [greeting, setGreeting] = useState(getGreeting);

 
useEffect(() => {
  let timeout: ReturnType<typeof setTimeout>;

  const updateGreeting = () => {
    setGreeting(getGreeting());

    const now = new Date();
    const hour = now.getHours();

    let nextChange: Date;

    if (hour < 12) {
      nextChange = new Date(now);
      nextChange.setHours(12, 0, 0, 0);
    } else if (hour < 17) {
      nextChange = new Date(now);
      nextChange.setHours(17, 0, 0, 0);
    } else {
      nextChange = new Date(now);
      nextChange.setHours(24, 0, 0, 0);
    }

    const delay = nextChange.getTime() - now.getTime();

    timeout = setTimeout(updateGreeting, delay);
  };

  const subscription = AppState.addEventListener("change", (nextAppState) => {
    if (nextAppState === "active") {
      clearTimeout(timeout);
      updateGreeting();
    } else {
      clearTimeout(timeout);
    }
  });

  updateGreeting();

  return () => {
    clearTimeout(timeout);
    subscription.remove();
  };
}, []);

  return (
    <View>
      <Text style={styles.greeting}>Good {greeting}</Text>

      <Text style={styles.userName}>{userName}</Text>

      <Text style={styles.subtitle}>
        {"Let's make today count. Chasing greatness daily"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    color: "#F5F0E8",
    fontSize: 30,
    fontWeight: "700",
  },

  userName: {
    color: "#C9A77C",
    fontSize: 30,
    fontWeight: "700",
    fontStyle: "italic",
  },

  subtitle: {
    color: "#A6A1A0",
    fontSize: 15,
    marginTop: 8,
  },
});
