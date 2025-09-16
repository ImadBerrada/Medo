import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/user/stats - Get user statistics for dashboard
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id

    // Get user's posts count
    const postsCount = await prisma.post.count({
      where: { authorId: userId }
    })

    // Get user's connections count (accepted connections)
    const connectionsCount = await prisma.connection.count({
      where: {
        OR: [
          { senderId: userId, status: 'ACCEPTED' },
          { receiverId: userId, status: 'ACCEPTED' }
        ]
      }
    })

    // Get followers count (people who connected to this user)
    const followersCount = await prisma.connection.count({
      where: {
        receiverId: userId,
        status: 'ACCEPTED'
      }
    })

    // Get total likes on user's posts
    const totalLikes = await prisma.like.count({
      where: {
        post: {
          authorId: userId
        }
      }
    })

    // Get post impressions (total views/interactions)
    const postImpressions = await prisma.post.aggregate({
      where: { authorId: userId },
      _count: {
        id: true
      }
    })

    // Calculate estimated impressions (likes * 10 + comments * 5)
    const userPosts = await prisma.post.findMany({
      where: { authorId: userId },
      include: {
        _count: {
          select: {
            likes: true,
            comments: true
          }
        }
      }
    })

    const estimatedImpressions = userPosts.reduce((total, post) => {
      return total + (post._count.likes * 10) + (post._count.comments * 5)
    }, 0)

    return NextResponse.json({
      postsCount,
      connectionsCount,
      followersCount,
      totalLikes,
      postImpressions: estimatedImpressions || 0,
      profileViews: Math.floor(Math.random() * 500) + 100 // Placeholder for now
    })
  } catch (error) {
    console.error('Error fetching user stats:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}