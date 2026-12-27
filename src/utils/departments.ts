/** Department codes exactly as the backend stores them, with their translation keys. */
export const DEPARTMENTS = [
  { code: 'pwd', labelKey: 'pwd_dept' },
  { code: 'sanitation', labelKey: 'sanitation_dept' },
  { code: 'bses', labelKey: 'bses_dept' },
  { code: 'djb', labelKey: 'djb_dept' },
  { code: 'traffic_police', labelKey: 'traffic_police_dept' },
  { code: 'forest_dept', labelKey: 'forest_dept' },
  { code: 'fire_services', labelKey: 'fire_services_dept' },
  { code: 'administration', labelKey: 'administration_dept' },
] as const;

export type DepartmentCode = (typeof DEPARTMENTS)[number]['code'];

/** Older rows and accounts may still use these names. */
const ALIASES: Record<string, DepartmentCode> = {
  road: 'pwd',
  roads: 'pwd',
  electric: 'bses',
  electrical: 'bses',
  water: 'djb',
  traffic: 'traffic_police',
  forest: 'forest_dept',
  fire: 'fire_services',
  admin: 'administration',
};

export function normalizeDepartment(value?: string | null): string {
  const key = String(value || '').toLowerCase().trim();
  return ALIASES[key] || key;
}

export function departmentLabel(value: string | null | undefined, t: (key: string) => string): string {
  const code = normalizeDepartment(value);
  const match = DEPARTMENTS.find((department) => department.code === code);
  return match ? t(match.labelKey) : code.replace(/_/g, ' ');
}
