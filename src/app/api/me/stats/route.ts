import { getUserStats } from "@/lib/places/profile-query";
import { getSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();

  if (!session?.user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const stats = await getUserStats(session.user.id);

  return Response.json(
    { stats },
    { headers: { "Cache-Control": "no-store" } },
  );
}
