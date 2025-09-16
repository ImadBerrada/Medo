'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Camera, MapPin, Calendar, Mail, Phone, Globe, Edit, Settings, Users, Award, Activity, MessageCircle, Star, Briefcase, GraduationCap, Clock, Building, Save, X, Shield, AlertCircle, CheckCircle, Loader2 } from 'lucide-react'
import Image from 'next/image'
import { formatDate } from '@/lib/utils'

interface UserProfile {
  id: string
  name: string
  email: string
  profession: string
  specialty?: string
  specialtyId?: string
  institution?: string
  licenseNumber?: string
  bio?: string
  location?: string
  phone?: string
  website?: string
  yearsOfExperience?: number
  verified?: boolean
  verificationStatus?: 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED'
  createdAt: string
  image?: string
  _count?: {
    connections?: number
    posts?: number
    articles?: number
  }
}

interface MedicalSpecialty {
  id: string
  name: string
  description?: string
}

interface ProfileStats {
  profileViews: number
  postImpressions: number
  searchAppearances: number
  connectionsCount: number
  postsCount: number
  articlesCount: number
}

interface Activity {
  id: string
  type: 'post' | 'comment' | 'connection' | 'article'
  description: string
  createdAt: string
}

interface Achievement {
  id: string
  title: string
  description: string
  type: 'badge' | 'award' | 'milestone'
  earnedAt: string
}

