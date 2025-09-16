import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// POST /api/posts/[postId]/like - Toggle like on a post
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

    // Check if post exists
    const post = await prisma.post.findUnique({
      where: { id: postId }
    })

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    // Check if user already liked the post
    const existingLike = await prisma.like.findUnique({
      where: {
        postId_userId: {
          postId: postId,
          userId: session.user.id
        }
      }
    })

    let isLiked: boolean
    let likesCount: number

    if (existingLike) {
      // Unlike the post
      await prisma.like.delete({
        where: {
          id: existingLike.id
        }
      })
      isLiked = false
    } else {
      // Like the post
      const newLike = await prisma.like.create({
        data: {
          userId: session.user.id,
          postId: postId
        }
      })
      isLiked = true

      // Create notification for post like (only if not liking own post)
      if (post.authorId !== session.user.id) {
        const liker = await prisma.user.findUnique({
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

        if (liker && postAuthor) {
          await prisma.notification.create({
            data: {
              recipientEmail: postAuthor.email,
              senderId: liker.id,
              type: 'LIKE',
              title: 'Post Liked',
              message: `${liker.name} liked your post${liker.specialty ? ` • ${liker.specialty.name}` : ''}`,
              data: JSON.stringify({ postId, likeId: newLike.id }),
              read: false
            }
          })
        }
      }
    }

    // Get updated likes count
    const updatedPost = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        _count: {
          select: {
            likes: true
          }
        }
      }
    })

    likesCount = updatedPost?._count.likes || 0

    return NextResponse.json({ 
      isLiked, 
      likesCount 
    })
  } catch (error) {
    console.error('Error toggling like:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}