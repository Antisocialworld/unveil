import type { AccessibilityRole } from 'react-native';
import type { TypographyRole } from '@unveil/shared/design-system';
import roleData from '../../../../packages/shared/design-system/typography/typography-semantic-roles.mobile.json';

const roles = roleData.roles as Record<TypographyRole, { accessibilityRole: string }>;

export const accessibilityRoleFor = (role: TypographyRole): AccessibilityRole | undefined => {
  const value = roles[role]?.accessibilityRole;
  return value === 'header' || value === 'text' ? value : undefined;
};
