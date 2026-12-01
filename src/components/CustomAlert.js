import React, { createContext, useCallback, useContext, useRef } from 'react';
import { Alert, Platform } from 'react-native';

const AlertContext = createContext();

const normalizeButtons = (buttons = [{ text: 'OK' }], finish) => {
  const list = buttons.length > 0 ? buttons : [{ text: 'OK' }];
  return list.map((button) => ({
    ...button,
    onPress: () => finish(button.onPress),
  }));
};

const resolveNext = (finishQueue, callback, resolvedRef) => {
  if (resolvedRef.current) {
    callback?.();
    return;
  }

  resolvedRef.current = true;
  callback?.();
  setTimeout(finishQueue, 50);
};

// Alert Provider Component that proxies to the native Alert API while keeping a queue
export const AlertProvider = ({ children }) => {
  const queueRef = useRef([]);
  const showingRef = useRef(false);

  const processQueue = useCallback(() => {
    if (showingRef.current) return;
    const nextAlert = queueRef.current.shift();
    if (!nextAlert) return;

    showingRef.current = true;
    const resolvedRef = { current: false };
    const { title, message, buttons, options = {} } = nextAlert;

    const finishQueue = () => {
      showingRef.current = false;
      processQueue();
    };

    const finish = (callback) => resolveNext(finishQueue, callback, resolvedRef);

    Alert.alert(
      title,
      message,
      normalizeButtons(buttons, finish),
      {
        cancelable: options.cancelable ?? Platform.OS === 'android',
        onDismiss: () => finish(options.onDismiss),
        userInterfaceStyle: options.userInterfaceStyle,
      }
    );
  }, []);

  const showAlert = useCallback((title, message, buttons, options) => {
    queueRef.current.push({ title, message, buttons, options });
    processQueue();
  }, [processQueue]);

  return (
    <AlertContext.Provider value={{ showAlert }}>
      {children}
    </AlertContext.Provider>
  );
};

// Hook to use alerts
export const useCustomAlert = () => {
  const context = useContext(AlertContext);
  if (!context) {
    throw new Error('useCustomAlert must be used within AlertProvider');
  }

  const showAlert = context.showAlert;
  const AlertComponent = () => null;

  return { showAlert, AlertComponent };
};
