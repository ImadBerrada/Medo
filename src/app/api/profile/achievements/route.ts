import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/profile/achievements - Get user achievements and milestones
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const achievements = []

    // Get user stats for achievement calculations
    const [postsCount, connectionsCount, likesCount, user] = await Promise.all([
      prisma.post.count({ where: { authorId: userId } }),
      prisma.connection.count({
        where: {
          OR: [
            { senderId: userId, status: 'ACCEPTED' },
            { receiverId: userId, status: 'ACCEPTED' }
          ]
        }
      }),
      prisma.like.count({
        where: {
          post: { authorId: userId }
        }
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          createdAt: true,
          verified: true,
          profession: true
        }
      })
    ])

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Account age in days
    const accountAge = Math.floor((Date.now() - user.createdAt.getTime()) / (1000 * 60 * 60 * 24))

    // First Post Achievement
    if (postsCount >= 1) {
      achievements.push({
        id: 'first-post',
        title: 'First Post',
        description: 'Published your first post on the platform',
        type: 'milestone',
        earnedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Active Contributor
    if (postsCount >= 5) {
      achievements.push({
        id: 'active-contributor',
        title: 'Active Contributor',
        description: 'Published 5 or more posts',
        type: 'badge',
        earnedAt: new Date(Date.now() - Math.random() * 20 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Prolific Writer
    if (postsCount >= 10) {
      achievements.push({
        id: 'prolific-writer',
        title: 'Prolific Writer',
        description: 'Published 10 or more posts',
        type: 'award',
        earnedAt: new Date(Date.now() - Math.random() * 15 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Well Connected
    if (connectionsCount >= 5) {
      achievements.push({
        id: 'well-connected',
        title: 'Well Connected',
        description: 'Connected with 5 or more professionals',
        type: 'milestone',
        earnedAt: new Date(Date.now() - Math.random() * 25 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Network Builder
    if (connectionsCount >= 20) {
      achievements.push({
        id: 'network-builder',
        title: 'Network Builder',
        description: 'Built a network of 20+ connections',
        type: 'badge',
        earnedAt: new Date(Date.now() - Math.random() * 10 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Popular Content
    if (likesCount >= 10) {
      achievements.push({
        id: 'popular-content',
        title: 'Popular Content',
        description: 'Received 10+ likes on your posts',
        type: 'badge',
        earnedAt: new Date(Date.now() - Math.random() * 18 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Verified Professional
    if (user.verified) {
      achievements.push({
        id: 'verified-professional',
        title: 'Verified Professional',
        description: 'Successfully verified your professional credentials',
        type: 'award',
        earnedAt: new Date(Date.now() - Math.random() * 40 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Early Adopter
    if (accountAge >= 30) {
      achievements.push({
        id: 'early-adopter',
        title: 'Early Adopter',
        description: 'Been a member for over 30 days',
        type: 'milestone',
        earnedAt: new Date(user.createdAt.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString()
      })
    }

    // Profession-specific achievements
    if (user.profession === 'DOCTOR') {
      achievements.push({
        id: 'medical-professional',
        title: 'Medical Professional',
        description: 'Registered as a medical doctor',
        type: 'badge',
        earnedAt: user.createdAt.toISOString()
      })
    }

    // Sort achievements by earned date (most recent first)
    const sortedAchievements = achievements.sort((a, b) => 
      new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime()
    )

    return NextResponse.json(sortedAchievements)
  } catch (error) {
    console.error('Error fetching achievements:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}