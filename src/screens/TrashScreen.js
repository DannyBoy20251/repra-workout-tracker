// src/screens/TrashScreen.js
import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  SectionList,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import colors from "../theme";
import { TrashService } from "../services/TrashService";
import * as Haptics from "expo-haptics";

export default function TrashScreen({ navigation }) {
  const [deletedItems, setDeletedItems] = useState({ plans: [], workouts: [] });
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadDeletedItems();
    }, [])
  );

  const loadDeletedItems = async () => {
    setLoading(true);
    try {
      const items = await TrashService.getAllDeletedItems();
      setDeletedItems(items);
    } catch (error) {
      console.error("Error loading deleted items:", error);
    } finally {
      setLoading(false);
    }
  };

  const showAlert = (title, message, buttons = [{ text: "OK" }]) => {
    Alert.alert(title, message, buttons, {
      cancelable: true,
      userInterfaceStyle: "dark",
    });
  };

  const handleRestore = async (item) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    
    try {
      let success = false;
      if (item.type === "plan") {
        success = await TrashService.restorePlan(item.id);
      } else if (item.type === "workout") {
        success = await TrashService.restoreWorkout(item.id);
      }

      if (success) {
        showAlert("Restored", `${item.type === "plan" ? "Plan" : "Workout"} "${item.name}" has been restored successfully.`);
        loadDeletedItems(); // Refresh the list
      } else {
        showAlert("Error", "Failed to restore item. Please try again.");
      }
    } catch (error) {
      showAlert("Error", "An error occurred while restoring the item.");
    }
  };

  const handlePermanentDelete = (item) => {
    showAlert(
      "Delete Forever",
      `Are you sure you want to permanently delete "${item.name}"? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Forever",
          style: "destructive",
          onPress: async () => {
            try {
              let success = false;
              if (item.type === "plan") {
                success = await TrashService.permanentlyDeletePlan(item.id);
              } else if (item.type === "workout") {
                success = await TrashService.permanentlyDeleteWorkout(item.id);
              }

              if (success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                loadDeletedItems();
              } else {
                showAlert("Error", "Failed to delete item permanently.");
              }
            } catch (error) {
              showAlert("Error", "An error occurred while deleting the item.");
            }
          },
        },
      ]
    );
  };

  const handleClearAllTrash = () => {
    const totalItems = deletedItems.plans.length + deletedItems.workouts.length;
    
    if (totalItems === 0) {
      showAlert("Trash Empty", "There are no items in the trash.");
      return;
    }

    showAlert(
      "Clear All Trash",
      `Are you sure you want to permanently delete all ${totalItems} items? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              const success = await TrashService.clearAllTrash();
              if (success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                setDeletedItems({ plans: [], workouts: [] });
                showAlert("Trash Cleared", "All items have been permanently deleted.");
              } else {
                showAlert("Error", "Failed to clear trash.");
              }
            } catch (error) {
              showAlert("Error", "An error occurred while clearing trash.");
            }
          },
        },
      ]
    );
  };

  const handleItemPress = (item) => {
    setSelectedItem(item);
    setShowDetailModal(true);
  };

  const formatDeletedDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderDeletedItem = ({ item, section }) => {
    const daysRemaining = TrashService.getDaysRemaining(item);
    const isExpiringSoon = daysRemaining <= 3;

    return (
      <TouchableOpacity
        style={styles.deletedItem}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        <View style={styles.itemContent}>
          <View style={styles.itemHeader}>
            <View style={styles.itemIcon}>
              <Ionicons
                name={item.type === "plan" ? "fitness-outline" : "barbell-outline"}
                size={20}
                color={colors.textMuted}
              />
            </View>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={styles.itemDetails}>
                Deleted {formatDeletedDate(item.deletedAt)}
              </Text>
            </View>
            <View style={styles.itemBadge}>
              <Text style={[
                styles.daysRemainingText,
                isExpiringSoon && styles.daysRemainingUrgent
              ]}>
                {daysRemaining} day{daysRemaining !== 1 ? 's' : ''}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.itemActions}>
          <TouchableOpacity
            style={styles.restoreButton}
            onPress={() => handleRestore(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="refresh" size={16} color={colors.primary} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => handlePermanentDelete(item)}
            activeOpacity={0.7}
          >
            <Ionicons name="trash" size={16} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  const renderSectionHeader = ({ section: { title, data } }) => (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionHeaderText}>
        {title} ({data.length})
      </Text>
    </View>
  );

  // Prepare section data
  const sectionData = useMemo(() => {
    const sections = [];
    
    if (deletedItems.plans.length > 0) {
      sections.push({
        title: "Deleted Plans",
        data: deletedItems.plans.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt)),
      });
    }
    
    if (deletedItems.workouts.length > 0) {
      sections.push({
        title: "Deleted Workouts",
        data: deletedItems.workouts.sort((a, b) => new Date(b.deletedAt) - new Date(a.deletedAt)),
      });
    }
    
    return sections;
  }, [deletedItems]);

  const totalItems = deletedItems.plans.length + deletedItems.workouts.length;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Trash</Text>
          <Text style={styles.headerSubtitle}>
            {totalItems} item{totalItems !== 1 ? 's' : ''}
          </Text>
        </View>

        {totalItems > 0 && (
          <TouchableOpacity
            style={styles.clearAllButton}
            onPress={handleClearAllTrash}
            activeOpacity={0.7}
          >
            <Text style={styles.clearAllText}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      {totalItems === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyStateIcon}>
            <Ionicons name="trash-outline" size={64} color={colors.textMuted} />
          </View>
          <Text style={styles.emptyStateTitle}>Trash is Empty</Text>
          <Text style={styles.emptyStateText}>
            Deleted plans and workouts will appear here.{'\n'}
            They'll be automatically removed after 30 days.
          </Text>
        </View>
      ) : (
        <>
          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <Ionicons name="information-circle" size={20} color={colors.warning} />
            <Text style={styles.infoBannerText}>
              Items are automatically deleted after 30 days
            </Text>
          </View>

          {/* List */}
          <SectionList
            sections={sectionData}
            renderItem={renderDeletedItem}
            renderSectionHeader={renderSectionHeader}
            keyExtractor={(item) =>
              `${item.type}-${item.id ?? "unknown"}-${item.deletedAt ?? "unknown"}`
            }
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={loading}
                onRefresh={loadDeletedItems}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          />
        </>
      )}

      {/* Detail Modal */}
      <Modal
        visible={showDetailModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selectedItem?.type === "plan" ? "Deleted Plan" : "Deleted Workout"}
            </Text>
            <TouchableOpacity
              onPress={() => setShowDetailModal(false)}
              style={styles.modalCloseButton}
            >
              <Ionicons name="close" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {selectedItem && (
            <ScrollView style={styles.modalContent}>
              <View style={styles.modalItemInfo}>
                <Text style={styles.modalItemName}>{selectedItem.name}</Text>
                <Text style={styles.modalItemDate}>
                  Deleted on {new Date(selectedItem.deletedAt).toLocaleDateString("en-US", {
                    weekday: "long",
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </Text>
                
                <View style={styles.expiryWarning}>
                  <Ionicons name="hourglass-outline" size={16} color={colors.warning} />
                  <Text style={styles.expiryText}>
                    Will be permanently deleted in {TrashService.getDaysRemaining(selectedItem)} days
                  </Text>
                </View>
              </View>

              {/* Preview content based on type */}
              {selectedItem.type === "plan" && selectedItem.data && (
                <View style={styles.previewSection}>
                  <Text style={styles.previewTitle}>Plan Preview</Text>
                  <View style={styles.planPreview}>
                    <Text style={styles.planPreviewText}>
                      {selectedItem.data.days?.length || 0} day{(selectedItem.data.days?.length || 0) !== 1 ? 's' : ''}
                    </Text>
                    <Text style={styles.planPreviewText}>
                      Schedule: {selectedItem.data.scheduleType || 'Weekly'}
                    </Text>
                    {selectedItem.data.days?.map((day, index) => (
                      <View key={index} style={styles.dayPreview}>
                        <View style={[styles.dayColorDot, { backgroundColor: day.color || colors.textMuted }]} />
                        <Text style={styles.dayPreviewText}>
                          {day.dayName} ({day.exercises?.length || 0} exercises)
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {selectedItem.type === "workout" && selectedItem.data && (
                <View style={styles.previewSection}>
                  <Text style={styles.previewTitle}>Workout Preview</Text>
                  <View style={styles.workoutPreview}>
                    <Text style={styles.workoutPreviewText}>
                      Date: {new Date(selectedItem.data.date + "T00:00:00").toLocaleDateString()}
                    </Text>
                    <Text style={styles.workoutPreviewText}>
                      Duration: {selectedItem.data.duration ? `${Math.floor(selectedItem.data.duration / 60)}h ${selectedItem.data.duration % 60}m` : 'Not tracked'}
                    </Text>
                    <Text style={styles.workoutPreviewText}>
                      Exercises: {selectedItem.data.exercises?.length || 0}
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalRestoreButton}
                  onPress={() => {
                    handleRestore(selectedItem);
                    setShowDetailModal(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="refresh" size={20} color="white" />
                  <Text style={styles.modalRestoreButtonText}>Restore</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.modalDeleteButton}
                  onPress={() => {
                    setShowDetailModal(false);
                    setTimeout(() => handlePermanentDelete(selectedItem), 100);
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash" size={20} color="white" />
                  <Text style={styles.modalDeleteButtonText}>Delete Forever</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // Header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  clearAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: colors.danger + "20",
    borderWidth: 1,
    borderColor: colors.danger + "40",
  },
  clearAllText: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: "600",
  },

  // Info Banner
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.warning + "20",
    borderColor: colors.warning + "40",
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginHorizontal: 20,
    marginTop: 16,
    borderRadius: 8,
  },
  infoBannerText: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
  },

  // List
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },

  // Section Headers
  sectionHeader: {
    paddingVertical: 12,
    paddingTop: 20,
  },
  sectionHeaderText: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
  },

  // Deleted Items
  deletedItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  itemContent: {
    flex: 1,
  },
  itemHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  itemIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
  },
  itemName: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.text,
    marginBottom: 2,
  },
  itemDetails: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  itemBadge: {
    backgroundColor: colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  daysRemainingText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  daysRemainingUrgent: {
    color: colors.danger,
  },
  itemActions: {
    flexDirection: "row",
    gap: 8,
    marginLeft: 12,
  },
  restoreButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary + "20",
    borderWidth: 1,
    borderColor: colors.primary + "40",
    justifyContent: "center",
    alignItems: "center",
  },
  deleteButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.danger + "20",
    borderWidth: 1,
    borderColor: colors.danger + "40",
    justifyContent: "center",
    alignItems: "center",
  },

  // Empty State
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 40,
  },
  emptyStateIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 2,
    borderColor: colors.border,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
    textAlign: "center",
  },
  emptyStateText: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
  },

  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.card,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },

  // Modal Item Info
  modalItemInfo: {
    marginBottom: 24,
  },
  modalItemName: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
  },
  modalItemDate: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 16,
  },
  expiryWarning: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.warning + "20",
    borderColor: colors.warning + "40",
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  expiryText: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: "500",
    marginLeft: 8,
  },

  // Preview Sections
  previewSection: {
    marginBottom: 24,
  },
  previewTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 12,
  },
  planPreview: {
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  planPreviewText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  dayPreview: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
  },
  dayColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  dayPreviewText: {
    fontSize: 14,
    color: colors.text,
  },
  workoutPreview: {
    backgroundColor: colors.card,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  workoutPreviewText: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 8,
  },

  // Modal Actions
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
  modalRestoreButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  modalRestoreButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
  modalDeleteButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.danger,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: colors.danger,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  modalDeleteButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
    marginLeft: 8,
  },
});
