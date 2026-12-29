import { Document, Font, Page, Path, renderToBuffer, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import path from "node:path";

import { homeLine, homeStroke, logoBox, teal, wordShape } from "@/lib/logo";
import { breakLong } from "@/lib/break-long";
import type { Receipt } from "@/lib/receipt";

// The PDF copy of the receipt. It is written like any React component, but with
// View and Text instead of div and p.

const fonts = path.join(process.cwd(), "node_modules/@fontsource/figtree/files");
Font.register({
  family: "Figtree",
  fonts: [
    { src: path.join(fonts, "figtree-latin-400-normal.woff"), fontWeight: 400 },
    { src: path.join(fonts, "figtree-latin-600-normal.woff"), fontWeight: 600 },
    { src: path.join(fonts, "figtree-latin-700-normal.woff"), fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => [word]); // never cuts a word in two, breakLong() does that

const styles = StyleSheet.create({
  page: { padding: 48, fontFamily: "Figtree", fontSize: 10.5, lineHeight: 1.45, color: "#222222" },
  row: { flexDirection: "row", justifyContent: "space-between" },
  title: { fontSize: 22, fontWeight: 600, letterSpacing: -0.4, lineHeight: 1.2 },
  heading: { fontSize: 12.5, fontWeight: 600, marginBottom: 6 },
  gray: { color: "#6c6c6c" },
  bold: { fontWeight: 600 },
  section: { borderTop: "1px solid #dddddd", paddingTop: 18, marginTop: 18 },
  column: { width: "48%" },
  badge: {
    backgroundColor: "#fff4d6", border: "1px solid #e8c766", borderRadius: 6,
    paddingVertical: 7, paddingHorizontal: 12, marginBottom: 22, fontWeight: 600,
  },
});

// The font only has Latin letters. A name in another script would come out
// broken, so the receipt then shows just the email.
const isLatin = (text: string) => /^[\u0020-\u00ff]+$/.test(text);

// The email and the download button both get their file here.
export async function makeReceiptFile(receipt: Receipt) {
  return {
    filename: `BookIN-receipt-${receipt.number}.pdf`,
    content: await renderToBuffer(<ReceiptPdf receipt={receipt} />),
    contentType: "application/pdf",
  };
}

function ReceiptPdf({ receipt }: { receipt: Receipt }) {
  const { number, guest, place, location, checkIn, checkOut, facts, lines, total } = receipt;
  return (
    <Document title={`Receipt ${number}`} author="BookIN" language="en">
      <Page size="A4" style={styles.page}>
        <View style={[styles.row, { alignItems: "center", marginBottom: 20 }]}>
          <PdfLogo />
          <Text style={styles.title}>{receipt.isRefunded ? "Refund receipt" : "Receipt"}</Text>
        </View>
        <Text style={styles.badge}>TEST. No real money moved, and this is not a real booking.</Text>

        <View style={styles.row}>
          <View style={styles.column}>
            <Text style={styles.gray}>Billed to</Text>
            {isLatin(guest.name) && <Text style={styles.bold}>{breakLong(guest.name)}</Text>}
            <Text>{breakLong(guest.email)}</Text>
          </View>
          <View style={styles.column}>
            <Line label="Receipt number" value={number} />
            <Line label="Date paid" value={receipt.paidOn} />
            <Line label="Payment" value="Test card, through Safepay" />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>{place}</Text>
          <Text style={[styles.gray, { marginBottom: 14 }]}>{location}</Text>
          <View style={styles.row}>
            <View style={styles.column}>
              <Text style={styles.gray}>Check-in</Text>
              <Text style={styles.bold}>{checkIn.day}</Text>
              <Text>{checkIn.time}</Text>
            </View>
            <View style={styles.column}>
              <Text style={styles.gray}>Checkout</Text>
              <Text style={styles.bold}>{checkOut.day}</Text>
              <Text>{checkOut.time}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          {facts.slice(1).map(({ label, value }) => (
            <Line key={label} label={label} value={value} />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Price</Text>
          {lines.map(({ label, amount }) => (
            <Line key={label} label={label} value={amount} />
          ))}
          <View style={[styles.row, { borderTop: "1px solid #dddddd", marginTop: 8, paddingTop: 10, fontSize: 13 }]}>
            <Text style={styles.bold}>Total paid (USD, test)</Text>
            <Text style={styles.bold}>{total}</Text>
          </View>
          {receipt.isRefunded && <Line label="Refunded to your card" value={`-${total}`} />}
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Cancellation</Text>
          <Text style={styles.gray}>{receipt.cancelText}</Text>
        </View>

        <Text style={[styles.gray, { position: "absolute", bottom: 40, left: 48, right: 48, fontSize: 9 }]}>
          This was a test payment, so no real money was charged. BookIN is a learning project with sample listings.
        </Text>
      </Page>
    </Document>
  );
}

// The same shapes as components/logo.tsx, because a PDF can't use web SVG.
function PdfLogo() {
  const { x, y, width, height } = logoBox;
  return (
    <Svg viewBox={`${x} ${y} ${width} ${height}`} style={{ height: 27, width: (27 * width) / height }}>
      <Path
        d={homeLine}
        fill="none"
        stroke={teal}
        strokeWidth={homeStroke}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Path d={wordShape} fill={teal} />
    </Svg>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={[styles.row, { paddingVertical: 2 }]}>
      <Text style={[styles.gray, { flexShrink: 0, marginRight: 16 }]}>{label}</Text>
      <Text style={{ flexShrink: 1, textAlign: "right" }}>{value}</Text>
    </View>
  );
}
