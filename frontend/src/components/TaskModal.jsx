import React, { useState, useEffect, useCallback } from "react";
import { DEFAULT_TASK } from "../assets/dummy";
import {
    X,
    PlusCircle,
    Save,
    AlignLeft,
    Flag,
    Calendar,
    CheckCircle,
} from "lucide-react";

const API_BASE = "http://localhost:4000/api/tasks";

const TaskModal = ({ isOpen, onClose, taskToEdit, onSave, onLogout }) => {
    const [taskData, setTaskData] = useState(DEFAULT_TASK);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const today = new Date().toISOString().split("T")[0];

    /* ---------- styles ---------- */

    const priorityStyles = {
        Low: "bg-green-100 text-green-700",
        Medium: "bg-yellow-100/70 text-yellow-800",
        High: "bg-red-100/70 text-red-700 ring-1 ring-red-300",
    };

    /* ---------- lifecycle ---------- */

    useEffect(() => {
        if (!isOpen) return;

        if (taskToEdit) {
            const normalizedCompleted =
                taskToEdit.completed === true ||
                    taskToEdit.completed === 1 ||
                    (typeof taskToEdit.completed === "string" &&
                        taskToEdit.completed.toLowerCase() === "yes")
                    ? "Yes"
                    : "No";

            setTaskData({
                ...DEFAULT_TASK,
                title: taskToEdit.title || "",
                description: taskToEdit.description || "",
                priority: taskToEdit.priority || "Low",
                dueDate: taskToEdit.dueDate
                    ? taskToEdit.dueDate.split("T")[0]
                    : "",
                completed: normalizedCompleted,
                id: taskToEdit._id,
            });
        } else {
            setTaskData(DEFAULT_TASK);
        }

        setError(null);
    }, [isOpen, taskToEdit]);

    /* ---------- handlers ---------- */

    const handleChange = useCallback((e) => {
        const { name, value } = e.target;
        setTaskData((prev) => ({ ...prev, [name]: value }));
    }, []);

    const getHeaders = useCallback(() => {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("No auth token found");

        return {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        };
    }, []);

    const handleSubmit = useCallback(
        async (e) => {
            e.preventDefault();

            if (taskData.dueDate && taskData.dueDate < today) {
                setError("Due date cannot be in the past.");
                return;
            }

            setLoading(true);
            setError(null);

            try {
                const isEdit = Boolean(taskData.id);
                const url = isEdit
                    ? `${API_BASE}/${taskData.id}/gp`
                    : `${API_BASE}/gp`;

                const payload = {
                    ...taskData,
                    completed: taskData.completed === "Yes",
                };

                const resp = await fetch(url, {
                    method: isEdit ? "PUT" : "POST",
                    headers: getHeaders(),
                    body: JSON.stringify(payload),
                });

                if (!resp.ok) {
                    if (resp.status === 401) return onLogout?.();
                    const err = await resp.json();
                    throw new Error(err.message || "Failed to save task");
                }

                const savedTask = await resp.json();

                // 🔹 hand off to Dashboard optimistic handler
                onSave?.(savedTask);
                onClose();
            } catch (err) {
                console.error(err);
                setError(err.message || "An unexpected error occurred");
            } finally {
                setLoading(false);
            }
        },
        [taskData, today, getHeaders, onLogout, onSave, onClose]
    );

    if (!isOpen) return null;

    /* ---------- render ---------- */

    return (
        <div className="fixed inset-0 backdrop-blur-sm bg-black/20 z-50 flex items-center justify-center p-4">
            <div className="bg-white border border-purple-100 rounded-xl max-w-md w-full shadow-lg p-6 animate-fadeIn">
                {/* HEADER */}
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                        {taskData.id ? (
                            <Save className="text-purple-500 w-5 h-5" />
                        ) : (
                            <PlusCircle className="text-purple-500 w-5 h-5" />
                        )}
                        {taskData.id ? "Edit Task" : "Create New Task"}
                    </h2>

                    <button
                        onClick={onClose}
                        className="p-2 text-gray-500 hover:text-purple-700 hover:bg-purple-100 rounded-lg"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* FORM */}
                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-100">
                            {error}
                        </div>
                    )}

                    {/* TITLE */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Task Title
                        </label>
                        <input
                            type="text"
                            name="title"
                            required
                            value={taskData.title}
                            onChange={handleChange}
                            className="w-full border border-purple-100 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                    </div>

                    {/* DESCRIPTION */}
                    <div>
                        <label className="flex items-center gap-1 text-sm font-medium text-gray-700 mb-1">
                            <AlignLeft className="w-4 h-4 text-purple-500" />
                            Description
                        </label>
                        <textarea
                            name="description"
                            rows="3"
                            value={taskData.description}
                            onChange={handleChange}
                            className="w-full border border-purple-100 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                    </div>

                    {/* PRIORITY + DATE */}
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="flex items-center gap-1 text-sm font-medium text-gray-700 mb-1">
                                <Flag className="w-4 h-4 text-purple-500" />
                                Priority
                            </label>
                            <select
                                name="priority"
                                value={taskData.priority}
                                onChange={handleChange}
                                className={`w-full rounded-lg px-3 py-2 text-sm border border-purple-100 focus:ring-2 focus:ring-purple-500 ${priorityStyles[taskData.priority]}`}
                            >
                                <option>Low</option>
                                <option>Medium</option>
                                <option>High</option>
                            </select>
                        </div>

                        <div>
                            <label className="flex items-center gap-1 text-sm font-medium text-gray-700 mb-1">
                                <Calendar className="w-4 h-4 text-purple-500" />
                                Due Date
                            </label>
                            <input
                                type="date"
                                name="dueDate"
                                min={today}
                                value={taskData.dueDate}
                                onChange={handleChange}
                                className="w-full border border-purple-100 rounded-lg px-3 py-2 text-sm"
                            />
                        </div>
                    </div>

                    {/* STATUS */}
                    <div>
                        <label className="flex items-center gap-1 text-sm font-medium text-gray-700 mb-2">
                            <CheckCircle className="w-4 h-4 text-purple-500" />
                            Status
                        </label>

                        <div className="flex gap-4">
                            {[
                                { val: "Yes", label: "Completed" },
                                { val: "No", label: "In Progress" },
                            ].map(({ val, label }) => (
                                <label key={val} className="flex items-center gap-2">
                                    <input
                                        type="radio"
                                        name="completed"
                                        value={val}
                                        checked={taskData.completed === val}
                                        onChange={handleChange}
                                        className="h-4 w-4 text-purple-600 border-gray-300"
                                    />
                                    <span className="text-sm text-gray-700">{label}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* SUBMIT */}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white py-2.5 rounded-lg flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                        {loading ? (
                            "Saving..."
                        ) : taskData.id ? (
                            <>
                                <Save className="w-4 h-4" /> Update Task
                            </>
                        ) : (
                            <>
                                <PlusCircle className="w-4 h-4" /> Create Task
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
};

export default TaskModal;
