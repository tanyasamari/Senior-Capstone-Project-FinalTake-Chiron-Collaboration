import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import Navbar from "../../components/finaltake/FinalTakeNavbar";
import MediaRow from "../../components/finaltake/MediaRow";
import MediaFAQ from "../../components/finaltake/MediaFAQ";

import { ref, getDownloadURL } from "firebase/storage";
import { storage } from "../../firebase/firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

/* =========================
   UI Filters (Internal Enum)
   ========================= */
const FILTERS = [
  { label: "All", value: "ALL" },
  { label: "Movies & TV", value: "VIDEO" },
  { label: "Games", value: "GAME" },
  { label: "Music", value: "MUSIC" },
  { label: "Books", value: "BOOK" },
  { label: "Podcasts", value: "PODCAST" },
];

/* =========================
   Normalize Firestore Types
   ========================= */
const normalizeMediaType = (rawType) => {
  if (!rawType) return "UNKNOWN";

  const t = rawType.trim().toLowerCase();

  if (t === "video game") return "GAME";
  if (t === "film & tv") return "VIDEO";
  if (t === "music") return "MUSIC";
  if (t === "book") return "BOOK";
  if (t === "podcast") return "PODCAST";

  return "OTHER";
};

export default function FinalTakeHome() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [allMedia, setAllMedia] = useState([]);
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [heroBg, setHeroBg] = useState("");
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    /* =========================
       Load Hero Background
       ========================= */
    const loadHeroBackground = async () => {
      try {
        const heroRef = ref(storage, "finaltake_db_images/herobkgd2.png");
        const url = await getDownloadURL(heroRef);
        setHeroBg(url);
      } catch (err) {
        console.error("Failed to load hero background:", err);
      }
    };

    /* =========================
       Load Media from Firestore
       ========================= */
    const loadMediaFromFirestore = async () => {
      try {
        const mediaRef = collection(db, "Media");
        const snapshot = await getDocs(mediaRef);

        const media = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            title: data.Title,
            type: normalizeMediaType(data.Media_Type),
            poster: data.downloadURL,
            description: data.Description,
          };
        });

        setAllMedia(media);
      } catch (err) {
        console.error("Failed to load media from Firestore:", err);
      }
    };

    loadHeroBackground();
    loadMediaFromFirestore();
  }, []);

  /* =========================
     Apply Active Filter
     ========================= */
  const filteredMedia = useMemo(() => {
    if (activeFilter === "ALL") return allMedia;
    return allMedia.filter((m) => m.type === activeFilter);
  }, [allMedia, activeFilter]);

  /* =========================
     Row Content
     ========================= */
  const trending = filteredMedia.slice(0, 8);
  const recent = filteredMedia.slice(8, 16);
  const topRated = filteredMedia.slice(0, 8);

  return (
    <div className="min-h-screen bg-[#0b0b1a] text-white">
      <Navbar />

      {/* =========================
          HERO
         ========================= */}
      <section className="relative h-[78vh] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: heroBg ? `url(${heroBg})` : "none",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/20" />

        <div className="relative z-10 h-full flex flex-col justify-center px-16">
          <h1 className="text-5xl md:text-6xl font-bold text-yellow-400">
            Welcome to FinalTake
          </h1>

          <p className="mt-4 max-w-xl text-slate-300 text-lg">
            Your final frontier. Track, review, and discover all your favorite
            media in one place.
          </p>

          {/* 🔐 Only show CTA if NOT logged in */}
          {!user && (
            <button
              onClick={() => navigate("/finaltake/login")}
              className="mt-8 w-fit px-6 py-3 rounded-lg bg-purple-600 hover:bg-purple-500 transition font-semibold"
            >
              Login to Explore
            </button>
          )}
        </div>
      </section>

      {/* =========================
          FILTER BUTTONS
         ========================= */}
      <div className="px-16 mt-10 flex gap-3 flex-wrap">
        {FILTERS.map((filter) => (
          <button
            key={filter.value}
            onClick={() => setActiveFilter(filter.value)}
            className={`
              px-4 py-2 rounded-full text-sm font-semibold transition
              ${
                activeFilter === filter.value
                  ? "bg-yellow-400 text-black"
                  : "bg-indigo-900 text-indigo-200 hover:bg-indigo-700"
              }
            `}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* =========================
          MEDIA ROWS
         ========================= */}
      <div className="mt-12">
        <MediaRow title="Trending Now" items={trending} />
        <MediaRow title="Recently Added" items={recent} />
        <MediaRow title="Top Rated" items={topRated} />
      </div>
      
        {/* =========================
          MEDIA FAQ
         ========================= */}
         <button
          onClick={() => setShowHelp(true)}
          className="fixed bottom-6 right-6 bg-indigo-900 text-indigo-200 px-4 py-2 rounded-full shadow-lg hover:bg-indigo-700 transition border-2 border-white">
          ?
        </button>
         <MediaFAQ
          isOpen={showHelp}
          onClose={() => setShowHelp(false)}
         />
    </div>
  );
}
