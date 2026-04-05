import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { useAuth } from "../../context/AuthContext";
import { ChevronRight } from "lucide-react";

/* Normalize framework names */
const normalizeFramework = (raw) => {
  if (!raw) return "Unknown";
  if (raw === "CMMC") return "Cybersecurity Maturity";
  if (raw === "ISO 27001") return "ISO 27001:2022";
  return raw;
};

/* Frameworks with logos */
const FRAMEWORKS = [
  { name: "ISO 27001:2022", logo: "/images/chiron/iso27001.png" },
  { name: "ISO 27001:2019", logo: "/images/chiron/iso27001.png" },
  { name: "Cybersecurity Maturity", logo: "/images/chiron/cmmc.png" },
  { name: "Cyber Essentials", logo: "/images/chiron/cyberess.png" },
  { name: "NIST Cybersecurity", logo: "/images/chiron/nistcsf.png" },
  { name: "General Data Protection", logo: "/images/chiron/gdpr.png" },
];

function EvidenceLibraryPage() {
  const user = useAuth();
  const navigate = useNavigate();

  const [evidence, setEvidence] = useState([]);
  const [search, setSearch] = useState("");
  const [activeFramework, setActiveFramework] = useState(null);
  const [typeFilter, setTypeFilter] = useState("All");
  const [loading, setLoading] = useState(true);

  /* Load evidence from assessments */
  useEffect(() => {
    const loadEvidence = async () => {
      try {
        const snap = await getDocs(collection(db, "assessments"));
        const all = [];

        snap.forEach((assessmentDoc) => {
          const assessment = assessmentDoc.data();
          const framework = normalizeFramework(assessment.framework);
          const timestamp =
            assessment.submittedAt?.toDate()?.toLocaleString() || "—";

          Object.entries(assessment.responses || {}).forEach(
            ([controlId, r]) => {
              if (!r.evidence?.url) return;

              const isImage =
                r.evidence.contentType?.startsWith("image/") ||
                r.evidence.fileName?.match(/\.(png|jpe?g)$/i);

              all.push({
                id: `${assessmentDoc.id}-${controlId}`,
                assessmentId: assessmentDoc.id,
                controlId,
                title: r.title,
                description: r.question,
                framework,
                timestamp,
                type: isImage ? "Image" : "Document",
              });
            }
          );
        });

        setEvidence(all);
      } catch (err) {
        console.error("Failed to load evidence:", err);
      } finally {
        setLoading(false);
      }
    };

    loadEvidence();
  }, []);

  /* Filtering */
  const filteredEvidence = useMemo(() => {
    return evidence.filter((e) => {
      if (
        search &&
        !e.title.toLowerCase().includes(search.toLowerCase())
      )
        return false;

      if (activeFramework && e.framework !== activeFramework)
        return false;

      if (typeFilter !== "All" && e.type !== typeFilter)
        return false;

      return true;
    });
  }, [evidence, search, activeFramework, typeFilter]);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="flex justify-between items-center bg-white shadow px-6 py-4 sticky top-0 z-10">
          <h1 className="text-2xl font-semibold text-gray-800">
            Evidence Library
          </h1>
          <UserProfileDropdown user={user} />
        </header>

        <div className="flex flex-1">
          {/* FILTER SIDEBAR */}
          <aside className="w-72 bg-white border-r p-4 flex flex-col space-y-4 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
            {/* Frameworks */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Frameworks
              </h3>
              <div className="space-y-1">
                {FRAMEWORKS.map((fw) => {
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
              placeholder="Search evidence"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="px-3 py-2 border rounded-md"
            />

            {/* Evidence Type */}
            <div>
              <h3 className="text-sm font-semibold text-gray-600 mb-2">
                Evidence Type
              </h3>
              {["All", "Document", "Image"].map((t) => (
                <button
                  key={t}
                  onClick={() => setTypeFilter(t)}
                  className={`w-full text-left px-3 py-2 rounded-md text-sm ${
                    typeFilter === t
                      ? "bg-yellow-100 text-yellow-800 font-medium"
                      : "hover:bg-gray-100"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </aside>

          {/* EVIDENCE LIST */}
          <section className="flex-1 p-8 overflow-y-auto">
            <h2 className="text-lg font-semibold mb-6">
              Evidence ({filteredEvidence.length})
            </h2>

            {loading ? (
              <p className="text-gray-500">Loading evidence…</p>
            ) : filteredEvidence.length === 0 ? (
              <p className="text-gray-500">
                No evidence matches the filters.
              </p>
            ) : (
              <div className="space-y-4">
                {filteredEvidence.map((item) => (
                  <div
                    key={item.id}
                    onClick={() =>
                      navigate(
                        `/evidence/${item.assessmentId}/${item.controlId}`
                      )
                    }
                    className="flex justify-between items-center bg-white rounded-lg shadow px-6 py-4 hover:shadow-lg cursor-pointer"
                  >
                    {/* LEFT */}
                    <div className="min-w-0">
                      <h3 className="font-medium text-blue-800">
                        {item.title}
                      </h3>
                      <p className="text-sm text-gray-600 truncate max-w-xl">
                        {item.description}
                      </p>
                      <p className="text-xs text-gray-400">
                        {item.type}
                      </p>
                    </div>

                    {/* RIGHT */}
                    <div className="flex items-center gap-4 text-sm text-gray-600">
                      <div className="text-right">
                        <p>{item.framework}</p>
                        <p>{item.timestamp}</p>
                      </div>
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

export default EvidenceLibraryPage;
