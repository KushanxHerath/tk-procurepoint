/** @type {import('mongoose').Model} */
const Counter = require("../models/counter.model");

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */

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

async function deleteSingleCounterById(req, res) {
  try {
    const { name } = req.params;
    const deletedCounter = await Counter.findOneAndDelete({ name });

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

module.exports = { createSingleCounter, deleteSingleCounterById };
