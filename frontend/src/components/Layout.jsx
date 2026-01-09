import React, { useCallback, useEffect, useState, useMemo } from "react";
import Axios from "axios";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import { Circle, TrendingUp, Zap, Clock } from "lucide-react";
import { Outlet } from "react-router-dom";

const Layout = ({ onLogout, user }) => {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const { data: payload } = await Axios.get(
        "http://localhost:4000/api/tasks/gp",
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const arr = Array.isArray(payload)
        ? payload
        : Array.isArray(payload.tasks)
        ? payload.tasks
        : [];

      setTasks(arr);
    } catch (err) {
      console.error("Error fetching tasks:", err);
      setError(err.message || "Failed to fetch tasks");
      if (err.response?.status === 401) {
        console.warn("401 received, token rejected by backend");
        onLogout();
      }
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const stats = useMemo(() => {
    const completedTasks = tasks.filter(
      (t) =>
        t.completed === true ||
        t.completed === 1 ||
        (typeof t.completed === "string" && t.completed.toLowerCase() === "yes")
    ).length;

    const totalCount = tasks.length;
    const pendingCount = totalCount - completedTasks;
    const completionPercentage = totalCount
      ? Math.round((completedTasks / totalCount) * 100)
      : 0;

    return { totalCount, completedTasks, pendingCount, completionPercentage };
  }, [tasks]);

  const StatCard = ({ title, value, icon }) => (
    <div className="p-2 sm:p-3 rounded-xl bg-white shadow-sm border border-purple-100 hover:shadow-md transition-all">
      <div className="flex items-center gap-2">
        <div className="p-1.5 rounded-lg bg-purple-100">{icon}</div>
        <div>
          <p className="text-lg font-bold text-purple-600">{value}</p>
          <p className="text-xs text-gray-500">{title}</p>
        </div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-purple-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-red-600 bg-red-50 p-4 rounded-xl">
          <p className="font-medium">Error Loading Tasks</p>
          <p className="text-sm">{error}</p>
          <button
            onClick={fetchTasks}
            className="
              mt-3 px-4 py-2
              bg-red-100 text-red-600
              rounded
              cursor-pointer
              hover:bg-red-200
              active:bg-red-300
              transition
            "
          >
            Try Again
          </button>

        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar user={user} onLogout={onLogout} />
      <Sidebar user={user} tasks={tasks} />

      <div className="ml-0 xl:ml-64 pt-16 p-4">
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          <div className="xl:col-span-2">
            <Outlet context={{ tasks, refreshTasks: fetchTasks }} />
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl p-5 border">
              <h3 className="font-semibold flex items-center gap-2 mb-4">
                <TrendingUp className="w-5 h-5 text-purple-500" />
                Task Statistics
              </h3>

              <div className="grid grid-cols-2 gap-4">
                <StatCard
                  title="Total Tasks"
                  value={stats.totalCount}
                  icon={<Circle />}
                />
                <StatCard
                  title="Completed"
                  value={stats.completedTasks}
                  icon={<Circle />}
                />
                <StatCard
                  title="Pending"
                  value={stats.pendingCount}
                  icon={<Circle />}
                />
                <StatCard
                  title="Completion %"
                  value={`${stats.completionPercentage}%`}
                  icon={<Zap />}
                />
              </div>
            </div>

            <div className="bg-white rounded-xl p-5 border">
              <h3 className="font-semibold flex items-center gap-2 mb-4">
                <Clock className="w-5 h-5 text-purple-500" />
                Recent Activity
              </h3>

              {tasks.slice(0, 3).map((task) => (
                <div
                  key={task.id || task._id}
                  className="flex justify-between p-3 rounded hover:bg-purple-50"
                >
                  <div>
                    <p className="text-sm font-medium">
                      {task.title || "Untitled Task"}
                    </p>
                    <p className="text-xs text-gray-500">
                      {task.createAt
                        ? new Date(task.createAt).toLocaleDateString()
                        : "No date"}
                    </p>
                  </div>

                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      task.completed
                        ? "bg-green-100 text-green-700"
                        : "bg-fuchsia-100 text-fuchsia-700"
                    }`}
                  >
                    {task.completed ? "Done" : "Pending"}
                  </span>
                </div>
              ))}
              {tasks.length === 0 && (
                <div className="text-center py-4 sm:py-6 px-2">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto sm:mb-4 rounded-full bg-purple-100 flex items-center justify-center">
                    <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-purple-500" />
                    </div>

                    <p className="text-sm text-gray-500">
                    No recent activity
                    </p>

                    <p className="text-xs text-gray-400 mt-1">
                    Tasks will appear here
                    </p>
                </div>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;
