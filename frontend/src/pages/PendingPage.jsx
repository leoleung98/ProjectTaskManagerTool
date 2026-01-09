import React, { useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
    ListChecks,
    Filter,
    Clock,
    Plus,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
} from "lucide-react";

import TaskItem from "../components/TaskItem";
import TaskModal from "../components/TaskModal";
import { layoutClasses } from "../assets/dummy";

// normalize completed value from backend
const isCompleted = (val) =>
    val === true ||
    val === 1 ||
    val === "1" ||
    (typeof val === "string" && val.toLowerCase() === "yes") ||
    (typeof val === "string" && val.toLowerCase() === "true");

const priorityOrder = { high: 3, medium: 2, low: 1 };

/**
 * Safe date parsing:
 * - ISO strings
 * - timestamps (seconds or ms)
 * - Excel serial days (e.g., 46027.559...)
 * - missing/invalid -> 0
 */
const parseToMs = (v) => {
    if (v == null || v === "") return 0;

    if (v instanceof Date) return v.getTime();

    if (typeof v === "number") {
        // Excel serial date range (roughly)
        if (v > 20000 && v < 80000) {
            const excelEpoch = new Date("1899-12-30T00:00:00Z").getTime();
            return excelEpoch + v * 24 * 60 * 60 * 1000;
        }
        // seconds vs ms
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
    parseToMs(t.createAt ?? t.created_time ?? t.createdTime ?? t.created);

// Change fallbacks here if your backend uses different due-date fields
const getDueMs = (t) =>
    parseToMs(t.dueDate ?? t.due_date ?? t.neededByDate ?? t.neededBy);

// tri-state: "none" | "asc" | "desc"
const nextTri = (v) => (v === "none" ? "desc" : v === "desc" ? "asc" : "none");

const iconForTri = (v) => {
    if (v === "desc") return <ArrowDown className="w-4 h-4" />;
    if (v === "asc") return <ArrowUp className="w-4 h-4" />;
    return <ArrowUpDown className="w-4 h-4" />;
};

const PendingPage = () => {
    const { tasks = [], refreshTasks } = useOutletContext();

    // ✅ 3 independent buttons, each cycles 3 states
    const [prioritySort, setPrioritySort] = useState("none"); // desc=high→low, asc=low→high
    const [dueSort, setDueSort] = useState("none"); // asc=closest, desc=farthest
    const [createdSort, setCreatedSort] = useState("none"); // desc=newest, asc=oldest

    const [selectedTask, setSelectedTask] = useState(null);
    const [showModal, setShowModal] = useState(false);

    /* -------------------- FILTER + SORT -------------------- */
    const sortedPendingTasks = useMemo(() => {
        const pending = tasks.filter((t) => !isCompleted(t.completed));

        const comparePriority = (a, b) => {
            const aP = priorityOrder[a.priority?.toLowerCase()] || 0;
            const bP = priorityOrder[b.priority?.toLowerCase()] || 0;
            return prioritySort === "desc" ? bP - aP : aP - bP;
        };

        const compareDue = (a, b) => {
            const aD = getDueMs(a);
            const bD = getDueMs(b);
            // asc = closest first (smallest ms), desc = farthest first (largest ms)
            return dueSort === "asc" ? aD - bD : bD - aD;
        };

        const compareCreated = (a, b) => {
            const aC = getCreatedMs(a);
            const bC = getCreatedMs(b);
            // desc = newest first (largest ms), asc = oldest first (smallest ms)
            return createdSort === "desc" ? bC - aC : aC - bC;
        };

        return [...pending].sort((a, b) => {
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
    }, [tasks, prioritySort, dueSort, createdSort]);

    /* -------------------- UI -------------------- */
    const sortBtnBase =
        "inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition " +
        "focus:outline-none focus:ring-2 focus:ring-purple-300";

    const sortBtnActive =
        "bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100";

    const sortBtnInactive =
        "bg-white border-gray-200 text-gray-700 hover:bg-gray-50";

    return (
        <div className={layoutClasses.container}>
            {/* HEADER */}
            <div className={layoutClasses.headerWrapper}>
                <div>
                    <h1 className="text-2xl md:text-3xl font-bold text-gray-800 flex items-center gap-2">
                        <ListChecks className="text-purple-500" />
                        Pending Tasks
                    </h1>
                    <p className="text-sm text-gray-500 mt-1 ml-7">
                        {sortedPendingTasks.length} task
                        {sortedPendingTasks.length !== 1 && "s"} needing your attention
                    </p>
                </div>

                {/* SORT */}
                <div className={layoutClasses.sortBox}>
                    <div className="flex items-center gap-2 text-gray-700 font-medium">
                        <Filter className="w-4 h-4 text-purple-500" />
                        Sort
                    </div>

                    <div className="flex flex-wrap gap-2">
                        {/* Priority */}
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

                        {/* Due date */}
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

                        {/* Create date */}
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
            </div>

            {/* ADD TASK BOX */}
            <div className={layoutClasses.addBox} onClick={() => setShowModal(true)}>
                <div className="flex items-center justify-center gap-3 text-gray-500 group-hover:text-purple-600 transition-colors">
                    <div className="w-8 h-8 rounded-full bg-white flex items-center justify-center shadow-sm group-hover:shadow-md">
                        <Plus className="text-purple-500" size={18} />
                    </div>
                    <span className="font-medium">Add New Task</span>
                </div>
            </div>

            {/* LIST */}
            <div className="space-y-4 mt-6">
                {sortedPendingTasks.length === 0 ? (
                    <div className={layoutClasses.emptyState}>
                        <div className={layoutClasses.emptyIconBg}>
                            <Clock className="w-8 h-8 text-purple-500" />
                        </div>
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">
                            All caught up!
                        </h3>
                        <p className="text-sm text-gray-500 mb-4">
                            No pending tasks — great work!
                        </p>
                        <button
                            onClick={() => setShowModal(true)}
                            className={layoutClasses.emptyBtn}
                        >
                            Create New Task
                        </button>
                    </div>
                ) : (
                    sortedPendingTasks.map((task) => (
                        <TaskItem
                            key={task._id || task.id}
                            task={task}
                            showCompleteCheckbox
                            onRefresh={refreshTasks}
                            onSave={refreshTasks}
                            onEdit={() => {
                                setSelectedTask(task);
                                setShowModal(true);
                            }}
                        />
                    ))
                )}
            </div>

            {/* MODAL */}
            <TaskModal
                isOpen={showModal || !!selectedTask}
                taskToEdit={selectedTask}
                onClose={() => {
                    setShowModal(false);
                    setSelectedTask(null);
                    refreshTasks();
                }}
                onSave={() => {
                    refreshTasks();
                    setShowModal(false);
                    setSelectedTask(null);
                }}
            />
        </div>
    );
};

export default PendingPage;
