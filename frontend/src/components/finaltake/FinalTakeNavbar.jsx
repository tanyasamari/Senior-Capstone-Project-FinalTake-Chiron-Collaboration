import { useEffect, useState, useMemo, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

import { ref, getDownloadURL } from "firebase/storage";
import { storage } from "../../firebase/firebaseConfig";

/* =========================
   Firebase Logo Hook
   ========================= */
const useFirebaseLogo = (path) => {
  const [url, setUrl] = useState("");

  useEffect(() => {
    getDownloadURL(ref(storage, path))
      .then(setUrl)
      .catch(() => {});
  }, [path]);

  return url;
};

export default function FinalTakeNavbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  /* =========================
     Media Search State
     ========================= */
  const [media, setMedia] = useState([]);
  const [query, setQuery] = useState("");
  const dropdownRef = useRef(null);

  /* =========================
     Load Media for Search
     ========================= */
  useEffect(() => {
    const loadMedia = async () => {
      const snap = await getDocs(collection(db, "Media"));
      setMedia(
        snap.docs.map((d) => ({
          id: d.id,
          title: d.data().Title,
          type: d.data().Media_Type,
        }))
      );
    };

    loadMedia();
  }, []);

  /* =========================
       Filter Results
       ========================= */
    const results = useMemo(() => {
      if (!query.trim()) return [];
      return media.filter((m) => m.title.toLowerCase().includes(query.toLowerCase())).slice(0, 6);
    }, [query, media]);

  /* =========================
     Logo
     ========================= */
  const logoUrl = useFirebaseLogo("finaltake_db_images/FTLogo.png");

  /* =========================
     Logout
     ========================= */
  const handleLogout = async () => {
    await logout();
    navigate("/finaltake/login");
  };

  return (
    <nav className="fixed top-0 w-full z-50 bg-[#131033]/90 backdrop-blur border-b border-indigo-700">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        {/* =========================
            LEFT: Logo + Title
           ========================= */}
        <Link to="/finaltake/home" className="flex items-center gap-3">
          {logoUrl ? (
            <img src={logoUrl} alt="FinalTake Logo" className="h-12 w-12 object-contain"/>
          ) : (
            <div className="h-12 w-12 bg-indigo-800 rounded-full" />
          )}

          <span className="text-2xl font-bold tracking-tight bg-gradient-to-r from-yellow-200 to-yellow-500 bg-clip-text text-transparent">
            FinalTake
          </span>
        </Link>

        {/* =========================
            CENTER: Search
           ========================= */}
        {!location.pathname.includes("/login") && !location.pathname.includes("/signup") && (
            <div className="relative w-72">
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search media..."
                className="
                  w-full px-4 py-2 rounded-full
                  bg-indigo-900 border border-indigo-600
                  text-white placeholder-indigo-400
                  focus:outline-none focus:ring-2 focus:ring-yellow-400
                "
            />

              {/* 🔍 Search Results Dropdown */}
              {results.length > 0 && (
                <div
                  ref={dropdownRef}
                  className="
                    absolute mt-2 w-full z-50
                    bg-indigo-950 border border-indigo-700
                    rounded-lg shadow-xl overflow-hidden
                  "
                >
                  {results.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setQuery("");
                        navigate(`/finaltake/media/${m.id}`);
                      }}
                      className="
                        w-full text-left px-4 py-3
                        bg-transparent
                        text-indigo-100
                        hover:bg-indigo-800
                        transition
                      "
                    >
                      <div className="font-semibold">{m.title}</div>
                      <div className="text-xs text-indigo-400">{m.type}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

        {/* =========================
            RIGHT: Actions
           ========================= */}
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link
                to="/finaltake/reviews"
                title="Write Review"
                className="text-yellow-400 hover:text-yellow-300 text-xl"
              >
                ⭐
              </Link>

              <Link
                to="/finaltake/profile"
                className="text-indigo-200 hover:text-yellow-400 text-xl"
              >
                👤
              </Link>

              <Link
                to="/chiron"
                className="
                  px-4 py-1.5 rounded-lg
                  bg-indigo-600 hover:bg-indigo-500
                  text-sm font-semibold text-white
                "
              >
                Open Chiron
              </Link>

              <button
                onClick={handleLogout}
                className="
                  px-4 py-1.5 rounded-lg
                  bg-red-600/80 hover:bg-red-600
                  text-sm font-semibold text-white
                "
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/finaltake/login"
                className="
                  px-4 py-2 rounded-lg
                  bg-indigo-600 hover:bg-indigo-500
                  text-white font-semibold
                "
              >
                Log In
              </Link>

              <Link
                to="/finaltake/signup"
                className="
                  px-4 py-2 rounded-lg
                  border border-indigo-600
                  text-indigo-200 hover:bg-indigo-900
                "
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
