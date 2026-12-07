import {
  AppState,
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
} from "react-native";
import { useEffect, useMemo, useState } from "react";
import { useTasks } from "../context/TaskContext";

type Section = "Today" | "Upcoming" | "Overdue";
type StatusFilter = "All" | "Active" | "Completed";

const getDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDate = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatTime = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  const date = new Date();

  date.setHours(hours, minutes, 0, 0);

  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function TasksPage() {
  const { tasks, toggleTask, editTask, deleteTask } = useTasks();

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [activeSection, setActiveSection] = useState<Section>("Today");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        setCurrentTime(new Date());
      }
    });

    return () => subscription.remove();
  }, []);

  const todayKey = getDateKey(currentTime);

  const sectionTasks = useMemo(() => {
    return tasks
      .filter((task) => {
       if (activeSection === "Today") {
         return (
           task.scheduledDate === todayKey &&
           (!isTimePassed(task.scheduledTime) || task.completed)
         );
       }

        if (activeSection === "Upcoming") {
          return task.scheduledDate > todayKey;
        }

      return (
        !task.completed &&
        (task.scheduledDate < todayKey ||
          (task.scheduledDate === todayKey && isTimePassed(task.scheduledTime)))
      );
      })
      .filter((task) => {
        // Status filters only apply to Today's tasks.
        if (activeSection !== "Today") return true;

        if (statusFilter === "Active") return !task.completed;
        if (statusFilter === "Completed") return task.completed;

        return true;
      })
      .filter((task) =>
        task.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
      )
      .sort((a, b) => {
        const dateDifference = a.scheduledDate.localeCompare(b.scheduledDate);

        if (dateDifference !== 0) {
          return activeSection === "Overdue" ? -dateDifference : dateDifference;
        }

        if (a.scheduledTime && b.scheduledTime) {
          return a.scheduledTime.localeCompare(b.scheduledTime);
        }

        if (a.scheduledTime) return -1;
        if (b.scheduledTime) return 1;

        return 0;
      });
  }, [tasks, todayKey, activeSection, statusFilter, searchQuery]);

  const isTimePassed = (time?: string) => {
    if (!time) return false;

    const hours = String(currentTime.getHours()).padStart(2, "0");
    const minutes = String(currentTime.getMinutes()).padStart(2, "0");

    return time < `${hours}:${minutes}`;
  };

  const handleDelete = (id: string, title: string) => {
    Alert.alert("Delete task", `Are you sure you want to delete "${title}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => deleteTask(id),
      },
    ]);
  };

  const handleUpcomingCompletion = (id: string, title: string) => {
    Alert.alert(
      "Complete upcoming task?",
      `"${title}" is scheduled for a future date. Would you like to move it to today and mark it as completed?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Move & Complete",
          onPress: () => {
            editTask(id, {
              scheduledDate: todayKey,
              completed: true,
            });
          },
        },
      ],
    );
  };

  const sections: Section[] = ["Today", "Upcoming", "Overdue"];

  const statusOptions: StatusFilter[] = ["All", "Active", "Completed"];

  const emptyMessage = () => {
    if (searchQuery.trim()) {
      return {
        title: "No matching tasks",
        description: "Try a different search term.",
      };
    }

    if (activeSection === "Today") {
      return {
        title: "Nothing scheduled for today",
        description: "Your tasks for today will appear here.",
      };
    }

    if (activeSection === "Upcoming") {
      return {
        title: "No upcoming tasks",
        description: "Future tasks will appear here.",
      };
    }

    return {
      title: "You're all caught up!",
      description: "You have no overdue tasks.",
    };
  };

  const empty = emptyMessage();

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.pageTitle}>My Tasks</Text>
        <Text style={styles.subtitle}>
          Keep track of everything you need to do.
        </Text>

        {/* Main section navigation */}
        <View style={styles.sectionTabs}>
          {sections.map((section) => (
            <Pressable
              key={section}
              style={[
                styles.sectionTab,
                activeSection === section && styles.activeSectionTab,
              ]}
              onPress={() => {
                setActiveSection(section);
                setStatusFilter("All");
              }}
            >
              <Text
                style={[
                  styles.sectionTabText,
                  activeSection === section && styles.activeSectionTabText,
                ]}
              >
                {section}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search tasks..."
            placeholderTextColor="#88838B"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")}>
              <Text style={styles.clearSearch}>×</Text>
            </Pressable>
          )}
        </View>

        {/* Status filters: Today only */}
        {activeSection === "Today" && (
          <View style={styles.filterRow}>
            {statusOptions.map((option) => (
              <Pressable
                key={option}
                style={[
                  styles.filterChip,
                  statusFilter === option && styles.activeFilterChip,
                ]}
                onPress={() => setStatusFilter(option)}
              >
                <Text
                  style={[
                    styles.filterText,
                    statusFilter === option && styles.activeFilterText,
                  ]}
                >
                  {option}
                </Text>
              </Pressable>
            ))}
          </View>
        )}

        {/* Task list heading */}
        <View style={styles.listHeader}>
          <Text style={styles.sectionHeading}>{activeSection}</Text>
          <Text style={styles.taskCount}>
            {sectionTasks.length} {sectionTasks.length === 1 ? "task" : "tasks"}
          </Text>
        </View>

        {/* Empty state or task list */}
        {sectionTasks.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>{empty.title}</Text>
            <Text style={styles.emptyDescription}>{empty.description}</Text>
          </View>
        ) : (
          sectionTasks.map((task) => {
            const overdue =
              !task.completed &&
              activeSection === "Today" &&
              isTimePassed(task.scheduledTime);

            return (
              <View key={task.id} style={styles.taskCard}>
                <View style={styles.taskRow}>
                  <Pressable
                    style={[
                      styles.checkbox,
                      task.completed && styles.checkboxCompleted,
                    ]}
                    onPress={() => {
                      if (activeSection === "Upcoming") {
                        handleUpcomingCompletion(task.id, task.title);
                      } else {
                        toggleTask(task.id);
                      }
                    }}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: task.completed }}
                  >
                    {task.completed && <Text style={styles.checkmark}>✓</Text>}
                  </Pressable>

                  <View style={styles.taskInfo}>
                    <Text
                      style={[
                        styles.taskTitle,
                        task.completed && styles.completedTask,
                      ]}
                    >
                      {task.title}
                    </Text>

                    <View style={styles.taskMeta}>
                      {activeSection !== "Today" && (
                        <Text style={styles.taskDate}>
                          {formatDate(task.scheduledDate)}
                        </Text>
                      )}

                      {task.scheduledTime && (
                        <Text style={styles.taskTime}>
                          {formatTime(task.scheduledTime)}
                        </Text>
                      )}
                    </View>

                    {overdue && (
                      <Text style={styles.overdueLabel}>Overdue</Text>
                    )}
                  </View>

                  {!task.completed && (
                    <Pressable
                      onPress={() => handleDelete(task.id, task.title)}
                      style={styles.deleteButton}
                      accessibilityLabel={`Delete ${task.title}`}
                    >
                      <Text style={styles.deleteIcon}>×</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#15151B",
  },

  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 70,
    paddingBottom: 35,
  },

  pageTitle: {
    color: "#F5F0E8",
    fontSize: 28,
    fontWeight: "700",
  },

  subtitle: {
    color: "#A6A1A0",
    fontSize: 13,
    marginTop: 7,
  },

  sectionTabs: {
    flexDirection: "row",
    backgroundColor: "#25242D",
    borderRadius: 12,
    padding: 5,
    marginTop: 30,
  },

  sectionTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    borderRadius: 9,
  },

  activeSectionTab: {
    backgroundColor: "#C9A77C",
  },

  sectionTabText: {
    color: "#A6A1A0",
    fontSize: 12,
    fontWeight: "600",
  },

  activeSectionTabText: {
    color: "#15151B",
  },

  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#25242D",
    borderRadius: 12,
    paddingHorizontal: 14,
    marginTop: 24,
  },

  searchIcon: {
    color: "#A6A1A0",
    fontSize: 24,
    marginRight: 10,
  },

  searchInput: {
    flex: 1,
    color: "#F5F0E8",
    fontSize: 14,
    paddingVertical: 15,
  },

  clearSearch: {
    color: "#A6A1A0",
    fontSize: 23,
    paddingHorizontal: 5,
  },

  filterRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 18,
  },

  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#45424A",
  },

  activeFilterChip: {
    backgroundColor: "#3A332C",
    borderColor: "#C9A77C",
  },

  filterText: {
    color: "#A6A1A0",
    fontSize: 12,
  },

  activeFilterText: {
    color: "#C9A77C",
    fontWeight: "600",
  },

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 32,
    marginBottom: 16,
  },

  sectionHeading: {
    color: "#F5F0E8",
    fontSize: 20,
    fontWeight: "600",
  },

  taskCount: {
    color: "#A6A1A0",
    fontSize: 12,
  },

  taskCard: {
    backgroundColor: "#25242D",
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
  },

  taskRow: {
    flexDirection: "row",
    alignItems: "center",
  },

  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#A6A1A0",
    marginRight: 13,
    alignItems: "center",
    justifyContent: "center",
  },

  checkboxCompleted: {
    backgroundColor: "#8F7458",
    borderColor: "#8F7458",
  },

  checkmark: {
    color: "#F5F0E8",
    fontWeight: "700",
  },

  taskInfo: {
    flex: 1,
  },

  taskTitle: {
    color: "#F5F0E8",
    fontSize: 14,
    fontWeight: "600",
  },

  completedTask: {
    color: "#A6A1A0",
    textDecorationLine: "line-through",
  },

  taskMeta: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6,
    gap: 12,
  },

  taskDate: {
    color: "#A6A1A0",
    fontSize: 11,
  },

  taskTime: {
    color: "#C9A77C",
    fontSize: 11,
  },

  overdueLabel: {
    color: "#C9A77C",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 6,
  },

  deleteButton: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },

  deleteIcon: {
    color: "#A6A1A0",
    fontSize: 23,
  },

  emptyCard: {
    backgroundColor: "#25242D",
    borderRadius: 16,
    padding: 25,
    alignItems: "center",
    marginTop: 5,
  },

  emptyTitle: {
    color: "#F5F0E8",
    fontSize: 15,
    fontWeight: "600",
    textAlign: "center",
  },

  emptyDescription: {
    color: "#A6A1A0",
    fontSize: 12,
    marginTop: 8,
    textAlign: "center",
  },
});
