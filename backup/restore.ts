// Turns a backup file into SQL that fills a new, empty database. It only prints, it never connects to anything.
//   node backup/restore.ts "Cadangan 2026-12-29 02.10.xlsx" > pulihkan.sql
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

/** In an order where every record a visit points to exists before the visit. */
export const TABLES = ["settings", "customers", "treatments", "therapists", "rooms", "visits", "expenses"];

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (text: string) =>
  text.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (whole, name: string) => {
    if (!name.startsWith("#")) return ENTITIES[name] ?? whole;
    const isHex = name[1].toLowerCase() === "x";
    return String.fromCodePoint(Number.parseInt(name.slice(isHex ? 2 : 1), isHex ? 16 : 10));
  });
const attribute = (tag: string, name: string) => decode(tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1] ?? "");
const textOf = (xml: string) =>
  decode([...xml.matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((match) => match[1]).join(""));

/** The rows of the "Data" sheet: a table name and a record. */
export function readData(file: string): [string, string][] {
  const read = (path: string) =>
    execFileSync("unzip", ["-p", file, path], {
      encoding: "utf8",
      maxBuffer: 2 ** 30,
      stdio: ["ignore", "pipe", "pipe"],
    });
  const sheet = read("xl/workbook.xml")
    .match(/<sheet\s[^>]*>/g)
    ?.find((tag) => attribute(tag, "name") === "Data");
  assert.ok(sheet, 'No sheet named "Data" in this file');
  const link = read("xl/_rels/workbook.xml.rels")
    .match(/<Relationship\s[^>]*>/g)
    ?.find((tag) => attribute(tag, "Id") === attribute(sheet, "r:id"));
  assert.ok(link, "This Excel file is damaged");
  const target = attribute(link, "Target").replace(/^\/?(xl\/)?/, "xl/");

  let shared: string[] = [];
  try {
    shared = [...read("xl/sharedStrings.xml").matchAll(/<si>([\s\S]*?)<\/si>/g)].map((match) => textOf(match[1]));
  } catch {
    // Some programs write the text into the cells instead.
  }
  return [...read(target).matchAll(/<row\s[^>]*>([\s\S]*?)<\/row>/g)].slice(1).map((row) => {
    const cells = [...row[1].matchAll(/<c\s([^>]*[^/])>([\s\S]*?)<\/c>/g)].map(([, tag, body]) =>
      attribute(tag, "t") === "s" ? shared[Number(body.match(/<v>(\d+)<\/v>/)?.[1])] : textOf(body),
    );
    return [cells[0], cells[1]];
  });
}

export function restoreSql(rows: [string, string][]) {
  const [first, ...records] = rows;
  assert.equal(first?.[0], "jumlah", "The Data sheet was changed");
  const counts: Record<string, number> = JSON.parse(first[1]);
  const statements = TABLES.map((table) => {
    const own = records.filter(([name]) => name === table).map(([, json]) => JSON.parse(json));
    assert.equal(own.length, counts[table] ?? 0, `${table}: some records are missing from this file`);
    // Logins are not in the backup, so who entered a visit cannot be kept.
    for (const row of own) if ("created_by" in row) row.created_by = null;
    // Backups made before there was a commission do not have it.
    if (table === "therapists") for (const row of own) row.commission_percent ??= 0;
    const json = JSON.stringify(own).replaceAll("'", "''");
    return `insert into public.${table} select * from jsonb_populate_recordset(null::public.${table}, '${json}');`;
  });
  // A new database already has the default settings and one therapist. Any other record makes this fail as a whole.
  return `begin;
do $$ begin
  if exists (select 1 from public.customers) or exists (select 1 from public.visits) then
    raise exception 'This database is not empty';
  end if;
end $$;
delete from public.settings;
delete from public.therapists;
${statements.join("\n")}
commit;
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.stdout.write(restoreSql(readData(process.argv[2])));
}
