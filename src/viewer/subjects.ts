/** What the model viewer shows: one car, the first three cars coupled, or the cab. Pure, no DOM. */
import { CAR_LENGTH_M } from '../sim/e235.ts';
import { BODY_LENGTH_CAB_CAR_M, BODY_LENGTH_M, BODY_WIDTH_M, ROOF_TOP_M } from '../sim/e235Body.ts';
import { S209_BODY_LENGTH_M, S209_BODY_WIDTH_M, S209_CAR_LENGTH_M, S209_ROOF_TOP_M } from '../sim/s209.ts';
import { S209_MODELS } from '../train/s209Models.ts';
import { E235_CAB_MODEL, E235_CAB_CAR_E234_MODEL, E235_CAB_CAR_MODEL, E235_MOTOR_CAR_MODEL, E235_TRAILER_MODEL } from '../train/trainModel.ts';

export type SubjectName = 'kuha' | 'saha' | 'moha' | 'kuha234' | 'set' | 'cab' | 's209';

export const SUBJECTS: [SubjectName, string][] = [
  ['kuha', 'Wagen 11'],
  ['saha', 'Wagen 10'],
  ['moha', 'Wagen 9'],
  ['kuha234', 'Wagen 1'],
  ['set', 'Drei Wagen'],
  ['cab', 'Führerstand'],
  ['s209', '209-500'],
];

/** Car models of a subject with their offset along z (metres). */
export function subjectCars(subject: SubjectName): [string, number][] {
  switch (subject) {
    case 'kuha':
      return [[E235_CAB_CAR_MODEL, 0]];
    case 'saha':
      return [[E235_TRAILER_MODEL, 0]];
    case 'moha':
      return [[E235_MOTOR_CAR_MODEL, 0]];
    case 'kuha234':
      return [[E235_CAB_CAR_E234_MODEL, 0]];
    case 'set':
      return [
        [E235_CAB_CAR_MODEL, 0],
        [E235_TRAILER_MODEL, -CAR_LENGTH_M],
        [E235_MOTOR_CAR_MODEL, -2 * CAR_LENGTH_M],
      ];
    case 'cab':
      return [[E235_CAB_MODEL, 0]];
    case 's209':
      // Cars 1 · 2 · 3 of the Musashino set, cab at +z.
      return [
        [S209_MODELS.kuha209, 0],
        [S209_MODELS.moha209, -S209_CAR_LENGTH_M],
        [S209_MODELS.moha208, -2 * S209_CAR_LENGTH_M],
      ];
  }
}

export function parseSubject(value: string | null): SubjectName {
  const names: string[] = SUBJECTS.map(([name]) => name);
  return value !== null && names.includes(value) ? (value as SubjectName) : 'kuha';
}

function m(n: number): string {
  return n.toFixed(2).replace('.', ',');
}

/** Short German caption for the info line, with the body dimensions. */
export function subjectCaption(subject: SubjectName): string {
  const size = (length: number) => `Kasten ${m(length)} × ${m(BODY_WIDTH_M)} m, Dach ${m(ROOF_TOP_M)} m über SO`;
  switch (subject) {
    case 'kuha':
      return `クハE235 · Steuerwagen (Wagen 11, Spitze Innenring) · ${size(BODY_LENGTH_CAB_CAR_M)}`;
    case 'saha':
      return `サハE235 · Beiwagen (Wagen 10) · ${size(BODY_LENGTH_M)}`;
    case 'moha':
      return `モハE235 · Triebwagen (Wagen 9), Stromabnehmer gesenkt · ${size(BODY_LENGTH_M)}`;
    case 'kuha234':
      return `クハE234 · Steuerwagen (Wagen 1, Schluss Innenring) · ${size(BODY_LENGTH_CAB_CAR_M)}`;
    case 'set':
      return 'Wagen 11 · 10 · 9 (クハE235 + サハE235 + モハE235) · gekuppelt, 3 × 20 m';
    case 'cab':
      return 'Führerstand (Grundform nach TF3-Mod) · Fahrer links, Bildschirme noch dunkel';
    case 's209':
      return `209-500 Musashino-Linie · Wagen 1 · 2 · 3 (クハ209 + モハ209 + モハ208) · Kasten ${m(S209_BODY_LENGTH_M)} × ${m(S209_BODY_WIDTH_M)} m, Dach ${m(S209_ROOF_TOP_M)} m`;
  }
}
