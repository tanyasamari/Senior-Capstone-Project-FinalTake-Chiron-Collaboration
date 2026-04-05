import { Link, useLocation } from "react-router-dom";
import {
  Home,
  CheckCircle,
  ClipboardList,
  HelpCircle,
  BookOpen,
  FileText,
  History,
  Library,
  Settings as CogIcon,
  Megaphone,
  ArrowLeft,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

export default function Sidebar() {
  const location = useLocation();
  const { claims, loading } = useAuth();
  const isAdmin = claims?.role === "admin";

  // Prevent flicker while auth / claims load
  if (loading) return null;

  const navItem = (to, icon, label) => {
    const active = location.pathname === to;
    return (
      <li>
        <Link
          to={to}
          className={`flex items-center gap-2 px-3 py-2 rounded-md transition ${
            active
              ? "text-yellow-600 font-semibold bg-yellow-50"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {icon}
          {label}
        </Link>
      </li>
    );
  };

  return (
    <aside className="w-64 bg-white shadow-md flex flex-col sticky top-0 h-screen">
      {/* Logo */}
      <div className="px-6 py-4 text-2xl font-bold text-gray-800">
        Chiron<span className="text-yellow-500">•</span>
      </div>

      {/* Back to FinalTake */}
      <div className="px-4 mb-2">
        <Link
          to="/finaltake"
          className="flex items-center gap-2 px-3 py-2 rounded-md text-gray-600 hover:bg-gray-100"
        >
          <ArrowLeft size={18} />
          Back to FinalTake
        </Link>
      </div>

      <nav className="flex-1 px-4 overflow-y-auto">
        {/* MAIN */}
        <p className="text-xs text-gray-400 uppercase mt-4 mb-2">
          Main
        </p>
        <ul className="space-y-2">
          {navItem("/chiron", <Home size={18} />, "Quick Start")}
          {navItem("/dashboard", <ClipboardList size={18} />, "Dashboard")}
          {isAdmin &&
            navItem("/tasks", <CheckCircle size={18} />, "Tasks")}
        </ul>

        {/* COMPLIANCE */}
        <p className="text-xs text-gray-400 uppercase mt-6 mb-2">
          Compliance
        </p>
        <ul className="space-y-2">
          {isAdmin &&
            navItem("/controls", <FileText size={18} />, "Controls")}
          {isAdmin &&
            navItem("/monitoring", <CogIcon size={18} />, "Monitoring")}
          {isAdmin &&
            navItem("/history", <History size={18} />, "Event History")}
          {isAdmin &&
            navItem("/library", <Library size={18} />, "Evidence Library")}
          {navItem("/audit", <BookOpen size={18} />, "Audit Hub")}
        </ul>

        {/* ADDITIONAL */}
        <p className="text-xs text-gray-400 uppercase mt-6 mb-2">
          Additional
        </p>
        <ul className="space-y-2">
          {navItem("/support", <HelpCircle size={18} />, "Support")}
          {navItem("/aboutpage", <Megaphone size={18} />, "About")}
        </ul>
      </nav>

      {/* SETTINGS (ADMIN ONLY) */}
      {isAdmin && (
        <div className="flex justify-center mb-4 px-4">
          <Link
            to="/settings"
            className={`flex items-center gap-2 px-4 py-2 rounded-md w-full justify-center transition ${
              location.pathname === "/settings"
                ? "text-yellow-600 font-semibold bg-yellow-50"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <CogIcon size={18} />
            Settings
          </Link>
        </div>
      )}
    </aside>
  );
}
