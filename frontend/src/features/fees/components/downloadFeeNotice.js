import { PDFDocument, rgb } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import regularUrl from "@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf?url";
import boldUrl from "@expo-google-fonts/noto-sans/700Bold/NotoSans_700Bold.ttf?url";
import { formatCurrency, formatDate } from "../../payment/utils/formatters";
import { sumMoney } from "../../payment/utils/money";

const pageSize = [595.28, 841.89];
const margin = 40;
const columnWidths = [151, 91, 89, 102, 82];
const tableWidth = columnWidths.reduce((sum, width) => sum + width, 0);
const ink = rgb(0.09, 0.13, 0.20);
const accent = rgb(0.26, 0.22, 0.65);
const rule = rgb(0.83, 0.86, 0.90);
const headerFill = rgb(0.94, 0.94, 0.98);

function wrap(text, font, size, width) {
  const lines = [];
  let line = "";
  for (const word of String(text).normalize("NFC").trim().split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= width) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const character of word) {
      if (line && font.widthOfTextAtSize(line + character, size) > width) {
        lines.push(line);
        line = "";
      }
      line += character;
    }
  }
  return [...lines, line];
}

async function readFont(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Không thể tải phông chữ để tạo PDF.");
  return response.arrayBuffer();
}

export async function downloadFeeNotice(notices, period) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle("Thông báo thu phí BlueMoon");
  const [regularData, boldData] = await Promise.all([readFont(regularUrl), readFont(boldUrl)]);
  // Noto Sans substitutes some Vietnamese glyphs with ccmp. Keeping the cmap glyphs
  // for NFC text lets pdf-lib produce a matching ToUnicode map for search and copy.
  const fontOptions = { features: { ccmp: false } };
  const regular = await pdf.embedFont(regularData, fontOptions);
  const bold = await pdf.embedFont(boldData, fontOptions);
  const formattedPeriod = `${period.slice(5)}/${period.slice(0, 4)}`;

  for (const { apartmentNumber, rows } of notices) {
    let page;
    let y;
    function startPage(continued = false) {
      page = pdf.addPage(pageSize);
      y = pageSize[1] - margin;
      page.drawText("BAN QUẢN TRỊ CHUNG CƯ BLUEMOON", { x: margin, y, size: 11, font: bold, color: accent });
      y -= 31;
      page.drawText(continued ? "Thông báo thu phí (tiếp theo)" : "Thông báo thu phí", { x: margin, y, size: 22, font: bold, color: ink });
      y -= 26;
      page.drawText(`Căn hộ ${apartmentNumber.normalize("NFC")}   |   Kỳ thu ${formattedPeriod}`, { x: margin, y, size: 12, font: regular, color: ink });
      y -= 22;
      drawRow(["Khoản phí", "Phải đóng", "Đã đóng", "Còn phải đóng", "Hạn thanh toán"], true);
    }

    function drawRow(values, heading = false) {
      const font = heading ? bold : regular;
      const size = 10;
      const cellLines = values.map((value, index) => wrap(value, font, size, columnWidths[index] - 14));
      const height = Math.max(...cellLines.map((lines) => lines.length)) * 14 + 12;
      if (y - height < margin + 75) startPage(true);
      if (heading) page.drawRectangle({ x: margin, y: y - height, width: tableWidth, height, color: headerFill });
      let x = margin;
      for (const [index, lines] of cellLines.entries()) {
        lines.forEach((line, lineIndex) => {
          page.drawText(line, { x: x + 7, y: y - 16 - lineIndex * 14, size, font, color: ink });
        });
        x += columnWidths[index];
      }
      y -= height;
      page.drawLine({ start: { x: margin, y }, end: { x: margin + tableWidth, y }, thickness: 0.6, color: rule });
    }

    startPage();
    for (const row of rows) {
      drawRow([
        row.feeName ?? "—",
        row.amountDue == null ? "Chưa có hóa đơn" : formatCurrency(row.amountDue),
        formatCurrency(row.collectedAmount),
        row.amountDue == null ? "Chưa xác định" : formatCurrency(row.outstandingAmount),
        formatDate(row.dueDate),
      ]);
    }
    const known = rows.filter((row) => row.amountDue != null);
    const outstanding = sumMoney(known.map((row) => row.outstandingAmount));
    y -= 22;
    page.drawText(`Tổng còn phải đóng (đã xác định): ${formatCurrency(outstanding)}`, { x: margin, y, size: 11, font: bold, color: ink });
    if (known.length !== rows.length) {
      y -= 19;
      page.drawText(`${rows.length - known.length} khoản chưa có hóa đơn, chưa tính vào tổng.`, { x: margin, y, size: 10, font: regular, color: ink });
    }
    page.drawText("Đại diện Ban quản trị (ký, ghi rõ họ tên)", { x: margin, y: y - 27, size: 10, font: regular, color: ink });
  }

  const pageCount = pdf.getPageCount();
  if (!notices.length || pageCount < notices.length) {
    throw new Error("PDF chưa chứa đủ trang thông báo cho các căn hộ đã chọn.");
  }
  const bytes = await pdf.save();
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `thong-bao-thu-phi-${period}.pdf`;
  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    // Give the browser time to finish opening/downloading a multi-page PDF.
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  return pageCount;
}
