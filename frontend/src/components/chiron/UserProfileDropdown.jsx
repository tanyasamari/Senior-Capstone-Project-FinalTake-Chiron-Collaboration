import { useState, useRef } from "react";
import { getAuth } from "firebase/auth";
import { Link, useLocation } from "react-router-dom";
import { MessageSquareWarning, UserPen, Settings } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export default function UserProfileDropdown() {
  const auth = getAuth();
  const { claims } = useAuth(); // 👈 role comes from here
  const user = auth.currentUser;

  const location = useLocation(); // hooks first

  const isAdmin = claims?.role === "admin";

  const [isHovered, setIsHovered] = useState(false);
  const hoverTimeout = useRef(null);

  const handleMouseEnter = () => {
    clearTimeout(hoverTimeout.current);
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    hoverTimeout.current = setTimeout(() => setIsHovered(false), 150);
  };

  // 🚫 Regular users OR unauthenticated users see nothing
  if (!user || !isAdmin) return null;

  const navItem = (to, icon, label) => {
    const active = location.pathname === to;
    return (
      <li>
        <Link
          to={to}
          className={`flex items-center gap-2 px-3 py-2 rounded-md ${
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
    <div
      className="relative inline-block text-left"
      data-testid="profile-container"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Avatar */}
      <Link to="/userprofilechoices">
        <div className="flex items-center gap-3">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt="User Avatar"
              className="w-10 h-10 rounded-full border"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center font-bold text-lg">
              {user.displayName ? user.displayName[0] : "U"}
            </div>
          )}
          <div className="text-sm">
            <p className="font-medium">{user.displayName || "User"}</p>
            <p className="text-gray-500 text-xs">{user.email}</p>
          </div>
        </div>
      </Link>

      {/* Dropdown */}
      {isHovered && (
        <div className="absolute right-0 mt-2 w-56 bg-white shadow-lg rounded-lg border border-gray-100 z-50">
          <div className="p-4">
            <p className="text-gray-900 font-semibold">{user.displayName}</p>
            <p className="text-gray-600 text-sm">{user.email}</p>

            <ul className="space-y-2 border-t border-gray-200 pt-3 mt-3">
              {navItem(
                "/usernotifications",
                <MessageSquareWarning size={18} />,
                "Notifications"
              )}
              {navItem(
                "/userprofilechoices",
                <UserPen size={18} />,
                "Edit Profile"
              )}
              {navItem(
                "/settings",
                <Settings size={18} />,
                "Account Settings"
              )}
            </ul>
          </div>

          <div className="border-t border-gray-200">
            <button
              onClick={() => auth.signOut()}
              className="w-full text-center px-4 py-2 text-sm text-red-600 hover:bg-gray-100 rounded-b-lg"
            >
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
