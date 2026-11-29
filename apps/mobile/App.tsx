import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppShell } from './src/shell/AppShell';

export default function App() {
  return (
    <SafeAreaProvider>
      <AppShell />
    </SafeAreaProvider>
  );
}
