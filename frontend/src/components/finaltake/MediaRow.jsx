import { useRef, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import MediaItem from "./MediaItem";

export default function MediaRow({ title, items }) {
  const rowRef = useRef(null);
  const leftRef = useRef(null);
  const rightRef = useRef(null);

  const updateArrows = () => {
    const row = rowRef.current;
    if (!row) return;

    leftRef.current?.classList.toggle(
      "hidden",
      row.scrollLeft === 0
    );

    rightRef.current?.classList.toggle(
      "hidden",
      row.scrollLeft + row.clientWidth >= row.scrollWidth - 5
    );
  };

  const scroll = (amount) => {
    rowRef.current.scrollBy({
      left: amount,
      behavior: "smooth",
    });

    setTimeout(updateArrows, 300);
  };

  useEffect(() => {
    updateArrows();
  }, [items]);

  if (!items || items.length === 0) return null;

  return (
    <section className="px-12 py-6">
      {/* Section Title */}
      <h2 className="text-2xl font-bold text-yellow-400 border-l-4 border-indigo-500 pl-4 mb-4">
        {title}
      </h2>

      <div className="relative">
        {/* Left Arrow */}
        <button
          ref={leftRef}
          onClick={() => scroll(-320)}
          className="
            hidden absolute left-0 top-1/2 -translate-y-1/2 z-20
            bg-indigo-950/80 border border-indigo-500
            text-yellow-400 p-2 rounded-full
            hover:bg-indigo-600 transition
          "
        >
          <ChevronLeft />
        </button>

        {/* Media Row */}
        <div
          ref={rowRef}
          onScroll={updateArrows}
          className="
            flex gap-4 px-10 py-4
            overflow-x-auto overflow-y-visible
            scroll-smooth scrollbar-hide
            h-[400px]
          "
        >
          {items.map((media) => (
            <MediaItem key={media.id} media={media} />
          ))}
        </div>

        {/* Right Arrow */}
        <button
          ref={rightRef}
          onClick={() => scroll(320)}
          className="
            absolute right-0 top-1/2 -translate-y-1/2 z-20
            bg-indigo-950/80 border border-indigo-500
            text-yellow-400 p-2 rounded-full
            hover:bg-indigo-600 transition
          "
        >
          <ChevronRight />
        </button>
      </div>
    </section>
  );
}
