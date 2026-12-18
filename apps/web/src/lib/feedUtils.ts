import type { PostItem } from "./schemas";

/**
 * Dùng native FormData của trình duyệt để engine tự tạo multipart boundary.
 * KHÔNG import package 'form-data' của Node.js và KHÔNG tự set header Content-Type.
 */
export function buildAvatarFormData(file: File): FormData {
  const formData = new FormData();
  formData.append("avatar", file, file.name);
  return formData;
}

/**
 * Delta-state merge cho sự kiện Pusher realtime: chống trùng bằng _id
 * và giữ thứ tự bài mới nhất lên đầu thay vì refetch toàn bộ /posts.
 */
export function mergePostDelta(
  currentPosts: readonly PostItem[],
  incoming: PostItem,
): PostItem[] {
  const existsIndex = currentPosts.findIndex(
    (item) => item._id === incoming._id,
  );

  const next =
    existsIndex >= 0
      ? currentPosts.map((item, idx) => (idx === existsIndex ? incoming : item))
      : [incoming, ...currentPosts];

  return [...next].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}
