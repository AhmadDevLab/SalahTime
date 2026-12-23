import React from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LedHomeScreen } from './src/screens/LedHomeScreen';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <LedHomeScreen />
    </SafeAreaProvider>
  );
}

export default App;
