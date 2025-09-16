'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { Heart, MessageCircle, Share2, Plus, MoreHorizontal, Globe, Users, TrendingUp, ArrowUp, ArrowDown } from 'lucide-react'
import { formatTimeAgo } from '@/lib/utils'

interface Post {
  id: string
  content: string
  imageUrl?: string
  createdAt: string
  author: {
    id: string
    name: string
    profession?: string
    institution?: string
    image?: string
  }
  _count: {
    likes: number
    comments: number
  }
  isLiked: boolean
}

interface UserStats {
  postsCount: number
  connectionsCount: number
  followersCount: number
  totalLikes: number
  postImpressions: number
  profileViews: number
}

interface TrendingItem {
  name: string
  count: number
  trend: 'up' | 'down'
}

interface TrendingData {
  topics: TrendingItem[]
  hashtags: TrendingItem[]
}

interface SuggestedConnection {
  id: string
  name: string
  profession: string
  specialty?: string
  institution?: string
  image?: string
}

export default function Feed() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [posts, setPosts] = useState<Post[]>([])
  const [newPost, setNewPost] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isPosting, setIsPosting] = useState(false)
  const [showCreatePost, setShowCreatePost] = useState(false)
  const [userStats, setUserStats] = useState<UserStats | null>(null)
  const [trendingData, setTrendingData] = useState<TrendingData | null>(null)
  const [suggestedConnections, setSuggestedConnections] = useState<SuggestedConnection[]>([])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin')
    }
  }, [status, router])

  // Fetch posts
  useEffect(() => {
    const fetchPosts = async () => {
      try {
        setIsLoading(true)
        const response = await fetch('/api/posts')
        if (response.ok) {
          const data = await response.json()
          setPosts(data)
        } else {
          console.error('Failed to fetch posts')
          setPosts([])
        }
      } catch (error) {
        console.error('Error fetching posts:', error)
      } finally {
        setIsLoading(false)
      }
    }

    if (session) {
      fetchPosts()
    }
  }, [session])

  // Fetch user stats
  useEffect(() => {
    const fetchUserStats = async () => {
      try {
        const response = await fetch('/api/user/stats')
        if (response.ok) {
          const data = await response.json()
          setUserStats(data)
        }
      } catch (error) {
        console.error('Error fetching user stats:', error)
      }
    }

    if (session) {
      fetchUserStats()
    }
  }, [session])

  // Fetch trending data
  useEffect(() => {
    const fetchTrendingData = async () => {
      try {
        const response = await fetch('/api/trending')
        if (response.ok) {
          const data = await response.json()
          setTrendingData(data)
        }
      } catch (error) {
        console.error('Error fetching trending data:', error)
      }
    }

    fetchTrendingData()
  }, [])

  // Fetch suggested connections
  useEffect(() => {
    const fetchSuggestedConnections = async () => {
      try {
        const response = await fetch('/api/connections/suggested')
        if (response.ok) {
          const data = await response.json()
          setSuggestedConnections(data.slice(0, 3))
        }
      } catch (error) {
        console.error('Error fetching suggested connections:', error)
      }
    }

    if (session) {
      fetchSuggestedConnections()
    }
  }, [session])

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPost.trim()) return

    setIsPosting(true)
    try {
      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: newPost }),
      })

      if (!response.ok) {
        throw new Error('Failed to create post')
      }

      const createdPost = await response.json()
      setPosts([createdPost, ...posts])
      setNewPost('')
      setShowCreatePost(false)
    } catch (error) {
      console.error('Error creating post:', error)
    } finally {
      setIsPosting(false)
    }
  }

  const handleLike = async (postId: string) => {
    try {
      const response = await fetch(`/api/posts/${postId}/like`, {
        method: 'POST',
      })

      if (!response.ok) {
        throw new Error('Failed to toggle like')
      }

      const { isLiked, likesCount } = await response.json()
      setPosts(posts.map(post => {
        if (post.id === postId) {
          return {
            ...post,
            isLiked,
            _count: {
              ...post._count,
              likes: likesCount
            }
          }
        }
        return post
      }))
    } catch (error) {
      console.error('Error toggling like:', error)
    }
  }

  const handleConnect = async (connectionId: string) => {
    try {
      const response = await fetch('/api/connections', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ targetUserId: connectionId }),
      })

      if (!response.ok) {
        throw new Error('Failed to send connection request')
      }

      // Optionally, update the UI to reflect the sent request
      setSuggestedConnections(prev => prev.filter(conn => conn.id !== connectionId))
      console.log(`Connection request sent to ${connectionId}`)
    } catch (error) {
      console.error('Error sending connection request:', error)
    }
  }

  const getProfessionDisplay = (profession?: string) => {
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
    return profession ? professionMap[profession] || profession : 'Healthcare Professional'
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600"></div>
      </div>
    )
  }

  if (!session) {
    return null
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 md:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 md:gap-6 lg:gap-8">
          {/* Left Sidebar */}
          <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
            {/* Profile Card */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="h-16 bg-gray-100"></div>
              <div className="px-4 pb-4 -mt-8">
                <div className="relative w-16 h-16 bg-white rounded-full border-2 border-white shadow-sm flex items-center justify-center mb-3 overflow-hidden">
                  <div className="w-full h-full bg-gray-600 rounded-full flex items-center justify-center overflow-hidden">
                    {session?.user?.image ? (
                      <img src={session.user.image} alt="User Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-medium text-lg">
                        {session?.user?.name?.charAt(0) || 'U'}
                      </span>
                    )}
                  </div>
                </div>
                <h3 className="font-semibold text-gray-900 text-sm mb-1">{session?.user?.name}</h3>
                <p className="text-xs text-gray-600 mb-3">{session?.user?.profession ? getProfessionDisplay(session.user.profession) : 'Healthcare Professional'}</p>
                <div className="border-t pt-3 space-y-2">
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Profile views</span>
                    <span className="font-medium text-gray-900">{userStats?.profileViews || 0}</span>
                  </div>
                  <div className="flex justify-between text-xs text-gray-600">
                    <span>Post impressions</span>
                    <span className="font-medium text-gray-900">{userStats?.postImpressions || 0}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 md:p-4">
              <h4 className="font-semibold text-gray-900 text-sm mb-3">Your Activity</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-gray-600 rounded-md flex items-center justify-center">
                      <TrendingUp className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-xs text-gray-700">Posts this week</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">{userStats?.postsCount || 0}</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-gray-600 rounded-md flex items-center justify-center">
                      <Heart className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-xs text-gray-700">Total likes</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">{userStats?.totalLikes || 0}</span>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 bg-gray-600 rounded-md flex items-center justify-center">
                      <Users className="h-3 w-3 text-white" />
                    </div>
                    <span className="text-xs text-gray-700">Connections</span>
                  </div>
                  <span className="text-sm font-semibold text-gray-900">{userStats?.connectionsCount || 0}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Feed */}
          <div className="lg:col-span-6 space-y-4 order-1 lg:order-2">
            {/* Create Post Section */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
              {!showCreatePost ? (
                <div className="flex items-center space-x-2 md:space-x-3">
                  <div className="w-8 h-8 md:w-10 md:h-10 bg-gray-600 rounded-full flex items-center justify-center overflow-hidden">
                    {session?.user?.image ? (
                      <img src={session.user.image} alt="User Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-medium text-sm">
                        {session?.user?.name?.charAt(0) || 'U'}
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setShowCreatePost(true)}
                    className="flex-1 text-left px-3 py-2 md:px-4 md:py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors border border-gray-200"
                  >
                    <span className="text-gray-600 text-xs md:text-sm">What's on your mind?</span>
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCreatePost}>
                  <div className="flex items-start space-x-2 md:space-x-3 mb-3 md:mb-4">
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-gray-600 rounded-full flex items-center justify-center overflow-hidden">
                      {session?.user?.image ? (
                        <img src={session.user.image} alt="User Avatar" className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white font-medium text-sm">
                          {session?.user?.name?.charAt(0) || 'U'}
                        </span>
                      )}
                    </div>
                    <div className="flex-1">
                      <textarea
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        placeholder="Share your thoughts..."
                        className="w-full p-2 md:p-3 border border-gray-200 rounded-lg resize-none focus:outline-none focus:border-gray-400 text-gray-900 placeholder-gray-500 text-xs md:text-sm bg-white"
                        rows={4}
                        maxLength={500}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pt-3 border-t border-gray-200 gap-3 sm:gap-0">
                    <div className="flex items-center space-x-3 order-2 sm:order-1">
                      <button type="button" className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md">
                        <Globe className="h-4 w-4" />
                      </button>
                      <span className={`text-xs ${
                        newPost.length > 450 ? 'text-red-500' : newPost.length > 400 ? 'text-orange-500' : 'text-gray-500'
                      }`}>{newPost.length}/500</span>
                    </div>
                    <div className="flex space-x-2 order-1 sm:order-2 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreatePost(false)
                          setNewPost('')
                        }}
                        className="flex-1 sm:flex-none px-3 md:px-4 py-2 text-gray-600 hover:text-gray-800 rounded-lg border border-gray-300 hover:bg-gray-50 text-xs md:text-sm"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={!newPost.trim() || isPosting}
                        className="flex-1 sm:flex-none px-3 md:px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed text-xs md:text-sm"
                      >
                        {isPosting ? (
                          <div className="flex items-center justify-center space-x-2">
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span className="hidden sm:inline">Posting...</span>
                          </div>
                        ) : (
                          'Post'
                        )}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="space-y-4">
                {Array.from({ length: 3 }, (_, i) => (
                  <div key={i} className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                      </div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="h-3 bg-gray-200 rounded animate-pulse"></div>
                      <div className="h-3 bg-gray-200 rounded w-4/5 animate-pulse"></div>
                      <div className="h-3 bg-gray-200 rounded w-3/4 animate-pulse"></div>
                    </div>
                    <div className="flex items-center justify-around pt-3 border-t border-gray-200">
                      {Array.from({ length: 3 }, (_, j) => (
                        <div key={j} className="flex items-center space-x-2">
                          <div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div>
                          <div className="h-3 bg-gray-200 rounded w-8 animate-pulse"></div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Posts Feed */}
            <div className="space-y-4 md:space-y-6">
              {!isLoading && posts.length > 0 ? posts.map((post) => (
                <div key={post.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
                  {/* Post Header */}
                  <div className="p-3 md:p-4 pb-2 md:pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-2 md:space-x-3">
                        <div className="w-8 h-8 md:w-10 md:h-10 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {post.author.image ? (
                            <img src={post.author.image} alt={post.author.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-white font-medium text-xs md:text-sm">
                              {post.author.name.charAt(0)}
                            </span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <h3 className="font-semibold text-gray-900 text-xs md:text-sm">
                              {post.author.name}
                            </h3>
                            <span className="text-gray-400">•</span>
                            <span className="text-xs text-gray-600 bg-gray-100 px-2 py-0.5 rounded">1st</span>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">
                            {getProfessionDisplay(post.author.profession)}
                            {post.author.institution && (
                              <span className="text-gray-500"> at {post.author.institution}</span>
                            )}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <span className="text-xs text-gray-500">{formatTimeAgo(post.createdAt)}</span>
                            <span className="text-gray-400">•</span>
                            <div className="flex items-center space-x-1">
                              <Globe className="h-3 w-3 text-gray-500" />
                              <span className="text-xs text-gray-500">Public</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <button className="p-1.5 hover:bg-gray-100 rounded-md">
                        <MoreHorizontal className="h-4 w-4 text-gray-500" />
                      </button>
                    </div>
                  </div>

                  {/* Post Content */}
                  <div className="px-3 md:px-4 pb-2 md:pb-3">
                    <p className="text-gray-800 text-xs md:text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                    {post.imageUrl && (
                      <div className="mt-3 rounded-lg overflow-hidden">
                        <img
                          src={post.imageUrl}
                          alt="Post image"
                          className="w-full h-auto"
                        />
                      </div>
                    )}
                  </div>

                  {/* Engagement Stats */}
                  {(post._count.likes > 0 || post._count.comments > 0) && (
                    <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
                      <div className="flex items-center justify-between text-xs text-gray-600">
                        <div className="flex items-center space-x-3">
                          {post._count.likes > 0 && (
                            <span className="hover:text-gray-800 cursor-pointer">
                              {post._count.likes} likes
                            </span>
                          )}
                        </div>
                        {post._count.comments > 0 && (
                          <span className="hover:text-gray-800 cursor-pointer">{post._count.comments} comments</span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Post Actions */}
                  <div className="px-3 md:px-4 py-2 md:py-3 border-t border-gray-100">
                    <div className="flex items-center justify-around">
                      <button
                        onClick={() => handleLike(post.id)}
                        className={`flex items-center space-x-1 md:space-x-2 px-2 md:px-3 py-2 rounded-md hover:bg-gray-50 transition-colors ${
                          post.isLiked 
                            ? 'text-red-600' 
                            : 'text-gray-600'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${post.isLiked ? 'fill-current' : ''}`} />
                        <span className="text-xs md:text-sm">Like</span>
                      </button>
                      <button className="flex items-center space-x-1 md:space-x-2 px-2 md:px-3 py-2 rounded-md text-gray-600 hover:bg-gray-50 transition-colors">
                        <MessageCircle className="h-4 w-4" />
                        <span className="text-xs md:text-sm">Comment</span>
                      </button>
                      <button className="flex items-center space-x-1 md:space-x-2 px-2 md:px-3 py-2 rounded-md text-gray-600 hover:bg-gray-50 transition-colors">
                        <Share2 className="h-4 w-4" />
                        <span className="text-xs md:text-sm">Share</span>
                      </button>
                    </div>
                  </div>
                </div>
              )) : !isLoading && posts.length === 0 ? (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Globe className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No posts yet</h3>
                  <p className="text-gray-600 mb-4">Be the first to share something with your network!</p>
                  <button 
                    onClick={() => setShowCreatePost(true)}
                    className="bg-gray-900 text-white px-6 py-2 rounded-lg text-sm hover:bg-gray-800"
                  >
                    Create Post
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-3 space-y-3 md:space-y-4 order-3 hidden lg:block">
            {/* Trending Hashtags */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 p-3 md:p-4 border-b border-gray-200">
                <h4 className="text-xs md:text-sm font-semibold text-gray-900 flex items-center">
                  <TrendingUp className="h-3 md:h-4 w-3 md:w-4 mr-2" />
                  Trending Hashtags
                </h4>
              </div>
              <div className="p-3 md:p-4 space-y-2 md:space-y-3">
                {trendingData?.hashtags?.map((hashtag, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-md hover:bg-gray-100 cursor-pointer">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-xs">#{hashtag.name}</p>
                      <p className="text-xs text-gray-600">{hashtag.count} posts</p>
                    </div>
                    <div className="flex items-center space-x-1">
                      <span className={`text-xs font-medium flex items-center space-x-1 ${
                        hashtag.trend === 'up' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {hashtag.trend === 'up' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                      </span>
                    </div>
                  </div>
                )) || !trendingData ? (
                   // Loading skeleton
                   Array.from({ length: 5 }, (_, i) => (
                     <div key={i} className="flex items-center justify-between p-3">
                       <div className="flex-1 space-y-1">
                         <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                         <div className="h-3 bg-gray-200 rounded w-16 animate-pulse"></div>
                       </div>
                       <div className="h-3 bg-gray-200 rounded w-8 animate-pulse"></div>
                     </div>
                   ))
                ) : null}
              </div>
            </div>

            {/* Trending Topics */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 p-3 md:p-4 border-b border-gray-200">
                <h4 className="text-xs md:text-sm font-semibold text-gray-900 flex items-center">
                  <TrendingUp className="h-3 md:h-4 w-3 md:w-4 mr-2" />
                  Trending Topics
                </h4>
              </div>
              <div className="p-3 md:p-4 space-y-2 md:space-y-3">
                {trendingData?.topics?.map((topic, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-md hover:bg-gray-100 cursor-pointer">
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 text-xs">{topic.name}</p>
                      <p className="text-xs text-gray-600">{topic.count} discussions</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className={`text-xs font-medium flex items-center space-x-1 ${
                        topic.trend === 'up' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {topic.trend === 'up' ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
                      </span>
                      <div className="w-6 h-6 bg-gray-600 rounded-full flex items-center justify-center text-white font-medium text-xs">
                        {index + 1}
                      </div>
                    </div>
                  </div>
                )) || !trendingData ? (
                   // Loading skeleton
                   Array.from({ length: 4 }, (_, i) => (
                     <div key={i} className="p-3 bg-gray-50 rounded-md">
                       <div className="flex items-center justify-between">
                         <div className="flex-1 space-y-2">
                           <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                           <div className="h-3 bg-gray-200 rounded w-16 animate-pulse"></div>
                         </div>
                         <div className="w-6 h-6 bg-gray-200 rounded-full animate-pulse"></div>
                       </div>
                     </div>
                   ))
                ) : null}
              </div>
            </div>

            {/* Suggested Connections */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="bg-gray-50 p-3 md:p-4 border-b border-gray-200">
                <h4 className="text-xs md:text-sm font-semibold text-gray-900 flex items-center">
                  <Users className="h-3 md:h-4 w-3 md:w-4 mr-2" />
                  Suggested Connections
                </h4>
              </div>
              <div className="p-3 md:p-4 space-y-2 md:space-y-3">
                {suggestedConnections.length > 0 ? suggestedConnections?.map((connection) => (
                  <div key={connection.id} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-md hover:bg-gray-100">
                    <div className="w-10 h-10 bg-gray-600 rounded-full flex items-center justify-center overflow-hidden">
                      {connection.image ? (
                        <img src={connection.image} alt={connection.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-white text-xs font-medium">
                          {connection.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 truncate text-xs">{connection.name}</p>
                      <p className="text-xs text-gray-600 truncate">
                        {connection.profession} {connection.specialty && `• ${connection.specialty}`}
                        {connection.institution && ` at ${connection.institution}`}
                      </p>
                    </div>
                    <button className="px-3 py-1.5 text-xs font-medium text-white bg-gray-900 rounded-md hover:bg-gray-800"
                      onClick={() => handleConnect(connection.id)}
                    >
                      Connect
                    </button>
                  </div>
                )) : suggestedConnections.length === 0 ? (
                  // Loading skeleton
                  Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="flex items-center space-x-3 p-3">
                      <div className="w-10 h-10 bg-gray-200 rounded-full animate-pulse"></div>
                      <div className="flex-1 space-y-2">
                        <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                        <div className="h-3 bg-gray-200 rounded w-32 animate-pulse"></div>
                      </div>
                      <div className="h-6 bg-gray-200 rounded-md w-16 animate-pulse"></div>
                    </div>
                  ))
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}