import React, { useEffect, useState } from "react";

const emptyForm = {
  job_title: "",
  department: "",
  location: "",
  job_overview: "",
  key_responsibilities: "",
  technical_skills: "",
  soft_skills: "",
  educational_qualifications: "",
  required_experience: "",
  employment_type: "Full-time",
  work_mode: "On-site",
  preferred_skills: "",
  salary_range: "",
  additional_requirements: "",
};

function JobRequirementsForm({ session, onSaved }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await fetch("http://127.0.0.1:8001/job-descriptions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not save draft");
      onSaved(data);
      setForm(emptyForm);
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="requirements-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label>Job Title<input name="job_title" value={form.job_title} onChange={updateField} required /></label>
        <label>Department<input name="department" value={form.department} onChange={updateField} required /></label>
        <label>Job Location<input name="location" value={form.location} onChange={updateField} required /></label>
        <label>Employment Type
          <select name="employment_type" value={form.employment_type} onChange={updateField}>
            <option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option>
          </select>
        </label>
        <label>Work Mode
          <select name="work_mode" value={form.work_mode} onChange={updateField}>
            <option>On-site</option><option>Hybrid</option><option>Remote</option>
          </select>
        </label>
        <label>Required Experience<input name="required_experience" value={form.required_experience} onChange={updateField} required /></label>
      </div>
      <label>Job Overview<textarea name="job_overview" value={form.job_overview} onChange={updateField} rows="4" required /></label>
      <label>Key Responsibilities<textarea name="key_responsibilities" value={form.key_responsibilities} onChange={updateField} rows="4" required /></label>
      <div className="form-grid">
        <label>Required Technical Skills<textarea name="technical_skills" value={form.technical_skills} onChange={updateField} rows="3" required /></label>
        <label>Required Soft Skills<textarea name="soft_skills" value={form.soft_skills} onChange={updateField} rows="3" required /></label>
        <label>Educational Qualifications<textarea name="educational_qualifications" value={form.educational_qualifications} onChange={updateField} rows="3" required /></label>
        <label>Preferred Skills<textarea name="preferred_skills" value={form.preferred_skills} onChange={updateField} rows="3" /></label>
      </div>
      <div className="form-grid">
        <label>Salary Range (optional)<input name="salary_range" value={form.salary_range} onChange={updateField} /></label>
        <label>Additional Requirements<textarea name="additional_requirements" value={form.additional_requirements} onChange={updateField} rows="3" /></label>
      </div>
      {error && <p className="form-error">{error}</p>}
      <button className="primary-button form-submit" type="submit" disabled={saving}>
        {saving ? "Saving draft..." : "Save Draft"}
      </button>
    </form>
  );
}

