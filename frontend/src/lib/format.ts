export const eur = (n: number | string | null | undefined) =>
  new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);

export const fmtDate = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString('es-ES') : '';

export const fmtDateTime = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString('es-ES') : '';
