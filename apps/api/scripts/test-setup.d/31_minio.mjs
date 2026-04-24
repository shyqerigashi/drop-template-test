#!/usr/bin/env zx

import { spinner } from "zx";

const MINIO_ROOT_USER = "droptemplate";
const MINIO_ROOT_PASSWORD = "droptemplate";
const MINIO_BUCKET = "media";
const MINIO_REGION = "us-east-1";
const MINIO_ENDPOINT = `http://127.0.0.1:${process.env.MINIO_PORT ?? "9000"}`;

let s3Sdk;
try {
  s3Sdk = await import("@aws-sdk/client-s3");
} catch {
  console.log("Skipping MinIO bucket setup: @aws-sdk/client-s3 is unavailable");
  process.exit(0);
}

const { CreateBucketCommand, HeadBucketCommand, S3Client } = s3Sdk;

const client = new S3Client({
  credentials: {
    accessKeyId: MINIO_ROOT_USER,
    secretAccessKey: MINIO_ROOT_PASSWORD,
  },
  endpoint: MINIO_ENDPOINT,
  forcePathStyle: true,
  region: MINIO_REGION,
});

await spinner("Ensuring MinIO bucket exists...", async () => {
  for (let retries = 30; retries > 0; retries--) {
    try {
      await client.send(new HeadBucketCommand({ Bucket: MINIO_BUCKET }));
      return;
    } catch {
      try {
        await client.send(new CreateBucketCommand({ Bucket: MINIO_BUCKET }));
        return;
      } catch {
        console.log(`Waiting for MinIO bucket setup... ${retries} retries left`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
  }
  throw new Error("MinIO bucket setup failed in time");
});
