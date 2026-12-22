// Run after migrating an existing library, with its branch-specific environment loaded.
import { createWriteStream } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pipeline } from "node:stream/promises";
import { connect } from "../src/server/db.ts";
import { loadEnv } from "../src/server/env.ts";
import { s3Storage } from "../src/server/storage.ts";
import { extractPalette } from "../src/worker/palette.ts";

const env = loadEnv();
const sql = connect(env.databaseUrl);
const storage = s3Storage(env.mediaBucket);
const dir = await mkdtemp(path.join(tmpdir(), "swipe-colours-"));
try {
  const assets = await sql<{ id: number; storage_key: string }[]>`select id, storage_key from assets where palette is null and role <> 'archive' order by id`;
  for (const asset of assets) {
    const response = await fetch(await storage.presignGet(asset.storage_key));
    if (!response.ok || !response.body) throw new Error(`asset ${asset.id}: download failed (${response.status})`);
    const file = path.join(dir, "asset" + path.extname(asset.storage_key));
    await pipeline(response.body, createWriteStream(file));
    const palette = await extractPalette(file).catch(cause => {
      throw new Error(`could not extract palette for asset ${asset.id}`, { cause });
    });
    await sql.begin(async tx => {
      const updated = await tx`update assets set palette = ${tx.json(palette)} where id = ${asset.id} and palette is null returning id`;
      if (updated.length) await tx`
        insert into audit_log (actor, action, object_type, object_id)
        values ('system:palette-backfill', 'save_palette', 'asset', ${String(asset.id)})`;
    });
    await rm(file);
  }
  console.log(`Processed ${assets.length} assets`);
} finally {
  await rm(dir, { recursive: true, force: true });
  await sql.end();
}
