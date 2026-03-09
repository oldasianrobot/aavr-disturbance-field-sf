import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FIELD_OF_DISTURBANCE // SF 2019–2022',
  description: 'Anti-Asian violence in San Francisco visualized as a fluid disturbance field. Each incident sends shockwaves through the social fabric. Overlapping shockwaves create compounding, systemic stress.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
