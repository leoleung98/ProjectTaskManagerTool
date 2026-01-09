import React, { useState, useEffect } from "react";
import {
SIDEBAR_CLASSES,
PRODUCTIVITY_CARD,
menuItems,
LINK_CLASSES,
TIP_CARD,
} from "../assets/dummy";
import { Sparkles, Lightbulb, Menu, X } from "lucide-react";
import { NavLink } from "react-router-dom";

const Sidebar = ({ user, tasks }) => {
const [mobileOpen, setMobileOpen] = useState(false);

const safeTasks = Array.isArray(tasks) ? tasks : [];
const totalTasks = safeTasks.length;
const completedTasks = safeTasks.filter((t) => t.completed).length;
const productivity =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

const username = user?.name || "User";
const initial = username.charAt(0).toUpperCase();

useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "auto";
    return () => {
    document.body.style.overflow = "auto";
    };
}, [mobileOpen]);

const renderMenuItems = (isMobile = false) => (
    <ul className="space-y-2">
    {menuItems.map(({ text, path, icon }) => (
        <li key={text}>
        <NavLink
            to={path}
            className={({ isActive }) =>
            [
                LINK_CLASSES.base,
                isActive ? LINK_CLASSES.active : LINK_CLASSES.inactive,
                "justify-start",
            ].join(" ")
            }
            onClick={() => setMobileOpen(false)}
        >
            <span className={LINK_CLASSES.icon}>{icon}</span>
            <span
            className={[
                isMobile ? "block" : "hidden lg:block",
                LINK_CLASSES.text || "",
            ].join(" ")}
            >
            {text}
            </span>
        </NavLink>
        </li>
    ))}
    </ul>
);

return (
    <>
    {/* DESKTOP SIDEBAR */}
    <div className={SIDEBAR_CLASSES.desktop}>
        <div className="p-5 border-b border-purple-100 lg:block hidden">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md">
            {initial}
            </div>

            <div>
            <h2 className="text-lg font-bold text-gray-800">
                Hey, {username}
            </h2>
            <p className="text-sm text-purple-500 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Let&apos;s crush some tasks!
            </p>
            </div>
        </div>
        </div>

        <div className="p-4 space-y-6 overflow-y-auto flex-1">
        {/* Productivity */}
        <div className={PRODUCTIVITY_CARD.container}>
            <div className={PRODUCTIVITY_CARD.header}>
            <h3 className={PRODUCTIVITY_CARD.label}>PRODUCTIVITY</h3>
            <span className={PRODUCTIVITY_CARD.badge}>{productivity}%</span>
            </div>

            <div className={PRODUCTIVITY_CARD.barBg}>
            <div
                className={PRODUCTIVITY_CARD.barFg}
                style={{ width: `${productivity}%` }}
            />
            </div>
        </div>

        {/* Menu */}
        {renderMenuItems(false)}

        {/* Tip */}
        <div className="mt-auto pt-6 lg:block hidden">
            <div className={TIP_CARD.container}>
            <div className="flex items-center gap-2">
                <div className={TIP_CARD.iconWrapper}>
                <Lightbulb className="w-5 h-5 text-purple-600" />
                </div>

                <div>
                <h3 className={TIP_CARD.title}>Pro Tip</h3>
                <p className={TIP_CARD.text}>
                    Use keyboard shortcuts to boost productivity!
                </p>
                </div>
            </div>
            </div>
        </div>
        </div>
    </div>

    {/* MOBILE MENU BUTTON */}
    {!mobileOpen && (
        <button
        onClick={() => setMobileOpen(true)}
        className={SIDEBAR_CLASSES.mobileButton}
        aria-label="Open menu"
        >
        <Menu className="w-5 h-5" />
        </button>
    )}

    {/* MOBILE DRAWER */}
    {mobileOpen && (
        <div className="fixed inset-0 z-40">
        <div
            className={SIDEBAR_CLASSES.mobileDrawerBackdrop}
            onClick={() => setMobileOpen(false)}
        />

        <div
            className={SIDEBAR_CLASSES.mobileDrawer}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex justify-between items-center mb-4 border-b pb-2">
            <h2 className="text-lg font-bold text-purple-600">Menu</h2>
            <button
                onClick={() => setMobileOpen(false)}
                className="text-gray-700 hover:text-purple-600"
                aria-label="Close menu"
            >
                <X className="w-5 h-5" />
            </button>
            </div>

            <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-fuchsia-500 to-purple-600 flex items-center justify-center text-white font-bold shadow-md">
                {initial}
            </div>

            <div>
                <h2 className="text-lg font-bold text-gray-800">
                Hey, {username}
                </h2>
                <p className="text-sm text-purple-500 mt-16 font-medium flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Let&apos;s crush some tasks!
                </p>
            </div>
            </div>

            {/* Mobile menu items */}
            {renderMenuItems(true)}
        </div>
        </div>
    )}
    </>
);
};

export default Sidebar;
