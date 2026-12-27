const PORTAL_PREFIXES = ['/citizen-dashboard', '/report', '/track', '/leaderboard', '/dashboard', '/dept-dashboard'];

/** Pages rendered inside a portal frame, which bring their own navigation. */
export function isPortalPath(pathname: string): boolean {
  return PORTAL_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
