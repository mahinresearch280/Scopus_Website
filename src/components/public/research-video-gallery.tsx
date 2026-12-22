import { ExternalVideoPlayer } from "@/components/public/external-video-player";
import { getVideoEmbedUrl } from "@/lib/video-url";
import { fileUrl } from "@/lib/utils";

export interface ResearchVideoItem {
  id: string;
  title: string;
  description: string | null;
  externalUrl: string | null;
  videoFileId: string | null;
  thumbnailId: string | null;
}

export function ResearchVideoGallery({ videos }: { videos: ResearchVideoItem[] }) {
  if (!videos.length) return null;
  return (
    <ul className="grid gap-6 md:grid-cols-2">
      {videos.map((video) => {
        const embedUrl = video.externalUrl ? getVideoEmbedUrl(video.externalUrl) : null;
        const videoSrc = video.videoFileId ? fileUrl(video.videoFileId) : null;
        const thumbnail = video.thumbnailId ? fileUrl(video.thumbnailId) : null;
        if (!embedUrl && !videoSrc) return null;
        return (
          <li key={video.id} className="overflow-hidden rounded-xl border bg-card shadow-card">
            {embedUrl ? (
              <ExternalVideoPlayer src={embedUrl} title={video.title} thumbnail={thumbnail} />
            ) : (
              <video src={videoSrc ?? undefined} controls preload="metadata" poster={thumbnail ?? undefined} className="aspect-video w-full bg-black" />
            )}
            <div className="p-4 sm:p-5">
              <h3 className="font-semibold">{video.title}</h3>
              {video.description && <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{video.description}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
