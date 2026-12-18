import { z } from "zod";

export const LoginSchema = z.object({
  email: z.email("Email không hợp lệ"),
  password: z.string().min(8, "Mật khẩu tối thiểu 8 ký tự"),
});

export const RegisterSchema = LoginSchema.extend({
  username: z
    .string()
    .trim()
    .min(3, "Tên hiển thị tối thiểu 3 ký tự")
    .max(30, "Tên hiển thị tối đa 30 ký tự"),
});

export const PostSchema = z.object({
  _id: z.string().min(1),
  authorUid: z.string().min(1),
  mediaUrl: z.url(),
  caption: z.string().max(500),
  createdAt: z.string(),
});

export type LoginPayload = z.infer<typeof LoginSchema>;
export type RegisterPayload = z.infer<typeof RegisterSchema>;
export type PostItem = z.infer<typeof PostSchema>;
