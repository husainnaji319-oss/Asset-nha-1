import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  FlatList,
  Alert,
  Platform,
  RefreshControl,
  Linking,
} from "react-native";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { getSales, deleteSale } from "@/lib/storage";
import type { Sale } from "@/lib/storage";
import {
  generateInvoiceMessage,
  generateReviewMessage,
  generateWarrantyMessage,
  getWhatsAppLink,
} from "@/lib/whatsapp";

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = d.getDate().toString().padStart(2, "0");
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

function SaleCard({ sale, onDelete }: { sale: Sale; onDelete: () => void }) {
  const warrantyLabel = sale.warrantyEndDate
    ? formatDate(sale.warrantyEndDate)
    : "\u0628\u062F\u0648\u0646 \u0636\u0645\u0627\u0646";

  const handleInvoice = () => {
    const message = generateInvoiceMessage(sale);
    const link = getWhatsAppLink(sale.phone, message);
    Linking.openURL(link).catch(() => {});
  };

  const handleReview = () => {
    const message = generateReviewMessage(sale);
    const link = getWhatsAppLink(sale.phone, message);
    Linking.openURL(link).catch(() => {});
  };

  const handleWarranty = () => {
    const message = generateWarrantyMessage(sale);
    const link = getWhatsAppLink(sale.phone, message);
    Linking.openURL(link).catch(() => {});
  };

  const handleDelete = () => {
    Alert.alert(
      "\u062D\u0630\u0641 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629",
      "\u0647\u0644 \u0623\u0646\u062A \u0645\u062A\u0623\u0643\u062F \u0645\u0646 \u062D\u0630\u0641 \u0647\u0630\u0647 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629\u061F",
      [
        { text: "\u0625\u0644\u063A\u0627\u0621", style: "cancel" },
        {
          text: "\u062D\u0630\u0641",
          style: "destructive",
          onPress: onDelete,
        },
      ]
    );
  };

  return (
    <View style={styles.saleCard}>
      <View style={styles.saleHeader}>
        <View style={styles.saleHeaderLeft}>
          <Ionicons name="receipt-outline" size={18} color={Colors.accent} />
          <Text style={styles.saleDate}>{formatDate(sale.date)}</Text>
        </View>
        <Pressable
          onPress={handleDelete}
          hitSlop={8}
          style={({ pressed }) => [pressed && { opacity: 0.5 }]}
        >
          <Ionicons name="trash-outline" size={18} color={Colors.danger} />
        </Pressable>
      </View>

      <View style={styles.saleDivider} />

      <View style={styles.saleItems}>
        {sale.items.map((item, idx) => (
          <View key={idx} style={styles.saleItemRow}>
            <Text style={styles.saleItemName}>
              {item.name}
              {item.qty > 1 ? ` x${item.qty}` : ""}
            </Text>
            <Text style={styles.saleItemPrice}>
              {item.price * item.qty} {"\u0631\u064A\u0627\u0644"}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.saleDivider} />

      <View style={styles.saleMeta}>
        <View style={styles.saleMetaRow}>
          <Text style={styles.saleMetaLabel}>{"\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A"}</Text>
          <Text style={styles.saleMetaValue}>
            {sale.total} {"\u0631\u064A\u0627\u0644"}
          </Text>
        </View>
        <View style={styles.saleMetaRow}>
          <Text style={styles.saleMetaLabel}>{"\u0627\u0644\u0647\u0627\u062A\u0641"}</Text>
          <Text style={styles.saleMetaPhone}>{sale.phone}</Text>
        </View>
        <View style={styles.saleMetaRow}>
          <Text style={styles.saleMetaLabel}>{"\u0627\u0644\u0636\u0645\u0627\u0646"}</Text>
          <Text
            style={[
              styles.saleMetaWarranty,
              !sale.warrantyEndDate && { color: Colors.textMuted },
            ]}
          >
            {warrantyLabel}
          </Text>
        </View>
      </View>

      <View style={styles.saleActions}>
        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.invoiceBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleInvoice}
        >
          <Ionicons name="document-text" size={18} color="#fff" />
          <Text style={styles.actionBtnText}>
            {"\u0625\u0631\u0633\u0627\u0644 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629"}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.reviewBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleReview}
        >
          <Ionicons name="star" size={18} color="#fff" />
          <Text style={styles.actionBtnText}>
            {"\u0637\u0644\u0628 \u062A\u0642\u064A\u064A\u0645"}
          </Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            styles.warrantyBtn,
            pressed && { opacity: 0.8 },
          ]}
          onPress={handleWarranty}
        >
          <MaterialCommunityIcons
            name="shield-alert"
            size={18}
            color="#fff"
          />
          <Text style={styles.actionBtnText}>
            {"\u062A\u0630\u0643\u064A\u0631 \u0627\u0644\u0636\u0645\u0627\u0646"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const [sales, setSales] = useState<Sale[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const loadSales = useCallback(async () => {
    const data = await getSales();
    setSales(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSales();
    }, [loadSales])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadSales();
    setRefreshing(false);
  }, [loadSales]);

  const handleDeleteSale = useCallback(
    async (id: string) => {
      await deleteSale(id);
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      loadSales();
    },
    [loadSales]
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>{"\u0633\u062C\u0644 \u0627\u0644\u0645\u0628\u064A\u0639\u0627\u062A"}</Text>
          <Text style={styles.headerCount}>
            {sales.length > 0
              ? `${sales.length} \u0639\u0645\u0644\u064A\u0629`
              : ""}
          </Text>
        </View>
        <View style={styles.accentLine} />
      </View>

      <FlatList
        data={sales}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SaleCard
            sale={item}
            onDelete={() => handleDeleteSale(item.id)}
          />
        )}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 100 },
          sales.length === 0 && styles.emptyListContent,
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.accent}
            colors={[Colors.accent]}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="inbox" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyText}>
              {"\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0628\u064A\u0639\u0627\u062A \u0628\u0639\u062F"}
            </Text>
            <Text style={styles.emptySubtext}>
              {"\u0633\u062A\u0638\u0647\u0631 \u0627\u0644\u0641\u0648\u0627\u062A\u064A\u0631 \u0647\u0646\u0627 \u0628\u0639\u062F \u0625\u062A\u0645\u0627\u0645 \u0623\u0648\u0644 \u0639\u0645\u0644\u064A\u0629 \u0628\u064A\u0639"}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  headerTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 24,
    color: Colors.text,
  },
  headerCount: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  accentLine: {
    height: 2,
    backgroundColor: Colors.accent,
    borderRadius: 1,
    marginTop: 4,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 14,
  },
  emptyListContent: {
    flex: 1,
    justifyContent: "center",
  },
  saleCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  saleHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  saleHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  saleDate: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.textSecondary,
  },
  saleDivider: {
    height: 1,
    backgroundColor: Colors.border,
  },
  saleItems: {
    gap: 6,
  },
  saleItemRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  saleItemName: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.text,
    flex: 1,
  },
  saleItemPrice: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.textSecondary,
  },
  saleMeta: {
    gap: 6,
  },
  saleMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  saleMetaLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textMuted,
  },
  saleMetaValue: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: Colors.accent,
  },
  saleMetaPhone: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  saleMetaWarranty: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    color: Colors.success,
  },
  saleActions: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingVertical: 10,
    borderRadius: 10,
  },
  invoiceBtn: {
    backgroundColor: "#25D366",
  },
  reviewBtn: {
    backgroundColor: Colors.accent,
  },
  warrantyBtn: {
    backgroundColor: Colors.borderLight,
  },
  actionBtnText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 11,
    color: "#fff",
  },
  emptyState: {
    alignItems: "center",
    gap: 8,
  },
  emptyText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 18,
    color: Colors.textSecondary,
  },
  emptySubtext: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textMuted,
    textAlign: "center",
  },
});
