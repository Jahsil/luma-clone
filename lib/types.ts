export type Attendee = { id: string | number; name: string; email: string; organization: string; event: string; code: string; status: "registered" | "checked-in"; registered_at: string; checked_in_at?: string };
export type EventItem = { id: string; name: string; date: string; time: string; location: string; attendees: number; capacity: number; color: string };
