export const getOrderBreakdown = (order) => {
  const items = order?.items || [];
  const computedSubtotal = items.reduce(
    (acc, item) => acc + (item.price ?? item.plant?.price ?? 0) * (item.quantity || 0),
    0
  );
  const subtotal = order?.subtotal > 0 ? order.subtotal : computedSubtotal;
  const discountAmount = order?.discountAmount || 0;
  const couponCode = order?.couponCode || null;
  const taxRate = order?.taxRate ?? 5;
  const taxableSubtotal = Math.max(0, subtotal - discountAmount);
  const taxAmount = order?.taxAmount > 0 ? order.taxAmount : (taxableSubtotal * taxRate) / 100;
  const codFee = order?.codFee || 0;
  const totalAmount = order?.totalAmount ?? taxableSubtotal + taxAmount + codFee;

  return { subtotal, discountAmount, couponCode, taxRate, taxAmount, codFee, totalAmount };
};

const toAscii = (value) =>
  String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapePdfText = (text) =>
  toAscii(text).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');

const formatRs = (amount) => `Rs. ${Number(amount || 0).toFixed(2)}`;

// Approximate Helvetica width in points for clean right-alignment
const estimateWidth = (text, fontSize, bold = false) => {
  const s = toAscii(text);
  let units = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ('ilI.,:;|\'! '.includes(ch)) units += 0.28;
    else if ('mwMW@'.includes(ch)) units += 0.78;
    else if (ch >= 'A' && ch <= 'Z') units += 0.64;
    else if (ch >= '0' && ch <= '9') units += 0.56;
    else units += 0.52;
  }
  return units * fontSize * (bold ? 1.05 : 1);
};

const wrapText = (text, maxChars) => {
  const words = toAscii(text).split(' ').filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length <= maxChars) {
      current = (current + ' ' + w).trim();
    } else {
      if (current) lines.push(current);
      current = w.slice(0, maxChars);
    }
  }
  if (current) lines.push(current);
  return lines;
};

