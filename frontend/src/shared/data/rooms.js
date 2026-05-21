import budgetRoom from '../../assets/20260510_175554.jpg'
import budgetRoomAlt from '../../assets/20260510_175544.jpg'
import standardRoom from '../../assets/20260510_180143.jpg'
import standardRoomAlt from '../../assets/20260510_182730.jpg'
import doubleRoom from '../../assets/20260510_175839.jpg'
import doubleRoomAlt from '../../assets/20260510_175932.jpg'
import tripleRoom from '../../assets/20260510_182945.jpg'
import tripleRoomAlt from '../../assets/20260510_183044.jpg'
import groupRoom from '../../assets/20260510_175937.jpg'
import groupRoomAlt from '../../assets/20260510_175929.jpg'

export const roomTypes = [
  {
    id: 'budget-single',
    name: 'Budget Single',
    count: 4,
    price: 799,
    minGuests: 1,
    capacity: 2,
    capacityText: 'For 1 or 2 people',
    bedText: '1 single bed',
    image: budgetRoom,
    gallery: [budgetRoom, budgetRoomAlt],
    summary: 'Clean private room for a short budget stay, ideal for one guest.',
  },
  {
    id: 'standard-single',
    name: 'Standard Single',
    count: 4,
    price: 1499,
    minGuests: 1,
    capacity: 2,
    capacityText: 'For 1 or 2 people',
    bedText: '1 wider single bed',
    image: standardRoom,
    gallery: [standardRoom, standardRoomAlt],
    summary: 'Comfortable single room with a private toilet and fan for a quieter stay.',
  },
  {
    id: 'double-bed',
    name: 'Double Bed',
    count: 7,
    price: 1399,
    minGuests: 2,
    capacity: 4,
    capacityText: 'For 2, 3 or 4 people',
    bedText: '1 double bed',
    image: doubleRoom,
    gallery: [doubleRoom, doubleRoomAlt],
    summary: 'Practical double room for couples, families, or two guests traveling together.',
  },
  {
    id: 'three-bed',
    name: '3 Bed Room',
    count: 1,
    price: 1599,
    minGuests: 3,
    capacity: 4,
    capacityText: 'For 3 or 4 people',
    bedText: '3 beds',
    image: tripleRoom,
    gallery: [tripleRoom, tripleRoomAlt],
    summary: 'Convenient room for a small group that wants to stay together.',
  },
  {
    id: 'eight-bed',
    name: '8 Bed Room',
    count: 1,
    price: 2000,
    minGuests: 5,
    capacity: 8,
    capacityText: 'For 5 to 8 people',
    bedText: 'Up to 8 beds',
    image: groupRoom,
    gallery: [groupRoom, groupRoomAlt],
    summary: 'Budget-friendly group room for larger travel groups and transit stays.',
  },
]

export const sharedRoomFacilities = [
  'Private toilet in every room',
  'Fan in every room',
  'Free room cleaning',
]

export const totalRoomCount = roomTypes.reduce((total, room) => total + room.count, 0)
