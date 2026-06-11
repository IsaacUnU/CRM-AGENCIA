const colors: Record<string, string> = {
  lead:          'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  contactado:    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  reunion:       'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  presupuesto:   'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  negociacion:   'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
  cliente:       'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  finalizado:    'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',

  borrador:      'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
  enviado:       'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  aceptado:      'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  rechazado:     'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',

  pendiente:     'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  diseno:        'bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300',
  desarrollo:    'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  revision:      'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  entregado:     'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',

  pagada:        'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  vencida:       'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300',
  anulada:       'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
};

const labels: Record<string, string> = {
  reunion: 'Reunión',
  diseno: 'Diseño',
  revision: 'Revisión',
};

export default function EstadoBadge({ value }: { value: string }) {
  return (
    <span className={`badge ${colors[value] ?? 'bg-slate-100 text-slate-700'}`}>
      {labels[value] ?? value.charAt(0).toUpperCase() + value.slice(1)}
    </span>
  );
}
