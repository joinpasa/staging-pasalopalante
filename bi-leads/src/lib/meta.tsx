// Tags and sources are used on many pages, so we load them once and share them.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import type { Source, Tag } from "../types";

type Meta = { tags: Tag[]; sources: Source[]; refresh: () => Promise<void> };
const Ctx = createContext<Meta>({ tags: [], sources: [], refresh: async () => {} });
export const useMeta = () => useContext(Ctx);

export function MetaProvider({ children }: { children: ReactNode }) {
  const [tags, setTags] = useState<Tag[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const refresh = useCallback(async () => {
    const [t, s] = await Promise.all([api<Tag[]>("/tags"), api<Source[]>("/sources")]);
    setTags(t);
    setSources(s);
  }, []);
  useEffect(() => { refresh().catch(() => {}); }, [refresh]);
  return <Ctx.Provider value={{ tags, sources, refresh }}>{children}</Ctx.Provider>;
}
