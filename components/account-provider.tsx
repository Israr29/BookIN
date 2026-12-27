"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from "react";

import { LoginDialog, type LoginStep } from "@/components/login-dialog";
import { SaveDialog } from "@/components/save-dialog";
import type { Account } from "@/types";

type AccountTools = {
  account: Promise<Account>;
  // "next" is the page to open after the login. Without it people stay here.
  openLogin: (step?: LoginStep, next?: string) => void;
  // Asks which wishlist to use. Visitors who aren't logged in see the login
  // pop-up first, and the wishlist question right after it.
  startSaving: (listing: SavingListing, isLoggedIn: boolean) => void;
  showNote: (text: string) => void;
};

export type SavingListing = { id: string; city: string };

const AccountContext = createContext<AccountTools | null>(null);

export function useAccountTools() {
  const tools = use(AccountContext);
  if (!tools) throw new Error("AccountProvider is missing");
  return tools;
}

// Waits for the account, so use it inside <Suspense>.
export function useAccount() {
  return use(useAccountTools().account);
}

// Holds the login pop-up and the "save to wishlist" pop-up for the whole site,
// so any button on any page can open them.
export function AccountProvider({ account, children }: { account: Promise<Account>; children: ReactNode }) {
  const [login, setLogin] = useState<{ open: boolean; step: LoginStep; next?: string }>({ open: false, step: "email" });
  const router = useRouter();
  const opener = useRef<HTMLElement | null>(null); // the button that opened a pop-up
  const [listing, setListing] = useState<SavingListing | null>(null);
  const [note, setNote] = useState({ id: 0, text: "" });

  const showNote = useCallback((text: string) => setNote((old) => ({ id: old.id + 1, text })), []);

  const tools = useMemo<AccountTools>(
    () => ({
      account,
      openLogin: (step = "email", next) => {
        opener.current = document.activeElement as HTMLElement | null;
        setListing(null);
        setLogin({ open: true, step, next });
      },
      startSaving: (next, isLoggedIn) => {
        opener.current = document.activeElement as HTMLElement | null;
        setListing(next);
        if (!isLoggedIn) setLogin({ open: true, step: "email" });
      },
      showNote,
    }),
    [account, showNote],
  );

  return (
    <AccountContext value={tools}>
      {children}
      <LoginDialog
        open={login.open}
        firstStep={login.step}
        next={login.next}
        opener={opener}
        onLoggedIn={() => {
          setLogin((old) => ({ ...old, open: false }));
          if (login.next) router.push(login.next);
        }}
        onClose={() => {
          setLogin((old) => ({ ...old, open: false }));
          setListing(null);
        }}
      />
      <SaveDialog listing={login.open ? null : listing} onClose={() => setListing(null)} opener={opener} />
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-5 md:bottom-8">
        {note.text && (
          <p
            key={note.id}
            onAnimationEnd={() => setNote((old) => ({ ...old, text: "" }))}
            className="note rounded-xl bg-foreground px-5 py-3.5 text-sm font-medium text-background shadow-lg"
          >
            {note.text}
          </p>
        )}
      </div>
    </AccountContext>
  );
}
