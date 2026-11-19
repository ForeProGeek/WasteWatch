import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { AssignedTasksScreen } from '../screens/collector/AssignedTasksScreen';
import { TaskDetailScreen } from '../screens/collector/TaskDetailScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { colors } from '../theme/colors';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TaskStack = () => (
  <Stack.Navigator>
    <Stack.Screen
      name="TaskList"
      component={AssignedTasksScreen}
      options={{ title: 'My Dispatched Tasks' }}
    />
    <Stack.Screen
      name="TaskDetail"
      component={TaskDetailScreen}
      options={{ title: 'Task Navigation & Clearance' }}
    />
  </Stack.Navigator>
);

export const CollectorNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: { height: 60, paddingBottom: 8, paddingTop: 6 },
      }}
    >
      <Tab.Screen
        name="Tasks"
        component={TaskStack}
        options={{
          tabBarLabel: 'Assigned Routes',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>🚛</Text>,
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: () => <Text style={{ fontSize: 18 }}>👤</Text>,
        }}
      />
    </Tab.Navigator>
  );
};