export const buildInvoicePdfBytes = (order) => {
  const shortId = order._id.substring(order._id.length - 8).toUpperCase();
  const invoiceNumber = `INV-${shortId}`;
  const orderDateStr = new Date(order.orderDate).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const addr = order.shippingAddress || {};
  const customerName = addr.fullName || order.user?.fullname || 'Customer';
  const customerEmail = addr.email || order.user?.email || '';
  const customerPhone = addr.phone || '';
  const { subtotal, discountAmount, couponCode, taxRate, taxAmount, codFee, totalAmount } = getOrderBreakdown(order);

  const ops = [];
  const addText = (x, y, size, font, text) => {
    ops.push(`BT /${font} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`);
  };
  const addRightText = (rightX, y, size, font, text) => {
    const w = estimateWidth(text, size, font === 'F2');
    addText(rightX - w, y, size, font, text);
  };
  const setFillRgb = (r, g, b) => ops.push(`${r} ${g} ${b} rg`);
  const setStrokeRgb = (r, g, b) => ops.push(`${r} ${g} ${b} RG`);
  const fillRect = (x, y, w, h) => ops.push(`${x} ${y} ${w} ${h} re f`);
  const strokeRect = (x, y, w, h, lineWidth = 0.7) =>
    ops.push(`${lineWidth} w ${x} ${y} ${w} ${h} re S`);
  const drawLine = (x1, y1, x2, y2, width = 0.7) => {
    ops.push(`${width} w ${x1} ${y1} m ${x2} ${y2} l S`);
  };

  // Top Botanical Header Band (y: 728..842, center: 785) + Gold Accent Strip
  setFillRgb(0.071, 0.298, 0.212); // #124c36
  fillRect(0, 728, 595, 114);
  setFillRgb(0.831, 0.686, 0.216); // #d4af37 gold stripe
  fillRect(0, 724, 595, 4);

  // GreenThumb Leaf Logo Badge (rounded gold square 30x30 at x:42..72, y:785..815)
  const bx = 42;
  const by = 785;
  const bs = 30;
  const br = 6;
  const k = 0.55228475 * br;
  setFillRgb(0.831, 0.686, 0.216);
  ops.push(
    `${bx + br} ${by} m ` +
      `${bx + bs - br} ${by} l ` +
      `${bx + bs - br + k} ${by} ${bx + bs} ${by + br - k} ${bx + bs} ${by + br} c ` +
      `${bx + bs} ${by + bs - br} l ` +
      `${bx + bs} ${by + bs - br + k} ${bx + bs - br + k} ${by + bs} ${bx + bs - br} ${by + bs} c ` +
      `${bx + br} ${by + bs} l ` +
      `${bx + br - k} ${by + bs} ${bx} ${by + bs - br + k} ${bx} ${by + bs - br} c ` +
      `${bx} ${by + br} l ` +
      `${bx} ${by + br - k} ${bx + br - k} ${by} ${bx + br} ${by} c f`
  );

  // Draw GreenThumb leaf.svg vector path centered inside the 30x30 badge
  const leafScale = 20 / 512;
  const leafTx = 57 - 320 * leafScale;
  const leafTy = 800 + 304 * leafScale;
  ops.push('q');
  ops.push(`${leafScale.toFixed(6)} 0 0 ${(-leafScale).toFixed(6)} ${leafTx.toFixed(3)} ${leafTy.toFixed(3)} cm`);
  setFillRgb(0.071, 0.298, 0.212);
  ops.push(
    '535.3 70.7 m ' +
      '541.7 64.6 551 62.4 559.6 65.2 c ' +
      '569.4 68.5 576 77.7 576 88 c ' +
      '576 274.9 l ' +
      '576 406.1 467.9 512 337.2 512 c ' +
      '260.2 512 193.8 462.5 169.7 393.3 c ' +
      '134.3 424.1 112 469.4 112 520 c ' +
      '112 533.3 101.3 544 88 544 c ' +
      '74.7 544 64 533.3 64 520 c ' +
      '64 445.1 102.2 379.1 160.1 340.3 c ' +
      '195.4 316.7 237.5 304 280 304 c ' +
      '360 304 l ' +
      '373.3 304 384 293.3 384 280 c ' +
      '384 266.7 373.3 256 360 256 c ' +
      '280 256 l ' +
      '240.3 256 202.7 264.8 169 280.5 c ' +
      '192.3 210.5 258.2 160 336 160 c ' +
      '402.4 160 451.8 137.9 484.7 116 c ' +
      '503.9 103.2 520.2 87.9 535.4 70.7 c f'
  );
  ops.push('Q');

  // Brand Title & Address (vertically centered in 728..842: top ~816, bottom 754 => 26pt top & bottom)
  setFillRgb(1, 1, 1);
  addText(82, 803, 18, 'F2', 'GREENTHUMB NURSERY');
  setFillRgb(0.831, 0.686, 0.216);
  addText(82, 787, 8.5, 'F2', 'BOTANICAL BOUTIQUE  |  TAX INVOICE');
  setFillRgb(0.84, 0.91, 0.87);
  addText(42, 767, 8.5, 'F1', '42 Botanical Enclave, Indiranagar, Bengaluru, KA 560038, India');
  addText(42, 754, 8.5, 'F1', 'support@greenthumb.com  |  (+91) 74651 46654');

  // Right-aligned Invoice Meta Box (vertically centered in 728..842: 746..824 => 18pt top & bottom)
  setFillRgb(0.045, 0.21, 0.145);
  fillRect(390, 746, 163, 78);
  setStrokeRgb(0.831, 0.686, 0.216);
  strokeRect(390, 746, 163, 78, 0.8);

  setFillRgb(0.831, 0.686, 0.216);
  addText(402, 806, 8, 'F2', 'INVOICE NUMBER');
  setFillRgb(1, 1, 1);
  addText(402, 790, 13, 'F2', invoiceNumber);
  setFillRgb(0.84, 0.91, 0.87);
  addText(402, 772, 8.5, 'F1', `Order Ref: #${shortId}`);
  addText(402, 758, 8.5, 'F1', `Issued: ${orderDateStr}`);

  // Metadata Strip (y: 672..708, center: 690)
  setFillRgb(0.965, 0.978, 0.97);
  fillRect(42, 672, 511, 36);
  setStrokeRgb(0.86, 0.9, 0.88);
  strokeRect(42, 672, 511, 36, 0.7);

  setFillRgb(0.38, 0.45, 0.41);
  addText(56, 694.5, 7.5, 'F2', 'ORDER STATUS');
  addText(224, 694.5, 7.5, 'F2', 'PAYMENT METHOD');
  addText(392, 694.5, 7.5, 'F2', 'PAYMENT STATUS');

  setFillRgb(0.08, 0.5, 0.24);
  addText(56, 679.5, 9.5, 'F2', String(order.orderStatus || 'Delivered').toUpperCase());
  setFillRgb(0.12, 0.18, 0.15);
  addText(224, 679.5, 9.5, 'F2', String(order.paymentMethod || 'Card'));
  setFillRgb(0.071, 0.298, 0.212);
  addText(392, 679.5, 9.5, 'F2', String(order.paymentStatus || 'Paid').toUpperCase());

  // Address Cards (y: 566..658, height 92 — 12pt top & bottom inner padding)
  const streetLines = wrapText(addr.street || '—', 38).slice(0, 2);
  const cityLine = `${addr.city || ''}${addr.state ? ', ' + addr.state : ''} ${addr.zip || ''}`.trim();

  setFillRgb(0.98, 0.988, 0.983);
  fillRect(42, 566, 248, 92);
  fillRect(305, 566, 248, 92);
  setStrokeRgb(0.86, 0.9, 0.88);
  strokeRect(42, 566, 248, 92, 0.7);
  strokeRect(305, 566, 248, 92, 0.7);

  setFillRgb(0.071, 0.298, 0.212);
  addText(56, 640, 8.5, 'F2', 'BILLED & SHIPPED TO');
  addText(319, 640, 8.5, 'F2', 'DISPATCHED FROM');

  setFillRgb(0.12, 0.18, 0.15);
  addText(56, 623, 10, 'F2', customerName.slice(0, 34));
  setFillRgb(0.32, 0.38, 0.35);
  addText(56, 608, 8.5, 'F1', `${customerEmail}${customerPhone ? '  |  ' + customerPhone : ''}`.slice(0, 42));
  addText(56, 593, 8.5, 'F1', streetLines[0] || '');
  addText(56, 578, 8.5, 'F1', streetLines[1] ? `${streetLines[1]} | ${cityLine}`.slice(0, 42) : `${cityLine}, ${addr.country || ''}`.slice(0, 42));

  setFillRgb(0.12, 0.18, 0.15);
  addText(319, 623, 10, 'F2', 'GreenThumb Greenhouse HQ');
  setFillRgb(0.32, 0.38, 0.35);
  addText(319, 608, 8.5, 'F1', '42 Botanical Enclave, Indiranagar');
  addText(319, 593, 8.5, 'F1', 'Bengaluru, Karnataka 560038, India');
  addText(319, 578, 8.5, 'F1', '30-Day Live Arrival Guarantee Covered');

  // Items Table Header (y-8 .. y+18, height 26 — text baseline centered at y + 2)
  let y = 532;
  setFillRgb(0.071, 0.298, 0.212);
  fillRect(42, y - 8, 511, 26);

  setFillRgb(1, 1, 1);
  addText(54, y + 2, 8.5, 'F2', '#');
  addText(76, y + 2, 8.5, 'F2', 'ITEM DESCRIPTION');
  addRightText(365, y + 2, 8.5, 'F2', 'QTY');
  addRightText(452, y + 2, 8.5, 'F2', 'UNIT PRICE');
  addRightText(541, y + 2, 8.5, 'F2', 'LINE TOTAL');

  y -= 28;
  const items = order.items || [];
  const maxRows = Math.min(items.length, 10);

  for (let i = 0; i < maxRows; i++) {
    const item = items[i];
    const name = item.name || item.plant?.name || 'Plant Item';
    const category = item.category || item.plant?.category || 'Plant';
    const price = item.price ?? item.plant?.price ?? 0;
    const qty = item.quantity || 1;
    const lineTotal = price * qty;

    if (i % 2 === 1) {
      setFillRgb(0.97, 0.984, 0.976);
      fillRect(42, y - 14, 511, 32);
    }

    setFillRgb(0.38, 0.45, 0.41);
    addText(54, y + 2, 9, 'F1', String(i + 1));

    setFillRgb(0.1, 0.16, 0.13);
    addText(76, y + 4, 9.5, 'F2', name.slice(0, 34));
    setFillRgb(0.42, 0.5, 0.46);
    addText(76, y - 7, 7.8, 'F1', category.slice(0, 28));

    setFillRgb(0.14, 0.2, 0.17);
    addRightText(365, y + 2, 9.5, 'F1', String(qty));
    addRightText(452, y + 2, 9.5, 'F1', formatRs(price));
    setFillRgb(0.071, 0.298, 0.212);
    addRightText(541, y + 2, 9.5, 'F2', formatRs(lineTotal));

    setStrokeRgb(0.88, 0.91, 0.89);
    drawLine(42, y - 14, 553, y - 14, 0.5);
    y -= 32;
  }

  if (items.length > maxRows) {
    setFillRgb(0.42, 0.48, 0.45);
    addText(76, y, 8.5, 'F1', `+ ${items.length - maxRows} additional plant item(s)`);
    y -= 20;
  }

  // Bottom Two-Column Summary + Guarantee Note
  const boxTopY = Math.min(y - 12, 238);
  const extraRows = (discountAmount > 0 ? 1 : 0) + (codFee > 0 ? 1 : 0);
  const summaryH = 104 + extraRows * 18;

  // Left: Care Guarantee & Verification Box (vertically centered content)
  setFillRgb(0.965, 0.978, 0.97);
  fillRect(42, boxTopY - summaryH, 248, summaryH);
  setStrokeRgb(0.86, 0.9, 0.88);
  strokeRect(42, boxTopY - summaryH, 248, summaryH, 0.7);

  const guaranteeTopPad = (summaryH - 66) / 2;
  const gStartY = boxTopY - guaranteeTopPad;
  setFillRgb(0.071, 0.298, 0.212);
  addText(56, gStartY, 8.5, 'F2', 'NURSERY CARE & WARRANTY');
  setFillRgb(0.32, 0.38, 0.35);
  addText(56, gStartY - 17, 8, 'F1', 'All live plants are inspected prior to dispatch');
  addText(56, gStartY - 29, 8, 'F1', 'and backed by our 30-Day Green Guarantee.');
  addText(56, gStartY - 48, 8, 'F1', 'Need care help? Visit greenthumb/guide or');
  addText(56, gStartY - 60, 8, 'F1', 'email support@greenthumb.com anytime.');

  // Right: Totals Card (centered rows + centered Grand Total bar)
  setFillRgb(0.98, 0.988, 0.983);
  fillRect(310, boxTopY - summaryH, 243, summaryH);
  setStrokeRgb(0.84, 0.89, 0.86);
  strokeRect(310, boxTopY - summaryH, 243, summaryH, 0.8);

  const rowsCount = 3 + (discountAmount > 0 ? 1 : 0) + (codFee > 0 ? 1 : 0);
  const rowsSpan = rowsCount * 18 - 10;
  const upperAreaH = summaryH - 30;
  let sy = boxTopY - (upperAreaH - rowsSpan) / 2 - 7;

  setFillRgb(0.32, 0.38, 0.35);
  addText(324, sy, 9, 'F1', 'Subtotal');
  setFillRgb(0.12, 0.18, 0.15);
  addRightText(540, sy, 9.5, 'F2', formatRs(subtotal));
  sy -= 18;

  if (discountAmount > 0) {
    setFillRgb(0.08, 0.5, 0.24);
    addText(324, sy, 9, 'F1', `Promo (${couponCode || 'DISCOUNT'})`);
    addRightText(540, sy, 9.5, 'F2', `-${formatRs(discountAmount)}`);
    sy -= 18;
  }

  setFillRgb(0.32, 0.38, 0.35);
  addText(324, sy, 9, 'F1', `GST (${taxRate}%)`);
  setFillRgb(0.12, 0.18, 0.15);
  addRightText(540, sy, 9.5, 'F2', formatRs(taxAmount));
  sy -= 18;

  if (codFee > 0) {
    setFillRgb(0.32, 0.38, 0.35);
    addText(324, sy, 9, 'F1', 'COD Handling Fee');
    setFillRgb(0.12, 0.18, 0.15);
    addRightText(540, sy, 9.5, 'F2', formatRs(codFee));
    sy -= 18;
  }

  setFillRgb(0.32, 0.38, 0.35);
  addText(324, sy, 9, 'F1', 'Shipping');
  setFillRgb(0.08, 0.5, 0.24);
  addRightText(540, sy, 9, 'F2', 'Complimentary');

  // Highlighted Grand Total Footer Band inside Totals Card (30pt tall, centered baseline at +11.2)
  setFillRgb(0.071, 0.298, 0.212);
  fillRect(310, boxTopY - summaryH, 243, 30);
  setFillRgb(1, 1, 1);
  addText(324, boxTopY - summaryH + 11.2, 10.5, 'F2', 'GRAND TOTAL');
  setFillRgb(0.831, 0.686, 0.216);
  addRightText(540, boxTopY - summaryH + 11.2, 11.5, 'F2', formatRs(totalAmount));

  // Page Footer
  setStrokeRgb(0.831, 0.686, 0.216);
  drawLine(42, 66, 553, 66, 0.8);
  setFillRgb(0.38, 0.45, 0.41);
  addText(42, 50, 8, 'F1', 'This is a computer-generated tax invoice and requires no physical signature.');
  setFillRgb(0.071, 0.298, 0.212);
  addRightText(553, 50, 8, 'F2', 'GreenThumb Nursery — Crafted for Modern Sanctuaries');

  const streamContent = ops.join('\n');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return new TextEncoder().encode(pdf);
};

export const downloadOrderInvoicePdf = (order) => {
  const shortId = order._id.substring(order._id.length - 8).toUpperCase();
  const pdfBytes = buildInvoicePdfBytes(order);
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Invoice-${shortId}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
