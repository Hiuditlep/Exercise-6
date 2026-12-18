# AGENTS.md — apps/web (Overrides Root)

- Use `createRoot` from `react-dom/client`, never `ReactDOM.render`.
- Never subscribe `onAuthStateChanged` inside a `useEffect` depending on keystroke state (`username`, `email`).
- Use native `<dialog>`, `<label htmlFor={id}>` via `useId()`, `<form onSubmit>`, and semantic `<button>`.
- Merge realtime Pusher updates by `_id` delta; always call `channel.unbind_all()` and `pusher.disconnect()`.
