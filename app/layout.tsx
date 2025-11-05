export const metadata = {
  title: "Minecraft 3D",
  description: "A simple voxel sandbox in the browser",
};

import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
