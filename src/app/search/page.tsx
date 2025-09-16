'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Search as SearchIcon, MapPin, Building, Users, UserPlus, MessageCircle, Filter } from 'lucide-react'
import { formatTimeAgo } from '@/lib/utils'

interface SearchUser {
  id: string
  name: string
  profession: string
  institution?: string
  location?: string
  bio?: string
  image?: string
  specialties: string[]
  connectionStatus: 'PENDING' | 'ACCEPTED' | null
  isConnectionRequester: boolean
  connectionsCount: number
}

interface SearchFilters {
  profession: string
  specialty: string
  location: string
  institution: string
}

export default function Search() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [users, setUsers] = useState<SearchUser[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<SearchFilters>({
    profession: '',
    specialty: '',
    location: '',
    institution: ''
  })
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0
  })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      handleSearch()
    }
  }, [session, filters])

  const handleSearch = async (page = 1) => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        q: searchQuery,
        page: page.toString(),
        limit: pagination.limit.toString(),
        ...Object.fromEntries(
          Object.entries(filters).filter(([_, value]) => value.trim() !== '')
        )
      })

      const response = await fetch(`/api/search?${params}`)
      if (response.ok) {
        const data = await response.json()
        setUsers(data.users)
        setPagination(data.pagination)
      } else {
        console.error('Failed to search users')
        setUsers([])
      }
    } catch (error) {
      console.error('Error searching users:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleConnect = async (userId: string) => {
    try {
      const response = await fetch('/api/connections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ receiverId: userId })
      })
      
      if (response.ok) {
        // Update user's connection status
        setUsers(users.map(user => 
          user.id === userId 
            ? { ...user, connectionStatus: 'PENDING', isConnectionRequester: true }
            : user
        ))
      } else {
        console.error('Failed to send connection request')
      }
    } catch (error) {
      console.error('Error sending connection request:', error)
    }
  }

  const handleMessage = (userId: string) => {
    router.push(`/messages?user=${userId}`)
  }

  const getProfessionDisplay = (profession: string) => {
    const professionMap: { [key: string]: string } = {
      'DOCTOR': 'Doctor',
      'NURSE': 'Nurse',
      'PHARMACIST': 'Pharmacist',
      'MEDICAL_STUDENT': 'Medical Student',
      'NURSING_STUDENT': 'Nursing Student',
      'PHARMACY_STUDENT': 'Pharmacy Student',
      'RESEARCHER': 'Medical Researcher',
      'TECHNICIAN': 'Medical Technician',
      'THERAPIST': 'Therapist',
      'OTHER': 'Healthcare Professional'
    }
    return professionMap[profession] || profession
  }

  const getConnectionButtonText = (user: SearchUser) => {
    if (user.connectionStatus === 'ACCEPTED') {
      return 'Connected'
    } else if (user.connectionStatus === 'PENDING') {
      return user.isConnectionRequester ? 'Request Sent' : 'Accept Request'
    }
    return 'Connect'
  }

  const getConnectionButtonStyle = (user: SearchUser) => {
    if (user.connectionStatus === 'ACCEPTED') {
      return 'bg-green-100 text-green-700 cursor-default'
    } else if (user.connectionStatus === 'PENDING') {
      return user.isConnectionRequester 
        ? 'bg-yellow-100 text-yellow-700 cursor-default'
        : 'bg-blue-600 text-white hover:bg-blue-700'
    }
    return 'bg-blue-600 text-white hover:bg-blue-700'
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="max-w-6xl mx-auto py-4 md:py-8 px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-4 md:mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">Search Medical Professionals</h1>
        <p className="text-gray-600">Find and connect with healthcare professionals in your network</p>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-lg shadow-md p-4 md:p-6 mb-4 md:mb-6">
        <div className="flex flex-col gap-3 md:gap-4">
          <div className="flex-1 relative">
            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, institution, location, or bio..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-2 md:py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black text-sm md:text-base"
            />
          </div>
          <button
            onClick={() => handleSearch()}
            disabled={isLoading}
            className="w-full md:w-auto px-4 md:px-6 py-2 md:py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 text-sm md:text-base"
          >
            <SearchIcon className="h-5 w-5" />
            <span>Search</span>
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center space-x-2"
          >
            <Filter className="h-5 w-5" />
            <span>Filters</span>
          </button>
        </div>

        {/* Filters */}
        {showFilters && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Profession</label>
                <select
                  value={filters.profession}
                  onChange={(e) => setFilters({ ...filters, profession: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                >
                  <option value="">All Professions</option>
                  <option value="DOCTOR">Doctor</option>
                  <option value="NURSE">Nurse</option>
                  <option value="PHARMACIST">Pharmacist</option>
                  <option value="MEDICAL_STUDENT">Medical Student</option>
                  <option value="NURSING_STUDENT">Nursing Student</option>
                  <option value="PHARMACY_STUDENT">Pharmacy Student</option>
                  <option value="RESEARCHER">Medical Researcher</option>
                  <option value="TECHNICIAN">Medical Technician</option>
                  <option value="THERAPIST">Therapist</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Specialty</label>
                <input
                  type="text"
                  placeholder="e.g. Cardiology, ICU"
                  value={filters.specialty}
                  onChange={(e) => setFilters({ ...filters, specialty: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Location</label>
                <input
                  type="text"
                  placeholder="e.g. New York, CA"
                  value={filters.location}
                  onChange={(e) => setFilters({ ...filters, location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Institution</label>
                <input
                  type="text"
                  placeholder="e.g. General Hospital"
                  value={filters.institution}
                  onChange={(e) => setFilters({ ...filters, institution: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Results */}
      {isLoading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <>
          {users.length > 0 ? (
            <>
              <div className="mb-4 text-gray-600">
                Found {pagination.total} professionals
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                {users.map((user) => (
                  <div key={user.id} className="bg-white rounded-lg shadow-md p-4 md:p-6 hover:shadow-lg transition-shadow">
                    <div className="flex items-start space-x-3 md:space-x-4">
                      <div className="flex-shrink-0">
                        {user.image ? (
                          <img
                            src={user.image}
                            alt={user.name}
                            className="w-12 h-12 md:w-16 md:h-16 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-12 h-12 md:w-16 md:h-16 bg-gray-300 rounded-full flex items-center justify-center">
                            <span className="text-gray-600 font-medium text-sm md:text-lg">
                              {user.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base md:text-lg font-semibold text-gray-900 truncate">{user.name}</h3>
                        <p className="text-xs md:text-sm text-blue-600 font-medium">{getProfessionDisplay(user.profession)}</p>
                        
                        {user.specialties.length > 0 && (
                          <div className="mt-2">
                            <div className="flex flex-wrap gap-1 md:gap-2">
                              {user.specialties.slice(0, 2).map((specialty, index) => (
                                <span key={index} className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                                  {specialty}
                                </span>
                              ))}
                              {user.specialties.length > 2 && (
                                <span className="inline-block bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full">
                                  +{user.specialties.length - 2} more
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                        
                        {user.institution && (
                          <div className="mt-2 flex items-center text-gray-600 text-sm">
                            <Building className="h-4 w-4 mr-1" />
                            <span className="truncate">{user.institution}</span>
                          </div>
                        )}
                        
                        {user.location && (
                          <div className="mt-1 flex items-center text-gray-600 text-sm">
                            <MapPin className="h-4 w-4 mr-1" />
                            <span className="truncate">{user.location}</span>
                          </div>
                        )}
                        
                        <div className="mt-1 flex items-center text-gray-600 text-sm">
                          <Users className="h-4 w-4 mr-1" />
                          <span>{user.connectionsCount} connections</span>
                        </div>
                        
                        {user.bio && (
                          <p className="mt-2 text-gray-600 text-sm line-clamp-2">{user.bio}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="mt-4 flex flex-col sm:flex-row gap-2">
                      {user.connectionStatus === 'ACCEPTED' ? (
                        <button
                          onClick={() => handleMessage(user.id)}
                          className="w-full sm:flex-1 px-3 md:px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2 text-xs md:text-sm"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Message</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => user.connectionStatus !== 'PENDING' && handleConnect(user.id)}
                          disabled={user.connectionStatus === 'PENDING' && user.isConnectionRequester}
                          className={`w-full sm:flex-1 px-3 md:px-4 py-2 rounded-lg flex items-center justify-center space-x-2 text-xs md:text-sm ${getConnectionButtonStyle(user)}`}
                        >
                          <UserPlus className="h-4 w-4" />
                          <span>{getConnectionButtonText(user)}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              
              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="mt-8 flex justify-center space-x-2">
                  <button
                    onClick={() => handleSearch(pagination.page - 1)}
                    disabled={pagination.page === 1 || isLoading}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  <span className="px-4 py-2 text-gray-600">
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <button
                    onClick={() => handleSearch(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages || isLoading}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-12">
              <SearchIcon className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No professionals found</h3>
              <p className="text-gray-600">Try adjusting your search criteria or filters</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}