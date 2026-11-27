import React, { useEffect, useState } from "react";

function HRDashboard({ session, onLogout }) {
  const [records, setRecords] = useState([]);
  const [message, setMessage] = useState("");

  async function loadRecords() {
    const response = await fetch("http://127.0.0.1:8001/hr/job-descriptions", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    const data = await response.json();
    if (response.ok) setRecords(data);
  }

  useEffect(() => {
    loadRecords();
  }, []);

  function updateDescription(recordId, value) {
    setRecords((current) =>
      current.map((record) =>
        record.id === recordId ? { ...record, generated_description: value } : record,
      ),
    );
  }

  async function saveEdit(record) {
    const response = await fetch(
      `http://127.0.0.1:8001/hr/job-descriptions/${record.id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ generated_description: record.generated_description }),
      },
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Could not save HR edit");
    await loadRecords();
  }

  async function decide(record, decision) {
    try {
      await saveEdit(record);
      const response = await fetch(
        `http://127.0.0.1:8001/hr/job-descriptions/${record.id}/decision`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ decision, comment: "" }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not record decision");
      setMessage(`${record.content.job_title} was ${decision}.`);
      await loadRecords();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function deleteRecord(recordId) {
      try {
        const response = await fetch(
          `http://127.0.0.1:8001/hr/job-descriptions/${recordId}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${session.access_token}` },
          },
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Could not delete record");
        setMessage("Job description deleted.");
        await loadRecords();
      } catch (error) {
        setMessage(error.message);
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
        setMessage(error.message);
      }
  }

  return (
    <div className="dashboard-page">
      <header className="topbar">
        <strong>AI Job Description Writer</strong>
        <div>
          <span>{session.name}</span>
          <button className="text-button" onClick={onLogout}>Logout</button>
        </div>
      </header>
      <main className="dashboard-content">
        <h1>HR Dashboard</h1>
        <p>Review submitted descriptions, edit corrections, and approve or reject drafts.</p>
        {message && <p className="action-message">{message}</p>}
        {records.length === 0 && <div className="empty-state">No submitted job descriptions.</div>}
        <div className="hr-record-list">
          {records.map((record) => (
            <article className="form-card hr-record" key={record.id}>
              <div className="hr-record-heading">
                <div>
                  <h2>{record.content.job_title}</h2>
                  <p>{record.content.department} · {record.owner}</p>
                </div>
                <span className={`status-pill status-${record.status}`}>{record.status}</span>
              </div>
              <textarea
                rows="16"
                value={record.generated_description}
                onChange={(event) => updateDescription(record.id, event.target.value)}
                disabled={record.status !== "submitted"}
              />
              <div className="preview-actions">
                {record.status === "submitted" && (
                  <>
                    <button className="secondary-button" type="button" onClick={() => saveEdit(record)}>Save Correction</button>
                    <button className="primary-button" type="button" onClick={() => decide(record, "approved")}>Approve</button>
                    <button className="danger-button" type="button" onClick={() => decide(record, "rejected")}>Reject</button>
                  </>
                )}
                {record.status !== "submitted" && (
                  <button className="danger-button" type="button" onClick={() => deleteRecord(record.id)}>Delete</button>
                )}
                {record.status === "approved" && (
                  <button className="primary-button" type="button" onClick={() => downloadApprovedPdf(record.id)}>Download PDF</button>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

export default HRDashboard;