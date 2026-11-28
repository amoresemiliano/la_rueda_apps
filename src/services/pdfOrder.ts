import { PurchaseOrder, Supplier } from '../types/domain';

function toWinAnsiHex(str: string): string {
  // Encode string into WinAnsi (Latin-1 compatible for Spanish accents) hex string for PDF
  let hex = '';
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    if (code >= 32 && code <= 255) {
      hex += code.toString(16).padStart(2, '0').toUpperCase();
    } else if (code === 8364) {
      hex += '80'; // Euro
    } else {
      hex += '20';
    }
  }
  return `<${hex}>`;
}

function formatArs(value: number): string {
  return `$ ${Math.round(value).toLocaleString('es-AR')}`;
}

export function buildPurchaseOrderPdfBlob(order: PurchaseOrder, supplier?: Supplier): Blob {
  const lines: { text: string; x: number; y: number; size: number; bold?: boolean }[] = [];

  // Header
  lines.push({ text: 'LA RUEDA 1975', x: 50, y: 780, size: 18, bold: true });
  lines.push({ text: 'Management Hub · Orden de Compra a Proveedor', x: 50, y: 762, size: 10 });
  lines.push({ text: `ORDEN N° ${order.code}`, x: 390, y: 780, size: 14, bold: true });
  lines.push({
    text: `Fecha: ${new Date(order.createdAt).toLocaleString('es-AR')}`,
    x: 390,
    y: 762,
    size: 9,
  });

  // Supplier box
  lines.push({ text: 'PROVEEDOR', x: 50, y: 722, size: 9, bold: true });
  lines.push({ text: order.supplierName, x: 50, y: 707, size: 11, bold: true });
  if (supplier) {
    lines.push({ text: `CUIT: ${supplier.cuit} · Contacto: ${supplier.contactName}`, x: 50, y: 693, size: 9 });
    lines.push({ text: `WhatsApp: +${supplier.whatsapp} · Email: ${supplier.email}`, x: 50, y: 680, size: 9 });
  }

  // Traceability box
  lines.push({ text: 'TRAZABILIDAD Y APROBACION', x: 50, y: 646, size: 9, bold: true });
  lines.push({
    text: `Emitida por: ${order.createdByName} (Deposito y Compras)`,
    x: 50,
    y: 632,
    size: 9,
  });
  lines.push({
    text: `Aprobada por: ${order.approvedByName} — ${new Date(order.approvedAt).toLocaleString('es-AR')}`,
    x: 50,
    y: 618,
    size: 9,
  });
  lines.push({
    text: `Solicitudes origen: ${order.sourceRequestIds.join(', ') || '-'} · Conteos fisicos: ${
      order.sourceInventoryCountIds.join(', ') || '-'
    }`,
    x: 50,
    y: 604,
    size: 8.5,
  });

  // Table header
  const tableTop = 566;
  lines.push({ text: 'PRODUCTO', x: 50, y: tableTop, size: 9, bold: true });
  lines.push({ text: 'CANT. APROBADA', x: 300, y: tableTop, size: 9, bold: true });
  lines.push({ text: 'UNIDAD', x: 390, y: tableTop, size: 9, bold: true });
  lines.push({ text: 'SUBTOTAL EST.', x: 465, y: tableTop, size: 9, bold: true });

  let y = tableTop - 22;
  order.items.forEach((item) => {
    const safeName = item.productName.length > 42 ? `${item.productName.slice(0, 41)}...` : item.productName;
    lines.push({ text: safeName, x: 50, y, size: 9.5, bold: true });
    lines.push({ text: String(item.approvedQty), x: 325, y, size: 10, bold: true });
    lines.push({ text: item.unit, x: 390, y, size: 9.5 });
    lines.push({ text: formatArs(item.approvedQty * item.unitCostArs), x: 465, y, size: 9.5 });
    lines.push({
      text: `Ref. solicitud: ${item.sourceRequestId} (Solicitado: ${item.requestedQty} · Conteo fisico: ${item.verifiedStockQty})`,
      x: 50,
      y: y - 12,
      size: 7.5,
    });
    y -= 32;
  });

  // Total
  lines.push({
    text: `TOTAL ESTIMADO: ${formatArs(order.totalEstimatedArs)}`,
    x: 350,
    y: Math.max(120, y - 16),
    size: 12,
    bold: true,
  });

  // Footer
  lines.push({
    text: 'Documento generado desde La Rueda 1975 — Management Hub (VEGEN Digital). Cantidades segun aprobacion gerencial.',
    x: 50,
    y: 52,
    size: 8,
  });

  // Build PDF content stream
  let stream = '0.1 0.12 0.14 RG 0.8 w 50 750 m 545 750 l S\n';
  stream += '0.85 0.87 0.9 RG 0.6 w 50 558 m 545 558 l S\n';
  for (const line of lines) {
    const fontKey = line.bold ? '/F2' : '/F1';
    stream += `BT ${fontKey} ${line.size} Tf ${line.x} ${line.y} Td ${toWinAnsiHex(line.text)} Tj ET\n`;
  }

  const objects: string[] = [];
  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  objects.push('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj');
  objects.push(
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj'
  );
  objects.push(
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >> endobj'
  );
  objects.push(
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >> endobj'
  );
  objects.push(`6 0 obj << /Length ${stream.length} >> stream\n${stream}endstream endobj`);

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += `${obj}\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadPurchaseOrderPdf(order: PurchaseOrder, supplier?: Supplier): void {
  const blob = buildPurchaseOrderPdfBlob(order, supplier);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${order.code}_${order.supplierName.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function buildSupplierShareMessage(order: PurchaseOrder): string {
  const itemsText = order.items
    .map((item) => `• ${item.productName}: ${item.approvedQty} ${item.unit}`)
    .join('\n');

  return [
    `Hola ${order.supplierName},`,
    `Desde *La Rueda 1975* enviamos la Orden de Compra *${order.code}* (aprobada por ${order.approvedByName}):`,
    '',
    itemsText,
    '',
    `Solicitudes de referencia: ${order.sourceRequestIds.join(', ')}`,
    'Por favor confirmar disponibilidad y horario de entrega en depósito.',
    `Saludos, ${order.createdByName} — Depósito y Compras La Rueda 1975.`,
  ].join('\n');
}

export function buildWhatsAppUrl(order: PurchaseOrder, supplier?: Supplier): string {
  const text = encodeURIComponent(buildSupplierShareMessage(order));
  const phone = supplier?.whatsapp?.replace(/\D/g, '') || '';
  return phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
}

export function buildMailtoUrl(order: PurchaseOrder, supplier?: Supplier): string {
  const subject = encodeURIComponent(`Orden de Compra ${order.code} — La Rueda 1975`);
  const body = encodeURIComponent(buildSupplierShareMessage(order));
  return `mailto:${supplier?.email || ''}?subject=${subject}&body=${body}`;
}
