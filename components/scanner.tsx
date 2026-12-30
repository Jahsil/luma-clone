"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Keyboard, LoaderCircle, RefreshCw } from "lucide-react";
import { BrowserMultiFormatReader } from "@zxing/browser";
import { NotFoundException } from "@zxing/library";
import { Attendee } from "@/lib/types";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010";

export function Scanner({ attendees, token, onScanned, onError }: { attendees: Attendee[]; token: string; onScanned: (attendee: Attendee) => void; onError: (message: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null); const controls = useRef<{ stop: () => void } | null>(null); const processing = useRef(false);
  const [manual, setManual] = useState(""); const [starting, setStarting] = useState(true); const [cameraError, setCameraError] = useState(""); const [cameraOn, setCameraOn] = useState(true);
  const find = async (rawCode: string) => { if (processing.current) return; const attendee = attendees.find((a) => a.code.toLowerCase() === rawCode.trim().toLowerCase()); if (!attendee) { onError("That pass was not found in this event"); return; } if (attendee.status === "checked-in") { onError(`${attendee.name} is already checked in`); return; } processing.current = true; try { const response = await fetch(`${API}/api/check-in/${encodeURIComponent(attendee.code)}`, { method: "POST", headers: { Authorization: `Bearer ${token}` } }); if (response.ok) { onScanned(await response.json()); return; } const error = await response.json().catch(() => null); onError(error?.detail || "This pass could not be checked in"); } catch { if (token === "demo-token") onScanned({ ...attendee, status: "checked-in", checked_in_at: "Just now" }); else onError("The check-in API is unavailable"); } finally { processing.current = false; } };
  useEffect(() => { if (!videoRef.current) return; const reader = new BrowserMultiFormatReader(); reader.decodeFromVideoDevice(undefined, videoRef.current, (result, error, ctrl) => { controls.current = ctrl; setStarting(false); if (result) find(result.getText()); if (error && !(error instanceof NotFoundException)) { setCameraError("Camera scan is unavailable. Use the code below instead."); setCameraOn(false); ctrl.stop(); } }); return () => controls.current?.stop(); }, []);
  return <div className="scanner"><div className={`camera-view ${!cameraOn ? "camera-off" : ""}`}>{cameraOn ? <video ref={videoRef} muted playsInline /> : <div className="camera-placeholder"><Camera size={26} /><span>Camera unavailable</span></div>}<div className="scan-frame"><i /><i /><i /><i /></div>{starting && <div className="camera-loading"><LoaderCircle className="spin" size={21} /> Starting camera…</div>}</div>{cameraError && <div className="camera-error"><RefreshCw size={16} /> {cameraError}</div>}<div className="manual-divider"><span>or enter pass code manually</span></div><div className="manual-input"><Keyboard size={18} /><input value={manual} onChange={(e) => setManual(e.target.value)} onKeyDown={(e) => e.key === "Enter" && find(manual)} placeholder="GW-OSPO-XXXXXX" /><button className="button dark" onClick={() => find(manual)}>Check in</button></div><p className="scanner-note">Camera access stays in your browser. No images are stored.</p></div>;
}
