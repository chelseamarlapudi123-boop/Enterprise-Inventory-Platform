const Branch = require("../models/Branch");
const User = require("../models/User");

const validateAndLoadManager = async (managerId, currentBranchId = null) => {
  const manager = await User.findById(managerId);
  if (!manager) {
    return { error: "Manager user not found" };
  }
  if (manager.role !== "manager") {
    return { error: "Assigned user must have role manager" };
  }
  if (manager.branch && String(manager.branch) !== String(currentBranchId)) {
    return { error: "Manager already belongs to another branch" };
  }

  const existingBranch = await Branch.findOne({ manager: manager._id });
  if (existingBranch && String(existingBranch._id) !== String(currentBranchId)) {
    return { error: "Manager is already assigned to another branch" };
  }

  return { manager };
};

const createBranch = async (req, res) => {
  const { branchName, location, manager: managerId, contactNumber } = req.body;

  if (!branchName || !location || !contactNumber) {
    return res
      .status(400)
      .json({ message: "branchName, location and contactNumber are required" });
  }

  let manager = null;
  if (managerId) {
    const managerResult = await validateAndLoadManager(managerId);
    if (managerResult.error) {
      return res.status(400).json({ message: managerResult.error });
    }
    manager = managerResult.manager;
  }

  const branch = await Branch.create({
    branchName,
    location,
    manager: manager ? manager._id : null,
    contactNumber,
  });

  if (manager) {
    manager.branch = branch._id;
    await manager.save();
  }

  res.status(201).json(branch);
};

const getBranches = async (req, res) => {
  const branches = await Branch.find().populate("manager", "name email role");
  res.status(200).json(branches);
};

const getBranchById = async (req, res) => {
  const branch = await Branch.findById(req.params.id).populate("manager", "name email role");
  if (!branch) {
    return res.status(404).json({ message: "Branch not found" });
  }
  res.status(200).json(branch);
};

const updateBranch = async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ message: "Branch not found" });
  }

  const { branchName, location, contactNumber } = req.body;
  if (branchName !== undefined) {
    branch.branchName = branchName;
  }
  if (location !== undefined) {
    branch.location = location;
  }
  if (contactNumber !== undefined) {
    branch.contactNumber = contactNumber;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, "manager")) {
    const incomingManagerId = req.body.manager;

    if (!incomingManagerId) {
      if (branch.manager) {
        await User.findByIdAndUpdate(branch.manager, { branch: null });
      }
      branch.manager = null;
    } else {
      const managerResult = await validateAndLoadManager(incomingManagerId, branch._id);
      if (managerResult.error) {
        return res.status(400).json({ message: managerResult.error });
      }

      if (branch.manager && String(branch.manager) !== String(incomingManagerId)) {
        await User.findByIdAndUpdate(branch.manager, { branch: null });
      }

      branch.manager = incomingManagerId;
      managerResult.manager.branch = branch._id;
      await managerResult.manager.save();
    }
  }

  await branch.save();

  const updated = await Branch.findById(branch._id).populate("manager", "name email role");
  res.status(200).json(updated);
};

const deleteBranch = async (req, res) => {
  const branch = await Branch.findById(req.params.id);
  if (!branch) {
    return res.status(404).json({ message: "Branch not found" });
  }

  if (branch.manager) {
    await User.findByIdAndUpdate(branch.manager, { branch: null });
  }

  await Branch.findByIdAndDelete(req.params.id);

  res.status(200).json({ message: "Branch deleted successfully" });
};

module.exports = {
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
};
