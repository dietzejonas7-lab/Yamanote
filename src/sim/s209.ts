/**
 * Series 209-500 (209系500番台), Musashino Line eight-car set, for the model
 * generator (tools/model/s209/). Metres; heights above the top of rail.
 * Sources: ja.wikipedia „JR東日本209系電車“ (主要諸元, section 500番台; read
 * 18.12.2026) and the user's mod screenshots (18.12.2026, viewed and
 * measured only). Status of every value: docs/S209_DIMENSIONS.md.
 *
 * No Three.js imports here (src/sim must stay engine-free).
 */

/** 全長 of every car, cab cars included (ja: 先頭車の全長・車体長を中間車と統一). */
export const S209_CAR_LENGTH_M = 20.0;
/** 車体長 of every car. */
export const S209_BODY_LENGTH_M = 19.5;
export const S209_END_GAP_M = (S209_CAR_LENGTH_M - S209_BODY_LENGTH_M) / 2;
/** 車体幅 (拡幅車体); 全幅 over the gutters 2,966 mm. */
export const S209_BODY_WIDTH_M = 2.95;
export const S209_GUTTER_PROUD_M = (2.966 - S209_BODY_WIDTH_M) / 2;
/** 屋根高さ, 床面高さ (series-wide rows of the table). */
export const S209_ROOF_TOP_M = 3.67;
export const S209_FLOOR_HEIGHT_M = 1.18;
/** 台車中心間距離 (500番台), 固定軸距. */
export const S209_BOGIE_CENTRES_M = 13.8;
export const S209_WHEELBASE_M = 2.1;

// PLACEHOLDER(s209-body): measured on the mod side views (±3 cm; vertical
// scale from the door leaves = 1.85 m above the floor): lower edge of the
// body side, where the roof arc would meet the side (the side is vertical up
// to the gutter at ≈ 3.40 m), roof corner radius.
export const S209_BODY_BOTTOM_M = 0.96;
export const S209_ROOF_EDGE_M = 3.49;
export const S209_ROOF_FILLET_M = 0.1;

/** Passenger doors: 4 per side (all cars); pitch and height series-wide (ja 開発の経緯, 構造). */
export const S209_DOOR_PITCH_M = 4.94;
export const S209_DOOR_HEIGHT_M = 1.85;
// PLACEHOLDER(s209-side): first door centre from the body end as on the
// E231/E235 (2.34 m; the mod gives 2.44 ± 0.1); visible width of both
// leaves (mod ≈ 1.33–1.39); window in each leaf (mod).
export const S209_DOOR_FIRST_CENTRE_M = 2.34;
export const S209_DOOR_LEAVES_WIDTH_M = 1.34;
export const S209_DOOR_WINDOW_WIDTH_M = 0.4;
export const S209_DOOR_WINDOW_OFFSET_M = 0.34;
/**
 * Cab car: the door nearest the cab stands closer to the next one, because
 * the cab car is no longer than the middle cars (ja: only that bay has six
 * seats). PLACEHOLDER(s209-side): centre from the rear body end, mod 16.6 ± 0.1.
 */
export const S209_CAB_FRONT_DOOR_CENTRE_M = 16.6;

/** Side windows: height 960 mm (ja: 天地960 mm); bottom after the mod (2.00 ± 0.02). */
export const S209_WINDOW_BOTTOM_M = 2.0;
export const S209_WINDOW_TOP_M = 2.96;
// PLACEHOLDER(s209-side): widths after the mod: between two doors (seven
// seats), the cab car's six-seat bay, the small window at each car end
// (from 0.25 m), the mullion of the lowering panel (≈ 30 % of the width
// from the end of the window towards +z), corner radius.
export const S209_WINDOW_WIDTH_M = 1.92;
export const S209_SIX_SEAT_WINDOW_WIDTH_M = 1.4;
export const S209_END_WINDOW_M: readonly [number, number] = [0.25, 0.96];
export const S209_MULLION_SHARE = 0.3;
export const S209_WINDOW_CORNER_M = 0.07;

// PLACEHOLDER(s209-livery): Musashino Line stripes (ja: オレンジ+白+茶, the
// front orange only), heights measured on the mod side views (±2 cm).
export const S209_TOP_STRIPE_M: readonly [number, number] = [3.2, 3.36];
export const S209_MAROON_M: readonly [number, number] = [1.43, 1.55];
export const S209_WHITE_LINE_M: readonly [number, number] = [1.55, 1.59];
export const S209_ORANGE_M: readonly [number, number] = [1.59, 1.85];
/** Side destination display in the top stripe over the middle of the car (mod): width, bottom, top. */
export const S209_SIDE_DISPLAY_M: readonly [number, number, number] = [0.62, 3.17, 3.34];

// PLACEHOLDER(s209-cab-side): crew door after the mod (±3 cm): from the
// front face (at the side), bottom, top; its window; the white FRP front
// reaches this far back along the side (at its bottom and top).
export const S209_CREW_DOOR_FROM_FRONT_M: readonly [number, number] = [0.6, 1.3];
export const S209_CREW_DOOR_M: readonly [number, number] = [1.15, 3.09];
export const S209_CREW_WINDOW_M = { width: 0.4, bottom: 2.11, top: 2.91 };

/** Car types of the Musashino set and their order from car 1 (ja 500番台, 8両編成). */
export type S209CarType = 'kuha209' | 'moha209' | 'moha208' | 'saha209' | 'kuha208';
export const S209_FORMATION: readonly S209CarType[] = ['kuha209', 'moha209', 'moha208', 'saha209', 'saha209', 'moha209', 'moha208', 'kuha208'];
export const S209_SET_LENGTH_M = S209_FORMATION.length * S209_CAR_LENGTH_M;
