import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { tasks } from "@/lib/db/schema";
import { getOrCreateUser } from "@/lib/user-sync";
import { eq, and, gte, sql } from "drizzle-orm";
import { jsonResponse } from "@/lib/http";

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

    // Aggregate in SQL — don't ship a year of rows to JS
    const dayRows = await db
      .select({
        day: sql<string>`date_trunc('day', coalesce(${tasks.completedAt}, ${tasks.createdAt}))`.as("day"),
        count: sql<number>`count(*)`.as("count"),
      })
      .from(tasks)
      .where(
        and(
          eq(tasks.userId, dbUser.id),
          gte(sql`coalesce(${tasks.completedAt}, ${tasks.createdAt})`, oneYearAgo)
        )
      )
      .groupBy(sql`date_trunc('day', coalesce(${tasks.completedAt}, ${tasks.createdAt}))`);

    const dayCounts: Record<string, number> = {};
    for (const row of dayRows) {
      const day = new Date(row.day);
      day.setMinutes(day.getMinutes() - day.getTimezoneOffset());
      const key = day.toISOString().slice(0, 10);
      dayCounts[key] = Number(row.count);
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

    return jsonResponse({ weeks });
  } catch (error) {
    console.error("GET /api/analytics/heatmap error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
