import Task from "../models/taskModel.js";

//Create A New Task
export const createTask = async (req, res) => {
  try {
    const { title, description, priority, dueDate, completed } = req.body;
    const task = new Task({
      title,
      description,
      priority,
      dueDate,
      completed: completed === "Yes" || completed === true,
      owner: req.user._id,
    });

    const savedTask = await task.save();
    res.status(201).json({ success: true, task: savedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//Get All Tasks For Logged In User
export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ owner: req.user._id }).sort({
      createAt: -1,
    });
    res.json({ success: true, tasks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//Get A Single Task By ID(Must Belong To Logged In User)
export const getTaskById = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!task) {
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });
    }
    res.json({ success: true, task });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//Update A Task By ID(Must Belong To Logged In User)
export const updateTask = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.completed !== undefined) {
      data.completed = data.completed === "Yes" || data.completed === true;
    }

    const updatedTask = await Task.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      data,
      { new: true, runValidators: true }
    );

    if (!updatedTask) {
      return res
        .status(404)
        .json({ success: false, message: "Task not yours" });
    }
    res.json({ success: true, task: updatedTask });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

//Delete A Task By ID(Must Belong To Logged In User)
export const deleteTask = async (req, res) => {
    try {
        const deletedTask = await Task.findOneAndDelete({_id: req.params.id, owner: req.user._id});

        if (!deletedTask) {
            return res.status(404).json({success: false, message: "Task not yours"});
        }
        res.json({success: true, message: "Task deleted successfully"});
    } catch (error) {
        res.status(500).json({success: false, message: error.message});
    }
};