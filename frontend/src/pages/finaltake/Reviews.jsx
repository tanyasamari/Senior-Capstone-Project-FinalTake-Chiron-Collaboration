import { useEffect, useState, useMemo } from "react";
import Navbar from "../../components/finaltake/FinalTakeNavbar";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebase/firebaseConfig";
import {
  collection,
  query,
  addDoc,
  getDocs,
  serverTimestamp,
  where,
} from "firebase/firestore";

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

/* =========================
   Media Type Filters
   ========================= */
const MEDIA_TYPES = [
  { label: "All", value: "ALL" },
  { label: "Movies & TV", value: "Film & TV" }, // value should be Movies & TV for consistency across the board
  { label: "Games", value: "Video Game" },
  { label: "Music", value: "Music" },
  { label: "Books", value: "Book" },
  { label: "Podcasts", value: "Podcast" },
];

export default function FinalTakeReviews() {
  const { user } = useAuth();

  /* =========================
     State
     ========================= */
  const [mediaList, setMediaList] = useState([]);
  const [mediaQuery, setMediaQuery] = useState("");
  const [selectedMedia, setSelectedMedia] = useState(null);
  const [activeType, setActiveType] = useState("ALL");

  const [rating, setRating] = useState(0);
  const [body, setBody] = useState("");
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  
  // Tag state
  const [tags, setTags] = useState([]); // Tags for current review
  const [tagInput, setTagInput] = useState(""); // Input for new tag
  
  // Hover state for star highlighting
  const [hoverRating, setHoverRating] = useState(0);

  /* =========================
     Load Media + User Reviews
     ========================= */
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      // Load media
      const mediaSnap = await getDocs(collection(db, "Media"));
      setMediaList(mediaSnap.docs.map((d) => ({ id: d.id, ...d.data() })));

      // Load ONLY current user's reviews
      const reviewSnap = await getDocs(
        query(
          collection(db, "reviews"),
          where("userId", "==", user.uid)
        )
      );
      
      const reviewsData = reviewSnap.docs.map((d) => ({ 
        id: d.id, 
        ...d.data(),
        // Ensure tags array exists
        tags: d.data().tags || []
      }));
      
      setReviews(reviewsData);
    };

    loadData();
  }, [user]);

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
     Filter Media
     ========================= */
  const filteredMedia = useMemo(() => {
    return mediaList.filter((m) => {
      const matchesTitle = m.Title
        .toLowerCase()
        .includes(mediaQuery.toLowerCase());

      const matchesType =
        activeType === "ALL" || m.Media_Type === activeType;

      return matchesTitle && matchesType;
    });
  }, [mediaQuery, mediaList, activeType]);

  /* =========================
     Submit Review (updated with tags)
     ========================= */
  const submitReview = async () => {
    if (!user || !selectedMedia || !rating || !body) return;

    setLoading(true);

    await addDoc(collection(db, "reviews"), {
      mediaId: selectedMedia.id,
      mediaTitle: selectedMedia.Title,
      mediaType: selectedMedia.Media_Type,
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
    setMediaQuery("");
    setSelectedMedia(null);
    setTagInput("");
    setHoverRating(0); // Reset hover state

    // Reload reviews
    const snap = await getDocs(
      query(
        collection(db, "reviews"),
        where("userId", "==", user.uid)
      )
    );

    setReviews(snap.docs.map((d) => ({ 
      id: d.id, 
      ...d.data(),
      tags: d.data().tags || []
    })));
    setLoading(false);
  };

  /* =========================
     Star Rating Component
     ========================= */
  const StarRating = () => {
    return (
      <div className="mb-6">
        <div className="flex gap-2 text-3xl">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHoverRating(n)}
              onMouseLeave={() => setHoverRating(0)}
              className={`
                bg-transparent
                border-none
                p-0
                cursor-pointer
                transition
                duration-200
                transform hover:scale-110
                ${
                  // Show hover color if hovering AND current star is <= hoverRating
                  // Show selected color if not hovering AND current star is <= rating
                  (hoverRating && n <= hoverRating) || 
                  (!hoverRating && rating && n <= rating)
                    ? "text-yellow-400" 
                    : "text-indigo-600"
                }
              `}
            >
              ★
            </button>
          ))}
        </div>

        <div className="text-sm text-indigo-300 mt-2">
          {hoverRating 
            ? `${hoverRating} ★ — ${RATING_LABELS[hoverRating]}` 
            : rating 
              ? `${rating} ★ — ${RATING_LABELS[rating]}`
              : "Select rating"}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0b0b1a] text-white">
      <Navbar />

      <div className="max-w-4xl mx-auto pt-32 px-6 space-y-10">

        {/* =========================
            WRITE REVIEW
           ========================= */}
        <div className="bg-indigo-950 border border-indigo-700 rounded-xl p-6">
          <h2 className="text-xl font-bold text-yellow-400 mb-6">
            Write a Review
          </h2>

          {/* ⭐ Rating Component */}
          <StarRating />

          {/* Media Type Filter */}
          <div className="flex gap-2 mb-4 flex-wrap">
            {MEDIA_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setActiveType(t.value)}
                className={`px-3 py-1 rounded-full text-sm font-semibold transition
                  ${
                    activeType === t.value
                      ? "bg-yellow-400 text-black"
                      : "bg-indigo-900 text-indigo-300 hover:bg-indigo-700"
                  }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Media Search */}
          <div className="relative mb-4">
            <input
              type="text"
              placeholder="Search media title..."
              value={selectedMedia ? selectedMedia.Title : mediaQuery}
              onChange={(e) => {
                setSelectedMedia(null);
                setMediaQuery(e.target.value);
              }}
              className="w-full px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600 text-white placeholder:text-indigo-400 focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-colors"
            />

            {mediaQuery && !selectedMedia && (
              <div className="absolute z-20 mt-1 w-full bg-indigo-950 border border-indigo-600 rounded-lg shadow-xl overflow-hidden">
                {filteredMedia.length === 0 ? (
                  <div className="px-4 py-3 text-indigo-200 bg-indigo-900/70">
                    No matches found for "{mediaQuery}"
                  </div>
                ) : (
                  <div className="max-h-56 overflow-y-auto">
                    {filteredMedia.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedMedia(m);
                          setMediaQuery("");
                        }}
                        className="w-full text-left px-4 py-3 bg-indigo-800/30 hover:bg-indigo-700/70 transition-colors border-b border-indigo-700/50 last:border-b-0"
                      >
                        <div className="font-medium text-white">
                          {m.Title}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-xs text-yellow-300 bg-yellow-400/20 px-2 py-0.5 rounded">
                            {m.Media_Type}
                          </span>
                          {m.Year && (
                            <span className="text-xs text-indigo-200">
                              {m.Year}
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Review Body */}
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={4}
            placeholder="Write your review here..."
            className="w-full mb-4 px-4 py-3 rounded-lg bg-indigo-900 border border-indigo-600 text-white"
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
                placeholder="e.g., comedy, must-watch, classic"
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
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={submitReview}
            disabled={loading}
            className="px-6 py-3 rounded-lg bg-purple-600 hover:bg-purple-500 font-semibold disabled:opacity-50"
          >
            {loading ? "Submitting..." : "Submit Review"}
          </button>
        </div>

        {/* =========================
            ALL REVIEWS (USER ONLY)
           ========================= */}
        <div className="bg-indigo-950 border border-indigo-700 rounded-xl p-6">
          <h2 className="text-xl font-bold text-yellow-400 mb-4">
            All Reviews
          </h2>

          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="border border-indigo-700 rounded-lg p-4">
                <div className="flex justify-between">
                  {/* Make media title clickable */}
                  <a 
                    href={`/finaltake/media/${r.mediaId}`}
                    className="font-semibold text-indigo-100 hover:text-yellow-300 hover:underline transition-colors"
                  >
                    {r.mediaTitle}
                  </a>
                  <span className="text-yellow-400">
                    {"★".repeat(r.rating)}
                  </span>
                </div>
                <div className="text-xs text-indigo-400">{r.mediaType}</div>
                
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
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}