import {
  AppState,
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  ScrollView,
  Alert,
  Modal,
  Animated,
} from "react-native";

import PagerView from "react-native-pager-view";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTasks } from "../context/TaskContext";

type Section = "Today" | "Upcoming" | "Overdue";
type StatusFilter = "All" | "Active" | "Completed";

const sections: Section[] = ["Today", "Upcoming", "Overdue"];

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

const parseDateKey = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);

  return new Date(year, month - 1, day);
};

const formatDisplayDate = (date: Date) => {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatDisplayTime = (date: Date) => {
  return date.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function TasksPage() {
  const { tasks, toggleTask, editTask, deleteTask } = useTasks();

  const pagerRef = useRef<PagerView>(null);

  const [pagerPosition] = useState(() => new Animated.Value(0));
  const [tabsWidth, setTabsWidth] = useState(0);

  const tabWidth = (tabsWidth - 10) / 3;

  const indicatorTranslateX = pagerPosition.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, tabWidth, tabWidth * 2],
    extrapolate: "clamp",
  });

  const textColors = [
    pagerPosition.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: ["#15151B", "#15151B", "#A6A1A0"],
      extrapolate: "clamp",
    }),

    pagerPosition.interpolate({
      inputRange: [0, 1, 2],
      outputRange: ["#A6A1A0", "#15151B", "#A6A1A0"],
      extrapolate: "clamp",
    }),

    pagerPosition.interpolate({
      inputRange: [1, 1.5, 2],
      outputRange: ["#A6A1A0", "#15151B", "#15151B"],
      extrapolate: "clamp",
    }),
  ];

  const [currentTime, setCurrentTime] = useState(() => new Date());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const [modalVisible, setModalVisible] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [scheduledTime, setScheduledTime] = useState<Date | null>(null);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");

  const statusOptions: StatusFilter[] = ["All", "Active", "Completed"];

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        setCurrentTime(new Date());
      }
    });

    return () => subscription.remove();
  }, []);

  const todayKey = getDateKey(currentTime);

  const isTimePassed = useCallback(
    (time?: string) => {
      if (!time) return false;

      const hours = String(currentTime.getHours()).padStart(2, "0");
      const minutes = String(currentTime.getMinutes()).padStart(2, "0");

      return time < `${hours}:${minutes}`;
    },
    [currentTime],
  );

  // Organise tasks into Today, Upcoming and Overdue.
  const sectionTasks = useMemo(() => {
    const searchedTasks = tasks.filter((task) =>
      task.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
    );

    const sortTasks = (items: typeof tasks, section: Section) => {
      return [...items].sort((a, b) => {
        const dateDifference = a.scheduledDate.localeCompare(b.scheduledDate);

        if (dateDifference !== 0) {
          return section === "Overdue" ? -dateDifference : dateDifference;
        }

        if (a.scheduledTime && b.scheduledTime) {
          return a.scheduledTime.localeCompare(b.scheduledTime);
        }

        if (a.scheduledTime) return -1;
        if (b.scheduledTime) return 1;

        return 0;
      });
    };

    const todayTasks = searchedTasks.filter(
      (task) =>
        task.scheduledDate === todayKey &&
        (!isTimePassed(task.scheduledTime) || task.completed),
    );

    const filteredTodayTasks = todayTasks.filter((task) => {
      if (statusFilter === "Active") return !task.completed;
      if (statusFilter === "Completed") return task.completed;
      return true;
    });

    const upcomingTasks = searchedTasks.filter(
      (task) => task.scheduledDate > todayKey,
    );

    const overdueTasks = searchedTasks.filter(
      (task) =>
        !task.completed &&
        (task.scheduledDate < todayKey ||
          (task.scheduledDate === todayKey &&
            isTimePassed(task.scheduledTime))),
    );

    return {
      Today: sortTasks(filteredTodayTasks, "Today"),
      Upcoming: sortTasks(upcomingTasks, "Upcoming"),
      Overdue: sortTasks(overdueTasks, "Overdue"),
    };
  }, [tasks, todayKey, isTimePassed, statusFilter, searchQuery]);

  // Delete task.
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

  // Open edit modal.
  const openEditModal = (task: (typeof tasks)[number]) => {
    setTaskTitle(task.title);
    setScheduledDate(parseDateKey(task.scheduledDate));

    if (task.scheduledTime) {
      const [hours, minutes] = task.scheduledTime.split(":").map(Number);

      const time = new Date();
      time.setHours(hours, minutes, 0, 0);

      setScheduledTime(time);
    } else {
      setScheduledTime(null);
    }

    setEditingTaskId(task.id);
    setFormError("");
    setModalVisible(true);
  };

  const closeTaskModal = () => {
    setModalVisible(false);
    setShowDatePicker(false);
    setShowTimePicker(false);
    setFormError("");
  };

  // Save edited task.
  const saveTask = () => {
    const trimmedTitle = taskTitle.trim();

    if (!trimmedTitle) {
      setFormError("Please enter a task title.");
      return;
    }

    const dateKey = getDateKey(scheduledDate);

    const timeValue = scheduledTime
      ? `${String(scheduledTime.getHours()).padStart(2, "0")}:${String(
          scheduledTime.getMinutes(),
        ).padStart(2, "0")}`
      : undefined;

    if (!editingTaskId) return;

    editTask(editingTaskId, {
      title: trimmedTitle,
      scheduledDate: dateKey,
      scheduledTime: timeValue,
    });

    closeTaskModal();
  };

  // Handle completion of upcoming tasks.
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

  // Empty states for each section.
  const emptyMessageForSection = (section: Section) => {
    if (searchQuery.trim()) {
      return {
        title: "No matching tasks",
        description: "Try a different search term.",
      };
    }

    if (section === "Today") {
      return {
        title: "Nothing scheduled for today",
        description: "Your tasks for today will appear here.",
      };
    }

    if (section === "Upcoming") {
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

  // Render an individual swipeable section.
  const renderSectionPage = (section: Section) => {
    const visibleTasks = sectionTasks[section];
    const empty = emptyMessageForSection(section);

    return (
      <View key={section} style={styles.pagerPage} collapsable={false}>
        <ScrollView
          contentContainerStyle={styles.pageScrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Task list heading */}
          <View style={styles.listHeader}>
            <Text style={styles.sectionHeading}>{section}</Text>
            <Text style={styles.taskCount}>
              {visibleTasks.length}{" "}
              {visibleTasks.length === 1 ? "task" : "tasks"}
            </Text>
          </View>

          {/* Empty state or task list */}
          {visibleTasks.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>{empty.title}</Text>
              <Text style={styles.emptyDescription}>{empty.description}</Text>
            </View>
          ) : (
            visibleTasks.map((task) => {
              const overdue =
                !task.completed &&
                section === "Today" &&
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
                        if (section === "Upcoming") {
                          handleUpcomingCompletion(task.id, task.title);
                        } else {
                          toggleTask(task.id);
                        }
                      }}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: task.completed }}
                    >
                      {task.completed && (
                        <Text style={styles.checkmark}>✓</Text>
                      )}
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
                        {section !== "Today" && (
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
                      <View style={styles.actionButtons}>
                        <Pressable
                          onPress={() => openEditModal(task)}
                          style={styles.editButton}
                          accessibilityLabel={`Edit ${task.title}`}
                        >
                          <Text style={styles.editIcon}>✎</Text>
                        </Pressable>

                        <Pressable
                          onPress={() => handleDelete(task.id, task.title)}
                          style={styles.deleteButton}
                          accessibilityLabel={`Delete ${task.title}`}
                        >
                          <Text style={styles.deleteIcon}>×</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* Today filters - move with the Today page */}
        {section === "Today" && (
          <View style={styles.filterOverlay}>
            <View style={styles.filterBar}>
              {statusOptions.map((option) => (
                <Pressable
                  key={option}
                  style={[
                    styles.floatingFilterChip,
                    statusFilter === option && styles.activeFloatingFilterChip,
                  ]}
                  onPress={() => setStatusFilter(option)}
                >
                  <Text
                    style={[
                      styles.floatingFilterText,
                      statusFilter === option &&
                        styles.activeFloatingFilterText,
                    ]}
                  >
                    {option}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Fixed page header and controls */}
      <View style={styles.headerContent}>
        <Text style={styles.pageTitle}>My Tasks</Text>

        <Text style={styles.subtitle}>
          Keep track of everything you need to do.
        </Text>

        {/* Main section navigation */}
        <View
          style={styles.sectionTabs}
          onLayout={(event) => setTabsWidth(event.nativeEvent.layout.width)}
        >
          <Animated.View
            style={[
              styles.activeTabIndicator,
              {
                width: tabWidth,
                transform: [{ translateX: indicatorTranslateX }],
              },
            ]}
          />

          {sections.map((section, index) => (
            <Pressable
              key={section}
              style={styles.sectionTab}
              onPress={() => {
                pagerRef.current?.setPage(index);
              }}
            >
              <Animated.Text
                style={[
                  styles.sectionTabText,
                  {
                    color: textColors[index],
                  },
                ]}
              >
                {section}
              </Animated.Text>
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
      </View>

      {/* Swipeable task sections */}
      <PagerView
        ref={pagerRef}
        style={styles.pagerView}
        initialPage={0}
        onPageScroll={(event) => {
          const { position, offset } = event.nativeEvent;
          pagerPosition.setValue(position + offset);
        }}
        onPageSelected={(event) => {
          const nextPosition = event.nativeEvent.position;
          pagerPosition.setValue(nextPosition);
          setStatusFilter("All");
        }}
      >
        {sections.map((section) => renderSectionPage(section))}
      </PagerView>

      {/* Edit task modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeTaskModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit task</Text>

            <Text style={styles.inputLabel}>Task title</Text>

            <TextInput
              style={styles.input}
              placeholder="What do you need to do?"
              placeholderTextColor="#88838B"
              value={taskTitle}
              onChangeText={setTaskTitle}
            />

            <Text style={styles.inputLabel}>Scheduled date</Text>

            <Pressable
              style={styles.pickerButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={styles.pickerText}>
                {formatDisplayDate(scheduledDate)}
              </Text>
              <Text style={styles.pickerIcon}>▦</Text>
            </Pressable>

            {showDatePicker && (
              <DateTimePicker
                value={scheduledDate}
                mode="date"
                display="default"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);

                  if (event.type === "set" && selectedDate) {
                    setScheduledDate(selectedDate);
                  }
                }}
              />
            )}

            <Text style={styles.inputLabel}>Scheduled time (optional)</Text>

            <Pressable
              style={styles.pickerButton}
              onPress={() => setShowTimePicker(true)}
            >
              <Text
                style={[
                  styles.pickerText,
                  !scheduledTime && styles.placeholderText,
                ]}
              >
                {scheduledTime
                  ? formatDisplayTime(scheduledTime)
                  : "Add a time"}
              </Text>

              <Text style={styles.pickerIcon}>◷</Text>
            </Pressable>

            {scheduledTime && (
              <Pressable
                onPress={() => setScheduledTime(null)}
                style={styles.clearTimeButton}
              >
                <Text style={styles.clearTimeText}>Remove time</Text>
              </Pressable>
            )}

            {showTimePicker && (
              <DateTimePicker
                value={scheduledTime || new Date()}
                mode="time"
                display="default"
                onChange={(event, selectedTime) => {
                  setShowTimePicker(false);

                  if (event.type === "set" && selectedTime) {
                    setScheduledTime(selectedTime);
                  }
                }}
              />
            )}

            {formError ? (
              <Text style={styles.errorText}>{formError}</Text>
            ) : null}

            <Pressable style={styles.saveButton} onPress={saveTask}>
              <Text style={styles.saveButtonText}>Save Changes</Text>
            </Pressable>

            <Pressable style={styles.cancelButton} onPress={closeTaskModal}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#15151B",
  },

  headerContent: {
    paddingHorizontal: 24,
    paddingTop: 70,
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
  sectionTabText: {
    color: "#A6A1A0",
    fontSize: 12,
    fontWeight: "600",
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

  pagerView: {
    flex: 1,
  },

  pagerPage: {
    flex: 1,
  },

  pageScrollContent: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 70,
  },

  listHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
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

  actionButtons: {
    flexDirection: "row",
    alignItems: "center",
  },

  editButton: {
    paddingHorizontal: 5,
    paddingVertical: 4,
    marginLeft: 3,
  },

  editIcon: {
    color: "#A6A1A0",
    fontSize: 20,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    padding: 24,
  },

  modalCard: {
    backgroundColor: "#25242D",
    borderRadius: 20,
    padding: 24,
  },

  modalTitle: {
    color: "#F5F0E8",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 25,
  },

  inputLabel: {
    color: "#C9A77C",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
  },

  input: {
    backgroundColor: "#15151B",
    color: "#F5F0E8",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    marginBottom: 20,
  },

  pickerButton: {
    backgroundColor: "#15151B",
    borderRadius: 10,
    padding: 14,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  pickerText: {
    color: "#F5F0E8",
    fontSize: 15,
  },

  placeholderText: {
    color: "#88838B",
  },

  pickerIcon: {
    color: "#C9A77C",
    fontSize: 20,
  },

  clearTimeButton: {
    alignSelf: "flex-end",
    marginTop: -12,
    marginBottom: 15,
  },

  clearTimeText: {
    color: "#C9A77C",
    fontSize: 12,
  },

  errorText: {
    color: "#FF7777",
    fontSize: 13,
    marginBottom: 15,
  },

  saveButton: {
    backgroundColor: "#C9A77C",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
  },

  saveButtonText: {
    color: "#15151B",
    fontWeight: "700",
    fontSize: 15,
  },

  cancelButton: {
    padding: 14,
    alignItems: "center",
    marginTop: 5,
  },

  cancelButtonText: {
    color: "#A6A1A0",
    fontSize: 14,
  },

  filterOverlay: {
    position: "absolute",
    bottom: 16,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 10,
  },
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#25242D",
    padding: 5,
    borderRadius: 16,
    gap: 5,
    borderWidth: 1,
    borderColor: "#c9a87c19",

    // Shadow (iOS)
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,

    // Shadow (Android)
    elevation: 5,
  },

  floatingFilterChip: {
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 13,
    alignItems: "center",
  },

  activeFloatingFilterChip: {
    backgroundColor: "#C9A77C",
  },

  floatingFilterText: {
    color: "#A6A1A0",
    fontSize: 12,
    fontWeight: "600",
  },

  activeFloatingFilterText: {
    color: "#15151B",
    fontWeight: "700",
  },
  sectionTabs: {
    flexDirection: "row",
    backgroundColor: "#25242D",
    borderRadius: 12,
    padding: 5,
    marginTop: 30,
    position: "relative",
  },

  activeTabIndicator: {
    position: "absolute",
    top: 5,
    bottom: 5,
    left: 5,
    backgroundColor: "#C9A77C",
    borderRadius: 9,
  },

  sectionTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: "center",
    borderRadius: 9,
    zIndex: 1,
  },
});
