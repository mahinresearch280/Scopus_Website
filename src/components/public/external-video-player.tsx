"use client";

import { CirclePlay } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

export function ExternalVideoPlayer({ src, title, thumbnail }: { src: string; title: string; thumbnail: string | null }) {
  const [playing, setPlaying] = useState(!thumbnail);
  if (!playing && thumbnail) {
    return (
      <button type="button" onClick={() => setPlaying(true)} className="relative aspect-video w-full overflow-hidden bg-muted text-white" aria-label={`Play ${title}`}>
        <Image src={thumbnail} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        <span className="absolute inset-0 grid place-items-center bg-black/25"><CirclePlay className="size-14 drop-shadow" aria-hidden /></span>
      </button>
    );
  }
  return (
    <iframe
      src={src}
      title={title}
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerPolicy="strict-origin-when-cross-origin"
      allowFullScreen
      className="aspect-video w-full bg-black"
    />
  );
}
