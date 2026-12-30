import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { formatDate, formatPeriod, placeOfSupply } from './invoiceApi';

// jsPDF's built-in fonts have no rupee sign, so amounts are written with "Rs." in the file.
const num = (v) => Number(v || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const rs = (v) => `Rs. ${num(v)}`;

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
const below100 = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim());
const words = (n) => {
  if (n === 0) return '';
  if (n >= 10000000) return `${words(Math.floor(n / 10000000))} Crore ${words(n % 10000000)}`.trim();
  if (n >= 100000) return `${words(Math.floor(n / 100000))} Lakh ${words(n % 100000)}`.trim();
  if (n >= 1000) return `${words(Math.floor(n / 1000))} Thousand ${words(n % 1000)}`.trim();
  if (n >= 100) return `${ONES[Math.floor(n / 100)]} Hundred ${words(n % 100)}`.trim();
  return below100(n);
};

export const amountInWords = (value) => {
  const paise = Math.round(Number(value || 0) * 100);
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return `Rupees ${words(rupees) || 'Zero'}${rest ? ` and ${below100(rest)} Paise` : ''} Only`;
};

const LEFT = 14;
const RIGHT = 196;

const block = (doc, text, x, y, width, size = 9, style = 'normal') => {
  doc.setFont('helvetica', style);
  doc.setFontSize(size);
  const lines = doc.splitTextToSize(String(text || ''), width);
  doc.text(lines, x, y);
  return y + lines.length * size * 0.42 + 0.8;
};

/** Draws the company logo at the top left, inside 45 x 18 mm. Returns the height used, 0 when there is none. */
const drawLogo = (doc, logo) => {
  if (!logo) return 0;
  try {
    const { width, height } = doc.getImageProperties(logo);
    const scale = Math.min(45 / width, 18 / height);
    doc.addImage(logo, 'PNG', LEFT, 10, width * scale, height * scale);
    return height * scale;
  } catch {
    return 0; // a picture that cannot be drawn must not stop the invoice from downloading
  }
};

/**
 * The page shared by invoices and credit / debit notes: title, seller, document details, buyer, the table of
 * services, the GST totals, the amount in words and the signature.
 */
const render = ({ title, invoice, details, rows, totals, totalLabel, notes }) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const igst = Number(totals.igst) > 0;
  const { seller, buyer } = invoice;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(title, RIGHT, 16, { align: 'right' });

  const logo = drawLogo(doc, invoice.logo);
  let y = block(doc, seller.name, LEFT, logo ? 10 + logo + 6 : 16, 110, 12, 'bold');
  y = block(doc, seller.address, LEFT, y, 100);
  y = block(doc, `GSTIN: ${seller.gstin || '(not filled in)'}`, LEFT, y, 100, 9, 'bold');

  let top = 23;
  details.forEach(([label, value]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`${label}:`, 128, top);
    doc.setFont('helvetica', 'bold');
    doc.text(String(value), RIGHT, top, { align: 'right' });
    top += 5;
  });

  y = Math.max(y, top) + 3;
  doc.setDrawColor(180);
  doc.line(LEFT, y, RIGHT, y);
  y += 6;
  y = block(doc, 'Billed To', LEFT, y, 180, 9, 'bold');
  y = block(doc, buyer.name, LEFT, y, 180, 10, 'bold');
  if (buyer.tradeName && buyer.tradeName !== buyer.name) y = block(doc, buyer.tradeName, LEFT, y, 180);
  if (buyer.address) y = block(doc, buyer.address, LEFT, y, 120);
  y = block(doc, `GSTIN: ${buyer.gstin || 'Unregistered'}${buyer.pan ? `    PAN: ${buyer.pan}` : ''}`, LEFT, y, 180);
  const contact = [buyer.phone, buyer.email].filter(Boolean).join('    ');
  if (contact) y = block(doc, contact, LEFT, y, 180);

  const tax = igst ? ['IGST'] : ['CGST', 'SGST'];
  const taxOf = (r) => (igst ? [num(r.igst)] : [num(r.cgst), num(r.sgst)]);
  const counted = rows.some((r) => r.count !== undefined);
  const firstNumber = 3;
  const columns = (counted ? 4 : 3) + tax.length;
  autoTable(doc, {
    startY: y + 3,
    head: [['#', 'Description of service', 'SAC', ...(counted ? ['Count'] : []), 'Taxable value', ...tax, 'Total']],
    body: rows.map((r, i) => [i + 1, r.description, invoice.sacCode || '-', ...(counted ? [r.count] : []),
      num(r.taxable), ...taxOf(r), num(r.total)]),
    foot: [['', 'Total', '', ...(counted ? [''] : []), num(totals.taxable), ...taxOf(totals), num(totals.total)]],
    styles: { fontSize: 8.5, cellPadding: 2 },
    headStyles: { fillColor: [15, 118, 110] },
    footStyles: { fillColor: [241, 245, 249], textColor: 20, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 'auto' },
      ...Object.fromEntries(Array.from({ length: columns }, (_, i) => [i + firstNumber, { halign: 'right' }])),
    },
    margin: { left: LEFT, right: 14 },
    // the headings and the totals line up with the numbers under and over them
    didParseCell: (cell) => {
      if (cell.column.index >= firstNumber) cell.cell.styles.halign = 'right';
    },
  });

  y = doc.lastAutoTable.finalY + 7;
  if (y > 245) {
    doc.addPage();
    y = 20;
  }
  const rate = Number(invoice.gstRate);
  const summary = [['Taxable value', totals.taxable],
    ...(igst ? [[`IGST @ ${rate}%`, totals.igst]]
      : [[`CGST @ ${rate / 2}%`, totals.cgst], [`SGST @ ${rate / 2}%`, totals.sgst]]),
    [totalLabel, totals.total]];
  summary.forEach(([label, value], i) => {
    doc.setFont('helvetica', i === summary.length - 1 ? 'bold' : 'normal');
    doc.setFontSize(i === summary.length - 1 ? 11 : 9);
    doc.text(label, 128, y);
    doc.text(rs(value), RIGHT, y, { align: 'right' });
    y += 6;
  });

  y = block(doc, `Amount in words: ${amountInWords(totals.total)}`, LEFT, y + 2, 180, 9, 'bold');
  notes.forEach((note) => { y = block(doc, note, LEFT, y + 2, 180); });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`For ${seller.name || ''}`, RIGHT, y + 12, { align: 'right' });
  doc.text('Authorised Signatory', RIGHT, y + 28, { align: 'right' });
  return doc;
};

