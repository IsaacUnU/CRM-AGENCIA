export interface Linea {
  cantidad: number;
  coste_unit: number;
  precio_unit: number;
}

export function calcTotales(lineas: Linea[], iva_pct: number) {
  const subtotal    = lineas.reduce((a, l) => a + l.cantidad * l.precio_unit, 0);
  const coste_total = lineas.reduce((a, l) => a + l.cantidad * l.coste_unit,  0);
  const iva         = +(subtotal * (iva_pct / 100)).toFixed(2);
  const total       = +(subtotal + iva).toFixed(2);
  const beneficio   = +(subtotal - coste_total).toFixed(2);
  return {
    subtotal:    +subtotal.toFixed(2),
    iva,
    total,
    coste_total: +coste_total.toFixed(2),
    beneficio,
  };
}
