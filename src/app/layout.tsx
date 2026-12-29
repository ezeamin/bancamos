import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

export const metadata: Metadata = {
  title: { default: "¿Bancás o no bancás?", template: "%s | Bancamos" },
  description: "Sale una frase, todos votan desde su celular y se revela quién banca y quién no.",
  applicationName: "Bancamos",
  appleWebApp: { capable: true, title: "Bancamos", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#0C4636",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR" className={archivo.variable}>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
