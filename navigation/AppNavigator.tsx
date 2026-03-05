import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useAuth } from '../contexts/AuthContext';
import { colors } from '../lib/theme';

// Auth
import LoginScreen from '../screens/Auth/LoginScreen';
import SignupScreen from '../screens/Auth/SignupScreen';

// Main tabs
import HomeScreen from '../screens/Home/HomeScreen';
import RecordScreen from '../screens/Record/RecordScreen';
import TracksScreen from '../screens/Tracks/TracksScreen';
import TrackDetailScreen from '../screens/Tracks/TrackDetailScreen';
import ChallengesScreen from '../screens/Challenges/ChallengesScreen';
import ChallengeDetailScreen from '../screens/Challenges/ChallengeDetailScreen';
import ProfileScreen from '../screens/Profile/ProfileScreen';
import EditProfileScreen from '../screens/Profile/EditProfileScreen';
import SettingsScreen from '../screens/Profile/SettingsScreen';

const AuthStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const TracksStack = createNativeStackNavigator();
const ChallengesStack = createNativeStackNavigator();
const ProfileStack = createNativeStackNavigator();

const darkTheme = {
  ...DefaultTheme,
  dark: true,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.accent,
    background: colors.background,
    card: colors.background,
    text: colors.text,
    border: colors.border,
    notification: colors.accent,
  },
};

const screenOptions = {
  headerStyle: { backgroundColor: colors.background },
  headerTintColor: colors.text,
  headerTitleStyle: { fontWeight: '700' as const },
};

function TracksNavigator() {
  return (
    <TracksStack.Navigator screenOptions={screenOptions}>
      <TracksStack.Screen name="TracksList" component={TracksScreen} options={{ title: 'Tracks' }} />
      <TracksStack.Screen
        name="TrackDetail"
        component={TrackDetailScreen}
        options={({ route }: any) => ({ title: route.params?.trackName || 'Track' })}
      />
    </TracksStack.Navigator>
  );
}

function ChallengesNavigator() {
  return (
    <ChallengesStack.Navigator screenOptions={screenOptions}>
      <ChallengesStack.Screen name="ChallengesList" component={ChallengesScreen} options={{ title: 'Challenges' }} />
      <ChallengesStack.Screen
        name="ChallengeDetail"
        component={ChallengeDetailScreen}
        options={{ title: 'Challenge' }}
      />
    </ChallengesStack.Navigator>
  );
}

function ProfileNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={screenOptions}>
      <ProfileStack.Screen name="ProfileMain" component={ProfileScreen} options={{ title: 'Profile' }} />
      <ProfileStack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
      <ProfileStack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
    </ProfileStack.Navigator>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 85,
          paddingBottom: 25,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
        headerShown: false,
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'Home',
          headerShown: true,
          headerTitle: 'MX TRACKER',
          ...screenOptions,
          tabBarLabel: 'Home',
        }}
      />
      <Tab.Screen
        name="RecordTab"
        component={RecordScreen}
        options={{
          title: 'Record',
          headerShown: false,
          tabBarLabel: 'Record',
        }}
      />
      <Tab.Screen
        name="TracksTab"
        component={TracksNavigator}
        options={{ title: 'Tracks', tabBarLabel: 'Tracks' }}
      />
      <Tab.Screen
        name="ChallengesTab"
        component={ChallengesNavigator}
        options={{ title: 'Challenges', tabBarLabel: 'Challenges' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileNavigator}
        options={{ title: 'Profile', tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

function AuthNavigator() {
  return (
    <AuthStack.Navigator screenOptions={{ headerShown: false }}>
      <AuthStack.Screen name="Login" component={LoginScreen} />
      <AuthStack.Screen name="Signup" component={SignupScreen} />
    </AuthStack.Navigator>
  );
}

export default function AppNavigator() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={darkTheme}>
      {session ? <MainTabs /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
