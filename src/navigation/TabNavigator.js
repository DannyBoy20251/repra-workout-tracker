// src/navigation/TabNavigator.js - DARK MODE VERSION WITH FIRST LAUNCH LOGIC
import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createStackNavigator } from "@react-navigation/stack";
import { View, Platform, TouchableOpacity } from "react-native";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { BlurView } from "expo-blur";
import { useTheme } from "../contexts/ThemeContext";

import PlansScreen from "../screens/PlansScreen";
import WorkoutScreen from "../screens/WorkoutScreen";
import HistoryScreen from "../screens/HistoryScreen";
import ProgressScreen from "../screens/ProgressScreen";
import SettingsScreen from "../screens/SettingsScreen";
import TrashScreen from "../screens/TrashScreen";
import { useKeepAwake } from "../hooks/useKeepAwake";

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Stack Navigator for Settings (includes Trash)
function SettingsStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="SettingsMain" component={SettingsScreen} />
      <Stack.Screen 
        name="Trash" 
        component={TrashScreen}
        options={{ 
          presentation: 'card',
          gestureEnabled: true 
        }} 
      />
    </Stack.Navigator>
  );
}

export default function TabNavigator({ isFirstLaunch }) {
  useKeepAwake();
  const { colors, typography, isDark } = useTheme();

  const handleTabPress = () => {
    // Add haptic feedback on tab press for better UX
    if (Platform.OS === 'ios') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  // For first-time users, start with Plans to encourage setup
  // For returning users, start with Workout as they likely have plans already
  const initialRouteName = isFirstLaunch ? "Plans" : "Workout";

  return (
    <Tab.Navigator
      initialRouteName={initialRouteName}
      screenOptions={({ route }) => ({
        headerShown: false,
        lazy: true, // Lazy load screens for better performance
        tabBarHideOnKeyboard: true, // Hide tab bar when keyboard is open
        tabBarBackground: () => (
          <BlurView
            tint={isDark ? "dark" : "light"}
            intensity={70}
            style={{ flex: 1, backgroundColor: colors.card + "D9" }}
          />
        ),
        tabBarStyle: {
          elevation: 8,
          shadowColor: colors.shadow, // Use theme shadow color
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.24,
          shadowRadius: 12,
          backgroundColor: 'transparent',
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 90 : 76,
          paddingBottom: Platform.OS === 'ios' ? 20 : 12,
          paddingTop: 10,
          paddingHorizontal: 16,
          position: 'absolute',
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          ...typography.labelSmall,
          fontWeight: "600",
          marginTop: 2,
        },
        tabBarItemStyle: route.name === "Workout"
          ? {
              paddingTop: 2,
            }
          : undefined,
        tabBarIcon: ({ color, size, focused }) => {
          let iconComponent;
          const iconSize = 24; // Consistent size

          if (route.name === "Plans") {
            iconComponent = (
              <MaterialCommunityIcons
                name={focused ? "calendar-text" : "calendar-text-outline"}
                size={iconSize}
                color={color}
              />
            );
          } else if (route.name === "History") {
            iconComponent = (
              <Ionicons 
                name={focused ? "time" : "time-outline"} 
                size={iconSize} 
                color={color} 
              />
            );
          } else if (route.name === "Workout") {
            return (
              <View
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: colors.primary,
                  borderWidth: 1,
                  borderColor: colors.primaryLight,
                  shadowColor: colors.shadow,
                  shadowOffset: { width: 0, height: 6 },
                  shadowOpacity: focused ? 0.34 : 0.28,
                  shadowRadius: 10,
                  elevation: focused ? 7 : 6,
                  marginTop: -25,
                }}
              >
                <MaterialCommunityIcons
                  name="dumbbell"
                  size={22}
                  color="white"
                />
              </View>
            );
          } else if (route.name === "Progress") {
            iconComponent = (
              <Ionicons
                name={focused ? "bar-chart" : "bar-chart-outline"}
                size={iconSize}
                color={color}
              />
            );
          } else if (route.name === "Settings") {
            iconComponent = (
              <Ionicons 
                name={focused ? "settings" : "settings-outline"} 
                size={iconSize} 
                color={color} 
              />
            );
          }

          if (route.name === "Workout") {
            return iconComponent;
          }

          return (
            <View style={{ alignItems: 'center', gap: 3 }}>
              {iconComponent}
              <View
                style={{
                  width: 4,
                  height: 4,
                  borderRadius: 2,
                  backgroundColor: focused ? colors.primary : 'transparent',
                }}
              />
            </View>
          );
        },
        tabBarButton: (props) => (
          <TouchableOpacity
            {...props}
            onPress={(e) => {
              handleTabPress();
              props.onPress?.(e);
            }}
            style={[
              props.style,
              {
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 8,
                backgroundColor: 'transparent', // Ensure transparency for dark theme
              }
            ]}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={`${route.name} tab`}
            activeOpacity={0.7}
          />
        ),
      })}
    >
      <Tab.Screen
        name="Plans"
        component={PlansScreen}
        options={{
          title: "Workout Plans",
          tabBarLabel: "Plans",
          tabBarAccessibilityLabel: "Workout Plans Tab",
        }}
      />
      <Tab.Screen
        name="History"
        component={HistoryScreen}
        options={{
          title: "Workout History",
          tabBarLabel: "History",
          tabBarAccessibilityLabel: "Workout History Tab",
        }}
      />
      <Tab.Screen
        name="Workout"
        component={WorkoutScreen}
        options={{
          title: "Current Workout",
          tabBarLabel: "Workout",
          tabBarLabelStyle: {
            ...typography.labelSmall,
            fontWeight: "600",
            marginTop: 2,
          },
          tabBarAccessibilityLabel: "Active Workout Tab",
        }}
      />
      <Tab.Screen
        name="Progress"
        component={ProgressScreen}
        options={{ 
          title: "Progress",
          tabBarAccessibilityLabel: "Progress Tracking Tab",
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStack} // Use SettingsStack instead of SettingsScreen
        options={{ 
          title: "Settings",
          tabBarAccessibilityLabel: "App Settings Tab",
        }}
      />
    </Tab.Navigator>
  );
}
