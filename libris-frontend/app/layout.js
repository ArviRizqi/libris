import "./globals.css";
import Library from "@/components/Library";

export const metadata = { title: "Libris", description: "Ruang baca bebas · Baca karya klasik tanpa akun" };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,800;1,9..144,500&family=Instrument+Sans:wght@400;500;700&display=swap" />
      </head>
      <body>
        <Library>{children}</Library>
      </body>
    </html>
  );
}
