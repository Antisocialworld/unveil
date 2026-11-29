import { useEffect, useRef, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  findNodeHandle,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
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
};

export const Panel = ({ title, children, footer }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const heading = useRef<ViewInstance>(null);
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const duration = reduceMotion ? theme.motion.reduceMotion.duration : theme.motion.duration.short;
    Animated.timing(opacity, { toValue: 1, duration, useNativeDriver: true }).start();
  }, [opacity, reduceMotion, theme.motion.duration.short, theme.motion.reduceMotion.duration]);

  useEffect(() => {
    const node = findNodeHandle(heading.current);
    if (node !== null && node !== undefined) AccessibilityInfo.setAccessibilityFocus?.(node);
  }, [title]);

  return (
    <Animated.View style={{ flex: 1, backgroundColor: theme.colors.surface, opacity }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            gap: theme.spacing.lg,
            paddingTop: insets.top + theme.spacing.base,
            paddingBottom: insets.bottom + theme.spacing.base,
            paddingHorizontal: theme.screenMargin.default,
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View accessible={false} ref={heading}>
            <AppText role="headlineLarge" accessibilityRole="header">
              {title}
            </AppText>
          </View>
          <View style={{ flex: 1, gap: theme.spacing.base }}>{children}</View>
          {footer}
        </ScrollView>
      </KeyboardAvoidingView>
    </Animated.View>
  );
};
