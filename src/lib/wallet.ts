/** Wallet reads (payment-service), cached per request so the shell, profile header and wallet page share one call. */
import "server-only";
import { cache } from "react";
import { backendFetch } from "./backend/services";
import type { Wallet, WalletTransaction } from "./backend/types";

/** Balance, or null when the wallet can't be read. */
export const getWallet = cache((token: string) => backendFetch<Wallet>("payment", "/wallet", { token }).then((w) => w ?? null).catch(() => null));

/** Points history, or null when it can't be read. */
export const getWalletTransactions = cache((token: string) =>
  backendFetch<{ transactions?: WalletTransaction[] }>("payment", "/wallet/transactions", { token })
    .then((r) => r?.transactions ?? [])
    .catch(() => null));

/** Has the one-time profile-completion bonus been paid? null when unknown. */
export const bonusPaid = (tx: WalletTransaction[] | null) => (tx === null ? null : tx.some((t) => t.referenceType === "PROFILE_COMPLETION"));
