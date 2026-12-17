import React, { memo, useId } from "react";
import Svg, { Circle, Defs, G, LinearGradient, Mask, Path, Rect, Stop } from "react-native-svg";

type Props = {
  second: boolean;
  color: string;
  width: number;
  height: number;
  fade: boolean;
};

const LEAVES = [
  [91, 116, -35, 1],
  [111, 106, 25, 0.88],
  [113, 102, -4, 0.75],
  [100, 130, -70, 1.1],
  [80, 118, -105, 0.82],
  [66, 82, -57, 0.82],
  [49, 75, -36, 0.55],
  [126, 88, 62, 0.58],
] as const;

const FLOWERS = [
  [78, 49, 1],
  [33, 107, 0.51],
  [132, 68, 0.48],
] as const;

const STEM = "M135 163Q74 118 76 59M99 131Q105 95 138 76M103 133Q77 110 44 112M83 100Q72 76 30 73";
const LEAF = "M0 0Q-17-18 0-38Q15-17 0 0Q-4-20 0-38M0 0Q4-21 0-38M-2-11l-5-9m9 4 3-7";
const PETAL = "M-3-7C-11-19-24-29-12-34Q-8-41 0-37Q8-43 14-32Q20-24 3-7M-3-9Q-12-25-8-29M-1-11L0-26M3-10Q11-23 10-30";
const PETAL_SECOND = "M-2-6Q-12-42 0-39Q12-41 2-6M0-9V-31";

const QuoteHomeArt117Base = ({ second, color, width, height, fade }: Props) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "") || "art117";
  const maskId = `qha117-mask-${uid}`;
  const gradId = `qha117-fade-${uid}`;
  const petals = second ? 12 : 7;
  const petalStep = second ? 30 : 51.43;
  const petalPath = second ? PETAL_SECOND : PETAL;

  const art = (
    <>
      <Path d={STEM} />
      {LEAVES.map(([x, y, a, s], index) => (
        <Path
          key={`leaf-${index}`}
          d={LEAF}
          transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}
        />
      ))}
      {FLOWERS.map(([x, y, s], flowerIndex) => (
        <G key={`flower-${flowerIndex}`} transform={`translate(${x} ${y}) scale(${s}) rotate(-16)`}>
          {[0, 1].map((ring) =>
            Array.from({ length: petals }, (_, i) => (
              <Path
                key={`petal-${ring}-${i}`}
                d={petalPath}
                transform={`rotate(${i * petalStep + ring * 24}) scale(${ring === 1 ? 0.65 : 1})`}
              />
            )),
          )}
          <Circle r={7} />
          <Circle r={4} />
        </G>
      ))}
    </>
  );

  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 150 150"
      preserveAspectRatio="xMidYMid meet"
      accessible={false}
    >
      {fade ? (
        <Defs>
          <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#ffffff" stopOpacity={1} />
            <Stop offset="63%" stopColor="#ffffff" stopOpacity={1} />
            <Stop offset="94%" stopColor="#ffffff" stopOpacity={0} />
          </LinearGradient>
          <Mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={150} height={150}>
            <Rect x={0} y={0} width={150} height={150} fill={`url(#${gradId})`} />
          </Mask>
        </Defs>
      ) : null}
      <G
        stroke={color}
        fill="none"
        strokeWidth={0.83}
        strokeLinejoin="round"
        mask={fade ? `url(#${maskId})` : undefined}
      >
        {art}
      </G>
    </Svg>
  );
};

export const QuoteHomeArt117 = memo(QuoteHomeArt117Base);
