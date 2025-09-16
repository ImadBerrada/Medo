import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// GET /api/verification - Get user's verification status and requests
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        verificationStatus: true,
        verificationSubmittedAt: true,
        verificationApprovedAt: true,
        verificationRejectedAt: true,
        verificationNotes: true
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    return NextResponse.json({
      status: user.verificationStatus || 'UNVERIFIED',
      submittedAt: user.verificationSubmittedAt,
      approvedAt: user.verificationApprovedAt,
      rejectedAt: user.verificationRejectedAt,
      notes: user.verificationNotes
    })
  } catch (error) {
    console.error('Error fetching verification status:', error)
    return NextResponse.json(
      { error: 'Failed to fetch verification status' },
      { status: 500 }
    )
  }
}

// POST /api/verification - Submit verification request
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const {
      licenseNumber,
      licenseState,
      licenseExpiry,
      medicalSchool,
      graduationYear,
      residencyProgram,
      boardCertifications,
      currentInstitution,
      institutionAddress,
      professionalReferences,
      additionalDocuments
    } = await request.json()

    if (!licenseNumber || !licenseState || !medicalSchool || !graduationYear) {
      return NextResponse.json(
        { error: 'Required fields: licenseNumber, licenseState, medicalSchool, graduationYear' },
        { status: 400 }
      )
    }

    // Check if user already has a pending or approved verification
    const existingUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { verificationStatus: true }
    })

    if (existingUser?.verificationStatus === 'PENDING') {
      return NextResponse.json(
        { error: 'Verification request already pending' },
        { status: 400 }
      )
    }

    if (existingUser?.verificationStatus === 'APPROVED') {
      return NextResponse.json(
        { error: 'User already verified' },
        { status: 400 }
      )
    }

    // Update user with verification data
    const verification = await prisma.user.update({
      where: { id: session.user.id },
      data: {
        licenseNumber,
        verificationStatus: 'PENDING',
        verificationData: JSON.stringify({ 
          licenseState, 
          licenseExpiry: licenseExpiry ? new Date(licenseExpiry) : null,
          medicalSchool,
          graduationYear: parseInt(graduationYear),
          residencyProgram,
          boardCertifications: boardCertifications || [],
          currentInstitution,
          institutionAddress,
          professionalReferences: professionalReferences || [],
          additionalDocuments: additionalDocuments || []
        }),
        verificationSubmittedAt: new Date()
      }
    })



    return NextResponse.json({
      message: 'Verification request submitted successfully',
      verificationId: verification.id,
      status: 'PENDING'
    }, { status: 201 })
  } catch (error) {
    console.error('Error submitting verification request:', error)
    return NextResponse.json(
      { error: 'Failed to submit verification request' },
      { status: 500 }
    )
  }
}

// PUT /api/verification - Update verification status (admin only)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin (you can implement your own admin check logic)
    const adminUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    })

    if (adminUser?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const { userId, status, notes } = await request.json()

    if (!userId || !status) {
      return NextResponse.json(
        { error: 'userId and status are required' },
        { status: 400 }
      )
    }

    if (!['VERIFIED', 'REJECTED'].includes(status)) {
      return NextResponse.json(
        { error: 'Status must be VERIFIED or REJECTED' },
        { status: 400 }
      )
    }

    // Update user verification status
    const updateData: any = {
      verificationStatus: status,
      verificationNotes: notes
    }

    if (status === 'VERIFIED') {
      updateData.verificationApprovedAt = new Date()
    } else if (status === 'REJECTED') {
      updateData.verificationRejectedAt = new Date()
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        verificationStatus: true
      }
    })

    // Update user verification status
    await prisma.user.update({
      where: {
        id: userId
      },
      data: {
        verificationStatus: status === 'VERIFIED' ? 'APPROVED' : 'REJECTED',
        verificationApprovedAt: status === 'VERIFIED' ? new Date() : null,
        verificationRejectedAt: status === 'REJECTED' ? new Date() : null,
        verificationReviewedBy: session.user.id,
        verificationNotes: notes
      }
    })

    // Create notification for verification result
    if (updatedUser) {
      const title = status === 'VERIFIED' ? 'Verification Approved' : 'Verification Rejected'
      const message = status === 'VERIFIED'
        ? 'Congratulations! Your medical credentials have been verified.'
        : `Your verification request has been rejected. ${notes ? `Reason: ${notes}` : ''}`

      await prisma.notification.create({
        data: {
          recipientEmail: updatedUser.email,
          senderId: session.user.id,
          type: 'VERIFICATION',
          title,
          message,
          data: JSON.stringify({ userId, status, notes }),
          read: false
        }
      })
    }

    return NextResponse.json({
      message: `User verification ${status.toLowerCase()} successfully`,
      user: updatedUser
    })
  } catch (error) {
    console.error('Error updating verification status:', error)
    return NextResponse.json(
      { error: 'Failed to update verification status' },
      { status: 500 }
    )
  }
}