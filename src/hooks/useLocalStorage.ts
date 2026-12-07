"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { SetStateAction } from "react";

const changeEvent = "careerpilot-storage-change";
const fallbackStorage = new Map<string, string>();

function subscribe(callback: () => void) {
    window.addEventListener("storage", callback);
    window.addEventListener(changeEvent, callback);
    return () => {
        window.removeEventListener("storage", callback);
        window.removeEventListener(changeEvent, callback);
    };
}

function read(key: string): string | null {
    if (fallbackStorage.has(key)) return fallbackStorage.get(key) ?? null;
    try {
        return window.localStorage.getItem(key);
    } catch {
        return null;
    }
}

function parse<T>(raw: string | null, fallback: T): T {
    if (raw === null) return fallback;
    try {
        return JSON.parse(raw) as T;
    } catch {
        return fallback;
    }
}

export function useLocalStorage<T>(key: string, initialValue: T) {
    const getSnapshot = useCallback(() => read(key), [key]);
    const raw = useSyncExternalStore(subscribe, getSnapshot, () => null);
    const value = parse(raw, initialValue);

    const setValue = useCallback((update: SetStateAction<T>) => {
        const current = parse(read(key), initialValue);
        const next = typeof update === "function"
            ? (update as (previous: T) => T)(current)
            : update;
        const serialized = JSON.stringify(next);
        try {
            window.localStorage.setItem(key, serialized);
            fallbackStorage.delete(key);
        } catch {
            fallbackStorage.set(key, serialized);
        }
        window.dispatchEvent(new Event(changeEvent));
    }, [key, initialValue]);

    return [value, setValue] as const;
}
