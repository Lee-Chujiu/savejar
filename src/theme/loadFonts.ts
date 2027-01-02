import { useEffect, useState } from 'react';
import * as Font from 'expo-font';

export function useAppFonts(): boolean {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    Font.loadAsync({
      LXGWWenKai: require('../../assets/fonts/LXGWWenKaiLite-Regular.ttf'),
      SourceSerif4: require('../../assets/fonts/SourceSerif4-Medium.ttf'),
      PlusJakartaSans: require('../../assets/fonts/PlusJakartaSans-Regular.ttf'),
      Caveat: require('../../assets/fonts/Caveat-Medium.ttf'),
    })
      .catch(() => {
        // Fallback gracefully to system fonts if loading fails
      })
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return loaded;
}
