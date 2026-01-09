import React, { useEffect, useState } from "react";
import { toast, ToastContainer } from "react-toastify";
import { LogIn, Mail, Eye, EyeOff, Lock } from "lucide-react";
import { INPUTWRAPPER, BUTTON_CLASSES } from "../assets/dummy";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const INITIAL_FORM = { email: "", password: "" };

const Login = ({ onSubmit, onSwitchMode }) => {
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [rememberMe, setRememberMe] = useState(false);

    const navigate = useNavigate();
    const url = "http://localhost:4000";

    useEffect(() => {
        const token = localStorage.getItem("token");
        const userId = localStorage.getItem("userId");

        if (!token) return;
        (async () => {
            try {
                const { data } = await axios.get(`${url}/api/user/me`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                if (data?.success) {
                    onSubmit?.({ token, userId, ...data.user });
                    toast.success("Session restored. Redirecting...");
                    navigate("/");
                } else {
                    //localStorage.clear();
                    localStorage.removeItem("token");
                    localStorage.removeItem("userId");
                    localStorage.removeItem("currentUser");

                }
            } catch (error) {
                //localStorage.clear();
                localStorage.removeItem("token");
                localStorage.removeItem("userId");
                localStorage.removeItem("currentUser");

                console.error("Session restoration failed:", error);
            }
        })();
    }, [navigate, onSubmit]);

    const fields = [
        { name: "email", type: "email", placeholder: "Email", icon: Mail },
        {
            name: "password",
            type: showPassword ? "text" : "password",
            placeholder: "Password",
            icon: Lock,
            isPassword: true,
        },
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!rememberMe) {
            toast.error("You must agree to 'Remember Me' to proceed.");
            return;
        }

        setLoading(true);

        try {
            const { data } = await axios.post(`${url}/api/user/login`, formData);

            if (!data?.token) {
                throw new Error(data?.message || "Invalid login response");
            }

            localStorage.setItem("token", data.token);
            localStorage.setItem("userId", data.user.id);

            onSubmit?.({
                token: data.token,
                userId: data.user.id,
                ...data.user,
            });

            toast.success("Login successful! Redirecting...");
            setFormData(INITIAL_FORM);

            setTimeout(() => navigate("/"), 1000);
        } catch (error) {
            const msg =
                error.response?.data?.message || error.message || "Login failed";
            toast.error(`Login failed: ${msg}`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md bg-white w-full shadow-lg border border-purple-100 rounded-xl p-8">
            <ToastContainer position="top-center" autoClose={3000} hideProgressBar />

            <div className="mb-6 text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-fuchsia-500 to-purple-600 rounded-full mx-auto flex items-center justify-center mb-4">
                    <LogIn className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800">Welcome Back</h2>
                <p className="text-gray-500 text-sm mt-1">
                    Sign in to continue to TaskFlow
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                {fields.map(({ name, type, placeholder, icon: Icon, isPassword }) => (
                    <div key={name} className={INPUTWRAPPER}>
                        <Icon className="text-purple-500 w-5 h-5 mr-2" />
                        <input
                            type={type}
                            placeholder={placeholder}
                            value={formData[name]}
                            onChange={(e) =>
                                setFormData({ ...formData, [name]: e.target.value })
                            }
                            className="w-full focus:outline-none text-sm text-gray-700"
                            required
                        />

                        {isPassword && (
                            <button
                                type="button"
                                onClick={() => setShowPassword((p) => !p)}
                                className="ml-2 text-gray-500 hover:text-purple-500"
                            >
                                {showPassword ? (
                                    <EyeOff className="w-5 h-5" />
                                ) : (
                                    <Eye className="w-5 h-5" />
                                )}
                            </button>
                        )}
                    </div>
                ))}

                <div className="flex items-center">
                    <input
                        type="checkbox"
                        id="rememberMe"
                        checked={rememberMe}
                        onChange={() => setRememberMe((v) => !v)}
                        className="h-4 w-4 text-purple-500 border-gray-300 rounded"
                    />
                    <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-700">
                        Remember Me
                    </label>
                </div>

                <button type="submit" className={BUTTON_CLASSES} disabled={loading}>
                    {loading ? (
                        "Logging in..."
                    ) : (
                        <>
                            <LogIn className="w-4 h-4" />
                            Login
                        </>
                    )}
                </button>

                <p className="text-center text-sm text-gray-600 mt-6">
                    Don&apos;t have an account?{" "}
                    <button
                        type="button"
                        className="text-purple-600 hover:underline font-medium"
                        onClick={onSwitchMode}
                    >
                        Sign Up
                    </button>
                </p>
            </form>
        </div>
    );
};

export default Login;
