import { Schema, model, type InferSchemaType } from "mongoose";

const postSchema = new Schema(
  {
    authorUid: { type: String, required: true, trim: true },
    mediaUrl: { type: String, required: true, trim: true },
    caption: { type: String, default: "", maxlength: 500, trim: true },
  },
  { timestamps: true },
);

// Compound index tối ưu truy vấn theo tác giả & sắp xếp feed mới nhất
postSchema.index({ authorUid: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });

export type PostDocument = InferSchemaType<typeof postSchema>;
export const PostModel = model<PostDocument>("Post", postSchema);
