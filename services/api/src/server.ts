import express, {
  type NextFunction,
  type Request,
  type Response,
} from "express";
import cors from "cors";
import mongoose from "mongoose";
import multer from "multer";
import { HttpError, mediaRouter } from "./routes/media.js";

const PORT = Number(process.env.PORT ?? 4000);
const MONGO_URI =
  process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/lab6_social";
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";

const app = express();

app.use(cors({ origin: CLIENT_ORIGIN, credentials: true }));
app.use(express.json({ limit: "100kb" }));

app.get("/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api", mediaRouter);

// Express 5 error middleware bắt toàn bộ async rejection
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }
  if (err instanceof multer.MulterError) {
    res.status(400).json({ error: `Lỗi upload: ${err.message}` });
    return;
  }
  console.error("Unhandled API error:", err);
  res.status(500).json({ error: "Internal server error" });
});

async function bootstrap() {
  await mongoose.connect(MONGO_URI);
  app.listen(PORT, "127.0.0.1", () => {
    console.warn(`API listening at http://127.0.0.1:${PORT}`);
  });
}

bootstrap().catch((err: unknown) => {
  console.error("Failed to bootstrap API:", err);
  process.exit(1);
});
