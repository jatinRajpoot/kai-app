import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const clerkDomain = process.env.NEXT_PUBLIC_CLERK_DOMAIN || "proper-asp-47.clerk.accounts.dev";
  const appDomain = "https://kai-app-42733239266.asia-south2.run.app";

  const openApiSpec = {
    openapi: "3.0.3",
    info: {
      title: "Kai Task & Project Manager API",
      description: "Allows ChatGPT to read, create, update, delete, and manage tasks, due dates, projects, and productivity analytics in Kai.",
      version: "1.0.0",
    },
    servers: [
      {
        url: appDomain,
        description: "Google Cloud Run Production Server",
      },
    ],
    components: {
      securitySchemes: {
        kaiOAuth: {
          type: "oauth2",
          description: "Kai Built-in OAuth 2.0 Authorization Code Flow",
          flows: {
            authorizationCode: {
              authorizationUrl: `${appDomain}/api/oauth/authorize`,
              tokenUrl: `${appDomain}/api/oauth/token`,
              scopes: {
                openid: "OpenID authentication",
                profile: "User profile information",
                email: "User email address",
              },
            },
          },
        },
      },
    },
    security: [
      {
        kaiOAuth: ["openid", "profile", "email"],
      },
    ],
    paths: {
      "/api/tasks": {
        get: {
          summary: "List tasks",
          description: "Get list of tasks for the user with optional filters.",
          operationId: "listTasks",
          parameters: [
            { name: "status", in: "query", schema: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] } },
            { name: "priority", in: "query", schema: { type: "string", enum: ["urgent", "high", "medium", "low", "none"] } },
            { name: "projectId", in: "query", schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "List of user tasks" },
            "401": { description: "Unauthorized" },
          },
        },
        post: {
          summary: "Create a new task",
          description: "Create a new task with title, priority, due date, and project.",
          operationId: "createTask",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["title"],
                  properties: {
                    title: { type: "string" },
                    description: { type: "string" },
                    status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] },
                    priority: { type: "string", enum: ["urgent", "high", "medium", "low", "none"] },
                    dueDate: { type: "string", format: "date-time" },
                    dueTime: { type: "string" },
                    projectId: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Task created successfully" },
            "400": { description: "Validation error" },
          },
        },
      },
      "/api/tasks/{taskId}": {
        get: {
          summary: "Get task details",
          operationId: "getTaskDetails",
          parameters: [
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Task details" },
            "404": { description: "Task not found" },
          },
        },
        patch: {
          summary: "Update task",
          description: "Update task status, due date, title, or priority.",
          operationId: "updateTask",
          parameters: [
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    title: { type: "string" },
                    description: { type: "string" },
                    status: { type: "string", enum: ["todo", "in_progress", "done", "cancelled"] },
                    priority: { type: "string", enum: ["urgent", "high", "medium", "low", "none"] },
                    dueDate: { type: "string", format: "date-time" },
                    dueTime: { type: "string" },
                    projectId: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Updated task details" },
          },
        },
        delete: {
          summary: "Delete task",
          operationId: "deleteTask",
          parameters: [
            { name: "taskId", in: "path", required: true, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Task deleted successfully" },
          },
        },
      },
      "/api/projects": {
        get: {
          summary: "List projects",
          operationId: "listProjects",
          responses: {
            "200": { description: "List of user projects" },
          },
        },
        post: {
          summary: "Create project",
          operationId: "createProject",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name"],
                  properties: {
                    name: { type: "string" },
                    description: { type: "string" },
                    emoji: { type: "string" },
                    color: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Project created successfully" },
          },
        },
      },
      "/api/analytics/summary": {
        get: {
          summary: "Get productivity analytics summary",
          operationId: "getAnalyticsSummary",
          responses: {
            "200": { description: "Productivity statistics summary" },
          },
        },
      },
    },
  };

  return NextResponse.json(openApiSpec);
}
