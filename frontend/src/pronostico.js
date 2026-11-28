// Pronóstico simple de ventas: recta de tendencia (mínimos cuadrados) sobre los últimos meses completos.
// El rango es ± 1 error típico de los meses ya observados. Es una guía, no una promesa: se valida con la empresa.
const sumarMes = (mes, n) => {
  const [a, m] = mes.split("-").map(Number);
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
};

export function pronosticar(mensual, generado, horizonte = 3) {
  if (!mensual || mensual.length < 4) return null;
  // Si el corte cae a mitad de mes, ese último mes está incompleto: no se usa para ajustar la recta.
  const d = new Date(generado + "T12:00:00");
  const diasMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const parcial = d.getDate() < diasMes - 2;
  const base = parcial ? mensual.slice(0, -1) : mensual;
  if (base.length < 4) return null;
  const n = base.length;
  const y = base.map((m) => m.ingreso_cop);
  const xm = (n - 1) / 2;
  const ym = y.reduce((s, v) => s + v, 0) / n;
  let sxy = 0, sxx = 0;
  y.forEach((v, i) => ((sxy += (i - xm) * (v - ym)), (sxx += (i - xm) ** 2)));
  const pendiente = sxx ? sxy / sxx : 0;
  const origen = ym - pendiente * xm;
  const ajuste = (i) => Math.max(0, origen + pendiente * i);
  const rmse = Math.sqrt(y.reduce((s, v, i) => s + (v - ajuste(i)) ** 2, 0) / n);
  // Primer mes pronosticado: el siguiente al último mes completo (si el último está incompleto, se reemplaza por su pronóstico).
  const ultimoCompleto = base[base.length - 1].mes;
  const puntos = Array.from({ length: horizonte }, (_, k) => {
    const valor = Math.round(ajuste(n + k));
    return { mes: sumarMes(ultimoCompleto, k + 1), valor, min: Math.max(0, Math.round(valor - rmse)), max: Math.round(valor + rmse) };
  });
  const total = puntos.reduce((s, p) => s + p.valor, 0);
  return { puntos, base, parcial, pendiente, rmse, total, variacionMensualPct: ym ? (pendiente / ym) * 100 : 0 };
}
