import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import { Workspace } from "@/modules/workspace/ui";
import { Providers } from "@/shared/ui/providers";
import "./app.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  axes: ["opsz"],
});

export const metadata: Metadata = {
  title: "Moku",
  description: "You sleep. Moku fixes.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} h-full antialiased`}
      // next-themes sets the theme class before React hydrates.
      suppressHydrationWarning
    >
      <body className="h-full bg-background font-sans text-foreground">
        <Providers>
          <Suspense>
            <Workspace>{children}</Workspace>
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
