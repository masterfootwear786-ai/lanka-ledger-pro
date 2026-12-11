import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface SummaryReport {
  company: string;
  title: string;
  date: string;
  search: string;
  summary: string;
  columns: string[];
  rows: string[][];
}

export function summaryReportPdf(report: SummaryReport): Blob {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(report.company, 14, 18);
  doc.setFontSize(14);
  doc.text(report.title, 14, 28);
  doc.setFontSize(10);
  const meta = doc.splitTextToSize([report.date, report.summary, report.search ? `Search: ${report.search}` : ''].filter(Boolean).join('\n'), 180);
  doc.text(meta, 14, 37);
  autoTable(doc, {
    startY: 40 + meta.length * 5,
    head: [report.columns],
    body: report.rows.length ? report.rows : [['No records', ...report.columns.slice(1).map(() => '')]],
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 3, overflow: 'linebreak' },
    columnStyles: { [report.columns.length - 1]: { halign: 'right' } },
    margin: { bottom: 18 },
    didDrawPage: () => {
      doc.setFontSize(9);
      doc.text(`Page ${doc.getNumberOfPages()}`, 14, doc.internal.pageSize.getHeight() - 8);
    },
  });
  return doc.output('blob');
}

export function downloadSummaryPdf(report: SummaryReport, filename: string) {
  const blob = summaryReportPdf(report);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function printSummaryReport(report: SummaryReport): boolean {
  const popup = window.open('', '_blank');
  if (!popup) return false;
  const doc = popup.document;
  doc.title = report.title;
  const style = doc.createElement('style');
  style.textContent = '@page{size:A4;margin:12mm}body{font-family:Arial,sans-serif;font-size:12px}h1{font-size:22px}h2{font-size:18px}table{width:100%;border-collapse:collapse}th,td{border:1px solid;padding:8px;text-align:left;overflow-wrap:anywhere}th:last-child,td:last-child{text-align:right}thead{display:table-header-group}tr{break-inside:avoid}';
  doc.head.appendChild(style);
  for (const [tag, text] of [['h1', report.company], ['h2', report.title], ['p', report.date], ['p', report.summary], ['p', report.search ? `Search: ${report.search}` : '']]) {
    const element = doc.createElement(tag);
    element.textContent = text;
    doc.body.appendChild(element);
  }
  const table = doc.createElement('table');
  const head = table.createTHead().insertRow();
  report.columns.forEach(column => { const cell = doc.createElement('th'); cell.textContent = column; head.appendChild(cell); });
  const body = table.createTBody();
  (report.rows.length ? report.rows : [['No records']]).forEach(row => { const tr = body.insertRow(); row.forEach(value => { tr.insertCell().textContent = value; }); });
  doc.body.appendChild(table);
  popup.focus();
  popup.print();
  return true;
}