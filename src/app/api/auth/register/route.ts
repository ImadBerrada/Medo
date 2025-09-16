import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { MedicalProfession } from '@/generated/prisma'

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, profession, specialtyId, licenseNumber, institution } = await request.json()

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    }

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

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user
    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        profession: profession as MedicalProfession,
        specialtyId: specialtyId || null,
        licenseNumber,
        institution
      }
    })

    // Remove password from response
    const { password: _, ...userWithoutPassword } = user

    return NextResponse.json(
      { message: 'User created successfully', user: userWithoutPassword },
      { status: 201 }
    )
  } catch (error) {
    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}