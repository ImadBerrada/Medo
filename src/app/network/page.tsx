'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { UserPlus, MessageCircle, Users, Search, Filter, MapPin, Building } from 'lucide-react'
import { formatTimeAgo } from '@/lib/utils'

interface Connection {
  id: string
  name: string
  profession: string
  specialty?: string
  institution?: string
  location?: string
  image?: string
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED'
  mutualConnections: number
  connectedAt?: string
}

interface ConnectionRequest {
  id: string
  from: {
    id: string
    name: string
    profession: string
    specialty?: string
    institution?: string
    image?: string
  }
  createdAt: string
}

export default function Network() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<'connections' | 'suggestions' | 'requests'>('connections')
  const [connections, setConnections] = useState<Connection[]>([])
  const [suggestions, setSuggestions] = useState<Connection[]>([])
  const [requests, setRequests] = useState<ConnectionRequest[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterProfession, setFilterProfession] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchNetworkData()
    }
  }, [session])

  const fetchNetworkData = async () => {
    try {
      // Fetch connections
      const connectionsResponse = await fetch('/api/connections?type=connections')
      const connectionsData = await connectionsResponse.json()
      
      // Fetch suggestions
      const suggestionsResponse = await fetch('/api/connections?type=suggestions')
      const suggestionsData = await suggestionsResponse.json()
      
      // Fetch requests
      const requestsResponse = await fetch('/api/connections?type=requests')
      const requestsData = await requestsResponse.json()
      
      setConnections(connectionsData || [])
      setSuggestions(suggestionsData || [])
      setRequests(requestsData || [])

    } catch (error) {
      console.error('Error fetching network data:', error)
      // Set empty arrays on error
      setConnections([])
      setSuggestions([])
      setRequests([])
    } finally {
      setIsLoading(false)
    }
  }

  const handleConnect = async (userId: string) => {
    try {
      const response = await fetch('/api/connections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ receiverId: userId })
      })
      
      if (response.ok) {
        setSuggestions(suggestions.filter(s => s.id !== userId))
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to send connection request')
      }
    } catch (error) {
      console.error('Error sending connection request:', error)
      alert('Failed to send connection request')
    }
  }

  const handleAcceptRequest = async (requestId: string) => {
    try {
      const response = await fetch('/api/connections', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ connectionId: requestId, action: 'accept' })
      })
      
      if (response.ok) {
        const request = requests.find(r => r.id === requestId)
        if (request) {
          const newConnection: Connection = {
            id: request.from.id,
            name: request.from.name,
            profession: request.from.profession,
            specialty: request.from.specialty,
            institution: request.from.institution,
            status: 'ACCEPTED',
            mutualConnections: 0,
            connectedAt: new Date().toISOString()
          }
          setConnections([newConnection, ...connections])
          setRequests(requests.filter(r => r.id !== requestId))
        }
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to accept request')
      }
    } catch (error) {
      console.error('Error accepting request:', error)
      alert('Failed to accept request')
    }
  }

  const handleDeclineRequest = async (requestId: string) => {
    try {
      const response = await fetch('/api/connections', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ connectionId: requestId, action: 'decline' })
      })
      
      if (response.ok) {
        setRequests(requests.filter(r => r.id !== requestId))
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to decline request')
      }
    } catch (error) {
      console.error('Error declining request:', error)
      alert('Failed to decline request')
    }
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

  const filteredConnections = connections.filter(connection => {
    const matchesSearch = connection.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         connection.specialty?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         connection.institution?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesProfession = !filterProfession || connection.profession === filterProfession
    return matchesSearch && matchesProfession
  })

  const filteredSuggestions = suggestions.filter(suggestion => {
    const matchesSearch = suggestion.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         suggestion.specialty?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         suggestion.institution?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesProfession = !filterProfession || suggestion.profession === filterProfession
    return matchesSearch && matchesProfession
  })

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-300 mx-auto mb-3"></div>
          <p className="text-gray-500 text-sm">Loading...</p>
        </div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 md:py-12">
        {/* Header */}
        <div className="mb-6 md:mb-12 text-center">
          <h1 className="text-2xl md:text-3xl font-light text-gray-900 mb-3">Network</h1>
          <p className="text-gray-500 text-base max-w-md mx-auto">Connect with healthcare professionals</p>
        </div>

        {/* Tabs */}
        <div className="mb-6 md:mb-10">
          <div className="flex justify-center">
            <div className="inline-flex bg-white rounded-lg p-1 shadow-sm border overflow-x-auto">
              <button
                onClick={() => setActiveTab('connections')}
                className={`px-3 md:px-6 py-2 rounded-md text-xs md:text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  activeTab === 'connections'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Connections
                {connections.length > 0 && (
                  <span className="ml-2 text-xs opacity-60">
                    {connections.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('suggestions')}
                className={`px-3 md:px-6 py-2 rounded-md text-xs md:text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  activeTab === 'suggestions'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Suggestions
                {suggestions.length > 0 && (
                  <span className="ml-2 text-xs opacity-60">
                    {suggestions.length}
                  </span>
                )}
              </button>
              <button
                onClick={() => setActiveTab('requests')}
                className={`px-3 md:px-6 py-2 rounded-md text-xs md:text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                  activeTab === 'requests'
                    ? 'bg-gray-900 text-white'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Requests
                {requests.length > 0 && (
                  <span className="ml-2 text-xs opacity-60">
                    {requests.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        {(activeTab === 'connections' || activeTab === 'suggestions') && (
          <div className="bg-white rounded-lg p-6 shadow-sm border mb-8">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  type="text"
                  placeholder="Search professionals..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300 focus:border-gray-300 text-sm"
                />
              </div>
              <div className="relative">
                <select
                  value={filterProfession}
                  onChange={(e) => setFilterProfession(e.target.value)}
                  className="pl-3 pr-8 py-2.5 border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-gray-300 focus:border-gray-300 appearance-none cursor-pointer text-sm min-w-[140px]"
                >
                  <option value="">All Professions</option>
                  <option value="DOCTOR">Doctor</option>
                  <option value="NURSE">Nurse</option>
                  <option value="PHARMACIST">Pharmacist</option>
                  <option value="MEDICAL_STUDENT">Medical Student</option>
                  <option value="NURSING_STUDENT">Nursing Student</option>
                  <option value="RESEARCHER">Researcher</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
          {/* Loading Skeletons */}
          {isLoading && (
              <>
                {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="bg-white rounded-lg p-4 md:p-6 shadow-sm border animate-pulse">
                <div className="flex items-center space-x-3 md:space-x-4 mb-3 md:mb-4">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-200 rounded-full"></div>
                  <div className="flex-1">
                    <div className="h-3 md:h-4 bg-gray-200 rounded mb-2"></div>
                    <div className="h-2 md:h-3 bg-gray-100 rounded w-2/3"></div>
                  </div>
                </div>
                <div className="space-y-1 md:space-y-2">
                  <div className="h-2 md:h-3 bg-gray-100 rounded"></div>
                  <div className="h-2 md:h-3 bg-gray-100 rounded w-3/4"></div>
                </div>
              </div>
                 ))}
               </>
            )}
          
          {/* Connections Tab */}
          {!isLoading && activeTab === 'connections' && (
            filteredConnections.length > 0 ? (
              filteredConnections.map((connection) => (
                <div key={connection.id} className="bg-white rounded-lg p-4 md:p-6 shadow-sm border hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-center justify-between mb-3 md:mb-4">
                    <div className="flex items-center space-x-3 md:space-x-4">
                      <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-medium text-sm md:text-base">
                        {connection.image ? (
                          <img
                            src={connection.image}
                            alt={connection.name}
                            className="w-full h-full rounded-full object-cover"
                          />
                        ) : (
                          connection.name.charAt(0)
                        )}
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900 text-sm md:text-base">{connection.name}</h3>
                        <p className="text-gray-500 text-xs md:text-sm">{getProfessionDisplay(connection.profession)}</p>
                      </div>
                    </div>
                    <MessageCircle className="h-5 w-5 text-gray-400 cursor-pointer hover:text-gray-600 transition-colors" />
                  </div>
                  <div className="space-y-1 text-xs md:text-sm text-gray-600">
                    {connection.specialty && (
                      <p>{connection.specialty}</p>
                    )}
                    {connection.institution && (
                      <p className="text-gray-500">{connection.institution}</p>
                    )}
                    {connection.location && (
                      <p className="text-gray-400">{connection.location}</p>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-16">
                <div className="bg-white rounded-lg p-8 max-w-md mx-auto">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Users className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No connections yet</h3>
                  <p className="text-gray-500">Start building your professional network by connecting with colleagues</p>
                </div>
              </div>
            )
          )}

          {/* Suggestions Tab */}
          {!isLoading && activeTab === 'suggestions' && (
            filteredSuggestions.length > 0 ? (
              filteredSuggestions.map((suggestion) => (
                <div key={suggestion.id} className="bg-white rounded-lg p-4 md:p-6 shadow-sm border hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-center space-x-3 md:space-x-4 mb-3 md:mb-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-medium text-sm md:text-base">
                      {suggestion.image ? (
                        <img
                          src={suggestion.image}
                          alt={suggestion.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        suggestion.name.charAt(0)
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 text-sm md:text-base">{suggestion.name}</h3>
                      <p className="text-gray-500 text-xs md:text-sm">
                        {getProfessionDisplay(suggestion.profession)}
                        {suggestion.specialty && ` - ${suggestion.specialty}`}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-xs md:text-sm text-gray-600 mb-3 md:mb-4">
                    {suggestion.institution && (
                      <p className="text-gray-500">{suggestion.institution}</p>
                    )}
                    {suggestion.location && (
                      <p className="text-gray-400">{suggestion.location}</p>
                    )}
                  </div>
                  
                  <button
                    onClick={() => handleConnect(suggestion.id)}
                    className="w-full px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors duration-200 text-xs md:text-sm font-medium"
                  >
                    Connect
                  </button>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-16">
                <div className="bg-white rounded-lg p-8 max-w-md mx-auto">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <UserPlus className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No suggestions available</h3>
                  <p className="text-gray-500">We'll suggest new connections based on your profile and interests</p>
                </div>
              </div>
            )
          )}

          {/* Requests Tab */}
          {!isLoading && activeTab === 'requests' && (
            requests.length > 0 ? (
              requests.map((request) => (
                <div key={request.id} className="bg-white rounded-lg p-4 md:p-6 shadow-sm border hover:shadow-md transition-shadow duration-200">
                  <div className="flex items-center space-x-3 md:space-x-4 mb-3 md:mb-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-600 font-medium text-sm md:text-base">
                      {request.from.image ? (
                        <img
                          src={request.from.image}
                          alt={request.from.name}
                          className="w-full h-full rounded-full object-cover"
                        />
                      ) : (
                        request.from.name.charAt(0)
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900 text-sm md:text-base">{request.from.name}</h3>
                      <p className="text-gray-500 text-xs md:text-sm">
                        {getProfessionDisplay(request.from.profession)}
                        {request.from.specialty && ` - ${request.from.specialty}`}
                      </p>
                    </div>
                  </div>
                  
                  <div className="space-y-1 text-xs md:text-sm text-gray-600 mb-3 md:mb-4">
                    {request.from.institution && (
                      <p className="text-gray-500">{request.from.institution}</p>
                    )}
                    <p className="text-gray-400">Sent {formatTimeAgo(request.createdAt)}</p>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleAcceptRequest(request.id)}
                      className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-md hover:bg-gray-800 transition-colors duration-200 text-xs md:text-sm font-medium"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleDeclineRequest(request.id)}
                      className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors duration-200 text-xs md:text-sm font-medium"
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-16">
                <div className="bg-white rounded-lg p-8 max-w-md mx-auto">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No pending requests</h3>
                  <p className="text-gray-500">Connection requests will appear here when you receive them</p>
                </div>
              </div>
            )
          )}</div>
      </div>
    </div>
  )
}