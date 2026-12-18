# AGENTS.md — services/api (Overrides Root)

- Express 5: use native `async/await`; avoid redundant `try/catch` boilerplate around routes.
- Mongoose 8: no callbacks, no `useNewUrlParser`, no `useUnifiedTopology`.
- Presigned URLs must bind `ContentType` and set `expiresIn <= 300`.
- Memory-proxied uploads must keep `multer >= 2.3.0`, `limits.fileSize <= 5MB`, and verify binary magic bytes.
