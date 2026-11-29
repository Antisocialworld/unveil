import { useFonts } from 'expo-font';
import interMedium from '../../../../packages/shared/design-system/fonts/Inter-Medium.otf';
import redHatMedium from '../../../../packages/shared/design-system/fonts/RedHatDisplay-Medium.ttf';
import redHatSemiBold from '../../../../packages/shared/design-system/fonts/RedHatDisplay-SemiBold.ttf';

export const useAppFonts = (): boolean => {
  const [loaded] = useFonts({
    'RedHatDisplay-Medium': redHatMedium,
    'RedHatDisplay-SemiBold': redHatSemiBold,
    'Inter-Medium': interMedium,
  });
  return loaded;
};
