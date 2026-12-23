import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

/** Which segments (a–g) are lit for each character. */
const MAP: Record<string, string> = {
  '0': 'abcdef',
  '1': 'bc',
  '2': 'abged',
  '3': 'abgcd',
  '4': 'fgbc',
  '5': 'afgcd',
  '6': 'afgedc',
  '7': 'abc',
  '8': 'abcdefg',
  '9': 'abcdfg',
  '-': 'g',
  ' ': '',
};

export const LED = {
  red: '#FF2D1F',
  redGhost: 'rgba(255,60,30,0.10)',
  green: '#3BFF4A',
  greenGhost: 'rgba(150,90,40,0.18)',
  amber: '#FFC62E',
  amberGhost: 'rgba(255,180,40,0.10)',
};

interface DigitProps {
  char: string;
  height: number;
  color: string;
  ghost: string;
}

function Digit({ char, height, color, ghost }: DigitProps) {
  const lit = MAP[char] ?? '';
  const w = height * 0.52;
  const t = Math.max(2, height * 0.11);
  const vLen = height / 2 - t * 0.9;
  const hLen = w - t * 1.3;

  const seg = (id: string, style: ViewStyle) => {
    const on = lit.includes(id);
    return (
      <View
        key={id}
        style={[
          styles.seg,
          { borderRadius: t / 2, backgroundColor: on ? color : ghost },
          on && { shadowColor: color },
          on && styles.glow,
          style,
        ]}
      />
    );
  };

  return (
    <View style={{ width: w, height, marginHorizontal: height * 0.06 }}>
      {seg('a', { top: 0, left: t * 0.65, width: hLen, height: t })}
      {seg('g', { top: height / 2 - t / 2, left: t * 0.65, width: hLen, height: t })}
      {seg('d', { bottom: 0, left: t * 0.65, width: hLen, height: t })}
      {seg('f', { top: t * 0.6, left: 0, width: t, height: vLen })}
      {seg('b', { top: t * 0.6, right: 0, width: t, height: vLen })}
      {seg('e', { bottom: t * 0.6, left: 0, width: t, height: vLen })}
      {seg('c', { bottom: t * 0.6, right: 0, width: t, height: vLen })}
    </View>
  );
}

function Colon({ height, color, ghost, on }: { height: number; color: string; ghost: string; on: boolean }) {
  const d = Math.max(3, height * 0.12);
  const dot = {
    width: d,
    height: d,
    borderRadius: d / 2,
    backgroundColor: on ? color : ghost,
  };
  return (
    <View style={[styles.colon, { height, marginHorizontal: height * 0.08 }]}>
      <View style={[dot, { marginBottom: height * 0.22 }]} />
      <View style={dot} />
    </View>
  );
}

interface Props {
  /** Digits, spaces, '-' and ':' (e.g. " 6:15"). */
  text: string;
  height: number;
  color?: string;
  ghost?: string;
  /** Hide the colon (for blinking). */
  colonOn?: boolean;
  style?: ViewStyle;
}

export function SegmentDisplay({
  text,
  height,
  color = LED.green,
  ghost = LED.greenGhost,
  colonOn = true,
  style,
}: Props) {
  return (
    <View style={[styles.row, style]}>
      {text.split('').map((ch, i) =>
        ch === ':' ? (
          <Colon key={i} height={height} color={color} ghost={ghost} on={colonOn} />
        ) : (
          <Digit key={i} char={ch} height={height} color={color} ghost={ghost} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    transform: [{ skewX: '-6deg' }],
  },
  seg: { position: 'absolute' },
  glow: {
    shadowOpacity: 0.9,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
  colon: { justifyContent: 'center', alignItems: 'center' },
});
