/**
 * NestAcademy mobile app
 * @format
 */

import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/contexts/AuthContext';
import RootNavigator from './src/navigation/RootNavigator';
import { ToastProvider } from './src/components/ui';
import DocOtpHost from './src/components/DocOtpHost';
import UpdatePrompt from './src/components/UpdatePrompt';
import PrivacyShield from './src/components/PrivacyShield';

function App() {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AuthProvider>
        <ToastProvider>
          <RootNavigator />
          <DocOtpHost />
          <UpdatePrompt />
          <PrivacyShield />
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

export default App;
