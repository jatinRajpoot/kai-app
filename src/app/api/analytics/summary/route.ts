import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedApiUser } from "@/lib/auth-api";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const user = await getAuthenticatedApiUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const [stats] = await db
      .select({
        totalTasks: sql<number>`count(*)`,
        completedTasks: sql<number>`count(case when ${tasks.status} = 'done' then 1 end)`,
        todoTasks: sql<number>`count(case when ${tasks.status} = 'todo' then 1 end)`,
        inProgressTasks: sql<number>`count(case when ${tasks.status} = 'in_progress' then 1 end)`,
        urgentTasks: sql<number>`count(case when ${tasks.priority} = 'urgent' then 1 end)`,
        highTasks: sql<number>`count(case when ${tasks.priority} = 'high' then 1 end)`,
        overdueTasks: sql<number>`count(case when ${tasks.status} != 'done' and ${tasks.dueDate} < ${now} then 1 end)`,
      })
      .from(tasks)
      .where(eq(tasks.userId, user.id));

    const total = Number(stats?.totalTasks || 0);
    const completed = Number(stats?.completedTasks || 0);
    const completionRatePercent = total > 0 ? Math.round((completed / total) * 100) : 0;

    return NextResponse.json({
      totalTasks: total,
      completedTasks: completed,
      todoTasks: Number(stats?.todoTasks || 0),
      inProgressTasks: Number(stats?.inProgressTasks || 0),
      urgentTasks: Number(stats?.urgentTasks || 0),
      highTasks: Number(stats?.highTasks || 0),
      overdueTasks: Number(stats?.overdueTasks || 0),
      completionRatePercent: `${completionRatePercent}%`,
    });
  } catch (error) {
    console.error("GET /api/analytics/summary error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
