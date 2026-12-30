"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, Keyboard } from "lucide-react";
import { Attendee } from "@/lib/types";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

export function ManualCheckIn({ attendees, token, onScanned, onError }: { attendees: Attendee[]; token: string; onScanned: (attendee: Attendee) => void; onError: (message: string) => void }) {
  const [code, setCode] = useState(""); const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) { event.preventDefault(); const attendee = attendees.find((person) => person.code.toLowerCase() === code.trim().toLowerCase()); if (!attendee) { onError("That pass was not found in this event"); return; } if (attendee.status === "checked-in") { onError(`${attendee.name} is already checked in`); return; } setLoading(true); try { const response = await fetch(`${API}/api/check-in/${encodeURIComponent(attendee.code)}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }); if (response.ok) { setCode(""); onScanned(await response.json()); return; } const error = await response.json().catch(() => null); onError(error?.detail || "This pass could not be checked in"); } catch { if (token === "demo-token") { setCode(""); onScanned({ ...attendee, status: "checked-in", checked_in_at: "Just now" }); } else onError("The check-in API is unavailable"); } finally { setLoading(false); } }
  return <form className="manual-desk-form" onSubmit={submit}><div className="manual-desk-heading"><Keyboard size={18} /><div><strong>Camera not working?</strong><small>Enter the attendee&apos;s pass code instead.</small></div></div><div className="manual-desk-input"><input aria-label="Manual pass code" value={code} onChange={(event) => setCode(event.target.value)} placeholder="GW-OSPO-XXXXXX" /><button className="button dark" disabled={loading}>{loading ? "Checking…" : "Check in"}<ArrowRight size={14} /></button></div></form>;
}
