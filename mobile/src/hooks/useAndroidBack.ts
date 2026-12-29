import { useEffect } from "react";
import { BackHandler } from "react-native";

/**
 * Intercepts Android hardware back button when a screen has an inner view/step.
 * Return true from `onBack` to consume the event; return false for default pop.
 */
export function useAndroidBack(onBack: () => boolean) {
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", onBack);
    return () => sub.remove();
  }, [onBack]);
}
