import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { getSupabaseClient, isSupabaseConfigured } from "./supabase";

// Show alerts cleanly while app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

/**
 * Requests push notification permission on iOS/Android and returns the Expo push token.
 * On live Supabase mode, stores the token in `public.push_tokens`.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === "web") return null;

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") return null;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Samaj updates",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;

    if (token && isSupabaseConfigured()) {
      const supabase = getSupabaseClient();
      const { data: userRes } = await supabase.auth.getUser();
      if (userRes.user) {
        const { data: member } = await supabase
          .from("members")
          .select("id")
          .eq("auth_user_id", userRes.user.id)
          .maybeSingle();
        if (member?.id) {
          await supabase.from("push_tokens").upsert(
            {
              member_id: member.id,
              expo_push_token: token,
              platform: Platform.OS,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "member_id,expo_push_token" }
          );
        }
      }
    }

    return token ?? null;
  } catch {
    return null;
  }
}