function HiringDashboard({ session, onLogout }) {
  const [savedDraft, setSavedDraft] = useState(null);
  const [generatedDescription, setGeneratedDescription] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const [biasReport, setBiasReport] = useState([]);
  const [checkingBias, setCheckingBias] = useState(false);
  const [actionMessage, setActionMessage] = useState("");
  const [history, setHistory] = useState([]);
  const [biasChecked, setBiasChecked] = useState(false);
  const [selectedHistory, setSelectedHistory] = useState(null);

  async function loadHistory() {
    try {
      const response = await fetch("http://127.0.0.1:8001/job-descriptions/mine", {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await response.json();
      if (response.ok) setHistory(data);
    } catch {
      setHistory([]);
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function generateDescription() {
    if (!savedDraft) return;
    setGenerating(true);
    setGenerationError("");
    try {
      const response = await fetch(
        `http://127.0.0.1:8001/job-descriptions/${savedDraft.id}/generate`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not generate job description");
      setSavedDraft(data);
      setGeneratedDescription(data.generated_description);
    } catch (error) {
      setGenerationError(error.message);
    } finally {
      setGenerating(false);
    }
  }

  async function checkBias() {
    if (!savedDraft || !generatedDescription.trim()) return;
    setCheckingBias(true);
    setBiasReport([]);
    try {
      await saveDescription();
      const response = await fetch(
        `http://127.0.0.1:8001/job-descriptions/${savedDraft.id}/bias-check`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
        },
      );
      const data = await response.json();
      if (response.status === 401) {
        window.dispatchEvent(new Event("session-expired"));
        return;
      }
      if (!response.ok) throw new Error(data.detail || "Could not check bias");
      setBiasReport(data.bias_report);
      setBiasChecked(true);
    } catch (error) {
      setGenerationError(error.message);
    } finally {
      setCheckingBias(false);
    }
  }

  async function saveDescription() {
    if (!savedDraft) return;
    setActionMessage("");
    try {
      const response = await fetch(
        `http://127.0.0.1:8001/job-descriptions/${savedDraft.id}/description`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ generated_description: generatedDescription }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not save edits");
      setSavedDraft(data);
      setActionMessage("Edits saved.");
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  async function submitDescription() {
    if (!savedDraft) return;
    await saveDescription();
    try {
      const response = await fetch(
        `http://127.0.0.1:8001/job-descriptions/${savedDraft.id}/submit`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}` },
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not submit draft");
      setSavedDraft(data);
      setActionMessage("Submitted to HR for review.");
      await loadHistory();
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  function applyAlternative(item) {
    const escaped = item.detected_phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    setGeneratedDescription((current) =>
      current.replace(new RegExp(escaped, "i"), item.suggested_alternative),
    );
    setActionMessage(`Applied suggested alternative: ${item.suggested_alternative}`);
    setBiasReport((current) =>
      current.filter((flag) => flag.detected_phrase !== item.detected_phrase),
    );
    setBiasChecked(false);
  }

  async function deleteDraft(recordId) {
    try {
      const response = await fetch(
        `http://127.0.0.1:8001/job-descriptions/${recordId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${session.access_token}` },
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not delete draft");
      if (savedDraft?.id === recordId) {
        setSavedDraft(null);
        setGeneratedDescription("");
      }
      if (selectedHistory?.id === recordId) {
        setSelectedHistory(null);
      }
      await loadHistory();
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  async function downloadApprovedPdf(recordId) {
    try {
      const response = await fetch(
        `http://127.0.0.1:8001/job-descriptions/${recordId}/pdf`,
        { headers: { Authorization: `Bearer ${session.access_token}` } },
      );
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || "Could not download PDF");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${recordId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setActionMessage(error.message);
    }
  }

  function reopenRejected(record) {
    setSavedDraft(record);
    setGeneratedDescription(record.generated_description || "");
    setSelectedHistory(null);
    setActionMessage("Rejected draft loaded for corrections.");
  }

  return (
    <div className="dashboard-page">
      <header className="topbar">
        <strong>AI Job Description Writer</strong>
        <div><span>{session.name}</span><button className="text-button" onClick={onLogout}>Logout</button></div>
      </header>
      <main className="dashboard-content">
        <h1>Hiring Manager Dashboard</h1>
        <p>Create job descriptions, review inclusive language, and submit drafts for HR approval.</p>
        {savedDraft && (
          <div className="success-message">
            Draft saved: <strong>{savedDraft.content.job_title}</strong> ({savedDraft.id})
          </div>
        )}
        {history.length > 0 && (
          <section className="history-card">
            <h2>My Job Descriptions</h2>
            {history.map((record) => (
              <div className="history-row" key={record.id}>
                <div>
                  <strong>{record.content.job_title}</strong>
                  <span className={`status-pill status-${record.status}`}>{record.status}</span>
                </div>
                <div>
                  <button className="secondary-button small-action" type="button" onClick={() => setSelectedHistory((current) => current?.id === record.id ? null : record)}>
                    {selectedHistory?.id === record.id ? "Close" : "View"}
                  </button>
                  {record.status === "rejected" && (
                    <button className="primary-button small-action" type="button" onClick={() => reopenRejected(record)}>Correct & Resubmit</button>
                  )}
                  {record.status === "approved" && (
                    <button className="primary-button small-action" type="button" onClick={() => downloadApprovedPdf(record.id)}>Download PDF</button>
                  )}
                  {record.status !== "submitted" && (
                    <button className="danger-button small-danger" type="button" onClick={() => deleteDraft(record.id)}>Delete</button>
                  )}
                </div>
              </div>
            ))}
            {selectedHistory && (
              <div className="history-review">
                <h3>{selectedHistory.content.job_title}</h3>
                <p><strong>Status:</strong> {selectedHistory.status}</p>
                {selectedHistory.hr_comment && <p><strong>HR comment:</strong> {selectedHistory.hr_comment}</p>}
                <textarea rows="12" readOnly value={selectedHistory.generated_description || "No generated description yet."} />
              </div>
            )}
          </section>
        )}
        <section className="form-card">
          <h2>Job Requirements</h2>
          <JobRequirementsForm session={session} onSaved={(draft) => { setSavedDraft(draft); loadHistory(); }} />
        </section>
        {savedDraft && (
          <section className="form-card preview-card">
            <div className="preview-heading">
              <h2>AI Job Description</h2>
              <button className="primary-button generate-button" type="button" onClick={generateDescription} disabled={generating}>
                {generating ? "Generating..." : "Generate with AI"}
              </button>
            </div>
            {generationError && <p className="form-error">{generationError}</p>}
            {generatedDescription && (
              <>
                <textarea className="generated-preview" value={generatedDescription} onChange={(event) => setGeneratedDescription(event.target.value)} rows="20" aria-label="Generated job description" />
                <button className="secondary-button" type="button" onClick={checkBias} disabled={checkingBias}>
                  {checkingBias ? "Checking..." : "Check for Potential Bias"}
                </button>
                <div className="preview-actions">
                  <button className="secondary-button" type="button" onClick={saveDescription}>Save Edits</button>
                  <button className="primary-button" type="button" onClick={submitDescription} disabled={savedDraft.status === "submitted"}>
                    {savedDraft.status === "submitted" ? "Submitted to HR" : "Submit to HR"}
                  </button>
                </div>
                {actionMessage && <p className="action-message">{actionMessage}</p>}
                {biasReport.length > 0 && (
                  <div className="bias-results">
                    <h3>Potential bias review</h3>
                    {biasReport.map((item, index) => (
                      <article className="bias-card" key={`${item.detected_phrase}-${index}`}>
                        <div><strong>{item.detected_phrase}</strong><span className={`severity severity-${item.severity}`}>{item.severity}</span></div>
                        <p><strong>Category:</strong> {item.category}</p>
                        <p><strong>Sentence:</strong> {item.sentence}</p>
                        <p><strong>Suggested alternative:</strong> {item.suggested_alternative}</p>
                        <p>{item.explanation}</p>
                        <button className="secondary-button" type="button" onClick={() => applyAlternative(item)}>Apply Alternative</button>
                        {item.is_potentially_biased !== undefined && (
                          <>
                            <p><strong>Contextual review:</strong> {item.is_potentially_biased ? "Potentially biased in context" : "Likely harmless in context"}</p>
                            <p><strong>Explanation:</strong> {item.contextual_explanation}</p>
                            <p><strong>Confidence:</strong> {Math.round((item.confidence || 0) * 100)}%</p>
                          </>
                        )}
                      </article>
                    ))}
                  </div>
                )}
                {biasChecked && biasReport.length === 0 && <p className="bias-empty">No potential matches found in the last scan.</p>}
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default HiringDashboard;
