import {
  AppState,
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  Modal,
  Alert,
  ScrollView,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import HomeHeader from "../components/HomeHeader";
import { useTasks } from "../context/TaskContext";
import { useState, useEffect } from "react";

const getTodayDateKey = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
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

export default function HomeScreen() {
  const { tasks, toggleTask, addTask, editTask, deleteTask } = useTasks();

  const [modalVisible, setModalVisible] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [scheduledDate, setScheduledDate] = useState(new Date());
  const [scheduledTime, setScheduledTime] = useState<Date | null>(null);

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [formError, setFormError] = useState("");
  const [currentTime, setCurrentTime] = useState(() => new Date());

  const isTaskOverdue = (dateKey: string, time?: string) => {
    const todayKey = getTodayDateKey(currentTime);

    if (dateKey < todayKey) return true;
    if (dateKey > todayKey) return false;

    if (!time) return false;

    const currentHours = String(currentTime.getHours()).padStart(2, "0");
    const currentMinutes = String(currentTime.getMinutes()).padStart(2, "0");
    const currentTimeKey = `${currentHours}:${currentMinutes}`;

    return time < currentTimeKey;
  };

  const openTaskModal = () => {
    setTaskTitle("");
    setScheduledDate(new Date());
    setScheduledTime(null);
    setEditingTaskId(null);
    setFormError("");
    setModalVisible(true);
  };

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

  const saveTask = () => {
    const trimmedTitle = taskTitle.trim();

    if (!trimmedTitle) {
      setFormError("Please enter a task title.");
      return;
    }

    const dateKey = formatDateKey(scheduledDate);

    const timeValue = scheduledTime
      ? `${String(scheduledTime.getHours()).padStart(2, "0")}:${String(
          scheduledTime.getMinutes(),
        ).padStart(2, "0")}`
      : undefined;

    if (editingTaskId) {
      editTask(editingTaskId, {
        title: trimmedTitle,
        scheduledDate: dateKey,
        scheduledTime: timeValue,
      });
    } else {
      addTask({
        id: Date.now().toString(),
        title: trimmedTitle,
        scheduledDate: dateKey,
        scheduledTime: timeValue,
        completed: false,
      });
    }

    closeTaskModal();
  };

  const confirmDeleteTask = (taskId: string, taskTitle: string) => {
    Alert.alert(
      "Delete task",
      `Are you sure you want to delete "${taskTitle}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => deleteTask(taskId),
        },
      ],
    );
  };

  const todayTasks = tasks
    .filter((task) => task.scheduledDate === getTodayDateKey(currentTime))
    .sort((a, b) => {
      if (a.scheduledTime && b.scheduledTime) {
        return a.scheduledTime.localeCompare(b.scheduledTime);
      }

      if (a.scheduledTime) return -1;
      if (b.scheduledTime) return 1;

      return 0;
    });

  const completedTasks = todayTasks.filter((task) => task.completed).length;

  const totalTasks = todayTasks.length;

  const progress =
    totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100);

  const getProgressMessage = () => {
    if (totalTasks === 0) return "A fresh start. Let's get moving.";
    if (progress === 100) return "Amazing! You've completed everything.";
    if (progress > 0) return "Keep going. You're making progress.";

    return "Every great day starts with the first task.";
  };

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (nextAppState) => {
      if (nextAppState === "active") {
        setCurrentTime(new Date());
      }
    });

    return () => subscription.remove();
  }, []);

  const selectedTimeValue = scheduledTime
    ? `${String(scheduledTime.getHours()).padStart(2, "0")}:${String(
        scheduledTime.getMinutes(),
      ).padStart(2, "0")}`
    : undefined;

  const selectedTaskIsOverdue = isTaskOverdue(
    formatDateKey(scheduledDate),
    selectedTimeValue,
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <HomeHeader userName="Fareeda" />

        <View style={styles.progressCard}>
          <Text style={styles.sectionLabel}>YOUR DAILY PROGRESS</Text>

          <Text style={styles.progress}>{progress}%</Text>

          <Text style={styles.description}>{getProgressMessage()}</Text>

          {totalTasks === 0 ? (
            <Text style={styles.taskCount}>
              No tasks scheduled for today yet.
            </Text>
          ) : (
            <Text style={styles.taskCount}>
              {completedTasks} of {totalTasks} tasks completed
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>{"Today's priorities"}</Text>

        {todayTasks.length === 0 ? (
          <View style={styles.taskCard}>
            <Text style={styles.taskTitle}>Your tasks will appear here.</Text>

            <Text style={styles.taskDescription}>
              Add your first task to get started.
            </Text>
          </View>
        ) : (
          todayTasks.map((task) => (
            <View key={task.id} style={styles.taskCard}>
              <View style={styles.taskRow}>
                <Pressable
                  style={[
                    styles.checkbox,
                    task.completed && styles.checkboxCompleted,
                  ]}
                  onPress={() => toggleTask(task.id)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: task.completed }}
                >
                  {task.completed && <Text style={styles.checkmark}>✓</Text>}
                </Pressable>

                <Text
                  style={[
                    styles.taskTitle,
                    task.completed && styles.completedTask,
                  ]}
                >
                  {task.title}
                </Text>

                {task.scheduledTime && (
                  <Text
                    style={[
                      styles.taskTime,
                      task.completed && styles.completedTask,
                    ]}
                  >
                    {(() => {
                      const [hours, minutes] = task
                        .scheduledTime!.split(":")
                        .map(Number);
                      const time = new Date();
                      time.setHours(hours, minutes, 0, 0);
                      return formatDisplayTime(time);
                    })()}
                  </Text>
                )}

                {!task.completed &&
                  isTaskOverdue(task.scheduledDate, task.scheduledTime) && (
                    <Text style={styles.overdueLabel}>Overdue</Text>
                  )}

                {!task.completed && (
                  <>
                    <Pressable
                      style={styles.actionButton}
                      onPress={() => openEditModal(task)}
                      accessibilityLabel={`Edit ${task.title}`}
                    >
                      <Text style={styles.editIcon}>✎</Text>
                    </Pressable>

                    <Pressable
                      style={styles.actionButton}
                      onPress={() => confirmDeleteTask(task.id, task.title)}
                      accessibilityLabel={`Delete ${task.title}`}
                    >
                      <Text style={styles.deleteIcon}>×</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View style={styles.addTaskContainer}>
        <Pressable style={styles.addTaskButton} onPress={openTaskModal}>
          <Text style={styles.addTaskButtonText}>+ Add Task</Text>
        </Pressable>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeTaskModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingTaskId ? "Edit task" : "Create a task"}
            </Text>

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
              <Text style={styles.saveButtonText}>
                {editingTaskId ? "Save Changes" : "Save Task"}
              </Text>
            </Pressable>

            {selectedTaskIsOverdue && (
              <Text style={styles.errorText}>
                This scheduled time has already passed. This task will be marked
                overdue.
              </Text>
            )}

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

  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 70,
    paddingBottom: 30,
  },
  progressCard: {
    backgroundColor: "#25242D",
    borderRadius: 20,
    padding: 22,
    marginTop: 35,
  },

  sectionLabel: {
    color: "#C9A77C",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.5,
  },

  progress: {
    color: "#F5F0E8",
    fontSize: 42,
    fontWeight: "700",
    marginTop: 15,
  },

  description: {
    color: "#A6A1A0",
    fontSize: 13,
    marginTop: 5,
  },

  taskCount: {
    color: "#C9A77C",
    fontSize: 12,
    marginTop: 15,
  },

  sectionTitle: {
    color: "#F5F0E8",
    fontSize: 20,
    fontWeight: "600",
    marginTop: 35,
    marginBottom: 15,
  },

  taskCard: {
    backgroundColor: "#25242D",
    borderRadius: 16,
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
    marginRight: 12,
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

  taskTitle: {
    color: "#F5F0E8",
    fontSize: 15,
    fontWeight: "600",
    flex: 1,
  },

  completedTask: {
    textDecorationLine: "line-through",
    color: "#A6A1A0",
  },

  taskTime: {
    color: "#C9A77C",
    fontSize: 11,
    fontWeight: "600",
    marginLeft: 6,
  },

  actionButton: {
    paddingHorizontal: 5,
    paddingVertical: 4,
    marginLeft: 3,
  },

  editIcon: {
    color: "#A6A1A0",
    fontSize: 20,
  },

  deleteIcon: {
    color: "#A6A1A0",
    fontSize: 23,
    fontWeight: "400",
  },

  taskDescription: {
    color: "#A6A1A0",
    fontSize: 13,
    marginTop: 8,
  },

  addTaskButton: {
    backgroundColor: "#C9A77C",
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
  },

  addTaskButtonText: {
    color: "#15151B",
    fontSize: 15,
    fontWeight: "700",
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
  overdueLabel: {
    color: "#C9A77C",
    fontSize: 10,
    fontWeight: "700",
    marginLeft: 8,
  },
  addTaskContainer: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: "#15151B",
  },
});
