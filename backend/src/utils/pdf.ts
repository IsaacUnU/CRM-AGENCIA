import PDFDocument from 'pdfkit';
import type { Writable } from 'node:stream';

const EUR = (n: number) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);

function header(doc: PDFKit.PDFDocument, titulo: string, numero: number, fecha: string | Date, cfg: Record<string,string>) {
  doc.fontSize(20).fillColor('#111').text(cfg.empresa_nombre ?? 'Mi Agencia Web', 40, 40);
  doc.fontSize(10).fillColor('#555')
    .text(cfg.empresa_direccion ?? '', 40, 64)
    .text(cfg.empresa_cif ? `CIF: ${cfg.empresa_cif}` : '', 40, 78);
  doc.fontSize(24).fillColor('#111').text(titulo, 400, 40, { align: 'right', width: 160 });
  doc.fontSize(10).fillColor('#555')
    .text(`Nº ${String(numero).padStart(5,'0')}`, 400, 70, { align: 'right', width: 160 })
    .text(`Fecha: ${new Date(fecha).toLocaleDateString('es-ES')}`, 400, 84, { align: 'right', width: 160 });
  doc.moveTo(40, 110).lineTo(560, 110).strokeColor('#ddd').stroke();
}

function cliente(doc: PDFKit.PDFDocument, c: any, y: number) {
  doc.fontSize(11).fillColor('#111').text('Cliente:', 40, y);
  doc.fontSize(10).fillColor('#333')
    .text(c.nombre_negocio ?? '', 40, y + 16)
    .text(c.persona_contacto ?? '', 40, y + 30)
    .text([c.direccion, c.ciudad].filter(Boolean).join(', '), 40, y + 44)
    .text(c.cliente_email ?? '', 40, y + 58);
}

function tablaLineas(doc: PDFKit.PDFDocument, lineas: any[], yStart: number) {
  let y = yStart;
  doc.fontSize(10).fillColor('#fff').rect(40, y, 520, 22).fill('#111').fillColor('#fff');
  doc.text('Servicio', 50, y + 7);
  doc.text('Cant.',     360, y + 7);
  doc.text('Precio',    420, y + 7);
  doc.text('Total',     500, y + 7, { width: 50, align: 'right' });
  y += 28;
  doc.fillColor('#111');
  for (const l of lineas) {
    const total = l.cantidad * l.precio_unit;
    doc.fontSize(10).text(l.nombre, 50, y, { width: 300 });
    doc.text(String(l.cantidad),    360, y);
    doc.text(EUR(l.precio_unit),    420, y);
    doc.text(EUR(total),            500, y, { width: 50, align: 'right' });
    y += 20;
    doc.moveTo(40, y - 4).lineTo(560, y - 4).strokeColor('#eee').stroke();
  }
  return y;
}

function totales(doc: PDFKit.PDFDocument, p: any, y: number) {
  const x = 380;
  doc.fontSize(10).fillColor('#333');
  doc.text('Subtotal:', x, y);     doc.text(EUR(p.subtotal), 480, y, { width: 80, align: 'right' });
  doc.text(`IVA (${p.iva_pct}%):`, x, y + 16); doc.text(EUR(p.iva), 480, y + 16, { width: 80, align: 'right' });
  doc.fontSize(12).fillColor('#111').text('TOTAL:', x, y + 36).text(EUR(p.total), 480, y + 36, { width: 80, align: 'right' });
}

export function generarPresupuestoPDF(stream: Writable, p: any, lineas: any[], cfg: Record<string,string>) {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  doc.pipe(stream);
  header(doc, 'PRESUPUESTO', p.numero, p.fecha, cfg);
  cliente(doc, p, 130);
  const y = tablaLineas(doc, lineas, 220);
  totales(doc, p, y + 20);
  if (p.notas) doc.fontSize(9).fillColor('#555').text(`Notas: ${p.notas}`, 40, y + 100, { width: 520 });
  doc.fontSize(8).fillColor('#888').text('Gracias por su confianza.', 40, 780, { align: 'center', width: 520 });
  doc.end();
}

export function generarFacturaPDF(stream: Writable, f: any, lineas: any[], cfg: Record<string,string>) {
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  doc.pipe(stream);
  header(doc, 'FACTURA', f.numero, f.fecha, cfg);
  cliente(doc, f, 130);
  const y = tablaLineas(doc, lineas, 220);
  totales(doc, f, y + 20);
  doc.fontSize(8).fillColor('#888').text('Gracias por su confianza.', 40, 780, { align: 'center', width: 520 });
  doc.end();
}
