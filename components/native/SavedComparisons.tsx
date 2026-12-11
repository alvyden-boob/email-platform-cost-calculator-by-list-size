"use client";

// The saved-comparisons page's working panel: the list this browser holds,
// with load, delete, CSV export and CSV import. It reads and writes the
// same localStorage shapes the calculator writes (lib/saves.ts), so a save
// made on the home page appears here — no account, no server copy (P35).
import { useEffect, useRef, useState } from "react";

import {
  downloadSavesCsv,
  loadSaves,
  parseSavesCsv,
  storeInputs,
  storeSaves,
  type SavedComparison,
} from "@/lib/saves";
import type { UiStrings } from "@/lib/ui-strings";

type Props = { strings: UiStrings };

const fmtDate = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
};

export default function SavedComparisons({ strings: t }: Props) {
  const [saves, setSaves] = useState<SavedComparison[] | null>(null);
  const [status, setStatus] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSaves(loadSaves());
  }, []);

  if (saves === null) return null;

  const load = (save: SavedComparison): void => {
    storeInputs({ contacts: String(save.contacts), sends: String(save.sends), sms: save.sms });
    window.location.assign("/#calculator");
  };

  const remove = (id: string): void => {
    const next = saves.filter((save) => save.id !== id);
    setSaves(next);
    storeSaves(next);
    setStatus(t.deleted);
  };

  const exportAll = (): void => {
    if (saves.length === 0) return;
    downloadSavesCsv(saves);
    setStatus(t.savesExported);
  };

  const importCsv = async (file: File): Promise<void> => {
    const imported = parseSavesCsv(await file.text());
    if (imported.length === 0) {
      setStatus(t.importFailed);
      return;
    }
    const byId = new Map(saves.map((save) => [save.id, save]));
    for (const save of imported) byId.set(save.id, save);
    const next = [...byId.values()];
    setSaves(next);
    storeSaves(next);
    setStatus(t.imported.replace("{count}", String(imported.length)));
  };

  return (
    <div className="saves-panel">
      <p className="saves-count">{t.savedCountLine.replace("{count}", String(saves.length))}</p>
      {saves.length === 0 ? (
        <p className="saves-empty">{t.savedComparisonsEmpty}</p>
      ) : (
        <>
          <p className="saves-caption">{t.savedTableCaption}</p>
          <ul className="save-list">
            {saves.map((save) => (
              <li key={save.id}>
                <div>
                  <span className="save-list__name">{save.name}</span>
                  <span className="save-list__meta">
                    {t.savedMeta
                      .replace("{contacts}", save.contacts.toLocaleString("en-US"))
                      .replace("{sends}", save.sends.toLocaleString("en-US"))
                      .replace("{date}", fmtDate(save.at))}
                  </span>
                </div>
                <span className="save-list__actions">
                  <button type="button" className="link-action" onClick={() => load(save)}>
                    {t.loadAction}
                  </button>
                  <button
                    type="button"
                    className="link-action link-action--quiet"
                    onClick={() => remove(save.id)}
                  >
                    {t.deleteAction}
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="saves-actions">
        <button
          type="button"
          className="ss-primary mini"
          onClick={exportAll}
          disabled={saves.length === 0}
        >
          {t.exportAllCsv}
        </button>
        <label className="link-action">
          {t.importSaves}
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="import-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importCsv(file);
              event.target.value = "";
            }}
          />
        </label>
      </div>
      <p className="status-line" role="status">
        {status}
      </p>
    </div>
  );
}
