import express from 'express';
import { registerUser, loginUser, getCurrentUser, updateUserProfile, changeUserPassword } from '../controllers/userController.js';
import authMiddleware from '../middleware/auth.js';
import { authLimiter } from "../middleware/rateLimit.js";

const userRouter = express.Router();

//Public Routes

userRouter.post('/register', authLimiter, registerUser);
userRouter.post('/login', authLimiter, loginUser);

//Private Routes protect also
userRouter.get('/me', authMiddleware, getCurrentUser);
userRouter.put('/profile', authMiddleware, updateUserProfile);
userRouter.put('/password', authMiddleware, changeUserPassword);

export default userRouter;