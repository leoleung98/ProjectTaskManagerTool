import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { format, isToday } from "date-fns";
import {
    MoreVertical,
    CheckCircle2,
    Calendar,
    Clock,
    Pencil,
    Trash2,
} from "lucide-react";

import { TI_CLASSES } from "../assets/dummy";
import TaskModal from "./TaskModal";

const API_BASE = "http://localhost:4000/api/tasks";

/* ---------- helpers ---------- */

const normalizeCompleted = (val) => {
    const v = typeof val === "string" ? val.toLowerCase() : val;
    return [true, 1, "yes", "true"].includes(v);
};

const getPriorityColor = (priority) => {
    const p = (priority || "").toLowerCase();
    if (p === "high") return "border-red-500 text-red-600 bg-red-50";
    if (p === "medium") return "border-yellow-500 text-yellow-600 bg-yellow-50";
    if (p === "low") return "border-blue-500 text-blue-600 bg-blue-50";
    return "border-gray-300 text-gray-600 bg-gray-50";
};

const getPriorityBadgeColor = (priority) =>
    getPriorityColor(priority).replace("border-", "bg-");

/* ---------- component ---------- */

const TaskItem = ({
    task,
    onSave,
    onRefresh,
    onLogout,
    showCompleteCheckbox = true,
}) => {
    const [showMenu, setShowMenu] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);

    const [isCompleted, setIsCompleted] = useState(
        normalizeCompleted(task?.completed)
    );

    const [subtasks, setSubtasks] = useState(task?.subtasks || []);

    /* keep UI in sync when parent updates task */
    useEffect(() => {
        setIsCompleted(normalizeCompleted(task?.completed));
        setSubtasks(task?.subtasks || []);
    }, [task?.completed, task?.subtasks]);

    const getAuthHeaders = () => {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("No auth token found");
        return { Authorization: `Bearer ${token}` };
    };

    const borderColor = useMemo(() => {
        if (isCompleted) return "border-green-500";
        return getPriorityColor(task?.priority).split(" ")[0];
    }, [isCompleted, task?.priority]);

    const progress = useMemo(() => {
        const safe = Array.isArray(subtasks) ? subtasks : [];
        if (!safe.length) return 0;
        const done = safe.filter((s) =>
            normalizeCompleted(s?.completed)
        ).length;
        return Math.round((done / safe.length) * 100);
    }, [subtasks]);

    /* ---------- actions ---------- */

    const handleDelete = async () => {
        if (!task?._id) return;

        try {
            await axios.delete(`${API_BASE}/${task._id}/gp`, {
                headers: getAuthHeaders(),
            });
            onRefresh?.();
        } catch (err) {
            if (err?.response?.status === 401) onLogout?.();
        }
    };

    const handleComplete = async () => {
        if (!task?._id) return;

        const next = !isCompleted;
        setIsCompleted(next); // optimistic toggle

        try {
            await axios.put(
                `${API_BASE}/${task._id}/gp`,
                { completed: next },
                { headers: getAuthHeaders() }
            );
            onRefresh?.();
        } catch (err) {
            setIsCompleted(!next); // rollback
            if (err?.response?.status === 401) onLogout?.();
        }
    };

    const handleMenuAction = (action) => {
        setShowMenu(false);
        if (action === "edit") setShowEditModal(true);
        if (action === "delete") handleDelete();
    };

    const MENU_OPTIONS = [
        { action: "edit", label: "Edit", icon: <Pencil className="w-4 h-4" /> },
        { action: "delete", label: "Delete", icon: <Trash2 className="w-4 h-4" /> },
    ];

    if (!task) return null;

    /* ---------- render ---------- */

    return (
        <>
            <div className={`${TI_CLASSES.wrapper} ${borderColor}`}>
                {/* LEFT */}
                <div className={TI_CLASSES.leftContainer}>
                    {showCompleteCheckbox && (
                        <button
                            onClick={handleComplete}
                            className={`${TI_CLASSES.completeBtn} ${isCompleted ? "text-green-500" : "text-gray-300"
                                }`}
                            type="button"
                        >
                            <CheckCircle2
                                size={18}
                                className={`${TI_CLASSES.checkboxIconBase} ${isCompleted ? "fill-green-500" : ""
                                    }`}
                            />
                        </button>
                    )}

                    <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                            <h3
                                className={`${TI_CLASSES.titleBase} ${isCompleted
                                        ? "text-gray-400 line-through"
                                        : "text-gray-800"
                                    }`}
                            >
                                {task.title}
                            </h3>

                            {task.priority && (
                                <span
                                    className={`${TI_CLASSES.priorityBadge} ${getPriorityBadgeColor(
                                        task.priority
                                    )}`}
                                >
                                    {task.priority}
                                </span>
                            )}
                        </div>

                        {task.description && (
                            <p className={TI_CLASSES.description}>{task.description}</p>
                        )}

                        <div
                            className={`${TI_CLASSES.dateRow} ${task.dueDate && isToday(new Date(task.dueDate))
                                    ? "text-fuchsia-600"
                                    : "text-gray-500"
                                }`}
                        >
                            <Calendar className="w-3.5 h-3.5" />
                            {task.dueDate
                                ? isToday(new Date(task.dueDate))
                                    ? "Today"
                                    : format(new Date(task.dueDate), "MMM dd")
                                : "-"}
                        </div>

                        <div className={TI_CLASSES.createdRow}>
                            <Clock className="w-3 h-3" />
                            {task.createAt
                                ? `Created ${format(new Date(task.createAt), "MMM dd")}`
                                : "No date"}
                        </div>

                        {subtasks.length > 0 && (
                            <div className="mt-2 text-xs text-gray-500">
                                Subtasks: {progress}%
                            </div>
                        )}
                    </div>
                </div>

                {/* RIGHT */}
                <div className={TI_CLASSES.rightContainer}>
                    <div className="relative">
                        <button
                            onClick={() => setShowMenu((v) => !v)}
                            className={TI_CLASSES.menuButton}
                            type="button"
                        >
                            <MoreVertical size={18} />
                        </button>

                        {showMenu && (
                            <div className={TI_CLASSES.menuDropdown}>
                                {MENU_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.action}
                                        onClick={() => handleMenuAction(opt.action)}
                                        className="w-full px-4 py-2 text-sm hover:bg-purple-50 flex items-center gap-2"
                                        type="button"
                                    >
                                        {opt.icon}
                                        {opt.label}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* EDIT MODAL */}
            <TaskModal
                isOpen={showEditModal}
                onClose={() => setShowEditModal(false)}
                taskToEdit={task}
                onSave={onSave}
            />
        </>
    );
};

export default TaskItem;
