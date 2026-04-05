import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../../firebase/firebaseConfig";

import Sidebar from "../../../components/chiron/Sidebar";
import UserProfileDropdown from "../../../components/chiron/UserProfileDropdown";

export default function CyberEssentialsReview() {
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const snap = await getDoc(
        doc(db, "assessments", "cyber-essentials")
      );
      if (snap.exists()) {
        setAssessment(snap.data());
      }
      setLoading(false);
    };
    load();
  }, []);

  if (loading) return <div className="p-8">Loading…</div>;
  if (!assessment) return <div className="p-8">No submission found.</div>;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex justify-between items-center bg-white/90 backdrop-blur border-b shadow-sm px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/audit")}
              className="text-sm text-gray-600 hover:text-gray-900 hover:underline"
            >
              ← Back
            </button>

            <h1 className="text-2xl font-semibold">
              Cyber Essentials – Review
            </h1>
          </div>

          <UserProfileDropdown />
        </header>

        {/* Content */}
        <div className="p-8 pt-12 max-w-4xl mx-auto space-y-6">
          {Object.entries(assessment.responses || {}).map(
            ([id, r], idx) => {
              const isImage =
                r.evidence?.contentType?.startsWith("image/") ||
                r.evidence?.fileName?.match(/\.(png|jpe?g)$/i);

              return (
                <div
                  key={id}
                  className="bg-white p-6 rounded-xl border shadow-sm"
                >
                  <p className="text-xs text-gray-500">
                    Control {idx + 1}
                  </p>

                  <h2 className="text-lg font-semibold mt-1">
                    {r.title}
                  </h2>

                  <p className="text-gray-700 mt-1">
                    {r.question}
                  </p>

                  <span
                    className={`inline-block mt-3 px-3 py-1 rounded text-sm font-medium ${
                      r.answer === "yes"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {r.answer.toUpperCase()}
                  </span>

                  {r.notes && (
                    <p className="mt-3 text-sm">
                      <strong>Notes:</strong> {r.notes}
                    </p>
                  )}

                  {r.evidence?.url && (
                    <div className="mt-4 space-y-2">
                      {isImage && (
                        <img
                          src={r.evidence.url}
                          alt="Submitted evidence"
                          className="max-h-96 rounded border"
                        />
                      )}

                      <a
                        href={r.evidence.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-blue-600 underline text-sm"
                      >
                        View Evidence ({r.evidence.fileName})
                      </a>
                    </div>
                  )}
                </div>
              );
            }
          )}
        </div>
      </main>
    </div>
  );
}
