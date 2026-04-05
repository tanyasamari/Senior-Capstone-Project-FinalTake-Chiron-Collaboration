import React, { useEffect, useMemo, useState } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { useAuth } from "../../context/AuthContext";

/* =========================
   Framework definitions
   ========================= */
const FRAMEWORKS = [
  { name: "ISO 27001:2022", logo: "/images/chiron/iso27001.png" },
  { name: "ISO 27001:2019", logo: "/images/chiron/iso27001.png" },
  { name: "Cybersecurity Maturity", logo: "/images/chiron/cmmc.png" },
  { name: "Cyber Essentials", logo: "/images/chiron/cyberess.png" },
  { name: "NIST Cybersecurity", logo: "/images/chiron/nistcsf.png" },
  { name: "General Data Protection", logo: "/images/chiron/gdpr.png" },
];

/* =========================
   Normalize ALL frameworks
   ========================= */
const normalizeFramework = (raw) => {
  if (!raw) return "Unknown";

  if (raw === "ISO 27001" || raw.startsWith("ISO 27001"))
    return "ISO 27001";

  if (raw === "CMMC" || raw === "Cybersecurity Maturity")
    return "Cybersecurity Maturity";

  if (raw === "Cyber Essentials")
    return "Cyber Essentials";

  if (raw === "NIST Cybersecurity")
    return "NIST Cybersecurity";

  if (raw === "General Data Protection" || raw === "GDPR")
    return "General Data Protection";

  return raw;
};

/* =========================
   Framework color mapping
   ========================= */
const FRAMEWORK_STYLES = {
  "ISO 27001": "border-green-500 bg-green-100 text-green-800",
  "Cyber Essentials": "border-blue-500 bg-blue-100 text-blue-800",
  "Cybersecurity Maturity": "border-purple-500 bg-purple-100 text-purple-800",
  "NIST Cybersecurity": "border-yellow-500 bg-yellow-100 text-yellow-800",
  "General Data Protection": "border-red-500 bg-red-100 text-red-800",
};

const getFrameworkStyle = (framework) =>
  FRAMEWORK_STYLES[normalizeFramework(framework)] ||
  "border-gray-400 bg-gray-100 text-gray-700";

function EventHistoryPage() {
  const user = useAuth();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFramework, setActiveFramework] = useState(null);

  /* =========================
     Load submitted assessments
     ========================= */
  useEffect(() => {
    const loadEvents = async () => {
      const auditEvents = [];
      const snap = await getDocs(collection(db, "assessments"));

      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data.status !== "submitted") return;

        auditEvents.push({
          id: docSnap.id,
          title: `${data.framework} assessment submitted`,
          description: `Submitted by ${
            data.submittedBy?.email || "admin"
          }`,
          timestamp: data.submittedAt?.toDate() || null,
          framework: normalizeFramework(data.framework),
        });
      });

      auditEvents.sort(
        (a, b) =>
          (b.timestamp?.getTime() || 0) -
          (a.timestamp?.getTime() || 0)
      );

      setEvents(auditEvents);
      setLoading(false);
    };

    loadEvents();
  }, []);

  /* =========================
     FIXED framework filtering
     ========================= */
  const filteredEvents = useMemo(() => {
    if (!activeFramework) return events;

    const selected = normalizeFramework(activeFramework);

    return events.filter(
      (e) => normalizeFramework(e.framework) === selected
    );
  }, [events, activeFramework]);

  /* =========================
     Group by date
     ========================= */
  const groupedEvents = useMemo(() => {
    return filteredEvents.reduce((acc, event) => {
      const day = event.timestamp
        ? event.timestamp.toLocaleDateString()
        : "Unknown Date";

      if (!acc[day]) acc[day] = [];
      acc[day].push(event);
      return acc;
    }, {});
  }, [filteredEvents]);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="flex justify-between items-center bg-white shadow px-6 py-4 sticky top-0 z-10">
          <h1 className="text-2xl font-semibold text-gray-800">
            Assessment Submissions
          </h1>
          <UserProfileDropdown user={user} />
        </header>

        <div className="flex flex-1">
          {/* LEFT FILTER SIDEBAR */}
          <aside className="w-72 bg-white border-r p-4 flex flex-col space-y-4 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            <h3 className="text-sm font-semibold text-gray-600 mb-2">
              Frameworks
            </h3>

            <button
              onClick={() => setActiveFramework(null)}
              className={`w-full px-3 py-2 rounded-md text-sm text-left ${
                !activeFramework
                  ? "bg-yellow-100 text-yellow-800 font-medium"
                  : "hover:bg-gray-100"
              }`}
            >
              All Frameworks
            </button>

            <div className="space-y-1">
              {FRAMEWORKS.map((fw) => {
                const active = activeFramework === fw.name;
                return (
                  <button
                    key={fw.name}
                    onClick={() =>
                      setActiveFramework(active ? null : fw.name)
                    }
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition ${
                      active
                        ? "bg-yellow-100 text-yellow-800 font-semibold"
                        : "hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    <img
                      src={fw.logo}
                      alt={fw.name}
                      className="w-6 h-6 object-contain"
                    />
                    <span>{fw.name}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* EVENT LIST */}
          <section className="flex-1 p-8 overflow-y-auto">
            {loading ? (
              <p className="text-gray-500">Loading submissions…</p>
            ) : filteredEvents.length === 0 ? (
              <p className="text-gray-500">
                No assessment submissions found.
              </p>
            ) : (
              <div className="space-y-10">
                {Object.entries(groupedEvents).map(([day, dayEvents]) => (
                  <div key={day}>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase mb-4">
                      {day}
                    </h3>

                    <div className="space-y-4">
                      {dayEvents.map((event) => {
                        const style = getFrameworkStyle(event.framework);

                        return (
                          <div
                            key={event.id}
                            className={`bg-white rounded-lg shadow-sm hover:shadow-md transition px-6 py-5 border-l-4 ${
                              style.split(" ")[0]
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <div>
                                <h2 className="text-lg font-medium text-blue-800">
                                  {event.title}
                                </h2>
                                <p className="text-base text-gray-600">
                                  {event.description}
                                </p>
                              </div>

                              <div className="text-right text-sm text-gray-500">
                                {event.timestamp?.toLocaleTimeString() || "—"}
                              </div>
                            </div>

                            <span
                              className={`inline-block mt-3 px-2 py-1 rounded text-xs font-medium ${style}`}
                            >
                              {event.framework}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

export default EventHistoryPage;
