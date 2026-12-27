"use client";

import { useEffect, useState } from "react";
import { SERVICE_TYPES, cleanDashes, countTbc } from "../lib/sections";
import { EXAMPLE } from "../lib/example";
import { downloadPdf, formatDate } from "../lib/pdf";

const STORAGE_KEY = "scopedraft:draft";
const EMPTY = { firm: "", client: "", serviceType: SERVICE_TYPES[0], notes: "", fee: "", duration: "" };

export default function Home() {
  const [ready, setReady] = useState(false);
  const [proposal, setProposal] = useState(null);

  // Load the saved draft, if any, from this browser only.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setProposal(JSON.parse(saved));
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
    setReady(true);
  }, []);

  const save = (p) => {
    setProposal(p);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
    } catch {
      // Storage full or blocked: the draft still works for this visit.
    }
  };

  const startNew = () => {
    if (!window.confirm("Start a new proposal? This clears the current draft from this browser.")) return;
    localStorage.removeItem(STORAGE_KEY);
    setProposal(null);
    window.scrollTo(0, 0);
  };

  return (
    <main className="wrap">
      <div className="brand">
        <span className="brand-dot" aria-hidden="true" />
        ScopeDraft
      </div>
      {!ready ? null : proposal ? (
        <ProposalScreen proposal={proposal} onChange={save} onStartNew={startNew} />
      ) : (
        <NewProposal onDone={(p) => { save(p); window.scrollTo(0, 0); }} />
      )}
    </main>
  );
}

