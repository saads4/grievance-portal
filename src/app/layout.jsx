import './globals.css';

export const metadata = {
  title: 'Admission Grievance Portal | Dwarkadas J. Sanghvi College of Engineering',
  description:
    'Official Admission Grievance Management Portal of Dwarkadas J. Sanghvi College of Engineering (DJSCE), Mumbai. Submit and track admission-related grievances and document verifications.',
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-[#F3F5F8] text-[#343A40]">
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[#DCE7F3] bg-white py-6 text-xs text-slate-500">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center space-x-3">
              <img
                src="/logo.jpeg"
                alt="Dwarkadas J. Sanghvi College of Engineering"
                className="w-8 h-8 rounded object-contain border border-[#DCE7F3]"
              />
              <div>
                <p className="font-semibold text-[#073B78]">
                  Dwarkadas J. Sanghvi College of Engineering
                </p>
                <p className="text-[11px] text-slate-400">
                  Autonomous College Affiliated to University of Mumbai &bull; Vile Parle (W), Mumbai
                </p>
              </div>
            </div>
            <div className="text-[11px] text-slate-400">
              Official Admission Grievance Redressal System &bull; All Rights Reserved
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
