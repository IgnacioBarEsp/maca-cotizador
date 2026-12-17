import type { ReactElement } from 'react';
import { Circle, Path, Rect, Svg } from 'react-native-svg';
import type { WorkshopTab117 } from './workshopNav117';

type WorkshopGlyph117Props = {
  tab: WorkshopTab117;
  active: boolean;
  color: string;
  metal: string;
};

type WorkshopSprig117Props = {
  width: number;
  height: number;
  color: string;
};

const GOLD = '#f4d089';
const PAPER = '#fff9e9';

export function WorkshopGlyph117({
  tab,
  active,
  color,
  metal,
}: WorkshopGlyph117Props): ReactElement {
  const outerStrokeWidth = active && tab !== 'agenda' ? 2 : 1.65;

  let content: ReactElement | null = null;

  switch (tab) {
    case 'home':
      content = (
        <>
          <Path d="M14.5 24H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h5m5 0h3a2 2 0 0 1 2 2v4M8 10h7M8 14h4M10 2v4m6-4v4" />
          <Path
            d="m14 20.5 8.5-8.5a1.3 1.3 0 0 1 1.9 0l.85.85a1.3 1.3 0 0 1 0 1.9L16.75 23l-4 1.5Z M21 13.5l2.8 2.8"
            fill={active ? GOLD : 'none'}
          />
        </>
      );
      break;
    case 'agenda':
      content = (
        <>
          <Rect
            x={3}
            y={5}
            width={22}
            height={20}
            rx={4}
            fill={active ? color : 'none'}
          />
          <Path
            d="M8.5 2.5v5m11-5v5"
            stroke={active ? metal : color}
            strokeWidth={active ? 2.3 : 1.65}
          />
          <Path
            d="M3.5 11h21"
            stroke={active ? PAPER : color}
            strokeWidth={active ? 1.3 : 1.65}
          />
          <Path
            d="M14 21c-4 .1-6-2-6-5 2.6 0 5 1.5 6 5Zm0 0c4 .1 6-2 6-5-2.6 0-5 1.5-6 5Zm-2.3-4.1A5.9 5.9 0 0 1 14 13a5.9 5.9 0 0 1 2.3 3.9"
            fill={active ? GOLD : 'none'}
            stroke={active ? GOLD : color}
            strokeWidth={active ? 0.8 : 1.45}
          />
        </>
      );
      break;
    case 'clients':
      content = (
        <>
          <Circle
            cx={10.5}
            cy={9}
            r={4.4}
            fill={active ? GOLD : 'none'}
          />
          <Path d="M2.6 23c0-4.6 3.2-7 7.9-7s7.9 2.4 7.9 7M18.8 5.6a4 4 0 0 1 0 7.8m1.8 3.3c3 .7 4.7 2.9 4.7 6.3" />
        </>
      );
      break;
    case 'more':
      content = (
        <>
          <Circle cx={5.5} cy={14} r={2.05} fill={color} stroke="none" />
          <Circle
            cx={14}
            cy={14}
            r={2.05}
            fill={active ? metal : color}
            stroke="none"
          />
          <Circle cx={22.5} cy={14} r={2.05} fill={color} stroke="none" />
        </>
      );
      break;
  }

  return (
    <Svg
      width={25}
      height={25}
      viewBox="0 0 28 28"
      fill="none"
      stroke={color}
      strokeWidth={outerStrokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={true}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {content}
    </Svg>
  );
}

export function WorkshopSprig117({
  width,
  height,
  color,
}: WorkshopSprig117Props): ReactElement {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 96 14"
      fill={color}
      aria-hidden={true}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      <Path
        d="M1 8.5Q17 8 37 8L42 9.5Q17 10 1 8.5M95 8.5Q79 8 59 8L54 9.5Q79 10 95 8.5M48 11Q43 6 48 1Q53 6 48 11M46.4 11.4Q41.4 12.2 38.6 5.8Q44 5.5 46.4 11.4M49.6 11.4Q54.6 12.2 57.4 5.8Q52 5.5 49.6 11.4"
        fill={color}
      />
    </Svg>
  );
}
