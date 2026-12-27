export type RecommendedVideo = {
  id: string;
  channel: string;
  language: "sk" | "cs" | "en";
  startAt?: number;
  title: { sk: string; en: string };
  topic: { sk: string; en: string };
};

import videosData from "../../content/videos.json";

// Curated educational videos, editable in /admin. YouTube embeds load only after a visitor chooses a video.
export const recommendedVideos = videosData as RecommendedVideo[];
