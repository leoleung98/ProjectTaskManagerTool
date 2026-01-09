import React, { useEffect, useState } from "react"
import axios from "axios"
import { toast, ToastContainer } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"
import { ChevronLeft, UserCircle, Shield, Lock, Save, LogOut } from "lucide-react"
import { useNavigate } from "react-router-dom"
import {
BACK_BUTTON,
FULL_BUTTON,
DANGER_BTN,
INPUT_WRAPPER,
SECTION_WRAPPER
} from "../assets/dummy"

const API_URL = "http://localhost:4000"

const Profile = ({ setCurrentUser, onLogout }) => {
const navigate = useNavigate()

const [profile, setProfile] = useState({
    name: "",
    email: ""
})

const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
})

/* -------------------- LOAD PROFILE -------------------- */
useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) return

    axios
    .get(`${API_URL}/api/user/me`, {
        headers: { Authorization: `Bearer ${token}` }
    })
    .then(({ data }) => {
        if (data.success) {
        setProfile({
            name: data.user.name,
            email: data.user.email
        })
        } else {
        toast.error(data.message)
        }
    })
    .catch(() => toast.error("UNABLE TO LOAD PROFILE."))
}, [])

/* -------------------- SAVE PROFILE -------------------- */
const saveProfile = async (e) => {
    e.preventDefault()

    try {
    const token = localStorage.getItem("token")
    const { data } = await axios.put(
        `${API_URL}/api/user/profile`,
        {
        name: profile.name,
        email: profile.email
        },
        {
        headers: { Authorization: `Bearer ${token}` }
        }
    )

    if (data.success) {
        setCurrentUser((prev) => ({
        ...prev,
        name: profile.name,
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(
            profile.name
        )}&background=random`
        }))
        toast.success("Profile Updated")
    } else {
        toast.error(data.message)
    }
    } catch (err) {
    toast.error(err.response?.data?.message || "Profile update failed")
    }
}

/* -------------------- CHANGE PASSWORD -------------------- */
const changePassword = async (e) => {
    e.preventDefault()

    if (passwords.new !== passwords.confirm) {
    return toast.error("New passwords do not match")
    }

    if (passwords.current === passwords.new) {
    return toast.error("New password must be different from current password")
    }

    try {
    const token = localStorage.getItem("token")
    const { data } = await axios.put(
        `${API_URL}/api/user/password`,
        {
        currentPassword: passwords.current,
        newPassword: passwords.new
        },
        {
        headers: { Authorization: `Bearer ${token}` }
        }
    )

    if (data.success) {
        toast.success("Password Changed")
        setPasswords({ current: "", new: "", confirm: "" })
    } else {
        toast.error(data.message)
    }
    } catch (err) {
    toast.error(err.response?.data?.message || "Password update failed")
    }
}

/* -------------------- UI -------------------- */
return (
    <div className="min-h-screen bg-gray-50">
    <ToastContainer position="top-center" autoClose={3000} />

    <div className="max-w-4xl mx-auto p-6">
        <button onClick={() => navigate(-1)} className={BACK_BUTTON}>
        <ChevronLeft className="w-5 h-5 mr-1" />
        Back to Dashboard
        </button>

        <div className="flex items-center gap-4 mb-8">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center text-white text-2xl font-bold shadow-md">
            {profile.name ? profile.name[0].toUpperCase() : "U"}
        </div>
        <div>
            <h1 className="text-3xl font-bold text-gray-800">Account Settings</h1>
            <p className="text-gray-500 text-sm">
            Manage your profile and security settings
            </p>
        </div>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
        {/* ---------- PROFILE ---------- */}
        <section className={SECTION_WRAPPER}>
            <div className="flex items-center gap-2 mb-6">
            <UserCircle className="text-purple-500 w-5 h-5" />
            <h2 className="text-xl font-semibold text-gray-800">
                Personal Information
            </h2>
            </div>

            <form onSubmit={saveProfile} className="space-y-4">
            {["name", "email"].map((field) => (
                <div key={field} className={INPUT_WRAPPER}>
                <input
                    type={field === "email" ? "email" : "text"}
                    placeholder={field}
                    value={profile[field]}
                    onChange={(e) =>
                    setProfile({ ...profile, [field]: e.target.value })
                    }
                    className="w-full text-sm focus:outline-none"
                    required
                />
                </div>
            ))}

            <button className={FULL_BUTTON}>
                <Save className="w-4 h-4" /> Save Changes
            </button>
            </form>
        </section>

        {/* ---------- SECURITY ---------- */}
        <section className={SECTION_WRAPPER}>
            <div className="flex items-center gap-2 mb-6">
            <Shield className="text-purple-500 w-5 h-5" />
            <h2 className="text-xl font-semibold text-gray-800">Security</h2>
            </div>

            <form onSubmit={changePassword} className="space-y-4">
            {["current", "new", "confirm"].map((field) => (
                <div key={field} className={INPUT_WRAPPER}>
                <Lock className="text-purple-500 w-5 h-5 mr-2" />
                <input
                    type="password"
                    placeholder={`${field} password`}
                    value={passwords[field]}
                    onChange={(e) =>
                    setPasswords({
                        ...passwords,
                        [field]: e.target.value
                    })
                    }
                    className="w-full text-sm focus:outline-none"
                    required
                />
                </div>
            ))}

            <button className={FULL_BUTTON}>
                <Shield className="w-4 h-4" /> Change Password
            </button>
            </form>

            <div className="mt-8 pt-6 border-t border-purple-100">
            <h3 className="text-red-600 font-semibold mb-4 flex items-center gap-2">
                <LogOut className="w-4 h-4" /> Danger Zone
            </h3>
            <button className={DANGER_BTN} onClick={onLogout}>
                Logout
            </button>
            </div>
        </section>
        </div>
    </div>
    </div>
)
}

export default Profile
