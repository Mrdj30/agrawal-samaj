import React, { useCallback, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Eyebrow } from "@/components";
import { useAndroidBack } from "@/hooks/useAndroidBack";
import { GALLERY_ALBUMS } from "@/data/dummy";
import { colors, fonts } from "@/theme/tokens";
import type { GalleryAlbum } from "@/types/community";

export default function GalleryScreen() {
  const router = useRouter();
  const [selected, setSelected] = useState<GalleryAlbum | null>(null);
  const [photoIdx, setPhotoIdx] = useState(0);

  useAndroidBack(
    useCallback(() => {
      if (selected) {
        setSelected(null);
        return true;
      }
      return false;
    }, [selected])
  );

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => (selected ? setSelected(null) : router.back())}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={20} color={colors.ink} />
          <Text style={styles.backText}>
            {selected ? "Gallery" : "Services"}
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {selected ? (
          <>
            <View style={{ gap: 4 }}>
              <Eyebrow>Member album</Eyebrow>
              <Text style={styles.title}>{selected.title}</Text>
              <Text style={styles.meta}>
                {selected.date} · {selected.venue}
              </Text>
            </View>
            <Card style={{ gap: 14 }}>
              <View
                style={[
                  styles.viewerBox,
                  { backgroundColor: selected.accentFrom },
                ]}
              >
                <Ionicons name="images-outline" size={44} color={colors.white} />
                <Text style={styles.viewerLabel}>
                  Photo {photoIdx + 1} of {selected.photoCount}
                </Text>
              </View>
              <View style={styles.viewerControls}>
                <Button
                  label="Previous"
                  variant="outline"
                  onPress={() =>
                    setPhotoIdx((i) => (i > 0 ? i - 1 : selected.photoCount - 1))
                  }
                />
                <Button
                  label="Next photo"
                  onPress={() =>
                    setPhotoIdx((i) => (i + 1) % selected.photoCount)
                  }
                />
              </View>
            </Card>
          </>
        ) : (
          <>
            <View style={{ gap: 4 }}>
              <Eyebrow>Community life</Eyebrow>
              <Text style={styles.title}>Event gallery</Text>
              <Text style={styles.meta}>
                Member-only albums from recent Samaj gatherings.
              </Text>
            </View>
            <View style={{ gap: 12 }}>
              {GALLERY_ALBUMS.map((album) => (
                <Pressable
                  key={album.id}
                  onPress={() => {
                    setSelected(album);
                    setPhotoIdx(0);
                  }}
                >
                  <Card style={{ padding: 0, overflow: "hidden" }}>
                    <View
                      style={[
                        styles.cover,
                        { backgroundColor: album.accentFrom },
                      ]}
                    >
                      <Text style={styles.coverPill}>
                        {album.photoCount} photos
                      </Text>
                    </View>
                    <View style={{ padding: 16, gap: 4 }}>
                      <Text style={styles.name}>{album.title}</Text>
                      <Text style={styles.meta}>
                        {album.date} · {album.venue}
                      </Text>
                      <Text style={styles.link}>View album →</Text>
                    </View>
                  </Card>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </ScrollView>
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
  name: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.muted },
  link: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary, marginTop: 4 },
  cover: { height: 140, justifyContent: "flex-end", padding: 14 },
  coverPill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.35)",
    color: colors.white,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
  viewerBox: {
    height: 220,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  viewerLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.white },
  viewerControls: { flexDirection: "row", justifyContent: "space-between", gap: 10 },
});
