import AsyncStorage from "@react-native-async-storage/async-storage";

const SALES_KEY = "BP_SALES";

export interface SaleItem {
  name: string;
  price: number;
  qty: number;
}

export interface Sale {
  id: string;
  phone: string;
  items: SaleItem[];
  total: number;
  date: string;
  warrantyDays: number;
  warrantyEndDate: string | null;
}

export async function getSales(): Promise<Sale[]> {
  try {
    const data = await AsyncStorage.getItem(SALES_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) return [];
    return parsed;
  } catch {
    return [];
  }
}

export async function saveSale(sale: Sale): Promise<void> {
  const sales = await getSales();
  sales.unshift(sale);
  await AsyncStorage.setItem(SALES_KEY, JSON.stringify(sales));
}

export async function deleteSale(id: string): Promise<void> {
  const sales = await getSales();
  const filtered = sales.filter((s) => s.id !== id);
  await AsyncStorage.setItem(SALES_KEY, JSON.stringify(filtered));
}
