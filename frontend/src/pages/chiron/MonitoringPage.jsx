import React, { useEffect, useState } from "react";
import Sidebar from "../../components/chiron/Sidebar";
import { PieChart, Pie, Cell } from "recharts";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { useAuth } from "../../context/AuthContext";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

/* Pie colors */
const COLORS = ["#F59E0B", "#FCD34D"];

/* Explicit framework → logo mapping (FIXES Cyber Essentials) */
const FRAMEWORK_META = {
  "ISO 27001:2022": "/images/chiron/iso27001.png",
  "ISO 27001:2019": "/images/chiron/iso27001.png",
  "ISO 27001:2015": "/images/chiron/iso27001.png",
  "Cybersecurity Maturity Model Certification": "/images/chiron/cmmc.png",
  "NIST Cybersecurity Framework": "/images/chiron/nistcsf.png",
  "Cyber Essentials": "/images/chiron/cyberess.png",
  "GDPR Certification": "/images/chiron/gdpr.png",
};

/* Dummy fallback data for demo completeness */
const DUMMY_FRAMEWORKS = [
  { name: "ISO 27001:2015", completed: 18, total: 25 },
  { name: "ISO 27001:2019", completed: 21, total: 70 },
  { name: "NIST Cybersecurity Framework", completed: 21, total: 70 },
  { name: "Cyber Essentials", completed: 21, total: 70 },
  { name: "GDPR Certification", completed: 21, total: 70 },
];

/* Normalize Firestore framework names */
const normalizeFramework = (framework, version) => {
  if (!framework) return "Unknown";

  if (framework === "ISO 27001" && version)
    return `ISO 27001:${version}`;

  if (framework === "CMMC")
    return "Cybersecurity Maturity Model Certification";

  if (framework === "NIST Cybersecurity")
    return "NIST Cybersecurity Framework";

  return framework;
};

function MonitoringPage() {
  const user = useAuth();
  const [frameworks, setFrameworks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMonitoringData = async () => {
      try {
        const snap = await getDocs(collection(db, "assessments"));
        const aggregated = {};

        /* 1. Build real data from Firestore */
        snap.forEach((docSnap) => {
          const data = docSnap.data();
          const name = normalizeFramework(
            data.framework,
            data.version
          );

          const responses = data.responses || {};
          const total = Object.keys(responses).length;
          const completed = Object.values(responses).filter(
            (r) => r.answer === "yes"
          ).length;

          aggregated[name] = {
            name,
            completed,
            total,
            logo: FRAMEWORK_META[name],
          };
        });

        /* 2. Inject dummy frameworks if missing */
        DUMMY_FRAMEWORKS.forEach((fw) => {
          if (!aggregated[fw.name]) {
            aggregated[fw.name] = {
              ...fw,
              logo: FRAMEWORK_META[fw.name],
            };
          }
        });

        setFrameworks(Object.values(aggregated));
      } catch (err) {
        console.error("Failed to load monitoring data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadMonitoringData();
  }, []);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto">
        {/* Top Bar */}
        <header className="flex justify-between items-center bg-white shadow px-6 py-4">
          <h1 className="text-2xl font-semibold text-gray-800">
            Compliance Overview
          </h1>
          <UserProfileDropdown user={user} />
        </header>

        {/* Framework Grid */}
        <section className="p-6">
          {loading ? (
            <p className="text-gray-500">Loading compliance data…</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {frameworks.map((fw, idx) => {
                const remaining = fw.total - fw.completed;
                const completion =
                  fw.total > 0
                    ? Math.round((fw.completed / fw.total) * 100)
                    : 0;

                const chartData = [
                  { name: "Completed", value: fw.completed },
                  { name: "Remaining", value: remaining },
                ];

                return (
                  <div
                    key={idx}
                    className="bg-white rounded-xl shadow hover:shadow-md transition p-6 flex flex-col justify-between"
                  >
                    {/* Header */}
                    <div className="flex items-center mb-4">
                      <img
                        src={fw.logo}
                        alt={`${fw.name} logo`}
                        className="w-16 h-16 mr-4 object-contain"
                      />
                      <h2 className="text-lg font-medium text-gray-800">
                        {fw.name}
                      </h2>
                    </div>

                    <p className="text-sm text-gray-500 mb-2">
                      {completion}% completed
                    </p>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-gray-600 text-sm">Progress</p>
                        <p className="font-semibold text-gray-800">
                          {fw.completed} of {fw.total} controls
                        </p>
                      </div>

                      <PieChart width={80} height={80}>
                        <Pie
                          data={chartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={20}
                          outerRadius={35}
                          paddingAngle={2}
                          dataKey="value"
                        >
                          {chartData.map((_, i) => (
                            <Cell
                              key={i}
                              fill={COLORS[i % COLORS.length]}
                            />
                          ))}
                        </Pie>
                      </PieChart>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default MonitoringPage;
