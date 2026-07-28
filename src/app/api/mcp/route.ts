import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedApiUser } from "@/lib/auth-api";
import { db } from "@/lib/db";
import { tasks, projects } from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

// MCP Tools Definition Specification for ChatGPT Plugin
const MCP_TOOLS = [
  {
    name: "list_tasks",
    description: "Fetch tasks for the authenticated user in Kai. Supports optional filtering by status (todo, in_progress, done, cancelled), project ID, or priority.",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] },
        projectId: { type: "string", description: "Optional project UUID" },
        priority: { type: "string", enum: ["urgent", "high", "medium", "low", "none"] },
      },
    },
  },
  {
    name: "create_task",
    description: "Create a new task in Kai with title, optional description, priority, due date, and project association.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: { type: "string", description: "Task title" },
        description: { type: "string", description: "Detailed description" },
        status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"], default: "todo" },
        priority: { type: "string", enum: ["urgent", "high", "medium", "low", "none"], default: "none" },
        dueDate: { type: "string", description: "ISO 8601 date string (e.g. 2026-07-29)" },
        dueTime: { type: "string", description: "Time string (e.g. 14:00)" },
        projectId: { type: "string", description: "Project UUID" },
      },
    },
  },
  {
    name: "update_task",
    description: "Update an existing task in Kai (e.g., mark as done, change priority, update due date, edit title).",
    inputSchema: {
      type: "object",
      required: ["taskId"],
      properties: {
        taskId: { type: "string", description: "UUID of the task to update" },
        title: { type: "string" },
        description: { type: "string" },
        status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] },
        priority: { type: "string", enum: ["urgent", "high", "medium", "low", "none"] },
        dueDate: { type: "string", description: "ISO 8601 date string or null" },
        dueTime: { type: "string" },
        projectId: { type: "string" },
      },
    },
  },
  {
    name: "delete_task",
    description: "Delete a task by its ID.",
    inputSchema: {
      type: "object",
      required: ["taskId"],
      properties: {
        taskId: { type: "string", description: "UUID of the task to delete" },
      },
    },
  },
  {
    name: "list_projects",
    description: "Get all projects for the authenticated user, including task count statistics.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "create_project",
    description: "Create a new project in Kai to group tasks.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string", description: "Project name" },
        description: { type: "string", description: "Project description" },
        emoji: { type: "string", description: "Emoji icon representation" },
        color: { type: "string", description: "Hex color code" },
      },
    },
  },
  {
    name: "get_analytics_summary",
    description: "Get high-level productivity analytics, including total tasks, completed count, overdue tasks count, and completion rate.",
    inputSchema: { type: "object", properties: {} },
  },
];

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedApiUser(request);
  return NextResponse.json({
    name: "Kai Task & Project Manager MCP Server",
    version: "1.0.0",
    protocolVersion: "2024-11-05",
    authenticated: !!user,
    userId: user?.id || null,
    tools: MCP_TOOLS,
  });
}

