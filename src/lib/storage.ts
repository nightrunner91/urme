import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type StoredObject = {
  body: ReadableStream<Uint8Array>;
  contentType: string;
  contentLength?: number;
};

export type StoredObjectHead = {
  contentType: string;
  contentLength: number;
};

const globalForStorage = globalThis as unknown as {
  s3?: S3Client;
};

function config() {
  const endpoint = process.env.S3_ENDPOINT;
  const region = process.env.S3_REGION ?? "auto";
  const bucket = process.env.S3_BUCKET;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const forcePathStyle = process.env.S3_FORCE_PATH_STYLE === "true";

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey) {
    return null;
  }

  return {
    endpoint,
    region,
    bucket,
    accessKeyId,
    secretAccessKey,
    forcePathStyle,
  };
}

export function isStorageConfigured(): boolean {
  return config() !== null;
}

function client(): { s3: S3Client; bucket: string } {
  const cfg = config();

  if (!cfg) {
    throw new Error(
      "Object storage is not configured. Set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY.",
    );
  }

  globalForStorage.s3 ??= new S3Client({
    endpoint: cfg.endpoint,
    region: cfg.region,
    forcePathStyle: cfg.forcePathStyle,
    // Do not bake an empty-body checksum into presigned URLs; the browser
    // sends the real file later.
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });

  return { s3: globalForStorage.s3, bucket: cfg.bucket };
}

export async function putObject(
  key: string,
  body: Uint8Array,
  contentType: string,
): Promise<void> {
  const { s3, bucket } = client();

  await s3.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
}

export async function objectExists(key: string): Promise<boolean> {
  return (await headObject(key)) !== null;
}

export async function headObject(key: string): Promise<StoredObjectHead | null> {
  const { s3, bucket } = client();

  try {
    const result = await s3.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    );

    return {
      contentType: result.ContentType ?? "application/octet-stream",
      contentLength: result.ContentLength ?? 0,
    };
  } catch (error) {
    const name = (error as { name?: string }).name;

    if (name === "NotFound" || name === "NoSuchKey") {
      return null;
    }

    throw error;
  }
}

export async function presignPut(
  key: string,
  contentType: string,
  expiresInSeconds = 600,
): Promise<string> {
  const { s3, bucket } = client();

  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
    { expiresIn: expiresInSeconds },
  );
}

export async function getObject(key: string): Promise<StoredObject | null> {
  const { s3, bucket } = client();

  try {
    const result = await s3.send(
      new GetObjectCommand({ Bucket: bucket, Key: key }),
    );

    if (!result.Body) {
      return null;
    }

    return {
      body: result.Body.transformToWebStream() as ReadableStream<Uint8Array>,
      contentType: result.ContentType ?? "application/octet-stream",
      contentLength: result.ContentLength,
    };
  } catch (error) {
    const name = (error as { name?: string }).name;

    if (name === "NoSuchKey" || name === "NotFound") {
      return null;
    }

    throw error;
  }
}

export async function deleteObject(key: string): Promise<void> {
  const { s3, bucket } = client();

  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
