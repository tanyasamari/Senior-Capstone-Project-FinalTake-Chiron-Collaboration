import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { useAuth } from "../../context/AuthContext";
import {
  CheckCircle,
  AlertTriangle,
  FileText,
  ArrowLeft,
} from "lucide-react";

function ControlDetailsPage() {
  const user = useAuth();
  const navigate = useNavigate();
  const { assessmentId, controlId } = useParams();

  const [control, setControl] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadControl = async () => {
      try {
        const snap = await getDoc(doc(db, "assessments", assessmentId));
        if (!snap.exists()) return;

        const responses = snap.data().responses || {};
        const c = responses[controlId];
        if (!c) return;

        setControl(c);
      } catch (err) {
        console.error("Failed to load control:", err);
      } finally {
        setLoading(false);
      }
    };

    loadControl();
  }, [assessmentId, controlId]);

  if (loading) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 p-8">Loading control…</main>
      </div>
    );
  }

  if (!control) {
    return (
      <div className="flex min-h-screen bg-gray-50">
        <Sidebar />
        <main className="flex-1 p-8">Control not found.</main>
      </div>
    );
  }

  /* Normalize evidence structure */
  const evidenceItems = control.evidence
    ? Array.isArray(control.evidence)
      ? control.evidence
      : typeof control.evidence === "object" && control.evidence.url
      ? [control.evidence]
      : Object.values(control.evidence)
    : [];

  const imageEvidence = evidenceItems.filter(
    (e) =>
      e?.contentType?.startsWith("image/") ||
      e?.fileName?.match(/\.(png|jpe?g)$/i)
  );

  const documentEvidence = evidenceItems.filter(
    (e) => !imageEvidence.includes(e)
  );

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Header */}
        <header className="flex justify-between items-center bg-white shadow px-6 py-4 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1 text-sm text-gray-600 hover:text-gray-800"
            >
              <ArrowLeft size={16} />
              Back
            </button>

            <h1 className="text-xl font-semibold text-gray-800">
              Control Details
            </h1>
          </div>

          <UserProfileDropdown user={user} />
        </header>

        <section className="p-8 max-w-5xl space-y-8">
          {/* Title */}
          <h2 className="text-2xl font-semibold text-blue-800">
            {control.title}
          </h2>

          {/* Status */}
          <div className="flex items-center gap-2">
            {control.answer === "yes" ? (
              <>
                <CheckCircle className="text-green-600" />
                <span className="text-green-700 font-medium">
                  Maintained
                </span>
              </>
            ) : (
              <>
                <AlertTriangle className="text-yellow-600" />
                <span className="text-yellow-700 font-medium">
                  Not Completed
                </span>
              </>
            )}
          </div>

          {/* Question */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-1">
              Question
            </h3>
            <div className="bg-white rounded-lg border p-4 text-gray-800">
              {control.question || "—"}
            </div>
          </div>

          {/* Answer */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-1">
              Answer
            </h3>
            <div className="bg-white rounded-lg border p-4 text-gray-800">
              {control.answer || "—"}
            </div>
          </div>

          {/* Evidence */}
          <div>
            <h3 className="text-sm font-semibold text-gray-600 mb-2">
              Evidence
            </h3>

            {evidenceItems.length === 0 && (
              <p className="text-sm text-gray-500">
                No evidence uploaded for this control.
              </p>
            )}

            {/* Image Evidence */}
            {imageEvidence.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {imageEvidence.map((img, idx) => (
                  <div key={idx} className="space-y-2">
                    <img
                      src={img.url}
                      alt={img.fileName || "Evidence image"}
                      className="w-full max-h-[420px] object-contain rounded-lg border shadow"
                    />
                    <a
                      href={img.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-blue-600 hover:underline"
                    >
                      {img.fileName || "Open image"}
                    </a>
                  </div>
                ))}
              </div>
            )}

            {/* Document Evidence */}
            {documentEvidence.length > 0 && (
              <div className="space-y-2 mt-4">
                {documentEvidence.map((docItem, idx) => (
                  <a
                    key={idx}
                    href={docItem.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 rounded-md text-sm hover:bg-gray-200 w-fit"
                  >
                    <FileText size={16} />
                    {docItem.fileName || "Open document"}
                  </a>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default ControlDetailsPage;
