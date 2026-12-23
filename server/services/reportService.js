const mongoose = require('mongoose');
const Room = require('../models/Room');
const { AppError } = require('../utils/errors');
const { validateDateParam } = require('../utils/validators');
const { countDaysInclusive, SLOTS_PER_DAY } = require('../utils/istTime');

async function getUsageReport(organisationId, from, to) {
  const validFrom = validateDateParam(from, 'from date');
  const validTo = validateDateParam(to, 'to date');

  if (validFrom > validTo) {
    throw new AppError(400, 'Start date (from) cannot be after end date (to)');
  }

  const totalDays = countDaysInclusive(validFrom, validTo);
  const totalAvailableSlots = totalDays * SLOTS_PER_DAY;
  const orgObjectId = new mongoose.Types.ObjectId(organisationId);

  const report = await Room.aggregate([
    {
      $match: {
        organisationId: orgObjectId,
      },
    },
    {
      $lookup: {
        from: 'bookings',
        let: { currentRoomId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$roomId', '$$currentRoomId'] },
                  { $eq: ['$organisationId', orgObjectId] },
                  { $eq: ['$status', 'active'] },
                  { $gte: ['$date', validFrom] },
                  { $lte: ['$date', validTo] },
                ],
              },
            },
          },
          { $count: 'count' },
        ],
        as: 'bookingStats',
      },
    },
    {
      $addFields: {
        bookedSlots: {
          $ifNull: [{ $arrayElemAt: ['$bookingStats.count', 0] }, 0],
        },
      },
    },
    {
      $project: {
        _id: 0,
        roomId: { $toString: '$_id' },
        roomName: '$name',
        bookedSlots: 1,
        utilisation: {
          $round: [
            {
              $multiply: [
                { $divide: ['$bookedSlots', totalAvailableSlots] },
                100,
              ],
            },
            1,
          ],
        },
      },
    },
    {
      $sort: {
        bookedSlots: -1,
        roomName: 1,
      },
    },
  ]);

  return report;
}

module.exports = { getUsageReport };
