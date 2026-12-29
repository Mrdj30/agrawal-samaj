import { redirect } from "next/navigation";

/**
 * Single-Owner admin mode:
 * "Roles & permissions" and secondary admin account creation are disabled.
 * The `role` column/field remains in the database so more admins can be added later.
 */
export default function RolesPermissionsDisabledPage() {
  redirect("/admin");
}
