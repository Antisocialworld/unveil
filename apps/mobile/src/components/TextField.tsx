import { useState } from 'react';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';
import { COPY } from '@unveil/shared';
import { fallbackFontFamily } from '@unveil/shared/design-system';
import { useFontsReady } from '../theme/FontsContext';
import { useTheme } from '../theme/ThemeContext';
import { AppText } from './AppText';

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  secure?: boolean;
  hint?: string;
  error?: string;
  keyboardType?: TextInputProps['keyboardType'];
  autoCapitalize?: TextInputProps['autoCapitalize'];
  textContentType?: TextInputProps['textContentType'];
  maxLength?: number;
};

export const TextField = ({
  label,
  value,
  onChangeText,
  secure = false,
  hint,
  error,
  keyboardType,
  autoCapitalize,
  textContentType,
  maxLength,
}: Props) => {
  const theme = useTheme();
  const fontsReady = useFontsReady();
  const [revealed, setRevealed] = useState(false);

  return (
    <View style={{ gap: theme.spacing.xs }}>
      <AppText role="labelMedium">{label}</AppText>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.spacing.sm,
          minHeight: theme.minTouchTarget,
          borderWidth: theme.borderWidth.hairline,
          borderColor: theme.semantic.inputBorder,
          borderRadius: theme.radius.small,
          paddingHorizontal: theme.spacing.base,
          backgroundColor: theme.colors.surfaceContainerLowest,
        }}
      >
        <TextInput
          accessibilityLabel={label}
          accessibilityHint={hint}
          autoCapitalize={autoCapitalize ?? 'none'}
          autoCorrect={false}
          spellCheck={false}
          keyboardType={keyboardType}
          maxLength={maxLength}
          maxFontSizeMultiplier={theme.typography.bodyLarge.maxFontSizeMultiplier}
          secureTextEntry={secure && !revealed}
          textContentType={textContentType}
          value={value}
          onChangeText={onChangeText}
          style={{
            flex: 1,
            minHeight: theme.minTouchTarget,
            color: theme.colors.onSurface,
            fontFamily: fontsReady ? theme.typography.bodyLarge.fontFamily : fallbackFontFamily,
            fontSize: theme.typography.bodyLarge.fontSize,
          }}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? COPY.hidePassword : COPY.showPassword}
            onPress={() => setRevealed((current) => !current)}
            style={{
              minHeight: theme.minTouchTarget,
              minWidth: theme.minTouchTarget,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <AppText role="labelMedium" style={{ color: theme.semantic.accentOnSurface }}>
              {revealed ? COPY.hidePassword : COPY.showPassword}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText role="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
};
