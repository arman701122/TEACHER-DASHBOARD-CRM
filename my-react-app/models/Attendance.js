// import mongoose from "mongoose";

// const attendanceSchema = new mongoose.Schema({
//   student: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Student",
//     required: true,
//   },
//   date: {
//     type: Date,
//     required: true,
//     default: Date.now,
//   },
//   present: {
//     type: Boolean,
//     required: true,
//   },
//   markedBy: {
//     type: mongoose.Schema.Types.ObjectId,
//     ref: "Teacher",
//   },
// });
// ✅ Unique combination: ek student ke liye ek class aur date me sirf ek record
// attendanceSchema.index({ student: 1, classId: 1, date: 1 }, { unique: true });
// const Attendance = mongoose.model("Attendance", attendanceSchema);
// export default Attendance;import mongoose from "mongoose";


import mongoose from "mongoose";

const attendanceSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Student",
    required: true,
  },
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Class",
    // required: true,  <-- optional now
  },
  className: {
    type: String, // optional fallback if classId is missing
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Teacher",
  },
  markedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Teacher",
  },
  present: {
    type: Boolean,
    required: true,
  },
  date: {
    type: String, // "YYYY-MM-DD"
    required: true,
  },

   subject: { type: String, required: true },
    period: { type: String, required: true },
});

//  Unique combination: ek student ke liye ek classId/className aur date me sirf ek record
attendanceSchema.index(
  { student: 1, classId: 1, className: 1, date: 1 },
  { unique: true }
);

const Attendance = mongoose.model("Attendance", attendanceSchema);
export default Attendance;


