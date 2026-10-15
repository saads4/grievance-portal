import React from 'react';
import Link from 'next/link';
import { Badge } from './badge';
import { Button } from './button';
import { LogOut } from 'lucide-react';

export function Navbar({ userProfile, onSignOut }) {
  return (
    <header className="bg-[#073B78] border-b border-[#063270] sticky top-0 z-40 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">

          {/* Institution Logo & Title */}
          <Link href="/" className="flex items-center space-x-3 group">
            <img
              src="/logo.jpeg"
              alt="Dwarkadas J. Sanghvi College of Engineering Logo"
              className="w-10 h-10 rounded object-contain border border-white/20 bg-white shadow-sm"
            />
            <div className="flex flex-col">
              <span className="text-sm font-bold text-white tracking-tight leading-tight group-hover:text-[#DCE7F3] transition-colors">
                Dwarkadas J. Sanghvi College of Engineering
              </span>
              <span className="text-[11px] text-[#DCE7F3]/80 font-medium">
                Admission Grievance Redressal Portal
              </span>
            </div>
          </Link>

          {/* User Nav */}
          {userProfile ? (
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex flex-col text-right">
                <div className="flex items-center justify-end space-x-1.5">
                  <span className="text-xs font-semibold text-white">
                    {userProfile.name || userProfile.email}
                  </span>
                  {userProfile.isStaff ? (
                    <Badge variant="default" className="text-[10px] uppercase font-semibold">
                      {userProfile.role}
                    </Badge>
                  ) : (
                    <Badge variant="default" className="text-[10px] uppercase">
                      Applicant
                    </Badge>
                  )}
                </div>
                {userProfile.department && (
                  <span className="text-[11px] text-[#DCE7F3]/70">
                    {userProfile.department}
                  </span>
                )}
              </div>

              <div className="flex items-center space-x-2 border-l border-white/20 pl-4">
                <Button
                  variant="outline-light"
                  size="sm"
                  onClick={onSignOut}
                  title="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5 mr-1" />
                  <span className="hidden sm:inline">Sign Out</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link href="/login">
                <Button variant="outline-light" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/register">
                <Button variant="white" size="sm">
                  Register
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
