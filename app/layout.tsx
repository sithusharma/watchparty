import type { Metadata } from "next";
import "@livekit/components-styles";
import "./globals.css";

export const metadata: Metadata = {
  title: "Watch Party",
  description: "Video chat and screen sharing with a party code.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-lk-theme="default">
      <body>{children}</body>
    </html>
  );
}