export default function Profile() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [stats, setStats] = useState<ProfileStats | null>(null)
  const [activities, setActivities] = useState<Activity[]>([])
  const [achievements, setAchievements] = useState<Achievement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState<Partial<UserProfile>>({})
  const [isSaving, setIsSaving] = useState(false)
  const [specialties, setSpecialties] = useState<MedicalSpecialty[]>([])
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState('about')
  const [error, setError] = useState<string | null>(null)
  const [loadingStates, setLoadingStates] = useState({
    profile: true,
    stats: true,
    activities: true,
    achievements: true
  })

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

  const getVerificationStatusDisplay = (status?: string) => {
    switch (status) {
      case 'VERIFIED':
        return { text: 'Verified', color: 'text-green-600', icon: CheckCircle }
      case 'PENDING':
        return { text: 'Verification Pending', color: 'text-yellow-600', icon: Clock }
      case 'REJECTED':
        return { text: 'Verification Rejected', color: 'text-red-600', icon: AlertCircle }
      default:
        return { text: 'Unverified', color: 'text-gray-600', icon: Shield }
    }
  }

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchAllData()
    }
  }, [session])

  const fetchAllData = async () => {
    await Promise.all([
      fetchProfile(),
      fetchStats(),
      fetchActivities(),
      fetchAchievements(),
      fetchSpecialties()
    ])
    setIsLoading(false)
  }

  const fetchProfile = async () => {
    try {
      setLoadingStates(prev => ({ ...prev, profile: true }))
      const response = await fetch('/api/profile')
      if (!response.ok) {
        throw new Error('Failed to fetch profile')
      }
      const profileData = await response.json()
      setProfile(profileData)
      setEditForm({
        name: profileData.name || '',
        specialty: profileData.specialty || '',
        specialtyId: profileData.specialtyId,
        institution: profileData.institution || '',
        location: profileData.location || '',
        bio: profileData.bio || '',
        phone: profileData.phone || '',
        website: profileData.website || '',
        yearsOfExperience: profileData.yearsOfExperience || undefined
      })
    } catch (error) {
      console.error('Error fetching profile:', error)
      setError('Failed to load profile data')
    } finally {
      setLoadingStates(prev => ({ ...prev, profile: false }))
    }
  }

  const fetchStats = async () => {
    try {
      setLoadingStates(prev => ({ ...prev, stats: true }))
      const response = await fetch('/api/profile/stats')
      if (response.ok) {
        const statsData = await response.json()
        setStats(statsData)
      }
    } catch (error) {
      console.error('Error fetching stats:', error)
    } finally {
      setLoadingStates(prev => ({ ...prev, stats: false }))
    }
  }

  const fetchActivities = async () => {
    try {
      setLoadingStates(prev => ({ ...prev, activities: true }))
      const response = await fetch('/api/profile/activities')
      if (response.ok) {
        const activitiesData = await response.json()
        setActivities(activitiesData)
      }
    } catch (error) {
      console.error('Error fetching activities:', error)
    } finally {
      setLoadingStates(prev => ({ ...prev, activities: false }))
    }
  }

  const fetchAchievements = async () => {
    try {
      setLoadingStates(prev => ({ ...prev, achievements: true }))
      const response = await fetch('/api/profile/achievements')
      if (response.ok) {
        const achievementsData = await response.json()
        setAchievements(achievementsData)
      }
    } catch (error) {
      console.error('Error fetching achievements:', error)
    } finally {
      setLoadingStates(prev => ({ ...prev, achievements: false }))
    }
  }

  const fetchSpecialties = async () => {
    try {
      const response = await fetch('/api/specialties')
      if (response.ok) {
        const specialtiesData = await response.json()
        setSpecialties(specialtiesData)
      }
    } catch (error) {
      console.error('Error fetching specialties:', error)
    }
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const convertImageToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result as string)
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
  }

  const handleSave = async () => {
    if (!profile) return
    
    setIsSaving(true)
    setError(null)
    try {
      let imageUrl = editForm.image
      
      if (imageFile) {
        try {
          imageUrl = await convertImageToBase64(imageFile)
        } catch (error) {
          console.error('Error converting image:', error)
          setError('Failed to process image')
          return
        }
      }
      
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...editForm, image: imageUrl }),
      })

      if (!response.ok) {
        throw new Error('Failed to update profile')
      }

      const updatedProfile = await response.json()
      setProfile(updatedProfile)
      setEditForm({
        name: updatedProfile.name || '',
        specialty: updatedProfile.specialty || '',
        specialtyId: updatedProfile.specialtyId,
        institution: updatedProfile.institution || '',
        location: updatedProfile.location || '',
        bio: updatedProfile.bio || '',
        phone: updatedProfile.phone || '',
        website: updatedProfile.website || '',
        yearsOfExperience: updatedProfile.yearsOfExperience || undefined
      })
      setIsEditing(false)
      setImageFile(null)
      setImagePreview(null)
    } catch (error) {
      console.error('Error saving profile:', error)
      setError('Failed to save profile. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditForm({
      name: profile?.name || '',
      specialty: profile?.specialty || '',
      specialtyId: profile?.specialtyId,
      institution: profile?.institution || '',
      location: profile?.location || '',
      bio: profile?.bio || '',
      phone: profile?.phone || '',
      website: profile?.website || '',
      yearsOfExperience: profile?.yearsOfExperience || undefined
    })
    setImageFile(null)
    setImagePreview(null)
    setIsEditing(false)
    setError(null)
  }

  const LoadingSpinner = ({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) => {
    const sizeClasses = {
      sm: 'h-4 w-4',
      md: 'h-6 w-6',
      lg: 'h-8 w-8'
    }
    return <Loader2 className={`animate-spin ${sizeClasses[size]}`} />
  }

  const EmptyState = ({ title, description, icon: Icon }: { title: string, description: string, icon: any }) => (
    <div className="text-center py-8">
      <Icon className="w-12 h-12 text-gray-400 mx-auto mb-4" />
      <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  )

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <LoadingSpinner size="lg" />
          <p className="text-gray-600 mt-4">Loading profile...</p>
        </div>
      </div>
    )
  }

  if (!session || !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Profile Not Found</h2>
          <p className="text-gray-600">Unable to load profile data. Please try again.</p>
        </div>
      </div>
    )
  }

  const verificationStatus = getVerificationStatusDisplay(profile.verificationStatus)
  const VerificationIcon = verificationStatus.icon

  return (
    <div className="min-h-screen bg-gray-50">
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 text-red-700 px-6 py-4 mb-6 mx-4 shadow-sm">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 mr-3 flex-shrink-0" />
            <span className="font-medium">{error}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-8">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-6 lg:space-y-0">
              <div className="flex items-start space-x-6">
                <div className="relative flex-shrink-0">
                  <div className="w-32 h-32 rounded-full border-4 border-white shadow-lg overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200">
                    {profile?.image ? (
                      <Image
                        src={profile.image}
                        alt="Profile"
                        width={128}
                        height={128}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-blue-100 to-blue-200 flex items-center justify-center">
                        <span className="text-3xl font-bold text-blue-600">
                          {profile?.name?.[0]}
                        </span>
                      </div>
                    )}
                  </div>
                  <button 
                    onClick={() => setIsEditing(true)}
                    className="absolute bottom-1 right-1 bg-blue-600 text-white p-2 rounded-full shadow-lg hover:bg-blue-700 transition-all duration-200 hover:scale-105"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-3 mb-2">
                    <h1 className="text-3xl font-bold text-gray-900 truncate">
                      {profile?.name}
                    </h1>
                    <VerificationIcon className={`w-6 h-6 ${verificationStatus.color} flex-shrink-0`} />
                  </div>
                  <p className="text-xl text-gray-600 font-medium mb-3">{getProfessionDisplay(profile?.profession || '')}</p>
                  <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
                    <div className="flex items-center">
                      <MapPin className="w-4 h-4 mr-2" />
                      <span>{profile?.location || 'Location not specified'}</span>
                    </div>
                    <div className="flex items-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${verificationStatus.color} bg-opacity-10`}>
                        {verificationStatus.text}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-3">
                <button 
                  onClick={() => setIsEditing(true)}
                  className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-all duration-200 flex items-center justify-center space-x-2 font-medium shadow-sm hover:shadow-md"
                >
                  <Edit className="w-4 h-4" />
                  <span>Edit Profile</span>
                </button>
                <button className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all duration-200 flex items-center justify-center space-x-2 font-medium">
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Bar */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
              <div className="text-center p-3 sm:p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="text-xl sm:text-3xl font-bold text-gray-900 mb-1">
                  {loadingStates.stats ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    stats?.connectionsCount || profile?._count?.connections || 0
                  )}
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-600">Connections</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {loadingStates.stats ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    stats?.postsCount || profile?._count?.posts || 0
                  )}
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-600">Posts</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="text-3xl font-bold text-gray-900 mb-1">
                  {loadingStates.stats ? (
                    <LoadingSpinner size="sm" />
                  ) : (
                    stats?.articlesCount || profile?._count?.articles || 0
                  )}
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-600">Articles</div>
              </div>
              <div className="text-center p-4 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="text-3xl font-bold text-gray-900 mb-1 flex justify-center">
                  {profile?.verified ? (
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  ) : (
                    <Shield className="w-8 h-8 text-gray-400" />
                  )}
                </div>
                <div className="text-xs sm:text-sm font-medium text-gray-600">Status</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-1 overflow-x-auto scrollbar-hide">
            {['About', 'Activity', 'Achievements', 'Contact'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab.toLowerCase())}
                className={`py-3 sm:py-4 px-3 sm:px-6 border-b-3 font-semibold text-xs sm:text-sm transition-all duration-200 relative whitespace-nowrap ${
                  activeTab === tab.toLowerCase()
                    ? 'border-blue-600 text-blue-600 bg-blue-50'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                {tab}
                {activeTab === tab.toLowerCase() && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600"></div>
                )}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-2 space-y-4 lg:space-y-8">
            {activeTab === 'about' && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <div className="w-1 h-6 bg-blue-600 rounded-full mr-3"></div>
                    About
                  </h2>
                  <div className="prose prose-lg max-w-none text-gray-700">
                    {profile?.bio ? (
                      <p className="mb-6 leading-relaxed text-base">{profile.bio}</p>
                    ) : (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 text-center">
                        <p className="text-gray-500 italic mb-2">No bio available</p>
                        <p className="text-sm text-gray-400">Click "Edit Profile" to add your professional bio</p>
                      </div>
                    )}
                  </div>
                
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h3 className="text-lg font-medium text-gray-900 mb-3">Professional Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center space-x-3">
                      <Briefcase className="w-5 h-5 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">Profession</div>
                        <div className="text-sm text-gray-600">{getProfessionDisplay(profile?.profession || '')}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <GraduationCap className="w-5 h-5 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">Specialization</div>
                        <div className="text-sm text-gray-600">{profile?.specialty || 'Not specified'}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Building className="w-5 h-5 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">Institution</div>
                        <div className="text-sm text-gray-600">{profile?.institution || 'Not specified'}</div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-3">
                      <Clock className="w-5 h-5 text-gray-400" />
                      <div>
                        <div className="text-sm font-medium text-gray-900">Experience</div>
                        <div className="text-sm text-gray-600">{profile?.yearsOfExperience ? `${profile.yearsOfExperience} years` : 'Not specified'}</div>
                      </div>
                    </div>
                    {profile?.licenseNumber && (
                      <div className="flex items-center space-x-3">
                        <Award className="w-5 h-5 text-gray-400" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">License Number</div>
                          <div className="text-sm text-gray-600">{profile.licenseNumber}</div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                </div>
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <div className="w-1 h-6 bg-blue-600 rounded-full mr-3"></div>
                    Recent Activity
                  </h2>
                  {loadingStates.activities ? (
                    <div className="flex justify-center py-8">
                      <LoadingSpinner />
                    </div>
                  ) : activities.length > 0 ? (
                    <div className="space-y-4 lg:space-y-6">
                      {activities.map((activity) => (
                        <div key={activity.id} className="relative pl-6 pb-6 border-l-2 border-gray-200 last:border-l-0 last:pb-0">
                          <div className="absolute -left-2 top-0 w-4 h-4 bg-blue-600 rounded-full border-2 border-white"></div>
                          <div className="bg-gray-50 rounded-lg p-4 hover:bg-gray-100 transition-colors">
                            <p className="text-gray-900 font-medium mb-2">{activity.description}</p>
                            <p className="text-sm text-gray-500 font-medium">
                              {formatDate ? formatDate(activity.createdAt) : new Date(activity.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState 
                      title="No Recent Activity" 
                      description="Your activity will appear here as you interact with the platform." 
                      icon={Activity} 
                    />
                  )}
                </div>
              </div>
            )}

            {activeTab === 'achievements' && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <div className="w-1 h-6 bg-blue-600 rounded-full mr-3"></div>
                    Achievements
                  </h2>
                  {loadingStates.achievements ? (
                    <div className="flex justify-center py-8">
                      <LoadingSpinner />
                    </div>
                  ) : achievements.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {achievements.map((achievement) => (
                        <div key={achievement.id} className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-200 rounded-xl p-6 hover:shadow-md transition-all duration-200">
                          <div className="flex items-start mb-4">
                            <div className="bg-yellow-100 p-3 rounded-lg mr-4">
                              <Star className="w-6 h-6 text-yellow-600" />
                            </div>
                            <div className="flex-1">
                              <h3 className="font-bold text-gray-900 mb-2">{achievement.title}</h3>
                              <p className="text-sm text-gray-600 leading-relaxed">{achievement.description}</p>
                            </div>
                          </div>
                          <div className="flex justify-between items-center pt-3 border-t border-yellow-200">
                            <span className="text-xs font-medium text-yellow-700 bg-yellow-100 px-3 py-1 rounded-full">
                              Achievement
                            </span>
                            <span className="text-xs text-gray-500 font-medium">
                              Earned {formatDate ? formatDate(achievement.earnedAt) : new Date(achievement.earnedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState 
                      title="No Achievements Yet" 
                      description="Complete activities and engage with the community to earn achievements." 
                      icon={Award} 
                    />
                  )}
                </div>
              </div>
            )}

            {activeTab === 'contact' && (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
                <div className="p-8">
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <div className="w-1 h-6 bg-blue-600 rounded-full mr-3"></div>
                    Contact Information
                  </h2>
                  <div className="space-y-6">
                    <div className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="bg-blue-100 p-3 rounded-lg mr-4">
                        <Mail className="w-5 h-5 text-blue-600" />
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-500 mb-1">Email</div>
                        <div className="text-gray-900 font-medium">{profile?.email}</div>
                      </div>
                    </div>
                    {profile?.phone ? (
                      <div className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="bg-green-100 p-3 rounded-lg mr-4">
                          <Phone className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500 mb-1">Phone</div>
                          <div className="text-gray-900 font-medium">{profile.phone}</div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center p-4 bg-gray-50 rounded-lg opacity-60">
                        <div className="bg-gray-200 p-3 rounded-lg mr-4">
                          <Phone className="w-5 h-5 text-gray-400" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500 mb-1">Phone</div>
                          <div className="text-gray-500 italic">Not provided</div>
                        </div>
                      </div>
                    )}
                    {profile?.website ? (
                      <div className="flex items-center p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="bg-purple-100 p-3 rounded-lg mr-4">
                          <Globe className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500 mb-1">Website</div>
                          <a 
                            href={profile.website} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-blue-600 hover:text-blue-800 font-medium transition-colors"
                          >
                            {profile.website}
                          </a>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center p-4 bg-gray-50 rounded-lg opacity-60">
                        <div className="bg-gray-200 p-3 rounded-lg mr-4">
                          <Globe className="w-5 h-5 text-gray-400" />
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gray-500 mb-1">Website</div>
                          <div className="text-gray-500 italic">Not provided</div>
                        </div>
                      </div>
                    )}
                  </div>
                  {!profile?.phone && !profile?.website && (
                    <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <p className="text-blue-700 text-sm">
                        <span className="font-medium">Tip:</span> Add more contact information by clicking "Edit Profile" to help colleagues connect with you.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-4 lg:space-y-6">
            {/* Profile Insights */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                  <Activity className="w-5 h-5 mr-2 text-blue-600" />
                  Profile Insights
                </h3>
                {loadingStates.stats ? (
                  <div className="flex justify-center py-8">
                    <LoadingSpinner />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
                      <span className="text-sm font-medium text-blue-700">Profile Views</span>
                      <span className="text-lg font-bold text-blue-900">{stats?.profileViews || 0}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
                      <span className="text-sm font-medium text-green-700">Post Impressions</span>
                      <span className="text-lg font-bold text-green-900">{stats?.postImpressions || 0}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg">
                      <span className="text-sm font-medium text-purple-700">Search Appearances</span>
                      <span className="text-lg font-bold text-purple-900">{stats?.searchAppearances || 0}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Member Since */}
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow duration-200">
              <div className="p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                  <Calendar className="w-5 h-5 mr-2 text-blue-600" />
                  Member Since
                </h3>
                <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4">
                  <div className="flex items-center justify-center space-x-3">
                    <div className="bg-blue-100 p-2 rounded-full">
                      <Calendar className="w-5 h-5 text-blue-600" />
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-gray-900">
                        {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long'
                        }) : 'Unknown'}
                      </div>
                      <div className="text-sm text-gray-500 mt-1">
                        {profile?.createdAt ? (
                          `${Math.floor((new Date().getTime() - new Date(profile.createdAt).getTime()) / (1000 * 60 * 60 * 24 * 30))} months ago`
                        ) : (
                          'Join date unknown'
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Modal */}
        {isEditing && (
          <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-8 py-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-white flex items-center">
                    <Edit className="w-6 h-6 mr-3" />
                    Edit Profile
                  </h2>
                  <button
                    onClick={handleCancel}
                    className="text-blue-100 hover:text-white transition-colors p-2 rounded-full hover:bg-blue-500"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
              </div>
              <div className="p-8 overflow-y-auto max-h-[calc(90vh-120px)]">

                <form className="space-y-6">
                  {/* Profile Picture Upload */}
                  <div className="flex flex-col items-center space-y-4">
                    <div className="relative">
                      <div className="w-32 h-32 bg-gray-200 rounded-full border-4 border-white shadow-lg flex items-center justify-center overflow-hidden">
                        {imagePreview ? (
                          <img
                            src={imagePreview}
                            alt="Profile preview"
                            className="w-full h-full object-cover"
                          />
                        ) : profile?.image ? (
                          <img
                            src={profile.image}
                            alt={profile.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl font-bold text-gray-400">
                            {profile?.name.charAt(0)}
                          </span>
                        )}
                      </div>
                      <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-3 rounded-full cursor-pointer hover:bg-blue-700 transition-colors shadow-lg">
                        <Camera className="h-5 w-5" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageChange}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <p className="text-sm text-gray-500 text-center">Click the camera icon to upload a new profile picture</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-900">
                        Full Name
                      </label>
                      <input
                        type="text"
                        value={editForm.name || ''}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white text-black"
                        placeholder="Enter your full name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-900">
                        Medical Specialty
                      </label>
                      <select
                        value={editForm.specialtyId || ''}
                        onChange={(e) => {
                          const selectedSpecialty = specialties.find(s => s.id === e.target.value)
                          setEditForm({ 
                            ...editForm, 
                            specialtyId: e.target.value || undefined,
                            specialty: selectedSpecialty?.name || undefined
                          })
                        }}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white text-black"
                      >
                        <option value="">Select your specialty</option>
                        {specialties.map((specialty) => (
                          <option key={specialty.id} value={specialty.id}>
                            {specialty.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-900">
                        Institution
                      </label>
                      <input
                        type="text"
                        value={editForm.institution || ''}
                        onChange={(e) => setEditForm({ ...editForm, institution: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white text-black"
                        placeholder="Hospital, clinic, or organization"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-900">
                        Location
                      </label>
                      <input
                        type="text"
                        value={editForm.location || ''}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white text-black"
                        placeholder="City, State, Country"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-900">
                      Professional Bio
                    </label>
                    <textarea
                      value={editForm.bio || ''}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                      rows={5}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 resize-none bg-gray-50 hover:bg-white text-black"
                      placeholder="Share your professional background, expertise, and what drives your passion for healthcare..."
                    />
                    <p className="text-xs text-gray-500">Tell colleagues about your experience and interests (max 500 characters)</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-900">
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={editForm.phone || ''}
                        onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white text-black"
                        placeholder="+1 (555) 123-4567"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="block text-sm font-bold text-gray-900">
                        Professional Website
                      </label>
                      <input
                        type="url"
                        value={editForm.website || ''}
                        onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white text-black"
                        placeholder="https://yourwebsite.com"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-bold text-gray-900">
                      Years of Experience
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={editForm.yearsOfExperience || ''}
                      onChange={(e) => setEditForm({ ...editForm, yearsOfExperience: e.target.value ? parseInt(e.target.value) : undefined })}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200 bg-gray-50 hover:bg-white"
                      placeholder="Enter years of professional experience"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-4 pt-8 border-t-2 border-gray-100">
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="px-8 py-3 text-gray-600 hover:text-gray-800 font-semibold transition-colors border-2 border-gray-200 rounded-xl hover:border-gray-300 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="flex items-center justify-center space-x-3 px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl font-semibold"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 className="h-5 w-5 animate-spin" />
                          <span>Saving Changes...</span>
                        </>
                      ) : (
                        <>
                          <Save className="h-5 w-5" />
                          <span>Save Changes</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}