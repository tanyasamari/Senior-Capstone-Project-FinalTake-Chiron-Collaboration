import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAuth } from "firebase/auth";
import { db, storage } from "../../../firebase/firebaseConfig";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

import Sidebar from "../../../components/chiron/Sidebar";
import UserProfileDropdown from "../../../components/chiron/UserProfileDropdown";

const ASSESSMENT_ID = "cyber-essentials";

/*
 Cyber Essentials – Official Control Areas
*/

const QUESTIONS = [
  /* =========================
     1. Boundary Firewalls
     ========================= */
  {
    id: "fw_boundary",
    title: "Boundary Firewalls",
    description:
      "Are boundary firewalls in place to protect systems from external network traffic?",
    requiresEvidence: true,
  },
  {
    id: "fw_default_deny",
    title: "Firewall Default Deny",
    description:
      "Are firewalls configured with a default-deny policy, allowing only necessary services?",
    requiresEvidence: true,
  },

  /* =========================
     2. Secure Configuration
     ========================= */
  {
    id: "sc_default_passwords",
    title: "Removal of Default Passwords",
    description:
      "Have default passwords been removed from all devices and software?",
    requiresEvidence: true,
  },
  {
    id: "sc_unnecessary_services",
    title: "Disable Unnecessary Services",
    description:
      "Are unnecessary services, applications, and user accounts disabled or removed?",
    requiresEvidence: false,
  },
  {
    id: "sc_device_hardening",
    title: "Device Hardening",
    description:
      "Are systems securely configured following vendor or CIS hardening guidance?",
    requiresEvidence: true,
  },

  /* =========================
     3. User Access Control
     ========================= */
  {
    id: "uac_unique_accounts",
    title: "Unique User Accounts",
    description:
      "Do all users have unique user accounts with no shared credentials?",
    requiresEvidence: false,
  },
  {
    id: "uac_least_privilege",
    title: "Least Privilege Enforcement",
    description:
      "Is user access restricted to the minimum level required to perform job functions?",
    requiresEvidence: true,
  },
  {
    id: "uac_admin_control",
    title: "Administrative Privilege Control",
    description:
      "Is administrative access strictly limited, monitored, and approved?",
    requiresEvidence: true,
  },

  /* =========================
     4. Malware Protection
     ========================= */
  {
    id: "mp_antimalware",
    title: "Anti-Malware Protection",
    description:
      "Is anti-malware software installed and active on all applicable systems?",
    requiresEvidence: true,
  },
  {
    id: "mp_updates",
    title: "Malware Definition Updates",
    description:
      "Are malware definitions and detection engines kept up to date automatically?",
    requiresEvidence: false,
  },
  {
    id: "mp_execution_controls",
    title: "Malware Execution Controls",
    description:
      "Are controls in place to prevent execution of known malicious software?",
    requiresEvidence: true,
  },

  /* =========================
     5. Patch Management
     ========================= */
  {
    id: "pm_os_patching",
    title: "Operating System Patching",
    description:
      "Are operating systems and firmware patched within 14 days of security updates?",
    requiresEvidence: true,
  },
  {
    id: "pm_app_patching",
    title: "Application Patching",
    description:
      "Are third-party applications kept up to date with security patches?",
    requiresEvidence: true,
  },
  {
    id: "pm_vuln_remediation",
    title: "Vulnerability Remediation",
    description:
      "Is there a defined process for identifying, prioritizing, and remediating vulnerabilities?",
    requiresEvidence: false,
  },
];


export default function CyberEssentials() {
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
        framework: "Cyber Essentials",
        status: "submitted",
        submittedBy: {
          uid: user.uid,
          email: user.email || null,
          displayName: user.displayName || null,
        },
        submittedAt: serverTimestamp(),
        responses: responsesWithEvidence,
      });

      navigate("/assessments/CyberEssentialsReview");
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
              Cyber Essentials Assessment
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
