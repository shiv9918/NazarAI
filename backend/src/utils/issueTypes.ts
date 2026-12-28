// The one list of issue types that photos are classified into and reports are saved
// under, plus the spellings that citizens and the AI may use for them.
export const ISSUE_TYPES = [
  'pothole',
  'garbage_overflow',
  'illegal_dumping',
  'broken_streetlight',
  'hanging_wire',
  'water_leakage',
  'traffic_signal',
  'fallen_tree',
  'fire',
  'park_broken_equipment',
  'public_bench_broken',
] as const;

export type IssueType = (typeof ISSUE_TYPES)[number];

const ALIASES: Record<string, IssueType> = {
  garbage: 'garbage_overflow',
  trash: 'garbage_overflow',
  litter: 'garbage_overflow',
  illegal_dump: 'illegal_dumping',
  dump: 'illegal_dumping',
  debris: 'illegal_dumping',
  streetlight: 'broken_streetlight',
  street_light: 'broken_streetlight',
  light_outage: 'broken_streetlight',
  loose_wire: 'hanging_wire',
  water_leak: 'water_leakage',
  waterlogging: 'water_leakage',
  pipe_burst: 'water_leakage',
  sewage_leak: 'water_leakage',
  road_damage: 'pothole',
  road_crack: 'pothole',
  tree_gira: 'fallen_tree',
  tree: 'fallen_tree',
};

// Whole words only: "nal" (tap) must not match inside "signal".
// Specific phrases come first, so "tree fell on the water tank" is a tree, not a leak.
const TEXT_HINTS: [IssueType, RegExp][] = [
  ['traffic_signal', /\b(traffic (light|signal)s?|signal (is )?(broken|not working|kharab))\b/],
  ['hanging_wire', /\b((hanging|loose|fallen|electric) wires?|wires? (is )?(down|hanging)|bijli (ka |ki )?taar)\b/],
  ['fallen_tree', /\b((fallen|uprooted) trees?|trees? (has |is )?(fallen|fell|down|gira)|ped gira)\b/],
  ['public_bench_broken', /\b((broken|damaged) (park )?bench|bench (is )?broken)\b/],
  ['park_broken_equipment', /\b((broken|damaged) (swing|slide)|park equipment|play equipment)\b/],
  ['broken_streetlight', /\b(street ?lights?|lights? (is |are )?(not working|out)|light outage|bijli)\b/],
  ['illegal_dumping', /\b(illegal dump(ing)?|dumping|debris|construction waste|malba)\b/],
  ['pothole', /\b(pot ?holes?|gaddha|gadda|road (crack|damage)|sadak)\b/],
  ['garbage_overflow', /\b(garbage|trash|waste|litter|kachra|dustbin)\b/],
  ['water_leakage', /\b(water|leak(age|ing|s)?|pipe(line)?s?|drain(age)?|sewage|sewer|paa?ni|nal)\b/],
  ['fire', /\b(fire|flames?|smoke|aag)\b/],
];

// Guess the issue type from a citizen's message (English or Hinglish), or null if nothing fits.
export function inferIssueTypeFromText(text?: string | null): IssueType | null {
  const value = (text || '').toLowerCase().replace(/[_\s]+/g, ' ');
  return TEXT_HINTS.find(([, pattern]) => pattern.test(value))?.[0] ?? null;
}

// Turn any spelling of an issue type into the one we store, or null if it is not one of ours.
export function normalizeIssueType(raw: unknown): IssueType | null {
  if (typeof raw !== 'string') return null;
  const key = raw.toLowerCase().trim().replace(/[^a-z]+/g, '_').replace(/^_+|_+$/g, '');
  if (!key || key === 'unknown') return null;
  if ((ISSUE_TYPES as readonly string[]).includes(key)) return key as IssueType;
  return ALIASES[key] ?? inferIssueTypeFromText(key);
}
