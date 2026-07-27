import { neon } from "@neondatabase/serverless";
import { readFileSync } from "fs";

const env = readFileSync(".env.local", "utf8");
const url = env
  .split(/\r?\n/)
  .find((l) => l.startsWith("DATABASE_URL="))
  ?.slice("DATABASE_URL=".length)
  .replace(/^["']|["']$/g, "");

if (!url) {
  console.log("NO_DATABASE_URL");
  process.exit(1);
}

const sql = neon(url);

async function timed(label, fn) {
  const t0 = Date.now();
  try {
    const result = await fn();
    console.log(label, Date.now() - t0, "ms");
    return result;
  } catch (e) {
    console.log(label, "ERROR", e.message || e, "after", Date.now() - t0, "ms");
    return null;
  }
}

await timed("neon_1st", () => sql`select 1 as ok`);
await timed("neon_2nd", () => sql`select 1 as ok`);
await timed("neon_users_count", () => sql`select count(*)::int as c from users`);
await timed("neon_tasks_count", () => sql`select count(*)::int as c from tasks`);
await timed("neon_tasks_join", () =>
  sql`
    select t.id, t.title, p.name as project_name
    from tasks t
    left join projects p on p.id = t.project_id
    order by t.created_at desc
    limit 50
  `
);
