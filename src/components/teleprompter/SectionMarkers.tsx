import { useEffect, useRef, useState } from "react";
import type { SectionMarker } from "../../utils/sectionMarkers";

type MarkerGroup = {
  progress: number;
  markers: Array<{ marker: SectionMarker; index: number }>;
};

export function SectionMarkers({
  markers,
  onNavigate,
}: {
  markers: SectionMarker[];
  onNavigate: (marker: SectionMarker) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [trackWidth, setTrackWidth] = useState(0);
  const hasMarkers = markers.length > 0;

  useEffect(() => {
    const track = trackRef.current;
    if (!track) {
      return;
    }

    const updateWidth = () => setTrackWidth(track.clientWidth);
    updateWidth();
    if (typeof ResizeObserver === "undefined") {
      return;
    }
    const observer = new ResizeObserver(updateWidth);
    observer.observe(track);
    return () => observer.disconnect();
  }, [hasMarkers]);

  if (!hasMarkers) {
    return null;
  }

  const groups: MarkerGroup[] = [];
  markers.forEach((marker, index) => {
    const last = groups[groups.length - 1];
    if (last && (marker.progress - last.progress) * trackWidth < 2400) {
      last.markers.push({ marker, index });
      last.progress += (marker.progress - last.progress) / last.markers.length;
    } else {
      groups.push({ progress: marker.progress, markers: [{ marker, index }] });
    }
  });

  return (
    <nav className="section-markers" aria-label="Script sections">
      <div className="section-markers-track" ref={trackRef}>
        {groups.map((group) => {
          const first = group.markers[0];
          const style = { left: `${group.progress}%` };
          if (group.markers.length === 1) {
            return (
              <button
                className="section-marker"
                key={first.index}
                style={style}
                type="button"
                aria-label={`Jump to ${first.marker.title} (section ${first.index + 1})`}
                title={first.marker.title}
                onClick={() => onNavigate(first.marker)}
              >
                <span aria-hidden="true" />
              </button>
            );
          }

          return (
            <details
              className={`section-marker-group${group.progress > 50 ? "section-marker-group--right" : ""}`}
              key={first.index}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.stopPropagation();
                  event.currentTarget.open = false;
                  event.currentTarget.querySelector("summary")?.focus();
                }
              }}
            >
              <summary
                className="section-marker"
                style={style}
                aria-label={`${group.markers.length} nearby sections`}
                title={`${group.markers.length} nearby sections`}
              >
                <span aria-hidden="true" />
              </summary>
              <div className="section-marker-menu">
                {group.markers.map(({ marker, index }) => (
                  <button
                    key={index}
                    type="button"
                    aria-label={`Jump to ${marker.title} (section ${index + 1})`}
                    onClick={(event) => {
                      const group = event.currentTarget.closest("details");
                      onNavigate(marker);
                      if (group) {
                        group.open = false;
                        group.querySelector("summary")?.focus();
                      }
                    }}
                  >
                    {marker.title}
                  </button>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </nav>
  );
}
