import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "清净心 - 正念与冥想修习",
  description: "以戒为师，修不净观，持正念冥想。一个专注斩断执念的数字道场。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh" suppressHydrationWarning>
      <body className="font-serif antialiased">
        {children}
      </body>
    </html>
  );
}
