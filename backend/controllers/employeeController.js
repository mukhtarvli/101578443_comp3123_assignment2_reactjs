const Employee = require("../models/Employee");

const {
  saveProfilePicture,
  deleteProfilePicture,
} = require("../utils/profilePictureStorage");

// Escape special characters so search input is treated as literal text
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Only accept the employee fields that clients may edit
function getEmployeeFields(body) {
  return {
    first_name: body.first_name,
    last_name: body.last_name,
    email: body.email,
    position: body.position,
    salary: body.salary,
    date_of_joining: body.date_of_joining,
    department: body.department,
  };
}

// Create an employee owned by the authenticated user
async function createEmployee(req, res, next) {
  let newPicturePath = null;

  try {
    if (req.profilePictureBuffer) {
      newPicturePath = await saveProfilePicture(
        req.profilePictureBuffer
      );
    }

    const employee = await Employee.create({
      ...getEmployeeFields(req.body),
      profile_picture: newPicturePath,

      // Determine ownership from the verified token
      user: req.user._id,
    });

    // The database now references this picture; do not clean it up
    newPicturePath = null;

    return res.status(201).json({
      message: "Employee created successfully",
      employee,
    });
  } catch (error) {
    // Remove the new file if creating the employee failed
    if (newPicturePath) {
      await deleteProfilePicture(newPicturePath);
    }

    return next(error);
  }
}

// List only employees owned by the authenticated user
async function getEmployees(req, res, next) {
  try {
    const employees = await Employee.find({
      user: req.user._id,
    });

    return res.status(200).json({ employees });
  } catch (error) {
    return next(error);
  }
}

// Search only employees owned by the authenticated user
async function searchEmployees(req, res, next) {
  try {
    const { department, position } = req.query;

    const filter = {
      user: req.user._id,
    };

    if (typeof department === "string" && department.trim()) {
      filter.department = {
        $regex: escapeRegex(department.trim()),
        $options: "i",
      };
    }

    if (typeof position === "string" && position.trim()) {
      filter.position = {
        $regex: escapeRegex(position.trim()),
        $options: "i",
      };
    }

    // Both filters must match when both are supplied
    const employees = await Employee.find(filter);

    // No matches returns 200 with an empty employees array
    return res.status(200).json({ employees });
  } catch (error) {
    return next(error);
  }
}

// Find an employee belonging to the authenticated user
async function getEmployeeById(req, res, next) {
  try {
    const employee = await Employee.findOne({
      _id: req.params.eid,
      user: req.user._id,
    });

    if (!employee) {
      return res.status(404).json({
        error: "Employee not found",
      });
    }

    return res.status(200).json({ employee });
  } catch (error) {
    return next(error);
  }
}

// Update an employee owned by the authenticated user
async function updateEmployee(req, res, next) {
  let newPicturePath = null;

  try {
    const fields = getEmployeeFields(req.body);

    if (req.profilePictureBuffer) {
      newPicturePath = await saveProfilePicture(
        req.profilePictureBuffer
      );

      fields.profile_picture = newPicturePath;
    }

    // Return the previous document so we know which picture to remove
    // Ownership remains part of the database update filter
    const previousEmployee = await Employee.findOneAndUpdate(
      {
        _id: req.params.eid,
        user: req.user._id,
      },
      {
        $set: fields,
      },
      {
        new: false,
        runValidators: true,
      }
    );

    if (!previousEmployee) {
      if (newPicturePath) {
        await deleteProfilePicture(newPicturePath);
        newPicturePath = null;
      }

      return res.status(404).json({
        error: "Employee not found",
      });
    }

    // The update succeeded, so the new picture must be retained
    const pictureWasReplaced = newPicturePath !== null;
    newPicturePath = null;

    // Remove the old picture only after a successful replacement
    if (pictureWasReplaced && previousEmployee.profile_picture) {
      await deleteProfilePicture(previousEmployee.profile_picture);
    }

    // Read the updated document, including its current timestamps
    const employee = await Employee.findOne({
      _id: req.params.eid,
      user: req.user._id,
    });

    // Another request may have deleted the employee after the update
    if (!employee) {
      return res.status(404).json({
        error: "Employee not found",
      });
    }

    return res.status(200).json({
      message: "Employee updated successfully",
      employee,
    });
  } catch (error) {
    // Remove a newly saved picture if the database update failed
    if (newPicturePath) {
      await deleteProfilePicture(newPicturePath);
    }

    return next(error);
  }
}

// Delete an employee owned by the authenticated user
async function deleteEmployee(req, res, next) {
  try {
    const employee = await Employee.findOneAndDelete({
      _id: req.query.eid,
      user: req.user._id,
    });

    if (!employee) {
      return res.status(404).json({
        error: "Employee not found",
      });
    }

    // Remove the stored picture after deleting the database record
    await deleteProfilePicture(employee.profile_picture);

    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createEmployee,
  getEmployees,
  searchEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};