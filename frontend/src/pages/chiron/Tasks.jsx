import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
} from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import {
  CheckCircle,
  AlertTriangle,
  Lock,
  X,
  ChevronRight,
  Trash2,
  Pencil,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/* ===============================
   Framework Mapping
   =============================== */
const frameworkToAssessmentDoc = (framework) => {
  switch (framework) {
    case "ISO 27001:2022":
      return "iso27001-2022";
    case "ISO 27001:2019":
      return "iso27001-2019";
    case "Cybersecurity Maturity":
      return "cmmc";
    case "Cyber Essentials":
      return "cyber-essentials";
    case "NIST Cybersecurity":
      return "nist-csf";
    case "General Data Protection":
      return "gdpr";
    default:
      return null;
  }
};

/* ===============================
   Framework Sidebar
   =============================== */
const FRAMEWORKS = [
  { name: "ISO 27001:2022", logo: "/images/chiron/iso27001.png" },
  { name: "ISO 27001:2019", logo: "/images/chiron/iso27001.png" },
  { name: "Cybersecurity Maturity", logo: "/images/chiron/cmmc.png" },
  { name: "Cyber Essentials", logo: "/images/chiron/cyberess.png" },
  { name: "NIST Cybersecurity", logo: "/images/chiron/nistcsf.png" },
  { name: "General Data Protection", logo: "/images/chiron/gdpr.png" },
];

function TasksPage() {
  const user = useAuth();
  const navigate = useNavigate();

  const [tasks, setTasks] = useState([]);
  const [activeFramework, setActiveFramework] = useState(null);
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [controls, setControls] = useState([]);

  const [selectedTask, setSelectedTask] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  const [newTask, setNewTask] = useState({
    title: "",
    framework: "ISO 27001:2022",
    controlId: "",
    controlTitle: "",
    completion: 0,
    total: 5,
  });

  /* ===============================
     Load Tasks
     =============================== */
  useEffect(() => {
    const unsub = onSnapshot(collection(db, "tasks"), (snap) => {
      setTasks(
        snap.docs.map((d) => ({
          id: d.id,
          ...d.data(),
        }))
      );
    });
    return () => unsub();
  }, []);

  /* ===============================
     Load Controls
     =============================== */
  useEffect(() => {
    const loadControls = async () => {
      const assessmentId = frameworkToAssessmentDoc(newTask.framework);
      if (!assessmentId) return setControls([]);

      const snap = await getDocs(collection(db, "assessments"));
      const results = [];

      snap.forEach((docSnap) => {
        if (docSnap.id !== assessmentId) return;
        Object.entries(docSnap.data().responses || {}).forEach(
          ([controlId, r]) =>
            results.push({ controlId, title: r.title })
        );
      });

      setControls(results);
    };
    loadControls();
  }, [newTask.framework]);

  /* ===============================
     Filters
     =============================== */
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const frameworkMatch =
        !activeFramework || t.framework === activeFramework;

      const statusMatch =
        statusFilter === "All" ||
        (statusFilter === "Completed" &&
          t.completion >= t.total) ||
        (statusFilter === "Not Completed" &&
          t.completion < t.total);

      return frameworkMatch && statusMatch;
    });
  }, [tasks, activeFramework, statusFilter]);

  /* ===============================
     Task Actions
     =============================== */
  const toggleComplete = async () => {
    const isComplete = selectedTask.completion >= selectedTask.total;
    await updateDoc(doc(db, "tasks", selectedTask.id), {
      completion: isComplete ? 0 : selectedTask.total,
    });
    setSelectedTask(null);
  };

  const saveEdit = async () => {
    await updateDoc(doc(db, "tasks", selectedTask.id), {
      title: editTitle,
    });
    setSelectedTask(null);
  };

  const deleteTask = async () => {
    await deleteDoc(doc(db, "tasks", selectedTask.id));
    setSelectedTask(null);
  };

  /* ===============================
     Create Task
     =============================== */
  const handleAddTask = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "tasks"), {
      ...newTask,
      createdBy: user?.email || "unknown",
      createdAt: new Date(),
    });
    setShowForm(false);
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        <header className="sticky top-0 z-20 flex justify-between items-center bg-white shadow px-6 py-4">
          <h1 className="text-2xl font-semibold text-gray-800">
            Tasks
          </h1>
          <UserProfileDropdown user={user} />
        </header>

        <div className="flex flex-1">
          {/* SIDEBAR */}
          <aside className="w-72 bg-white border-r p-4 sticky top-16 h-[calc(100vh-4rem)] space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Frameworks
              </h3>
              {FRAMEWORKS.map((fw) => (
                <button
                  key={fw.name}
                  onClick={() =>
                    setActiveFramework(
                      activeFramework === fw.name ? null : fw.name
                    )
                  }
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-md ${
                    activeFramework === fw.name
                      ? "bg-yellow-100 text-yellow-800 font-semibold"
                      : "hover:bg-gray-100"
                  }`}
                >
                  <img src={fw.logo} className="w-6 h-6" />
                  {fw.name}
                </button>
              ))}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Completeness
              </h3>
              {["All", "Completed", "Not Completed"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                    statusFilter === s
                      ? "bg-yellow-100 text-yellow-800"
                      : "hover:bg-gray-100"
                  }`}
                >
                  {s === "Completed" && (
                    <CheckCircle size={16} className="text-green-500" />
                  )}
                  {s === "Not Completed" && (
                    <AlertTriangle size={16} className="text-yellow-500" />
                  )}
                  {s === "All" && (
                    <Lock size={16} className="text-gray-400" />
                  )}
                  {s}
                </button>
              ))}
            </div>
          </aside>

          {/* TASK LIST */}
          <section className="flex-1 p-8 space-y-6 overflow-y-auto">
            <div className="flex justify-end">
              <button
                onClick={() => setShowForm(true)}
                className="bg-yellow-400 hover:bg-yellow-500 text-white px-4 py-2 rounded-md text-sm font-medium"
              >
                + Create Task
              </button>
            </div>

            {filteredTasks.map((task) => {
              const isComplete = task.completion >= task.total;

              return (
                <div
                  key={task.id}
                  onClick={() => {
                    setSelectedTask(task);
                    setEditTitle(task.title);
                  }}
                  className="flex justify-between items-center bg-white rounded-lg shadow px-6 py-4 h-24 hover:shadow-lg cursor-pointer"
                >
                  <div className="min-w-0">
                    <h3 className="font-medium text-blue-800 truncate">
                      {task.title}
                    </h3>
                    <p className="text-sm text-gray-500 truncate">
                      {task.framework}
                      {task.controlTitle &&
                        ` • ${task.controlTitle}`}
                    </p>
                  </div>

                  {/* STATUS ICON + CHEVRON */}
                  <div className="flex items-center gap-2">
                    {isComplete ? (
                      <CheckCircle
                        size={18}
                        className="text-green-600"
                      />
                    ) : (
                      <AlertTriangle
                        size={18}
                        className="text-yellow-600"
                      />
                    )}
                    <ChevronRight className="text-gray-400" />
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* TASK ACTION POPUP */}
        {selectedTask && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-[380px] space-y-4 relative">
              <button
                onClick={() => setSelectedTask(null)}
                className="absolute top-3 right-3 text-gray-400"
              >
                <X size={18} />
              </button>

              <h3 className="font-semibold text-lg">Task Actions</h3>

              <input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="w-full border p-2 rounded"
              />

              <button
                onClick={saveEdit}
                className="w-full flex items-center gap-2 bg-blue-100 text-blue-700 px-3 py-2 rounded"
              >
                <Pencil size={16} /> Save Changes
              </button>

              <button
                onClick={toggleComplete}
                className="w-full flex items-center gap-2 bg-yellow-100 text-yellow-700 px-3 py-2 rounded"
              >
                {selectedTask.completion >= selectedTask.total
                  ? "Mark Incomplete"
                  : "Mark Complete"}
              </button>

              {selectedTask.controlId && (
                <button
                  onClick={() =>
                    navigate(
                      `/evidence/${frameworkToAssessmentDoc(
                        selectedTask.framework
                      )}/${selectedTask.controlId}`
                    )
                  }
                  className="w-full bg-gray-100 px-3 py-2 rounded"
                >
                  Go to Evidence
                </button>
              )}

              <button
                onClick={deleteTask}
                className="w-full flex items-center gap-2 bg-red-100 text-red-700 px-3 py-2 rounded"
              >
                <Trash2 size={16} /> Delete Task
              </button>
            </div>
          </div>
        )}

        {/* CREATE TASK MODAL */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl p-6 w-[420px] relative">
              <button
                onClick={() => setShowForm(false)}
                className="absolute top-3 right-3 text-gray-400"
              >
                <X size={18} />
              </button>

              <h2 className="text-lg font-semibold mb-4">
                Create New Task
              </h2>

              <form onSubmit={handleAddTask} className="space-y-3">
                <input
                  type="text"
                  placeholder="Task title"
                  value={newTask.title}
                  onChange={(e) =>
                    setNewTask({
                      ...newTask,
                      title: e.target.value,
                    })
                  }
                  className="w-full border p-2 rounded"
                  required
                />

                <select
                  value={newTask.framework}
                  onChange={(e) =>
                    setNewTask({
                      ...newTask,
                      framework: e.target.value,
                      controlId: "",
                      controlTitle: "",
                    })
                  }
                  className="w-full border p-2 rounded"
                >
                  {FRAMEWORKS.map((fw) => (
                    <option key={fw.name}>{fw.name}</option>
                  ))}
                </select>

                <select
                  value={newTask.controlId}
                  onChange={(e) => {
                    const c = controls.find(
                      (x) => x.controlId === e.target.value
                    );
                    setNewTask({
                      ...newTask,
                      controlId: c?.controlId || "",
                      controlTitle: c?.title || "",
                    });
                  }}
                  className="w-full border p-2 rounded"
                >
                  <option value="">
                    Optional: Link to control
                  </option>
                  {controls.map((c) => (
                    <option key={c.controlId} value={c.controlId}>
                      {c.title}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  className="w-full bg-yellow-400 hover:bg-yellow-500 text-white py-2 rounded font-medium"
                >
                  Add Task
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default TasksPage;
