// src/components/SimplePlanModal.js
import React, { useState, useEffect, useRef } from 'react';
import { Modal, View, StyleSheet, Animated, Dimensions } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CreateEditPlanScreen from './CreateEditPlanScreen';
import ExerciseSelectionScreen from './ExerciseSelectionScreen';
import colors from '../theme';

const { width: screenWidth } = Dimensions.get('window');
const CUSTOM_EXERCISES_KEY = '@custom_exercises';

const SimplePlanModal = ({
  visible,
  onClose,
  initialScreen = 'CreateEditPlan',
  initialParams = {}
}) => {
  const [currentScreen, setCurrentScreen] = useState(initialScreen);
  const [isModalReady, setIsModalReady] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [prefetchedCustomExercises, setPrefetchedCustomExercises] = useState([]);

  // Animation value for slide transition
  const slideAnim = useRef(new Animated.Value(0)).current;

  // Store the exercise selection callback
  const exerciseCallbackRef = useRef(null);

  // Reset everything when modal visibility changes
  useEffect(() => {
    let isMounted = true;

    const preloadCustomExercises = async () => {
      try {
        const stored = await AsyncStorage.getItem(CUSTOM_EXERCISES_KEY);
        const parsed = stored ? JSON.parse(stored) : [];
        if (isMounted && Array.isArray(parsed)) {
          setPrefetchedCustomExercises(parsed);
        }
      } catch (error) {
        console.warn('Failed to preload custom exercises:', error);
      }
    };

    const openModal = async () => {
      await preloadCustomExercises();

      setTimeout(() => {
        if (!isMounted) return;
        setCurrentScreen(initialScreen);
        setIsModalReady(true);

        if (initialScreen === 'ExerciseSelection') {
          slideAnim.setValue(-screenWidth);
        } else {
          slideAnim.setValue(0);
        }

        if (initialParams.onSelectExercise) {
          exerciseCallbackRef.current = initialParams.onSelectExercise;
        }
      }, 50);
    };

    if (visible) {
      openModal();
    } else {
      setIsModalReady(false);
      setCurrentScreen('CreateEditPlan');
      exerciseCallbackRef.current = null;
      slideAnim.setValue(0);
      setIsAnimating(false);
      setPrefetchedCustomExercises([]);
    }

    return () => {
      isMounted = false;
    };
  }, [visible, initialScreen]);

  const navigate = (screenName, params = {}) => {
    if (screenName === 'ExerciseSelection' && params.onSelectExercise) {
      exerciseCallbackRef.current = params.onSelectExercise;
      setIsAnimating(true);
      setCurrentScreen(screenName);

      Animated.timing(slideAnim, {
        toValue: -screenWidth,
        duration: 200,
        useNativeDriver: true,
      }).start(() => {
        setIsAnimating(false);
      });
    }
  };

  const goBack = () => {
    setIsAnimating(true);

    Animated.timing(slideAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setCurrentScreen('CreateEditPlan');
      setIsAnimating(false);
    });
  };

  const navigation = { navigate, goBack };

  const renderScreen = () => {
    if (!isModalReady) {
      return null;
    }

    const route = {
      params: {
        ...initialParams,
        onClose,
      },
    };

    return (
      <View style={styles.screenContainer}>
        {(currentScreen === 'CreateEditPlan' || isAnimating || initialScreen === 'CreateEditPlan') && (
          <Animated.View
            style={[styles.screen, { transform: [{ translateX: slideAnim }] }]}
          >
            <CreateEditPlanScreen navigation={navigation} route={route} />
          </Animated.View>
        )}

        {(currentScreen === 'ExerciseSelection' || isAnimating) && (
          <Animated.View
            style={[
              styles.screen,
              { transform: [{ translateX: Animated.add(slideAnim, screenWidth) }] },
            ]}
          >
            <ExerciseSelectionScreen
              navigation={navigation}
              route={{
                params: {
                  currentExerciseName: initialParams.currentExerciseName || '',
                  onSelectExercise: exerciseCallbackRef.current,
                  hideBackButton: initialScreen === 'ExerciseSelection',
                  customExercises: prefetchedCustomExercises,
                }
              }}
            />
          </Animated.View>
        )}
      </View>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {renderScreen()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContainer: {
    flex: 1,
    overflow: 'hidden',
  },
  screen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.background,
  },
});

export default SimplePlanModal;
