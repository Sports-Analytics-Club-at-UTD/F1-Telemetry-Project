export type Constructor = {
  rank: number
  name: string
  points: number
  wins: number
  eloRating: number
  change: number
}

export type EloDriver = {
  rank: number
  name: string
  team: string
  teamColor: string
  rating: number
  change: number
}

export type EloHistoryPoint = { race: string; rating: number }

export type Circuit = {
  id: string
  name: string
  fullName: string
  nextRace: string
  length: string
  turns: number
  lapRecord: string
  drsZones: number
  grip: number
  trackTemp: number
  rubberBuildup: string
  corners: Array<{ num: number; name: string; type: string; apexSpeed: string; difficulty: string }>
  weather: Array<{ session: string; icon: string; temp: string }>
}

export type PerformanceSummary = {
  avgLapTime: string
  avgLapDelta: string
  topSpeed: string
  topSpeedDelta: string
  overtakes: number
  overtakesNote: string
  consistency: string
  consistencyDelta: string
}

export type LapBucket = { bucket: string; count: number }
export type TelemetryCard = { label: string; icon: string; value: string; delta: string; deltaPositive: boolean }
export type TeamTrackPerf = { team: string; circuit: string; avgPos: string; lapTimeDelta: string; positive: boolean }
export type WeatherDriver = { name: string; drySkill: number; wetSkill: number; rainWins: number; wetCrashes: number }
export type ReliabilityTeam = { name: string; dnfRate: string; failures: number; completion: string; rating: string }