import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Response Build - Google Form Submitter",
  description: "Quickly generate large-scale responses to Google Forms for testing purposes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
