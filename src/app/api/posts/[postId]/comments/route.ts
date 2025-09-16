import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/posts/[postId]/comments - Get comments for a post
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { postId } = await params
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    // Check if post exists
    const post = await prisma.post.findUnique({
      where: { id: postId }
    })

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    const comments = await prisma.comment.findMany({
      where: {
        postId: postId
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            profession: true,
            image: true
          }
        }
      },
      orderBy: {
        createdAt: 'asc'
      },
      skip,
      take: limit
    })

    return NextResponse.json(comments)
  } catch (error) {
    console.error('Error fetching comments:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/posts/[postId]/comments - Add a comment to a post
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ postId: string }> }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { postId } = await params
    const { content } = await request.json()

    if (!content?.trim()) {
      return NextResponse.json({ error: 'Comment content is required' }, { status: 400 })
    }

    // Check if post exists
    const post = await prisma.post.findUnique({
      where: { id: postId }
    })

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    const comment = await prisma.comment.create({
      data: {
        content: content.trim(),
        authorId: session.user.id,
        postId: postId
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            profession: true,
            image: true
          }
        }
      }
    })

    // Create notification for comment (only if not commenting on own post)
    if (post.authorId !== session.user.id) {
      const commenter = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { 
          id: true,
          name: true, 
          email: true, 
          specialty: {
            select: {
              name: true
            }
          }
        }
      })

      const postAuthor = await prisma.user.findUnique({
        where: { id: post.authorId },
        select: { email: true }
      })

      if (commenter && postAuthor) {
        await prisma.notification.create({
          data: {
            recipientEmail: postAuthor.email,
            senderId: commenter.id,
            type: 'COMMENT',
            title: 'New Comment',
            message: `${commenter.name} commented on your post${commenter.specialty ? ` • ${commenter.specialty.name}` : ''}`,
            data: JSON.stringify({ postId, commentId: comment.id }),
            read: false
          }
        })
      }
    }

    return NextResponse.json(comment)
  } catch (error) {
    console.error('Error creating comment:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}