import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { HeadObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { and, eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { storedFiles } from "../db/schema/index.js";

type Source =
  | { kind: "supabase"; bucket: string; download: (bucket: string, objectPath: string) => Promise<Buffer> }
  | { kind: "s3"; bucket: string; download: (bucket: string, objectPath: string) => Promise<Buffer> };

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for migration`);
  return value;
}

async function bodyToBuffer(body: unknown): Promise<Buffer> {
  if (!body) throw new Error("Empty object body");
  if (Buffer.isBuffer(body)) return body;
  if (body instanceof Uint8Array) return Buffer.from(body);
  if (typeof (body as { transformToByteArray?: () => Promise<Uint8Array> }).transformToByteArray === "function") {
    return Buffer.from(await (body as { transformToByteArray: () => Promise<Uint8Array> }).transformToByteArray());
  }
  if (typeof (body as { arrayBuffer?: () => Promise<ArrayBuffer> }).arrayBuffer === "function") {
    return Buffer.from(await (body as { arrayBuffer: () => Promise<ArrayBuffer> }).arrayBuffer());
  }
  const chunks: Buffer[] = [];
  for await (const chunk of body as AsyncIterable<Uint8Array | string>) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

async function main() {
  const destinationBucket = process.env.AWS_S3_BUCKET || "documents";
  const destination = new S3Client({
    region: process.env.AWS_REGION || "us-east-1",
    endpoint: required("AWS_ENDPOINT_URL_S3"),
    forcePathStyle: true,
    credentials: {
      accessKeyId: required("AWS_ACCESS_KEY_ID"),
      secretAccessKey: required("AWS_SECRET_ACCESS_KEY"),
    },
  });

  const sourceKind = (process.env.MIGRATION_SOURCE || "supabase").toLowerCase();
  let source: Source;
  if (sourceKind === "supabase") {
    const url = required("SUPABASE_URL");
    const key = required("SUPABASE_SERVICE_ROLE_KEY");
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "tuition-files";
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    source = {
      kind: "supabase",
      bucket,
      download: async (sourceBucket, objectPath) => {
        const { data, error } = await supabase.storage.from(sourceBucket).download(objectPath);
        if (error || !data) throw new Error(error?.message ?? "Supabase download failed");
        return Buffer.from(await data.arrayBuffer());
      },
    };
  } else if (sourceKind === "s3") {
    const bucket = required("SOURCE_S3_BUCKET");
    const client = new S3Client({
      region: process.env.SOURCE_AWS_REGION || process.env.AWS_REGION || "us-east-1",
      endpoint: required("SOURCE_AWS_ENDPOINT_URL_S3"),
      forcePathStyle: true,
      credentials: {
        accessKeyId: required("SOURCE_AWS_ACCESS_KEY_ID"),
        secretAccessKey: required("SOURCE_AWS_SECRET_ACCESS_KEY"),
      },
    });
    source = {
      kind: "s3",
      bucket,
      download: async (sourceBucket, objectPath) => {
        const { GetObjectCommand } = await import("@aws-sdk/client-s3");
        const res = await client.send(new GetObjectCommand({ Bucket: sourceBucket, Key: objectPath }));
        return bodyToBuffer(res.Body);
      },
    };
  } else {
    throw new Error(`Unsupported MIGRATION_SOURCE: ${sourceKind}`);
  }

  const files = await db.select().from(storedFiles);
  let copied = 0;
  let skipped = 0;
  let updated = 0;
  let missing = 0;

  for (const file of files) {
    const sourceBucket = file.bucket || source.bucket;

    let existsInDestination = false;
    try {
      await destination.send(new HeadObjectCommand({ Bucket: destinationBucket, Key: file.objectPath }));
      existsInDestination = true;
    } catch {
      existsInDestination = false;
    }

    if (!existsInDestination) {
      try {
        const bytes = await source.download(sourceBucket, file.objectPath);
        await destination.send(new PutObjectCommand({
          Bucket: destinationBucket,
          Key: file.objectPath,
          Body: bytes,
          ContentType: file.mimeType,
        }));
        await destination.send(new HeadObjectCommand({ Bucket: destinationBucket, Key: file.objectPath }));
        copied += 1;
        console.log(`copied ${file.id} ${file.objectPath}`);
      } catch (error) {
        missing += 1;
        console.error(`missing/failed ${file.id} ${file.objectPath}: ${error instanceof Error ? error.message : String(error)}`);
        continue;
      }
    } else {
      skipped += 1;
    }

    if (file.bucket !== destinationBucket) {
      await db.update(storedFiles)
        .set({ bucket: destinationBucket })
        .where(and(eq(storedFiles.id, file.id), eq(storedFiles.objectPath, file.objectPath)));
      updated += 1;
    }
  }

  console.log(JSON.stringify({ total: files.length, copied, skipped, updated, missing, destinationBucket, source: source.kind }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
