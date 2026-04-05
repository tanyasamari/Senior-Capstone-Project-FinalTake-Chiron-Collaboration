import React, { useEffect, useMemo, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

/* =========================
   Helpers
   ========================= */

function normalizeFramework(value) {
  const v = (value || "").toLowerCase();
  if (v.includes("cyber")) return "Cyber Essentials";
  if (v.includes("iso")) return "ISO 27001";
  if (v.includes("cmmc")) return "CMMC";
  return "Other";
}

export default function HomePage() {
  const navigate = useNavigate();
  const { claims, loading } = useAuth();
  const isAdmin = claims?.role === "admin";

  const [assessments, setAssessments] = useState([]);
  const [tasks, setTasks] = useState([]);

  /* =========================
     Firestore subscriptions
     ========================= */
  useEffect(() => {
    const unsubA = onSnapshot(collection(db, "assessments"), (snap) => {
      setAssessments(snap.docs.map((d) => d.data()));
    });

    const unsubT = onSnapshot(collection(db, "tasks"), (snap) => {
      setTasks(snap.docs.map((d) => d.data()));
    });

    return () => {
      unsubA();
      unsubT();
    };
  }, []);

  /* =========================
     Derive control stats
     ========================= */
  const controls = useMemo(() => {
    const list = [];
    assessments.forEach((a) => {
      Object.values(a.responses || {}).forEach((r) => {
        list.push({ title: r.title, answer: r.answer });
      });
    });
    return list;
  }, [assessments]);

  const completedControls = controls.filter((c) => c.answer === "yes").length;
  const totalControls = controls.length;

  const completedTasks = tasks.filter(
    (t) => Number(t.completion) >= Number(t.total)
  ).length;

  const overallProgress =
    totalControls > 0
      ? Math.round((completedControls / totalControls) * 100)
      : 0;

  const NAV_CARDS = [
    { title: "Dashboard", desc: "Compliance overview and metrics", route: "/dashboard", visible: true },
    { title: "Tasks", desc: "Remediation and action items", route: "/tasks", visible: isAdmin, completed: completedTasks, total: tasks.length },
    { title: "Controls", desc: "Compliance controls and requirements", route: "/controls", visible: isAdmin, completed: completedControls, total: totalControls },
    { title: "Monitoring", desc: "Continuous compliance monitoring", route: "/monitoring", visible: isAdmin },
    { title: "Event History", desc: "Audit and compliance activity log", route: "/history", visible: isAdmin },
    { title: "Evidence Library", desc: "Uploaded compliance evidence", route: "/library", visible: isAdmin },
    { title: "Audit Hub", desc: "Assessments and certifications", route: "/audit", visible: true },
    { title: "Support", desc: "Help and support resources", route: "/support", visible: true },
    { title: "About", desc: "About the Chiron platform", route: "/aboutpage", visible: true },
  ];

  if (loading) return null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* ✅ Sticky Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b shadow-sm px-6 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-semibold">Quick Start</h1>
            <UserProfileDropdown />
          </div>
        </header>

        {/* ✅ Scrollable content */}
        <section className="flex-1 overflow-y-auto p-6 pt-12">
          {/* Progress Bar */}
          <div className="mb-6">
            <p className="text-gray-600 mb-1">
              You are progressing toward compliance readiness
            </p>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-yellow-500 h-2 rounded-full transition-all"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <p className="text-sm text-gray-500 mt-1">
              {overallProgress}% completed
            </p>
          </div>

          {/* Navigation Cards */}
          <div className="space-y-4">
            {NAV_CARDS.filter((c) => c.visible).map((card) => (
              <div
                key={card.route}
                onClick={() => navigate(card.route)}
                className="group bg-white rounded-lg p-4 flex justify-between items-center cursor-pointer border shadow-sm hover:shadow-md transition"
              >
                <div>
                  <h2 className="text-lg font-medium text-blue-800">
                    {card.title}
                  </h2>
                  <p className="text-sm text-gray-500">{card.desc}</p>
                </div>

                <div className="flex items-center gap-4">
                  {Number.isFinite(card.total) && (
                    <span className="text-gray-600 text-sm">
                      {card.completed}/{card.total}
                    </span>
                  )}
                  <ArrowRight
                    size={18}
                    className="text-gray-400 group-hover:text-blue-600 transition"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
