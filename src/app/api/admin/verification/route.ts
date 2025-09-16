import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin (you can implement your own admin check logic)
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    // Fetch all verification requests with user details
    const verificationRequests = await prisma.user.findMany({
      where: {
        verificationStatus: {
          in: ['PENDING', 'APPROVED', 'REJECTED']
        }
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        verificationStatus: true,
        verificationData: true,
        verificationSubmittedAt: true,
        verificationApprovedAt: true,
        verificationRejectedAt: true,
        verificationNotes: true,
        verificationReviewedBy: true
      },
      orderBy: {
        verificationSubmittedAt: 'desc'
      }
    })

    // Transform the data to match the expected format
    const formattedRequests = verificationRequests.map(user => ({
      id: user.id,
      userId: user.id,
      status: user.verificationStatus,
      ...(user.verificationData ? JSON.parse(user.verificationData as string) : {}),
      submittedAt: user.verificationSubmittedAt?.toISOString(),
      reviewedAt: user.verificationApprovedAt?.toISOString() || user.verificationRejectedAt?.toISOString(),
      reviewedBy: user.verificationReviewedBy,
      notes: user.verificationNotes,
      user: {
        name: user.name || '',
        email: user.email,
        image: user.image
      }
    }))

    return NextResponse.json(formattedRequests)
  } catch (error) {
    console.error('Error fetching verification requests:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}