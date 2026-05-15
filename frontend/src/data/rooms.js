import budgetRoom from '../assets/20260510_175554.jpg'
import budgetRoomAlt from '../assets/20260510_175544.jpg'
import standardRoom from '../assets/20260510_180149.jpg'
import standardRoomAlt from '../assets/20260510_182730.jpg'
import doubleRoom from '../assets/20260510_175839.jpg'
import doubleRoomAlt from '../assets/20260510_175932.jpg'
import tripleRoom from '../assets/20260510_182945.jpg'
import tripleRoomAlt from '../assets/20260510_183044.jpg'
import groupRoom from '../assets/20260510_175937.jpg'
import groupRoomAlt from '../assets/20260510_175929.jpg'

export const roomTypes = [
  {
    id: 'budget-single',
    name: 'Budget Single',
    count: 4,
    price: 799,
    capacity: 1,
    bedText: '1 single bed',
    image: budgetRoom,
    gallery: [budgetRoom, budgetRoomAlt],
    summary: 'Lowest price room for one guest who needs a clean private room for the night.',
  },
  {
    id: 'standard-single',
    name: 'Standard Single',
    count: 4,
    price: 1499,
    capacity: 1,
    bedText: '1 wider single bed',
    image: standardRoom,
    gallery: [standardRoom, standardRoomAlt],
    summary: 'More comfortable single room for one guest, with a private toilet and fan.',
  },
  {
    id: 'double-bed',
    name: 'Double Bed',
    count: 7,
    price: 1399,
    capacity: 2,
    bedText: '1 double bed',
    image: doubleRoom,
    gallery: [doubleRoom, doubleRoomAlt],
    summary: 'Simple double room for two guests, families, or couples on a budget.',
  },
  {
    id: 'three-bed',
    name: '3 Bed Room',
    count: 1,
    price: 1599,
    capacity: 3,
    bedText: '3 beds',
    image: tripleRoom,
    gallery: [tripleRoom, tripleRoomAlt],
    summary: 'Useful room for a small group who want to stay together.',
  },
  {
    id: 'eight-bed',
    name: '8 Bed Room',
    count: 1,
    price: 2000,
    capacity: 8,
    bedText: 'Up to 8 beds',
    image: groupRoom,
    gallery: [groupRoom, groupRoomAlt],
    summary: 'Budget group room for larger travel groups and transit stays.',
  },
]

export const sharedRoomFacilities = [
  'Private toilet in every room',
  'Fan in every room',
  'Free room cleaning',
]

export const totalRoomCount = roomTypes.reduce((total, room) => total + room.count, 0)
