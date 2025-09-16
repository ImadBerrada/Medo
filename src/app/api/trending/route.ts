import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/trending - Get trending topics and hashtags
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get recent posts to analyze trending topics
    const recentPosts = await prisma.post.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
        }
      },
      select: {
        content: true,
        _count: {
          select: {
            likes: true,
            comments: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      take: 100
    })

    // Extract hashtags and keywords from posts
    const hashtagCounts = new Map<string, number>()
    const keywordCounts = new Map<string, number>()
    
    const medicalKeywords = [
      'telemedicine', 'ai', 'diagnosis', 'treatment', 'research', 'clinical',
      'patient', 'healthcare', 'medical', 'surgery', 'cardiology', 'neurology',
      'oncology', 'pediatrics', 'radiology', 'pathology', 'pharmacy', 'nursing',
      'mental health', 'covid', 'vaccine', 'therapy', 'innovation', 'technology'
    ]

    recentPosts.forEach(post => {
      const content = post.content.toLowerCase()
      const engagement = post._count.likes + post._count.comments
      
      // Extract hashtags
      const hashtags = content.match(/#\w+/g) || []
      hashtags.forEach(hashtag => {
        const tag = hashtag.substring(1) // Remove #
        hashtagCounts.set(tag, (hashtagCounts.get(tag) || 0) + engagement + 1)
      })
      
      // Count medical keywords
      medicalKeywords.forEach(keyword => {
        if (content.includes(keyword)) {
          keywordCounts.set(keyword, (keywordCounts.get(keyword) || 0) + engagement + 1)
        }
      })
    })

    // Get top trending hashtags
    const trendingHashtags = Array.from(hashtagCounts.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([hashtag, count]) => ({
        name: `#${hashtag}`,
        count,
        trend: 'up' as const
      }))

    // Get top trending topics
    const trendingTopics = Array.from(keywordCounts.entries())
      .sort(([,a], [,b]) => b - a)
      .slice(0, 8)
      .map(([topic, count]) => ({
        name: topic.charAt(0).toUpperCase() + topic.slice(1),
        count,
        trend: Math.random() > 0.3 ? 'up' : 'down' as 'up' | 'down'
      }))

    // If no trending content, provide default medical topics
    const defaultTopics = [
      { name: 'Telemedicine', count: 45, trend: 'up' as const },
      { name: 'AI in Healthcare', count: 38, trend: 'up' as const },
      { name: 'Clinical Research', count: 32, trend: 'up' as const },
      { name: 'Patient Care', count: 28, trend: 'down' as const },
      { name: 'Medical Innovation', count: 25, trend: 'up' as const },
      { name: 'Healthcare Technology', count: 22, trend: 'up' as const },
      { name: 'Mental Health', count: 20, trend: 'up' as const },
      { name: 'Preventive Medicine', count: 18, trend: 'down' as const }
    ]

    const defaultHashtags = [
      { name: '#MedTech', count: 156, trend: 'up' as const },
      { name: '#Healthcare', count: 142, trend: 'up' as const },
      { name: '#MedicalResearch', count: 98, trend: 'up' as const },
      { name: '#PatientCare', count: 87, trend: 'down' as const },
      { name: '#Telemedicine', count: 76, trend: 'up' as const }
    ]

    return NextResponse.json({
      topics: trendingTopics.length > 0 ? trendingTopics : defaultTopics,
      hashtags: trendingHashtags.length > 0 ? trendingHashtags : defaultHashtags
    })
  } catch (error) {
    console.error('Error fetching trending topics:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}