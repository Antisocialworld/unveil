import { COPY } from '@unveil/shared';
import { useTheme } from '../theme/ThemeContext';
import { AppText } from './AppText';

export const Wordmark = () => {
  const theme = useTheme();
  return (
    <AppText role="titleLarge" style={{ color: theme.semantic.accentOnSurface }}>
      {COPY.wordmark}
    </AppText>
  );
};
