import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        specialty: true,
        _count: {
          select: {
            sentConnections: {
              where: { status: 'ACCEPTED' }
            },
            receivedConnections: {
              where: { status: 'ACCEPTED' }
            },
            posts: true
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Calculate total connections and articles count
    const connectionsCount = user._count.sentConnections + user._count.receivedConnections
    const articlesCount = await prisma.post.count({
      where: {
        authorId: user.id,
        content: {
          contains: 'article' // Simple heuristic for articles
        }
      }
    })

    // Transform the user data to match the frontend interface
    const profile = {
      id: user.id,
      name: user.name,
      email: user.email,
      profession: user.profession,
      specialty: user.specialty?.name,
      specialtyId: user.specialtyId,
      institution: user.institution,
      licenseNumber: user.licenseNumber,
      bio: user.bio,
      location: user.location,
      phone: user.phone,
      website: user.website,
      yearsOfExperience: user.yearsOfExperience,
      verified: user.verified,
      createdAt: user.createdAt.toISOString(),
      image: user.image,
      _count: {
        connections: connectionsCount,
        posts: user._count.posts,
        articles: articlesCount
      }
    }

    return NextResponse.json(profile)
  } catch (error) {
    console.error('Error fetching profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const data = await request.json()
    const {
      name,
      bio,
      location,
      phone,
      website,
      institution,
      yearsOfExperience,
      specialtyId,
      image
    } = data

    // Validate specialtyId if provided
    if (specialtyId) {
      const specialty = await prisma.medicalSpecialty.findUnique({
        where: { id: specialtyId }
      })
      
      if (!specialty) {
        return NextResponse.json(
          { error: 'Invalid specialty selected' },
          { status: 400 }
        )
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        name,
        bio,
        location,
        phone,
        website,
        institution,
        yearsOfExperience: yearsOfExperience ? parseInt(yearsOfExperience) : null,
        specialtyId: specialtyId || null,
        image: image || null
      },
      include: {
        specialty: true
      }
    })

    // Transform the updated user data
    const profile = {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      profession: updatedUser.profession,
      specialty: updatedUser.specialty?.name,
      specialtyId: updatedUser.specialtyId,
      institution: updatedUser.institution,
      licenseNumber: updatedUser.licenseNumber,
      bio: updatedUser.bio,
      location: updatedUser.location,
      phone: updatedUser.phone,
      website: updatedUser.website,
      yearsOfExperience: updatedUser.yearsOfExperience,
      verified: updatedUser.verified,
      createdAt: updatedUser.createdAt.toISOString(),
      image: updatedUser.image
    }

    return NextResponse.json(profile)
  } catch (error) {
    console.error('Error updating profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}