"use client";

import { useState } from "react";
import { Check, Search } from "lucide-react";
import { Button } from "@/admin/components/ui/button";
import { Input } from "@/admin/components/ui/input";
import { Label } from "@/admin/components/ui/label";
import { Textarea } from "@/admin/components/ui/textarea";
import { PageHeader } from "@/admin/components/shared/page-header";
import { useAdminUsers } from "@/admin/api/users/queries";
import type { AdminUserListItem } from "@/admin/api/users/types";
import { useGrantAdminCoins } from "@/admin/api/coins/mutations";

const MAX_AMOUNT = 100000;

export function GrantCoinsForm() {
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<AdminUserListItem | null>(null);
    const [amount, setAmount] = useState("");
    const [reason, setReason] = useState("");
    const [result, setResult] = useState<number | null>(null);

    const usersQuery = useAdminUsers(
        { q: query.trim() || undefined, pageSize: 8 },
        { enabled: query.trim().length >= 2 }
    );

    const grant = useGrantAdminCoins();

    const numericAmount = Number(amount);
    const amountValid =
        Number.isInteger(numericAmount) &&
        numericAmount > 0 &&
        numericAmount <= MAX_AMOUNT;
    const canSubmit =
        !!selected && amountValid && reason.trim().length >= 3 && !grant.isPending;

    const onSubmit = () => {
        if (!selected || !canSubmit) return;
        grant.mutate(
            {
                userId: selected.id,
                amount: numericAmount,
                reason: reason.trim(),
            },
            {
                onSuccess: (data) => {
                    setResult(data.newBalance);
                    setSelected(null);
                    setQuery("");
                    setAmount("");
                    setReason("");
                },
            }
        );
    };

    return (
        <div className="space-y-5">
            <PageHeader
                title="Grant coins"
                description="Award coins to a user. Coins are credited immediately."
            />

            {result !== null ? (
                <div className="mx-auto flex max-w-xl items-center gap-2 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm text-foreground">
                    <Check className="h-4 w-4 text-primary" />
                    Coins granted. New balance: {result}.
                </div>
            ) : null}

            <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-border bg-card p-5">
                <div className="space-y-1.5">
                    <Label>User</Label>
                    {selected ? (
                        <div className="flex items-center justify-between rounded-md border border-border bg-surface-lowest px-3 py-2">
                            <div className="min-w-0">
                                {selected.name?.trim() ? (
                                    <p className="truncate text-sm font-medium text-foreground">
                                        {selected.name.trim()}
                                    </p>
                                ) : null}
                                <p className="truncate text-sm text-foreground">
                                    @{selected.username}
                                </p>
                                <p className="truncate font-mono text-xs text-muted-foreground">
                                    {selected.id}
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelected(null)}
                            >
                                Change
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            <div className="relative">
                                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={query}
                                    onChange={(event) =>
                                        setQuery(event.target.value)
                                    }
                                    placeholder="Search by name or username"
                                    className="pl-8"
                                />
                            </div>
                            {query.trim().length >= 2 ? (
                                <div className="overflow-hidden rounded-md border border-border">
                                    {usersQuery.isLoading ? (
                                        <p className="px-3 py-2 text-sm text-muted-foreground">
                                            Searching…
                                        </p>
                                    ) : (usersQuery.data?.items.length ??
                                          0) === 0 ? (
                                        <p className="px-3 py-2 text-sm text-muted-foreground">
                                            No users found.
                                        </p>
                                    ) : (
                                        usersQuery.data?.items.map((user) => (
                                            <button
                                                key={user.id}
                                                type="button"
                                                onClick={() =>
                                                    setSelected(user)
                                                }
                                                className="flex w-full items-center justify-between border-b border-border/60 px-3 py-2 text-left last:border-0 hover:bg-muted/40"
                                            >
                                                <span className="min-w-0">
                                                    {user.name?.trim() ? (
                                                        <span className="block truncate text-sm text-foreground">
                                                            {user.name.trim()}
                                                        </span>
                                                    ) : null}
                                                    <span className="block truncate text-sm text-foreground">
                                                        @{user.username}
                                                    </span>
                                                    <span className="block truncate font-mono text-xs text-muted-foreground">
                                                        {user.id}
                                                    </span>
                                                </span>
                                            </button>
                                        ))
                                    )}
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="grant-amount">Amount</Label>
                    <Input
                        id="grant-amount"
                        type="number"
                        inputMode="numeric"
                        value={amount}
                        onChange={(event) => setAmount(event.target.value)}
                        placeholder={`Up to ${MAX_AMOUNT}`}
                    />
                    {amount && !amountValid ? (
                        <p className="text-xs text-destructive">
                            Enter a whole number between 1 and {MAX_AMOUNT}.
                        </p>
                    ) : null}
                </div>

                <div className="space-y-1.5">
                    <Label htmlFor="grant-reason">Reason</Label>
                    <Textarea
                        id="grant-reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        placeholder="e.g. Great beta track feedback"
                    />
                </div>

                <Button
                    type="button"
                    onClick={onSubmit}
                    disabled={!canSubmit}
                >
                    {grant.isPending ? "Granting…" : "Grant coins"}
                </Button>
            </div>
        </div>
    );
}
