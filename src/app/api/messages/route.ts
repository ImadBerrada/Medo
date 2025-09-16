import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/messages - Get conversations or messages for a specific conversation
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const conversationWith = searchParams.get('with') // Get messages with specific user
    const search = searchParams.get('search') || ''
    const userId = session.user.id

    if (conversationWith) {
      // Get messages between current user and specific user
      const messages = await prisma.message.findMany({
        where: {
          OR: [
            { senderId: userId, receiverId: conversationWith },
            { senderId: conversationWith, receiverId: userId }
          ]
        },
        orderBy: {
          createdAt: 'asc'
        }
      })

      // Mark messages as read
      await prisma.message.updateMany({
        where: {
          senderId: conversationWith,
          receiverId: userId,
          read: false
        },
        data: {
          read: true
        }
      })

      return NextResponse.json(messages)
    }

    // Get all conversations (users who have exchanged messages)
    const conversations = await prisma.$queryRaw`
      SELECT DISTINCT
        CASE 
          WHEN m."senderId" = ${userId} THEN m."receiverId"
          ELSE m."senderId"
        END as "participantId",
        u.id,
        u.name,
        u.profession,
        u.image,
        s.name as specialty,
        (
          SELECT content 
          FROM "Message" m2 
          WHERE (m2."senderId" = ${userId} AND m2."receiverId" = u.id) 
             OR (m2."senderId" = u.id AND m2."receiverId" = ${userId})
          ORDER BY m2."createdAt" DESC 
          LIMIT 1
        ) as "lastMessageContent",
        (
          SELECT "createdAt" 
          FROM "Message" m2 
          WHERE (m2."senderId" = ${userId} AND m2."receiverId" = u.id) 
             OR (m2."senderId" = u.id AND m2."receiverId" = ${userId})
          ORDER BY m2."createdAt" DESC 
          LIMIT 1
        ) as "lastMessageTime",
        (
          SELECT "senderId" 
          FROM "Message" m2 
          WHERE (m2."senderId" = ${userId} AND m2."receiverId" = u.id) 
             OR (m2."senderId" = u.id AND m2."receiverId" = ${userId})
          ORDER BY m2."createdAt" DESC 
          LIMIT 1
        ) as "lastMessageSenderId",
        (
          SELECT COUNT(*) 
          FROM "Message" m2 
          WHERE m2."senderId" = u.id 
            AND m2."receiverId" = ${userId} 
            AND m2.read = false
        ) as "unreadCount"
      FROM "Message" m
      JOIN "User" u ON (u.id = m."senderId" OR u.id = m."receiverId") AND u.id != ${userId}
      LEFT JOIN "MedicalSpecialty" s ON u."specialtyId" = s.id
      WHERE m."senderId" = ${userId} OR m."receiverId" = ${userId}
      ORDER BY "lastMessageTime" DESC
    `

    interface ConversationResult {
      participantId: string;
      id: string;
      name: string | null;
      profession: string | null;
      specialty: string | null;
      image: string | null;
      lastMessageTime: Date;
      lastMessageContent: string | null;
      lastMessageSenderId: string | null;
      unreadCount: string;
    }

    const formattedConversations = (conversations as ConversationResult[]).map(conv => ({
      id: conv.participantId,
      participant: {
        id: conv.id,
        name: conv.name || 'Unknown User',
        profession: conv.profession,
        specialty: conv.specialty,
        image: conv.image,
        isOnline: false // TODO: Implement online status
      },
      lastMessage: conv.lastMessageContent ? {
        content: conv.lastMessageContent,
        createdAt: conv.lastMessageTime,
        senderId: conv.lastMessageSenderId
      } : undefined,
      unreadCount: parseInt(conv.unreadCount as string) || 0
    }))

    // Apply search filter
    const filtered = formattedConversations.filter(conv => {
      if (!search) return true
      return conv.participant.name.toLowerCase().includes(search.toLowerCase()) ||
             conv.participant.specialty?.toLowerCase().includes(search.toLowerCase())
    })

    return NextResponse.json(filtered)
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/messages - Send a new message
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { receiverId, content } = await request.json()
    const senderId = session.user.id

    if (!receiverId || !content) {
      return NextResponse.json({ error: 'receiverId and content are required' }, { status: 400 })
    }

    if (senderId === receiverId) {
      return NextResponse.json({ error: 'Cannot send message to yourself' }, { status: 400 })
    }

    // Check if users are connected
    const connection = await prisma.connection.findFirst({
      where: {
        OR: [
          { senderId, receiverId, status: 'ACCEPTED' },
          { senderId: receiverId, receiverId: senderId, status: 'ACCEPTED' }
        ]
      }
    })

    if (!connection) {
      return NextResponse.json({ error: 'You can only message connected users' }, { status: 403 })
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        content: content.trim(),
        senderId,
        receiverId
      }
    })

    // Get sender and receiver info for notification
    const sender = await prisma.user.findUnique({
      where: { id: senderId },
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

    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { email: true }
    })

    // Create notification for new message
    if (sender && receiver) {
      await prisma.notification.create({
        data: {
          recipientEmail: receiver.email,
          senderId: sender.id,
          type: 'MESSAGE',
          title: 'New Message',
          message: `${sender.name} sent you a message${sender.specialty ? ` • ${sender.specialty.name}` : ''}`,
          data: JSON.stringify({ messageId: message.id }),
          read: false
        }
      })
    }

    return NextResponse.json(message)
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT /api/messages - Mark messages as read
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { senderId } = await request.json()
    const receiverId = session.user.id

    if (!senderId) {
      return NextResponse.json({ error: 'senderId is required' }, { status: 400 })
    }

    // Mark all messages from sender as read
    await prisma.message.updateMany({
      where: {
        senderId,
        receiverId,
        read: false
      },
      data: {
        read: true
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error marking messages as read:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}