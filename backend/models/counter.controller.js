/** @type {import('mongoose').Model} */
const Counter = require("../models/counter.model");

async function createSingleCounter(req, res) {
  try {
    const newCounter = await Counter.create(req.body);

    res.status(200).json({
      success: true,
      message: "Counter created successfully",
      data: newCounter,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function deleteCounterById(req, res) {
  try {
    const deletedCounter = await Counter.findByIdAndDelete(id);

    if (!deletedCounter) {
      return res
        .status(404)
        .json({ success: false, message: "Counter not found." });
    }

    res.status(200).json({
      sucess: true,
      message: "Counter deleted successfully",
      data: deletedCounter,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}
