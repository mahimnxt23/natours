/**
 * Turns a scroll position into a fractional scene index: 0 at the centre of the
 * first section, 1 at the second, 1.5 halfway between the second and third.
 */
export function journeyPosition(viewCentre: number, centres: readonly number[]): number {
	const last = centres.length - 1;
	if (last < 1 || viewCentre <= centres[0]) return 0;
	if (viewCentre >= centres[last]) return last;

	const next = centres.findIndex((centre) => centre > viewCentre);
	const from = centres[next - 1];
	return next - 1 + (viewCentre - from) / (centres[next] - from);
}
