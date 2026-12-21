export type AuthDestination = "/login" | "/verify-email" | "/dashboard";

export function getAuthDestination(
  user: { emailVerified: boolean } | null
): AuthDestination {
  if (!user) {
    return "/login";
  }

  return user.emailVerified ? "/dashboard" : "/verify-email";
}
