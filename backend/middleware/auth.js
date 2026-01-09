import jwt from "jsonwebtoken";
import User from "../models/userModel.js";

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
    throw new Error("JWT_SECRET is missing. Set it in your .env");
}

export default async function authMiddleware(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({ success: false, message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    try {
        const payload = jwt.verify(token, JWT_SECRET);

        const currentUser = await User.findById(payload.userId).select("-password");
        if (!currentUser) {
            return res.status(401).json({ success: false, message: "User not found" });
        }

        req.user = currentUser;
        next();
    } catch (error) {
        const message =
            error.name === "TokenExpiredError" ? "Token expired" : "Invalid token";
        return res.status(401).json({ success: false, message });
    }
}
