// app/(tabs)/index.tsx
import { Redirect } from 'expo-router';

export default function Index() {
  // Instantly push the user to the dashboard tab
  return <Redirect href="/dashboard" />;
}