import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { LoginSchema, RegisterSchema } from "../lib/schemas";

export function AuthDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emailId = useId();
  const passwordId = useId();
  const usernameId = useId();
  const headingId = useId();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Dependency rỗng []: chỉ subscribe một lần khi mount, không re-subscribe theo từng phím gõ
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
    });
    return () => unsubscribe();
  }, []);

  function openModal(nextMode: "login" | "register") {
    setMode(nextMode);
    setErrorMsg(null);
    dialogRef.current?.showModal();
  }

  function closeModal() {
    dialogRef.current?.close();
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === "login") {
      const parsed = LoginSchema.safeParse({ email, password });
      if (!parsed.success) {
        setErrorMsg(
          parsed.error.issues[0]?.message ?? "Dữ liệu đăng nhập không hợp lệ",
        );
        return;
      }
      if (!auth) {
        setErrorMsg("Chưa cấu hình biến môi trường VITE_FIREBASE_*");
        return;
      }
      await signInWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password,
      );
    } else {
      const parsed = RegisterSchema.safeParse({ email, password, username });
      if (!parsed.success) {
        setErrorMsg(
          parsed.error.issues[0]?.message ?? "Dữ liệu đăng ký không hợp lệ",
        );
        return;
      }
      if (!auth) {
        setErrorMsg("Chưa cấu hình biến môi trường VITE_FIREBASE_*");
        return;
      }
      const cred = await createUserWithEmailAndPassword(
        auth,
        parsed.data.email,
        parsed.data.password,
      );
      await updateProfile(cred.user, { displayName: parsed.data.username });
    }

    setEmail("");
    setPassword("");
    setUsername("");
    closeModal();
  }

  return (
    <section aria-label="Xác thực người dùng">
      {user ? (
        <div>
          <span>Xin chào, {user.displayName ?? user.email}</span>{" "}
          <button type="button" onClick={() => auth && void signOut(auth)}>
            Đăng xuất
          </button>
        </div>
      ) : (
        <div>
          <button type="button" onClick={() => openModal("login")}>
            Đăng nhập
          </button>{" "}
          <button type="button" onClick={() => openModal("register")}>
            Đăng ký
          </button>
        </div>
      )}

      <dialog ref={dialogRef} aria-labelledby={headingId}>
        <h2 id={headingId}>
          {mode === "login" ? "Đăng nhập" : "Tạo tài khoản"}
        </h2>

        <form onSubmit={(e) => void handleSubmit(e)} noValidate>
          {mode === "register" && (
            <div>
              <label htmlFor={usernameId}>Tên hiển thị</label>
              <input
                id={usernameId}
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
          )}

          <div>
            <label htmlFor={emailId}>Email</label>
            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor={passwordId}>Mật khẩu</label>
            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {errorMsg && (
            <p role="alert" style={{ color: "#b91c1c" }}>
              {errorMsg}
            </p>
          )}

          <div>
            <button type="submit">
              {mode === "login" ? "Xác nhận đăng nhập" : "Tạo tài khoản"}
            </button>{" "}
            <button type="button" onClick={closeModal}>
              Đóng
            </button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
