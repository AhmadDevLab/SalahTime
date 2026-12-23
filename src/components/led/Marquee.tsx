import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { LED } from './SegmentDisplay';

interface Props {
  text: string;
  color?: string;
  /** Pixels per second. */
  speed?: number;
  fontSize?: number;
}

/**
 * LED-board style scrolling line. Urdu reads right-to-left, so the text
 * enters from the left edge and travels right: the start of the sentence
 * appears first.
 */
export function Marquee({ text, color = LED.green, speed = 60, fontSize = 20 }: Props) {
  const [boxWidth, setBoxWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!boxWidth || !textWidth) {
      return;
    }
    x.setValue(-textWidth);
    const anim = Animated.loop(
      Animated.timing(x, {
        toValue: boxWidth,
        duration: ((boxWidth + textWidth) / speed) * 1000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    anim.start();
    return () => anim.stop();
  }, [boxWidth, textWidth, speed, text, x]);

  return (
    <View
      style={[styles.box, { height: fontSize * 2 }]}
      onLayout={e => setBoxWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[styles.track, { transform: [{ translateX: x }] }]}>
        <Text
          onLayout={e => setTextWidth(e.nativeEvent.layout.width)}
          style={[
            styles.text,
            { color, fontSize, textShadowColor: color },
          ]}>
          {text}
        </Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    justifyContent: 'center',
    backgroundColor: '#050805',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#1A1F1A',
  },
  // Very wide so the Text is measured at its natural single-line width.
  track: { position: 'absolute', left: 0, width: 10000, flexDirection: 'row' },
  text: {
    alignSelf: 'flex-start',
    fontWeight: '800',
    writingDirection: 'rtl',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 0 },
  },
});
