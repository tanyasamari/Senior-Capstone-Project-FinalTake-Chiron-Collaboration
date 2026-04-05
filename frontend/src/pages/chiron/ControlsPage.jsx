import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle,
  AlertTriangle,
  ChevronRight,
  Lock,
} from "lucide-react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { useAuth } from "../../context/AuthContext";

/* Normalize framework names */
const normalizeFramework = (raw) => {
  if (!raw) return "Unknown";
  if (raw === "CMMC") return "Cybersecurity Maturity";
  if (raw === "ISO 27001") return "ISO 27001:2022";
  return raw;
};

function ControlsPage() {
  const user = useAuth();
  const navigate = useNavigate();

  const [controls, setControls] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFramework, setActiveFramework] = useState(null);

  const [statusFilter, setStatusFilter] = useState("All");
  const [evidenceFilter, setEvidenceFilter] = useState("All");
  const [evidenceType, setEvidenceType] = useState("All");

  const [loading, setLoading] = useState(true);

  /* ===============================
     Load controls from assessments
     =============================== */
  useEffect(() => {
    const loadControls = async () => {
      try {
        const snap = await getDocs(collection(db, "assessments"));
        const all = [];

        snap.forEach((docSnap) => {
          const assessmentId = docSnap.id;
          const data = docSnap.data();
          const framework = normalizeFramework(data.framework);
          const responses = data.responses || {};

          Object.entries(responses).forEach(([controlId, r]) => {
            const hasEvidence =
              !!r.evidence && Object.keys(r.evidence).length > 0;

            const isImage =
              hasEvidence &&
              (r.evidence.contentType?.startsWith("image/") ||
                r.evidence.fileName?.match(/\.(png|jpe?g)$/i));

            all.push({
              id: `${assessmentId}-${controlId}`,
              assessmentId,
              controlId,
              title: r.title,
              framework,
              status:
                r.answer === "yes" ? "Maintained" : "Not Completed",
              hasEvidence,
              evidenceType: hasEvidence
                ? isImage
                  ? "Image"
                  : "Document"
                : null,
            });
          });
        });

        setControls(all);
      } catch (err) {
        console.error("Failed to load controls:", err);
      } finally {
        setLoading(false);
      }
    };

    loadControls();
  }, []);

  /* ===============================
     Filtering logic
     =============================== */
  const filteredControls = useMemo(() => {
    return controls.filter((c) => {
      if (
        search &&
        !c.title.toLowerCase().includes(search.toLowerCase())
      )
        return false;

      if (activeFramework && c.framework !== activeFramework)
        return false;

      if (statusFilter !== "All" && c.status !== statusFilter)
        return false;

      if (evidenceFilter === "With Evidence" && !c.hasEvidence)
        return false;

      if (evidenceFilter === "Without Evidence" && c.hasEvidence)
        return false;

      if (evidenceType !== "All" && c.evidenceType !== evidenceType)
        return false;

      return true;
    });
  }, [
    controls,
    search,
    activeFramework,
    statusFilter,
    evidenceFilter,
    evidenceType,
  ]);

  const frameworks = [
    { name: "ISO 27001:2022", logo: "/images/chiron/iso27001.png" },
    { name: "ISO 27001:2019", logo: "/images/chiron/iso27001.png" },
    { name: "Cybersecurity Maturity", logo: "/images/chiron/cmmc.png" },
    { name: "Cyber Essentials", logo: "/images/chiron/cyberess.png" },
    { name: "NIST Cybersecurity", logo: "/images/chiron/nistcsf.png" },
    { name: "General Data Protection", logo: "/images/chiron/gdpr.png" },
  ];

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="flex justify-between items-center bg-white shadow px-6 py-4 sticky top-0 z-10">
          <h1 className="text-2xl font-semibold text-gray-800">
            Control Overview
          </h1>
          <UserProfileDropdown user={user} />
        </header>

        <div className="flex flex-1">
          {/* FILTER SIDEBAR */}
          <aside className="w-72 bg-white border-r p-4 flex flex-col space-y-5 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            {/* Frameworks */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Frameworks
              </h3>
              <div className="space-y-1">
                {frameworks.map((fw) => {
                  const active = activeFramework === fw.name;
                  return (
                    <button
                      key={fw.name}
                      onClick={() =>
                        setActiveFramework(active ? null : fw.name)
                      }
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-md ${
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
            </div>

            {/* Search */}
            <input
              type="text"
              placeholder="Search controls"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />

            {/* Status */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Status
              </h3>
              {["All", "Maintained", "Not Completed"].map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                    statusFilter === s
                      ? "bg-yellow-100 text-yellow-800 font-medium"
                      : "hover:bg-gray-100 text-gray-700"
                  }`}
                >
                  {s === "Maintained" && (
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

            {/* Evidence */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Evidence
              </h3>
              {["All", "With Evidence", "Without Evidence"].map((e) => (
                <button
                  key={e}
                  onClick={() => setEvidenceFilter(e)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm ${
                    evidenceFilter === e
                      ? "bg-yellow-100 text-yellow-800 font-medium"
                      : "hover:bg-gray-100 text-gray-700"
                  }`}
                >
                  {e === "With Evidence" && (
                    <CheckCircle size={16} className="text-green-500" />
                  )}
                  {e === "Without Evidence" && (
                    <AlertTriangle size={16} className="text-yellow-500" />
                  )}
                  {e === "All" && (
                    <Lock size={16} className="text-gray-400" />
                  )}
                  {e}
                </button>
              ))}
            </div>

            {/* Evidence Type */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Evidence Type
              </h3>
              {["All", "Document", "Image"].map((t) => (
                <button
                  key={t}
                  onClick={() => setEvidenceType(t)}
                  className={`w-full px-3 py-2 rounded-md text-sm text-left ${
                    evidenceType === t
                      ? "bg-yellow-100 text-yellow-800 font-medium"
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </aside>

          {/* CONTROL LIST */}
          <section className="flex-1 p-8 overflow-y-auto">
            <h2 className="text-lg font-semibold mb-6">
              Controls ({filteredControls.length})
            </h2>

            {loading ? (
              <p className="text-gray-500">Loading controls…</p>
            ) : (
              <div className="space-y-4">
                {filteredControls.map((c) => (
                  <div
                    key={c.id}
                    onClick={() =>
                      navigate(
                        `/evidence/${c.assessmentId}/${c.controlId}`
                      )
                    }
                    className="flex justify-between items-center bg-white rounded-lg shadow px-6 py-4 hover:shadow-lg cursor-pointer"
                  >
                    <div>
                      <h3 className="font-medium text-blue-800">
                        {c.title}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {c.framework}
                      </p>
                      {c.hasEvidence && (
                        <p className="text-xs text-gray-400">
                          {c.evidenceType} attached
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {c.status === "Maintained" ? (
                        <CheckCircle className="text-green-600" />
                      ) : (
                        <AlertTriangle className="text-yellow-600" />
                      )}
                      <ChevronRight className="text-gray-400" />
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

export default ControlsPage;
