/** What the model viewer shows: one car or a coupled pair. Pure, no DOM. */
import { CAR_LENGTH_M } from '../sim/e235.ts';
import { BODY_LENGTH_CAB_CAR_M, BODY_LENGTH_M, BODY_WIDTH_M, ROOF_TOP_M } from '../sim/e235Body.ts';
import { E235_CAB_CAR_MODEL, E235_MOTOR_CAR_MODEL } from '../train/trainModel.ts';

export type SubjectName = 'kuha' | 'moha' | 'pair';

export const SUBJECTS: [SubjectName, string][] = [
  ['kuha', 'Steuerwagen'],
  ['moha', 'Mittelwagen'],
  ['pair', 'Zwei Wagen'],
];

/** Car models of a subject with their offset along z (metres). */
export function subjectCars(subject: SubjectName): [string, number][] {
  switch (subject) {
    case 'kuha':
      return [[E235_CAB_CAR_MODEL, 0]];
    case 'moha':
      return [[E235_MOTOR_CAR_MODEL, 0]];
    case 'pair':
      return [
        [E235_CAB_CAR_MODEL, 0],
        [E235_MOTOR_CAR_MODEL, -CAR_LENGTH_M],
      ];
  }
}

export function parseSubject(value: string | null): SubjectName {
  return value === 'moha' || value === 'pair' ? value : 'kuha';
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
    case 'moha':
      return `モハE235 · Triebwagen, Stromabnehmer gesenkt · ${size(BODY_LENGTH_M)}`;
    case 'pair':
      return 'クハE235 + モハE235 · gekuppelt, 2 × 20 m';
  }
}
