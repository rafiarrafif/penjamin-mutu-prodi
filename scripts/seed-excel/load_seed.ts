#!/usr/bin/env bun
/**
 * Loader idempoten untuk memuat hasil parse_excel.py ke API SIMUTU.
 * Kunci alami: category.slug + requirement.name
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

interface SeedPayload {
  categories: Array<{ slug: string; name: string }>;
  requirements: Array<{
    category_slug: string;
    name: string;
    frequency_code: string;
    scope?: string;
    source_systems?: string;
    submission_type?: string;
  }>;
}

const API_BASE = process.env.SIMUTU_API_URL || "http://localhost:3000";
const TOKEN = process.env.SIMUTU_BEARER_TOKEN || "";

async function rpc(endpoint: string, operationType: string, body: Record<string, unknown>) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
    body: JSON.stringify({ operationType, ...body }),
  });
  return res.json() as Promise<{ data?: Array<Record<string, unknown>> }>;
}

async function main() {
  const filePath = process.argv[2] || path.resolve(import.meta.dir, "seed-pendataan-rutin.json");
  const raw = await readFile(filePath, "utf-8");
  const seed = JSON.parse(raw) as SeedPayload;

  const existingCats = await rpc("/documents/categories/getalllist", "READ", {});
  const catBySlug = new Map<string, string>();
  for (const c of existingCats.data ?? []) {
    if (typeof c.slug === "string" && typeof c.id === "string") {
      catBySlug.set(c.slug, c.id);
    }
  }

  for (const cat of seed.categories) {
    if (!catBySlug.has(cat.slug)) {
      const created = await rpc("/documents/categories/", "CREATE", {
        slug: cat.slug,
        name: cat.name,
      });
      const id = created.data?.[0]?.id;
      if (typeof id === "string") catBySlug.set(cat.slug, id);
    }
  }

  const existingReqs = await rpc("/documents/requirements/getalllist", "READ", {});
  const reqNames = new Set(
    (existingReqs.data ?? []).map((r) => String(r.name || "").toLowerCase()),
  );

  let inserted = 0;
  for (const req of seed.requirements) {
    if (reqNames.has(req.name.toLowerCase())) continue;
    const categoryId = catBySlug.get(req.category_slug);
    if (!categoryId) continue;
    await rpc("/documents/requirements/", "CREATE", {
      data_category_id: categoryId,
      name: req.name,
      frequency_code: req.frequency_code,
      scope: req.scope ?? "PRODI",
      source_systems: req.source_systems ?? "",
      submission_type: req.submission_type ?? "CSV",
    });
    inserted += 1;
  }

  console.log(`Seed selesai. Kategori: ${catBySlug.size}, Kebutuhan baru: ${inserted}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
