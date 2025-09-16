const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkSpecialties() {
  try {
    const specialties = await prisma.medicalSpecialty.findMany();
    console.log('Medical Specialties in database:');
    console.log(JSON.stringify(specialties, null, 2));
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkSpecialties();