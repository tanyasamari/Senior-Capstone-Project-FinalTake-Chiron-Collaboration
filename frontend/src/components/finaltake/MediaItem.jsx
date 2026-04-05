import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import {collection, query, where, getDocs} from "firebase/firestore";
import { db } from "../../firebase/firebaseConfig";

export default function MediaItem({ media }) {
  const navigate = useNavigate();
  const [averageRating, setAverageRating] = useState(0);
  const [reviewCount, setReviewCount] = useState(0);

  const handleClick = () => {
    navigate(`/finaltake/media/${media.id}`);
  };

  useEffect(() => {
    const fetchRatings = async () => {
      const q = query(
        collection(db, "reviews"),
        where("mediaId", "==", media.id)
      );
      const snapshot = await getDocs(q);
      const reviews = snapshot.docs.map((doc) => doc.data());
      if (reviews.length > 0) {
        const sum = reviews.reduce((acc, r) => acc + (r.rating || 0), 0);
        setAverageRating(sum / reviews.length);
        setReviewCount(reviews.length);
      }
    };
    fetchRatings();
  }, [media.id]);

  return (
    <div
      onClick={handleClick}
      className="
        flex-shrink-0
        w-[220px]
        h-[380px]
        cursor-pointer
        bg-gradient-to-br from-indigo-950 to-indigo-900
        border border-indigo-700
        rounded-xl
        overflow-hidden
        transition
        hover:scale-105
        hover:border-yellow-400
      "
    >
      {/* Poster */}
      <img
        src={media.poster}
        alt={media.title}
        draggable={false}
        className="
          w-full
          h-[280px]
          object-cover
        "
      />
      {/* average stars + review count, need to load star review from database in the future */}
      <div className="px-3 pt-1 flex items-center gap-1">
        <span className="text-yellow-400">{"★".repeat(Math.round(averageRating || 0))}
                                          {"☆".repeat(5 - Math.round(averageRating || 0))} 
        </span>
        <span className="text-xs text-indigo-300">{ reviewCount != null ? "(" + reviewCount + ")" : "(0)"}</span>
      </div>
      
      {/* Text Container */}
      <div className="p-3 flex flex-col gap-1">
        <p className="font-semibold text-white text-sm line-clamp-2">
          {media.title}
        </p>

        <p className="text-xs text-yellow-400 uppercase tracking-wide">
          {media.type}
        </p>
      </div>
    </div>
  );
}
