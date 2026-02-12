import { Linking } from "react-native";
import type { Sale } from "./storage";

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const day = d.getDate().toString().padStart(2, "0");
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function generateInvoiceMessage(sale: Sale): string {
  const itemsList = sale.items
    .map(
      (item) =>
        `\u2022 ${item.name} ${item.qty > 1 ? `x${item.qty}` : ""} - ${item.price * item.qty} \u0631\u064A\u0627\u0644`
    )
    .join("\n");

  const warrantyLine = sale.warrantyEndDate
    ? formatDate(sale.warrantyEndDate)
    : "\u0628\u062F\u0648\u0646 \u0636\u0645\u0627\u0646";

  return `\u{1F9FE} *\u0641\u0627\u062A\u0648\u0631\u0629 Bear Phone \u{1F43B}*

\u0634\u0643\u0631\u0627\u064B \u0644\u062B\u0642\u062A\u0643\u0645 \u0628\u0645\u062A\u062C\u0631\u0646\u0627 \u{1F49B}

\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501
\u{1F4E6} *\u0627\u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A:*
${itemsList}
\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501\u2501

\u{1F4B0} *\u0627\u0644\u0625\u062C\u0645\u0627\u0644\u064A:* ${sale.total} \u0631\u064A\u0627\u0644
\u{1F4C5} *\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0634\u0631\u0627\u0621:* ${formatDate(sale.date)}

\u{1F510} *\u062A\u0627\u0631\u064A\u062E \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0636\u0645\u0627\u0646:*
${warrantyLine}

\u064A\u0633\u0639\u062F\u0646\u0627 \u062E\u062F\u0645\u062A\u0643 \u062F\u0627\u0626\u0645\u0627\u064B \u2728`;
}

export function generateReviewMessage(sale: Sale): string {
  return `\u2B50 *Bear Phone \u{1F43B}*

\u0645\u0631\u062D\u0628\u0627\u064B \u0628\u0643!

\u0646\u062A\u0645\u0646\u0649 \u0623\u0646 \u062A\u0643\u0648\u0646 \u062A\u062C\u0631\u0628\u062A\u0643 \u0645\u0639\u0646\u0627 \u0645\u0645\u062A\u0627\u0632\u0629 \u{1F49B}

\u0646\u0642\u062F\u0631 \u0644\u0643 \u0645\u0634\u0627\u0631\u0643\u0629 \u0631\u0623\u064A\u0643 \u0639\u0646 \u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0634\u0631\u0627\u0621
\u0648\u0630\u0644\u0643 \u0644\u062A\u062D\u0633\u064A\u0646 \u062E\u062F\u0645\u0627\u062A\u0646\u0627 \u{1F64F}

\u0634\u0643\u0631\u0627\u064B \u0644\u062B\u0642\u062A\u0643\u0645 \u2728`;
}

export function generateWarrantyMessage(sale: Sale): string {
  const warrantyLine = sale.warrantyEndDate
    ? formatDate(sale.warrantyEndDate)
    : "\u0628\u062F\u0648\u0646 \u0636\u0645\u0627\u0646";

  const itemsList = sale.items
    .map((item) => `\u2022 ${item.name}`)
    .join("\n");

  return `\u23F3 *\u062A\u0630\u0643\u064A\u0631 \u0627\u0644\u0636\u0645\u0627\u0646 - Bear Phone \u{1F43B}*

\u0645\u0631\u062D\u0628\u0627\u064B!

\u0646\u0648\u062F \u062A\u0630\u0643\u064A\u0631\u0643 \u0628\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0627\u0644\u0636\u0645\u0627\u0646 \u0644\u0645\u0634\u062A\u0631\u064A\u0627\u062A\u0643:

\u{1F4E6} *\u0627\u0644\u0645\u0646\u062A\u062C\u0627\u062A:*
${itemsList}

\u{1F4C5} *\u062A\u0627\u0631\u064A\u062E \u0627\u0644\u0634\u0631\u0627\u0621:* ${formatDate(sale.date)}
\u{1F510} *\u062A\u0627\u0631\u064A\u062E \u0627\u0646\u062A\u0647\u0627\u0621 \u0627\u0644\u0636\u0645\u0627\u0646:* ${warrantyLine}

\u0644\u0623\u064A \u0627\u0633\u062A\u0641\u0633\u0627\u0631 \u0644\u0627 \u062A\u062A\u0631\u062F\u062F \u0628\u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0646\u0627 \u{1F49B}

Bear Phone \u{1F43B} - \u0645\u062A\u062C\u0631 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0627\u0644\u0641\u0627\u062E\u0631\u0629`;
}

export function getWhatsAppLink(phone: string, message: string): string {
  let cleaned = phone.replace(/\s+/g, "").replace(/[^0-9+]/g, "");
  if (!cleaned.startsWith("+") && !cleaned.startsWith("966")) {
    cleaned = "966" + cleaned;
  }
  if (cleaned.startsWith("+")) {
    cleaned = cleaned.substring(1);
  }
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function openWhatsApp(phone: string, message: string): void {
  const link = getWhatsAppLink(phone, message);
  Linking.openURL(link);
}
