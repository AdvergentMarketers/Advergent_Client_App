import { Tabs } from 'expo-router';
import { ActivityIndicator, View, Platform } from 'react-native';
import { LayoutDashboard, Film, Receipt, IndianRupee } from 'lucide-react-native';
import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { supabase } from '../../../utils/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true
  }),
});

export default function TabLayout() {

  // The Active Push Token Grabber
  // The LOUD Push Token Grabber
  useEffect(() => {
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      
      if ((event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && session?.user) {
        if (!Device.isDevice) {
          alert("Debug: Not a physical device");
          return;
        }
        
        try {
          const { status: existingStatus } = await Notifications.getPermissionsAsync();
          let finalStatus = existingStatus;
          if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
          }
          if (finalStatus !== 'granted') {
            alert("Debug: Notification Permissions Denied by User");
            return;
          }

          if (Platform.OS === 'android') {
            await Notifications.setNotificationChannelAsync('default', {
              name: 'default',
              importance: Notifications.AndroidImportance.MAX,
              vibrationPattern: [0, 250, 250, 250],
              lightColor: '#0055FF',
            });
          }

          const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
          if (!projectId) {
            alert("Debug: Project ID is missing from app.json");
            return;
          }

          // 1. Force an alert if Expo fails to generate the hardware token
          const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
          if (!token) {
            alert("Debug: Expo failed to return a token string.");
            return;
          }

          // 2. Force an alert if Supabase rejects the save
          const { error: dbError } = await supabase
            .from('clients')
            .update({ push_token: token })
            .eq('auth_user_id', session.user.id);

          if (dbError) {
            alert("Debug Supabase Error: " + dbError.message);
            return;
          }

          // If you see this, the pipeline is flawless!
          alert("Success! Real token saved to database.");

        } catch (error: any) {
          // This catches any deep Android/Expo native errors
          alert("Debug Native Error: " + error.message);
        }
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <Tabs
      initialRouteName="dashboard"
      screenOptions={{
        tabBarActiveTintColor: '#0055FF', 
        tabBarInactiveTintColor: '#94a3b8',
        tabBarStyle: {
          backgroundColor: '#ffffff',
          borderTopColor: '#e2e8f0',
          elevation: 0,
          shadowOpacity: 0,
        },
        headerStyle: {
          backgroundColor: '#F7F7F8', 
        },
        headerShadowVisible: false,
      }}>
      
      <Tabs.Screen
        name="invoices"
        options={{
          title: 'Invoices',
          tabBarIcon: ({ color }) => <IndianRupee size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <LayoutDashboard color={color} size={24} />,
        }}
      />
      <Tabs.Screen
        name="vault"
        options={{
          title: 'Vault',
          tabBarIcon: ({ color }) => <Film color={color} size={24} />,
          headerShown: false 
        }}
      />
      <Tabs.Screen name="index" options={{ href: null }} />
    </Tabs>
  );
}