import type { Metadata } from "next";
import { BeatsTable } from "@/admin/components/beats/beats-table";

export const metadata: Metadata = {
    title: "Beats | VibeOGram Admin",
};

export default function AdminBeatsPage() {
    return <BeatsTable />;
}
