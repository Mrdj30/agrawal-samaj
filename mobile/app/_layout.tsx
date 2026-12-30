import React, { useEffect, useRef } from "react";
import { AppState, View, type AppStateStatus } from "react-native";
import { Stack, usePathname, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as SplashScreen from "expo-splash-screen";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { AuthProvider, useAuth } from "@/auth/AuthContext";
import {
  APP_INACTIVITY_LOCK_MS,
  loadLastActivity,
  saveLastActivity,
} from "@/auth/secureAuth";
import { colors } from "@/theme/tokens";

SplashScreen.preventAutoHideAsync().catch(() => {});

function AuthGateNavigator() {
  const {
    ready,
    isUnlocked,
    trustedAccount,
    lockSession,
    recordActivity,
    consumeReturnTo,
  } = useAuth();
  const segments = useSegments();
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  useEffect(() => {
    if (!ready) return;
    const inAuthGroup = segments[0] === "(auth)";
    const inAdminGroup = segments[0] === "admin";
    const isAdmin = trustedAccount?.role === "admin";

    if (!isUnlocked && !inAuthGroup) {
      lockSession(pathnameRef.current);
      router.replace(trustedAccount ? "/(auth)/login" : "/(auth)/home");
      return;
    }

    if (isUnlocked) {
      if (inAuthGroup) {
        if (isAdmin) {
          consumeReturnTo();
          router.replace("/admin");
        } else {
          const target = consumeReturnTo();
          router.replace(
            (target.startsWith("/admin") ? "/(tabs)" : target) as Parameters<
              typeof router.replace
            >[0]
          );
        }
        return;
      }

      // Strictly separate Admin Portal from Member App
      if (isAdmin && !inAdminGroup && segments[0] !== "notifications") {
        router.replace("/admin");
        return;
      }
      if (!isAdmin && inAdminGroup) {
        router.replace("/(tabs)");
      }
    }
  }, [
    ready,
    isUnlocked,
    trustedAccount?.role,
    segments,
    router,
    lockSession,
    consumeReturnTo,
  ]);

  // 2-minute inactivity & background/closed lock (persisted in SecureStore)
  useEffect(() => {
    if (!ready) return;

    const checkInactivityLock = async () => {
      if (!isUnlocked) return;
      const last = await loadLastActivity();
      if (last !== null && Date.now() - last > APP_INACTIVITY_LOCK_MS) {
        lockSession(pathnameRef.current);
        router.replace("/(auth)/login");
      }
    };

    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === "background" || nextState === "inactive") {
        void saveLastActivity(Date.now());
      } else if (nextState === "active") {
        void checkInactivityLock();
      }
    };

    const sub = AppState.addEventListener("change", handleAppState);
    const interval = setInterval(() => {
      void checkInactivityLock();
    }, 5000);

    return () => {
      sub.remove();
      clearInterval(interval);
    };
  }, [ready, isUnlocked, lockSession, router]);

  return (
    <View style={{ flex: 1 }} onTouchStart={recordActivity}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="admin" />
        <Stack.Screen name="family/[id]" />
        <Stack.Screen name="my-family" />
        <Stack.Screen name="edit-profile" />
        <Stack.Screen name="business" />
        <Stack.Screen name="matrimonial" />
        <Stack.Screen name="gallery" />
        <Stack.Screen name="contact" />
        <Stack.Screen name="notifications" />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <AuthGateNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
