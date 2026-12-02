import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  AccessibilityInfo,
  Animated,
  findNodeHandle,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  View,
  type ViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useReduceMotion } from '../theme/useReduceMotion';
import { AppText } from './AppText';

type Props = {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  scrollRef?: RefObject<ScrollViewInstance | null>;
};

export const Panel = ({ title, children, footer, scrollRef }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const heading = useRef<ViewInstance>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const duration = reduceMotion ? theme.motion.reduceMotion.duration : theme.motion.duration.short;
    Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: true }).start();
  }, [opacity, reduceMotion, theme.motion.duration.short, theme.motion.reduceMotion.duration]);

  useEffect(() => {
    const node = findNodeHandle(heading.current);
    if (node !== null && node !== undefined) AccessibilityInfo.setAccessibilityFocus?.(node);
  }, [title]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, (event) => setKeyboardHeight(event.endCoordinates.height));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return (
    <Animated.View style={{ flex: 1, backgroundColor: theme.colors.surface, opacity }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            flexGrow: 1,
            gap: theme.spacing.lg,
            paddingTop: insets.top + theme.spacing.base,
            paddingBottom: insets.bottom + theme.spacing.xl + keyboardHeight,
            paddingHorizontal: theme.screenMargin.default,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View accessible={false} ref={heading}>
            <AppText role="headlineLarge" accessibilityRole="header">
              {title}
            </AppText>
          </View>
          <Pressable accessible={false} onPress={Keyboard.dismiss} style={{ gap: theme.spacing.base }}>
            {children}
          </Pressable>
          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};
