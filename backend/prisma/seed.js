const bcrypt = require('bcryptjs'); // or 'bcrypt', depending on what's installed
require('dotenv').config();
const logger = require('../src/utils/logger');
const { prisma, pool } = require('../src/db');

const roomTypes = [
    {
        id: 'budget-single',
        name: 'Budget Single',
        totalRooms: 4,
        price: 799,
        minGuests: 1,
        capacity: 2,
        capacityText: 'For 1 or 2 people',
        bedText: '1 single bed',
        sortOrder: 1,
    },
    {
        id: 'standard-single',
        name: 'Standard Single',
        totalRooms: 4,
        price: 1499,
        minGuests: 1,
        capacity: 2,
        capacityText: 'For 1 or 2 people',
        bedText: '1 wider single bed',
        sortOrder: 2,
    },
    {
        id: 'double-bed',
        name: 'Double Bed',
        totalRooms: 7,
        price: 1399,
        minGuests: 2,
        capacity: 4,
        capacityText: 'For 2, 3 or 4 people',
        bedText: '1 double bed',
        sortOrder: 3,
    },
    {
        id: 'three-bed',
        name: '3 Bed Room',
        totalRooms: 1,
        price: 1599,
        minGuests: 3,
        capacity: 4,
        capacityText: 'For 3 or 4 people',
        bedText: '3 beds',
        sortOrder: 4,
    },
    {
        id: 'eight-bed',
        name: '8 Bed Room',
        totalRooms: 1,
        price: 2000,
        minGuests: 5,
        capacity: 8,
        capacityText: 'For 5 to 8 people',
        bedText: 'Up to 8 beds',
        sortOrder: 5,
    },
];

async function main() {
    const admin = [
        // Define your two admin accounts here
        { email: 'sachin0316@gmail.com', password: '1928374650@Asd'},
        { email: 'khatrisachin231@gmail.com', password: "Ninja_hattori@1"}
    ];

    logger.info('Start seeding...');

    for (const adminData of admin) {
        // Hash the password securely
        const hashedPassword = await bcrypt.hash(adminData.password, 10);

        //Upsert checks if the email exitst. if yes, it skips. If no, it creates it.
        const admin = await prisma.admin.upsert({
            where: { email: adminData.email },
            update: {},
            create: {
                email: adminData.email,
                password: hashedPassword,
            },
        });
        logger.info(`Admin seeded successfully: ${admin.email}`);
    }

    for (const room of roomTypes) {
        await prisma.roomType.upsert({
            where: { id: room.id },
            update: room,
            create: room,
        });
        logger.info(`Room type seeded successfully: ${room.name}`);
    }

    logger.info('Seeding finished.')
}

main()
.catch((e) => {
    console.error(e);
    process.exit(1);
})
.finally(async () => {
    await prisma.$disconnect();
    await pool.end();
});

