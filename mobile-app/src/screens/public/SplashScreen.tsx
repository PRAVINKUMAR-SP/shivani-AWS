import React, { useEffect, useRef, useState } from 'react';
import { Animated, Image, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

export const SPLASH_DURATION_MS = 1000;

export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const { user, loading } = useAuth();
  const insets = useSafeAreaInsets();

  const [delayElapsed, setDelayElapsed] = useState(false);
  const navigatedRef = useRef(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();

    const timer = setTimeout(() => {
      setDelayElapsed(true);
    }, SPLASH_DURATION_MS);

    return () => clearTimeout(timer);
  }, [fadeAnim]);

  useEffect(() => {
    if (delayElapsed && !loading && !navigatedRef.current) {
      navigatedRef.current = true;
      navigation.replace(user ? 'MainTabs' : 'Onboarding');
    }
  }, [delayElapsed, loading, navigation, user]);

  const safePaddingStyle = {
    paddingTop: insets.top,
    paddingBottom: insets.bottom,
  };

  return (
    <View style={[styles.container, safePaddingStyle]}>
      <StatusBar barStyle="dark-content" />
      <Animated.View style={[styles.brandBlock, { opacity: fadeAnim }]}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="Shivani Technologies logo"
        />
        <Text style={styles.companyName}>Shivani Technologies</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  brandBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 140,
    height: 140,
  },
  companyName: {
    marginTop: 14,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 0.4,
    color: '#1e3a8a',
    textAlign: 'center',
  },
});
