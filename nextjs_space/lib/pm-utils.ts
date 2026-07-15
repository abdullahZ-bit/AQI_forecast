/**
 * Browser-safe helpers (no Node `fs`/`path`) so they can be imported from
 * client components. Keep anything that touches the model file itself in
 * lib/xgboost-inference.ts (server-only).
 */

// The model's `station_id` feature was trained only on 222 U.S. EPA monitoring
// stations (see data/station_data.json). It has never seen any Pakistani
// location, so there is no valid categorical code to represent one. Rather
// than pass an unseen category (which XGBoost would treat as missing and
// route unpredictably), we pass a fixed, valid, in-training-set station code
// for every prediction. This keeps the model numerically stable, but it means
// the "station" component of every prediction is a stand-in, not a real
// signal for the city the user actually picked. The pollutant + date inputs
// still drive most of the tree splits and remain meaningful. Fix this
// properly by retraining on real Pakistani station data.
export const DEFAULT_STATION_CODE = 0
export const DEFAULT_STATION_LABEL = 'Reference station (model has no Pakistan-trained data)'

// --- PM2.5 / PM10 (display-only) ---
// The XGBoost model has no input slot for PM2.5 or PM10 — it cannot use them,
// and nothing below feeds into `predict()`. What we CAN do honestly is
// compute their own official EPA sub-index from standard breakpoint tables,
// independent of the model, and show it next to (not blended into) the
// model's predicted AQI.
const PM25_BREAKPOINTS: [number, number, number, number][] = [
  [0.0, 9.0, 0, 50],
  [9.1, 35.4, 51, 100],
  [35.5, 55.4, 101, 150],
  [55.5, 125.4, 151, 200],
  [125.5, 225.4, 201, 300],
  [225.5, 325.4, 301, 500],
]

const PM10_BREAKPOINTS: [number, number, number, number][] = [
  [0, 54, 0, 50],
  [55, 154, 51, 100],
  [155, 254, 101, 150],
  [255, 354, 151, 200],
  [355, 424, 201, 300],
  [425, 604, 301, 500],
]

function epaSubIndex(conc: number, table: [number, number, number, number][]): number {
  if (!conc || conc <= 0) return 0
  for (const [bpLo, bpHi, aqiLo, aqiHi] of table) {
    if (conc >= bpLo && conc <= bpHi) {
      return Math.round(((aqiHi - aqiLo) / (bpHi - bpLo)) * (conc - bpLo) + aqiLo)
    }
  }
  return 500 // above top breakpoint, cap display
}

export function getPm25SubIndex(pm25: number): number {
  return epaSubIndex(pm25, PM25_BREAKPOINTS)
}

export function getPm10SubIndex(pm10: number): number {
  return epaSubIndex(pm10, PM10_BREAKPOINTS)
}
