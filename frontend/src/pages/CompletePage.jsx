import React, { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import {
    CheckCircle2,
    Filter,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
} from "lucide-react";

import TaskItem from "../components/TaskItem";
import { CT_CLASSES } from "../assets/dummy";

// normalize completed value from backend (same idea as Pending)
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
        return v < 1e12 ? v * 1000 : v; // seconds vs ms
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

const CompletePage = () => {
    const { tasks = [], refreshTasks } = useOutletContext();

    // ✅ same tri-state buttons as PendingPage
    const [prioritySort, setPrioritySort] = useState("none"); // desc=high→low, asc=low→high
    const [dueSort, setDueSort] = useState("none"); // asc=closest, desc=farthest
    const [createdSort, setCreatedSort] = useState("none"); // desc=newest, asc=oldest

    /* -------------------- COMPLETED + SORTED TASKS -------------------- */
    const sortedCompletedTasks = useMemo(() => {
        const completed = [...tasks].filter((t) => isCompleted(t.completed));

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

        return completed.sort((a, b) => {
            // Fixed precedence: Priority → Due → Created (same as Pending)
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
        <div className={CT_CLASSES.page}>
            {/* HEADER */}
            <div className={CT_CLASSES.header}>
                <div className={CT_CLASSES.titleWrapper}>
                    <h1 className={CT_CLASSES.title}>
                        <CheckCircle2 className="text-purple-500 w-5 h-5 md:w-6 md:h-6" />
                        <span className="truncate">Completed Tasks</span>
                    </h1>

                    <p className={CT_CLASSES.subtitle}>
                        {sortedCompletedTasks.length} task
                        {sortedCompletedTasks.length !== 1 && "s"} marked as complete
                    </p>
                </div>
            </div>

            {/* SORT CONTROLS (same design as Pending) */}
            <div className={CT_CLASSES.sortContainer}>
                <div className={CT_CLASSES.sortBox}>
                    <div className={CT_CLASSES.filterLabel}>
                        <Filter className="w-4 h-4 text-purple-500" />
                        <span className="text-xs md:text-sm">Sort</span>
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

            {/* TASK LIST */}
            <div className={CT_CLASSES.list}>
                {sortedCompletedTasks.length === 0 ? (
                    <div className={CT_CLASSES.emptyState}>
                        <div className={CT_CLASSES.emptyIconWrapper}>
                            <CheckCircle2 className="w-6 h-6 md:w-8 md:h-8 text-purple-500" />
                        </div>
                        <h3 className={CT_CLASSES.emptyTitle}>No completed tasks yet!</h3>
                        <p className={CT_CLASSES.emptyText}>
                            Complete some tasks and they’ll appear here.
                        </p>
                    </div>
                ) : (
                    sortedCompletedTasks.map((task) => (
                        <TaskItem
                            key={task._id || task.id}
                            task={task}
                            onRefresh={refreshTasks}
                            showCompleteCheckbox={false}
                            className="opacity-90 hover:opacity-100 transition-opacity"
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default CompletePage;
