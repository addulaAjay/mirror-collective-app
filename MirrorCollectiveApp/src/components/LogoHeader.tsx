// @visual-qa reflection-room-quiz

import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Alert,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import HomeIcon from '@assets/header/home.svg';
import { useSession } from '@context/SessionContext';
import { useUser } from '@context/UserContext';
import { palette, spacing, scale, verticalScale } from '@theme';

import MirrorSideMenu from '../screens/NavigationMenuScreen';

import CircularLogoMark from './CircularLogoMark';
import HeaderTextSvg from './HeaderTextSvg';

const HOME_ICON_SIZE = scale(24); // Figma "home" 24×24

type LogoHeaderProps = {
  containerStyle?: StyleProp<ViewStyle>;
  /**
   * Style applied to the outer header wrapper. Screens whose content sits
   * inside a horizontally-padded container pass a negative horizontal margin
   * here so the header stays full-bleed and its menu button lines up with the
   * rest of the app.
   */
  wrapperStyle?: StyleProp<ViewStyle>;
  navigation?: any;
  onMenuPress?: () => void;
  /**
   * Show the gold home icon on the right (Dev-Master header "Frame 382",
   * node 7128:1707). Opt-in while screens are migrated to that header; when
   * off, the right side stays an empty spacer that keeps the logo centered.
   */
  showHomeButton?: boolean;
};

const LogoHeader = ({
  containerStyle,
  wrapperStyle,
  navigation: propNavigation,
  onMenuPress,
  showHomeButton = false,
}: LogoHeaderProps) => {
  const internalNavigation = useNavigation();
  const navigation = propNavigation || internalNavigation;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { user } = useUser();
  const { state, signOut } = useSession();
  const { isAuthenticated } = state;
  const displayName = user?.fullName || 'Guest';

  // Confirm before logging out so an accidental tap doesn't drop the session.
  const handleLogout = () => {
    Alert.alert('Log out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: async () => {
          setDrawerOpen(false);
          await signOut();
        },
      },
    ]);
  };

  // If onMenuPress is provided, use it. Otherwise, use internal drawer state.
  const handleMenuPress = () => {
    if (onMenuPress) {
      onMenuPress();
    } else {
      setDrawerOpen(true);
    }
  };

  const handleHomePress = () => {
    if (!isAuthenticated) return;
    navigation?.navigate('TalkToMirror' as never);
  };

  return (
    <>
      {isAuthenticated && (
        <MirrorSideMenu
          isOpen={drawerOpen}
          userName={displayName}
          onClose={() => setDrawerOpen(false)}
          onNavigate={route => {
            setDrawerOpen(false);
            if (navigation) {
              navigation.navigate(route as never);
            }
          }}
          onLogout={handleLogout}
        />
      )}
      <View style={[styles.wrapper, wrapperStyle]}>
        <View style={styles.leftContainer}>
          {isAuthenticated && (
            <Pressable
              onPress={handleMenuPress}
              hitSlop={spacing.s}
              style={styles.hamburgerButton}
            >
              <View style={styles.hamburger}>
                <View style={styles.hamLine} />
                <View style={styles.hamLine} />
                <View style={styles.hamLine} />
              </View>
            </Pressable>
          )}
        </View>

        {/* Centered Logo + Text — doubles as the Home button */}
        <Pressable
          onPress={handleHomePress}
          disabled={!isAuthenticated}
          hitSlop={spacing.s}
          accessibilityRole={isAuthenticated ? 'button' : undefined}
          accessibilityLabel={isAuthenticated ? 'Go to home' : undefined}
          style={({ pressed }) => [
            styles.container,
            containerStyle,
            pressed && isAuthenticated && styles.containerPressed,
          ]}
        >
          <CircularLogoMark size={scale(52)} />
          <HeaderTextSvg width={scale(93)} color={palette.neutral.white} />
        </Pressable>

        {/* Right side: optional home icon; otherwise a spacer that keeps the logo centered */}
        <View style={styles.rightContainer}>
          {showHomeButton && isAuthenticated && (
            <Pressable
              onPress={handleHomePress}
              hitSlop={spacing.s}
              accessibilityRole="button"
              accessibilityLabel="Go to home"
              style={({ pressed }) => pressed && styles.containerPressed}
            >
              <HomeIcon width={HOME_ICON_SIZE} height={HOME_ICON_SIZE} />
            </Pressable>
          )}
        </View>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: 'stretch',
    width: '100%',
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(20),
    minHeight: verticalScale(60),
  },
  leftContainer: {
    width: scale(30),
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  rightContainer: {
    width: scale(30),
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  hamburgerButton: {
    zIndex: 11,
  },
  hamburger: {
    width: scale(26),
    height: verticalScale(18),
    justifyContent: 'space-between',
  },
  hamLine: {
    height: verticalScale(2),
    borderRadius: 2,
    backgroundColor: palette.gold.warm,
    opacity: 0.9,
  },
  container: {
    flexDirection: 'row',
    gap: scale(spacing.s),
    alignItems: 'center',
  },
  containerPressed: {
    opacity: 0.7,
  },
});

export default LogoHeader;
