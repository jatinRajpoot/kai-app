import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/user-sync";
import { eq, and, gte } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dbUser = await getOrCreateUser();
    if (!dbUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const now = new Date();
    const oneYearAgo = new Date(now);
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    oneYearAgo.setHours(0, 0, 0, 0);

    const userTasks = await db
      .select({
        completedAt: tasks.completedAt,
        createdAt: tasks.createdAt,
      })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, dbUser.id),
          gte(tasks.createdAt, oneYearAgo)
        )
      );

    const dayCounts: Record<string, number> = {};

    for (const task of userTasks) {
      const dateStr = task.completedAt
        ? new Date(task.completedAt).toISOString().slice(0, 10)
        : new Date(task.createdAt).toISOString().slice(0, 10);
      dayCounts[dateStr] = (dayCounts[dateStr] || 0) + 1;
    }

    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    const dayOfWeek = today.getDay();

    const weeks: number[][] = [];
    for (let w = 51; w >= 0; w--) {
      const week: number[] = [];
      for (let d = 0; d < 7; d++) {
        const cellDate = new Date(today);
        cellDate.setDate(today.getDate() - (w * 7 + (dayOfWeek - d)));
        if (cellDate < oneYearAgo || cellDate > now) {
          week.push(0);
          continue;
        }
        const key = cellDate.toISOString().slice(0, 10);
        const count = dayCounts[key] || 0;
        if (count === 0) week.push(0);
        else if (count <= 1) week.push(1);
        else if (count <= 3) week.push(2);
        else if (count <= 5) week.push(3);
        else week.push(4);
      }
      weeks.push(week);
    }

    return NextResponse.json({ weeks });
  } catch (error) {
    console.error("GET /api/analytics/heatmap error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
