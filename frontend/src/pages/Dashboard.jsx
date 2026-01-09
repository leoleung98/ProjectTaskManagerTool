import React, { useCallback, useMemo, useState, useEffect } from "react";
import { useOutletContext } from "react-router-dom";
import axios from "axios";
import {
    CalendarIcon,
    Filter,
    HomeIcon,
    Plus,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
} from "lucide-react";

import TaskItem from "../components/TaskItem";
import TaskModal from "../components/TaskModal";

import {
    ADD_BUTTON,
    EMPTY_STATE,
    FILTER_WRAPPER,
    HEADER,
    ICON_WRAPPER,
    LABEL_CLASS,
    SELECT_CLASSES,
    STATS,
    STATS_GRID,
    STAT_CARD,
    VALUE_CLASS,
    WRAPPER,
} from "../assets/dummy";

const API_BASE = "http://localhost:4000/api/tasks";

/* -------------------- helpers -------------------- */
const isCompleted = (val) =>
    val === true ||
    val === 1 ||
    val === "1" ||
    (typeof val === "string" && val.toLowerCase() === "yes") ||
    (typeof val === "string" && val.toLowerCase() === "true");

const priorityOrder = { high: 3, medium: 2, low: 1 };

// Safe parse for ISO / timestamps / Excel serial / missing
const parseToMs = (v) => {
    if (v == null || v === "") return 0;

    if (v instanceof Date) return v.getTime();

    if (typeof v === "number") {
        // Excel serial date
        if (v > 20000 && v < 80000) {
            const excelEpoch = new Date("1899-12-30T00:00:00Z").getTime();
            return excelEpoch + v * 24 * 60 * 60 * 1000;
        }
        return v < 1e12 ? v * 1000 : v;
    }

    if (typeof v === "string") {
        const s = v.trim();
        const asNum = Number(s);
        if (!Number.isNaN(asNum) && s !== "") return parseToMs(asNum);

        const ms = Date.parse(s);
        return Number.isNaN(ms) ? 0 : ms;
    }

    return 0;
};

const getCreatedMs = (t) =>
    parseToMs(t.createdAt ?? t.createAt ?? t.created_time ?? t.createdTime ?? t.created);

// Adjust due date fallback names if needed
const getDueMs = (t) =>
    parseToMs(t.dueDate ?? t.due_date ?? t.neededByDate ?? t.neededBy);

// tri-state: "none" | "asc" | "desc"
const nextTri = (v) => (v === "none" ? "desc" : v === "desc" ? "asc" : "none");

const iconForTri = (v) => {
    if (v === "desc") return <ArrowDown className="w-4 h-4" />;
    if (v === "asc") return <ArrowUp className="w-4 h-4" />;
    return <ArrowUpDown className="w-4 h-4" />;
};

const startOfDay = (d) => {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
};

const endOfDay = (d) => {
    const x = new Date(d);
    x.setHours(23, 59, 59, 999);
    return x;
};

const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfMonth = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);

const startOfYear = (d) => new Date(d.getFullYear(), 0, 1);
const endOfYear = (d) => new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999);

/* -------------------- new filter options -------------------- */
const FILTER_OPTIONS = ["all", "today", "week", "month", "year"];
const FILTER_LABELS = {
    all: "All Tasks",
    today: "Due Today",
    week: "Due This Week",
    month: "Due This Month",
    year: "Due This Year",
};

