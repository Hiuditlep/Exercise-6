import { useEffect, useId, useState, type FormEvent } from "react";
import Pusher from "pusher-js";
import { mergePostDelta } from "../lib/feedUtils";
import type { PostItem } from "../lib/schemas";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000";
const PUSHER_KEY = import.meta.env.VITE_PUSHER_KEY;
const PUSHER_CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER;

export function Feed() {
  const captionId = useId();
  const fileId = useId();

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [caption, setCaption] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadInitialPosts() {
      try {
        const res = await fetch(`${API_BASE}/api/posts`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const postData: PostItem[] = await res.json(); // Đã sửa typo postDat -> postData
        setPosts(postData);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Failed to fetch initial posts:", err);
        }
      }
    }

    void loadInitialPosts();

    let pusher: Pusher | null = null;
    let channel: ReturnType<Pusher["subscribe"]> | null = null;

    if (PUSHER_KEY && PUSHER_CLUSTER) {
      pusher = new Pusher(PUSHER_KEY, { cluster: PUSHER_CLUSTER });
      channel = pusher.subscribe("posts");
      channel.bind("inserted", (incoming: PostItem) => {
        setPosts((prev) => mergePostDelta(prev, incoming));
      });
    }

    return () => {
      controller.abort();
      if (channel) {
        channel.unbind_all();
      }
      if (pusher) {
        pusher.disconnect();
      }
    };
  }, []);

  async function handleUploadPost(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedFile) {
      setStatus("Vui lòng chọn ảnh hợp lệ (tối đa 5MB).");
      return;
    }

    setStatus("Đang tạo presigned URL...");

    // Bước 1 (Ex 1.1): Xin URL ký sẵn từ Express 5
    const presignRes = await fetch(`${API_BASE}/api/media/presign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contentType: selectedFile.type,
        fileSize: selectedFile.size,
      }),
    });

    if (!presignRes.ok) {
      setStatus("Không lấy được presigned URL.");
      return;
    }

    const { uploadUrl, cdnUrl } = (await presignRes.json()) as {
      uploadUrl: string;
      cdnUrl: string;
    };

    // Bước 2 (Ex 1.1): Upload binary trực tiếp lên R2/S3/object storage
    setStatus("Đang tải ảnh trực tiếp lên Object Storage...");
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": selectedFile.type },
      body: selectedFile,
    });

    if (!putRes.ok) {
      setStatus("Tải ảnh lên storage thất bại.");
      return;
    }

    // Bước 3 (Ex 1.1): Gửi JSON metadata nhẹ về MongoDB qua Express 5
    const createRes = await fetch(`${API_BASE}/api/posts`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        authorUid: "demo-user",
        mediaUrl: cdnUrl,
        caption,
      }),
    });

    if (!createRes.ok) {
      setStatus("Lưu bài viết thất bại.");
      return;
    }

    const created: PostItem = await createRes.json();
    setPosts((prev) => mergePostDelta(prev, created));
    setCaption("");
    setSelectedFile(null);
    setStatus("Đăng bài thành công.");
  }

  return (
    <section aria-label="Bảng tin">
      <form onSubmit={(e) => void handleUploadPost(e)}>
        <div>
          <label htmlFor={captionId}>Nội dung bài viết</label>
          <input
            id={captionId}
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Chia sẻ điều gì đó..."
          />
        </div>
        <div>
          <label htmlFor={fileId}>Ảnh đính kèm</label>
          <input
            id={fileId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
          />
        </div>
        <button type="submit">Đăng bài</button>
        {status && <p role="status">{status}</p>}
      </form>

      <div>
        {posts.length === 0 ? (
          <p>Chưa có bài viết nào.</p>
        ) : (
          posts.map((post) => {
            const isLiked = Boolean(likedIds[post._id]);
            return (
              <article key={post._id}>
                <img src={post.mediaUrl} alt={post.caption || "Ảnh bài viết"} />
                <p>{post.caption}</p>
                <div className="post__options">
                  <button
                    type="button"
                    className="post__option"
                    aria-pressed={isLiked}
                    onClick={() =>
                      setLikedIds((prev) => ({
                        ...prev,
                        [post._id]: !prev[post._id],
                      }))
                    }
                  >
                    {isLiked ? "Đã thích" : "Thích"}
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
