import crypto from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { PostModel } from "../models/Post.js";
import {
  ALLOWED_IMAGE_TYPES,
  detectImageMimeFromBytes,
} from "../utils/magicBytes.js";

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
  }
}

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB
const PRESIGN_EXPIRES_SECONDS = 300; // <= 300s theo yêu cầu Ex 1.2

const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
});

const PresignSchema = z.object({
  contentType: z.enum(ALLOWED_IMAGE_TYPES),
  fileSize: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
});

const CreatePostSchema = z.object({
  authorUid: z.string().min(1),
  mediaUrl: z.url(),
  caption: z.string().max(500).default(""),
});

const s3Client = new S3Client({
  region: process.env.S3_REGION ?? "auto",
  endpoint: process.env.S3_ENDPOINT,
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
  },
});

const EXT_BY_MIME: Record<(typeof ALLOWED_IMAGE_TYPES)[number], string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

export const mediaRouter = Router();

// Express 5 tự bắt promise rejected và chuyển tới error middleware -> không bọc try/catch thừa
mediaRouter.post("/media/presign", async (req, res) => {
  const parsed = PresignSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Metadata tệp không hợp lệ hoặc vượt quá 5MB.");
  }

  const { contentType } = parsed.data;
  const bucket = process.env.S3_BUCKET;
  const cdnBase = process.env.CDN_PUBLIC_BASE_URL;
  if (!bucket || !cdnBase) {
    throw new HttpError(
      500,
      "Thiếu cấu hình S3_BUCKET hoặc CDN_PUBLIC_BASE_URL.",
    );
  }

  const objectKey = `posts/${crypto.randomUUID()}.${EXT_BY_MIME[contentType]}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: contentType, // Khóa chặt ContentType trong chữ ký
  });

  const uploadUrl = await getSignedUrl(s3Client, command, {
    expiresIn: PRESIGN_EXPIRES_SECONDS,
  });

  res.json({
    uploadUrl,
    key: objectKey,
    cdnUrl: `${cdnBase.replace(/\/$/, "")}/${objectKey}`,
    expiresIn: PRESIGN_EXPIRES_SECONDS,
  });
});

// Proxy avatar nhỏ trong RAM bằng multer >= 2.3.0 + xác thực magic bytes
mediaRouter.post(
  "/avatars",
  uploadAvatar.single("avatar"),
  async (req, res) => {
    const file = req.file;
    if (!file) {
      throw new HttpError(400, "Không tìm thấy tệp avatar.");
    }

    const detectedMime = detectImageMimeFromBytes(file.buffer);
    if (!detectedMime || detectedMime !== file.mimetype) {
      throw new HttpError(
        415,
        "Nội dung nhị phân (magic bytes) không khớp định dạng ảnh hợp lệ.",
      );
    }

    const key = `avatars/${crypto.randomUUID()}.${EXT_BY_MIME[detectedMime]}`;
    const bucket = process.env.S3_BUCKET;
    if (!bucket) {
      throw new HttpError(500, "Thiếu cấu hình S3_BUCKET.");
    }

    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: file.buffer,
        ContentType: detectedMime,
      }),
    );

    res.status(201).json({ key, mimeType: detectedMime, size: file.size });
  },
);

mediaRouter.get("/posts", async (_req, res) => {
  const posts = await PostModel.find().sort({ createdAt: -1 }).limit(50).lean();
  res.json(posts);
});

mediaRouter.post("/posts", async (req, res) => {
  const parsed = CreatePostSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Payload bài viết không hợp lệ.");
  }

  const created = await PostModel.create(parsed.data);
  res.status(201).json(created);
});
