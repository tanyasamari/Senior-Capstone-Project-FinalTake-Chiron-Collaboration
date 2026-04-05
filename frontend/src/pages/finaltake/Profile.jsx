import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/finaltake/FinalTakeNavbar";
import { db, storage } from "../../firebase/firebaseConfig";
import {
  doc,
  getDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useParams } from "react-router-dom";

/* =========================
   Normalize Media Types
   ========================= */
const normalizeMediaType = (type) => {
  if (!type) return "OTHER";
  const t = type.toString().trim().toLowerCase();

  if (
    ["film & tv", "film&tv", "movie", "movies", "film", "video", "tv", "show"].includes(
      t
    )
  )
    return "FILM_TV";

  if (["game", "games", "video game"].includes(t)) return "GAME";
  if (["book", "books"].includes(t)) return "BOOK";
  if (["music", "song"].includes(t)) return "MUSIC";

  return "OTHER";
};

/* =========================
   Stat Row
   ========================= */
function StatRow({ label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-indigo-300 whitespace-nowrap">{label}</span>
      <span className="flex-1 border-b border-dotted border-indigo-500/50" />
      <span className="font-semibold text-yellow-400 whitespace-nowrap">
        {value}
      </span>
    </div>
  );
}

export default function FinalTakeProfile() {
  const { user } = useAuth();
  const { userId } = useParams();

  const resolvedUserId = userId || user?.uid;
  const isOwnProfile = resolvedUserId === user?.uid;

  const [profile, setProfile] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({
    totalReviews: 0,
    filmTv: 0,
    games: 0,
    books: 0,
    music: 0,
    avgRating: 0,
  });

  const [top5, setTop5] = useState({
    FILM_TV: [],
    GAME: [],
    BOOK: [],
    MUSIC: [],
  });

  const [editingTop5, setEditingTop5] = useState(null);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  /* =========================
     Category Edit Lock
     ========================= */
  const canEditCategory = (key) => {
    if (key === "FILM_TV") return stats.filmTv > 0;
    if (key === "GAME") return stats.games > 0;
    if (key === "BOOK") return stats.books > 0;
    if (key === "MUSIC") return stats.music > 0;
    return false;
  };

  /* =========================
     Avatar Upload (SELF ONLY)
     ========================= */
  const handleAvatarChange = async (e) => {
    if (!isOwnProfile) return;

    const file = e.target.files[0];
    if (!file || !user) return;

    try {
      setUploading(true);
      const avatarRef = ref(storage, `profilepics/${user.uid}/avatar.jpg`);
      await uploadBytes(avatarRef, file);
      const url = await getDownloadURL(avatarRef);

      await setDoc(doc(db, "users", user.uid), { avatarUrl: url }, { merge: true });

      setProfile((prev) => ({ ...prev, avatarUrl: url }));
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  /* =========================
     Save Bio (SELF ONLY)
     ========================= */
  const saveBio = async () => {
    if (!isOwnProfile || !user) return;

    await setDoc(doc(db, "users", user.uid), { bio: bioDraft }, { merge: true });
    setProfile((prev) => ({ ...prev, bio: bioDraft }));
    setEditingBio(false);
  };

  /* =========================
     Save Top 5 (SELF ONLY)
     ========================= */
  const saveTop5 = async () => {
    if (!isOwnProfile || !user) return;

    await setDoc(doc(db, "users", user.uid), { top5 }, { merge: true });
    setEditingTop5(null);
  };

  /* =========================
     Review Options (for Top 5)
     ========================= */
  const reviewOptions = reviews.reduce(
    (acc, r) => {
      const type = normalizeMediaType(r.Media_Type || r.mediaType);
      if (r.mediaTitle && acc[type] && !acc[type].includes(r.mediaTitle)) {
        acc[type].push(r.mediaTitle);
      }
      return acc;
    },
    { FILM_TV: [], GAME: [], BOOK: [], MUSIC: [] }
  );

  /* =========================
     Load Profile + Reviews
     ========================= */
  useEffect(() => {
    if (!resolvedUserId) return;

    const loadData = async () => {
      const userSnap = await getDoc(doc(db, "users", resolvedUserId));
      if (!userSnap.exists()) {
        setLoading(false);
        return;
      }

      const data = userSnap.data();
      setProfile({
        ...data,
        location: data.location || "Fullerton, CA",
      });

      setBioDraft(data.bio || "");
      setTop5(data.top5 || { FILM_TV: [], GAME: [], BOOK: [], MUSIC: [] });

      const q = query(collection(db, "reviews"), where("userId", "==", resolvedUserId));
      const snap = await getDocs(q);

      const reviewData = snap.docs.map((d) => ({ 
        id: d.id, 
        ...d.data(),
        // Ensure tags array exists
        tags: d.data().tags || []
      }));
      setReviews(reviewData);

      let ratingSum = 0;
      let totals = {
        totalReviews: reviewData.length,
        filmTv: 0,
        games: 0,
        books: 0,
        music: 0,
        avgRating: 0,
      };

      reviewData.forEach((r) => {
        ratingSum += r.rating || 0;
        const type = normalizeMediaType(r.Media_Type || r.mediaType);
        if (type === "FILM_TV") totals.filmTv++;
        if (type === "GAME") totals.games++;
        if (type === "BOOK") totals.books++;
        if (type === "MUSIC") totals.music++;
      });

      totals.avgRating =
        totals.totalReviews > 0 ? (ratingSum / totals.totalReviews).toFixed(1) : 0;

      setStats(totals);
      setLoading(false);
    };

    loadData();
  }, [resolvedUserId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0b1a] text-white">
        <Navbar />
        <div className="pt-32 text-center text-indigo-300">Loading profile…</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0b0b1a] text-white">
        <Navbar />
        <div className="pt-32 text-center text-red-400">User not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b1a] text-white">
      <Navbar />

      <div className="pt-32 max-w-6xl mx-auto px-6 space-y-10">
        {/* ================= PROFILE HEADER ================= */}
        <div className="bg-indigo-950 border border-indigo-700 rounded-2xl p-6 flex gap-6">
          <div className="relative group">
            <img
              src={profile.avatarUrl || "https://firebasestorage.googleapis.com/v0/b/durable-limiter-471623-j5.firebasestorage.app/o/finaltake_db_images%2FFTpfp.png?alt=media&token=8aa5aaf5-8325-4070-bb3f-4c5ff5a7d52d"}
              alt="Avatar"
              className="h-28 w-28 rounded-full border-2 border-yellow-400 object-cover"
            />

            {isOwnProfile && (
              <label className="absolute inset-0 flex items-center justify-center bg-black/60 opacity-0 group-hover:opacity-100 rounded-full cursor-pointer transition">
                <span className="bg-indigo-600 text-yellow-300 text-sm px-3 py-1 rounded">
                  {uploading ? "Uploading…" : "Change"}
                </span>
                <input type="file" className="hidden" onChange={handleAvatarChange} />
              </label>
            )}
          </div>

          <div className="flex-1 space-y-2">
            <h1 className="text-3xl font-bold text-yellow-400">{profile.username}</h1>
            <p className="text-indigo-300 text-sm">{profile.location}</p>

            {/* Bio */}
            {isOwnProfile && editingBio ? (
              <>
                <textarea
                  value={bioDraft}
                  onChange={(e) => setBioDraft(e.target.value)}
                  className="w-full bg-indigo-900 border border-indigo-700 rounded p-2 text-sm"
                  rows={3}
                />
                <div className="flex gap-2">
                  <button
                    onClick={saveBio}
                    className="bg-indigo-600 text-yellow-300 px-4 py-1 rounded hover:bg-indigo-500"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingBio(false)}
                    className="bg-indigo-700 text-indigo-200 px-4 py-1 rounded hover:bg-indigo-600"
                  >
                    Cancel
                  </button>
                </div>
              </>
            ) : (
              <div className="flex justify-between gap-3 items-start">
                <p className="text-indigo-200 text-sm">{profile.bio || "No bio yet."}</p>

                {isOwnProfile && (
                  <button
                    onClick={() => setEditingBio(true)}
                    className="bg-indigo-600 text-yellow-300 px-3 py-1 rounded hover:bg-indigo-500 text-sm"
                  >
                    Edit
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ================= GRID ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ================= REVIEWS ================= */}
          <div className="lg:col-span-2 bg-indigo-950 border border-indigo-700 rounded-2xl p-6">
            <h2 className="text-xl font-semibold text-yellow-400 mb-4">Reviews</h2>

            {reviews.length === 0 ? (
              <div className="text-center py-16 text-indigo-400">
                No reviews yet.
              </div>
            ) : (
              reviews.map((r) => (
                <div
                  key={r.id}
                  className="border border-indigo-700 rounded-xl p-4 bg-indigo-900/40 mb-4"
                >
                  <div className="flex justify-between">
                    {/* Make media title clickable */}
                    <a 
                      href={`/finaltake/media/${r.mediaId}`}
                      className="font-semibold text-indigo-100 hover:text-yellow-300 hover:underline transition-colors"
                    >
                      {r.mediaTitle}
                    </a>
                    <span className="text-yellow-400">{"★".repeat(r.rating)}</span>
                  </div>
                  
                  {/* Display Media Type */}
                  <div className="text-xs text-indigo-400 mt-1">
                    {r.mediaType || r.Media_Type}
                  </div>
                  
                  {/* Display Tags for each review */}
                  {r.tags && r.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 my-2">
                      {r.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-block bg-purple-800 text-purple-100 px-2 py-1 rounded text-xs"
                        >
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                  
                  <p className="mt-2 text-indigo-200">{r.body}</p>
                </div>
              ))
            )}
          </div>

          {/* ================= SIDEBAR ================= */}
          <div className="space-y-8">
            {/* ================= TOP 5 ================= */}
            <div className="bg-indigo-950 border border-indigo-700 rounded-2xl p-6 space-y-4">
              <h2 className="text-lg font-semibold text-yellow-400">
                {isOwnProfile ? "My Top 5" : "Top 5"}
              </h2>

              {[
                ["FILM_TV", "Film & TV"],
                ["GAME", "Games"],
                ["BOOK", "Books"],
                ["MUSIC", "Music"],
              ].map(([key, label]) => (
                <div key={key} className="border-b border-indigo-800 pb-3">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-indigo-300">{label}</span>

                    {/* Edit button (SELF ONLY) */}
                    {isOwnProfile && (
                      <button
                        disabled={!canEditCategory(key)}
                        onClick={() => setEditingTop5(editingTop5 === key ? null : key)}
                        className={`px-3 py-1 rounded text-xs font-semibold ${
                          !canEditCategory(key)
                            ? "bg-indigo-800 text-indigo-500 cursor-not-allowed"
                            : editingTop5 === key
                            ? "bg-indigo-700 text-yellow-300 hover:bg-indigo-600"
                            : "bg-indigo-600 text-yellow-300 hover:bg-indigo-500"
                        }`}
                      >
                        {editingTop5 === key ? "Cancel" : "Edit"}
                      </button>
                    )}
                  </div>

                  {/* Editing UI (SELF ONLY) */}
                  {isOwnProfile && editingTop5 === key ? (
                    <>
                      {[0, 1, 2, 3, 4].map((i) => (
                        <select
                          key={i}
                          value={top5[key][i] || ""}
                          onChange={(e) => {
                            const updated = [...(top5[key] || [])];
                            updated[i] = e.target.value;
                            setTop5({ ...top5, [key]: updated });
                          }}
                          className="w-full mb-2 bg-indigo-900 border border-indigo-700 rounded px-2 py-1 text-sm"
                        >
                          <option value="">#{i + 1} — Select</option>

                          {/* prevent duplicates in same category */}
                          {reviewOptions[key]
                            .filter((title) => {
                              if (top5[key][i] === title) return true;
                              return !(top5[key] || []).includes(title);
                            })
                            .map((title) => (
                              <option key={title} value={title}>
                                {title}
                              </option>
                            ))}
                        </select>
                      ))}

                      <button
                        onClick={saveTop5}
                        className="w-full bg-indigo-600 text-yellow-300 py-1 rounded hover:bg-indigo-500 font-semibold text-sm"
                      >
                        Save
                      </button>
                    </>
                  ) : (
                    <ol className="list-decimal list-inside text-indigo-200 text-sm space-y-1">
                      {(top5[key] || []).filter(Boolean).length === 0 ? (
                        <li className="italic text-indigo-400">No selections yet</li>
                      ) : (
                        (top5[key] || []).map(
                          (item, i) => item && <li key={i}>{item}</li>
                        )
                      )}
                    </ol>
                  )}
                </div>
              ))}
            </div>

            {/* ================= STATS ================= */}
            <div className="bg-indigo-950 border border-indigo-700 rounded-2xl p-6">
              <h2 className="text-lg font-semibold text-yellow-400 mb-4">
                Stats Overview
              </h2>
              <StatRow label="Average Rating" value={`⭐ ${stats.avgRating}`} />
              <StatRow label="Film & TV Reviewed" value={stats.filmTv} />
              <StatRow label="Games Reviewed" value={stats.games} />
              <StatRow label="Books Reviewed" value={stats.books} />
              <StatRow label="Music Reviewed" value={stats.music} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}