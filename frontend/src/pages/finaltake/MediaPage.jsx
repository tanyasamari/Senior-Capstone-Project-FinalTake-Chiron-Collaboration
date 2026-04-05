import { useParams } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { useAuth } from "../../context/AuthContext";
import Navbar from "../../components/finaltake/FinalTakeNavbar";

import {
  doc,
  getDoc,
  collection,
  query,
  where,
  orderBy,
  addDoc,
  onSnapshot,
  serverTimestamp,
  getDocs,
} from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

/* =========================
   Rating Labels
   ========================= */
const RATING_LABELS = {
  1: "Bad",
  2: "Fair",
  3: "Good",
  4: "Great",
  5: "Excellent",
};

export default function FinalTakeMediaPage() {
  const { mediaId } = useParams();
  const { user } = useAuth();

  const [media, setMedia] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [usernames, setUsernames] = useState({});
  const [tags, setTags] = useState([]); // Tags for new review
  const [tagInput, setTagInput] = useState(""); // Input for new tags

  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  /* =========================
     Load Media + Live Reviews
     ========================= */
  useEffect(() => {
    const loadMedia = async () => {
      const snap = await getDoc(doc(db, "Media", mediaId));
      if (snap.exists()) {
        setMedia({ id: snap.id, ...snap.data() });
      }
    };

    loadMedia();

    const q = query(
      collection(db, "reviews"),
      where("mediaId", "==", mediaId),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, async (snap) => {
      const reviewData = snap.docs.map((d) => ({
        id: d.id,
        ...d.data(),
        tags: d.data().tags || []  // Ensure tags array exists
      }));

      setReviews(reviewData);

      /* ===== Fetch missing usernames ===== */
      const missingUserIds = [
        ...new Set(
          reviewData
            .map((r) => r.userId)
            .filter((uid) => !usernames[uid])
        ),
      ];

      if (missingUserIds.length > 0) {
        const usernameSnap = await getDocs(
          query(
            collection(db, "usernames"),
            where("uid", "in", missingUserIds)
          )
        );

        const map = {};
        usernameSnap.forEach((doc) => {
          map[doc.data().uid] = doc.id;
        });

        setUsernames((prev) => ({ ...prev, ...map }));
      }
    });

    return () => unsubscribe();
  }, [mediaId, usernames]);

  /* =========================
     Derived State
     ========================= */
  const userHasReviewed = useMemo(() => {
    if (!user) return false;
    return reviews.some((r) => r.userId === user.uid);
  }, [reviews, user]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  /* =========================
     Tag Management Functions
   ========================= */
  
  // Function to parse tags from comma-separated input
  const parseTagsFromInput = (input) => {
    return input
      .split(',')
      .map(tag => tag.trim().toLowerCase())
      .filter(tag => tag.length > 0);
  };

  const addTagsFromInput = () => {
    if (!tagInput.trim()) return;
    
    const newTags = parseTagsFromInput(tagInput);
    
    if (newTags.length > 0) {
      // Filter out duplicates
      const uniqueNewTags = newTags.filter(tag => !tags.includes(tag));
      
      if (uniqueNewTags.length > 0) {
        const updatedTags = [...tags, ...uniqueNewTags];
        setTags(updatedTags);
      }
    }
    
    setTagInput("");
  };

  const removeTag = (tagToRemove) => {
    setTags(tags.filter(tag => tag !== tagToRemove));
  };

  const handleTagKeyPress = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addTagsFromInput();
    }
  };

  // Auto-add tags when comma is typed
  const handleTagInputChange = (e) => {
    const value = e.target.value;
    setTagInput(value);
    
    // Check if last character is a comma
    if (value.endsWith(',')) {
      // Remove the comma and add tags
      const withoutComma = value.slice(0, -1);
      if (withoutComma.trim()) {
        const newTags = parseTagsFromInput(withoutComma);
        
        if (newTags.length > 0) {
          // Filter out duplicates
          const uniqueNewTags = newTags.filter(tag => !tags.includes(tag));
          
          if (uniqueNewTags.length > 0) {
            const updatedTags = [...tags, ...uniqueNewTags];
            setTags(updatedTags);
          }
        }
        setTagInput("");
      }
    }
  };

  /* =========================
     Submit Review
     ========================= */
  const submitReview = async () => {
    if (!user || !rating || !body) return;

    setLoading(true);

    await addDoc(collection(db, "reviews"), {
      mediaId,
      mediaTitle: media.Title,
      mediaType: media.Media_Type,
      rating,
      body,
      tags: tags, // Add tags to review
      userId: user.uid,
      createdAt: serverTimestamp(),
    });

    // Reset form
    setRating(0);
    setBody("");
    setTags([]);
    setTagInput("");
    setLoading(false);
  };

  /* =========================
     Loading State
     ========================= */
  if (!media) {
    return (
      <div className="min-h-screen bg-[#0b0b1a] text-white">
        <Navbar />
        <div className="pt-40 text-center text-indigo-300">
          Loading media…
        </div>
      </div>
    );
  }

  /* =========================
     Render
     ========================= */
  return (
    <div className="min-h-screen bg-[#0b0b1a] text-white">
      <Navbar />

      <div className="max-w-5xl mx-auto pt-32 px-6 space-y-12">

        {/* ================= MEDIA HEADER ================= */}
        <div className="flex gap-8">
          <img
            src={media.downloadURL}
            alt={media.Title}
            className="w-60 h-80 object-cover rounded-xl border border-indigo-700"
          />

          <div className="flex-1">
            <h1 className="text-4xl font-bold text-yellow-400">
              {media.Title}
            </h1>

            <div className="mt-2 text-indigo-400">
              {media.Media_Type}
            </div>

            {reviews.length > 0 && (
              <div className="mt-2 flex items-center gap-2 text-yellow-400">
                <span className="text-lg">
                  {"★".repeat(Math.round(averageRating))}
                </span>
                <span className="text-sm text-indigo-300">
                  {averageRating} / 5 · {reviews.length} reviews
                </span>
              </div>
            )}

            <p className="mt-6 text-indigo-200 leading-relaxed">
              {media.Description}
            </p>
          </div>
        </div>

        {/* ================= WRITE REVIEW ================= */}
        {user && !userHasReviewed && (
          <div className="bg-indigo-950 border border-indigo-700 rounded-xl p-6">
            <h2 className="text-xl font-bold text-yellow-400 mb-6">
              Write a Review
            </h2>

            <div className="mb-6">
              <div className="flex gap-2 text-3xl">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`bg-transparent border-none p-0 transition ${
                      rating >= n
                        ? "text-yellow-400"
                        : "text-indigo-600 hover:text-yellow-300"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>

              <div className="text-sm text-indigo-300 mt-2">
                {rating
                  ? `${rating} ★ — ${RATING_LABELS[rating]}`
                  : "Select rating"}
              </div>
            </div>

            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={4}
              placeholder="Write your review here..."
              className="w-full px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600 text-white"
            />

            {/* =========================
                TAGS SECTION
               ========================= */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-yellow-400 mb-2">
                Add Tags (separate with commas)
              </label>
              
              {/* Tag Input */}
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={tagInput}
                  onChange={handleTagInputChange}
                  onKeyPress={handleTagKeyPress}
                  placeholder="e.g., comedy, must-watch, 2023"
                  className="flex-1 px-4 py-2 rounded-lg bg-indigo-900 border border-indigo-600 text-white"
                />
                <button
                  type="button"
                  onClick={addTagsFromInput}
                  className="px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-600"
                >
                  Add
                </button>
              </div>

              {/* Current Tags Display */}
              <div className="mb-4">
                <div className="flex flex-wrap gap-2 mb-2">
                  {tags.map((tag, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-1 bg-purple-800 text-purple-100 px-3 py-1 rounded-full text-sm"
                    >
                      <span>#{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        className="ml-1 text-xs hover:text-red-300"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                  {tags.length === 0 && (
                    <p className="text-sm text-indigo-400">No tags added yet</p>
                  )}
                </div>
                <p className="text-xs text-indigo-500">
                  Type tags separated by commas (e.g., "funny, scifi, classic") or press Enter/Add
                </p>
              </div>
            </div>

            <button
              onClick={submitReview}
              disabled={loading}
              className="px-6 py-3 rounded-lg bg-purple-600 hover:bg-purple-500 font-semibold disabled:opacity-50"
            >
              {loading ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        )}

        {user && userHasReviewed && (
          <div className="text-indigo-400 italic">
            You've already reviewed this title.
          </div>
        )}

        {/* ================= REVIEWS ================= */}
        <div className="bg-indigo-950 border border-indigo-700 rounded-xl p-6">
          <h2 className="text-xl font-bold text-yellow-400 mb-4">
            Reviews
          </h2>

          {reviews.length === 0 && (
            <div className="text-indigo-400">
              No reviews yet. Be the first!
            </div>
          )}

          <div className="space-y-4">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="border border-indigo-700 rounded-lg p-4"
              >
                <div className="flex justify-between items-center">
                  <div>
                    {/* ===== CLICKABLE USER PROFILE LINK ===== */}
                    <a
                      href={`/finaltake/profile/${r.userId}`}
                      className="font-semibold text-indigo-100 hover:underline"
                    >
                      @{usernames[r.userId] || "unknown"}
                    </a>

                    <div className="text-sm text-indigo-300">
                      {r.mediaTitle}
                    </div>

                    <div className="text-xs text-indigo-400">
                      {r.mediaType}
                    </div>
                  </div>

                  <span className="text-yellow-400">
                    {"★".repeat(r.rating)}
                  </span>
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

                <p className="mt-2 text-indigo-200">
                  {r.body}
                </p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}