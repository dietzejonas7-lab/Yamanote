/**
 * Everything inside the driver's cab: room, desk, cabinet, seat, fittings and
 * the master controller plate. Shared by the cab model seen from the
 * driver's seat (cab.ts) and the near model of the cab cars, where it shows
 * through the windscreen and the cab side windows (e235Cars.ts).
 */
import { addCabCabinet } from './cabCabinet.ts';
import { addMasterControllerPlate } from './cabController.ts';
import { addCabDesk } from './cabDesk.ts';
import { addCabFittings } from './cabFittings.ts';
import { addCabRoom, type CabFrame } from './cabRoom.ts';
import { addCabSeat } from './cabSeat.ts';
import type { Parts } from './parts.ts';

/** `outerX`: how far out the side window reveals reach (see addCabRoom). */
export function addCabInterior(parts: Parts, f: CabFrame, outerX?: number): void {
  addCabRoom(parts, f, outerX);
  addCabDesk(parts, f);
  addCabCabinet(parts, f);
  addCabSeat(parts, f);
  addCabFittings(parts, f);
  addMasterControllerPlate(parts, f);
}