function NewProposal({ onDone }) {
  const [form, setForm] = useState(EMPTY);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [slow, setSlow] = useState(false);
  const [detail, setDetail] = useState("");

  // After 15 seconds, tell the user we are still trying.
  useEffect(() => {
    if (!loading) {
      setSlow(false);
      return;
    }
    const t = setTimeout(() => setSlow(true), 15_000);
    return () => clearTimeout(t);
  }, [loading]);

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setDetail("");
    setLoading(true);
    try {
      const res = await fetch("/api/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.proposal) {
        setDetail(data.detail || (data.error ? "" : `server reply ${res.status}`));
        throw new Error(data.error || "We could not draft the proposal right now. Please try again.");
      }
      onDone(data.proposal);
    } catch (err) {
      setError(
        err instanceof TypeError
          ? "Could not reach the server. Check your internet connection and try again."
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h1>New proposal</h1>
      <p className="lead">Paste your rough call notes. We will turn them into a proposal you can edit and download.</p>

      <div className="note" role="note">
        <strong>Please note:</strong> do not enter confidential client details. Your notes are sent to an AI service to write the draft.
      </div>

      <div className="field">
        <button type="button" className="btn btn-secondary" onClick={() => setForm(EXAMPLE)} disabled={loading}>
          Try an example
        </button>
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor="firm">Your name or firm</label>
          <input id="firm" value={form.firm} onChange={set("firm")} required maxLength={120} autoComplete="organization" />
        </div>
        <div className="field">
          <label htmlFor="client">Client business name</label>
          <input id="client" value={form.client} onChange={set("client")} required maxLength={120} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="serviceType">Service type</label>
        <select id="serviceType" value={form.serviceType} onChange={set("serviceType")}>
          {SERVICE_TYPES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label htmlFor="notes">Call notes</label>
        <p className="hint">Rough notes are fine. Bullet points, half sentences, anything.</p>
        <textarea id="notes" value={form.notes} onChange={set("notes")} required minLength={20} maxLength={8000} />
      </div>

      <div className="row">
        <div className="field">
          <label htmlFor="fee">
            Fee in INR <span className="optional">(optional)</span>
          </label>
          <input id="fee" value={form.fee} onChange={set("fee")} maxLength={120} placeholder="e.g. 1,50,000 per month" />
        </div>
        <div className="field">
          <label htmlFor="duration">
            Duration <span className="optional">(optional)</span>
          </label>
          <input id="duration" value={form.duration} onChange={set("duration")} maxLength={120} placeholder="e.g. 3 months" />
        </div>
      </div>

      {error && (
        <div className="error" role="alert">
          {error}
          {detail && <div className="error-detail">Details: {detail}</div>}
        </div>
      )}

      <button type="submit" className="btn btn-primary" disabled={loading}>
        {loading ? "Drafting..." : "Draft my proposal"}
      </button>
      {loading && (
        <div className="loading" role="status">
          <span className="spinner" aria-hidden="true" />
          {slow
            ? "The AI service is busy, so this is taking longer. Still trying, please keep this page open (up to a minute)."
            : "Writing your proposal. This usually takes 10 to 40 seconds."}
        </div>
      )}
    </form>
  );
}

function ProposalScreen({ proposal, onChange, onStartNew }) {
  const [editing, setEditing] = useState(null);
  const [text, setText] = useState("");
  const [pdfBusy, setPdfBusy] = useState(false);
  const remaining = countTbc(proposal.sections);

  const startEdit = (s) => {
    setEditing(s.key);
    setText(s.body);
  };

  const saveEdit = () => {
    const sections = proposal.sections.map((s) =>
      s.key === editing ? { ...s, body: cleanDashes(text).trim() || "To be confirmed" } : s
    );
    onChange({ ...proposal, sections });
    setEditing(null);
  };

  async function pdf() {
    setPdfBusy(true);
    try {
      await downloadPdf(proposal);
    } catch {
      window.alert("Sorry, the PDF could not be made. Please try again.");
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div>
      <h1>Proposal for {proposal.client}</h1>
      <p className="meta">
        {proposal.firm} · {proposal.serviceType} · {formatDate(proposal.date)}
      </p>

      <section className={`checklist${remaining === 0 && proposal.checklist.length === 0 ? " ok" : ""}`}>
        <h2>Check before sending</h2>
        {proposal.checklist.length > 0 ? (
          <ul>
            {proposal.checklist.map((c, i) => (
              <li key={i}>{c}</li>
            ))}
          </ul>
        ) : (
          <p style={{ margin: 0 }}>Nothing flagged. Still read it through before you send it.</p>
        )}
        <p className="count">
          {remaining === 0
            ? "No \"To be confirmed\" left in the proposal."
            : `"To be confirmed" still appears ${remaining} ${remaining === 1 ? "time" : "times"} below.`}
        </p>
      </section>

      {proposal.sections.map((s) => (
        <section className="card" key={s.key}>
          <div className="card-head">
            <h2>{s.title}</h2>
            {editing !== s.key && (
              <button type="button" className="btn btn-secondary btn-small" onClick={() => startEdit(s)} disabled={editing !== null}>
                Edit
              </button>
            )}
          </div>
          {editing === s.key ? (
            <div>
              <label htmlFor={`edit-${s.key}`} className="hint">
                Start a line with "- " to make a bullet point.
              </label>
              <textarea id={`edit-${s.key}`} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
              <div className="card-actions">
                <button type="button" className="btn btn-primary btn-small" onClick={saveEdit}>
                  Save
                </button>
                <button type="button" className="btn btn-secondary btn-small" onClick={() => setEditing(null)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <Body text={s.body} />
          )}
        </section>
      ))}

      <div className="actions">
        <button type="button" className="btn btn-primary" onClick={pdf} disabled={pdfBusy || editing !== null}>
          {pdfBusy ? "Preparing PDF..." : "Download PDF"}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onStartNew}>
          Start new
        </button>
      </div>
      {editing !== null && <p className="hint" style={{ marginTop: 12 }}>Save or cancel your edit to download the PDF.</p>}
    </div>
  );
}

// Shows plain text, turning "- " lines into bullet lists and
// highlighting "To be confirmed".
function Body({ text }) {
  const blocks = [];
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const bullet = /^[-*]\s+/.test(line);
    const content = bullet ? line.replace(/^[-*]\s+/, "") : line;
    const last = blocks[blocks.length - 1];
    if (bullet) {
      if (last?.type === "ul") last.items.push(content);
      else blocks.push({ type: "ul", items: [content] });
    } else {
      blocks.push({ type: "p", text: content });
    }
  }
  return (
    <div className="card-body">
      {blocks.map((b, i) =>
        b.type === "ul" ? (
          <ul key={i}>
            {b.items.map((it, j) => (
              <li key={j}>
                <Highlight text={it} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={i}>
            <Highlight text={b.text} />
          </p>
        )
      )}
    </div>
  );
}

function Highlight({ text }) {
  const parts = text.split(/(to be confirmed)/i);
  return parts.map((part, i) =>
    /^to be confirmed$/i.test(part) ? (
      <mark className="tbc" key={i}>
        {part}
      </mark>
    ) : (
      part
    )
  );
}
