import "./globals.css";

export const metadata = {
  title: "ScopeDraft",
  description: "Turn rough call notes into a client proposal.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