const fileName = (number) => number.replace(/\//g, '-');

/** Builds the invoice as a PDF and saves it. A draft is clearly marked as not being a tax invoice. */
export const downloadInvoicePdf = (invoice) => {
  const doc = render({
    title: invoice.status === 'ISSUED' ? 'TAX INVOICE' : 'DRAFT - NOT A TAX INVOICE',
    invoice,
    details: [['Invoice No.', invoice.invoiceNumber || '(given when issued)'],
      ['Invoice Date', formatDate(invoice.invoiceDate)], ['Billing Period', formatPeriod(invoice.period)],
      ['Place of Supply', placeOfSupply(invoice.placeOfSupplyCode)], ['Reverse Charge', 'No']],
    rows: invoice.lines,
    totals: invoice.totals,
    totalLabel: 'Invoice total',
    notes: ['The charges on this invoice include GST and have already been collected. No payment is due.'],
  });
  doc.save(`invoice-${invoice.invoiceNumber ? fileName(invoice.invoiceNumber) : `draft-${invoice.id}`}.pdf`);
};

/** A credit or debit note of an invoice, as a PDF. */
export const downloadNotePdf = (note, invoice) => {
  const credit = note.type === 'CREDIT';
  const doc = render({
    title: credit ? 'CREDIT NOTE' : 'DEBIT NOTE',
    invoice,
    details: [['Note No.', note.noteNumber], ['Note Date', formatDate(note.noteDate)],
      ['Against Invoice', invoice.invoiceNumber], ['Invoice Date', formatDate(invoice.invoiceDate)],
      ['Place of Supply', placeOfSupply(invoice.placeOfSupplyCode)]],
    rows: [{ description: note.reason, taxable: note.taxable, cgst: note.cgst, sgst: note.sgst, igst: note.igst, total: note.total }],
    totals: note,
    totalLabel: credit ? 'Credit total' : 'Debit total',
    notes: [`This ${credit ? 'credit note reduces' : 'debit note adds to'} the amount of invoice ${invoice.invoiceNumber}.`,
      ...(note.walletReturned ? ['The amount has been returned to your wallet.'] : [])],
  });
  doc.save(`${credit ? 'credit' : 'debit'}-note-${fileName(note.noteNumber)}.pdf`);
};
