import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth } from "firebase/auth";
import { db, storage } from "../../../firebase/firebaseConfig";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

import Sidebar from "../../../components/chiron/Sidebar";
import UserProfileDropdown from "../../../components/chiron/UserProfileDropdown";

const ASSESSMENT_ID = "iso27001-2022";

const QUESTIONS = [
  {
    id: "policies_defined",
    title: "Information Security Policies",
    description:
      "Are information security policies formally documented, approved, and communicated?",
    requiresEvidence: true,
  },
  {
    id: "access_control",
    title: "Access Control Management",
    description:
      "Is access to systems and data restricted based on business and security requirements?",
    requiresEvidence: true,
  },
  {
    id: "cryptographic_controls",
    title: "Cryptographic Controls",
    description:
      "Are cryptographic controls implemented to protect the confidentiality and integrity of information?",
    requiresEvidence: true,
  },
  {
    id: "operations_security",
    title: "Operations Security",
    description:
      "Are procedures in place to ensure secure system operations and change management?",
    requiresEvidence: false,
  },
  {
    id: "incident_management",
    title: "Information Security Incident Management",
    description:
      "Is there a defined process for reporting, responding to, and learning from security incidents?",
    requiresEvidence: true,
  },
];

export default function ISO27001() {
  const auth = getAuth();
  const user = auth.currentUser;
  const navigate = useNavigate();

  const [responses, setResponses] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const allAnswered = useMemo(
    () =>
      QUESTIONS.every(
        (q) =>
          responses[q.id]?.answer === "yes" ||
          responses[q.id]?.answer === "no"
      ),
    [responses]
  );

  const handleChange = (id, field, value) => {
    setResponses((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));
  };

  const uploadEvidence = async (file, questionId) => {
    const safeName = `${Date.now()}-${file.name}`.replace(/\s+/g, "_");
    const storageRef = ref(
      storage,
      `assessments/${ASSESSMENT_ID}/${questionId}/${safeName}`
    );
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  };

  const handleSubmit = async () => {
    if (!user || !allAnswered) return;
    setSubmitting(true);

    try {
      const responsesWithEvidence = {};

      for (const q of QUESTIONS) {
        const r = responses[q.id] || {};
        let evidence = null;

        if (r.evidenceFile) {
          const url = await uploadEvidence(r.evidenceFile, q.id);
          evidence = {
            url,
            fileName: r.evidenceFile.name,
            contentType: r.evidenceFile.type,
            size: r.evidenceFile.size,
          };
        }

        responsesWithEvidence[q.id] = {
          title: q.title,
          question: q.description,
          answer: r.answer,
          notes: r.notes || "",
          evidence,
        };
      }

      await setDoc(doc(db, "assessments", ASSESSMENT_ID), {
        framework: "ISO 27001",
        version: "2022",
        status: "submitted",
        submittedBy: {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || null,
        },
        submittedAt: serverTimestamp(),
        responses: responsesWithEvidence,
      });

      navigate("/assessments/ISO2700122Review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col">
        {/* Sticky Header */}
        <header className="sticky top-0 z-30 flex justify-between items-center bg-white/90 backdrop-blur border-b shadow-sm px-6 py-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate("/audit")}
              className="text-sm text-gray-600 hover:underline"
            >
              ← Back
            </button>
            <h1 className="text-2xl font-semibold">
              ISO/IEC 27001:2022 Assessment
            </h1>
          </div>
          <UserProfileDropdown />
        </header>

        {/* Content */}
        <div className="p-8 pt-12 max-w-4xl mx-auto space-y-6">
          {QUESTIONS.map((q, idx) => (
            <div key={q.id} className="bg-white p-6 rounded-xl border shadow-sm">
              <p className="text-xs text-gray-500">
                Control {idx + 1} of {QUESTIONS.length}
              </p>

              <h2 className="text-lg font-semibold mt-1">{q.title}</h2>
              <p className="text-gray-700 mt-1 mb-4">{q.description}</p>

              <div className="flex gap-6 mb-3">
                <label>
                  <input
                    type="radio"
                    checked={responses[q.id]?.answer === "yes"}
                    onChange={() => handleChange(q.id, "answer", "yes")}
                  />{" "}
                  Yes
                </label>
                <label>
                  <input
                    type="radio"
                    checked={responses[q.id]?.answer === "no"}
                    onChange={() => handleChange(q.id, "answer", "no")}
                  />{" "}
                  No
                </label>
              </div>

              {q.requiresEvidence && (
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) =>
                    handleChange(
                      q.id,
                      "evidenceFile",
                      e.target.files?.[0] || null
                    )
                  }
                />
              )}

              <textarea
                className="w-full border mt-3 p-2 rounded"
                placeholder="Optional notes"
                onChange={(e) =>
                  handleChange(q.id, "notes", e.target.value)
                }
              />
            </div>
          ))}

          <button
            onClick={handleSubmit}
            disabled={!allAnswered || submitting}
            className="bg-green-600 text-white px-6 py-3 rounded"
          >
            {submitting ? "Saving..." : "Submit Assessment"}
          </button>
        </div>
      </main>
    </div>
  );
}