const Dashboard = () => {
    const { tasks: contextTasks, refreshTasks } = useOutletContext();

    const [tasks, setTasks] = useState(contextTasks || []);
    const [showModal, setShowModal] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);

    // ✅ filter now only by due-date window
    const [filter, setFilter] = useState("all");

    // ✅ keep tri-state sort buttons
    const [prioritySort, setPrioritySort] = useState("none"); // desc=high→low, asc=low→high
    const [dueSort, setDueSort] = useState("none"); // asc=closest, desc=farthest
    const [createdSort, setCreatedSort] = useState("none"); // desc=newest, asc=oldest

    /* -------------------- SYNC CONTEXT -------------------- */
    useEffect(() => {
        setTasks(contextTasks || []);
    }, [contextTasks]);

    /* -------------------- STATS -------------------- */
    const stats = useMemo(() => {
        const completedCount = tasks.filter((t) => isCompleted(t.completed)).length;

        return {
            total: tasks.length,
            lowPriority: tasks.filter((t) => t.priority?.toLowerCase() === "low").length,
            mediumPriority: tasks.filter((t) => t.priority?.toLowerCase() === "medium").length,
            highPriority: tasks.filter((t) => t.priority?.toLowerCase() === "high").length,
            completed: completedCount,
        };
    }, [tasks]);

    /* -------------------- FILTER (all/today/week/month/year by dueDate) -------------------- */
    const filteredTasks = useMemo(() => {
        if (filter === "all") return tasks;

        const now = new Date();

        const range = (() => {
            switch (filter) {
                case "today": {
                    return { from: startOfDay(now), to: endOfDay(now) };
                }
                case "week": {
                    const from = startOfDay(now);
                    const to = endOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));
                    return { from, to };
                }
                case "month": {
                    return { from: startOfMonth(now), to: endOfMonth(now) };
                }
                case "year": {
                    return { from: startOfYear(now), to: endOfYear(now) };
                }
                default:
                    return null;
            }
        })();

        if (!range) return tasks;

        const fromMs = range.from.getTime();
        const toMs = range.to.getTime();

        return tasks.filter((task) => {
            const dueMs = getDueMs(task);
            // if task has no due date, it should NOT appear in today/week/month/year
            if (!dueMs) return false;
            return dueMs >= fromMs && dueMs <= toMs;
        });
    }, [tasks, filter]);

    /* -------------------- SORT (after filter) -------------------- */
    const filteredAndSortedTasks = useMemo(() => {
        const comparePriority = (a, b) => {
            const aP = priorityOrder[a.priority?.toLowerCase()] || 0;
            const bP = priorityOrder[b.priority?.toLowerCase()] || 0;
            return prioritySort === "desc" ? bP - aP : aP - bP;
        };

        const compareDue = (a, b) => {
            const aD = getDueMs(a);
            const bD = getDueMs(b);
            // asc = closest first, desc = farthest first
            return dueSort === "asc" ? aD - bD : bD - aD;
        };

        const compareCreated = (a, b) => {
            const aC = getCreatedMs(a);
            const bC = getCreatedMs(b);
            // desc = newest first, asc = oldest first
            return createdSort === "desc" ? bC - aC : aC - bC;
        };

        return [...filteredTasks].sort((a, b) => {
            // Fixed precedence: Priority → Due → Created
            if (prioritySort !== "none") {
                const d = comparePriority(a, b);
                if (d !== 0 && !Number.isNaN(d)) return d;
            }
            if (dueSort !== "none") {
                const d = compareDue(a, b);
                if (d !== 0 && !Number.isNaN(d)) return d;
            }
            if (createdSort !== "none") {
                const d = compareCreated(a, b);
                if (d !== 0 && !Number.isNaN(d)) return d;
            }
            return 0;
        });
    }, [filteredTasks, prioritySort, dueSort, createdSort]);

    /* -------------------- SAVE TASK -------------------- */
    const handleTaskSave = useCallback(
        async (taskData) => {
            const isEdit = Boolean(taskData._id || taskData.id);
            const taskId = taskData._id || taskData.id;

            try {
                if (isEdit) {
                    // optimistic edit
                    setTasks((prev) =>
                        prev.map((t) => (t._id === taskId ? { ...t, ...taskData, _id: t._id } : t))
                    );
                    await axios.put(`${API_BASE}/${taskId}`, taskData);
                } else {
                    // optimistic create
                    const tempId = `temp-${Date.now()}`;
                    const optimisticTask = {
                        ...taskData,
                        _id: tempId,
                        completed: taskData.completed ?? false,
                        priority: taskData.priority ?? "Low",
                        subtasks: taskData.subtasks ?? [],
                        createAt: new Date().toISOString(),
                    };

                    setTasks((prev) => [optimisticTask, ...prev]);

                    const resp = await axios.post(API_BASE, taskData);
                    const savedTask = resp.data;

                    setTasks((prev) => prev.map((t) => (t._id === tempId ? savedTask : t)));
                }

                setShowModal(false);
                setSelectedTask(null);
            } catch (err) {
                console.error("Save task failed:", err);
                refreshTasks(); // rollback
            }
        },
        [refreshTasks]
    );

    /* -------------------- UI helpers -------------------- */
    const sortBtnBase =
        "inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition " +
        "focus:outline-none focus:ring-2 focus:ring-purple-300";

    const sortBtnActive =
        "bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100";

    const sortBtnInactive =
        "bg-white border-gray-200 text-gray-700 hover:bg-gray-50";

    /* -------------------- RENDER -------------------- */
    return (
        <div className={WRAPPER}>
            {/* HEADER */}
            <div className={HEADER}>
                <h1 className="text-xl md:text-3xl font-bold text-gray-800 flex items-center gap-2">
                    <HomeIcon className="text-purple-500 w-5 h-5 md:w-6 md:h-6" />
                    Task Overview
                </h1>

                <button onClick={() => setShowModal(true)} className={ADD_BUTTON}>
                    <Plus size={18} />
                    Add New Task
                </button>
            </div>

            {/* STATS */}
            <div className={STATS_GRID}>
                {STATS.map(
                    ({
                        key,
                        label,
                        icon: Icon,
                        iconColor,
                        borderColor = "border-purple-100",
                        valueKey,
                        textColor,
                        gradient,
                    }) => (
                        <div key={key} className={`${STAT_CARD} ${borderColor}`}>
                            <div className="flex items-center gap-3">
                                <div className={`${ICON_WRAPPER} ${iconColor}`}>
                                    <Icon className="w-4 h-4 md:w-5 md:h-5" />
                                </div>

                                <div>
                                    <p
                                        className={`${VALUE_CLASS} ${gradient
                                                ? "bg-gradient-to-r from-fuchsia-500 to-purple-600 bg-clip-text text-transparent"
                                                : textColor
                                            }`}
                                    >
                                        {stats[valueKey]}
                                    </p>
                                    <p className={LABEL_CLASS}>{label}</p>
                                </div>
                            </div>
                        </div>
                    )
                )}
            </div>

            {/* FILTER + SORT BAR */}
            <div className={FILTER_WRAPPER}>
                <div className="flex items-center gap-2">
                    <Filter className="w-5 h-5 text-purple-500" />
                    <h2 className="font-semibold text-gray-800">{FILTER_LABELS[filter]}</h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {/* Filter dropdown (now only all/today/week/month/year) */}
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        className={SELECT_CLASSES}
                    >
                        {FILTER_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                                {opt.charAt(0).toUpperCase() + opt.slice(1)}
                            </option>
                        ))}
                    </select>

                    {/* Sort buttons */}
                    <button
                        type="button"
                        onClick={() => setPrioritySort((v) => nextTri(v))}
                        className={[
                            sortBtnBase,
                            prioritySort === "none" ? sortBtnInactive : sortBtnActive,
                        ].join(" ")}
                    >
                        {iconForTri(prioritySort)}
                        Priority
                    </button>

                    <button
                        type="button"
                        onClick={() => setDueSort((v) => nextTri(v))}
                        className={[
                            sortBtnBase,
                            dueSort === "none" ? sortBtnInactive : sortBtnActive,
                        ].join(" ")}
                        title="asc: closest first, desc: farthest first"
                    >
                        {iconForTri(dueSort)}
                        Due Date
                    </button>

                    <button
                        type="button"
                        onClick={() => setCreatedSort((v) => nextTri(v))}
                        className={[
                            sortBtnBase,
                            createdSort === "none" ? sortBtnInactive : sortBtnActive,
                        ].join(" ")}
                        title="desc: newest first, asc: oldest first"
                    >
                        {iconForTri(createdSort)}
                        Create Date
                    </button>
                </div>
            </div>

            {/* TASK LIST */}
            <div className="space-y-4">
                {filteredAndSortedTasks.length === 0 ? (
                    <div className={EMPTY_STATE.wrapper}>
                        <div className={EMPTY_STATE.iconWrapper}>
                            <CalendarIcon className="w-8 h-8 text-purple-500" />
                        </div>
                        <h3 className="text-lg font-semibold">No tasks found</h3>
                        <p className="text-sm text-gray-500 mb-4">
                            {filter === "all"
                                ? "Create your first task to get started"
                                : "No tasks match this due date filter"}
                        </p>
                        <button onClick={() => setShowModal(true)} className={EMPTY_STATE.btn}>
                            Add New Task
                        </button>
                    </div>
                ) : (
                    filteredAndSortedTasks.map((task) => (
                        <TaskItem
                            key={task._id || task.id}
                            task={task}
                            onSave={handleTaskSave}
                            onRefresh={refreshTasks}
                            showCompleteCheckbox
                        />
                    ))
                )}
            </div>

            {/* MODAL */}
            <TaskModal
                isOpen={showModal || Boolean(selectedTask)}
                onClose={() => {
                    setShowModal(false);
                    setSelectedTask(null);
                }}
                taskToEdit={selectedTask}
                onSave={handleTaskSave}
            />
        </div>
    );
};

export default Dashboard;
