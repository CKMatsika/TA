import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1";
const STEPS = ["Personal Info", "Academic Level", "Subjects", "School", "Consent", "Credentials", "Preferences", "Confirm"];

interface Props {
  onClose: () => void;
  onComplete: () => void;
}

export default function AddChildWizard({ onClose, onComplete }: Props) {
  const [step, setStep] = useState(1);
  const [studentId, setStudentId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const token = () => localStorage.getItem("accessToken");
  const authHeaders = (): Record<string, string> => ({ Authorization: `Bearer ${token()}`, "Content-Type": "application/json" });

  // Step 1
  const [personal, setPersonal] = useState({ firstName: "", lastName: "", preferredName: "", dateOfBirth: "", language: "en" });

  // Step 2
  const [authorities, setAuthorities] = useState<any[]>([]);
  const [academic, setAcademic] = useState({ curriculumAuthorityId: "", curriculumFrameworkId: "", programmeId: "", levelId: "" });
  const [frameworks, setFrameworks] = useState<any[]>([]);
  const [levels, setLevels] = useState<any[]>([]);

  // Step 3
  const [subjects, setSubjects] = useState<any[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);

  // Step 4
  const [school, setSchool] = useState({ schoolId: "", country: "Zimbabwe", provinceId: "", districtId: "" });
  const [schools, setSchools] = useState<any[]>([]);

  // Step 6
  const [credentials, setCredentials] = useState({ username: "", temporaryPin: "" });

  // Step 7
  const [prefs, setPrefs] = useState({ learningStyle: "visual", difficultyPreference: "medium", dailyGoalMinutes: 30 });

  // Step 8
  const [confirmSummary, setConfirmSummary] = useState<any>(null);

  const fetchJson = async (url: string, body?: any) => {
    const opts: RequestInit = { headers: authHeaders() };
    if (body) { opts.method = "POST"; opts.body = JSON.stringify(body); }
    const res = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  };

  useEffect(() => {
    fetchJson(`${API}/home-curriculum/authorities`).then(d => setAuthorities(d.data ?? d ?? [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (step === 3 && academic.curriculumFrameworkId && academic.levelId) {
      fetchJson(`${API}/home-curriculum/subjects?frameworkId=${academic.curriculumFrameworkId}&levelId=${academic.levelId}`).then(d => setSubjects(d.data ?? d ?? [])).catch(() => {});
    }
    if (step === 4) {
      fetchJson(`${API}/parent/schools?country=Zimbabwe`).then(d => setSchools(d.data ?? d ?? [])).catch(() => {});
    }
    if (step === 8) {
      fetchJson(`${API}/parent/child/step8/progress?studentProfileId=${studentId}`).then(setConfirmSummary).catch(() => {});
    }
  }, [step]);

  const loadFrameworks = async (authId: string) => {
    setAcademic({ curriculumAuthorityId: authId, curriculumFrameworkId: "", programmeId: "", levelId: "" });
    const d = await fetchJson(`${API}/home-curriculum/frameworks?authorityId=${authId}`);
    setFrameworks(d.data ?? d ?? []);
  };

  const loadLevels = async (fwId: string) => {
    setAcademic({ ...academic, curriculumFrameworkId: fwId, levelId: "" });
    const d = await fetchJson(`${API}/home-curriculum/frameworks/${fwId}/levels`);
    setLevels(d.data ?? d ?? []);
  };

  const submitStep1 = async () => {
    if (!personal.firstName || !personal.lastName) { setError("First and last name required"); return; }
    setLoading(true); setError("");
    try {
      const profile = await fetchJson(`${API}/parent/profile`);
      const data = await fetchJson(`${API}/parent/child/step1`, { parentProfileId: profile.id, householdId: profile.householdId, ...personal });
      setStudentId(data.studentProfileId); setStep(2);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep2 = async () => {
    if (!academic.levelId) { setError("Select all fields"); return; }
    setLoading(true); setError("");
    try {
      await fetchJson(`${API}/parent/child/step2`, { studentProfileId: studentId, ...academic });
      setStep(3);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep3 = async () => {
    if (selectedSubjects.length === 0) { setError("Select at least one subject"); return; }
    setLoading(true); setError("");
    try {
      await fetchJson(`${API}/parent/child/step3`, { studentProfileId: studentId, enrolments: selectedSubjects.map(id => ({ subjectId: id })) });
      setStep(4);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep4 = async () => {
    setLoading(true); setError("");
    try {
      await fetchJson(`${API}/parent/child/step4`, { studentProfileId: studentId, ...school });
      setStep(5);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep5 = async () => {
    setLoading(true); setError("");
    try {
      const profile = await fetchJson(`${API}/parent/profile`);
      await fetchJson(`${API}/parent/child/step5`, { parentProfileId: profile.id, studentProfileId: studentId, consentType: "parental_consent", granted: true });
      setStep(6);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep6 = async () => {
    if (!credentials.username || !credentials.temporaryPin) { setError("Username and PIN required"); return; }
    if (credentials.temporaryPin.length < 4) { setError("PIN must be at least 4 characters"); return; }
    setLoading(true); setError("");
    try {
      await fetchJson(`${API}/parent/child/step6`, { studentProfileId: studentId, ...credentials });
      setStep(7);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep7 = async () => {
    setLoading(true); setError("");
    try {
      await fetchJson(`${API}/parent/child/step7`, { studentProfileId: studentId, ...prefs });
      setStep(8);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const submitStep8 = async () => {
    setLoading(true); setError("");
    try {
      const profile = await fetchJson(`${API}/parent/profile`);
      await fetchJson(`${API}/parent/child/step8`, { studentProfileId: studentId, parentProfileId: profile.id, relationship: "GUARDIAN" });
      onComplete();
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  };

  const btnStyle: React.CSSProperties = { marginTop: 16, width: "100%", padding: "10px 0", border: "none", borderRadius: 8, background: "var(--ink-900)", color: "#fff", fontWeight: 600, fontSize: 14, cursor: "pointer" };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520, width: "90%" }}>
        <div className="modal-header">
          <h3>Add Child — Step {step} of 8</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", fontSize: 20, cursor: "pointer", padding: 4 }}>×</button>
        </div>
        <div style={{ display: "flex", gap: 4, marginBottom: 20, flexWrap: "wrap" }}>
          {STEPS.map((s, i) => (
            <div key={i} style={{
              padding: "4px 10px", borderRadius: 12, fontSize: 11, fontWeight: 600,
              background: i + 1 === step ? "var(--ink-900)" : i + 1 < step ? "#10b981" : "var(--chalk-200)",
              color: i + 1 <= step ? "#fff" : "#5b6b64",
            }}>{s}</div>
          ))}
        </div>
        {error && <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", color: "#991b1b", padding: "8px 12px", borderRadius: 8, fontSize: 13, marginBottom: 12 }}>{error}</div>}

        {/* Step 1 */}
        {step === 1 && (
          <div>
            <label>First Name *</label>
            <input value={personal.firstName} onChange={e => setPersonal(p => ({ ...p, firstName: e.target.value }))} placeholder="First name" />
            <label>Last Name *</label>
            <input value={personal.lastName} onChange={e => setPersonal(p => ({ ...p, lastName: e.target.value }))} placeholder="Last name" />
            <label>Preferred Name</label>
            <input value={personal.preferredName} onChange={e => setPersonal(p => ({ ...p, preferredName: e.target.value }))} placeholder="Preferred name" />
            <label>Date of Birth</label>
            <input type="date" value={personal.dateOfBirth} onChange={e => setPersonal(p => ({ ...p, dateOfBirth: e.target.value }))} />
            <label>Language</label>
            <select value={personal.language} onChange={e => setPersonal(p => ({ ...p, language: e.target.value }))}>
              <option value="en">English</option>
              <option value="sn">Shona</option>
              <option value="nd">Ndebele</option>
            </select>
            <button onClick={submitStep1} disabled={loading} style={btnStyle}>{loading ? "Saving..." : "Next →"}</button>
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div>
            <label>Curriculum Authority</label>
            <select value={academic.curriculumAuthorityId} onChange={e => loadFrameworks(e.target.value)}>
              <option value="">Select...</option>
              {authorities.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            {frameworks.length > 0 && (
              <>
                <label>Framework</label>
                <select value={academic.curriculumFrameworkId} onChange={e => loadLevels(e.target.value)}>
                  <option value="">Select...</option>
                  {frameworks.map((f: any) => <option key={f.id} value={f.id}>{f.name} ({f.year})</option>)}
                </select>
              </>
            )}
            {levels.length > 0 && (
              <>
                <label>Level</label>
                <select value={academic.levelId} onChange={e => setAcademic(a => ({ ...a, levelId: e.target.value }))}>
                  <option value="">Select...</option>
                  {levels.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
              </>
            )}
            <button onClick={submitStep2} disabled={loading || !academic.levelId} style={btnStyle}>{loading ? "Saving..." : "Next →"}</button>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div>
            <p style={{ marginBottom: 12, fontSize: 13, color: "#5b6b64" }}>Select subjects to enrol</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {subjects.map((s: any) => (
                <label key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, cursor: "pointer" }}>
                  <input type="checkbox" checked={selectedSubjects.includes(s.id)} onChange={() => setSelectedSubjects(prev => prev.includes(s.id) ? prev.filter(x => x !== s.id) : [...prev, s.id])} />
                  {s.name} ({s.code})
                </label>
              ))}
            </div>
            {subjects.length === 0 && <p style={{ fontSize: 13, color: "#5b6b64" }}>No subjects found. Complete step 2 first.</p>}
            <button onClick={submitStep3} disabled={loading || selectedSubjects.length === 0} style={btnStyle}>{loading ? "Saving..." : "Next →"}</button>
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div>
            <label>School</label>
            <select value={school.schoolId} onChange={e => setSchool(s => ({ ...s, schoolId: e.target.value }))}>
              <option value="">None (home-school)</option>
              {schools.map((s: any) => <option key={s.id} value={s.id}>{s.officialName}</option>)}
            </select>
            <label>Country</label>
            <input value={school.country} onChange={e => setSchool(s => ({ ...s, country: e.target.value }))} />
            <button onClick={submitStep4} disabled={loading} style={btnStyle}>{loading ? "Saving..." : "Next →"}</button>
          </div>
        )}

        {/* Step 5 */}
        {step === 5 && (
          <div>
            <p style={{ fontSize: 14, marginBottom: 12 }}>Parental consent is required for your child to use this platform.</p>
            <p style={{ fontSize: 13, color: "#5b6b64", marginBottom: 16 }}>By clicking "Grant Consent" you agree to the platform's terms of service and privacy policy for your child's account.</p>
            <button onClick={submitStep5} disabled={loading} style={btnStyle}>{loading ? "Saving..." : "Grant Consent →"}</button>
          </div>
        )}

        {/* Step 6 */}
        {step === 6 && (
          <div>
            <label>Username *</label>
            <input value={credentials.username} onChange={e => setCredentials(c => ({ ...c, username: e.target.value }))} placeholder="e.g. john.doe2024" />
            <label>Temporary PIN *</label>
            <input value={credentials.temporaryPin} onChange={e => setCredentials(c => ({ ...c, temporaryPin: e.target.value }))} type="password" placeholder="At least 4 characters" />
            <button onClick={submitStep6} disabled={loading || !credentials.username || credentials.temporaryPin.length < 4} style={btnStyle}>{loading ? "Saving..." : "Next →"}</button>
          </div>
        )}

        {/* Step 7 */}
        {step === 7 && (
          <div>
            <label>Learning Style</label>
            <select value={prefs.learningStyle} onChange={e => setPrefs(p => ({ ...p, learningStyle: e.target.value }))}>
              <option value="visual">Visual</option>
              <option value="auditory">Auditory</option>
              <option value="kinesthetic">Kinesthetic</option>
              <option value="reading">Reading/Writing</option>
            </select>
            <label>Difficulty Preference</label>
            <select value={prefs.difficultyPreference} onChange={e => setPrefs(p => ({ ...p, difficultyPreference: e.target.value }))}>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
            <label>Daily Goal (minutes)</label>
            <input type="number" value={prefs.dailyGoalMinutes} onChange={e => setPrefs(p => ({ ...p, dailyGoalMinutes: parseInt(e.target.value) || 30 }))} min={5} max={180} />
            <button onClick={submitStep7} disabled={loading} style={btnStyle}>{loading ? "Saving..." : "Next →"}</button>
          </div>
        )}

        {/* Step 8 */}
        {step === 8 && (
          <div>
            <h4 style={{ marginBottom: 12 }}>Confirm Registration</h4>
            <div style={{ fontSize: 13, marginBottom: 16, display: "flex", flexDirection: "column", gap: 4 }}>
              <p>✓ {personal.firstName} {personal.lastName}</p>
              <p>✓ Academic level configured</p>
              <p>✓ {selectedSubjects.length} subject{selectedSubjects.length !== 1 ? "s" : ""} enrolled</p>
              <p>✓ School info saved</p>
              <p>✓ Consent granted</p>
              <p>✓ Credentials created</p>
              <p>✓ Preferences saved</p>
            </div>
            <button onClick={submitStep8} disabled={loading} style={btnStyle}>
              {loading ? "Registering..." : "Confirm & Complete"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
