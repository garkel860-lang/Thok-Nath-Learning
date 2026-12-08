import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Learner Registration | Nuer Language Course',
  description: 'Register for the Nuer language learning course.',
  verification: {
    google: "8Xa_w3HwoDYV8m7aGye9cDHA7PuP-ojUqzRfWNnu1k4",
},

};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
