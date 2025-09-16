import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/profile/activities - Get user recent activities
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const userId = session.user.id
    const activities: Array<{
      id: string
      type: string
      description: string
      createdAt: string
    }> = []

    // Get recent posts
    const recentPosts = await prisma.post.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: {
        id: true,
        content: true,
        createdAt: true
      }
    })

    // Add post activities
    recentPosts.forEach(post => {
      activities.push({
        id: `post-${post.id}`,
        type: 'post',
        description: `Published a new post: "${post.content.substring(0, 50)}${post.content.length > 50 ? '...' : ''}"`,
        createdAt: post.createdAt.toISOString()
      })
    })

    // Get recent connections
    const recentConnections = await prisma.connection.findMany({
      where: {
        OR: [
          { senderId: userId, status: 'ACCEPTED' },
          { receiverId: userId, status: 'ACCEPTED' }
        ]
      },
      orderBy: { updatedAt: 'desc' },
      take: 5,
      include: {
        sender: {
          select: { name: true }
        },
        receiver: {
          select: { name: true }
        }
      }
    })

    // Add connection activities
    recentConnections.forEach(connection => {
      const otherUser = connection.senderId === userId ? connection.receiver : connection.sender
      activities.push({
        id: `connection-${connection.id}`,
        type: 'connection',
        description: `Connected with ${otherUser.name}`,
        createdAt: connection.updatedAt.toISOString()
      })
    })

    // Get recent comments
    const recentComments = await prisma.comment.findMany({
      where: { authorId: userId },
      orderBy: { createdAt: 'desc' },
      take: 3,
      include: {
        post: {
          select: {
            content: true,
            author: {
              select: { name: true }
            }
          }
        }
      }
    })

    // Add comment activities
    recentComments.forEach(comment => {
      activities.push({
        id: `comment-${comment.id}`,
        type: 'comment',
        description: `Commented on ${comment.post.author.name}'s post`,
        createdAt: comment.createdAt.toISOString()
      })
    })

    // Sort activities by date and limit to 10 most recent
    const sortedActivities = activities
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 10)

    return NextResponse.json(sortedActivities)
  } catch (error) {
    console.error('Error fetching activities:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}