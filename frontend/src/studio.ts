import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import { useOutletContext } from "react-router-dom";
import { listCredentials } from "./api/client";
import type {
  CredentialsPublicStatus,
  MediaKind,
  Preferences,
  SocialNetwork,
} from "./types";

export type LocalMedia = {
  file: File;
  duration: number;
  width: number;
  height: number;
};
export type Draft = {
  media: LocalMedia | null;
  kind?: MediaKind;
  title: string;
  caption: string;
  selected: SocialNetwork[];
  when: string;
  schedule: boolean;
};
export const blankDraft: Draft = {
  media: null,
  title: "",
  caption: "",
  selected: [],
  when: "",
  schedule: false,
};

// Keep the file in memory across in-app navigation, never in localStorage.
export const useStudio = () =>
  useOutletContext<{
    draft: Draft;
    setDraft: Dispatch<SetStateAction<Draft>>;
    settings: Preferences;
    setSettings: (value: Preferences) => void;
    settingsLoading: boolean;
    settingsError: boolean;
    pending: boolean;
    setPending: (value: boolean) => void;
  }>();

export function useAccounts() {
  const [accounts, setAccounts] = useState<CredentialsPublicStatus[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  const reload = useCallback(async () => {
    const current = ++seq.current;
    setLoading(true);
    try {
      const data = await listCredentials();
      if (current !== seq.current) return;
      setAccounts(data);
      setError("");
    } catch (err) {
      if (current !== seq.current) return;
      setAccounts([]);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível verificar as contas.",
      );
    } finally {
      if (current === seq.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void reload();
    window.addEventListener("online", reload);
    return () => {
      seq.current++;
      window.removeEventListener("online", reload);
    };
  }, [reload]);
  return { accounts, error, loading, reload };
}
