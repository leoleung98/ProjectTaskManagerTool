export const ALLOWED_ORIGINS = [
    process.env.FRONTEND_ORIGIN,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
].filter(Boolean);
