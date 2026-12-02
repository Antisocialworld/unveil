import type { ReactNode } from 'react';
import { Circle, Path, Svg } from 'react-native-svg';
import { AVATAR_IDS, type AvatarId } from '@unveil/shared';
import { iconSize, palettes } from '@unveil/shared/design-system';

const backgrounds = ['10', '20', '30', '40', '60', '80'] as const;
const foregrounds = ['90', '90', '10', '10', '10', '10'] as const;

const stroke = {
  fill: 'none',
  strokeWidth: 3,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

type Glyph = (foreground: string, background: string) => ReactNode;
type GlyphList = readonly Glyph[] & { length: (typeof AVATAR_IDS)['length'] };

const glyphs = [
  (foreground) => (
    <>
      <Path d="M14 34C14 20 24 12 36 12C36 24 28 34 14 34Z" fill={foreground} />
      <Path d="M14 34C20 28 26 22 34 16" {...stroke} stroke={foreground} />
    </>
  ),
  (foreground) => (
    <>
      <Circle cx={24} cy={24} r={7} fill={foreground} />
      <Path
        d="M24 8V14M24 34V40M8 24H14M34 24H40M13 13L17 17M31 31L35 35M35 13L31 17M17 31L13 35"
        {...stroke}
        stroke={foreground}
      />
    </>
  ),
  (foreground) => <Path d="M24 10C19 18 14 23 14 29A10 10 0 0 0 34 29C34 23 29 18 24 10Z" fill={foreground} />,
  (foreground) => <Path d="M24 10L28 19L38 20L31 27L33 36L24 31L15 36L17 27L10 20L20 19Z" fill={foreground} />,
  (foreground) => <Path d="M27 8L15 27H22L19 40L33 20H26Z" fill={foreground} />,
  (foreground) => (
    <Path
      d="M24 38C12 30 10 22 15 17C19 13 24 15 24 19C24 15 29 13 33 17C38 22 36 30 24 38Z"
      fill={foreground}
    />
  ),
  (foreground) => <Path d="M31 9A15 15 0 1 0 39 34A12 12 0 1 1 31 9Z" fill={foreground} />,
  (foreground) => <Path d="M9 36L20 18L27 28L31 22L39 36Z" fill={foreground} />,
  (foreground, background) => (
    <>
      <Circle cx={24} cy={13} r={6} fill={foreground} />
      <Circle cx={34} cy={21} r={6} fill={foreground} />
      <Circle cx={30} cy={33} r={6} fill={foreground} />
      <Circle cx={18} cy={33} r={6} fill={foreground} />
      <Circle cx={14} cy={21} r={6} fill={foreground} />
      <Circle cx={24} cy={24} r={5} fill={background} />
    </>
  ),
  (foreground) => (
    <Path d="M8 20C14 14 20 26 26 20S38 14 42 20M8 28C14 22 20 34 26 28S38 22 42 28" {...stroke} stroke={foreground} />
  ),
  (foreground) => <Path d="M14 34A8 8 0 0 1 14 18A10 10 0 0 1 33 18A8 8 0 0 1 34 34Z" fill={foreground} />,
  (foreground) => <Path d="M10 16L16 24L24 12L32 24L38 16L35 36H13Z" fill={foreground} />,
] as const satisfies GlyphList;

type Props = {
  id: AvatarId;
  size?: keyof typeof iconSize;
};

export const AvatarIcon = ({ id, size = 'xl' }: Props) => {
  const position = Math.max(0, AVATAR_IDS.indexOf(id));
  const index = position % backgrounds.length;
  const background = palettes.primary[backgrounds[index]];
  const foreground = palettes.primary[foregrounds[index]];
  const extent = 48;
  const center = extent / 2;

  return (
    <Svg width={iconSize[size]} height={iconSize[size]} viewBox={`0 0 ${extent} ${extent}`} accessible={false}>
      <Circle cx={center} cy={center} r={center} fill={background} />
      {glyphs[position](foreground, background)}
    </Svg>
  );
};
