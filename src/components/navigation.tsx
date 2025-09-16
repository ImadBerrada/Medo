'use client'

import { useSession, signOut } from 'next-auth/react'
import Link from 'next/link'
import { useState } from 'react'
import { Menu, X, Stethoscope, Home, Users, MessageCircle, User, LogOut, Search, Bell } from 'lucide-react'

export function Navigation() {
  const { data: session, status } = useSession()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  return (
    <nav className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50 backdrop-blur-sm bg-white/95">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2 group">
              <div className="p-2 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                <Stethoscope className="h-6 w-6 text-blue-600" />
              </div>
              <span className="text-xl font-bold text-gray-900 hidden sm:block">MedOrb</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {session ? (
              <>
                <Link href="/feed" className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 group">
                  <Home className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Home</span>
                </Link>
                <Link href="/network" className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 group">
                  <Users className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Network</span>
                </Link>
                <Link href="/messages" className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 group">
                  <MessageCircle className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Messages</span>
                </Link>
                <Link href="/notifications" className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 group relative">
                  <Bell className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Notifications</span>
                  <div className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></div>
                </Link>
                
                {/* Profile Dropdown */}
                <div className="ml-4 flex items-center space-x-3">
                  <Link href="/profile" className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200 group">
                    {session.user?.image ? (
                      <img 
                        src={session.user.image} 
                        alt="Profile" 
                        className="w-8 h-8 rounded-full border-2 border-gray-200 group-hover:border-blue-300 transition-colors"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center border-2 border-gray-200 group-hover:border-blue-300 transition-colors">
                        <span className="text-blue-600 font-semibold text-sm">
                          {session.user?.name?.charAt(0) || 'U'}
                        </span>
                      </div>
                    )}
                    <span className="font-medium hidden lg:block">Me</span>
                  </Link>
                  
                  <button
                    onClick={() => signOut()}
                    className="flex items-center space-x-2 px-3 py-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200 group"
                  >
                    <LogOut className="h-4 w-4 group-hover:scale-110 transition-transform" />
                    <span className="font-medium hidden lg:block">Sign Out</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center space-x-3">
                <Link href="/auth/signin" className="px-4 py-2 text-gray-600 hover:text-blue-600 font-medium transition-colors">
                  Sign In
                </Link>
                <Link href="/auth/signup" className="px-6 py-2 bg-blue-600 text-white font-medium rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-sm hover:shadow-md">
                  Join MedOrb
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-gray-100 shadow-lg">
          <div className="px-4 py-4 space-y-1">
            {session ? (
              <>
                <Link href="/feed" className="flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-colors group">
                  <Home className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Home</span>
                </Link>
                <Link href="/network" className="flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-colors group">
                  <Users className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Network</span>
                </Link>
                <Link href="/messages" className="flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-colors group">
                  <MessageCircle className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Messages</span>
                </Link>
                <Link href="/notifications" className="flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-colors group">
                  <Bell className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Notifications</span>
                </Link>
                <Link href="/profile" className="flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-colors group">
                  <User className="h-5 w-5 group-hover:scale-110 transition-transform" />
                  <span className="font-medium">Profile</span>
                </Link>
                <div className="border-t border-gray-100 pt-3 mt-3">
                  <button
                    onClick={() => signOut()}
                    className="flex items-center space-x-3 px-4 py-3 text-gray-700 hover:bg-red-50 hover:text-red-600 w-full text-left rounded-xl transition-colors group"
                  >
                    <LogOut className="h-5 w-5 group-hover:scale-110 transition-transform" />
                    <span className="font-medium">Sign Out</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2">
                <Link href="/auth/signin" className="block px-4 py-3 text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-xl transition-colors font-medium text-center">
                  Sign In
                </Link>
                <Link href="/auth/signup" className="block px-4 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-colors font-medium text-center">
                  Join MedOrb
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  )
}