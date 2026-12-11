/** Fiestas de fin de año: del 8/12 (se arma el arbolito) al 6/1 (Reyes), hora de Tucumán. */
export function esTemporadaFiestas(fecha = new Date()): boolean {
  const [mes, dia] = fecha
    .toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Tucuman' })
    .split('-')
    .slice(1)
    .map(Number);
  return (mes === 12 && dia >= 8) || (mes === 1 && dia <= 6);
}
