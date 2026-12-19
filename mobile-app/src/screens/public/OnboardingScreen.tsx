import React, { useCallback, useRef, useState } from 'react';
import {
  FlatList,
  Image,
  ImageSourcePropType,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight } from 'lucide-react-native';
import { RootStackParamList } from '../../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Onboarding'>;

export interface OnboardingSlide {
  key: string;
  image: ImageSourcePropType;
  title: string;
  description: string;
  isLogo?: boolean;
}

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    key: 'job-search',
    image: require('../../assets/onboarding-job-search.png'),
    title: 'Find Your Dream Job',
    description:
      'Explore verified tech, MNC, and remote job openings tailored to your skills and career goals.',
  },
  {
    key: 'top-companies',
    image: require('../../assets/onboarding-top-companies.png'),
    title: 'Top Hiring Companies',
    description:
      'Connect directly with trusted employers, compare open roles, and get noticed by top hiring teams.',
  },
  {
    key: 'about-shivani',
    image: require('../../assets/logo.png'),
    title: 'Shivani Technologies',
    description:
      'Your trusted career partner for verified hiring, timed skill tests, interview coaching, and career growth.',
    isLogo: true,
  },
];

export const OnboardingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const flatListRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLastSlide = activeIndex === ONBOARDING_SLIDES.length - 1;
  const imageSize = Math.min(width * 0.68, height * 0.34, 270);
  const logoSize = Math.min(width * 0.44, height * 0.24, 175);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width <= 0) {
        return;
      }
      const nextIndex = Math.round(event.nativeEvent.contentOffset.x / width);
      if (nextIndex >= 0 && nextIndex < ONBOARDING_SLIDES.length && nextIndex !== activeIndex) {
        setActiveIndex(nextIndex);
      }
    },
    [activeIndex, width]
  );

  const handleSkip = useCallback(() => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'MainTabs' }],
    });
  }, [navigation]);

  const handlePrimaryPress = useCallback(() => {
    if (!isLastSlide) {
      const nextIndex = activeIndex + 1;
      setActiveIndex(nextIndex);
      flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
      return;
    }
    navigation.replace('Register');
  }, [activeIndex, isLastSlide, navigation]);

  const topBarStyle = { paddingTop: Math.max(insets.top, 12) + 6 };
  const footerStyle = { paddingBottom: Math.max(insets.bottom, 20) + 12 };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.topBar, topBarStyle]}>
        <TouchableOpacity
          onPress={handleSkip}
          accessibilityLabel="Skip onboarding"
          style={styles.skipBtn}
        >
          <Text style={styles.skipText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={ONBOARDING_SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, index) => ({
          length: width,
          offset: width * index,
          index,
        })}
        renderItem={({ item }) => {
          const sizeStyle = item.isLogo
            ? { width: logoSize, height: logoSize }
            : { width: imageSize, height: imageSize };
          return (
            <View style={[styles.slide, { width }]}>
              <View style={styles.imageWrap}>
                <Image
                  source={item.image}
                  style={sizeStyle}
                  resizeMode="contain"
                  accessibilityLabel={item.title}
                />
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          );
        }}
      />

      <View style={[styles.bottomControls, footerStyle]}>
        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((slide, idx) => (
            <View
              key={slide.key}
              style={[
                styles.dot,
                idx === activeIndex ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          onPress={handlePrimaryPress}
          accessibilityRole="button"
          accessibilityLabel={isLastSlide ? 'Get Started' : 'Next'}
          style={styles.ctaButton}
        >
          <Text style={styles.ctaText}>{isLastSlide ? 'Get Started' : 'Next'}</Text>
          {isLastSlide ? (
            <ArrowRight size={18} color="#ffffff" style={styles.ctaIcon} />
          ) : null}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 4,
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  imageWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
    marginBottom: 10,
    letterSpacing: -0.3,
  },
  description: {
    fontSize: 14.5,
    lineHeight: 22,
    color: '#64748b',
    textAlign: 'center',
    maxWidth: 310,
  },
  bottomControls: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  dotActive: {
    width: 18,
    backgroundColor: '#0f172a',
  },
  dotInactive: {
    width: 7,
    backgroundColor: '#cbd5e1',
  },
  ctaButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: '#0f172a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  ctaText: {
    color: '#ffffff',
    fontSize: 15.5,
    fontWeight: '700',
  },
  ctaIcon: {
    marginLeft: 8,
  },
});
