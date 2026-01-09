import User from '../models/userModel.js';
import validator from 'validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is missing");

const JWT_SECRET = process.env.JWT_SECRET;
const tokenExpiry = '24h';

const creatToken = (userId) => jwt.sign({ userId }, JWT_SECRET, { expiresIn: tokenExpiry });

// Register Function
export async function registerUser(req, res) {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    if (!validator.isEmail(email)) {
        return res.status(400).json({ success: false, message: 'Invalid email' });
    }

    if (password.length < 8) {
        return res.status(400).json({ success: false, message: 'Password must be at least 8 characters long' });
    }

    try {
        if (await User.findOne({ email: email.toLowerCase() })) {
            return res.status(409).json({ success: false, message: 'Email already in use' });
        }

        const hashed = await bcrypt.hash(password, 10);
        const newUser = await User.create({ name, email: email.toLowerCase(), password: hashed });
        const token = creatToken(newUser._id);

        res.status(201).json({ success: true, token, user: {id: newUser._id, name: newUser.name, email: newUser.email}, message: 'User registered successfully' });
    }

    catch (error) {
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
}

// Login Function
export async function loginUser(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    try {
        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid email or password' });
        }

        const token = creatToken(user._id);
        res.json({ success: true, token, user: {id: user._id, name: user.name, email: user.email}, message: 'Login successful' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
}

    // Get Current User Function
export async function getCurrentUser(req, res) {
    try {
        const user = await User.findById(req.user._id).select("name email");
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        return res.json({ success: true, user });
    }
    catch (error) {
        return res.status(500).json({ success: false, message: "Internal server error" });
    }

}

//Update User Profile Function
export async function updateUserProfile(req, res) {
    const { name, email } = req.body;

    if (!name || !email || !validator.isEmail(email)) {
        return res.status(400).json({
            success: false,
            message: 'Valid name and email are required'
        });
    }

    try {
        const userExist = await User.findOne({
            email,
            _id: { $ne: req.user._id }
        });

        if (userExist) {
            return res.status(409).json({
                success: false,
                message: 'Email already in use'
            });
        }

        const userUpdated = await User.findByIdAndUpdate(
            req.user._id,
            { name, email },
            { new: true, runValidators: true, select: 'name email' }
        );

        return res.json({
            success: true,
            user: userUpdated,
            message: 'Profile updated successfully'
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
}

//Change Password Function
export async function changeUserPassword(req, res) {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword || newPassword.length < 8) {
        return res.status(400).json({ success: false, message: 'Password invalid or too short' });
    }

    try {
        const user = await User.findById(req.user.id).select('password');
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Current password is incorrect' });
        }
        
        user.password = await bcrypt.hash(newPassword, 10);
        await user.save();
        res.json({ success: true, message: 'Password changed successfully' });
    }
    catch (error) {
        res.status(500).json({ success: false, message: 'Internal server error' });
    }   
}