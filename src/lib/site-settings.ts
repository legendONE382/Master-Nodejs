export const GLOBAL_COURSE_UNLOCK_SETTING = "all_courses_unlocked";

export function getConfiguredAdminEmail(): string | null {
  const email = process.env.SITE_ADMIN_EMAIL?.trim().toLowerCase();
  return email || null;
}

export function isConfiguredSiteAdmin(email: string): boolean {
  const adminEmail = getConfiguredAdminEmail();
  return adminEmail !== null && email.trim().toLowerCase() === adminEmail;
}
