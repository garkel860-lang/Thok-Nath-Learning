import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Learner Registration | Nuer Language Course',
  description: 'Register for the Nuer language learning course.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
