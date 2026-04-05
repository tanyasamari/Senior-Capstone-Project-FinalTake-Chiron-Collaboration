import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../../components/chiron/Sidebar";
import UserProfileDropdown from "../../components/chiron/UserProfileDropdown";
import { useAuth } from "../../context/AuthContext";
import { FaPlus, FaLock, FaCheckCircle } from "react-icons/fa";

const mockAudits = [
  {
    id: 1,
    title: "Cybersecurity Maturity Model Certification",
    period: "5/10/2025 - 5/22/2025",
    auditors: "Dmitry Bozhko",
    status: "Active",
    image: "/images/chiron/cmmc.png",
    key: "cmmc",
  },
  {
    id: 2,
    title: "ISO 27001:2022 Certification",
    period: "5/1/2025 - 5/20/2025",
    auditors: "Jane Smith",
    status: "Active",
    image: "/images/chiron/iso27001.png",
    key: "iso27001-2022",
  },
  {
    id: 3,
    title: "GDPR Compliance Audit",
    period: "4/1/2025 - 4/22/2025",
    auditors: "Dmitry Bozhko",
    status: "Closed",
    image: "/images/chiron/gdpr.png",
  },
  {
    id: 4,
    title: "NIST Cybersecurity Framework",
    period: "2/10/2025 - 3/22/2025",
    auditors: "Alex Johnson",
    status: "Done",
    image: "/images/chiron/nistcsf.png",
  },
  {
    id: 5,
    title: "Cyber Essentials Assessment",
    period: "3/15/2025 - 4/2/2025",
    auditors: "Sarah Lee",
    status: "Active",
    image: "/images/chiron/cyberess.png",
    key: "cyber-essentials",
  },
  {
    id: 6,
    title: "ISO 27001:2019 Reassessment",
    period: "1/10/2025 - 1/22/2025",
    auditors: "Dmitry Bozhko",
    status: "Closed",
    image: "/images/chiron/iso27001.png",
  },
];

function AuditHubPage() {
  const { claims } = useAuth();
  const isAdmin = claims?.role === "admin";

  const navigate = useNavigate();
  const [audits] = useState(mockAudits);

  const activeAudits = audits.filter((a) => a.status === "Active");
  const completedAudits = audits.filter(
    (a) => a.status === "Closed" || a.status === "Done"
  );

  const handleOpenAudit = (audit) => {
    if (!isAdmin) return;

    switch (audit.key) {
      case "cyber-essentials":
        navigate("/assessments/CyberEssentials");
        break;
      case "cmmc":
        navigate("/assessments/CMMC");
        break;
      case "iso27001-2022":
        navigate("/assessments/ISO2700122");
        break;
      default:
        alert("Assessment view not implemented for this framework yet.");
    }
  };

  const handleReviewAudit = (audit) => {
    if (!isAdmin) return;

    switch (audit.key) {
      case "cyber-essentials":
        navigate("/assessments/CyberEssentialsReview");
        break;
      case "cmmc":
        navigate("/assessments/CMMCReview");
        break;
      case "iso27001-2022":
        navigate("/assessments/ISO2700122Review");
        break;
      default:
        break;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />

      <main className="flex-1 flex flex-col overflow-y-auto">
        <header className="flex justify-between items-center bg-white shadow px-6 py-4">
          <h1 className="text-2xl font-semibold text-gray-800">
            Audit Hub
          </h1>
          {isAdmin && <UserProfileDropdown />}
        </header>

        <div className="p-8 flex-1 overflow-y-auto">
          {/* Active Audits */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-semibold text-gray-800">
              Active Audits
            </h2>

            {isAdmin && (
              <button className="flex items-center gap-2 bg-yellow-400 hover:bg-yellow-500 text-white px-5 py-2 rounded-md shadow-sm text-base font-medium">
                <FaPlus /> Create audit
              </button>
            )}
          </div>

          <section className="mb-10">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {activeAudits.map((audit) => (
                <div
                  key={audit.id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col justify-between min-h-[200px]"
                >
                  <div className="flex items-center mb-4">
                    <img
                      src={audit.image}
                      alt="Audit logo"
                      className="w-24 h-24 object-contain mr-5"
                    />
                    <div>
                      <h3 className="font-semibold text-gray-800 text-lg mb-1">
                        {audit.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Audit period: {audit.period}
                      </p>
                      <p className="text-sm text-gray-600">
                        Auditors: {audit.auditors}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-auto">
                    <span className="text-sm text-green-600 flex items-center gap-1 font-medium">
                      <FaCheckCircle /> Active
                    </span>

                    {isAdmin ? (
                      <div className="flex gap-4">
                        <button
                          onClick={() => handleOpenAudit(audit)}
                          className="text-blue-600 hover:underline text-sm font-medium"
                        >
                          Open Audit »
                        </button>

                        {audit.key && (
                          <button
                            onClick={() => handleReviewAudit(audit)}
                            className="text-purple-600 hover:underline text-sm font-medium"
                          >
                            Review Audit »
                          </button>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">
                        View only
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Completed Audits */}
          <section>
            <h2 className="text-xl font-semibold text-gray-800 mb-5">
              Completed Audits
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {completedAudits.map((audit) => (
                <div
                  key={audit.id}
                  className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col justify-between min-h-[200px]"
                >
                  <div className="flex items-center mb-4">
                    <img
                      src={audit.image}
                      alt="Audit logo"
                      className="w-24 h-24 object-contain mr-5"
                    />
                    <div>
                      <h3 className="font-semibold text-gray-800 text-lg mb-1">
                        {audit.title}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Audit period: {audit.period}
                      </p>
                      <p className="text-sm text-gray-600">
                        Auditors: {audit.auditors}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between mt-auto">
                    {audit.status === "Closed" ? (
                      <span className="text-sm text-yellow-600 flex items-center gap-1 font-medium">
                        <FaLock /> Closed
                      </span>
                    ) : (
                      <span className="text-sm text-blue-600 flex items-center gap-1 font-medium">
                        <FaCheckCircle /> Done
                      </span>
                    )}
                    <span className="text-gray-400 text-sm">
                      View only
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AuditHubPage;
