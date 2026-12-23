// src/components/ResumeUploader/ResumeUploader.tsx
import React, { useState } from "react";
import pdfToText from "react-pdftotext";
import { Dataset } from "../../types/dataset";
import { parseResumeText, ParsedResume } from "../../utils/parseResumeText";

type Props = {
  onAddDataset: (ds: Dataset) => void;
};

const ResumeUploader: React.FC<Props> = ({ onAddDataset }) => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const files = Array.from(input.files || []);
    if (!files.length) return;
    setError("");
    setBusy(true);

    const parsed: ParsedResume[] = [];

    for (const file of files) {
      try {
        const text = await pdfToText(file);
        parsed.push(parseResumeText(text));
      } catch (error) {
        console.error("Failed to read PDF:", file.name, error);
      }
    }

    setBusy(false);
    const failed = files.length - parsed.length;
    if (failed)
      setError(
        `Could not read ${failed} of ${files.length} PDF${files.length > 1 ? "s" : ""}. They may be scanned images or damaged.` +
          (parsed.length ? " The others were added." : ""),
      );
    if (!parsed.length) {
      input.value = "";
      return;
    }

    const rows = parsed.map(r => ({
      id: r.id,
      name: r.name || "",
      email: r.email || "",
      phone: r.phone || "",
      city: r.city || "",
      twelfthPercent: r.twelfthPercent ?? "",
      score: r.score ?? "",
      education: r.education || "",
      skills: r.skills || "",
      projects: r.projects || "",
      experience: r.hasExperience ? "Yes" : "No",
      rawText: r.rawText,
    }));

    const columns = Object.keys(rows[0] || {});
    const dataset: Dataset = {
      id: crypto.randomUUID(),
      name: "Resumes " + new Date().toLocaleTimeString(),
      rows,
      columns,
    };

    onAddDataset(dataset);
    input.value = "";
  };

  return (
    <div className="mt-3 border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1">
      <h3 className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
        Resume scanner (PDF)
      </h3>
      <label className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] cursor-pointer bg-emerald-600 text-white hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600">
        Upload PDF resumes
        <input
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          disabled={busy}
          onChange={handleFiles}
        />
      </label>
      {busy && (
        <p role="status" className="text-[11px] text-slate-500">
          Reading PDFs…
        </p>
      )}
      {error && (
        <p role="alert" className="text-[11px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
      <p className="text-[11px] text-slate-500">
        We’ll extract 12th %, skills, projects, experience, and a score out of 100 where possible.
      </p>
    </div>
  );
};

export default ResumeUploader;