export async function POST(request: NextRequest) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", error: { code: -32700, message: "Parse error: Invalid JSON" }, id: null },
      { status: 400 }
    );
  }

  const { method, params, id } = body || {};

  // Handle MCP Protocol requests during initialization & discovery without requiring auth
  if (method === "initialize" || !method) {
    return NextResponse.json({
      jsonrpc: "2.0",
      id: id ?? 1,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "Kai App MCP Server", version: "1.0.0" },
      },
    });
  }

  if (method === "tools/list") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id: id ?? 1,
      result: { tools: MCP_TOOLS },
    });
  }

  // Enforce authentication for tools/call execution
  const user = await getAuthenticatedApiUser(request);
  if (!user) {
    return NextResponse.json(
      { jsonrpc: "2.0", error: { code: -32001, message: "Unauthorized: Please log in via OAuth" }, id: id ?? 1 },
      { status: 401 }
    );
  }

  if (method === "tools/call") {
    const { name, arguments: args = {} } = params || {};

    try {
      if (name === "list_tasks") {
        const userTasks = await db
          .select({
            id: tasks.id,
            title: tasks.title,
            description: tasks.description,
            status: tasks.status,
            priority: tasks.priority,
            dueDate: tasks.dueDate,
            dueTime: tasks.dueTime,
            projectId: tasks.projectId,
            projectName: projects.name,
            createdAt: tasks.createdAt,
          })
          .from(tasks)
          .leftJoin(projects, eq(tasks.projectId, projects.id))
          .where(
            and(
              eq(tasks.userId, user.id),
              args.status ? eq(tasks.status, args.status) : undefined,
              args.projectId ? eq(tasks.projectId, args.projectId) : undefined,
              args.priority ? eq(tasks.priority, args.priority) : undefined
            )
          )
          .orderBy(desc(tasks.createdAt));

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: { content: [{ type: "text", text: JSON.stringify(userTasks, null, 2) }] },
        });
      }

      if (name === "create_task") {
        const [newTask] = await db
          .insert(tasks)
          .values({
            userId: user.id,
            title: args.title,
            description: args.description || null,
            status: args.status || "todo",
            priority: args.priority || "none",
            dueDate: args.dueDate ? new Date(args.dueDate) : null,
            dueTime: args.dueTime || null,
            projectId: args.projectId || null,
          })
          .returning();

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: { content: [{ type: "text", text: JSON.stringify(newTask, null, 2) }] },
        });
      }

      if (name === "update_task") {
        const updatePayload: Record<string, any> = { updatedAt: new Date() };
        if (args.title !== undefined) updatePayload.title = args.title;
        if (args.description !== undefined) updatePayload.description = args.description;
        if (args.status !== undefined) {
          updatePayload.status = args.status;
          updatePayload.completedAt = args.status === "done" ? new Date() : null;
        }
        if (args.priority !== undefined) updatePayload.priority = args.priority;
        if (args.dueDate !== undefined) updatePayload.dueDate = args.dueDate ? new Date(args.dueDate) : null;
        if (args.dueTime !== undefined) updatePayload.dueTime = args.dueTime;
        if (args.projectId !== undefined) updatePayload.projectId = args.projectId;

        const [updatedTask] = await db
          .update(tasks)
          .set(updatePayload)
          .where(and(eq(tasks.id, args.taskId), eq(tasks.userId, user.id)))
          .returning();

        if (!updatedTask) {
          return NextResponse.json({
            jsonrpc: "2.0",
            id: id ?? 1,
            error: { code: -32602, message: "Task not found or access denied" },
          });
        }

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: { content: [{ type: "text", text: JSON.stringify(updatedTask, null, 2) }] },
        });
      }

      if (name === "delete_task") {
        const [deleted] = await db
          .delete(tasks)
          .where(and(eq(tasks.id, args.taskId), eq(tasks.userId, user.id)))
          .returning({ id: tasks.id });

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: { content: [{ type: "text", text: JSON.stringify({ success: !!deleted, taskId: args.taskId }) }] },
        });
      }

      if (name === "list_projects") {
        const userProjects = await db
          .select({
            id: projects.id,
            name: projects.name,
            description: projects.description,
            emoji: projects.emoji,
            color: projects.color,
            taskCount: sql<number>`coalesce(count(${tasks.id}), 0)`.as("task_count"),
            completedTasks: sql<number>`coalesce(count(case when ${tasks.status} = 'done' then 1 end), 0)`.as("completed_tasks"),
          })
          .from(projects)
          .leftJoin(tasks, eq(projects.id, tasks.projectId))
          .where(eq(projects.userId, user.id))
          .groupBy(projects.id)
          .orderBy(desc(projects.createdAt));

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: { content: [{ type: "text", text: JSON.stringify(userProjects, null, 2) }] },
        });
      }

      if (name === "create_project") {
        const [newProject] = await db
          .insert(projects)
          .values({
            userId: user.id,
            name: args.name,
            description: args.description || null,
            emoji: args.emoji || null,
            color: args.color || null,
          })
          .returning();

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: { content: [{ type: "text", text: JSON.stringify(newProject, null, 2) }] },
        });
      }

      if (name === "get_analytics_summary") {
        const now = new Date();
        const [stats] = await db
          .select({
            totalTasks: sql<number>`count(*)`,
            completedTasks: sql<number>`count(case when ${tasks.status} = 'done' then 1 end)`,
            todoTasks: sql<number>`count(case when ${tasks.status} = 'todo' then 1 end)`,
            inProgressTasks: sql<number>`count(case when ${tasks.status} = 'in_progress' then 1 end)`,
            urgentTasks: sql<number>`count(case when ${tasks.priority} = 'urgent' then 1 end)`,
            overdueTasks: sql<number>`count(case when ${tasks.status} != 'done' and ${tasks.dueDate} < ${now} then 1 end)`,
          })
          .from(tasks)
          .where(eq(tasks.userId, user.id));

        const completionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0;

        return NextResponse.json({
          jsonrpc: "2.0",
          id: id ?? 1,
          result: {
            content: [{
              type: "text",
              text: JSON.stringify({ ...stats, completionRatePercent: `${completionRate}%` }, null, 2),
            }],
          },
        });
      }

      return NextResponse.json({
        jsonrpc: "2.0",
        id: id ?? 1,
        error: { code: -32601, message: `Method or tool '${name}' not found` },
      });
    } catch (err: any) {
      return NextResponse.json({
        jsonrpc: "2.0",
        id: id ?? 1,
        error: { code: -32603, message: err?.message || "Internal tool execution error" },
      });
    }
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id: id ?? 1,
    error: { code: -32601, message: `Unsupported method '${method}'` },
  });
}
