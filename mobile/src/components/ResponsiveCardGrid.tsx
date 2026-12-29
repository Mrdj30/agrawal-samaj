import React from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button } from "./Button";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

interface ResponsiveCardGridProps<T> {
  items: T[];
  keyExtractor: (item: T) => string;
  renderItem: (item: T) => React.ReactNode;
  showAll: boolean;
  onToggleShowAll: (next: boolean) => void;
  hasActiveFilter: boolean;
  page: number;
  onPageChange: (next: number) => void;
  pageSize?: number;
  previewCount?: number;
  entityLabel?: string;
}

export function ResponsiveCardGrid<T>({
  items,
  keyExtractor,
  renderItem,
  showAll,
  onToggleShowAll,
  hasActiveFilter,
  page,
  onPageChange,
  pageSize = 20,
  previewCount = 6,
  entityLabel = "records",
}: ResponsiveCardGridProps<T>) {
  const { width } = useWindowDimensions();
  const cols = width >= 1024 ? 3 : width >= 640 ? 2 : 1;
  const isExpanded = showAll || hasActiveFilter;
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const visible = isExpanded
    ? items.slice((safePage - 1) * pageSize, safePage * pageSize)
    : items.slice(0, previewCount);

  const itemWidth = cols === 3 ? "31.8%" : cols === 2 ? "48.2%" : "100%";

  return (
    <View style={styles.wrap}>
      <View style={styles.metaRow}>
        <Text style={styles.metaText}>
          Showing {visible.length} of {items.length} {entityLabel}
        </Text>
        {showAll && !hasActiveFilter ? (
          <Pressable
            onPress={() => {
              onToggleShowAll(false);
              onPageChange(1);
            }}
            hitSlop={8}
          >
            <Text style={styles.linkText}>Show {previewCount} only</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={[styles.grid, cols > 1 && styles.gridMulti]}>
        {visible.map((item) => (
          <View
            key={keyExtractor(item)}
            style={
              cols === 1
                ? styles.cellSingle
                : { width: itemWidth as `${number}%`, flexGrow: 0 }
            }
          >
            {renderItem(item)}
          </View>
        ))}
      </View>

      {!isExpanded && items.length > previewCount ? (
        <Button
          variant="outline"
          label={`View all (${items.length})`}
          onPress={() => {
            onToggleShowAll(true);
            onPageChange(1);
          }}
          fullWidth
        />
      ) : isExpanded && totalPages > 1 ? (
        <View style={styles.pagination}>
          <Pressable
            disabled={safePage <= 1}
            onPress={() => onPageChange(safePage - 1)}
            style={[
              styles.pageBtn,
              safePage <= 1 && styles.pageBtnDisabled,
            ]}
          >
            <Text
              style={[
                styles.pageBtnText,
                safePage <= 1 && styles.pageBtnTextDisabled,
              ]}
            >
              Prev
            </Text>
          </Pressable>
          <Text style={styles.metaText}>
            Page {safePage} of {totalPages}
          </Text>
          <Pressable
            disabled={safePage >= totalPages}
            onPress={() => onPageChange(safePage + 1)}
            style={[
              styles.pageBtn,
              safePage >= totalPages && styles.pageBtnDisabled,
            ]}
          >
            <Text
              style={[
                styles.pageBtnText,
                safePage >= totalPages && styles.pageBtnTextDisabled,
              ]}
            >
              Next
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  metaText: { fontFamily: fonts.medium, fontSize: 13, color: colors.muted },
  linkText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
  grid: { gap: spacing.s12 },
  gridMulti: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    gap: 12,
  },
  cellSingle: { width: "100%" },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 4,
  },
  pageBtn: {
    minHeight: 44,
    paddingHorizontal: 18,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  pageBtnDisabled: { opacity: 0.45 },
  pageBtnText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.primary },
  pageBtnTextDisabled: { color: colors.muted },
});
