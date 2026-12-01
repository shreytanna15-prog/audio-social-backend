import type { Metadata } from "next";
import { CoinsLedger } from "@/admin/components/coins/coins-ledger";

export const metadata: Metadata = {
    title: "Coins",
};

export default function AdminCoinsPage() {
    return <CoinsLedger />;
}