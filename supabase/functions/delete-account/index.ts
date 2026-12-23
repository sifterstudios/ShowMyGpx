import { admin, serveForUser } from '../_shared/http.ts';

// Deletes the login, profile, routes and credits. Orders stay, without the user.
serveForUser(async (user) => {
  const { error } = await admin().auth.admin.deleteUser(user.id);
  if (error) throw error;
  return { deleted: true };
});
