import React, { useEffect, useMemo, useState } from "react";
import { getAuth } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { collection, onSnapshot } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";

import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";

/* =========================
   Helpers
   ========================= */

function toDateMaybe(v) {
  if (!v) return null;
  if (typeof v?.toDate === "function") return v.toDate();
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(0, 0, 0, 0);
  return d;
}

function dayKey(date) {
  if (!date) return null;
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

function normalizeFramework(value) {
  const v = (value || "").toLowerCase();
  if (v.includes("cyber")) return "Cyber Essentials";
  if (v.includes("iso")) return "ISO 27001";
  if (v.includes("cmmc")) return "CMMC";
  return value || "Unknown";
}

function clampPct(n) {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, n));
}

const COLORS = {
  green: "#22c55e",
  red: "#ef4444",
  yellow: "#f59e0b",
  blue: "#3b82f6",
  purple: "#a855f7",
};

/* =========================
   Dashboard
   ========================= */

export default function DashboardPage() {
  const auth = getAuth();
  const navigate = useNavigate();

  const [assessments, setAssessments] = useState([]);
  const [tasks, setTasks] = useState([]);

  const [frameworkFilter, setFrameworkFilter] = useState("All");

  /* Auth guard */
  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => {
      if (!u) navigate("/login");
    });
    return unsub;
  }, [auth, navigate]);

  /* Firestore subscriptions */
  useEffect(() => {
    const unsubA = onSnapshot(collection(db, "assessments"), (snap) => {
      setAssessments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    const unsubT = onSnapshot(collection(db, "tasks"), (snap) => {
      setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });

    return () => {
      unsubA();
      unsubT();
    };
  }, []);

  /* Normalize */
  const assessmentsNorm = useMemo(
    () =>
      assessments.map((a) => ({
        ...a,
        frameworkNorm: normalizeFramework(a.framework),
        submittedAtDate: toDateMaybe(a.submittedAt),
      })),
    [assessments]
  );

  const tasksNorm = useMemo(
    () =>
      tasks.map((t) => {
        const total = Number(t.total) || 0;
        const completion = Number(t.completion) || 0;
        return {
          ...t,
          frameworkNorm: normalizeFramework(t.framework),
          createdAtDate: toDateMaybe(t.createdAt),
          progressPct: total > 0 ? clampPct((completion / total) * 100) : 0,
          isDone: total > 0 && completion >= total,
        };
      }),
    [tasks]
  );

  /* Filter */
  const assessmentsFiltered =
    frameworkFilter === "All"
      ? assessmentsNorm
      : assessmentsNorm.filter((a) => a.frameworkNorm === frameworkFilter);

  const tasksFiltered =
    frameworkFilter === "All"
      ? tasksNorm
      : tasksNorm.filter((t) => t.frameworkNorm === frameworkFilter);

  /* =====================
     Control stats
     ===================== */
  const controlStats = useMemo(() => {
    let controlsTotal = 0;
    let passed = 0;
    let failed = 0;

    let evidenceRequired = 0;
    let evidenceUploaded = 0;

    const perFramework = {};

    assessmentsFiltered.forEach((a) => {
      const fw = a.frameworkNorm;
      perFramework[fw] ||= {
        framework: fw,
        passed: 0,
        failed: 0,
        missingEvidence: 0,
      };

      Object.values(a.responses || {}).forEach((r) => {
        controlsTotal++;
        if (r.answer === "yes") {
          passed++;
          perFramework[fw].passed++;
        }
        if (r.answer === "no") {
          failed++;
          perFramework[fw].failed++;
        }

        if (r.requiresEvidence) {
          evidenceRequired++;
          if (r.evidence) evidenceUploaded++;
          else perFramework[fw].missingEvidence++;
        }
      });
    });

    const compliancePct =
      controlsTotal > 0 ? Math.round((passed / controlsTotal) * 100) : 0;

    const evidencePct =
      evidenceRequired > 0
        ? Math.round((evidenceUploaded / evidenceRequired) * 100)
        : 100;

    const auditReadinessPct = Math.round(
      (compliancePct + evidencePct) / 2
    );

    return {
      controlsTotal,
      passed,
      failed,
      compliancePct,
      auditReadinessPct,
      perFramework: Object.values(perFramework),
    };
  }, [assessmentsFiltered]);

  /* =====================
     Task stats
     ===================== */
  const taskStats = useMemo(() => {
    const total = tasksFiltered.length;
    const completed = tasksFiltered.filter((t) => t.isDone).length;
    const inProgress = total - completed;

    const avgPct =
      total > 0
        ? Math.round(
            tasksFiltered.reduce((s, t) => s + t.progressPct, 0) / total
          )
        : 0;

    return { total, completed, inProgress, avgPct };
  }, [tasksFiltered]);

  /* =====================
     Risk controls
     ===================== */
  const riskControls = useMemo(() => {
    const taskByControl = new Map();
    tasksFiltered.forEach((t) =>
      taskByControl.set(`${t.frameworkNorm}::${t.controlId}`, t)
    );

    const list = [];
    assessmentsFiltered.forEach((a) => {
      Object.entries(a.responses || {}).forEach(([key, r]) => {
        if (
          r.answer === "no" ||
          (r.requiresEvidence && !r.evidence)
        ) {
          list.push({
            framework: a.frameworkNorm,
            title: r.title,
            controlKey: key,
            failed: r.answer === "no",
            missingEvidence: r.requiresEvidence && !r.evidence,
            task: taskByControl.get(`${a.frameworkNorm}::${key}`),
          });
        }
      });
    });

    return list.slice(0, 8);
  }, [assessmentsFiltered, tasksFiltered]);

  /* =====================
     7-day activity
     ===================== */
  const activityTrend = useMemo(() => {
    const base = {};
    for (let i = 6; i >= 0; i--) {
      const k = dayKey(daysAgo(i));
      base[k] = { day: k.slice(5), tasks: 0, assessments: 0 };
    }

    tasksFiltered.forEach((t) => {
      const k = dayKey(t.createdAtDate);
      if (base[k]) base[k].tasks++;
    });

    assessmentsFiltered.forEach((a) => {
      const k = dayKey(a.submittedAtDate);
      if (base[k]) base[k].assessments++;
    });

    return Object.values(base);
  }, [tasksFiltered, assessmentsFiltered]);

  /* =====================
     Render
     ===================== */
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b shadow-sm px-6 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-semibold">
              Compliance Dashboard
            </h1>
            <div className="flex gap-3 items-center">
              <FrameworkSelect
                value={frameworkFilter}
                onChange={setFrameworkFilter}
              />
              <UserProfileDropdown />
            </div>
          </div>
        </header>

        {/* KPIs */}
        <section className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
          <KPI title="Controls Assessed" value={controlStats.controlsTotal} />
          <KPI
            title="Compliance Score"
            value={`${controlStats.compliancePct}%`}
          />
          <KPI
            title="Audit Readiness"
            value={`${controlStats.auditReadinessPct}%`}
          />
          <KPI
            title="Remediation Tasks"
            value={taskStats.total}
            sub={`${taskStats.avgPct}% avg`}
          />
          <KPI title="Tasks In Progress" value={taskStats.inProgress} />
        </section>

        {/* Charts */}
        <section className="px-6 grid grid-cols-1 xl:grid-cols-3 gap-6">
          <Card title="Control Compliance">
            <ChartPie
              data={[
                { name: "Passed", value: controlStats.passed },
                { name: "Failed", value: controlStats.failed },
              ]}
            />
          </Card>

          <Card title="Remediation Tasks">
            <ChartBar
              data={[
                { name: "Completed", value: taskStats.completed },
                { name: "In Progress", value: taskStats.inProgress },
              ]}
            />
          </Card>

          <Card title="7-Day Activity">
            <ChartLine data={activityTrend} />
          </Card>
        </section>

        {/* Risks */}
        <section className="p-6">
          <Card title="Top Risk Controls">
            <div className="space-y-3">
              {riskControls.length === 0 ? (
                <p className="text-sm text-gray-500">
                  No high-risk controls detected.
                </p>
              ) : (
                riskControls.map((r) => (
                  <div
                    key={`${r.framework}-${r.controlKey}`}
                    className="p-4 border rounded-xl bg-white"
                  >
                    <div className="text-xs text-gray-500">
                      {r.framework} • {r.controlKey}
                    </div>
                    <div className="font-semibold">{r.title}</div>
                    <div className="flex gap-2 mt-2">
                      {r.failed && <Badge red>Failed</Badge>}
                      {r.missingEvidence && (
                        <Badge yellow>Missing Evidence</Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </section>
      </main>
    </div>
  );
}

/* =========================
   Small Components
   ========================= */

const FrameworkSelect = ({ value, onChange }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="border rounded-lg px-3 py-2 text-sm"
  >
    {["All", "Cyber Essentials", "ISO 27001", "CMMC"].map((f) => (
      <option key={f}>{f}</option>
    ))}
  </select>
);

const KPI = ({ title, value, sub }) => (
  <div className="bg-white p-5 rounded-2xl border shadow-sm">
    <p className="text-sm text-gray-500">{title}</p>
    <p className="text-3xl font-bold">{value}</p>
    {sub && <p className="text-xs text-gray-500">{sub}</p>}
  </div>
);

const Card = ({ title, children }) => (
  <div className="bg-white p-6 rounded-2xl border shadow-sm">
    <h3 className="text-lg font-semibold mb-4">{title}</h3>
    {children}
  </div>
);

const Badge = ({ children, red, yellow }) => (
  <span
    className={`text-xs px-3 py-1 rounded-full ${
      red
        ? "bg-red-100 text-red-700"
        : yellow
        ? "bg-yellow-100 text-yellow-800"
        : "bg-gray-100"
    }`}
  >
    {children}
  </span>
);

const ChartPie = ({ data }) => (
  <ResponsiveContainer width="100%" height={240}>
    <PieChart>
      <Pie data={data} dataKey="value" label>
        <Cell fill={COLORS.green} />
        <Cell fill={COLORS.red} />
      </Pie>
      <Tooltip />
      <Legend />
    </PieChart>
  </ResponsiveContainer>
);

const ChartBar = ({ data }) => (
  <ResponsiveContainer width="100%" height={240}>
    <BarChart data={data}>
      <XAxis dataKey="name" />
      <YAxis />
      <Tooltip />
      <Bar dataKey="value" fill={COLORS.blue} />
    </BarChart>
  </ResponsiveContainer>
);

const ChartLine = ({ data }) => (
  <ResponsiveContainer width="100%" height={240}>
    <LineChart data={data}>
      <XAxis dataKey="day" />
      <YAxis />
      <Tooltip />
      <Line dataKey="tasks" stroke={COLORS.blue} />
      <Line dataKey="assessments" stroke={COLORS.green} />
    </LineChart>
  </ResponsiveContainer>
);
