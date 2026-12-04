import type { Metadata } from "next";
import { BeatDetail } from "@/admin/components/beats/beat-detail";

export const metadata: Metadata = {
    title: "Beat | VibeOGram Admin",
};

export default function AdminBeatDetailPage() {
    return <BeatDetail />;
}
