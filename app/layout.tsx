import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Luma — GW OSPO",
  description: "Event registration and check-in for George Washington University's Open Source Program Office.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
