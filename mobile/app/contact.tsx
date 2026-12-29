import React, { useState } from "react";
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Eyebrow, Input } from "@/components";
import { SITE_META } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";

export default function ContactScreen() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>Services</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Eyebrow>We&apos;re here to help</Eyebrow>
          <Text style={styles.title}>Contact us</Text>
          <Text style={styles.meta}>Speak with the Samaj office or send an enquiry.</Text>
        </View>

        <Card style={{ gap: 10 }}>
          <Text style={styles.sectionTitle}>Samaj office</Text>
          <Pressable
            onPress={() =>
              Linking.openURL(`tel:${SITE_META.officePhone.replace(/\s+/g, "")}`)
            }
          >
            <Text style={styles.call}>{SITE_META.officePhone}</Text>
          </Pressable>
          <Text style={styles.meta}>{SITE_META.officeEmail}</Text>
          <Text style={styles.meta}>{SITE_META.address}</Text>
        </Card>

        {sent ? (
          <Card style={{ alignItems: "center", padding: 24, gap: 8 }}>
            <Ionicons name="checkmark-circle" size={36} color={colors.success} />
            <Text style={styles.sectionTitle}>Enquiry sent</Text>
            <Text style={styles.meta}>The Samaj office will get back to you soon.</Text>
          </Card>
        ) : (
          <Card style={{ gap: 12 }}>
            <Text style={styles.sectionTitle}>Send an enquiry</Text>
            <Input label="Name" value={name} onChangeText={setName} placeholder="Your full name" />
            <Input label="Email or mobile" value={contact} onChangeText={setContact} placeholder="How should we reach you?" />
            <Input
              label="Message"
              value={message}
              onChangeText={setMessage}
              placeholder="How can we help?"
              multiline
              style={{ height: 96, paddingTop: 12, textAlignVertical: "top" }}
            />
            <Button
              label="Send enquiry"
              onPress={() => {
                if (name.trim() && contact.trim() && message.trim()) setSent(true);
              }}
              fullWidth
            />
          </Card>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  topBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.ink },
  content: { backgroundColor: colors.canvas, padding: 16, gap: 14, flexGrow: 1 },
  title: { fontFamily: fonts.bold, fontSize: 28, color: colors.ink },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 14, color: colors.muted },
  call: { fontFamily: fonts.semibold, fontSize: 15, color: colors.primary },
});
