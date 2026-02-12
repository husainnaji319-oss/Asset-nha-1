import React, { useState, useCallback } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  TextInput,
  Modal,
  Alert,
  Platform,
  Linking,
  I18nManager,
  Keyboard,
} from "react-native";
import { Ionicons, MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { KeyboardAwareScrollViewCompat } from "@/components/KeyboardAwareScrollViewCompat";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import * as Haptics from "expo-haptics";
import * as Crypto from "expo-crypto";
import Colors from "@/constants/colors";
import { saveSale } from "@/lib/storage";
import type { SaleItem, Sale } from "@/lib/storage";
import {
  generateInvoiceMessage,
  getWhatsAppLink,
} from "@/lib/whatsapp";

const WARRANTY_OPTIONS: { value: number; label: string }[] = [
  { value: 0, label: "\u0628\u062F\u0648\u0646 \u0636\u0645\u0627\u0646" },
  { value: 7, label: "\u0623\u0633\u0628\u0648\u0639" },
  { value: 30, label: "\u0634\u0647\u0631" },
  { value: 90, label: "3 \u0623\u0634\u0647\u0631" },
  { value: 180, label: "6 \u0623\u0634\u0647\u0631" },
  { value: 365, label: "\u0633\u0646\u0629" },
  { value: 730, label: "\u0633\u0646\u062A\u064A\u0646" },
  { value: 1825, label: "5 \u0633\u0646\u0648\u0627\u062A" },
];

function calculateWarrantyEndDate(days: number): string | null {
  if (days === 0) return null;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

export default function SaleScreen() {
  const insets = useSafeAreaInsets();
  const [cart, setCart] = useState<SaleItem[]>([]);
  const [warrantyDays, setWarrantyDays] = useState(0);
  const [phone, setPhone] = useState("");
  const [showProductModal, setShowProductModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showWarrantyPicker, setShowWarrantyPicker] = useState(false);
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [lastSale, setLastSale] = useState<Sale | null>(null);

  const webTopInset = Platform.OS === "web" ? 67 : 0;

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  const addProduct = useCallback(() => {
    const name = productName.trim();
    const price = parseFloat(productPrice);
    if (!name) {
      Alert.alert("\u062A\u0646\u0628\u064A\u0647", "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C");
      return;
    }
    if (isNaN(price) || price <= 0) {
      Alert.alert("\u062A\u0646\u0628\u064A\u0647", "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0633\u0639\u0631 \u0635\u062D\u064A\u062D");
      return;
    }

    const existing = cart.findIndex((i) => i.name === name && i.price === price);
    if (existing >= 0) {
      setCart((prev) => {
        const next = [...prev];
        next[existing] = { ...next[existing], qty: next[existing].qty + 1 };
        return next;
      });
    } else {
      setCart((prev) => [...prev, { name, price, qty: 1 }]);
    }

    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setProductName("");
    setProductPrice("");
    setShowProductModal(false);
  }, [productName, productPrice, cart]);

  const increaseQty = (index: number) => {
    setCart((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], qty: next[index].qty + 1 };
      return next;
    });
  };

  const decreaseQty = (index: number) => {
    setCart((prev) => {
      const next = [...prev];
      if (next[index].qty <= 1) {
        return next.filter((_, i) => i !== index);
      }
      next[index] = { ...next[index], qty: next[index].qty - 1 };
      return next;
    });
  };

  const removeItem = (index: number) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      Alert.alert("\u062A\u0646\u0628\u064A\u0647", "\u0627\u0644\u0633\u0644\u0629 \u0641\u0627\u0631\u063A\u0629");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("\u062A\u0646\u0628\u064A\u0647", "\u064A\u0631\u062C\u0649 \u0625\u062F\u062E\u0627\u0644 \u0631\u0642\u0645 \u0627\u0644\u0647\u0627\u062A\u0641");
      return;
    }

    const warrantyEnd = calculateWarrantyEndDate(warrantyDays);
    const sale: Sale = {
      id: Crypto.randomUUID(),
      phone: phone.trim(),
      items: [...cart],
      total,
      date: new Date().toISOString(),
      warrantyDays,
      warrantyEndDate: warrantyEnd,
    };

    await saveSale(sale);
    setLastSale(sale);

    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const message = generateInvoiceMessage(sale);
    const link = getWhatsAppLink(sale.phone, message);

    setShowSuccessModal(true);

    setTimeout(() => {
      Linking.openURL(link).catch(() => {});
    }, 500);

    setCart([]);
    setPhone("");
    setWarrantyDays(0);
  };

  const selectedWarrantyLabel =
    WARRANTY_OPTIONS.find((o) => o.value === warrantyDays)?.label ||
    "\u0628\u062F\u0648\u0646 \u0636\u0645\u0627\u0646";

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={styles.storeName}>Bear Phone</Text>
          <Text style={styles.storeSubtitle}>{"\u0645\u062A\u062C\u0631 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0627\u0644\u0641\u0627\u062E\u0631\u0629"}</Text>
        </View>
        <View style={styles.accentLine} />
      </View>

      <KeyboardAwareScrollViewCompat
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        bottomOffset={60}
        keyboardDismissMode="interactive"
      >
        <Pressable
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.addButtonPressed,
          ]}
          onPress={() => setShowProductModal(true)}
        >
          <Ionicons name="add-circle" size={22} color={Colors.accent} />
          <Text style={styles.addButtonText}>
            {"\u0625\u0636\u0627\u0641\u0629 \u0645\u0646\u062A\u062C \u064A\u062F\u0648\u064A"}
          </Text>
        </Pressable>

        {cart.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="cart-outline" size={64} color={Colors.textMuted} />
            <Text style={styles.emptyText}>
              {"\u0627\u0644\u0633\u0644\u0629 \u0641\u0627\u0631\u063A\u0629"}
            </Text>
            <Text style={styles.emptySubtext}>
              {"\u0623\u0636\u0641 \u0645\u0646\u062A\u062C\u0627\u062A \u0644\u0628\u062F\u0621 \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u0628\u064A\u0639"}
            </Text>
          </View>
        ) : (
          <View style={styles.cartSection}>
            {cart.map((item, index) => (
              <View key={`${item.name}-${index}`} style={styles.cartItem}>
                <Pressable
                  onPress={() => removeItem(index)}
                  hitSlop={8}
                  style={styles.removeBtn}
                >
                  <Ionicons name="close-circle" size={20} color={Colors.danger} />
                </Pressable>
                <View style={styles.cartItemInfo}>
                  <Text style={styles.cartItemName}>{item.name}</Text>
                  <Text style={styles.cartItemPrice}>
                    {item.price} {"\u0631\u064A\u0627\u0644"}
                  </Text>
                </View>
                <View style={styles.qtyControls}>
                  <Pressable
                    onPress={() => decreaseQty(index)}
                    style={styles.qtyBtn}
                  >
                    <Feather name="minus" size={16} color={Colors.text} />
                  </Pressable>
                  <Text style={styles.qtyText}>{item.qty}</Text>
                  <Pressable
                    onPress={() => increaseQty(index)}
                    style={styles.qtyBtn}
                  >
                    <Feather name="plus" size={16} color={Colors.text} />
                  </Pressable>
                </View>
                <Text style={styles.cartItemTotal}>
                  {item.price * item.qty} {"\u0631\u064A\u0627\u0644"}
                </Text>
              </View>
            ))}
          </View>
        )}

        {cart.length > 0 && (
          <>
            <View style={styles.totalCard}>
              <Text style={styles.totalLabel}>{"\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A"}</Text>
              <Text style={styles.totalValue}>
                {total} {"\u0631\u064A\u0627\u0644"}
              </Text>
            </View>

            <View style={styles.phoneInput}>
              <Ionicons name="call" size={20} color={Colors.accent} />
              <TextInput
                style={styles.phoneTextInput}
                placeholder={"\u0631\u0642\u0645 \u0647\u0627\u062A\u0641 \u0627\u0644\u0639\u0645\u064A\u0644"}
                placeholderTextColor={Colors.textMuted}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                textAlign={I18nManager.isRTL ? "right" : "left"}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.warrantySelector,
                pressed && { opacity: 0.8 },
              ]}
              onPress={() => setShowWarrantyPicker(true)}
            >
              <MaterialCommunityIcons
                name="shield-check"
                size={20}
                color={Colors.accent}
              />
              <Text style={styles.warrantySelectorLabel}>
                {"\u0627\u0644\u0636\u0645\u0627\u0646"}
              </Text>
              <Text style={styles.warrantySelectorValue}>
                {selectedWarrantyLabel}
              </Text>
              <Ionicons
                name="chevron-down"
                size={18}
                color={Colors.textSecondary}
              />
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.checkoutBtn,
                pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] },
              ]}
              onPress={handleCheckout}
            >
              <Ionicons name="checkmark-circle" size={22} color={Colors.background} />
              <Text style={styles.checkoutText}>
                {"\u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u0628\u064A\u0639"}
              </Text>
            </Pressable>
          </>
        )}
      </KeyboardAwareScrollViewCompat>

      <Modal
        visible={showProductModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowProductModal(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowProductModal(false)}
        >
          <KeyboardAvoidingView behavior="padding" style={styles.modalKeyboardAvoid}>
          <Pressable style={styles.modalContent} onPress={Keyboard.dismiss}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>
              {"\u0625\u0636\u0627\u0641\u0629 \u0645\u0646\u062A\u062C"}
            </Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {"\u0627\u0633\u0645 \u0627\u0644\u0645\u0646\u062A\u062C"}
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder={"\u0645\u062B\u0627\u0644: iPhone 15 Pro Max"}
                placeholderTextColor={Colors.textMuted}
                value={productName}
                onChangeText={setProductName}
                textAlign={I18nManager.isRTL ? "right" : "left"}
                returnKeyType="next"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                {"\u0627\u0644\u0633\u0639\u0631 (\u0631\u064A\u0627\u0644)"}
              </Text>
              <TextInput
                style={styles.textInput}
                placeholder="0"
                placeholderTextColor={Colors.textMuted}
                value={productPrice}
                onChangeText={setProductPrice}
                keyboardType="numeric"
                textAlign={I18nManager.isRTL ? "right" : "left"}
                returnKeyType="done"
                onSubmitEditing={addProduct}
              />
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={({ pressed }) => [
                  styles.modalCancelBtn,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => {
                  Keyboard.dismiss();
                  setShowProductModal(false);
                  setProductName("");
                  setProductPrice("");
                }}
              >
                <Ionicons name="close" size={20} color={Colors.textSecondary} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.modalSaveBtn,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={addProduct}
              >
                <Ionicons name="checkmark" size={20} color={Colors.background} />
                <Text style={styles.modalSaveBtnText}>
                  {"\u0625\u0636\u0627\u0641\u0629"}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
        </Pressable>
      </Modal>

      <Modal
        visible={showWarrantyPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowWarrantyPicker(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setShowWarrantyPicker(false)}
        >
          <Pressable style={styles.warrantyModalContent} onPress={() => {}}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>
              {"\u0627\u062E\u062A\u0631 \u0645\u062F\u0629 \u0627\u0644\u0636\u0645\u0627\u0646"}
            </Text>
            {WARRANTY_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={({ pressed }) => [
                  styles.warrantyOption,
                  warrantyDays === option.value && styles.warrantyOptionSelected,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={() => {
                  setWarrantyDays(option.value);
                  setShowWarrantyPicker(false);
                  if (Platform.OS !== "web") {
                    Haptics.selectionAsync();
                  }
                }}
              >
                <Text
                  style={[
                    styles.warrantyOptionText,
                    warrantyDays === option.value &&
                      styles.warrantyOptionTextSelected,
                  ]}
                >
                  {option.label}
                </Text>
                {warrantyDays === option.value && (
                  <Ionicons
                    name="checkmark-circle"
                    size={20}
                    color={Colors.accent}
                  />
                )}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        visible={showSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
      >
        <View style={styles.successOverlay}>
          <View style={styles.successContent}>
            <View style={styles.successIcon}>
              <Ionicons name="checkmark-circle" size={64} color={Colors.success} />
            </View>
            <Text style={styles.successTitle}>
              {"\u062A\u0645\u062A \u0639\u0645\u0644\u064A\u0629 \u0627\u0644\u0628\u064A\u0639 \u0628\u0646\u062C\u0627\u062D"}
            </Text>
            <Text style={styles.successSubtitle}>
              {"\u062A\u0645 \u062D\u0641\u0638 \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629"}
            </Text>

            {lastSale && (
              <Pressable
                style={({ pressed }) => [
                  styles.whatsappBtn,
                  pressed && { opacity: 0.85 },
                ]}
                onPress={() => {
                  const message = generateInvoiceMessage(lastSale);
                  const link = getWhatsAppLink(lastSale.phone, message);
                  Linking.openURL(link).catch(() => {});
                }}
              >
                <Ionicons name="logo-whatsapp" size={24} color="#fff" />
                <Text style={styles.whatsappBtnText}>
                  {"\u0625\u0631\u0633\u0627\u0644 \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628"}
                </Text>
              </Pressable>
            )}

            <Pressable
              style={({ pressed }) => [
                styles.closeSuccessBtn,
                pressed && { opacity: 0.7 },
              ]}
              onPress={() => setShowSuccessModal(false)}
            >
              <Ionicons name="close" size={24} color={Colors.textSecondary} />
            </Pressable>
          </View>
        </View>
      </Modal>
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
    alignItems: "center",
    paddingVertical: 8,
  },
  storeName: {
    fontFamily: "Cairo_700Bold",
    fontSize: 26,
    color: Colors.accent,
    letterSpacing: 1,
  },
  storeSubtitle: {
    fontFamily: "Cairo_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  accentLine: {
    height: 2,
    backgroundColor: Colors.accent,
    borderRadius: 1,
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 12,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: "dashed",
  },
  addButtonPressed: {
    backgroundColor: Colors.cardElevated,
    transform: [{ scale: 0.98 }],
  },
  addButtonText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.accent,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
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
  },
  cartSection: {
    gap: 8,
  },
  cartItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  removeBtn: {
    padding: 2,
  },
  cartItemInfo: {
    flex: 1,
    gap: 2,
  },
  cartItemName: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.text,
  },
  cartItemPrice: {
    fontFamily: "Cairo_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  qtyControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.cardElevated,
    borderRadius: 10,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  qtyText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
    color: Colors.text,
    minWidth: 20,
    textAlign: "center",
  },
  cartItemTotal: {
    fontFamily: "Cairo_700Bold",
    fontSize: 14,
    color: Colors.accent,
    minWidth: 60,
    textAlign: "left",
  },
  totalCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.cardElevated,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  totalLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 16,
    color: Colors.textSecondary,
  },
  totalValue: {
    fontFamily: "Cairo_700Bold",
    fontSize: 22,
    color: Colors.accent,
  },
  phoneInput: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 4,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  phoneTextInput: {
    flex: 1,
    fontFamily: "Cairo_400Regular",
    fontSize: 15,
    color: Colors.text,
    paddingVertical: 12,
  },
  warrantySelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.card,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  warrantySelectorLabel: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    flex: 1,
  },
  warrantySelectorValue: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 14,
    color: Colors.accent,
  },
  checkoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 4,
  },
  checkoutText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 17,
    color: Colors.background,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: "flex-end",
  },
  modalKeyboardAvoid: {
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: Colors.borderLight,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
    color: Colors.text,
    textAlign: "center",
  },
  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  textInput: {
    backgroundColor: Colors.cardElevated,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Cairo_400Regular",
    fontSize: 15,
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  modalCancelBtn: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.cardElevated,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  modalSaveBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
  },
  modalSaveBtnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 15,
    color: Colors.background,
  },
  warrantyModalContent: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 6,
  },
  warrantyOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.cardElevated,
  },
  warrantyOptionSelected: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  warrantyOptionText: {
    fontFamily: "Cairo_600SemiBold",
    fontSize: 15,
    color: Colors.text,
  },
  warrantyOptionTextSelected: {
    color: Colors.accent,
  },
  successOverlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  successContent: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    gap: 12,
    width: "100%",
    maxWidth: 340,
  },
  successIcon: {
    marginBottom: 4,
  },
  successTitle: {
    fontFamily: "Cairo_700Bold",
    fontSize: 20,
    color: Colors.text,
    textAlign: "center",
  },
  successSubtitle: {
    fontFamily: "Cairo_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
  },
  whatsappBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#25D366",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 24,
    width: "100%",
    marginTop: 8,
  },
  whatsappBtnText: {
    fontFamily: "Cairo_700Bold",
    fontSize: 16,
    color: "#fff",
  },
  closeSuccessBtn: {
    marginTop: 8,
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
});
