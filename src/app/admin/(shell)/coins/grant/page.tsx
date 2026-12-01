import type { Metadata } from "next";
import { GrantCoinsForm } from "@/admin/components/coins/grant-coins-form";

export const metadata: Metadata = {
    title: "Grant coins",
};

export default function AdminGrantCoinsPage() {
    return <GrantCoinsForm />;
}