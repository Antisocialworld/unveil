import type { ReactNode } from 'react';
import { Circle, Path, Rect, Svg } from 'react-native-svg';
import { iconSize } from '@unveil/shared/design-system';
import { useTheme } from '../theme/ThemeContext';

export type IconName =
  | 'back'
  | 'check'
  | 'mail'
  | 'lock'
  | 'user'
  | 'record-found'
  | 'record-none'
  | 'record-differs'
  | 'record-unchecked';

type Props = {
  name: IconName;
  size?: keyof typeof iconSize;
};

const checkPath = 'm5 12 5 5L19 7';

export const Icon = ({ name, size = 'md' }: Props) => {
  const theme = useTheme();
  const line = theme.semantic.accentOnSurface;
  const onFill = theme.colors.onPrimary;
  const shapes: Record<IconName, ReactNode> = {
    back: <Path d="M15 4 7 12l8 8" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
    check: <Path d={checkPath} fill="none" stroke={onFill} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />,
    mail: (
      <>
        <Rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke={line} strokeWidth="2" />
        <Path d="m4 7 8 6 8-6" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    lock: (
      <>
        <Rect x="5" y="10" width="14" height="10" rx="2" fill="none" stroke={line} strokeWidth="2" />
        <Path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    user: (
      <>
        <Circle cx="12" cy="8" r="4" fill="none" stroke={line} strokeWidth="2" />
        <Path d="M4 21c1-5 4-7 8-7s7 2 8 7" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" />
      </>
    ),
    'record-found': (
      <>
        <Circle cx="12" cy="12" r="8" fill="none" stroke={line} strokeWidth="2" />
        <Path d={checkPath} fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
    'record-none': <Path d="M5 5 19 19M19 5 5 19" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" />,
    'record-differs': <Path d="M12 4v10m0 4v2" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round" />,
    'record-unchecked': <Circle cx="12" cy="12" r="8" fill="none" stroke={line} strokeWidth="2" />,
  };

  return (
    <Svg width={iconSize[size]} height={iconSize[size]} viewBox="0 0 24 24" accessible={false}>
      {shapes[name]}
    </Svg>
  );
};
