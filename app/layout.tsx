import type {Metadata} from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Escáner QR - Escanea en tiempo real',
  description: 'Escanea códigos QR en tiempo real con tu dispositivo móvil o de escritorio, gestiona tu historial de manera segura y accede a enlaces instantáneamente.',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="es" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body suppressHydrationWarning className="antialiased min-h-screen bg-app-bg text-text-main">
        {children}
      </body>
    </html>
  );
}

