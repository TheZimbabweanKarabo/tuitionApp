import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";

const hasS3 =
  Boolean(env.AWS_ENDPOINT_URL_S3) &&
  Boolean(env.AWS_ACCESS_KEY_ID) &&
  Boolean(env.AWS_SECRET_ACCESS_KEY);

export const storageBucket = env.AWS_S3_BUCKET || "documents";

export const s3 = hasS3
  ? new S3Client({
      region: env.AWS_REGION || "us-east-1",
      endpoint: env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.AWS_ACCESS_KEY_ID,
        secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      },
    })
  : null;

export function requireStorage() {
  if (!s3) throw new Error("Object storage is not configured");
  return s3;
}

export async function createSignedUploadUrl(objectPath: string, contentType: string, bucket = storageBucket) {
  const client = requireStorage();
  return await getSignedUrl(
    client,
    new PutObjectCommand({ Bucket: bucket, Key: objectPath, ContentType: contentType }),
    { expiresIn: 60 * 15 },
  );
}

export async function createSignedDownloadUrl(objectPath: string, downloadName: string, bucket = storageBucket) {
  const client = requireStorage();
  return await getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectPath,
      ResponseContentDisposition: `attachment; filename="${downloadName.replace(/[\"\n]/g, "")}"`,
    }),
    { expiresIn: 60 * 10 },
  );
}

export async function deleteStoredObject(objectPath: string, bucket = storageBucket) {
  const client = requireStorage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: objectPath }));
}
