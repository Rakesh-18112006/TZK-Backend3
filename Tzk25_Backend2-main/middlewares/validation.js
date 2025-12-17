import Event from '../models/eventModel.js';
import Workshop from '../models/Workshop.js';

// Prevent duplicate event names
export const checkDuplicateEventName = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) {
      return next();
    }

    const existingEvent = await Event.findOne({ name });
    if (existingEvent) {
      return res.status(400).json({
        success: false,
        message: 'Event with this name already exists'
      });
    }
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error checking event name',
      error: error.message
    });
  }
};

// Prevent duplicate workshop names
export const checkDuplicateWorkshopName = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name) {
      return next();
    }

    const existingWorkshop = await Workshop.findOne({ name });
    if (existingWorkshop) {
      return res.status(400).json({
        success: false,
        message: 'Workshop with this name already exists'
      });
    }
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Error checking workshop name',
      error: error.message
    });
  }
};

