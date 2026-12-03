import { createContext, useContext } from "react";
import type { AccountFixture } from "./types";

/**
 * Local demo data for the account page. Only the dev-only demo entry
 * (components/account/demo/AccountDemo.tsx, imported behind import.meta.env.DEV)
 * ever provides a value, so in a production build this is always null and every
 * account hook reads the database as before.
 */
export const AccountDemoContext = createContext<AccountFixture | null>(null);

export function useAccountDemo(): AccountFixture | null {
  return useContext(AccountDemoContext);
}
