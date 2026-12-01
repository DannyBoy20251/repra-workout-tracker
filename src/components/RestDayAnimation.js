import React, { useRef, useEffect } from "react";
import { View, Text, StyleSheet, Animated, Easing, Dimensions } from "react-native";
import colors from "../theme";

const SCREEN_HEIGHT = Dimensions.get("window").height;
const SCREEN_WIDTH = Dimensions.get("window").width;

export default function RestDayAnimation() {
  const pulse1 = useRef(new Animated.Value(0)).current;
  const pulse2 = useRef(new Animated.Value(0)).current;
  const pulse3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const mkLoop = (val, delayMs) => {
      const ease = Easing.inOut(Easing.quad);
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(val, { toValue: 1, duration: 2200, easing: ease, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 2200, easing: ease, useNativeDriver: true }),
        ])
      ).start();
    };
    mkLoop(pulse1, 0);
    mkLoop(pulse2, 400);
    mkLoop(pulse3, 800);
  }, [pulse1, pulse2, pulse3]);

  const ringStyle = (v, size) => ({
    width: size,
    height: size,
    borderRadius: size / 2,
    position: "absolute",
    borderWidth: 2,
    borderColor: colors.border,
    transform: [
      {
        scale: v.interpolate({
          inputRange: [0, 1],
          outputRange: [1, 1.08],
        }),
      },
    ],
    opacity: v.interpolate({
      inputRange: [0, 1],
      outputRange: [0.38, 0.12],
    }),
  });

  return (
    <View style={styles.restDayContainer}>
      <View style={styles.ringWrap}>
        <Animated.View style={ringStyle(pulse3, 220)} />
        <Animated.View style={ringStyle(pulse2, 190)} />
        <Animated.View style={ringStyle(pulse1, 160)} />
        <View style={styles.core}>
          <Text style={styles.restTitle}>REST</Text>
          <Text style={styles.restSub}>Recovery day</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  restDayContainer: {
    paddingTop: 40,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  ringWrap: {
    width: 200,
    height: 200,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  core: { 
    alignItems: "center", 
    justifyContent: "center" 
  },
  restTitle: { 
    fontSize: 24, 
    fontWeight: "800", 
    color: colors.text, 
    letterSpacing: 2 
  },
  restSub: { 
    fontSize: 11, 
    color: colors.textSecondary, 
    marginTop: 4 
  },
});