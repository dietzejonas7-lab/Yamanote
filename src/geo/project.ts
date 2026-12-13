import { createEnuProjection } from './enu.ts';
import { ORIGIN } from './origin.ts';

/** The project-wide projection around ORIGIN (used by the data pipeline in tools/). */
export const projection = createEnuProjection(ORIGIN);
