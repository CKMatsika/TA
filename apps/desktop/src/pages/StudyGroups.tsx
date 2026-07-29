import { useState, useEffect } from "react";

const API = "http://localhost:4000/api/v1/adaptive-learning";
const token = () => localStorage.getItem("token") ?? "";

function headers() { return { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }; }

export default function StudyGroups() {
  const [groups, setGroups] = useState<any[]>([]);
  const [tab, setTab] = useState("list");
  const [selectedGroup, setSelectedGroup] = useState<any>(null);
  const [discussions, setDiscussions] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newGroup, setNewGroup] = useState({ name: "", description: "", maxMembers: 6 });
  const [newMessage, setNewMessage] = useState("");
  const [joinCode, setJoinCode] = useState("");

  useEffect(() => {
    if (tab === "list") fetchGroups();
  }, [tab]);

  async function fetchGroups() {
    const r = await fetch(`${API}/study-groups`, { headers: headers() });
    if (r.ok) { const d = await r.json(); setGroups(d.items ?? []); }
  }

  async function selectGroup(g: any) {
    setSelectedGroup(g);
    setTab("detail");
    const [discR, msgR] = await Promise.all([
      fetch(`${API}/study-groups/${g.id}/discussions`, { headers: headers() }),
      fetch(`${API}/study-groups/${g.id}/messages`, { headers: headers() }),
    ]);
    if (discR.ok) setDiscussions((await discR.json()).items ?? []);
    if (msgR.ok) setMessages((await msgR.json()).items ?? []);
  }

  async function createGroup() {
    const r = await fetch(`${API}/study-groups`, { method: "POST", headers: headers(), body: JSON.stringify(newGroup) });
    if (r.ok) { setNewGroup({ name: "", description: "", maxMembers: 6 }); fetchGroups(); }
  }

  async function joinGroup() {
    if (!joinCode) return;
    const r = await fetch(`${API}/study-groups/join`, { method: "POST", headers: headers(), body: JSON.stringify({ inviteCode: joinCode }) });
    if (r.ok) { setJoinCode(""); fetchGroups(); }
  }

  async function joinDirect(groupId: string) {
    await fetch(`${API}/study-groups/${groupId}/join`, { method: "POST", headers: headers() });
    selectGroup(groups.find((g) => g.id === groupId));
  }

  async function sendMessage() {
    if (!newMessage.trim() || !selectedGroup) return;
    const r = await fetch(`${API}/study-groups/${selectedGroup.id}/messages`, { method: "POST", headers: headers(), body: JSON.stringify({ content: newMessage, messageType: "text" }) });
    if (r.ok) { setNewMessage(""); setMessages([...(await r.json()) instanceof Array ? await r.json() : [await r.json()], ...messages]); }
    const msgR = await fetch(`${API}/study-groups/${selectedGroup.id}/messages`, { headers: headers() });
    if (msgR.ok) setMessages((await msgR.json()).items ?? []);
  }

  if (tab === "detail" && selectedGroup) {
    return (
      <div>
        <div className="page-header">
          <h1>{selectedGroup.name}</h1>
          <button onClick={() => { setTab("list"); setSelectedGroup(null); }} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", cursor: "pointer", fontSize: 12 }}>Back</button>
        </div>
        <p style={{ fontSize: 13, color: "#5b6b64", marginBottom: 16 }}>{selectedGroup.description} — Code: <strong>{selectedGroup.inviteCode}</strong></p>
        <div className="panel" style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, marginBottom: 8 }}>Members ({selectedGroup._count?.members ?? 0}/{selectedGroup.maxMembers})</h3>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(selectedGroup.members ?? []).map((m: any) => (
              <span key={m.id} style={{ padding: "3px 10px", borderRadius: 12, background: "var(--chalk-200)", fontSize: 12 }}>{m.name ?? m.userId}</span>
            ))}
          </div>
        </div>
        <div className="panel" style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, marginBottom: 8 }}>Discussions</h3>
          {discussions.map((d) => (
            <div key={d.id} style={{ padding: "8px 0", borderBottom: "1px solid var(--chalk-200)", fontSize: 13 }}>
              <strong>{d.title}</strong> <span style={{ color: "#5b6b64", fontSize: 12 }}>— {d.status}</span>
            </div>
          ))}
        </div>
        <div className="panel">
          <h3 style={{ fontSize: 14, marginBottom: 8 }}>Messages</h3>
          <div style={{ maxHeight: 300, overflowY: "auto", marginBottom: 12 }}>
            {messages.map((m) => (
              <div key={m.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--chalk-100)", fontSize: 13 }}>
                <strong style={{ fontSize: 12 }}>{m.senderId.substring(0, 8)}</strong>: {m.content}
                <span style={{ fontSize: 11, color: "#5b6b64", marginLeft: 8 }}>{new Date(m.createdAt).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={newMessage} onChange={(e) => setNewMessage(e.target.value)} placeholder="Type a message..." style={{ flex: 1, padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
            <button onClick={sendMessage} style={{ padding: "8px 20px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Send</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1>Study Groups</h1>
        <p className="page-subtitle">Collaborative learning communities</p>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, marginBottom: 12 }}>Create a Group</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input value={newGroup.name} onChange={(e) => setNewGroup({ ...newGroup, name: e.target.value })} placeholder="Group name" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13 }} />
          <input value={newGroup.description} onChange={(e) => setNewGroup({ ...newGroup, description: e.target.value })} placeholder="Description" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, flex: 1 }} />
          <input type="number" value={newGroup.maxMembers} onChange={(e) => setNewGroup({ ...newGroup, maxMembers: Number(e.target.value) })} style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 60 }} />
          <button onClick={createGroup} style={{ padding: "6px 16px", borderRadius: 6, border: "none", background: "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 12, cursor: "pointer" }}>Create</button>
        </div>
      </div>

      <div className="panel" style={{ marginBottom: 16 }}>
        <h3 style={{ fontSize: 14, marginBottom: 12 }}>Join with Code</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="Enter invite code" style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid var(--chalk-300)", fontSize: 13, width: 200 }} />
          <button onClick={joinGroup} style={{ padding: "6px 16px", borderRadius: 6, border: "1px solid var(--chalk-300)", background: "transparent", cursor: "pointer", fontSize: 12 }}>Join</button>
        </div>
      </div>

      <div style={{ display: "grid", gap: 12 }}>
        {groups.map((g) => (
          <div key={g.id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }} onClick={() => selectGroup(g)}>
            <div>
              <span style={{ fontWeight: 600, fontSize: 14 }}>{g.name}</span>
              <p style={{ fontSize: 12, color: "#5b6b64", marginTop: 2 }}>{g.description}</p>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <span style={{ fontSize: 12, color: "#5b6b64" }}>{g._count?.members ?? 0}/{g.maxMembers} members</span>
              <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "var(--chalk-100)", color: "#5b6b64" }}>{g.inviteCode}</span>
              {!g.isMember && <button onClick={(e) => { e.stopPropagation(); joinDirect(g.id); }} style={{ padding: "4px 12px", borderRadius: 4, border: "1px solid var(--chalk-300)", background: "transparent", fontSize: 11, cursor: "pointer" }}>Join</button>}
            </div>
          </div>
        ))}
        {groups.length === 0 && <p style={{ color: "#5b6b64", textAlign: "center", padding: 20 }}>No study groups available</p>}
      </div>
    </div>
  );
}
