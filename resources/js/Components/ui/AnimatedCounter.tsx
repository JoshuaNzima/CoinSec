import React, { useState, useEffect } from 'react';

interface AnimatedCounterProps {
  value: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  formatter?: (value: number) => string;
}

/**
 * Animated counter that counts from 0 to the given value.
 * Single source of truth — use this instead of inline implementations.
 */
export function AnimatedCounter({ value, duration = 1000, prefix = '', suffix = '', formatter }: AnimatedCounterProps) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime: number;
    let animationFrame: number;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);
      setCount(Math.floor(progress * value));

      if (progress < 1) {
        animationFrame = requestAnimationFrame(animate);
      }
    };

    animationFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrame);
  }, [value, duration]);

  const display = formatter ? formatter(count) : count.toLocaleString();
  return (
    <span>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

export default AnimatedCounter;
