import type { Metadata } from 'next';
import FrontendThemeShell from '../frontend-theme';
import '../globals.css';

export const metadata: Metadata = {
  title: 'Mode Driver LINUSKU',
  description: 'Siarkan posisi GPS bus LINUSKU secara real-time.',
};

export default function DriverLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <FrontendThemeShell>{children}</FrontendThemeShell>;
}
