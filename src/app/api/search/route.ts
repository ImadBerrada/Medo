import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/search - Search for medical professionals
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('q') || ''
    const profession = searchParams.get('profession') || ''
    const specialty = searchParams.get('specialty') || ''
    const location = searchParams.get('location') || ''
    const institution = searchParams.get('institution') || ''
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const skip = (page - 1) * limit

    // Build search conditions
    const searchConditions: any = {
      AND: [
        // Exclude current user from results
        { id: { not: session.user.id } },
        // Only show users with complete profiles
        { name: { not: null } },
        { profession: { not: null } }
      ]
    }

    // Add text search across name, institution, and location
    if (query.trim()) {
      searchConditions.AND.push({
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { institution: { contains: query, mode: 'insensitive' } },
          { location: { contains: query, mode: 'insensitive' } },
          { bio: { contains: query, mode: 'insensitive' } }
        ]
      })
    }

    // Add profession filter
    if (profession) {
      searchConditions.AND.push({ profession })
    }

    // Add specialty filter
    if (specialty) {
      searchConditions.AND.push({
        specialty: {
          name: { contains: specialty, mode: 'insensitive' }
        }
      })
    }

    // Add location filter
    if (location) {
      searchConditions.AND.push({
        location: { contains: location, mode: 'insensitive' }
      })
    }

    // Add institution filter
    if (institution) {
      searchConditions.AND.push({
        institution: { contains: institution, mode: 'insensitive' }
      })
    }

    // Get current user's connections to show connection status
    const userConnections = await prisma.connection.findMany({
      where: {
        OR: [
          { senderId: session.user.id },
          { receiverId: session.user.id }
        ]
      },
      select: {
        senderId: true,
        receiverId: true,
        status: true
      }
    })

    const connectionMap = new Map()
    userConnections.forEach(conn => {
      const otherUserId = conn.senderId === session.user.id ? conn.receiverId : conn.senderId
      connectionMap.set(otherUserId, {
        status: conn.status,
        isRequester: conn.senderId === session.user.id
      })
    })

    // Search for users
    const users = await prisma.user.findMany({
      where: searchConditions,
      select: {
        id: true,
        name: true,
        profession: true,
        institution: true,
        location: true,
        bio: true,
        image: true,
        specialty: {
          select: {
            name: true
          }
        },
        _count: {
          select: {
            sentConnections: {
              where: { status: 'ACCEPTED' }
            },
            receivedConnections: {
              where: { status: 'ACCEPTED' }
            }
          }
        }
      },
      orderBy: [
        { name: 'asc' }
      ],
      skip,
      take: limit
    })

    // Transform results to include connection status and mutual connections count
    const transformedUsers = users.map(user => {
      const connectionInfo = connectionMap.get(user.id)
      const totalConnections = user._count.sentConnections + user._count.receivedConnections
      
      return {
        ...user,
        specialties: user.specialty ? [user.specialty.name] : [],
        connectionStatus: connectionInfo?.status || null,
        isConnectionRequester: connectionInfo?.isRequester || false,
        connectionsCount: totalConnections
      }
    })

    // Get total count for pagination
    const totalCount = await prisma.user.count({
      where: searchConditions
    })

    return NextResponse.json({
      users: transformedUsers,
      pagination: {
        page,
        limit,
        total: totalCount,
        pages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error searching users:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}