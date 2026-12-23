const roomService = require('../services/roomService');

async function listRooms(req, res, next) {
  try {
    const rooms = await roomService.getRoomsForOrganisation(
      req.user.organisationId
    );
    res.status(200).json(rooms);
  } catch (err) {
    next(err);
  }
}

module.exports = { listRooms };
