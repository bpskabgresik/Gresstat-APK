import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

export default function useReducedMotion() {
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    let mounted = true;
    let receivedChange = false;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (value) => {
      receivedChange = true;
      if (mounted) setReduceMotion(value);
    });

    AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (mounted && !receivedChange) setReduceMotion(value);
      })
      .catch(() => {});

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return reduceMotion;
}
