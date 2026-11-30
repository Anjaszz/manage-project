import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FE Track — Frontend Developer Work Progress Tracker",
  description:
    "Catat progres kerja frontend developer dari Figma, slicing, menunggu API BE, integrasi, deploy sandbox, hingga PR merge ke main.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="dark"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <body
        className="min-h-full font-sans selection:bg-sky-400/30 selection:text-sky-100"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
