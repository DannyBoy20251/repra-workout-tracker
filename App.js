// App.js
import 'react-native-gesture-handler';
import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { PaperProvider } from 'react-native-paper';
import { ThemeProvider, useTheme } from './src/contexts/ThemeContext';
import { SettingsProvider } from './src/contexts/SettingsContext';
import { TimerProvider } from './src/contexts/TimerContext';
import { AlertProvider } from './src/components/CustomAlert';
import TabNavigator from './src/navigation/TabNavigator';
import GlobalTimerBanner from './src/components/GlobalTimerBanner';
import { NotificationService } from './src/services/NotificationService';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Inner app component that uses theme
function ThemedApp({ isFirstLaunch }) {
  const { paperTheme, navigationTheme, colors } = useTheme();

  return (
    <PaperProvider theme={paperTheme}>
      <NavigationContainer theme={navigationTheme}>
        <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={['top']}>
          <StatusBar
            barStyle={paperTheme.dark ? 'light-content' : 'dark-content'}
            backgroundColor={colors.background}
          />
          <GlobalTimerBanner />
          <TabNavigator isFirstLaunch={isFirstLaunch} />
        </SafeAreaView>
      </NavigationContainer>
    </PaperProvider>
  );
}

export default function App() {
  const [isFirstLaunch, setIsFirstLaunch] = useState(null);

  useEffect(() => {
    // Check if this is the user's first launch
    const checkFirstLaunch = async () => {
      try {
        const hasLaunched = await AsyncStorage.getItem('@has_launched');
        const isFirst = !hasLaunched;
        setIsFirstLaunch(isFirst);

        if (isFirst) {
          await AsyncStorage.setItem('@has_launched', 'true');
        }
      } catch (error) {
        console.error('Error checking first launch:', error);
        setIsFirstLaunch(false);
      }
    };

    checkFirstLaunch();
  }, []);

  useEffect(() => {
    let notificationSubscription = null;
    
    const initializeApp = async () => {
      try {
        console.log('🚀 Initializing app...');
        
        // Set up notification response listener first
        notificationSubscription = NotificationService.setupNotificationResponseListener();
        console.log('✅ Notification listener set up');
        
        // Small delay to ensure everything is loaded
        setTimeout(async () => {
          try {
            console.log('🔔 Checking user settings and permissions...');
            
            // FIXED: Check user's in-app settings first, not just system permissions
            const settingsData = await AsyncStorage.getItem('@app_settings');
            const settings = settingsData ? JSON.parse(settingsData) : null;
            
            // Only proceed if user has enabled notifications in settings
            const userWantsNotifications = settings?.notificationsEnabled === true;
            const userWantsReminders = settings?.workoutReminders === true;
            
            console.log('⚙️ User settings:', {
              notificationsEnabled: userWantsNotifications,
              workoutReminders: userWantsReminders
            });
            
            if (userWantsNotifications && userWantsReminders) {
              const hasPermissions = await NotificationService.hasPermissions();
              console.log(`📱 Has permissions: ${hasPermissions}`);
              
              if (hasPermissions) {
                console.log('🔄 Rescheduling workout reminders...');
                const scheduled = await NotificationService.rescheduleAllReminders();
                console.log(`✅ Scheduled ${scheduled.length} reminders on app start`);
              } else {
                console.log('📴 System permissions denied - cannot schedule reminders');
              }
            } else {
              console.log('📴 User has disabled notifications in app settings');
            }
            
          } catch (error) {
            console.error('❌ Error during notification initialization:', error);
          }
        }, 2000);
        
      } catch (error) {
        console.error('❌ Error during app initialization:', error);
      }
    };

    initializeApp();
    
    return () => {
      if (notificationSubscription) {
        console.log('🧹 Cleaning up notification subscription');
        notificationSubscription.remove();
      }
    };
  }, []);

  // Don't render anything until we know if it's first launch
  if (isFirstLaunch === null) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AlertProvider>
        <SafeAreaProvider>
          <ThemeProvider>
            <SettingsProvider>
              <TimerProvider>
                <ThemedApp isFirstLaunch={isFirstLaunch} />
              </TimerProvider>
            </SettingsProvider>
          </ThemeProvider>
        </SafeAreaProvider>
      </AlertProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // backgroundColor is now theme-aware via inline style
  },
});