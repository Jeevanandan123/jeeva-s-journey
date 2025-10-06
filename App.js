// App.js
import React from 'react';
import { StatusBar } from 'react-native';
import AuthApp from './src/AppAuth';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';

function ThemedApp() {
  const { isDarkMode } = useTheme();
  
  return (
    <>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <AuthApp />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <ThemedApp />
    </ThemeProvider>
  );
}

export default App;