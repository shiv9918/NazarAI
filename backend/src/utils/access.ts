// Rules for who may create which account and who may read which report.
import { createHash, timingSafeEqual } from 'node:crypto';
import type { UserRole } from '../types/auth';
import { normalizeDepartment } from './reportAssignment';

// Compare two secrets without revealing, through timing, how much of them matched.
export function sameSecret(a: string, b: string) {
  const digest = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(digest(a), digest(b));
}

// Anyone may sign up as a citizen. Staff accounts need the code the team shares privately,
// and cannot be created at all while no code is configured.
export function canSignUpAs(role: UserRole, givenCode: string | null | undefined, staffCode: string | undefined) {
  if (role === 'citizen') return true;
  return Boolean(staffCode && givenCode && sameSecret(givenCode, staffCode));
}

// Citizens see their own reports, officers see their department's, city staff see all.
export function canReadReport(
  user: { id: string; role: UserRole; department: string | null },
  report: { citizen_id: string | null; department: string | null }
) {
  if (user.role === 'admin' || user.role === 'municipal') return true;
  if (user.role === 'citizen') return report.citizen_id === user.id;
  const department = normalizeDepartment(user.department);
  return Boolean(department) && department === normalizeDepartment(report.department);
}
