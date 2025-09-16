import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/connections - Get user's connections, suggestions, and requests
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') // 'connections', 'suggestions', 'requests'
    const search = searchParams.get('search') || ''
    const profession = searchParams.get('profession') || ''

    const userId = session.user.id

    if (type === 'connections') {
      // Get accepted connections
      const connections = await prisma.connection.findMany({
        where: {
          OR: [
            { senderId: userId, status: 'ACCEPTED' },
            { receiverId: userId, status: 'ACCEPTED' }
          ]
        },
        include: {
          sender: {
            include: {
              specialty: true
            }
          },
          receiver: {
            include: {
              specialty: true
            }
          }
        }
      })

      const formattedConnections = connections.map(conn => {
        const otherUser = conn.senderId === userId ? conn.receiver : conn.sender
        return {
          id: otherUser.id,
          name: otherUser.name || '',
          profession: otherUser.profession,
          specialty: otherUser.specialty?.name,
          institution: otherUser.institution,
          location: otherUser.location,
          image: otherUser.image,
          status: conn.status,
          mutualConnections: 0, // TODO: Calculate mutual connections
          connectedAt: conn.createdAt.toISOString()
        }
      })

      // Apply filters
      const filtered = formattedConnections.filter(conn => {
        const matchesSearch = !search || 
          conn.name.toLowerCase().includes(search.toLowerCase()) ||
          conn.specialty?.toLowerCase().includes(search.toLowerCase()) ||
          conn.institution?.toLowerCase().includes(search.toLowerCase())
        const matchesProfession = !profession || conn.profession === profession
        return matchesSearch && matchesProfession
      })

      return NextResponse.json(filtered)
    }

    if (type === 'suggestions') {
      // Get users who are not connected and not pending
      const existingConnections = await prisma.connection.findMany({
        where: {
          OR: [
            { senderId: userId },
            { receiverId: userId }
          ]
        },
        select: {
          senderId: true,
          receiverId: true
        }
      })

      const connectedUserIds = new Set([
        ...existingConnections.map(c => c.senderId),
        ...existingConnections.map(c => c.receiverId),
        userId // Exclude self
      ])

      const suggestions = await prisma.user.findMany({
        where: {
          id: {
            notIn: Array.from(connectedUserIds)
          }
        },
        include: {
          specialty: true
        },
        take: 20
      })

      const formattedSuggestions = suggestions.map(user => ({
        id: user.id,
        name: user.name || '',
        profession: user.profession,
        specialty: user.specialty?.name,
        institution: user.institution,
        location: user.location,
        image: user.image,
        status: 'PENDING' as const,
        mutualConnections: 0 // TODO: Calculate mutual connections
      }))

      // Apply filters
      const filtered = formattedSuggestions.filter(user => {
        const matchesSearch = !search || 
          user.name.toLowerCase().includes(search.toLowerCase()) ||
          user.specialty?.toLowerCase().includes(search.toLowerCase()) ||
          user.institution?.toLowerCase().includes(search.toLowerCase())
        const matchesProfession = !profession || user.profession === profession
        return matchesSearch && matchesProfession
      })

      return NextResponse.json(filtered)
    }

    if (type === 'requests') {
      // Get pending connection requests sent to this user
      const requests = await prisma.connection.findMany({
        where: {
          receiverId: userId,
          status: 'PENDING'
        },
        include: {
          sender: {
            include: {
              specialty: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      })

      const formattedRequests = requests.map(req => ({
        id: req.id,
        from: {
          id: req.sender.id,
          name: req.sender.name,
          profession: req.sender.profession,
          specialty: req.sender.specialty?.name,
          institution: req.sender.institution,
          image: req.sender.image
        },
        createdAt: req.createdAt.toISOString()
      }))

      return NextResponse.json(formattedRequests)
    }

    return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 })
  } catch (error) {
    console.error('Error fetching connections:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST /api/connections - Send a connection request
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { receiverId } = await request.json()
    const senderId = session.user.id

    if (!receiverId) {
      return NextResponse.json({ error: 'receiverId is required' }, { status: 400 })
    }

    if (senderId === receiverId) {
      return NextResponse.json({ error: 'Cannot connect to yourself' }, { status: 400 })
    }

    // Check if connection already exists
    const existingConnection = await prisma.connection.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId }
        ]
      }
    })

    if (existingConnection) {
      return NextResponse.json({ error: 'Connection already exists' }, { status: 400 })
    }

    // Create connection request
    const connection = await prisma.connection.create({
      data: {
        senderId,
        receiverId,
        status: 'PENDING'
      }
    })

    // Get sender info for notification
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

    // Get receiver email for notification
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { email: true }
    })

    // Create notification for connection request
    if (sender && receiver) {
      await prisma.notification.create({
        data: {
          recipientEmail: receiver.email,
          senderId: sender.id,
          type: 'CONNECTION',
          title: 'New Connection Request',
          message: `${sender.name} wants to connect with you${sender.specialty ? ` • ${sender.specialty.name}` : ''}`,
          data: JSON.stringify({ connectionId: connection.id }),
          read: false
        }
      })
    }

    return NextResponse.json({ success: true, connectionId: connection.id })
  } catch (error) {
    console.error('Error creating connection:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT /api/connections - Accept or decline a connection request
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { connectionId, action } = await request.json()
    const userId = session.user.id

    if (!connectionId || !action) {
      return NextResponse.json({ error: 'connectionId and action are required' }, { status: 400 })
    }

    if (!['accept', 'decline'].includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }

    // Find the connection request
    const connection = await prisma.connection.findFirst({
      where: {
        id: connectionId,
        receiverId: userId,
        status: 'PENDING'
      }
    })

    if (!connection) {
      return NextResponse.json({ error: 'Connection request not found' }, { status: 404 })
    }

    // Update connection status
    const updatedConnection = await prisma.connection.update({
      where: {
        id: connectionId
      },
      data: {
        status: action === 'accept' ? 'ACCEPTED' : 'DECLINED'
      }
    })

    // Get user info for notification
    const receiver = await prisma.user.findUnique({
      where: { id: userId },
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

    // Get sender email for notification
    const sender = await prisma.user.findUnique({
      where: { id: connection.senderId },
      select: { email: true }
    })

    // Create notification for connection response
    if (receiver && sender) {
      const title = action === 'accept' ? 'Connection Accepted' : 'Connection Declined'
      const message = action === 'accept' 
        ? `${receiver.name} accepted your connection request${receiver.specialty ? ` • ${receiver.specialty.name}` : ''}`
        : `${receiver.name} declined your connection request`

      await prisma.notification.create({
        data: {
          recipientEmail: sender.email,
          senderId: receiver.id,
          type: 'CONNECTION',
          title,
          message,
          data: JSON.stringify({ connectionId, action }),
          read: false
        }
      })
    }

    return NextResponse.json({ success: true, status: updatedConnection.status })
  } catch (error) {
    console.error('Error updating connection:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}