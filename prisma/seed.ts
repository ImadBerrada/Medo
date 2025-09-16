import { PrismaClient } from '@/generated/prisma'

const prisma = new PrismaClient()

async function main() {
  // Create medical specialties
  const specialties = [
    { name: 'General Medicine', description: 'General medical practice' },
    { name: 'Cardiology', description: 'Heart and cardiovascular system' },
    { name: 'Neurology', description: 'Nervous system disorders' },
    { name: 'Pediatrics', description: 'Medical care of infants, children, and adolescents' },
    { name: 'Surgery', description: 'Surgical procedures and operations' },
    { name: 'Psychiatry', description: 'Mental health and psychiatric disorders' },
    { name: 'Dermatology', description: 'Skin, hair, and nail conditions' },
    { name: 'Orthopedics', description: 'Musculoskeletal system' },
    { name: 'Emergency Medicine', description: 'Emergency and urgent care' },
    { name: 'Radiology', description: 'Medical imaging and diagnostics' }
  ]

  for (const specialty of specialties) {
    await prisma.medicalSpecialty.upsert({
      where: { name: specialty.name },
      update: {},
      create: specialty
    })
  }

  console.log('Database seeded successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })