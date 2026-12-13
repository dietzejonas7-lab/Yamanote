/** Number formatting for the HUD (German decimal comma, real minus sign). */

export function formatDecimal(x: number, digits: number): string {
  const text = Math.abs(x).toFixed(digits).replace('.', ',');
  return x < 0 && Number(text.replace(',', '.')) !== 0 ? `−${text}` : text;
}

/** Distance in metres: whole metres far away, centimetres within 10 m. */
export function formatMetres(d: number): string {
  const a = Math.abs(d);
  if (a >= 100) return `${formatDecimal(d, 0)} m`;
  if (a >= 10) return `${formatDecimal(d, 1)} m`;
  return `${formatDecimal(d, 2)} m`;
}

/** Remaining distance to the stop; a negative value means the train is past it. */
export function formatToStop(d: number): string {
  return d >= 0 ? formatMetres(d) : `${formatMetres(-d)} zu weit`;
}

/** Stop position error of a standing train (s − stop). */
export function formatStopError(err: number): string {
  if (Math.abs(err) < 0.005) return 'genau am Halt';
  return err > 0 ? `${formatMetres(err)} zu weit` : `${formatMetres(-err)} zu kurz`;
}
