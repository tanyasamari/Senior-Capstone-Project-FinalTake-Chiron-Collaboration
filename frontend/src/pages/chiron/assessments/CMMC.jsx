import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth } from "firebase/auth";
import { db, storage } from "../../../firebase/firebaseConfig";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

import Sidebar from "../../../components/chiron/Sidebar";
import UserProfileDropdown from "../../../components/chiron/UserProfileDropdown";

const ASSESSMENT_ID = "cmmc";

/*
 CMMC v2 – Core Domains (simplified for demo)
 - Access Control (AC)
 - Identification & Authentication (IA)
 - System & Communications Protection (SC)
 - System & Information Integrity (SI)
*/

const QUESTIONS = [
  {
    id: "ac_authorized_users",
    title: "Authorized Access",
    description:
      "Is system access limited to authorized users and processes?",
    requiresEvidence: true,
  },
  {
    id: "ac_least_privilege",
    title: "Least Privilege",
    description:
      "Are users granted the minimum access necessary to perform their roles?",
    requiresEvidence: true,
  },
  {
    id: "ia_unique_ids",
    title: "Unique User Identification",
    description:
      "Are unique identifiers assigned to all users accessing systems?",
    requiresEvidence: false,
  },
  {
    id: "ia_mfa",
    title: "Multi-Factor Authentication",
    description:
      "Is MFA enforced for privileged and remote access?",
    requiresEvidence: true,
  },
  {
    id: "sc_boundary_protection",
    title: "Boundary Protection",
    description:
      "Are system boundaries protected via firewalls or equivalent controls?",
    requiresEvidence: true,
  },
  {
    id: "sc_encrypted_comms",
    title: "Encrypted Communications",
    description:
      "Is sensitive data protected during transmission using encryption?",
    requiresEvidence: true,
  },
  {
    id: "si_malware",
    title: "Malware Protection",
    description:
      "Are mechanisms in place to detect and protect against malicious code?",
    requiresEvidence: true,
  },
  {
    id: "si_monitoring",
    title: "System Monitoring",
    description:
      "Are systems monitored for security alerts and indicators of compromise?",
    requiresEvidence: false,
  },
];

export default function CMMC() {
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
        framework: "CMMC",
        version: "CMMC v2",
        level: "Level 2",
        status: "submitted",
        submittedBy: {
          uid: user.uid,
          email: user.email || null,
          displayName: user.displayName || null,
        },
        submittedAt: serverTimestamp(),
        responses: responsesWithEvidence,
      });

      navigate("/assessments/CMMCReview");
    } catch (err) {
      console.error(err);
      alert("Submission failed.");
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
              CMMC Assessment
            </h1>
          </div>
          <UserProfileDropdown />
        </header>

        {/* Content */}
        <div className="p-8 pt-12 max-w-4xl mx-auto space-y-6">
          {QUESTIONS.map((q, idx) => (
            <div
              key={q.id}
              className="bg-white p-6 rounded-xl border shadow-sm"
            >
              <p className="text-xs text-gray-500">
                Control {idx + 1} of {QUESTIONS.length}
              </p>

              <h2 className="text-lg font-semibold mt-1">
                {q.title}
              </h2>

              <p className="text-gray-700 mt-1 mb-4">
                {q.description}
              </p>

              <div className="flex gap-6 mb-3">
                <label>
                  <input
                    type="radio"
                    checked={responses[q.id]?.answer === "yes"}
                    onChange={() =>
                      handleChange(q.id, "answer", "yes")
                    }
                  />{" "}
                  Yes
                </label>

                <label>
                  <input
                    type="radio"
                    checked={responses[q.id]?.answer === "no"}
                    onChange={() =>
                      handleChange(q.id, "answer", "no")
                    }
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
