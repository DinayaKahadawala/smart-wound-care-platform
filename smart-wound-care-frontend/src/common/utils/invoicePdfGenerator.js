import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

/**
 * Generates and downloads a clean, professional medical invoice PDF
 * @param {Object} invoice - The invoice data object
 * @param {Array} payments - Optional array of payments recorded for this invoice
 * @param {String} generatedBy - Name of the staff member downloading/generating the invoice
 */
export function generateInvoicePdf(invoice, payments = [], generatedBy = 'Staff') {
  if (!invoice) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;

  // 1. TOP HEADER BAND
  doc.setFillColor(30, 58, 138); // Deep Medical Blue #1e3a8a
  doc.rect(0, 0, pageWidth, 24, 'F');

  // Clinic Logo & Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('GlobeCare Medical Center', margin, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text('Specialized Smart Wound Care & Tissue Healing Center', margin, 18);

  // Top Right Badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text('OFFICIAL MEDICAL INVOICE', pageWidth - margin, 14, { align: 'right' });

  // 2. CLINIC SUB-INFO BAR
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const clinicInfoText = `Hotline: +94 11 234 5678  |  Email: billing@globecare.lk`;
  doc.text(clinicInfoText, margin, 31);

  // Thin separator line
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(margin, 34, pageWidth - margin, 34);

  // 3. INVOICE META & PATIENT DETAILS (2-COLUMN CARDS)
  // Left Box: Invoice Meta
  const leftBoxX = margin;
  const topBoxesY = 38;
  const boxWidth = (pageWidth - (margin * 2) - 8) / 2;
  const boxHeight = 36;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(leftBoxX, topBoxesY, boxWidth, boxHeight, 2, 2, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(leftBoxX, topBoxesY, boxWidth, boxHeight, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('INVOICE DETAILS', leftBoxX + 4, topBoxesY + 6);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Invoice #: ${invoice.invoiceNumber || 'INV-PENDING'}`, leftBoxX + 4, topBoxesY + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Issue Date: ${invoice.issueDate || new Date().toISOString().split('T')[0]}`, leftBoxX + 4, topBoxesY + 19);
  doc.text(`Payment Due Date: ${invoice.dueDate || 'Upon Receipt'}`, leftBoxX + 4, topBoxesY + 25);

  const status = invoice.status || 'ISSUED';
  doc.setFont('helvetica', 'bold');
  if (status === 'PAID') {
    doc.setTextColor(5, 150, 105); // Green
  } else if (status === 'PARTIALLY_PAID') {
    doc.setTextColor(217, 119, 6); // Amber
  } else {
    doc.setTextColor(37, 99, 235); // Blue
  }
  doc.text(`Status: ${status.replace(/_/g, ' ')}`, leftBoxX + 4, topBoxesY + 31);

  // Right Box: Patient & Doctor Info
  const rightBoxX = leftBoxX + boxWidth + 8;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(rightBoxX, topBoxesY, boxWidth, boxHeight, 2, 2, 'F');
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(rightBoxX, topBoxesY, boxWidth, boxHeight, 2, 2, 'D');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('PATIENT & CLINICAL CARE', rightBoxX + 4, topBoxesY + 6);

  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Patient: ${invoice.patientName || 'Walk-in Patient'}`, rightBoxX + 4, topBoxesY + 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Contact: ${invoice.patientContact || '—'}`, rightBoxX + 4, topBoxesY + 19);
  doc.text(`Attending Doctor: ${invoice.doctorName || 'Assigned Specialist'}`, rightBoxX + 4, topBoxesY + 25);
  const refText = [
    invoice.serviceReference ? `Ref: ${invoice.serviceReference}` : '',
    invoice.visitId ? `Visit #${invoice.visitId}` : '',
    invoice.appointmentId ? `Appt #${invoice.appointmentId}` : '',
  ].filter(Boolean).join(' | ');
  const treatmentLine = `Care: ${invoice.treatmentType || 'General Wound Care'}${refText ? ' (' + refText + ')' : ''}`;
  doc.text(treatmentLine.substring(0, 52), rightBoxX + 4, topBoxesY + 31);

  // 4. ITEM DETAILS TABLE
  const tableStartY = topBoxesY + boxHeight + 8;

  const items = invoice.items && invoice.items.length > 0
    ? invoice.items
    : [
        {
          description: invoice.treatmentType || 'Specialized Wound Care Treatment & Dressing',
          quantity: 1,
          unitPrice: invoice.subtotal || invoice.totalAmount || 0,
          totalPrice: invoice.subtotal || invoice.totalAmount || 0,
        },
      ];

  const tableRows = items.map((item, index) => [
    (index + 1).toString(),
    item.description || 'Clinical Procedure / Dressing',
    (item.quantity || 1).toString(),
    Number(item.unitPrice || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    Number(item.totalPrice || (item.quantity * item.unitPrice) || 0).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  ]);

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: margin },
    head: [['#', 'Item Description & Clinical Consumables', 'Qty', 'Unit Price (Rs.)', 'Total (Rs.)']],
    body: tableRows,
    theme: 'striped',
    headStyles: {
      fillColor: [37, 99, 235], // #2563eb
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      halign: 'left',
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 'auto', halign: 'left' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 32, halign: 'right' },
      4: { cellWidth: 34, halign: 'right' },
    },
    styles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
      cellPadding: 3,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // 5. TOTALS & SUMMARY BOX
  const finalY = doc.lastAutoTable.finalY + 6;
  const summaryWidth = 75;
  const summaryX = pageWidth - margin - summaryWidth;

  const subtotal = Number(invoice.subtotal || 0);
  const discount = Number(invoice.discount || 0);
  const tax = Number(invoice.tax || 0);
  const totalAmount = Number(invoice.totalAmount || 0);
  const amountPaid = Number(invoice.amountPaid || 0);
  const balanceDue = Number(invoice.balanceDue ?? (totalAmount - amountPaid));

  let currentY = finalY;

  // Subtotal
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Subtotal:', summaryX, currentY);
  doc.setTextColor(15, 23, 42);
  doc.text(`Rs. ${subtotal.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`, pageWidth - margin, currentY, { align: 'right' });
  currentY += 5;

  // Discount (if any)
  if (discount > 0) {
    doc.setTextColor(220, 38, 38);
    doc.text('Discount:', summaryX, currentY);
    doc.text(`- Rs. ${discount.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`, pageWidth - margin, currentY, { align: 'right' });
    currentY += 5;
  }

  // Tax (if any)
  if (tax > 0) {
    doc.setTextColor(100, 116, 139);
    doc.text('Tax / VAT:', summaryX, currentY);
    doc.setTextColor(15, 23, 42);
    doc.text(`+ Rs. ${tax.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`, pageWidth - margin, currentY, { align: 'right' });
    currentY += 5;
  }

  // Separator
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.line(summaryX, currentY, pageWidth - margin, currentY);
  currentY += 5;

  // Grand Total Box
  doc.setFillColor(238, 242, 255);
  doc.rect(summaryX - 2, currentY - 4, summaryWidth + 2, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 58, 138);
  doc.text('Grand Total:', summaryX, currentY + 1.5);
  doc.text(`Rs. ${totalAmount.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`, pageWidth - margin, currentY + 1.5, { align: 'right' });
  currentY += 9;

  // Amount Paid
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(5, 150, 105);
  doc.text('Total Settled:', summaryX, currentY);
  doc.text(`Rs. ${amountPaid.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`, pageWidth - margin, currentY, { align: 'right' });
  currentY += 5;

  // Balance Due
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  if (balanceDue > 0) {
    doc.setTextColor(220, 38, 38); // Red
  } else {
    doc.setTextColor(100, 116, 139);
  }
  doc.text('Balance Due:', summaryX, currentY);
  doc.text(`Rs. ${balanceDue.toLocaleString('en-LK', { minimumFractionDigits: 2 })}`, pageWidth - margin, currentY, { align: 'right' });
  currentY += 8;

  // 6. PAYMENT HISTORY (IF ANY)
  if (payments && payments.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 58, 138);
    doc.text('Recorded Payment Settlements:', margin, currentY);
    currentY += 3;

    const paymentRows = payments.map((p) => [
      p.paymentDate ? new Date(p.paymentDate).toLocaleDateString() : 'Today',
      (p.paymentMethod || 'CASH').replace(/_/g, ' '),
      p.transactionReference || 'N/A',
      p.recordedByStaffName || 'Reception Desk',
      `Rs. ${Number(p.amount || 0).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`,
    ]);

    autoTable(doc, {
      startY: currentY,
      margin: { left: margin, right: margin },
      head: [['Date', 'Method', 'Reference #', 'Received By', 'Settled Amount']],
      body: paymentRows,
      theme: 'plain',
      headStyles: {
        fillColor: [241, 245, 249],
        textColor: [71, 85, 105],
        fontSize: 7.5,
        fontStyle: 'bold',
      },
      styles: {
        fontSize: 7.5,
        textColor: [51, 65, 85],
        cellPadding: 2,
      },
      columnStyles: {
        4: { halign: 'right', fontStyle: 'bold' },
      },
    });

    currentY = doc.lastAutoTable.finalY + 6;
  }

  // 7. FOOTER & COMPLIANCE NOTES
  const footerY = Math.max(currentY + 6, pageHeight - 20);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.4);
  doc.line(margin, footerY - 2, pageWidth - margin, footerY - 2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'This is a computer-generated medical invoice and official receipt. Certified by GlobeCare Medical Center.',
    pageWidth / 2,
    footerY + 3,
    { align: 'center' }
  );

  const timestamp = new Date().toLocaleString();
  doc.text(
    `Generated on: ${timestamp} | Authorized Staff: ${generatedBy}`,
    pageWidth / 2,
    footerY + 7,
    { align: 'center' }
  );

  // Save / Download PDF
  const filename = `${invoice.invoiceNumber || 'INVOICE'}_${invoice.patientName ? invoice.patientName.replace(/\s+/g, '_') : 'Patient'}.pdf`;
  doc.save(filename);
}
